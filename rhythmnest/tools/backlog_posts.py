"""पुरानी 3 डॉक्यूमेंट्री (engine-import की SEO/कैप्शन फ़ाइलों) से autopost की post.json फ़ाइलें बनाता है।
उपयोग: python3 backlog_posts.py <media-dir> <out-dir> <drive-ids.json> <schedule.json>"""
import json, re, sys
from pathlib import Path
R = Path(__file__).resolve().parents[1] / "engine-import"
media, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
ids = json.load(open(sys.argv[3])); sched = json.load(open(sys.argv[4]))
SRC = {"hz": "Hormuz", "ipl": "IPL2027", "y26": "Year2026"}
FULL = {"hz": "Hormuz_Documentary.mp4", "ipl": "IPL2027_Auction_Documentary.mp4", "y26": "Year2026_Recap_Documentary.mp4"}
FULL_PLATFORMS = {"hz": ["facebook"]}  # होर्मुज़ YouTube पर पहले से है
def blocks(s): return re.findall(r"```\n(.*?)```", s, re.S)
def split_tags(caption):
    tags = re.findall(r"#([^\s#]+)", caption); body = re.sub(r"\n*(#[^\s#]+\s*)+$", "", caption.strip()).strip()
    return body, tags
for key, pfx in SRC.items():
    cap = (R / key / "final/shorts/Shorts_Captions.md").read_text()
    for n, sec in re.findall(r"## Short (\d)[^\n]*\n(.*?)(?=\n## Short |\Z)", cap, re.S):
        name = f"{pfx}_Short_{n}.mp4"; when = sched.get(name)
        if not when: continue
        title = re.search(r"\*\*YouTube टाइटल:\*\*\s*(.+)", sec).group(1).strip()
        body, tags = split_tags(blocks(sec)[0])
        title_clean = re.sub(r"\s*#[^\s#]+", "", title).strip()
        p = {"kind": "short", "ai_generated": True, "video": str(media / name), "title": title_clean,
             "description": body, "tags": [t for t in tags if t.lower() != "shorts"], "hashtags": tags,
             "schedule": when,
             "platforms": {"youtube": {"privacy": "public", "category_id": "27", "language": "hi", "title": title},
                           "facebook": {}, "instagram": {"share_to_feed": True,
                           "video_url": f"https://drive.usercontent.google.com/download?id={ids[name]}&export=download&confirm=t"}}}
        json.dump(p, open(out / f"{pfx}_short{n}.json", "w"), ensure_ascii=False, indent=2)
    if key in FULL and sched.get(FULL[key]):
        seo = (R / key / "final/YouTube_SEO_Pack.md").read_text()
        title = re.search(r"\*\*सबसे अच्छा[^\n]*\n> (.+)", seo).group(1).strip()
        bl = blocks(seo); desc = bl[0].strip(); tags = [t.strip() for t in bl[1].split(",") if t.strip()]
        thumb = media / f"{pfx}_thumb.png"
        p = {"kind": "full", "ai_generated": True, "video": str(media / FULL[key]), "title": title,
             "description": desc, "tags": tags, "hashtags": [], "thumbnail": str(thumb) if thumb.exists() else None,
             "schedule": sched[FULL[key]],
             "platforms": {k: v for k, v in {"youtube": {"privacy": "public", "category_id": "27", "language": "hi"},
                           "facebook": {"title": title}}.items() if k in FULL_PLATFORMS.get(key, ["youtube", "facebook"])}}
        json.dump(p, open(out / f"{pfx}_full.json", "w"), ensure_ascii=False, indent=2)
print(sorted(x.name for x in out.glob("*.json")))
