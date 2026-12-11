"""Featured image for a company careers page: 1536x1024 JPEG with the company's logo, the Employment Junction logo
and the original 3D character for the industry.

  render(company, n_jobs, top_cities, out_path)
  tier(n) -> the rounded "N+ jobs" figure shown on the image (the image is only re-made when the tier changes)
"""
import json
import os
import subprocess

from clean import clean
import logo as logo_mod

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.dirname(HERE)
CHAR = os.path.join(ENGINE, "assets", "characters")
CHARACTER = {"Banking & Finance": "bank", "IT & Tech": "office", "E-commerce & Startups": "office", "Consulting": "office",
             "Pharma & Healthcare": "medical", "FMCG, Food & Beverage": "office", "Hotels, Tourism & Airlines": "office",
             "Logistics": "office", "Garments, Textile & Retail": "office", "Oil, Gas & Energy": "engineer", "Telecom": "office",
             "Automobile": "engineer", "Manufacturing & Engineering": "engineer"}
THEME = {"Banking & Finance": "gold", "IT & Tech": "sky", "E-commerce & Startups": "violet", "Consulting": "sky",
         "Pharma & Healthcare": "green", "FMCG, Food & Beverage": "rose", "Hotels, Tourism & Airlines": "violet", "Logistics": "red",
         "Garments, Textile & Retail": "rose", "Oil, Gas & Energy": "red", "Telecom": "sky", "Automobile": "red",
         "Manufacturing & Engineering": "gold"}
TIERS = (500, 300, 200, 150, 100, 75, 50, 40, 30, 25, 20, 15, 10, 5, 1)


def _short(t, n=24):
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0]


def tier(n):
    return next((t for t in TIERS if n >= t), 0)


def render(c, n, cities, out):
    ind = c.get("industry", "")
    lp = logo_mod.find(c)
    company_logo, dark = None, False
    if lp:
        p, dark = clean(lp)
        company_logo = "file://" + p
    t = tier(n)
    data = {
        "tag": "PRIVATE JOB · " + _short((c.get("sub") or ind).split("(")[0].split("/")[0].strip()).upper(),
        "org": c["name"],
        "company_logo": company_logo, "dark": dark,
        "headline": f"{c['name']} <em>Careers {__import__('datetime').date.today().year}</em>",
        "big": f"{t}+" if t > 1 else ("NEW" if n else ""), "big_label": "JOBS",
        "sticker": "PRIVATE JOB ALERT", "sticker_sub": "OFFICIAL CAREER SITE",
        "cta": "APPLY ONLINE",
        "chips": [["Location", x] for x in cities[:2]] + [["Apply", "Official Site", True]],
        "character_src": "file://" + os.path.join(CHAR, CHARACTER.get(ind, "office") + ".webp"),
        "cast": False, "cast_name": "", "logo_src": "file://" + os.path.join(ENGINE, "assets", "logo.webp"),
        "theme": THEME.get(ind, "gold"), "mock": False,
    }
    tpl = open(os.path.join(HERE, "featured_company.html")).read().replace("__DATA__", json.dumps(data))
    tmp = out + ".html"
    open(tmp, "w").write(tpl)
    subprocess.run(["node", "-e", f"""
const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 1536, height: 1024 }} }});
await p.goto('file://{tmp}'); await p.evaluate(() => document.fonts.ready);
await p.waitForFunction(() => [...document.images].every(i => !i.getAttribute('src') || i.complete));
await p.screenshot({{ path: '{out}', type: 'jpeg', quality: 84 }}); await b.close(); }})();
"""], check=True)
    os.remove(tmp)
    return out
