#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""WB-сборщик (ИП Ушенин И.О., Wildberries). Тестовый запуск.
Только stdlib. Токен читается из memory/cache/mp_keys.json, в логи не выводится.
Источники: statistics-api supplier/sales, supplier/orders (30 дней), supplier/stocks.
"""
import json, os, time, urllib.request, urllib.error, datetime, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEYS = os.path.join(BASE, "memory/cache/mp_keys.json")
OUTDIR = os.path.join(BASE, "memory/cache/wb_ushenin")
MAX_ATTEMPTS = 8

def load_token():
    with open(KEYS, "r", encoding="utf-8") as f:
        return json.load(f)["wb_ushenin"]["token"]

def fetch(url, token, params=None, post_body=None):
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    delay = 6.0
    last = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        headers = {"Authorization": token, "User-Agent": "wb-collector-ushenin/0.1"}
        data = None
        if post_body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(post_body).encode()
        req = urllib.request.Request(url, headers=headers, data=data, method="POST" if post_body is not None else "GET")
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.status, resp.read().decode("utf-8", "replace"), None
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")[:500]
            if e.code == 429:
                # WB: retry после периода из заголовка X-RateLimit-Retry
                retry_raw = e.headers.get("X-RateLimit-Retry") or e.headers.get("Retry-After")
                wait = delay
                if retry_raw:
                    try:
                        v = float(retry_raw)
                        wait = (v - time.time()) if v > 1e9 else v  # epoch или секунды
                    except ValueError:
                        pass
                wait = max(1.0, min(wait, 120))
                last = (e.code, body, retry_raw)
                print(f"[429] попытка {attempt}/{MAX_ATTEMPTS}, X-RateLimit-Retry={retry_raw}, пауза {wait:.0f}с", flush=True)
                time.sleep(wait)
                continue
            return e.code, body, None
        except Exception as e:
            last = (None, str(e), None)
            print(f"[net] попытка {attempt}/{MAX_ATTEMPTS}: {e}", flush=True)
            time.sleep(delay)
            delay = min(delay * 2, 60)
    return last[0], last[1], "gave_up"

def main():
    import urllib.parse
    token = load_token()
    os.makedirs(OUTDIR, exist_ok=True)
    date_from = (datetime.date.today() - datetime.timedelta(days=30)).strftime("%Y-%m-%d")
    targets = [
        ("stocks", "https://seller-analytics-api.wildberries.ru/api/analytics/v1/stocks-report/seller-warehouses", None),
        ("sales", "https://statistics-api.wildberries.ru/api/v1/supplier/sales", {"dateFrom": date_from, "flag": 0}),
        ("orders", "https://statistics-api.wildberries.ru/api/v1/supplier/orders", {"dateFrom": date_from, "flag": 0}),
    ]
    results = {}
    for name, url, params in targets:
        if name == "stocks":
            status, body, err = fetch(url, token, None, post_body={})
            if status == 400:
                print("stocks: {} отклонён, пробую {\"warehouses\": []}", flush=True)
                status, body, err = fetch(url, token, None, post_body={"warehouses": []})
        else:
            status, body, err = fetch(url, token, params)
        rec = {"endpoint": url, "http_status": status, "fetched_at": datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat() + "Z"}
        if status == 200:
            try:
                data = json.loads(body)
                path = os.path.join(OUTDIR, name + ".json")
                with open(path, "w", encoding="utf-8") as f:
                    json.dump(data, f, ensure_ascii=False)
                rec["ok"] = True
                rec["records"] = len(data)
            except Exception as e:
                rec["ok"] = False
                rec["error"] = "json_parse: " + str(e)
        else:
            rec["ok"] = False
            rec["error_body"] = body
            if err:
                rec["gave_up"] = True
        results[name] = rec
        print(name, "->", ("OK" if rec.get("ok") else "ERROR"), "status", status, "records", rec.get("records", "-"), flush=True)
    with open(os.path.join(OUTDIR, "_status.json"), "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    main()
