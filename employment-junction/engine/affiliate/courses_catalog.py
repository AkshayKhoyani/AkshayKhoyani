"""Build engine/affiliate/courses.json: for every exam, the best paid course on Adda247 (Mahapack / Selection Box /
complete batch – highest price = highest commission at 12.6% via Cuelinks) and the Testbook test-series page.

Only pages whose content really is about that exam are kept (a wrong slug on adda247.com returns a generic page).
Usage: python3 engine/affiliate/courses_catalog.py
"""
import html
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from flipkart import get  # noqa: E402

OUT = os.path.join(HERE, "courses.json")
# our exam key -> (label, adda247 kit slug, words the product title must contain, testbook slug)
EXAMS = {
    "ssc-cgl": ("SSC CGL", "ssc-cgl/live-classes-kit", ["cgl"], "ssc-cgl"),
    "ssc-chsl": ("SSC CHSL", "ssc-chsl/live-classes-kit", ["chsl"], "ssc-chsl"),
    "ssc-mts": ("SSC MTS", "ssc-mts/live-classes-kit", ["mts"], "ssc-mts"),
    "ssc-gd": ("SSC GD Constable", "ssc-gd/live-classes-kit", ["gd"], "ssc-gd-constable"),
    "ssc-cpo": ("SSC CPO", "ssc-cpo/live-classes-kit", ["cpo"], "ssc-cpo"),
    "rrb-ntpc": ("RRB NTPC", "rrb-ntpc/live-classes-kit", ["ntpc"], "rrb-ntpc"),
    "rrb-group-d": ("RRB Group D", "railways-group-d/live-classes-kit", ["group d"], "rrb-group-d"),
    "rrb-alp": ("RRB ALP", "rrb-alp/live-classes-kit", ["alp"], "rrb-alp"),
    "ibps-po": ("IBPS PO", "ibps-po/live-classes-kit", ["po"], "ibps-po"),
    "ibps-clerk": ("IBPS Clerk", "ibps-clerk/live-classes-kit", ["clerk"], "ibps-clerk"),
    "sbi-po": ("SBI PO", "sbi-po/live-classes-kit", ["po"], "sbi-po"),
    "sbi-clerk": ("SBI Clerk", "sbi-clerk/live-classes-kit", ["clerk"], "sbi-clerk"),
    "ctet": ("CTET", "ctet/live-classes-kit", ["ctet"], "ctet"),
    "upsc-cse": ("UPSC CSE", "upsc/live-classes-study-kit", ["upsc"], "upsc-civil-services"),
    "uppsc-pcs": ("UPPSC PCS", "uppsc/live-classes-kit", ["uppsc"], "uppsc"),
    "bpsc-cce": ("BPSC CCE", "bpsc/live-classes-kit", ["bpsc"], "bpsc"),
    "mppsc-sse": ("MPPSC", "mppsc/live-classes-kit", ["mppsc"], "mppsc"),
    "rpsc-ras": ("RPSC RAS", "rpsc-ras/live-classes-kit", ["ras"], "rpsc-ras"),
    "mpsc-rajyaseva": ("MPSC Rajyaseva", "mpsc/live-classes-kit", ["mpsc"], "mpsc-rajyaseva"),
    "gpsc-class-1-2": ("GPSC Class 1-2", "gpsc/live-classes-kit", ["gpsc"], "gpsc"),
    "cgpsc-state-service": ("CGPSC", "cgpsc/live-classes-kit", ["cgpsc"], "cgpsc"),
    "upsc-nda": ("NDA", "nda/live-classes-kit", ["nda"], "nda"),
    "upsc-cds": ("CDS", "cds/live-classes-kit", ["cds"], "cds"),
    "afcat": ("AFCAT", "afcat/live-classes-kit", ["afcat"], "afcat"),
    "up-police-constable": ("UP Police Constable", "up-police/live-classes-kit", ["up police"], "up-police-constable"),
    "delhi-police-constable": ("Delhi Police Constable", "delhi-police/live-classes-kit", ["delhi police"], "delhi-police-constable"),
    "bihar-police-constable": ("Bihar Police Constable", "bihar-police-constable/live-classes-kit", ["bihar police"], "bihar-police-constable"),
    "neet-ug": ("NEET UG", "neet/live-classes-study-kit", ["neet"], "neet"),
    "jee-main": ("JEE Main", "jee/live-classes-kit", ["jee"], "jee-main"),
    "jee-advanced": ("JEE Advanced", "jee/live-classes-kit", ["jee"], "jee-advanced"),
    "cuet-ug": ("CUET UG", "cuet/live-classes-study-kit", ["cuet"], "cuet"),
}
REGIONAL = r"\b(hindi|bengali|bangla|marathi|gujarati|tamil|telugu|kannada|malayalam|odia|assamese|punjabi|urdu)\b"


def adda(slug, must):
    s = get(f"https://www.adda247.com/{slug}")
    cards = []
    for m in re.finditer(r'<a class="listingCardBoxCard[^"]*" href="(/product-[a-z]+/\d+/[a-z0-9-]+)">(.*?)</a>', s, re.S):
        body = m.group(2)
        t = re.search(r'<h3 class="listingCadTitle" title="([^"]+)"', body)
        img = re.search(r'<img src="(https://st\.adda247\.com/[^"]+)"', body)
        price = re.search(r'listCardMainPrice">₹(?:<!-- -->)?([\d,]+)', body)
        cut = re.search(r'listCardCutPrice">₹(?:<!-- -->)?([\d,]+)', body)
        if not (t and img and price):
            continue
        title = html.unescape(t.group(1))
        low = title.lower()
        if not all(re.search(rf"\b{re.escape(w)}\b", low) for w in must):
            continue
        if re.search(r"free|demo|crash|1 month|foundation", low) and not re.search(r"mahapack|selection box", low):
            continue
        p = int(price.group(1).replace(",", ""))
        if p < 499 or any(int(y) <= 2025 for y in re.findall(r"\b(20\d\d)\b", low)):
            continue
        if re.search(r"lecturer|polytechnic|shikshak|शिक्षक|\btgt\b|\bpgt\b|teacher|engineering|\bje\b|nursing|dsssb|clat|cat\b|gate\b", low) and not re.search(r"\btet\b|ctet", " ".join(must)):
            continue
        score = p + (5000 if re.search(r"mahapack|selection box|maha pack", low) else 0) - (3000 if re.search(REGIONAL, low) and "hinglish" not in low else 0)
        cards.append({"url": "https://www.adda247.com" + m.group(1), "title": title.split(" | ")[0][:110], "full": title, "img": html.unescape(img.group(1)).replace("w-180,h-180", "w-360,h-360"),
                      "price": p, "mrp": int(cut.group(1).replace(",", "")) if cut else None, "score": score})
    return max(cards, key=lambda c: c["score"]) if cards else None


def testbook(slug, label):
    s = get(f"https://testbook.com/{slug}/test-series")
    t = re.search(r"<title>([^<]+)", s)
    if not t:
        return None
    words = [w for w in re.findall(r"[a-z]+", label.lower()) if w not in ("ug", "constable", "class")]
    title = html.unescape(t.group(1))
    ok = words and words[0] in title.lower() and re.search(r"mock|test", title, re.I)
    return {"url": f"https://testbook.com/{slug}/test-series", "title": title} if ok else None


def test_prime():
    s = get("https://www.adda247.com/product-testseries/79075/test-prime")
    img = re.search(r'<meta property="og:image" content="([^"]+)"', s)
    return {"url": "https://www.adda247.com/product-testseries/79075/test-prime", "title": "Adda247 Test Prime – Test Series for All Govt Exams",
            "img": html.unescape(img.group(1)) if img else "", "price": None, "generic": True}


def main():
    out = {}
    for k, (label, aslug, must, tslug) in EXAMS.items():
        a, t = adda(aslug, must), testbook(tslug, label)
        out[k] = {"label": label, "adda": a, "testbook": t}
        print(f"{k:24} adda: {(a['title'][:60] + ' ₹' + str(a['price'])) if a else '-':70} testbook: {'ok' if t else '-'}", flush=True)
        time.sleep(1)
    tp = test_prime()
    for v in out.values():
        if not v["adda"]:
            v["adda"] = tp
    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
