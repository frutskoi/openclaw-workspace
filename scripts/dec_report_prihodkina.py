# -*- coding: utf-8 -*-
import json, os, collections

BASE = '/home/clawd/.openclaw/workspace'
C = os.path.join(BASE, 'memory/cache')
OUT = os.path.join(BASE, 'memory/cache/reports')
os.makedirs(OUT, exist_ok=True)

D0, D1 = '2026-11-30', '2026-12-09'
T_START, T_END = '2026-11-30T00:00:00', '2026-12-09T23:59:59'

LOG = {2,12,13,16,17,28,29,30,32,42,43,44,45,53,56,59,64,65,71,73,82,88,97,98,101,106,107,110,111,112,113,114,115,120,121,131,132}
ACQ = {1}
WHS = {46,58,60,77,78,102}
ADS = {3,4,5,19,22,23,26,33,41,47,48,49,50,54,55,61,70,74,75,87,95,96,116,125,126,127,128,130}
PEN = {8,14,89,90,91,92,93}
COM = {69}

def bucket(t):
    if t in LOG: return 'logistics'
    if t in ACQ: return 'acquiring'
    if t in WHS: return 'warehouse'
    if t in ADS: return 'advertising'
    if t in PEN: return 'penalties'
    if t in COM: return 'commission'
    return 'other'

def ozon_dt(s):
    s = s.replace('Z','')
    if '.' in s: s = s.split('.')[0]
    return s

report = {'period': {'from': D0, 'to': D1}, 'wb': {}, 'ozon': {}, 'caveats': []}

# ================= WB =================
sales = json.load(open(C + '/wb_prihodkina/sales.json'))
cogs_data = json.load(open(C + '/wb_prihodkina/cogs.json'))
cogs = {r['nmID']: r['cogs_rub'] for r in cogs_data['rows']}

per_sku = {}
rev_wb = cogs_wb = comm_wb = 0.0
units_wb = 0
skus_no_cogs = set()
for s in sales:
    d = s['date'][:10]
    if not (D0 <= d <= D1): continue
    fp = float(s.get('finishedPrice') or 0)
    fpay = float(s.get('forPay') or 0)
    art = s['supplierArticle']; nm = s['nmId']
    c = float(cogs.get(nm, 0.0))
    if nm not in cogs: skus_no_cogs.add(nm)
    hold = fp - fpay
    rev_wb += fp; cogs_wb += c; comm_wb += hold; units_wb += 1
    r = per_sku.setdefault(nm, {'nmID': nm, 'article': art, 'units': 0, 'revenue': 0.0,
        'cogs': 0.0, 'commission': 0.0, 'gross': 0.0, 'no_cogs': nm not in cogs})
    r['units'] += 1; r['revenue'] += fp; r['cogs'] += c; r['commission'] += hold
    r['gross'] = r['revenue'] - r['cogs'] - r['commission']

wb_summary = {
    'revenue': round(rev_wb, 2), 'units': units_wb,
    'cogs': round(cogs_wb, 2),
    'commission_and_other_withholdings': round(comm_wb, 2),
    'gross_profit': round(rev_wb - cogs_wb - comm_wb, 2),
    'margin_pct': round(100*(rev_wb - cogs_wb - comm_wb)/rev_wb, 1) if rev_wb else None,
    'sku_without_cogs_count': len(skus_no_cogs)}
report['wb'] = {'summary': wb_summary, 'per_sku': sorted(per_sku.values(), key=lambda r: -r['revenue'])}

# ================= Ozon =================
per_sku_o = {}
rev_o = 0.0; units_o = 0
for f in ['fbs_orders', 'fbo_orders']:
    schema = 'FBS' if f == 'fbs_orders' else 'FBO'
    for p in json.load(open(C + '/ozon_prihodkina/' + f + '.json'))['postings']:
        ip = ozon_dt(p.get('in_process_at') or '')
        if not (T_START <= ip <= T_END): continue
        if p.get('status') != 'delivered': continue
        for prod in p.get('products', []):
            q = int(prod.get('quantity') or 0)
            try: price = float((prod.get('price') or {}).get('amount') or 0)
            except Exception: price = 0.0
            amt = price * q
            sku = prod.get('sku')
            r = per_sku_o.setdefault(sku, {'cabinet': 'Ozon ' + schema, 'sku': sku,
                'article': prod.get('offer_id',''), 'units': 0, 'revenue': 0.0,
                'logistics_acq': 0.0, 'gross': None})
            r['units'] += q; r['revenue'] += amt
            rev_o += amt; units_o += q

acc = json.load(open(C + '/ozon_prihodkina/accrual_by_day_2026-11-09_2026-12-09.json'))['accruals']
totals = collections.defaultdict(float)
sku_charges = collections.defaultdict(float)
for a in acc:
    if not (D0 <= a['date'] <= D1): continue
    def scan(o, sku=None):
        if isinstance(o, dict):
            t = o.get('type_id')
            if t is not None:
                amt = o.get('accrued') or o.get('total_accrued')
                if isinstance(amt, dict):
                    amt = float(amt.get('amount') or 0)
                    b = bucket(t)
                    totals[b] += amt
                    if sku is not None and b in ('logistics','acquiring','warehouse'):
                        sku_charges[sku] += amt
            if isinstance(o.get('posting'), dict): scan(o['posting'], sku)
            if isinstance(o.get('products'), list):
                for x in o['products']: scan(x, x.get('sku'))
            for k, v in o.items():
                if k in ('posting','products'): continue
                scan(v, sku)
        elif isinstance(o, list):
            for v in o: scan(v, sku)
    scan(a)

for r in per_sku_o.values():
    r['logistics_acq'] = round(sku_charges.get(r['sku'], 0.0), 2)
    r['gross'] = round(r['revenue'] - r['logistics_acq'], 2)

comm_known = 'commission' in totals
op_sum = round(sum(v for k, v in totals.items() if k != 'commission'), 2)
ozon_summary = {
    'revenue': round(rev_o, 2), 'units': units_o, 'cogs': None,
    'commission': round(totals.get('commission', 0.0), 2) if comm_known else None,
    'logistics_plus_warehouse': round(totals.get('logistics',0.0) + totals.get('warehouse',0.0), 2),
    'acquiring': round(totals.get('acquiring',0.0), 2),
    'advertising': round(totals.get('advertising',0.0), 2),
    'penalties': round(totals.get('penalties',0.0), 2),
    'other_charges': round(totals.get('other',0.0), 2),
    'charges_without_commission': op_sum,
    'gross_profit': None, 'margin_pct': None,
    'gross_profit_available_data': round(rev_o + op_sum, 2),
    'margin_pct_available_data': round(100*(rev_o + op_sum)/rev_o, 1) if rev_o else None}
report['ozon'] = {'summary': ozon_summary, 'per_sku': sorted(per_sku_o.values(), key=lambda r: -r['revenue'])}
report['caveats'] = [
    'WB: cogs=0 для SKU без cogs.json (%d шт.); комиссия WB = finishedPrice-forPay (агрегат); логистика/реклама WB в кэше не разбиты — недоступны' % len(skus_no_cogs),
    'Ozon: COGS отсутствует — себестоимость и валовая прибыль кабинета не считаны',
    'Ozon: комиссии (тип 69) в accruals не приходят, realization 2026-12 пуст (месяц не закрыт) — комиссии недоступны до закрытия месяца',
    'Ozon: выручка = цена продавца x qty по delivered; финансовые данные (financial_data) в кэше отсутствуют',
]

with open(OUT + '/prihodkina_dec_2026.json', 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=1)

import openpyxl
from openpyxl.styles import Font
HDR = Font(bold=True)

wbk = openpyxl.Workbook()
ws = wbk.active; ws.title = 'Общий'
for row in [('Показатель','Значение'),('Период', D0 + ' - ' + D1),
    ('Выручка, руб', wb_summary['revenue']),('Продажи, шт', wb_summary['units']),
    ('Себестоимость, руб', wb_summary['cogs']),
    ('Комиссия+удержания WB, руб', wb_summary['commission_and_other_withholdings']),
    ('Логистика, руб','недоступно'),('Реклама, руб','недоступно'),
    ('Валовая прибыль, руб', wb_summary['gross_profit']),('Маржа, %', wb_summary['margin_pct'])]:
    ws.append(row)
for c in ws[1]: c.font = HDR
ws2 = wbk.create_sheet('Поартикульный')
ws2.append(['nmID','Артикул','Шт','Выручка руб','Себес руб','Без COGS шт','Комиссия+удерж руб','Валовая руб','Валовая %'])
for c in ws2[1]: c.font = HDR
for r in report['wb']['per_sku']:
    gp = round(100*r['gross']/r['revenue'],1) if r['revenue'] else None
    ws2.append([r['nmID'], r['article'], r['units'], round(r['revenue'],2), round(r['cogs'],2),
                r['no_cogs'], round(r['commission'],2), round(r['gross'],2), gp])
wbk.save(OUT + '/prihodkina_opiu_wb_dec2026.xlsx')

wbk = openpyxl.Workbook()
ws = wbk.active; ws.title = 'Общий'
for row in [('Показатель','Значение'),('Период', D0 + ' - ' + D1),
    ('Выручка, руб', ozon_summary['revenue']),('Продажи, шт', ozon_summary['units']),
    ('Себестоимость, руб','нет данных'),('Комиссия, руб','недоступно до закрытия месяца'),
    ('Логистика+склад, руб', ozon_summary['logistics_plus_warehouse']),
    ('Эквайринг, руб', ozon_summary['acquiring']),('Реклама, руб', ozon_summary['advertising']),
    ('Штрафы, руб', ozon_summary['penalties']),('Прочие начисления, руб', ozon_summary['other_charges']),
    ('Валовая прибыль, руб','не считается (нет COGS и комиссий)'),('Маржа, %','—')]:
    ws.append(row)
for c in ws[1]: c.font = HDR
ws2 = wbk.create_sheet('Поартикульный')
ws2.append(['Схема','SKU','Артикул','Шт','Выручка руб','Себес руб','Логистика/эквайр руб','Валовая (без COGS и комиссий) руб'])
for c in ws2[1]: c.font = HDR
for r in report['ozon']['per_sku']:
    ws2.append([r['cabinet'], r['sku'], r['article'], r['units'], round(r['revenue'],2),
                'нет данных', r['logistics_acq'], r['gross']])
wbk.save(OUT + '/prihodkina_opiu_ozon_dec2026.xlsx')

print('WB:', json.dumps(wb_summary, ensure_ascii=False))
print('OZON:', json.dumps(ozon_summary, ensure_ascii=False))
print('rows', len(report['wb']['per_sku']), len(report['ozon']['per_sku']))
print('buckets', {k: round(v,2) for k, v in sorted(totals.items())})
print('done')
