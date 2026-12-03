#!/usr/bin/env python3
import json
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

COPY_SCRIPT = '1_LHWdTPq8P7Huh24Eu2lgEivqnADfg5SiRtGeZ9AEzzdkJtlkoVZK7zd'
tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

sm = build('script','v1',credentials=creds,cache_discovery=False)
content = sm.projects().getContent(scriptId=COPY_SCRIPT).execute()
for f in content.get('files', []):
    if f['name'] == 'Code':
        src = f.get('source','')
        idx = src.find('function onOpen')
        print(src[idx:idx+1400])
    if f['name'] == 'Feeders':
        print('FEEDERS has replaceReferenceSheet:', 'replaceReferenceSheet' in f.get('source',''))
