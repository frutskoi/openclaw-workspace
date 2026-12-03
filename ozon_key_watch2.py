#!/usr/bin/env python3
import json, time, sys, os, subprocess
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

TPL = '1O7ye6FG5HdHJjY9EAWpk6JJaacCJT-G8uA76KRLMiso'
COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
MARK = '/tmp/ozon_sync_done.marker'
DEADLINE = time.time() + 7200
POLL = 30

def auth():
    tok = json.load(open('google-creds/token.json'))
    creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
        token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
        client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
        scopes=tok.get('scopes'))
    creds.refresh(Request())
    tok['token'] = creds.token
    json.dump(tok, open('google-creds/token.json','w'))
    return build('sheets','v4',credentials=creds,cache_discovery=False)

ss = auth()
print('watcher2 started (tpl+copy)', flush=True)
def read_props(sid):
    try:
        vals = ss.spreadsheets().values().get(spreadsheetId=sid, range="'_props'!A1:B2").execute().get('values', [])
    except Exception:
        return None, None
    flat = [str(r[0]) for r in vals if r]
    key = next((v for v in flat if len(v) > 30 and v.count('-') >= 3), None)
    cid = next((v for v in flat if v.isdigit() and len(v) <= 10), None)
    return key, cid

while time.time() < DEADLINE:
    if os.path.exists(MARK):
        print('SYNC ALREADY DONE'); sys.exit(0)
    for sid, label in [(TPL, 'tpl'), (COPY, 'copy')]:
        key, cid = read_props(sid)
        if key and cid:
            print('KEY FOUND', label, 'client', cid, flush=True)
            r = subprocess.run(['python3', 'ozon_sync_full.py'], capture_output=True, text=True, timeout=2400)
            tail = (r.stdout + r.stderr).strip()[-2000:]
            print('SYNC OUTPUT:\n' + tail, flush=True)
            open(MARK, 'w').write('done')
            sys.exit(0)
    time.sleep(POLL)
print('WATCH TIMEOUT 2h')
sys.exit(3)
