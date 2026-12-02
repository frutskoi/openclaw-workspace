#!/usr/bin/env python3
import json, urllib.request, urllib.error

CID = '959359'
KEY = '6294af59-7a87-46ec-b190-a9101a3e7b30'

def ozon(endpoint, body):
    req = urllib.request.Request('https://api-seller.ozon.ru' + endpoint,
        data=json.dumps(body).encode(), method='POST')
    req.add_header('Client-Id', CID)
    req.add_header('Api-Key', KEY)
    req.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode()), None
    except urllib.error.HTTPError as e:
        return None, 'HTTP %d: %s' % (e.code, e.read().decode()[:200])

j, err = ozon('/v3/product/list', {'filter': {'visibility': 'ALL'}, 'limit': 1000, 'last_id': ''})
if err:
    print('PRODUCT LIST ERR:', err)
else:
    items = j.get('result', {}).get('items', [])
    total = j.get('result', {}).get('total')
    pids = [it['product_id'] for it in items]
    print('PRODUCTS total:', total, '| fetched:', len(items))
    print('sample offer_ids:', json.dumps([it.get('offer_id') for it in items[:5]], ensure_ascii=False))

    # do the SKU from the copied table reference exist in this store?
    known = [5294425798, 5294916393]
    found = [s for s in known if s in pids]
    print('SKU from table found in API store:', found)

    # probe prices endpoint
    if pids:
        j2, err2 = ozon('/v5/product/info/prices', {'filter': {'product_id': pids[:1000]}, 'limit': 1000, 'last_id': ''})
        if err2:
            print('PRICES ERR:', err2)
        else:
            it2 = j2.get('result', {}).get('items', [])
            if it2:
                pr = it2[0]
                print('PRICES ok:', len(it2), 'items; first:', pr.get('offer_id'), '| stocks field:', 'stocks' in pr)

# accrual by-day probe (yesterday)
import datetime
y = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
j3, err3 = ozon('/v1/finance/accrual/by-day', {'date': y})
if err3:
    print('ACCRUAL ERR:', err3)
else:
    print('ACCRUAL', y, ':', len(j3.get('accruals', [])), 'entries')
