#!/usr/bin/env python3
import json
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

ss = build('sheets','v4',credentials=creds,cache_discovery=False)
COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
meta = ss.spreadsheets().get(spreadsheetId=COPY, fields='sheets(properties(title,sheetId))').execute()
sheets = [s['properties']['title'] for s in meta['sheets']]

result = {}
for t in sheets:
    try:
        rng = chr(39) + t + chr(39) + '!1:3'
        vals = ss.spreadsheets().values().get(spreadsheetId=COPY, range=rng).execute().get('values', [])
        result[t] = [' | '.join(str(c) for c in row[:10])[:200] for row in vals[:3]]
    except Exception as e:
        result[t] = ['ERR: ' + str(e)[:80]]

print(json.dumps(result, ensure_ascii=False, indent=0))
