#!/usr/bin/env python3
import json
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
rng = chr(39) + 'cards' + chr(39) + '!A2:F3'
vals = ss.spreadsheets().values().get(spreadsheetId=COPY, range=rng,
    valueRenderOption='UNFORMATTED_VALUE', dateTimeRenderOption='SERIAL_NUMBER').execute().get('values', [])
print('COPY cards!A2:F3 values:', json.dumps(vals, ensure_ascii=False)[:600])
