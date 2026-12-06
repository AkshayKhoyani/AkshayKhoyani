// 7 Dec 2026: "Reliance kitna bada hai?" custom 2D explainer, v2 (user: 2D, creative, unique icons, better fonts).
// Look: business-magazine poster. Cream paper + halftone, thick ink outlines, flat illustrations drawn in code
// (refinery, Jio tower + phone, store, oil rig, TV, solar + battery, brass scale, money bag). Fonts: Bricolage Grotesque,
// Bebas Neue (numbers), DM Serif Display italic (kickers), Poppins (body). No real logos. Facts: RESEARCH.md / SOURCES.md.
import { mascot } from '/engine/mascot.js';
const W = 1080, H = 1920;
const tl = await (await fetch('./timeline.json')).json();
const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out'; document.body.appendChild(out);
const x = out.getContext('2d');
const ff = (fam, file, o = {}) => new FontFace(fam, `url(./fonts/${file})`, o).load().then(f => document.fonts.add(f));
await Promise.all([
  ff('Brico', 'bricolage-grotesque-latin-800-normal.woff2', { weight: '800' }),
  ff('Bebas', 'bebas-neue-latin-400-normal.woff2'),
  ff('Serif', 'dm-serif-display-latin-400-italic.woff2', { style: 'italic' }),
  ff('Pop', 'poppins-latin-600-normal.woff2', { weight: '600' }), ff('Pop', 'poppins-latin-700-normal.woff2', { weight: '700' }), ff('Pop', 'poppins-latin-800-normal.woff2', { weight: '800' }),
  document.fonts.load('40px "Noto Color Emoji"', '🌍🇲🇦🇱🇰🏆👶💰🛢️📱🛒📺☀️🔋⚡👇🔔👀🤔'),
  document.fonts.load('500 24px "JetBrains Mono"'),
]);
const L = (u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; }));
const logo = await L('/brand/logo-original.png'), mark = await L('/brand/logo-transparent.png');
const total = tl.total;

// ---------- helpers ----------
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pr = (t, a, b) => cl((t - a) / (b - a));
const eo = v => 1 - Math.pow(1 - v, 3), eio = v => v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const eb = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const LS = i => tl.lines[i].start, LE = i => tl.lines[i].end;
const wt = (i, key, d = 0) => { const w = tl.lines[i].words.find(w => w.w.toLowerCase().replace(/[^a-z0-9₹%.$]/g, '').startsWith(key.toLowerCase())); return w ? w.s : LS(i) + d * (LE(i) - LS(i)); };
function rr(X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
const BR = s => `800 ${s}px Brico, "Noto Color Emoji", sans-serif`, BB = s => `400 ${s}px Bebas, "Noto Color Emoji", sans-serif`,
  SE = s => `italic 400 ${s}px Serif, "Noto Color Emoji", serif`, PO = (w, s) => `${w} ${s}px Pop, "Noto Color Emoji", sans-serif`;
const INK = '#16130f', PAPER = '#f6efe2', GOLD = '#e8a91c', GOLD_L = '#f7cf5c', NAVY = '#14213d', RED = '#d9412b', GREEN = '#1f9d55', BLUE = '#2563eb', ORANGE = '#f08a24', GREY = '#8d8a83', SKY = '#9bd3f0';
function TX(s, X, Y, o = {}) {
  const { font = BR(90), c = INK, a = 'center', sc = 1, alpha = 1, rot = 0, maxW = 980, ls = 0, out = 0, oc = INK, shadow = 0 } = o;
  if (sc <= 0 || alpha <= 0) return;
  x.save(); x.globalAlpha *= cl(alpha); x.font = font; if (ls) x.letterSpacing = ls + 'px';
  let k = 1; const m = x.measureText(s).width; if (m > maxW) k = maxW / m;
  x.translate(X, Y); x.rotate(rot); x.scale(sc * k, sc * k); x.textAlign = a; x.textBaseline = 'middle';
  if (shadow) { x.fillStyle = INK; x.fillText(s, shadow, shadow); }
  if (out) { x.lineWidth = out; x.strokeStyle = oc; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
  x.fillStyle = c; x.fillText(s, 0, 0); x.restore();
}
// ink-outlined shape: fill + thick outline + hard offset shadow (sticker / poster look)
function ink(fn, fill, o = {}) { const { lw = 6, sh = 8, stroke = INK } = o;
  if (sh) { x.save(); x.translate(sh, sh); fn(); x.fillStyle = 'rgba(22,19,15,0.9)'; x.fill(); x.restore(); }
  fn(); x.fillStyle = fill; x.fill(); if (lw) { x.lineWidth = lw; x.strokeStyle = stroke; x.lineJoin = 'round'; x.stroke(); } }
const box = (X, Y, w, h, r = 14) => () => rr(X, Y, w, h, r);
const circ = (X, Y, r) => () => { x.beginPath(); x.arc(X, Y, r, 0, 7); };
const ell = (X, Y, a, b) => () => { x.beginPath(); x.ellipse(X, Y, a, b, 0, 0, 7); };
function sticker(X, Y, w, h, fill, o = {}) { const { sc = 1, rot = 0, r = 26, sh = 10 } = o; if (sc <= 0) return; x.save(); x.translate(X, Y); x.rotate(rot); x.scale(sc, sc); ink(box(-w / 2, -h / 2, w, h, r), fill, { sh }); x.restore(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.round(cl(v * (1 + k), 0, 255)); return `rgb(${f(r)},${f(g)},${f(b)})`; }

// ---------- background: cream paper + halftone + sunburst ----------
const dots = []; for (let j = 0; j < 30; j++) for (let i = 0; i < 18; i++) dots.push([i * 64 + (j % 2) * 32, j * 66]);
function paper(t, accent = GOLD) {
  x.fillStyle = PAPER; x.fillRect(-200, -200, W + 400, H + 400);
  x.save(); x.translate(540, 760); x.rotate(t * 0.05); x.globalAlpha = 0.09; x.fillStyle = accent;
  for (let k = 0; k < 18; k++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(1400, -110); x.lineTo(1400, 110); x.closePath(); x.fill(); } x.restore();
  dots.forEach(([a, b]) => { const d = Math.min(Math.hypot(a, b), Math.hypot(W - a, H - b)); const r = cl(1 - d / 650) * 9; if (r > 0.4) { x.fillStyle = 'rgba(22,19,15,0.10)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } });
  x.strokeStyle = INK; x.lineWidth = 5; rr(22, 170, W - 44, 1320, 30); x.stroke();
}
function kicker(txt, t, t0, col = RED) { TX(txt, 540, 222, { font: SE(46), c: col, alpha: pr(t, t0, t0 + 0.3) }); }
function headline(txt, t, t0, col = INK, size = 104) { TX(txt, 540, 310, { font: BR(size), c: col, sc: eb(pr(t, t0, t0 + 0.35)), maxW: 960 }); }
function stamp(txt, X, Y, t, t0, col = RED, size = 92, rot = -0.1) {
  const st = pr(t, t0 - 0.05, t0 + 0.18); if (st <= 0) return;
  const sc = 1 + 1.3 * (1 - eo(st)); x.save(); x.translate(X, Y); x.rotate(rot); x.scale(sc, sc); x.globalAlpha = cl(st * 2);
  x.font = BB(size); const w = x.measureText(txt).width + 60; x.strokeStyle = col; x.lineWidth = 9; rr(-w / 2, -size * 0.62, w, size * 1.24, 18); x.stroke();
  x.lineWidth = 3; rr(-w / 2 + 10, -size * 0.62 + 10, w - 20, size * 1.24 - 20, 12); x.stroke();
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 0, 6); x.restore();
}

// ---------- ILLUSTRATIONS (flat, ink outline) ----------
function coin(X, Y, r = 70) { ink(ell(X, Y + 14, r, r * 0.32), '#c88a12', { sh: 0, lw: 5 }); x.fillStyle = '#c88a12'; x.fillRect(X - r, Y, r * 2, 14);
  x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(X - r, Y); x.lineTo(X - r, Y + 14); x.moveTo(X + r, Y); x.lineTo(X + r, Y + 14); x.stroke();
  ink(ell(X, Y, r, r * 0.32), GOLD_L, { sh: 0, lw: 5 }); TX('₹', X, Y + 1, { font: PO(800, r * 0.42), c: '#b07709' }); }
function scale(X, Y, t, lv, left, right) { // brass balance; lv 0 = tilted (left heavy), 1 = level
  const ang = (1 - lv) * -0.2 + Math.sin(t * 2.2) * 0.008 * lv, BL = 300;
  ink(box(X - 16, Y, 32, 520, 10), '#b88a2b'); ink(() => { x.beginPath(); x.moveTo(X - 150, Y + 560); x.quadraticCurveTo(X, Y + 480, X + 150, Y + 560); x.closePath(); }, '#d8a73b');
  x.save(); x.translate(X, Y); x.rotate(ang); ink(box(-BL - 20, -14, BL * 2 + 40, 28, 14), '#d8a73b', { sh: 6 }); x.restore();
  ink(circ(X, Y, 30), GOLD_L);
  const lx = X - Math.cos(ang) * BL, ly = Y - Math.sin(ang) * BL, rx = X + Math.cos(ang) * BL, ry = Y + Math.sin(ang) * BL;
  [[lx, ly, left], [rx, ry, right]].forEach(([px, py, fn]) => { x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 120, py + 220); x.moveTo(px, py); x.lineTo(px + 120, py + 220); x.stroke();
    fn(px, py + 220); ink(() => { x.beginPath(); x.ellipse(px, py + 222, 150, 24, 0, 0, Math.PI); x.closePath(); }, '#d8a73b', { sh: 4 }); });
}
function flagMorocco(X, Y, w, h, t) { const wav = k => Math.sin(t * 4 + k) * 6;
  ink(box(X - 6, Y - 10, 12, h + 140, 6), '#6b5b4b', { sh: 0 });
  ink(() => { x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + w / 2, Y + wav(0), X + w, Y + wav(1)); x.lineTo(X + w, Y + h + wav(1)); x.quadraticCurveTo(X + w / 2, Y + h + wav(0), X, Y + h); x.closePath(); }, '#c1272d');
  x.save(); x.translate(X + w / 2, Y + h / 2 + wav(0.5) / 2); x.strokeStyle = '#006233'; x.lineWidth = 6; x.beginPath(); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * 4 * Math.PI / 5; const r = 26; k ? x.lineTo(Math.cos(a) * r, Math.sin(a) * r) : x.moveTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); x.restore();
}
function refinery(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  for (let k = 0; k < 5; k++) { const p = ((t * 0.35) + k / 5) % 1; x.globalAlpha = 0.5 * (1 - p); ink(circ(150 + p * 60, -220 - p * 160, 16 + p * 40), '#d6d0c4', { sh: 0, lw: 3 }); } x.globalAlpha = 1;
  ink(box(132, -200, 26, 330, 6), '#b9c2cc'); for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#fff' : RED; x.fillRect(135, -197 + k * 18, 20, 18); }
  const f = 1 + 0.18 * Math.sin(t * 18); ink(() => { x.beginPath(); x.moveTo(130, -200); x.quadraticCurveTo(110, -200 - 50 * f, 145, -200 - 100 * f); x.quadraticCurveTo(180, -200 - 50 * f, 160, -200); x.closePath(); }, ORANGE, { sh: 0, lw: 4 });
  ink(() => { x.beginPath(); x.moveTo(138, -200); x.quadraticCurveTo(130, -200 - 35 * f, 145, -200 - 62 * f); x.quadraticCurveTo(162, -200 - 35 * f, 152, -200); x.closePath(); }, '#ffd84a', { sh: 0, lw: 0 });
  [[-40, -150, 50], [30, -100, 44], [-110, -60, 40]].forEach(([cx, top, w]) => { ink(box(cx - w / 2, top, w, 130 - top, 18), '#e9edf1');
    for (let y = top + 30; y < 120; y += 34) { x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - w / 2 - 6, y); x.lineTo(cx + w / 2 + 6, y); x.stroke(); }
    x.strokeStyle = '#7b8794'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + w / 2 + 6, top + 10); x.lineTo(cx + w / 2 + 6, 128); x.stroke(); });
  ink(circ(-200, 70, 52), '#f4f6f8'); ink(box(-236, 108, 10, 24, 3), '#7b8794', { sh: 0 }); ink(box(-174, 108, 10, 24, 3), '#7b8794', { sh: 0 });
  ink(circ(220, 82, 42), '#f4f6f8');
  [[40, GOLD], [66, BLUE]].forEach(([yy, c]) => { x.strokeStyle = INK; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(-160, yy); x.lineTo(200, yy); x.stroke(); x.strokeStyle = c; x.lineWidth = 6; x.beginPath(); x.moveTo(-160, yy); x.lineTo(200, yy); x.stroke(); });
  ink(box(-290, 128, 580, 26, 8), '#c9b48b', { sh: 6 });
  x.restore();
}
function jio(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  for (let k = 0; k < 3; k++) { const p = ((t * 0.8) + k / 3) % 1; x.globalAlpha = 1 - p; x.strokeStyle = BLUE; x.lineWidth = 9; x.lineCap = 'round';
    [[-2.5, -1.9], [-1.25, -0.65]].forEach(([a, b]) => { x.beginPath(); x.arc(-90, -230, 40 + p * 120, a, b); x.stroke(); }); } x.globalAlpha = 1;
  x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 13; x.beginPath(); x.moveTo(-160, 140); x.lineTo(-90, -220); x.lineTo(-20, 140); x.stroke();
  x.strokeStyle = '#cfd6de'; x.lineWidth = 6; x.beginPath(); x.moveTo(-160, 140); x.lineTo(-90, -220); x.lineTo(-20, 140); x.stroke();
  x.strokeStyle = INK; x.lineWidth = 5; [[-136, 20, -44, 20], [-118, -70, -62, -70], [-136, 20, -62, -70], [-44, 20, -118, -70], [-150, 100, -30, 100], [-150, 100, -44, 20], [-30, 100, -136, 20]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
  ink(circ(-90, -230, 16), RED, { sh: 0 });
  x.save(); x.translate(120, 10); x.rotate(0.12 + Math.sin(t * 2) * 0.03);
  ink(box(-85, -150, 170, 300, 30), NAVY); ink(box(-70, -128, 140, 250, 16), '#dbeafe', { sh: 0, lw: 4 });
  TX('5G', 0, -70, { font: BB(78), c: BLUE }); [0, 1, 2, 3].forEach(k => { const hh = 20 + k * 16; ink(box(-44 + k * 24, 40 - hh, 16, hh, 4), k < 1 + Math.floor((t * 2) % 4) ? GREEN : '#cbd5e1', { sh: 0, lw: 3 }); });
  x.restore();
  ink(box(-220, 140, 440, 22, 8), '#c9b48b', { sh: 5 }); x.restore();
}
function store(X, Y, s, t) {
  x.save(); x.translate(X, Y); x.scale(s, s);
  ink(box(-220, -60, 440, 200, 10), '#fff7e8');
  ink(box(-240, -140, 480, 70, 12), GREEN); TX('SUPERMART', 0, -104, { font: BR(42), c: '#fff' });
  for (let k = 0; k < 8; k++) ink(() => { x.beginPath(); x.moveTo(-240 + k * 60, -70); x.lineTo(-180 + k * 60, -70); x.lineTo(-180 + k * 60, -40); x.arc(-210 + k * 60, -40, 30, 0, Math.PI); x.closePath(); }, k % 2 ? '#fff' : RED, { sh: 0, lw: 4 });
  ink(box(-190, 0, 140, 90, 8), SKY, { sh: 0 }); ink(box(50, 0, 140, 90, 8), SKY, { sh: 0 }); ink(box(-40, 20, 80, 120, 6), NAVY, { sh: 0 });
  x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(-170, 20); x.lineTo(-130, 60); x.moveTo(70, 20); x.lineTo(110, 60); x.stroke();
  [[-140, ORANGE], [0, BLUE], [140, GOLD]].forEach(([bx, c], k) => { const p = ((t * 0.6) + k / 3) % 1; const by = -180 - eo(p) * 120; x.globalAlpha = 1 - p * p;
    ink(box(bx - 28, by - 30, 56, 60, 8), c, { sh: 0, lw: 4 }); x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.arc(bx, by - 30, 14, Math.PI, 0); x.stroke(); x.globalAlpha = 1; });
  ink(box(-270, 140, 540, 22, 8), '#c9b48b', { sh: 5 }); x.restore();
}
function rig(X, Y, s, t) { x.save(); x.translate(X, Y); x.scale(s, s);
  ink(box(-90, -20, 180, 26, 6), '#4b5563'); [-70, -20, 30, 70].forEach(a => ink(box(a - 6, 6, 12, 90, 4), ORANGE, { sh: 0 }));
  x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(-30, -20); x.lineTo(0, -150); x.lineTo(30, -20); x.moveTo(-20, -60); x.lineTo(20, -60); x.moveTo(-12, -100); x.lineTo(12, -100); x.stroke();
  for (let k = 0; k < 2; k++) { x.strokeStyle = BLUE; x.lineWidth = 6; x.beginPath(); for (let i = -130; i <= 130; i += 10) { const yy = 80 + k * 18 + Math.sin(i / 20 + t * 3 + k) * 6; i === -130 ? x.moveTo(i, yy) : x.lineTo(i, yy); } x.stroke(); }
  x.restore(); }
function tv(X, Y, s) { x.save(); x.translate(X, Y); x.scale(s, s); ink(box(-90, -60, 180, 120, 14), NAVY); ink(box(-76, -48, 152, 96, 8), '#fde68a', { sh: 0, lw: 3 });
  ink(() => { x.beginPath(); x.moveTo(-14, -24); x.lineTo(24, 0); x.lineTo(-14, 24); x.closePath(); }, RED, { sh: 0, lw: 3 }); x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(-30, 60); x.lineTo(-44, 84); x.moveTo(30, 60); x.lineTo(44, 84); x.stroke(); x.restore(); }
function solar(X, Y, s, t) { x.save(); x.translate(X, Y); x.scale(s, s);
  x.save(); x.translate(-230, -170); x.rotate(t * 0.5); for (let k = 0; k < 12; k++) { x.rotate(Math.PI / 6); ink(box(78, -8, 44, 16, 8), '#ffcc33', { sh: 0, lw: 4 }); } x.restore(); ink(circ(-230, -170, 66), '#ffd84a');
  x.fillStyle = INK; x.beginPath(); x.arc(-250, -180, 7, 0, 7); x.arc(-210, -180, 7, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(-230, -165, 22, 0.3, Math.PI - 0.3); x.stroke();
  for (let k = 0; k < 3; k++) { x.save(); x.translate(-200 + k * 170, 60); x.transform(1, 0, -0.3, 1, 0, 0); ink(box(-70, -50, 140, 100, 8), '#1e3a8a');
    x.strokeStyle = '#93c5fd'; x.lineWidth = 3; for (let a = -35; a <= 35; a += 35) { x.beginPath(); x.moveTo(a, -50); x.lineTo(a, 50); x.stroke(); } x.beginPath(); x.moveTo(-70, 0); x.lineTo(70, 0); x.stroke();
    const sp = (((t * 0.7) - k * 0.15) % 1 + 1) % 1; x.save(); rr(-70, -50, 140, 100, 8); x.clip(); x.fillStyle = 'rgba(255,255,255,0.45)'; x.beginPath(); x.moveTo(-120 + sp * 260, -50); x.lineTo(-80 + sp * 260, -50); x.lineTo(-120 + sp * 260, 50); x.lineTo(-160 + sp * 260, 50); x.fill(); x.restore();
    ink(box(-6, 50, 12, 50, 3), '#6b7280', { sh: 0, lw: 3 }); x.restore(); }
  const lv = (t * 0.3) % 1; ink(box(200, -170, 120, 230, 20), '#fff'); ink(box(235, -195, 50, 26, 6), INK, { sh: 0 });
  x.save(); rr(212, -158, 96, 206, 12); x.clip(); x.fillStyle = GREEN; x.fillRect(212, 48 - 206 * lv, 96, 206 * lv); x.restore();
  TX('⚡', 260, -55, { font: PO(800, 70) }); ink(box(-330, 112, 690, 22, 8), '#c9b48b', { sh: 5 }); x.restore(); }
function moneyBag(X, Y, s, t) { if (s <= 0) return; x.save(); x.translate(X, Y); x.scale(s, s); x.rotate(Math.sin(t * 2) * 0.04);
  ink(() => { x.beginPath(); x.moveTo(-50, -120); x.quadraticCurveTo(0, -90, 50, -120); x.lineTo(30, -70); x.quadraticCurveTo(150, -20, 130, 80); x.quadraticCurveTo(110, 150, 0, 150); x.quadraticCurveTo(-110, 150, -130, 80); x.quadraticCurveTo(-150, -20, -30, -70); x.closePath(); }, '#c9a36a');
  ink(box(-44, -84, 88, 20, 8), RED, { sh: 0, lw: 4 }); TX('₹', 0, 40, { font: BR(130), c: '#7a5320' }); x.restore(); }
function building(X, base, w, h, col, t) {
  ink(box(X - w / 2, base - h, w, h, 10), col); x.fillStyle = 'rgba(255,255,255,0.6)';
  for (let r = base - h + 120; r < base - 30; r += 46) for (let c = X - w / 2 + 24; c < X + w / 2 - 30; c += 44) { if (((r * 7 + c * 3) / 13 + Math.floor(t * 2)) % 5 < 3.5) x.fillRect(c, r, 22, 26); }
}

// ---------- donut (2.5D thick ring) ----------
const SL = [{ k: 'o2c', v: 41.2, c: GOLD, n: 'REFINERY' }, { k: 'jio', v: 36.3, c: BLUE, n: 'JIO' }, { k: 'ret', v: 10.0, c: GREEN, n: 'RETAIL' }, { k: 'og', v: 8.0, c: ORANGE, n: 'OIL & GAS' }, { k: 'oth', v: 4.5, c: GREY, n: 'MEDIA+' }];
function donut(CX, CY, R, t, grow, hi) {
  const sum = SL.reduce((s, q) => s + q.v, 0), r0 = R * 0.52, D = 34;
  const sector = (a, b, rO, rI, dy = 0, pop = 0, m = 0) => { const mx = Math.cos(m) * pop, my = Math.sin(m) * pop * 0.62;
    x.beginPath(); x.ellipse(CX + mx, CY + my + dy, rO, rO * 0.62, 0, a, b); x.ellipse(CX + mx, CY + my + dy, rI, rI * 0.62, 0, b, a, true); x.closePath(); };
  x.fillStyle = 'rgba(22,19,15,0.18)'; x.beginPath(); x.ellipse(CX + 10, CY + D + 26, R + 10, (R + 10) * 0.62, 0, 0, 7); x.fill();
  let a0 = -Math.PI / 2; const parts = [];
  SL.forEach(q => { const span = (q.v / sum) * Math.PI * 2, p = eo(grow[q.k] || 0); if (p > 0) parts.push([q, a0, a0 + span * p, a0 + span / 2]); a0 += span; });
  parts.forEach(([q, a, b, m]) => { const pop = hi === q.k ? 26 : 0; for (let d = D; d > 0; d -= 2) { sector(a, b, R, r0, d, pop, m); x.fillStyle = shade(q.c, -0.35); x.fill(); } });
  parts.forEach(([q, a, b, m]) => { const pop = hi === q.k ? 26 + 4 * Math.sin(t * 6) : 0, lift = hi === q.k ? -16 : 0; sector(a, b, R, r0, lift, pop, m); x.fillStyle = q.c; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    if (b - a > 0.3) { const rm = (R + r0) / 2; TX(Math.round(q.v) + '%', CX + Math.cos(m) * (rm + pop), CY + Math.sin(m) * (rm + pop) * 0.62 + lift, { font: BB(q.v > 20 ? 72 : 48), c: '#fff', out: 7 }); } });
}

// ---------- segments ----------
const SEG = [], PUNCH = [], SHAKE = [];
const H0 = { lvl: wt(0, 'jitni'), sl: wt(0, 'sri'), dg: wt(0, 'lagbhag') };
PUNCH.push([H0.lvl, 0.06], [H0.sl, 0.06]); SHAKE.push([H0.lvl + 0.2, 10]);
SEG[0] = t => {
  paper(t);
  TX('Size ka khel', 540, 222, { font: SE(46), c: RED });
  TX('RELIANCE', 540, 300, { font: BR(118), maxW: 900 }); TX('= MOROCCO 🌍', 540, 410, { font: BR(96), c: GOLD, shadow: 5 });
  const lv = eo(pr(t, H0.lvl - 0.6, H0.lvl + 0.3));
  scale(540, 560, t, lv, (px, py) => { for (let k = 0; k < 6; k++) coin(px, py - 26 - k * 28, 80); }, (px, py) => flagMorocco(px - 60, py - 240, 120, 80, t));
  const lx = 240, rx = 840;
  sticker(lx, 1190, 330, 150, '#fff3c4', { rot: -0.04 }); TX('RELIANCE', lx, 1150, { font: BR(44) }); TX('₹18 lakh cr', lx, 1200, { font: BB(64), c: '#b07709' }); TX('≈ $195 bn (4 Dec)', lx, 1240, { font: PO(700, 24), c: '#5b5348' });
  sticker(rx, 1190, 330, 150, '#ffe1dc', { rot: 0.04 }); TX('MOROCCO GDP', rx, 1150, { font: BR(40) }); TX('$196 bn', rx, 1200, { font: BB(64), c: RED }); TX('IMF 2026', rx, 1240, { font: PO(700, 24), c: '#5b5348' });
  const sp = eb(pr(t, H0.sl - 0.1, H0.sl + 0.3)); if (sp > 0) { sticker(470, 1380, 640, 110, '#dbeafe', { sc: sp, rot: -0.02 }); x.save(); x.translate(470, 1380); x.scale(sp, sp); TX('🇱🇰 SRI LANKA: $111 bn', 0, 2, { font: BR(48), maxW: 580 }); x.restore(); }
  stamp('1.8X', 880, 1380, t, H0.dg, RED, 84, 0.12);
  TX('*Market cap ≠ GDP · sirf size ka andaza', 540, 1462, { font: PO(600, 26), c: '#6b6357' });
};
const S1 = { n1: wt(1, 'number'), beti: wt(1, 'iski'), jio: wt(1, 'jio'), n2: tl.lines[1].words.slice(-2)[0].s };
PUNCH.push([S1.n1, 0.05], [S1.n2, 0.07]);
SEG[1] = t => {
  paper(t, BLUE); kicker('Market cap · 4 Dec 2026', t, LS(1)); headline('INDIA KI NO.1 🏆', t, LS(1));
  const base = 1190, p1 = eo(pr(t, S1.n1 - 0.5, S1.n1 + 0.2)), p2 = eo(pr(t, S1.jio - 0.1, S1.jio + 0.5));
  ink(box(120, base, 840, 40, 10), '#c9b48b', { sh: 6 });
  if (p1 > 0) { building(360, base, 280, 560 * p1, GOLD_L, t); TX('#1', 360, base - 560 * p1 + 60, { font: BB(110), alpha: pr(t, S1.n1, S1.n1 + 0.2) }); }
  if (p2 > 0) { building(760, base, 240, 400 * p2, '#93c5fd', t); TX('#2', 760, base - 400 * p2 + 60, { font: BB(100), alpha: pr(t, S1.n2 - 0.2, S1.n2) }); }
  sticker(360, 470, 330, 100, '#fff', { sc: eb(pr(t, S1.n1, S1.n1 + 0.3)), rot: -0.03 }); TX('RELIANCE', 360, 472, { font: BR(56), alpha: pr(t, S1.n1, S1.n1 + 0.2) });
  TX('₹18.2 lakh cr', 360, 572, { font: BB(52), c: '#b07709', alpha: pr(t, S1.n1 + 0.1, S1.n1 + 0.3) });
  sticker(760, 700, 260, 100, '#fff', { sc: eb(pr(t, S1.jio, S1.jio + 0.3)), rot: 0.04 }); TX('JIO', 760, 702, { font: BR(60), c: BLUE, alpha: pr(t, S1.jio, S1.jio + 0.2) });
  TX('listing ke din', 760, 765, { font: PO(700, 28), c: '#5b5348', alpha: pr(t, S1.n2 - 0.2, S1.n2) });
  const fl = pr(t, S1.beti, S1.beti + 0.5); if (fl > 0) { x.save(); x.setLineDash([14, 12]); x.strokeStyle = RED; x.lineWidth = 6; x.beginPath(); x.moveTo(530, 460); x.quadraticCurveTo(700, 400, 530 + 230 * fl, 460 + 190 * fl); x.stroke(); x.restore();
    TX('beti 👶', 690, 440, { font: SE(56), c: RED, alpha: fl }); }
  sticker(540, 1330, 900, 110, '#dbeafe', { sc: eb(pr(t, S1.n2, S1.n2 + 0.35)) });
  TX('Jio IPO ₹30,188 Cr · India ka sabse bada IPO', 540, 1332, { font: PO(800, 36), alpha: pr(t, S1.n2, S1.n2 + 0.3), maxW: 840 });
};
const S2 = { num: wt(2, '₹95'), ten: wt(2, '$10'), pe: wt(2, 'pehli') };
PUNCH.push([S2.num, 0.06], [S2.ten, 0.08]); SHAKE.push([S2.ten + 0.1, 12]);
SEG[2] = t => {
  paper(t, GREEN); kicker('FY26 · Apr 2025 – Mar 2026', t, LS(2), GREEN); headline('MUNAFA KITNA? 💰', t, LS(2));
  for (let k = 0; k < 6; k++) { const p = ((t * 0.7) + k / 6) % 1; x.globalAlpha = 1 - p * 0.6; coin(290 + k * 100, 430 + p * 320, 30); x.globalAlpha = 1; }
  moneyBag(540, 600, 1.15 * eb(pr(t, LS(2), LS(2) + 0.4)), t);
  const p = eo(pr(t, LS(2) + 0.2, S2.num + 0.6)); TX('₹' + Math.round(95754 * p).toLocaleString('en-IN'), 540, 920, { font: BB(210), c: GREEN, out: 10, oc: INK });
  TX('CRORE · NET PROFIT', 540, 1035, { font: BR(48), alpha: pr(t, S2.num, S2.num + 0.4) });
  stamp('$10 BN+ CLUB', 540, 1165, t, S2.ten, RED, 88, -0.05);
  TX('Company ke mutabik: aisi pehli Indian company', 540, 1265, { font: PO(700, 30), c: '#5b5348', alpha: pr(t, S2.pe, S2.pe + 0.3), maxW: 900 });
  sticker(540, 1375, 820, 96, '#dcfce7', { sc: eb(pr(t, S2.pe + 0.3, S2.pe + 0.6)) });
  TX('Q2 FY27: ₹29,550 Cr · ab tak ka record', 540, 1377, { font: PO(800, 34), alpha: pr(t, S2.pe + 0.3, S2.pe + 0.6), maxW: 760 });
};
const S3 = { jam: wt(3, 'jamnagar') }, S4 = { jio: wt(4, 'jio') }, S5 = { ret: wt(5, 'retail'), og: wt(5, 'oil'), md: wt(5, 'jiohotstar') };
PUNCH.push([wt(3, '41'), 0.06], [wt(4, '36'), 0.06], [S5.ret, 0.05]);
function donutScene(t) {
  paper(t, ORANGE); kicker('Q2 FY27 · kamai (EBITDA) ka hissa', t, LS(3), ORANGE); headline('PAISA KAHAN SE? 🤔', t, LS(3));
  const grow = { o2c: pr(t, S3.jam, S3.jam + 0.9), jio: pr(t, S4.jio, S4.jio + 0.8), ret: pr(t, S5.ret, S5.ret + 0.6), og: pr(t, S5.og, S5.og + 0.5), oth: pr(t, S5.md, S5.md + 0.5) };
  const hi = t < S4.jio - 0.1 ? 'o2c' : t < S5.ret - 0.1 ? 'jio' : 'ret';
  donut(540, 580, 300, t, grow, hi);
  const cur = SL.find(q => q.k === hi), info = {
    o2c: ['1/3 · JAMNAGAR REFINERY', 'Duniya ki sabse badi single-site · roz 14 lakh barrel', refinery, S3.jam],
    jio: ['2/3 · JIO', '54.2 crore grahak · Meta + Google bhi shareholder', jio, S4.jio],
    ret: ['3/3 · RETAIL', '~20,000 stores · 38.7 crore registered grahak', store, S5.ret] }[hi];
  const cp = eb(pr(t, info[3] - 0.1, info[3] + 0.3));
  sticker(540, 1180, 980, 400, '#fffaf0', { sc: cp, r: 30 });
  if (cp > 0.4) { x.save(); rr(56, 986, 968, 388, 26); x.clip(); info[2](265, 1200, 0.62, t); x.restore();
    TX(info[0], 735, 1070, { font: BR(44), c: shade(cur.c, -0.2), maxW: 520 }); TX(Math.round(cur.v) + '%', 735, 1165, { font: BB(130), c: cur.c, out: 8 });
    TX(info[1], 735, 1260, { font: PO(700, 25), c: '#3f3a33', maxW: 520 });
    if (hi === 'ret') { const a = pr(t, S5.og, S5.og + 0.3); if (a > 0) { x.globalAlpha = a; rig(610, 1330, 0.28, t); tv(860, 1330, 0.36); TX('Oil & Gas 8% · Media ~4.5%', 735, 1330, { font: PO(800, 22), c: '#5b5348' }); x.globalAlpha = 1; } } }
}
SEG[3] = SEG[4] = SEG[5] = donutScene;
const S6 = { sol: wt(6, 'solar'), bat: wt(6, 'battery'), anil: wt(6, 'anil'), al: wt(6, 'alag') };
PUNCH.push([S6.anil, 0.05]);
SEG[6] = t => {
  paper(t, '#facc15'); kicker('Jamnagar · giga factories', t, LS(6), '#b07709'); headline('AAGE KA DAAV ☀️🔋', t, LS(6));
  const ip = eb(pr(t, S6.sol - 0.2, S6.sol + 0.3)); if (ip > 0) solar(540, 640, 0.95 * ip, t);
  TX('Company target: kamai FY28 se', 540, 830, { font: PO(800, 32), c: '#5b5348', alpha: pr(t, S6.bat, S6.bat + 0.4) });
  const sp = pr(t, S6.anil - 0.3, S6.anil + 0.4); if (sp > 0) { x.save(); x.globalAlpha = cl(sp * 1.5);
    sticker(540, 950, 520, 90, NAVY); TX('2005 · AMBANI BANTWARA', 540, 952, { font: BR(40), c: '#fff', maxW: 480 });
    x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(540, 995); x.lineTo(540, 1040); x.lineTo(280, 1040); x.lineTo(280, 1090); x.moveTo(540, 1040); x.lineTo(800, 1040); x.lineTo(800, 1090); x.stroke();
    sticker(280, 1200, 440, 200, '#fff3c4', { rot: -0.02 }); TX('MUKESH AMBANI', 280, 1145, { font: BR(40), maxW: 400 }); TX('Reliance Industries', 280, 1200, { font: PO(800, 30) }); TX('Jio · Retail · Refinery', 280, 1248, { font: PO(700, 24), c: '#5b5348' });
    const ap = eb(pr(t, S6.al - 0.2, S6.al + 0.2)); sticker(800, 1200, 440, 200, '#ffe1dc', { sc: ap, rot: 0.02 });
    if (ap > 0.5) { TX('ANIL AMBANI', 800, 1145, { font: BR(40), maxW: 400 }); TX('Reliance Power / Infra', 800, 1200, { font: PO(800, 28), maxW: 400 }); }
    x.restore(); stamp('ALAG GROUP', 800, 1365, t, S6.al, RED, 54, -0.05); }
};
const S7 = { r: wt(7, 'reliance'), j: wt(7, 'jio'), z: wt(7, 'zero'), c: wt(7, 'comment') };
const JFi = tl.lines[7].words.findIndex(w => /financial/i.test(w.w)), JF = JFi >= 0 ? tl.lines[7].words[JFi].s : S7.j + 0.5;
SEG[7] = t => {
  paper(t, RED); kicker('Sach batao…', t, LS(7)); headline('AAPKE PORTFOLIO MEIN? 👀', t, LS(7), INK, 84);
  [['RELIANCE', 'Reliance Industries', '#fff3c4', S7.r], ['JIO', 'Jio Platforms', '#dbeafe', S7.j], ['JIO FINANCIAL', 'Jio Financial Services', '#dcfce7', JF]].forEach(([a, b, c, t0], i) => {
    const p = eb(pr(t, t0 - 0.1, t0 + 0.3)), Y = 480 + i * 150, rot = [-0.03, 0.02, -0.015][i];
    sticker(540, Y, 840, 120, c, { sc: p, rot }); if (p > 0.4) { x.save(); x.translate(540, Y); x.rotate(rot);
      ink(box(-390, -30, 60, 60, 10), '#fff', { sh: 0, lw: 5 }); TX(a, -300, -14, { font: BR(52), a: 'left', maxW: 480 }); TX(b, -300, 30, { font: PO(700, 26), c: '#5b5348', a: 'left' }); TX('share certificate', 380, 34, { font: SE(26), c: '#8d6b2a', a: 'right' }); x.restore(); } });
  ['0', '1', '2', '3'].forEach((n, i) => { const p = eb(pr(t, S7.z + i * 0.25, S7.z + i * 0.25 + 0.3)); if (p <= 0) return; const X = 330 + i * 190, Y = 1000, pu = 1 + 0.05 * Math.sin(t * 7 + i);
    x.save(); x.translate(X, Y); x.scale(p * pu, p * pu); ink(circ(0, 0, 78), [GOLD_L, '#93c5fd', '#86efac', '#fca5a5'][i]); TX(n, 0, 6, { font: BB(120) }); x.restore(); });
  TX('Comment karo 👇', 620, 1170, { font: BR(76), sc: eb(pr(t, S7.c - 0.1, S7.c + 0.3)) });
};
const GROUP = [0, 1, 2, 3, 3, 3, 6, 7];

// ---------- camera ----------
function cam(t, i) {
  const k = pr(t, LS(i), LE(i) + 0.2); let s = 1 + 0.04 * eio(k), dx = Math.sin(t * 0.7 + i) * 6, dy = Math.cos(t * 0.5 + i) * 5, r = Math.sin(t * 0.4 + i * 2) * 0.003;
  PUNCH.forEach(([pt, amt]) => { const d = t - pt; if (d > 0 && d < 0.5) s += amt * Math.exp(-d * 9) * Math.sin(Math.min(d * 18, Math.PI / 2)); });
  SHAKE.forEach(([st, amt]) => { const d = t - st; if (d > 0 && d < 0.45) { const e = (1 - d / 0.45) * amt; dx += Math.sin(t * 90) * e; dy += Math.cos(t * 77) * e * 0.7; } });
  return { s, dx, dy, r };
}
function withCam(t, i, fn) { const c = cam(t, i); x.save(); x.translate(540 + c.dx, 800 + c.dy); x.rotate(c.r); x.scale(c.s, c.s); x.translate(-540, -800); fn(t); x.restore(); }

// ---------- chrome ----------
const chunks = []; tl.lines.forEach(Ln => { let cur = []; Ln.words.forEach((w, i) => { cur.push(w); const ch = cur.map(c => c.w).join(' ').length; if (cur.length >= 4 || ch >= 24 || (/[.,!?…:]$/.test(w.w) && cur.length >= 2) || i === Ln.words.length - 1) { chunks.push(cur); cur = []; } }); });
chunks.forEach((c, i) => { c.s = c[0].s - 0.05; c.e = i + 1 < chunks.length ? Math.min(chunks[i + 1][0].s - 0.05, c[c.length - 1].e + 0.7) : c[c.length - 1].e + 0.6; });
function captions(t) {
  const c = chunks.find(c => t >= c.s && t < c.e); if (!c) return;
  const pop = 1 + 0.08 * (1 - eo(pr(t, c.s, c.s + 0.15)));
  x.font = PO(800, 44); const sp = x.measureText(' ').width, ws = c.map(w => x.measureText(w.w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (c.length - 1);
  const pw = tw + 56, Y = 1566; x.save(); x.translate(540, Y); x.scale(pop, pop); x.translate(-540, -Y);
  const X = 540 - pw / 2; x.globalAlpha = Math.min(pr(t, c.s, c.s + 0.08), 1 - pr(t, c.e - 0.08, c.e));
  x.fillStyle = INK; rr(X + 6, Y - 40, pw, 84, 22); x.fill(); rr(X, Y - 46, pw, 84, 22); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  let cx = X + 28; x.textBaseline = 'middle'; x.textAlign = 'left'; const last = c.findLastIndex(q => t >= q.s);
  c.forEach((w, i) => { x.fillStyle = t >= w.s ? (i === last ? RED : INK) : '#a39a8c'; x.fillText(w.w, cx, Y - 2); cx += ws[i] + sp; }); x.restore(); x.globalAlpha = 1;
}
function chrome(t) {
  x.save(); rr(48, 56, 92, 92, 22); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); x.drawImage(mark, 250, 75, 755, 755, 58, 66, 72, 72); x.restore();
  TX('@financejunction.in', 156, 102, { font: PO(800, 28), a: 'left' });
  TX('not advice', 1030, 102, { font: '500 24px "JetBrains Mono", monospace', a: 'right', c: '#6b6357' });
  x.fillStyle = 'rgba(22,19,15,0.12)'; x.fillRect(0, 0, W, 10); x.fillStyle = RED; x.fillRect(0, 0, W * cl(t / total), 10);
  TX('Data: RIL Q2 FY27 results · Annual Report 2025-26 · IMF · Yahoo (4 Dec 2026)', 540, 1508, { font: PO(600, 21), c: '#6b6357', maxW: 960 });
}
function endCard(t) {
  const p = pr(t, total - 1.5, total - 1.2); if (p <= 0) return;
  x.globalAlpha = p; paper(t); const s = eb(pr(t, total - 1.5, total - 1.0)); x.save(); x.translate(540, 780); x.scale(s, s); x.globalCompositeOperation = 'multiply'; x.drawImage(logo, -260, -260, 520, 520); x.restore();
  TX('Follow @financejunction.in 🔔', 540, 1130, { font: BR(60), maxW: 960 }); TX('Not investment advice', 540, 1210, { font: PO(700, 30), c: '#6b6357' }); x.globalAlpha = 1;
}

// ---------- ONE fixed action bar (user 7 Dec: sirf ek jagah, mast animation) ----------
// ❤️ LIKE · ➕ FOLLOW · 🔁 REPOST · 🔖 SAVE. A cartoon hand taps one button every ~2.2 s:
// like = heart burst + count up, follow = morphs to "✓ FOLLOWING", repost = arrows spin + ripple, save = bookmark fills gold + sparkles.
// During the last question (CTA) the bar grows and fires all four as a fast combo.
const BTN = [{ k: 'like', l: 'LIKE', c: '#ef4444' }, { k: 'follow', l: 'FOLLOW', c: BLUE }, { k: 'repost', l: 'REPOST', c: GREEN }, { k: 'save', l: 'SAVE', c: GOLD }];
const burst = Array.from({ length: 10 }, (_, i) => ({ a: -Math.PI / 2 + (i - 4.5) * 0.28, v: 120 + (i % 3) * 50, s: 0.6 + (i % 4) * 0.15 }));
function heartPath(X, Y, r) { x.beginPath(); x.moveTo(X, Y + r * 0.9); x.bezierCurveTo(X - r * 1.6, Y - r * 0.1, X - r * 0.9, Y - r * 1.3, X, Y - r * 0.45); x.bezierCurveTo(X + r * 0.9, Y - r * 1.3, X + r * 1.6, Y - r * 0.1, X, Y + r * 0.9); x.closePath(); }
function iconDraw(k, X, Y, r, on, p, t) {
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  if (k === 'like') { const pu = on ? 1 + 0.35 * Math.sin(Math.min(p * 3, 1) * Math.PI) : 1; heartPath(X, Y + 2, r * 0.62 * pu); x.fillStyle = on ? '#ef4444' : '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  if (k === 'follow') { if (on && p > 0.25) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.moveTo(X - r * 0.45, Y); x.lineTo(X - r * 0.1, Y + r * 0.35); x.lineTo(X + r * 0.5, Y - r * 0.35); x.stroke(); }
    else { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(X - r * 0.15, Y - r * 0.28, r * 0.26, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(X - r * 0.15, Y + r * 0.55, r * 0.5, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.moveTo(X + r * 0.45, Y - r * 0.2); x.lineTo(X + r * 0.45, Y + r * 0.3); x.moveTo(X + r * 0.2, Y + r * 0.05); x.lineTo(X + r * 0.7, Y + r * 0.05); x.stroke(); } }
  if (k === 'repost') { x.translate(X, Y); x.rotate(on ? eo(Math.min(p * 1.6, 1)) * Math.PI * 2 : 0); x.strokeStyle = on ? '#fff' : INK; x.lineWidth = 7;
    x.beginPath(); x.arc(0, 0, r * 0.45, -2.6, 0.2); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.45, 0.55, 3.35); x.stroke();
    x.fillStyle = on ? '#fff' : INK; [[0.2, 1], [3.35, 1]].forEach(([a]) => { const ax = Math.cos(a) * r * 0.45, ay = Math.sin(a) * r * 0.45; x.beginPath(); x.moveTo(ax - 9, ay - 4); x.lineTo(ax + 9, ay - 4); x.lineTo(ax, ay + 10); x.closePath(); x.save(); x.translate(ax, ay); x.rotate(a); x.translate(-ax, -ay); x.fill(); x.restore(); }); }
  if (k === 'save') { const fillH = on ? eo(Math.min(p * 2, 1)) : 0; const bw = r * 0.62, bh = r * 0.9;
    const path = () => { x.beginPath(); x.moveTo(X - bw / 2, Y - bh / 2); x.lineTo(X + bw / 2, Y - bh / 2); x.lineTo(X + bw / 2, Y + bh / 2); x.lineTo(X, Y + bh / 4); x.lineTo(X - bw / 2, Y + bh / 2); x.closePath(); };
    path(); x.fillStyle = '#fff'; x.fill(); x.save(); path(); x.clip(); x.fillStyle = GOLD; x.fillRect(X - bw, Y + bh / 2 - bh * fillH, bw * 2, bh * fillH); x.restore(); path(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  x.restore();
}
function actionBar(t) {
  const t0 = 2.6; if (t < t0 || t > total - 1.5) return;
  const cta = t >= LS(7), inP = eb(pr(t, t0, t0 + 0.45)), grow = cta ? 1 + 0.07 * eb(pr(t, LS(7), LS(7) + 0.5)) : 1;
  const CY = 1690, gap = 230, n = BTN.length, X0 = 540 - gap * (n - 1) / 2;
  // which button is "active": normal = one every 2.2s; CTA = fast combo every 0.6s
  const per = cta ? 0.6 : 2.2, base = cta ? LS(7) : t0, idx = Math.floor((t - base) / per) % n, ph = ((t - base) % per) / per;
  x.save(); x.translate(540, CY); x.scale(inP * grow, inP * grow); x.translate(-540, -CY);
  // pill tray
  x.fillStyle = INK; rr(60 + 8, CY - 78 + 8, 960, 156, 78); x.fill(); rr(60, CY - 78, 960, 156, 78); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  BTN.forEach((b, i) => { const X = X0 + i * gap, on = i === idx, p = on ? ph : 0, tap = on && ph > 0.18 && ph < 0.32;
    const sc = (tap ? 0.86 : 1) * (on ? 1 + 0.08 * Math.sin(Math.min(ph * 4, 1) * Math.PI) : 1);
    x.save(); x.translate(X, CY - 8); x.scale(sc, sc);
    if (on && ph > 0.25) { const rp = pr(ph, 0.25, 0.9); x.globalAlpha = 1 - rp; x.strokeStyle = b.c; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 52 + rp * 50, 0, 7); x.stroke(); x.globalAlpha = 1; }
    const active = on && ph > 0.25; x.fillStyle = INK; x.beginPath(); x.arc(5, 5, 50, 0, 7); x.fill();
    x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fillStyle = active && b.k !== 'like' && b.k !== 'save' ? b.c : '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    iconDraw(b.k, 0, 0, 52, active, pr(ph, 0.25, 1), t); x.restore();
    const lab = b.k === 'follow' && active ? '✓ FOLLOWING' : b.l; TX(lab, X, CY + 58, { font: PO(800, b.k === 'follow' && active ? 20 : 24), c: on ? shade(b.c, -0.2) : INK });
    // per-button tap effects
    if (on && ph > 0.25) { const e = pr(ph, 0.25, 1);
      if (b.k === 'like') burst.forEach(q => { const d = eo(e) * q.v; x.globalAlpha = 1 - e; heartPath(X + Math.cos(q.a) * d, CY - 8 + Math.sin(q.a) * d, 14 * q.s); x.fillStyle = '#ef4444'; x.fill(); x.globalAlpha = 1; });
      if (b.k === 'save') for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + t, d = 50 + e * 45; x.globalAlpha = 1 - e; TX('✦', X + Math.cos(a) * d, CY - 8 + Math.sin(a) * d, { font: PO(800, 26), c: GOLD }); x.globalAlpha = 1; }
      if (b.k === 'like' || b.k === 'save') TX(b.k === 'like' ? '+1 ❤️' : 'SAVED!', X, CY - 100 - e * 40, { font: BR(34), c: b.c, alpha: 1 - e, out: 6, oc: '#fffaf0' }); }
  });
  // cartoon tapping hand (drawn, not emoji) moves to the active button
  const prevX = X0 + ((idx + n - 1) % n) * gap, curX = X0 + idx * gap, hx = prevX + (curX - prevX) * eo(pr(ph, 0, 0.18)), press = ph > 0.18 && ph < 0.32 ? 1 : 0;
  x.save(); x.translate(hx + 46, CY + 52 - press * 18); x.rotate(-0.45); x.scale(0.85, 0.85);
  x.fillStyle = '#f2c9a0'; x.strokeStyle = INK; x.lineWidth = 5; rr(-13, -62, 26, 70, 13); x.fill(); x.stroke(); rr(-30, 0, 66, 62, 22); x.fill(); x.stroke();
  x.fillStyle = '#fff'; rr(-34, 54, 74, 26, 8); x.fill(); x.stroke(); x.restore();
  x.restore();
  // headline sticker above tray during CTA combo
  if (cta) TX('Like · Follow · Repost · Save karo! 🙏', 540, 1420, { font: BR(40), c: RED, sc: eb(pr(t, LS(7) + 0.2, LS(7) + 0.6)), out: 8, oc: '#fffaf0', maxW: 940 });
}

// Junction Bhai (hidden on chart / illustration scenes so nothing is covered)
const segStart = i => i === 0 ? 0 : LS(i) - 0.12;
const seg = t => { let i = 0; for (let k = 0; k < tl.lines.length; k++) if (t >= segStart(k)) i = k; return i; };
const MPOS = t => { const i = seg(t); if (i === 0 || (i >= 3 && i <= 6)) return { x: 120, y: 1430, s: 0.0001 }; return i === 7 ? { x: 130, y: 1440, s: 0.55 } : { x: 115, y: 1440, s: 0.48 }; };
const MOODS = [[1, 'happy'], [2, 'happy'], [7, 'thumbs']];
const fj = { overlays: [], ctx: x };
await mascot(fj, { pos: MPOS, appear: 0.2, moods: MOODS.map(([i, m]) => ({ t0: segStart(i), t1: i + 1 < tl.lines.length ? segStart(i + 1) : 1e9, mood: m })) });

const TR = 0.34;
window.renderFrame = t => {
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  const i = seg(t), g = GROUP[i], prevG = i > 0 ? GROUP[i - 1] : g;
  const t0 = segStart(i), p = i > 0 && g !== prevG ? eio(pr(t, t0, t0 + TR)) : 1;
  if (p < 1) { // page wipe: new page slides up with an ink + gold edge
    withCam(t, i - 1, SEG[i - 1]);
    x.save(); x.translate(0, H * (1 - p)); x.beginPath(); x.rect(0, 0, W, H); x.clip(); withCam(t, i, SEG[i]); x.restore();
    x.fillStyle = INK; x.fillRect(0, H * (1 - p) - 12, W, 12); x.fillStyle = GOLD; x.fillRect(0, H * (1 - p) - 24, W, 12);
  } else withCam(t, i, SEG[i]);
  fj.overlays.forEach(f => f(t));
  captions(t); chrome(t);
  actionBar(t);
  endCard(t);
};
window.DUR = total; renderFrame(0); window.READY = true;
