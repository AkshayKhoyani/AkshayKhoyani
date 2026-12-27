"""usage: python3 publish.py <post_id> "<card title>" [--dry]
Builds infographic + deep block from deep/<id>.json and inserts it into the ej_job post
(before the FAQ heading). Backs up raw content to deep/backup_<id>.html first.
"""
import sys, os, json, re, subprocess
D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, '/home/user/AkshayKhoyani/employment-junction/engine')
sys.path.insert(0, D)
from wp import req
import build
from PIL import Image

pid, title = sys.argv[1], sys.argv[2]
dry = '--dry' in sys.argv
j = json.load(open(f'{D}/{pid}.json'))
post = req('GET', f'/wp/v2/ej_job/{pid}?context=edit&_fields=id,slug,content,link')
raw = post['content']['raw']
if not os.path.exists(f'{D}/backup_{pid}.html'):
    open(f'{D}/backup_{pid}.html', 'w').write(raw)

# infographic
open(f'{D}/{pid}_card.html', 'w').write(build.card(j, title))
subprocess.run(['node', f'{D}/cardshot.js' if os.path.exists(f'{D}/cardshot.js') else f'{D}/../cardshot.js', f'{D}/{pid}_card.html', f'{D}/{pid}_card.png'], check=True)
webp = f'{D}/{post["slug"][:60]}-at-a-glance.webp'
Image.open(f'{D}/{pid}_card.png').convert('RGB').save(webp, 'WEBP', quality=82, method=6)
img_url = None
if not dry:
    m = req('POST', '/wp/v2/media', raw=open(webp, 'rb').read(),
            headers={'Content-Type': 'image/webp', 'Content-Disposition': f'attachment; filename="{os.path.basename(webp)}"'})
    alt = f'{title} at a glance: total posts, last date, pay, age limit and selection stages'
    req('POST', f'/wp/v2/media/{m["id"]}', {'title': f'{title} – at a glance', 'alt_text': alt, 'post': int(pid)})
    img_url = m['source_url']

blk = build.block(j, img_url)
open(f'{D}/{pid}_block.html', 'w').write(blk)
new = re.sub(r'\n?<!-- ej-deep -->.*?<!-- /ej-deep -->\n?', '\n', raw, flags=re.S)
mt = re.search(r'<h2[^>]*>[^<]*(?:Frequently Asked Questions|FAQ)', new)
if not mt:
    mt = re.search(r'<!-- ej-mock2 -->', new)
assert mt, 'no insertion point'
new = new[:mt.start()] + blk + '\n\n' + new[mt.start():]
print('insert at', mt.start(), 'of', len(new), '| block chars', len(blk))
if not dry:
    req('POST', f'/wp/v2/ej_job/{pid}', {'content': new})
    print('updated', post['link'])
