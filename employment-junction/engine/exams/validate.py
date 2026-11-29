"""Check exam data + notes files before publishing. Usage: python3 engine/exams/validate.py [slug ...]"""
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
MOCK = json.load(open(os.path.join(HERE, "..", "mock", "MOCK_INDEX_V2.json")))["items"]
KEYS = {x["exam_key"] for x in MOCK if x.get("exam_key")} | {"neet-ug", "jee-main"}
TOPICS = {x["title"].split(" Mock Test")[0].split(" Questions")[0] for x in MOCK if x["kind"] in ("topic", "state")}
GROUPS = {"UPSC & State PSC", "SSC", "Banking", "Railway", "Defence", "Teaching", "Police", "Entrance Exams"}
REQ = ["slug", "name", "short", "group", "order", "body", "website", "tagline", "about", "eligibility", "stages", "syllabus", "strategy", "books", "faqs", "sources"]
RISKY = re.compile(r"\b(\d{1,3}(,\d{3})+|\d{4,})\s+(vacancies|posts|seats)\b", re.I)


def check(path):
    p, w = [], []
    d = json.load(open(path))
    for k in REQ:
        if not d.get(k):
            p.append(f"missing {k}")
    if d.get("group") not in GROUPS:
        p.append(f"bad group {d.get('group')}")
    if os.path.basename(path)[:-5] != d.get("slug"):
        p.append("file name != slug")
    for k in d.get("mock_exam_keys", []):
        if k not in KEYS:
            p.append(f"unknown mock_exam_key {k}")
    for t in d.get("mock_topics", []):
        if t not in TOPICS:
            w.append(f"no topic test named {t!r} (ignored)")
    if len(d.get("about", [])) < 2:
        w.append("about < 2 paragraphs")
    units = sum(len(b.get("units", [])) for b in d.get("syllabus", []))
    if units < 5:
        w.append(f"syllabus has only {units} units")
    if len(d.get("faqs", [])) < 5:
        w.append("fewer than 5 faqs")
    txt = json.dumps(d, ensure_ascii=False)
    for m in RISKY.finditer(txt):
        w.append(f"check number: …{txt[max(0, m.start() - 60):m.end() + 10]}…")
    notes = sorted(glob.glob(os.path.join(HERE, "notes", d["slug"], "*.json")))
    for n in notes:
        nd = json.load(open(n))
        for k in ("id", "title", "intro", "sections"):
            if not nd.get(k):
                p.append(f"note {os.path.basename(n)} missing {k}")
        if nd.get("id") != os.path.basename(n)[:-5]:
            p.append(f"note {os.path.basename(n)} id mismatch")
    return d.get("slug"), units, len(notes), p, w


def main():
    files = [os.path.join(HERE, "data", f"{s}.json") for s in sys.argv[1:]] or sorted(glob.glob(os.path.join(HERE, "data", "*.json")))
    bad = 0
    for f in files:
        try:
            slug, units, notes, p, w = check(f)
        except Exception as e:  # noqa: BLE001
            print("ERROR", f, e); bad += 1; continue
        print(f"{'OK ' if not p else 'BAD'} {slug}: {units} syllabus units, {notes} notes" + ("".join(f"\n   ✗ {x}" for x in p)) + ("".join(f"\n   · {x}" for x in w)))
        bad += bool(p)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
