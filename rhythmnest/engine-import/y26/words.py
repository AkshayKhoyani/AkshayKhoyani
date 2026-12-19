import json,subprocess
ORDER=["S01","S02"]+[f"S{i:02d}" for i in range(3,14)]
def dur(f): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]))
OFF={};DUR={};WD={};t=0
for k in ORDER:
    if k=="S02": d=8.0
    else:
        d=0.4+dur(f"vo/{k}.mp3")+0.7
        a=json.load(open(f"vo/{k}.json")); ws=[];cur=None
        for c,s in zip(a["characters"],a["character_start_times_seconds"]):
            if c in " \n":
                if cur: ws.append(cur);cur=None
                continue
            if cur is None: cur=[ "",round(s,2)]
            cur[0]+=c
        if cur: ws.append(cur)
        WD[k]=ws
    OFF[k]=round(t,3);DUR[k]=round(d,3);t+=d
open("mg/words.js","w").write(f"const OFF={json.dumps(OFF)};\nconst DUR={json.dumps(DUR)};\nconst TOTAL={t:.3f};\nconst WORDS={json.dumps(WD,ensure_ascii=False)};\n")
json.dump({"OFF":OFF,"DUR":DUR,"TOTAL":t},open("timing.json","w"))
print(OFF,t)
for k,ws in WD.items(): print(k," ".join(f"{w}@{s}" for w,s in ws))
