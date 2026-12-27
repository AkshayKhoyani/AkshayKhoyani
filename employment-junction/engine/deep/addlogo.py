import sys,io,re,json
sys.path.insert(0,'/home/user/AkshayKhoyani/employment-junction/engine')
from wp import req
from PIL import Image
M={6849:('upprpb.jpg','Uttar Pradesh Police Recruitment & Promotion Board (UPPRPB)','uppbpb.gov.in'),
6003:('upprpb.jpg','Uttar Pradesh Police Recruitment & Promotion Board (UPPRPB)','uppbpb.gov.in'),
1906:('uksssc.png','Uttarakhand Subordinate Service Selection Commission (UKSSSC)','sssc.uk.gov.in'),
5298:('pspcl.png','Punjab State Power Corporation Limited (PSPCL)','pspcl.in'),
2178:('bpsc.png','Bihar Public Service Commission (BPSC)','bpsc.bihar.gov.in'),
6028:('t_TNPSC-logo.jpg','Tamil Nadu Public Service Commission (TNPSC)','tnpsc.gov.in'),
7030:('rsb.png','Rajya Sainik Board, West Bengal','rsb.wb.gov.in'),
5842:('ccl.png','Central Coalfields Limited (CCL)','centralcoalfields.in')}
up={}
for pid,(f,org,site) in M.items():
    if f not in up:
        im=Image.open(f).convert('RGBA'); b=io.BytesIO(); im.save(b,'WEBP',quality=90,lossless=False); 
        slug=re.sub(r'[^a-z0-9]+','-',org.lower()).strip('-')[:50]
        r=req('POST','/wp/v2/media',raw=b.getvalue(),headers={'Content-Type':'image/webp','Content-Disposition':f'attachment; filename="{slug}-official-logo.webp"'})
        req('POST',f"/wp/v2/media/{r['id']}",{'alt_text':f'{org} official logo'})
        up[f]=(r['source_url'],im.size)
    url,(w,h)=up[f]
    c=req('GET',f'/wp/v2/ej_job/{pid}?context=edit')['content']['raw']
    c=re.sub(r'<!-- ej-logo -->.*?<!-- /ej-logo -->','',c,flags=re.S)
    k=c.find('<div class="ej-deep">'); assert k>0,pid
    k+=len('<div class="ej-deep">')
    hh=64; ww=round(w*hh/h)
    box=(f'<!-- ej-logo --><div class="ej-logo" style="display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 14px;margin:0 0 16px;border:1px solid #e3e8ef;border-radius:12px;background:#fff">'
         f'<img src="{url}" alt="{org} official logo" width="{ww}" height="{hh}" style="height:{hh}px;width:auto;max-width:100%;object-fit:contain">'
         f'<span style="flex:1 1 220px;font-size:13px;line-height:1.45;color:#475569">Official logo of <strong>{org}</strong> ({site}), shown only to help you identify the recruiting body. Employment Junction is an independent information site and is not affiliated with {org.split(" (")[0]}.</span></div><!-- /ej-logo -->')
    c=c[:k]+box+c[k:]
    req('POST',f'/wp/v2/ej_job/{pid}',{'content':c}); print(pid,'ok',url)
print(req('POST','/ej/v1/purge-all',{}))
