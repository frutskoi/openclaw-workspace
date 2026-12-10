#!/usr/bin/env python3
"""Сбор неотвеченных отзывов/вопросов ИП Приходкина (Ozon + WB). Только чтение, без публикации ответов."""
import json, os, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta

BASE = "/home/clawd/.openclaw/workspace"
CACHE = os.path.join(BASE, "memory/cache/reviews/prihodkina")
os.makedirs(CACHE, exist_ok=True)
KEYS = json.load(open(os.path.join(BASE, "memory/cache/mp_keys.json")))
status = {}

def post(url, headers, payload, retries=3):
    req = urllib.request.Request(url, data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", **headers})
    for i in range(retries):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=30).read())
        except urllib.error.HTTPError as e:
            body = e.read().decode(errors="replace")[:300]
            if e.code in (429, 500, 502, 503, 504) and i < retries - 1:
                time.sleep(2 * (i + 1)); continue
            return {"__http_error__": e.code, "__body__": body}
        except Exception as e:
            if i < retries - 1: time.sleep(2 * (i + 1)); continue
            return {"__error__": repr(e)}

def get(url, headers):
    req = urllib.request.Request(url, headers=headers)
    try:
        return json.loads(urllib.request.urlopen(req, timeout=30).read())
    except urllib.error.HTTPError as e:
        return {"__http_error__": e.code, "__body__": e.read().decode(errors="replace")[:300]}
    except Exception as e:
        return {"__error__": repr(e)}

# ---------- OZON ----------
def ozon_collect():
    k = KEYS["ozon_prihodkina"]
    hdr = {"Client-Id": str(k["seller_id"]), "Api-Key": str(k["seller_api"])}
    out, last_id, pages = [], "", 0
    while pages < 20:
        payload = {"limit": 50, "last_id": last_id, "filter": {"answered": False}}
        resp = post("https://api-seller.ozon.ru/v1/review/list", hdr, payload)
        if "__http_error__" in resp or "__error__" in resp:
            return out, resp
        revs = resp.get("reviews") or resp.get("result") or []
        if not revs: break
        out.extend(revs)
        new_last = resp.get("last_id") or ""
        if not new_last or new_last == last_id: break
        last_id = new_last; pages += 1
        time.sleep(0.6)
    return out, {"pages": pages}

# ---------- WB ----------
def wb_collect():
    tok = KEYS["wb_prihodkina"]["token"]
    hdr = {"Authorization": tok, "User-Agent": "openclaw-reviews/1.0"}
    df = int((datetime.now(timezone.utc) - timedelta(days=60)).timestamp())
    url = ("https://feedback-api.wildberries.ru/api/v1/feedbacks?"
           f"isAnswered=false&take=100&skip=0&dateFrom={df}&order=dateCreated:desc")
    r = get(url, hdr)
    if r.get("__http_error__") in (401, 403, 400):
        return None, r
    if "error" in r and "data" not in r:
        return None, r
    return r, {"ok": True}

def main():
    ozon, ozon_meta = ozon_collect()
    json.dump({"collected_at": datetime.now(timezone.utc).isoformat(),
               "meta": ozon_meta, "items": ozon},
              open(os.path.join(CACHE, "ozon_unanswered.json"), "w"), ensure_ascii=False, indent=1)
    wb, wb_meta = wb_collect()
    json.dump({"collected_at": datetime.now(timezone.utc).isoformat(),
               "meta": wb_meta if wb is None else {"ok": True},
               "raw": wb}, open(os.path.join(CACHE, "wb_unanswered.json"), "w"), ensure_ascii=False, indent=1)
    print("OZON items:", len(ozon), "meta:", ozon_meta)
    if wb is None:
        print("WB FAILED:", wb_meta)
    else:
        data = wb.get("data") or {}
        fb = data.get("feedbacks") or []
        print("WB feedbacks unanswered:", len(fb))
        answered = wb.get("answeredFeedbackCount")
        print("answered count field:", answered)

if __name__ == "__main__":
    main()
