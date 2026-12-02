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
NL = chr(10)
for sid in ['1EOimgOqgww1AJo5eaUfNHBr1OELxBZJvzhiogywtA4SapqSMsbqWrH7F','1x82HMFVyBGcj-bcgkxYffeqTLeP3PafD3-mhPYXG-93YKPT6V5m3RSkO']:
    try:
        content = sm.projects().getContent(scriptId=sid).execute()
        files = content.get('files', [])
        print('SCRIPT', sid[:12], '| files:', [(f['name'], f['type'], len(f.get('source',''))) for f in files])
        src = NL.join(f.get('source','') for f in files if f['type']=='SERVER_JS')
        open('/tmp/ozon_script_' + sid[:8] + '.gs','w').write(src)
        for marker in ['KEYSQUERY','BY_SKUS','api-seller','analytics','UrlFetch','posting','finance','performance','keysquery']:
            print('  marker', marker, ':', src.count(marker))
    except Exception as e:
        print(sid[:12], 'FAILED:', str(e)[:120])
