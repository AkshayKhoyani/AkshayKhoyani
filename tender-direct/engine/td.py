"""TenderDirect publisher: tender spec (JSON) -> premium page + `_td_*` meta + terms + featured image -> WordPress.

Auth: the network proxy injects the WordPress Application Password for tenderdirect.in. Never add an
Authorization header and never print credentials.

Usage:
  python3 td.py specs/<slug>.json [--status draft|publish] [--update <id>] [--no-image] [--new-image]
An existing tender with the same Tender ID is always updated in place (never duplicated).
"""
import argparse
import html
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime

import spec as specmod

SITE = "https://tenderdirect.in"
API = SITE + "/wp-json"
HERE = os.path.dirname(os.path.abspath(__file__))
UA = "TD-Engine/1.0"
PH = "see official tender document"
def e(text, quote=True):
    """HTML-escape, and neutralise [ ] so source text can never run as a WordPress shortcode."""
    return html.escape(str(text), quote=quote).replace("[", "&#91;").replace("]", "&#93;")




class Conflict(Exception):
    """The server refused a create because the Tender ID already exists (another run won the race)."""


def req(method, path, data=None, headers=None, raw=None):
    url = path if path.startswith("http") else API + path
    body = raw if raw is not None else (json.dumps(data).encode() if data is not None else None)
    h = {"Content-Type": "application/json", "User-Agent": UA}
    h.update(headers or {})
    r = urllib.request.Request(url, data=body, method=method, headers=h)
    try:
        with urllib.request.urlopen(r, timeout=120) as resp:
            return json.loads(resp.read() or b"null")
    except urllib.error.HTTPError as err:
        body = err.read()[:400]
        if err.code == 409 and b"td_duplicate_tender" in body:
            raise Conflict(body.decode("utf-8", "replace"))
        sys.exit(f"{method} {url} -> {err.code}: {body!r}")


# ---------- formatting ----------

def inr(v):
    """Indian rupee format: 24000000 -> ₹2.4 Cr, 480000 -> ₹4.8 Lakh, 5000 -> ₹5,000; None -> placeholder."""
    if v is None:
        return PH
    if v == 0:
        return "Nil"
    if v >= 10_000_000:
        return "₹" + f"{v / 10_000_000:.2f}".rstrip("0").rstrip(".") + " Cr"
    if v >= 100_000:
        return "₹" + f"{v / 100_000:.2f}".rstrip("0").rstrip(".") + " Lakh"
    s = str(v)
    head, tail = s[:-3], s[-3:]
    groups = []
    while len(head) > 2:
        groups.insert(0, head[-2:])
        head = head[:-2]
    if head:
        groups.insert(0, head)
    return "₹" + ",".join(groups + [tail]) if groups else "₹" + tail


def nice_date(d, t=None):
    if not d:
        return PH
    out = datetime.strptime(d, "%Y-%m-%d").strftime("%d %b %Y").lstrip("0")
    if t:
        out += ", " + datetime.strptime(t, "%H:%M").strftime("%I:%M %p").lstrip("0")
    return out


# ---------- page HTML ----------

TCSS = (".tdp{font-size:17px;line-height:1.7;max-width:100%;overflow-wrap:anywhere}.tdp h2{font-size:1.3em;margin:1.6em 0 .6em}"
        ".tdp table{width:100%;border-collapse:collapse;margin:.6em 0 1.2em;font-size:.95em}.tdp td,.tdp th{border:1px solid var(--td-line,#e3e6ee);padding:9px 11px;text-align:left;vertical-align:top}"
        ".tdp th{background:var(--td-soft,#f4f6fb)}.tdp-sum{border-radius:16px;padding:18px;margin:0 0 1.4em;background:linear-gradient(135deg,#0b1f4b,#13306e);color:#fff}"
        ".tdp-sum h4{margin:0 0 12px;font-size:1.05em;color:#ffd166}.tdp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}"
        ".tdp-g div{background:rgba(255,255,255,.08);border-radius:10px;padding:9px 11px}.tdp-g small{display:block;opacity:.75;font-size:.78em}.tdp-g b{font-size:1em}"
        ".tdp-g .hot{background:#c81e1e}.tdp-bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.tdp-btn{display:inline-block;padding:10px 16px;border-radius:10px;font-weight:700;text-decoration:none!important;color:#fff!important}"
        ".tdp-btn.pdf{background:#e85d04}.tdp-btn.ptl{background:#2563eb}.tdp-btn.wa{background:#16a34a}.tdp-badges{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}"
        ".tdp-badges span{font-size:.8em;font-weight:700;padding:4px 10px;border-radius:999px;background:var(--td-soft,#eef2ff);color:var(--td-ink,#1e2a55)}"
        ".tdp-badges .ok{background:#dcfce7;color:#166534}.tdp-upd{background:#fff7d6;border-left:4px solid #f59e0b;padding:10px 14px;border-radius:8px;color:#5b4200}"
        ".tdp-award{background:#ecfdf5;border-left:4px solid #10b981;padding:10px 14px;border-radius:8px;color:#064e3b}"
        ".tdp-hi{background:var(--td-soft,#f4f6fb);border-radius:12px;padding:12px 16px}.tdp-note{font-size:.85em;opacity:.8}")


def _table(head, rows):
    th = "".join(f"<th>{e(h)}</th>" for h in head)
    body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f"<table><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>"


def _links(s):
    pdf = next((u for k, u in s["links"] if "pdf" in k.lower() or "document" in k.lower()), "")
    portal = next((u for k, u in s["links"] if u != pdf), "") or s.get("official_source_url", "")
    return pdf, portal


def tiles(s):
    m = s["money"]
    return [
        ("Tender Value", inr(m["estimated_value"]), False),
        ("EMD", inr(m["emd_value"]), False),
        ("Document Fee", inr(m["document_fee"]), False),
        ("Last Date", nice_date(s["deadline_date"], s["deadline_time"]), True),
        ("Pre-bid Meeting", nice_date(s.get("prebid_date_iso"), s.get("prebid_date_time")) if s.get("prebid_date") else "Not mentioned", False),
        ("Bid Opening", nice_date(s.get("bid_opening_date_iso"), s.get("bid_opening_date_time")) if s.get("bid_opening_date") else PH, False),
        ("Portal", e(s.get("portal_name") or PH), False),
        ("Tender ID", e(s["tender_id"]), False),
    ]


def page_url(s):
    return f"{SITE}/tender/{s['slug']}/"


def render(s):
    pdf, portal = _links(s)
    wa = "https://wa.me/?text=" + urllib.parse.quote(f"{s['title']}\n👉 {page_url(s)}")
    out = [f"<style>{TCSS}</style>", '<div class="tdp">']
    if s.get("updated_note"):
        out.append(f'<p class="tdp-upd">🔔 <strong>{e(s["updated_note"])}</strong></p>')
    badges = [s["org_type"], s["state"] + (f" · {s['city']}" if s.get("city") else ""), s.get("tender_type", ""), s.get("area", "")]
    out.append('<div class="tdp-badges">' + "".join(f"<span>{e(b)}</span>" for b in badges if b) +
               '<span class="ok">✔ From official source</span></div>')
    tl = "".join(f'<div class="{"hot" if hot else ""}"><small>{e(k)}</small><b>{v if k in ("Portal", "Tender ID") else e(v)}</b></div>'
                 for k, v, hot in tiles(s))
    btns = ""
    if pdf:
        btns += f'<a class="tdp-btn pdf" href="{e(pdf)}" target="_blank" rel="noopener nofollow">📄 Official Tender Document</a>'
    if portal:
        btns += f'<a class="tdp-btn ptl" href="{e(portal)}" target="_blank" rel="noopener nofollow">🔗 Official Portal</a>'
    btns += f'<a class="tdp-btn wa" href="{e(wa)}" target="_blank" rel="noopener">💬 WhatsApp Share</a>'
    out.append(f'<div class="tdp-sum"><h4>⚡ Quick Summary – {e(s["org_name"])}</h4><div class="tdp-g">{tl}</div><div class="tdp-bt">{btns}</div></div>')
    out += [f"<p>{e(p)}</p>" for p in s["intro"]]

    m = s["money"]
    details = [
        ("Organisation", e(s["org_name"])), ("Organisation Type", e(s["org_type"])),
        ("Tender ID", e(s["tender_id"])), ("Reference / NIT No.", e(s.get("reference_no") or PH)),
        ("Tender Type", e(s.get("tender_type") or PH)), ("Category", e(s["category"])),
        ("Location", e(", ".join(x for x in (s.get("city"), s.get("district"), s["state"]) if x))),
        ("Tender Value", e(inr(m["estimated_value"]))), ("EMD", e(inr(m["emd_value"]))),
        ("Document Fee", e(inr(m["document_fee"]))), ("Portal", e(s.get("portal_name") or PH)),
    ]
    out.append(f"<h2>📋 Tender Details</h2>{_table(['Particular', 'Details'], details)}")
    for sec in s["sections"]:
        out.append(f"<h2>{e(sec['h'])}</h2>")
        out += [f"<p>{e(p)}</p>" for p in sec.get("p", [])]
        if sec.get("ul"):
            out.append("<ul>" + "".join(f"<li>{e(x)}</li>" for x in sec["ul"]) + "</ul>")
        if sec.get("table"):
            out.append(_table(sec.get("th", ["Particular", "Details"]), [[e(c) for c in r] for r in sec["table"]]))
    if s.get("eligibility"):
        out.append("<h2>✅ Eligibility Criteria</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in s["eligibility"]) + "</ul>")
    if s.get("documents_required"):
        out.append("<h2>📑 Documents Required</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in s["documents_required"]) + "</ul>")
    dates = [("Published", nice_date(s.get("publish_date_iso"), s.get("publish_date_time")) if s.get("publish_date") else PH)]
    if s.get("prebid_date"):
        dates.append(("Pre-bid Meeting", nice_date(s["prebid_date_iso"], s.get("prebid_date_time"))))
    dates.append(("Last Date for Bid Submission", f"<strong>{e(nice_date(s['deadline_date'], s['deadline_time']))}</strong>"))
    dates.append(("Bid Opening", nice_date(s.get("bid_opening_date_iso"), s.get("bid_opening_date_time")) if s.get("bid_opening_date") else PH))
    out.append("<h2>📅 Important Dates</h2>" + _table(["Event", "Date"], [[k, v if v.startswith("<strong>") else e(v)] for k, v in dates]))
    if s.get("how_to_bid"):
        out.append("<h2>📝 How to Bid</h2><ol>" + "".join(f"<li>{e(x)}</li>" for x in s["how_to_bid"]) + "</ol>")
    if s.get("contact_email") or s.get("contact_phone") or s.get("contact_address"):
        rows = [(k, e(v)) for k, v in (("Address", s.get("contact_address")), ("Email", s.get("contact_email")), ("Phone", s.get("contact_phone"))) if v]
        out.append("<h2>📞 Contact for Queries</h2>" + _table(["Contact", "Details"], rows))
    if s.get("corrigendum"):
        out.append("<h2>🔁 Corrigendum / Changes</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in s["corrigendum"]) + "</ul>")
    if s.get("award_info"):
        out.append(f'<h2>🏆 Tender Awarded</h2><p class="tdp-award">{e(s["award_info"])}</p>')
    out.append("<h2>🔗 Important Links</h2>" + _table(["Link", "Open"], [[e(k), f'<a href="{e(u)}" target="_blank" rel="noopener nofollow">Click Here</a>'] for k, u in s["links"]]))
    out.append(f"<h2>❓ Frequently Asked Questions</h2>")
    out += [f"<h3>{e(q)}</h3><p>{e(a)}</p>" for q, a in s["faq"]]
    out.append(f'<h2>🇮🇳 Hindi Summary (हिंदी सारांश)</h2><div class="tdp-hi"><p>{e(s["hindi_summary"])}</p></div>')
    if s.get("documents_read"):
        docs = "; ".join(f'{e(d.get("title") or "Official document")} ({int(d["pages"])} pages)' for d in s["documents_read"]
                         if d.get("pages"))
        out.append(f'<p class="tdp-note"><strong>How this page was written:</strong> written after reading the complete official '
                   f'document(s) – {docs} – and explained in simple words. Check every figure in the official document before bidding.</p>')
    out.append('<p class="tdp-note"><strong>Disclaimer:</strong> Tender Direct is an independent information portal and is not affiliated with '
               'the issuing organisation. Details are taken from the official tender notice; always verify them in the official tender '
               'document and submit your bid only on the official portal. We never charge money for any tender.</p>')
    out.append("</div>")
    return "\n".join(out)


# ---------- WordPress ----------

META_MAP = {
    "tender_id": "tender_id", "reference_no": "reference_no", "org_name": "org_name", "tender_type": "tender_type",
    "portal_name": "portal_name", "state": "location_state", "city": "location_city", "district": "district", "area": "area",
    "deadline_date": "submission_deadline", "deadline_time": "deadline_time", "publish_date_iso": "publish_date",
    "prebid_date_iso": "prebid_date", "bid_opening_date_iso": "bid_opening_date", "contact_email": "contact_email",
    "contact_phone": "contact_phone", "updated_note": "updated_note", "award_info": "award_info",
    "official_source_url": "official_source_url",
}


def post_payload(s, content, status, media_id=None):
    pdf, portal = _links(s)
    meta = {"_td_" + dst: str(s.get(src) or "") for src, dst in META_MAP.items()}
    for k in specmod.MONEY:
        v = s["money"][k]
        meta["_td_" + k] = "" if v is None else str(v)
    meta["_td_portal_url"] = portal
    meta["_td_tender_doc_url"] = pdf
    meta["_td_eligibility"] = "\n".join(s.get("eligibility", []))
    meta["_td_documents_required"] = "\n".join(s.get("documents_required", []))
    meta["_td_corrigendum"] = "\n".join(s.get("corrigendum", []))
    meta["_td_is_verified"] = "1"
    p = {"title": s["title"], "slug": s["slug"], "content": content, "status": status,
         "excerpt": s["seo"]["description"], "meta": meta}
    if media_id:
        p["featured_media"] = media_id
    return p


def find_existing(tender_id, org_name=""):
    """Existing tender with this Tender ID (or this reference no. from the same organisation)."""
    q = urllib.parse.urlencode({"td_tender_id": tender_id, "td_org": org_name, "status": "publish,draft,pending,future",
                                "context": "edit", "_fields": "id"})
    found = req("GET", "/wp/v2/tender?" + q)
    if len(found) > 1:
        sys.exit(f"ambiguous: {len(found)} tenders match {tender_id!r} ({org_name}) – ids {[f['id'] for f in found]}; fix by hand")
    return found[0]["id"] if found else None


def save_tender(payload, target, tender_id, org_name):
    """Create or update; if a parallel run created the same Tender ID first, update that post instead."""
    if target:
        return req("POST", f"/wp/v2/tender/{target}", payload)
    try:
        return req("POST", "/wp/v2/tender", payload)
    except Conflict:
        existing = find_existing(tender_id, org_name)
        if not existing:
            raise
        return req("POST", f"/wp/v2/tender/{existing}", payload)


def term_ids(tax, name):
    found = req("GET", f"/wp/v2/{tax}?" + urllib.parse.urlencode({"per_page": 100, "_fields": "id,name"}))
    for t in found:
        if html.unescape(t["name"]) == name:
            return [t["id"]]
    sys.exit(f"term {name!r} not found in {tax}")


def upload_image(path, title):
    for attempt in range(3):
        try:
            m = req("POST", "/wp/v2/media", raw=open(path, "rb").read(),
                    headers={"Content-Type": "image/jpeg", "Content-Disposition": f'attachment; filename="{os.path.basename(path)}"'})
            req("POST", f"/wp/v2/media/{m['id']}", {"title": title, "alt_text": title})
            return m["id"]
        except SystemExit as err:
            print("upload retry", attempt + 1, err)
            time.sleep(10 * (attempt + 1))
    sys.exit("image upload failed")


def submit_indexnow(link):
    """Ask Bing / Yandex (IndexNow, via Rank Math) to crawl a new or updated tender at once."""
    try:
        req("POST", "/rankmath/v1/in/submitUrls", {"urls": link})
    except SystemExit as err:
        print("IndexNow submit failed:", err)


def needs_image(target, no_image, new_image):
    """New tenders get a featured image; updates keep the existing one unless --new-image."""
    if no_image:
        return False
    return target is None or new_image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("spec")
    ap.add_argument("--status", default="draft", choices=["draft", "publish"])
    ap.add_argument("--update", type=int)
    ap.add_argument("--no-image", action="store_true")
    ap.add_argument("--new-image", action="store_true", help="re-render the featured image on update")
    a = ap.parse_args()
    s = specmod.load(a.spec)
    out_dir = os.path.join(HERE, "out")
    os.makedirs(out_dir, exist_ok=True)
    target = a.update or find_existing(s["tender_id"], s["org_name"])
    if not target:
        specmod.check_depth(s)
    content = render(s)
    open(os.path.join(out_dir, s["slug"] + ".html"), "w").write(content)
    media_id = None
    if needs_image(target, a.no_image, a.new_image):
        import featured
        img = os.path.join(out_dir, s["slug"] + ".jpg")
        featured.featured_image(s, img)
        media_id = upload_image(img, s["title"])
    p = post_payload(s, content, a.status, media_id)
    p["org_type"] = term_ids("org_type", s["org_type"])
    p["tender_category"] = term_ids("tender_category", s["category"])
    post = save_tender(p, target, s["tender_id"], s["org_name"])
    req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": post["id"], "meta": {
        "rank_math_title": s["seo"]["title"] + " | Tender Direct", "rank_math_description": s["seo"]["description"],
        "rank_math_focus_keyword": s["seo"]["keyword"]}})
    if post["status"] == "publish":
        submit_indexnow(post["link"])
    print(json.dumps({"id": post["id"], "status": post["status"], "link": post["link"], "media": media_id, "updated": bool(target)}))


if __name__ == "__main__":
    main()
