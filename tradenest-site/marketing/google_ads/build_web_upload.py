"""Convert Tradenest_GoogleAds_Editor_Import.csv (Google Ads Editor format) into Google Ads WEB bulk-upload files
(Tools > Bulk actions > Uploads). Column names follow Google's official bulk-upload templates
(support.google.com/google-ads/answer/10702525): one file per entity type, uploaded in numbered order.

Output: web_upload/1_campaigns.csv ... 8_callouts.csv + checks. Run: python3 build_web_upload.py
"""
import collections, csv, os

D = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(D, "Tradenest_GoogleAds_Editor_Import.csv")
OUT = os.path.join(D, "web_upload")
rows = list(csv.DictReader(open(SRC, encoding="utf-8")))

camps, locs, langs = collections.OrderedDict(), collections.defaultdict(list), {}
adgroups, keywords, ads, negs, sitelinks, callouts = [], [], [], collections.defaultdict(list), [], []
for r in rows:
    c = r["Campaign"]
    if r["Campaign Type"]:
        camps[c] = r
        if r["Languages"]:
            langs[c] = r["Languages"]
    if r["Location"]:
        locs[c].append(r["Location"])
    if r["Ad Group"] and not r["Keyword"] and not r["Ad type"] and r["Ad Group Status"]:
        adgroups.append(r)
    if r["Keyword"] and r["Ad Group"]:
        keywords.append(r)
    if r["Keyword"] and not r["Ad Group"] and "negative" in r["Criterion Type"].lower():
        negs[c].append(r["Keyword"])
    if r["Ad type"]:
        ads.append(r)
    if r["Sitelink text"]:
        sitelinks.append(r)
    if r["Callout text"]:
        callouts.append(r)

CALLOUT_FIX = {"Free Samples": "Samples on Request"}  # keep claims exactly as the website states them


def write(name, header, data):
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, name), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(header); w.writerows(data)
    return len(data)


report = {}
# 1) Campaigns: everything a new Search campaign needs on one row (type, budget, bidding, networks, language, locations, EU declaration)
report["1_campaigns.csv"] = write("1_campaigns.csv",
    ["Action", "Campaign status", "Campaign", "Campaign type", "Networks", "Budget", "Budget type", "Bid strategy type",
     "Language", "Location", "EU political ads"],
    [["Add", "Paused", c, "Search", "Google search", r["Budget"], "Daily", "Maximize clicks",
      "; ".join(x.strip() for x in langs.get(c, "en").split(";")), " ; ".join(locs[c]), "No"] for c, r in camps.items()])
# 2) Ad groups
report["2_ad_groups.csv"] = write("2_ad_groups.csv", ["Action", "Campaign", "Ad group", "Status"],
    [["Add", r["Campaign"], r["Ad Group"], "Enabled"] for r in adgroups])
# 3) Keywords (match type in its own column)
MT = {"phrase": "Phrase match", "exact": "Exact match", "broad": "Broad match"}
report["3_keywords.csv"] = write("3_keywords.csv", ["Action", "Keyword status", "Campaign", "Ad group", "Keyword", "Match Type"],
    [["Add", "Enabled", r["Campaign"], r["Ad Group"], r["Keyword"], MT[r["Criterion Type"].strip().lower()]] for r in keywords])
# 4) Responsive search ads
H = [f"Headline {i}" for i in range(1, 16)]
DS = ["Description", "Description 2", "Description 3", "Description 4"]
ad_rows = []
for r in ads:
    heads = [r.get(f"Headline {i}", "") for i in range(1, 16)]
    descs = [r.get(f"Description {i}", "") for i in range(1, 5)]
    ad_rows.append(["Add", "Enabled", r["Campaign"], r["Ad Group"], "Responsive search ad"] + heads + descs + [r["Path 1"], r["Path 2"], r["Final URL"]])
report["4_responsive_search_ads.csv"] = write("4_responsive_search_ads.csv",
    ["Action", "Ad status", "Campaign", "Ad group", "Ad type"] + H + DS + ["Path 1", "Path 2", "Final URL"], ad_rows)
# 5) Negative keyword lists (shared lists) + 6) attach lists to campaigns
common = set.intersection(*[set(v) for v in negs.values()])
lists = {"TN Negatives - Common": sorted(common)}
attach = [["Add", "TN Negatives - Common", "List", c] for c in camps]
for c, v in negs.items():
    extra = sorted(set(v) - common)
    if extra:
        nm = "TN Negatives - " + c.split("|")[-1].strip()
        lists[nm] = extra; attach.append(["Add", nm, "List", c])
report["5_negative_keyword_lists.csv"] = write("5_negative_keyword_lists.csv",
    ["Action", "Negative keyword list name", "Negative keyword", "Keyword or list", "Match type"],
    [["Add", nm, k, "Keyword", "Phrase match"] for nm, ks in lists.items() for k in ks])
report["6_attach_negative_lists.csv"] = write("6_attach_negative_lists.csv", ["Action", "Negative keyword", "Keyword or list", "Campaign"], attach)
# 7) Sitelinks and 8) callouts at campaign level
report["7_sitelinks.csv"] = write("7_sitelinks.csv",
    ["Row Type", "Action", "Asset action", "Level", "Campaign", "Sitelink text", "Final URL", "Description", "Description 2"],
    [["Sitelink", "Add", "Create new", "Campaign", r["Campaign"], r["Sitelink text"], r["Final URL"], r["Description line 1"], r["Description line 2"]] for r in sitelinks])
report["8_callouts.csv"] = write("8_callouts.csv", ["Row type", "Action", "Campaign", "Ad group", "Callout text"],
    [["Callout extension", "add", r["Campaign"], "", CALLOUT_FIX.get(r["Callout text"], r["Callout text"])] for r in callouts])

# ---- checks (Google limits) ----
errs = []
for a in ad_rows:
    hs = [h for h in a[5:20] if h]; ds = [d for d in a[20:24] if d]
    if not 3 <= len(hs) <= 15: errs.append(("headline count", a[2], a[3], len(hs)))
    if not 2 <= len(ds) <= 4: errs.append(("description count", a[2], a[3], len(ds)))
    errs += [("headline >30", a[3], h) for h in hs if len(h) > 30]
    errs += [("description >90", a[3], d) for d in ds if len(d) > 90]
    errs += [("path >15", a[3], p) for p in a[24:26] if len(p) > 15]
    if len(set(hs)) != len(hs): errs.append(("duplicate headline", a[3]))
    if not a[26].startswith("https://"): errs.append(("final url", a[3]))
ag_set = {(r["Campaign"], r["Ad Group"]) for r in adgroups}
errs += [("keyword without ad group", r["Keyword"]) for r in keywords if (r["Campaign"], r["Ad Group"]) not in ag_set]
errs += [("ad without ad group", a[3]) for a in ad_rows if (a[2], a[3]) not in ag_set]
errs += [("ad group without ad", g) for g in ag_set if g not in {(a[2], a[3]) for a in ad_rows}]
errs += [("keyword >80", r["Keyword"]) for r in keywords if len(r["Keyword"]) > 80 or len(r["Keyword"].split()) > 10]
errs += [("sitelink text >25", r["Sitelink text"]) for r in sitelinks if len(r["Sitelink text"]) > 25]
errs += [("sitelink desc >35", r["Description line 1"], r["Description line 2"]) for r in sitelinks
         if len(r["Description line 1"]) > 35 or len(r["Description line 2"]) > 35]
errs += [("callout >25", r["Callout text"]) for r in callouts if len(r["Callout text"]) > 25]
dup_kw = collections.Counter((r["Campaign"], r["Ad Group"], r["Keyword"].lower(), r["Criterion Type"]) for r in keywords)
errs += [("duplicate keyword", k) for k, n in dup_kw.items() if n > 1]
for k, v in report.items():
    print(f"{k:32s} {v:5d} rows")
print("lists:", {k: len(v) for k, v in lists.items()})
print("CHECK ERRORS:", len(errs)); [print(" ", e) for e in errs[:40]]
