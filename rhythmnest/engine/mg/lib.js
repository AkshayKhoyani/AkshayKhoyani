// Shared helpers + graphic builders (from the 2026 recap). Per-video timeline.js defines IMGS and buildTimeline().
const GOLD = '#ffcf4a', GOLD2 = '#ffe9a8', CYAN = '#33d6ff', RED = '#ff3b30', GRN = '#2ee59d';
const K = (...ks) => ks.map(([v, lo, la, z]) => [A(v), lo, la, z]);
const MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const CARACAS = [-66.9, 10.5], NYC = [-74.0, 40.7], BARAMATI = [74.58, 18.15], TEHRAN = [51.4, 35.7], TELAVIV = [34.8, 32.1];

// ---------- helpers ----------
const BLUR = {};
function hasImg(n) { return !!IMG[n]; }
function blurred(n) {
  if (BLUR[n]) return BLUR[n]; const im = IMG[n]; const c = document.createElement('canvas'); c.width = 960; c.height = 540;
  const x = c.getContext('2d'); x.filter = 'blur(10px) brightness(.55)'; if (im) x.drawImage(im, -40, -24, 1040, 588); BLUR[n] = c; return c;
}
function imgBg(n, t, s, e, o = {}) {
  if (!hasImg(n)) { stageBg(t, o.stage || '#10204a'); return; }
  const p = clamp((t - s) / (e - s)); const z = lerp(1.05, 1.18, p);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z);
  if (o.sharp) { const im = IMG[n]; const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
  else ctx.drawImage(blurred(n), -W / 2, -H / 2, W, H);
  ctx.restore();
  ctx.fillStyle = `rgba(0,0,0,${o.dark ?? .35})`; ctx.fillRect(0, 0, W, H);
}
function stageBg(t, tint = '#10204a', dust = true) {
  const g = ctx.createRadialGradient(W / 2, H * .42, 60, W / 2, H / 2, W * .75); g.addColorStop(0, tint); g.addColorStop(1, '#02040c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  beams(t, .7);
  ctx.save(); ctx.strokeStyle = 'rgba(120,180,255,.05)'; ctx.lineWidth = 1; const o = (t * 18) % 90; ctx.beginPath();
  for (let x = -90 + o; x < W; x += 90) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = -90 + o; y < H; y += 90) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); ctx.restore();
  if (dust) goldDust(t, .7);
}
function beams(t, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  for (let i = 0; i < 3; i++) {
    const ang = Math.sin(t * .35 + i * 2.1) * .35 + (i - 1) * .45; const x0 = W * (.2 + .3 * i);
    ctx.save(); ctx.translate(x0, -60); ctx.rotate(ang);
    const lg = ctx.createLinearGradient(0, 0, 0, H * 1.3); lg.addColorStop(0, 'rgba(200,220,255,.13)'); lg.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(260, H * 1.3); ctx.lineTo(-260, H * 1.3); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function goldDust(t, a = 1, n = 60) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const sp = .02 + rnd(i * 3.1) * .05; const y = H - ((t * sp * H * .25 + rnd(i) * H) % (H + 40)); const x = rnd(i * 7.7) * W + Math.sin(t * .7 + i) * 30;
    const s = 6 + rnd(i * 1.3) * 14; ctx.globalAlpha = a * (.25 + .6 * rnd(i * 2.2)) * (.6 + .4 * Math.sin(t * 2 + i));
    ctx.drawImage(SP_EMBER, x - s / 2, y - s / 2, s, s);
  }
  ctx.restore();
}
// code backgrounds (stand-ins for Meta clips)
function bgNet(t) { // AI neural network
  const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * .7); g.addColorStop(0, '#0b2a5a'); g.addColorStop(1, '#01040c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const N = 70, pts = []; for (let i = 0; i < N; i++) pts.push([W * rnd(i * 1.7) + Math.sin(t * .4 + i) * 40, H * rnd(i * 2.9) + Math.cos(t * .33 + i * 1.3) * 30]);
  ctx.save(); ctx.lineWidth = 1.5;
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < 230) { ctx.strokeStyle = `rgba(80,190,255,${.35 * (1 - d / 230)})`; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); } }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) { const s = 10 + 16 * (.5 + .5 * Math.sin(t * 3 + i)); ctx.globalAlpha = .9; ctx.drawImage(SP_WHITE, pts[i][0] - s / 2, pts[i][1] - s / 2, s, s); }
  // data pulses travelling
  for (let k = 0; k < 18; k++) { const i = Math.floor(rnd(k * 5.3) * N), j = Math.floor(rnd(k * 8.1) * N); const f = ((t * .5 + rnd(k)) % 1); const x = lerp(pts[i][0], pts[j][0], f), y = lerp(pts[i][1], pts[j][1], f); ctx.globalAlpha = .8; ctx.drawImage(SP_GLOW, x - 14, y - 14, 28, 28); }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H);
}
function bgCyber(t, col) { if (typeof col !== 'string') col = '255,40,60'; // red code rain + scanlines
  ctx.fillStyle = '#060104'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.font = `700 26px ${LF}`; ctx.textAlign = 'center';
  for (let c = 0; c < 64; c++) {
    const x = c * 30 + 15, sp = 120 + rnd(c) * 220, y0 = (t * sp + rnd(c * 3) * H) % (H + 400) - 200;
    for (let k = 0; k < 14; k++) { const y = y0 - k * 30; if (y < -30 || y > H + 30) continue; ctx.fillStyle = `rgba(${col},${(k === 0 ? 1 : .7) * (1 - k / 14)})`; ctx.fillText(String(Math.floor(rnd(c * 31 + k + Math.floor(t * 8)) * 10)), x, y); }
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = (t * 60) % 6; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function bgNeon(t) { // synthwave city (game stand-in, no real game imagery)
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12002a'); g.addColorStop(.55, '#5a0f6e'); g.addColorStop(.62, '#ff4fa3'); g.addColorStop(.63, '#14001f'); g.addColorStop(1, '#05000c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); const sy = H * .5; const sg = ctx.createLinearGradient(0, sy - 260, 0, sy + 80); sg.addColorStop(0, '#ffd23f'); sg.addColorStop(1, '#ff2f86'); ctx.fillStyle = sg; ctx.shadowColor = '#ff4fa3'; ctx.shadowBlur = 80; ctx.beginPath(); ctx.arc(W / 2, sy, 240, Math.PI, 0); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#5a0f6e'; for (let k = 0; k < 6; k++) ctx.fillRect(W / 2 - 260, sy - 30 - k * 34, 520, 4 + k * 1.5);
  // skyline
  ctx.fillStyle = '#0d0018'; for (let i = 0; i < 40; i++) { const bw = 40 + rnd(i) * 60, bh = 80 + rnd(i * 3) * 260, x = i * 50 - 20; ctx.fillRect(x, H * .63 - bh, bw, bh); }
  ctx.fillStyle = 'rgba(255,220,120,.7)'; for (let i = 0; i < 160; i++) { if (rnd(i * 9 + Math.floor(t * 2)) < .3) continue; ctx.fillRect(rnd(i * 4.1) * W, H * .63 - rnd(i * 6.3) * 300, 5, 7); }
  // grid floor
  ctx.strokeStyle = 'rgba(255,79,163,.7)'; ctx.lineWidth = 2; ctx.shadowColor = '#ff4fa3'; ctx.shadowBlur = 10; const hz = H * .63;
  for (let i = -20; i <= 20; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 40, hz); ctx.lineTo(W / 2 + i * 260, H); ctx.stroke(); }
  for (let k = 0; k < 12; k++) { const f = ((k + (t * 1.2) % 1) / 12); const y = hz + (H - hz) * f * f; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // palms
  ctx.shadowBlur = 0; ctx.fillStyle = '#05000a'; [[180, 1], [1740, -1]].forEach(([px, d]) => { ctx.save(); ctx.translate(px, H); ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(d * 40, -300, d * 70, -520); ctx.lineTo(d * 80, -515); ctx.quadraticCurveTo(d * 50, -300, 14, 0); ctx.fill(); ctx.translate(d * 75, -520); for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate(-2.8 + k * .8 + Math.sin(t + k) * .04); ctx.beginPath(); ctx.ellipse(110, 0, 120, 16, .25, 0, 7); ctx.fill(); ctx.restore(); } ctx.restore(); });
  ctx.restore();
}
function bgGold(t) { stageBg(t, '#3a2a06'); goldDust(t, 1.2, 90); }

function bigNum(s, x, y, size, col = '#fff', a = 1, o = {}) { txt(s, x, y, size, col, { f: LF, w: 900, a, glow: o.glow, gb: o.gb, ls: o.ls ?? -2, al: o.al }); }
function goldLine(x, y, w, p, col = GOLD) { ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillRect(x - w / 2 * p, y, w * p, 6); ctx.restore(); }
function coverIn(im, x, y, w, h, z = 1, fx = .5, fy = .5) {
  if (!im) return; const s = Math.max(w / im.width, h / im.height) * z; const dw = im.width * s, dh = im.height * s;
  ctx.drawImage(im, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}
function slamText(s, x, y, size, col, t, t0, o = {}) {
  const d = t - t0; if (d < 0) return; const k = d < .3 ? lerp(1.9, 1, eout(d / .3)) : 1 + Math.min(d - .3, 3) * .012; const sk = d < .3 ? (1 - d / .3) * 14 : 0;
  ctx.save(); ctx.translate(x + (rnd(Math.floor(t * 30)) - .5) * sk, y + (rnd(Math.floor(t * 30) + 1) - .5) * sk); ctx.scale(k, k);
  if (o.f === LF) bigNum(s, 0, 0, size, col, clamp(d / .12), { glow: o.glow || 'rgba(255,190,40,.8)', gb: 40 });
  else txt(s, 0, 0, size, col, { a: clamp(d / .12), glow: o.glow || 'rgba(255,190,40,.8)', gb: 40 });
  ctx.restore();
}
function flashAt(t, t0, a = .35) { const d = t - t0; if (d >= 0 && d < .2) { ctx.fillStyle = `rgba(255,240,200,${a * (1 - d / .2)})`; ctx.fillRect(0, 0, W, H); } }
function check(x, y, s, col, p) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = s * .18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 14; const pts = [[-.45, 0], [-.12, .32], [.5, -.4]]; ctx.beginPath(); ctx.moveTo(x + pts[0][0] * s, y + pts[0][1] * s); const f = p * 2; if (f < 1) ctx.lineTo(x + lerp(pts[0][0], pts[1][0], f) * s, y + lerp(pts[0][1], pts[1][1], f) * s); else { ctx.lineTo(x + pts[1][0] * s, y + pts[1][1] * s); ctx.lineTo(x + lerp(pts[1][0], pts[2][0], f - 1) * s, y + lerp(pts[1][1], pts[2][1], f - 1) * s); } ctx.stroke(); ctx.restore(); }
function cross(x, y, s, col, p) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = s * .18; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 14; const a = clamp(p * 2), b = clamp(p * 2 - 1); ctx.beginPath(); ctx.moveTo(x - s * .4, y - s * .4); ctx.lineTo(x + lerp(-.4, .4, a) * s, y + lerp(-.4, .4, a) * s); if (b > 0) { ctx.moveTo(x + s * .4, y - s * .4); ctx.lineTo(x + lerp(.4, -.4, b) * s, y + lerp(-.4, .4, b) * s); } ctx.stroke(); ctx.restore(); }
function panel(x, y, w, h, col = 'rgba(255,207,74,.55)', a = 1) { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(6,10,24,.7)'; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 24; rrect(x, y, w, h, 24); ctx.fill(); ctx.stroke(); ctx.restore(); }
function glitchTxt(s, x, y, size, t, t0) {
  const d = t - t0; if (d < 0) return; const a = clamp(d / .1); const j = d < .8 ? 1 : (rnd(Math.floor(t * 12)) > .85 ? .6 : 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  txt(s, x - 8 * j, y, size, 'rgba(255,0,60,.9)', { a, sh: false }); txt(s, x + 8 * j, y + 3 * j, size, 'rgba(0,220,255,.9)', { a, sh: false });
  ctx.restore(); txt(s, x, y, size, '#fff', { a, glow: 'rgba(255,40,60,.8)' });
  if (j) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const yy = y - size / 2 + rnd(Math.floor(t * 20) + k) * size; ctx.fillStyle = 'rgba(255,40,80,.25)'; ctx.fillRect((rnd(k + Math.floor(t * 20)) - .5) * 80 + W * .2, yy, W * .6, 5); } ctx.restore(); }
}

// ---------- builders (times in VO seconds of current scene) ----------
const OV = (...fs) => (t, sh) => fs.forEach(f => f.draw ? f.draw(t) : f(t, sh));
const CH = (s, v0, v1, col = GOLD) => t => chip(s, 70, 160, 44, fadeA(t, A(v0), v1 === undefined ? undefined : A(v1)), col);
const ST = (s, v0, x = W / 2, y = 420, size = 120, col = RED) => { cue('slam', v0, .9); return t => stamp(s, x, y, t, A(v0), size, col); };
const RP = (v0, v1, y = 1000) => t => { const a = fadeA(t, A(v0), v1 === undefined ? undefined : A(v1)); if (a > 0) txt('रिपोर्ट्स के मुताबिक़', W - 60, y, 32, 'rgba(255,255,255,.85)', { al: 'right', a }); };
function G_slam(o) {
  const t0 = A(o.at); cue(o.cue || 'slam', o.at, 1);
  const t1 = o.sub ? A(o.subAt ?? o.at + .6) : 0; if (o.sub) cue('hit', o.subAt ?? o.at + .6, .5);
  return (t, sh) => {
    if (o.bgf) o.bgf(t); else if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: o.dark ?? .5, sharp: o.sharp }); else stageBg(t, o.stage);
    if (o.dust) goldDust(t, 1);
    if (o.pre) txt(o.pre, W / 2, (o.y || 450) - (o.preDy || ((o.size || 170) * .75 + 50)), o.preSize || 64, o.preCol || GOLD2, { a: fadeA(t, A(o.preAt ?? -1)) });
    const d = t - t0;
    if (d >= 0) {
      const k = d < .3 ? lerp(1.8, 1, eout(d / .3)) : 1 + Math.min(d - .3, 4) * .012; const sk = d < .3 ? (1 - d / .3) * 14 : 0;
      ctx.save(); ctx.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sk, (o.y || 450) + (rnd(Math.floor(t * 30) + 1) - .5) * sk); ctx.scale(k, k);
      txt(o.text, 0, 0, o.size || 170, o.col || GOLD, { glow: o.glow || 'rgba(255,170,30,.85)', gb: 45, ls: o.ls || 0, f: o.f, w: o.f === LF ? 900 : 800 }); ctx.restore();
      flashAt(t, t0);
    }
    if (o.sub && t >= t1) { const a = clamp((t - t1) / .4); txt(o.sub, W / 2, (o.y || 450) + (o.subDy || 150), o.subSize || 60, o.subCol || '#fff', { a }); }
    if (o.over) o.over(t, sh);
  };
}
// month card with year strip
function G_month(mi, o = {}) {
  cue('whoosh', -.5, .7); cue('slam', o.at ?? 0, .9);
  return (t, sh) => {
    if (o.bg && hasImg(o.bg)) imgBg(o.bg, t, sh.s, sh.e, { dark: .62 }); else stageBg(t, o.tint || '#10204a');
    const t0 = A(o.at ?? 0);
    txt('2026', W / 2, 300, 70, 'rgba(255,255,255,.55)', { f: LF, w: 900, ls: 20, a: fadeA(t, sh.s) });
    slamText(MONTHS[mi], W / 2, 470, 210, '#fff', t, t0, { glow: o.glow || 'rgba(80,160,255,.9)' });
    const y = 720, x0 = 260, step = 1400 / 11;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + 1400, y); ctx.stroke();
    const pr = eout(clamp((t - sh.s) / .9)); ctx.strokeStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + step * mi * pr, y); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 12; i++) {
      const x = x0 + i * step, cur = i === mi, past = i < mi;
      ctx.save(); ctx.fillStyle = cur ? GOLD : past ? 'rgba(255,207,74,.6)' : 'rgba(255,255,255,.25)'; if (cur) { ctx.shadowColor = GOLD; ctx.shadowBlur = 30; }
      ctx.beginPath(); ctx.arc(x, y, cur ? 16 + 3 * Math.sin(t * 6) : 9, 0, 7); ctx.fill(); ctx.restore();
      txt(MONTHS[i].slice(0, 3), x, y + 50, cur ? 34 : 26, cur ? GOLD : 'rgba(255,255,255,.5)', { sh: false });
    }
    if (o.sub) txt(o.sub, W / 2, 610, 54, GOLD2, { a: fadeA(t, A(o.subAt ?? .6)) });
    if (o.over) o.over(t, sh);
  };
}
// 365 counter hook
function G_365() {
  cue('rise', -.4, .7); cue('slam', 1.38, 1);
  return (t, sh) => {
    imgBg('F01', t, sh.s, sh.e, { dark: .35, sharp: true });
    const p = eout(prog(t, A(-.2), A(1.38))); const n = Math.round(365 * p);
    const k = t > A(1.38) ? 1 + .1 * (1 - clamp((t - A(1.38)) / .4)) : 1;
    ctx.save(); ctx.translate(W / 2, 460); ctx.scale(k, k); bigNum(String(n), 0, 0, 300, '#fff', 1, { glow: 'rgba(120,190,255,.9)', gb: 50 }); ctx.restore();
    txt('दिन', W / 2, 650, 90, GOLD, { a: fadeA(t, A(1.2)), glow: 'rgba(255,170,30,.7)' });
    flashAt(t, A(1.38));
  };
}
function G_title26() {
  cue('rise', -.6, .8); cue('slam', .4, 1); cue('hit', 2.0, .6);
  return (t, sh) => {
    imgBg('F01', t, sh.s, sh.e, { dark: .45, sharp: true }); goldDust(t, 1.2, 90);
    const t0 = A(.4), d = t - t0;
    slamText('2026', W / 2, 400, 300, GOLD, t, t0, { f: LF, glow: 'rgba(255,170,30,.95)' });
    goldLine(W / 2, 560, 900, eout(prog(t, t0 + .4, t0 + 1.1)));
    const a2 = clamp((d - 1.4) / .5); const k2 = lerp(1.3, 1, eout(a2));
    ctx.save(); ctx.translate(W / 2, 660); ctx.scale(k2, k2); txt('वो साल जिसने सब बदल दिया', 0, 0, 92, '#fff', { a: a2, glow: 'rgba(80,140,255,.8)' }); ctx.restore();
    txt('महीने-दर-महीने • पूरी कहानी', W / 2, 780, 50, GOLD2, { a: clamp((d - 2.6) / .5), ls: 4 });
    if (d > 6.9) { ctx.fillStyle = `rgba(0,0,0,${clamp((d - 6.9) / .7)})`; ctx.fillRect(0, 0, W, H); }
  };
}
// split: two images
function G_split2(o) {
  cue('whoosh', o.at - .2, .6); cue('hit', o.aAt, .7); cue('hit', o.bAt, .7);
  return (t, sh) => {
    const p = eio(clamp((t - sh.s) / .6));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W / 2 * p + 1, H); ctx.clip(); coverIn(IMG[o.a], 0, 0, W / 2, H, lerp(1.1, 1.2, clamp((t - sh.s) / 6))); goldDust(t, 1.2); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(W - W / 2 * p, 0, W / 2, H); ctx.clip(); coverIn(IMG[o.b], W / 2, 0, W / 2, H, lerp(1.2, 1.1, clamp((t - sh.s) / 6))); ctx.fillStyle = 'rgba(0,0,20,.4)'; ctx.fillRect(W / 2, 0, W / 2, H); ctx.restore();
    ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; ctx.fillRect(W / 2 - 3, 0, 6, H * p); ctx.shadowBlur = 0;
    slamText(o.aText, W / 4, 470, 110, GOLD, t, A(o.aAt)); slamText(o.bText, W * .75, 470, 110, '#cfe0ff', t, A(o.bAt), { glow: 'rgba(80,120,255,.8)' });
  };
}
// month strip "2026 की पूरी कहानी"
function G_strip(o) {
  cue('rise', o.at - .5, .6); for (let i = 0; i < 12; i++) cue('tick', o.at + .6 + i * .12, .35);
  return (t, sh) => {
    stageBg(t, '#12204a');
    slamText('2026 की पूरी कहानी', W / 2, 330, 120, GOLD, t, A(o.at));
    for (let i = 0; i < 12; i++) {
      const ts = A(o.at + .6 + i * .12), a = clamp((t - ts) / .3); if (a <= 0) continue;
      const col = i % 4, row = Math.floor(i / 6), x = 250 + (i % 6) * 284, y = 560 + row * 170, k = eback(a);
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,20,50,.85)'; ctx.strokeStyle = 'rgba(255,207,74,.6)'; ctx.lineWidth = 3; rrect(-125, -55, 250, 110, 18); ctx.fill(); ctx.stroke();
      txt(MONTHS[i], 0, 4, 46, '#fff', { sh: false }); ctx.restore();
    }
    txt('महीने-दर-महीने', W / 2, 920, 56, GOLD2, { a: fadeA(t, A(o.at + 2.4)) });
  };
}
function G_stats(o) {
  o.items.forEach(it => cue('hit', it.at, .8));
  return (t, sh) => {
    if (o.bgf) o.bgf(t); else if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: .6 }); else stageBg(t, o.stage || '#10204a');
    if (o.title) txt(o.title, W / 2, 190, 66, GOLD2, { a: fadeA(t, A(o.titleAt ?? -1)) });
    const n = o.items.length; o.items.forEach((it, i) => {
      const ts = A(it.at), a = clamp((t - ts) / .3); if (a <= 0) return; const x = W / 2 + (i - (n - 1) / 2) * (n > 2 ? 560 : 640), y = 500;
      const g = eout(clamp((t - ts) / .9)); const v = it.val * g; const s = (it.pre || '') + (it.dec ? (Math.round(v * 100) / 100) : Math.round(v).toLocaleString('en-IN')) + (it.post || '');
      panel(x - 260, y - 180, 520, 380, it.col ? it.col + '99' : 'rgba(255,207,74,.55)', a);
      bigNum(s, x, y - 30, it.size || 160, it.col || GOLD, a, { glow: 'rgba(255,170,30,.6)' });
      txt(it.lab, x, y + 120, 52, '#fff', { a });
    });
    if (o.over) o.over(t, sh);
  };
}
// India–EU deal (no map)
function G_deal(o) {
  cue('whoosh', o.inAt, .6); cue('whoosh', o.euAt, .6); cue('slam', o.ftaAt, 1);
  return (t, sh) => {
    stageBg(t, '#0e1d4a');
    const L = [560, 470], R = [1360, 470];
    const orb = (c, at, col1, col2, label, eu) => {
      const a = clamp((t - A(at)) / .5); if (a <= 0) return; const k = eback(a), r = 170;
      ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(k, k); ctx.globalAlpha = a;
      ctx.shadowColor = col1; ctx.shadowBlur = 60; const g = ctx.createRadialGradient(-40, -40, 20, 0, 0, r); g.addColorStop(0, col2); g.addColorStop(1, col1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      if (eu) { ctx.fillStyle = '#ffd400'; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + t * .2; ctx.beginPath(); ctx.arc(Math.cos(an) * 105, Math.sin(an) * 105, 11, 0, 7); ctx.fill(); } }
      else { ['#ff9933', '#ffffff', '#138808'].forEach((c, i) => { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 14, 0, 7); ctx.clip(); ctx.fillStyle = c; ctx.globalAlpha = .55; ctx.fillRect(-r, -r + i * (2 * r / 3), 2 * r, 2 * r / 3); ctx.restore(); }); ctx.strokeStyle = '#0b2a8a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.stroke(); }
      ctx.restore();
      txt(label, c[0], c[1] + 240, 58, '#fff', { a });
    };
    orb(L, o.inAt, '#c4620a', '#ffb347', 'भारत', false); orb(R, o.euAt, '#0a2a8a', '#3d6bff', 'यूरोपियन यूनियन', true);
    const lp = eio(prog(t, A(o.euAt + .3), A(o.ftaAt)));
    if (lp > 0) { ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 8; ctx.shadowColor = GOLD; ctx.shadowBlur = 25; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 60; ctx.beginPath(); ctx.moveTo(L[0] + 180, L[1]); ctx.lineTo(lerp(L[0] + 180, R[0] - 180, lp), R[1]); ctx.stroke(); ctx.restore(); }
    txt(o.title, W / 2, 140, 64, GOLD2, { a: fadeA(t, A(o.titleAt)) });
    if (t > A(o.ftaAt)) { stamp('फ़्री ट्रेड डील', W / 2, 470, t, A(o.ftaAt), 70, GRN, -.06); }
  };
}
// trade columns
function G_trade(o) {
  o.rows.forEach(r => cue('blip', r[2], .5));
  return (t, sh) => {
    imgBg('F06', t, sh.s, sh.e, { dark: .62 });
    const cols = [[W * .28, 'यूरोप से भारत', 'सस्ती हो सकती हैं', '#3d8bff'], [W * .72, 'भारत से यूरोप', 'आसानी से पहुँचेंगी', '#ff9933']];
    cols.forEach(([x, h, sub, col], ci) => {
      const a = clamp((t - sh.s - .1 - ci * .3) / .4); panel(x - 400, 200, 800, 620, col, a);
      txt(h, x, 280, 60, col, { a, glow: 'rgba(0,0,0,.9)' });
      o.rows.filter(r => r[0] === ci).forEach((r, j) => { const ra = clamp((t - A(r[2])) / .35); if (ra <= 0) return; const y = 430 + j * 130; txt(r[1], x, y, 80, '#fff', { a: ra }); });
      txt(sub, x, 750, 46, GOLD2, { a: fadeA(t, A(o.subAt[ci])) });
    });
  };
}
// oil chart
function G_oil(o) {
  cue('rise', o.at, .7); cue('slam', o.pctAt, 1);
  return (t, sh) => {
    imgBg('F09', t, sh.s, sh.e, { dark: .7 });
    const x0 = 260, x1 = 1660, y0 = 820, y1 = 260; panel(x0 - 60, y1 - 110, x1 - x0 + 120, y0 - y1 + 190, 'rgba(255,90,40,.6)');
    txt('कच्चा तेल (ब्रेंट) • मार्च 2026', W / 2, y1 - 50, 50, '#fff');
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; for (let k = 0; k <= 4; k++) { const y = lerp(y0, y1 + 40, k / 4); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
    const N = 31, f = eio(prog(t, A(o.at), A(o.pctAt))); const pts = [];
    for (let i = 0; i < N; i++) { const p = i / (N - 1); const v = p * p * .85 + .15 * p + (rnd(i * 3.3) - .5) * .06; pts.push([lerp(x0, x1, p), lerp(y0 - 40, y1 + 60, clamp(v))]); }
    const n = Math.max(2, Math.floor(f * N));
    ctx.save(); const g = ctx.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, 'rgba(255,80,40,.45)'); g.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.beginPath(); ctx.moveTo(pts[0][0], y0); for (let i = 0; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[n - 1][0], y0); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]); ctx.strokeStyle = '#ff6a3a'; ctx.lineWidth = 7; ctx.shadowColor = '#ff6a3a'; ctx.shadowBlur = 25; ctx.stroke();
    const e = pts[n - 1]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e[0], e[1], 12, 0, 7); ctx.fill(); ctx.restore();
    slamText('+50% से ज़्यादा', 1300, 380, 96, '#ff5b3a', t, A(o.pctAt), { glow: 'rgba(255,60,30,.9)' });
    if (t > A(o.recAt)) txt('इतिहास की सबसे तेज़ मासिक छलाँग', W / 2, 960, 50, GOLD2, { a: fadeA(t, A(o.recAt)) });
  };
}
// cricket scoreboard
function G_score(o) {
  cue('tick', o.indAt, .8); cue('hit', o.nzAt, .8); cue('slam', o.winAt, 1);
  return (t, sh) => {
    imgBg('F11', t, sh.s, sh.e, { dark: .62 });
    txt('T20 वर्ल्ड कप फ़ाइनल • अहमदाबाद', W / 2, 150, 56, GOLD2, { a: fadeA(t, sh.s + .1) });
    const row = (y, name, col, at, val, wk, sub) => {
      const a = clamp((t - A(at)) / .35); if (a <= 0) return; const x = 300 + (1 - eout(a)) * -120;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(6,10,24,.8)'; rrect(260, y - 80, 1400, 160, 22); ctx.fill(); ctx.fillStyle = col; ctx.fillRect(260, y - 80, 16, 160); ctx.restore();
      txt(name, x + 40, y, 80, '#fff', { al: 'left', a });
      const g = eout(clamp((t - A(at)) / 1.2)); bigNum(Math.round(val * g) + (wk !== undefined ? '/' + wk : ''), 1580, y, 130, col, a, { al: 'right', glow: 'rgba(0,0,0,.6)' });
      if (sub) txt(sub, x + 40, y + 58, 32, 'rgba(255,255,255,.7)', { al: 'left', a });
    };
    row(380, 'भारत', '#3d8bff', o.indAt, 255, 5, 'T20 WC फ़ाइनल का सबसे बड़ा स्कोर');
    row(600, 'न्यूज़ीलैंड', '#c9d3e0', o.nzAt, 159);
    if (t > A(o.winAt)) { slamText('96 रन से जीत', W / 2, 840, 120, GOLD, t, A(o.winAt)); goldDust(t, 1.2); }
  };
}
// list of three records with checks
function G_records(o) {
  o.rows.forEach(r => cue('hit', r[1], .8));
  return (t, sh) => {
    imgBg(o.bg, t, sh.s, sh.e, { dark: .62 }); goldDust(t, 1);
    txt(o.title, W / 2, 170, 72, GOLD, { a: fadeA(t, sh.s + .1), glow: 'rgba(255,170,30,.6)' });
    o.rows.forEach(([s, v], i) => { const ts = A(v), a = clamp((t - ts) / .35); if (a <= 0) return; const y = 380 + i * 190, x = 360 + (1 - eout(a)) * -80;
      panel(300, y - 75, 1320, 150, 'rgba(46,229,157,.6)', a); check(x + 50, y, 70, GRN, clamp((t - ts) / .5)); txt(s, x + 130, y + 2, 64, '#fff', { al: 'left', a }); });
  };
}
// election result cards
function G_results(o) {
  o.cards.forEach(c => { cue('whoosh', c.at - .2, .5); cue('hit', c.at, .7); (c.lines || []).forEach(l => cue('blip', l[1], .5)); });
  return (t, sh) => {
    imgBg('F15', t, sh.s, sh.e, { dark: .7 });
    txt('4 मई • पाँच राज्यों के नतीजे', W / 2, 110, 58, GOLD2, { a: fadeA(t, sh.s + .1) });
    const n = o.cards.length;
    o.cards.forEach((c, i) => {
      const ts = A(c.at), a = clamp((t - ts) / .45); if (a <= 0) return;
      const nextAt = i < n - 1 ? A(o.cards[i + 1].at) : 1e9; const act = t < nextAt;
      const cw = 420, gap = 30, x = W / 2 + (i - (n - 1) / 2) * (cw + gap), y = 540, ch = act ? 640 : 560;
      const k = lerp(.8, 1, eback(a));
      ctx.save(); ctx.globalAlpha = a * (act ? 1 : .75); ctx.translate(x, y); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(8,12,28,.88)'; ctx.strokeStyle = act ? GOLD : 'rgba(255,255,255,.25)'; ctx.lineWidth = act ? 5 : 2; ctx.shadowColor = act ? GOLD : 'transparent'; ctx.shadowBlur = act ? 40 : 0; rrect(-cw / 2, -ch / 2, cw, ch, 24); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      txt(c.state, 0, -ch / 2 + 70, 54, GOLD);
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(-cw / 2 + 30, -ch / 2 + 120, cw - 60, 3);
      txt(c.head, 0, -ch / 2 + 200, c.head.length > 10 ? 50 : 62, '#fff');
      (c.lines || []).forEach(([s, v], j) => { const la = clamp((t - A(v)) / .35); if (la > 0) txt(s, 0, -ch / 2 + 300 + j * 80, 38, j === 0 ? GOLD2 : 'rgba(255,255,255,.85)', { a: la }); });
      ctx.restore();
    });
  };
}
// match clock 0 → 90 → 106
function G_clock(o) {
  cue('tick', o.at, .5); cue('slam', o.goalAt, 1); cue('boom', o.goalAt + .05, .7); cue('hit', o.scoreAt, .8); cue('rise', o.champAt - .5, .6);
  return (t, sh) => {
    if (hasImg('F20')) imgBg('F20', t, sh.s, sh.e, { dark: .6 }); else stageBg(t, '#3a0a0a');
    txt('फ़ुटबॉल वर्ल्ड कप फ़ाइनल', W / 2, 130, 56, GOLD2, { a: fadeA(t, sh.s + .1) });
    const m = t < A(o.at) ? 0 : t < A(o.ninetyAt) ? 90 * eio(prog(t, A(o.at), A(o.ninetyAt))) : t < A(o.goalAt) ? 90 + 16 * eio(prog(t, A(o.etAt), A(o.goalAt))) : 106;
    const cx = W / 2, cy = 430, r = 200;
    ctx.save(); ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = m > 90 ? '#ff6a3a' : GRN; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 25; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.min(m, 120) / 120 * 6.283); ctx.stroke(); ctx.restore();
    bigNum(Math.floor(m) + "'", cx, cy, 150, '#fff');
    if (t > A(o.ninetyAt) && t < A(o.goalAt)) txt('एक्स्ट्रा टाइम', cx, cy + 290, 56, '#ff9a6a', { a: fadeA(t, A(o.ninetyAt)) });
    if (t < A(o.goalAt)) txt('0 - 0', cx, cy + 380, 80, 'rgba(255,255,255,.8)', { f: LF, w: 900 });
    if (t >= A(o.goalAt)) { slamText('गोल!', cx, cy + 300, 150, GOLD, t, A(o.goalAt)); }
    if (t >= A(o.scoreAt)) {
      const a = clamp((t - A(o.scoreAt)) / .4); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(6,10,24,.85)'; rrect(cx - 560, 830, 1120, 130, 24); ctx.fill(); ctx.restore();
      txt('स्पेन', cx - 320, 895, 64, '#ffcc33', { a }); bigNum('1 - 0', cx, 895, 90, '#fff', a); txt('अर्जेंटीना', cx + 320, 895, 64, '#9fd4ff', { a });
    }
    if (t >= A(o.champAt)) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, 800); slamText('स्पेन • दूसरी बार चैंपियन', cx, 430, 100, GOLD, t, A(o.champAt)); goldDust(t, 1.4, 90); }
  };
}
// medals
function G_medals(o) {
  cue('hit', o.totAt, 1); o.m.forEach(x => cue('cash', x[2], .7)); cue('slam', o.rankAt, .9);
  return (t, sh) => {
    if (hasImg('F21')) imgBg('F21', t, sh.s, sh.e, { dark: .62 }); else bgGold(t);
    txt('एशियन गेम्स • जापान', W / 2, 130, 58, GOLD2, { a: fadeA(t, sh.s + .1) });
    const ta = clamp((t - A(o.totAt)) / .3); if (ta > 0) { const g = eout(clamp((t - A(o.totAt)) / 1)); bigNum(String(Math.round(85 * g)), W / 2, 320, 200, GOLD, ta, { glow: 'rgba(255,170,30,.9)', gb: 50 }); txt('मेडल', W / 2, 450, 64, '#fff', { a: ta }); }
    o.m.forEach(([lab, val, v, col], i) => {
      const ts = A(v), a = clamp((t - ts) / .35); if (a <= 0) return; const x = W / 2 + (i - 1) * 440, y = 680, k = eback(a);
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = a;
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(0, 0, 110, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 90, 0, 7); ctx.stroke();
      bigNum(String(val), 0, 4, 100, '#1a1200', 1); ctx.restore();
      txt(lab, x, y + 160, 50, '#fff', { a });
    });
    if (t > A(o.rankAt)) stamp('चौथा स्थान', W / 2 + 640, 320, t, A(o.rankAt), 64, GRN, .06);
  };
}
// digital-arrest warning card
function G_warn(o) {
  cue('alarm', o.at, .5); o.lines.forEach(l => cue('blip', l[1], .5)); cue('slam', o.numAt, 1);
  return (t, sh) => {
    bgCyber(t, '255,60,60');
    const a = eback(clamp((t - sh.s) / .5)); ctx.save(); ctx.translate(W / 2, 520); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(20,4,6,.92)'; ctx.strokeStyle = '#ffcc00'; ctx.lineWidth = 8; ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 40; rrect(-760, -400, 1520, 800, 30); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffcc00'; rrect(-760, -400, 1520, 120, [30, 30, 0, 0]); ctx.fill(); txt('याद रखिए', 0, -338, 64, '#1a0f00', { sh: false });
    o.lines.forEach(([s, v], i) => { const la = clamp((t - A(v)) / .4); if (la > 0) { cross(-640, -170 + i * 120, 50, RED, la); txt(s, -580, -168 + i * 120, 52, '#fff', { al: 'left', a: la }); } });
    ctx.restore();
    if (t > A(o.numAt)) { const d = t - A(o.numAt); const k = d < .3 ? lerp(1.8, 1, eout(d / .3)) : 1 + .03 * Math.sin(t * 6); ctx.save(); ctx.translate(W / 2, 800); ctx.scale(k, k); ctx.fillStyle = GRN; ctx.shadowColor = GRN; ctx.shadowBlur = 40; rrect(-360, -70, 720, 140, 70); ctx.fill(); ctx.shadowBlur = 0; txt('शिकायत: 1930', 0, 4, 72, '#002414', { sh: false }); ctx.restore(); }
  };
}
// midterms chamber
function G_house(o) {
  cue('rise', o.at, .6); cue('slam', o.bigAt, 1);
  return (t, sh) => {
    stageBg(t, '#0c1a40', false);
    txt('अमेरिका • मिड-टर्म चुनाव', W / 2, 140, 60, GOLD2, { a: fadeA(t, sh.s + .1) });
    const N = 435, cx = W / 2, cy = 820; let idx = 0; const f = eout(prog(t, A(o.at), A(o.at + 2.5)));
    for (let ring = 0; ring < 9; ring++) { const r = 250 + ring * 46, cnt = Math.round(30 + ring * 9.2);
      for (let k = 0; k < cnt && idx < N; k++, idx++) { const an = Math.PI + (k + .5) / cnt * Math.PI; const x = cx + Math.cos(an) * r, y = cy + Math.sin(an) * r; const p = (k + .5) / cnt; const shown = p <= f || p >= 1 - f;
        ctx.fillStyle = !shown ? 'rgba(255,255,255,.12)' : p < .5 ? '#3d7bff' : '#e8463a'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); } }
    txt('डेमोक्रेट्स', 560, 900, 54, '#7fa8ff', { a: fadeA(t, A(o.at + .5)) }); txt('रिपब्लिकन', 1360, 900, 54, '#ff8a7a', { a: fadeA(t, A(o.at + .5)) });
    txt('(सीटें सांकेतिक)', W / 2, 1000, 28, 'rgba(255,255,255,.5)', { a: fadeA(t, A(o.at + .5)) });
    if (t > A(o.bigAt)) { slamText('1974 के बाद सबसे बड़ी जीत', W / 2, 420, 84, GOLD, t, A(o.bigAt)); }
    if (t > A(o.trumpAt)) txt('ट्रंप के सामने अब विरोधी कांग्रेस', W / 2, 540, 54, '#fff', { a: fadeA(t, A(o.trumpAt)) });
    RP(o.bigAt)(t);
  };
}
// GTA sales
function G_game(o) {
  cue('rise', o.at - .5, .6); cue('cash', o.at, 1); cue('slam', o.at + .05, .8);
  return (t, sh) => {
    bgNeon(t); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
    txt('पहला दिन', W / 2, 220, 70, '#fff', { a: fadeA(t, sh.s + .1), glow: 'rgba(255,79,163,.9)' });
    const g = eout(clamp((t - A(o.at)) / 1.2)); const a = clamp((t - A(o.at)) / .2);
    if (a > 0) { bigNum('$' + (3.75 * g).toFixed(2), W / 2, 420, 220, '#fff', a, { glow: 'rgba(255,79,163,.95)', gb: 60 }); txt('अरब डॉलर (क़रीब)', W / 2, 580, 70, '#ffd23f', { a, glow: 'rgba(255,100,0,.6)' }); }
    txt('कंपनी का अनुमान', W / 2, 680, 40, 'rgba(255,255,255,.8)', { a: fadeA(t, A(o.at + .6)) });
  };
}
// 33% donut
function G_donut(o) {
  cue('hit', o.yearAt, .8); cue('rise', o.pctAt - .8, .6); cue('slam', o.pctAt, 1);
  return (t, sh) => {
    if (hasImg('M17')) imgBg('M17', t, sh.s, sh.e, { dark: .6 }); else stageBg(t, '#3a0f3a');
    txt('महिला आरक्षण • परिसीमन बिल पास', W / 2, 150, 62, GOLD2, { a: fadeA(t, sh.s + .1) });
    const cx = 700, cy = 560, r = 230; const f = eout(prog(t, A(o.pctAt - .8), A(o.pctAt)));
    ctx.save(); ctx.lineWidth = 70; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ff5fb0'; ctx.shadowColor = '#ff5fb0'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + .33 * f * 6.283); ctx.stroke(); ctx.restore();
    bigNum(Math.round(33 * f) + '%', cx, cy, 150, '#fff', clamp(f * 3));
    const ya = clamp((t - A(o.yearAt)) / .4); if (ya > 0) { txt('2029 से', 1340, 430, 110, GOLD, { a: ya, f: LF, w: 900 }); txt('लोकसभा और विधानसभा', 1340, 580, 52, '#fff', { a: ya }); }
    if (t > A(o.pctAt)) txt('सीटें महिलाओं के लिए', 1340, 680, 52, '#ffb3dc', { a: fadeA(t, A(o.pctAt)) });
  };
}
// gains/losses ledger
function G_ledger(o) {
  o.gains.forEach(g => cue('blip', g[1], .6)); o.losses.forEach(g => cue('click', g[1], .7));
  return (t, sh) => {
    stageBg(t, '#0e1838');
    const cols = [[W * .27, 'फ़ायदे', GRN, o.gains, o.gAt], [W * .73, 'नुकसान', RED, o.losses, o.lAt]];
    cols.forEach(([x, h, col, items, at]) => {
      const a = clamp((t - A(at)) / .4); if (a <= 0) return; panel(x - 420, 150, 840, 820, col, a);
      txt(h, x, 230, 76, col, { a, glow: col });
      items.forEach(([s, v], i) => { const ia = clamp((t - A(v)) / .35); if (ia <= 0) return; const y = 360 + i * 120;
        if (col === GRN) check(x - 340, y, 46, col, ia); else cross(x - 340, y, 40, col, ia);
        txt(s, x - 290, y + 2, 48, '#fff', { al: 'left', a: ia }); });
    });
  };
}
// GDP bars
function G_gdp(o) {
  cue('rise', o.numAt - .6, .6); cue('slam', o.numAt, 1); cue('whoosh', o.passAt, .7); cue('hit', o.fourAt, .8);
  return (t, sh) => {
    stageBg(t, '#10204a');
    txt('भारत की अर्थव्यवस्था (सरकार के मुताबिक़)', W / 2, 120, 54, GOLD2, { a: fadeA(t, sh.s + .1) });
    slamText('$4.18 ट्रिलियन', W / 2, 260, 120, GOLD, t, A(o.numAt), { f: LF });
    const pass = eio(prog(t, A(o.passAt), A(o.passAt + 1.2)));
    const bars = [['भारत', lerp(.94, 1.03, pass), '#ff9933'], ['जापान', 1.0, '#c9d3e0']];
    const order = pass > .5 ? [0, 1] : [1, 0]; const base = 900, mh = 420;
    bars.forEach((b, i) => { const slot = order.indexOf(i); const tgt = W / 2 + (slot - .5) * 420; const x = tgt; const h = mh * b[1] * eout(clamp((t - sh.s - .2) / .8));
      ctx.save(); ctx.fillStyle = b[2]; ctx.shadowColor = b[2]; ctx.shadowBlur = i === 0 ? 40 : 10; rrect(x - 140, base - h, 280, h, [16, 16, 0, 0]); ctx.fill(); ctx.restore();
      txt(b[0], x, base + 50, 56, '#fff'); txt(slot === 0 ? '4' : '5', x, base - h - 50, 70, slot === 0 ? GOLD : '#aaa', { f: LF, w: 900, a: clamp((t - A(o.fourAt)) / .4) }); });
    if (t > A(o.fourAt)) stamp('दुनिया में चौथा', 1560, 520, t, A(o.fourAt), 60, GRN, .06);
    if (t > A(o.imfAt)) txt('IMF का अनुमान: ये मुकाम 2027 में', W / 2, 1010, 42, '#ffd0a0', { a: fadeA(t, A(o.imfAt)) });
  };
}
function G_poll(o) {
  cue('blip', .2, .6); cue('swoosh', o.q2, .6); cue('click', o.cAt, .8);
  return (t, sh) => {
    stageBg(t, '#1a0f4a');
    const qa = fadeA(t, A(.2), A(o.q2)), qb = fadeA(t, A(o.q2));
    txt('आपके लिए 2026 की', W / 2, 330, 80, '#fff', { a: qa }); txt('सबसे बड़ी ख़बर कौन सी थी?', W / 2, 460, 96, GOLD, { a: qa, glow: 'rgba(255,170,30,.6)' });
    txt('2027 से आपको', W / 2, 330, 80, '#fff', { a: qb }); txt('सबसे ज़्यादा क्या उम्मीद है?', W / 2, 460, 96, CYAN, { a: qb, glow: 'rgba(60,200,255,.6)' });
    const ca = fadeA(t, A(o.cAt)); if (ca > 0) { const k = eback(clamp((t - A(o.cAt)) / .4)); ctx.save(); ctx.globalAlpha = ca; ctx.translate(W / 2, 720); ctx.scale(k, k); ctx.fillStyle = '#fff'; rrect(-320, -60, 640, 120, 60); ctx.fill(); txt('कमेंट में लिखिए', 0, 4, 62, '#111', { sh: false }); ctx.restore(); }
  };
}
function G_subscribe(o) {
  const tc = A(2.4), tb = A(4.0); cue('click', 2.6, 1); cue('ring', 4.0, .7); cue('slam', o.flipAt, .8);
  return (t, sh) => {
    drawImg({ img: hasImg('F26') ? 'F26' : 'F13', s: sh.s, e: sh.e, i: 0, fx: ['leak', 'dust'], mv: 0 }, t);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, 0, W, H); goldDust(t, 1);
    const a = fadeA(t, A(.4), A(o.flipAt - .3)); if (a > 0) {
      ctx.save(); ctx.globalAlpha = a; const k = eback(clamp((t - A(.4)) / .5)); ctx.translate(W / 2, 560); ctx.scale(k, k);
      const clicked = t > tc + .2; const press = t > tc && t < tc + .2 ? .92 : 1; ctx.scale(press, press);
      ctx.fillStyle = clicked ? '#3a3a3a' : '#e62117'; rrect(-300, -70, 600, 140, 70); ctx.fill();
      txt(clicked ? 'SUBSCRIBED' : 'SUBSCRIBE', 0, 4, 58, '#fff', { f: LF, w: 800, sh: false });
      const ba = clamp((t - tc - .4) / .3); ctx.globalAlpha = a * ba; ctx.fillStyle = '#fff';
      ctx.save(); ctx.translate(390, 0); ctx.rotate(Math.sin(t * 18) * .25 * clamp(1 - (t - tb) / 1.2)); ctx.beginPath(); ctx.arc(0, -8, 30, Math.PI, 0); ctx.lineTo(36, 28); ctx.lineTo(-36, 28); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 36, 9, 0, 7); ctx.fill(); ctx.restore();
      ctx.restore();
      const cp = eio(prog(t, A(.8), tc)); const mx = lerp(W * .75, W / 2 + 120, cp), my = lerp(H * .85, 590, cp);
      if (t < tc + 1.2) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + 44); ctx.lineTo(mx + 12, my + 33); ctx.lineTo(mx + 30, my + 36); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    }
    // 2026 -> 2027 flip
    const tf = A(o.flipAt); if (t > tf - .3) {
      const d = t - tf, fa = clamp((d + .3) / .3);
      ctx.save(); ctx.globalAlpha = fa; const flip = clamp(d / .5); const sy = Math.abs(Math.cos(flip * Math.PI)); ctx.translate(W / 2, 470); ctx.scale(1, Math.max(.02, sy));
      bigNum(flip < .5 ? '2026' : '2027', 0, 0, 260, flip < .5 ? '#fff' : GOLD, 1, { glow: 'rgba(255,170,30,.9)', gb: 50 }); ctx.restore();
      txt('2027 में मिलते हैं', W / 2, 700, 84, '#fff', { a: clamp((d - .5) / .4), glow: 'rgba(255,190,60,.7)' });
      txt('नई कहानियों के साथ', W / 2, 810, 54, GOLD2, { a: clamp((d - 1.2) / .4) });
    }
  };
}

function autoCues() {
  for (const s of SHOTS) { if (s.tr === 'flash') CUES.push({ t: +s.s.toFixed(3), type: 'boom', vol: .5 }); else if (s.tr === 'whip') CUES.push({ t: +(s.s - .1).toFixed(3), type: 'whoosh', vol: .7 }); else if (s.tr === 'zoom') CUES.push({ t: +(s.s - .15).toFixed(3), type: 'swoosh', vol: .45 }); }
}
