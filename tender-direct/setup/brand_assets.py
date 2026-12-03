"""Render logo/favicon (512px PNG) and default share image (1200x630 JPEG) locally, upload, set site icon + URLs."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine"))
from td import req

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "brand")
js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 1300, height: 1300 }} }});
await p.goto('file://{OUT}/brand.html');
await (await p.$('#icon')).screenshot({{ path: '{OUT}/icon-512.png', omitBackground: true }});
await (await p.$('#og')).screenshot({{ path: '{OUT}/og-1200x630.jpg', type: 'jpeg', quality: 85 }});
await b.close(); }})();"""
subprocess.run(["node", "-e", js], check=True)


def up(path, ctype, title):
    m = req("POST", "/wp/v2/media", raw=open(path, "rb").read(),
            headers={"Content-Type": ctype, "Content-Disposition": f'attachment; filename="{os.path.basename(path)}"'})
    req("POST", f"/wp/v2/media/{m['id']}", {"title": title, "alt_text": title})
    return m


icon = up(os.path.join(OUT, "icon-512.png"), "image/png", "Tender Direct logo")
og = up(os.path.join(OUT, "og-1200x630.jpg"), "image/jpeg", "Tender Direct – Every tender in India")
r = req("POST", "/wp/v2/settings", {"site_icon": icon["id"], "site_logo": icon["id"],
                                     "td_logo_url": icon["source_url"], "td_og_image_url": og["source_url"]})
print(json.dumps({k: r.get(k) for k in ("site_icon", "site_logo", "td_logo_url", "td_og_image_url")}))
