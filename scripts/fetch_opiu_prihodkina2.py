#!/usr/bin/env python3
"""Full fetch: by-day accruals (period, paginated) + realization Oct/Nov/Dec. stdlib only."""
import json, os, time, datetime, urllib.request, urllib.error
BASE = "https://api-seller.ozon.ru"; WS = "/home/clawd/.openclaw/workspace"
CACHE = os.path.join(WS, "memory/cache/ozon_prihodkina")
cfg = json.load(open(WS + "/memory/cache/mp_keys.json"))["ozon_prihodkina"]
CI = str(cfg["seller_id"]); AK = cfg["seller_api"]
def call(path, body, max_tries=5):
    data = json.dumps(body).encode(); pause = 0.12
    for attempt in range(1, max_tries + 1):
        time.sleep(pause)
        req = urllib.request.Request(BASE + path, data=data, method="POST")
        req.add_header("Client-Id", CI); req.add_header("Api-Key", AK); req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            bt = e.read().decode(errors="replace")[:400]
            if e.code == 429 and attempt < max_tries:
                ra = e.headers.get("retry-after") or "5"
                try: pause = max(float(ra), 1.0)
                except ValueError: pause = 5.0
                continue
            err = {"endpoint": path, "status": e.code, "body": bt}
            open(os.path.join(CACHE, "_errors.jsonl"), "a").write(json.dumps(err) + "\n")
            return {"__error__": err}
        except Exception as e:
            if attempt == max_tries: return {"__error__": {"endpoint": path, "status": None, "body": str(e)[:400]}}
            time.sleep(2 * attempt)
status = {}
# by-day with pagination
all_rows = []; errs = []; d = datetime.date(2026, 11, 9)
end = datetime.date(2026, 12, 9)
days = 0
while d <= end:
    ds = d.isoformat(); last = ""; n_day = 0
    while True:
        r = call("/v1/finance/accrual/by-day", {"date": ds, "limit": 1000, "last_id": int(last) if last else None})
        if "__error__" in r: errs.append({"day": ds, "err": r["__error__"]}); break
        accs = r.get("accruals", []); all_rows.extend(accs); n_day += len(accs)
        new_last = r.get("last_id") or ""
        if not accs or len(accs) < 1000 or (new_last and str(new_last) == str(last)):
            # last_id present even on short pages; use it to continue
            if len(accs) >= 1000 or (new_last and str(new_last) != str(last) and n_day and len(accs)):
                pass
            break
        last = new_last
    days += 1; d += datetime.timedelta(days=1)
    if days % 10 == 0: print("days done:", days, "rows:", len(all_rows), flush=True)
json.dump({"accruals": all_rows, "errors": errs}, open(os.path.join(CACHE, "accrual_by_day_2026-11-09_2026-12-09.json"), "w"), ensure_ascii=False)
status["accrual_by_day"] = {"rows": len(all_rows), "errors": errs}
# realization months
for m in (10, 11, 12):
    rows = []; page = 0; hdr = {}; errs2 = []
    while True:
        r = call("/v2/finance/realization", {"year": 2026, "month": m, "page": page, "page_size": 1000})
        if "__error__" in r: errs2.append(r["__error__"]); break
        res = r.get("result", {})
        hdr = res.get("header", hdr)
        got = res.get("rows", [])
        if not got: break
        rows.extend(got); page += 1
        if len(got) < 1000 or page > 50: break
    fn = os.path.join(CACHE, "realization_2026-%02d.json" % m)
    json.dump({"header": hdr, "rows": rows, "errors": errs2}, open(fn, "w"), ensure_ascii=False)
    status["realization_2026-%02d" % m] = {"rows": len(rows), "errors": errs2, "report_number": hdr.get("number", "")}
    print("month", m, len(rows), flush=True)
json.dump(status, open(os.path.join(CACHE, "_fetch_opiu_status.json"), "w"), ensure_ascii=False, indent=1)
print("DONE accruals:", len(all_rows), "errs:", errs)