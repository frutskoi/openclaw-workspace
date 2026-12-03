#!/usr/bin/env python3
import json, os
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build

SID = '1FMydkaPTm_eK16Vgeb2wp9H5s-fx_v8Dwa7QAyvNQz5HuudMKW4nKzPT'
OUT = '/home/clawd/.openclaw/workspace/ozon_micheev_script'

tok = json.load(open('google-creds/token.json'))
creds = Credentials(token=tok.get('token'), refresh_token=tok.get('refresh_token'),
    token_uri=tok.get('token_uri','https://oauth2.googleapis.com/token'),
    client_id=tok.get('client_id'), client_secret=tok.get('client_secret'),
    scopes=tok.get('scopes'))
creds.refresh(Request())
tok['token'] = creds.token
json.dump(tok, open('google-creds/token.json','w'))

sm = build('script','v1',credentials=creds,cache_discovery=False)
try:
    proj = sm.projects().get(scriptId=SID).execute()
    print('PARENT:', proj.get('parentId'), '| title:', proj.get('title'))
    content = sm.projects().getContent(scriptId=SID).execute()
    files = content.get('files', [])
    print('FILES:', len(files))
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for f in files:
        name = f['name'].replace('/', '_')
        ext = '.json' if f['type'] == 'JSON' else '.gs'
        p = os.path.join(OUT, name + ext)
        open(p, 'w').write(f.get('source', ''))
        total += len(f.get('source', ''))
        print('  -', name, f['type'], len(f.get('source', '')))
    print('TOTAL bytes:', total)
except Exception as e:
    print('ACCESS FAILED:', str(e)[:300])
