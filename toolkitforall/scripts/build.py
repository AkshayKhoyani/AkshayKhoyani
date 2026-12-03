import re,sys,json,os,base64
def enc(js): return '<script src="data:text/javascript;base64,'+base64.b64encode(js.encode()).decode()+'"></script>'
D=os.path.dirname(os.path.abspath(__file__))+'/tools/'
KIT_CSS=open(D+'_kit.css').read(); KIT_JS=open(D+'_kit.js').read()
def block(slug):
  t=open(D+slug+'.html').read()
  parts=re.split(r'(<script[^>]*>.*?</script>|<style[^>]*>.*?</style>)',t,flags=re.S)
  out=[]
  for p in parts:
    if p.startswith('<script') and '</script>' in p and not re.match(r'<script[^>]*src=',p):
      out.append(enc(re.sub(r'^<script[^>]*>|</script>$','',p.strip())))
    elif p.startswith('<script') or p.startswith('<style'): out.append(re.sub(r'\n\s*\n','\n',p.strip()))
    else: out.append(re.sub(r'\s*\n\s*',' ',p).strip())
  body=''.join(out)
  css=re.sub(r'\s*\n\s*','',KIT_CSS)
  return '<div class="tk not-prose" data-tk-tool="'+slug+'"><style>'+css+'</style><script>'+KIT_JS.strip()+'</script>'+body+'</div>'
def page(slug,intro='',extra=''):
  return (intro.strip()+'\n\n' if intro else '')+block(slug)+('\n\n'+extra.strip() if extra else '')
def localtest(slug):
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:sans-serif;max-width:900px;margin:20px auto;padding:0 16px">'+block(slug)+'</body></html>'
if __name__=='__main__':
  s=sys.argv[1]; open(f'/tmp/claude-0/-home-user-AkshayKhoyani/19c28d96-1418-54f3-b5d4-d1acc1e5e900/scratchpad/local-{s}.html','w').write(localtest(s)); print('built')
