"""usage: python3 pubmany.py <id> ... — copy scratch JSON, derive card title, run publish.py (skips skip:true)."""
import sys, os, json, html, shutil, subprocess
sys.path.insert(0, '/home/user/AkshayKhoyani/employment-junction/engine')
from wp import req
D = os.path.dirname(os.path.abspath(__file__))
S = '/tmp/claude-0/-home-user-AkshayKhoyani/86c6539b-be5f-5a9a-a5f4-6bbc2850eae1/scratchpad/deep'
for pid in sys.argv[1:]:
    j = json.load(open(f'{S}/{pid}.json'))
    if j.get('skip'):
        print(pid, 'SKIP', j.get('reason', '')[:80]); continue
    shutil.copy(f'{S}/{pid}.json', f'{D}/{pid}.json')
    t = html.unescape(req('GET', f'/wp/v2/ej_job/{pid}?_fields=title')['title']['rendered']).split(' – ')[0]
    r = subprocess.run([sys.executable, f'{D}/publish.py', pid, t], capture_output=True, text=True)
    print(pid, t, '|', (r.stdout.strip().splitlines() or [''])[-1], r.stderr.strip()[-200:])
