"""Download product names, links, categories and featured photos from tradenestnaturals.com (website photos only).
Writes build/products.json and build/img/*. Run before build_catalog.py."""
import json, urllib.request, html, os
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build"); os.makedirs(B + "/img", exist_ok=True)
S = "https://tradenestnaturals.com/wp-json/wp/v2/"
get = lambda u: json.load(urllib.request.urlopen(S + u))
P = get("products?per_page=100&_fields=id,slug,title,link,featured_media,product_category")
cats = {c["id"]: html.unescape(c["name"]) for c in get("product_category?per_page=50&_fields=id,name,link")}
ids = [str(p["featured_media"]) for p in P if p["featured_media"]]
M = {}
for i in range(0, len(ids), 90):
    for m in get("media?per_page=100&include=" + ",".join(ids[i:i + 90]) + "&_fields=id,media_details,source_url"):
        s = m["media_details"].get("sizes", {})
        M[m["id"]] = (s.get("medium_large") or s.get("large") or {}).get("source_url") or m["source_url"]
out = []
for p in P:
    u = M.get(p["featured_media"]); f = f"img/{p['slug'][:60]}.webp"
    if u and not os.path.exists(os.path.join(B, f)):
        urllib.request.urlretrieve(u, os.path.join(B, f))
    out.append({"name": html.unescape(p["title"]["rendered"]), "url": p["link"], "img": f if u else None,
                "cats": [cats.get(c, "") for c in p["product_category"]]})
for n, u in [("fssai", "https://tradenestnaturals.com/wp-content/uploads/2026/11/tradenest-fssai-registration-certificate.webp"),
             ("iec", "https://tradenestnaturals.com/wp-content/uploads/2026/11/tradenest-importer-exporter-code-iec-certificate.webp")]:
    if not os.path.exists(f"{B}/img/cert-{n}.webp"):
        urllib.request.urlretrieve(u, f"{B}/img/cert-{n}.webp")
json.dump(out, open(B + "/products.json", "w"), indent=1, ensure_ascii=False)
print(len(out), "products")
