"""Fetch India job openings from a company's own career site (its applicant-tracking system).

Every opening links back to the company's official career page – we never take jobs from other job portals.
Supported systems (public, no login): workday, oracle, greenhouse, lever, smartrecruiters, ashby.

    fetch(company) -> list of {"title", "location", "posted", "url", "dept"}

company = {"ats": "workday", "host": "nvidia.wd5.myworkdayjobs.com", "tenant": "nvidia", "site": "NVIDIAExternalCareerSite"}
          {"ats": "oracle", "host": "jpmc.fa.oraclecloud.com", "site": "CX_1001"}
          {"ats": "greenhouse", "board": "razorpaysoftwareprivatelimited"}
          {"ats": "lever", "board": "cred"}
          {"ats": "smartrecruiters", "board": "Bosch"}
          {"ats": "ashby", "board": "..."}

CLI test: python3 engine/private/ats.py '<company json>'
"""
import datetime as dt
import json
import re
import subprocess
import sys

MAX = 300  # openings per company is plenty for one page
CITIES = ("india", "bengaluru", "bangalore", "mumbai", "pune", "hyderabad", "chennai", "delhi", "gurgaon", "gurugram", "noida",
          "kolkata", "ahmedabad", "jaipur", "lucknow", "indore", "chandigarh", "kochi", "cochin", "coimbatore", "vadodara", "surat",
          "nagpur", "bhubaneswar", "thiruvananthapuram", "trivandrum", "mysore", "mysuru", "visakhapatnam", "vizag", "goa", "patna",
          "bhopal", "ranchi", "guwahati", "dehradun", "mohali", "nashik", "aurangabad", "rajkot", "ludhiana", "kanpur", "raipur",
          "navi mumbai", "thane", "faridabad", "ghaziabad", "greater noida", "manesar", "sriperumbudur", "hosur", "madurai", "vijayawada",
          "mangalore", "mangaluru", "hubli", "belgaum", "jamshedpur", "udaipur", "jodhpur", "varanasi", "agra", "meerut", "amritsar",
          "jammu", "srinagar", "shimla", "pondicherry", "puducherry", "tirupati", "warangal", "kolhapur", "solapur", "silvassa", "daman",
          "baddi", "haridwar", "pantnagar", "bhiwadi", "neemrana", "sanand", "dahej", "jamnagar", "bharuch", "ankleshwar", "vapi")


def india(loc):
    l = (loc or "").lower()
    return any(re.search(r"\b" + c + r"\b", l) for c in CITIES)


def curl(url, body=None, timeout=40):
    cmd = ["curl", "-s", "-L", "--max-time", str(timeout), "-H", "User-Agent: Mozilla/5.0 (compatible; EJ-Jobs/1.0)",
           "-H", "Accept: application/json", url]
    if body is not None:
        cmd += ["-H", "Content-Type: application/json", "--data-binary", json.dumps(body)]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except Exception:
        return None


def ago(s):
    """Workday 'Posted 3 Days Ago' / 'Posted Today' / 'Posted 30+ Days Ago' -> date."""
    s = (s or "").lower()
    today = dt.date.today()
    if "today" in s:
        return today.isoformat()
    if "yesterday" in s:
        return (today - dt.timedelta(days=1)).isoformat()
    m = re.search(r"(\d+)\+?\s*day", s)
    return (today - dt.timedelta(days=int(m.group(1)))).isoformat() if m else ""


# ---------- Workday ----------
def workday(c):
    base = f"https://{c['host']}/wday/cxs/{c['tenant']}/{c['site']}/jobs"
    first = curl(base, {"limit": 20, "offset": 0, "searchText": "", "appliedFacets": {}})
    if not first:
        return []
    facets = {}

    def walk(node, param=None):  # facets can be nested (locationMainGroup -> Locations -> values)
        param = node.get("facetParameter") or param
        for v in node.get("values") or []:
            if v.get("values"):
                walk(v, param)
            elif param and v.get("id"):
                d = (v.get("descriptor") or "").strip()
                if d.lower() == "india" and "country" in param.lower():
                    facets.setdefault("_country", (param, []))[1].append(v["id"])
                elif india(d) and ("loc" in param.lower() or "city" in param.lower()):
                    facets.setdefault(param, []).append(v["id"])
    for f in first.get("facets") or []:
        walk(f)
    if "_country" in facets:
        param, ids = facets.pop("_country")
        facets = {param: ids}
    elif facets:  # several location facets list the same cities -> one is enough (AND-ing them can return nothing)
        k = next(iter(facets))
        facets = {k: facets[k]}
    search = "" if facets else "India"
    out, off = [], 0
    while off < MAX:
        d = curl(base, {"limit": 20, "offset": off, "searchText": search, "appliedFacets": facets})
        if not d or not d.get("jobPostings"):
            break
        for j in d["jobPostings"]:
            loc = j.get("locationsText") or ""
            path = j.get("externalPath") or ""
            if not facets and not (india(loc) or india(path)):
                continue
            if re.match(r"\d+ Locations", loc) and path:
                loc = path.split("/")[2].replace("-", " ") if len(path.split("/")) > 2 else loc
            out.append({"title": j.get("title", "").strip(), "location": loc, "posted": ago(j.get("postedOn")),
                        "url": f"https://{c['host']}/en-US/{c['site']}{path}", "dept": ""})
        off += 20
        if off >= (d.get("total") or first.get("total") or 0):
            break
    return out


# ---------- Oracle Recruiting Cloud ----------
def oracle(c):
    api = f"https://{c['host']}/hcmRestApi/resources/latest/recruitingCEJobRequisitions?onlyData=true"
    f0 = curl(f"{api}&expand=requisitionList,locationsFacet&finder=findReqs;siteNumber={c['site']},limit=1,facetsList=LOCATIONS")
    locs = ((f0 or {}).get("items") or [{}])[0].get("locationsFacet") or []
    lid = next((str(x["Id"]) for x in locs if (x.get("Name") or "").strip().lower() == "india"), None)
    where = f"locationId={lid}" if lid else "keyword=India"
    out, off = [], 0
    while off < 1000 and len(out) < MAX:
        q = (f"{api}&expand=requisitionList"
             f"&finder=findReqs;siteNumber={c['site']},limit=100,offset={off},{where},sortBy=POSTING_DATES_DESC")
        d = curl(q)
        reqs = ((d or {}).get("items") or [{}])[0].get("requisitionList") or []
        if not reqs:
            break
        for j in reqs:
            loc = j.get("PrimaryLocation") or ""
            if not india(loc + " " + (j.get("PrimaryLocationCountry") or "")):
                continue
            out.append({"title": (j.get("Title") or "").strip(), "location": loc, "posted": (j.get("PostedDate") or "")[:10],
                        "url": f"https://{c['host']}/hcmUI/CandidateExperience/en/sites/{c['site']}/job/{j.get('Id')}",
                        "dept": j.get("JobFamily") or ""})
        off += 100
    return out


# ---------- Greenhouse ----------
def greenhouse(c):
    d = curl(f"https://boards-api.greenhouse.io/v1/boards/{c['board']}/jobs") or {}
    return [{"title": j["title"].strip(), "location": (j.get("location") or {}).get("name", ""), "posted": (j.get("updated_at") or "")[:10],
             "url": j.get("absolute_url", ""), "dept": ""}
            for j in d.get("jobs", []) if india((j.get("location") or {}).get("name", ""))]


# ---------- Lever ----------
def lever(c):
    d = curl(f"https://api.lever.co/v0/postings/{c['board']}?mode=json") or []
    out = []
    for j in d if isinstance(d, list) else []:
        cat = j.get("categories") or {}
        loc = cat.get("location") or ", ".join(cat.get("allLocations") or [])
        if india(loc) or (j.get("country") or "").upper() == "IN":
            ts = j.get("createdAt")
            out.append({"title": j.get("text", "").strip(), "location": loc,
                        "posted": dt.datetime.fromtimestamp(ts / 1000, dt.timezone.utc).date().isoformat() if ts else "",
                        "url": j.get("hostedUrl", ""), "dept": cat.get("team") or cat.get("department") or ""})
    return out


# ---------- SmartRecruiters ----------
def smartrecruiters(c):
    out, off = [], 0
    while off < MAX:
        d = curl(f"https://api.smartrecruiters.com/v1/companies/{c['board']}/postings?country=in&limit=100&offset={off}") or {}
        items = d.get("content") or []
        for j in items:
            l = j.get("location") or {}
            out.append({"title": j.get("name", "").strip(), "location": ", ".join(x for x in [l.get("city"), l.get("region")] if x) or "India",
                        "posted": (j.get("releasedDate") or "")[:10],
                        "url": f"https://jobs.smartrecruiters.com/{c['board']}/{j.get('id')}", "dept": (j.get("department") or {}).get("label", "")})
        off += 100
        if off >= (d.get("totalFound") or 0):
            break
    return out


# ---------- Ashby ----------
def ashby(c):
    d = curl(f"https://api.ashbyhq.com/posting-api/job-board/{c['board']}") or {}
    out = []
    for j in d.get("jobs", []):
        locs = [j.get("location") or ""] + [x.get("location", "") for x in j.get("secondaryLocations") or []]
        if any(india(l) for l in locs):
            out.append({"title": j.get("title", "").strip(), "location": " / ".join(l for l in locs if l),
                        "posted": (j.get("publishedAt") or "")[:10], "url": j.get("jobUrl", ""), "dept": j.get("department") or ""})
    return out


# ---------- Eightfold (new "pcsx" API and old "apply/v2" API) ----------
def eightfold(c):
    out, start = [], 0
    host, dom = c["host"], c["domain"]
    while start < MAX:
        if c.get("v2"):
            d = curl(f"https://{host}/api/apply/v2/jobs?domain={dom}&location=India&num=100&start={start}") or {}
            items, total = d.get("positions") or [], d.get("count") or 0
        else:
            d = (curl(f"https://{host}/api/pcsx/search?domain={dom}&query=&location=India&start={start}") or {}).get("data") or {}
            items, total = d.get("positions") or [], d.get("count") or 0
        if not items:
            break
        for j in items:
            locs = j.get("locations") or [j.get("location") or ""]
            loc = " / ".join(l if isinstance(l, str) else str(l) for l in locs[:3])
            if not any(india(l if isinstance(l, str) else str(l)) for l in locs):
                continue
            u = j.get("canonicalPositionUrl") or j.get("positionUrl") or ""
            ts = j.get("postedTs") or j.get("t_create")
            out.append({"title": (j.get("name") or "").strip(), "location": loc,
                        "posted": dt.datetime.fromtimestamp(ts, dt.timezone.utc).date().isoformat() if isinstance(ts, (int, float)) and ts > 0 else "",
                        "url": u if u.startswith("http") else f"https://{host}{u}", "dept": j.get("department") or ""})
        start += len(items)
        if start >= total:
            break
    return out


# ---------- Phenom career sites ----------
def phenom(c):
    out, frm = [], 0
    while frm < MAX:
        d = curl(f"https://{c['host']}/widgets", {"lang": c.get("lang", "en_global"), "deviceType": "desktop", "country": c.get("country", "global"),
                                                  "pageName": "search-results", "ddoKey": "refineSearch", "from": frm, "size": 50, "jobs": True,
                                                  "counts": True, "all_fields": ["country", "city"], "selected_fields": {"country": ["India"]},
                                                  "keywords": "", "global": True, "siteType": "external"}) or {}
        r = d.get("refineSearch") or {}
        items = (r.get("data") or {}).get("jobs") or []
        if not items:
            break
        for j in items:
            ml = [x for x in (j.get("multi_location") or []) if india(x)]
            loc = " / ".join(ml[:3]) or j.get("cityStateCountry") or j.get("location") or "India"
            if not india(loc + " " + (j.get("country") or "")):
                continue
            out.append({"title": (j.get("title") or "").strip(), "location": loc, "posted": (j.get("postedDate") or "")[:10],
                        "url": f"https://{c['host']}/{c.get('country', 'global')}/{c.get('lang', 'en_global').split('_')[0]}/job/{j.get('jobId')}/"
                               + re.sub(r"[^A-Za-z0-9]+", "-", j.get("title") or "job").strip("-"), "dept": j.get("category") or ""})
        frm += len(items)
        if frm >= (r.get("totalHits") or 0):
            break
    return out


# ---------- iCIMS / Jibe career sites ----------
def jibe(c):
    out, page = [], 1
    while len(out) < MAX:
        d = curl(f"https://{c['host']}/api/jobs?location=India&page={page}&limit=100") or {}
        items = d.get("jobs") or []
        if not items:
            break
        for j in items:
            j = j.get("data") or j
            loc = j.get("full_location") or j.get("city") or ""
            if not india(loc + " " + (j.get("country") or "")):
                continue
            out.append({"title": (j.get("title") or "").strip(), "location": loc, "posted": (j.get("posted_date") or j.get("create_date") or "")[:10],
                        "url": j.get("apply_url") or f"https://{c['host']}/jobs/{j.get('req_id') or j.get('slug')}", "dept": (j.get("category") or [""])[0] if isinstance(j.get("category"), list) else (j.get("category") or "")})
        page += 1
        if len(items) < 100:
            break
    return out


# ---------- SAP SuccessFactors career sites (RSS, 20 items per query -> several city queries) ----------
def sfrss(c):
    import xml.etree.ElementTree as ET
    out = []
    for kw in ("India", "Bengaluru", "Bangalore", "Mumbai", "Chennai", "Pune", "Hyderabad", "Gurugram", "Gurgaon", "Noida", "Delhi", "Kolkata"):
        r = subprocess.run(["curl", "-s", "-L", "--max-time", "40", "-A", "Mozilla/5.0 (compatible; EJ-Jobs/1.0)",
                            f"https://{c['host']}/services/rss/job/?locale=en_US&keywords={kw}"], capture_output=True, text=True).stdout
        try:
            items = ET.fromstring(r.encode()).iter("item")
        except Exception:
            continue
        for it in items:
            t = (it.findtext("title") or "").strip()
            m = re.match(r"(.*)\s+\(([^()]*)\)\s*$", t)
            title, loc = (m.group(1), m.group(2)) if m else (t, "")
            if not india(loc.replace(", IN", ", India")):
                continue
            pd = it.findtext("pubDate") or ""
            try:
                posted = dt.datetime.strptime(pd[:16], "%a, %d %b %Y").date().isoformat()
            except Exception:
                posted = ""
            out.append({"title": title, "location": loc.replace(", IN", ", India"), "posted": posted, "url": (it.findtext("link") or "").strip(), "dept": ""})
    return out


# ---------- Amazon (amazon.jobs) ----------
def amazon(c):
    out, off = [], 0
    while off < MAX:
        d = curl(f"https://www.amazon.jobs/en/search.json?normalized_country_code%5B%5D=IND&result_limit=100&offset={off}") or {}
        items = d.get("jobs") or []
        if not items:
            break
        for j in items:
            try:
                posted = dt.datetime.strptime(j.get("posted_date", ""), "%B %d, %Y").date().isoformat()
            except Exception:
                posted = ""
            out.append({"title": (j.get("title") or "").strip(), "location": j.get("normalized_location") or j.get("location") or "India",
                        "posted": posted, "url": "https://www.amazon.jobs" + (j.get("job_path") or ""), "dept": j.get("job_category") or ""})
        off += 100
        if off >= (d.get("hits") or 0):
            break
    return out


def _mdy(v):
    for f in ("%m/%d/%y", "%m/%d/%Y", "%Y-%m-%d"):
        try:
            return dt.datetime.strptime(v[:10], f).date().isoformat()
        except Exception:
            pass
    return ""


# ---------- SAP SuccessFactors Career Site Builder (JSON API) ----------
def sfcsb(c):
    out, page = [], 0
    while len(out) < MAX and page < 60:
        d = curl(f"https://{c['host']}/services/recruiting/v1/jobs", {"locale": c.get("locale", "en_US"), "pageNumber": page, "sortBy": "date",
                 "keywords": "", "location": c.get("location", "India"), "facetFilters": {}, "brand": "", "skills": [], "categoryId": 0,
                 "alertId": "", "rcmCandidateId": ""}) or {}
        items = d.get("jobSearchResult") or []
        if not items:
            break
        for it in items:
            r = it.get("response") or {}
            locs = r.get("sfstd_jobLocation_obj") or r.get("jobLocationShort") or []
            loc = ", ".join(x if isinstance(x, str) else str(x) for x in (locs if isinstance(locs, list) else [locs]))
            ctry = " ".join(" ".join(v) if isinstance(v, list) else str(v) for k, v in r.items() if "ountry" in k and v)
            if not india(loc + " " + ctry):
                continue
            out.append({"title": (r.get("unifiedStandardTitle") or "").strip(), "location": loc or "India",
                        "posted": _mdy(r.get("unifiedStandardStart") or ""),
                        "url": f"https://{c['host']}/job/{r.get('urlTitle')}/{r.get('id')}-{c.get('locale', 'en_US')}", "dept": ""})
        page += 1
    return out


FETCH = {"workday": workday, "oracle": oracle, "greenhouse": greenhouse, "lever": lever, "smartrecruiters": smartrecruiters, "ashby": ashby,
         "eightfold": eightfold, "phenom": phenom, "jibe": jibe, "sfrss": sfrss,
         "amazon": amazon, "sfcsb": sfcsb}


def fetch(c):
    try:
        jobs = FETCH[c["ats"]](c)
    except Exception as e:  # one broken career site must never stop the run
        print("  fetch error", c.get("name"), e, file=sys.stderr)
        return []
    seen, out = set(), []
    for j in jobs:
        k = (j["title"].lower(), j["location"].lower())
        if j["title"] and j["url"] and k not in seen:
            seen.add(k)
            out.append(j)
    return out[:MAX]


if __name__ == "__main__":
    c = json.loads(sys.argv[1])
    jobs = fetch(c)
    print(len(jobs), "India openings")
    for j in jobs[:5]:
        print(" ", j)
