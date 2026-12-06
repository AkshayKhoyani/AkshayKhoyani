"""Employment Junction – post-publish verifier.

Checks every page after it goes live and reports ERRORS (wrong / broken data that must be fixed) and
WARNINGS (needs a human look). Rule-based only: no AI service is called.

What is checked for each post:
  1. Live page   – 200, right URL, one H1, <title>, meta description, canonical, not noindex, featured image loads.
  2. Content     – placeholders (null/undefined/NaN/{{ }}/lorem/XXX), empty table cells, too many "see official notification" gaps.
  3. Links       – every link in the article: internal links must open (200); external links must not be 404/410/dead.
  4. Notification– the official notification link opens and is a real PDF (%PDF); our mirror copy too.
  5. Job data    – vacancies: title = overview table = meta = schema; last date: table = meta = schema validThrough;
                   dates in order (posted <= start <= last); expired "Apply Online" pages; JobPosting schema complete.
  6. Source check– numbers on our page (total posts, last date, start date, fees) are searched in the official PDF text.

Usage (from engine/):
  python3 verify/verify.py                 # posts published/changed since the last run (data changes only)
  python3 verify/verify.py --id 5375       # one post (any type)
  python3 verify/verify.py --days 3        # everything published in the last 3 days
  python3 verify/verify.py --all           # full audit of every post
  options: --no-links (skip external link checks), --no-pdf (skip PDF text check), --no-upload (don't send report to WP)
Reports: verify/reports/<time>.json + .md, verify/LATEST.md, and WP admin -> "Verifier" page.
Exit code 1 when any ERROR is found.
"""
import argparse, concurrent.futures as cf, datetime as dt, hashlib, html, json, os, re, subprocess, sys, tempfile
import urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import wp  # noqa: E402

SITE = wp.SITE
TYPES = ["ej_job", "ej_admit_card", "ej_result", "ej_answer_key", "ej_syllabus", "ej_schedule", "posts"]
STATE = os.path.join(HERE, "STATE.json")
ALLOW = json.load(open(os.path.join(HERE, "ALLOW.json"))) if os.path.exists(os.path.join(HERE, "ALLOW.json")) else {}
REPORTS = os.path.join(HERE, "reports")
UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"
TODAY = dt.date.today()
MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}

# ---------------------------------------------------------------- helpers
_cache = {}
_host_dead = {}  # host -> error (connection reset / timeout): don't wait on the same dead host again


def fetch(url, want_body=True, limit=30 * 1024 * 1024, timeout=25):
    """-> (status, final_url, body_bytes or b'', error_text). Cached per run."""
    key = (url, want_body)
    if key in _cache:
        return _cache[key]
    host = re.sub(r"^https?://([^/]+).*", r"\1", url)
    if host in _host_dead:
        return (0, url, b"", _host_dead[host])
    res = (0, url, b"", "")
    for method in (["GET"] if want_body else ["HEAD", "GET"]):
        try:
            r = urllib.request.Request(url, method=method, headers={"User-Agent": UA, "Accept": "*/*", "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8"})
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                body = resp.read(limit) if (want_body or method == "GET") else b""
                res = (resp.status, resp.geturl(), body if want_body else body[:8], "")
            break
        except urllib.error.HTTPError as e:
            res = (e.code, url, b"", f"HTTP {e.code}")
            if method == "HEAD":
                continue  # many govt servers answer HEAD wrongly (404/403/405) – confirm with GET
            break
        except Exception as e:  # DNS, timeout, TLS
            res = (0, url, b"", type(e).__name__ + ": " + str(e)[:120])
            if not url.startswith(SITE):
                _host_dead[host] = res[3]
            break
    _cache[key] = res
    return res


def strip(h):
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style)\b.*?</\1>", " ", h, flags=re.S | re.I))))


def parse_dates(text):
    """All calendar dates found in text (Indian & English formats)."""
    out = []
    t = text.lower()
    for d, m, y in re.findall(r"\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b", t):
        try: out.append(dt.date(int(y), int(m), int(d)))
        except ValueError: pass
    for y, m, d in re.findall(r"\b(20\d\d)-(\d{1,2})-(\d{1,2})\b", t):
        try: out.append(dt.date(int(y), int(m), int(d)))
        except ValueError: pass
    for d, mon, y in re.findall(r"\b(\d{1,2})(?:st|nd|rd|th)?[\s-]+(?:of\s+)?([a-z]{3})[a-z]*\.?,?[\s-]+(20\d\d)\b", t):
        if mon in MONTHS:
            try: out.append(dt.date(int(y), MONTHS[mon], int(d)))
            except ValueError: pass
    for mon, d, y in re.findall(r"\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b", t):
        if mon in MONTHS:
            try: out.append(dt.date(int(y), MONTHS[mon], int(d)))
            except ValueError: pass
    return out


def date_forms(d):
    """Ways a date is written in Indian notifications – used to look for it in the PDF text."""
    mon = d.strftime("%B").lower()
    f = {f"{d.day:02d}.{d.month:02d}.{d.year}", f"{d.day}.{d.month}.{d.year}", f"{d.day:02d}/{d.month:02d}/{d.year}", f"{d.day}/{d.month}/{d.year}",
         f"{d.day:02d}-{d.month:02d}-{d.year}", f"{d.day}-{d.month}-{d.year}", f"{d.year}-{d.month:02d}-{d.day:02d}",
         f"{d.day:02d}.{d.month:02d}.{d.year % 100:02d}", f"{d.day:02d}/{d.month:02d}/{d.year % 100:02d}", f"{d.day:02d}-{d.month:02d}-{d.year % 100:02d}"}
    for dd in (str(d.day), f"{d.day:02d}"):
        for suf in ("", "st", "nd", "rd", "th"):
            f |= {f"{dd}{suf} {mon} {d.year}", f"{dd}{suf} {mon[:3]} {d.year}", f"{dd}{suf} {mon}, {d.year}", f"{dd}{suf}-{mon[:3]}-{d.year}",
                  f"{dd}{suf} {mon[:3]}. {d.year}", f"{dd}{suf} {mon[:3]}, {d.year}"}
        f |= {f"{mon} {dd}, {d.year}", f"{mon[:3]} {dd}, {d.year}", f"{mon} {dd} {d.year}"}
    return f


def norm_space(s):
    return re.sub(r"\s+", " ", s.lower())


def table_rows(h):
    rows = []
    for tr in re.findall(r"<tr\b.*?</tr>", h, re.S | re.I):
        cells = [strip(c).strip() for c in re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
        if cells:
            rows.append(cells)
    return rows


def row_value(rows, *keys, num=False):
    for k in keys:  # keys in priority order
        for r in rows:
            if len(r) >= 2 and re.search(k, r[0], re.I) and (not num or re.match(r"\s*\d", r[1])):
                return r[1]
    return ""


def first_int(s):
    m = re.search(r"\d[\d,]*", s or "")
    return int(m.group(0).replace(",", "")) if m else None


def fingerprint(p):
    c = re.sub(r"<!-- ej-([\w-]+) -->.*?<!-- /ej-\1 -->", "", p["content"]["raw"], flags=re.S)
    m = {k: v for k, v in (p.get("meta") or {}).items() if k.startswith("ej_")}
    return hashlib.sha1((p["title"]["raw"] + json.dumps(m, sort_keys=True) + c).encode()).hexdigest()[:16]


_pdf_text = {}


def pdf_text(url):
    if url in _pdf_text:
        return _pdf_text[url]
    st, _, body, err = fetch(url)
    txt = None
    if st == 200 and body.lstrip()[:5] == b"%PDF-":
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(body); f.flush()
            try:
                txt = subprocess.run(["pdftotext", "-layout", f.name, "-"], capture_output=True, timeout=90).stdout.decode("utf8", "ignore")
            except Exception:
                txt = ""
    _pdf_text[url] = txt
    return txt


# ---------------------------------------------------------------- checks
class R:
    def __init__(self, p, ptype):
        self.id, self.type, self.link = p["id"], ptype, p["link"]
        self.title = p["title"]["raw"]
        self.errors, self.warns, self.ok = [], [], []
        self.meta_fix, self.rm_title, self.fixed = {}, None, []

    def E(self, m): self.errors.append(m)
    def W(self, m): self.warns.append(m)
    def O(self, m): self.ok.append(m)

    def dict(self):
        return {"id": self.id, "type": self.type, "title": self.title, "link": self.link,
                "status": "error" if self.errors else "warn" if self.warns else "ok",
                "errors": self.errors, "warnings": self.warns, "passed": self.ok, "auto_fixed": self.fixed}


PLACEHOLDER = re.compile(r"\b(undefined|NaN|null|lorem ipsum|TODO|FIXME|(?<![/\w])XXX+(?![\w(/])|xx/xx|dd/mm/yyyy)\b|\{\{|\}\}|\[\s*(date|link|url|number)\s*\]", re.I)


def check_post(p, ptype, opt):
    r = R(p, ptype)
    meta = p.get("meta") or {}
    raw = p["content"]["raw"]

    # 1. live page
    st, final, body, err = fetch(p["link"] + ("&" if "?" in p["link"] else "?") + "ejv=" + TODAY.strftime("%Y%m%d"))
    if st != 200:
        r.E(f"Live page did not open: {st or err}")
        return r
    page = body.decode("utf8", "ignore")
    if final.split("?")[0].rstrip("/") != p["link"].rstrip("/"):
        r.E(f"Page redirects to another URL: {final.split('?')[0]}")
    h1 = re.findall(r"<h1\b", page, re.I)
    (r.O if len(h1) == 1 else r.E)(f"H1 count = {len(h1)}")
    if not re.search(r"<title>\s*\S", page): r.E("Missing <title>")
    if not re.search(r'<meta[^>]+name="description"[^>]+content="[^"]{50,}', page): r.W("Meta description missing or under 50 characters")
    can = re.search(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"', page)
    if not can: r.E("No canonical tag")
    elif can.group(1).rstrip("/") != p["link"].rstrip("/"): r.E(f"Canonical points elsewhere: {can.group(1)}")
    if re.search(r'<meta[^>]+name="robots"[^>]+noindex', page, re.I): r.E("Page is NOINDEX")
    og = re.search(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', page)
    if not p.get("featured_media"): r.E("No featured image")
    if og:
        s2 = fetch(og.group(1), want_body=False)[0]
        (r.O if s2 == 200 else r.E)(f"Featured/OG image {'loads' if s2 == 200 else 'broken (' + str(s2) + ')'}")
    else:
        r.W("No og:image (bad for WhatsApp/Facebook preview)")

    # 2. content placeholders / gaps
    text = strip(raw)
    for m in set(x.group(0) for x in PLACEHOLDER.finditer(text)):
        r.E(f"Placeholder text in article: '{m}'")
    rows = table_rows(raw)
    empty = [r_[0] for r_ in rows if len(r_) >= 2 and r_[0] and not any(c.strip(" -–—") for c in r_[1:])]
    if empty: r.W("Empty table cells for: " + ", ".join(empty[:6]))
    gaps = len(re.findall(r"(see|check|refer|as per|given in)( the)? (detailed |official )?(notification|advertisement)", text, re.I))
    if gaps > 3: r.W(f"{gaps} 'see official notification' gaps – fill fee/age/vacancy if the notice is out")
    if len(text) < 1500: r.W(f"Thin content: only {len(text)} characters")

    # 3. links
    links = []
    for href, inner in re.findall(r'<a\b[^>]*href="([^"#][^"]*)"[^>]*>(.*?)</a>', raw, re.S | re.I):
        href = html.unescape(href)
        if href.startswith(("mailto:", "tel:", "javascript:", "whatsapp:")) or re.search(r"wa\.me|t\.me/share|facebook\.com/sharer|instagram\.com|twitter\.com/intent", href):
            continue
        if href.startswith("/"): href = SITE + href
        links.append((href, strip(inner).strip()[:60]))
    seen = {}
    for href, txt in links: seen.setdefault(href, txt)
    internal = [h for h in seen if h.startswith(SITE)]
    external = [h for h in seen if not h.startswith(SITE)]
    todo = internal + ([] if opt.no_links else external)
    with cf.ThreadPoolExecutor(12) as ex:
        res = dict(zip(todo, ex.map(lambda u: fetch(u, want_body=False, timeout=12), todo)))
    bad_int = [f"{h} ({res[h][0] or res[h][3]})" for h in internal if res[h][0] != 200]
    for b in bad_int: r.E("Broken internal link: " + b)
    if not bad_int and internal: r.O(f"{len(internal)} internal links OK")
    if not opt.no_links:
        def root_ok(h):  # a govt site that answers 404 even on its home page is blocking our (foreign) checker, not dead
            root = re.sub(r"^(https?://[^/]+).*", r"\1/", h)
            return fetch(root, want_body=False, timeout=12)[0] == 200
        dead = [h for h in external if (res[h][0] in (404, 410) and root_ok(h)) or (res[h][0] == 0 and re.search(r"Name or service|getaddrinfo|resolve", res[h][3]))]
        blocked = [h for h in external if h not in dead and res[h][0] != 200]
        for h in dead: r.E(f"Dead official/external link: {h} ('{seen[h]}') -> {res[h][0] or res[h][3]}")
        if blocked:
            r.W(f"{len(blocked)} official link(s) did not answer the checker (govt sites often block foreign servers – open once in a browser): " + ", ".join(sorted({re.sub(r'^https?://([^/]+).*', r'\1', h) for h in blocked})))
        if external and not dead: r.O(f"{len(external) - len(blocked)}/{len(external)} external links open")

    # 4. notification PDF
    nurl = meta.get("ej_notification_url") or next((h for h, t in seen.items() if re.search(r"notif|advt|advertisement", t, re.I)), "")
    mirror = next((h for h in seen if h.startswith(SITE + "/wp-content/uploads/") and h.lower().endswith(".pdf")), "")
    pdf_src = ""
    if nurl:
        st_n, _, b_n, e_n = fetch(nurl)
        if st_n == 200 and b_n.lstrip()[:5] == b"%PDF-":
            r.O("Official notification link is a real PDF"); pdf_src = nurl
        elif st_n == 200 and str(r.id) in ALLOW.get("html_notice", {}):
            r.O("Notice is an official web page (board publishes no PDF)")
        elif st_n == 200:
            (r.W if (mirror or ptype != "ej_job") else r.E)("Notification link opens a web page, not the PDF itself" + (" (our mirror PDF exists)" if mirror else ""))
        elif st_n in (404, 410) and fetch(re.sub(r"^(https?://[^/]+).*", r"\1/", nurl), want_body=False)[0] == 200:
            r.E(f"Notification link is dead ({st_n}): {nurl}")
        else:
            r.W(f"Notification link not reachable from checker: {st_n or e_n}")
    elif ptype in ("ej_job",):
        r.E("No official notification link")
    if mirror:
        st_m, _, b_m, _ = fetch(mirror)
        if st_m == 200 and b_m.lstrip()[:5] == b"%PDF-":
            r.O("Mirror notification PDF OK"); pdf_src = pdf_src or mirror
        else:
            r.E(f"Mirror PDF broken: {mirror} ({st_m})")

    # 5. structured data
    lds = []
    for m in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', page, re.S):
        try:
            d = json.loads(m)
        except Exception as ex:
            r.E(f"Broken JSON-LD schema: {ex}"); continue
        for x in (d.get("@graph", [d]) if isinstance(d, dict) else d):
            if isinstance(x, dict): lds.append(x)
    jp = next((x for x in lds if x.get("@type") == "JobPosting"), None)

    # 6. job data consistency
    if ptype == "ej_job":
        if not jp:
            r.E("JobPosting schema missing (Google Jobs won't show this page)")
        else:
            not_out = re.search(r"not (yet )?(announced|released|notified)|to be (announced|notified|launched)|will be announced|announced shortly", text, re.I)
            for k in ("title", "description", "datePosted", "validThrough", "hiringOrganization", "jobLocation"):
                if not jp.get(k): (r.W if k == "validThrough" and not_out else r.E)(f"JobPosting.{k} missing" + (" (dates not announced yet – add when out)" if k == "validThrough" and not_out else ""))
            if not (jp.get("hiringOrganization") or {}).get("name"): r.E("JobPosting.hiringOrganization.name missing")
        v_meta = meta.get("ej_vacancies")
        v_title = first_int((re.search(r"(?<![\w-])(?<!class )(?<!group )(?<!grade )(?<!level )(?<!tier )(?<!type )(?<!phase )(?<!cat )(\d[\d,]*)\s*(?:\+\s*)?(?:(?:class|group|grade|level|tier)[\s-]*[\w]+\s+)?(?:posts?|vacanc|seats?|pad)", r.title, re.I) or [None, ""])[0] or "")
        v_tab = first_int(row_value(rows, r"^total\s*(no\.? of )?(posts?|vacanc|seats?)", r"^(no\.? of |number of )?(posts?|vacanc|seats?)", num=True))
        v_ld = first_int(str((jp or {}).get("totalJobOpenings", "")))
        vals = {k: v for k, v in {"title": v_title, "table": v_tab, "meta": v_meta, "schema": v_ld}.items() if v}
        if len(set(vals.values())) > 1:
            r.E(f"Vacancy count mismatch: {vals}")
            if v_title and v_tab and v_title == v_tab and v_meta != v_title:  # title + table agree -> meta/schema are wrong
                r.meta_fix["ej_vacancies"] = v_title
        elif vals: r.O(f"Vacancies consistent: {list(vals.values())[0]}")
        else: r.W("Total vacancies not found in title/table/meta")

        def d(s):
            try: return dt.date.fromisoformat(str(s)[:10])
            except Exception: return None
        posted, start, last, vt = d(meta.get("ej_date_posted")), d(meta.get("ej_start_date")), d(meta.get("ej_last_date")), d(meta.get("ej_valid_through"))
        ld_vt, ld_dp = d((jp or {}).get("validThrough")), d((jp or {}).get("datePosted"))
        main_rows = [r_ for r_ in rows if len(r_) >= 2 and not re.search(r"fee|payment|challan|hard ?copy|print|correction|edit|admit|exam|result|interview|certificate|cut-?off|age", r_[0], re.I)]
        tab_last = parse_dates(row_value(main_rows, r"^last date$", r"last date.{0,25}(apply|online|application|registration|submission)", r"last date|closing date|apply (till|by)|end date"))
        tab_all = [x for r_ in main_rows if re.search(r"last|clos|apply|application|form|registration|submission|end", r_[0], re.I) for x in parse_dates(" ".join(r_[1:]))]
        tab_start = parse_dates(row_value(rows, r"start date|starting date|opening date|apply from|begin"))
        if not last:
            (r.W if re.search(r"not (yet )?(announced|released|notified)|to be (announced|notified)", text, re.I) else r.E)("Meta last date missing")
        if last and vt and last != vt:
            r.E(f"Meta last_date {last} ≠ valid_through {vt}"); r.meta_fix["ej_valid_through"] = str(last)
        if last and ld_vt and ld_vt != last: r.E(f"Schema validThrough {ld_vt} ≠ last date {last}")
        if last and tab_last and last not in tab_last:
            if last in tab_all: r.W(f"Table 'Last Date' row shows {tab_last[-1]}, meta last date {last} is a later stage – OK if two-stage application")
            else: r.E(f"Overview table Last Date {tab_last[-1]} ≠ meta last date {last} (date extended? update all)")
        if start and tab_start and start not in tab_start: r.W(f"Overview table Start Date {tab_start[0]} ≠ meta start date {start}")
        if posted and ld_dp and posted != ld_dp: r.W(f"Schema datePosted {ld_dp} ≠ meta {posted}")
        if posted and posted > TODAY: r.E(f"Date posted {posted} is in the future")
        if posted and start and last and not (posted <= last and start <= last): r.E(f"Dates out of order: posted {posted}, start {start}, last {last}")
        tl = re.search(r"last date[^0-9]{0,12}(\d{1,2}(?:st|nd|rd|th)?[\s-]+[a-z]+(?:\s+20\d\d)?)", r.title + " " + (meta.get("ej_seo_title") or ""), re.I)
        if tl and last:
            m_ = re.match(r"(\d{1,2})\D+([a-z]{3})", tl.group(1).lower())
            if m_ and MONTHS.get(m_.group(2)) and (int(m_.group(1)), MONTHS[m_.group(2)]) != (last.day, last.month):
                r.E(f"Title/SEO title says last date '{tl.group(1)}' but last date is {last:%d %b %Y}")
                if not re.search(re.escape(tl.group(1)), r.title, re.I):  # only in the SEO title -> safe to fix
                    st_ = re.sub(re.escape(tl.group(1)), f"{last.day} {last:%b}", meta.get("ej_seo_title") or "", flags=re.I)
                    r.meta_fix["ej_seo_title"] = r.rm_title = st_
        for t_ in (meta.get("ej_seo_title") or "", meta.get("ej_seo_desc") or ""):
            for m_ in re.finditer(r"(?:apply by|last date|till|ends?)\s+(\d{1,2})\s+([a-z]{3})", t_, re.I):
                if last and MONTHS.get(m_.group(2).lower()) and (int(m_.group(1)), MONTHS[m_.group(2).lower()]) != (last.day, last.month):
                    multi = len(re.findall(r"\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)", t_, re.I)) > 1
                    (r.W if multi else r.E)(f"SEO text says '{m_.group(0)}' but last date is {last:%d %b %Y}" + (" (several dates – check which applies)" if multi else ""))
                    if len(re.findall(r"\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)", t_, re.I)) > 1:
                        continue  # several dates (post-wise / stage-wise): needs analysis, no auto-fix
                    fixed_t = t_.replace(m_.group(0), re.sub(r"\d{1,2}\s+[a-z]{3}", f"{last.day} {last:%b}", m_.group(0), flags=re.I))
                    key = "ej_seo_title" if t_ == meta.get("ej_seo_title") else "ej_seo_desc"
                    r.meta_fix[key] = fixed_t
                    if key == "ej_seo_title": r.rm_title = fixed_t
        if last and last < TODAY:
            if not re.search(r"closed|expired|over|ended|बंद", r.title, re.I):
                r.W(f"Last date {last} has passed – mark the page 'Closed' or add the next stage (admit card/result)")
        if last and last >= TODAY and r.errors == []:
            r.O(f"Open till {last}")

        # 7. official source cross-check
        if pdf_src and not opt.no_pdf:
            txt = pdf_text(pdf_src)
            if txt is None:
                r.W("Could not read the notification PDF")
            elif len(txt.strip()) < 300:
                r.W("Notification PDF is a scanned image – numbers can't be auto-checked, verify by eye")
            else:
                low, flat = norm_space(txt), re.sub(r"[\s,]", "", txt)
                found, miss = [], []
                if v_meta:
                    (found if str(v_meta) in flat or f"{v_meta:,}" in txt else miss).append(f"total posts {v_meta}")
                for lbl, dd_ in (("last date", last), ("start date", start)):
                    if dd_:
                        (found if any(f in low for f in date_forms(dd_)) else miss).append(f"{lbl} {dd_:%d.%m.%Y}")
                for amt in sorted(set(re.findall(r"(?:₹|rs\.?|inr)\s*(\d[\d,]*)", row_value(rows, r"fee"), re.I)))[:4]:
                    a = amt.replace(",", "")
                    if a != "0":
                        (found if re.search(rf"(?<!\d){a}(?!\d)", flat.replace("/-", "")) else miss).append(f"fee ₹{a}")
                if found: r.O("Matches official PDF: " + ", ".join(found))
                if miss: r.W("Not found in official PDF (check – may be a corrigendum/later notice): " + ", ".join(miss))
    else:
        if jp: r.W("JobPosting schema on a non-job page")
    ok = [a["check"] for a in ALLOW.get("pdf_ok", []) if str(a.get("id")) == str(r.id)]
    r.warns = [w for w in r.warns if not any(c in w or w in c for c in ok)]
    return r


# ---------------------------------------------------------------- runner
def load_posts(opt):
    q = "context=edit&_fields=id,link,title,content,meta,featured_media,date_gmt,modified_gmt,status&status=publish"
    out = []
    if opt.id:
        for t in TYPES:
            try:
                p = wp.req("GET", f"/wp/v2/{t}/{opt.id}?{q}")
            except SystemExit:
                continue
            if isinstance(p, dict) and p.get("id"):
                return [(t, p)]
        sys.exit(f"post {opt.id} not found")
    after = ""
    if opt.days:
        after = "&after=" + (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - dt.timedelta(days=opt.days)).strftime("%Y-%m-%dT%H:%M:%S")
    elif not opt.all:
        after = "&modified_after=" + (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - dt.timedelta(days=3)).strftime("%Y-%m-%dT%H:%M:%S")
    for t in TYPES:
        page = 1
        while True:
            try:
                batch = wp.req("GET", f"/wp/v2/{t}?per_page=50&page={page}&orderby=date&order=desc{after}&{q}")
            except SystemExit:
                break
            if not batch:
                break
            out += [(t, p) for p in batch]
            if len(batch) < 50:
                break
            page += 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--id", type=int)
    ap.add_argument("--days", type=float)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--types", help="comma list, e.g. ej_job,ej_result")
    ap.add_argument("--no-links", action="store_true")
    ap.add_argument("--no-pdf", action="store_true")
    ap.add_argument("--no-upload", action="store_true")
    ap.add_argument("--force", action="store_true", help="re-check even if the data did not change")
    ap.add_argument("--fix", action="store_true", help="auto-fix safe mechanical errors (schema date, SEO date, meta vacancies) and re-check")
    opt = ap.parse_args()
    state = json.load(open(STATE)) if os.path.exists(STATE) else {}
    posts = load_posts(opt)
    if opt.types:
        posts = [x for x in posts if x[0] in opt.types.split(",")]
    if not (opt.id or opt.all or opt.days or opt.force):  # default: only posts whose data changed since last pass
        posts = [x for x in posts if state.get(str(x[1]["id"]), {}).get("fp") != fingerprint(x[1])]
    print(f"Verifying {len(posts)} posts…", flush=True)
    results = []
    def run_one(tp):
        res = check_post(tp[1], tp[0], opt)
        if opt.fix and (res.meta_fix or res.rm_title):
            wp.req("POST", f"/wp/v2/{tp[0]}/{tp[1]['id']}", {"meta": res.meta_fix})
            if res.rm_title:
                wp.req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": tp[1]["id"], "meta": {"rank_math_title": res.rm_title}})
            done = [f"{k} -> {v}" for k, v in res.meta_fix.items()]
            p2 = wp.req("GET", f"/wp/v2/{tp[0]}/{tp[1]['id']}?context=edit&_fields=id,link,title,content,meta,featured_media,date_gmt,modified_gmt,status")
            _cache.clear()
            res = check_post(p2, tp[0], opt)
            res.fixed = done
            tp[1].update(p2)
        return res
    with cf.ThreadPoolExecutor(8) as ex:
        for res in ex.map(run_one, posts):
            d = res.dict()
            results.append(d)
            print(f"[{d['status'].upper():5}] {d['type']:13} {d['id']} {d['title'][:70]}" + "".join(f"\n        🔧 fixed {m}" for m in d["auto_fixed"]) + "".join(f"\n        ✗ {m}" for m in d["errors"]) +
                  "".join(f"\n        ! {m}" for m in d["warnings"]), flush=True)
    fp = {str(p["id"]): fingerprint(p) for _, p in posts}
    for d in results:
        state[str(d["id"])] = {"fp": fp[str(d["id"])], "status": d["status"], "t": dt.datetime.now(dt.timezone.utc).replace(tzinfo=None).strftime("%Y-%m-%d %H:%M")}
    json.dump(state, open(STATE, "w"), indent=0)

    order = {"error": 0, "warn": 1, "ok": 2}
    results.sort(key=lambda d: (order[d["status"]], d["type"], -d["id"]))
    summ = {"time_utc": dt.datetime.now(dt.timezone.utc).replace(tzinfo=None).strftime("%Y-%m-%d %H:%M"), "checked": len(results),
            "errors": sum(d["status"] == "error" for d in results), "warnings": sum(d["status"] == "warn" for d in results),
            "ok": sum(d["status"] == "ok" for d in results), "auto_fixed": sum(bool(d["auto_fixed"]) for d in results)}
    os.makedirs(REPORTS, exist_ok=True)
    stamp = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None).strftime("%Y-%m-%d_%H%M")
    json.dump({"summary": summ, "results": results}, open(os.path.join(REPORTS, stamp + ".json"), "w"), indent=1, ensure_ascii=False)
    md = [f"# Verifier report – {summ['time_utc']} UTC", "",
          f"Checked **{summ['checked']}** · ❌ errors **{summ['errors']}** · ⚠️ warnings **{summ['warnings']}** · ✅ ok **{summ['ok']}**", ""]
    for d in results:
        if d["status"] == "ok":
            continue
        md.append(f"## {'❌' if d['status'] == 'error' else '⚠️'} [{d['title']}]({d['link']}) – `{d['type']}` id {d['id']}")
        md += [f"- 🔧 auto-fixed: {m}" for m in d["auto_fixed"]] + [f"- ❌ {m}" for m in d["errors"]] + [f"- ⚠️ {m}" for m in d["warnings"]] + [""]
    open(os.path.join(REPORTS, stamp + ".md"), "w").write("\n".join(md))
    open(os.path.join(HERE, "LATEST.md"), "w").write("\n".join(md))
    if not opt.no_upload and results:
        try:
            wp.req("POST", "/ej/v1/verify/report", {"summary": summ, "results": [
                {**{k: d[k] for k in ("id", "type", "title", "link", "status", "errors")}, "warnings": [f"auto-fixed: {m}" for m in d["auto_fixed"]] + d["warnings"]} for d in results]})
        except SystemExit as e:
            print("report upload failed:", e)
    print(json.dumps(summ))
    sys.exit(1 if summ["errors"] else 0)


if __name__ == "__main__":
    main()
