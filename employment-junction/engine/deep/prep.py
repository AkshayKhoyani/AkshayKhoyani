"""usage: python3 prep.py <id> [<id> ...]
Writes SCRATCH/deep/<id>_page.txt (page text + meta JSON on line 2) and tries to fetch the official
notification PDF into SCRATCH/pdfs/<id>.pdf / .txt (pdftotext -layout). Prints a status line per id."""
import sys, os, re, json, html, subprocess
sys.path.insert(0, '/home/user/AkshayKhoyani/employment-junction/engine')
from wp import req
S = os.environ.get('SCRATCH', '/tmp/claude-0/-home-user-AkshayKhoyani/86c6539b-be5f-5a9a-a5f4-6bbc2850eae1/scratchpad')
os.makedirs(f'{S}/deep', exist_ok=True); os.makedirs(f'{S}/pdfs', exist_ok=True)
for pid in sys.argv[1:]:
    p = req('GET', f'/wp/v2/ej_job/{pid}?context=edit&_fields=id,link,title,content,meta')
    raw = p['content']['raw']
    txt = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'<!-- ej-(mock|mock2|related|hindi) -->.*?<!-- /ej-\1 -->', '', raw, flags=re.S))))
    meta = {k: v for k, v in (p.get('meta') or {}).items() if k.startswith('ej_')}
    open(f'{S}/deep/{pid}_page.txt', 'w').write(p['link'] + '\n' + json.dumps(meta, ensure_ascii=False) + '\n' + txt)
    url = meta.get('ej_notification_url') or ''
    if not url:
        m = re.search(r'href="([^"]+\.pdf)"', raw)
        url = m.group(1) if m else ''
    st = 'no-url'
    if url and not os.path.exists(f'{S}/pdfs/{pid}.txt'):
        r = subprocess.run(['curl', '-sL', '--max-time', '60', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0', '-o', f'{S}/pdfs/{pid}.pdf', '-w', '%{http_code}', url], capture_output=True, text=True)
        st = 'http ' + r.stdout
        if os.path.exists(f'{S}/pdfs/{pid}.pdf') and open(f'{S}/pdfs/{pid}.pdf', 'rb').read(5) == b'%PDF-':
            subprocess.run(['pdftotext', '-layout', f'{S}/pdfs/{pid}.pdf', f'{S}/pdfs/{pid}.txt'])
            n = len(open(f'{S}/pdfs/{pid}.txt', errors='ignore').read().split())
            st += f' pdf words={n}' + (' (SCANNED? needs OCR)' if n < 150 else '')
        else:
            st += ' not-a-pdf'
            if os.path.exists(f'{S}/pdfs/{pid}.pdf'):
                os.remove(f'{S}/pdfs/{pid}.pdf')
    elif os.path.exists(f'{S}/pdfs/{pid}.txt'):
        st = 'cached'
    print(pid, st, url[:90])
