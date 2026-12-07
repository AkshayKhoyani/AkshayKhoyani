"""Collect each product's on-site photos (featured pouch, close-up, bulk, uses) -> media_map.json. Read-only."""
import json, subprocess, sys
sys.path.insert(0, '.')
from build_landing import MARKETS, CATS
S = "https://tradenestnaturals.com/wp-json/wp/v2"
def get(u): return json.loads(subprocess.run(["curl", "-s", "-g", u], capture_output=True, text=True).stdout or "[]")
prods = {}
page = 1
while True:
    r = get(f"{S}/products?per_page=100&page={page}&_fields=id,slug,title,product_cat,link,featured_media")
    if not isinstance(r, list) or not r: break
    for p in r: prods[p["slug"]] = p
    page += 1
print("products", len(prods))
cats = get(f"{S}/product_cat?per_page=100&_fields=id,slug,name,count")
out = {"products": {}, "cats": {c["slug"]: c for c in cats if isinstance(c, dict)}}
for slug, p in prods.items():
    ms = get(f"{S}/media?parent={p['id']}&per_page=30&context=edit&_fields=id,source_url,description,media_details")
    imgs = {}
    for m in ms if isinstance(ms, list) else []:
        d = m["description"]["raw"].strip(); md = m.get("media_details") or {}
        sizes = {k: v["source_url"] for k, v in (md.get("sizes") or {}).items()}
        imgs[d or f"other-{m['id']}"] = {"id": m["id"], "url": m["source_url"], "sizes": sizes}
    out["products"][slug] = {"id": p["id"], "title": p["title"]["rendered"], "link": p["link"], "cats": p.get("product_cat", []), "imgs": imgs}
json.dump(out, open("media_map.json", "w"), indent=1)
print("done", sum(1 for v in out["products"].values() if "tn-featured" in v["imgs"]))
