"""Job-wise mock tests: one mock per job post, built from that post's own exam-pattern table.

For every ej_job post the "Exam Pattern / Scheme of Exam / Selection Process" table is parsed (section, questions, marks,
time, negative marking). Each section is filled from the matching question pool (Reasoning, Maths, English, Hindi, GK,
Science, Computer, Pedagogy, state GK ...). Technical / subject sections we have no bank for stay at 0 questions and the
page says so. A mock is built only when at least 40% (and 20+) of the official questions can be covered.

Published as ej_test kind "job" (same designer page as full mocks); JOB_MOCKS.json maps job slug -> mock, and
rematch_mocks.py / highlight.py then show the job's own mock as the main test in the post's mock box.

Usage: python3 engine/mock/job_mocks.py --dry            (print parsed patterns, publish nothing)
       python3 engine/mock/job_mocks.py --new            (publish mocks for jobs that do not have one yet)
       python3 engine/mock/job_mocks.py --slug a,b       (rebuild these job slugs)
       python3 engine/mock/job_mocks.py --all            (rebuild all)
"""
import html
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ARGV = sys.argv[:]
sys.argv = [sys.argv[0], "--no-images"] if "--no-images" in ARGV else [sys.argv[0]]
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import build_v2 as B  # noqa: E402
import wp  # noqa: E402
import rematch_mocks as R  # noqa: E402

sys.argv = ARGV
DRY, NEW, ALL = "--dry" in ARGV, "--new" in ARGV, "--all" in ARGV
SLUGS = set(ARGV[ARGV.index("--slug") + 1].split(",")) if "--slug" in ARGV else set()
OUT = os.path.join(HERE, "JOB_MOCKS.json")
STATES = sorted({t[:-3] for t in B.POOL if t.endswith(" GK") and t not in ("Static GK",)}, key=len, reverse=True)

HEAD_RX = re.compile(r"(?is)<h[234][^>]*>([^<]*(?:exam(?:ination)? pattern|scheme of (?:exam|examination)|selection process|paper pattern|test pattern|"
                     r"written (?:exam|test))[^<]*)</h[234]>")
NOT_COVERED = re.compile(r"computer (?:application|science|engineering)|programming|accounting|audit|taxation|e-banking|budget|crop|soil|plant|dairy|animal|veterinar|biotech|horticult|fisher|forestry|judiciary|court rules|\\brules\\b|act,|acts\\b|technical|speciali[sz]|professional|trade|domain|discipline|core subject|concerned subject|relevant subject|post[- ]related|"
                         r"job[- ]related|subject knowledge|nursing|accountanc|commerce|law\b|legal|engineering|agricultur|economics|statistics|management|"
                         r"medical|pharma|teaching aptitude|research aptitude|optional|interview|skill|typing|physical|driving|viva|personality|essay|"
                         r"descriptive|translation|stenography|trade test|practical|mains", re.I)


def family(name):
    """-> (kind, topics, label) or None when we have no honest pool for this section."""
    s = name.lower()
    if NOT_COVERED.search(s) and not re.search(r"general (awareness|knowledge|studies|intelligence|english|hindi|science)|reasoning|aptitude \(|numerical|quant", s):
        return None
    st = next((x for x in STATES if x.lower() in s), None)
    if st and re.search(r"gk|general knowledge|awareness|culture|history|geography|state", s):
        return "pool", [f"{st} GK"] + (B.GUJ if st == "Gujarat" else []), f"{st} GK"
    if re.search(r"science", s) and re.search(r"math|arith|numer", s):
        return "mix", (B.SCI, B.MATHS), "Science + Maths"
    if re.search(r"reason|intelligence|mental ability|\blogical|\banalytical", s):
        return "gen", B.REASON, "Reasoning"
    if re.search(r"quant|math|numer|arith|data interp|aptitude", s):
        return "gen", B.MATHS, "Maths"
    if "english" in s:
        return "pool", B.ENG_G + B.ENG_V, "English"
    if "hindi" in s or "हिं" in s:
        return "pool", ["Hindi Grammar"], "Hindi"
    if "gujarati" in s:
        return "pool", [t for t in B.POOL if t.lower().startswith("gujarati")], "Gujarati"
    if re.search(r"pedagog|child development", s):
        return "pool", B.PED, "Pedagogy"
    if "computer" in s or re.search(r"\bict\b|information technology", s):
        return "pool", ["Computer"], "Computer"
    if re.search(r"general science|everyday science|^science\b|science (?:&|and) tech", s):
        return "pool", B.SCI, "Science"
    if "physics" in s:
        return "pool", ["Physics"], "Physics"
    if "chemistry" in s:
        return "pool", ["Chemistry"], "Chemistry"
    if re.search(r"biology|zoology|botany|life science", s):
        return "pool", ["Biology"], "Biology"
    if re.search(r"general (awareness|knowledge|studies)|\bg\.?k\b|current affairs|awareness|static|polity|history|geography|social (science|studies)|"
                 r"environment|general paper|\bgs\b", s):
        return "pool", B.GS, "GK"
    return None


SKIP_ROW = re.compile(r"descriptive|interview|skill|physical|typing|stenograph|essay|precis|personality|viva|trade test|document|medical|driving|"
                      r"\bmains?\b|tier[- ]?(ii|2)|paper[- ]?(ii|2)\b|stage[- ]?(ii|2)|part[- ]?(b|c)\b|ssb|presentation|group discussion", re.I)


def to_min(x):
    x = (x or "").lower()
    h = re.search(r"(\d+(?:\.\d+)?|½)\s*(?:½)?\s*h", x)
    m = re.search(r"(\d{1,3})\s*min", x)
    if m:
        return int(m.group(1))
    if h:
        v = float(h.group(1).replace("½", ".5")) + (.5 if "½" in x and "½" not in h.group(1) else 0)
        return int(v * 60)
    return None


def col_minutes(ts):
    vals = [to_min(t) for t in ts]
    if not ts or not any(vals):
        return None
    if any(re.search(r"together|total|composite|combined", t, re.I) for t in ts) or len(set(v for v in vals if v)) == 1 and len(ts) > 1 and not all(vals):
        return max(v for v in vals if v)
    if all(vals):
        return sum(vals)
    return max(v for v in vals if v)


def neg_of(text):
    """-> ('frac', f) for '1/4 of the marks' style, ('abs', v) for '0.25 marks' style, or None."""
    if not re.search(r"negative|deduct|wrong", text, re.I):
        return None
    for rx, f in ((r"1\s*/\s*4|one[- ]fourth|quarter|25\s*%", .25), (r"1\s*/\s*3|one[- ]third", 1 / 3), (r"1\s*/\s*2|one[- ]half", .5)):
        if re.search(rx, text, re.I):
            return ("frac", f)
    m = re.search(r"(?i)(?:−|-|minus\s*)?(0\.\d+|1)\s*(?:marks?\s*)?(?:negative|deduct|for each wrong|per wrong)|(?:negative|deduct)\w*[^.]{0,30}?(0\.\d+|\b1\b)\s*marks?", text)
    if m:
        return ("abs", float(m.group(1) or m.group(2)))
    return None


def rule_of(text):
    m = re.search(r"[^.;]*\b(negative|wrong answer|deduct)[^.;]*", text, re.I)
    return m.group(0).strip()[:220] if m else ""


def pos_of(text):
    m = re.search(r"(?i)(\d(?:\.\d+)?)\s*marks?\s*(?:per|for each|each|for every)\s*(?:correct\s*)?(?:question|answer)|each question carr\w*\s*(\d(?:\.\d+)?)\s*marks?", text)
    return float(m.group(1) or m.group(2)) if m else None


def cells(row):
    return [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip() for c in re.findall(r"(?is)<t[hd][^>]*>(.*?)</t[hd]>", row)]


def num(x):
    m = re.match(r"\s*(\d+(?:\.\d+)?)\s*$", x or "")
    return float(m.group(1)) if m else None


def parse(raw):
    """Return dict(sections=[{name,questions,marks}], minutes, neg_frac, text) for the first pattern table, or None."""
    for h in HEAD_RX.finditer(raw):
        seg = raw[h.end():h.end() + 6000]
        nxt = re.search(r"(?is)<h[23][^>]*>", seg)
        seg = seg[:nxt.start()] if nxt else seg
        t = re.search(r"(?is)<table.*?</table>", seg)
        if not t:
            continue
        rows = [cells(r) for r in re.findall(r"(?is)<tr.*?</tr>", t.group(0))]
        rows = [r for r in rows if r]
        if len(rows) < 3:
            continue
        hdr = [c.lower() for c in rows[0]]
        qi = next((i for i, c in enumerate(hdr) if re.search(r"question|no\.? of q|items", c)), None)
        mi = next((i for i, c in enumerate(hdr) if re.search(r"mark", c) and i != qi), None)
        ti = next((i for i, c in enumerate(hdr) if re.search(r"time|duration|minute", c)), None)
        if qi is None:
            continue
        secs = []
        for r in rows[1:]:
            if len(r) <= qi or re.match(r"(?i)total|grand total", r[0]):
                continue
            q = num(r[qi])
            if not q or q > 200:
                continue
            if SKIP_ROW.search(r[0]):
                continue
            secs.append({"name": r[0][:80], "questions": int(q), "marks": num(r[mi]) if mi is not None and len(r) > mi else None,
                         "t": r[ti] if ti is not None and len(r) > ti else ""})
        if not secs:
            continue
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", seg)))
        mins = col_minutes([x.pop("t", "") for x in secs])
        m = None if mins else re.search(r"(\d{2,3})\s*(?:minutes|mins?\b)", text, re.I)
        if m:
            mins = int(m.group(1))
        elif not mins:
            m = re.search(r"(\d(?:\.5)?|two|three)\s*hours?", text, re.I)
            if m:
                mins = int(float({"two": 2, "three": 3}.get(m.group(1).lower(), m.group(1))) * 60)
        neg = None
        if re.search(r"no negative", text, re.I):
            neg = 0
        else:
            neg = neg_of(text)
        return {"sections": secs, "minutes": mins, "neg_frac": neg, "pos": pos_of(text), "rule": rule_of(text), "all": text[:3000], "head": html.unescape(h.group(1)).strip()}
    return None


PAIR = re.compile(r"(?P<name>[A-Za-z][A-Za-z&’' ]{2,60}?)\s*(?:[–:-]\s*|\(\s*)?(?P<n>\d{1,3})\s*(?P<u>Q\b|Qs\b|questions?\b|MCQs?\b|/\s*\d{1,3}\b|marks?\b|(?=\s*[,;)+]|\.(?!\d)))")


def parse_text(raw):
    """Prose patterns like 'Domain Knowledge 45, Reasoning 35 ... 150 MCQs' or 'English Language 20 Q / 20 marks'."""
    for h in HEAD_RX.finditer(raw):
        seg = raw[h.end():h.end() + 5000]
        nxt = re.search(r"(?is)<h2[^>]*>", seg)
        seg = seg[:nxt.start()] if nxt else seg
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ; ", seg)))
        # only the first objective stage (prelims / CBT-1 / Paper-1)
        cut = re.search(r"(?i)\b(mains?|tier[- ]?(ii|2)|stage[- ]?(ii|2)|descriptive|part[- ]?b)\b", text)
        obj = text[:cut.start()] if cut and cut.start() > 40 else text
        secs, explicit = [], False
        for m in PAIR.finditer(obj):
            name = re.split(r"[:;–(]|\b(?:paper|part|section)\s+[ivx\d]+\b|\bincluding\b|\band\b(?=\s*$)", m.group("name"), flags=re.I)[-1].strip(" -,")
            name = re.sub(r"(?i)^(of|in|on|and|the|with|from|for)\s+", "", name).strip()
            if len(name) < 3 or re.search(r"(?i)total|question|marks?|minutes?|hours?|posts?|years?|candidates?|vacanc|percent|wpm", name):
                continue
            known = bool(family(name) or NOT_COVERED.search(name))
            if SKIP_ROW.search(name) or not known and (len(name.split()) > 7 or not name[0].isupper()):
                continue
            q = int(m.group("n"))
            if not 3 <= q <= 150 or any(x["name"].lower() == name.lower() for x in secs):
                continue
            explicit |= bool(re.match(r"(?i)q|mcq|question|/", m.group("u") or ""))
            secs.append({"name": name[:60], "questions": q, "marks": None, "known": known})
        if len(secs) < 2:
            continue
        tot = sum(x["questions"] for x in secs)
        t = re.search(r"(?i)(\d{2,3})\s*(?:objective\s+|multiple[- ]choice\s+)?(?:MCQs?|questions)", obj)
        if t and int(t.group(1)) != tot and not explicit:
            continue
        if not t and not explicit:
            continue
        if not (t and int(t.group(1)) == tot) and not all(x["known"] for x in secs):
            secs = [x for x in secs if x["known"]]  # unknown names only when the total proves them
            if len(secs) < 2:
                continue
        for x in secs:
            x.pop("known", None)
        cand = [int(v) for v in re.findall(r"(\d{2,3})\s*(?:minutes|mins?\b)", obj, re.I)]
        cand += [int(float({"two": 2, "three": 3, "2½": 2.5}.get(v.lower(), v)) * 60) for v in re.findall(r"(\d(?:\.5)?|two|three|2½)\s*hours?", obj, re.I)]
        mins = max(cand) if cand else None
        neg = None
        if re.search(r"negative|deduct|wrong", text, re.I):
            neg = neg_of(text)
        if neg is None and re.search(r"no negative", obj, re.I):
            neg = None
        return {"sections": secs, "minutes": mins, "neg_frac": neg, "pos": pos_of(text), "rule": rule_of(text), "all": text[:3000], "head": html.unescape(h.group(1)).strip()}
    return None


def names(title):
    t = html.unescape(re.sub(r"<[^>]+>", "", title))
    base = re.split(r"\s+(?:Recruitment|Notification|Vacancy|Bharti|Online Form|Apply Online|Syllabus|Exam Pattern|Admit Card|Hall Ticket|Exam Date|"
                    r"Exam Schedule|Call Letter|City Intimation)\b", t, flags=re.I)[0].strip(" –-:&")
    base = re.sub(r"\s*[–-]\s*$", "", base)
    year = (re.search(r"\b(20\d\d)\b", t) or re.search(r"(2026)", "2026")).group(1)
    return base, year


def build(job):
    pat = parse(job["content"]["raw"]) or parse_text(job["content"]["raw"])
    if not pat:
        return None, "no pattern table"
    secs, cov, tot = [], 0, sum(s["questions"] for s in pat["sections"])
    if tot > 200 or pat["minutes"] and not (.3 * tot <= pat["minutes"] <= 2.5 * tot):
        return None, f"implausible pattern {tot} Q / {pat['minutes']} min"
    main, _, why = R.pick(html.unescape(job["title"]["raw"]))
    if why == "exam match":
        return None, "exact exam mock exists: " + main["title"][:50]
    for s in pat["sections"]:
        f = family(s["name"])
        secs.append((s, f))
        cov += s["questions"] if f else 0
    if cov < 20 or cov < .4 * tot:
        return None, f"coverage {cov}/{tot} " + "; ".join(f"{s['name']}={'x' if not f else f[2]}" for s, f in secs)
    pos_vals = {round(s["marks"] / s["questions"], 2) for s in pat["sections"] if s.get("marks") and s["questions"]}
    pos = pat.get("pos") or (pos_vals.pop() if len(pos_vals) == 1 else 1)
    pos = int(pos) if pos == int(pos) else pos
    nf = pat["neg_frac"]
    neg = 0 if not nf else round(nf[1] * pos, 2) if nf[0] == "frac" else nf[1]
    odd = neg >= pos  # e.g. "-1 per wrong" on papers with different marks: do not guess, score this mock without negative marking
    if odd:
        neg = 0
    base, year = names(job["title"]["raw"])
    key = "job-" + job["slug"]
    drawer, rng_k = B.Drawer(key), 1
    drawer.new_test()
    built, bp_secs = [], []
    for s, f in secs:
        sec = {"name": s["name"], "questions": s["questions"], "topics": {}}
        if f:
            kind, src, _ = f
            rng = random.Random(B.seed_of(key, s["name"]))
            if kind == "mix":
                h = s["questions"] // 2
                qs = drawer.take(src[0], s["questions"] - h, rng) + B.gen2.gen_funcs(src[1], B.seed_of(key, s["name"]), h)
                rng.shuffle(qs)
            else:
                qs = B.gen2.gen_funcs(src, B.seed_of(key, s["name"]), s["questions"]) if kind == "gen" else drawer.take(src, s["questions"], rng)
            cover = {f[2] + " (as per section)": (s["questions"], len(qs))} if qs else {}
        else:
            qs, cover = [], {"Not in this mock – subject/technical section, prepare from standard books": (s["questions"], 0)}
        built.append((qs, cover)); bp_secs.append(sec)
    n = sum(len(q) for q, _ in built)
    if n < 20:
        return None, f"only {n} questions drawn"
    mins_off = pat["minutes"]
    mins = mins_off if mins_off and n >= .9 * tot else max(10, round((mins_off or round(tot * .9)) * n / tot))
    bp = {"exam": base, "duration_min": mins_off, "negative": neg, "marks_per_q": pos, "sections": bp_secs,
          "notes": (f"Pattern taken from the official notification ({pat['head']}). Sections without a question here are subject/technical papers – "
                    "this mock covers the common sections; prepare the subject part from standard books.") if n < tot else
                   f"Pattern taken from the official notification ({pat['head']})."}
    if pat.get("rule"):
        bp["notes"] += f" Official marking rule: {pat['rule']}." + (" This practice mock is scored without negative marking." if odd else "")
    bp["neg_unknown"] = nf is None and not re.search(r"no negative", pat.get("rule", "") + " " + pat.get("all", ""), re.I)
    bp["neg_odd"] = odd
    ch, th, grp = B.art(base)
    slug = f"{B.slugify(base)}-mock-test-{year}"
    return {"kind": "job", "group": grp, "exam_key": key, "set": 1, "slug": slug, "job_slug": job["slug"], "job_link": job["link"],
            "title": f"{base} Mock Test {year} – As per Official Exam Pattern", "label": f"{base} exam", "char": ch, "theme": th,
            "sections": [(s["name"], q) for s, (q, _) in zip(bp_secs, built)], "minutes": mins, "pos": pos, "neg": neg,
            "bp": bp, "cover": [c for _, c in built], "search": base.split(" ")[0], "extra": ""}, f"ok {n}/{tot} Q, {mins} min, +{pos}/-{neg}"


TYPES = ("ej_job", "ej_syllabus", "ej_admit_card", "ej_schedule")


def jobs():
    out = []
    for pt in TYPES:
        pg = 1
        while True:
            r = wp.req("GET", f"/wp/v2/{pt}?per_page=50&page={pg}&context=edit&status=publish&_fields=id,slug,link,title,content")
            if not r or not isinstance(r, list):
                break
            out += r; pg += 1
            if len(r) < 50:
                break
    return out


def base_slug(title):
    return B.slugify(names(title)[0])


def lookup(title, slug=""):
    """Mock for a post: by its own slug, else by the same exam/job name (job post <-> syllabus / admit card post)."""
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    if slug in done:
        return done[slug]
    b = base_slug(re.sub(r"(?i)\s+(syllabus|exam pattern|admit card|hall ticket|exam date|exam schedule|call letter|city intimation)\b.*$", "", title))
    return next((v for v in done.values() if v.get("base") == b), None)


def main():
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    items, log = [], []
    for j in jobs():
        if SLUGS and j["slug"] not in SLUGS:
            continue
        if NEW and j["slug"] in done:
            continue
        it, why = build(j)
        log.append((j["slug"], why))
        if it:
            items.append(it)
    for s, w in log:
        print(f"{s[:60]:60} {w[:150]}")
    print(f"\n{len(items)} job mocks of {len(log)} jobs")
    if DRY or not (NEW or ALL or SLUGS):
        if not DRY:
            print("nothing published: pass --new, --all or --slug")
        return
    taken = {}
    uniq = []
    for it in items:  # job post first (TYPES order); syllabus/admit card of the same exam reuse its mock
        if it["slug"] in taken:
            k = taken[it["slug"]]
            k.setdefault("also", []).append(it["job_slug"])
            if k["bp"].get("neg_unknown") and it["neg"] and it["pos"] == k["pos"]:
                k["neg"], k["bp"]["negative"], k["bp"]["neg_unknown"] = it["neg"], it["neg"], False
                k["bp"]["notes"] = it["bp"]["notes"]
            continue
        taken[it["slug"]] = it; uniq.append(it)
    items = uniq
    B.publish(items)
    idx = {x["slug"]: x for x in json.load(open(os.path.join(HERE, "MOCK_INDEX_V2.json")))["items"]}
    for it in items:
        x = idx.get(it["slug"])
        if x:
            for js in [it["job_slug"]] + it.get("also", []):
                done[js] = {"slug": it["slug"], "title": it["title"], "link": x["link"], "n": x["n"], "base": it["slug"].rsplit("-mock-test-", 1)[0]}
    json.dump(done, open(OUT, "w"), indent=1, ensure_ascii=False)
    print("JOB_MOCKS.json:", len(done))


if __name__ == "__main__":
    main()
