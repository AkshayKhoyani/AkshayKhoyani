"""Pick the best-matching free mock test for every job / result / admit card / answer key / syllabus post and
rewrite only that post's "Free Mock Test" box (div.ejm + floating button). The rest of the post is untouched.

Order of preference:
  1. an exact exam match (SSC CHSL, RRB NTPC, CTET, UP Police, IBPS PO, NEET …) -> that exam's full mock
  2. a state government job with no exam match -> that state's GK test
  3. the job's category (police, railway, bank, teaching, PSC, medical, 10th-pass, graduate …) -> a related full mock
Chips under the button: the state GK test (if any) + related tests + "All Mock Tests".

Usage: python3 engine/mock/rematch_mocks.py [--dry] [--slug a,b]
"""
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import wp  # noqa: E402

DRY = "--dry" in sys.argv
ONLY = set(sys.argv[sys.argv.index("--slug") + 1].split(",")) if "--slug" in sys.argv else set()
HUB = "https://employmentjunction.in/free-mock-test/"
ITEMS = json.load(open(os.path.join(HERE, "MOCK_INDEX_V2.json")))["items"]
BY_KEY = {}
for x in ITEMS:
    if x["kind"] == "full" and x.get("exam_key"):
        BY_KEY.setdefault(x["exam_key"], x)          # mock test 1 of each exam
BY_TOPIC = {x["title"].split(" Mock Test")[0].split(" Questions")[0]: x for x in ITEMS if x["kind"] in ("topic", "state")}

# 1) exact exam keywords -> exam_key (first match wins)
EXACT = [
    (r"\bneet\b", "neet-ug"), (r"\bjee\b", "jee-main"),
    (r"ssc\W*cgl|combined graduate level", "ssc-cgl-tier-1"), (r"ssc\W*chsl|combined higher secondary", "ssc-chsl-tier-1"),
    (r"ssc\W*mts|multi.?tasking", "ssc-mts"), (r"ssc\W*gd|constable \(?gd\)?|general duty", "ssc-gd-constable"),
    (r"ssc\W*cpo|\bcpo\b|assistant commandant|sub.?inspector.*(delhi police|capf)", "ssc-cpo-paper-1"),
    (r"delhi police", "delhi-police-constable"), (r"(up|uttar pradesh)\W*police|uppbpb|upprpb", "up-police-constable"),
    (r"bihar\W*police|\bcsbc\b", "bihar-police-constable"), (r"gujarat.*(police|lrd|lokrakshak)|\blrd\b|lokrakshak", "gujarat-police-lrd"),
    (r"talati|gpssb", "gpssb-talati-cum-mantri"), (r"\bgsssb\b", "gsssb-cce-prelims"),
    (r"ibps\W*po|sbi\W*po|probationary officer", "ibps-po-prelims"), (r"ibps\W*clerk|customer service associate", "ibps-clerk-prelims"),
    (r"sbi\W*clerk|junior associate", "sbi-clerk-prelims"),
    (r"\bntpc\b.*\brrb\b|\brrb\b.*\bntpc\b|non.?technical popular", "rrb-ntpc-graduate-cbt-1"), (r"group\W*d\b|level.?1 post", "rrb-group-d"),
    (r"\balp\b|loco pilot", "rrb-alp-cbt-1"), (r"\b(c|up|h|m|p|k|ap|ts|tn|b|o|g|cg|wb|ma|rajasthan )?tet\b|\breet\b|teacher eligibility", "ctet-paper-1"),
    (r"upsc\W*(cse|civil services|ias)|civil services exam", "upsc-cse-prelims-gs-1"),
]
STATE_ORGS = {  # org / exam abbreviations -> state
    "Uttar Pradesh": r"\bupsssc\b|\buppsc\b|\bup\b|uttar pradesh|lucknow|allahabad|prayagraj|varanasi|\buppcb\b|\bmgkvp\b",
    "Bihar": r"\bbihar\b|\bbpsc\b|\bbssc\b|patna", "Rajasthan": r"rajasthan|\brpsc\b|\brsmssb\b|\brssb\b|\brvunl\b|jaipur|jodhpur",
    "Madhya Pradesh": r"madhya pradesh|\bmppsc\b|\bmpesb\b|bhopal|indore", "Gujarat": r"gujarat|\bgpsc\b|\bgsssb\b|ahmedabad|gandhinagar",
    "Maharashtra": r"maharashtra|\bmpsc\b|mumbai|pune", "Karnataka": r"karnataka|\bkea\b|\bkpsc\b|bengaluru|bangalore",
    "Tamil Nadu": r"tamil nadu|\btnpsc\b|chennai|\btnrd\b", "Andhra Pradesh": r"andhra|\bappsc\b|\bap dsc\b|\bslprb\b",
    "Telangana": r"telangana|\btspsc\b|\btgpsc\b|hyderabad", "Kerala": r"kerala", "Odisha": r"odisha|orissa|\bopsc\b|\bossc\b|\boptcl\b|\bmcl\b",
    "Haryana": r"haryana|\bhssc\b|\bhpsc\b|kurukshetra", "Punjab": r"punjab|\bpsssb\b", "Uttarakhand": r"uttarakhand|\buksssc\b|\bukpsc\b",
    "Himachal Pradesh": r"himachal|\bhppsc\b", "Jharkhand": r"jharkhand|\bjssc\b|\bjpsc\b", "Chhattisgarh": r"chhattisgarh|\bcgpsc\b|\bcgssb\b|\bcspdcl\b",
    "West Bengal": r"west bengal|\bwbpsc\b|\bwbssc\b|kolkata|\bwbsetcl\b", "Assam": r"\bassam\b|\bapsc\b|guwahati", "Delhi": r"\bdelhi\b|\bdsssb\b|\bdshm\b",
    "Jammu & Kashmir": r"jammu|kashmir|\bjkssb\b|\bj&k\b", "Goa": r"\bgoa\b",
}
CATEGORY = [  # (regex on title/org/post, [full mock keys], [topic tests]) – first match wins
    (r"police|constable|\bsi\b|sub.?inspector|fireman|forest guard|jail|warder|home guard|\bcapf\b|\bbsf\b|\bcrpf\b|\bcisf\b|\bitbp\b", ["ssc-gd-constable", "delhi-police-constable"], ["Static GK"]),
    (r"\brrb\b|\brrc\b|railway|\bmetro\b|loco", ["rrb-ntpc-graduate-cbt-1", "rrb-group-d"], ["General Science"]),
    (r"\bbank\b|\bibps\b|\bsbi\b|\brbi\b|nabard|sidbi|exim|\bidbi\b|co.?operative", ["ibps-clerk-prelims", "ibps-po-prelims"], ["Banking"]),
    (r"teacher|\btgt\b|\bpgt\b|\bprt\b|lecturer|professor|faculty|\bkvs\b|\bnvs\b|education officer|\baedo\b", ["ctet-paper-1", "ctet-paper-2-social-studies"], ["Child Development & Pedagogy"]),
    (r"\bnda\b|\bcds\b|afcat|agniveer|indian army|navy|air force|defence|sports quota", ["ssc-cgl-tier-1", "ssc-cpo-paper-1"], ["Static GK"]),
    (r"\bpsc\b|\bpcs\b|civil service|\bras\b|deputy collector|assistant director|administrative", ["upsc-cse-prelims-gs-1"], ["Polity", "Modern History"]),
    (r"nurs|medical|doctor|\bmbbs\b|pharmac|paramedical|\banm\b|\bgnm\b|lab tech|radiograph|aiims|health|hospital|resident", [], ["Biology", "Chemistry"]),
    (r"engineer|\bje\b|\bae\b|\baee\b|technician|trainee|diploma|\biti\b|apprentice|\bpsu\b|bhel|ntpc|nhpc|\bnlc\b|iocl|\bdvc\b|grse|mining", ["rrb-alp-cbt-1", "ssc-cgl-tier-1"], ["General Science"]),
    (r"10th|matric|\bmts\b|peon|attendant|gds|dak sevak|driver|watchman|chowkidar|helper|group.?d", ["ssc-mts", "ssc-gd-constable"], []),
    (r"clerk|assistant|stenographer|data entry|\bldc\b|\budc\b|typist|office|secretariat|fda|sda|computer operator", ["ssc-chsl-tier-1", "ssc-cgl-tier-1"], ["Computer"]),
]
DEFAULT = (["ssc-cgl-tier-1", "ssc-chsl-tier-1"], [])
# central government / PSU / all-India recruiters: never use a state GK test as the main test for these
CENTRAL = (r"\b(ssc|upsc|rrb|rrc|ibps|sbi|rbi|nabard|sidbi|exim|idbi|aiims|esic|epfo|isro|drdo|iit|iim|nit|niper|nta|ncert|cbse|kvs|nvs|bel|bhel|"
           r"ntpc|nhpc|nlc|iocl|ongc|gail|cpcl|hpcl|bpcl|sail|coal india|mcl|nmdc|ecil|eil|rcf|grse|bdl|hal|nsic|meity|cihts|vmmc|safdarjung|pgimer|"
           r"oil india|balmer|india post|indian army|army|navy|air force|afcat|nda|cds|bsf|crpf|cisf|itbp|ssb|assam rifles|central|"
           r"ministry|government of india|union|cotton corporation|food corporation|fci|lic|gic|niacl|bank of (india|baroda|maharashtra)|"
           r"canara|indian bank|union bank|central bank|punjab national|uco|indian overseas|nic|irdai|sebi|nhai|aai|dmrc|metro)\b")


def topic(name):
    return BY_TOPIC.get(name) or BY_TOPIC.get({"Polity": "Constitution & Panchayati Raj", "Computer": "Computer", "General Science": "Physics"}.get(name, ""))


def pick(text, state_meta=None):
    t = " " + text.lower() + " "
    central = bool(re.search(CENTRAL, t))
    # state from the recruiting body / title only (the job location of a central body is not a reason for state GK)
    state = None if central else next((s for s, rx in STATE_ORGS.items() if re.search(rx, t)), None)
    sgk = topic(f"{state} GK") if state else None
    exact = next((k for rx, k in EXACT if re.search(rx, t) and k in BY_KEY), None)
    fulls, topics = next(((f, tp) for rx, f, tp in CATEGORY if re.search(rx, t)), DEFAULT)
    if exact:
        main, why = BY_KEY[exact], "exam match"
    elif sgk:
        main, why = sgk, f"state GK ({state})"
    else:
        cand = [BY_KEY[k] for k in fulls if k in BY_KEY] or [topic(tp) for tp in topics if topic(tp)] or [BY_KEY[DEFAULT[0][0]]]
        main, why = cand[0], "category"
    chips = []
    for x in ([sgk] if sgk else []) + [BY_KEY[k] for k in fulls if k in BY_KEY] + [topic(tp) for tp in topics]:
        if x and x is not main and x not in chips:
            chips.append(x)
    return main, chips[:3], why


def job_mock(title, slug):
    """Job-wise mock built from this post's own exam pattern (job_mocks.py), by slug or by the same job/exam name."""
    p = os.path.join(HERE, "JOB_MOCKS.json")
    if not os.path.exists(p):
        return None
    done = json.load(open(p))
    if slug in done:
        return done[slug]
    t = html.unescape(re.sub(r"<[^>]+>", "", title))
    base = re.split(r"\s+(?:Recruitment|Notification|Vacancy|Bharti|Online Form|Apply Online|Syllabus|Exam Pattern|Admit Card|Hall Ticket|Exam Date|"
                    r"Exam Schedule|Call Letter|City Intimation|Result|Answer Key)\b", t, flags=re.I)[0].strip(" –-:&")
    b = re.sub(r"[^a-z0-9]+", "-", base.lower()).strip("-")
    return next((v for v in done.values() if v.get("base") == b), None)


def short(x):
    t = x["title"]
    t = re.sub(r"\s*[–-]\s*(Full Length.*|Topic-wise.*|State Exams.*|As per Official.*)$", "", t)
    return t


def block(main, chips):
    ch = "".join(f'<a href="{c["link"]}">{html.escape(short(c))}</a>' for c in chips)
    return (f'<div class="ejm"><div class="ejm-in"><span class="ejm-tag">🔥 FREE MOCK TEST AVAILABLE</span>'
            f'<h3>Practise for this exam: <b>{html.escape(short(main))}</b></h3>'
            f'<div class="ejm-meta"><span>Real exam pattern</span><span>Timer</span><span>Instant score</span><span>Full solutions</span></div>'
            f'<a class="ejm-go" href="{main["link"]}">🎯 Attempt Free Mock Test →</a>'
            f'<div class="ejm-chips">{ch}<a href="{HUB}">+ All Mock Tests</a></div></div></div>'
            f'<a class="ejm-fab" href="{main["link"]}">🎯 Mock Test <i>FREE</i></a>')


def block_compact(main, chips):
    ch = "".join(f'<a href="{c["link"]}">{html.escape(short(c))}</a>' for c in chips)
    return (f'<div class="ejm"><div class="ejm-in"><span class="ejm-tag">FREE</span>'
            f'<h3>Ready for the exam? Take the <b>{html.escape(short(main))}</b></h3>'
            f'<a class="ejm-go" href="{main["link"]}">🎯 Start Free Mock Test →</a>'
            f'<div class="ejm-chips">{ch}<a href="{HUB}">All Mock Tests</a></div></div></div>')


def choose(text, title, slug):
    mainx, chips, why = pick(text)
    jm = job_mock(title, slug)
    if jm:
        mainx, chips, why = {"title": jm["title"], "link": jm["link"]}, ([mainx] + chips)[:3], "job pattern"
    return mainx, chips, why


def region(content, name, new):
    """Replace the whole <!-- ej-name --> … <!-- /ej-name --> region (hubs.py markers); None if the post has no such region."""
    rx = re.compile(re.escape(f"<!-- ej-{name} -->") + r".*?" + re.escape(f"<!-- /ej-{name} -->"), re.S)
    if not rx.search(content):
        return None
    return rx.sub(lambda _m: f"<!-- ej-{name} -->" + new + f"<!-- /ej-{name} -->", content, count=1)


BLOCK_RX = re.compile(r'<div class="ejm"><div class="ejm-in"><span class="ejm-tag">🔥.*?</div></div></div>(?:\s*<a class="ejm-fab"[^>]*>.*?</a>)?'
                      r'(?:\s*</div>\s*<a class="ejm-fab"[^>]*>.*?</a>)*', re.S)


def main():
    global H
    import highlight as H
    from collections import Counter
    stats, changed = Counter(), 0
    for pt in ("ej_job", "ej_result", "ej_admit_card", "ej_answer_key", "ej_syllabus", "ej_schedule", "posts"):
        pg = 1
        while True:
            r = wp.req("GET", f"/wp/v2/{pt}?per_page=50&page={pg}&context=edit&_fields=id,slug,title,content,meta" + ("&categories_exclude=0" if pt == "posts" else ""))
            if not r:
                break
            for p in r:
                if ONLY and p["slug"] not in ONLY:
                    continue
                raw = p["content"]["raw"]
                meta = p.get("meta") or {}
                text = " ".join([p["title"]["raw"], str(meta.get("ej_org_name") or ""), str(meta.get("ej_post_name") or ""), str(meta.get("ej_focus_kw") or "")])
                mainx, chips, why = choose(text, p["title"]["raw"], p["slug"])
                new = block(mainx, chips)
                content = region(raw, "mock", "<style>" + H.CSS + "</style>" + new)
                if content is None:
                    m = BLOCK_RX.search(raw)
                    if not m:
                        continue
                    content = raw[:m.start()] + new + raw[m.end():]
                content = region(content, "mock2", block_compact(mainx, chips)) or content
                stats[why.split(" (")[0]] += 1
                if DRY:
                    print(f"{pt[3:] if pt.startswith('ej_') else pt:11} {p['slug'][:55]:55} -> {short(mainx)[:38]:38} [{why}] + {', '.join(short(c)[:22] for c in chips)}")
                    continue
                if content == raw:
                    continue
                wp.req("POST", f"/wp/v2/{pt}/{p['id']}", {"content": content})
                changed += 1
                print("updated", pt, p["slug"], "->", short(mainx), flush=True)
            if len(r) < 50:
                break
            pg += 1
    print(dict(stats), "changed", changed)


if __name__ == "__main__":
    main()
