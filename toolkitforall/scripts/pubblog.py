import json,sys,subprocess,textwrap,html
from PIL import Image,ImageDraw,ImageFont
from lib import *
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def og(slug,title):
  im=Image.new('RGB',(1200,630),(2,6,23));d=ImageDraw.Draw(im)
  for y in range(630): d.line([(0,y),(1200,y)],fill=(int(2+12*y/630),int(6+18*y/630),int(23+45*y/630)))
  d.ellipse([800,-260,1500,440],fill=(18,40,110))
  d.rounded_rectangle([80,70,150,140],18,fill=(37,99,235));d.polygon([(121,82),(100,110),(116,110),(109,132),(134,100),(117,100)],fill='white')
  d.text((170,80),'ToolkitForAll',font=ImageFont.truetype(F,40),fill='white')
  d.rounded_rectangle([80,195,80+190,245],25,fill=(22,163,74));d.text((104,203),'GUIDE',font=ImageFont.truetype(F,30),fill='white')
  y=280
  for l in textwrap.wrap(title,30)[:4]: d.text((80,y),l,font=ImageFont.truetype(F,54),fill='white');y+=68
  d.text((80,565),'toolkitforall.com/guides',font=ImageFont.truetype(R,30),fill=(148,163,184))
  fn=f'blog/og-{slug}.png';im.save(fn,optimize=True)
  m=json.loads(subprocess.run(['curl','-s','-X','POST','-H',f'Content-Disposition: attachment; filename=guide-{slug}.png','-H','Content-Type: image/png','--data-binary','@'+fn,WP+'/media'],capture_output=True,text=True).stdout)
  call('POST',WP+f"/media/{m['id']}",{'alt_text':title})
  return m
SID=json.load(open('slugid.json')); NID=json.load(open('newids.json')); SID.update(NID)
res=json.load(open('blog/published.json')) if __import__('os').path.exists('blog/published.json') else {}
for f in sys.argv[1:]:
  for a in json.load(open(f)):
    if a['slug'] in res: continue
    m=og(a['slug'],a['title'])
    p=call('POST',WP+'/ot_blog',{'title':a['title'],'slug':a['slug'],'status':'publish','excerpt':a['meta_description'],'content':a['content'],'featured_media':m['id'],'comment_status':'closed'})
    if 'id' not in p: print('ERR',a['slug'],p); continue
    call('POST',f"https://toolkitforall.com/wp-json/tk/v1/meta/{p['id']}",{'_ot_meta_title':a['seo_title'],'_ot_meta_desc':a['meta_description'],'_ot_focus_keyword':a['focus_keyword'],'_ot_og_image':m['source_url']})
    # link back from the main tool page
    tid=SID.get(a['main_tool'])
    if tid:
      cur=call('GET',WP+f'/tool/{tid}?context=edit')['content']['raw']
      if 'tk-guide-link' not in cur:
        cur+='\n\n<p class="tk-guide-link"><strong>Step-by-step guide:</strong> <a href="'+p['link']+'">'+html.escape(a['title'])+'</a></p>'
        call('POST',WP+f'/tool/{tid}',{'content':cur})
    res[a['slug']]=p['link']; json.dump(res,open('blog/published.json','w'),indent=1); print('published',p['link'])
