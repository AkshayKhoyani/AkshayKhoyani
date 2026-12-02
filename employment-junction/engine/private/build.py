"""Private company jobs: one page per company, refreshed from the company's own career site, plus the /private-jobs/ hub.

  python3 engine/private/build.py [--dry] [--only slug1,slug2] [--no-hub]

- Company list: engine/private/companies/*.json (ats != "none" -> page with live openings; "none" -> listed on the hub
  with its official careers link only, no thin page).
- Each page: /private-jobs/<slug>-careers/ (child of the hub page). Every "Apply" link goes to the company's official
  career site. Openings not seen before are marked NEW; snapshots live in engine/private/data/<slug>.json.
- No JobPosting schema on these list pages (Google: do not mark up job listing pages); the content is a plain table.
Auth for employmentjunction.in is injected by the network proxy.
"""
import datetime as dt
import glob
import html
import json
import os
import re
import subprocess
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ats  # noqa: E402
import image  # noqa: E402

SITE = "https://employmentjunction.in"
API = SITE + "/wp-json/wp/v2"
HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
DRY = "--dry" in sys.argv
ONLY = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
TODAY = dt.date.today()
YEAR = TODAY.year
HUB_SLUG = "private-jobs"
SHOW = 150  # rows on a company page
TH = 'style="padding: 9px; border: 1px solid #ddd;"'
HEAD = '<tr style="background: #0b5ed7; color: #fff;">'
TABLE = ('<div style="overflow-x: auto; max-width: 100%; -webkit-overflow-scrolling: touch;">'
         '<table style="width: 100%; border-collapse: collapse; font-size: 15px;"><tbody>')
INDUSTRY_ORDER = ["Banking & Finance", "IT & Tech", "E-commerce & Startups", "Consulting", "Pharma & Healthcare",
                  "FMCG, Food & Beverage", "Hotels, Tourism & Airlines", "Logistics", "Garments, Textile & Retail",
                  "Oil, Gas & Energy", "Telecom", "Automobile", "Manufacturing & Engineering"]


def curl(*a, body=None):
    cmd = ["curl", "-s", "--max-time", "120", "-H", "User-Agent: EJ-Engine/1.0", *a]
    if body is not None:
        cmd += ["-H", "Content-Type: application/json", "--data-binary", json.dumps(body)]
    return subprocess.run(cmd, capture_output=True, text=True).stdout


def esc(s):
    return html.escape(s or "", quote=True)


def fmt(d):
    try:
        return dt.date.fromisoformat(d).strftime("%d %b %Y")
    except Exception:
        return "–"


def companies():
    out, seen = [], set()
    for f in sorted(glob.glob(os.path.join(HERE, "companies", "*.json"))):
        for c in json.load(open(f)):
            if c.get("slug") and c["slug"] not in seen:
                seen.add(c["slug"])
                out.append(c)
    return out


def pages_by_slug():
    out = {}
    for pg in range(1, 20):
        try:
            d = json.loads(curl(f"{API}/pages?per_page=100&page={pg}&status=publish,draft&context=edit&_fields=id,slug,link,parent"))
        except Exception:
            break
        if not isinstance(d, list) or not d:
            break
        out.update({p["slug"]: p for p in d})
        if len(d) < 100:
            break
    return out


def upsert(slug, title, content, seo_title, desc, pages, parent=0, media=None):
    if DRY:
        print("DRY", slug, len(content))
        return f"{SITE}/{HUB_SLUG}/{slug}/" if parent else f"{SITE}/{slug}/"
    pid = pages.get(slug, {}).get("id")
    body = {"title": title, "slug": slug, "status": "publish", "content": content, "parent": parent}
    if media:
        body["featured_media"] = media
    r = json.loads(curl("-X", "POST", f"{API}/pages/{pid}" if pid else f"{API}/pages", body=body) or "{}")
    if "id" not in r:
        print("FAILED", slug, str(r)[:300])
        return None
    pages[slug] = {"id": r["id"], "link": r["link"], "slug": slug}
    curl("-X", "POST", f"{SITE}/wp-json/rankmath/v1/updateMeta", body={"objectType": "post", "objectID": r["id"], "meta": {
        "rank_math_title": seo_title, "rank_math_description": desc, "rank_math_focus_keyword": f"{title.split(' Careers')[0]} careers"}})
    print("updated" if pid else "created", r["link"])
    return r["link"]


def upload_image(path, title, alt):
    if DRY:
        return None
    r = json.loads(curl("-X", "POST", f"{API}/media", "-H", "Content-Type: image/jpeg",
                        "-H", f'Content-Disposition: attachment; filename="{os.path.basename(path)}"', "--data-binary", "@" + path) or "{}")
    if "id" not in r:
        print("image upload FAILED", str(r)[:200])
        return None
    curl("-X", "POST", f"{API}/media/{r['id']}", body={"title": title, "alt_text": alt})
    return r["id"]


def city(loc):
    l = (loc or "").lower()
    for c, name in [("bengaluru", "Bengaluru"), ("bangalore", "Bengaluru"), ("mumbai", "Mumbai"), ("pune", "Pune"),
                    ("hyderabad", "Hyderabad"), ("chennai", "Chennai"), ("gurgaon", "Gurugram"), ("gurugram", "Gurugram"),
                    ("noida", "Noida"), ("delhi", "Delhi"), ("kolkata", "Kolkata"), ("ahmedabad", "Ahmedabad"), ("jaipur", "Jaipur"),
                    ("kochi", "Kochi"), ("coimbatore", "Coimbatore"), ("chandigarh", "Chandigarh"), ("indore", "Indore"),
                    ("lucknow", "Lucknow"), ("vadodara", "Vadodara"), ("thiruvananthapuram", "Thiruvananthapuram"), ("trivandrum", "Thiruvananthapuram")]:
        if c in l:
            return name
    return "Other India"


def company_page(c, jobs, new_ids, open_since):
    n = len(jobs)
    cities = Counter(city(j["location"]) for j in jobs)
    top = ", ".join(f"{k} ({v})" for k, v in cities.most_common(6) if k != "Other India")
    jobs = sorted(jobs, key=lambda j: j.get("posted") or "", reverse=True)
    newn = sum(1 for j in jobs if j["url"] in new_ids)
    name, ind = c["name"], c.get("industry", "")
    out = [f"<p><strong>Last updated:</strong> {TODAY.strftime('%d %B %Y')} · <strong>{n}</strong> open jobs in India"
           + (f" · <strong>{newn}</strong> new since yesterday" if newn and newn < n else "") + "</p>"]
    out.append(f"<p>{esc(name)} is hiring in India. This page lists every current India opening published on the official "
               f"{esc(name)} career site ({esc(c.get('sub') or ind)}), refreshed every day by Employment Junction. "
               + (f"Most openings are in {esc(top)}. " if top else "")
               + "Click <strong>Apply</strong> to open the job on the official career site and apply there.</p>")
    out.append(f"<p lang=\"hi\">{esc(name)} में भारत की सभी नई नौकरियाँ – रोज़ अपडेट। Apply पर क्लिक करके कंपनी की आधिकारिक वेबसाइट पर आवेदन करें।</p>")
    out.append(f"<h2>{esc(name)} Jobs in India – Quick Summary</h2>" + TABLE
               + f'<tr><td {TH}><strong>Company</strong></td><td {TH}>{esc(name)}</td></tr>'
               + f'<tr><td {TH}><strong>Industry</strong></td><td {TH}>{esc(ind)}{" – " + esc(c["sub"]) if c.get("sub") else ""}</td></tr>'
               + f'<tr><td {TH}><strong>Open jobs in India</strong></td><td {TH}>{n}</td></tr>'
               + (f'<tr><td {TH}><strong>Top locations</strong></td><td {TH}>{esc(top)}</td></tr>' if top else "")
               + f'<tr><td {TH}><strong>How to apply</strong></td><td {TH}>Online, on the official career site</td></tr>'
               + f'<tr><td {TH}><strong>Official careers page</strong></td><td {TH}><a href="{esc(c["careers"])}" target="_blank" rel="noopener nofollow">{esc(c["careers"])}</a></td></tr>'
               + "</tbody></table></div>")
    out.append(f"<h2>Latest {esc(name)} Job Openings in India</h2>")
    if jobs:
        rows = [HEAD + f"<th {TH}>Job Title</th><th {TH}>Location</th><th {TH}>Posted</th><th {TH}>Apply</th></tr>"]
        for i, j in enumerate(jobs[:SHOW]):
            bg = ' style="background: #f6f6f6;"' if i % 2 else ""
            new = ' <span style="background:#ef4444;color:#fff;font-size:11px;font-weight:700;padding:2px 6px;border-radius:6px;">NEW</span>' if j["url"] in new_ids and newn < n else ""
            dept = f'<br><small>{esc(j["dept"])}</small>' if j.get("dept") else ""
            rows.append(f'<tr{bg}><td {TH}>{esc(j["title"])}{new}{dept}</td><td {TH}>{esc(j["location"])}</td>'
                        f'<td {TH}>{fmt(j.get("posted") or open_since.get(j["url"], ""))}</td>'
                        f'<td {TH}><a href="{esc(j["url"])}" target="_blank" rel="noopener nofollow"><strong>Apply</strong></a></td></tr>')
        out.append(TABLE + "".join(rows) + "</tbody></table></div>")
        if n > SHOW:
            out.append(f'<p>Showing the latest {SHOW} of {n} openings. See all on the <a href="{esc(c["careers"])}" target="_blank" rel="noopener nofollow">official {esc(name)} career site</a>.</p>')
    else:
        out.append(f'<p>No India opening is listed on the official career site today. New openings appear here automatically – '
                   f'or check the <a href="{esc(c["careers"])}" target="_blank" rel="noopener nofollow">official {esc(name)} career site</a>.</p>')
    if len(cities) > 1:
        out.append(f"<h2>{esc(name)} Jobs by City</h2><p>" + " · ".join(f"<strong>{k}</strong>: {v}" for k, v in cities.most_common()) + "</p>")
    faq = [(f"How do I apply for {name} jobs?", f"Click Apply next to the job. It opens the job on the official {esc(name)} career site, where you create a profile and submit your application."),
           (f"Is there any fee to apply at {name}?", f"No. {esc(name)} and Employment Junction never ask for money for a job. Report anyone who asks for a fee or deposit."),
           (f"How often is this list updated?", "Every day, directly from the official career site. Openings that are closed by the company disappear from this page."),
           (f"Where are {name} jobs in India?", f"Currently: {esc(top)}." if top else "See the Location column in the table above.")]
    out.append(f"<h2>Frequently Asked Questions</h2>" + "".join(f"<h3>{esc(q)}</h3><p>{a}</p>" for q, a in faq))
    out.append(f'<p>More companies: <a href="{SITE}/{HUB_SLUG}/">Private Jobs in India {YEAR} – all companies</a>.</p>')
    out.append(f"<p><em>Employment Junction is not affiliated with {esc(name)}. Job details belong to the employer – always verify on the official career site before applying.</em></p>")
    return "\n".join(out)


def hub_page(rows, extra):
    total = sum(r[2] for r in rows)
    out = [f"<p><strong>Last updated:</strong> {TODAY.strftime('%d %B %Y')} · <strong>{len(rows)}</strong> companies · <strong>{total:,}</strong> open jobs in India</p>",
           f"<p>Latest private jobs in India {YEAR} from top companies – banks, NBFCs, IT, tech, e-commerce, pharma, hospitals, FMCG, hotels, "
           "logistics, oil & gas, telecom, automobile and manufacturing. Every opening comes from the company's own official career site and is refreshed daily. "
           "Open a company to see all its India jobs with location and a direct Apply link.</p>",
           '<p lang="hi">भारत की बड़ी प्राइवेट कंपनियों की सभी नई नौकरियाँ – सीधे कंपनी की आधिकारिक वेबसाइट से, रोज़ अपडेट।</p>']
    by = {}
    for r in rows:
        by.setdefault(r[0].get("industry") or "Other", []).append(r)
    for c in extra:
        by.setdefault(c.get("industry") or "Other", [])
    order = [i for i in INDUSTRY_ORDER if i in by] + sorted(i for i in by if i not in INDUSTRY_ORDER)
    out.append("<p><strong>Jump to:</strong> " + " · ".join(f'<a href="#{re.sub("[^a-z]+", "-", i.lower())}">{esc(i)}</a>' for i in order) + "</p>")
    for ind in order:
        items = sorted(by[ind], key=lambda r: -r[2])
        out.append(f'<h2 id="{re.sub("[^a-z]+", "-", ind.lower())}">{esc(ind)} Jobs {YEAR}</h2>')
        if items:
            t = [HEAD + f"<th {TH}>Company</th><th {TH}>Type</th><th {TH}>Open Jobs in India</th></tr>"]
            for i, (c, link, n) in enumerate(items):
                bg = ' style="background: #f6f6f6;"' if i % 2 else ""
                t.append(f'<tr{bg}><td {TH}><a href="{link}"><strong>{esc(c["name"])} Careers</strong></a></td><td {TH}>{esc(c.get("sub", ""))}</td><td {TH}>{n}</td></tr>')
            out.append(TABLE + "".join(t) + "</tbody></table></div>")
        more = sorted((c for c in extra if (c.get("industry") or "Other") == ind), key=lambda c: c["name"])
        if more:
            out.append("<p><strong>More official career sites:</strong> " + " · ".join(
                f'<a href="{esc(c["careers"])}" target="_blank" rel="noopener nofollow">{esc(c["name"])}</a>' for c in more) + "</p>")
    out.append("<h2>Frequently Asked Questions</h2>"
               "<h3>Are these jobs genuine?</h3><p>Yes – every job is taken from the company's own official career site, and the Apply button opens it there.</p>"
               "<h3>Do I have to pay to apply?</h3><p>No. Genuine companies never charge a fee for a job. Never pay anyone who promises a private job.</p>"
               "<h3>How often is the list updated?</h3><p>Every day. Closed openings are removed automatically.</p>")
    out.append(f'<p>Looking for government jobs? See <a href="{SITE}/">Latest Sarkari Naukri {YEAR}</a>.</p>')
    return "\n".join(out)


def main():
    os.makedirs(DATA, exist_ok=True)
    allc = companies()
    live = [c for c in allc if c.get("ats") in ats.FETCH]
    extra = [c for c in allc if c.get("ats") not in ats.FETCH and c.get("careers")]
    pages = {} if DRY else pages_by_slug()
    hub_id = pages.get(HUB_SLUG, {}).get("id")
    if not hub_id and not DRY:  # create the hub first so company pages can be its children
        upsert(HUB_SLUG, f"Private Jobs in India {YEAR}", "<p>Updating…</p>", f"Private Jobs in India {YEAR} – Latest Company Jobs (Daily)",
               "Latest private company jobs in India from official career sites – banks, IT, pharma, FMCG, hotels, logistics and more.", pages)
        hub_id = pages.get(HUB_SLUG, {}).get("id")
    if not DRY:
        image.logo_mod.grab_all([c for c in live if not ONLY or c["slug"] in ONLY])
    rows = []
    for c in live:
        slug = c["slug"] + "-careers"
        snap_f = os.path.join(DATA, c["slug"] + ".json")
        raw = json.load(open(snap_f)) if os.path.exists(snap_f) else {}
        meta = raw if "jobs" in raw else {"jobs": raw}
        snap = meta["jobs"]
        link = pages.get(slug, {}).get("link") or f"{SITE}/{HUB_SLUG}/{slug}/"
        if ONLY and c["slug"] not in ONLY:
            rows.append((c, link, len(snap)))
            continue
        jobs = ats.fetch(c)
        print(f"{c['name']}: {len(jobs)} India openings")
        if not jobs and snap:  # career site down today: keep yesterday's page rather than emptying it
            rows.append((c, link, len(snap)))
            continue
        first_run = not snap
        new_ids = set() if first_run else {j["url"] for j in jobs if j["url"] not in snap}
        seen = {j["url"]: snap.get(j["url"]) or TODAY.isoformat() for j in jobs}
        name = c["name"]
        cities = [k for k, _ in Counter(city(j["location"]) for j in jobs).most_common() if k != "Other India"]
        t = image.tier(len(jobs))
        if not DRY and (not meta.get("media") or meta.get("tier") != t):  # new page or the "N+ jobs" figure changed
            img = os.path.join("/tmp", c["slug"] + "-careers.jpg")
            image.render(c, len(jobs), cities, img)
            mid = upload_image(img, f"{name} Careers {YEAR}", f"{name} careers {YEAR} – jobs in India")
            if mid:
                meta["media"], meta["tier"] = mid, t
        link = upsert(slug, f"{name} Careers {YEAR} – Latest Jobs in India",
                      company_page(c, jobs, new_ids, seen),
                      f"{name} Careers {YEAR}: {len(jobs)} Jobs in India – Apply Online",
                      f"{name} jobs in India {YEAR}: {len(jobs)} current openings with location and official apply link, updated daily.",
                      pages, parent=hub_id or 0, media=meta.get("media")) or link
        if not DRY:
            meta["jobs"] = seen
            json.dump(meta, open(snap_f, "w"), indent=0)
        rows.append((c, link, len(jobs)))
    if "--no-hub" not in sys.argv:
        upsert(HUB_SLUG, f"Private Jobs in India {YEAR}", hub_page(rows, extra),
               f"Private Jobs in India {YEAR} – {sum(r[2] for r in rows):,}+ Company Jobs (Updated Daily)",
               "Latest private company jobs in India from official career sites – banks, NBFC, IT, pharma, hospitals, FMCG, hotels, logistics, oil & gas, telecom, auto.",
               pages)


if __name__ == "__main__":
    main()
