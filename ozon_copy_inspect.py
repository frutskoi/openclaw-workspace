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
meta = ss.spreadsheets().get(spreadsheetId=COPY, fields='properties(title),sheets(properties(title,sheetId))').execute()
print('COPY TITLE:', meta['properties']['title'])
titles = [s['properties']['title'] for s in meta['sheets']]
print('SHEETS:', json.dumps(titles, ensure_ascii=False))

for t in ['ОПиУ','Фин отчет SKU','Отчет Хранение','Акции','Справочный лист nmID','UNIT','РНП']:
    if t not in titles:
        print('-- no sheet:', t); continue
    try:
        rng = chr(39) + t + chr(39) + '!1:4'
        vals = ss.spreadsheets().values().get(spreadsheetId=COPY, range=rng).execute().get('values',[])
        print('== ' + t + ' ==')
        for i, row in enumerate(vals[:4]):
            print('  r%d:' % (i+1), json.dumps(row[:12], ensure_ascii=False)[:220])
    except Exception as e:
        print(t, 'ERR', str(e)[:100])
