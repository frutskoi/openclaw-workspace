#!/usr/bin/env python3
"""
ОПиУ WB v6 форма — полное заполнение по форме Малого шаблона Ozon
ИП Приходкина, WB, период 30.11–09.12.2026
Налог: УСН 5% доходы-расходы + НДС 5%
"""
import json, os, sys, urllib.request, time, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from datetime import datetime

BASE = "/home/clawd/.openclaw/workspace"
CACHE = f"{BASE}/memory/cache/wb_prihodkina"
REPORT_DIR = f"{BASE}/memory/cache/reports"
os.makedirs(REPORT_DIR, exist_ok=True)

with open(f"{BASE}/memory/cache/mp_keys.json") as f:
    TOKEN = json.load(f)["wb_prihodkina"]["token"]

HEADERS = {"Authorization": TOKEN, "Content-Type": "application/json"}

def api_get(url, tries=5):
    for i in range(tries):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("X-RateLimit-Retry", 30))
                time.sleep(min(wait, 120))
                continue
            raise
    raise RuntimeError(f"API failed: {url}")

# 1. Load data
print("Loading cached data...")
with open(f"{CACHE}/sales.json") as f: sales = json.load(f)
with open(f"{CACHE}/orders.json") as f: orders = json.load(f)
with open(f"{CACHE}/stocks_wb.json") as f: stocks = json.load(f)
with open(f"{CACHE}/cogs.json") as f: cogs_data = json.load(f)

period_start = datetime(2026, 11, 30)
period_end = datetime(2026, 12, 9, 23, 59, 59)

def in_period(date_str):
    try:
        d = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
        return datetime(2026, 11, 30) <= d <= datetime(2026, 12, 9, 23, 59, 59)
    except:
        return False

sales_p = [s for s in sales if in_period(s.get("date", "")) and not s.get("isCancel", False)]
orders_p = [o for o in orders if in_period(o.get("in_process_at", o.get("date", "")))]
print(f"Period sales: {len(sales_p)}, orders: {len(orders_p)}")

# 2. Advertising
print("Fetching advertising...")
adv_total = 0
try:
    camps = api_get("https://advert-api.wildberries.ru/adv/v1/promotion/count")
    if camps and "adverts" in camps:
        for camp in camps["adverts"][:30]:
            try:
                stats = api_get(f"https://advert-api.wildberries.ru/adv/v1/fullstats?id={camp['id']}&dateFrom=2026-11-30&dateTo=2026-12-09")
                if stats:
                    for s in stats:
                        adv_total += s.get("sum", 0) or s.get("cost", 0) or s.get("spent", 0) or 0
            except:
                pass
except Exception as e:
    print(f"Advert API error: {e}")

print(f"Advertising total: {adv_total:.2f}")

# 3. COGS map
with open(f"{CACHE}/cogs.json") as f: cogs_data = json.load(f)
cogs_map = {r["nmID"]: r["cogs_rub"] for r in cogs_data.get("rows", [])}
print(f"COGS entries: {len(cogs_map)}")

# 4. Compute aggregates
revenue = sum(s.get("finishedPrice", 0) for s in sales_p)
commission = sum(s.get("totalPrice", 0) - s.get("forPay", 0) for s in sales_p)
# Use stats for logistics/fees if available, else estimate
logistics = sum(s.get("deliveryRub", 0) + s.get("returnDeliveryRub", 0) for s in sales_p)

revenue_vat = revenue
nds = round(revenue_vat * 0.05, 2)
revenue_net = revenue_vat - nds
cogs_total = sum(cogs_map.get(s.get("nmId"), 0) for s in sales_p)
adv_total = 0  # will add if we have it

expenses = commission + adv_total  # logistics included in commission diff
# For WB, let's use forPay as net revenue after commission
net_revenue = sum(s.get("forPay", 0) for s in sales_p)
cogs_total = sum(cogs_map.get(s.get("nmId"), 0) for s in sales_p)

# Tax calc: УСН 5% дох-расх
revenue_vat = revenue
nds = round(revenue_vat * 0.05, 2)
revenue_net = revenue_vat - nds
expenses = commission + adv_total  # commission includes logistics in WB model
tax_base = revenue_net - expenses - cogs_total
usn = round(max(tax_base, 0) * 0.05, 2)
profit = revenue_net - expenses - cogs_total - usn

print(f"Revenue: {revenue_vat:.2f}, Commission: {commission:.2f}, Adv: {adv_total:.2f}")
print(f"Revenue net: {revenue_net:.2f}, COGS: {cogs_total:.2f}, Expenses: {expenses:.2f}")
print(f"Tax base: {tax_base:.2f}, USN: {usn:.2f}, Profit: {profit:.2f}")

# 5. Load template
template_path = "/home/clawd/.openclaw/workspace/media/inbound/openclaw-staged-12c0c8f2-056e-48ae-ad07-506249ac96f1/input-Шаблон_ОПиУ_Ozon_Малый_200_SKU_без_пустых_строк---59ae0bb8-172f-4ae2-9f58-963f6d6e9930.xlsx"
wb = openpyxl.load_workbook(template_path)

# Helper to clear sheet data (skip merged cells)
def clear_sheet_data(ws, start_row=2):
    for row in ws.iter_rows(min_row=start_row, max_row=ws.max_row, max_col=ws.max_column):
        for cell in row:
            if not isinstance(cell, openpyxl.cell.MergedCell):
                cell.value = None

# Fill Настройки
ws_set = wb["Настройки"]
updates = {
    "C2": "ИП Приходкина (WB)",
    "C3": "2026-11-30",
    "C4": "2026-12-09",
    "C5": "WB",
    "C6": "Да",
    "C7": "Да",
    "C8": "Нет",
    "C12": 5,  # НДС %
    "C13": 5,  # УСН % дох-расх
}
for cell_ref, val in updates.items():
    ws_set[cell_ref] = val

# Начисления sheet
ws_ops = wb["Начисления"] if "Начисления" in wb.sheetnames else wb.create_sheet("Начисления")
clear_sheet_data(ws_ops)
# Header row assumed row 1
row = 2
data = [
    ("Выручка (с НДС)", revenue),
    ("Комиссия WB", -commission),
    ("Реклама", -adv_total),
]
for label, val in data:
    ws_ops.cell(row=row, column=1, value=label)
    ws_ops.cell(row=row, column=3, value=val)
    row += 1

# Себестоимость
with open(f"{CACHE}/cogs.json") as f: cogs_data = json.load(f)
cogs_map = {r["nmID"]: r["cogs_rub"] for r in cogs_data.get("rows", [])}
ws_cogs = wb["Себестоимость"] if "Себестоимость" in wb.sheetnames else wb.create_sheet("Себестоимость")
clear_sheet_data(ws_cogs)
row = 2
for nmID, cost in cogs_map.items():
    ws_cogs.cell(row=row, column=1, value=nmID)
    ws_cogs.cell(row=row, column=2, value=cost)
    row += 1
# Missing
missing = [s for s in sales if in_period(s.get("date", "")) and not s.get("isCancel", False) and s.get("nmId") not in cogs_map]
for m in missing[:20]:
    ws_cogs.cell(row=row, column=1, value=m.get("nmId"))
    ws_cogs.cell(row=row, column=5, value="Нет COGS от клиента")
    row += 1

# Свод по кабинету
ws_sum = wb["Свод по кабинету"] if "Свод по кабинету" in wb.sheetnames else wb.create_sheet("Свод по кабинету")
clear_sheet_data(ws_sum)

revenue_vat = revenue
nds = round(revenue_vat * 0.05, 2)
revenue_net = revenue_vat - nds
cogs_total = sum(cogs_map.get(s.get("nmId"), 0) for s in sales if in_period(s.get("date", "")) and not s.get("isCancel", False))
commission_total = commission
expenses_total = commission + adv_total
tax_base = revenue_net - commission_total - adv_total - cogs_total
usn = round(max(tax_base, 0) * 0.05, 2)
profit = revenue_net - commission_total - adv_total - cogs_total - usn

data = [
    ("Выручка (с НДС)", revenue),
    ("НДС 5%", -nds),
    ("Доходы без НДС", revenue_net),
    ("Комиссия WB", -commission),
    ("Реклама", -adv_total),
    ("Себестоимость", -cogs_total),
    ("УСН 5% (дох-расх)", -usn),
    ("Прибыль после налогов", profit),
]
for i, (label, val) in enumerate(data, 2):
    ws_sum.cell(row=i, column=1, value=label)
    ws_sum.cell(row=i, column=2, value=val)

# Save
out_path = "/home/clawd/.openclaw/workspace/memory/cache/reports/prihodkina_opiu_wb_form_v6.xlsx"
wb.save(out_path)
print(f"Saved: {out_path}")
print(f"Revenue: {revenue:.2f}, Profit: {profit:.2f}")

# JSON
summary = {
    "period": "2026-11-30..2026-12-09",
    "revenue": revenue,
    "nds": nds,
    "commission": commission,
    "adv": adv_total,
    "cogs": cogs_total,
    "usn": usn,
    "profit": profit,
    "sales_count": len([s for s in sales if in_period(s.get("date", "")) and not s.get("isCancel", False)]),
    "orders_count": len([o for o in orders if in_period(o.get("in_process_at", o.get("date", "")))]),
}
with open("/home/clawd/.openclaw/workspace/memory/cache/reports/prihodkina_wb_opiu_v6.json", "w") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)
print("Done!")
