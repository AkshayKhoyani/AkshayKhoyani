// ONE fixed action bar (user 7 Dec 2026: Like/Follow/Repost/Save sirf ek jagah, mast animation; IG UI pointers band).
// A cartoon hand taps one button every ~2.2 s: like = heart burst + "+1", follow = "✓ FOLLOWING", repost = arrows spin,
// save = bookmark fills gold + "SAVED!". From ctaStart the bar grows a little and fires all four as a fast combo.
// Usage: import { actionBar } from '/engine/actionbar.js';  overlay: actionBar(ctx, t, { start: 2.6, end: total - 1.5, ctaStart, y: 1690 })
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pr = (t, a, b) => cl((t - a) / (b - a));
const eo = v => 1 - Math.pow(1 - v, 3), eb = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const INK = '#16130f', GOLD = '#e8a91c', F = (w, s) => `${w} ${s}px Inter, "Noto Color Emoji", sans-serif`;
const BTN = [{ k: 'like', l: 'LIKE', c: '#ef4444' }, { k: 'follow', l: 'FOLLOW', c: '#2563eb' }, { k: 'repost', l: 'REPOST', c: '#1f9d55' }, { k: 'save', l: 'SAVE', c: GOLD }];
const burst = Array.from({ length: 10 }, (_, i) => ({ a: -Math.PI / 2 + (i - 4.5) * 0.28, v: 120 + (i % 3) * 50, s: 0.6 + (i % 4) * 0.15 }));
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function heart(x, X, Y, r) { x.beginPath(); x.moveTo(X, Y + r * 0.9); x.bezierCurveTo(X - r * 1.6, Y - r * 0.1, X - r * 0.9, Y - r * 1.3, X, Y - r * 0.45); x.bezierCurveTo(X + r * 0.9, Y - r * 1.3, X + r * 1.6, Y - r * 0.1, X, Y + r * 0.9); x.closePath(); }
function txt(x, s, X, Y, font, c, o = {}) { x.save(); x.globalAlpha *= cl(o.alpha ?? 1); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.out) { x.lineWidth = o.out; x.strokeStyle = o.oc || '#fff'; x.lineJoin = 'round'; x.strokeText(s, X, Y); } x.fillStyle = c; x.fillText(s, X, Y); x.restore(); }
function icon(x, k, X, Y, r, on, p) {
  x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
  if (k === 'like') { const pu = on ? 1 + 0.35 * Math.sin(Math.min(p * 3, 1) * Math.PI) : 1; heart(x, X, Y + 2, r * 0.62 * pu); x.fillStyle = on ? '#ef4444' : '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  if (k === 'follow') { if (on) { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.moveTo(X - r * 0.45, Y); x.lineTo(X - r * 0.1, Y + r * 0.35); x.lineTo(X + r * 0.5, Y - r * 0.35); x.stroke(); }
    else { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(X - r * 0.15, Y - r * 0.28, r * 0.26, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(X - r * 0.15, Y + r * 0.55, r * 0.5, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(X + r * 0.45, Y - r * 0.2); x.lineTo(X + r * 0.45, Y + r * 0.3); x.moveTo(X + r * 0.2, Y + r * 0.05); x.lineTo(X + r * 0.7, Y + r * 0.05); x.stroke(); } }
  if (k === 'repost') { x.translate(X, Y); x.rotate(on ? eo(Math.min(p * 1.6, 1)) * Math.PI * 2 : 0); x.strokeStyle = on ? '#fff' : INK; x.lineWidth = 7;
    x.beginPath(); x.arc(0, 0, r * 0.45, -2.6, 0.2); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.45, 0.55, 3.35); x.stroke();
    x.fillStyle = on ? '#fff' : INK; [0.2, 3.35].forEach(a => { const ax = Math.cos(a) * r * 0.45, ay = Math.sin(a) * r * 0.45; x.save(); x.translate(ax, ay); x.rotate(a); x.beginPath(); x.moveTo(-9, -4); x.lineTo(9, -4); x.lineTo(0, 10); x.closePath(); x.fill(); x.restore(); }); }
  if (k === 'save') { const fh = on ? eo(Math.min(p * 2, 1)) : 0, bw = r * 0.62, bh = r * 0.9;
    const path = () => { x.beginPath(); x.moveTo(X - bw / 2, Y - bh / 2); x.lineTo(X + bw / 2, Y - bh / 2); x.lineTo(X + bw / 2, Y + bh / 2); x.lineTo(X, Y + bh / 4); x.lineTo(X - bw / 2, Y + bh / 2); x.closePath(); };
    path(); x.fillStyle = '#fff'; x.fill(); x.save(); path(); x.clip(); x.fillStyle = GOLD; x.fillRect(X - bw, Y + bh / 2 - bh * fh, bw * 2, bh * fh); x.restore(); path(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); }
  x.restore();
}
export function actionBar(x, t, o) {
  const { start = 2.6, end = 1e9, ctaStart = 1e9, y: CY = 1690 } = o; if (t < start || t > end) return;
  const cta = t >= ctaStart, inP = eb(pr(t, start, start + 0.45)), grow = cta ? 1 + 0.07 * eb(pr(t, ctaStart, ctaStart + 0.5)) : 1;
  const gap = 230, n = 4, X0 = 540 - gap * 1.5, per = cta ? 0.6 : 2.2, base = cta ? ctaStart : start;
  const idx = Math.floor((t - base) / per) % n, ph = ((t - base) % per) / per;
  x.save(); x.translate(540, CY); x.scale(inP * grow, inP * grow); x.translate(-540, -CY);
  x.fillStyle = INK; rr(x, 68, CY - 70, 960, 156, 78); x.fill(); rr(x, 60, CY - 78, 960, 156, 78); x.fillStyle = '#fffaf0'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  BTN.forEach((b, i) => { const X = X0 + i * gap, on = i === idx, act = on && ph > 0.25, tap = on && ph > 0.18 && ph < 0.32;
    const sc = (tap ? 0.86 : 1) * (on ? 1 + 0.08 * Math.sin(Math.min(ph * 4, 1) * Math.PI) : 1);
    x.save(); x.translate(X, CY - 8); x.scale(sc, sc);
    if (act) { const rp = pr(ph, 0.25, 0.9); x.globalAlpha = 1 - rp; x.strokeStyle = b.c; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 52 + rp * 50, 0, 7); x.stroke(); x.globalAlpha = 1; }
    x.fillStyle = INK; x.beginPath(); x.arc(5, 5, 50, 0, 7); x.fill();
    x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fillStyle = act && (b.k === 'follow' || b.k === 'repost') ? b.c : '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    icon(x, b.k, 0, 0, 52, act, pr(ph, 0.25, 1)); x.restore();
    txt(x, b.k === 'follow' && act ? '✓ FOLLOWING' : b.l, X, CY + 58, F(800, b.k === 'follow' && act ? 20 : 24), on ? b.c : INK);
    if (act) { const e = pr(ph, 0.25, 1);
      if (b.k === 'like') burst.forEach(q => { const d = eo(e) * q.v; x.save(); x.globalAlpha = 1 - e; heart(x, X + Math.cos(q.a) * d, CY - 8 + Math.sin(q.a) * d, 14 * q.s); x.fillStyle = '#ef4444'; x.fill(); x.restore(); });
      if (b.k === 'save') for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + t, d = 50 + e * 45; txt(x, '✦', X + Math.cos(a) * d, CY - 8 + Math.sin(a) * d, F(800, 26), GOLD, { alpha: 1 - e }); }
      if (b.k === 'like' || b.k === 'save') txt(x, b.k === 'like' ? '+1 ❤️' : 'SAVED!', X, CY - 100 - e * 40, F(900, 34), b.c, { alpha: 1 - e, out: 6, oc: '#fffaf0' }); }
  });
  const prevX = X0 + ((idx + n - 1) % n) * gap, curX = X0 + idx * gap, hx = prevX + (curX - prevX) * eo(pr(ph, 0, 0.18)), press = ph > 0.18 && ph < 0.32 ? 1 : 0;
  x.save(); x.translate(hx + 46, CY + 52 - press * 18); x.rotate(-0.45); x.scale(0.85, 0.85);
  x.fillStyle = '#f2c9a0'; x.strokeStyle = INK; x.lineWidth = 5; rr(x, -13, -62, 26, 70, 13); x.fill(); x.stroke(); rr(x, -30, 0, 66, 62, 22); x.fill(); x.stroke();
  x.fillStyle = '#fff'; rr(x, -34, 54, 74, 26, 8); x.fill(); x.stroke(); x.restore();
  x.restore();
}
