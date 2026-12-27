"""One-time (6 Dec 2026, owner's order): give every existing job / admit card / result / answer key / syllabus /
exam-date page the new URL format: short title + official website + notification number.
WordPress keeps the old slug (_wp_old_slug) and 301-redirects the old URL; ej-404.php also resolves old slugs.
The matching spec files (jobs/*.json, updates/*.json) get the new slug so later --update runs keep it.
Usage: python3 tools/slug_site.py [--apply]"""
import glob, json, os, re, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "verify")); sys.path.insert(0, os.path.join(HERE, "tools"))
import wp
from title_site import official, TYPES
sys.argv, _argv = [sys.argv[0]], sys.argv
import verify as V
sys.argv = _argv


def main():
    apply = "--apply" in sys.argv
    specs = {}
    for f in glob.glob(os.path.join(HERE, "jobs", "*.json")) + glob.glob(os.path.join(HERE, "updates", "*.json")):
        if f.endswith(".in.json"):
            continue
        try:
            specs.setdefault(json.load(open(f)).get("slug"), []).append(f)
        except Exception:
            pass
    out, n = [], 0
    for t in TYPES:
        page = 1
        while True:
            try:
                b = wp.req("GET", f"/wp/v2/{t}?per_page=100&page={page}&context=edit&status=publish&_fields=id,slug,title,content,meta,link")
            except SystemExit:
                break
            if not b:
                break
            for p in b:
                host = official(p)
                title = re.sub(r"\s*\([a-z0-9.-]+\.[a-z]{2,}\)\s*$", "", p["title"]["raw"])
                short = re.split(r"\s+[–—-]\s+", title)[0]
                rows = [r[:2] for r in V.table_rows(p["content"]["raw"]) if len(r) >= 2]
                pseudo = {"short": short, "title": title, "links": [["Official Website", "https://" + host]] if host else [], "table": rows, "summary": []}
                new = wp.job_slug(pseudo)
                new_title = wp.title_with_site(p["title"]["raw"], host)
                body = {}
                if new and new != p["slug"]:
                    body["slug"] = new
                if new_title != p["title"]["raw"]:
                    body["title"] = new_title
                if not body:
                    continue
                n += 1
                out.append((t, p["id"], p["slug"], body.get("slug", p["slug"])))
                if apply:
                    r = wp.req("POST", f"/wp/v2/{t}/{p['id']}", body)
                    for f in specs.get(p["slug"], []):
                        s = json.load(open(f)); s["slug"] = r["slug"]; json.dump(s, open(f, "w"), indent=1, ensure_ascii=False)
                    print(t, p["id"], p["slug"], "->", r["slug"], flush=True)
                elif n <= 25:
                    print(t, p["id"], p["slug"], "->", new)
            if len(b) < 100:
                break
            page += 1
    json.dump(out, open(os.path.join(HERE, "tools", "slug_map_2026-12-06.json"), "w"), indent=0)
    print("changed" if apply else "would change", n)


if __name__ == "__main__":
    main()
