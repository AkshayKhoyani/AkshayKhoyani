#!/usr/bin/env python3
"""Real Google index status of every URL in our sitemaps (Search Console URL Inspection API via /ej/v1/gsc/inspect).

  python3 tools/index_audit.py                 # inspect up to --max URLs (default 1800/day; API limit 2000/day/property)
  python3 tools/index_audit.py --max 200       # smaller run
  python3 tools/index_audit.py --report        # only rebuild the report from tools/INDEX_STATE.json
  python3 tools/index_audit.py --submit-jobs   # also resend not-indexed /jobs/ URLs to the Indexing API (JobPosting only)

Priority: never inspected → not indexed (oldest check first) → indexed but last checked > 7 days ago.
State: tools/INDEX_STATE.json (url -> latest result). Report: tools/INDEX_REPORT.md
"""
import json, os, re, sys, time, urllib.request, collections, datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import wp  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HERE, "INDEX_STATE.json")
REPORT = os.path.join(HERE, "INDEX_REPORT.md")
SITE = "https://employmentjunction.in"
ARGS = sys.argv[1:]
MAX = int(ARGS[ARGS.index("--max") + 1]) if "--max" in ARGS else 1800
NOW = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


def get(u):
    req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(req, timeout=60).read().decode("utf8", "ignore")


def sitemap_urls():
    out = []
    for sm in re.findall(r"<loc>([^<]+)</loc>", get(SITE + "/sitemap_index.xml")):
        out += [u for u in re.findall(r"<loc>([^<]+)</loc>", get(sm)) if not re.search(r"\.(jpe?g|png|webp|gif)$", u, re.I)]
    return list(dict.fromkeys(out))


def section(u):
    p = u.replace(SITE + "/", "").split("/")[0]
    return p if p in ("jobs", "results", "admit-card", "answer-key", "syllabus", "exam-dates", "mock-test", "exam", "private-jobs") else (
        "home" if not p else ("state/category hubs" if re.search(r"govt-jobs|pass-govt|graduate", p) else "other pages"))


def load():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def save(st):
    json.dump(st, open(STATE, "w"), indent=0, ensure_ascii=False, sort_keys=True)


def age_days(r):
    try:
        return (NOW - datetime.datetime.strptime(r["checked"], "%Y-%m-%d %H:%M")).total_seconds() / 86400
    except Exception:
        return 999


def inspect(urls, st):
    """4 batches of 5 URLs in parallel (API limit 600/min, 2000/day)."""
    import concurrent.futures as cf
    done, stop = 0, False

    def one(batch):
        try:
            return wp.req("POST", "/ej/v1/gsc/inspect", {"urls": batch})
        except (SystemExit, Exception) as e:   # network hiccup: skip this batch, it is retried next run
            return {u: {"code": 0, "body": str(e)} for u in batch}

    batches = [urls[i:i + 5] for i in range(0, len(urls), 5)]
    for k in range(0, len(batches), 4):
        with cf.ThreadPoolExecutor(4) as ex:
            results = list(ex.map(one, batches[k:k + 4]))
        for res in results:
            for u, r in res.items():
                if r.get("code") != 200:
                    print("ERROR", u, r.get("code"), json.dumps(r.get("body"))[:300])
                    if r.get("code") in (403, 429):
                        stop = True
                    continue
                ir = r["body"].get("inspectionResult", {}).get("indexStatusResult", {})
                st[u] = {"checked": NOW.strftime("%Y-%m-%d %H:%M"), "verdict": ir.get("verdict"), "state": ir.get("coverageState"),
                         "crawled": ir.get("lastCrawlTime"), "fetch": ir.get("pageFetchState"), "robots": ir.get("robotsTxtState"),
                         "indexing": ir.get("indexingState"), "gcanon": ir.get("googleCanonical"), "ucanon": ir.get("userCanonical"),
                         "sitemaps": ir.get("sitemap"), "referrers": len(ir.get("referringUrls") or [])}
                done += 1
        save(st)
        print(f"inspected {done}/{len(urls)}", flush=True)
        if stop:
            break
    return done


def report(st, urls):
    live = set(urls)
    rows = {u: r for u, r in st.items() if u in live}
    by = collections.defaultdict(collections.Counter)
    for u in urls:
        r = rows.get(u)
        by[section(u)]["indexed" if r and r.get("verdict") == "PASS" else (r.get("state") if r else "not checked yet")] += 1
    tot = collections.Counter()
    for c in by.values():
        tot.update(c)
    ok = tot["indexed"]
    lines = [f"# Google index status – {NOW:%Y-%m-%d %H:%M} UTC", "",
             f"**{ok} of {len(urls)} sitemap URLs are indexed ({ok * 100 // max(1, len(urls))}%).**", "",
             "| Section | URLs | Indexed | Not indexed (reason: count) |", "|---|---|---|---|"]
    for s, c in sorted(by.items(), key=lambda x: -sum(x[1].values())):
        rest = ", ".join(f"{k}: {v}" for k, v in c.most_common() if k != "indexed")
        lines.append(f"| {s} | {sum(c.values())} | {c['indexed']} | {rest or '–'} |")
    lines += ["", "## All reasons", ""] + [f"- {k}: {v}" for k, v in tot.most_common()]
    odd = [(u, r) for u, r in rows.items() if r.get("gcanon") and r.get("gcanon").rstrip("/") != u.rstrip("/")]
    if odd:
        lines += ["", "## Google chose a different canonical", ""] + [f"- {u} → {r['gcanon']}" for u, r in odd[:50]]
    open(REPORT, "w").write("\n".join(lines) + "\n")
    print("\n".join(lines[:40]))


def main():
    st = load()
    urls = sitemap_urls()
    if "--report" not in ARGS:
        never = [u for u in urls if u not in st]
        notidx = sorted([u for u in urls if u in st and st[u].get("verdict") != "PASS" and age_days(st[u]) >= 0.75], key=lambda u: st[u]["checked"])
        stale = sorted([u for u in urls if u in st and st[u].get("verdict") == "PASS" and age_days(st[u]) >= 7], key=lambda u: st[u]["checked"])
        todo = (never + notidx + stale)[:MAX]
        print(f"{len(urls)} URLs: {len(never)} never checked, {len(notidx)} not indexed, {len(stale)} stale → inspecting {len(todo)}")
        inspect(todo, st)
    report(st, urls)
    if "--submit-jobs" in ARGS:
        # Indexing API quota is 200/day and pages auto-submit when published, so never resend the
        # same URL within 7 days and send at most 100 old URLs a day (newest sitemap entries first).
        sent_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "GIA_SENT.json")
        try:
            sent = json.load(open(sent_p))
        except Exception:
            sent = {}
        now = datetime.datetime.utcnow()
        def recent(u):
            t = sent.get(u)
            return t and (now - datetime.datetime.strptime(t, "%Y-%m-%d %H:%M")).days < 7
        jobs = [u for u in reversed(urls) if "/jobs/" in u and st.get(u, {}).get("verdict") != "PASS" and not recent(u)][:100]
        print(f"indexing api: {len(jobs)} job URLs due (not sent in the last 7 days)")
        for i in range(0, len(jobs), 50):
            try:
                r = wp.req("POST", "/ej/v1/gia-submit", {"urls": jobs[i:i + 50]})
                codes = collections.Counter(v.get("code") for v in r.values())
                print("indexing api:", codes)
                for u, v in r.items():
                    if v.get("code") == 200:
                        sent[u] = now.strftime("%Y-%m-%d %H:%M")
                json.dump(sent, open(sent_p, "w"), indent=0, sort_keys=True)
                if codes.get(429):
                    print("indexing api: daily quota used up, stopping")
                    break
            except Exception as e:  # server reset/timeout: keep the saved report, try the next batch
                print("indexing api batch failed:", repr(e)[:200])

if __name__ == "__main__":
    main()
