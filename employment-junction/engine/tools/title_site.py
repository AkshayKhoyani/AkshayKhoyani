"""One-time (6 Dec 2026): add the official website to the title of every existing job / admit card / result /
answer key / syllabus / exam-date page, e.g. '… Posts (sssc.uk.gov.in)'. New pages get it from wp.py.
Usage: python3 tools/title_site.py [--apply]"""
import html, json, os, re, sys
from urllib.parse import urlparse
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import wp

TYPES = ["ej_job", "ej_admit_card", "ej_result", "ej_answer_key", "ej_syllabus", "ej_schedule"]
BAD = re.compile(r"employmentjunction|wa\.me|t\.me|facebook|instagram|twitter|x\.com|youtube|google|whatsapp|cdn\.s3waas|amazon|flipkart|cuelinks|linkredirect")


def host_of(u):
    h = urlparse(u if "://" in u else "https://" + u).netloc.lower().split(":")[0]
    return re.sub(r"^www\.", "", h)


def official(p):
    c = p["content"]["raw"]
    for href, txt in re.findall(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', c, re.S):
        t = re.sub(r"<[^>]+>", "", txt)
        if re.search(r"official\s+(web)?site", t, re.I) and not BAD.search(href):
            return host_of(html.unescape(href))
    # table row "Official Website | domain / Click Here"
    m = re.search(r"<td[^>]*>\s*(?:<strong>)?Official Website[^<]*(?:</strong>)?\s*</td>\s*<td[^>]*>(.*?)</td>", c, re.S | re.I)
    if m:
        a = re.search(r'href="([^"]+)"', m.group(1))
        v = a.group(1) if a else re.sub(r"<[^>]+>", "", m.group(1)).strip().split()[0] if re.sub(r"<[^>]+>", "", m.group(1)).strip() else ""
        if v and "." in v and not BAD.search(v):
            return host_of(v)
    from collections import Counter  # most-linked external official domain on the page
    hs = Counter(host_of(html.unescape(h)) for h in re.findall(r'<a\b[^>]*href="(https?://[^"]+)"', c) if not BAD.search(h))
    if hs:
        return hs.most_common(1)[0][0]
    for k in ("ej_apply_url", "ej_notification_url"):
        v = (p.get("meta") or {}).get(k) or ""
        if v and not BAD.search(v):
            return host_of(v)
    return ""


def main():
    apply = "--apply" in sys.argv
    n = miss = 0
    for t in TYPES:
        page = 1
        while True:
            try:
                b = wp.req("GET", f"/wp/v2/{t}?per_page=100&page={page}&context=edit&status=publish&_fields=id,title,content,meta")
            except SystemExit:
                break
            if not b:
                break
            for p in b:
                title = p["title"]["raw"]
                h = official(p)
                new = wp.title_with_site(title, h)
                if not h:
                    miss += 1; print("NO SITE", t, p["id"], title[:80])
                elif new != title:
                    n += 1
                    if apply:
                        wp.req("POST", f"/wp/v2/{t}/{p['id']}", {"title": new})
                    if n <= 12 or apply:
                        print(t, p["id"], "->", new[-60:])
            if len(b) < 100:
                break
            page += 1
    print("changed" if apply else "would change", n, "| no official site found:", miss)


if __name__ == "__main__":
    main()
