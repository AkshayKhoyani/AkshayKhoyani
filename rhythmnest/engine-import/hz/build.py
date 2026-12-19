import json, subprocess, os, sys, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import mixtext

H = os.path.dirname(os.path.abspath(__file__))
os.chdir(H)
FPS, LEAD, TAIL, XF = 30, 0.4, 0.7, 0.8
FB = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf"
FR = "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf"
os.makedirs("seg", exist_ok=True); os.makedirs("ov", exist_ok=True); os.makedirs("ass", exist_ok=True)
shots = list(json.load(open("shots.json")))
narr = json.load(open("narration.json"))
ORDER = ["S01", "S02"] + [f"S{i:02d}" for i in range(3, 15)]

def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())

# ---------- stat overlays: (scene, keyword, text, seconds or None=until next/end, style)
STATS = [
    ("S03", "तैंतीस", "सबसे पतला हिस्सा: सिर्फ़ 33 किमी", 6, "s"),
    ("S03", "पाँचवाँ", "दुनिया का करीब 20% तेल यहीं से", 6, "s"),
    ("S04", "1980", "1980–1988 : टैंकर वॉर", 6, "s"),
    ("S04", "दो सौ नब्बे", "290 बेगुनाहों की जान गई", 5, "s"),
    ("S06", "28 फ़रवरी", "28 फ़रवरी 2026 — अमेरिका-इज़राइल का हमला", None, "t"),
    ("S06", "अप्रैल", "अप्रैल — ईरानी बंदरगाहों की घेराबंदी", None, "t"),
    ("S06", "जून", "जून — समझौता, घेराबंदी हटी", None, "t"),
    ("S06", "जुलाई", "जुलाई — समझौता टूटा", None, "t"),
    ("S06", "दिसंबर", "दिसंबर — एक दिन में 8 टैंकरों पर हमला", None, "t"),
    ("S07", "पचासी", "85–90% कच्चा तेल आयात", 6, "s"),
    ("S07", "आधे से", "2026 की शुरुआत: 52% होर्मुज़ से", 6, "s"),
    ("S08", "उनहत्तर", "फ़रवरी : $69 प्रति बैरल", None, "s"),
    ("S08", "एक सौ चौदह", "अप्रैल : $114+ प्रति बैरल", 6, "r"),
    ("S09", "16 मार्च", "16 मार्च — LPG टैंकर 'शिवालिक' मुंद्रा पहुँचा", 7, "s"),
    ("S09", "ऑपरेशन", "ऑपरेशन ऊर्जा सुरक्षा", None, "b"),
    ("S11", "विशाखापत्तनम", "रणनीतिक तेल भंडार: विशाखापत्तनम • मंगलुरु • पादुर", 7, "s"),
    ("S13", "तैंतीस", "33 किमी", 4, "b"),
    ("S14", "सब्सक्राइब", "SUBSCRIBE", None, "sub"),
]

def stat_png(path, text, style):
    W, Hh = 1920, 1080
    img = Image.new("RGBA", (W, Hh), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if style == "sub":
        tw = mixtext.width(d, text, 64)
        bw, bh = tw + 140, 120
        x, y = (W - bw) / 2, 120
        d.rounded_rectangle([x, y, x + bw, y + bh], 24, fill=(220, 20, 30, 240))
        mixtext.draw(d, (x + 70, y + bh / 2), text, 64, "white")
        t2 = "लाइक • शेयर • कमेंट"
        mixtext.draw(d, ((W - mixtext.width(d, t2, 40)) / 2, y + bh + 50), t2, 40, "white", stroke_width=3, stroke_fill="black")
    else:
        size = 84 if style == "b" else 54
        tw = mixtext.width(d, text, size)
        bw, bh = tw + 80, size * 2
        x, y = (W - bw) / 2, 70
        acc = {"s": (255, 176, 32), "t": (80, 190, 255), "r": (255, 70, 60), "b": (255, 176, 32)}[style]
        d.rounded_rectangle([x, y, x + bw, y + bh], 18, fill=(10, 14, 22, 205))
        d.rectangle([x, y + 10, x + 10, y + bh - 10], fill=acc + (255,))
        mixtext.draw(d, (x + 45, y + bh / 2 + 2), text, size, acc if style in "rb" else (255, 255, 255))
    img.save(path)

def align(k):
    a = json.load(open(f"vo/{k}.json"))
    return a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]

def stats_for(k, D):
    ch, st, en = align(k)
    s = "".join(ch)
    items = []
    for i, (sc, kw, txt, sec, sty) in enumerate([x for x in STATS if x[0] == k]):
        idx = s.find(kw)
        assert idx >= 0, (k, kw)
        items.append([LEAD + st[idx], sec, txt, sty])
    out = []
    for i, (t0, sec, txt, sty) in enumerate(items):
        nxt = items[i + 1][0] - 0.2 if i + 1 < len(items) else D - 0.3
        t1 = min(t0 + sec, nxt) if sec else nxt
        p = f"ov/{k}_{i}.png"; stat_png(p, txt, sty)
        out.append((p, t0, t1))
    return out

# ---------- subtitles
def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def make_ass(k, path):
    ch, st, en = align(k)
    words, cur = [], None
    for c, a, b in zip(ch, st, en):
        if c in " \n":
            if cur: words.append(cur); cur = None
            if c == "\n" and words: words[-1]["brk"] = True
            continue
        if cur is None: cur = {"t": "", "a": a, "b": b, "brk": False}
        cur["t"] += c; cur["b"] = b
    if cur: words.append(cur)
    P = ("।", "?", "...", ",", "!", "\"")
    _f = ImageFont.truetype(FB, 58)
    L = lambda ws: _f.getlength(" ".join(x["t"] for x in ws)) / 29.0
    cues, line = [], []
    for w in words:
        if line and L(line + [w]) > 50:
            cut = max([i for i, x in enumerate(line) if x["t"].endswith(P) and L(line[:i + 1]) >= 10] or [-1])
            if 0 <= cut < len(line) - 1:
                cues.append(line[:cut + 1]); line = line[cut + 1:]
            else:
                cues.append(line); line = []
        line.append(w)
        if w["brk"] or (w["t"].endswith(P) and L(line) >= 16):
            cues.append(line); line = []
    if line: cues.append(line)
    ev = []
    for i, c in enumerate(cues):
        t0 = c[0]["a"] + LEAD
        t1 = c[-1]["b"] + LEAD + 0.15
        if i + 1 < len(cues):
            n0 = cues[i + 1][0]["a"] + LEAD
            if n0 - t1 < 0.35: t1 = n0 - 0.02
        txt = " ".join(x["t"] for x in c).replace("...", "…").strip("…, ")
        ev.append(f"Dialogue: 0,{ts(t0)},{ts(t1)},Sub,,0,0,0,,{txt}")
    hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Noto Sans Devanagari,58,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,3.5,2,2,120,120,70,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    open(path, "w").write(hdr + "\n".join(ev) + "\n")

# ---------- Ken Burns clip filter
MOVES = ["l2r", "zin", "r2l", "t2b", "zout", "b2t"]
def kb(i, d, idx):
    m = MOVES[idx % len(MOVES)]
    n = int(round(d * FPS))
    base = f"[{i}:v]scale=2304:1296:flags=lanczos,setsar=1,fps={FPS}"
    p = f"(n/{n})"
    if m == "l2r": c = f"crop=1920:1080:x='384*{p}':y=108"
    elif m == "r2l": c = f"crop=1920:1080:x='384*(1-{p})':y=108"
    elif m == "t2b": c = f"crop=1920:1080:x=192:y='216*{p}'"
    elif m == "b2t": c = f"crop=1920:1080:x=192:y='216*(1-{p})'"
    elif m == "zin":
        return (f"[{i}:v]trim=end_frame=1,scale=3840:2160:flags=lanczos,setsar=1,zoompan=z='1+0.15*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={FPS}[v{i}]")
    else:
        return (f"[{i}:v]trim=end_frame=1,scale=3840:2160:flags=lanczos,setsar=1,zoompan=z='1.15-0.15*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={FPS}[v{i}]")
    return base + "," + c + f",trim=end_frame={n}[v{i}]"

def build_scene(k, idx0):
    out = f"seg/{k}.mp4"
    if os.path.exists(out) and "-f" not in sys.argv: return out
    imgs = [f"img/{s}.png" for s in shots if s.startswith(k + "_")]
    vo = f"vo/{k}.mp3"
    D = LEAD + dur(vo) + TAIL
    n = len(imgs)
    d = (D + (n - 1) * XF) / n
    cmd = ["ffmpeg", "-y", "-v", "error"]
    for im in imgs:
        cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{d + 0.1:.3f}", "-i", im]
    ovs = stats_for(k, D)
    for p, _, _ in ovs: cmd += ["-loop", "1", "-framerate", str(FPS), "-t", f"{D:.3f}", "-i", p]
    cmd += ["-i", vo]
    fc = [kb(i, d, idx0 + i) for i in range(n)]
    last = "v0"; off = 0
    for i in range(1, n):
        off += d - XF
        fc.append(f"[{last}][v{i}]xfade=transition=fade:duration={XF}:offset={off:.3f}[x{i}]")
        last = f"x{i}"
    for j, (p, t0, t1) in enumerate(ovs):
        ii = n + j
        fc.append(f"[{ii}:v]format=rgba,fade=t=in:st={t0:.2f}:d=0.35:alpha=1,fade=t=out:st={t1 - 0.35:.2f}:d=0.35:alpha=1[o{j}]")
        fc.append(f"[{last}][o{j}]overlay=0:0:enable='between(t,{t0:.2f},{t1:.2f})':shortest=0[y{j}]")
        last = f"y{j}"
    assp = f"ass/{k}.ass"; make_ass(k, assp)
    fc.append(f"[{last}]ass={assp}:fontsdir=/usr/share/fonts/truetype/noto:shaping=complex,fade=t=in:st=0:d=0.3,fade=t=out:st={D - 0.3:.3f}:d=0.3,trim=duration={D:.3f},format=yuv420p[vout]")
    ai = n + len(ovs)
    fc.append(f"[{ai}:a]aresample=48000,adelay={int(LEAD * 1000)}:all=1,apad,atrim=duration={D:.3f},aformat=channel_layouts=stereo[aout]")
    cmd += ["-filter_complex", ";".join(fc), "-map", "[vout]", "-map", "[aout]",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out]
    subprocess.run(cmd, check=True)
    return out

def build_title():
    out = "seg/S02.mp4"
    if os.path.exists(out) and "-f" not in sys.argv: return out
    bg = Image.open("img/S03_01.png").convert("RGB").filter(ImageFilter.GaussianBlur(3))
    bg = Image.blend(bg, Image.new("RGB", bg.size, (0, 0, 0)), 0.55)
    bg.save("ov/title_bg.png")
    t = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    f1 = ImageFont.truetype(FB, 190); f2 = ImageFont.truetype(FB, 72); f3 = ImageFont.truetype(FR, 40)
    d.text((960, 440), "होर्मुज़", font=f1, fill=(255, 255, 255), anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.rectangle([760, 575, 1160, 581], fill=(255, 176, 32))
    d.text((960, 660), "दुनिया की गर्दन", font=f2, fill=(255, 176, 32), anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
    d.text((960, 760), "एक डॉक्यूमेंट्री", font=f3, fill=(220, 220, 220), anchor="mm")
    t.save("ov/title_txt.png")
    D = 10; n = D * FPS
    fc = (f"[0:v]trim=end_frame=1,scale=3840:2160,zoompan=z='1+0.08*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={FPS}[b];"
          f"[1:v]format=rgba,fade=t=in:st=1:d=1.2:alpha=1,fade=t=out:st=8.3:d=1:alpha=1[t];"
          f"[b][t]overlay=0:0,fade=t=in:st=0:d=0.6,fade=t=out:st={D - 0.5}:d=0.5,trim=duration={D},format=yuv420p[v]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS), "-t", str(D), "-i", "ov/title_bg.png",
                    "-loop", "1", "-framerate", str(FPS), "-t", str(D), "-i", "ov/title_txt.png",
                    "-f", "lavfi", "-t", str(D), "-i", "anullsrc=r=48000:cl=stereo",
                    "-filter_complex", fc, "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                    "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", out], check=True)
    return out

if __name__ == "__main__":
    which = [a for a in sys.argv[1:] if a.startswith("S")] or ORDER
    idx = {}
    c = 0
    for k in ORDER:
        idx[k] = c; c += len([s for s in shots if s.startswith(k + "_")])
    for k in which:
        print("build", k, flush=True)
        build_title() if k == "S02" else build_scene(k, idx[k])
