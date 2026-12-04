#!/usr/bin/env python3
"""OZON 10X: единая база oz_base (sku|date|metric|value) -> сборка видов для РНП.
Генерирует checklist_cross, rnp_tech, ПЛАН Декабрь (колонка SKU) в строгом контракте:
SKU - числа, даты - текст yyyy-mm-dd, блоки метрик выровнены по одному порядку SKU."""
import json, datetime, calendar, re, sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

ID = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
BASE = 'oz_base'
# Полный словарь метрик РНП (порядок фиксировать нельзя менять: блоки идут в этом порядке)
RNP_KEYS = ['orders_sum_rub','orders_count','fbo_orders_count','fbo_orders_count_local',
            'buyouts_sum_rub','buyouts_count','expected_buyouts_sum','adv_sum','adv_percent',
            'profit_without_adv','profit_with_adv','co_investment','stocks','stocks_enough_for']
DATE_RE = re.compile(r'^[0-9]{4}-[0-9]{2}-[0-9]{2}$')

def get_service():
    t = json.load(open('google-creds/token.json'))
    c = Credentials(token=t['token'], refresh_token=t['refresh_token'],
        token_uri=t.get('token_uri','https://oauth2.googleapis.com/token'),
        client_id=t['client_id'], client_secret=t['client_secret'], scopes=t['scopes'])
    c.refresh(Request())
    return build('sheets','v4',credentials=c,cache_discovery=False)

def _get(ss, rng, opt=None):
    a = {'spreadsheetId': ID, 'range': rng}
    if opt: a['valueRenderOption'] = opt
    return ss.spreadsheets().values().get(**a).execute().get('values', [])

def _int(v):
    try:
        f = float(str(v).strip())
        return int(f) if f == int(f) else None
    except Exception:
        return None

def norm_date(v):
    """Дата из базы/checklist: ISO-строка или Excel-серийный номер -> 'yyyy-mm-dd'."""
    if v in (None, ''): return None
    if isinstance(v, (int, float)):
        return (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(v))).isoformat()
    s = str(v).strip()[:10]
    return s if DATE_RE.match(s) else None

def read_base(ss):
    """Читает oz_base, дедуп (последняя запись выигрывает). Возвращает dict[(sku,date,metric)]=value."""
    rows = _get(ss, "'%s'!A2:D" % BASE)
    base = {}
    for r in rows:
        if len(r) < 4: continue
        sku = _int(r[0]); d = str(r[1]).strip() if r[1] not in (None,'') else ''
        m = str(r[2]).strip() if r[2] not in (None,'') else ''
        if sku is None or not DATE_RE.match(d) or m not in RNP_KEYS: continue
        try: v = float(r[3])
        except Exception: continue
        base[(sku, d, m)] = v
    return base

def ensure_sheet(ss):
    meta = ss.spreadsheets().get(spreadsheetId=ID, fields='sheets.properties').execute()
    for p in meta['sheets']:
        if p['properties']['title'] == BASE:
            return p['properties']['sheetId'], False
    res = ss.spreadsheets().batchUpdate(spreadsheetId=ID, body={'requests':[
        {'addSheet': {'properties': {'title': BASE, 'hidden': True}}}]}).execute()
    return res['replies'][0]['addSheet']['properties']['sheetId'], True

def build_views(ss, base):
    """Собирает checklist_cross/rnp_tech/ПЛАН Декабрь из базы. Бросает исключение при нарушении контракта."""
    today = datetime.date.today()
    # SKU-вселенная из UNIT (числа)
    skus = []
    for r in _get(ss, "'UNIT'!F6:F1005"):
        v = _int(r[0]) if r else None
        if v is not None: skus.append(v)
    skus = sorted(set(skus))
    if not skus:
        raise RuntimeError('UNIT пуст - сборка отменена, старые листы не тронуты')
    orders_total = {}
    for (sku, d, m), v in base.items():
        if m == 'orders_sum_rub': orders_total[sku] = orders_total.get(sku, 0) + v
    skus = sorted(skus, key=lambda s: (-orders_total.get(s, 0), s))
    dates = sorted({d for (_, d, _) in base})
    if dates:
        end = datetime.date(today.year, today.month, calendar.monthrange(today.year, today.month)[1])
        start = datetime.date.fromisoformat(min(dates[0], (today - datetime.timedelta(days=45)).isoformat()))
        all_dates = []
        d0 = start
        while d0 <= end:
            all_dates.append(d0.isoformat()); d0 += datetime.timedelta(days=1)
    else:
        all_dates = []
    # Контракт: все даты текст, все ключи словаря
    for (sku, d, m) in base:
        if not DATE_RE.match(d) or m not in RNP_KEYS:
            raise RuntimeError('нарушение контракта базы: %s/%s' % (sku, d))
    q = chr(39) + 'checklist_cross' + chr(39)
    ss.spreadsheets().values().clear(spreadsheetId=ID, range=q + '!C1:ZZ1').execute()
    ss.spreadsheets().values().clear(spreadsheetId=ID, range=q + '!A3:ZZZ').execute()
    if all_dates:
        ss.spreadsheets().values().update(spreadsheetId=ID, range=q + '!C1',
            valueInputOption='RAW', body={'values': [all_dates]}).execute()
        rows = []
        for key in RNP_KEYS:
            for sku in skus:
                rows.append([sku, key] + [base.get((sku, d, key), '') for d in all_dates])
        ss.spreadsheets().values().update(spreadsheetId=ID, range=q + '!A3',
            valueInputOption='RAW', body={'values': rows}).execute()
    else:
        rows = []
    # rnp_tech: B=SKU(число), C=ранг(число)
    q = chr(39) + 'rnp_tech' + chr(39)
    ss.spreadsheets().values().clear(spreadsheetId=ID, range=q + '!B4:C400').execute()
    if skus:
        ss.spreadsheets().values().batchUpdate(spreadsheetId=ID, body={'valueInputOption':'RAW','data':[
            {'range': q + '!B4', 'values': [[s] for s in skus]},
            {'range': q + '!C4', 'values': [[i+1] for i in range(len(skus))]},
        ]}).execute()
    # ПЛАН Декабрь: колонка D в том же порядке
    q = chr(39) + 'ПЛАН Декабрь' + chr(39)
    ss.spreadsheets().values().clear(spreadsheetId=ID, range=q + '!D6:D400').execute()
    if skus:
        ss.spreadsheets().values().update(spreadsheetId=ID, range=q + '!D6',
            valueInputOption='RAW', body={'values': [[s] for s in skus]}).execute()
    # ПЛАН Декабрь: факт предыдущих 30 дней (H/I/M), дни в наличии, цена из UNIT.
    n_cols = fill_plan_month(ss, base)
    # Блок контроля на oz_base (F1:G4)
    ctrl = [['sku_count', len(skus)],
            ['last_data_date', dates[-1] if dates else ''],
            ['cross_rows', len(rows)],
            ['built_at', datetime.datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')]]
    ss.spreadsheets().values().update(spreadsheetId=ID, range="'%s'!F1" % BASE,
        valueInputOption='RAW', body={'values': ctrl}).execute()
    return len(skus), len(rows), (dates[-1] if dates else '')

PLAN_SHEET = 'ПЛАН Декабрь'

def colname(n):
    out = ''
    while n:
        n, rem = divmod(n - 1, 26)
        out = chr(65 + rem) + out
    return out

def fill_plan_month(ss, base):
    """H=заказы 30д руб, I=шт, M=реклама 30д, G=дни(30), AG=цена из UNIT.
    Пишет только значения; ячейки с формулами не трогает."""
    q = "'" + PLAN_SHEET + "'"
    hdr = _get(ss, q + '!A1:BA1')
    hdr = hdr[0] if hdr else []
    idx = {str(h): i for i, h in enumerate(hdr)}
    cH = idx.get('checklist_orders_sum')
    cI = idx.get('checklist_orders_count')
    cM = idx.get('adv_sum_auto_search')
    cG = idx.get('days_in_stock')
    cAG = idx.get('avg_price')
    cAH = idx.get('buyout_percent')
    if cH is None or cI is None or cM is None:
        raise RuntimeError('ПЛАН: не найдены колонки факта - запись отменена')
    last = max(c for c in [cH, cI, cM, cG, cAG, cAH] if c is not None)
    row5 = _get(ss, q + '!A5:%s5' % colname(last + 1), 'FORMULA')
    row5 = row5[0] if row5 else []
    def is_formula(c):
        return 0 <= c < len(row5) and isinstance(row5[c], str) and row5[c].startswith('=')
    # старые ручные значения чужого кабинета очищаем (план = ручной ввод)
    ss.spreadsheets().values().batchClear(spreadsheetId=ID, body={'ranges': [
        q + '!O6:P400', q + '!T7:T400', q + '!Z6:Z400',
        q + '!AC6:AD400', q + '!AJ6:AS400']}).execute()
    # последний остаток из базы
    stocks_latest = {}
    for (sku, d, m), v in base.items():
        if m == 'stocks' and (sku not in stocks_latest or d > stocks_latest[sku][0]):
            stocks_latest[sku] = (d, v)
    # зеркало UNIT-колонок ПЛАНа (AJ..AS) по совпадению имён ключей
    uhdr = _get(ss, "'UNIT'!A1:BA1")[0]
    uidx = {str(h): i for i, h in enumerate(uhdr)}
    unit_all = {}
    for r in _get(ss, "'UNIT'!A6:BA200"):
        if not r: continue
        sku = _int(r[uidx['sku']]) if uidx.get('sku') is not None and len(r) > uidx['sku'] else None
        if sku is None: continue
        for name, i2 in uidx.items():
            if i2 < len(r) and r[i2] not in ('', None):
                try: unit_all.setdefault(sku, {})[name] = float(r[i2])
                except Exception: pass
    mirror = {}
    for c in range(35, min(46, len(hdr))):
        key = str(hdr[c]) if c < len(hdr) else ''
        if key and key in uidx and not is_formula(c):
            mirror[c] = key
    cutoff = (datetime.date.today() - datetime.timedelta(days=30)).isoformat()
    sums = {}
    for (sku, d, m), v in base.items():
        if d < cutoff: continue
        key = {'orders_sum_rub': 'sum', 'orders_count': 'cnt', 'adv_sum': 'adv'}.get(m)
        if key:
            sums.setdefault(sku, {}).setdefault(key, 0.0)
            sums[sku][key] += v
    # цена из UNIT
    uidx = {str(h): i for i, h in enumerate(_get(ss, "'UNIT'!A1:BA1")[0])}
    price_by_sku = {}
    for r in _get(ss, "'UNIT'!A6:BA200"):
        if not r: continue
        sku = _int(r[uidx['sku']]) if uidx.get('sku') is not None and len(r) > uidx['sku'] else None
        if sku is None: continue
        i2 = uidx.get('discounted_price')
        try:
            p = float(r[i2]) if i2 is not None and len(r) > i2 and r[i2] not in ('', None) else None
        except Exception:
            p = None
        if p: price_by_sku[sku] = p
    dcol = _get(ss, q + '!D6:D400')
    cols = {}
    for r in dcol:
        sku = _int(r[0]) if r else None
        s = sums.get(sku, {}) if sku is not None else {}
        vals = {cH: round(s.get('sum', 0), 2), cI: int(s.get('cnt', 0)),
                cM: round(s.get('adv', 0), 2), cG: 30,
                cAG: price_by_sku.get(sku)}
        st = stocks_latest.get(sku)
        if st: vals[idx.get('stocks_fbo')] = st[1]
        for c, key in mirror.items():
            vals[c] = unit_all.get(sku, {}).get(key)
        for c, v in vals.items():
            if c is None or v is None or is_formula(c): continue
            cols.setdefault(c, []).append(v)
    body = [{'range': q + '!' + colname(c + 1) + '6', 'values': [[v] for v in vals]}
            for c, vals in cols.items()]
    if body:
        ss.spreadsheets().values().batchUpdate(spreadsheetId=ID,
            body={'valueInputOption': 'RAW', 'data': body}).execute()
    return len(body)

def upsert_recent(ss, fresh):
    """fresh: dict[(sku,date,metric)]=value. Заменяет в базе строки с датой >= min(свежих), старые хранит."""
    ensure_sheet(ss)
    norm = {}
    for (sku, d, m), v in fresh.items():
        d2 = norm_date(d)
        if sku is not None and d2 and m in RNP_KEYS:
            val = abs(float(v)) if m in ('adv_sum', 'adv_percent') else float(v)
            norm[(int(sku), d2, m)] = val
    fresh = norm
    old = read_base(ss)
    if fresh:
        cutoff = min(d for (_, d, _) in fresh)
        old = {k: v for k, v in old.items() if k[1] < cutoff}
    merged = dict(old); merged.update(fresh)
    rows = [[sku, d, m, v] for (sku, d, m), v in sorted(merged.items(), key=lambda kv: (kv[0][1], kv[0][0], kv[0][2]))]
    ss.spreadsheets().values().clear(spreadsheetId=ID, range="'%s'!A2:D" % BASE).execute()
    if rows:
        ss.spreadsheets().values().update(spreadsheetId=ID, range="'%s'!A2" % BASE,
            valueInputOption='RAW', body={'values': rows}).execute()
    return len(rows)

if __name__ == '__main__':
    ss = get_service()
    base = read_base(ss)
    n_sku, n_rows, last = build_views(ss, base)
    print('BASE_BUILD_OK skus=%d cross_rows=%d last=%d base_rows=%d' % (n_sku, n_rows, last, len(base)))
