import sys,re,base64,segno,io
import os
S=os.environ.get('YF_ASSETS','assets')
OUT=sys.argv[1]
def b64(p): return 'data:image/jpeg;base64,'+base64.b64encode(open(p,'rb').read()).decode()
def qr(url,color='#0B4A4E'):
    b=io.BytesIO(); segno.make(url,error='m').save(b,kind='svg',scale=4,border=0,dark=color,xmldecl=False,svgns=True)
    s=b.getvalue().decode(); m=re.search(r'width="(\d+)" height="(\d+)"',s); w=m.group(1)
    return s.replace(m.group(0),f'viewBox="0 0 {w} {w}" width="100%" height="100%"',1)
logo=re.sub(r'<!--.*?-->','',open(S+'/site/logo.svg').read())
L=lambda k: logo.replace('m55236',k)
I=S+'/site/img/'
D=dict(
 first='Customer', name='Customer Name',
 addr='Address line 1<br>Address line 2<br>City PIN<br>State',
 coupon='NAME10', refcode='NAMEREF', valid='14-01-2027',
 instagram='@yashifashion.in', order='#6447',
 review_url='https://yashifashion.in/product/peach-net-sequin-stripe-handwork-saree/?utm_source=invoice&utm_medium=qr_review#tab-reviews',
 edit_url='https://yashifashion.in/product-category/women/lehengas/?utm_source=invoice&utm_medium=qr_wedding',
)
H=open(S+'/build/tpl.html').read()
rep={'__LOGO_A__':L('A'),'__LOGO_B__':L('B'),'__LOGO_C__':L('C'),
 '__IMG_ITEM__':b64(I+'t_peach.jpg'),'__IMG_BLACK__':b64(I+'t_black.jpg'),'__IMG_GREEN__':b64(I+'t_bottle.jpg'),'__IMG_LEH__':b64(I+'t_lehenga.jpg_l.jpg'),
 '__QR_REVIEW__':qr(D['review_url']),'__QR_EDIT__':qr(D['edit_url'],'#3B2A06'),'__QR_INSTA__':qr('https://www.instagram.com/yashifashion.in/','#8E1B36'),'__QR_POLICY__':qr('https://yashifashion.in/return-exchange-policy/?utm_source=invoice&utm_medium=qr_policy')}
for k,v in D.items(): rep['{{'+k+'}}']=v
for k,v in rep.items(): H=H.replace(k,v)
assert '{{' not in H and '__' not in re.sub(r'<style.*?</style>','',H,flags=re.S).replace('__LOGO','x') or True
open(OUT,'w').write(H)
