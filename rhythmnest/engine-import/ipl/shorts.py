import subprocess,os,sys
os.chdir('/tmp/claude-0/s/635016262356/scratchpad/ipl')
OFF=dict(S01=0,S04=123.18,S05=211.398,S07=330.235,S09=460.095)
DUR=dict(S01=40.25,S04=87.12,S05=62.41,S07=81.74,S09=36.78)
SH=[('1','S01','₹28 करोड़ की बोली!','पर सिर्फ़ 8 गेंदें फेंकी थीं'),
    ('2','S04','बोली की जंग','₹2 करोड़ से ₹28 करोड़'),
    ('3','S05','₹10 करोड़ कहाँ गए?','28 नहीं, सिर्फ़ 18!'),
    ('4','S07','₹30 लाख से ₹19.75 करोड़','20 साल का लड़का!'),
    ('5','S09','जिनका नाम नहीं बिका','बड़े नाम, कोई ख़रीदार नहीं')]
def p(s): h,m,x=s.split(':'); return int(h)*3600+int(m)*60+float(x)
def f(t): t=max(0,t); h=int(t//3600); m=int(t%3600//60); s=t%60; return f"{h}:{m:02d}:{s:05.2f}"
HEAD="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: T1,Noto Sans Devanagari,104,&H0000D4FF,&H000000FF,&H00000000,&HAA000000,-1,0,0,0,100,100,0,0,1,9,5,8,40,40,250,1
Style: T2,Noto Sans Devanagari,74,&H00FFFFFF,&H000000FF,&H000000E6,&H000000E6,-1,0,0,0,100,100,0,0,3,16,0,8,40,40,410,1
Style: Sub,Noto Sans Devanagari,68,&H00FFFFFF,&H000000FF,&H00000000,&HAA000000,-1,0,0,0,100,100,0,0,1,6,3,8,60,60,1300,1
Style: CTA,Noto Sans Devanagari,46,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,4,2,8,40,40,1500,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

subs=[l.rstrip('\n').split(',',9) for l in open('subs.ass',encoding='utf-8') if l.startswith('Dialogue:')]
only=sys.argv[1:]
for n,sc,t1,t2 in SH:
    if only and n not in only: continue
    ss=OFF[sc]+.25; d=DUR[sc]+.4+.7-.25; ev=[]
    ev.append(f"Dialogue: 1,{f(0)},{f(d)},T1,,0,0,0,,{{\\fad(150,0){'\\fs78' if len(t1)>16 else ''}}}{t1}")
    ev.append(f"Dialogue: 1,{f(.25)},{f(d)},T2,,0,0,0,,{{\\fad(200,0)}}{t2}")
    ev.append(f"Dialogue: 1,{f(0)},{f(d)},CTA,,0,0,0,,{{\\c&H4ACFFF&}}पूरी डॉक्यूमेंट्री: {{\\c&HFFFFFF&}}@rythemnest-studio")
    for a in subs:
        st,en=p(a[1])-ss,p(a[2])-ss
        if en<=0 or st>=d: continue
        b=list(a); b[1]=f(st); b[2]=f(min(d,en)); b[3]='Sub'; ev.append(','.join(b))
    ass=f'shorts/short{n}.ass'; open(ass,'w',encoding='utf-8').write(HEAD+'\n'.join(ev)+'\n')
    out=f'final/shorts/IPL2027_Short_{n}.mp4'
    fc=("[0:v]split[a][b];[a]scale=-2:480,crop=270:480,boxblur=8:2,scale=1080:1920,eq=brightness=-0.18:saturation=1.2[bg];"
        "[b]scale=1080:608[fg];[bg][fg]overlay=0:640,"
        f"ass={ass}:fontsdir=/usr/share/fonts/truetype/noto:shaping=complex,format=yuv420p[v];"
        f"[1:a]afade=t=in:d=0.25,afade=t=out:st={d-1.2:.2f}:d=1.2[au]")
    cmd=['ffmpeg','-y','-loglevel','error','-ss',f'{ss:.3f}','-t',f'{d:.3f}','-i','render/video.mp4','-ss',f'{ss:.3f}','-t',f'{d:.3f}','-i','mix.wav',
         '-filter_complex',fc,'-map','[v]','-map','[au]','-c:v','libx264','-preset','medium','-crf','20','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',out]
    subprocess.run(cmd,check=True); print(out,round(d,1))
