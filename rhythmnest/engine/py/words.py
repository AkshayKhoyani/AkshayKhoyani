"""vo/*.json से words.js (OFF, DUR, TOTAL, WORDS) और timing.json बनाता है। gaps = बिना आवाज़ वाले सीन (सेकंड)।"""
import json
import cfg
c = cfg.load(); GAPS = c.get("gaps", {}); LEAD, TAIL = .4, .7
OFF = {}; DUR = {}; WD = {}; t = 0
for k in cfg.order(c):
    if k in GAPS: d = float(GAPS[k])
    else:
        d = LEAD + cfg.dur(f"vo/{k}.mp3") + TAIL
        a = json.load(open(f"vo/{k}.json")); ws = []; cur = None
        for ch, s in zip(a["characters"], a["character_start_times_seconds"]):
            if ch in " \n":
                if cur: ws.append(cur); cur = None
                continue
            if cur is None: cur = ["", round(s, 2)]
            cur[0] += ch
        if cur: ws.append(cur)
        WD[k] = ws
    OFF[k] = round(t, 3); DUR[k] = round(d, 3); t += d
open("words.js", "w").write(f"const OFF={json.dumps(OFF)};\nconst DUR={json.dumps(DUR)};\nconst TOTAL={t:.3f};\nconst WORDS={json.dumps(WD, ensure_ascii=False)};\n")
json.dump({"OFF": OFF, "DUR": DUR, "TOTAL": t}, open("timing.json", "w"))
print("TOTAL", round(t, 1), "sec"); 
for k, ws in WD.items(): print(k, " ".join(f"{w}@{s}" for w, s in ws))
