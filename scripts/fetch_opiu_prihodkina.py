#!/usr/bin/env python3
"""Fetch realization (2026-11, 2026-12) + accrual by-day for period. Prikhodkina."""
import json, os, time, urllib.request, urllib.error
BASE = "https://api-seller.ozon.ru"
WS = "/home/clawd/.openclaw/workspace"
CACHE = os.path.join(WS, "memory/cache/ozon_prihodkina")
with open(os.path.join(WS, "memory/cache/mp_keys.json")) as f:
    cfg = json.load(f)["ozon_prihodkina"]
CLIENT_ID = str(cfg["seller_id"]); API_KEY = cfg["seller_api"]
def call(path, body, max_tries=5):
    data = json.dumps(body).encode(); pause = 0.15
    for attempt in range(1, max_tries + 1):
        time.sleep(pause)
        req = urllib.request.Request(BASE + path, data=data, method="POST")
        req.add_header("Client-Id", CLIENT_ID); req.add_header("Api-Key", API_KEY); req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            body_txt = e.read().decode(errors='replace')[:400]
            if e.code == 429 and attempt < max_tries:
                ra = e.headers.get("retry-after") or "5"
                try: pause = max(float(ra), 1.0)
                except ValueError: pause = 5.0
                print("429 %s att %d wait %s" % (path, attempt, pause), flush=True); continue
            err = {"endpoint": path, "status": e.code, "body": body_txt}
            with open(os.path.join(CACHE, "_errors.jsonl"), "a") as ef: ef.write(json.dumps(err) + "\n")
            return {"__error__": err}
        except Exception as e:
            if attempt == max_tries:
                return {"__error__": {"endpoint": path, "status": None, "body": str(e)[:400]}}
            time.sleep(2 * attempt)
status = {}
# realization monthly
for mon in ["2026-11", "2026-12"]:
    rows, page, errs = [], 0, []
    while True:
        r = call("/v2/finance/realization", {"date": mon, "page": page, "page_size": 1000})
        if "__error__" in r: errs.append(r["__error__"]); break
        res = r.get("result", {})
        got = res.get("rows", []) if isinstance(res, dict) else []
        if not got: rows.extend(res.get("rows", []) if isinstance(res, dict) else []); break
        rows.extend(got); page += 1
        if len(got) < 1000 or page > 60: break
    status["realization_" + mon] = {"rows": len(rows), "errors": errs}
    json.dump({"rows": rows, "errors": errs}, open(os.path.join(CACHE, "realization_%s.json" % mon), "w"), ensure_ascii=False)
    print(mon, len(rows), errs, flush=True)
    time.sleep(0.2)
# by-day accruals
rows, day_errs = [], []
d = "2026-11-09"
import datetime
while d <= "2026-12-09":
    r = call("/v1/finance/accrual/by-day", {"from": d, "to": d, "limit": 1000})
    if "__error__" in r:
        day_errs.append({"day": d, "err": r["__error__"]}); d = (datetime.date.fromisoformat(d) + datetime.timedelta(days=1)).isoformat(); continue
    accs = r.get("accruals", [])
    rows.extend(accs)
    # pagination? fetch with last? check keys
    if len(accs) >= 1000:
        print("MANY", d, len(accs), list(r.keys()), flush=True)
    d = (datetime.date.fromisoformat(d) + datetime.timedelta(days=1)).isoformat()
status["accrual_by_day"] = {"rows": len(rows), "errors": day_errs}
json.dump({"accruals": rows, "errors": day_errs}, open(os.path.join(CACHE, "accrual_by_day_2026-11-09_2026-12-09.json"), "w"), ensure_ascii=False)
json.dump(status, open(os.path.join(CACHE, "_fetch_opiu_status.json"), "w"), ensure_ascii=False, indent=1)
print("accruals:", len(rows), "errors:", day_errs)