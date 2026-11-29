"""Share new employmentjunction.in posts on the Employment Junction Facebook Page (id 146749285911380).

The user token (pages_manage_posts) is injected by the network proxy on graph-video.facebook.com – kept apart from
Finance Junction (graph.facebook.com). The page token is fetched at run time and never stored or printed.
Posts are link posts: Facebook shows the post's featured image (og:image) as the big preview.
Already-shared URLs are kept in engine/FB_POSTED.json.

New URLs are also sent to IndexNow (Bing etc.) through Rank Math Instant Indexing.
Usage: python3 engine/fb_post.py [--hours 48] [--max 6] [--dry]
"""
import datetime as dt
import html
import json
import os
import re
import subprocess
import sys
import time

A = "https://graph-video.facebook.com/v21.0"
PAGE = "146749285911380"
SITE = "https://employmentjunction.in"
HERE = os.path.dirname(os.path.abspath(__file__))
LOG = os.path.join(HERE, "FB_POSTED.json")
ARGS = sys.argv
HOURS = int(ARGS[ARGS.index("--hours") + 1]) if "--hours" in ARGS else 48
MAX = int(ARGS[ARGS.index("--max") + 1]) if "--max" in ARGS else 6
TYPES = {"ej_job": ("💼 NEW JOB", "Apply link"), "ej_result": ("🏆 RESULT OUT", "Check result"), "ej_admit_card": ("🎫 ADMIT CARD OUT", "Download"),
         "ej_answer_key": ("🔑 ANSWER KEY OUT", "Check answer key"), "ej_syllabus": ("📚 SYLLABUS", "Full syllabus"),
         "ej_schedule": ("📅 EXAM DATE", "Check dates"), "posts": ("📰 DAILY CURRENT AFFAIRS", "Read + free quiz")}
TAGS = "#SarkariNaukri #GovtJobs #EmploymentJunction"


def curl(*a):
    return json.loads(subprocess.run(["curl", "-sg", "--max-time", "90", *a], capture_output=True, text=True).stdout or "{}")


def page_token():
    d = curl(f"{A}/me/accounts?fields=id,access_token", "-H", "Authorization: Bearer proxy-injected")
    for p in d.get("data", []):
        if p["id"] == PAGE:
            return p["access_token"]
    raise SystemExit(f"Page {PAGE} not in the token's pages: {d.get('error', {}).get('message', 'no access')}")


def recent():
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=HOURS)).strftime("%Y-%m-%dT%H:%M:%S")
    out = []
    for t in TYPES:
        r = curl(f"{SITE}/wp-json/wp/v2/{t}?per_page=20&after={since}&_fields=link,title,excerpt,date_gmt", "-H", "User-Agent: EJ-Engine/1.0")
        for p in r if isinstance(r, list) else []:
            out.append((p["date_gmt"], t, p))
    return [x[1:] for x in sorted(out, key=lambda x: x[0])]


def message(t, p):
    head, cta = TYPES[t]
    title = html.unescape(p["title"]["rendered"])
    ex = html.unescape(re.sub(r"<[^>]+>", "", p.get("excerpt", {}).get("rendered", ""))).strip()
    ex = re.sub(r"\s+", " ", ex)
    if len(ex) > 260:
        ex = ex[:260].rsplit(" ", 1)[0].rstrip(",;:–-") + "…"
    return f"{head}\n\n{title}\n\n{ex}\n\n👉 {cta}: {p['link']}\n\n{TAGS}"


def main():
    done = json.load(open(LOG)) if os.path.exists(LOG) else []
    seen = {d["url"] for d in done}
    todo = [(t, p) for t, p in recent() if p["link"] not in seen][:MAX]
    if not todo:
        print("nothing new"); return
    if "--dry" not in ARGS:  # IndexNow (Bing, Yandex, ChatGPT search) via Rank Math Instant Indexing – fast discovery of new pages
        open("/tmp/_in.json", "w").write(json.dumps({"urls": "\n".join(p["link"] for _, p in todo)}))
        r = curl("-X", "POST", f"{SITE}/wp-json/rankmath/v1/in/submitUrls", "-H", "User-Agent: EJ-Engine/1.0", "-H", "Content-Type: application/json",
                 "--data-binary", "@/tmp/_in.json")
        print("IndexNow:", r.get("message", r))
    tok = None if "--dry" in ARGS else page_token()
    for t, p in todo:
        msg = message(t, p)
        if "--dry" in ARGS:
            print("---\n" + msg); continue
        r = curl("-X", "POST", f"{A}/{PAGE}/feed", "--data-urlencode", f"access_token={tok}", "--data-urlencode", f"message={msg}",
                 "--data-urlencode", f"link={p['link']}")
        if "id" in r:
            done.append({"url": p["link"], "fb_id": r["id"], "type": t, "at": time.strftime("%Y-%m-%dT%H:%M:%S")})
            json.dump(done, open(LOG, "w"), indent=1, ensure_ascii=False)
            print("shared", t, p["link"])
        else:
            print("FAIL", p["link"], r.get("error", {}).get("message", r)[:160])
        time.sleep(20)  # gentle pacing, no burst
    print("total shared so far", len(done))


if __name__ == "__main__":
    main()
