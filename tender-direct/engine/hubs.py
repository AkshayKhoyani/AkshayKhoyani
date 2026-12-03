"""Create / refresh hub pages on tenderdirect.in (idempotent, by slug).

Hubs are WordPress pages whose tender grid is the live [td_hub] shortcode, so they never go stale:
  /tenders-in-<state>/        one per state that has at least one published tender
  /closing-soon-tenders/      /new-tenders-today/      /big-value-tenders/
State hubs are created only once a state has tenders (no empty thin pages).

Usage: python3 hubs.py
"""
import json
import os
import re
import urllib.parse

from td import req

HERE = os.path.dirname(os.path.abspath(__file__))
def current_year():
    from datetime import datetime, timedelta, timezone
    return str(datetime.now(timezone(timedelta(hours=5, minutes=30))).year)


YEAR = current_year()


def state_slug(state):
    return re.sub(r"[^a-z0-9]+", "-", state.lower().replace("&", " ")).strip("-")


def _page(slug, title, intro, shortcode, seo_title, seo_desc, kw):
    content = f"<p>{intro}</p>\n{shortcode}\n<p><em>Tender Direct lists tenders from official notices and portals. Always verify details in the official tender document and bid only on the official portal.</em></p>"
    return {"slug": slug, "title": title, "content": content, "seo_title": seo_title[:65],
            "seo_description": seo_desc[:160], "keyword": kw}


def desired_pages(state_counts):
    YEAR = globals()["YEAR"]
    pages = [
        _page("closing-soon-tenders", f"Tenders Closing Soon {YEAR} – Last Date in Next 3 Days",
              "Tenders whose last date for bid submission falls in the next three days, from Central and State Governments, PSUs, banks, municipal bodies, panchayats and private companies across India.",
              '[td_hub status="Closing Soon" limit="60"]', f"Tenders Closing Soon {YEAR} – Last Date in 3 Days",
              "Tenders with last date in the next 3 days across India – Govt, PSU, bank, municipal and private. Value, EMD and official links.", "tenders closing soon"),
        _page("new-tenders-today", f"New Tenders Today – Latest Tenders in India {YEAR}",
              "The newest tenders added to Tender Direct in the last 24 hours from official sources, with value, EMD, last date and the official link.",
              '[td_hub new_days="1" limit="60"]', f"New Tenders Today – Latest Tenders in India {YEAR}",
              "Latest tenders added today from official sources – Central & State Govt, PSU, bank, municipal, panchayat, Pvt Ltd and MNC.", "new tenders today"),
        _page("big-value-tenders", f"Big Value Tenders {YEAR} – ₹10 Crore and Above",
              "High-value open tenders with an estimated value of ₹10 crore or more from PSUs, Central and State Governments and large companies.",
              '[td_hub min_value="100000000" limit="60"]', f"Big Value Tenders {YEAR} – ₹10 Crore & Above",
              "Open high-value tenders of ₹10 crore and above in India – PSU, Central & State Govt and large companies. Official links.", "big value tenders"),
    ]
    for state, n in sorted(state_counts.items()):
        if n <= 0 or state == "All India":
            continue
        pages.append(_page(
            f"tenders-in-{state_slug(state)}",
            f"{state} Tenders {YEAR} – Latest Govt, PSU, Municipal & Private Tenders",
            f"All open tenders in {state} on Tender Direct – State Government departments, municipal corporations and nagar palikas, panchayats and rural bodies, PSUs, banks and private companies – with value, EMD, last date and the official link.",
            f'[td_hub state="{state}"]',
            f"{state} Tenders {YEAR} – Govt, PSU & Municipal",
            f"Latest {state} tenders {YEAR}: State Govt, municipal, panchayat, PSU and private tenders with value, EMD, last date and official links.",
            f"{state} tenders {YEAR}"))
    return pages


def needs_update(existing, want):
    if not existing:
        return "create"
    if existing["title"]["raw"] != want["title"] or existing["content"]["raw"].strip() != want["content"].strip():
        return "update"
    return None


def state_counts_from_site():
    counts, page = {}, 1
    while True:
        q = urllib.parse.urlencode({"per_page": 100, "page": page, "status": "publish", "context": "edit", "_fields": "id,meta"})
        rows = req("GET", "/wp/v2/tender?" + q)
        for r in rows:
            st = (r.get("meta") or {}).get("_td_location_state", "")
            if st:
                counts[st] = counts.get(st, 0) + 1
        if len(rows) < 100:
            return counts
        page += 1


def main():
    pages = desired_pages(state_counts_from_site())
    registry_path = os.path.join(HERE, "HUB_PAGES.json")
    registry = json.load(open(registry_path)) if os.path.exists(registry_path) else {}
    changes = 0
    for p in pages:
        found = req("GET", f"/wp/v2/pages?slug={p['slug']}&status=publish,draft&context=edit")
        cur = found[0] if found else None
        act = needs_update(cur, p)
        body = {"slug": p["slug"], "title": p["title"], "content": p["content"], "status": "publish"}
        if act == "create":
            cur = req("POST", "/wp/v2/pages", body)
        elif act == "update":
            cur = req("POST", f"/wp/v2/pages/{cur['id']}", body)
        if act:
            req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": cur["id"], "meta": {
                "rank_math_title": p["seo_title"] + " | Tender Direct", "rank_math_description": p["seo_description"],
                "rank_math_focus_keyword": p["keyword"]}})
            changes += 1
        registry[p["slug"]] = cur["id"]
    json.dump(registry, open(registry_path, "w"), indent=2, sort_keys=True)
    print(f"{changes} hub pages created/updated, {len(pages)} total")


if __name__ == "__main__":
    main()
