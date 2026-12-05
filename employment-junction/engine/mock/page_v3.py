"""Designer, SEO-rich mock-test page (v3): knowledge first, then the test.

page(it, quiz_html, nxt, links) -> (html, seo) where `it` is a catalog item from build_v2.catalog().
Sections: hero + stats + CTA, contents, exam guide (body, posts, eligibility, selection process), pattern + negative-marking maths,
syllabus coverage, section-wise strategy, topic notes / formulas, quick revision facts, practice questions (not in the test),
the test, how to analyse, FAQ (+FAQPage JSON-LD), related tests & site posts.
"""
import html
import json
import re
import urllib.parse

import guides_data as G

E = html.escape
SITE = "https://employmentjunction.in"
YEAR = 2026

CSS = (".wrap.layout>div{min-width:0}.ejx{contain:inline-size;max-width:100%;font-size:17px;line-height:1.7;overflow-wrap:anywhere}.ejx *{box-sizing:border-box}"
       ".ejx-hero{position:relative;overflow:hidden;border-radius:24px;padding:24px 22px;color:#fff;background:linear-gradient(130deg,#0b2a66 0%,#1d4ed8 55%,#7c3aed 100%);box-shadow:0 16px 40px rgba(29,78,216,.28)}"
       ".ejx-hero:after{content:'';position:absolute;right:-60px;top:-60px;width:220px;height:220px;border-radius:50%;background:rgba(255,214,10,.18)}"
       ".ejx-tag{display:inline-block;background:#ffd60a;color:#111;font-weight:900;font-size:12px;letter-spacing:.8px;padding:5px 12px;border-radius:999px}"
       ".ejx .ejx-hero h2{color:#fff!important;background:none!important;border:0!important;padding:0!important;margin:10px 0 6px!important;font-size:27px!important;line-height:1.25}"
       ".ejx-hero p{color:#dbeafe;margin:0 0 4px!important}"
       ".ejx-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:9px;margin:16px 0 4px}"
       ".ejx-st div{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);border-radius:14px;padding:9px 12px}"
       ".ejx-st b{display:block;color:#ffd60a;font-size:20px;line-height:1.2}.ejx-st small{color:#c7d2fe;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px}"
       ".ejx-bt{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.ejx-bt a{display:inline-flex;align-items:center;gap:8px;font-weight:900;padding:12px 18px;border-radius:14px;text-decoration:none!important}"
       ".ejx-go{background:linear-gradient(90deg,#ffb703,#ff9933);color:#0b2a66!important;box-shadow:0 8px 20px rgba(255,153,51,.4)}.ejx-gl{background:rgba(255,255,255,.14);color:#fff!important;border:1px solid rgba(255,255,255,.3)}"
       ".ejx-toc{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0}.ejx-toc a{background:#eef4ff;border:1px solid #dbe4f3;color:#0b2a66!important;font-weight:800;font-size:14px;padding:7px 13px;border-radius:999px;text-decoration:none!important}"
       ".ejx h2{margin:34px 0 14px!important;padding:12px 16px!important;border-radius:12px;background:linear-gradient(90deg,#eef4ff,#fff);border-left:6px solid #0b3d91;color:#0b2a66!important;font-size:23px!important;line-height:1.3}"
       ".ejx h3{color:#0b3d91!important;margin:18px 0 6px!important;font-size:19px!important}"
       ".ejx-t{width:100%;border-collapse:separate!important;border-spacing:0;border-radius:14px;overflow:hidden;border:1px solid #dbe4f3;margin:10px 0 18px;font-size:16px;box-shadow:0 6px 18px rgba(11,61,145,.08)}"
       ".ejx-t th{background:linear-gradient(90deg,#0b3d91,#1554c0);color:#fff;text-align:left;padding:11px 13px}.ejx-t td{padding:10px 13px;border-top:1px solid #e8eef8;vertical-align:top}"
       ".ejx-t tr:nth-child(even) td{background:#f6f9ff}.ejx-kv td:first-child{font-weight:800;color:#0f172a;width:36%}"
       ".ejx-steps{list-style:none;margin:8px 0!important;padding:0!important;counter-reset:s}.ejx-steps li{counter-increment:s;position:relative;margin:0 0 10px;padding:12px 14px 12px 56px;background:#fff;border:1px solid #e6ebf4;border-radius:14px}"
       ".ejx-steps li:before{content:counter(s);position:absolute;left:12px;top:10px;width:32px;height:32px;border-radius:50%;background:linear-gradient(180deg,#22c55e,#15803d);color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center}"
       ".ejx-cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}"
       ".ejx-card{background:#fff;border:1px solid #e6ebf4;border-top:5px solid var(--c,#2563eb);border-radius:16px;padding:14px 16px;box-shadow:0 6px 18px rgba(15,23,42,.05)}"
       ".ejx-card h3{margin:0 0 6px!important}.ejx-card p{margin:0 0 8px!important;font-size:15.5px;color:#334155}.ejx-card ul{margin:6px 0 0 18px!important;padding:0;font-size:15.5px}"
       ".ejx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.ejx-chips span{background:#f1f5ff;border:1px solid #dbe4f3;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:700;color:#1e3a8a}"
       ".ejx-time{display:inline-block;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:800}"
       ".ejx-note{background:#fffbeb;border:1px solid #fde68a;border-left:6px solid #f59e0b;border-radius:12px;padding:12px 16px;color:#78350f;font-size:15.5px;margin:12px 0}"
       ".ejx-ok{background:#ecfdf5;border:1px solid #a7f3d0;border-left:6px solid #10b981;border-radius:12px;padding:12px 16px;color:#064e3b;font-size:15.5px;margin:12px 0}"
       ".ejx details{background:#fff;border:1px solid #e6ebf4;border-radius:14px;margin:10px 0;padding:0 16px;box-shadow:0 4px 12px rgba(15,23,42,.04)}"
       ".ejx summary{cursor:pointer;font-weight:800;padding:13px 0;color:#0f172a;list-style:none}.ejx summary::-webkit-details-marker{display:none}.ejx summary:before{content:'➕ ';color:#2563eb}"
       ".ejx details[open] summary:before{content:'➖ '}.ejx details>div{padding:0 0 14px}.ejx-op{margin:4px 0 8px 18px!important}"
       ".ejx-ans{background:#ecfdf5;border-radius:10px;padding:8px 12px;font-weight:700;color:#065f46}"
       ".ejx-facts{list-style:none;margin:0!important;padding:0!important}.ejx-facts li{padding:9px 12px 9px 36px;position:relative;border-bottom:1px solid #eef2f7}.ejx-facts li:before{content:'✔';position:absolute;left:10px;color:#16a34a;font-weight:900}"
       ".ejx-start{scroll-margin-top:80px}.ejx-rel{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}"
       ".ejx-rel a{display:block;background:#fff;border:1px solid #e6ebf4;border-left:5px solid #7c3aed;border-radius:14px;padding:11px 14px;color:#0f172a!important;text-decoration:none!important;font-weight:800;font-size:15px;line-height:1.35}"
       ".ejx-rel a small{display:block;color:#64748b;font-weight:600;margin-top:3px}")

COLORS = ["#2563eb", "#16a34a", "#d97706", "#db2777", "#7c3aed", "#0891b2", "#dc2626"]


def num(x):
    return str(int(x)) if float(x).is_integer() else (f"{x:.2f}".rstrip("0").rstrip(".") if x < 1 else str(round(x, 2)))


def tips_for(section):
    for rx, t in G.SECTION_TIPS:
        if re.search(rx, section, re.I):
            return t
    return G.SECTION_TIPS[-1][1]


def topic_key(title):
    return re.sub(r"\s+(Mock Test|Questions).*$", "", title).strip()


def neg_box(pos, neg):
    if not neg:
        return (f'<div class="ejx-ok">✅ <b>No negative marking</b> – a wrong answer costs nothing, so <b>attempt every question</b>. '
                "Eliminate the options you are sure are wrong and choose from the rest.</div>")
    blind = pos / 4 - neg * 3 / 4
    half = pos / 2 - neg / 2
    ratio = neg / pos
    return (f'<div class="ejx-note">⚠️ <b>Negative marking: −{num(neg)}</b> for every wrong answer (+{num(pos)} for a correct one) – '
            f"one wrong answer cancels {num(ratio * 100)}% of a correct one.<br>"
            f"🎯 <b>Smart guessing maths:</b> a blind guess between 4 options is worth {('+' if blind >= 0 else '')}{num(round(blind, 3))} marks on average "
            f"({'small gain' if blind > 0 else 'no gain' if blind == 0 else 'a loss'}); after removing 2 wrong options it is worth +{num(round(half, 3))}. "
            "So guess only when you can eliminate at least one or two options.</div>")


def faq_block(faqs):
    ld = {"@context": "https://schema.org", "@type": "FAQPage",
          "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", a)}} for q, a in faqs]}
    return ('<h2 id="faq">❓ Frequently Asked Questions</h2>' + "".join(f"<details><summary>{E(q)}</summary><div>{a}</div></details>" for q, a in faqs),
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')


def practice(qs, title="✍️ Practice Questions (with answers)"):
    if not qs:
        return ""
    out = f'<h2 id="practice">{title}</h2><p>Try these before the full test – tap a question to see its answer. They are different from the questions in the mock below.</p>'
    for i, q in enumerate(qs, 1):
        ops = "".join(f"<li>{E(str(o))}</li>" for o in q["o"])
        out += (f"<details><summary>Q{i}. {E(q['q'])}</summary><div><ol type=\"A\" class=\"ejx-op\">{ops}</ol>"
                f"<div class=\"ejx-ans\">✅ Answer: ({'ABCD'[q['a']]}) {E(str(q['o'][q['a']]))}</div>" + (f"<p>{E(q['e'])}</p>" if q.get("e") else "") + "</div></details>")
    return out


def facts(qs, title):
    rows = [f"<li>{E(re.sub(r'[?：:]+$', '', q['q']).strip())} – <b>{E(str(q['o'][q['a']]))}</b></li>" for q in qs if len(q["q"]) < 170]
    return f'<h2 id="facts">⚡ {title}</h2><ul class="ejx-facts">{"".join(rows)}</ul>' if rows else ""


def related(nxt, site_posts):
    out = ""
    if nxt:
        out += '<h2 id="more">🎯 More Free Mock Tests</h2><div class="ejx-rel">' + "".join(
            f'<a href="{x["u"]}">{E(x["t"])}<small>Free · timer · solutions</small></a>' for x in nxt) + "</div>"
    if site_posts:
        out += '<h2 id="updates">📰 Latest Updates on Employment Junction</h2><div class="ejx-rel">' + "".join(
            f'<a href="{p["url"]}">{E(p["title"])}<small>{E(p["kind"])}</small></a>' for p in site_posts) + "</div>"
    return out + (f'<div class="ejx-ok">👉 All tests: <a href="{SITE}/free-mock-test/"><b>Free Mock Test Series {YEAR}</b></a> · 📰 '
                  f'<a href="{SITE}/daily-current-affairs/"><b>Daily Current Affairs</b></a> · Follow '
                  '<a href="https://www.instagram.com/employmentjunction.in/" target="_blank" rel="noopener"><b>@employmentjunction.in</b></a></div>')


def page(it, quiz, nxt, site_posts, extra):
    """extra: dict(bp, cover, sample, revision, exams_using, pyq) prepared by build_v2."""
    kind, n, mins, pos, neg = it["kind"], sum(len(q) for _, q in it["sections"]), it["minutes"], it["pos"], it["neg"]
    secs = [s for s, q in it["sections"] if q]
    title = it["title"]
    g = G.EXAMS.get(it.get("exam_key") or "", {})
    short = g.get("short") or (topic_key(title) if kind in ("topic", "state") else it["label"])
    total_marks = round(sum(len(q) for _, q in it["sections"]) * pos, 2)
    tag = {"full": "FULL-LENGTH MOCK TEST", "pyq": "PREVIOUS YEAR PAPER", "topic": "TOPIC-WISE TEST", "state": "STATE GK TEST", "job": "JOB-WISE MOCK TEST"}[kind]
    stats = [("Questions", n), ("Time", f"{mins} min"), ("Marks", num(total_marks)), ("Negative", f"−{num(neg)}" if neg else "None"),
             ("Sections", len(secs)), ("Price", "FREE")]
    hero = (f'<div class="ejx-hero"><span class="ejx-tag">🎯 {tag} · {YEAR}</span><h2>{E(title)}</h2>'
            f"<p>Free online test with timer, instant score, section-wise analysis and a solution for every question. "
            f"Read the guide below, then start the test.</p>"
            '<div class="ejx-st">' + "".join(f"<div><b>{E(str(v))}</b><small>{k}</small></div>" for k, v in stats) + "</div>"
            '<div class="ejx-bt"><a class="ejx-go" href="#start-test">▶ Start Test Now</a><a class="ejx-gl" href="#guide">📖 Read Exam Guide</a></div></div>')
    toc_items = [("guide", "📖 Guide"), ("pattern", "📋 Pattern"), ("syllabus", "📚 Syllabus"), ("strategy", "🧠 Strategy"), ("practice", "✍️ Practice"),
                 ("books", "📚 Books"), ("start-test", "📝 Test"), ("faq", "❓ FAQ")]
    body, faqs = "", []
    sp = extra.get("site_search") or short

    if kind in ("full", "job"):
        bp, cover = extra["bp"], extra["cover"]
        if g:
            rows = [("Exam", g["full"]), ("Conducting body", g["body"]), ("Posts / purpose", g["posts"]), ("Qualification", g["qual"]),
                    ("Age limit", g["age"]), ("Exam level", g["level"]), ("Question language", g["lang"]), ("Official website", g["site"])]
            body += (f'<h2 id="guide">📖 {E(short)} {YEAR} – Exam Guide</h2>'
                     f"<p>The <b>{E(g['full'])}</b> is conducted by <b>{E(g['body'])}</b>. This mock test copies the official pattern of "
                     f"<b>{E(it['label'])}</b>, so the practice you do here is exactly what you will face in the real exam.</p>"
                     '<table class="ejx-t ejx-kv"><tbody>' + "".join(f"<tr><td>{k}</td><td>{E(v)}</td></tr>" for k, v in rows) + "</tbody></table>"
                     '<div class="ejx-note">ℹ️ Vacancies, dates, fee and age relaxation change every year – always confirm in the latest official notification. '
                     f'We post every new notification on <a href="{SITE}/jobs/"><b>Employment Junction Jobs</b></a>.</div>'
                     f'<h3>✅ {E(short)} Selection Process</h3><ol class="ejx-steps">' + "".join(f"<li>{E(s)}</li>" for s in g["stages"]) + "</ol>")
        rows = "".join(f"<tr><td>{E(s['name'])}</td><td>{s['questions']}</td><td>{len(q)}</td><td>{num(len(q) * (s.get('marks_per_q') or pos))}</td></tr>"
                       for s, (_, q) in zip(bp["sections"], it["sections"]))
        body += (f'<h2 id="pattern">📋 {E(it["label"])} Exam Pattern {YEAR}</h2>'
                 '<table class="ejx-t"><tbody><tr><th>Section</th><th>Questions (official)</th><th>In this mock</th><th>Marks</th></tr>' + rows +
                 f"<tr><td><b>Total</b></td><td><b>{sum(s['questions'] for s in bp['sections'])}</b></td><td><b>{n}</b></td><td><b>{num(total_marks)}</b></td></tr></tbody></table>"
                 f"<p>⏱️ Time: <b>{bp.get('duration_min') or mins} minutes</b> (official)" + (f" · this mock: {mins} minutes" if bp.get('duration_min') and bp.get('duration_min') != mins else "") +
                 (f'. Pattern source: <a href="{E(bp["source"])}" target="_blank" rel="noopener nofollow">official scheme</a>' if bp.get("source") else "") + ".</p>"
                 + (('<div class="ejx-note">ℹ️ <b>Negative marking:</b> not stated in the notification summary – check the official notification. '
                     'This practice mock is scored without negative marking.</div>') if bp.get("neg_unknown") else neg_box(pos, neg)) + (f"<p><small>Note: {E(bp['notes'][:400])}</small></p>" if bp.get("notes") else ""))
        crow = ""
        for s, cv in zip(bp["sections"], cover):
            tops = ", ".join(f"{E(t)} ({gq})" for t, (_, gq) in cv.items() if gq)
            crow += f"<tr><td>{E(s['name'])}</td><td>{tops}</td></tr>"
        body += (f'<h2 id="syllabus">📚 {E(short)} Syllabus – Topics in this Mock</h2>'
                 "<p>Questions are spread exactly like the official syllabus and the topic mix of recent papers. Numbers in brackets = questions from that topic.</p>"
                 '<table class="ejx-t"><tbody><tr><th>Section</th><th>Topics covered (questions)</th></tr>' + crow + "</tbody></table>")
        tot_q = sum(s["questions"] for s in bp["sections"]) or 1
        cards = ""
        for i, s in enumerate(bp["sections"]):
            t = tips_for(s["name"])
            top = sorted(s.get("topics", {}).items(), key=lambda kv: -kv[1])[:8]
            tmin = round((bp.get("duration_min") or mins) * s["questions"] / tot_q)
            cards += (f'<div class="ejx-card" style="--c:{COLORS[i % len(COLORS)]}"><h3>{E(s["name"])}</h3>'
                      f'<span class="ejx-time">⏱️ ~{tmin} min · {s["questions"]} Q</span><p>{E(t["why"])}</p>'
                      '<div class="ejx-chips">' + "".join(f"<span>{E(k)}</span>" for k, _ in top) + "</div>"
                      "<ul>" + "".join(f"<li>{E(x)}</li>" for x in t["tips"]) + "</ul></div>")
        body += (f'<h2 id="strategy">🧠 Section-wise Preparation Strategy</h2><p>Important topics (by weightage) and how to prepare each section of {E(short)}:</p>'
                 f'<div class="ejx-cards">{cards}</div>')
        faqs = [(f"Is this {short} mock test free?", f"Yes. This {E(title)} is 100% free – no login, no payment. You get a timer, instant score and full solutions."),
                (f"How many questions are there in the {short} exam?",
                 f"As per the official pattern, {E(it['label'])} has <b>{sum(s['questions'] for s in bp['sections'])} questions</b> in "
                 f"{len(bp['sections'])} sections and the time is {bp.get('duration_min') or mins} minutes."),
                (f"Is there negative marking in {short}?", f"Yes, −{num(neg)} marks for every wrong answer (+{num(pos)} for a correct one)." if neg else
                 "Check the official notification – this practice mock is scored without negative marking." if bp.get("neg_unknown") or bp.get("neg_odd") else "No, there is no negative marking."),
                (f"Is this {short} mock test based on the latest syllabus?", "Yes. The sections, number of questions, time and marking follow the official scheme, "
                 "and the topics are spread by the official syllabus and recent papers."),
                (f"How many {short} mock tests should I attempt?", "Attempt at least one full mock every 2–3 days in the last two months, analyse every mistake, "
                 "and revise the weak topics before the next mock.")]
        if g:
            faqs.insert(2, (f"Who conducts the {short} exam?", f"{E(g['body'])}. Official website: {E(g['site'])}."))
            faqs.insert(3, (f"What is the qualification for {short}?", E(g["qual"])))
    elif kind in ("topic", "state"):
        tk = topic_key(title)
        notes = G.TOPIC_NOTES.get(tk) or G.TOPIC_NOTES.get(tk.replace(" Questions", ""))
        about = next((v for k, v in G.TOPIC_ABOUT.items() if k.lower() in tk.lower()), None)
        if kind == "state":
            st = tk.replace(" GK", "")
            about = (f"<b>{E(st)} GK</b> (General Knowledge of {E(st)}) is asked in every {E(st)} state government exam – state police constable and SI, "
                     f"state PSC (civil services), subordinate service selection boards, patwari / revenue, teacher and clerk exams. "
                     f"It covers the history, geography, rivers, culture, festivals, famous personalities, economy and government schemes of {E(st)}.")
            body += (f'<h2 id="guide">📖 About {E(st)} GK</h2><p>{about}</p>'
                     f'<h3>📌 What to study for {E(st)} GK</h3><ul class="ejx-facts">' + "".join(
                         f"<li>{x}</li>" for x in [f"History: ancient kingdoms, rulers and the freedom movement in {E(st)}", "Geography: districts, rivers, dams, lakes, hills, forests and national parks",
                                                    "Culture: folk dances, festivals, fairs, handicrafts, languages and cuisine", "Polity & administration: formation day, capital, legislature, districts",
                                                    "Economy: agriculture, minerals, industries and important state schemes", "Famous personalities, literature and sports persons of the state"]) + "</ul>")
            faqs = [(f"Which exams ask {st} GK questions?", f"All {E(st)} state exams – police, PSC, subordinate service board, revenue / patwari, teacher and clerk exams."),
                    (f"Is this {st} GK mock test free?", "Yes – free, no login, with timer, score and solutions."),
                    (f"How to prepare {st} GK quickly?", f"Use the topic list above, revise one area per day, and attempt this {E(st)} GK mock test every week.")]
        else:
            body += (f'<h2 id="guide">📖 About {E(tk)}</h2><p>' + (about if about and about.startswith(("ગ", "<")) else E(about or
                     f"{tk} is an important topic in SSC, Railway, Banking, Police and State exams. Questions are short and scoring once the basic method is clear.")) + "</p>")
            if extra.get("exams_using"):
                body += (f"<h3>🏛️ Exams that ask {E(tk)}</h3><div class=\"ejx-chips\">" + "".join(f"<span>{E(x)}</span>" for x in extra["exams_using"][:14]) + "</div>")
            faqs = [(f"Is this {tk} mock test free?", "Yes – free, no login, with timer, score and a solution for every question."),
                    (f"Which exams ask {tk} questions?", ", ".join(E(x) for x in (extra.get("exams_using") or ["SSC", "Railway", "Banking", "Police", "State exams"])[:10]) + "."),
                    (f"How to prepare {tk}?", "Learn the basic concepts and formulas above, practise 20–30 questions daily and attempt this topic test every week to track accuracy.")]
        if notes:
            body += (f'<h2 id="strategy">🧠 {E(tk)} – Key Formulas & Methods</h2><ul class="ejx-facts">' + "".join(f"<li>{E(x)}</li>" for x in notes) + "</ul>")
        else:
            t = tips_for(tk)
            body += (f'<h2 id="strategy">🧠 How to Prepare {E(tk)}</h2><p>{E(t["why"])}</p><ul class="ejx-facts">' + "".join(f"<li>{E(x)}</li>" for x in t["tips"]) + "</ul>")
        body += neg_box(pos, neg).replace("<div", '<div id="pattern"', 1)
        if extra.get("revision"):
            body += facts(extra["revision"], f"Quick Revision – {tk} One-liners")
        toc_items = [x for x in toc_items if x[0] not in ("syllabus",)] + ([("facts", "⚡ One-liners")] if extra.get("revision") else [])
    elif kind == "pyq":
        p = extra["pyq"]
        body += (f'<h2 id="guide">📄 About this Previous Year Paper</h2><table class="ejx-t ejx-kv"><tbody>'
                 f"<tr><td>Exam</td><td>{E(p['exam'])}</td></tr><tr><td>Year</td><td>{E(str(p['year']))}</td></tr>"
                 + (f"<tr><td>Paper</td><td>{E(str(p.get('paper')))}</td></tr>" if p.get("paper") else "")
                 + f"<tr><td>Conducted by</td><td>{E(p.get('board', '–'))}</td></tr><tr><td>Questions</td><td>{n}</td></tr>"
                 f"<tr><td>Answers</td><td>As per the official answer key</td></tr></tbody></table>"
                 f"<p>These are the <b>real questions</b> of {E(p['exam'])} {E(str(p['year']))}. Solving previous papers is the best way to understand the level, "
                 "the most-asked topics and the time pressure of the real exam. Explanations are written by Employment Junction.</p>"
                 + ((f'<p>📄 Official <a href="{E(p["source_paper"])}" target="_blank" rel="noopener nofollow">question paper</a>' if p.get("source_paper") else "<p>")
                    + (f' · 🔑 <a href="{E(p["source_key"])}" target="_blank" rel="noopener nofollow">answer key</a>' if p.get("source_key") else "") + "</p>")
                 + '<h2 id="pattern">📋 Marking</h2>' + neg_box(pos, neg)
                 + (f'<h2 id="syllabus">📚 Subjects in this Paper</h2><div class="ejx-chips">' + "".join(f"<span>{E(s)} ({len(q)})</span>" for s, q in it["sections"]) + "</div>"))
        faqs = [(f"Is the {p['exam']} {p['year']} paper with answer key available?", "Yes – attempt it here online; after you submit you see every answer as per the official key, with an explanation."),
                ("Is this previous year paper free?", "Yes – free, no login."),
                ("Why should I solve previous year papers?", "They show the real level, repeated topics and time pressure of the exam – the best practice after finishing the syllabus.")]
        toc_items = [x for x in toc_items if x[0] != "strategy"]
    body += books(secs if kind != "topic" else [topic_key(title)], it["label"])
    body += practice(extra.get("sample") or [])
    if not extra.get("sample"):
        toc_items = [x for x in toc_items if x[0] != "practice"]
    start = (f'<h2 id="start-test" class="ejx-start">📝 Start: {E(title)}</h2><p>{n} questions · {mins} minutes · '
             + (f"+{num(pos)} / −{num(neg)}" if neg else f"+{num(pos)} per question, no negative marking") + ". Your score and solutions appear right after you submit.</p>")
    after = ("<h2>📊 After the Test – How to Analyse Your Score</h2><ol class=\"ejx-steps\"><li>Check accuracy first: aim for 85%+ before you try to attempt more questions.</li>"
             "<li>Read the solution of every wrong <i>and</i> every guessed question.</li><li>Note the 3 weakest topics and revise them before your next mock.</li>"
             "<li>Re-attempt this test after a week – the questions will feel easier and you will see your progress.</li></ol>")
    fq, ld = faq_block(faqs)
    toc = '<div class="ejx-toc">' + "".join(f'<a href="#{a}">{l}</a>' for a, l in toc_items) + "</div>"
    quiz_ld = {"@context": "https://schema.org", "@type": "Quiz", "name": title, "about": {"@type": "Thing", "name": it["label"]},
               "educationalLevel": g.get("level", "Competitive exam"), "inLanguage": "en", "isAccessibleForFree": True,
               "numberOfQuestions": n, "timeRequired": f"PT{mins}M", "provider": {"@type": "Organization", "name": "Employment Junction", "url": SITE},
               "learningResourceType": "Practice test"}
    html_out = (f"<style>{CSS}</style><div class=\"ejx\">{hero}{toc}{body}{start}</div>" + quiz + f"<div class=\"ejx\">{after}{fq}{related(nxt, site_posts)}</div>"
                + ld + f'<script type="application/ld+json">{json.dumps(quiz_ld, ensure_ascii=False)}</script>')
    # SEO
    base = re.sub(r"\s*[–-]\s*(Full Length.*|Topic-wise.*|State Exams.*|As per Official.*)$", "", title)
    kw_base = (g.get("short") or short)
    if kind == "job":
        lb = it["label"].replace(" exam", "")
        seo_t = f"{base} – Free Online Test as per Exam Pattern"
        kws = [f"{lb} mock test", f"{lb} mock test {YEAR}", f"{lb} online test", f"{lb} exam pattern"]
    elif kind == "full":
        seo_t = f"{base} {YEAR} – Free Online Test with Solutions"
        kws = [f"{it['label']} mock test", f"{kw_base} mock test", f"{kw_base} mock test {YEAR}", f"{kw_base} free mock test", f"{kw_base} online test"]
    elif kind == "pyq":
        seo_t = f"{base} – Previous Year Paper with Answer Key"
        kws = [f"{extra['pyq']['exam']} previous year paper", f"{extra['pyq']['exam']} question paper {extra['pyq']['year']}", f"{extra['pyq']['exam']} answer key"]
    else:
        seo_t = f"{base} {YEAR} – Free Online Test with Answers"
        kws = [f"{short} mock test", f"{short} questions", f"{short} quiz", f"{short} online test"]
    seo_d = (f"Free {base}: {n} questions, {mins} min timer, instant score & solutions. " +
             (f"Exam pattern, syllabus, selection process and preparation tips for {kw_base}." if kind in ("full", "job") else
              "Key notes, practice questions with answers and FAQs."))[:158]
    return html_out, {"title": seo_t[:70], "description": seo_d, "keywords": ",".join(dict.fromkeys(k.lower() for k in kws))}


def _aff():
    import os
    try:
        return json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "affiliate.json"))).get("amazon_tag", "")
    except Exception:
        return ""


def books(secs, label):
    seen, out = set(), []
    for s in secs:
        for rx, bl in G.BOOKS:
            if re.search(rx, s, re.I):
                for b in bl:
                    if b not in seen:
                        seen.add(b); out.append(b)
                break
    for k, b in G.EXAM_BOOKS.items():
        if k in label.lower() and b not in seen:
            out.insert(0, b); break
    if not out:
        return ""
    tag = _aff()
    link = lambda t, a: "https://www.amazon.in/s?k=" + urllib.parse.quote_plus(f"{t} {a.split(' (')[0]}") + (f"&tag={tag}" if tag else "")
    cards = "".join(f'<a href="{link(t, a)}" target="_blank" rel="sponsored nofollow noopener">📘 {E(t)}<small>{E(a)} · Check price on Amazon ↗</small></a>' for t, a in out[:8])
    return ('<h2 id="books">📚 Best Books for Preparation</h2><p>Standard books toppers use for these sections – buy the latest edition:</p>'
            f'<div class="ejx-rel">{cards}</div>'
            + ('<p><small>As an Amazon Associate, Employment Junction earns from qualifying purchases (no extra cost to you).</small></p>' if tag else ""))


def site_posts_for(term, req):
    """A few of our own posts (job / syllabus / admit card / result) about the exam, for internal links."""
    out = []
    try:
        r = req(f"{SITE}/wp-json/wp/v2/search?search={urllib.parse.quote(term)}&type=post&subtype=ej_job,ej_syllabus,ej_admit_card,ej_result,ej_answer_key&per_page=6")
        for x in r or []:
            kind = {"ej_job": "Job notification", "ej_syllabus": "Syllabus", "ej_admit_card": "Admit card", "ej_result": "Result", "ej_answer_key": "Answer key"}.get(x.get("subtype"), "Update")
            out.append({"url": x["url"], "title": html.unescape(x["title"]), "kind": kind})
    except Exception:
        pass
    return out[:6]
