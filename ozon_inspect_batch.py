#!/usr/bin/env python3
import json, gc
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

ss = build('sheets','v4',credentials=creds,cache_discovery=False)
meta = ss.spreadsheets().get(spreadsheetId=COPY, fields='sheets(properties(title))').execute()
titles = [s['properties']['title'] for s in meta['sheets']]

ranges = ["'" + t + "'!A1:BB3" for t in titles]
res = ss.spreadsheets().values().batchGet(spreadsheetId=COPY, ranges=ranges,
    valueRenderOption='UNFORMATTED_VALUE').execute()
gc.collect()

out = {}
for vr in res.get('valueRanges', []):
    rng = vr.get('range','')
    t = rng.split('!')[0].strip("'")
    out[t] = vr.get('values', [])

json.dump(out, open('/tmp/ozon_all_sheets.json','w'), ensure_ascii=False)
print('SAVED', len(out), 'sheets')
