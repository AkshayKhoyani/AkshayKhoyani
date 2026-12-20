import subprocess,os
OFF=dict(S01=0,S02=39.213,S03=49.213,S04=108.546,S05=168.422,S06=207.87,S07=266.237,S08=302.404,S09=353.57,S10=395.904,S11=424.824)
DUR=dict(S01=39.213,S03=59.333,S08=51.167,S09=42.333,S10=28.92)
SH=[('1','S01','2,000 KM दूर लगी आग','आपकी जेब तक कैसे?'),
    ('2','S03','दुनिया की गर्दन','सिर्फ़ 33 KM चौड़ी!'),
    ('3','S08','तेल $69 से $114','आपकी जेब पर असर'),
    ('4','S09','ऑपरेशन ऊर्जा सुरक्षा','भारतीय नौसेना का मिशन'),
    ('5','S10','भारतीय नाविक','जिनकी बात कम होती है')]
SKIP=.15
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
os.makedirs('final/shorts',exist_ok=True)
for n,sc,t1,t2 in SH:
    d=DUR[sc]-SKIP; ev=[]
    ev.append(f"Dialogue: 1,{f(0)},{f(d)},T1,,0,0,0,,{{\\fad(150,0)\\t(0,250,\\fscx100\\fscy100)}}{t1}")
    ev.append(f"Dialogue: 1,{f(.25)},{f(d)},T2,,0,0,0,,{{\\fad(200,0)}}{t2}")
    ev.append(f"Dialogue: 1,{f(0)},{f(d)},CTA,,0,0,0,,{{\\c&H0099FF&}}पूरी डॉक्यूमेंट्री: {{\\c&HFFFFFF&}}@rythemnest-studio")
    for l in open(f'ass/{sc}.ass',encoding='utf-8'):
        if l.startswith('Dialogue:'):
            a=l.rstrip('\n').split(',',9); a[1]=f(p(a[1])-SKIP); a[2]=f(min(d,p(a[2])-SKIP)); a[3]='Sub'; ev.append(','.join(a))
    ass=f'shorts/short{n}.ass'; open(ass,'w',encoding='utf-8').write(HEAD+'\n'.join(ev)+'\n')
    ss=OFF[sc]+SKIP; out=f'final/shorts/Hormuz_Short_{n}.mp4'
    fc=("[0:v]split[a][b];[a]scale=-2:480,crop=270:480,boxblur=8:2,scale=1080:1920,eq=brightness=-0.18:saturation=1.2[bg];"
        "[b]scale=1080:608[fg];[bg][fg]overlay=0:640,"
        f"ass={ass}:fontsdir=/usr/share/fonts/truetype/noto:shaping=complex,format=yuv420p[v];"
        f"[1:a]afade=t=in:d=0.25,afade=t=out:st={d-1.2:.2f}:d=1.2[au]")
    cmd=['ffmpeg','-y','-loglevel','error','-ss',f'{ss:.3f}','-t',f'{d:.3f}','-i','shorts/clean.mp4','-ss',f'{ss:.3f}','-t',f'{d:.3f}','-i','mix/mixed.wav',
         '-filter_complex',fc,'-map','[v]','-map','[au]','-c:v','libx264','-preset','medium','-crf','20','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',out]
    subprocess.run(cmd,check=True); print(out,round(d,1))
