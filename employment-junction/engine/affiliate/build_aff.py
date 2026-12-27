"""Build aff.json for the ej-affiliate mu-plugin and upload it to wp-content/uploads/ej-aff/aff.json.

aff.json = {
  "sets":  {set_key: {"label", "books": [{t, a, img, fk, amz, best}], "adda": {...}|null, "tb": {...}|null}},
  "posts": {post_slug: set_key},      # job / admit card / syllabus / answer key / result / exam date / old posts
  "tests": {mock_test_slug: set_key}, # ej_test pages
}
Exam hub pages (ej_exam) use their top-level hub slug as the set key.

Partners (max 2 per category, highest commission via Cuelinks): books -> Flipkart (7.2–12%) + Amazon (3.8%);
courses -> Adda247 (12.6% per sale, the costliest all-in-one pack) + Testbook.
Usage: python3 engine/affiliate/build_aff.py [--no-upload]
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
sys.path.insert(0, ENGINE); sys.path.insert(0, os.path.join(ENGINE, "mock")); sys.path.insert(0, HERE)
import guides_data as G  # noqa: E402
import wp  # noqa: E402
from books_catalog import key as bkey  # noqa: E402

BOOKS = json.load(open(os.path.join(HERE, "books.json")))
COURSES = json.load(open(os.path.join(HERE, "courses.json")))
OUT = os.path.join(HERE, "aff.json")

HUB_RX = [  # first match wins (more specific first)
    ("ssc-chsl", r"\bchsl\b|higher secondary level"), ("ssc-cgl", r"ssc\W*cgl|combined graduate level"), ("ssc-mts", r"ssc\W*mts|multi[- ]tasking"),
    ("ssc-gd", r"ssc\W*gd|\bgd constable"), ("ssc-cpo", r"\bcpo\b|ssc\W*si\b|ssc.*sub[- ]inspector"),
    ("rrb-alp", r"\balp\b|assistant loco"), ("rrb-group-d", r"group\W*d\b|\blevel[- ]?1\b.*(rrb|rrc|railway)"),
    ("rrb-ntpc", r"rrb\W*ntpc|ntpc\W*(graduate|under|cbt|exam|mock)|station master|goods guard|commercial.*clerk|rrb\b.*(clerk|graduate|undergraduate)"),
    ("ibps-po", r"ibps\W*(rrb\W*)?po\b|ibps.*(probationary|officer scale)"), ("ibps-clerk", r"ibps\W*(rrb\W*)?clerk|ibps.*office assistant"),
    ("sbi-po", r"sbi\W*po\b|sbi.*probationary"), ("sbi-clerk", r"sbi\W*(clerk|junior associate)"),
    ("ctet", r"\b(c|up|h|m|p|k|ap|ts|tn|b|o|g|cg|wb|ma|rajasthan )?tet\b|\breet\b|teacher eligibility"),
    ("upsc-nda", r"\bnda\b"), ("upsc-cds", r"\bcds\b"), ("afcat", r"\bafcat\b"),
    ("upsc-cse", r"upsc.*(civil services|\bcse\b|\bias\b)|\bias\b.*prelims"), ("uppsc-pcs", r"uppsc.*(pcs|combined state)|\bup pcs\b"),
    ("bpsc-cce", r"bpsc.*(cce|combined competitive)|bihar pcs"), ("mppsc-sse", r"mppsc.*(state service|sse)"), ("rpsc-ras", r"\bras\b|rpsc.*ras"),
    ("mpsc-rajyaseva", r"rajyaseva|mpsc.*state service"), ("gpsc-class-1-2", r"gpsc.*class[- ]?(1|i)\b"), ("cgpsc-state-service", r"cgpsc.*state service"),
    ("up-police-constable", r"up police|uppbpb|uttar pradesh police"), ("delhi-police-constable", r"delhi police"),
    ("bihar-police-constable", r"bihar police|\bcsbc\b"), ("neet-ug", r"\bneet\b"), ("jee-main", r"\bjee\b"), ("cuet-ug", r"\bcuet\b"),
]
BP_TO_HUB = {"ssc-cgl-tier-1": "ssc-cgl", "ssc-chsl-tier-1": "ssc-chsl", "ssc-mts": "ssc-mts", "ssc-gd-constable": "ssc-gd", "ssc-cpo-paper-1": "ssc-cpo",
             "rrb-ntpc-graduate-cbt-1": "rrb-ntpc", "rrb-ntpc-undergraduate-cbt-1": "rrb-ntpc", "rrb-group-d": "rrb-group-d", "rrb-alp-cbt-1": "rrb-alp",
             "ibps-po-prelims": "ibps-po", "ibps-clerk-prelims": "ibps-clerk", "sbi-clerk-prelims": "sbi-clerk", "ctet-paper-1": "ctet",
             "ctet-paper-2-maths-science": "ctet", "ctet-paper-2-social-studies": "ctet", "upsc-cse-prelims-gs-1": "upsc-cse",
             "up-police-constable": "up-police-constable", "delhi-police-constable": "delhi-police-constable",
             "bihar-police-constable": "bihar-police-constable", "neet-ug": "neet-ug", "jee-main": "jee-main"}
SECTION = {"reason": "Reasoning", "quant": "Maths", "english": "English", "hindi": "Hindi", "pedagog": "Child Pedagogy", "computer": "Computer",
           "constitution": "Polity", "current": "Current Affairs", "history": "History & Geography", "science": "General Science", "general": "General Knowledge"}
GENERAL_TB = {"url": "https://testbook.com/pass", "title": "Testbook Pass – test series for all govt exams"}


def amz(t, a):
    return "https://www.amazon.in/s?" + urllib.parse.urlencode({"k": f"{t} {re.sub(r'\\s*\\(.*?\\)', '', a)} book", "i": "stripbooks"})


EXAM_W = set("ssc cgl chsl mts gd cpo rrb ntpc alp ibps sbi rbi ctet tet htet reet uptet upsc ias nda cds afcat bpsc uppsc mppsc rpsc ras mpsc gpsc cgpsc "
              "neet jee cuet police delhi bihar oavs kvs nvs dsssb tre kashi navodaya sainik nursing ugc net gate cat clat lic agniveer ukpsc ro aro hssc bssc upsssc vdo lekhpal pgt tgt prt kvs".split())
PUBS = set("arihant disha kiran lucent pinnacle examcart agrawal youth yct oswaal mtg upkar chronicle drishti spectrum mcgraw hill pearson "
           "cengage wiley eduquity educa zone kd paramount sahitya bhawan ramesh rakesh yadav ghatna chakra unique sagar liberty".split()) - {"hill"}
SW = set("the and for of with book books by edition new latest revised a an in to all exam exams examination competitive".split())


def _w(s):
    return [w for w in re.findall(r"[a-z0-9]+", html.unescape(s).lower()) if w not in SW and len(w) > 1]


def fk_ok(t, a, fk_title):
    """Reject Flipkart matches that are a different book: most title words must be present, and the product's own
    name (first words) must not be for another exam (e.g. 'BPSC TRE ...' for a general Hindi book)."""
    ours, theirs = set(_w(t)), set(_w(fk_title))
    if ours and len(ours & theirs) / len(ours) < 0.75:
        return False
    name = re.split(r"\s(?:for|by)\s|\||,|–| - ", html.unescape(fk_title), flags=re.I)[0]   # the product's own name, not "For SSC, UPSC..."
    other = (set(_w(name)) & EXAM_W) - set(_w(t + " " + a)) - {"ssc", "upsc", "ias", "jee", "ctet", "tet", "neet"}   # broad exams are fine
    if other:
        return False
    # publisher conflict: our book names a publisher, the product names a different one
    pubs = PUBS & set(_w(t + " " + a))
    theirs_p = PUBS & set(_w(fk_title))
    return not (pubs and theirs_p and not (pubs & theirs_p))


def book(t, a, best, grp=""):
    """Every recommended book is listed: Flipkart product (cover + Buy Now) when we found a reliable match, else Amazon search."""
    b = BOOKS.get(bkey(t, a)) or {}
    if "not a single buyable book" in (b.get("skip") or ""):
        return None
    out = {"t": t, "a": a, "amz": amz(t, a), "best": best, "g": grp}
    if b.get("fk") and fk_ok(t, a, b.get("fk_title", "")):
        out |= {"img": b["img"], "fk": b["fk"]}
    return out


def add(lst, b):
    if b and all(bkey(x["t"], x["a"]) != bkey(b["t"], b["a"]) and (not b.get("fk") or x.get("fk") != b["fk"]) for x in lst):
        lst.append(b)


def sets():
    out = {}
    exam_books = {k: v for k, v in G.EXAM_BOOKS.items()}
    for f in sorted(glob.glob(os.path.join(ENGINE, "exams", "data", "*.json"))):
        d = json.load(open(f))
        k = os.path.basename(f)[:-5]
        c = COURSES.get(k, {})
        label = c.get("label") or d.get("short") or d.get("name", k)
        bl = []
        pre = next((v for kk, v in exam_books.items() if kk in k), None)
        if pre:
            add(bl, book(*pre, f"Best for {label} – previous year papers", "Previous Year Papers"))
        for grp in d.get("books") or []:
            for t, a in grp.get("items", []):
                add(bl, book(t, a, f"Best for {label} – {grp['subject']}", grp["subject"]))
        # covers first inside each subject, subjects in syllabus order
        order = list(dict.fromkeys(b["g"] for b in bl))
        bl.sort(key=lambda b: (order.index(b["g"]), not b.get("fk")))
        out[k] = {"label": label, "books": bl, "adda": c.get("adda"), "tb": c.get("testbook"), "page": f"/exam/{k}/books/"}
    # all-exams essentials (fallback for any govt job without its own exam set)
    bl = []
    for rx, items in G.BOOKS:
        sec = next((v for kk, v in SECTION.items() if rx.startswith(kk)), "Govt exams")
        if sec in ("Child Pedagogy", "Hindi"):
            continue
        for t, a in items[:3]:
            add(bl, book(t, a, f"Best for all govt exams – {sec}", sec))
    out["general"] = {"label": "Govt Exams", "books": bl, "adda": COURSES["upsc-cse"]["adda"] if COURSES.get("upsc-cse", {}).get("adda", {}).get("generic") else None,
                      "tb": GENERAL_TB}
    if not out["general"]["adda"]:
        out["general"]["adda"] = next((v["adda"] for v in COURSES.values() if (v.get("adda") or {}).get("generic")), None)
    # topic sets (topic-wise mock tests)
    for rx, items in G.BOOKS:
        sec = next((v for kk, v in SECTION.items() if rx.startswith(kk)), None)
        if not sec:
            continue
        bl = []
        for t, a in items:
            add(bl, book(t, a, f"Best for {sec} – SSC, Railway, Bank & State exams", sec))
        for t, a in (G.BOOKS[-1][1] if sec != "General Knowledge" else [])[:1]:
            add(bl, book(t, a, "Best for General Knowledge – all govt exams", "General Knowledge"))
        out["topic-" + re.sub(r"[^a-z]+", "-", sec.lower()).strip("-")] = {"label": sec, "books": bl, "adda": out["general"]["adda"], "tb": GENERAL_TB, "topic_rx": rx}
    return out


def hub_of(text):
    t = " " + html.unescape(text).lower() + " "
    return next((k for k, rx in HUB_RX if re.search(rx, t)), None)


def fetch(pt):
    out, pg = [], 1
    while True:
        r = wp.req("GET", f"/wp/v2/{pt}?per_page=100&page={pg}&_fields=slug,title")
        if not r or not isinstance(r, list):
            break
        out += r; pg += 1
        if len(r) < 100:
            break
    return out


def main():
    S = sets()
    posts = {}
    for pt in ("ej_job", "ej_admit_card", "ej_syllabus", "ej_answer_key", "ej_result", "ej_schedule", "posts"):
        for p in fetch(pt):
            posts[p["slug"]] = hub_of(p["title"]["rendered"]) or "general"
    tests = {}
    for x in json.load(open(os.path.join(ENGINE, "mock", "MOCK_INDEX_V2.json")))["items"]:
        k = BP_TO_HUB.get(x.get("exam_key") or "") or hub_of(x["title"])
        if not k and x["kind"] in ("topic", "state"):
            k = next((sk for sk, v in S.items() if v.get("topic_rx") and re.search(v["topic_rx"], x["title"], re.I)), None)
        tests[x["slug"]] = k if k in S else "general"
    data = {"amazon_tag": json.load(open(os.path.join(ENGINE, "affiliate.json"))).get("amazon_tag", ""), "sets": {k: {kk: vv for kk, vv in v.items() if kk != "topic_rx"} for k, v in S.items()}, "posts": posts, "tests": tests}
    json.dump(data, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    from collections import Counter
    print("sets", len(S), {k: f'{sum(1 for b in v["books"] if b.get("fk"))}/{len(v["books"])}' for k, v in S.items()})
    print("posts", Counter(posts.values()).most_common(12))
    print("tests", Counter(tests.values()).most_common(8))
    print("size", os.path.getsize(OUT))


if __name__ == "__main__":
    main()
