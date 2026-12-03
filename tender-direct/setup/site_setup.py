"""One-time, idempotent site setup for tenderdirect.in (interactive sessions only — never in scheduled runs).

Sets title/tagline, creates the About/Contact/legal pages, menus, installs Rank Math (schema module off),
moves the default "Hello world!" post to Trash. Prints the number of changes; a second run prints 0.

Auth: the network proxy injects the WordPress Application Password for tenderdirect.in.
"""
import html
import json
import os
import sys
import urllib.error
import urllib.request

API = "https://tenderdirect.in/wp-json"
HERE = os.path.dirname(os.path.abspath(__file__))
SITE_JSON = os.path.join(os.path.dirname(HERE), "engine", "SITE.json")

SETTINGS = {
    "title": "Tender Direct",
    "description": "Free tender details from all over India – Govt, PSU, Bank, Municipal, Pvt Ltd & MNC",
}
# Contact stays a draft until the owner gives contact details to publish.
PAGES = [
    ("about", "About Tender Direct", "publish"),
    ("contact", "Contact Us", "draft"),
    ("privacy-policy", "Privacy Policy", "publish"),
    ("disclaimer", "Disclaimer", "publish"),
    ("terms-and-conditions", "Terms and Conditions", "publish"),
    ("tender-alerts", "Free Tender Alerts", "publish"),
]


def req(method, path, data=None):
    url = path if path.startswith("http") else API + path
    body = json.dumps(data).encode() if data is not None else None
    r = urllib.request.Request(url, data=body, method=method,
                               headers={"Content-Type": "application/json", "User-Agent": "TD-Engine/1.0"})
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            return json.loads(resp.read() or b"null")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {url} -> {e.code}: {e.read()[:300]!r}")


def setting_changes(cur):
    return {k: v for k, v in SETTINGS.items() if html.unescape(cur.get(k) or "") != v}


def page_action(existing, want):
    if not existing:
        return "create"
    if (existing["title"]["raw"] != want["title"] or existing["content"]["raw"].strip() != want["content"].strip()
            or existing["status"] != want["status"]):
        return "update"
    return None


def setup_pages():
    n, ids = 0, {}
    for slug, title, status in PAGES:
        content = open(os.path.join(HERE, "pages", slug + ".html")).read()
        found = req("GET", f"/wp/v2/pages?slug={slug}&status=publish,draft&context=edit")
        cur = found[0] if found else None
        want = {"slug": slug, "title": title, "content": content, "status": status}
        act = page_action(cur, want)
        if act == "create":
            cur = req("POST", "/wp/v2/pages", want)
        elif act == "update":
            cur = req("POST", f"/wp/v2/pages/{cur['id']}", want)
        n += act is not None
        ids[slug] = cur["id"]
    return n, ids


def setup_plugins():
    n = 0
    plugins = {p["plugin"]: p for p in req("GET", "/wp/v2/plugins")}
    rm = "seo-by-rank-math/rank-math"
    if rm not in plugins:
        req("POST", "/wp/v2/plugins", {"slug": "seo-by-rank-math", "status": "active"})
        n += 1
    elif plugins[rm]["status"] != "active":
        req("POST", f"/wp/v2/plugins/{rm}", {"status": "active"})
        n += 1
    return n


def setup_menu(name, location, items):
    """items: list of (title, url). Recreates items only when they differ."""
    menus = {m["name"]: m for m in req("GET", "/wp/v2/menus?context=edit")}
    n = 0
    m = menus.get(name)
    if not m:
        m = req("POST", "/wp/v2/menus", {"name": name, "locations": [location]})
        n += 1
    elif location not in m.get("locations", []):
        req("POST", f"/wp/v2/menus/{m['id']}", {"locations": [location]})
        n += 1
    cur = req("GET", f"/wp/v2/menu-items?menus={m['id']}&per_page=100&context=edit")
    cur_pairs = [(i["title"]["raw"], i["url"].rstrip("/")) for i in sorted(cur, key=lambda i: i["menu_order"])]
    if cur_pairs != [(t, u.rstrip("/")) for t, u in items]:
        for i in cur:
            req("DELETE", f"/wp/v2/menu-items/{i['id']}?force=true")
        for order, (t, u) in enumerate(items, 1):
            req("POST", "/wp/v2/menu-items", {"title": t, "url": u, "menus": m["id"], "menu_order": order, "status": "publish"})
        n += 1
    return n, m["id"]


def main():
    changes = 0
    cur = req("GET", "/wp/v2/settings")
    diff = setting_changes(cur)
    if diff:
        req("POST", "/wp/v2/settings", diff)
        changes += 1
    n, page_ids = setup_pages()
    changes += n
    hello = req("GET", "/wp/v2/posts?slug=hello-world&_fields=id,status")
    if hello:
        req("DELETE", f"/wp/v2/posts/{hello[0]['id']}")  # moves to Trash (default demo post)
        changes += 1
    changes += setup_plugins()
    home = "https://tenderdirect.in"
    primary = [("Home", home + "/"), ("All Tenders", home + "/tender/"),
               ("Central Govt", home + "/org/government/"), ("State Govt", home + "/org/state-government/"),
               ("PSU", home + "/org/psu/"), ("Bank", home + "/org/bank/"), ("Municipal", home + "/org/municipal/"),
               ("Panchayat / Rural", home + "/org/panchayat-rural/"), ("Pvt Ltd", home + "/org/pvt-ltd/"),
               ("MNC", home + "/org/mnc/"), ("Closing Soon", home + "/closing-soon-tenders/"),
               ("New Today", home + "/new-tenders-today/"), ("Results", home + "/tender-results/"),
               ("Free Alerts", home + "/tender-alerts/"), ("Free Tools", home + "/tools/")]
    footer = [("About", home + "/about/"), ("Privacy Policy", home + "/privacy-policy/"),
              ("Disclaimer", home + "/disclaimer/"), ("Terms", home + "/terms-and-conditions/")]
    n1, pid = setup_menu("Primary", "primary", primary)
    n2, fid = setup_menu("Footer", "footer", footer)
    changes += n1 + n2
    os.makedirs(os.path.dirname(SITE_JSON), exist_ok=True)
    json.dump({"pages": page_ids, "menus": {"primary": pid, "footer": fid}}, open(SITE_JSON, "w"), indent=2)
    print(f"{changes} changes")


if __name__ == "__main__":
    main()
