"""subs.ass (हिंदी सबटाइटल), voice.wav, music.wav और mix.wav (−14 LUFS) बनाता है।"""
import json, subprocess, re, sys, os
from PIL import ImageFont
import cfg
CFG=cfg.load()
FB="/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"; LEAD=.4
TM=cfg.timing(); OFF=TM['OFF']; TOTAL=TM['TOTAL']
KS=[k for k in OFF if k not in CFG.get('gaps',{})]
def ts(t):
    t=max(0,t); h=int(t//3600); m=int(t%3600//60); s=t%60; return f"{h}:{m:02d}:{s:05.2f}"
_f=ImageFont.truetype(FB,58); L=lambda ws: _f.getlength(" ".join(x["t"] for x in ws))/29.0
P=("।","?","...",",","!","\"")
ev=[]
for k in KS:
    a=json.load(open(f'vo/{k}.json')); ch,st,en=a["characters"],a["character_start_times_seconds"],a["character_end_times_seconds"]
    words,cur=[],None
    for c,x,y in zip(ch,st,en):
        if c in " \n":
            if cur: words.append(cur); cur=None
            if c=="\n" and words: words[-1]["brk"]=True
            continue
        if cur is None: cur={"t":"","a":x,"b":y,"brk":False}
        cur["t"]+=c; cur["b"]=y
    if cur: words.append(cur)
    cues,line=[],[]
    for w in words:
        if line and L(line+[w])>46:
            cut=max([i for i,x in enumerate(line) if x["t"].endswith(P) and L(line[:i+1])>=10] or [-1])
            if 0<=cut<len(line)-1: cues.append(line[:cut+1]); line=line[cut+1:]
            else: cues.append(line); line=[]
        line.append(w)
        if w["brk"] or (w["t"].endswith(P) and L(line)>=16): cues.append(line); line=[]
    if line: cues.append(line)
    base=OFF[k]+LEAD
    for i,c in enumerate(cues):
        t0=c[0]["a"]+base; t1=c[-1]["b"]+base+.15
        if i+1<len(cues):
            n0=cues[i+1][0]["a"]+base
            if n0-t1<.35: t1=n0-.02
        txt=" ".join(x["t"] for x in c).replace("...","…").strip("…, ")
        ev.append(f"Dialogue: 0,{ts(t0)},{ts(t1)},Sub,,0,0,0,,{txt}")
hdr="""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Noto Sans Devanagari,54,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,3.5,2,2,120,120,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
open('subs.ass','w').write(hdr+"\n".join(ev)+"\n")
# voice track
cmd=['ffmpeg','-y','-v','error']
for k in KS: cmd+=['-i',f'vo/{k}.mp3']
fc=[f"[{i}:a]aresample=48000,aformat=channel_layouts=mono,adelay={int((OFF[k]+LEAD)*1000)}[a{i}]" for i,k in enumerate(KS)]
fc.append("".join(f"[a{i}]" for i in range(len(KS)))+f"amix=inputs={len(KS)}:normalize=0,apad,atrim=duration={TOTAL+1:.3f}[v]")
subprocess.run(cmd+['-filter_complex',";".join(fc),'-map','[v]','voice.wav'],check=True)
# music bed: (file, src_start, src_end, dest_start)
def auto_seg():
    # ट्रैक बारी-बारी से, हर जोड़ पर 2 सेकंड का crossfade
    tr=sorted(CFG['music']['prompts']); seg=[]; d=0.0; i=0
    while d<TOTAL+1:
        f=tr[i%len(tr)]; L=cfg.dur(f'music/{f}.mp3'); a=0 if i<len(tr) else min(30,L/3); b=min(L,a+(TOTAL+1-d)+2.5)
        seg.append((f,a,b,d)); d+=b-a-2.0; i+=1
    return seg
SEG=[tuple(x) for x in CFG['music'].get('seg') or auto_seg()]
cmd=['ffmpeg','-y','-v','error']
for f,_,_,_ in SEG: cmd+=['-i',f'music/{f}.mp3']
fc=[]
for i,(f,a,b,d) in enumerate(SEG):
    du=b-a; fi=0 if i==0 else 2.0
    fc.append(f"[{i}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,afade=t=in:d={max(fi,.01)},afade=t=out:st={du-2.5}:d=2.5,adelay={int(d*1000)}:all=1[m{i}]")
fc.append("".join(f"[m{i}]" for i in range(len(SEG)))+f"amix=inputs={len(SEG)}:normalize=0,atrim=duration={TOTAL+1:.3f}[m]")
subprocess.run(cmd+['-filter_complex',";".join(fc),'-map','[m]','music.wav'],check=True)
# mix
fc=("[1:a]volume=0.5[mu];[0:a]asplit=2[v1][v2];[mu][v1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=450[duck];"
    "[2:a]aformat=channel_layouts=stereo,volume=0.55[sx];[v2]aformat=channel_layouts=stereo,volume=1.15[vv];"
    f"[vv][duck][sx]amix=inputs=3:normalize=0,afade=t=out:st={TOTAL-2:.2f}:d=2,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[o]")
subprocess.run(['ffmpeg','-y','-v','error','-i','voice.wav','-i','music.wav','-i','sfx.wav','-filter_complex',fc,'-map','[o]','-ar','48000','mix.wav'],check=True)
print('done',len(ev))
