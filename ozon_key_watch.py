#!/usr/bin/env python3
"""Долгий наблюдатель: ключ из _props шаблона -> полный синк -> маркер готовности."""
import json, time, sys, os, subprocess
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

TPL = '1O7ye6FG5HdHJjY9EAWpk6JJaacCJT-G8uA76KRLMiso'
MARK = '/tmp/ozon_sync_done.marker'
DEADLINE = time.time() + 3600  # 1 час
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
print('watcher started', flush=True)
while time.time() < DEADLINE:
    if os.path.exists(MARK):
        print('SYNC ALREADY DONE'); sys.exit(0)
    try:
        vals = ss.spreadsheets().values().get(spreadsheetId=TPL, range="'_props'!A1:B2").execute().get('values', [])
        flat = [str(r[0]) for r in vals if r]
        key = next((v for v in flat if len(v) > 30 and v.count('-') >= 3), None)
        cid = next((v for v in flat if v.isdigit() and len(v) <= 10), None)
        if key and cid:
            print('KEY FOUND for client', cid, flush=True)
            r = subprocess.run(['python3', 'ozon_sync_full.py'], capture_output=True, text=True, timeout=1800)
            tail = (r.stdout + r.stderr).strip()[-1500:]
            print('SYNC OUTPUT:\n' + tail, flush=True)
            open(MARK, 'w').write('done')
            sys.exit(0)
    except SystemExit:
        raise
    except Exception as e:
        print('poll:', str(e)[:70], flush=True)
    time.sleep(POLL)
print('WATCH TIMEOUT 1h — ключ не появился')
sys.exit(3)
