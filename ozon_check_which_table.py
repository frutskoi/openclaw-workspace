#!/usr/bin/env python3
import json
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
TPL  = '1O7ye6FG5HdHJjY9EAWpk6JJaacCJT-G8uA76KRLMiso'
tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

ss = build('sheets','v4',credentials=creds,cache_discovery=False)

def get(sid, rng):
    try:
        return ss.spreadsheets().values().get(spreadsheetId=sid, range=rng).execute().get('values', [])
    except Exception as e:
        return [['ERR', str(e)[:80]]]

# где данные API Товары?
for name, sid in [('COPY', COPY), ('TEMPLATE', TPL)]:
    v = get(sid, "'API Товары'!A1:C5")
    print(name, 'API Товары head:', json.dumps(v[:3], ensure_ascii=False)[:250])

# справочник копии: первые SKU
ref = get(COPY, "'Справочный лист nmID'!A3:A15")
print('COPY Справочный SKU:', json.dumps([r[0] if r else '' for r in ref], ensure_ascii=False))
