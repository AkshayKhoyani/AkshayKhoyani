import json,urllib.request,urllib.parse,time,os
T=json.load(open('kw/tools.json')); out=json.load(open('kw/suggest.json')) if os.path.exists('kw/suggest.json') else {}
def sug(q):
  u='https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=in&q='+urllib.parse.quote(q)
  for a in range(3):
    try: return json.loads(urllib.request.urlopen(u,timeout=15).read().decode('utf-8','ignore'))[1]
    except Exception: time.sleep(3)
  return []
for t in T:
  k=t['focus'].strip().lower()
  if t['slug'] in out: continue
  qs=[k,k+' online',k+' free','how to '+k.replace(' converter','').replace(' generator','').replace(' calculator',''),k+' for',k+' in',k+' kaise']
  res={}
  for q in qs: res[q]=sug(q); time.sleep(.35)
  out[t['slug']]=res; json.dump(out,open('kw/suggest.json','w'))
print('done',len(out))
