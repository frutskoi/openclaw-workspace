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
# РНП wide grid (fact area R..AV, rows 1..10) + tech sheets + plan sheets
targets = {
    'РНП': ['O1:AX10', 'A50:N80'],
    'today': ['A1:C5'],
    'skus_tech': ['A1:H10'],
    'cards': ['A1:N6'],
    'svodn_tech': ['A1:Z25'],
    'rnp_tech': ['A1:N25'],
    'plan_actual': ['A1:L15'],
    'actions_tech': ['A1:L10'],
    'ПЛАН Декабрь': ['A1:N15'],
    'ОПиУ': ['A1:N25'],
    'Фин отчет SKU': ['A1:N10'],
    'Отчет Хранение': ['A1:L10'],
    'finrep_tech': ['A1:L10'],
    'ozon_finreport': ['A1:L10'],
    'checklist_cross': ['A1:L10'],
    'unit_log': ['A1:L10'],
}
for t, ranges in targets.items():
    for rng in ranges:
        full = chr(39) + t + chr(39) + '!' + rng
        try:
            res = ss.spreadsheets().values().get(spreadsheetId=SRC, range=full,
                valueRenderOption='FORMULA').execute().get('values', [])
            out[t + '!' + rng] = res
        except Exception as e:
            out[t + '!' + rng] = [['ERR', str(e)[:80]]]

print(json.dumps(out, ensure_ascii=False))
