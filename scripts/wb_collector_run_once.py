
import json, time, urllib.request, urllib.error, urllib.parse, os, datetime, socket
BASE='/home/clawd/.openclaw/workspace'
token=json.load(open(BASE+'/memory/cache/mp_keys.json'))['wb_ushenin']['token']
OUT=BASE+'/memory/cache/wb_ushenin'; os.makedirs(OUT,exist_ok=True)
df=(datetime.date.today()-datetime.timedelta(days=30)).strftime('%Y-%m-%d')
def log(*a): print(' '.join(map(str,a)),flush=True)
res={}
# 1) stocks: candidate replacement endpoints (only if DNS resolves)
for url,params in [
    ('https://reports-api.wildberries.ru/api/v1/supplier/stocks',{'dateFrom':df}),
    ('https://statistics-api.wildberries.ru/api/v1/supplier/stocks',{'dateFrom':df}),
]:
    host=urllib.parse.urlsplit(url).netloc
    try: socket.getaddrinfo(host,443)
    except socket.gaierror:
        log('stocks: DNS fail '+host); res.setdefault('stocks',[]).append({'host':host,'error':'dns'}); continue
    req=urllib.request.Request(url+'?'+urllib.parse.urlencode(params),headers={'Authorization':token,'User-Agent':'wb-collector-ushenin/0.1'})
    try:
        with urllib.request.urlopen(req,timeout=60) as r:
            data=json.loads(r.read().decode('utf-8','replace'))
            json.dump(data,open(OUT+'/stocks.json','w'),ensure_ascii=False)
            res['stocks']={'status':200,'records':len(data),'host':host}
            log('stocks OK',len(data)); break
    except urllib.error.HTTPError as e:
        body=e.read().decode('utf-8','replace')[:200]
        res['stocks']={'status':e.code,'error_body':body,'host':host}
        log('stocks HTTP',e.code,body[:120])
    except Exception as e:
        res['stocks']={'status':None,'error':str(e)[:150],'host':host}
        log('stocks NET',str(e)[:120])
# 2) sales/orders with X-Ratelimit-Retry pacing
for name,ep in [('sales','supplier/sales'),('orders','supplier/orders')]:
    url='https://statistics-api.wildberries.ru/api/v1/'+ep+'?'+urllib.parse.urlencode({'dateFrom':df,'flag':0})
    done=False
    for att in range(1,5):
        req=urllib.request.Request(url,headers={'Authorization':token,'User-Agent':'wb-collector-ushenin/0.1'})
        try:
            with urllib.request.urlopen(req,timeout=120) as r:
                data=json.loads(r.read().decode('utf-8','replace'))
                json.dump(data,open(OUT+'/'+name+'.json','w'),ensure_ascii=False)
                res[name]={'status':200,'records':len(data)}
                log(name,'OK records',len(data)); done=True; break
        except urllib.error.HTTPError as e:
            body=e.read().decode('utf-8','replace')[:300]
            retry=int(float(e.headers.get('X-Ratelimit-Retry') or e.headers.get('X-RateLimit-Retry') or 60))
            if e.code==429 and att<4:
                log(name+' 429, sleep '+str(retry+30)+'s (attempt '+str(att)+')')
                time.sleep(retry+30); continue
            res[name]={'status':e.code,'error_body':body}; log(name+' HTTP '+str(e.code)); break
        except Exception as e:
            res[name]={'status':None,'error':str(e)[:200]}; log(name+' NET '+str(e)[:120]); break
json.dump(res,open(OUT+'/_status.json','w'),ensure_ascii=False,indent=1)
open(OUT+'/_done.flag','w').write(datetime.datetime.utcnow().isoformat()+'Z')
log('COLLECTOR DONE')
