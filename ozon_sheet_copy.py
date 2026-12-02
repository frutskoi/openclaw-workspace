#!/usr/bin/env python3
import json, sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
import urllib.request

TOKEN = "/home/clawd/.openclaw/workspace/google-creds/token.json"
SRC = "1XgTR5cN1fOLkrF7qiCuRYkcKVy4IbUJxNoznRdUZqGk"

with open(TOKEN) as f:
    tok = json.load(f)

creds = Credentials(
    token=tok.get("token"),
    refresh_token=tok.get("refresh_token"),
    token_uri=tok.get("token_uri", "https://oauth2.googleapis.com/token"),
    client_id=tok.get("client_id"),
    client_secret=tok.get("client_secret"),
    scopes=tok.get("scopes"),
)
if creds.expired:
    creds.refresh(Request())
    tok["token"] = creds.token
    with open(TOKEN, "w") as f:
        json.dump(tok, f)
    print("token refreshed")

def api(method, url, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + creds.token)
    req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

# 1) read source metadata
src = api("GET", f"https://www.googleapis.com/drive/v3/files/{SRC}?fields=id,name,mimeType,owners(emailAddress)")
print("SOURCE:", src.get("name"), "| owner:", (src.get("owners") or [{}])[0].get("emailAddress"))

# 2) read source structure (sheets list + first rows of first tabs)
sh = api("GET", f"https://sheets.googleapis.com/v4/spreadsheets/{SRC}?fields=properties(title),sheets(properties(title,sheetId))")
titles = [s["properties"]["title"] for s in sh.get("sheets", [])]
print("SOURCE SHEETS:", json.dumps(titles, ensure_ascii=False))

# 3) copy the file into user's Drive
newname = (src.get("name") or "Sheet") + " — Ozon"
copied = api("POST", f"https://www.googleapis.com/drive/v3/files/{SRC}/copies?fields=id,name",
             {"name": newname})
print("COPIED:", copied["id"], "|", copied["name"])

# 4) verify copy structure
sh2 = api("GET", f"https://sheets.googleapis.com/v4/spreadsheets/{copied['id']}?fields=properties(title),sheets(properties(title))")
print("COPY SHEETS:", json.dumps([s["properties"]["title"] for s in sh2.get("sheets", [])], ensure_ascii=False))
print("COPY_URL: https://docs.google.com/spreadsheets/d/" + copied["id"] + "/edit")
