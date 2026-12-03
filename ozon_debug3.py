#!/usr/bin/env python3
import json, urllib.request, urllib.error, datetime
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

vals = ss.spreadsheets().values().get(spreadsheetId=COPY, range="'_props'!A1:B2").execute().get('values', [])
flat = [str(r[0]) for r in vals if r]
key = next((v for v in flat if len(v) > 30 and v.count('-') >= 3), None)
cid = next((v for v in flat if v.isdigit() and len(v) <= 10), None)
print('key present:', bool(key), 'cid:', cid)

def ozon_raw(ep, body):
    req = urllib.request.Request('https://api-seller.ozon.ru' + ep,
        data=json.dumps(body).encode(), method='POST')
    req.add_header('Client-Id', cid); req.add_header('Api-Key', key)
    req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return 'OK', r.read().decode()[:900]
    except urllib.error.HTTPError as e:
        return 'HTTP%d' % e.code, e.read().decode()[:500]

now = datetime.datetime.utcnow()
iso_from = (now - datetime.timedelta(days=30)).strftime('%Y-%m-%dT%H:%M:%SZ')
iso_to = (now + datetime.timedelta(days=1)).strftime('%Y-%m-%dT%H:%M:%SZ')

st, body = ozon_raw('/v3/posting/fbo/list', {'dir': 'asc', 'filter': {'since': iso_from, 'to': iso_to}, 'limit': 100})
print('FBO v3:', st, body[:700])

st, body = ozon_raw('/v2/finance/realization', {'date': '2026-11'})
print('REALIZATION minimal:', st, body[:400])

req = urllib.request.Request('https://api-seller.ozon.ru/v1/actions', method='GET')
req.add_header('Client-Id', cid); req.add_header('Api-Key', key)
with urllib.request.urlopen(req, timeout=60) as r:
    print('ACTIONS:', r.read().decode()[:400])
