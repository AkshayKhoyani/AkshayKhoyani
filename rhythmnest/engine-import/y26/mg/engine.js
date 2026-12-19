// ===== 2026 recap motion engine: deterministic draw(t) on a 1920x1080 canvas =====
const W = 1920, H = 1080;
const cv = document.getElementById('c');
cv.width = W; cv.height = H;
let ctx = cv.getContext('2d');
const HF = '"Noto Sans Devanagari","Noto Sans",sans-serif';
const LF = '"Inter Display","Inter","Noto Sans",sans-serif';
const C = { red: '#ff3b30', orange: '#ff8a00', amber: '#ffc400', cyan: '#33d6ff', green: '#2ee59d', white: '#ffffff', blue: '#3d8bff', saffron: '#ff9933' };

// ---------- math ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, x) => a + (b - a) * x;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eout = x => 1 - Math.pow(1 - x, 3);
const eback = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
function rnd(i) { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(rnd(i), rnd(i + 1), u); }

// ---------- assets ----------
const IMG = {};
function loadImages(names) {
  return Promise.all(names.map(n => new Promise((res) => {
    const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => { console.log('ERR img ' + n); res(); };
    im.src = '/y26/img/' + n + '.jpg';
  })));
}
// grain tiles
const GRAIN = [];
for (let g = 0; g < 6; g++) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); GRAIN.push(ctx.createPattern(c, 'repeat'));
}
// soft particle sprite
function sprite(col, r) {
  const c = document.createElement('canvas'); c.width = c.height = r * 2;
  const x = c.getContext('2d'); const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c;
}
const SP_EMBER = sprite('rgba(255,170,60,1)', 16), SP_WHITE = sprite('rgba(255,255,255,1)', 16), SP_SMOKE = sprite('rgba(20,16,14,0.9)', 128), SP_GLOW = sprite('rgba(255,120,30,0.9)', 128);

// ---------- text ----------
function txt(s, x, y, size, col = '#fff', o = {}) {
  ctx.save();
  ctx.font = `${o.w || 800} ${size}px ${o.f || HF}`;
  ctx.textAlign = o.al || 'center'; ctx.textBaseline = o.bl || 'middle';
  if (o.ls) ctx.letterSpacing = o.ls + 'px';
  if (o.a !== undefined) ctx.globalAlpha *= o.a;
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.gb || 30; }
  else if (o.sh !== false) { ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = o.sb || 18; ctx.shadowOffsetY = 3; }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.sc || '#000'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
  ctx.restore();
}
function tw(s, size, o = {}) { ctx.save(); ctx.font = `${o.w || 800} ${size}px ${o.f || HF}`; if (o.ls) ctx.letterSpacing = o.ls + 'px'; const w = ctx.measureText(s).width; ctx.restore(); return w; }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
// label box with accent bar
function chip(s, x, y, size, a, col = C.red, o = {}) {
  if (a <= 0) return;
  const w = tw(s, size) + size * 1.1, h = size * 1.7;
  ctx.save(); ctx.globalAlpha *= a;
  const sx = o.al === 'right' ? x - w : o.al === 'center' ? x - w / 2 : x;
  const k = eout(clamp(a * 1.2));
  ctx.fillStyle = 'rgba(8,12,18,.82)'; rrect(sx, y - h / 2, w * k, h, 6); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(sx, y - h / 2, 8, h);
  ctx.beginPath(); ctx.rect(sx, y - h / 2, w * k, h); ctx.clip();
  txt(s, sx + size * 0.6 + 4, y + size * 0.04, size, '#fff', { al: 'left', sh: false });
  ctx.restore();
}

// ---------- map ----------
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI;
const COUNTRIES = (window.GEO || []).filter(c => c.n !== 'Siachen Glacier').map(c => {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const polys = c.p.map(pl => pl.map(r => r.map(([lo, la]) => { const y = merc(la); x0 = Math.min(x0, lo); x1 = Math.max(x1, lo); y0 = Math.min(y0, y); y1 = Math.max(y1, y); return [lo, y]; })));
  return { n: c.n, polys, bb: [x0, y0, x1, y1] };
});
const CBY = {}; COUNTRIES.forEach(c => CBY[c.n] = c);
let CAM = { lon: 56, my: merc(26), z: 100 };
function setCam(lon, lat, z) { CAM = { lon, my: merc(lat), z }; }
function P(ll) { return [W / 2 + (ll[0] - CAM.lon) * CAM.z, H / 2 - (merc(ll[1]) - CAM.my) * CAM.z]; }
function kmPx(km, lat) { return km / (111.32 * Math.cos(lat * Math.PI / 180)) * CAM.z; }
function camAt(keys, t) {
  // keys: [[t, lon, lat, z]...] absolute
  if (t <= keys[0][0]) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const x = eio(prog(t, a[0], b[0])); return [t, lerp(a[1], b[1], x), lerp(a[2], b[2], x), Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), x))]; }
  }
  return keys[keys.length - 1];
}
function countryPath(c) {
  ctx.beginPath();
  for (const pl of c.polys) for (const r of pl) {
    for (let i = 0; i < r.length; i++) {
      const x = W / 2 + (r[i][0] - CAM.lon) * CAM.z, y = H / 2 - (r[i][1] - CAM.my) * CAM.z;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
}
function visible(c) {
  const x0 = W / 2 + (c.bb[0] - CAM.lon) * CAM.z, x1 = W / 2 + (c.bb[2] - CAM.lon) * CAM.z;
  const y0 = H / 2 - (c.bb[3] - CAM.my) * CAM.z, y1 = H / 2 - (c.bb[1] - CAM.my) * CAM.z;
  return x1 > -50 && x0 < W + 50 && y1 > -50 && y0 < H + 50;
}
function drawBaseMap(t, hls, theme) {
  // sea
  const g = ctx.createRadialGradient(W * .5, H * .45, 100, W * .5, H * .5, W * .75);
  g.addColorStop(0, theme === 'red' ? '#1a0d10' : '#0b2236'); g.addColorStop(1, theme === 'red' ? '#070305' : '#02080f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // grid
  ctx.save(); ctx.strokeStyle = 'rgba(80,190,255,0.07)'; ctx.lineWidth = 1;
  const step = CAM.z > 300 ? 0.5 : CAM.z > 60 ? 1 : 5;
  const lonA = CAM.lon - W / 2 / CAM.z, lonB = CAM.lon + W / 2 / CAM.z;
  ctx.beginPath();
  for (let lo = Math.floor(lonA / step) * step; lo <= lonB; lo += step) { const x = W / 2 + (lo - CAM.lon) * CAM.z; ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let la = -40; la <= 70; la += step) { const y = P([0, la])[1]; if (y > -5 && y < H + 5) { ctx.moveTo(0, y); ctx.lineTo(W, y); } }
  ctx.stroke(); ctx.restore();
  // land
  const hm = {}; for (const h of hls) hm[h.n] = h;
  // coast glow pass
  ctx.save();
  ctx.lineJoin = 'round';
  for (const c of COUNTRIES) {
    if (!visible(c)) continue;
    countryPath(c);
    ctx.fillStyle = '#18222d'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,200,255,0.10)'; ctx.lineWidth = 7;
  for (const c of COUNTRIES) { if (!visible(c)) continue; countryPath(c); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(130,160,190,0.45)'; ctx.lineWidth = 1.2;
  for (const c of COUNTRIES) { if (!visible(c)) continue; countryPath(c); ctx.stroke(); }
  // highlights
  for (const n in hm) {
    const h = hm[n], c = CBY[n]; if (!c || !visible(c)) continue;
    const a = h.a(t); if (a <= 0) continue;
    countryPath(c);
    ctx.globalAlpha = a * (0.30 + 0.07 * Math.sin(t * 4));
    ctx.fillStyle = h.col; ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = h.col; ctx.lineWidth = 3; ctx.shadowColor = h.col; ctx.shadowBlur = 25; ctx.stroke();
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  ctx.restore();
}
// Map layers ---------------------------------------------------------
let SO = 0; // scene offset (abs time of VO 0)
const CUES = [];
function cue(type, v, vol = 1) { CUES.push({ t: +(SO + v).toFixed(3), type, vol }); }
const A = v => SO + v;
function fadeA(t, a, b, fi = .35, fo = .35) { if (t < a) return 0; let x = clamp((t - a) / fi); if (b !== undefined) x = Math.min(x, clamp((b - t) / fo)); return x; }

function HL(n, v0, col = C.red, v1) { const a = A(v0), b = v1 === undefined ? undefined : A(v1); return { hl: true, n, col, a: t => fadeA(t, a, b, .5, .5) }; }
function LBL(s, ll, v0, o = {}) {
  const a = A(v0), b = o.v1 === undefined ? undefined : A(o.v1);
  if (o.cue !== false) cue('blip', v0, .6);
  return { draw(t) {
    const al = fadeA(t, a, b); if (al <= 0) return;
    const [x, y] = P(ll); const sz = o.size || 44;
    ctx.save(); ctx.globalAlpha = al;
    if (o.dot !== false) {
      const pr = (t - a) % 1.6 / 1.6;
      ctx.strokeStyle = o.col || C.amber; ctx.lineWidth = 3; ctx.globalAlpha = al * (1 - pr);
      ctx.beginPath(); ctx.arc(x, y, 8 + pr * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = al;
      ctx.fillStyle = o.col || C.amber; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    }
    const dx = o.dx ?? 0, dy = o.dy ?? -60;
    if (o.dot !== false && (dx || dy)) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * .8, y + dy * .7); ctx.stroke(); }
    const k = eback(clamp((t - a) / .45));
    ctx.translate(x + dx, y + dy); ctx.scale(k, k);
    if (o.box) chip(s, 0, 0, sz, 1, o.col || C.amber, { al: 'center' });
    else txt(s, 0, 0, sz, o.tc || '#fff', { ls: o.ls || 0, sb: 14 });
    ctx.restore();
  } };
}
// screen-space quadratic arc points
function arcPts(p0, p1, bend, n = 80) {
  const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  const cx = mx - dy * bend, cy = my + dx * bend; const out = [];
  for (let i = 0; i <= n; i++) { const u = i / n; out.push([(1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * cx + u * u * p1[0], (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * cy + u * u * p1[1]]); }
  return out;
}
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function polyAt(pts, f) {
  const L = polyLen(pts) * clamp(f); let acc = 0;
  for (let i = 1; i < pts.length; i++) { const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + s >= L) { const u = s ? (L - acc) / s : 0; return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), i]; } acc += s; }
  const n = pts.length - 1; return [pts[n][0], pts[n][1], Math.atan2(pts[n][1] - pts[n - 1][1], pts[n][0] - pts[n - 1][0]), n];
}
function strokePart(pts, f, col, w, o = {}) {
  if (f <= 0) return; const [ex, ey, , idx] = polyAt(pts, f);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.dash) { ctx.setLineDash(o.dash); ctx.lineDashOffset = -(o.t || 0) * 60; }
  if (o.glow) { ctx.shadowColor = col; ctx.shadowBlur = o.glow; }
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < idx; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(ex, ey); ctx.stroke(); ctx.restore();
  return [ex, ey];
}
function arrowHead(x, y, ang, s, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * .8, -s * .7); ctx.lineTo(-s * .4, 0); ctx.lineTo(-s * .8, s * .7); ctx.closePath(); ctx.fill(); ctx.restore(); }
function ARC(a, b, v0, dur, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1);
  if (o.cue !== false) cue('whoosh', v0, .5);
  return { draw(t) {
    const al = fadeA(t, t0, t1); if (al <= 0) return;
    const pts = arcPts(P(a), P(b), o.bend ?? .25); const f = eio(prog(t, t0, t0 + dur));
    ctx.save(); ctx.globalAlpha = al;
    ctx.globalAlpha = al * .25; strokePart(pts, f, o.col || C.cyan, (o.w || 5) + 10);
    ctx.globalAlpha = al; const e = strokePart(pts, f, o.col || C.cyan, o.w || 5, { dash: o.dash, t, glow: 18 });
    if (e && o.head !== false) { const [, , ang] = polyAt(pts, Math.max(0.001, f)); arrowHead(e[0], e[1], ang, 18, o.col || C.cyan); }
    ctx.restore();
  } };
}
function PATH(lls, v0, dur, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1);
  return { draw(t) {
    const al = fadeA(t, t0, t1); if (al <= 0) return;
    const pts = lls.map(P); const f = eio(prog(t, t0, t0 + dur));
    ctx.save(); ctx.globalAlpha = al * .3; strokePart(pts, f, o.col || C.cyan, (o.w || 5) + 10);
    ctx.globalAlpha = al; const e = strokePart(pts, f, o.col || C.cyan, o.w || 5, { dash: o.dash, t, glow: 16 });
    if (e && o.head) { const [, , ang] = polyAt(pts, Math.max(.001, f)); arrowHead(e[0], e[1], ang, 16, o.col || C.cyan); }
    ctx.restore();
  } };
}
function shipIcon(x, y, ang, s, col, glow = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 14; }
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s * .4, -s * .38); ctx.lineTo(-s, -s * .38); ctx.lineTo(-s, s * .38); ctx.lineTo(s * .4, s * .38); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// ships moving along a lon/lat polyline. n ships, looped every period seconds
function SHIPS(lls, v0, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1);
  const n = o.n || 4, per = o.per || 8;
  return { draw(t) {
    const al = fadeA(t, t0, t1); if (al <= 0) return;
    const pts = lls.map(P); ctx.save(); ctx.globalAlpha = al;
    for (let i = 0; i < n; i++) {
      let f = ((t - t0) / per + i / n) % 1; if (o.once) { f = clamp((t - t0 - (o.stagger || 0) * i) / per); }
      if (o.stopAt !== undefined && t > A(o.stopAt)) { f = ((A(o.stopAt) - t0) / per + i / n) % 1; }
      const [x, y, ang] = polyAt(pts, f);
      // wake
      ctx.globalAlpha = al * .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; const [bx, by] = polyAt(pts, Math.max(0, f - .03)); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalAlpha = al;
      const col = typeof o.col === 'function' ? o.col(t, i) : (o.col || C.amber);
      shipIcon(x, y, ang, o.size || 14, col);
    }
    ctx.restore();
  } };
}
function BURST(ll, v0, o = {}) {
  const t0 = A(v0); if (o.cue !== false) cue(o.big ? 'boom' : 'hit', v0, o.vol || .8);
  return { draw(t) {
    const d = t - t0; if (d < 0) return; const [x, y] = P(ll); const s = o.s || 1;
    ctx.save();
    if (d < 1.2) { // flash + ring + sparks
      const k = d / 1.2;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - k); ctx.drawImage(SP_GLOW, x - 140 * s * (0.5 + k), y - 140 * s * (0.5 + k), 280 * s * (0.5 + k), 280 * s * (0.5 + k));
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 4 * (1 - k); ctx.beginPath(); ctx.arc(x, y, 10 + 110 * s * eout(k), 0, 7); ctx.stroke();
      for (let i = 0; i < 14; i++) { const an = rnd(i + v0 * 7) * 6.28, r = (20 + 90 * rnd(i * 3 + v0)) * s * eout(k); ctx.fillStyle = `rgba(255,${150 + 100 * rnd(i)},60,${1 - k})`; ctx.fillRect(x + Math.cos(an) * r, y + Math.sin(an) * r, 4, 4); }
    }
    if (o.persist !== false) { // burning marker
      const fl = .7 + .3 * noise1(t * 8 + v0);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp(d * 2) * .8 * fl; ctx.drawImage(SP_GLOW, x - 40 * s, y - 40 * s, 80 * s, 80 * s);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = clamp(d * 2); ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, 7); ctx.fill();
    }
    ctx.restore();
  } };
}
function mineIcon(x, y, s, a, t) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(t * .5);
  ctx.strokeStyle = '#ff4d4d'; ctx.fillStyle = '#2a0b0b'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, s * .6); ctx.lineTo(0, s); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, s * .62, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(0, 0, s * .2 * (0.7 + .3 * Math.sin(t * 6)), 0, 7); ctx.fill();
  ctx.restore();
}
function MINES(lls, v0, o = {}) {
  const t0 = A(v0); cue('beep', v0, .5);
  return { draw(t) { if (t < t0) return; lls.forEach((ll, i) => { const a = clamp((t - t0 - i * .12) / .3); if (a > 0) { const [x, y] = P(ll); mineIcon(x, y, (o.s || 16) * eback(a), a, t + i); } }); } };
}
function RING(ll, v0, rpx, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1); if (o.cue !== false) cue('whoosh', v0, .4);
  return { draw(t) {
    const al = fadeA(t, t0, t1, .6, .8); if (al <= 0) return; const [x, y] = P(ll);
    const r = (typeof rpx === 'function' ? rpx() : rpx) * eout(clamp((t - t0) / .8));
    ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = o.col || C.red; ctx.lineWidth = o.w || 5; ctx.setLineDash(o.dash || [24, 14]); ctx.lineDashOffset = t * 40;
    ctx.shadowColor = o.col || C.red; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(x, y, r, o.a0 || 0, o.a1 || 7); ctx.stroke();
    if (o.fill) { ctx.globalAlpha = al * .12; ctx.fillStyle = o.col || C.red; ctx.fill(); }
    ctx.restore();
  } };
}
function PULSE(ll, v0, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1);
  return { draw(t) {
    const al = fadeA(t, t0, t1); if (al <= 0) return; const [x, y] = P(ll); ctx.save();
    for (let k = 0; k < 3; k++) { const pr = ((t - t0) / (o.per || 1.8) + k / 3) % 1; ctx.globalAlpha = al * (1 - pr); ctx.strokeStyle = o.col || C.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, (o.r || 20) + pr * (o.R || 120), 0, 7); ctx.stroke(); }
    ctx.restore();
  } };
}
function MEASURE(a, b, v0, label, o = {}) {
  const t0 = A(v0); cue('tick', v0, .6);
  return { draw(t) {
    if (t < t0) return; const p0 = P(a), p1 = P(b); const f = eio(prog(t, t0, t0 + (o.dur || 1)));
    const x = lerp(p0[0], p1[0], f), y = lerp(p0[1], p1[1], f); const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    ctx.save(); ctx.strokeStyle = o.col || C.amber; ctx.fillStyle = o.col || C.amber; ctx.lineWidth = 4; ctx.shadowColor = o.col || C.amber; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(x, y); ctx.stroke();
    const tick = (px, py) => { ctx.beginPath(); ctx.moveTo(px - Math.sin(ang) * 18, py + Math.cos(ang) * 18); ctx.lineTo(px + Math.sin(ang) * 18, py - Math.cos(ang) * 18); ctx.stroke(); };
    tick(p0[0], p0[1]); if (f > .98) tick(p1[0], p1[1]);
    ctx.restore();
    const la = clamp((t - t0 - .5) / .4);
    if (la > 0) {
      const mx = (p0[0] + p1[0]) / 2 + (o.lx || 150), my = (p0[1] + p1[1]) / 2 + (o.ly || 0);
      const num = o.num ? Math.round(o.num * eout(clamp((t - t0) / (o.dur || 1.2)))) + (o.unit || '') : label;
      ctx.save(); ctx.globalAlpha = la; ctx.translate(mx, my); const k = eback(la); ctx.scale(k, k);
      chip(num, 0, 0, o.size || 56, 1, o.col || C.amber, { al: 'center' }); ctx.restore();
    }
  } };
}
function MISSILE(a, b, v0, dur, o = {}) {
  const t0 = A(v0); cue('launch', v0, .5);
  const bl = BURST(b, v0 + dur, { s: o.s || .8, persist: o.persist ?? false, cue: o.boom !== false, big: o.big });
  return { draw(t) {
    if (t < t0) return; const pts = arcPts(P(a), P(b), o.bend ?? -.3); const f = prog(t, t0, t0 + dur);
    if (f < 1) {
      ctx.save(); const tail = Math.max(0, f - .35);
      const [x, y] = polyAt(pts, f);
      ctx.strokeStyle = 'rgba(255,220,180,.8)'; ctx.lineWidth = 3; ctx.beginPath(); const [tx, ty] = polyAt(pts, tail); ctx.moveTo(tx, ty);
      for (let i = 0; i <= 20; i++) { const [px, py] = polyAt(pts, lerp(tail, f, i / 20)); ctx.lineTo(px, py); } ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SP_EMBER, x - 20, y - 20, 40, 40); ctx.restore();
    } else if (o.fade !== false) {
      const k = clamp(1 - (t - t0 - dur) / 1.0); if (k > 0) { ctx.save(); ctx.globalAlpha = k * .5; strokePart(pts, 1, 'rgba(255,200,160,.6)', 2); ctx.restore(); }
    }
    bl.draw(t);
  } };
}
function BARRIER(a, b, v0, o = {}) {
  const t0 = A(v0); cue('slam', v0, 1);
  return { draw(t) {
    if (t < t0) return; const p0 = P(a), p1 = P(b); const f = eout(prog(t, t0, t0 + .35));
    const x = lerp(p0[0], p1[0], f), y = lerp(p0[1], p1[1], f);
    ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 16; ctx.shadowColor = C.red; ctx.shadowBlur = 40 + 20 * Math.sin(t * 8); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(x, y); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([20, 20]); ctx.lineDashOffset = t * 50; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(x, y); ctx.stroke();
    ctx.restore();
    if (o.stamp) stamp(o.stamp, (p0[0] + p1[0]) / 2 + (o.sx || 0), (p0[1] + p1[1]) / 2 + (o.sy || -150), t, t0 + .25, o.ss || 110);
  } };
}
function stamp(s, x, y, t, t0, size = 120, col = C.red, rot = -.08) {
  const d = t - t0; if (d < 0) return; const k = d < .25 ? lerp(2.2, 1, eout(d / .25)) : 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.globalAlpha = clamp(d / .15);
  const w = tw(s, size) + size * .8, h = size * 1.45;
  ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.shadowColor = col; ctx.shadowBlur = 25; rrect(-w / 2, -h / 2, w, h, 14); ctx.stroke();
  ctx.fillStyle = 'rgba(20,0,0,.55)'; ctx.fill();
  txt(s, 0, size * .06, size, col, { glow: col, gb: 20 });
  ctx.restore();
}
function PLANE(a, b, v0, dur, o = {}) {
  const t0 = A(v0);
  return { draw(t) {
    if (t < t0) return; const f = clamp((t - t0) / dur) * (o.stopF || 1); const pts = arcPts(P(a), P(b), .05);
    const [x, y, ang] = polyAt(pts, f);
    ctx.save(); ctx.globalAlpha = o.hide && t > A(o.hide) ? 0 : 1; ctx.setLineDash([8, 10]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; strokePart(pts, f, 'rgba(255,255,255,.55)', 2, { dash: [8, 10] });
    ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = '#fff'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-18, -4); ctx.lineTo(-18, 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-8, -20); ctx.lineTo(-12, -20); ctx.lineTo(-6, 0); ctx.lineTo(-12, 20); ctx.lineTo(-8, 20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-20, -9); ctx.lineTo(-22, -9); ctx.lineTo(-20, 0); ctx.lineTo(-22, 9); ctx.lineTo(-20, 9); ctx.closePath(); ctx.fill();
    ctx.restore();
  } };
}
// generic custom layer with abs times
function FN(f) { return { draw: f }; }
// screen-fixed title text on map
function TITLE(s, v0, o = {}) {
  const t0 = A(v0), t1 = o.v1 === undefined ? undefined : A(o.v1); if (o.cue !== false) cue(o.cueT || 'hit', v0, .6);
  return { draw(t) {
    const al = fadeA(t, t0, t1, .3, .4); if (al <= 0) return;
    const x = o.x ?? W / 2, y = o.y ?? 150; const sz = o.size || 90;
    ctx.save(); ctx.globalAlpha = al; const k = lerp(1.25, 1, eout(clamp((t - t0) / .4)));
    ctx.translate(x, y); ctx.scale(k, k);
    if (o.box) chip(s, 0, 0, sz, 1, o.col || C.red, { al: o.al || 'center' });
    else txt(s, 0, 0, sz, o.col || '#fff', { glow: o.glow, ls: o.ls || 0, al: o.al || 'center', stroke: o.stroke });
    ctx.restore();
  } };
}

// ---------- shot renderers ----------
function drawImageCover(im, cx, cy, z, rot) {
  const s = Math.max(W / im.width, H / im.height) * z;
  ctx.save(); ctx.translate(W / 2 + cx, H / 2 + cy); ctx.rotate(rot); ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); ctx.restore();
}
const MOVES = [
  { z: [1.06, 1.32], x: [0, 0], y: [0, 0], r: [0, .012] },
  { z: [1.30, 1.10], x: [60, -60], y: [0, 0], r: [-.01, .005] },
  { z: [1.18, 1.22], x: [-140, 140], y: [10, -10], r: [0, 0] },
  { z: [1.22, 1.22], x: [140, -140], y: [-20, 20], r: [.006, -.006] },
  { z: [1.05, 1.28], x: [-60, 60], y: [40, -40], r: [-.012, 0] },
  { z: [1.35, 1.08], x: [0, 0], y: [-60, 40], r: [.01, -.004] },
];
function fxLayer(fx, t, s, e, seed) {
  const d = t - s;
  if (fx.includes('smoke')) {
    ctx.save(); ctx.globalAlpha = .55;
    for (let i = 0; i < 9; i++) { const x = ((rnd(i + seed) * W + d * (40 + 30 * rnd(i * 2))) % (W + 600)) - 300, y = H * (.1 + .5 * rnd(i * 5 + seed)) - d * 20 * rnd(i); const r = 260 + 200 * rnd(i * 7); ctx.drawImage(SP_SMOKE, x - r, y - r, r * 2, r * 2); }
    ctx.restore();
  }
  if (fx.includes('flicker')) {
    const f = noise1(t * 7 + seed) * .7 + noise1(t * 19) * .3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .10 + .22 * f; ctx.fillStyle = '#ff7a20'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (fx.includes('embers')) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const sp = 60 + 160 * rnd(i * 3 + seed), x0 = rnd(i + seed * 11) * W, y = H + 40 - ((rnd(i * 7) * H + d * sp) % (H + 80));
      const x = x0 + Math.sin(d * (1 + rnd(i)) + i) * 40 + d * 25; const sz = 6 + 18 * rnd(i * 13);
      ctx.globalAlpha = (.4 + .6 * noise1(t * 5 + i)) * (y / H); ctx.drawImage(SP_EMBER, x % W, y, sz, sz);
    }
    ctx.restore();
  }
  if (fx.includes('dust')) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const x = (rnd(i + seed) * W + d * (15 + 30 * rnd(i))) % W, y = (rnd(i * 9 + seed) * H + Math.sin(d * .7 + i) * 20 - d * 8) % H; const sz = 3 + 7 * rnd(i * 3); ctx.globalAlpha = .25 + .35 * rnd(i * 5); ctx.drawImage(SP_WHITE, x, y < 0 ? y + H : y, sz, sz); }
    ctx.restore();
  }
  if (fx.includes('spray')) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 120; i++) { const sp = 300 + 500 * rnd(i); const x = W - ((rnd(i + seed) * W + d * sp) % W), y = H * (.45 + .55 * rnd(i * 3)) - Math.abs(Math.sin(d * 2 + i)) * 60; ctx.globalAlpha = .2 + .4 * rnd(i * 7); const sz = 3 + 9 * rnd(i * 11); ctx.drawImage(SP_WHITE, x, y, sz * 2, sz); }
    ctx.restore();
  }
  if (fx.includes('bubbles')) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const sp = 30 + 90 * rnd(i); const x = rnd(i + seed) * W + Math.sin(d * 2 + i) * 15, y = H - ((rnd(i * 5) * H + d * sp) % H); ctx.globalAlpha = .35; ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 2 + 6 * rnd(i * 3), 0, 7); ctx.stroke(); }
    // light rays
    for (let k = 0; k < 4; k++) { const x = W * (.2 + .2 * k) + Math.sin(t * .4 + k) * 80; const g = ctx.createLinearGradient(x, 0, x + 200, H); g.addColorStop(0, 'rgba(150,210,255,.12)'); g.addColorStop(1, 'rgba(150,210,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 120, 0); ctx.lineTo(x + 420, H); ctx.lineTo(x + 180, H); ctx.fill(); }
    ctx.restore();
  }
  if (fx.includes('flashes')) {
    const ph = (d * 1.3 + seed) % 1; const on = rnd(Math.floor(d * 1.3 + seed) * 3) > .35;
    if (on && ph < .25) { const k = 1 - ph / .25; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * .5; const x = W * rnd(Math.floor(d * 1.3) + 9); ctx.drawImage(SP_GLOW, x - 600, H * .35 - 400, 1200, 800); ctx.restore(); }
  }
  if (fx.includes('leak')) {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; const x = W * (-.3 + 1.6 * ((d * .12 + seed * .3) % 1));
    const g = ctx.createRadialGradient(x, H * .3, 50, x, H * .3, 900); g.addColorStop(0, 'rgba(255,170,80,.35)'); g.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (fx.includes('rain')) {
    ctx.save(); ctx.strokeStyle = 'rgba(200,220,255,.25)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 160; i++) { const x = (rnd(i + seed) * W + d * 300) % W, y = (rnd(i * 3) * H + d * 1400) % H; ctx.moveTo(x, y); ctx.lineTo(x - 12, y + 40); } ctx.stroke(); ctx.restore();
  }
  if (fx.includes('glowpulse')) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .15 + .15 * Math.sin(t * 5); ctx.fillStyle = '#5aa0ff'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}
function archival(t) {
  ctx.save();
  ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(150,110,60,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  const f = Math.floor(t * 24);
  ctx.strokeStyle = 'rgba(255,240,210,.35)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i < 3; i++) if (rnd(f * 3 + i) > .4) { const x = rnd(f * 7 + i) * W; ctx.moveTo(x, 0); ctx.lineTo(x + (rnd(f + i) - .5) * 20, H); } ctx.stroke();
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(0,0,0,${.4 * rnd(f + i * 5)})`; ctx.beginPath(); ctx.arc(rnd(f * 11 + i) * W, rnd(f * 13 + i) * H, 1 + 4 * rnd(f + i), 0, 7); ctx.fill(); }
  ctx.globalAlpha = .08 + .06 * rnd(f); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
function drawImg(sh, t) {
  const im = IMG[sh.img]; const p = clamp((t - sh.s) / (sh.e - sh.s));
  const m = sh.mv !== undefined ? MOVES[sh.mv] : MOVES[sh.i % MOVES.length]; const x = lerp(.5, eio(p), .35) * .0 + (p * .65 + eio(p) * .35);
  let sx = 0, sy = 0;
  if (sh.fx && sh.fx.includes('shake')) { sx = (noise1(t * 9) - .5) * 26; sy = (noise1(t * 11 + 5) - .5) * 20; }
  if (sh.fx && sh.fx.includes('archival')) { sx += (rnd(Math.floor(t * 12)) - .5) * 6; sy += (rnd(Math.floor(t * 12) + 3) - .5) * 6; }
  const z = (sh.z || 1) * lerp(m.z[0], m.z[1], x);
  if (im) drawImageCover(im, lerp(m.x[0], m.x[1], x) + sx, lerp(m.y[0], m.y[1], x) + sy, z, lerp(m.r[0], m.r[1], x));
  else { const g = ctx.createRadialGradient(W/2, H/2, 50, W/2, H/2, W*.7); g.addColorStop(0, '#1d2a44'); g.addColorStop(1, '#03060c'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (sh.dark) { ctx.fillStyle = `rgba(0,0,0,${sh.dark})`; ctx.fillRect(0, 0, W, H); }
  if (sh.fx) { fxLayer(sh.fx, t, sh.s, sh.e, sh.i * 7.3); if (sh.fx.includes('archival')) archival(t); }
  if (sh.over) sh.over(t, sh);
}
function drawMap(sh, t) {
  const c = camAt(sh.cam, t); setCam(c[1], c[2], c[3]);
  if (sh.shake) { const k = sh.shake(t); if (k) { CAM.lon += (noise1(t * 13) - .5) * k / CAM.z * 20; CAM.my += (noise1(t * 17 + 3) - .5) * k / CAM.z * 20; } }
  drawBaseMap(t, sh.layers.filter(l => l.hl), sh.theme);
  for (const l of sh.layers) if (!l.hl) l.draw(t);
  if (sh.over) sh.over(t, sh);
}
function drawGfx(sh, t) { sh.fn(t, sh); }

// ---------- global overlays ----------
function vignette() {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function grain(t, a = .07) {
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; const f = Math.floor(t * 30);
  ctx.translate((f * 37) % 256, (f * 91) % 256); ctx.fillStyle = GRAIN[f % GRAIN.length]; ctx.fillRect(-256, -256, W + 512, H + 512); ctx.restore();
}

// ---------- timeline ----------
const SHOTS = []; const SCENE_CHIPS = [];
let SC_END = 0;
function scene(off, dur, listF, chips) {
  SO = off + .4; const sc0 = off, sc1 = off + dur; const list = typeof listF === 'function' ? listF() : listF;
  list.forEach((d, i) => { d.s = i === 0 ? sc0 : SO + d.v; d.e = i === list.length - 1 ? sc1 : SO + list[i + 1].v; d.i = SHOTS.length; d.so = SO; SHOTS.push(d); if (d.build) d.build(d); });
  if (chips) chips.forEach(([v, s, v1]) => SCENE_CHIPS.push({ s: SO + v, e: v1 === undefined ? sc1 - .3 : SO + v1, txt: s, sc1 }));
}
function drawShot(sh, t) {
  SO = sh.so;
  if (sh.k === 'img') drawImg(sh, t); else if (sh.k === 'vid') drawVid(sh, t); else if (sh.k === 'map') drawMap(sh, t); else drawGfx(sh, t);
}
const XF = .35;
const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d');
function draw(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  let i = SHOTS.findIndex(s => t >= s.s && t < s.e); if (i < 0) i = t < SHOTS[0].s ? 0 : SHOTS.length - 1;
  const sh = SHOTS[i];
  const tr = sh.tr || 'fade', dt = t - sh.s;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (i > 0 && dt < XF && tr !== 'cut') {
    const prev = SHOTS[i - 1]; const q = dt / XF;
    drawShot(prev, t);
    // new shot into offscreen
    const saved = ctx; octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H);
    ctxSwap(octx); drawShot(sh, t); ctxSwap(saved);
    ctx.save();
    if (tr === 'zoom') { const k = lerp(1.15, 1, eout(q)); ctx.globalAlpha = eout(q); ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.drawImage(off, -W / 2, -H / 2); }
    else if (tr === 'whip') { ctx.globalAlpha = 1; const x = W * (1 - eio(q)); ctx.drawImage(off, x, 0); for (let k = 1; k <= 3; k++) { ctx.globalAlpha = .25; ctx.drawImage(off, x + k * 30, 0); } }
    else { ctx.globalAlpha = q; ctx.drawImage(off, 0, 0); }
    ctx.restore();
    if (tr === 'flash') { ctx.fillStyle = `rgba(255,255,255,${1 - q})`; ctx.fillRect(0, 0, W, H); }
  } else drawShot(sh, t);
  if (tr === 'flash' && dt >= XF && dt < XF + .3) { ctx.fillStyle = `rgba(255,255,255,${.6 * (1 - (dt - XF) / .3)})`; ctx.fillRect(0, 0, W, H); }
  // scene chips (date)
  for (const c of SCENE_CHIPS) { if (t >= c.s && t < c.e) { const a = fadeA(t, c.s, c.e, .4, .3); chip(c.txt, 60, 80, 40, a, C.red); } }
  vignette(); grain(t);
  // global fade in/out
  if (t < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - t})`; ctx.fillRect(0, 0, W, H); }
  if (t > TOTAL - 1.5) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - (TOTAL - 1.5)) / 1.5)})`; ctx.fillRect(0, 0, W, H); }
}
// all drawing helpers use the global `ctx`; swap it for offscreen rendering
function ctxSwap(c) { ctx = c; }
