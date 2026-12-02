#!/usr/bin/env python3
import json
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

COPY = '1HjBkMxeOtpt_g4dWbpyMEUJybFVgfY4cTph6ErXasdU'
GS = '/home/clawd/.openclaw/workspace/ozon_loader_Code.gs'
IDFILE = '/home/clawd/.openclaw/workspace/google-creds/ozon_loader_script_id.txt'

tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

sm = build('script','v1',credentials=creds,cache_discovery=False)

manifest = {
    "timeZone": "Europe/Moscow",
    "exceptionLogging": "STACKDRIVER",
    "runtimeVersion": "V8",
    "oauthScopes": [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/script.external_request"
    ]
}

created = sm.projects().create(body={
    "title": "Ozon API Loader",
    "parentId": COPY
}).execute()
sid = created['scriptId']
print('SCRIPT ID:', sid)

source = open(GS).read()
sm.projects().updateContent(scriptId=sid, body={
    "files": [
        {"name": "Code", "type": "SERVER_JS", "source": source},
        {"name": "appsscript", "type": "JSON", "source": json.dumps(manifest)}
    ]
}).execute()
print('CONTENT UPLOADED,', len(source), 'bytes')

open(IDFILE,'w').write(sid)
print('SCRIPT_URL: https://script.google.com/u/1/home/projects/' + sid + '/edit')
print('SHEET_URL: https://docs.google.com/spreadsheets/d/' + COPY + '/edit')
