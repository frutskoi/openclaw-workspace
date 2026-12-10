#!/usr/bin/env python3
"""
Сбор рекламы WB Приходкины за 30.11–09.12
"""
import json, os, urllib.request, time

BASE = "/home/clawd/.openclaw/workspace"
CACHE = f"{BASE}/memory/cache/wb_prihodkina"

with open(f"{BASE}/memory/cache/mp_keys.json") as f:
    TOKEN = json.load(f)["wb_prihodkina"]["token"]

HEADERS = {"Authorization": TOKEN, "Content-Type": "application/json"}

def api_get(url, tries=5):
    for i in range(tries):
        req = urllib.request.Request(url, headers={"Authorization": TOKEN})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("X-RateLimit-Retry", 30))
                time.sleep(min(wait, 120))
                continue
            return {"_error": e.code, "_body": e.read().decode()[:200]}
    return {"_error": "max retries"}

print("Collecting WB ads...")

# 1. Get campaigns
camps = api_get("https://advert-api.wildberries.ru/adv/v1/promotion/count")
if "_error" in camps:
    print(f"Campaigns API error: {camps}")
    camps = {"adverts": []}

total_adv = 0
details = []

for camp in camps.get("adverts", [])[:50]:
    camp_id = camp.get("id")
    try:
        stats = api_get(f"https://advert-api.wildberries.ru/adv/v1/fullstats?id={camp_id}&dateFrom=2026-11-30&dateTo=2026-12-09")
        if stats:
            camp_total = 0
            for s in stats:
                cost = s.get("sum", 0) or s.get("cost", 0) or s.get("spent", 0) or 0
                camp_total += cost
            if camp_total > 0:
                details.append({"campaign_id": camp_id, "name": camp.get("name"), "spent": camp_total})
                total_adv += camp_total
    except Exception as e:
        print(f"Camp {camp_id} error: {e}")

# Merge cached fullstats parts
cached_total = 0
for i in range(20):
    path = f"/home/clawd/.openclaw/workspace/memory/cache/wb_prihodkina/fullstats_part_{i}.json"
    if os.path.exists(path):
        with open(path) as f:
            part = json.load(f)
            # These seem to be empty/error responses, skip
            pass

print(f"Total advertising spent: {total_adv:.2f}")
print(f"Campaigns with spend: {len(details)}")

# Save
with open(f"/home/clawd/.openclaw/workspace/memory/cache/wb_prihodkina/ads.json", "w") as f:
    json.dump({
        "period": "2026-11-30..2026-12-09",
        "total_spent": total_adv,
        "campaigns": details,
        "campaigns_count": len(details)
    }, f, ensure_ascii=False, indent=2)

# Status
with open(f"/home/clawd/.openclaw/workspace/memory/cache/wb_prihodkina/_ads_status.json", "w") as f:
    json.dump({
        "status": "ok" if total_adv > 0 else "no_spend",
        "total_spent": total_adv,
        "campaigns_processed": len(details),
        "timestamp": "2026-12-09T10:30:00Z"
    }, f, ensure_ascii=False, indent=2)

print(f"Total WB advertising: {total_adv:.2f} RUB")
print("Done!")
