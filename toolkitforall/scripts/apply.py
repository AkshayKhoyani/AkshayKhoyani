import json,html,sys,glob,os,re
sys.path.insert(0,os.getcwd())
from lib import *
from build import page
API='https://toolkitforall.com/wp-json/tk/v1/meta/'
T={t['slug']:t for t in json.load(open('kw/tools.json'))}
done=json.load(open('kw/applied.json')) if os.path.exists('kw/applied.json') else {}
for f in sys.argv[1:]:
  for slug,d in json.load(open(f)).items():
    if slug in done or slug not in T: continue
    pid=T[slug]['id']; m=call('GET',API+str(pid))
    faqs=[x for x in (m.get('_ot_faqs') or []) if isinstance(x,dict)]
    have={x.get('question','').strip().lower() for x in faqs}
    for q,a in d.get('extra_faqs',[]):
      if q.strip().lower() not in have: faqs.append({'question':q,'answer':a})
    meta={'_ot_meta_title':d['seo_title'],'_ot_meta_desc':d['meta_description'],'_ot_focus_keyword':d['primary'],'_ot_keywords':d.get('secondary',[]),'_ot_faqs':faqs,'_ot_image_alt':d.get('alt','')}
    r=call('POST',API+str(pid),meta)
    cur=call('GET',WP+f'/tool/{pid}?context=edit')['content']['raw']
    gl=cur[cur.find('<p class="tk-guide-link"'):] if 'tk-guide-link' in cur else ''
    intro='<p>'+html.escape(d['intro'])+'</p>'
    if 'data-tk-tool' in cur and os.path.exists(f'tools/{slug}.html'): new=page(slug,intro)
    elif 'data-tk-tool' in cur: print('SKIP content (no source)',slug); new=None
    else: new=intro
    if new is not None:
      if gl: new+='\n\n'+gl
      call('POST',WP+f'/tool/{pid}',{'content':new})
    done[slug]=pid; json.dump(done,open('kw/applied.json','w'))
print('applied',len(done))
