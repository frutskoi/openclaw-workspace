#!/usr/bin/env python3
"""
Анализ воронки WB Приходкина по SKU (30.11–09.12)
"""
import json, os, openpyxl
from datetime import datetime
from collections import defaultdict

BASE = "/home/clawd/.openclaw/workspace"
CACHE = f"{BASE}/memory/cache/wb_prihodkina"
REPORT_DIR = f"{BASE}/memory/cache/reports"
os.makedirs(REPORT_DIR, exist_ok=True)

with open(f"{CACHE}/sales.json") as f: sales = json.load(f)
with open(f"{CACHE}/orders.json") as f: orders = json.load(f)
with open(f"{CACHE}/stocks_wb.json") as f: stocks = json.load(f)
with open(f"{CACHE}/cogs.json") as f: cogs = json.load(f)
with open(f"{CACHE}/cards.json") as f: cards = json.load(f)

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

# SKU stats
sku_stats = defaultdict(lambda: {"orders": 0, "sales": 0, "revenue": 0, "cost": 0})
for o in orders_p:
    sku = o.get("nmId")
    sku_stats[sku]["orders"] += 1
for s in sales_p:
    if not s.get("isCancel", False):
        sku = s.get("nmId")
        sku_stats[sku]["sales"] += 1
        sku_stats[sku]["revenue"] += s.get("finishedPrice", 0)

cogs_map = {r["nmID"]: r["cogs_rub"] for r in cogs.get("rows", [])}
for sku, st in sku_stats.items():
    st["cost"] = cogs_map.get(sku, 0) * st["sales"]
    st["buyout_rate"] = st["sales"] / st["orders"] if st["orders"] > 0 else 0
    st["avg_price"] = st["revenue"] / st["sales"] if st["sales"] > 0 else 0
    st["profit"] = st["revenue"] - st["cost"]

# Stocks
stock_map = defaultdict(int)
for item in stocks.get("data", {}).get("items", []):
    stock_map[item.get("nmId", 0)] += item.get("quantity", 0)

for sku, st in sku_stats.items():
    st["stock"] = stock_map.get(sku, 0)
    st["daily_sales"] = st["sales"] / 10  # 10 days
    st["days_of_stock"] = st["stock"] / st["daily_sales"] if st["daily_sales"] > 0 else 999

# ABC analysis
sorted_sku = sorted(sku_stats.items(), key=lambda x: x[1]["revenue"], reverse=True)
total_rev = sum(s["revenue"] for s in sku_stats.values())
cum = 0
for sku, st in sorted_sku:
    cum += st["revenue"]
    st["abc"] = "A" if cum/total_rev <= 0.8 else ("B" if cum/total_rev <= 0.95 else "C")

# Top problems
problems = []
for sku, st in sorted_sku:
    issues = []
    if st["orders"] > 10 and st["buyout_rate"] < 0.6:
        issues.append(f"Low buyout {st['buyout_rate']:.1%}")
    if st["days_of_stock"] > 60:
        issues.append(f"Overstock {st['days_of_stock']:.0f} days")
    if st["days_of_stock"] < 7 and st["sales"] > 5:
        issues.append(f"Stockout risk {st['days_of_stock']:.0f} days")
    if st["cost"] == 0 and st["sales"] > 0:
        issues.append("No COGS")
    if issues:
        problems.append({"sku": sku, "orders": st["orders"], "sales": st["sales"], 
                        "buyout": st["buyout_rate"], "revenue": st["revenue"],
                        "abc": st["abc"], "issues": issues})

# Top 5 proposals
proposals = []
# 1. Low buyout SKUs
low_buyout = [p for p in problems if "Low buyout" in " ".join(p["issues"])]
if low_buyout:
    proposals.append({"priority": "HIGH", "action": "Improve cards/pricing for low buyout SKUs", 
                     "skus": [p["sku"] for p in low_buyout[:5]], "impact": "Increase buyout rate to >70%"})

# 2. Stockout risk
stockout = [p for p in problems if "Stockout" in " ".join(p["issues"])]
if stockout:
    proposals.append({"priority": "HIGH", "action": "Replenish stock for fast-moving SKUs",
                     "skus": [p["sku"] for p in stockout[:5]], "impact": "Prevent lost sales"})

# 3. Overstock
overstock = [p for p in problems if "Overstock" in " ".join(p["issues"])]
if overstock:
    proposals.append({"priority": "MEDIUM", "action": "Run promotions/clearance for overstocked SKUs",
                     "skus": [p["sku"] for p in overstock[:5]], "impact": "Free up capital"})

# 4. Missing COGS
no_cogs = [p for p in problems if "No COGS" in " ".join(p["issues"])]
if no_cogs:
    proposals.append({"priority": "MEDIUM", "action": "Add COGS to reference for accurate P&L",
                     "skus": [p["sku"] for p in no_cogs[:10]], "impact": "Accurate profitability"})

# 5. Low margin A-items
low_margin_a = [(sku, st) for sku, st in sorted_sku if st["abc"] == "A" and st["profit"] < st["revenue"] * 0.15]
if low_margin_a:
    proposals.append({"priority": "HIGH", "action": "Review pricing/costs for low-margin A-SKUs",
                     "skus": [sku for sku, _ in low_margin_a[:5]], "impact": "Protect main revenue stream"})

# Save Excel
wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Воронка по SKU"
headers = ["SKU", "Заказы", "Выкупы", "Buyout rate", "Выручка", "Себес", "Прибыль", "Маржа", "Остаток", "Days of stock", "ABC", "Проблемы"]
for c, h in enumerate(headers, 1):
    ws.cell(row=1, column=c, value=h)
for i, (sku, st) in enumerate(sorted_sku, 2):
    ws.cell(row=i, column=1, value=sku)
    ws.cell(row=i, column=2, value=st["orders"])
    ws.cell(row=i, column=3, value=st["sales"])
    ws.cell(row=i, column=4, value=round(st["buyout_rate"], 3))
    ws.cell(row=i, column=5, value=st["revenue"])
    ws.cell(row=i, column=6, value=st["cost"])
    ws.cell(row=i, column=7, value=st["profit"])
    ws.cell(row=i, column=8, value=round(st["profit"]/st["revenue"], 3) if st["revenue"] else 0)
    ws.cell(row=i, column=9, value=st["stock"])
    ws.cell(row=i, column=10, value=round(st["days_of_stock"], 1))
    ws.cell(row=i, column=11, value=st["abc"])
    ws.cell(row=i, column=11, value="; ".join([i for i in ["Low buyout" if st["buyout_rate"]<0.6 else "", 
        "Overstock" if st["days_of_stock"]>60 else "", "Stockout risk" if st["days_of_stock"]<7 else "",
        "No COGS" if st["cost"]==0 and st["sales"]>0 else ""] if i))

ws2 = wb.create_sheet("Топ проблем")
ws2.append(["SKU", "Заказы", "Выкупы", "Buyout", "Выручка", "ABC", "Проблемы"])
for p in problems[:20]:
    ws2.append([p["sku"], p["orders"], p["sales"], round(p["buyout"], 3), p["revenue"], p["abc"], "; ".join(p["issues"])])

ws3 = wb.create_sheet("Предложения")
ws3.append(["Приоритет", "Действие", "SKU", "Ожидаемый эффект"])
for prop in proposals:
    ws3.append([prop["priority"], prop["action"], ", ".join(map(str, prop["skus"])), prop["impact"]])

out_path = f"/home/clawd/.openclaw/workspace/memory/cache/reports/prihodkina_wb_funnel.xlsx"
wb.save(out_path)
print(f"Saved funnel report: {out_path}")

# JSON summary
summary = {
    "total_sku": len(sku_stats),
    "total_orders": sum(s["orders"] for s in sku_stats.values()),
    "total_sales": sum(s["sales"] for s in sku_stats.values()),
    "avg_buyout": sum(s["buyout_rate"] for s in sku_stats.values())/len(sku_stats) if sku_stats else 0,
    "problems_count": len(problems),
    "proposals": proposals,
}
with open(f"/home/clawd/.openclaw/workspace/memory/cache/reports/prihodkina_wb_funnel.json", "w") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)

print("Funnel analysis done!")
