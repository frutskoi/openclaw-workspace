#!/usr/bin/env python3
"""Ozon collector for IP Prikhodkin (seller_id 2776888). stdlib only."""
import json, os, time, urllib.request, urllib.error
from datetime import date

BASE = "https://api-seller.ozon.ru"
WS = "/home/clawd/.openclaw/workspace"
CACHE = os.path.join(WS, "memory/cache/ozon_prihodkina")
os.makedirs(CACHE, exist_ok=True)

with open(os.path.join(WS, "memory/cache/mp_keys.json")) as f:
    cfg = json.load(f)["ozon_prihodkina"]
CLIENT_ID = str(cfg["seller_id"])
API_KEY = cfg["seller_api"]

def call(path, body, max_tries=5):
    data = json.dumps(body).encode()
    pause = 0.12
    for attempt in range(1, max_tries + 1):
        time.sleep(pause)
        req = urllib.request.Request(BASE + path, data=data, method="POST")
        req.add_header("Client-Id", CLIENT_ID)
        req.add_header("Api-Key", API_KEY)
        req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            body_txt = e.read().decode(errors="replace")[:500]
            if e.code == 429 and attempt < max_tries:
                ra = e.headers.get("retry-after") or e.headers.get("X-Ozon-RateLimit-Second-Limit") or "5"
                try: pause = max(float(ra), 1.0)
                except ValueError: pause = 5.0
                print("429 on %s, attempt %d, wait %ss" % (path, attempt, pause), flush=True)
                continue
            err = {"endpoint": path, "status": e.code, "body": body_txt}
            with open(os.path.join(CACHE, "_errors.jsonl"), "a") as ef:
                ef.write(json.dumps(err) + "\n")
            raise RuntimeError(json.dumps(err))
        except Exception as e:
            if attempt == max_tries:
                err = {"endpoint": path, "status": None, "body": str(e)[:500]}
                with open(os.path.join(CACHE, "_errors.jsonl"), "a") as ef:
                    ef.write(json.dumps(err) + "\n")
                raise
            time.sleep(2 * attempt)

def save(name, obj):
    with open(os.path.join(CACHE, name), "w") as f:
        json.dump(obj, f, ensure_ascii=False)

results = {}

# 1. products
items, last_id, pages = [], "", 0
while True:
    r = call("/v3/product/list", {"filter": {"visibility": "ALL"}, "dir": "next",
                                  "last_id": last_id, "limit": 1000})
    got = r.get("result", {}).get("items", [])
    items.extend(got); pages += 1
    new_last = got[-1]["product_id"] if got else None
    if not got or len(got) < 1000 or new_last == last_id:
        break
    last_id = new_last
save("products.json", {"items": items, "total": len(items), "pages": pages})
results["products"] = {"count": len(items), "pages": pages}

# 2. orders fbs + fbo
date_from = "2026-11-09T00:00:00Z"
date_to = date.today().isoformat() + "T23:59:59Z"
for kind, endpoint in (("fbs", "/v4/posting/fbs/list"), ("fbo", "/v3/posting/fbo/list")):
    postings, cursor, pages = [], "", 0
    while True:
        body = {"filter": {"since": date_from, "to": date_to}, "dir": "next",
                "limit": 100, "cursor": cursor}
        r = call(endpoint, body)
        got = r.get("postings", [])
        postings.extend(got); pages += 1
        if not got or not r.get("has_next"):
            break
        cursor = r.get("cursor", "")
        if not cursor:
            break
    dates = sorted({(p.get("created_at") or p.get("in_process_at") or "")[:10] for p in postings})
    save(kind + "_orders.json", {"postings": postings, "total": len(postings),
                                 "date_from": date_from, "date_to": date_to})
    results[kind + "_orders"] = {"count": len(postings), "pages": pages,
                                 "first_date": dates[0] if dates else None,
                                 "last_date": dates[-1] if dates else None}

# 3. stocks
try:
    stocks = call("/v4/product/info/stocks", {"cursor": "", "limit": 1000, "filter": {}})
    res = stocks.get("result", stocks)
    rows = res.get("items", [])
    total = len(rows)
    cursor = res.get("cursor", "")
    while cursor:
        stocks = call("/v4/product/info/stocks", {"cursor": cursor, "limit": 1000, "filter": {}})
        res = stocks.get("result", stocks)
        more = res.get("items", [])
        rows.extend(more); total += len(more)
        cursor = res.get("cursor", "")
    save("stocks.json", {"items": rows, "total": total})
    results["stocks"] = {"count": total}
except Exception as e:
    results["stocks"] = {"error": str(e)[:300]}

with open(os.path.join(CACHE, "_status.json"), "w") as f:
    json.dump({"updated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
               "seller_id": CLIENT_ID, **results}, f, ensure_ascii=False, indent=1)
print(json.dumps(results, ensure_ascii=False))