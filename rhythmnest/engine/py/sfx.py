"""cues.json (render.js cues) से sfx.wav — सारी आवाज़ें numpy से बनती हैं, कोई API नहीं।"""
import numpy as np, json, wave
SR=48000; rng=np.random.default_rng(7)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*np.exp(-t/d)
def noise(n): return rng.standard_normal(n)
def lp(x,k):  # simple one-pole lowpass, k in (0,1)
    y=np.empty_like(x); s=0.0
    for i in range(len(x)): s+=k*(x[i]-s); y[i]=s
    return y
def sweep(n,f0,f1): f=np.geomspace(f0,f1,n); return np.sin(2*np.pi*np.cumsum(f)/SR)
def S(sec): return int(sec*SR)
def boom():
    n=S(2.5); x=sweep(n,90,32)*env(n,.005,.55)*1.0 + lp(noise(n),.02)*env(n,.002,.35)*2.5
    return x
def hit():
    n=S(1.2); return sweep(n,140,45)*env(n,.002,.18) + lp(noise(n),.08)*env(n,.001,.08)*1.5
def slam(): return boom()*0.8+np.pad(hit(),(0,S(1.3)))*0.8
def whoosh(dur=.9):
    n=S(dur); t=np.linspace(0,1,n); e=np.sin(np.pi*t)**2
    x=noise(n); y=np.empty(n); s=0.0
    k=.02+.25*e
    for i in range(n): s+=k[i]*(x[i]-s); y[i]=s
    return y*e*3
def swoosh(): return whoosh(.55)*.8
def blip():
    n=S(.25); return (np.sin(2*np.pi*1200*np.arange(n)/SR)*.6+np.sin(2*np.pi*1800*np.arange(n)/SR)*.3)*env(n,.002,.05)
def tick():
    n=S(.6); o=np.zeros(n)
    for j in range(6):
        m=S(.03); i=S(j*.09); o[i:i+m]+=noise(m)*env(m,.0005,.006)*.8
    return o
def beep():
    n=S(.5); t=np.arange(n)/SR; return np.sin(2*np.pi*880*t)*((t%0.25)<.12)*.4*np.exp(-t*2)
def rise():
    n=S(2.2); t=np.linspace(0,1,n); return (sweep(n,200,1600)*.3+lp(noise(n),.15)*.6)*t**2
def launch():
    n=S(1.0); t=np.linspace(0,1,n); return lp(noise(n),.12)*(1-t)*np.minimum(1,t*20)*1.4
def glitch():
    n=S(.6); x=np.sign(np.sin(2*np.pi*np.repeat(rng.uniform(80,900,30),n//30+1)[:n]*np.arange(n)/SR))*.35
    return x*(rng.random(n)>.3)
def alarm():
    n=S(1.6); t=np.arange(n)/SR; return np.sin(2*np.pi*(600+200*np.sign(np.sin(2*np.pi*2.5*t)))*t)*.25*np.exp(-t)
def click():
    n=S(.15); return noise(n)*env(n,.0005,.01)*.9
def ring():
    n=S(2.4); t=np.arange(n)/SR; return (np.sin(2*np.pi*440*t)+np.sin(2*np.pi*480*t))*.18*((t%1.2)<.8)*np.minimum(1,t*30)
def gavel():
    n=S(1.4); t=np.arange(n)/SR
    w=(np.sin(2*np.pi*190*t)*.7+np.sin(2*np.pi*410*t)*.4+np.sin(2*np.pi*760*t)*.25)*np.exp(-t/.09)
    w+=lp(noise(n),.35)*env(n,.0003,.012)*2.2
    e=np.zeros(n); e[S(.09):S(.09)+S(.5)]=w[:S(.5)]*.35; w=w+e
    return w+sweep(n,110,40)*env(n,.002,.25)*.8
def cash():
    n=S(.7); t=np.arange(n)/SR; o=np.zeros(n)
    for j,f in enumerate([2600,3300,4100,5200]):
        i=S(j*.035); m=n-i; tt=np.arange(m)/SR; o[i:]+=np.sin(2*np.pi*f*tt)*np.exp(-tt/.12)*.4
    return o+noise(n)*env(n,.0005,.01)*.4
F=dict(gavel=gavel,cash=cash,boom=boom,hit=hit,slam=slam,whoosh=whoosh,swoosh=swoosh,blip=blip,tick=tick,beep=beep,rise=rise,launch=launch,glitch=glitch,alarm=alarm,click=click,ring=ring)
cache={k:f() for k,f in F.items()}
for k in cache: cache[k]=cache[k]/max(1e-9,np.abs(cache[k]).max())
TOT=json.load(open('timing.json'))['TOTAL']; out=np.zeros(S(TOT)+S(3))
G=dict(gavel=1.0,cash=.28,boom=.9,hit=.6,slam=1,whoosh=.5,swoosh=.35,blip=.3,tick=.35,beep=.3,rise=.5,launch=.5,glitch=.5,alarm=.35,click=.6,ring=.4)
last={}
for c in json.load(open('cues.json')):
    k=c['type']; t=c['t']
    if t<0 or (k in last and t-last[k]<.12): continue
    last[k]=t; x=cache[k]*G[k]*c.get('vol',1); i=S(t); out[i:i+len(x)]+=x
out=np.tanh(out*.9)*.7
with wave.open('sfx.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes())
print('ok',len(out)/SR)
