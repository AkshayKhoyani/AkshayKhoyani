// 7 Dec 2026: "Reliance kitna bada hai?" custom explainer (user: NEWS CITY nahi, is topic ke liye unique visuals).
// Look: premium dark navy + gold "empire" board. Scenes: balance scale (mcap vs Morocco GDP), podium (#1 RIL, #2 Jio),
// profit counter, live donut of segment EBITDA (O2C / Jio / Retail / O&G / Media), new energy, 2005 split, portfolio CTA.
// Facts: RESEARCH.md / SOURCES.md. No real logos (text only). Junction Bhai drawn in code (engine/mascot.js).
import { mascot } from '/engine/mascot.js';
import { engagement } from '/engine/engage.js';
const W = 1080, H = 1920;
const tl = await (await fetch('./timeline.json')).json();
const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out'; document.body.appendChild(out);
const x = out.getContext('2d');
const ff = (fam, url, weight = '400') => new FontFace(fam, `url(${url})`, { weight }).load().then(f => document.fonts.add(f));
await Promise.all([
  ff('Anton', '/engine/node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2'),
  ...['900', '800', '700', '500'].map(w => document.fonts.load(`${w} 40px Inter`)),
  document.fonts.load('40px "Noto Color Emoji"', '🌍🇲🇦🇱🇰🏆👶💰🛢️📱🛒⛽📺☀️🔋⚡👇🔔👀😮✂️🤔'),
]);
const L = (u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }));
const logo = await L('/brand/logo-dark.png'), mark = await L('/brand/logo-transparent.png');
// Junction Bhai via a tiny fj shim (registered further below)
const fj = { overlays: [], ctx: x };
const total = tl.total;

// ---------- helpers ----------
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pr = (t, a, b) => cl((t - a) / (b - a));
const eo = v => 1 - Math.pow(1 - v, 3), eio = v => v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const eb = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const LS = i => tl.lines[i].start, LE = i => tl.lines[i].end;
const wt = (i, key, d = 0) => { const w = tl.lines[i].words.find(w => w.w.toLowerCase().replace(/[^a-z0-9₹%.$]/g, '').startsWith(key.toLowerCase())); return w ? w.s : LS(i) + d * (LE(i) - LS(i)); };
const rnd = (() => { let s = 91; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
function rr(X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
const AN = s => `400 ${s}px Anton, "Noto Color Emoji", sans-serif`, IN = (w, s) => `${w} ${s}px Inter, "Noto Color Emoji", sans-serif`;
function TX(s, X, Y, o = {}) {
  const { font = AN(100), c = '#fff', a = 'center', sc = 1, alpha = 1, rot = 0, maxW = 1000, ls = 0, glow = 0 } = o;
  if (sc <= 0 || alpha <= 0) return;
  x.save(); x.globalAlpha *= cl(alpha); x.font = font; if (ls) x.letterSpacing = ls + 'px';
  let k = 1; const m = x.measureText(s).width; if (m > maxW) k = maxW / m;
  x.translate(X, Y); x.rotate(rot); x.scale(sc * k, sc * k); x.textAlign = a; x.textBaseline = 'middle';
  if (glow) { x.shadowColor = typeof glow === 'string' ? glow : c; x.shadowBlur = 36; }
  x.fillStyle = c; x.fillText(s, 0, 0); x.restore();
}
function card(X, Y, w, h, o = {}) {
  const { bg = 'rgba(15,23,42,0.92)', bd = GOLD, lw = 4, r = 28, sc = 1, alpha = 1 } = o; if (sc <= 0) return;
  x.save(); x.globalAlpha *= cl(alpha); x.translate(X, Y); x.scale(sc, sc); x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 30;
  rr(-w / 2, -h / 2, w, h, r); x.fillStyle = bg; x.fill(); x.shadowColor = 'transparent'; if (bd) { x.strokeStyle = bd; x.lineWidth = lw; x.stroke(); } x.restore();
}
const GOLD = '#f4cf6a', GOLD_D = '#b8892a', NAVY = '#0b1a33', BLUE = '#3b82f6', GREEN = '#22c55e', ORANGE = '#f97316', GREY = '#94a3b8', RED = '#ef4444';

// ---------- background: navy board, gold grid, moving light ----------
const dust = Array.from({ length: 60 }, () => ({ x: rnd() * W, y: rnd() * H, s: 0.3 + rnd(), r: 1.5 + rnd() * 3.5 }));
function bg(t, tint = 'rgba(244,207,106,0.10)') {
  x.fillStyle = '#060d1c'; x.fillRect(-200, -200, W + 400, H + 400);
  const g0 = x.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#0b1a33'); g0.addColorStop(1, '#03070f'); x.fillStyle = g0; x.fillRect(-200, -200, W + 400, H + 400);
  x.strokeStyle = 'rgba(244,207,106,0.05)'; x.lineWidth = 1;
  for (let i = -200; i <= W + 200; i += 72) { x.beginPath(); x.moveTo(i, -200); x.lineTo(i, H + 200); x.stroke(); }
  for (let j = -200 + (t * 30) % 72; j <= H + 200; j += 72) { x.beginPath(); x.moveTo(-200, j); x.lineTo(W + 200, j); x.stroke(); }
  const g = x.createRadialGradient(540 + Math.sin(t * 0.4) * 160, 700, 0, 540, 700, 950); g.addColorStop(0, tint); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-200, -200, W + 400, H + 400);
  dust.forEach(p => { const y = (p.y - t * 30 * p.s + H * 10) % H; x.fillStyle = `rgba(244,207,106,${0.12 + 0.2 * Math.abs(Math.sin(t + p.x))})`; x.beginPath(); x.arc(p.x, y, p.r, 0, 7); x.fill(); });
}
function header(txt, sub, t, t0, col = GOLD) {
  const p = eb(pr(t, t0, t0 + 0.35));
  TX(txt, 540, 260, { font: AN(108), c: col, sc: p, maxW: 980, glow: 'rgba(244,207,106,0.35)' });
  if (sub) TX(sub, 540, 345, { font: IN(800, 38), c: '#cbd5e1', alpha: pr(t, t0 + 0.2, t0 + 0.5), maxW: 960 });
}
function stamp(txt, X, Y, t, t0, col = GOLD, size = 120, rot = -0.08) {
  const st = pr(t, t0 - 0.05, t0 + 0.18); if (st <= 0) return;
  const sc = 1 + 1.4 * (1 - eo(st)); x.save(); x.translate(X, Y); x.rotate(rot); x.scale(sc, sc); x.globalAlpha = cl(st * 2);
  x.font = AN(size); const w = x.measureText(txt).width + 70; x.strokeStyle = col; x.lineWidth = 12; rr(-w / 2, -size * 0.75, w, size * 1.5, 26); x.stroke();
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 0, 6); x.restore();
}

// ---------- icons drawn in code ----------
function iconRefinery(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  x.fillStyle = '#64748b'; [[-150, 110, 60, 220], [-70, 60, 50, 270], [10, 90, 70, 240], [100, 40, 40, 290]].forEach(([a, b, w, h]) => { x.fillRect(a, 330 - h, w, h); x.fillStyle = '#475569'; x.fillRect(a, 330 - h, w, 14); x.fillStyle = '#64748b'; });
  x.fillStyle = '#334155'; x.beginPath(); x.ellipse(-170, 300, 70, 30, 0, 0, 7); x.fill(); x.fillRect(-240, 240, 140, 60); x.beginPath(); x.ellipse(-170, 240, 70, 30, 0, 0, 7); x.fillStyle = '#475569'; x.fill();
  // flame on top of tall stack
  const f = 1 + 0.15 * Math.sin(t * 20); x.fillStyle = ORANGE; x.beginPath(); x.ellipse(120, 30, 18 * f, 44 * f, 0, 0, 7); x.fill(); x.fillStyle = '#fde047'; x.beginPath(); x.ellipse(120, 40, 9 * f, 22 * f, 0, 0, 7); x.fill();
  x.strokeStyle = GOLD; x.lineWidth = 8; x.beginPath(); x.moveTo(-250, 330); x.lineTo(250, 330); x.stroke();
  // pipes
  x.strokeStyle = '#94a3b8'; x.lineWidth = 10; x.beginPath(); x.moveTo(-100, 200); x.lineTo(10, 200); x.moveTo(80, 160); x.lineTo(100, 160); x.stroke();
  x.restore();
}
function iconTower(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s); x.strokeStyle = '#cbd5e1'; x.lineWidth = 10;
  x.beginPath(); x.moveTo(-90, 330); x.lineTo(0, 0); x.lineTo(90, 330); x.moveTo(-60, 220); x.lineTo(60, 220); x.moveTo(-35, 120); x.lineTo(35, 120); x.moveTo(-60, 220); x.lineTo(35, 120); x.moveTo(60, 220); x.lineTo(-35, 120); x.stroke();
  x.fillStyle = BLUE; x.beginPath(); x.arc(0, 0, 18, 0, 7); x.fill();
  for (let k = 0; k < 3; k++) { const p = ((t * 0.9) + k / 3) % 1; x.globalAlpha = 1 - p; x.strokeStyle = BLUE; x.lineWidth = 8;
    x.beginPath(); x.arc(0, 0, 40 + p * 150, -2.4, -0.75); x.stroke(); x.beginPath(); x.arc(0, 0, 40 + p * 150, -2.4 + Math.PI * 0 + Math.PI, -0.75 + Math.PI); x.globalAlpha = 0; x.stroke(); }
  x.globalAlpha = 1; x.restore();
}
function iconShop(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  x.fillStyle = '#e2e8f0'; x.fillRect(-170, 120, 340, 210);
  for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#ffffff' : GREEN; x.beginPath(); x.moveTo(-190 + k * 63.3, 60); x.lineTo(-190 + (k + 1) * 63.3, 60); x.lineTo(-190 + (k + 1) * 63.3, 130); x.arc(-190 + (k + 0.5) * 63.3, 130, 31.6, 0, Math.PI); x.closePath(); x.fill(); }
  x.fillStyle = '#0f172a'; x.fillRect(-40, 200, 80, 130); x.fillStyle = '#93c5fd'; x.fillRect(-150, 190, 90, 80); x.fillRect(60, 190, 90, 80);
  x.fillStyle = '#166534'; rr(-120, 0, 240, 56, 14); x.fill(); x.font = AN(40); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STORE', 0, 30);
  x.font = IN(400, 70); x.fillText('🛒', 170 + Math.sin(t * 3) * 10, 300); x.restore();
}
function iconSolar(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  // sun
  x.save(); x.translate(-150, 40); x.rotate(t * 0.6); x.fillStyle = '#fde047'; for (let k = 0; k < 12; k++) { x.rotate(Math.PI / 6); x.fillRect(70, -6, 40, 12); } x.restore();
  x.fillStyle = '#facc15'; x.beginPath(); x.arc(-150, 40, 62, 0, 7); x.fill();
  // panels
  for (let k = 0; k < 3; k++) { x.save(); x.translate(-150 + k * 150, 260); x.transform(1, 0, -0.35, 1, 0, 0); x.fillStyle = '#1e3a8a'; x.fillRect(-60, -40, 120, 80); x.strokeStyle = '#93c5fd'; x.lineWidth = 3;
    for (let a = -60; a <= 60; a += 30) { x.beginPath(); x.moveTo(a, -40); x.lineTo(a, 40); x.stroke(); } x.beginPath(); x.moveTo(-60, 0); x.lineTo(60, 0); x.stroke(); x.restore(); }
  // battery
  const lv = (t * 0.35) % 1; x.strokeStyle = '#e2e8f0'; x.lineWidth = 8; rr(110, -20, 90, 170, 14); x.stroke(); x.fillStyle = '#e2e8f0'; x.fillRect(135, -38, 40, 18);
  x.fillStyle = GREEN; x.fillRect(122, 138 - 146 * lv, 66, 146 * lv); x.font = IN(400, 54); x.textAlign = 'center'; x.fillText('⚡', 155, 70);
  x.restore();
}

// ---------- donut (segment EBITDA share, Q2 FY27) ----------
const SL = [
  { k: 'o2c', v: 41.2, c: GOLD, n: 'REFINERY (O2C)' },
  { k: 'jio', v: 36.3, c: BLUE, n: 'JIO' },
  { k: 'ret', v: 10.0, c: GREEN, n: 'RETAIL' },
  { k: 'og', v: 8.0, c: ORANGE, n: 'OIL & GAS' },
  { k: 'oth', v: 4.5, c: GREY, n: 'MEDIA + AUR' },
];
function donut(CX, CY, R, t, grow, hi) { // grow: {k: progress}
  let a0 = -Math.PI / 2; const sum = SL.reduce((s, q) => s + q.v, 0);
  x.save(); x.lineWidth = 120; x.strokeStyle = 'rgba(255,255,255,0.06)'; x.beginPath(); x.arc(CX, CY, R, 0, 7); x.stroke();
  SL.forEach(q => { const span = (q.v / sum) * Math.PI * 2, p = eo(grow[q.k] || 0); if (p > 0) {
    const on = hi === q.k, rad = R + (on ? 14 + 4 * Math.sin(t * 6) : 0);
    x.strokeStyle = q.c; x.lineWidth = on ? 140 : 116; if (on) { x.shadowColor = q.c; x.shadowBlur = 40; } else x.shadowBlur = 0;
    x.beginPath(); x.arc(CX, CY, rad, a0 + 0.012, a0 + span * p - 0.012); x.stroke();
    if (p > 0.9 && q.v >= 8) { const m = a0 + span / 2; TX(Math.round(q.v) + '%', CX + Math.cos(m) * rad, CY + Math.sin(m) * rad, { font: AN(q.v > 20 ? 64 : 44), c: '#06101f' }); } }
    a0 += span; });
  x.restore();
}

// ---------- segments ----------
const SEG = [];
const PUNCH = [], SHAKE = [];
// 0 HOOK: balance scale. Frame 0 already shows title (cover).
const H0 = { mo: -1, gdp: wt(0, 'jitni'), sl: wt(0, 'sri'), dg: wt(0, 'lagbhag') };
PUNCH.push([H0.mo, 0.06], [H0.sl, 0.08]); SHAKE.push([H0.gdp + 0.3, 14]);
SEG[0] = t => {
  bg(t);
  TX('RELIANCE = MOROCCO 🌍', 540, 250, { font: AN(104), c: GOLD, maxW: 980, glow: 'rgba(244,207,106,0.4)' });
  TX('Market cap vs desh ki GDP', 540, 335, { font: IN(800, 40), c: '#cbd5e1' });
  // beam: tilts left (heavy) then levels when Morocco lands
  const lv = eo(pr(t, H0.gdp - 0.6, H0.gdp + 0.3)), ang = (1 - lv) * -0.22 + Math.sin(t * 2) * 0.01 * lv;
  const PX = 540, PY = 600, BL = 320;
  x.fillStyle = GOLD_D; x.fillRect(PX - 14, PY, 28, 520); x.fillStyle = GOLD; rr(PX - 120, PY + 500, 240, 40, 12); x.fill();
  x.save(); x.translate(PX, PY); x.rotate(ang); x.fillStyle = GOLD; rr(-BL, -12, BL * 2, 24, 12); x.fill(); x.restore();
  x.fillStyle = GOLD; x.beginPath(); x.arc(PX, PY, 26, 0, 7); x.fill();
  const lx = PX - Math.cos(ang) * BL, ly = PY - Math.sin(ang) * BL, rx = PX + Math.cos(ang) * BL, ry = PY + Math.sin(ang) * BL;
  const pan = (X, Y) => { x.strokeStyle = 'rgba(244,207,106,0.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - 130, Y + 230); x.moveTo(X, Y); x.lineTo(X + 130, Y + 230); x.stroke();
    x.fillStyle = GOLD_D; x.beginPath(); x.ellipse(X, Y + 235, 160, 26, 0, 0, 7); x.fill(); };
  pan(lx, ly); pan(rx, ry);
  // left: coin stack + label
  for (let k = 0; k < 7; k++) { x.fillStyle = k % 2 ? '#eab308' : GOLD; x.beginPath(); x.ellipse(lx, ly + 205 - k * 22, 90, 22, 0, 0, 7); x.fill(); x.strokeStyle = GOLD_D; x.lineWidth = 3; x.stroke(); }
  card(lx, ly + 330, 300, 150, { bd: GOLD });
  TX('RELIANCE', lx, ly + 292, { font: AN(52), c: GOLD }); TX('₹18 lakh cr', lx, ly + 345, { font: AN(48), c: '#fff' }); TX('≈ $195 bn', lx, ly + 385, { font: IN(800, 30), c: '#cbd5e1' });
  // right: Morocco card drops in
  const dp = eb(pr(t, H0.mo - 0.15, H0.mo + 0.35)); if (dp > 0) {
    const yy = ry + 150 - (1 - dp) * 500; x.save(); x.globalAlpha = cl(dp * 2);
    TX('🇲🇦', rx, yy + 20, { font: IN(400, 130) }); card(rx, ry + 330, 300, 150, { bd: '#e2e8f0' });
    TX('MOROCCO GDP', rx, ry + 292, { font: AN(46), c: '#fff' }); TX('$196 bn', rx, ry + 350, { font: AN(56), c: GOLD }); TX('IMF 2026', rx, ry + 390, { font: IN(700, 26), c: '#94a3b8' }); x.restore(); }
  TX('=', PX, PY + 300, { font: AN(140), c: GOLD, sc: eb(pr(t, H0.gdp, H0.gdp + 0.3)) });
  // Sri Lanka strip
  const sp = eb(pr(t, H0.sl - 0.1, H0.sl + 0.3)); if (sp > 0) { card(540, 1260, 900, 140, { sc: sp, bd: '#60a5fa', bg: 'rgba(8,20,45,0.95)' });
    x.save(); x.translate(540, 1260); x.scale(sp, sp); TX('🇱🇰 SRI LANKA $111 bn', -110, 0, { font: AN(58), c: '#fff', maxW: 560 }); x.restore(); stamp('~1.8x', 860, 1260, t, H0.dg, GOLD, 70, -0.1); }
  TX('*Market cap ≠ GDP, sirf size ka andaza', 540, 1375, { font: IN(700, 28), c: '#94a3b8' });
};
// 1 PODIUM: #1 RIL, #2 Jio (beti)
const S1 = { mc: wt(1, 'market'), n1: wt(1, 'number'), beti: wt(1, 'iski'), jio: wt(1, 'jio'), n2: tl.lines[1].words.slice(-2)[0].s };
PUNCH.push([S1.n1, 0.06], [S1.n2, 0.08]);
SEG[1] = t => {
  bg(t, 'rgba(59,130,246,0.10)');
  header('INDIA KI NO. 1 🏆', '₹18.2 lakh crore market cap · 4 Dec 2026', t, LS(1));
  const base = 1240;
  const col = (X, w, h, c, label, val, t0, rank) => { const p = eo(pr(t, t0, t0 + 0.6)); if (p <= 0) return; const hh = h * p;
    const g = x.createLinearGradient(0, base - hh, 0, base); g.addColorStop(0, c); g.addColorStop(1, '#0b1a33'); x.fillStyle = g; rr(X - w / 2, base - hh, w, hh, 18); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 3; x.stroke();
    TX(rank, X, base - hh + 80, { font: AN(110), c: '#06101f', alpha: pr(t, t0 + 0.4, t0 + 0.6) });
    TX(label, X, base - hh - 70, { font: AN(64), c: '#fff', alpha: pr(t, t0 + 0.3, t0 + 0.6), maxW: w + 120 });
    TX(val, X, base - hh - 18, { font: IN(800, 30), c: '#cbd5e1', alpha: pr(t, t0 + 0.3, t0 + 0.6), maxW: w + 140 }); };
  col(360, 300, 620, GOLD, 'RELIANCE', 'Reliance Industries', S1.n1 - 0.4, '#1');
  col(760, 260, 470, BLUE, 'JIO', 'Jio Platforms (listing day)', S1.jio - 0.1, '#2');
  x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(120, base, 840, 10);
  // family line parent -> child
  const fl = pr(t, S1.beti, S1.beti + 0.6); if (fl > 0) { x.save(); x.setLineDash([16, 12]); x.strokeStyle = GOLD; x.lineWidth = 6; x.beginPath();
    const ax = 360, ay = 470, bx = 760, by = 620; x.moveTo(ax + 150, ay); x.quadraticCurveTo(620, 420, ax + 150 + (bx - ax - 150) * fl, ay + (by - ay - 120) * fl); x.stroke(); x.restore();
    TX('beti 👶', 640, 430, { font: AN(54), c: GOLD, alpha: fl }); }
  card(540, 1340, 900, 110, { sc: eb(pr(t, S1.n2, S1.n2 + 0.35)), bd: BLUE });
  TX('Jio IPO ₹30,188 Cr · India ka sabse bada IPO', 540, 1340, { font: IN(900, 38), c: '#fff', alpha: pr(t, S1.n2, S1.n2 + 0.3), maxW: 840 });
};
// 2 PROFIT counter
const S2 = { num: wt(2, '₹95'), ten: wt(2, '$10'), pe: wt(2, 'pehli') };
PUNCH.push([S2.num, 0.07], [S2.ten, 0.08]); SHAKE.push([S2.ten + 0.1, 16]);
SEG[2] = t => {
  bg(t, 'rgba(34,197,94,0.12)');
  header('MUNAFA 💰', 'FY26 (Apr 2025 – Mar 2026) · net profit', t, LS(2), GREEN);
  const p = eo(pr(t, LS(2) + 0.2, S2.num + 0.6)), n = Math.round(95754 * p);
  TX('₹' + n.toLocaleString('en-IN'), 540, 620, { font: AN(200), c: '#fff', glow: 'rgba(34,197,94,0.5)', maxW: 980 });
  TX('CRORE', 540, 760, { font: AN(80), c: GREEN, alpha: pr(t, S2.num, S2.num + 0.4), ls: 10 });
  // rising bars
  for (let k = 0; k < 9; k++) { const q = eo(pr(t, LS(2) + k * 0.12, LS(2) + 0.8 + k * 0.12)); const h = (80 + k * 38) * q; x.fillStyle = `rgba(34,197,94,${0.25 + k * 0.05})`; rr(160 + k * 88, 1180 - h, 60, h, 10); x.fill(); }
  stamp('$10 BN+ 🏆', 540, 960, t, S2.ten, GOLD, 96, -0.06);
  TX('Company: aisi pehli Indian company', 540, 1080, { font: IN(800, 36), c: '#e2e8f0', alpha: pr(t, S2.pe, S2.pe + 0.3) });
  card(540, 1290, 820, 100, { sc: eb(pr(t, S2.pe + 0.3, S2.pe + 0.6)), bd: GREEN });
  TX('Q2 FY27: ₹29,550 Cr · ab tak ka record', 540, 1290, { font: IN(900, 36), c: '#fff', alpha: pr(t, S2.pe + 0.3, S2.pe + 0.6), maxW: 760 });
};
// 3-5 DONUT scene (continuous, no whip inside)
const S3 = { pk: wt(3, 'paisa'), jam: wt(3, 'jamnagar'), p41: wt(3, '41') };
const S4 = { jio: wt(4, 'jio'), g: wt(4, '54'), p36: wt(4, '36'), meta: wt(4, 'meta') };
const S5 = { ret: wt(5, 'retail'), st: wt(5, '20'), og: wt(5, 'oil'), md: wt(5, 'jiohotstar') };
PUNCH.push([S3.p41, 0.07], [S4.p36, 0.07], [S5.ret, 0.05]);
function donutScene(t) {
  bg(t, 'rgba(244,207,106,0.08)');
  header('PAISA KAHAN SE? 🤔', 'Q2 FY27 (Jul–Sep 2026) · kamai (EBITDA) ka hissa', t, LS(3));
  const grow = { o2c: pr(t, S3.jam, S3.jam + 0.9), jio: pr(t, S4.jio, S4.jio + 0.8), ret: pr(t, S5.ret, S5.ret + 0.6), og: pr(t, S5.og, S5.og + 0.5), oth: pr(t, S5.md, S5.md + 0.5) };
  const hi = t < S4.jio - 0.1 ? 'o2c' : t < S5.ret - 0.1 ? 'jio' : 'ret';
  const CX = 540, CY = 720; donut(CX, CY, 250, t, grow, hi);
  // centre label
  const cur = SL.find(q => q.k === hi);
  TX(cur.n, CX, CY - 20, { font: AN(cur.n.length > 10 ? 46 : 62), c: cur.c, maxW: 300 });
  TX(Math.round(cur.v) + '%', CX, CY + 50, { font: AN(70), c: '#fff' });
  // bottom detail card per business
  const D = {
    o2c: ['1/3 · JAMNAGAR REFINERY', 'Duniya ki sabse badi single-site · roz 14 lakh barrel', iconRefinery, S3.jam],
    jio: ['2/3 · JIO', '54.2 crore grahak · Meta + Google bhi shareholder', iconTower, S4.jio],
    ret: ['3/3 · RETAIL', '~20,000 stores · 38.7 crore registered grahak', iconShop, S5.ret],
  }[hi];
  const cp = eb(pr(t, D[3] - 0.1, D[3] + 0.3));
  card(540, 1215, 960, 300, { sc: cp, bd: cur.c, bg: 'rgba(8,16,34,0.95)' });
  if (cp > 0.3) { D[2](230, 1085, 0.72, t);
    TX(D[0], 660, 1150, { font: AN(54), c: cur.c, maxW: 560 }); TX(D[1], 660, 1225, { font: IN(800, 30), c: '#e2e8f0', maxW: 560 });
    if (hi === 'ret') TX('🛢️ Oil & Gas 8% · 📺 JioHotstar ~4.5%', 660, 1290, { font: IN(800, 28), c: '#94a3b8', alpha: pr(t, S5.og, S5.og + 0.4), maxW: 560 }); }
  // legend chips
  SL.forEach((q, i) => { const a = pr(t, [S3.jam, S4.jio, S5.ret, S5.og, S5.md][i], [S3.jam, S4.jio, S5.ret, S5.og, S5.md][i] + 0.3); if (a <= 0) return;
    const X = 130 + i * 205, Y = 1010; x.globalAlpha = a; x.fillStyle = q.c; x.beginPath(); x.arc(X - 50, Y, 12, 0, 7); x.fill(); TX(q.n.split(' ')[0], X + 18, Y, { font: IN(800, 24), c: '#cbd5e1', maxW: 130 }); x.globalAlpha = 1; });
}
SEG[3] = SEG[4] = SEG[5] = donutScene;
// 6 NEW ENERGY + 2005 split
const S6 = { sol: wt(6, 'solar'), bat: wt(6, 'battery'), anil: wt(6, 'anil'), al: wt(6, 'alag') };
PUNCH.push([S6.anil, 0.06]);
SEG[6] = t => {
  bg(t, 'rgba(250,204,21,0.10)');
  header('AAGE KA DAAV ☀️🔋', 'Jamnagar: solar + battery giga factories', t, LS(6), '#fde047');
  const ip = eb(pr(t, S6.sol - 0.2, S6.sol + 0.3)); if (ip > 0) iconSolar(540, 430, 0.95 * ip, t);
  TX('Company target: kamai FY28 se', 540, 830, { font: IN(800, 34), c: '#cbd5e1', alpha: pr(t, S6.bat, S6.bat + 0.4) });
  // split tree
  const sp = pr(t, S6.anil - 0.3, S6.anil + 0.5); if (sp > 0) {
    x.save(); x.globalAlpha = cl(sp * 1.5);
    card(540, 960, 420, 90, { bd: '#e2e8f0' }); TX('2005: AMBANI BANTWARA', 540, 960, { font: AN(42), c: '#fff', maxW: 380 });
    x.strokeStyle = 'rgba(226,232,240,0.7)'; x.lineWidth = 6; x.beginPath(); x.moveTo(540, 1005); x.lineTo(540, 1060); x.lineTo(280, 1060); x.lineTo(280, 1110); x.moveTo(540, 1060); x.lineTo(800, 1060); x.lineTo(800, 1110); x.stroke();
    card(280, 1210, 440, 190, { bd: GOLD }); TX('MUKESH AMBANI', 280, 1160, { font: AN(44), c: GOLD, maxW: 400 }); TX('Reliance Industries', 280, 1215, { font: IN(900, 32), c: '#fff' }); TX('Jio · Retail · Refinery', 280, 1260, { font: IN(700, 26), c: '#94a3b8' });
    const ap = eb(pr(t, S6.al - 0.2, S6.al + 0.2));
    card(800, 1210, 440, 190, { bd: RED, sc: ap }); if (ap > 0.5) { TX('ANIL AMBANI', 800, 1160, { font: AN(44), c: '#fca5a5', maxW: 400 }); TX('Reliance Power / Infra', 800, 1215, { font: IN(900, 30), c: '#fff', maxW: 400 }); TX('ALAG GROUP', 800, 1262, { font: AN(36), c: RED }); }
    x.restore(); }
};
// 7 CTA: portfolio 0/1/2/3
const S7 = { r: wt(7, 'reliance'), j: wt(7, 'jio'), jf: tl.lines[7].words.findIndex(w => /financial/i.test(w.w)), z: wt(7, 'zero'), c: wt(7, 'comment') };
const JF = S7.jf >= 0 ? tl.lines[7].words[S7.jf].s : S7.j + 0.5;
SEG[7] = t => {
  bg(t, 'rgba(192,132,252,0.12)');
  header('AAPKE PORTFOLIO MEIN? 👀', 'In mein se kitni companies?', t, LS(7));
  [['RELIANCE', 'Reliance Industries', GOLD, S7.r], ['JIO', 'Jio Platforms', BLUE, S7.j], ['JIO FINANCIAL', 'Jio Financial Services', GREEN, JF]].forEach(([a, b, c, t0], i) => {
    const p = eb(pr(t, t0 - 0.1, t0 + 0.3)); const Y = 480 + i * 150; card(540, Y, 860, 120, { sc: p, bd: c });
    if (p > 0.4) { TX(a, 540, Y - 18, { font: AN(60), c, maxW: 780 }); TX(b, 540, Y + 36, { font: IN(800, 28), c: '#cbd5e1' }); } });
  ['0', '1', '2', '3'].forEach((n, i) => { const p = eb(pr(t, S7.z + i * 0.25, S7.z + i * 0.25 + 0.3)); if (p <= 0) return; const X = 330 + i * 190, Y = 990, pu = 1 + 0.05 * Math.sin(t * 7 + i);
    x.save(); x.translate(X, Y); x.scale(p * pu, p * pu); x.shadowColor = GOLD; x.shadowBlur = 30; x.fillStyle = GOLD; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); x.shadowColor = 'transparent'; TX(n, 0, 6, { font: AN(110), c: '#06101f' }); x.restore(); });
  TX('Comment karo 👇', 600, 1180, { font: AN(84), c: '#fff', sc: eb(pr(t, S7.c - 0.1, S7.c + 0.3)) });
};
const GROUP = [0, 1, 2, 3, 3, 3, 6, 7];

// ---------- camera per segment ----------
function cam(t, i) {
  const k = pr(t, LS(i), LE(i) + 0.2); let s = 1 + 0.045 * eio(k), dx = Math.sin(t * 0.7 + i) * 8, dy = Math.cos(t * 0.5 + i) * 6, r = Math.sin(t * 0.4 + i * 2) * 0.004;
  PUNCH.forEach(([pt, amt]) => { const d = t - pt; if (d > 0 && d < 0.5) s += amt * Math.exp(-d * 9) * Math.sin(Math.min(d * 18, Math.PI / 2)); });
  SHAKE.forEach(([st, amt]) => { const d = t - st; if (d > 0 && d < 0.45) { const e = (1 - d / 0.45) * amt; dx += Math.sin(t * 90) * e; dy += Math.cos(t * 77) * e * 0.7; } });
  return { s, dx, dy, r };
}
function withCam(t, i, fn) { const c = cam(t, i); x.save(); x.translate(540 + c.dx, 800 + c.dy); x.rotate(c.r); x.scale(c.s, c.s); x.translate(-540, -800); fn(t); x.restore(); }

// ---------- chrome: captions, brand, progress ----------
const chunks = []; tl.lines.forEach(Ln => { let cur = []; Ln.words.forEach((w, i) => { cur.push(w); const ch = cur.map(c => c.w).join(' ').length; if (cur.length >= 4 || ch >= 24 || (/[.,!?…:]$/.test(w.w) && cur.length >= 2) || i === Ln.words.length - 1) { chunks.push(cur); cur = []; } }); });
chunks.forEach((c, i) => { c.s = c[0].s - 0.05; c.e = i + 1 < chunks.length ? Math.min(chunks[i + 1][0].s - 0.05, c[c.length - 1].e + 0.7) : c[c.length - 1].e + 0.6; });
function captions(t) {
  const c = chunks.find(c => t >= c.s && t < c.e); if (!c) return;
  const pop = 1 + 0.08 * (1 - eo(pr(t, c.s, c.s + 0.15)));
  x.font = IN(800, 46); const sp = x.measureText(' ').width, ws = c.map(w => x.measureText(w.w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (c.length - 1);
  const pw = tw + 56, Y = 1500; x.save(); x.translate(540, Y); x.scale(pop, pop); x.translate(-540, -Y);
  const X = 540 - pw / 2; x.globalAlpha = Math.min(pr(t, c.s, c.s + 0.08), 1 - pr(t, c.e - 0.08, c.e));
  rr(X, Y - 42, pw, 84, 20); x.fillStyle = 'rgba(6,13,28,0.95)'; x.fill(); x.strokeStyle = 'rgba(244,207,106,0.6)'; x.lineWidth = 2; x.stroke();
  let cx = X + 28; x.textBaseline = 'middle'; x.textAlign = 'left'; const last = c.findLastIndex(q => t >= q.s);
  c.forEach((w, i) => { x.fillStyle = t >= w.s ? (i === last ? GOLD : '#fff') : '#64748b'; x.fillText(w.w, cx, Y + 3); cx += ws[i] + sp; }); x.restore(); x.globalAlpha = 1;
}
function chrome(t) {
  x.save(); rr(48, 56, 92, 92, 22); x.fillStyle = '#fff'; x.fill(); x.drawImage(mark, 250, 75, 755, 755, 58, 66, 72, 72); x.restore();
  x.font = IN(900, 28); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#f8fafc'; x.fillText('@financejunction.in', 156, 102);
  x.font = '500 24px "JetBrains Mono", monospace'; x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillText('not advice', 1030, 102);
  x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 0, W, 8); x.fillStyle = GOLD; x.fillRect(0, 0, W * cl(t / total), 8);
  TX('Data: RIL Q2 FY27 results · Annual Report 2025-26 · IMF · Yahoo (4 Dec 2026)', 540, 1585, { font: IN(600, 22), c: 'rgba(203,213,225,0.7)', maxW: 960 });
}
// end card: last 1.5 s only (brand rule)
function endCard(t) {
  const p = pr(t, total - 1.5, total - 1.2); if (p <= 0) return;
  x.globalAlpha = p; x.fillStyle = '#060d1c'; x.fillRect(0, 0, W, H);
  const s = eb(pr(t, total - 1.5, total - 1.0)); x.save(); x.translate(540, 760); x.scale(s, s); x.drawImage(logo, -260, -260, 520, 520); x.restore();
  TX('Follow @financejunction.in 🔔', 540, 1120, { font: AN(64), c: GOLD, maxW: 960 }); TX('Not investment advice', 540, 1210, { font: IN(700, 30), c: '#94a3b8' });
  x.globalAlpha = 1;
}
// Junction Bhai position: bottom-left corner during content, bigger in hook/CTA
const MPOS = t => { const i = seg(t); if (i === 0 || (i >= 3 && i <= 6)) return { x: 120, y: 1430, s: 0.0001 }; return i === 7 ? { x: 130, y: 1430, s: 0.55 } : { x: 120, y: 1430, s: 0.5 }; };
const MOODS = [[0, 'shock'], [1, 'happy'], [2, 'happy'], [3, 'point'], [4, 'point'], [5, 'point'], [6, 'think'], [7, 'thumbs']];
const segStart = i => i === 0 ? 0 : LS(i) - 0.12;
const seg = t => { let i = 0; for (let k = 0; k < tl.lines.length; k++) if (t >= segStart(k)) i = k; return i; };
await mascot(fj, { pos: t => MPOS(t), appear: 0.2, moods: MOODS.map(([i, m]) => ({ t0: segStart(i), t1: i + 1 < tl.lines.length ? segStart(i + 1) : 1e9, mood: m })) });

const TR = 0.34;
window.renderFrame = t => {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const i = seg(t), g = GROUP[i], prevG = i > 0 ? GROUP[i - 1] : g;
  const t0 = segStart(i), p = i > 0 && g !== prevG ? eio(pr(t, t0, t0 + TR)) : 1;
  if (p < 1) {
    x.save(); x.translate(-W * p, 0); withCam(t, i - 1, SEG[i - 1]); x.restore();
    x.save(); x.translate(W * (1 - p), 0); withCam(t, i, SEG[i]); x.restore();
    const a = Math.sin(Math.PI * p); x.globalAlpha = 0.5 * a; x.fillStyle = GOLD;
    for (let k = 0; k < 14; k++) { const yy = (k * 151 + i * 37) % H; x.fillRect(0, yy, W, 3 + (k % 3) * 3); }
    x.globalAlpha = 1;
  } else withCam(t, i, SEG[i]);
  fj.overlays.forEach(f => f(t));
  captions(t); chrome(t);
  engagement(x, t, { total, ctaStart: LS(7) });
  endCard(t);
};
window.DUR = total; renderFrame(0); window.READY = true;
