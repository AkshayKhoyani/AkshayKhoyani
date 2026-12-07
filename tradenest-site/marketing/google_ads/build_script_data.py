"""Data for the one-time Google Ads Script (tradenest_setup.js): RSAs, negative keyword lists, sitelinks, callouts.
Reads web_upload/*.csv (built by build_web_upload.py) and writes script_data.json (fetched by the script from GitHub)."""
import csv, json, os
D = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(D, "web_upload")
rd = lambda f: list(csv.DictReader(open(os.path.join(W, f), encoding="utf-8")))
PATH_FIX = {"vegetable-powde": "vegetables", "fornitori-ingro": "ingrosso", "polveri-botanic": "botaniche",
            "gewürze-und-krä": "gewuerze", "pflanzenpulver": "pflanzenpulver"}
ads = []
for r in rd("4_responsive_search_ads.csv"):
    h = [r[f"Headline {i}"] for i in range(1, 16) if r[f"Headline {i}"]]
    d = [r[k] for k in ("Description", "Description 2", "Description 3", "Description 4") if r[k]]
    p1, p2 = PATH_FIX.get(r["Path 1"], r["Path 1"]), PATH_FIX.get(r["Path 2"], r["Path 2"])
    assert 3 <= len(h) <= 15 and 2 <= len(d) <= 4 and all(len(x) <= 30 for x in h) and all(len(x) <= 90 for x in d)
    assert len(p1) <= 15 and len(p2) <= 15 and r["Final URL"].startswith("https://")
    ads.append({"c": r["Campaign"], "ag": r["Ad group"], "h": h, "d": d, "p1": p1, "p2": p2, "url": r["Final URL"]})
lists = {}
for r in rd("5_negative_keyword_lists.csv"):
    lists.setdefault(r["Negative keyword list name"], []).append(r["Negative keyword"])
attach = [[r["Negative keyword"], r["Campaign"]] for r in rd("6_attach_negative_lists.csv")]
# Sitelinks are added once at ACCOUNT level in the Google Ads UI (CHROME_PROMPT_fix_week1), so the script adds none.
sl = [] and [{"c": r["Campaign"], "t": r["Sitelink text"], "url": r["Final URL"], "d1": r["Description"], "d2": r["Description 2"]} for r in rd("7_sitelinks.csv")]
co = [{"c": r["Campaign"], "t": r["Callout text"]} for r in rd("8_callouts.csv")]
json.dump({"ads": ads, "lists": lists, "attach": attach, "sitelinks": sl, "callouts": co}, open(os.path.join(D, "script_data.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(ads), "ads", {k: len(v) for k, v in lists.items()}, len(attach), "attach", len(sl), "sitelinks", len(co), "callouts")
