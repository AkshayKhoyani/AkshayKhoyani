"""रोज़ का Instagram Short: आज (IST) की तारीख़ वाले Shorts को Drive लिंक से Instagram पर डालता है।
Instagram API schedule नहीं करता, इसलिए scheduled task रोज़ ~12:40 IST पर यह चलाता है; autopost तय समय (13:00) तक रुकता है।
उपयोग (repo root से):  python3 rhythmnest/tools/daily_ig.py [--date YYYY-MM-DD] [--dry-run]"""
import argparse, json, os, subprocess, sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; V = ROOT / "rhythmnest/videos"; IST = timezone(timedelta(hours=5, minutes=30))
ap = argparse.ArgumentParser(); ap.add_argument("--date"); ap.add_argument("--dry-run", action="store_true"); a = ap.parse_args()
day = a.date or datetime.now(IST).date().isoformat()
sched = json.load(open(V / "backlog_schedule.json"))
todo = [n for n, t in sched.items() if "_Short_" in n and t.startswith(day)]
log = (ROOT / "rhythmnest/LOG.md").read_text()
D = os.environ.get("RN_MEDIA", "/tmp/claude-0/s/895494163970/scratchpad/dl")
env = dict(os.environ, FB_PAGE_ID="1988015434659094", IG_USER_ID="17841404202078715", FB_PAGE_TOKEN=os.environ.get("FB_PAGE_TOKEN", "proxy-injected"),
           YOUTUBE_CLIENT_SECRET=os.environ.get("YOUTUBE_CLIENT_SECRET", "proxy-injected"),
           YOUTUBE_CLIENT_ID=os.environ.get("YOUTUBE_CLIENT_ID", "x"), YOUTUBE_REFRESH_TOKEN=os.environ.get("YOUTUBE_REFRESH_TOKEN", "x"))
print("आज:", day, "Shorts:", todo or "कोई नहीं")
rc = 0
for n in todo:
    stem, num = n.replace(".mp4", "").split("_Short_"); pj = V / "backlog" / f"{stem}_short{num}.json"
    if f"{n} | instagram" in log: print(n, "पहले ही पोस्ट हो चुका"); continue
    subprocess.run([str(ROOT / "rhythmnest/tools/fetch.sh"), D, n], check=True)
    cmd = [sys.executable, "-m", "autopost", str(pj), "--platforms", "instagram"] + (["--dry-run"] if a.dry_run else [])
    r = subprocess.run(cmd, cwd=ROOT / "autopost", env=env, capture_output=True, text=True); print(r.stdout[-1500:], r.stderr[-800:])
    if r.returncode == 0 and not a.dry_run:
        import re
        m = re.search(r"✅ instagram: (\S+)", r.stdout); url = m.group(1) if m else ""
        with open(ROOT / "rhythmnest/LOG.md", "a") as f: f.write(f"| {day} | {n} | instagram | {url} | daily_ig |\n")
    rc |= r.returncode
sys.exit(rc)
