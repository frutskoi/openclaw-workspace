#!/usr/bin/env python3
"""OZON 10X server-side sync v2: RFC3339 даты, устойчивость к ошибкам по секциям."""
import json, sys, time, datetime
import urllib.request, urllib.error
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

TPL = '1O7ye6FG5HdHJjY9EAWpk6JJaacCJT-G8uA76KRLMiso'
COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'

def jsonload(p): return json.load(open(p))

tok = jsonload('google-creds/token.json')
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))
ss = build('sheets','v4',credentials=creds,cache_discovery=False)

def sheet_get(sid, rng):
    try:
        return ss.spreadsheets().values().get(spreadsheetId=sid, range=rng).execute().get('values', [])
    except Exception:
        return []

# _props stores Client-Id and Api-Key as separate one-column rows.
# Do not require UUID-shaped Api-Key: current Ozon keys need not contain hyphens.
props = sheet_get(COPY, "'_props'!A1:B20") or sheet_get(TPL, "'_props'!A1:B20")
flat = [str(cell).strip() for row in props for cell in row if str(cell).strip()]
cid = next((v for v in flat if v.isdigit() and len(v) <= 10), None)
key = next((v for v in flat if v != cid and len(v) >= 20), None)
if not key or not cid:
    print('NO_KEY'); sys.exit(2)
print('KEY OK, client', cid)

def ozon(ep, body):
    req = urllib.request.Request('https://api-seller.ozon.ru' + ep,
        data=json.dumps(body).encode(), method='POST')
    req.add_header('Client-Id', cid); req.add_header('Api-Key', key)
    req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        body = e.read().decode()[:200]
        raise RuntimeError('Ozon %s -> HTTP %d: %s' % (ep, e.code, body))

def ozon_get(ep):
    req = urllib.request.Request('https://api-seller.ozon.ru' + ep, method='GET')
    req.add_header('Client-Id', cid); req.add_header('Api-Key', key)
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.loads(r.read().decode())

def num(v):
    try: return float(v)
    except: return 0

now = datetime.datetime.utcnow()
today = now.date()
dstr = lambda d: d.isoformat()
iso = lambda d: d.strftime('%Y-%m-%dT%H:%M:%SZ')

items, last_id = [], ''
for _ in range(30):
    j = ozon('/v3/product/list', {'filter': {'visibility': 'ALL'}, 'limit': 1000, 'last_id': last_id})
    arr = j.get('result', {}).get('items', [])
    items += arr
    last_id = j.get('result', {}).get('last_id', '')
    if not arr or not last_id: break
pids = [it['product_id'] for it in items]
print('products:', len(items), flush=True)

info = {}
for i in range(0, len(pids), 500):
    j = ozon('/v3/product/info/list', {'product_id': pids[i:i+500]})
    for it in j.get('items', []):
        info[it.get('sku') or it.get('product_id')] = it
print('info:', len(info), flush=True)

prices = {}
last_id = ''
for _ in range(30):
    j = ozon('/v5/product/info/prices', {'filter': {'product_id': pids[:1000], 'offer_id': []}, 'limit': 1000, 'last_id': last_id})
    arr = j.get('result', {}).get('items') or j.get('items') or []
    for it in arr:
        stocks = sum(num(s.get('present')) for s in (it.get('stocks') or []))
        prices[it.get('product_id')] = num((it.get('price') or {}).get('price'))
        prices['stocks_' + str(it.get('product_id'))] = stocks
    last_id = j.get('result', {}).get('last_id') or j.get('last_id') or ''
    if not arr or not last_id: break
print('prices:', len([k for k in prices if not str(k).startswith('stocks_')]), flush=True)

orders = {}
fbo_order_keys = set()
def acc_order(d, sku, rub, qty, is_cancel):
    k = (d, sku)
    if k not in orders: orders[k] = [0,0,0,0]
    if is_cancel:
        orders[k][2] += rub; orders[k][3] += qty
    else:
        orders[k][0] += rub; orders[k][1] += qty

for ep in ['/v3/posting/fbo/list', '/v4/posting/fbs/list']:
    last_id = ''
    cursor = ''
    for _ in range(200):
        body_p = {'dir': 'asc', 'filter': {'since': iso(now - datetime.timedelta(days=30)), 'to': iso(now + datetime.timedelta(days=1))}, 'limit': 100}
        if ep.endswith('/fbs/list'):
            body_p = {'sort_dir': 'ASC', 'filter': {'since': iso(now - datetime.timedelta(days=30)), 'to': iso(now + datetime.timedelta(days=1))}, 'limit': 100, 'cursor': cursor or None}
        elif cursor: body_p['cursor'] = cursor
        j = ozon(ep, body_p)
        arr = j.get('postings') or (j.get('result', {}) or {}).get('postings') or []
        for p in arr:
            d = (p.get('in_process_at') or p.get('created_at') or '')[:10]
            cancel = 'cancel' in str(p.get('status','')).lower()
            for pr in p.get('products', []):
                price_v = pr.get('price')
                if isinstance(price_v, dict): price_v = price_v.get('amount')
                acc_order(d, pr.get('sku'), num(price_v) * num(pr.get('quantity')), num(pr.get('quantity')), cancel)
                if ep.endswith('/fbo/list'): fbo_order_keys.add((d, pr.get('sku')))
        cursor = j.get('cursor', '')
        has_next = j.get('has_next', False)
        if not arr or not has_next: break
print('order days:', len(orders), flush=True)

ADV = [3,4,5,19,22,23,26,33,41,47,48,49,50,54,55,61,70,74,75,87,95,96,116,125,126,127,128,130]
adv = {}
for back in range(30, -1, -1):
    d = dstr(today - datetime.timedelta(days=back))
    lid = 0
    for _ in range(100):
        body = {'date': d}
        if lid: body['last_id'] = lid
        j = ozon('/v1/finance/accrual/by-day', body)
        for a in j.get('accruals', []):
            if a.get('item_fees') and a['item_fees'].get('fees'):
                for f1 in a['item_fees']['fees']:
                    for f2 in f1.get('fees', []):
                        if f2.get('type_id') in ADV:
                            k = (d, f1.get('sku'))
                            adv[k] = adv.get(k, 0) + num(f2.get('accrued', {}).get('amount'))
        lid = j.get('last_id', 0)
        if not j.get('accruals') or not lid: break
print('adv days:', len(adv), flush=True)

fin = {}
fin_dates = {}
fin_months_done = []
for back in [2,1,0]:
    d = datetime.date(today.year, today.month, 1) - datetime.timedelta(days=30*back)
    ym = d.strftime('%Y-%m')
    try:
        got = False
        j = ozon('/v2/finance/realization', {'year': int(ym[:4]), 'month': int(ym[5:7])})
        res = j.get('result')
        if isinstance(res, str):
            try: res = json.loads(res)
            except Exception: res = {}
        if isinstance(res, dict):
            rows = res.get('rows', [])
        else:
            rows = res or []
        # The API may omit nested objects or return an unexpected record;
        # skip only that record rather than discarding the entire month.
        rows = rows if isinstance(rows, list) else []
        valid_rows = 0
        for row in rows:
            if not isinstance(row, dict):
                continue
            item = row.get('item')
            item = item if isinstance(item, dict) else {}
            sku = item.get('sku') or row.get('item_sku')
            if not sku:
                continue
            delivery = row.get('delivery_commission')
            delivery = delivery if isinstance(delivery, dict) else {}
            returned = row.get('return_commission')
            returned = returned if isinstance(returned, dict) else {}
            delivery_qty = num(delivery.get('quantity'))
            return_qty = num(returned.get('quantity'))
            unit_price = num(row.get('seller_price_per_instance'))
            if sku not in fin: fin[sku] = [0,0,0,0]
            fin_dates[sku] = ym
            fin[sku][0] += unit_price * delivery_qty
            fin[sku][1] += delivery_qty
            fin[sku][2] += unit_price * return_qty
            fin[sku][3] += return_qty
            valid_rows += 1
        if valid_rows:
            fin_months_done.append(ym)
        print(ym, 'realization rows:', valid_rows, flush=True)
    except Exception as e:
        print(ym, 'skip:', str(e)[:80], flush=True)
print('finreport skus:', len(fin), 'months:', fin_months_done, flush=True)

ozac_rows = []
try:
    lst = ozon_get('/v1/actions')
    promos_raw = (lst.get('result') or []) if isinstance(lst, dict) else lst
    if isinstance(promos_raw, dict):
        promos_raw = promos_raw.get('promotions') or []
    for p in promos_raw[:20]:
        pid = p.get('id') or p.get('promotion_id')
        for ep, mark in [('/v1/actions/candidates', ''), ('/v1/actions/products', 'да')]:
            try:
                last = None
                for _ in range(100):
                    request = {'action_id': pid, 'limit': 100}
                    if last: request['last_id'] = last
                    j = ozon(ep, request)
                    result = j.get('result') if isinstance(j, dict) else {}
                    arr = result.get('products', []) if isinstance(result, dict) else (result or [])
                    for it in arr:
                        product_id = it.get('id') or it.get('product_id')
                        matching = next((v for v in info.values() if str(v.get('product_id') or v.get('id')) == str(product_id)), {})
                        ozac_rows.append([pid, p.get('title',''), (p.get('title') or '')[:20], (p.get('date_start') or '')[:10], (p.get('date_end') or '')[:10], matching.get('sku',''), num(it.get('action_price') or it.get('price')), num(it.get('max_action_price') or it.get('old_price')), mark])
                    last = result.get('last_id') if isinstance(result, dict) else None
                    if not arr or not last: break
            except Exception:
                pass
except Exception as e:
    print('actions:', str(e)[:80], flush=True)
print('ozac rows:', len(ozac_rows), flush=True)

# --- запись ---
def sync_sheet(name, rows, cols):
    q = chr(39) + name + chr(39)
    try:
        ss.spreadsheets().values().get(spreadsheetId=COPY, range=q + '!A3:A').execute()
    except Exception:
        print('no sheet', name); return 0
    lr = len(ss.spreadsheets().values().get(spreadsheetId=COPY, range=q + '!A3:A').execute().get('values', []))
    if lr:
        ss.spreadsheets().values().clear(spreadsheetId=COPY, range=q + '!A3:ZZZ').execute()
    if rows:
        ss.spreadsheets().values().update(spreadsheetId=COPY, range=q + '!A3',
            valueInputOption='RAW', body={'values': rows}).execute()
    return len(rows)

def colname(n):
    result = ''
    n += 1
    while n:
        n, rem = divmod(n - 1, 26)
        result = chr(65 + rem) + result
    return result

def sync_checklist(rows, header):
    q = chr(39) + 'checklist' + chr(39)
    # C:D contain spilling formulas (id and date__sku). Do not write empty
    # strings into those columns: Google Sheets treats them as blockers.
    ss.spreadsheets().values().clear(spreadsheetId=COPY, range=q + '!A3:ZZZ').execute()
    if not rows: return 0
    body = {'valueInputOption': 'RAW', 'data': []}
    for ci in range(len(header)):
        if ci in (2, 3): continue
        values = [[row[ci]] for row in rows]
        if not any(v[0] not in ('', None) for v in values): continue
        body['data'].append({'range': q + '!' + colname(ci) + '3', 'values': values})
    if body['data']:
        ss.spreadsheets().values().batchUpdate(spreadsheetId=COPY, body=body).execute()
    return len(rows)

ref_rows = []
for sku, it in info.items():
    offer = it.get('offer_id','')
    model = offer.split(' ')[0].split('_')[0] if offer else ''
    ref_rows.append([sku, offer, '', '', model])
print('справочник:', sync_sheet('Справочный лист nmID', ref_rows, 5), flush=True)

checklist_header = sheet_get(COPY, "'checklist'!A1:ZZ1")
checklist_header = checklist_header[0] if checklist_header else []
checklist_idx = {str(h): i for i, h in enumerate(checklist_header)}
chk = []
allkeys = sorted(set(list(orders.keys()) + list(adv.keys())))
for (d, sku) in allkeys:
    o = orders.get((d, sku), [0,0,0,0])
    a = adv.get((d, sku), 0)
    row = [''] * len(checklist_header)
    values = {'date': d, 'sku': sku, 'orders_sum_rub': o[0], 'orders_count': o[1], 'order_price': (round(o[0] / o[1], 2) if o[1] else ''), 'adv_sum': a, 'adv_percent': (round(a/o[0]*10000)/10000 if o[0] else ''), 'fbo_orders_count': (o[1] if (d, sku) in fbo_order_keys else '')}
    if d == today.isoformat(): values['stocks'] = prices.get('stocks_' + str(sku), '')
    for name, value in values.items():
        if name in checklist_idx: row[checklist_idx[name]] = value
    chk.append(row)
print('checklist:', sync_checklist(chk, checklist_header), flush=True)

metrics = ['orders_sum_rub','orders_count','adv_sum','adv_percent','stocks','fbo_orders_count']
dates = sorted(set(k[0] for k in allkeys))
skus = sorted(set(k[1] for k in allkeys))
cube = {}
for (d, sku) in allkeys:
    o = orders.get((d, sku), [0,0,0,0])
    a = adv.get((d, sku), 0)
    vals = {'orders_sum_rub': o[0], 'orders_count': o[1], 'adv_sum': a, 'adv_percent': (round(a/o[0]*10000)/10000 if o[0] else ''), 'stocks': (prices.get('stocks_' + str(sku), '') if d == today.isoformat() else ''), 'fbo_orders_count': (o[1] if (d, sku) in fbo_order_keys else '')}
    for m in metrics:
        if vals[m] != '' and vals[m] != 0:
            cube.setdefault((sku,m), {})[d] = vals[m]
if dates:
    q = chr(39) + 'checklist_cross' + chr(39)
    ss.spreadsheets().values().clear(spreadsheetId=COPY, range=q + '!C1:ZZ1').execute()
    ss.spreadsheets().values().update(spreadsheetId=COPY, range=q + '!C1', valueInputOption='RAW', body={'values': [dates]}).execute()
    lr = len(ss.spreadsheets().values().get(spreadsheetId=COPY, range=q + '!A3:A').execute().get('values', []))
    if lr: ss.spreadsheets().values().clear(spreadsheetId=COPY, range=q + '!A3:ZZZ').execute()
    cross_rows = [[sku, m] + [cube[(sku,m)].get(d,'') for d in dates] for (sku,m) in cube]
    if cross_rows:
        ss.spreadsheets().values().update(spreadsheetId=COPY, range=q + '!A3', valueInputOption='RAW', body={'values': cross_rows}).execute()
    print('cross:', len(cross_rows), flush=True)

opi_rows = []
for it in info.values():
    bc = it.get('barcode')
    opi_rows.append([it.get('product_id') or it.get('id'), it.get('name'), it.get('offer_id'), ','.join(bc) if isinstance(bc, list) else (bc or ''), it.get('sku') or it.get('product_id'), '', cid, ''])
print('opi:', sync_sheet('opi', opi_rows, 8), flush=True)

shdv_rows = []
for sku, it in info.items():
    dim = it.get('dimensions') or {}
    bc = it.get('barcode')
    shdv_rows.append([it.get('product_id'), sku, ','.join(bc) if isinstance(bc, list) else (bc or ''), it.get('offer_id'), it.get('name'), num(dim.get('height')), num(dim.get('depth')), num(dim.get('width')), dim.get('unit',''), num(dim.get('weight')), dim.get('weight_unit',''), '', '', '', '', '', it.get('brand',''), it.get('subject_name','')])
print('ШДВ:', sync_sheet('ШДВ', shdv_rows, 18), flush=True)

fin_rows = []
for sku, v in fin.items():
    fin_rows.append([cid, fin_dates.get(sku, today.strftime('%Y-%m')) + '-01', sku, round(v[0],2), int(v[1]), round(v[2],2), int(v[3]), '', '', '', ''])
print('finreport:', sync_sheet('ozon_finreport', fin_rows, 11), flush=True)

month_orders = {}
for (d, sku), o in orders.items():
    mo = month_orders.setdefault((sku, d[:7]), [0, 0])
    mo[0] += o[0]
for (d, sku), a in adv.items():
    month_orders.setdefault((sku, d[:7]), [0, 0])[1] += a
pa_rows = [[sku, ym, round(v[0],2), round(v[1],2), (round(v[1] / v[0], 4) if v[0] else ''), '', round(v[0],2), ''] for (sku, ym), v in month_orders.items()]
print('plan_actual:', sync_sheet('plan_actual', pa_rows, 8), flush=True)

print('ozac:', sync_sheet('ozac', ozac_rows, 9), flush=True)
print('SYNC DONE', flush=True)
