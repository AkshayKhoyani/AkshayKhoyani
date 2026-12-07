"""Build engine/affiliate/books.json: every book we recommend -> real Flipkart product (url, cover, price).

Sources: mock/guides_data.py (BOOKS, EXAM_BOOKS) and exams/data/*.json ("books").
Usage: python3 engine/affiliate/books_catalog.py [--refresh]   (cached; --refresh re-checks all)
"""
import glob
import json
import os
import re
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.dirname(HERE)
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(ENGINE, "mock"))
import flipkart  # noqa: E402
import guides_data as G  # noqa: E402

OUT = os.path.join(HERE, "books.json")


def key(t, a):
    return re.sub(r"[^a-z0-9]+", "-", f"{t} {a}".lower()).strip("-")[:90]


def wanted():
    out = {}
    for _, bl in G.BOOKS:
        for t, a in bl:
            out[key(t, a)] = (t, a)
    for _, (t, a) in G.EXAM_BOOKS.items():
        out[key(t, a)] = (t, a)
    for f in sorted(glob.glob(os.path.join(ENGINE, "exams", "data", "*.json"))):
        for grp in json.load(open(f)).get("books") or []:
            for t, a in grp.get("items", []):
                out[key(t, a)] = (t, a)
    return out


def main():
    cat = json.load(open(OUT)) if os.path.exists(OUT) else {}
    want = wanted()
    rej = {key(t, a) for t, a in json.load(open(os.path.join(HERE, "books_reject.json")))} if os.path.exists(os.path.join(HERE, "books_reject.json")) else set()
    for k, (t, a) in want.items():
        if k in cat and "--refresh" not in sys.argv:
            continue
        if k in rej:  # manually reviewed: Flipkart's match was a different book
            cat[k] = {"title": t, "author": a, "skip": "manual review: Flipkart match was a different book"}
            continue
        # things that are not one buyable book: skip (NCERT sets, newspapers, govt documents, "latest" reports)
        if re.search(r"(?i)ncert .*\(classes|newspaper|the hindu|indian express|yojana|kurukshetra|economic survey|budget|india year ?book|"
                     r"official|notification|syllabus|website|press release|monetary policy|previous year papers? \(official|pib|current affairs \(monthly", f"{t} {a}"):
            cat[k] = {"title": t, "author": a, "skip": "not a single buyable book"}
            continue
        lang = "hindi" if re.search(r"(?i)hindi|[ऀ-ॿ]", t) else "english"
        p = flipkart.best(t, a, lang)
        cat[k] = {"title": t, "author": a} | ({"fk": p["url"], "img": p["img"], "fk_title": p["title"], "price": p["price"], "score": p["score"]} if p else {"skip": "no reliable Flipkart match"})
        print(("OK  " if p else "--  ") + f"{t} | {a}" + (f"  ->  {p['title'][:70]} ₹{p['price']}" if p else ""), flush=True)
        json.dump(cat, open(OUT, "w"), indent=1, ensure_ascii=False)
        time.sleep(1.2)
    json.dump(cat, open(OUT, "w"), indent=1, ensure_ascii=False)
    ok = sum(1 for v in cat.values() if v.get("fk"))
    print(f"\n{ok} matched / {len(cat)} books")


if __name__ == "__main__":
    main()
