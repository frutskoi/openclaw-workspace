#!/usr/bin/env python3
import json, os
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

OUT = '/home/clawd/.openclaw/workspace/ozon_10x_framework'
tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

sm = build('script','v1',credentials=creds,cache_discovery=False)
content = sm.projects().getContent(scriptId='1EOimgOqgww1AJo5eaUfNHBr1OELxBZJvzhiogywtA4SapqSMsbqWrH7F').execute()
count = 0
for f in content.get('files', []):
    name = f['name'].replace(chr(92), '_').replace('/', '_')
    path = os.path.join(OUT, name + ('.json' if f['type']=='JSON' else '.gs'))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(f.get('source',''))
    count += 1
print('SAVED', count, 'files to', OUT)
