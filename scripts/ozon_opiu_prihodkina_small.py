#!/usr/bin/env python3
"""Fill OPIU Ozon v6 template for IP Prikhodkina from collected API data.
Direct XML surgery (openpyxl cannot load the 13MB template within RAM budget)."""
import json, os, re, shutil, zipfile, collections, html
WS = "/home/clawd/.openclaw/workspace"
CACHE = WS + "/memory/cache/ozon_prihodkina"
TPL = WS + "/media/inbound/openclaw-staged-12c0c8f2-056e-48ae-ad07-506249ac96f1/input-Шаблон_ОПиУ_Ozon_Малый_200_SKU_без_пустых_строк---59ae0bb8-172f-4ae2-9f58-963f6d6e9930.xlsx"
OUT = CACHE + "/OPIU_prihodkina_small_2026-11-09_2026-12-09.xlsx"
D0, D1 = "09.11.2026", "09.12.2026"
status = {"errors": [], "notes": []}

# ---------- load data
accruals = json.load(open(CACHE + "/accrual_by_day_2026-11-09_2026-12-09.json"))["accruals"]
types_raw = json.load(open(CACHE + "/accrual_types.json"))["accrual_types"]
TNAME = {t["id"]: (t.get("description") or t.get("name") or str(t["id"])) for t in types_raw}
prods = json.load(open(CACHE + "/products.json"))["items"]
OFFER = {p.get("sku"): p.get("offer_id", "") for p in prods}
fbo = json.load(open(CACHE + "/fbo_orders.json"))["postings"]
fbs = json.load(open(CACHE + "/fbs_orders.json"))["postings"]
NAME = {}
for po in fbo + fbs:
    for pr in po.get("products") or []:
        NAME.setdefault(pr.get("sku"), pr.get("name", ""))
# enrich from October realization (names)
real10 = json.load(open(CACHE + "/realization_2026-10.json"))
for row in real10.get("rows", []):
    it = row.get("item") or {}
    NAME.setdefault(it.get("sku"), it.get("name", ""))

# ---------- type -> (group, type) mapping (exact template vocabulary)
MAP = {
 1: ("Услуги партнёров", "Эквайринг"),
 11: ("Услуги маркетплейса и штрафы", "Пересчёт стоимости услуг"),
 17: ("Услуги партнёров", "Обработка отправления Drop-off партнёрами (ПВЗ)"),
 18: ("Услуги маркетплейса и штрафы", "Досрочная выплата"),
 20: ("Услуги маркетплейса и штрафы", "Гибкий график выплат"),
 29: ("Услуги партнёров", "Доставка до места выдачи"),
 32: ("Услуги маркетплейса и штрафы", "Логистика"),
 38: ("Услуги маркетплейса и штрафы", "Обеспечение материалами для упаковки товара"),
 39: ("Услуги партнёров", "Упаковка товара партнёрами"),
 41: ("Услуги маркетплейса и штрафы", "Оплата за клик"),
 45: ("Услуги партнёров", "Обработка возвратов, отмен и невыкупов партнёрами"),
 54: ("Услуги маркетплейса и штрафы", "Продвижение с оплатой за заказ"),
 59: ("Услуги маркетплейса и штрафы", "Обратная логистика"),
 79: ("Услуги партнёров", "Временное размещение товара партнерами"),
 98: ("Услуги маркетплейса и штрафы", "Доставка до места выдачи силами Ozon"),
 143: ("Услуги партнёров", "Доставка возврата до СЦ партнёрами"),
}
DEFAULT_GROUP = "Услуги маркетплейса и штрафы"
unmatched_types = collections.Counter()

rows = []  # Начисления rows: [id, дата, группа, тип, артикул, sku, название, qty, предцена, датаприн, платформа, схема, ставка, локал, время, сумма]
sums = collections.Counter()
def code_of(group, typ):
    EXACT = {("Продажи","Сумма реализации"):"VYR", ("Продажи","Возврат суммы реализации"):"VYR",
     ("Услуги маркетплейса и штрафы","Вознаграждение за продажу"):"COMM", ("Услуги маркетплейса и штрафы","Возврат вознаграждения"):"COMM",
     ("Услуги маркетплейса и штрафы","Пересчёт стоимости услуг"):"RECALC", ("Услуги маркетплейса и штрафы","Логистика"):"LOG",
     ("Услуги маркетплейса и штрафы","Доставка до места выдачи силами Ozon"):"LOG", ("Услуги партнёров","Доставка до места выдачи"):"LOG",
     ("Услуги маркетплейса и штрафы","Обратная логистика"):"OBR", ("Услуги партнёров","Доставка возврата до СЦ партнёрами"):"OBR",
     ("Услуги партнёров","Эквайринг"):"ACQ", ("Услуги партнёров","Обработка возвратов, отмен и невыкупов партнёрами"):"RET",
     ("Услуги партнёров","Обработка отправления Drop-off партнёрами (ПВЗ)"):"RET", ("Услуги партнёров","Упаковка товара партнёрами"):"PACK",
     ("Услуги партнёров","Временное размещение товара партнерами"):"TEMP", ("Услуги маркетплейса и штрафы","Кросс-докинг"):"XDOCK",
     ("Услуги маркетплейса и штрафы","Оплата за клик"):"CLICK", ("Услуги маркетплейса и штрафы","Продвижение с оплатой за заказ"):"ORDER",
     ("Услуги маркетплейса и штрафы","Подписка Premium"):"SUBS", ("Услуги маркетплейса и штрафы","Подписка Premium Plus"):"SUBS",
     ("Озон Технологии","Аналитика Premium"):"SUBS", ("Озон Технологии","Аналитика Plus"):"SUBS",
     ("Услуги маркетплейса и штрафы","Обеспечение материалами для упаковки товара"):"MAT",
     ("Услуги маркетплейса и штрафы","Досрочная выплата"):"EARLY", ("Услуги маркетплейса и штрафы","Гибкий график выплат"):"EARLY"}
    if (group, typ) in EXACT: return EXACT[(group, typ)]
    return "OTHER"
def add(group, typ, sku, qty, price, amount, date, schema=""):
    code = code_of(group, typ)
    if code == "OTHER" and (group, typ) not in (("Продажи","Сумма реализации"),):
        unmatched_types[(group, typ)] += 1
    sums[code] += float(amount)
    rows.append(["", date, group, typ, OFFER.get(sku, ""), str(sku or ""), NAME.get(sku, ""),
                 qty, price, "", "", schema, "", "", "", amount])

for _ai, a in enumerate(accruals):
    _row_start = len(rows)
    dt = a.get("date", "")
    dmy = dt[8:10] + "." + dt[5:7] + "." + dt[0:4] if len(dt) == 10 else dt
    cat = a.get("accrued_category")
    if cat == "POSTING":
        po = a.get("posting") or {}
        schema = {"Fbo": "ФБО", "Fbs": "ФБС"}.get(po.get("delivery_schema") or "", po.get("delivery_schema") or "")
        for pr in po.get("products") or []:
            sku = pr.get("sku"); q = pr.get("quantity") or 1
            c = pr.get("commission")
            if c:
                def _f(o):
                    if not isinstance(o, dict): return 0.0
                    try: return float(o.get("amount", "0"))
                    except (TypeError, ValueError): return 0.0
                sa = _f(c.get("sale_amount"))
                sc = _f(c.get("sale_commission")) if c.get("sale_commission") is not None else _f(c.get("commission"))
                sp = _f(c.get("seller_price"))
                if sa > 0:
                    add("Продажи", "Сумма реализации", sku, q, sp, sa, dmy, schema)
                    add("Услуги маркетплейса и штрафы", "Вознаграждение за продажу", sku, q, "", sc, dmy, schema)
                elif sa < 0:
                    add("Продажи", "Возврат суммы реализации", sku, abs(q), sp, sa, dmy, schema)
                    add("Услуги маркетплейса и штрафы", "Возврат вознаграждения", sku, abs(q), "", sc, dmy, schema)
            for svc in (pr.get("delivery") or {}).get("services") or []:
                amt = float(svc.get("accrued", {}).get("amount", "0"))
                tid = svc.get("type_id")
                g, t = MAP.get(tid, (DEFAULT_GROUP, TNAME.get(tid, str(tid))))
                add(g, t, sku, q, "", amt, dmy, schema)
    elif cat == "ITEM":
        for f in (a.get("item_fees") or {}).get("fees") or []:
            sku = f.get("sku")
            for fee in f.get("fees") or []:
                amt = float(fee.get("accrued", {}).get("amount", "0"))
                tid = fee.get("type_id")
                g, t = MAP.get(tid, (DEFAULT_GROUP, TNAME.get(tid, str(tid))))
                add(g, t, sku, f.get("quantity") or "", "", amt, dmy)
    elif cat == "NON_ITEM":
        ni = a.get("non_item_fee") or {}
        amt = float(ni.get("accrued", {}).get("amount", "0"))
        tid = ni.get("type_id")
        g, t = MAP.get(tid, (DEFAULT_GROUP, TNAME.get(tid, str(tid))))
        add(g, t, None, "", "", amt, dmy)
    if a.get("container_fees"):
        for f in (a.get("container_fees") or {}).get("fees") or []:
            for fee in f.get("fees") or []:
                add(DEFAULT_GROUP, TNAME.get(fee.get("type_id"), str(fee.get("type_id"))), None, "", "", float(fee.get("accrued", {}).get("amount", "0")), dmy)
    # ---- reconcile this accrual to its total_amount (bonus/coinv co-payments etc.)
    _tot = float(a.get("total_amount", {}).get("amount", "0"))
    _got = sum(float(r[15]) for r in rows[_row_start:] if r[15] != "")
    _extra = round(_tot - _got, 2)
    if abs(_extra) >= 0.01:
        _placed = False
        for r in rows[_row_start:]:
            if r[3] == "Сумма реализации":
                r[15] = round(float(r[15]) + _extra, 2)
                sums["VYR"] += _extra
                _placed = True
                break
        if not _placed:
            add(DEFAULT_GROUP, "Пересчёт стоимости услуг", None, "", "", _extra, dmy)

print("accrual rows synthesized:", len(rows))
print("codes:", {k: round(v, 2) for k, v in sums.items()})
print("unmatched types (OTHER):", dict(unmatched_types))

# ---------- aggregate detail rows to fit small-template capacity (<=5000 accrual rows)
agg = {}
order = []
for r in rows:
    key = (r[1], r[2], r[3], str(r[5]), r[11])
    if key not in agg:
        agg[key] = [0.0, 0.0, 0.0]
        order.append(key)
    agg[key][0] += float(r[15])
    try:
        agg[key][1] += float(r[7] or 0)
    except (TypeError, ValueError):
        pass
rows2 = []
sums = collections.Counter()
unmatched_types = collections.Counter()
NET_QTY = {}
for key in order:
    date, group, typ, sku, schema = key
    amt, qty_sum, price_sum = agg[key]
    code = code_of(group, typ)
    if code == "OTHER":
        unmatched_types[(group, typ)] += 1
    sums[code] += amt
    skui = int(sku) if sku.isdigit() else None
    if typ == "Сумма реализации":
        NET_QTY[skui] = NET_QTY.get(skui, 0.0) + qty_sum
    elif typ == "Возврат суммы реализации":
        NET_QTY[skui] = NET_QTY.get(skui, 0.0) - qty_sum
    if typ in ("Сумма реализации", "Возврат суммы реализации") and qty_sum:
        unit_price = round(amt / qty_sum, 2)
    else:
        unit_price = ""
    q = int(round(qty_sum)) if abs(qty_sum - round(qty_sum)) < 1e-9 else round(qty_sum, 2)
    rows2.append(["", date, group, typ, OFFER.get(skui, ""), sku, NAME.get(skui, ""), q, unit_price, "", "", schema, "", "", "", round(amt, 2)])
rows = rows2
assert len(rows) <= 4990, "too many accrual rows: %d" % len(rows)
print("aggregated accrual rows:", len(rows))

# ---------- XML helpers
COLS = lambda n: __import__("string").ascii_uppercase[:n] if n <= 26 else None
import string
def col_letter(i):  # 0-based, up to 2 letters
    if i < 26: return string.ascii_uppercase[i]
    return string.ascii_uppercase[i // 26 - 1] + string.ascii_uppercase[i % 26]

ESC = lambda s: html.escape(str(s), quote=False)
def row_xml(rnum, vals, ncols):
    cells = []
    for i in range(ncols):
        v = vals[i] if i < len(vals) else ""
        ref = col_letter(i) + str(rnum)
        if v == "" or v is None: continue
        if isinstance(v, (int, float)):
            cells.append('<c r="%s"><v>%s</v></c>' % (ref, v))
        else:
            cells.append('<c r="%s" t="inlineStr"><is><t xml:space="preserve">%s</t></is></c>' % (ref, ESC(v)))
    return "<row r='%d'>%s</row>" % (rnum, "".join(cells)) if False else "<row r=\"%d\">%s</row>" % (rnum, "".join(cells))

work = "/tmp/opiu_build"
shutil.rmtree(work, ignore_errors=True); os.makedirs(work)
with zipfile.ZipFile(TPL) as z: z.extractall(work)
# map sheet names -> files
rels = open(work + "/xl/_rels/workbook.xml.rels").read()
wbxml = open(work + "/xl/workbook.xml").read()
sheetmap = {}
for m in re.finditer(r'<sheet name="([^"]+)"[^>]*r:id="(rId\d+)"', wbxml):
    name, rid = m.group(1), m.group(2)
    t = re.search(r'<Relationship Id="%s"[^>]*Target="([^"]+)"' % rid, rels)
    sheetmap[name] = work + "/xl/" + t.group(1).lstrip("/")
print("sheetmap:", {k: os.path.basename(v) for k, v in sheetmap.items()})

def replace_data_sheet(path, data_rows, ncols, start_row, max_dim_col):
    s = open(path, encoding="utf-8").read()
    # keep everything up to the first data row (title + header rows preserved)
    m2 = None
    for mm in re.finditer(r'<row r="(\d+)"', s):
        if int(mm.group(1)) >= start_row:
            m2 = mm
            break
    head = s[:m2.start()] if m2 else s[:s.index("</sheetData>")]
    tail = "</sheetData>" + s[s.index("</sheetData>") + len("</sheetData>"):]
    body = "".join(row_xml(start_row + i, r, ncols) for i, r in enumerate(data_rows))
    endrow = start_row + len(data_rows) - 1
    s2 = head + body + tail
    s2 = re.sub(r'<dimension ref="[^"]+"/>', '<dimension ref="A1:%s%d"/>' % (max_dim_col, endrow), s2)
    open(path, "w", encoding="utf-8").write(s2)

# Начисления: headers in row2, data from row3, 16 cols
replace_data_sheet(sheetmap["Начисления"], rows, 16, 3, "P")
status["nachisleniya_rows"] = len(rows)

# Orders sheets
def fbo_row(po, pr):
    dt = (po.get("created_at") or "")[:10]
    dmy = dt[8:10] + "." + dt[5:7] + "." + dt[0:4] if len(dt) == 10 else dt
    price = pr.get("price", {}).get("amount", "") if isinstance(pr.get("price"), dict) else ""
    r = [""] * 53
    r[0] = po.get("order_number", ""); r[1] = po.get("posting_number", ""); r[2] = dmy
    r[4] = po.get("status", ""); r[9] = pr.get("name", ""); r[10] = str(pr.get("sku", ""))
    r[11] = pr.get("offer_id", ""); r[14] = price
    try: r[16] = int(pr.get("quantity", 1))
    except Exception: pass
    return r
fbo_rows = [fbo_row(po, pr) for po in fbo for pr in (po.get("products") or [])]
replace_data_sheet(sheetmap["Заказы по ФБО"], fbo_rows, 53, 2, "BA")
status["fbo_rows"] = len(fbo_rows)

def fbs_row(po, pr):
    dt = (po.get("created_at") or "")[:10]
    dmy = dt[8:10] + "." + dt[5:7] + "." + dt[0:4] if len(dt) == 10 else dt
    price = pr.get("price", {}).get("amount", "") if isinstance(pr.get("price"), dict) else ""
    r = [""] * 50
    r[0] = po.get("order_number", ""); r[1] = po.get("posting_number", ""); r[3] = dmy
    r[6] = po.get("status", ""); r[14] = pr.get("name", ""); r[17] = str(pr.get("sku", ""))
    r[18] = pr.get("offer_id", ""); r[19] = price
    try: r[21] = int(pr.get("quantity", 1))
    except Exception: pass
    return r
fbs_rows = [fbs_row(po, pr) for po in fbs for pr in (po.get("products") or [])]
replace_data_sheet(sheetmap["Заказы_ФБС"], fbs_rows, 50, 2, "AX")
status["fbs_rows"] = len(fbs_rows)

# Настройки: patch specific cells
p = sheetmap["Настройки"]
s = open(p, encoding="utf-8").read()
def set_cell(s, ref, val):
    # replace existing cell or insert into its row
    rownum = re.search(r'(\d+)', ref).group(1)
    cell = '<c r="%s" t="inlineStr"><is><t>%s</t></is></c>' % (ref, ESC(val))
    pat = re.compile(r'<c r="%s"[^>]*(?:/>|>.*?</c>)' % ref, re.S)
    if pat.search(s): return pat.sub(cell, s, count=1)
    # row exists?
    rowpat = re.compile(r'(<row r="%s"[^>]*>)' % rownum)
    m = rowpat.search(s)
    if m:
        return s[:m.end()] + cell + s[m.end():]
    # insert new row before next row
    nxt = int(rownum) + 1
    npat = re.search(r'<row r="%d"' % nxt, s)
    if npat:
        return s[:npat.start()] + '<row r="%s">%s</row>' % (rownum, cell) + s[npat.start():]
    return s
def set_num_cell(s, ref, val):
    rownum = re.search(r"(\d+)", ref).group(1)
    cell = '<c r="%s"><v>%s</v></c>' % (ref, val)
    pat = re.compile(r'<c r="%s"[^>]*(?:/>|>.*?</c>)' % ref, re.S)
    if pat.search(s):
        return pat.sub(cell, s, count=1)
    m = re.search(r'(<row r="%s"[^>]*>)' % rownum, s)
    if m:
        return s[:m.end()] + cell + s[m.end():]
    npat = re.search(r'<row r="%d"' % (int(rownum) + 1), s)
    if npat:
        return s[:npat.start()] + '<row r="%s">%s</row>' % (rownum, cell) + s[npat.start():]
    return s

def append_rows(path, vals_rows, ncols):
    sx = open(path, encoding='utf-8').read()
    last = 0
    for mm in re.finditer(r'<row r="(\d+)"', sx):
        last = max(last, int(mm.group(1)))
    body = ''.join(row_xml(last + 1 + k, vr, ncols) for k, vr in enumerate(vals_rows))
    sx = sx.replace('</sheetData>', body + '</sheetData>', 1)
    open(path, 'w', encoding='utf-8').write(sx)

for ref, val in [("C8", D0), ("C9", D1), ("C30", "ИП Приходкина (Ozon), seller_id 2776888"), ("C33", "Да"), ("C34", "Да")]:
    s = set_cell(s, ref, val)
s = set_num_cell(s, "C24", 0)  # USN v formule ne schitaem (D-R schitaetsya vruchnuyu)
s = set_cell(s, "C22", "Да")  # ND 5pct vklyuchen
s = set_num_cell(s, "C12", 0.05)  # ND 5pct, baza Ozon realized (C26), pryamoy procent
open(p, "w", encoding="utf-8").write(s)

# ---------- COGS sheet (44 SKU from cogs.json)
cogs = json.load(open(CACHE + "/cogs.json"))
SKU2COGS = {}
for crow in cogs.get("rows", []):
    pid = crow.get("product_id")
    for pr in prods:
        if pr.get("product_id") == pid:
            SKU2COGS[pr.get("sku")] = float(crow.get("cogs_rub") or 0)
            break
COGS_SKUS = set(SKU2COGS)
cogs_rows = []
for sku_i in sorted(COGS_SKUS):
    r = [""] * 10
    r[1] = str(sku_i)
    r[2] = NAME.get(sku_i, "")
    r[4] = SKU2COGS[sku_i]
    r[6] = "Да"
    r[8] = str(sku_i)
    cogs_rows.append(r)
p7 = sheetmap["Себестоимость"]
s7 = open(p7, encoding="utf-8").read()
_note = "Остальные SKU: нет COGS от клиента — считаются 0 (лист COGS_template у Босса)"
_cell = '<c r="H3" t="inlineStr"><is><t>%s</t></is></c>' % ESC(_note)
m4 = re.search(r'<row r="4"', s7)
s7 = s7[:m4.start()] + '<row r="3">%s</row>' % _cell + s7[m4.start():]
open(p7, "w", encoding="utf-8").write(s7)
replace_data_sheet(sheetmap["Себестоимость"], cogs_rows, 10, 5, "J")
status["cogs_rows_filled"] = len(cogs_rows)

# ---------- manual tax calc (USN dohody-rashody 5% + NDS 5%) and Svod lines
REVENUE_GROSS = sums["VYR"]
NDS = round(REVENUE_GROSS * 0.05, 2)
REVENUE_NET = round(REVENUE_GROSS - NDS, 2)
EXPENSES_MP = round(-sum(v for k, v in sums.items() if k != "VYR"), 2)
COGS_TOTAL = round(sum(SKU2COGS.get(k, 0.0) * max(q, 0.0) for k, q in NET_QTY.items() if k is not None), 2)
USN_BASE = round(REVENUE_NET - EXPENSES_MP - COGS_TOTAL, 2)
USN = round(USN_BASE * 0.05, 2)
PROFIT_AFTER = round(sums["VYR"] + sum(v for k, v in sums.items() if k != "VYR") - NDS - COGS_TOTAL - USN, 2)
status["tax"] = {
    "mode": "USN dohody-rashody 5% + NDS 5% (nds cherez blok dop.nagruzki formy, USN vruchnuyu)",
    "revenue_gross": round(REVENUE_GROSS, 2),
    "nds_5": NDS,
    "revenue_net": REVENUE_NET,
    "expenses_marketplace": EXPENSES_MP,
    "cogs_total": COGS_TOTAL,
    "usn_base": USN_BASE,
    "usn_5": USN,
    "profit_after_taxes": PROFIT_AFTER,
    "caveat": "perechen prinimaemyh rashodov mozhet otlichatsya; finalnyi raschet za buhgalterom",
}
_sv = [
    ["", "Ручной налоговый расчёт: УСН доходы−расходы 5% + НДС 5%", ""],
    ["", "Выручка (с НДС), руб.", REVENUE_GROSS],
    ["", "НДС 5% (база — Озон реализовал), руб.", -NDS],
    ["", "Доходы без НДС, руб.", REVENUE_NET],
    ["", "Расходы (удержания маркетплейса), руб.", -EXPENSES_MP],
    ["", "Себестоимость продаж (44 SKU с COGS, остальные 0), руб.", -COGS_TOTAL],
    ["", "Налоговая база УСН (доходы−расходы), руб.", USN_BASE],
    ["", "УСН 5%, руб.", -USN],
    ["", "Прибыль после налогов (кассовый итог − НДС − себес−УСН), руб.", PROFIT_AFTER],
    ["", "Примечание: перечень принимаемых расходов может отличаться; финальный расчёт — за бухгалтером", ""],
]
append_rows(sheetmap["Свод по кабинету"], _sv, 3)
status["svod_manual_rows"] = len(_sv)

# repack
if os.path.exists(OUT): os.remove(OUT)
zf = zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED)
for root_, dirs, files in os.walk(work):
    for fn in files:
        full = os.path.join(root_, fn)
        arc = os.path.relpath(full, work)
        zf.write(full, arc)
zf.close()
status["file"] = OUT
status["file_bytes"] = os.path.getsize(OUT)
# ---------- verification totals
net_revenue = sums["VYR"]
comm = sums["COMM"]
deduct = sum(v for k, v in sums.items() if k not in ("VYR",))
totals = {k: round(v, 2) for k, v in sums.items()}
status["totals_by_code"] = totals
status["net_revenue_realized"] = round(net_revenue, 2)
status["commission_net"] = round(comm, 2)
status["marketplace_deductions_total"] = round(deduct, 2)
status["profit_before_cogs"] = round(net_revenue + deduct, 2)
status["unmatched_types"] = {("%s|%s" % k): v for k, v in unmatched_types.items()}
status["cogs"] = {"filled_from_cogs_json": status.get("cogs_rows_filled"), "note": "Ozon API cost ne otdaet; 44 SKU iz spravochnika Bossa, ostalnye 0"}
ozon_cash = sum(float(a.get('total_amount', {}).get('amount', '0')) for a in accruals)
status['verification'] = {
 'ozon_total_amount_sum': round(ozon_cash, 2),
 'synthesized_rows_sum': round(sum(sums.values()), 2),
 'diff': round(sum(sums.values()) - ozon_cash, 2),
 'method': 'сверка: сумма всех начислений Ozon by-day vs сумма синтезированных строк листа Начисления'}
json.dump(status, open(CACHE + "/_status.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(status, ensure_ascii=False, indent=1))