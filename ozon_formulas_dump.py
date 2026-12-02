#!/usr/bin/env python3
import json
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

SRC = '1XgTR5cN1fOLkrF7qiCuRYkcKVy4IbUJxNoznRdUZqGk'
tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

ss = build('sheets','v4',credentials=creds,cache_discovery=False)

out = {}
for t in ['РНП','Чек-лист','Сводный Чек-Лист','ПЛАН Декабрь']:
    rng = chr(39) + t + chr(39) + '!A1:N12'
    try:
        res = ss.spreadsheets().values().get(spreadsheetId=SRC, range=rng,
            valueRenderOption='FORMULA').execute().get('values', [])
        out[t] = res
    except Exception as e:
        out[t] = [['ERR', str(e)[:100]]]

print(json.dumps(out, ensure_ascii=False, indent=1))
