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
sm = build('script','v1',credentials=creds,cache_discovery=False)

# 1) blank spreadsheet
created = ss.spreadsheets().create(body={
    "properties": {"title": "Ozon — Шаблон (с нуля) | API-загрузка", "timeZone": "Europe/Moscow"},
    "sheets": [{"properties": {"title": "Инструкция"}}]
}).execute()
sid = created['spreadsheetId']
print('SHEET ID:', sid)

# 2) instruction sheet content
ss.spreadsheets().values().update(spreadsheetId=sid, range="'Инструкция'!A1",
    valueInputOption='RAW', body={"values": [
        ["OZON API LOADER — шаблон для нового клиента"],
        [],
        ["1. Меню: 🟣 Ozon API → 🔑 Задать ключи → ввести Client-Id и Api-Key продавца"],
        ["2. Меню: 🟣 Ozon API → 🚀 Загрузить ВСЁ"],
        ["3. Данные лягут в листы: API Товары, API Цены и остатки, API Заказы FBO, API Начисления 30д, API Начисления итог, API Акции, API Лог"],
        [],
        ["История: заказы — последние 30 дней за прогон; начисления — 30 дней. Старые периоды тянутся отдельными прогонами (попроси ассистента)."],
        ["Для нового клиента нужен только Client-Id + Api-Key из кабинета продавца Ozon."]
    ]}).execute()

# 3) bound script
manifest = {
    "timeZone": "Europe/Moscow",
    "exceptionLogging": "STACKDRIVER",
    "runtimeVersion": "V8",
    "oauthScopes": [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/script.external_request"
    ]
}
proj = sm.projects().create(body={"title": "Ozon API Loader (шаблон)", "parentId": sid}).execute()
source = open('/home/clawd/.openclaw/workspace/ozon_loader_Code.gs').read()
sm.projects().updateContent(scriptId=proj['scriptId'], body={
    "files": [
        {"name": "Code", "type": "SERVER_JS", "source": source},
        {"name": "appsscript", "type": "JSON", "source": json.dumps(manifest)}
    ]
}).execute()
print('SCRIPT ID:', proj['scriptId'])
open('/home/clawd/.openclaw/workspace/google-creds/ozon_template_script_id.txt','w').write(proj['scriptId'])
print('TEMPLATE_URL: https://docs.google.com/spreadsheets/d/' + sid + '/edit')
