"""Daily Current Affairs (GK) post for employmentjunction.in.

Input: engine/gk/data/<YYYY-MM-DD>.json  (written by the daily research run, see engine/gk/DAILY_GK.md)
  {"date": "2026-11-29",
   "items": [{"cat": "National|International|Economy & Banking|Science & Tech|Environment|Sports|Awards & Honours|Appointments|Defence|States|Important Days",
              "title": "...", "summary": "2-3 sentences", "points": ["exam fact", ...], "exam": "one-line exam point",
              "source": "https://...", "source_name": "PIB"}],
   "quiz": [{"q": "...", "o": ["a", "b", "c", "d"], "a": 0, "e": "explanation"}]}
Output: WordPress post /daily-current-affairs-<d>-<month>-<yyyy>/ in category "Daily Current Affairs" + featured image + Rank Math meta,
        and the hub page /daily-current-affairs/ (all days, newest first).
Usage: python3 engine/gk/daily_gk.py engine/gk/data/2026-11-29.json [--draft]
"""
import base64
import datetime as dt
import html
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.dirname(HERE)
sys.path.insert(0, ENGINE); sys.path.insert(0, os.path.join(ENGINE, "mock"))
import wp  # noqa: E402
from build_tests import CSS_MIN, JS  # noqa: E402

SITE = wp.SITE
E = html.escape
CAT_SLUG, CAT_NAME = "daily-current-affairs", "Daily Current Affairs"
HUB_SLUG = "daily-current-affairs"
ORDER = ["National", "International", "States", "Economy & Banking", "Science & Tech", "Defence", "Environment", "Awards & Honours", "Appointments",
         "Sports", "Important Days"]
ICON = {"National": "🇮🇳", "International": "🌍", "States": "🗺️", "Economy & Banking": "💰", "Science & Tech": "🚀", "Defence": "🛡️", "Environment": "🌱",
        "Awards & Honours": "🏆", "Appointments": "👤", "Sports": "🏅", "Important Days": "📅"}
COL = {"National": "#ff9933", "International": "#2563eb", "States": "#0d9488", "Economy & Banking": "#16a34a", "Science & Tech": "#7c3aed", "Defence": "#475569",
       "Environment": "#65a30d", "Awards & Honours": "#d97706", "Appointments": "#db2777", "Sports": "#dc2626", "Important Days": "#0891b2"}

CSS = (".wrap.layout>div{min-width:0}.ejca{contain:inline-size;font-size:17px;line-height:1.7}.ejca *{box-sizing:border-box}"
       ".ejca-hero{border-radius:22px;padding:22px;color:#fff;background:linear-gradient(125deg,#0b2a66,#1d4ed8 55%,#7c3aed);box-shadow:0 14px 34px rgba(29,78,216,.25)}"
       ".ejca-hero .tg{display:inline-block;background:#ffd60a;color:#111;font-weight:900;font-size:12px;letter-spacing:.8px;padding:5px 12px;border-radius:999px}"
       ".ejca .ejca-hero h2{color:#fff!important;background:none!important;border:0!important;padding:0!important;margin:10px 0 6px!important;font-size:26px!important}"
       ".ejca-hero p{color:#dbeafe;margin:0}.ejca-st{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}"
       ".ejca-st a{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);color:#fff!important;text-decoration:none!important;border-radius:999px;padding:6px 12px;font-weight:800;font-size:13.5px}"
       ".ejca h2{margin:30px 0 12px!important;padding:11px 16px!important;border-radius:12px;background:linear-gradient(90deg,#eef4ff,#fff);border-left:6px solid var(--c,#0b3d91);color:#0b2a66!important;font-size:23px!important}"
       ".ejca-it{background:#fff;border:1px solid #e6ebf4;border-left:5px solid var(--c,#2563eb);border-radius:16px;padding:16px 18px;margin:12px 0;box-shadow:0 6px 18px rgba(15,23,42,.05)}"
       ".ejca-it h3{margin:0 0 6px!important;font-size:19px!important;color:#0f172a!important;line-height:1.35}.ejca-it p{margin:0 0 8px!important}"
       ".ejca-it ul{margin:6px 0 8px 18px!important;padding:0}.ejca-it li{margin:2px 0}"
       ".ejca-ex{background:#fffbeb;border:1px dashed #f59e0b;border-radius:10px;padding:8px 12px;font-weight:700;color:#78350f;font-size:15.5px}"
       ".ejca-src{font-size:13px;color:#64748b}.ejca-src a{color:#1d4ed8!important}"
       ".ejca-ol{counter-reset:k;list-style:none;margin:0!important;padding:0!important}.ejca-ol li{counter-increment:k;position:relative;padding:9px 12px 9px 48px;border-bottom:1px solid #eef2f7}"
       ".ejca-ol li:before{content:counter(k);position:absolute;left:8px;top:8px;width:28px;height:28px;border-radius:50%;background:#0b3d91;color:#fff;font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center}"
       ".ejca-cta{border-radius:18px;padding:18px;background:linear-gradient(120deg,#fef3c7,#fde68a);border:1px solid #f59e0b;margin:22px 0;font-weight:700}"
       ".ejca-cta a{color:#0b2a66!important}")


def nice(d):
    return f"{d.day} {d.strftime('%B %Y')}"


def quiz_html(title, qs, url):
    b64 = lambda t: base64.b64encode(t.encode("utf-8")).decode()
    data = {"id": "gk-" + url.rstrip("/").rsplit("/", 1)[-1], "title": title, "exam": "Daily Current Affairs", "duration": max(5, len(qs)),
            "marking": {"correct": 1, "wrong": 0}, "sections": [{"name": "Current Affairs", "questions": qs}], "next": [], "url": url}
    return (f"<style>{CSS_MIN}</style>" + '<div id="ejq"></div>' + "<script>!function(){function d(b){return decodeURIComponent(escape(atob(b)))}"
            f'window.__EJQ=JSON.parse(d("{b64(json.dumps(data, ensure_ascii=False))}"));new Function(d("{b64(JS)}"))()' + "}()</script>")


def category_id():
    c = wp.req("GET", f"/wp/v2/categories?slug={CAT_SLUG}")
    if c:
        return c[0]["id"]
    return wp.req("POST", "/wp/v2/categories", {"name": CAT_NAME, "slug": CAT_SLUG,
                                                "description": "Daily current affairs and GK for SSC, Railway, Banking, Police, UPSC and State exams."})["id"]


def build(D, d, url):
    items = sorted(D["items"], key=lambda x: ORDER.index(x["cat"]) if x["cat"] in ORDER else 99)
    cats = [c for c in ORDER if any(i["cat"] == c for i in items)] + sorted({i["cat"] for i in items} - set(ORDER))
    slug = lambda c: "ca-" + "".join(ch for ch in c.lower() if ch.isalnum())
    hero = (f'<div class="ejca-hero"><span class="tg">📰 DAILY CURRENT AFFAIRS · {E(nice(d)).upper()}</span>'
            f"<h2>Current Affairs {E(nice(d))} – Top {len(items)} News for Govt Exams</h2>"
            f"<p>Important national & international news of {E(nice(d))} with exam points, one-liners and a free quiz – "
            "useful for SSC, Railway, Banking, Police, UPSC and State PSC exams.</p>"
            '<div class="ejca-st">' + "".join(f'<a href="#{slug(c)}">{ICON.get(c, "📌")} {E(c)}</a>' for c in cats) +
            '<a href="#ca-quiz">📝 Quiz</a></div></div>')
    body = ""
    for c in cats:
        col = COL.get(c, "#0b3d91")
        body += f'<h2 id="{slug(c)}" style="--c:{col}">{ICON.get(c, "📌")} {E(c)}</h2>'
        for it in [i for i in items if i["cat"] == c]:
            pts = "".join(f"<li>{E(p)}</li>" for p in it.get("points", []))
            src = f'<div class="ejca-src">Source: <a href="{E(it["source"])}" target="_blank" rel="noopener nofollow">{E(it.get("source_name") or "official")}</a></div>' if it.get("source") else ""
            body += (f'<div class="ejca-it" style="--c:{col}"><h3>{E(it["title"])}</h3><p>{E(it["summary"])}</p>' + (f"<ul>{pts}</ul>" if pts else "") +
                     (f'<div class="ejca-ex">🎯 Exam point: {E(it["exam"])}</div>' if it.get("exam") else "") + src + "</div>")
    ones = "".join(f"<li>{E(i['exam'])}</li>" for i in items if i.get("exam"))
    one = f'<h2 id="ca-oneliners">⚡ One-liner Revision – {E(nice(d))}</h2><ol class="ejca-ol">{ones}</ol>' if ones else ""
    qz = (f'<h2 id="ca-quiz">📝 Current Affairs Quiz – {E(nice(d))}</h2><p>Test yourself: {len(D["quiz"])} questions from today\'s news, instant score and answers.</p>'
          + quiz_html(f"Current Affairs Quiz {nice(d)}", D["quiz"], url)) if D.get("quiz") else ""
    cta = (f'<div class="ejca-cta">📚 Read every day: <a href="{SITE}/{HUB_SLUG}/">All Daily Current Affairs</a> · '
           f'🎯 Practise: <a href="{SITE}/free-mock-test/">Free Mock Tests</a> · 💼 <a href="{SITE}/jobs/">Latest Govt Jobs</a> · '
           'Follow <a href="https://www.instagram.com/employmentjunction.in/" target="_blank" rel="noopener">@employmentjunction.in</a></div>')
    faq = [(f"What are the important current affairs of {nice(d)}?", "; ".join(i["title"] for i in items[:6]) + "."),
           (f"Is the current affairs of {nice(d)} useful for government exams?",
            "Yes. These news items are picked for SSC, Railway, Banking, Police, UPSC and State PSC exams, with a one-line exam point for each.")]
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}
    faq_html = "<h2>❓ FAQ</h2>" + "".join(f"<h3>{E(q)}</h3><p>{E(a)}</p>" for q, a in faq)
    return (f"<style>{CSS}</style><div class=\"ejca\">{hero}{body}{one}{qz}{faq_html}{cta}</div>"
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')


def hub():
    posts, pg = [], 1
    cid = category_id()
    while True:
        r = wp.req("GET", f"/wp/v2/posts?categories={cid}&per_page=100&page={pg}&_fields=title,link,date&orderby=date&order=desc")
        posts += r or []
        if not r or len(r) < 100:
            break
        pg += 1
    by_month = {}
    for p in posts:
        by_month.setdefault(p["date"][:7], []).append(p)
    rows = ""
    for m, ps in by_month.items():
        label = dt.date(int(m[:4]), int(m[5:7]), 1).strftime("%B %Y")
        rows += f"<h2>🗓️ Current Affairs {label}</h2><div class=\"ejca-g\">" + "".join(
            f'<a href="{p["link"]}">{html.unescape(p["title"]["rendered"]).split(" – ")[0]}</a>' for p in ps) + "</div>"
    css = CSS + (".ejca-g{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}"
                 ".ejca-g a{display:block;background:#fff;border:1px solid #e6ebf4;border-left:5px solid #1d4ed8;border-radius:14px;padding:12px 14px;font-weight:800;color:#0f172a!important;text-decoration:none!important}")
    content = (f"<style>{css}</style><div class=\"ejca\"><div class=\"ejca-hero\"><span class=\"tg\">📰 UPDATED EVERY MORNING</span>"
               "<h2>Daily Current Affairs 2026 – GK for Govt Exams</h2><p>Every morning: the important national & international news of the previous day "
               "with exam points, one-liners and a free quiz. Useful for SSC, Railway, Banking, Police, UPSC and State PSC exams.</p></div>"
               + (rows or "<p>The first update is coming soon.</p>") + "</div>")
    ex = wp.req("GET", f"/wp/v2/pages?slug={HUB_SLUG}&_fields=id")
    body = {"title": "Daily Current Affairs 2026 – Today's GK for Govt Exams", "slug": HUB_SLUG, "status": "publish", "content": content}
    r = wp.req("POST", f"/wp/v2/pages/{ex[0]['id']}" if ex else "/wp/v2/pages", body)
    wp.req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": r["id"], "meta": {
        "rank_math_title": "Daily Current Affairs 2026 – Today's GK in English | Employment Junction",
        "rank_math_description": "Daily current affairs and GK updated every morning: national, international, economy, sports, awards with exam points and free quiz for SSC, Railway, Bank, UPSC.",
        "rank_math_focus_keyword": "daily current affairs,current affairs today,today gk,current affairs 2026"}})
    print("hub", r["link"])


def main():
    D = json.load(open(sys.argv[1]))
    d = dt.date.fromisoformat(D["date"])
    slug = f"daily-current-affairs-{d.day}-{d.strftime('%B').lower()}-{d.year}"
    url = f"{SITE}/{slug}/"
    title = f"Daily Current Affairs {nice(d)} – Today's GK for Govt Exams"
    ex = wp.req("GET", f"/wp/v2/posts?slug={slug}&status=publish,draft&_fields=id,featured_media,link")
    content = build(D, d, url)
    body = {"title": title, "slug": slug, "status": "draft" if "--draft" in sys.argv else "publish", "content": content, "categories": [category_id()],
            "excerpt": f"Current affairs {nice(d)}: " + "; ".join(i["title"] for i in D["items"][:4]) + "."}
    if not (ex and ex[0].get("featured_media")) or "--force-image" in sys.argv:
        img = f"/tmp/_gk_{slug}.jpg"
        wp.featured_image({"type": "post", "title": title, "image": {
            "tag": "DAILY CURRENT AFFAIRS", "org": "GK for SSC · Railway · Bank · UPSC", "character": "office", "theme": "sky",
            "headline": f"Current Affairs<br><em>{E(nice(d))}</em>", "mock": False, "sticker": "DAILY GK", "sticker_sub": "Govt Exams 2026", "cta": "READ + QUIZ ▶",
            "chips": [["News", str(len(D["items"]))], ["Quiz", f"{len(D.get('quiz', []))} Q"], ["Price", "FREE", True]]}}, img)
        body["featured_media"] = wp.upload(img, title, title)
    r = wp.req("POST", f"/wp/v2/posts/{ex[0]['id']}" if ex else "/wp/v2/posts", body)
    wp.req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": r["id"], "meta": {
        "rank_math_title": f"Current Affairs {nice(d)} – Daily GK for Govt Exams"[:70],
        "rank_math_description": (f"Current affairs {nice(d)}: " + "; ".join(i["title"] for i in D["items"][:3]))[:155],
        "rank_math_focus_keyword": f"current affairs {d.day} {d.strftime('%B').lower()} {d.year},current affairs today,daily gk"}})
    print("post", r.get("link"), r.get("status"))
    if "--draft" not in sys.argv:
        hub()


if __name__ == "__main__":
    main()
