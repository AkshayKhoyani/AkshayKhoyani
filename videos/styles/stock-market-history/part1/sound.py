"""Cinematic score + sound design for Part 1 (all synthesized, royalty-free).
Usage: python3 sound.py <out.wav> <total_seconds>
"""
import sys, wave, json
import numpy as np
SR = 44100; out = sys.argv[1]; DUR = float(sys.argv[2]); N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(7)
L = np.zeros(N); Rr = np.zeros(N)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, a):  # one-pole lowpass, a in (0,1)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += a * (x[i] - acc); y[i] = acc
    return y
def env_at(a, b, fi=1.0, fo=1.0):
    e = np.zeros(N); i0, i1 = int(a * SR), min(N, int(b * SR)); seg = np.arange(i1 - i0) / SR
    e[i0:i1] = np.minimum(1, seg / fi) * np.minimum(1, (b - a - seg) / fo); return np.clip(e, 0, 1)
def add(sig, start, gain=1.0, pan=0.0):
    i0 = int(start * SR); n = min(len(sig), N - i0)
    if n <= 0: return
    L[i0:i0 + n] += sig[:n] * gain * (1 - max(0, pan)); Rr[i0:i0 + n] += sig[:n] * gain * (1 + min(0, pan))
# ---------- score: D minor -> warm D major at the end ----------
def pad(notes, a, b, g=0.06, bright=0.3):
    e = env_at(a, b, 1.5, 1.8); s = np.zeros(N)
    for m in notes:
        f = hz(m)
        for d in (-0.08, 0.0, 0.07):
            ph = 2 * np.pi * f * (1 + d / 100) * t
            s += (np.sin(ph) + bright * np.sin(2 * ph) * 0.5 + bright * 0.3 * np.sin(3 * ph)) / 3
    return s * e * g
sec = [(0, 10.2, [38, 50, 53, 57], 0.05), (10.2, 15.8, [34, 46, 50, 53], 0.06), (15.8, 25, [41, 48, 53, 57], 0.055), (25, 34.6, [36, 48, 52, 55], 0.05),
       (34.6, 46.4, [43, 50, 55, 59], 0.055), (46.4, 51, [45, 52, 57, 61], 0.06), (51, DUR, [38, 50, 54, 57, 62], 0.065)]
mus = np.zeros(N)
for a, b, notes, g in sec: mus += pad(notes, max(0, a - 0.6), min(DUR, b + 0.8), g)
# low string ostinato (pulse) in the drama sections
def pulse(m, a, b, bpm, g):
    s = np.zeros(N); beat = 60 / bpm; tt = a
    while tt < b:
        n = int(0.35 * SR); x = np.arange(n) / SR; sig = np.sin(2 * np.pi * hz(m) * x) * np.exp(-x * 7) + 0.4 * np.sin(4 * np.pi * hz(m) * x) * np.exp(-x * 10)
        i0 = int(tt * SR); k = min(n, N - i0); s[i0:i0 + k] += sig[:k]; tt += beat / 2
    return s * g
mus += pulse(38, 0.0, 10.2, 96, 0.08) + pulse(34, 10.2, 15.8, 104, 0.1) + pulse(43, 34.6, 46.4, 104, 0.06) + pulse(45, 46.4, 51, 112, 0.07)
# gentle plucked arpeggio (harpsichord-ish) for the "idea / share" sections
def pluck(m, start, g=0.05):
    n = int(1.2 * SR); x = np.arange(n) / SR; f = hz(m)
    sig = sum(np.sin(2 * np.pi * f * k * x) / k ** 1.3 for k in range(1, 7)) * np.exp(-x * 4.5); add(sig, start, g, pan=rng.uniform(-0.4, 0.4))
for base, a, b in [([65, 69, 72, 77], 15.8, 25), ([64, 67, 72, 76], 25, 34.6), ([67, 71, 74, 79], 38.6, 46.4), ([62, 66, 69, 74], 51.2, 59.5)]:
    tt, i = a + 0.2, 0
    while tt < b - 0.3: pluck(base[i % 4], tt, 0.035); tt += 0.3125; i += 1
# timpani hits + final swell
def timp(start, g=0.5, m=38):
    n = int(2.2 * SR); x = np.arange(n) / SR; f = hz(m) * (1 + 0.15 * np.exp(-x * 20))
    sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 2.6) + rng.normal(0, 1, n) * np.exp(-x * 30) * 0.3; add(sig, start, g)
for s0 in (0.05, 2.5, 10.15, 12.6, 15.7, 50.85): timp(s0, 0.45)
# ---------- sound design ----------
noise = rng.normal(0, 1, N)
storm = lp(noise, 0.04) * env_at(0, 15.9, 0.3, 0.8) * 1.4 + lp(noise, 0.25) * env_at(0, 15.9, 0.3, 0.8) * 0.12  # wind + rain hiss
gust = (np.sin(2 * np.pi * 0.23 * t) * 0.5 + 0.7)
L += storm * gust * 0.55; Rr += np.roll(storm, 900) * gust * 0.55
waves = lp(noise, 0.008) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.18 * t)) * env_at(0, 15.9, 0.5, 0.8) * 3.5
L += waves; Rr += np.roll(waves, 1500)
def thunder(start, g=0.9):
    n = int(3.2 * SR); x = np.arange(n) / SR; crack = rng.normal(0, 1, n) * np.exp(-x * 14)
    rumble = lp(rng.normal(0, 1, n), 0.01) * np.exp(-x * 1.2) * 9; add(crack * 0.5 + rumble, start, g)
for s0 in (1.15, 3.3, 10.75): thunder(s0, 0.8)
def splash(start, g=0.5):
    n = int(1.4 * SR); x = np.arange(n) / SR; sig = lp(rng.normal(0, 1, n), 0.3) * np.exp(-x * 3) * (1 - np.exp(-x * 60)); add(sig, start, g)
for s0 in (12.6, 13.4, 14.2): splash(s0, 0.35)
def clink(start, g=0.12):
    n = int(0.5 * SR); x = np.arange(n) / SR; f = rng.uniform(2800, 4200)
    sig = (np.sin(2 * np.pi * f * x) + 0.6 * np.sin(2 * np.pi * f * 2.76 * x) + 0.3 * np.sin(2 * np.pi * f * 5.4 * x)) * np.exp(-x * 14); add(sig, start, g, pan=rng.uniform(-0.5, 0.5))
for k in range(60): clink(15.9 + k * 0.15 + rng.uniform(0, 0.08), 0.06)          # coins pouring into chest
for k in range(14): clink(10.3 + k * 0.38 + rng.uniform(0, 0.1), 0.05)           # coins tumbling in the storm
for k in range(8): clink(36.1 + k * 0.09, 0.07)                                  # pouch of coins in the trade shot
# candle crackle in the share shot
for k in range(40): i0 = 25.0 + rng.uniform(0, 9.5); add(rng.normal(0, 1, 300) * np.exp(-np.arange(300) / 60), i0, 0.05)
# paper slide
add(lp(rng.normal(0, 1, int(2.2 * SR)), 0.35) * np.sin(np.linspace(0, np.pi, int(2.2 * SR))) * 0.6, 35.0, 0.25)
# crowd murmur in the exchange (formant babble)
bab = np.zeros(N)
for k in range(10):
    f = rng.uniform(140, 260); am = 0.5 + 0.5 * np.sin(2 * np.pi * rng.uniform(2, 5) * t + rng.uniform(0, 6))
    bab += np.sin(2 * np.pi * f * t + 2 * np.sin(2 * np.pi * rng.uniform(3, 6) * t)) * am * (am > 0.6)
bab = lp(bab, 0.08) * env_at(38.4, 46.6, 0.6, 0.5) * 0.05 + lp(noise, 0.06) * env_at(38.4, 46.6, 0.6, 0.5) * 0.4
L += bab; Rr += np.roll(bab, 700)
# birds + market ambience under the banyan
amb = lp(noise, 0.05) * env_at(50.9, DUR, 0.6, 1.0) * 0.35; L += amb; Rr += np.roll(amb, 500)
for k in range(10):
    s0 = 51.5 + rng.uniform(0, 7.5); n = int(0.25 * SR); x = np.arange(n) / SR; f = rng.uniform(2500, 3800) * (1 + 0.3 * np.sin(2 * np.pi * 18 * x))
    add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 9) * np.sin(np.pi * x / 0.25), s0, 0.04, pan=rng.uniform(-0.8, 0.8))
# whooshes on cuts
def whoosh(c, g=0.35):
    n = int(0.7 * SR); x = np.arange(n) / SR; e = np.sin(np.pi * x / 0.7) ** 2; sig = np.zeros(n); acc = 0; a = 0.02 + 0.25 * e
    w = rng.normal(0, 1, n)
    for i in range(n): acc += a[i] * (w[i] - acc); sig[i] = acc
    add(sig * e, c - 0.45, g)
for c in json.load(open('shots.json')):
    if c[1] > 0: whoosh(c[1], 0.3)
# magical shimmer on the map + riser into the banyan
n = int(4.4 * SR); x = np.arange(n) / SR; sh = sum(np.sin(2 * np.pi * hz(m) * x) for m in (81, 86, 88, 93)) * (x / 4.4) ** 2 * 0.03; add(sh, 46.5, 1.0)
riser = lp(rng.normal(0, 1, int(1.6 * SR)), 0.1) * np.linspace(0, 1, int(1.6 * SR)) ** 3; add(riser, 49.3, 0.5)
# logo chime
for i, m in enumerate((74, 78, 81, 86)): pluck(m, DUR - 1.45 + i * 0.07, 0.06)
L += mus; Rr += mus
st = np.stack([L, Rr], 1); st /= max(1e-6, np.abs(st).max()) / 0.85
fade = np.minimum(1, (DUR - t) / 0.4)[:, None]; st *= fade
with wave.open(out, 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('wrote', out, DUR)
