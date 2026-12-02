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

sm = build('script','v1',credentials=creds,cache_discovery=False)
manifest = {
    "timeZone": "Europe/Moscow",
    "exceptionLogging": "STACKDRIVER",
    "runtimeVersion": "V8",
    "oauthScopes": [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/script.external_request",
        "https://www.googleapis.com/auth/script.scriptapp"
    ]
}
loader = open('/home/clawd/.openclaw/workspace/ozon_loader_Code.gs').read()
compat = open('/home/clawd/.openclaw/workspace/ozon_compat.gs').read()

for idfile in ['google-creds/ozon_loader_script_id.txt', 'google-creds/ozon_template_script_id.txt']:
    sid = open(idfile).read().strip()
    sm.projects().updateContent(scriptId=sid, body={
        "files": [
            {"name": "Code", "type": "SERVER_JS", "source": loader},
            {"name": "Compat", "type": "SERVER_JS", "source": compat},
            {"name": "appsscript", "type": "JSON", "source": json.dumps(manifest)}
        ]
    }).execute()
    print('DEPLOYED', sid, '| loader:', len(loader), '+ compat:', len(compat))
