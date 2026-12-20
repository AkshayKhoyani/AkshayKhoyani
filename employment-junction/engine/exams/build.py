"""Build Exam Prep hubs (ej_exam) from engine/exams/data/<slug>.json – see SCHEMA.md.

Usage: python3 engine/exams/build.py <slug> [slug ...] | --all | --landing-only
  (no arguments = nothing is published; --all = every data file); always rebuilds the /competitive-exams/ landing page at the end.
"""
import glob
import html
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.dirname(HERE)
sys.path.insert(0, ENGINE); sys.path.insert(0, os.path.join(ENGINE, "mock"))
import wp  # noqa: E402
import page_v3  # noqa: E402

E = html.escape
SITE = wp.SITE
YEAR = 2026
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
MOCK = json.load(open(os.path.join(ENGINE, "mock", "MOCK_INDEX_V2.json")))["items"]
GROUPS = ["UPSC & State PSC", "SSC", "Banking", "Railway", "Defence", "Teaching", "Police", "Entrance Exams"]
GICON = {"UPSC & State PSC": "🏛️", "SSC": "📝", "Banking": "🏦", "Railway": "🚆", "Defence": "🎖️", "Teaching": "👩‍🏫", "Police": "👮", "Entrance Exams": "🎓"}

XCSS = (".ejx-sub{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 6px}.ejx-sub a{background:#fff;border:1px solid #dbe4f3;color:#0b2a66!important;font-weight:800;font-size:14px;"
        "padding:8px 14px;border-radius:12px;text-decoration:none!important}.ejx-sub a.on{background:#0b3d91;color:#fff!important;border-color:#0b3d91}"
        ".ejx-crumb{font-size:14px;margin:0 0 10px}.ejx-crumb a{font-weight:700}"
        ".ejx-hub{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));margin:12px 0}"
        ".ejx-hub a{display:block;background:#fff;border:1px solid #e6ebf4;border-radius:16px;padding:13px;color:#0f172a!important;text-decoration:none!important;"
        "box-shadow:0 6px 16px rgba(15,23,42,.05);transition:transform .2s}.ejx-hub a:hover{transform:translateY(-3px)}"
        ".ejx-hub a b{display:block;font-size:15.5px;line-height:1.3;margin:6px 0 2px}.ejx-hub a span{font-size:26px}.ejx-hub a small{color:#64748b;font-weight:600}"
        ".ejx-unit{background:#fff;border:1px solid #e6ebf4;border-radius:14px;padding:12px 16px;margin:10px 0}.ejx-unit h4{margin:0 0 6px!important;color:#0f172a;font-size:17px}"
        ".ejx-unit ul{margin:4px 0 0 18px!important;padding:0}.ejx-src{font-size:13.5px;color:#64748b}")


def page_slug(d, sub):
    return f"{SITE}/exam/{d['slug']}/" + (f"{sub}/" if sub else "")


SUBPAGES = [("", "🏠 Overview"), ("syllabus", "📚 Syllabus"), ("exam-pattern", "📋 Exam Pattern"), ("eligibility", "🎓 Eligibility"),
            ("preparation-strategy", "🧠 Strategy"), ("books", "📘 Books"), ("mock-tests", "🎯 Mock Tests")]


def subnav(d, cur):
    items = SUBPAGES + ([("notes", "📝 Free Notes")] if d.get("notes") or d.get("_linked") else [])
    href = lambda s: page_slug(d, s) if s != "notes" else page_slug(d, "") + "#notes"
    return '<div class="ejx-sub">' + "".join(f'<a class="{"on" if s == cur else ""}" href="{href(s)}">{l}</a>' for s, l in items) + "</div>"


def hero(d, title, sub, tag):
    stats = []
    for st in d["stages"]:
        stats.append((st["name"].replace(" Examination", "").replace("Personality Test (Interview)", "Interview"), "Stage"))
    return (f'<div class="ejx-hero"><span class="ejx-tag">{tag} · {YEAR}</span><h2>{E(title)}</h2><p>{E(sub)}</p>'
            '<div class="ejx-st">' + f"<div><b>{len(d['stages'])}</b><small>Stages</small></div>"
            + f"<div><b>{E(d['body'].split('(')[-1].rstrip(')') if '(' in d['body'] else d['short'])}</b><small>Conducted by</small></div>"
            + f"<div><b>{len(d.get('notes', [])) + len(d.get('_linked', []))}</b><small>Free notes</small></div><div><b>FREE</b><small>Everything</small></div></div>"
            f'<div class="ejx-bt"><a class="ejx-go" href="{page_slug(d, "mock-tests")}">🎯 Free Mock Tests</a><a class="ejx-gl" href="{page_slug(d, "syllabus")}">📚 Full Syllabus</a></div></div>')


def wrap(d, cur, title, sub, tag, body, faqs=None):
    crumb = (f'<div class="ejx-crumb"><a href="{SITE}/competitive-exams/">Competitive Exams</a> › ' +
             (f'<a href="{page_slug(d, "")}">{E(d["short"])}</a> › ' if cur else "") + f"{E(title.split(' – ')[0])}</div>")
    fq, ld = page_v3.faq_block(faqs) if faqs else ("", "")
    cta = (f'<div class="ejx-ok">🎯 <b>Everything on Employment Junction is free</b> – syllabus, notes, previous year papers and mock tests. '
           f'Bookmark <a href="{page_slug(d, "")}"><b>{E(d["short"])} Hub</b></a> · <a href="{SITE}/daily-current-affairs/"><b>Daily Current Affairs</b></a> · '
           f'<a href="{SITE}/competitive-exams/"><b>All Competitive Exams</b></a></div>')
    warn = ""
    if d.get("official_verified") is False and cur in ("", "syllabus", "exam-pattern", "eligibility"):
        warn = ('<div class="ejx-note">⚠️ <b>Please verify:</b> the official website of ' + E(d["body"]) + ' could not be reached while this page was prepared, '
                'so the pattern and eligibility here are based on the latest notification as reported by reliable sources. Always confirm every detail in the '
                f'official notification on <a href="{E(d["website"])}" target="_blank" rel="noopener nofollow">{E(urllib.parse.urlparse(d["website"]).netloc)}</a> before applying.</div>')
    src = ""
    if d.get("sources"):
        src = ('<p class="ejx-src">Sources: ' + " · ".join(f'<a href="{E(u)}" target="_blank" rel="noopener nofollow">{E(urllib.parse.urlparse(u).netloc)}</a>' for u in d["sources"])
               + f" · Last checked: {E(d.get('last_checked', ''))}. Always confirm dates and vacancies in the latest official notification.</p>")
    return (f"<style>{page_v3.CSS}{XCSS}</style><div class=\"ejx\">{crumb}{hero(d, title, sub, tag)}{subnav(d, cur)}{warn}{body}{fq}{cta}{src}</div>{ld}")


def tests_for(d):
    out = [x for x in MOCK if x.get("exam_key") in d.get("mock_exam_keys", [])]
    tt = {t.lower() for t in d.get("mock_topics", [])}
    out += [x for x in MOCK if x["kind"] in ("topic", "state") and x["title"].split(" Mock Test")[0].split(" Questions")[0].lower() in tt]
    kw = [k.lower() for k in d.get("pyq_keywords", [])]
    out += [x for x in MOCK if x["kind"] == "pyq" and any(k in x["title"].lower() for k in kw)]
    seen, res = set(), []
    for x in out:
        if x["link"] not in seen:
            seen.add(x["link"]); res.append(x)
    return res


def test_cards(tests):
    return '<div class="ejx-rel">' + "".join(f'<a href="{x["link"]}">{E(x["title"])}<small>{x["n"]} questions · {dict(full="Full mock", topic="Topic test", state="State GK", pyq="Previous year paper")[x["kind"]]} · Free</small></a>' for x in tests) + "</div>"


def books_html(d):
    tag = page_v3._aff()
    link = lambda t, a: "https://www.amazon.in/s?k=" + urllib.parse.quote_plus(f"{t} {a.split(' (')[0]}") + (f"&tag={tag}" if tag else "")
    out = ""
    for grp in d.get("books", []):
        out += f"<h3>{E(grp['subject'])}</h3><div class=\"ejx-rel\">" + "".join(
            f'<a href="{link(t, a)}" target="_blank" rel="sponsored nofollow noopener">📘 {E(t)}<small>{E(a)} · Check price ↗</small></a>' for t, a in grp["items"]) + "</div>"
    return out + ("<p><small>As an Amazon Associate, Employment Junction earns from qualifying purchases (no extra cost to you).</small></p>" if tag else "")


def pattern_html(d):
    lab = {"questions": "Questions", "marks": "Marks", "duration": "Time", "negative": "Negative"}
    out = ""
    for i, st in enumerate(d["stages"], 1):
        out += f"<h3>Stage {i}: {E(st['name'])}</h3><p>{E(st.get('nature', ''))}</p>"
        for p in st.get("papers", []):
            chips = "".join(f"<span>{lab[c]}: {E(str(p[c]))}</span>" for c in ("questions", "marks", "duration", "negative") if p.get(c))
            out += (f'<div class="ejx-unit"><h4>{E(p["paper"])}</h4><div class="ejx-chips">{chips}</div>'
                    + (f'<p style="margin:4px 0 0!important;font-size:15px;color:#475569">{E(p["note"])}</p>' if p.get("note") else "") + "</div>")
    return out


def syllabus_html(d):
    out = ""
    for blk in d["syllabus"]:
        out += f"<h2>📖 {E(blk['paper'])}</h2>" + "".join(
            f'<div class="ejx-unit"><h4>{E(u["title"])}</h4>' + ("<ul>" + "".join(f"<li>{E(t)}</li>" for t in u["topics"]) + "</ul>" if u.get("topics") else "") + "</div>"
            for u in blk["units"])
    return out


def load_notes(d):
    """Notes can live inside the data file or as separate files engine/exams/notes/<slug>/<id>.json (sorted by "order")."""
    extra = [json.load(open(f)) for f in sorted(glob.glob(os.path.join(HERE, "notes", d["slug"], "*.json")))]
    have = {n["id"] for n in d.get("notes", [])}
    d["notes"] = d.get("notes", []) + sorted([n for n in extra if n["id"] not in have], key=lambda n: (n.get("order", 50), n["title"]))
    # notes that live in another exam's hub (no duplicate pages): "linked_notes": [["ssc-cgl", "quantitative-aptitude"], ...]
    d["_linked"] = []
    for ex, nid in d.get("linked_notes", []):
        f = os.path.join(HERE, "notes", ex, f"{nid}.json")
        if os.path.exists(f):
            d["_linked"].append({"title": json.load(open(f))["title"], "url": f"{SITE}/exam/{ex}/notes-{nid}/"})


def build_exam(d):
    load_notes(d)
    s, pages = d["short"], {}
    tests = tests_for(d)
    jobs = page_v3.site_posts_for(d.get("job_search") or s, lambda u: json.loads(wp_curl(u) or "[]"))
    elig = '<table class="ejx-t ejx-kv"><tbody>' + "".join(f"<tr><td>{E(k)}</td><td>{E(v)}</td></tr>" for k, v in d["eligibility"].items()) + "</tbody></table>"
    cal = '<table class="ejx-t ejx-kv"><tbody>' + "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in d.get("calendar", [])) + "</tbody></table>"
    cards = [(page_slug(d, "notes-" + n["id"]), n["title"]) for n in d["notes"]] + [(x["url"], x["title"]) for x in d.get("_linked", [])]
    notes_list = ('<h2 id="notes">📝 Free Notes</h2><div class="ejx-hub">' + "".join(
        f'<a href="{u}"><span>📝</span><b>{E(t)}</b><small>Free · quick revision included</small></a>' for u, t in cards) + "</div>") if cards else ""
    hubcards = '<div class="ejx-hub">' + "".join(
        f'<a href="{page_slug(d, sl)}"><span>{lab.split(" ")[0]}</span><b>{E(s)} {E(" ".join(lab.split(" ")[1:]))}</b><small>{desc}</small></a>' for sl, lab, desc in [
            ("syllabus", "📚 Syllabus", "Paper-wise, topic-wise"), ("exam-pattern", "📋 Exam Pattern", "Stages, papers, marks"), ("eligibility", "🎓 Eligibility", "Age, attempts, qualification"),
            ("preparation-strategy", "🧠 Preparation Strategy", "Month-wise plan"), ("books", "📘 Best Books", "Subject-wise list"), ("mock-tests", "🎯 Mock Tests", f"{len(tests)} free tests & PYQs")]) + "</div>"
    hub_body = (hubcards + f"<h2>ℹ️ About {E(d['short'])}</h2>" + "".join(f"<p>{E(p)}</p>" for p in d["about"]) +
                ("<h3>Posts / services</h3><ul class=\"ejx-facts\">" + "".join(f"<li>{E(p)}</li>" for p in d.get("posts", [])) + "</ul>" if d.get("posts") else "") +
                f"<h2>📅 {E(s)} Exam Calendar (usual schedule)</h2>{cal}" + f"<h2>📋 Selection Process</h2>" + pattern_html(d) + notes_list +
                (f"<h2>🎯 Free {E(s)} Mock Tests</h2>" + test_cards(tests[:9]) + f'<p><a href="{page_slug(d, "mock-tests")}"><b>See all {len(tests)} tests →</b></a></p>' if tests else "") +
                page_v3.related([], jobs).split('<div class="ejx-ok">')[0])
    pages[""] = (f"{s} {YEAR} – Complete Free Guide: Syllabus, Pattern, Notes & Mock Tests", f"{d['name']} – {d['tagline']}", "🏛️ EXAM HUB", hub_body, d.get("faqs"))
    pages["syllabus"] = (f"{s} Syllabus {YEAR} – Paper-wise Detailed Syllabus", f"Complete {s} syllabus for every paper, topic by topic – use it as your study checklist.", "📚 SYLLABUS",
                         syllabus_html(d), [(f"Where can I find the official {s} syllabus?", f"In the official notification on {E(d['website'])}. This page lists the same syllabus topic-wise in simple language.")])
    pages["exam-pattern"] = (f"{s} Exam Pattern {YEAR} – Stages, Papers, Marks & Negative Marking", f"Stage-wise exam pattern of {s}: papers, questions, marks, time and negative marking.",
                             "📋 EXAM PATTERN", pattern_html(d), None)
    pages["eligibility"] = (f"{s} Eligibility {YEAR} – Age Limit, Qualification & Attempts", f"Who can apply for {s}: qualification, age limit with relaxations, attempts and nationality.",
                            "🎓 ELIGIBILITY", elig + '<div class="ejx-note">ℹ️ Relaxations and conditions can change – always read the latest official notification before applying.</div>', None)
    st = d["strategy"]
    strat = (f"<p>{E(st['intro'])}</p>" + "".join(f"<h3>{E(p['title'])}</h3><ul class=\"ejx-facts\">" + "".join(f"<li>{E(t)}</li>" for t in p["tasks"]) + "</ul>" for p in st["phases"]) +
             "<h2>💡 Toppers' Tips</h2><ol class=\"ejx-steps\">" + "".join(f"<li>{E(t)}</li>" for t in st["tips"]) + "</ol>")
    pages["preparation-strategy"] = (f"How to Prepare for {s} {YEAR} – Month-wise Strategy", f"A step-by-step {s} preparation plan: what to study each month, revision and mock tests.",
                                     "🧠 PREPARATION STRATEGY", strat, None)
    pages["books"] = (f"Best Books for {s} {YEAR} – Subject-wise Book List", f"The standard books toppers use for {s}, subject by subject.", "📘 BOOK LIST", books_html(d), None)
    pages["mock-tests"] = (f"{s} Mock Test {YEAR} – Free Online Tests & Previous Year Papers", f"{len(tests)} free {s} mock tests, topic-wise tests and previous year papers with solutions.",
                           "🎯 FREE MOCK TESTS", test_cards(tests) if tests else "<p>Mock tests for this exam are being added.</p>", None)
    for n in d.get("notes", []):
        body = (f"<p>{E(n['intro'])}</p>" + "".join(f"<h2>{E(sec['h'])}</h2><ul class=\"ejx-facts\">" + "".join(f"<li>{E(p)}</li>" for p in sec["points"]) + "</ul>" for sec in n["sections"]) +
                ("<h2>⚡ Quick Revision</h2><ol class=\"ejx-steps\">" + "".join(f"<li>{E(q)}</li>" for q in n["quick_revision"]) + "</ol>" if n.get("quick_revision") else ""))
        pages["notes-" + n["id"]] = (n["title"], f"Free {s} notes – {n['title']}. Easy language, exam-focused, with quick revision.", "📝 FREE NOTES", body, None)
    # 7 Dec 2026: exam-specific "deep" content per sub-page (see DEEP_BRIEF.md) so no sub-page is a templated near-duplicate
    for sub, dp in (d.get("deep") or {}).items():
        if sub not in pages or not dp:
            continue
        t, sl, tg, body, fq = pages[sub]
        intro = "".join(f"<p>{E(p)}</p>" for p in dp.get("intro", []))
        secs = "".join(f"<h2>{E(sec['h'])}</h2><ul class=\"ejx-facts\">" + "".join(f"<li>{E(p)}</li>" for p in sec["points"]) + "</ul>"
                       for sec in dp.get("sections", []))
        pages[sub] = (t, sl, tg, intro + body + secs, (fq or []) + [(q, E(a)) for q, a in dp.get("faqs", [])])
    # publish: hub first (parent), then children
    hub_id = upsert(d, "", pages[""], 0, tests)
    for i, (sub, pg) in enumerate([(k, v) for k, v in pages.items() if k]):
        upsert(d, sub, pg, hub_id, None, order=i + 1)
    print("built", d["slug"], len(pages), "pages,", len(tests), "tests linked")


def wp_curl(url):
    import subprocess
    return subprocess.run(["curl", "-s", "--max-time", "60", "-H", "User-Agent: EJ-Engine/1.0", url], capture_output=True, text=True).stdout


def upsert(d, sub, pg, parent, tests, order=0):
    title, sub_line, tag, body, faqs = pg
    slug = sub or d["slug"]
    ex = wp.req("GET", f"/wp/v2/ej_exam?slug={slug}&parent={parent}&status=publish,draft&_fields=id")
    content = wrap(d, sub, title, sub_line, tag, body, faqs)
    data = {"title": title, "slug": slug, "status": "publish", "content": content, "parent": parent, "menu_order": d.get("order", 50) if not sub else order,
            "excerpt": sub_line[:160]}
    if not sub:
        data["meta"] = {"ej_exam_key": d["slug"]}
    r = wp.req("POST", f"/wp/v2/ej_exam/{ex[0]['id']}" if ex else "/wp/v2/ej_exam", data)
    if not sub and tests is not None:
        wp.req("POST", f"/wp/v2/ej_exam/{r['id']}", {"meta": {"ej_exam_tests": json.dumps([t["link"] for t in tests])}})
    desc = re.sub(r"\s+", " ", sub_line)
    if len(desc) < 120:
        desc = (desc + f" Free on Employment Junction – {d['short']} syllabus, notes, PYQs and mock tests.")
    wp.req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": r["id"], "meta": {
        "rank_math_title": title[:68], "rank_math_description": desc[:158],
        "rank_math_focus_keyword": ",".join([title.split(" – ")[0].lower(), d["short"].lower() + (" " + sub.replace("-", " ") if sub else " preparation")])}})
    return r["id"]


def landing():
    files = sorted(glob.glob(os.path.join(HERE, "data", "*.json")))
    ds = [json.load(open(f)) for f in files]
    body = ""
    for g in GROUPS:
        xs = sorted([d for d in ds if d["group"] == g], key=lambda d: (d.get("order", 50), d["short"]))
        if not xs:
            continue
        body += f"<h2>{GICON.get(g, '📌')} {E(g)}</h2><div class=\"ejx-hub\">" + "".join(
            f'<a href="{page_slug(d, "")}"><span>{GICON.get(g, "📌")}</span><b>{E(d["short"])}</b><small>{E(d["name"])}</small></a>' for d in xs) + "</div>"
    hero_html = ('<div class="ejx-hero"><span class="ejx-tag">🎓 100% FREE · NO LOGIN</span><h2>Competitive Exam Preparation – Free</h2>'
                 "<p>Syllabus, exam pattern, preparation strategy, free notes, previous year papers and mock tests for UPSC, State PSC, SSC, Banking, Railway, "
                 "Defence, Teaching, Police and entrance exams – everything coaching institutes charge for, free on Employment Junction.</p>"
                 f'<div class="ejx-st"><div><b>{len(ds)}</b><small>Exams</small></div><div><b>{sum(len(d.get("notes", [])) for d in ds)}</b><small>Free notes</small></div>'
                 f'<div><b>{len(MOCK)}</b><small>Mock tests & PYQs</small></div><div><b>₹0</b><small>Fee</small></div></div></div>')
    content = f"<style>{page_v3.CSS}{XCSS}</style><div class=\"ejx\">{hero_html}{body}</div>"
    ex = wp.req("GET", "/wp/v2/pages?slug=competitive-exams&_fields=id")
    r = wp.req("POST", f"/wp/v2/pages/{ex[0]['id']}" if ex else "/wp/v2/pages",
               {"title": "Competitive Exams 2026 – Free Preparation for UPSC, PSC, SSC, Bank & More", "slug": "competitive-exams", "status": "publish", "content": content})
    wp.req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": r["id"], "meta": {
        "rank_math_title": "Free Competitive Exam Preparation 2026 – UPSC, PSC, SSC, Bank",
        "rank_math_description": "Free preparation for UPSC, State PSC, SSC, Banking, Railway, Defence, Teaching and entrance exams: syllabus, strategy, notes, PYQs and mock tests.",
        "rank_math_focus_keyword": "competitive exam preparation,free upsc preparation,free mock test"}})
    print("landing", r["link"])


def main():
    if not ARGS and not ({"--all", "--landing-only"} & set(sys.argv)):
        raise SystemExit("Nothing published. Usage: build.py <slug> [<slug> ...] | --all | --landing-only")
    if "--landing-only" not in sys.argv:
        files = [os.path.join(HERE, "data", f"{s}.json") for s in ARGS] or sorted(glob.glob(os.path.join(HERE, "data", "*.json")))
        for f in files:
            build_exam(json.load(open(f)))
    landing()
    wp.req("POST", "/wp/v2/menus/56", {"name": "Main Menu Header"})


if __name__ == "__main__":
    main()
