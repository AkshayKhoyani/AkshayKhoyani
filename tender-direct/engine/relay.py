"""Fetch PUBLIC GeM / CPPP pages through the India-hosted relay on tenderdirect.in (those portals block
non-Indian servers). Admin auth is injected by the network proxy. Never use it for captcha/login pages.

  python3 relay.py <url> <out-file>      # prints status + content type
"""
import base64
import sys
import urllib.parse

from td import req

HOSTS = ("bidplus.gem.gov.in", "gem.gov.in", "eprocure.gov.in")


def fetch(url):
    host = urllib.parse.urlparse(url).hostname or ""
    if not url.startswith("https://") or host not in HOSTS:
        raise ValueError("relay only serves https GeM / CPPP URLs: " + url)
    r = req("GET", "/tdrelay/v1/fetch?" + urllib.parse.urlencode({"url": url}))
    return r["status"], r["content_type"], base64.b64decode(r["body_b64"])


def gem_bids(page=1, search="", sort="Bid-Start-Date-Latest"):
    """GeM public ongoing bids (10 per page): list of dicts with b_id, b_bid_number, b_category_name,
    ba_official_details_minName / deptName, final_start_date_sort, final_end_date_sort, b_total_quantity.
    Bid document PDF: https://bidplus.gem.gov.in/showbidDocument/<b_id> (fetch() it)."""
    q = urllib.parse.urlencode({"page": page, "search": search, "sort": sort})
    r = req("GET", "/tdrelay/v1/gem-bids?" + q)
    return r["response"]["response"]["docs"]


if __name__ == "__main__":
    st, ct, body = fetch(sys.argv[1])
    open(sys.argv[2], "wb").write(body)
    print(st, ct, len(body))
