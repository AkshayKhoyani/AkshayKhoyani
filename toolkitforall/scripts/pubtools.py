import json,sys,os,subprocess,html,textwrap
from PIL import Image,ImageDraw,ImageFont
from lib import *
from build import page
API='https://toolkitforall.com/wp-json/tk/v1/meta/'
CAT={'pdf-tools':(102,'PDF Tools',(220,38,38)),'image-tools':(100,'Image Tools',(147,51,234)),'text-tools':(113,'Text & Writing Tools',(37,99,235)),'calculators':(7,'Calculators',(234,88,12)),'utilities':(97,'Utilities',(100,116,139)),'business-tools':(114,'Business Tools',(202,138,4)),'seo-tools':(95,'SEO & Marketing Tools',(22,163,74)),'developer-tools':(98,'Developer Tools',(8,145,178)),'converters':(8,'Unit Converters',(13,148,136))}
F='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def og(slug,title,cat,col):
  im=Image.new('RGB',(1200,630),(2,6,23));d=ImageDraw.Draw(im)
  for y in range(630): d.line([(0,y),(1200,y)],fill=(int(2+12*y/630),int(6+18*y/630),int(23+45*y/630)))
  d.ellipse([760,-260,1460,440],fill=tuple(int(c*.35) for c in col))
  d.rounded_rectangle([80,70,150,140],18,fill=(37,99,235));d.polygon([(121,82),(100,110),(116,110),(109,132),(134,100),(117,100)],fill='white')
  d.text((170,80),'ToolkitForAll',font=ImageFont.truetype(F,40),fill='white')
  f=ImageFont.truetype(F,30);w=d.textlength(cat.upper(),font=f)+44
  d.rounded_rectangle([80,205,80+w,257],26,fill=col);d.text((102,213),cat.upper(),font=f,fill='white')
  y=290
  for l in textwrap.wrap(title,22)[:2]: d.text((80,y),l,font=ImageFont.truetype(F,78),fill='white');y+=92
  d.text((80,560),'Free · Online · No sign-up   |   toolkitforall.com',font=ImageFont.truetype(R,30),fill=(148,163,184))
  fn=f'og/og-{slug}.png';im.save(fn,optimize=True)
  m=json.loads(subprocess.run(['curl','-s','-X','POST','-H',f'Content-Disposition: attachment; filename=og-{slug}.png','-H','Content-Type: image/png','--data-binary','@'+fn,WP+'/media'],capture_output=True,text=True).stdout)
  call('POST',WP+f"/media/{m['id']}",{'alt_text':f'{title} – free online tool by ToolkitForAll'}); return m['source_url']
pub=json.load(open('newtools/published.json')) if os.path.exists('newtools/published.json') else {}
for slug in sys.argv[1:]:
  d=json.load(open(f'newtools/{slug}.json')); cid,cname,col=CAT[d['category']]
  body={'title':d['title'],'slug':slug,'status':'publish','excerpt':d['short_desc'],'content':page(slug,'<p>'+html.escape(d['intro'])+'</p>'),'tool_category':[cid],'comment_status':'closed'}
  if slug in pub: p=call('POST',WP+f"/tool/{pub[slug]}",body)
  else: p=call('POST',WP+'/tool',body)
  if 'id' not in p: print('ERR',slug,p); continue
  ogu=og(slug,d['title'],cname,col) if slug not in pub else None
  m={'_ot_meta_title':d['seo_title'],'_ot_meta_desc':d['meta_description'],'_ot_focus_keyword':d['focus_keyword'],'_ot_how_to_use':d['how'],'_ot_faqs':[{'question':q,'answer':a} for q,a in d['faq']],'_ot_short_desc':d['short_desc'],'_ot_icon':d['icon'],'_ot_category':d['category'],'_ot_speed':'Instant','_ot_is_new':'1','_ot_keywords':d.get('secondary',[]),'_ot_image_alt':d.get('alt','')}
  if ogu: m['_ot_og_image']=ogu
  r=call('POST',API+str(p['id']),m)
  pub[slug]=p['id']; json.dump(pub,open('newtools/published.json','w'),indent=1)
  print('OK',slug,p['link'],r.get('updated') and len(r['updated']))
