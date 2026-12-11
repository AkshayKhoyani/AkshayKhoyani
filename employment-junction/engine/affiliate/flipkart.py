"""Find the real Flipkart product page + cover image for a book (title, author).

Flipkart links are turned into affiliate links on the site by the Cuelinks script (cId on every page),
so we only store the plain product URL. Nothing here guesses: a book is kept only when the product
title matches the book title well (and the author when Flipkart shows it).
"""
import html
import re
import time
import urllib.parse
import urllib.request

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
GENERIC = set("previous year years solved papers paper guide chapterwise chapter wise sectionwise complete success master series vol volume part study".split())
STOP = set("a an the of for and in on to with by & – - general book books edition latest new revised competitive exam exams examination".split())


def get(url):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en-IN,en;q=0.9"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode("utf-8", "ignore")
        except Exception:
            time.sleep(2 + 3 * i)
    return ""


def words(s):
    return [w for w in re.findall(r"[a-z0-9']+", s.lower().replace("’", "'")) if w not in STOP and len(w) > 1]


def search(q):
    s = get("https://www.flipkart.com/search?" + urllib.parse.urlencode({"q": q}))
    out = []
    for m in re.finditer(r'<div data-id="([A-Z0-9]+)"', s):
        card = s[m.start():m.start() + 9000]
        nxt = card.find('<div data-id="', 20)
        card = card[:nxt] if nxt > 0 else card
        a = re.search(r'href="(/[^"]+/p/(itm[0-9a-z]+)\?pid=([A-Z0-9]+))', card)
        img = re.search(r'<img[^>]+alt="([^"]+)"[^>]+src="(https://rukminim[^"]+)"', card)
        if not (a and img):
            continue
        price = re.search(r"₹([\d,]+)", re.sub(r"<[^>]+>", " ", card))
        slug = a.group(1).split("/p/")[0]
        out.append({"pid": a.group(3), "title": html.unescape(img.group(1)), "img": html.unescape(img.group(2)).replace("/612/612/", "/416/416/"),
                    "url": f"https://www.flipkart.com{slug}/p/{a.group(2)}?pid={a.group(3)}", "price": int(price.group(1).replace(",", "")) if price else None,
                    "slug": slug})
    return out


def best(title, author="", lang="english"):
    """Return the best matching product dict (with 'score') or None."""
    tw = set(words(title))
    if not tw:
        return None
    au = [w for w in words(re.sub(r"\(.*?\)", "", author)) if len(w) > 2]
    seen, cands = set(), []
    for q in (f"{title} {re.sub(r'[()]', ' ', author)}".strip(), title):
        for p in search(q + " book"):
            if p["pid"] in seen:
                continue
            seen.add(p["pid"])
            pw = set(words(p["title"] + " " + p["slug"].replace("-", " ")))
            cover = len(tw & pw) / len(tw)
            if cover < .75 or (tw - GENERIC) - pw:  # every distinctive word (exam, subject, proper noun) must be there
                continue
            sc = cover
            if au and any(a in pw for a in au):
                sc += .5
            low = (p["title"] + p["slug"]).lower()
            if re.search(r"combo|set of|\bpack of|\bbundle|book set|\d+\s*books?\b(?! for)|[a-z]\s*\+\s*[a-z]|\bwith\b.*\band\b.*\bbooks?\b", low):
                sc -= 1
            other = "hindi" if lang == "english" else "english"
            if re.search(rf"\b{other}\b", low) and not re.search(rf"\b{lang}\b", low):
                sc -= .4
            if re.search(r"\b(marathi|gujarati|tamil|telugu|kannada|malayalam|bengali|bangla|odia|oriya|urdu|punjabi|assamese)\b", low):
                sc -= .8
            if re.search(r"used|old book|second hand|old edition", low):
                sc -= 1
            tl = title.lower()
            for w in ("objective", "mcq", "notes", "summary", "quick revision", "mock test", "kit", "practice", "workbook", "solutions", "question bank"):
                if w in p["title"].lower()[:45] and w not in tl:
                    sc -= .6; break
            yr = max([int(y) for y in re.findall(r"\b(202[4-8])\b", low)] or [0])
            sc += .05 * (yr - 2023) if yr else 0
            cands.append(dict(p, score=round(sc, 2), cover=cover, au=bool(au and any(a in pw for a in au))))
        if cands and max(c["score"] for c in cands) >= 1.2:
            break
        time.sleep(1.5)
    if not cands:
        return None
    b = max(cands, key=lambda c: c["score"])
    # demand the author when the book has one and Flipkart shows any author-like word; else a very strong title match
    ok = b["score"] >= 1.2 if b["au"] else (b["cover"] == 1 and len(tw) >= 3 and b["score"] >= .9)
    return b if ok else None


if __name__ == "__main__":
    import sys
    print(best(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else ""))
