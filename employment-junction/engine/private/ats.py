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
                if d.lower() == "india":
                    facets.setdefault("_country", (param, []))[1].append(v["id"])
                elif india(d) and "loc" in param.lower():
                    facets.setdefault(param, []).append(v["id"])
    for f in first.get("facets") or []:
        walk(f)
    if "_country" in facets:
        param, ids = facets.pop("_country")
        facets = {param: ids}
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


FETCH = {"workday": workday, "oracle": oracle, "greenhouse": greenhouse, "lever": lever, "smartrecruiters": smartrecruiters, "ashby": ashby}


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
