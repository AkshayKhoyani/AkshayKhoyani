"""Tender spec loading, validation and normalisation (the publishing rules live here).

A spec is one JSON file per tender (see specs/_example.json). load() raises SpecError when a rule
from SEO_PLAYBOOK.md is broken, so nothing that breaks the rules can be published.
"""
import json
import os
import re
from datetime import datetime
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
TAX = json.load(open(os.path.join(HERE, "taxonomy.json")))
ORG_TYPES = [o["name"] for o in TAX["org_types"]]
CATEGORIES = TAX["categories"]
STATES = TAX["states"]
TENDER_TYPES = ["Works", "Goods", "Services", "Consultancy", "EOI", "Auction"]
AREAS = ["Urban", "Rural", ""]
AGGREGATORS = ("tendertiger", "tender247", "tendersinfo", "biddetail", "tendersontime", "bidassist",
               "tenderdetail", "tendersniper", "tenderkart", "globaltenders", "indiamart")
REQUIRED = ["title", "slug", "org_name", "org_type", "category", "state", "tender_id", "deadline", "links",
            "official_source_url", "intro", "sections", "faq", "hindi_summary", "seo"]
MONEY = ["estimated_value", "emd_value", "document_fee"]


class SpecError(ValueError):
    pass


def parse_deadline(raw):
    """'15-12-2026 15:00' | '15/12/2026' | '15 Dec 2026 03:00 PM' | '2026-12-15' -> ('2026-12-15', '15:00'|None)."""
    s = re.sub(r"\s+", " ", str(raw).strip().replace(".", "-").replace("/", "-"))
    s = re.sub(r"(?i)\s*(hrs?|ist)\.?$", "", s)
    date_fmts = ["%d-%m-%Y", "%Y-%m-%d", "%d %b %Y", "%d %B %Y", "%d-%b-%Y"]
    time_fmts = [("%H:%M", True), ("%I:%M %p", True), ("", False)]
    for df in date_fmts:
        for tf, has_t in time_fmts:
            fmt = df + (" " + tf if has_t else "")
            try:
                d = datetime.strptime(s, fmt)
            except ValueError:
                continue
            return d.strftime("%Y-%m-%d"), (d.strftime("%H:%M") if has_t else None)
    raise SpecError(f"unparseable deadline: {raw!r}")


def slugify(title):
    s = title.encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:80].rstrip("-")


def _host_is_aggregator(url):
    host = urlparse(url).netloc.lower()
    return any(a in host for a in AGGREGATORS)


def validate(s):
    if s.get("_example"):
        raise SpecError("example spec: never published")
    for k in REQUIRED:
        if not s.get(k):
            raise SpecError(f"missing required field: {k}")
    if s["org_type"] not in ORG_TYPES:
        raise SpecError(f"org_type must be one of {ORG_TYPES}")
    if s["category"] not in CATEGORIES:
        raise SpecError(f"category must be one of {CATEGORIES}")
    if s["state"] not in STATES:
        raise SpecError(f"state must be one of the taxonomy states, got {s['state']!r}")
    if s.get("tender_type", "") and s["tender_type"] not in TENDER_TYPES:
        raise SpecError(f"tender_type must be one of {TENDER_TYPES}")
    if s.get("area", "") not in AREAS:
        raise SpecError("area must be Urban or Rural")
    urls = [u for _, u in s["links"]] + [s["official_source_url"]]
    for u in urls:
        if not u.startswith(("https://", "http://")):
            raise SpecError(f"bad link: {u!r}")
        if _host_is_aggregator(u):
            raise SpecError(f"aggregator link not allowed: {u}")
    if not (4 <= len(s["faq"]) <= 8):
        raise SpecError("faq needs 4-8 question/answer pairs")
    for k in ("title", "description", "keyword"):
        if not s["seo"].get(k):
            raise SpecError(f"seo.{k} missing")
    if len(s["seo"]["title"]) > 65:
        raise SpecError("seo.title longer than 65 chars")
    if len(s["seo"]["description"]) > 160:
        raise SpecError("seo.description longer than 160 chars")
    for k, v in (s.get("money") or {}).items():
        if k not in MONEY or not (v is None or isinstance(v, int)):
            raise SpecError(f"money.{k} must be int rupees or null")
    if s["slug"] != slugify(s["slug"]):
        raise SpecError("slug must be lowercase ascii words joined by '-'")


# Depth standard (owner decision, 20 Dec 2026): every NEW page is written after reading the whole
# tender document, Employment Junction style. td.py enforces this when it creates a post; updates of
# older pages are not blocked.
DEPTH_MIN_WORDS = 1200
DEPTH_MIN_SECTIONS = 6
DEPTH_MIN_LIST = {"eligibility": 4, "documents_required": 5, "how_to_bid": 5}


def content_words(s):
    parts = [s.get("intro"), s.get("sections"), s.get("eligibility"), s.get("documents_required"),
             s.get("how_to_bid"), s.get("faq")]
    return len(re.findall(r"[A-Za-z0-9\u20b9]+", json.dumps(parts, ensure_ascii=False)))


def check_depth(s):
    """Raise SpecError unless the spec shows the full document was read and the page is long enough."""
    docs = s.get("documents_read") or []
    if not docs or not all(isinstance(d, dict) and d.get("url") and d.get("pages") for d in docs):
        raise SpecError("documents_read missing: list every official document read in full as "
                        "{title, url, pages} (pages = total pages you read)")
    if len(s["sections"]) < DEPTH_MIN_SECTIONS:
        raise SpecError(f"depth: need at least {DEPTH_MIN_SECTIONS} sections from the document, got {len(s['sections'])}")
    for k, n in DEPTH_MIN_LIST.items():
        if len(s.get(k) or []) < n:
            raise SpecError(f"depth: {k} needs at least {n} points taken from the document")
    if len(s["intro"]) < 2:
        raise SpecError("depth: intro needs 2 paragraphs")
    w = content_words(s)
    if w < DEPTH_MIN_WORDS:
        raise SpecError(f"depth: page has {w} words, new pages need at least {DEPTH_MIN_WORDS} "
                        "(read the full document and explain it)")


def normalise(s):
    s = dict(s)
    s["deadline_date"], s["deadline_time"] = parse_deadline(s["deadline"])
    for k in ("publish_date", "prebid_date", "bid_opening_date"):
        if s.get(k):
            d, t = parse_deadline(s[k])
            s[k + "_iso"], s[k + "_time"] = d, t
    s.setdefault("money", {})
    for k in MONEY:
        s["money"].setdefault(k, None)
    return s


def load(path):
    s = json.load(open(path, encoding="utf-8"))
    validate(s)
    return normalise(s)
