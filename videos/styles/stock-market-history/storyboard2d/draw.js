// 2D storyboard: "Stock market kaise bana?" (Part 1 full sequence + Parts 2-4 teasers).
// Pure canvas drawing, no images except the brand logo. Frame index from ?f=N.
const W = 1080, H = 1920;
const cv = document.getElementById('c'), x = cv.getContext('2d');
const F = (w, s, fam = 'Inter') => `${w} ${s}px ${fam}, "Noto Color Emoji", sans-serif`;
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rnd = (a, b) => a + R() * (b - a);
const C = { navy: '#0b2545', navy2: '#16325c', gold: '#f2b632', gold2: '#ffd66b', cream: '#fbf3df', ink: '#1a1410', red: '#e2483d', teal: '#1f8a8a', green: '#22a565' };

// ---------- primitives ----------
function lg(x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rg(cx, cy, r0, r1, stops) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rr(X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function poly(pts, fill, stroke, lw = 2) { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } }
function circ(cx, cy, r, fill) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = fill; x.fill(); }
function ell(cx, cy, rx, ry, fill, rot = 0) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, 7); x.fillStyle = fill; x.fill(); }
function shadow(b = 30, oy = 12, c = 'rgba(0,0,0,0.35)') { x.shadowColor = c; x.shadowBlur = b; x.shadowOffsetY = oy; x.shadowOffsetX = 0; }
function noShadow() { x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }
function sky(stops) { x.fillStyle = lg(0, 0, 0, H, stops); x.fillRect(0, 0, W, H); }
function grain(a = 0.06) {
  const img = x.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
}
function vignette(a = 0.55) { x.fillStyle = rg(W / 2, H * 0.45, H * 0.3, H * 0.8, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]); x.fillRect(0, 0, W, H); }
function cloud(cx, cy, s, c1, c2) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  [[-120, 10, 70], [-50, -30, 95], [40, -45, 110], [130, -5, 80], [190, 25, 55], [-180, 35, 45], [0, 30, 100], [90, 35, 85]].forEach(([a, b, r]) => {
    x.fillStyle = rg(a, b - r * 0.4, r * 0.1, r, [[0, c1], [1, c2]]); x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
  });
  x.restore();
}
function stars(n, yMax) { for (let i = 0; i < n; i++) { x.globalAlpha = rnd(0.2, 0.9); circ(rnd(0, W), rnd(0, yMax), rnd(0.8, 2.4), '#fff'); } x.globalAlpha = 1; }
function lightning(x0, y0, len, w = 7) {
  const pts = [[x0, y0]]; let px = x0, py = y0;
  while (py < y0 + len) { px += rnd(-60, 60); py += rnd(40, 90); pts.push([px, py]); }
  x.save(); x.lineJoin = 'round';
  [[40, 'rgba(160,200,255,0.25)', w * 5], [20, 'rgba(200,225,255,0.6)', w * 2], [0, '#ffffff', w]].forEach(([b, c, lw]) => {
    x.shadowColor = '#9cc6ff'; x.shadowBlur = b; x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); pts.forEach(([a, b2], i) => i ? x.lineTo(a, b2) : x.moveTo(a, b2)); x.stroke();
  });
  x.restore();
}
function rain(a = 0.35, n = 500) { x.strokeStyle = `rgba(200,220,255,${a})`; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < n; i++) { const a1 = rnd(-100, W), b = rnd(0, H); x.moveTo(a1, b); x.lineTo(a1 + 22, b + 70); } x.stroke(); }
// layered sea: each layer a wavy band; amp bigger = stormy
function sea(y0, amp, cols, foam = true) {
  cols.forEach((c, k) => {
    const yy = y0 + k * 70, A = amp * (1 + k * 0.35), fr = 0.006 + k * 0.0015, ph = k * 1.7;
    x.beginPath(); x.moveTo(0, H);
    for (let X = 0; X <= W; X += 6) x.lineTo(X, yy + Math.sin(X * fr + ph) * A + Math.sin(X * fr * 2.7 + ph * 2) * A * 0.35);
    x.lineTo(W, H); x.closePath(); x.fillStyle = lg(0, yy - A, 0, yy + 260, [[0, c[0]], [1, c[1]]]); x.fill();
    if (foam) {
      x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 3; x.beginPath();
      for (let X = 0; X <= W; X += 6) { const y = yy + Math.sin(X * fr + ph) * A + Math.sin(X * fr * 2.7 + ph * 2) * A * 0.35; const crest = Math.sin(X * fr + ph) < -0.6; if (crest) x.lineTo(X, y + 3); else x.moveTo(X, y + 3); }
      x.stroke();
    }
  });
}
// ---------- galleon ----------
function sail(p, c1, c2) { // p: 4 corners tl,tr,br,bl with belly
  const [tl, tr, br, bl] = p;
  x.beginPath(); x.moveTo(...tl); x.quadraticCurveTo((tl[0] + tr[0]) / 2, tl[1] - 10, ...tr);
  x.quadraticCurveTo(tr[0] + 28, (tr[1] + br[1]) / 2, ...br); x.quadraticCurveTo((br[0] + bl[0]) / 2, br[1] + 26, ...bl);
  x.quadraticCurveTo(bl[0] + 28, (tl[1] + bl[1]) / 2, ...tl); x.closePath();
  x.fillStyle = lg(tl[0], 0, tr[0] + 30, 0, [[0, c2], [0.55, c1], [1, c2]]); x.fill();
  x.strokeStyle = 'rgba(90,70,40,0.35)'; x.lineWidth = 2; x.stroke();
  x.strokeStyle = 'rgba(120,95,60,0.18)'; for (let k = 1; k < 4; k++) { const f = k / 4; x.beginPath(); x.moveTo(tl[0] + (tr[0] - tl[0]) * f, tl[1]); x.quadraticCurveTo(tl[0] + (tr[0] - tl[0]) * f + 26, (tl[1] + bl[1]) / 2, bl[0] + (br[0] - bl[0]) * f, bl[1] + 18); x.stroke(); }
}
function ship(cx, cy, s, tilt = 0, o = {}) {
  x.save(); x.translate(cx, cy); x.rotate(tilt); x.scale(s, s);
  const sc = o.night ? ['#f3e6c4', '#b9a77f'] : ['#fff8e6', '#d9c9a2'];
  // masts
  x.fillStyle = '#4a2f1a';[[-150, -560, 14], [20, -640, 16], [170, -470, 12]].forEach(([mx, top, w]) => x.fillRect(mx - w / 2, top, w, 600 + top * -0.02));
  // rigging
  x.strokeStyle = 'rgba(40,25,15,0.6)'; x.lineWidth = 2;
  [[-300, -20, -150, -540], [-150, -540, 20, -620], [20, -620, 170, -450], [170, -450, 330, -60], [-150, -540, -80, -20], [20, -620, 90, -20]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
  // sails
  sail([[-245, -520], [-55, -520], [-45, -330], [-255, -330]], ...sc);
  sail([[-235, -310], [-65, -310], [-55, -120], [-245, -120]], ...sc);
  sail([[-90, -600], [130, -600], [140, -390], [-100, -390]], ...sc);
  sail([[-100, -370], [140, -370], [150, -140], [-110, -140]], ...sc);
  sail([[95, -430], [245, -430], [255, -270], [85, -270]], ...sc);
  sail([[90, -250], [250, -250], [260, -110], [80, -110]], ...sc);
  // flags
  [[20, -650], [-150, -568], [170, -478]].forEach(([fx, fy], i) => { const cs = ['#ef7d22', '#ffffff', '#2a5aa8']; cs.forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.moveTo(fx, fy + k * 12); x.quadraticCurveTo(fx + 40, fy + k * 12 - 10, fx + 80, fy + k * 12 + 4); x.lineTo(fx + 80, fy + k * 12 + 16); x.quadraticCurveTo(fx + 40, fy + k * 12 + 2, fx, fy + k * 12 + 12); x.fill(); }); });
  // hull
  shadow(40, 20, 'rgba(0,0,0,0.4)');
  poly([[-330, -60], [-250, -30], [250, -30], [300, -150], [345, -160], [340, -40], [260, 90], [-230, 95], [-300, 20]], lg(0, -150, 0, 95, [[0, '#7a4a26'], [0.5, '#5a341a'], [1, '#2e1a0c']]));
  noShadow();
  poly([[-300, -20], [255, -20], [262, 0], [-292, 2]], '#e0a63a');                               // gold band
  poly([[-300, 25], [262, 25], [255, 38], [-290, 40]], '#c9902c');
  x.fillStyle = '#1c0f06'; for (let k = -230; k < 220; k += 52) rr(k, 48, 26, 18, 4), x.fill();  // gun ports
  // stern castle
  poly([[250, -30], [300, -150], [345, -160], [345, -30]], '#4a2a14');
  x.fillStyle = o.night ? '#ffd56b' : '#f3d58a'; if (o.night) { x.shadowColor = '#ffcf5a'; x.shadowBlur = 20; }
  [[290, -120], [315, -120], [290, -85], [315, -85]].forEach(([a, b]) => { rr(a, b, 18, 24, 4); x.fill(); }); noShadow();
  // bowsprit
  x.strokeStyle = '#4a2f1a'; x.lineWidth = 10; x.beginPath(); x.moveTo(-300, -40); x.lineTo(-420, -120); x.stroke();
  x.restore();
}
function coin(cx, cy, r, tilt = 0.35, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  ell(0, r * tilt * 0.35, r, r * tilt + 2, '#9c6a12');
  ell(0, 0, r, r * tilt, lg(-r, -r, r, r, [[0, '#fff1a8'], [0.45, '#f2b632'], [1, '#b07a14']]));
  x.strokeStyle = 'rgba(120,80,10,0.6)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, r * 0.72, r * tilt * 0.72, 0, 0, 7); x.stroke();
  x.restore();
}
// ---------- people (flat style) ----------
function person(px, py, s, o = {}) {
  const st = o.style || 'dutch', coat = o.coat || '#2c3e50', skin = o.skin || '#e9b48a', f = o.flip ? -1 : 1;
  x.save(); x.translate(px, py); x.scale(s * f, s);
  // legs
  if (st === 'indian') poly([[-34, -120], [34, -120], [42, 0], [-42, 0]], '#f5efe2', 'rgba(0,0,0,0.12)');
  else { x.fillStyle = st === 'modern' ? '#2b3a55' : '#1c1c22'; rr(-30, -110, 24, 110, 10); x.fill(); rr(6, -110, 24, 110, 10); x.fill(); }
  x.fillStyle = '#1a1410'; rr(-36, -10, 34, 14, 6); x.fill(); rr(2, -10, 34, 14, 6); x.fill();
  // arms behind
  const arm = (side, pose) => {
    x.save(); x.translate(side * 40, -215); x.rotate(pose === 'up' ? side * -2.6 : pose === 'fwd' ? -1.2 : pose === 'pour' ? -1.7 : side * 0.15);
    x.fillStyle = coat; rr(-13, 0, 26, 110, 13); x.fill(); circ(0, 112, 15, skin);
    if (o.paper && side === 1 && pose !== 'idle') { x.save(); x.translate(0, 125); x.rotate(0.3); x.fillStyle = '#fffaf0'; x.fillRect(-18, -4, 36, 46); x.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 4; k++) x.fillRect(-12, 6 + k * 9, 24, 2); x.restore(); }
    if (o.coinHand && side === 1) coin(0, 132, 18, 0.5);
    x.restore();
  };
  arm(-1, o.poseL || 'idle');
  // body
  if (st === 'dutch') poly([[-48, -235], [48, -235], [62, -95], [-62, -95]], coat);
  else if (st === 'indian') poly([[-46, -235], [46, -235], [54, -110], [-54, -110]], o.coat || '#fbf7ee', 'rgba(0,0,0,0.1)');
  else { x.fillStyle = coat; rr(-46, -238, 92, 135, 22); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(-2, -230, 4, 120);
  arm(1, o.poseR || 'idle');
  // neck + head
  x.fillStyle = skin; x.fillRect(-10, -255, 20, 22);
  if (st === 'dutch') ell(0, -240, 44, 14, '#ffffff');                                            // ruff collar
  circ(0, -290, 40, skin);
  circ(-14 * 1, -292, 4.5, '#1a1410'); circ(14, -292, 4.5, '#1a1410');
  x.strokeStyle = '#7a3b2a'; x.lineWidth = 3; x.beginPath(); x.arc(0, -280, 12, 0.2, Math.PI - 0.2); x.stroke();
  if (o.mood === 'worry') { x.beginPath(); x.arc(0, -268, 10, Math.PI + 0.3, -0.3); x.stroke(); }
  // hair / hats
  if (st === 'dutch') { ell(0, -318, 72, 12, '#15151a'); x.fillStyle = '#15151a'; rr(-34, -380, 68, 64, 10); x.fill(); x.fillStyle = o.band || '#b8862b'; x.fillRect(-34, -334, 68, 9); if (o.beard) { x.fillStyle = '#5a3a22'; x.beginPath(); x.moveTo(-14, -268); x.lineTo(14, -268); x.lineTo(0, -240); x.fill(); } }
  else if (st === 'indian') { const pc = o.pagdi || '#e34b3b'; ell(0, -322, 48, 30, pc); ell(0, -305, 46, 12, lg(0, -320, 0, -295, [[0, pc], [1, 'rgba(0,0,0,0.25)']])); x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 3; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(0, -318 + k * 8, 44, 20, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); } if (o.mustache) { x.fillStyle = '#2a1a10'; ell(-9, -273, 12, 4, '#2a1a10', 0.2); ell(9, -273, 12, 4, '#2a1a10', -0.2); } }
  else { x.fillStyle = o.hair || '#1f1a17'; x.beginPath(); x.arc(0, -296, 42, Math.PI, 0); x.fill(); if (o.tie) poly([[-6, -230], [6, -230], [10, -150], [0, -138], [-10, -150]], o.tie); }
  x.restore();
}
// ---------- buildings ----------
function canalHouse(hx, base, w, h, col, gable = 'step', o = {}) {
  x.save(); shadow(25, 10, 'rgba(0,0,0,0.25)');
  x.fillStyle = lg(hx, 0, hx + w, 0, [[0, col], [1, shade(col, -18)]]);
  x.beginPath(); x.moveTo(hx, base); x.lineTo(hx, base - h);
  if (gable === 'step') { const st = 4, sw = w / (st * 2 + 1); let cx = hx; for (let k = 0; k < st; k++) { x.lineTo(cx, base - h - k * 34); x.lineTo(cx + sw, base - h - k * 34); x.lineTo(cx + sw, base - h - (k + 1) * 34); cx += sw; } x.lineTo(cx + sw, base - h - st * 34 - 20); x.lineTo(cx + sw, base - h - st * 34); for (let k = st; k > 0; k--) { cx += sw; x.lineTo(cx + sw, base - h - k * 34); x.lineTo(cx + sw, base - h - (k - 1) * 34); x.lineTo(cx + sw + 0.01, base - h - (k - 1) * 34); cx += 0; } x.lineTo(hx + w, base - h); }
  else if (gable === 'bell') { x.lineTo(hx + w * 0.15, base - h); x.quadraticCurveTo(hx + w * 0.15, base - h - 70, hx + w * 0.35, base - h - 90); x.quadraticCurveTo(hx + w * 0.5, base - h - 150, hx + w * 0.65, base - h - 90); x.quadraticCurveTo(hx + w * 0.85, base - h - 70, hx + w * 0.85, base - h); x.lineTo(hx + w, base - h); }
  else { x.lineTo(hx + w / 2, base - h - w * 0.55); x.lineTo(hx + w, base - h); }
  x.lineTo(hx + w, base); x.closePath(); x.fill(); noShadow();
  // windows
  const cols = Math.max(2, Math.round(w / 70)), rows = Math.max(2, Math.round(h / 110)), ww = w / cols * 0.55;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = hx + (c + 0.5) * w / cols - ww / 2, wy = base - h + 30 + r * (h - 80) / rows, wh = (h - 80) / rows * 0.62;
    x.fillStyle = '#f7f2e8'; rr(wx - 5, wy - 5, ww + 10, wh + 10, 6); x.fill();
    x.fillStyle = o.lit && R() < 0.5 ? lg(0, wy, 0, wy + wh, [[0, '#ffe7a0'], [1, '#f2b84a']]) : lg(0, wy, 0, wy + wh, [[0, '#3c5a73'], [1, '#22394c']]); rr(wx, wy, ww, wh, 4); x.fill();
    x.fillStyle = '#f7f2e8'; x.fillRect(wx + ww / 2 - 2, wy, 4, wh); x.fillRect(wx, wy + wh / 2 - 2, ww, 4);
  }
  x.fillStyle = '#3a2416'; rr(hx + w / 2 - 26, base - 90, 52, 90, 26); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(hx, base - 8, w, 8);
  x.restore();
}
function shade(hex, p) { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, v + p)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

// ---------- overlays ----------
function wrapLines(text, maxW) { const out = []; text.split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t.replace(/\*/g, '')).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); }); return out; }
function richLine(line, cx, cy, hi = C.gold2, base = '#ffffff') { // *word* = highlighted
  const parts = line.split(/(\*[^*]+\*)/).filter(Boolean); const ws = parts.map(p => x.measureText(p.replace(/\*/g, '')).width); let X = cx - ws.reduce((a, b) => a + b, 0) / 2;
  x.textAlign = 'left'; parts.forEach((p, i) => { x.fillStyle = p.startsWith('*') ? hi : base; x.fillText(p.replace(/\*/g, ''), X, cy); X += ws[i]; });
}
function caption(text, y = 1390) {
  x.font = F(800, 52); const lines = wrapLines(text, 860), lh = 70, h = lines.length * lh + 50, w = Math.max(...lines.map(l => x.measureText(l.replace(/\*/g, '')).width)) + 80;
  shadow(30, 10, 'rgba(0,0,0,0.45)'); rr(540 - w / 2, y - h / 2, w, h, 28); x.fillStyle = 'rgba(14,18,28,0.88)'; x.fill(); noShadow();
  x.textBaseline = 'middle'; lines.forEach((l, i) => richLine(l, 540, y - h / 2 + 25 + lh / 2 + i * lh));
}
function chip(part, title) {
  x.font = F(900, 34); const a = `PART ${part}/4`, b = title; const wa = x.measureText(a).width + 44; x.font = F(700, 34); const wb = x.measureText(b).width + 44;
  const X = 540 - (wa + wb) / 2, Y = 150; shadow(20, 6, 'rgba(0,0,0,0.35)');
  rr(X, Y, wa + wb, 66, 33); x.fillStyle = 'rgba(14,18,28,0.85)'; x.fill(); noShadow();
  rr(X, Y, wa, 66, 33); x.fillStyle = C.gold; x.fill();
  x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = F(900, 34); x.fillStyle = C.ink; x.fillText(a, X + wa / 2, Y + 35); x.font = F(700, 34); x.fillStyle = '#fff'; x.fillText(b, X + wa + wb / 2, Y + 35);
}
function year(txt, label, X = 80, Y = 360, col = C.gold2) {
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `150px Anton`; shadow(30, 10, 'rgba(0,0,0,0.5)'); x.fillStyle = col; x.fillText(txt, X, Y); noShadow();
  x.font = F(800, 36); const w = x.measureText(label).width + 36; rr(X + 4, Y + 18, w, 56, 12); x.fillStyle = 'rgba(255,255,255,0.92)'; x.fill(); x.fillStyle = C.ink; x.textBaseline = 'middle'; x.fillText(label, X + 22, Y + 48);
}
function footer(t = 'Sirf jaankari · itihaas · Not investment advice') { x.font = F(600, 26); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillText(t, 540, 1555); }
function bigText(lines, y, size = 96) {
  lines.forEach(([t, fg, bg], i) => { x.font = F(900, size); const tw = x.measureText(t).width, k = Math.min(1, 900 / tw), w = tw * k + 70, h = size * 1.32, yy = y + i * (h + 18);
    x.save(); x.translate(540, yy); x.rotate(i % 2 ? 0.015 : -0.015); shadow(30, 12, 'rgba(0,0,0,0.45)'); rr(-w / 2, -h / 2, w, h, 24); x.fillStyle = bg; x.fill(); noShadow();
    x.scale(k, k); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 6); x.restore(); });
}
function card(X, Y, w, h, bg = C.cream) { shadow(40, 16, 'rgba(0,0,0,0.45)'); rr(X, Y, w, h, 30); x.fillStyle = bg; x.fill(); noShadow(); }

// ---------- scenes ----------
const S = [];
// 0 HOOK: storm at night, galleon
S[0] = () => {
  sky([[0, '#0a1424'], [0.5, '#1b2e4a'], [1, '#2a4560']]); stars(60, 500);
  x.fillStyle = rg(760, 380, 10, 420, [[0, 'rgba(170,200,255,0.35)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H);
  cloud(250, 300, 1.3, '#56667e', '#2a3446'); cloud(860, 240, 1.5, '#5e6f88', '#2c3649'); cloud(560, 470, 1.0, '#4a5a72', '#262f40');
  lightning(780, 380, 520, 6);
  sea(1220, 30, [['#24506b', '#163448']]);
  ship(560, 1290, 1.05, -0.06, { night: true });
  sea(1300, 38, [['#1f4a66', '#10283a'], ['#18405a', '#0b1e2c'], ['#123448', '#07141f']]);
  rain(0.28, 420); vignette(0.6);
  chip(1, 'Stock Market kaise bana?');
  bigText([['Duniya ka pehla SHARE', '#ffffff', C.red], ['ek JAHAZ se bana tha! 🚢', C.ink, C.gold2]], 420, 84);
  caption('Duniya ka pehla share... ek *jahaz* ki wajah se bana tha!'); footer();
};
// 1 MAP: Amsterdam -> spice islands
const LANDS = {
  europe: [[-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [5, 53], [8, 54], [10, 57], [5, 58], [6, 62], [15, 69], [25, 71], [30, 70], [30, 60], [40, 55], [40, 45], [30, 45], [28, 41], [22, 40], [20, 42], [13, 45], [16, 40], [18, 40], [12, 44], [8, 44], [3, 43], [-1, 37]],
  britain: [[-5, 50], [1, 51], [0, 53], [-3, 56], [-5, 58], [-6, 55], [-3, 54]],
  africa: [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [20, 32], [32, 31], [35, 28], [43, 12], [51, 12], [40, -5], [40, -15], [35, -25], [20, -35], [18, -30], [12, -17], [9, -1], [9, 4], [-8, 5], [-15, 10]],
  asia: [[30, 45], [40, 45], [40, 55], [60, 55], [90, 55], [120, 55], [140, 50], [140, 40], [122, 30], [120, 22], [108, 20], [106, 10], [100, 13], [100, 3], [98, 8], [94, 16], [90, 22], [85, 20], [80, 15], [78, 8], [72, 20], [67, 25], [57, 25], [56, 27], [50, 30], [48, 30], [56, 17], [52, 13], [43, 12], [35, 28], [35, 35], [30, 37], [27, 40]],
  madagascar: [[44, -25], [50, -15], [49, -12], [44, -17]],
  sumatra: [[95, 5], [98, 4], [106, -6], [103, -5], [96, 2]], java: [[105, -6], [114, -7], [114, -8.5], [106, -7.5]],
  borneo: [[109, 1], [113, 4], [118, 6], [119, 1], [116, -4], [111, -3]], srilanka: [[80, 9.5], [82, 7.5], [81, 6], [79.8, 7]],
};
S[1] = () => {
  sky([[0, '#1a2a40'], [1, '#0d1726']]); vignette(0.4);
  chip(1, 'Stock Market kaise bana?'); year('1600s', 'EUROPE → ASIA', 80, 360);
  const X0 = 70, Y0 = 470, MW = 940, MH = 780; card(X0, Y0, MW, MH, '#f1e2bd');
  x.save(); rr(X0, Y0, MW, MH, 30); x.clip();
  x.fillStyle = rg(X0 + MW / 2, Y0 + MH / 2, 100, 700, [[0, '#f6ead0'], [1, '#d9bf8a']]); x.fillRect(X0, Y0, MW, MH);
  const P = ([lo, la]) => [X0 + 20 + (lo + 25) / 170 * (MW - 40), Y0 + 20 + (68 - la) / 110 * (MH - 40)];
  x.fillStyle = 'rgba(90,120,140,0.18)'; for (let i = 0; i < 9; i++) { x.fillRect(X0, Y0 + i * 90, MW, 1); x.fillRect(X0 + i * 110, Y0, 1, MH); }
  Object.values(LANDS).forEach(p => poly(p.map(P), '#c9a86a', '#7a5a2e', 2.5));
  Object.values(LANDS).forEach(p => { x.save(); x.translate(3, 4); poly(p.map(P), null, 'rgba(120,90,40,0.25)', 6); x.restore(); });
  // route
  const route = [[4.9, 52.4], [-8, 46], [-20, 25], [-22, 5], [-8, -15], [8, -32], [20, -40], [45, -38], [75, -30], [100, -14], [106, -6.5], [118, -6], [128, -3.5]].map(P);
  x.strokeStyle = C.red; x.lineWidth = 7; x.setLineDash([18, 14]); x.lineCap = 'round'; x.beginPath(); route.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]);
  const [ax, ay] = P([4.9, 52.4]), [sx, sy] = P([128, -3.5]);
  circ(ax, ay, 16, C.red); circ(ax, ay, 7, '#fff'); circ(sx, sy, 16, C.green); circ(sx, sy, 7, '#fff');
  x.font = F(900, 30); x.textAlign = 'left'; x.fillStyle = C.ink; x.fillText('AMSTERDAM', ax + 24, ay - 18);
  x.textAlign = 'right'; x.fillText('MASALON KE DWEEP', sx + 10, sy + 52); x.font = F(700, 24); x.fillText('(aaj ka Indonesia)', sx + 10, sy + 84);
  const [mx, my] = route[6]; ship(mx, my + 10, 0.11, -0.2);
  // compass
  x.save(); x.translate(X0 + 110, Y0 + MH - 120); x.fillStyle = '#7a5a2e'; for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); poly([[0, -60], [12, 0], [0, 12], [-12, 0]], k % 2 ? '#a07a42' : '#5a3e1e'); } x.font = F(900, 26); x.textAlign = 'center'; x.fillStyle = '#5a3e1e'; x.fillText('N', 0, -70); x.restore();
  // spices
  x.font = '54px "Noto Color Emoji"'; x.textAlign = 'center'; x.fillText('🌶️', sx - 90, sy - 90); x.fillText('🧄', sx - 20, sy - 120);
  x.restore();
  caption('Europe ke jahaz *masale* lene Asia jaate the — *lamba safar, bada khatra*.'); footer();
};
// 2 SINKING: coins fall in the sea
S[2] = () => {
  sky([[0, '#16233a'], [0.6, '#2c4561'], [1, '#3c5c78']]);
  cloud(300, 250, 1.4, '#5a6880', '#2c3446'); cloud(850, 330, 1.2, '#606f88', '#30394c');
  lightning(300, 330, 420, 5);
  sea(1140, 45, [['#2a5a78', '#183a50']]);
  ship(600, 1180, 0.95, 0.42, { night: true });
  sea(1230, 50, [['#21506c', '#112c3e'], ['#1a4560', '#0b2030']]);
  for (let i = 0; i < 26; i++) coin(rnd(160, 920), rnd(1040, 1700), rnd(22, 38), rnd(0.25, 0.9), rnd(-0.6, 0.6));
  x.globalAlpha = 0.5; for (let i = 0; i < 60; i++) circ(rnd(150, 950), rnd(1300, 1800), rnd(3, 10), '#cfe8ff'); x.globalAlpha = 1;
  rain(0.25, 380); vignette(0.6);
  chip(1, 'Stock Market kaise bana?');
  bigText([['Jahaz dooba = PAISA dooba 😱', '#ffffff', C.red]], 470, 74);
  caption('Ek jahaz dooba, to usme laga *saara paisa* bhi doob gaya.'); footer();
};
// 3 POOLING: people pour coins into a chest (Amsterdam street)
function amsterdam(base, lit = false) {
  const cols = ['#8e3b2c', '#c9a27a', '#5a4a46', '#a5562f', '#d8c3a0', '#704234', '#9a7d62'];
  let hx = -30; const ws = [170, 150, 190, 160, 180, 150, 170];
  ws.forEach((w, i) => { const h = 430 + (i * 53 % 4) * 60; canalHouse(hx, base, w, h, cols[i], ['step', 'bell', 'gable'][i % 3], { lit }); hx += w + 4; });
  // canal
  x.fillStyle = lg(0, base, 0, base + 140, [[0, '#3f6f86'], [1, '#24485c']]); x.fillRect(0, base, W, 140);
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = rnd(0, W), b = base + rnd(20, 130); x.beginPath(); x.moveTo(a, b); x.lineTo(a + rnd(40, 120), b); x.stroke(); }
  x.fillStyle = '#6b6258'; x.fillRect(0, base + 140, W, 24);                                    // quay edge
  x.fillStyle = lg(0, base + 164, 0, H, [[0, '#a89580'], [1, '#6f5f50']]); x.fillRect(0, base + 164, W, H + 600);
  x.strokeStyle = 'rgba(60,45,35,0.25)'; x.lineWidth = 2; for (let yy = base + 190; yy < H; yy += 44) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); for (let xx = (yy / 44 % 2) * 40; xx < W; xx += 80) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 44); x.stroke(); } }
}
function chest(cx, cy, s, o = {}) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  shadow(30, 14, 'rgba(0,0,0,0.4)'); x.fillStyle = lg(0, -160, 0, 0, [[0, '#7a4a26'], [1, '#4a2a14']]); rr(-170, -170, 340, 170, 18); x.fill(); noShadow();
  x.fillStyle = '#2b2b30';[-120, 120].forEach(a => x.fillRect(a - 14, -170, 28, 170)); x.fillRect(-170, -100, 340, 16);
  // lid open
  x.fillStyle = lg(0, -330, 0, -170, [[0, '#8a5a30'], [1, '#5a3418']]); x.beginPath(); x.moveTo(-170, -170); x.lineTo(-150, -330); x.quadraticCurveTo(0, -380, 150, -330); x.lineTo(170, -170); x.closePath(); x.fill();
  // gold heap
  for (let i = 0; i < 40; i++) coin(rnd(-140, 140), -175 - rnd(0, 50) * (1 - Math.abs(rnd(-1, 1)) * 0.3), 22, 0.4, rnd(-0.4, 0.4));
  x.fillStyle = 'rgba(255,220,120,0.25)'; x.fillStyle = rg(0, -200, 10, 220, [[0, 'rgba(255,225,130,0.55)'], [1, 'rgba(255,225,130,0)']]); x.fillRect(-260, -420, 520, 420);
  if (o.voc) { x.font = '900 64px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.gold2; x.fillText('V O C', 0, -52); }
  x.restore();
}
S[3] = () => {
  sky([[0, '#8cc6e8'], [0.5, '#cfe6f1'], [1, '#f3e7cf']]);
  cloud(200, 200, 0.7, '#ffffff', '#e3eef5'); cloud(820, 280, 0.8, '#ffffff', '#e3eef5');
  x.save(); x.translate(0, -300);
  amsterdam(980);
  chest(540, 1500, 1.15);
  const ppl = [[170, 1640, '#2c3e50', 'pour'], [330, 1720, '#6b2d2d', 'fwd'], [760, 1720, '#2f4f3a', 'fwd'], [910, 1640, '#3b3355', 'pour'], [250, 1450, '#4a3a2a', 'fwd'], [840, 1450, '#283b5c', 'fwd']];
  ppl.forEach(([a, b, c, p], i) => person(a, b, 1.0, { style: 'dutch', coat: c, poseR: p, poseL: 'idle', flip: a > 540, coinHand: true, beard: i % 2 }));
  for (let i = 0; i < 8; i++) coin(rnd(380, 700), rnd(1230, 1330), 20, rnd(0.3, 0.9), rnd(-1, 1));
  x.restore();
  vignette(0.35);
  chip(1, 'Stock Market kaise bana?');
  bigText([['IDEA 💡 sab milkar paisa lagao', C.ink, C.gold2]], 330, 66);
  caption('To idea aaya: *sab log thoda-thoda* paisa milao — risk bhi baant lo.'); footer();
};
// 4 VOC 1602
S[4] = () => {
  sky([[0, '#f4a66a'], [0.45, '#f7cf94'], [1, '#f6e6c8']]);
  x.fillStyle = rg(540, 820, 20, 500, [[0, 'rgba(255,240,200,0.9)'], [1, 'rgba(255,240,200,0)']]); x.fillRect(0, 0, W, H);
  x.save(); x.translate(0, -260);
  amsterdam(1020, true);
  // hanging sign
  x.fillStyle = '#2a1a10'; x.fillRect(150, 640, 300, 10); x.fillRect(440, 600, 10, 120);
  x.strokeStyle = '#2a1a10'; x.lineWidth = 4; x.beginPath(); x.moveTo(190, 650); x.lineTo(190, 690); x.moveTo(410, 650); x.lineTo(410, 690); x.stroke();
  shadow(20, 8); rr(160, 690, 280, 120, 14); x.fillStyle = C.navy; x.fill(); noShadow(); x.strokeStyle = C.gold; x.lineWidth = 5; rr(170, 700, 260, 100, 10); x.stroke();
  x.font = '900 70px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.gold2; x.fillText('VOC', 300, 752);
  chest(560, 1560, 1.05, { voc: true });
  person(230, 1700, 1.05, { style: 'dutch', coat: '#2c3e50', poseR: 'fwd', paper: true, beard: 1 });
  person(880, 1700, 1.05, { style: 'dutch', coat: '#5a2a3a', poseR: 'up', flip: true, paper: true });
  x.restore();
  vignette(0.35);
  chip(1, 'Stock Market kaise bana?'); year('1602', 'AMSTERDAM · VOC');
  caption('1602 mein bani *Dutch East India Company* — chhota naam *VOC*.'); footer();
};
// 5 SHARE certificate + pie
S[5] = () => {
  x.fillStyle = lg(0, 0, W, H, [[0, '#5a3a22'], [1, '#2e1c10']]); x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 3; for (let yy = 0; yy < H; yy += 9) { x.beginPath(); x.moveTo(0, yy + Math.sin(yy * 0.05) * 4); x.lineTo(W, yy + Math.sin(yy * 0.05 + 2) * 4); x.globalAlpha = R() * 0.5; x.stroke(); } x.globalAlpha = 1;
  x.fillStyle = rg(540, 1000, 50, 800, [[0, 'rgba(255,210,140,0.35)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H);
  // certificate
  x.save(); x.translate(500, 1110); x.scale(0.86, 0.86); x.rotate(-0.06); shadow(50, 24, 'rgba(0,0,0,0.6)');
  x.fillStyle = lg(-330, -420, 330, 420, [[0, '#fbf0d2'], [1, '#e8d2a0']]); rr(-330, -420, 660, 840, 10); x.fill(); noShadow();
  x.strokeStyle = '#8a6a3a'; x.lineWidth = 4; rr(-300, -390, 600, 780, 6); x.stroke(); x.lineWidth = 1.5; rr(-290, -380, 580, 760, 4); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a2512'; x.font = '700 66px Kalam'; x.fillText('SHARE', 0, -300);
  x.font = '700 34px Kalam'; x.fillText('Dutch East India Company · 1602', 0, -235);
  x.strokeStyle = 'rgba(58,37,18,0.55)'; x.lineWidth = 3; for (let k = 0; k < 9; k++) { x.beginPath(); const y0 = -160 + k * 46; x.moveTo(-240, y0); for (let xx = -240; xx < 240; xx += 20) x.lineTo(xx, y0 + Math.sin(xx * 0.3 + k) * 4); x.stroke(); }
  circ(170, 300, 62, rg(160, 285, 5, 70, [[0, '#e0473b'], [1, '#8f1d16']])); x.font = '900 40px Georgia'; x.fillStyle = '#f6c3b5'; x.fillText('VOC', 170, 302);
  x.strokeStyle = '#3a2512'; x.lineWidth = 3; x.beginPath(); x.moveTo(-250, 300); x.bezierCurveTo(-200, 250, -160, 340, -110, 290); x.bezierCurveTo(-80, 260, -60, 320, -20, 300); x.stroke();
  x.restore();
  // quill + coins
  x.save(); x.translate(900, 1450); x.rotate(-0.8); x.fillStyle = '#f3efe6'; x.beginPath(); x.moveTo(0, -260); x.quadraticCurveTo(50, -120, 8, 60); x.lineTo(-8, 60); x.quadraticCurveTo(-50, -120, 0, -260); x.fill(); x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -250); x.lineTo(0, 90); x.stroke(); x.restore();
  circ(150, 1560, 60, '#15151a'); ell(150, 1530, 60, 18, '#2a2a30');
  coin(860, 1640, 40, 0.4); coin(930, 1610, 36, 0.4, 0.3);
  // pie insert
  card(620, 250, 400, 440, 'rgba(255,255,255,0.96)');
  const cx = 820, cy = 450, r = 135, n = 10;
  for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, i === 0 ? r + 18 : r, -Math.PI / 2 + i * 2 * Math.PI / n, -Math.PI / 2 + (i + 1) * 2 * Math.PI / n); x.closePath(); x.fillStyle = i === 0 ? C.gold : (i % 2 ? '#1f3f6b' : '#2a5590'); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); }
  x.font = F(900, 34); x.fillStyle = C.ink; x.textAlign = 'center'; x.fillText('1 SHARE =', cx, 632); x.font = F(700, 28); x.fillText('company ka chhota hissa', cx, 666);
  chip(1, 'Stock Market kaise bana?'); year('SHARE', 'KAAGAZ KA HAQ', 70, 360);
  caption('Jisne paisa diya, use mila ek kaagaz — *SHARE*. Munafa hua to *hissa* mila.'); footer();
};
// 6 EXCHANGE courtyard
S[6] = () => {
  sky([[0, '#9fd0ee'], [1, '#eaf2f2']]);
  // arcade back wall
  x.fillStyle = lg(0, 420, 0, 1100, [[0, '#e9dcc3'], [1, '#cdbb98']]); x.fillRect(0, 520, W, 600);
  x.fillStyle = '#b89e76'; x.fillRect(0, 500, W, 40);
  // tower
  x.fillStyle = '#d9c7a4'; x.fillRect(470, 220, 140, 300); poly([[460, 230], [540, 80], [620, 230]], '#3d5a6a'); circ(540, 320, 46, '#fdf8ec'); x.strokeStyle = '#3a2a1a'; x.lineWidth = 4; x.beginPath(); x.moveTo(540, 320); x.lineTo(540, 290); x.moveTo(540, 320); x.lineTo(565, 330); x.stroke();
  for (let k = 0; k < 7; k++) { const ax = 30 + k * 150; x.fillStyle = '#5f6f74'; x.beginPath(); x.moveTo(ax, 1100); x.lineTo(ax, 720); x.arc(ax + 60, 720, 60, Math.PI, 0); x.lineTo(ax + 120, 1100); x.fill(); x.fillStyle = lg(0, 660, 0, 1100, [[0, '#2f3b40'], [1, '#55646a']]); x.beginPath(); x.moveTo(ax + 10, 1100); x.lineTo(ax + 10, 720); x.arc(ax + 60, 720, 50, Math.PI, 0); x.lineTo(ax + 110, 1100); x.fill(); x.fillStyle = '#efe4cc'; x.fillRect(ax + 120, 640, 30, 460); }
  // floor
  x.fillStyle = lg(0, 1100, 0, H, [[0, '#cbb894'], [1, '#8f7a5a']]); x.fillRect(0, 1100, W, H);
  for (let r = 0; r < 12; r++) for (let c = -6; c < 16; c++) { const y0 = 1100 + r * r * 7 + r * 20, y1 = 1100 + (r + 1) * (r + 1) * 7 + (r + 1) * 20; if ((r + c) % 2) { x.fillStyle = 'rgba(80,60,40,0.18)'; const k0 = 1 + r * 0.25, k1 = 1 + (r + 1) * 0.25; poly([[540 + (c * 90 - 540) * k0, y0], [540 + ((c + 1) * 90 - 540) * k0, y0], [540 + ((c + 1) * 90 - 540) * k1, y1], [540 + (c * 90 - 540) * k1, y1]], 'rgba(80,60,40,0.16)'); } }
  // traders (back to front)
  const cs = ['#2c3e50', '#5a2a3a', '#2f4f3a', '#3b3355', '#6b4a2a', '#283b5c', '#4b2b2b'];
  [[120, 1230, 0.6], [270, 1210, 0.6], [420, 1240, 0.6], [640, 1220, 0.6], [800, 1235, 0.6], [960, 1215, 0.6], [200, 1430, 0.8], [400, 1400, 0.8], [680, 1420, 0.8], [880, 1440, 0.8], [300, 1720, 1.05], [790, 1730, 1.05]].forEach(([a, b, s], i) =>
    person(a, b, s, { style: 'dutch', coat: cs[i % cs.length], poseR: i % 3 ? 'fwd' : 'up', poseL: i % 4 ? 'idle' : 'fwd', flip: i % 2 === 1, paper: true, beard: i % 2 }));
  // floating paper slips with up/down arrows
  [[300, 1000, '▲', C.green], [560, 950, '▼', C.red], [820, 1010, '▲', C.green]].forEach(([a, b, t, c]) => { x.save(); x.translate(a, b); x.rotate(rnd(-0.2, 0.2)); shadow(14, 6, 'rgba(0,0,0,0.3)'); x.fillStyle = '#fffaf0'; rr(-46, -34, 92, 68, 8); x.fill(); noShadow(); x.font = F(900, 40); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(t, 0, 2); x.restore(); });
  vignette(0.35);
  chip(1, 'Stock Market kaise bana?'); year('BEURS', 'AMSTERDAM · 1600s', 70, 380, '#ffffff');
  caption('Ye kaagaz khareedne-bechne ki jagah bani — duniya ka pehla *STOCK EXCHANGE*.'); footer();
};
// 7 TIMELINE road
function medal(cx, cy, r, yr, label, icon, col) {
  shadow(30, 12, 'rgba(0,0,0,0.45)'); circ(cx, cy, r + 12, C.gold); noShadow(); circ(cx, cy, r, rg(cx - r * 0.3, cy - r * 0.3, 5, r * 1.2, [[0, shade(col, 30)], [1, col]]));
  x.font = `${r * 0.9}px "Noto Color Emoji"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(icon, cx, cy + 4);
  x.font = `86px Anton`; x.fillStyle = '#fff'; shadow(16, 6, 'rgba(0,0,0,0.5)'); const tx = cx < 540 ? cx + r + 40 : cx - r - 40; x.textAlign = cx < 540 ? 'left' : 'right'; x.fillText(yr, tx, cy - 22); noShadow();
  x.font = F(800, 34); x.fillStyle = C.gold2; x.fillText(label, tx, cy + 44);
}
S[7] = () => {
  sky([[0, '#0b1730'], [0.6, '#1a2f52'], [1, '#2b2340']]); stars(120, 1900);
  // winding road
  const pts = [[540, 1950], [300, 1440], [760, 1180], [300, 920], [760, 660], [540, 470]];
  x.lineCap = 'round'; x.lineJoin = 'round';
  [[150, '#1b1b22'], [130, '#3a3d48'], [6, '#f2d36b']].forEach(([lw, c], k) => { x.strokeStyle = c; x.lineWidth = lw; if (k === 2) x.setLineDash([30, 26]); x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; x.quadraticCurveTo(...pts[i], ...m); } x.lineTo(...pts[pts.length - 1]); x.stroke(); x.setLineDash([]); });
  medal(300, 1440, 95, '1602', 'Amsterdam · pehla share', '🚢', '#2a5590');
  medal(760, 1180, 95, '1850s', 'Mumbai · bargad ka ped', '🌳', '#2f7a4a');
  medal(300, 920, 95, '1990s', 'Shor se screen tak', '🖥️', '#7a3a8a');
  medal(760, 660, 95, 'AAJ', 'Share aapke phone mein', '📱', '#b5452f');
  chip(1, 'Stock Market kaise bana?');
  bigText([['400+ SAAL ka safar 🛣️', C.ink, C.gold2], ['...aage kya hua? 👇', '#ffffff', C.red]], 300, 64);
  footer();
};
// 8 PART 2 teaser: banyan tree brokers, Mumbai
S[8] = () => {
  sky([[0, '#f6b26b'], [0.5, '#f9d79a'], [1, '#f3e3c3']]);
  x.fillStyle = rg(820, 560, 20, 260, [[0, 'rgba(255,250,220,1)'], [0.3, 'rgba(255,230,160,0.8)'], [1, 'rgba(255,230,160,0)']]); x.fillRect(0, 0, W, H);
  // colonial building silhouette
  x.fillStyle = 'rgba(150,110,80,0.55)'; x.fillRect(560, 820, 520, 330); poly([[540, 830], [820, 700], [1100, 830]], 'rgba(150,110,80,0.55)'); for (let k = 0; k < 6; k++) x.fillStyle = 'rgba(240,215,180,0.8)', x.fillRect(600 + k * 80, 880, 26, 250);
  // ground
  x.fillStyle = lg(0, 1100, 0, H, [[0, '#d8b27a'], [1, '#a77a48']]); x.fillRect(0, 1100, W, H);
  // tree trunk + roots
  x.fillStyle = lg(300, 0, 560, 0, [[0, '#5a3a22'], [0.5, '#7c5434'], [1, '#4a2e1a']]); x.beginPath(); x.moveTo(300, 1250); x.bezierCurveTo(360, 1000, 330, 800, 380, 640); x.lineTo(500, 640); x.bezierCurveTo(520, 820, 500, 1000, 580, 1250); x.closePath(); x.fill();
  x.strokeStyle = '#6a4428'; for (let i = 0; i < 22; i++) { const rx = rnd(40, 1000), top = rnd(560, 700); x.lineWidth = rnd(3, 9); x.beginPath(); x.moveTo(rx, top); x.bezierCurveTo(rx + rnd(-20, 20), top + 200, rx + rnd(-30, 30), top + 400, rx + rnd(-10, 10), rnd(900, 1240)); x.stroke(); }
  // canopy
  const greens = ['#2f6b34', '#3c7f3e', '#4f9446', '#5fa452', '#285c2e'];
  for (let i = 0; i < 70; i++) { const a = rnd(-80, 1160), b = rnd(260, 700) - Math.max(0, 300 - Math.abs(a - 440)) * 0.35, r = rnd(70, 140); x.fillStyle = rg(a - r * 0.3, b - r * 0.4, 5, r, [[0, greens[(i + 2) % 5]], [1, greens[i % 5]]]); x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,0.18)'; ell(440, 1300, 520, 70, 'rgba(0,0,0,0.18)');
  // mat + ledgers
  x.save(); x.translate(540, 1560); x.fillStyle = '#b8402f'; poly([[-360, -40], [360, -40], [420, 90], [-420, 90]], '#b8402f'); for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#e9b44c' : '#2c4f7c'; poly([[-360 + k * 0 - 3, -40 + k * 22], [360, -40 + k * 22], [363 + 10, -40 + k * 22 + 8], [-370, -40 + k * 22 + 8]], x.fillStyle); } x.restore();
  const pg = ['#e34b3b', '#f2a62b', '#2b6cb0', '#e34b3b', '#7b3fa0', '#f2a62b', '#1f8a6a'];
  [[150, 1500, 0.95, 'up'], [330, 1470, 0.9, 'fwd'], [520, 1440, 0.85, 'fwd'], [700, 1470, 0.9, 'up'], [890, 1500, 0.95, 'fwd'], [250, 1780, 1.15, 'fwd'], [820, 1790, 1.15, 'up']].forEach(([a, b, s, p], i) =>
    person(a, b, s, { style: 'indian', skin: '#c98b5e', pagdi: pg[i], poseR: p, poseL: i % 3 ? 'idle' : 'fwd', flip: a > 540, paper: true, mustache: i % 2 === 0 }));
  vignette(0.3);
  chip(2, 'Bargad ke ped se Dalal Street');
  year('1850s', 'MUMBAI', 70, 400, '#ffffff');
  caption('*PART 2*: Mumbai ka *bargad ka ped* — jahan brokers share bechte the.'); footer();
};
// 9 PART 3 teaser: trading ring -> screens
S[9] = () => {
  x.fillStyle = lg(0, 0, 0, H, [[0, '#1a1f2e'], [1, '#2c2a30']]); x.fillRect(0, 0, W, H);
  // display boards
  for (let k = 0; k < 3; k++) { const bx = 60 + k * 330, by = 500; shadow(20, 8, 'rgba(0,0,0,0.5)'); rr(bx, by, 300, 340, 14); x.fillStyle = '#0b0f0c'; x.fill(); noShadow();
    x.font = '600 30px "JetBrains Mono"'; x.textAlign = 'left'; x.textBaseline = 'middle'; for (let r = 0; r < 8; r++) { x.fillStyle = R() < 0.5 ? '#3cff7a' : '#ff5a4a'; x.shadowColor = x.fillStyle; x.shadowBlur = 8; x.fillText(['■■■■ ▲', '■■■ ▼', '■■■■■ ▲', '■■ ▲', '■■■■ ▼'][Math.floor(R() * 5)], bx + 24, by + 40 + r * 38); } noShadow(); }
  // ring rail
  x.fillStyle = lg(0, 1050, 0, H, [[0, '#4a3a2e'], [1, '#2e241c']]); x.fillRect(0, 1000, W, H);
  ell(540, 1300, 470, 170, '#5d4a3a'); ell(540, 1300, 430, 140, '#7a6450');
  // crowd: back row heads + raised arms
  const shirts = ['#f5f5f5', '#9ec5e8', '#f3d9a4', '#d9a3a3', '#c7e0b4', '#ffffff'];
  for (let i = 0; i < 10; i++) person(110 + i * 96, 1130, 0.55, { style: 'modern', coat: shirts[i % 6], skin: '#c98b5e', poseR: 'up', poseL: i % 2 ? 'up' : 'idle', paper: true, flip: i % 2 });
  for (let i = 0; i < 8; i++) person(140 + i * 115, 1330, 0.72, { style: 'modern', coat: shirts[(i + 3) % 6], skin: '#b97a50', poseR: i % 3 ? 'up' : 'fwd', poseL: i % 2 ? 'up' : 'idle', paper: true, flip: i % 2 === 0, mood: i % 4 ? '' : 'worry' });
  x.strokeStyle = C.gold; x.lineWidth = 14; x.beginPath(); x.ellipse(540, 1350, 480, 190, 0, 0.05, Math.PI - 0.05); x.stroke();
  for (let i = 0; i < 5; i++) person(130 + i * 205, 1660, 1.0, { style: 'modern', coat: shirts[(i + 1) % 6], skin: '#c98b5e', poseR: 'up', poseL: i % 2 ? 'fwd' : 'idle', paper: true, flip: i > 2, tie: i % 2 ? '#8a1f2a' : null });
  // flying slips
  for (let i = 0; i < 40; i++) { x.save(); x.translate(rnd(40, 1040), rnd(760, 1800)); x.rotate(rnd(0, 6)); x.fillStyle = ['#fffaf0', '#fdf1a6', '#cfe8ff'][i % 3]; x.fillRect(-16, -11, 32, 22); x.restore(); }
  // spotlight
  x.fillStyle = rg(540, 1250, 50, 700, [[0, 'rgba(255,230,170,0.25)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H);
  vignette(0.5);
  chip(3, 'Shor se Screen tak');
  bigText([['Chillao aur becho! 📢', '#ffffff', '#7a3a8a']], 930, 64);
  year('1990s', 'TRADING RING', 70, 400, '#ffffff');
  caption('*PART 3*: Trading ring ka shor — aur phir *computer screen* ka zamana.'); footer();
};
// 10 PART 4 teaser: paper -> demat -> phone
S[10] = () => {
  sky([[0, '#0e1b33'], [0.55, '#23365e'], [1, '#3a2f5a']]);
  x.fillStyle = rg(540, 1000, 50, 800, [[0, 'rgba(90,160,255,0.35)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H);
  // flying old papers turning to pixels (left side)
  for (let i = 0; i < 14; i++) { const a = rnd(40, 320), b = rnd(520, 1300); x.save(); x.translate(a, b); x.rotate(rnd(-0.5, 0.5)); x.globalAlpha = 0.9; x.fillStyle = '#f1e2bd'; x.fillRect(-40, -52, 80, 104); x.fillStyle = 'rgba(60,40,20,0.4)'; for (let k = 0; k < 5; k++) x.fillRect(-28, -36 + k * 16, 56, 3); x.restore(); }
  for (let i = 0; i < 90; i++) { x.globalAlpha = rnd(0.4, 1); x.fillStyle = ['#6fb8ff', '#9cf0d0', '#ffffff'][i % 3]; const s = rnd(6, 16); x.fillRect(rnd(300, 470), rnd(560, 1300), s, s); } x.globalAlpha = 1;
  // hand + phone
  x.save(); x.translate(650, 1000); x.scale(0.92, 0.92); x.rotate(0.06);
  shadow(60, 30, 'rgba(0,0,0,0.6)'); rr(-230, -470, 460, 940, 60); x.fillStyle = '#111318'; x.fill(); noShadow();
  rr(-210, -450, 420, 900, 46); x.fillStyle = '#f7f9fc'; x.fill();
  x.fillStyle = '#111318'; rr(-50, -440, 100, 26, 13); x.fill();
  x.fillStyle = C.navy; x.font = F(900, 36); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('Portfolio', -180, -370);
  x.font = F(600, 24); x.fillStyle = '#8b9099'; x.fillText('Demo screen · udaharan', -180, -330);
  // chart
  rr(-185, -300, 370, 330, 20); x.fillStyle = '#eef3fa'; x.fill();
  let v = 0; for (let i = 0; i < 16; i++) { const o = v, c = v + rnd(-28, 34); v = c; const cx = -165 + i * 22, top = Math.min(o, c), bot = Math.max(o, c); const col = c >= o ? C.green : C.red; x.fillStyle = col; x.fillRect(cx + 7, -100 - bot - 14, 2, bot - top + 28); x.fillRect(cx, -100 - bot, 16, Math.max(6, bot - top)); }
  // rows
  for (let r = 0; r < 4; r++) { const yy = 70 + r * 88; rr(-185, yy, 370, 72, 16); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#e3e8ef'; x.lineWidth = 2; x.stroke(); circ(-145, yy + 36, 22, ['#f2b632', '#2f6fdb', '#22a565', '#e2483d'][r]); x.fillStyle = '#c9d0db'; rr(-105, yy + 20, 150, 14, 7); x.fill(); rr(-105, yy + 44, 90, 10, 5); x.fill(); x.fillStyle = r % 2 ? C.red : C.green; rr(90, yy + 24, 70, 24, 12); x.fill(); }
  x.restore();
  // hand
  x.save(); x.translate(650, 1400); x.fillStyle = '#d99a6c'; x.beginPath(); x.ellipse(0, 120, 300, 200, 0, Math.PI, 0); x.fill(); [-180, -90, 0, 90].forEach((fx, i) => { x.beginPath(); x.ellipse(fx - 140 + (i === 0 ? 0 : 0), -40 + i * 6, 34, 60, -0.3, 0, 7); x.fill(); }); x.fillRect(-260, 120, 520, 400); x.restore();
  // labels
  [['📜 Kaagaz', 120, 470], ['💾 Demat', 360, 470]].forEach(([t, a, b]) => { x.font = F(800, 34); const w = x.measureText(t).width + 40; rr(a - 20, b - 30, w, 60, 30); x.fillStyle = 'rgba(255,255,255,0.92)'; x.fill(); x.fillStyle = C.ink; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(t, a, b + 2); });
  vignette(0.4);
  chip(4, 'Kaagaz se App tak');
  year('AAJ', 'SHARE PHONE MEIN', 70, 380, '#ffffff');
  caption('*PART 4*: Kaagaz ka share — *aapke phone* tak kaise pahuncha?', 1480); footer('Demo screen · koi stock salah nahi');
};
// 11 END card
S[11] = async () => {
  x.fillStyle = lg(0, 0, 0, H, [[0, '#0b2545'], [1, '#16325c']]); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) coin(rnd(0, W), rnd(0, H), rnd(10, 26), rnd(0.3, 0.9), rnd(-1, 1));
  x.fillStyle = 'rgba(11,37,69,0.75)'; x.fillRect(0, 0, W, H);
  const logo = new Image(); logo.src = '/brand/logo-transparent.png'; await new Promise(r => logo.onload = r);
  card(190, 430, 700, 700, '#fbfaf7'); x.drawImage(logo, 230, 470, 620, 620);
  bigText([['Part 2 chahiye? 🌳 comment karo', C.ink, C.gold2], ['Follow karo 🔔 4-part series', '#ffffff', C.red]], 1290, 58);
  x.font = F(600, 28); x.fillStyle = 'rgba(255,255,255,0.8)'; x.textAlign = 'center'; x.fillText('Sirf jaankari · Not investment advice · Sources caption mein', 540, 1560);
};

(async () => {
  await document.fonts.load('150px Anton'); await document.fonts.load('700 40px Kalam');
  await Promise.all(['900', '800', '700', '600'].map(w => document.fonts.load(`${w} 40px Inter`)));
  await document.fonts.load('40px "Noto Color Emoji"', '🚢🌳📱'); await document.fonts.load('600 30px "JetBrains Mono"');
  const f = Number(new URLSearchParams(location.search).get('f') || 0); seed = 11 + f * 101;
  await S[f](); grain(0.05);
  window.DONE = true;
})();
