"""Share employmentjunction.in posts on the Employment Junction Facebook Page (id 146749285911380).

Photo posts: featured image + title + short description + link + hashtags (photo posts reach more people than link posts).
The user token (pages_manage_posts) is injected by the network proxy on graph-video.facebook.com – kept apart from
Finance Junction (graph.facebook.com). The page token is fetched at run time and never stored or printed.
Already-shared URLs are kept in engine/FB_POSTED.json. New URLs are also sent to IndexNow (Bing etc.) via Rank Math.

Usage:
  python3 engine/fb_post.py [--hours 24] [--max 4] [--dry]            new posts of the last N hours, published now
  python3 engine/fb_post.py --all [--now 5] [--gap 40] [--dry]        every post not shared yet: the newest --now go out now,
                                                                       the rest are SCHEDULED on Facebook every --gap minutes, 07:00–22:00 IST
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
opt = lambda k, d: type(d)(ARGS[ARGS.index(k) + 1]) if k in ARGS else d
HOURS, MAX, NOW, GAP = opt("--hours", 24), opt("--max", 4), opt("--now", 5), opt("--gap", 40)
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
TYPES = {"ej_job": ("💼 NEW JOB ALERT", "Apply / full details"), "ej_result": ("🏆 RESULT OUT", "Check result"),
         "ej_admit_card": ("🎫 ADMIT CARD OUT", "Download admit card"), "ej_answer_key": ("🔑 ANSWER KEY OUT", "Check answer key"),
         "ej_syllabus": ("📚 SYLLABUS & EXAM PATTERN", "Full syllabus"), "ej_schedule": ("📅 EXAM DATE OUT", "Check exam dates"),
         "posts": ("📰 DAILY CURRENT AFFAIRS", "Read + free quiz")}
BASE_TAGS = {"ej_job": "#SarkariNaukri #GovtJobs2026 #LatestJobs #Vacancy2026", "ej_result": "#SarkariResult #Result2026 #GovtJobs",
             "ej_admit_card": "#AdmitCard #AdmitCard2026 #SarkariExam", "ej_answer_key": "#AnswerKey #AnswerKey2026 #SarkariExam",
             "ej_syllabus": "#Syllabus2026 #ExamPattern #ExamPreparation", "ej_schedule": "#ExamDate #ExamCalendar #SarkariExam",
             "posts": "#CurrentAffairs #DailyGK #GKinHindi #CompetitiveExams"}
ORG = ["SSC", "UPSC", "RRB", "RRC", "IBPS", "SBI", "RBI", "NABARD", "BPSC", "UPPSC", "RPSC", "MPPSC", "GPSC", "HPSC", "OPSC", "TNPSC", "KPSC", "APPSC",
       "TSPSC", "JKSSB", "HSSC", "OSSC", "DSSSB", "UPSSSC", "GSSSB", "BSSC", "CSIR", "DRDO", "ISRO", "BHEL", "NTPC", "ONGC", "IOCL", "AIIMS", "ESIC",
       "AFCAT", "CTET", "NTA", "NHM", "KVS", "NVS", "EIL", "ECIL", "NMDC", "CPCL", "RCF", "MeitY", "Agniveer", "Army", "Navy", "Police", "Railway", "Bank"]


def curl(*a):
    return json.loads(subprocess.run(["curl", "-sg", "--max-time", "120", *a], capture_output=True, text=True).stdout or "{}")


def page_token():
    d = curl(f"{A}/me/accounts?fields=id,access_token", "-H", "Authorization: Bearer proxy-injected")
    for p in d.get("data", []):
        if p["id"] == PAGE:
            return p["access_token"]
    raise SystemExit(f"Page {PAGE} not in the token's pages: {d.get('error', {}).get('message', 'no access')}")


def fetch(hours=None):
    out = []
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%S") if hours else None
    for t in TYPES:
        for pg in range(1, 10):
            r = curl(f"{SITE}/wp-json/wp/v2/{t}?per_page=100&page={pg}" + (f"&after={since}" if since else "") +
                     "&_fields=link,title,excerpt,date_gmt,featured_media", "-H", "User-Agent: EJ-Engine/1.0")
            if not isinstance(r, list) or not r:
                break
            out += [(p["date_gmt"], t, p) for p in r]
            if len(r) < 100:
                break
    return [x[1:] for x in sorted(out, key=lambda x: x[0], reverse=True)]  # newest first


def image_url(mid):
    if not mid:
        return None
    m = curl(f"{SITE}/wp-json/wp/v2/media/{mid}?_fields=source_url", "-H", "User-Agent: EJ-Engine/1.0")
    return m.get("source_url")


def tags(t, title):
    org = [f"#{o}" for o in ORG if re.search(rf"\b{re.escape(o)}\b", title, re.I)][:3]
    return " ".join(dict.fromkeys(org + BASE_TAGS[t].split() + ["#EmploymentJunction"]))


def message(t, p):
    head, cta = TYPES[t]
    title = html.unescape(p["title"]["rendered"])
    ex = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", p.get("excerpt", {}).get("rendered", "")))).strip()
    if len(ex) > 280:
        ex = ex[:280].rsplit(" ", 1)[0].rstrip(",;:–-") + "…"
    return f"{head}\n\n📌 {title}\n\n{ex}\n\n👉 {cta}: {p['link']}\n\n🔔 Roz ki Sarkari Naukri updates ke liye page Follow karein.\n\n{tags(t, title)}"


def slots(n):
    """n publish times, every GAP minutes, only 07:00–22:00 IST, first one GAP minutes from now."""
    out, t = [], dt.datetime.now(IST) + dt.timedelta(minutes=GAP)
    while len(out) < n:
        if t.hour < 7:
            t = t.replace(hour=7, minute=5)
        elif t.hour >= 22:
            t = (t + dt.timedelta(days=1)).replace(hour=7, minute=5)
        out.append(t); t += dt.timedelta(minutes=GAP)
    return out


def indexnow(urls):
    open("/tmp/_in.json", "w").write(json.dumps({"urls": "\n".join(urls)}))
    r = curl("-X", "POST", f"{SITE}/wp-json/rankmath/v1/in/submitUrls", "-H", "User-Agent: EJ-Engine/1.0", "-H", "Content-Type: application/json",
             "--data-binary", "@/tmp/_in.json")
    print("IndexNow:", r.get("message", r))


def main():
    done = json.load(open(LOG)) if os.path.exists(LOG) else []
    seen = {d["url"] for d in done}
    todo = [(t, p) for t, p in fetch(None if "--all" in ARGS else HOURS) if p["link"] not in seen]
    if "--all" not in ARGS:
        todo = todo[:MAX]
    if not todo:
        print("nothing new"); return
    when = [None] * min(NOW, len(todo)) + slots(max(0, len(todo) - NOW)) if "--all" in ARGS else [None] * len(todo)
    if "--dry" in ARGS:
        for (t, p), w in zip(todo, when):
            print("---", w.strftime("%d %b %H:%M IST") if w else "NOW", "\n" + message(t, p))
        print(len(todo), "posts"); return
    if "--all" not in ARGS:
        indexnow([p["link"] for _, p in todo])
    tok = page_token()
    for (t, p), w in zip(todo, when):
        img = image_url(p.get("featured_media"))
        data = {"access_token": tok, "caption": message(t, p)}
        if w:
            data.update(published="false", scheduled_publish_time=str(int(w.timestamp())))
        if img:
            data["url"] = img
            path = f"{A}/{PAGE}/photos"
        else:  # no image: plain link post
            data = {k: v for k, v in data.items() if k != "caption"} | {"message": message(t, p), "link": p["link"]}
            path = f"{A}/{PAGE}/feed"
        args = []
        for k, v in data.items():
            args += ["--data-urlencode", f"{k}={v}"]
        r = curl("-X", "POST", path, *args)
        if "id" in r:
            done.append({"url": p["link"], "fb_id": r.get("post_id") or r["id"], "type": t, "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                         "scheduled": w.isoformat() if w else None})
            json.dump(done, open(LOG, "w"), indent=1, ensure_ascii=False)
            print("scheduled " + w.strftime("%d %b %H:%M") if w else "posted", t, p["link"][29:90], flush=True)
        else:
            print("FAIL", p["link"][29:90], r.get("error", {}).get("message", r)[:160], flush=True)
        time.sleep(15 if not w else 3)
    print("total shared/scheduled so far", len(done))


if __name__ == "__main__":
    main()
