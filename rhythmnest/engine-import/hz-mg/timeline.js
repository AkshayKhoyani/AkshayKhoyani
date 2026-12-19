// ===== Timeline for the Hormuz documentary =====
const OFF = { S01: 0, S02: 39.213, S03: 49.213, S04: 108.546, S05: 168.422, S06: 207.87, S07: 266.237, S08: 302.404, S09: 353.57, S10: 395.904, S11: 424.824, S12: 468.268, S13: 506.001, S14: 529.568 };
const DUR = { S01: 39.213, S02: 10, S03: 59.333, S04: 59.876, S05: 39.448, S06: 58.367, S07: 36.167, S08: 51.167, S09: 42.333, S10: 28.92, S11: 43.444, S12: 37.733, S13: 23.567, S14: 14.971 };
const TOTAL = 544.5387;

// places
const STR = [56.42, 26.56], BANDAR = [56.27, 27.18], MUSANDAM = [56.3, 26.2];
const MUMBAI = [72.85, 19.0], THANE = [72.98, 19.22], MUNDRA = [69.72, 22.8], VIZAG = [83.25, 17.65], MANGALURU = [74.83, 12.9], PADUR = [74.75, 13.2];
const KUWAIT = [48.1, 29.3], BASRA = [48.75, 29.9], RASTANURA = [50.2, 26.7], RASLAFFAN = [51.65, 25.95], UAEPT = [54.2, 24.6];
const ABQAIQ = [49.68, 25.94], YANBU = [38.06, 24.09], HABSHAN = [53.65, 23.83], FUJAIRAH = [56.36, 25.12];
const LANE = [[58.2, 25.2], [57.3, 25.75], [56.95, 26.17], [56.62, 26.47], [56.3, 26.6], [55.9, 26.55], [55.3, 26.3], [54.2, 26.2]];
const laneOff = d => LANE.map(([a, b]) => [a + d * .3, b + d]);
const LANE_IN = laneOff(.05).slice().reverse(), LANE_OUT = laneOff(-.05);
const ROUTE_IN = [[56.3, 26.55], [56.9, 26.2], [57.5, 25.4], [59, 24.2], [62.5, 23.0], [66.5, 21.4], [70.2, 19.6], [72.6, 19.0]];
const ESCORT = [[56.6, 26.35], [57.3, 25.6], [58.8, 24.6], [62.5, 23.6], [66.5, 23.0], [69.2, 22.75], [69.65, 22.78]];
const K = (...ks) => ks.map(([v, lo, la, z]) => [A(v), lo, la, z]);
const IMGS = ["S01_01", "S01_02", "S01_03", "S01_04", "S03_01", "S03_02", "S03_03", "S03_04", "S03_05", "S04_01", "S04_02", "S04_03", "S04_04", "S04_05", "S05_01", "S05_02", "S05_03", "S05_04", "S06_01", "S06_02", "S06_03", "S06_04", "S06_05", "S06_06", "S07_01", "S07_02", "S07_03", "S07_04", "S08_01", "S08_02", "S08_03", "S08_04", "S08_05", "S08_06", "S09_01", "S09_02", "S09_03", "S09_04", "S10_01", "S10_02", "S10_03", "S11_01", "S11_02", "S11_03", "S11_04", "S12_01", "S12_02", "S12_03", "S12_04", "S13_01", "S13_02", "S13_03", "S14_01"];

// ---------- gfx helpers ----------
const BLUR = {};
function blurred(n) {
  if (BLUR[n]) return BLUR[n]; const im = IMG[n]; const c = document.createElement('canvas'); c.width = 960; c.height = 540;
  const x = c.getContext('2d'); x.filter = 'blur(10px) brightness(.55)'; x.drawImage(im, -40, -24, 1040, 588); BLUR[n] = c; return c;
}
function imgBg(n, t, s, e, o = {}) {
  const p = clamp((t - s) / (e - s)); const z = lerp(1.05, 1.2, p);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z);
  if (o.sharp) { const im = IMG[n]; const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
  else ctx.drawImage(blurred(n), -W / 2, -H / 2, W, H);
  ctx.restore();
  ctx.fillStyle = `rgba(0,0,0,${o.dark ?? .35})`; ctx.fillRect(0, 0, W, H);
}
function techBg(t, tint = '#0b2236') {
  const g = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * .7); g.addColorStop(0, tint); g.addColorStop(1, '#010409');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.strokeStyle = 'rgba(90,190,255,.06)'; ctx.lineWidth = 1; const o = (t * 20) % 80; ctx.beginPath();
  for (let x = -80 + o; x < W; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = -80 + o; y < H; y += 80) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); ctx.restore();
  fxLayer(['dust'], t, 0, 1, 3);
}
function tankerSide(x, y, s, col = '#cfd8e3') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(-100, -10); ctx.lineTo(100, -10); ctx.lineTo(88, 20); ctx.lineTo(-92, 20); ctx.closePath(); ctx.fill();
  ctx.fillRect(-90, -30, 26, 20); ctx.fillRect(-84, -44, 8, 14);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 5; i++) ctx.fillRect(-55 + i * 28, -16, 20, 6);
  ctx.restore();
}
function fireOn(x, y, t, s, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (.75 + .25 * noise1(t * 10 + x));
  ctx.drawImage(SP_GLOW, x - 120 * s, y - 150 * s, 240 * s, 220 * s);
  for (let i = 0; i < 10; i++) { const d = ((t * 1.2 + i / 10) % 1); ctx.globalAlpha = a * (1 - d); ctx.drawImage(SP_EMBER, x - 50 * s + rnd(i + x) * 100 * s, y - 20 * s - d * 160 * s, 18 * s, 18 * s); }
  ctx.restore();
}
function bigNum(s, x, y, size, col = '#fff', a = 1, o = {}) { txt(s, x, y, size, col, { f: LF, w: 900, a, glow: o.glow, ls: o.ls ?? -2, al: o.al }); }
function upArrow(x, y, s, col) { ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * .8, y); ctx.lineTo(x + s * .3, y); ctx.lineTo(x + s * .3, y + s); ctx.lineTo(x - s * .3, y + s); ctx.lineTo(x - s * .3, y); ctx.lineTo(x - s * .8, y); ctx.closePath(); ctx.fill(); ctx.restore(); }
function downArrow(x, y, s, col) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI); upArrow(0, 0, s, col); ctx.restore(); }

// ---------- gfx builders (times in VO seconds, converted on creation) ----------
function G_slam(o) { // big text slam over bg image
  const t0 = A(o.at); cue(o.cue || 'boom', o.at, 1);
  const t1 = o.sub ? A(o.subAt ?? o.at + .6) : 0; if (o.sub) cue('hit', o.subAt ?? o.at + .6, .5);
  return (t, sh) => {
    if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: o.dark ?? .45, sharp: o.sharp }); else techBg(t, o.tint);
    if (o.map) o.map(t);
    const d = t - t0; if (d >= 0) {
      const k = d < .3 ? lerp(1.8, 1, eout(d / .3)) : 1 + (d - .3) * .015; const sk = d < .3 ? (1 - d / .3) * 14 : 0;
      ctx.save(); ctx.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sk, (o.y || 470) + (rnd(Math.floor(t * 30) + 1) - .5) * sk); ctx.scale(k, k);
      txt(o.text, 0, 0, o.size || 170, o.col || '#fff', { glow: o.glow || 'rgba(255,60,40,.8)', gb: 40, ls: o.ls || 0 }); ctx.restore();
      if (d < .2) { ctx.fillStyle = `rgba(255,255,255,${.35 * (1 - d / .2)})`; ctx.fillRect(0, 0, W, H); }
    }
    if (o.pre && t < t0 + 99) { const a = fadeA(t, A(o.preAt ?? -1), o.preEnd !== undefined ? A(o.preEnd) : undefined); txt(o.pre, W / 2, (o.y || 470) - (o.preDy || ((o.size || 170) * .75 + 60)), o.preSize || 64, '#ffd9a0', { a }); }
    if (o.sub && t >= t1) { const a = clamp((t - t1) / .4); txt(o.sub, W / 2, (o.y || 470) + (o.subDy || 150), o.subSize || 62, o.subCol || '#ffd9a0', { a }); }
  };
}
function G_title() {
  const t0 = A(0);
  cue('boom', .1, 1); cue('rise', -.3, .7);
  const lay = [SHIPS(LANE_IN, -.4, { n: 5, per: 9, col: C.amber, size: 12 }), SHIPS(LANE_OUT, -.4, { n: 5, per: 9, col: C.cyan, size: 12 })];
  const cam = K([-.4, 56.6, 26.4, 520], [9.6, 56.4, 26.5, 820]);
  return (t, sh) => {
    const c = camAt(cam, t); setCam(c[1], c[2], c[3]); drawBaseMap(t, [], ''); lay.forEach(l => l.draw(t));
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
    const d = t - t0;
    const a = clamp(d / .5); const k = lerp(1.4, 1, eout(clamp(d / .6)));
    ctx.save(); ctx.translate(W / 2, 430); ctx.scale(k, k);
    txt('होर्मुज़', 0, 0, 230, '#fff', { a, glow: 'rgba(255,90,30,.9)', gb: 60 }); ctx.restore();
    // underline sweep
    const u = eout(prog(t, t0 + .5, t0 + 1.3)); ctx.fillStyle = C.red; ctx.fillRect(W / 2 - 330 * u, 575, 660 * u, 8);
    txt('दुनिया की गर्दन', W / 2, 660, 84, '#ffd9a0', { a: clamp((d - 1.2) / .5) });
    txt('एक डॉक्यूमेंट्री', W / 2, 770, 46, 'rgba(255,255,255,.8)', { a: clamp((d - 2.2) / .5), ls: 6 });
    if (d > 8.6) { ctx.fillStyle = `rgba(0,0,0,${clamp((d - 8.6) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  };
}
function G_counter(o) { // n tankers attacked
  const ts = o.times.map(A); o.times.forEach(v => cue('hit', v, .7)); const tc = A(o.capAt);
  return (t, sh) => {
    imgBg(o.bg, t, sh.s, sh.e, { dark: .55 });
    txt(o.cap, W / 2, 190, 70, '#ffd9a0', { a: fadeA(t, tc) });
    const n = ts.length; const cols = 4, gx = 380, gy = 210;
    for (let i = 0; i < n; i++) {
      const x = W / 2 + ((i % cols) - (cols - 1) / 2) * gx, y = 420 + Math.floor(i / cols) * gy; const d = t - ts[i];
      if (d < 0) { tankerSide(x, y, 1.4, 'rgba(200,210,225,.25)'); continue; }
      const sh2 = d < .25 ? (1 - d / .25) * 10 : 0;
      tankerSide(x + (rnd(Math.floor(t * 30) + i) - .5) * sh2, y, 1.4, '#d8dee6'); fireOn(x + 20, y - 20, t, 1, clamp(d * 3));
      if (d < .3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - d / .3; ctx.drawImage(SP_GLOW, x - 200, y - 200, 400, 400); ctx.restore(); }
    }
    const cnt = ts.filter(x => t >= x).length;
    if (cnt) { bigNum(String(cnt), W / 2 - 40, 900, 150, C.red, 1, { glow: 'rgba(255,40,40,.8)', al: 'right' }); txt(o.unit, W / 2 - 10, 905, 70, '#fff', { al: 'left' }); }
  };
}
function G_donut(o) {
  const t0 = A(o.at), t1 = A(o.end); cue('tick', o.at, .6); if (o.boomAt !== undefined) cue('hit', o.boomAt, .8);
  return (t, sh) => {
    techBg(t, o.tint || '#0b2236');
    const cx = 620, cy = 500, R = 270; const f = eio(prog(t, t0, t1)); const pct = o.from + (o.to - o.from) * f;
    ctx.save(); ctx.lineWidth = 70; ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = o.col || C.orange; ctx.shadowColor = o.col || C.orange; ctx.shadowBlur = 30; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct / 100 * clamp((t - sh.s) / .6)); ctx.stroke(); ctx.restore();
    bigNum(o.fmt ? o.fmt(pct, f) : Math.round(pct) + '%', cx, cy, 150, '#fff');
    const la = fadeA(t, A(o.labAt ?? o.at));
    o.lines.forEach((l, i) => txt(l, 1060, 380 + i * 110, i === 0 ? 76 : 58, i === 0 ? '#fff' : '#ffd9a0', { al: 'left', a: clamp(la * 1.5 - i * .3) }));
  };
}
function G_price() {
  const t0 = A(-.4), tA = A(2.4), tB = A(9.6); cue('tick', 2.4, .7); cue('rise', 7.5, .8); cue('boom', 9.6, .9);
  return (t, sh) => {
    techBg(t, '#1a0f08');
    const x0 = 260, x1 = 1450, y0 = 820, y1 = 230; // axis
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y1 - 40); ctx.lineTo(x0, y0); ctx.lineTo(x1 + 60, y0); ctx.stroke();
    ctx.setLineDash([6, 10]); for (const v of [60, 80, 100, 120]) { const y = lerp(y0, y1, (v - 50) / 75); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1 + 60, y); ctx.stroke(); txt('$' + v, x0 - 20, y, 30, 'rgba(255,255,255,.55)', { al: 'right', f: LF, sh: false }); }
    ctx.restore();
    const mon = [['फ़रवरी', x0 + 80], ['मार्च', (x0 + x1) / 2], ['अप्रैल', x1 - 40]]; mon.forEach(([m, x]) => txt(m, x, y0 + 50, 38, 'rgba(255,255,255,.75)', { w: 600 }));
    const py = v => lerp(y0, y1, (v - 50) / 75);
    const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const v = 69 + 45 * Math.pow(u, 1.6) + (i > 0 && i < 60 ? (noise1(i * .7) - .5) * 6 : 0); pts.push([lerp(x0 + 80, x1 - 40, u), py(v)]); }
    const f = prog(t, tA, tB);
    if (t >= tA - .3) {
      ctx.save(); ctx.globalAlpha = clamp((t - tA + .3) / .3); const e = strokePart(pts, Math.max(.001, f), C.red, 7, { glow: 25 });
      // area fill
      if (f > 0) { const [, , , idx] = polyAt(pts, f); ctx.globalAlpha *= .18; ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(pts[0][0], y0); for (let i = 0; i < idx; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(e[0], y0); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], 10, 0, 7); ctx.fill();
      chip('$69', pts[0][0] + 20, pts[0][1] - 70, 46, clamp((t - tA) / .3), C.amber);
      if (e) { ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(e[0], e[1], 12, 0, 7); ctx.fill(); }
    }
    const val = t < tA ? 69 : Math.round(69 + 45 * Math.pow(clamp(f), 1.6));
    bigNum('$' + val, 1580, 200, 120, t >= tB ? C.red : '#fff', 1, { al: 'right', glow: t >= tB ? 'rgba(255,40,40,.9)' : undefined });
    txt('प्रति बैरल', 1580, 290, 40, 'rgba(255,255,255,.7)', { al: 'right', w: 600 });
    if (t >= tB) stamp('$114+', x1 - 120, y1 + 120, t, tB, 80, C.red, -.06);
  };
}
function G_ripple() {
  const tO = A(15.9), tz = [A(19.5), A(21.2), A(23.8)]; cue('hit', 15.9, .8); [19.5, 21.2, 23.8].forEach(v => cue('blip', v, .8));
  return (t, sh) => {
    techBg(t, '#14100a');
    txt('अर्थशास्त्रियों का सीधा हिसाब', W / 2, 520, 80, '#fff', { a: fadeA(t, A(11.3), A(15.7)), glow: 'rgba(255,140,0,.6)' });
    const a0 = clamp((t - tO) / .4); const bx = W / 2, by = 240;
    ctx.save(); ctx.translate(bx, by); const k = eback(a0); ctx.scale(k, k); ctx.globalAlpha = a0;
    ctx.fillStyle = 'rgba(20,14,8,.9)'; ctx.strokeStyle = C.orange; ctx.lineWidth = 4; rrect(-300, -85, 600, 170, 20); ctx.fill(); ctx.stroke();
    txt('तेल', -120, 0, 80, '#fff'); bigNum('+$10', 90, 0, 90, C.orange); ctx.restore();
    const L = [['महँगाई', C.red], ['रुपये पर दबाव', C.amber], ['घाटा', C.red]];
    L.forEach(([s, col], i) => {
      const x = W / 2 + (i - 1) * 560, y = 660; const a = clamp((t - tz[i]) / .4); if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.lineDashOffset = -t * 40;
      ctx.beginPath(); ctx.moveTo(bx, by + 90); ctx.quadraticCurveTo(x, by + 200, x, y - 130); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); const kk = eback(a); ctx.scale(kk, kk);
      ctx.fillStyle = 'rgba(10,10,14,.88)'; ctx.strokeStyle = col; ctx.lineWidth = 4; rrect(-250, -110, 500, 220, 22); ctx.fill(); ctx.stroke();
      txt(s, 0, -20, 66, '#fff'); upArrow(0, 62, 30 + 4 * Math.sin(t * 6), col); ctx.restore();
    });
  };
}
function G_iceberg() {
  const t0 = A(43.6), t1 = A(48.4); cue('whoosh', 43.6, .6); cue('boom', 48.4, .8);
  return (t, sh) => {
    // sky + sea split
    const sea = 430; const g = ctx.createLinearGradient(0, 0, 0, sea); g.addColorStop(0, '#0d1a2a'); g.addColorStop(1, '#22384f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, sea);
    const g2 = ctx.createLinearGradient(0, sea, 0, H); g2.addColorStop(0, '#0a3550'); g2.addColorStop(1, '#010b14'); ctx.fillStyle = g2; ctx.fillRect(0, sea, W, H - sea);
    const rise = eout(prog(t, t0, t0 + 1.2)); const cam = lerp(0, -260, eio(prog(t, t1 - 1.2, t1 + .6)));
    ctx.save(); ctx.translate(0, cam * 0);
    // tip
    ctx.fillStyle = '#e9f4ff'; ctx.beginPath(); ctx.moveTo(W / 2 - 170, sea); ctx.lineTo(W / 2 - 60, sea - 190 * rise); ctx.lineTo(W / 2 + 30, sea - 230 * rise); ctx.lineTo(W / 2 + 160, sea); ctx.fill();
    // underwater mass
    const ua = clamp((t - t1 + 1.4) / 1.2); ctx.globalAlpha = .25 + .6 * ua; ctx.fillStyle = '#7fb6dd';
    ctx.beginPath(); ctx.moveTo(W / 2 - 170, sea); ctx.lineTo(W / 2 - 520, sea + 260); ctx.lineTo(W / 2 - 380, sea + 560); ctx.lineTo(W / 2 + 60, sea + 640); ctx.lineTo(W / 2 + 470, sea + 470); ctx.lineTo(W / 2 + 520, sea + 200); ctx.lineTo(W / 2 + 160, sea); ctx.fill(); ctx.restore();
    // waterline wave
    ctx.strokeStyle = 'rgba(200,230,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, sea + Math.sin(x / 60 + t * 2) * 4); ctx.stroke();
    chip('पंप पर दिखने वाला दाम', W / 2 + 200, sea - 170, 46, fadeA(t, t0 + .8), C.amber);
    if (t > t1 - .3) { txt('पूरी कहानी', W / 2, sea + 330, 96, '#fff', { a: clamp((t - t1 + .3) / .4), glow: 'rgba(80,180,255,.9)' }); txt('इसके नीचे छिपी है', W / 2, sea + 440, 54, '#cfe8ff', { a: clamp((t - t1) / .5) }); }
    fxLayer(['bubbles'], t, sh.s, sh.e, 4);
  };
}
function G_bars() {
  const t0 = A(19.4), t1 = A(23.1); cue('rise', 19.4, .6); cue('hit', 23.1, .7);
  return (t, sh) => {
    imgBg('S11_02', t, sh.s, sh.e, { dark: .62 });
    const f1 = eout(prog(t, t0, t0 + 1.4)), f2 = eout(prog(t, t1, t1 + .9)); const x = 330, w = 1260;
    txt('होर्मुज़ से गुज़रने वाला तेल', x, 330, 54, '#fff', { al: 'left', a: clamp((t - t0) / .4) });
    ctx.save(); ctx.fillStyle = C.orange; ctx.shadowColor = C.orange; ctx.shadowBlur = 25; ctx.fillRect(x, 380, w * f1, 110); ctx.restore();
    txt('पाइपलाइनें कितना ढो सकती हैं', x, 600, 54, '#fff', { al: 'left', a: clamp((t - t1 + .3) / .4) });
    ctx.save(); ctx.fillStyle = C.cyan; ctx.shadowColor = C.cyan; ctx.shadowBlur = 25; ctx.fillRect(x, 650, w * .2 * f2, 110); ctx.restore();
    if (f2 > .9) chip('सिर्फ़ छोटा हिस्सा', x + w * .2 + 40, 705, 46, clamp((t - t1 - .9) / .3), C.cyan);
  };
}
function G_crew() {
  const t0 = A(6.6), t1 = A(9.9); cue('tick', 6.6, .5); cue('hit', 9.9, .7);
  return (t, sh) => {
    techBg(t, '#0b1a2b');
    const cols = 20, rows = 8, gx = 72, gy = 70, ox = W / 2 - (cols - 1) * gx / 2, oy = 262;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c; const a = clamp((t - t0 - i * .008) / .3); if (a <= 0) continue;
      const ind = rnd(i * 3.1) < .3; const hl = ind && t > t1 + rnd(i) * .6;
      const x = ox + c * gx, y = oy + r * gy; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hl ? C.saffron : 'rgba(180,200,220,.35)'; if (hl) { ctx.shadowColor = C.saffron; ctx.shadowBlur = 14; }
      ctx.beginPath(); ctx.arc(x, y - 18, 11, 0, 7); ctx.fill(); rrect(x - 15, y - 4, 30, 34, 10); ctx.fill(); ctx.restore();
    }
    txt('दुनिया के व्यापारी जहाज़ों के नाविक', W / 2, 170, 62, '#fff', { a: fadeA(t, t0) });
    chip('भारतीयों की बड़ी तादाद', W / 2, 875, 54, fadeA(t, t1 + .3), C.saffron, { al: 'center' });
  };
}
function G_cycle() {
  const ts = [A(3.1), A(4.6), A(6.2)]; ts.forEach((x, i) => cue('blip', [3.1, 4.6, 6.2][i], .7));
  return (t, sh) => {
    imgBg('S05_04', t, sh.s, sh.e, { dark: .55 });
    txt('आगे क्या होगा?', W / 2, 170, 86, '#fff', { a: fadeA(t, A(-.4)), glow: 'rgba(255,255,255,.4)' });
    txt('कोई नहीं जानता', W / 2, 270, 56, '#ffd9a0', { a: fadeA(t, A(1.9)) });
    const L = ['बातचीत', 'समझौता', 'फिर टूटना']; const cx = W / 2, cy = 640, R = 230;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5; ctx.setLineDash([16, 14]); ctx.lineDashOffset = -t * 60;
    ctx.globalAlpha = fadeA(t, ts[0]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2 * eout(prog(t, ts[0], ts[2] + .6))); ctx.stroke(); ctx.restore();
    L.forEach((s, i) => { const an = -Math.PI / 2 + i * Math.PI * 2 / 3; const a = clamp((t - ts[i]) / .35); if (a <= 0) return; ctx.save(); ctx.translate(cx + Math.cos(an) * R, cy + Math.sin(an) * R); const k = eback(a); ctx.scale(k, k); chip(s, 0, 0, 50, 1, i === 2 ? C.red : C.cyan, { al: 'center' }); ctx.restore(); });
  };
}
function G_toggle() {
  const flips = [[A(8.4), A(9.5)], [A(12.1), A(12.6)]]; [8.4, 9.5, 12.1, 12.6].forEach(v => cue('tick', v, .7));
  return (t, sh) => {
    imgBg('S13_02', t, sh.s, sh.e, { dark: .5 });
    const rows = [['अर्थव्यवस्था', 'चलेगी', 'रुकेगी', 390, A(7.1)], ['घर का बजट', 'बचेगा', 'बिगड़ेगा', 690, A(10.9)]];
    rows.forEach(([lab, g, b, y, ta], i) => {
      const a = fadeA(t, ta - .3); if (a <= 0) return;
      txt(lab, 640, y, 72, '#fff', { a, al: 'right' });
      const [f1, f2] = flips[i]; const st = t < f1 ? -1 : t < f2 ? 0 : 1;
      const x = 1000; ctx.save(); ctx.globalAlpha = a;
      [[g, C.green, 0], [b, C.red, 1]].forEach(([s, col, j]) => { const on = st === j || (st === 1 && j === 1 && (Math.floor(t * 2.5) % 2 === 0)) || (st === 1 && j === 0 && (Math.floor(t * 2.5) % 2 === 1)); const bx = x + j * 440; ctx.fillStyle = on ? col : 'rgba(255,255,255,.08)'; ctx.strokeStyle = col; ctx.lineWidth = 4; rrect(bx - 20, y - 60, 340, 120, 60); ctx.fill(); ctx.stroke(); txt(s, bx + 150, y + 3, 60, on ? '#000' : '#fff', { sh: false }); });
      txt('या', x + 370, y, 44, '#fff', { a: .8 }); ctx.restore();
    });
  };
}
function G_meter(o) { // petrol pump meter rolling over image
  const t0 = A(o.at); cue('tick', o.at, .5);
  return (t, sh) => {
    drawImg({ img: o.img, s: sh.s, e: sh.e, i: 4, fx: ['dust'], mv: 0 }, t);
    const a = fadeA(t, t0); if (a <= 0) return; const d = Math.max(0, t - t0);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(5,5,8,.85)'; ctx.strokeStyle = C.red; ctx.lineWidth = 4; rrect(1220, 170, 560, 240, 18); ctx.fill(); ctx.stroke();
    const v = (d * 87.37).toFixed(2), l = (d * .91).toFixed(2);
    txt('₹', 1290, 245, 60, '#ff5a4a', { f: LF, sh: false }); bigNum(v.padStart(7, '0'), 1740, 245, 80, '#ff5a4a', 1, { al: 'right', glow: 'rgba(255,60,40,.8)', ls: 4 });
    txt('L', 1290, 345, 50, '#ffb0a0', { f: LF, sh: false }); bigNum(l.padStart(6, '0'), 1740, 345, 64, '#ffb0a0', 1, { al: 'right', ls: 4 });
    ctx.restore();
  };
}
function G_gauge() {
  const t0 = A(38.8); cue('alarm', 39.7, .5);
  return (t, sh) => {
    drawImg({ img: 'S11_04', s: sh.s, e: sh.e, i: 2, fx: ['dust'], dark: .25 }, t);
    const a = fadeA(t, A(36.8)); if (a <= 0) return; const f = 1 - .85 * eio(prog(t, t0, t0 + 2.6));
    const x = 1480, y = 300, w = 120, h = 420;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; rrect(x - w / 2, y, w, h, 20); ctx.fill(); ctx.stroke();
    const col = f < .35 ? C.red : C.amber; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 20; rrect(x - w / 2 + 10, y + 10 + (h - 20) * (1 - f), w - 20, (h - 20) * f, 12); ctx.fill(); ctx.restore();
    txt('भंडार', x, y - 50, 50, '#fff', { a });
    chip('कुछ ही दिनों का सहारा', x - 120, y + h + 70, 46, fadeA(t, t0 + .4), C.red, { al: 'center' });
  };
}
function G_subscribe() {
  const tc = A(2.9), tb = A(5.0); cue('click', 3.1, 1); cue('blip', 5.0, .8);
  return (t, sh) => {
    drawImg({ img: 'S14_01', s: sh.s, e: sh.e, i: 0, fx: ['leak', 'dust'], mv: 0 }, t);
    const a = fadeA(t, A(2.0), A(11.8)); if (a > 0) {
      ctx.save(); ctx.globalAlpha = a; const k = eback(clamp((t - A(2.0)) / .5)); const x = W / 2, y = 560; ctx.translate(x, y); ctx.scale(k, k);
      const clicked = t > tc + .2; const press = t > tc && t < tc + .2 ? .92 : 1; ctx.scale(press, press);
      ctx.fillStyle = clicked ? '#3a3a3a' : '#e62117'; rrect(-300, -70, 600, 140, 70); ctx.fill();
      txt(clicked ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 4, 58, '#fff', { f: LF, w: 800, sh: false });
      // bell + comment
      const ba = clamp((t - tc - .4) / .3); ctx.globalAlpha = a * ba; ctx.fillStyle = '#fff';
      ctx.save(); ctx.translate(390, 0); ctx.rotate(Math.sin(t * 18) * .25 * clamp(1 - (t - tc - .4) / 1.2)); ctx.beginPath(); ctx.arc(0, -8, 30, Math.PI, 0); ctx.lineTo(36, 28); ctx.lineTo(-36, 28); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 36, 9, 0, 7); ctx.fill(); ctx.restore();
      const ca = clamp((t - tb) / .4); ctx.globalAlpha = a * ca; ctx.save(); ctx.translate(-410, 0); ctx.fillStyle = '#fff'; rrect(-42, -36, 84, 62, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, 24); ctx.lineTo(-24, 46); ctx.lineTo(10, 24); ctx.fill(); ctx.fillStyle = '#222'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * 20, -5, 6, 0, 7); ctx.fill(); } ctx.restore();
      ctx.restore();
      // cursor
      const cp = eio(prog(t, A(2.2), tc)); const mx = lerp(W * .75, W / 2 + 120, cp), my = lerp(H * .85, 590, cp);
      if (t < tc + 1.2) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + 44); ctx.lineTo(mx + 12, my + 33); ctx.lineTo(mx + 30, my + 36); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    }
    txt('मिलते हैं अगली कहानी में', W / 2, 330, 64, '#fff', { a: fadeA(t, A(12.0)), glow: 'rgba(255,150,60,.7)' });
  };
}
function G_glitch(o) {
  const t0 = A(o.at); cue('glitch', o.at - .1, 1); cue('boom', o.at + .1, 1);
  return (t, sh) => {
    if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: .6 }); else techBg(t, '#1a0505');
    if (o.pre) txt(o.pre, W / 2, 330, 70, '#ffd9a0', { a: fadeA(t, A(o.preAt)) });
    const d = t - t0; if (d < 0) return;
    const gl = d < .6 || (rnd(Math.floor(t * 15)) > .9);
    if (gl) { for (let k = 0; k < 3; k++) { const off = (rnd(Math.floor(t * 30) + k) - .5) * 60; txt(o.text, W / 2 + off, 520 + (k - 1) * 6, o.size || 190, ['rgba(255,0,60,.7)', 'rgba(0,255,255,.6)', '#fff'][k], { sh: false }); }
      for (let i = 0; i < 6; i++) { const y = rnd(Math.floor(t * 30) * 7 + i) * H; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, y, W, 6 + 20 * rnd(i + t)); } }
    else txt(o.text, W / 2, 520, o.size || 190, C.red, { glow: 'rgba(255,30,30,.9)', gb: 50 });
  };
}
function G_quote(o) {
  return (t, sh) => {
    imgBg(o.bg, t, sh.s, sh.e, { dark: .55 });
    const a = fadeA(t, A(o.at)); txt('“', 300, 300, 260, C.red, { a, f: 'serif' });
    o.lines.forEach((l, i) => { const ta = A(o.at + i * o.gap); const aa = clamp((t - ta) / .35); txt(l, W / 2, 420 + i * 140, 96, '#fff', { a: aa, glow: i === o.lines.length - 1 ? 'rgba(255,40,40,.8)' : undefined }); });
    txt('— ईरान की पुरानी धमकी', W / 2, 760, 46, '#ffd9a0', { a: fadeA(t, A(o.at + 1)) });
  };
}

// ======================= SCENES =======================
function buildTimeline() {
// ---------------- S01 ----------------
scene(OFF.S01, DUR.S01, () => [
  { v: -.4, k: 'img', img: 'S01_01', fx: ['dust'], mv: 0, over: t => { chip('दिसंबर 2026', 70, 90, 44, fadeA(t, A(.1), A(4.6)), C.red); } },
  { v: 4.6, k: 'map', tr: 'zoom', cam: K([4.6, 56.2, 26.4, 600], [9.4, 56.5, 26.5, 900]), layers: [
      LBL('होर्मुज़', STR, 5.2, { size: 54, dy: -110, dx: -40 }),
      SHIPS([[57.6, 25.6], [56.9, 26.2], [56.5, 26.45], [55.9, 26.55]], 4.6, { n: 6, per: 14, size: 13 }),
      MINES([[56.75, 26.3], [56.6, 26.42], [56.95, 26.12], [56.5, 26.3]], 7.0),
      BURST([56.72, 26.33], 8.2, { big: true, s: 1.4 }), BURST([56.58, 26.45], 8.6, { s: 1.3 }),
      TITLE('2 तेल टैंकर • बारूदी सुरंगें', 6.2, { y: 150, size: 56, box: true }) ] },
  { v: 9.4, k: 'img', img: 'S01_02', fx: ['embers', 'flicker', 'smoke'], mv: 0, tr: 'flash' },
  { v: 11.7, k: 'gfx', tr: 'zoom', fn: G_counter({ bg: 'S06_06', times: [14.2, 14.35, 14.5, 14.65, 14.8, 14.95, 15.1, 15.25], cap: 'एक ही दिन में', capAt: 12.6, unit: 'टैंकरों पर हमला' }) },
  { v: 16.9, k: 'map', tr: 'whip', cam: K([16.9, 60, 24, 140], [20.2, 66, 22.5, 70]), layers: [
      HL('India', 17.6, C.saffron), LBL('भारत', [76.5, 21.5], 17.7, { size: 60, dy: 0, dot: false }),
      LBL('होर्मुज़', STR, 16.9, { size: 46, dy: -70, cue: false }),
      ARC(MUMBAI, STR, 18.2, 1.4, { col: C.amber, bend: .18, dash: [18, 12] }),
      TITLE('~2000 किमी', 19.0, { y: 170, size: 80, glow: 'rgba(255,190,0,.8)' }) ] },
  { v: 21.9, k: 'img', img: 'S01_02', fx: ['embers', 'flicker'], mv: 5, z: 1.25, tr: 'zoom' },
  { v: 26.2, k: 'img', img: 'S01_03', fx: ['dust', 'leak'], mv: 2, tr: 'whip' },
  { v: 28.3, k: 'img', img: 'S01_04', fx: ['flicker'], mv: 0 },
  { v: 30.1, k: 'img', img: 'S03_01', fx: ['dust'], mv: 0, tr: 'zoom' },
  { v: 33.0, k: 'map', cam: K([33.0, 54, 26.2, 170], [37.8, 56.4, 26.5, 520]), layers: [
      PATH(LANE, 33.3, 2.0, { col: C.cyan, w: 6 }), PULSE(STR, 35.7, { col: C.cyan }),
      TITLE('होर्मुज़', 36.6, { y: 300, size: 150, glow: 'rgba(255,90,30,.9)', cueT: 'boom' }) ] },
]);
// ---------------- S02 title ----------------
scene(OFF.S02, DUR.S02, () => [{ v: -.4, k: 'gfx', fn: G_title(), tr: 'cut' }]);
// ---------------- S03 ----------------
scene(OFF.S03, DUR.S03, () => [
  { v: -.4, k: 'map', cam: K([-.4, 56.5, 25.5, 90], [3.5, 56.3, 26.3, 260], [7.3, 56.35, 26.5, 420]), layers: [
      PATH(LANE, 2.4, 1.6, { col: C.cyan, w: 6 }),
      HL('Iran', 5.3, C.red), HL('Oman', 6.9, C.green),
      LBL('ईरान', [57.3, 27.15], 5.3, { size: 76, dot: false, dy: 0 }), LBL('ओमान', [56.15, 25.95], 6.9, { size: 76, dot: false, dy: 0 }) ] },
  { v: 7.3, k: 'map', tr: 'cut', cam: K([7.3, 56.35, 26.5, 420], [13.9, 56.45, 26.6, 1300]), layers: [
      HL('Iran', 0, C.red), HL('Oman', 0, C.green),
      MEASURE([56.47, 26.40], [56.40, 26.78], 11.0, '', { num: 33, unit: ' किमी', dur: 1.3, lx: 230, size: 64 }),
      TITLE('सबसे पतला हिस्सा', 9.0, { y: 150, size: 58, box: true, col: C.amber }) ] },
  { v: 13.9, k: 'map', tr: 'zoom', cam: K([13.9, 56.6, 26.35, 700], [23.6, 56.55, 26.4, 820]), layers: [
      HL('Iran', 0, C.red), HL('Oman', 0, C.green),
      PATH(laneOff(.05), 15.0, 1.5, { col: C.amber, w: 26 }), PATH(laneOff(-.05), 15.3, 1.5, { col: C.cyan, w: 26 }),
      SHIPS(LANE_IN, 16.0, { n: 5, per: 10, col: C.amber, size: 15 }), SHIPS(LANE_OUT, 16.0, { n: 5, per: 10, col: C.cyan, size: 15 }),
      LBL('आने का रास्ता ~3.5 किमी', [57.2, 26.15], 20.6, { size: 44, box: true, col: C.amber, dx: -330, dy: -120 }),
      LBL('जाने का रास्ता ~3.5 किमी', [57.05, 25.75], 22.4, { size: 44, box: true, col: C.cyan, dx: 300, dy: -40 }) ] },
  { v: 23.6, k: 'img', img: 'S03_02', fx: ['dust'], mv: 0, tr: 'zoom' },
  { v: 28.1, k: 'gfx', tr: 'whip', fn: G_donut({ at: 30.3, end: 31.8, from: 0, to: 20, labAt: 28.4, lines: ['हर दिन', 'दुनिया के कुल तेल का', 'करीब पाँचवाँ हिस्सा'], fmt: p => '~' + Math.round(p) + '%' }) },
  { v: 32.6, k: 'map', tr: 'zoom', cam: K([32.6, 51.5, 27, 120], [46.5, 52.6, 26.6, 140]), layers: [
      HL('Saudi Arabia', 32.7, C.orange), HL('Iraq', 35.2, C.orange), HL('Kuwait', 36.1, C.orange), HL('United Arab Emirates', 37.3, C.orange), HL('Qatar', 39.3, C.orange),
      LBL('सऊदी अरब', [47.6, 25.2], 32.7, { size: 52, dot: false, dy: 0 }), LBL('इराक़', [46.4, 30.4], 35.2, { size: 52, dot: false, dy: 0 }),
      LBL('कुवैत', [47.6, 29.4], 36.1, { size: 40, dx: -120, dy: -20 }), LBL('यूएई', [54.6, 24.4], 37.3, { size: 48, dx: 170, dy: -50 }), LBL('क़तर', [51.2, 25.3], 39.3, { size: 40, dx: -110, dy: 40 }),
      ARC(BASRA, STR, 42.2, 2.2, { col: C.amber, bend: -.12, cue: true }), ARC(KUWAIT, STR, 42.5, 2.2, { col: C.amber, bend: -.1, cue: false }), ARC(RASTANURA, STR, 42.8, 2.0, { col: C.amber, bend: -.08, cue: false }),
      ARC(RASLAFFAN, STR, 43.1, 1.8, { col: C.amber, bend: -.1, cue: false }), ARC(UAEPT, STR, 43.4, 1.5, { col: C.amber, bend: .15, cue: false }),
      ARC(STR, [60.5, 23.5], 45.8, 1.4, { col: C.red, w: 10, bend: .1 }), PULSE(STR, 46.1, { col: C.red, R: 160 }) ] },
  { v: 47.4, k: 'img', img: 'S03_03', fx: ['dust', 'leak'], mv: 2, tr: 'whip' },
  { v: 49.3, k: 'img', img: 'S03_04', fx: ['spray'], mv: 3 },
  { v: 51.3, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'S03_01', at: 51.6, text: '"दुनिया की गर्दन"', size: 150, pre: 'रणनीतिकार कहते हैं', preAt: 51.3 }) },
  { v: 53.4, k: 'map', tr: 'zoom', cam: K([53.4, 56.4, 26.5, 600], [57.8, 56.42, 26.52, 1400]), theme: 'red', layers: [
      HL('Iran', 0, '#802020'), HL('Oman', 0, '#802020'),
      SHIPS(LANE_IN, 53.4, { n: 6, per: 10, col: C.amber, size: 15, stopAt: 55.0 }), SHIPS(LANE_OUT, 53.4, { n: 6, per: 10, col: C.cyan, size: 15, stopAt: 55.0 }),
      FN(t => { const k = eio(prog(t, A(54.5), A(57.5))); if (k <= 0) return; ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 14; ctx.shadowColor = C.red; ctx.shadowBlur = 40; const gap = lerp(520, 70, k);
        ctx.beginPath(); ctx.moveTo(W / 2 - 400, H / 2 - gap); ctx.quadraticCurveTo(W / 2, H / 2 - gap * .6, W / 2 + 400, H / 2 - gap); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W / 2 - 400, H / 2 + gap); ctx.quadraticCurveTo(W / 2, H / 2 + gap * .6, W / 2 + 400, H / 2 + gap); ctx.stroke(); ctx.restore(); }),
      TITLE('साँस रोक सकता है', 56.6, { y: 150, size: 70, box: true }) ] },
]);
// ---------------- S04 ----------------
scene(OFF.S04, DUR.S04, () => [
  { v: -.4, k: 'img', img: 'S04_01', fx: ['archival', 'flicker', 'smoke'], mv: 0 },
  { v: 2.6, k: 'map', tr: 'flash', theme: 'red', cam: K([2.6, 50, 30, 120], [9.5, 51.5, 29, 140]), layers: [
      TITLE('1980', 3.0, { y: 160, size: 150, glow: 'rgba(255,180,80,.8)', cueT: 'boom' }),
      HL('Iran', 6.0, C.red), HL('Iraq', 6.7, C.orange),
      LBL('ईरान', [54, 32.5], 6.0, { size: 64, dot: false, dy: 0 }), LBL('इराक़', [43.5, 33], 6.7, { size: 64, dot: false, dy: 0 }),
      BURST([47.5, 31.5], 8.1, { big: true, s: 2 }), BURST([46.5, 33.2], 8.4, { s: 1.4 }), BURST([48.5, 30.6], 8.7, { s: 1.4 }) ], shake: t => t > A(8.1) && t < A(9) ? 1.5 : 0 },
  { v: 9.5, k: 'map', tr: 'cut', theme: 'red', cam: K([9.5, 51.5, 27.5, 150], [18.1, 52.5, 27, 190]), layers: [
      HL('Iran', 0, '#702020'), HL('Iraq', 0, '#704020'),
      SHIPS([[56.8, 26.2], [55, 26.6], [52, 27.2], [50, 28.6], [48.9, 29.6]], 9.5, { n: 8, per: 12, col: '#ddd', size: 12 }),
      ...[[50.5, 28.2, 13.9], [51.9, 27.4, 14.6], [53.5, 26.9, 15.4], [50.0, 28.9, 15.9], [52.8, 27.1, 16.3], [55.0, 26.6, 16.8], [51.2, 27.8, 17.2], [54.2, 26.8, 17.6]].map(([lo, la, v]) => BURST([lo, la], v, { s: 1.1 })),
      TITLE('टैंकरों पर हमले', 14.3, { y: 150, size: 64, box: true }) ] },
  { v: 18.1, k: 'gfx', tr: 'zoom', fn: G_slam({ bg: 'S04_01', sharp: true, dark: .5, at: 20.6, text: '"टैंकर वॉर"', size: 190, sub: '1980 – 1988', subAt: 20.9, cue: 'boom' }) },
  { v: 21.2, k: 'img', img: 'S04_02', fx: ['archival'], mv: 2, over: t => chip('सैकड़ों जहाज़ों पर हमले', 70, 170, 46, fadeA(t, A(21.6), A(25.0)), C.red) },
  { v: 28.2, k: 'img', img: 'S04_03', fx: ['bubbles'], mv: 0, tr: 'zoom', over: t => chip('1988', 70, 170, 52, fadeA(t, A(28.3)), C.amber) },
  { v: 33.4, k: 'img', img: 'S04_04', fx: ['archival', 'flashes', 'shake'], mv: 1, tr: 'flash' },
  { v: 37.3, k: 'map', tr: 'zoom', cam: K([37.3, 56.0, 26.6, 380], [48.8, 55.8, 26.6, 480]), layers: [
      HL('Iran', 0, '#3a2a2a'),
      LBL('ईरान', [55.6, 27.8], 37.3, { size: 54, dot: false, dy: 0, cue: false }),
      PLANE([56.4, 27.2], [55.2, 25.4], 42.0, 8.0, { stopF: 1, hide: 47.6 }),
      SHIPS([[56.15, 26.45], [56.1, 26.47]], 37.3, { n: 1, per: 100, col: '#9ab', size: 16 }),
      MISSILE([56.12, 26.46], [55.82, 26.48], 46.9, .6, { bend: -.4, big: true, s: 1.6 }),
      TITLE('यात्री विमान', 42.0, { y: 150, size: 60, box: true, col: C.cyan, v1: 47.4 }) ] },
  { v: 48.6, k: 'gfx', tr: 'fade', fn: (t, sh) => { techBg(t, '#120606'); const f = eout(prog(t, A(48.9), A(49.9))); bigNum(String(Math.round(290 * f)), W / 2, 460, 260, '#fff', 1, { glow: 'rgba(255,60,60,.6)' }); txt('बेगुनाह लोग मारे गए', W / 2, 650, 72, '#ffd9a0', { a: fadeA(t, A(49.7)) }); } },
  { v: 50.8, k: 'img', img: 'S04_05', fx: ['dust', 'flicker'], mv: 0 },
  { v: 54.5, k: 'img', img: 'S03_01', fx: ['dust'], mv: 5, dark: .25 },
]);
// cue for the 290 counter
SO = OFF.S04 + .4; cue('tick', 48.9, .6);
// ---------------- S05 ----------------
scene(OFF.S05, DUR.S05, () => [
  { v: -.4, k: 'img', img: 'S05_01', fx: ['dust'], mv: 1 },
  { v: 4.2, k: 'gfx', tr: 'whip', fn: G_slam({ at: 7.1, text: 'भूगोल', size: 210, pre: 'ईरान का सबसे बड़ा हथियार...', preAt: 4.6, tint: '#1a0a05', map: t => { setCam(56, 27, 160); ctx.globalAlpha = .35; drawBaseMap(t, [HL('Iran', -9, C.red)], ''); ctx.globalAlpha = 1; } }) },
  { v: 8.0, k: 'map', tr: 'zoom', cam: K([8.0, 55.5, 27.0, 230], [15.4, 56.5, 26.9, 380]), layers: [
      HL('Iran', 8.2, C.red),
      PATH([[50.3, 30.1], [51.4, 27.9], [53.5, 26.7], [55.3, 26.6], [56.3, 27.1], [57.3, 26.8], [58.8, 25.6]], 10.4, 1.9, { col: '#ff6b5a', w: 8 }),
      TITLE('पूरा उत्तरी किनारा: ईरान', 10.6, { y: 150, size: 58, box: true }),
      ...[[55.7, 27.2], [56.6, 27.35], [57.4, 27.0], [54.8, 26.95]].map((p, i) => LBL('', p, 14.0 + i * .15, { dot: true, col: C.red, cue: i === 0 })),
      MISSILE([56.6, 27.35], [56.65, 26.4], 14.5, .7, { bend: -.3 }), MISSILE([55.7, 27.2], [56.2, 26.55], 14.8, .7, { bend: .3 }) ] },
  { v: 15.4, k: 'img', img: 'S05_02', fx: ['spray', 'shake'], mv: 2, tr: 'whip' },
  { v: 18.4, k: 'img', img: 'S05_03', fx: ['bubbles'], mv: 0, tr: 'zoom' },
  { v: 21.4, k: 'map', tr: 'zoom', cam: K([21.4, 56.4, 26.6, 520], [30.0, 56.5, 26.55, 640]), layers: [
      HL('Iran', 0, C.red),
      SHIPS([[56.9, 27.0], [56.5, 26.65], [56.6, 26.4]], 21.4, { n: 7, per: 3, col: C.red, size: 9 }),
      MINES([[56.6, 26.45], [56.8, 26.3], [56.4, 26.55], [56.95, 26.15], [56.25, 26.62]], 21.8, { s: 14 }),
      RING(STR, 23.5, () => kmPx(60, 26.5), { col: C.red }),
      FN(t => { const a = fadeA(t, A(25.9)); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        txt('“अगर हम पर हमला हुआ,', W / 2, 400, 88, '#fff', { a: clamp((t - A(27.1)) / .3) }); txt('तो होर्मुज़ बंद कर देंगे”', W / 2, 540, 96, '#fff', { a: clamp((t - A(29.0)) / .3), glow: 'rgba(255,40,40,.8)' }); }) ] },
  { v: 30.0, k: 'img', img: 'S05_04', fx: ['rain', 'flashes'], mv: 0, tr: 'fade', over: t => chip('दुनिया ने इसे सिर्फ़ धमकी समझा', 70, 170, 44, fadeA(t, A(30.6), A(33.4)), C.amber) },
  { v: 33.6, k: 'gfx', tr: 'cut', fn: G_glitch({ at: 35.8, text: 'फ़रवरी 2026', pre: 'फिर आया...', preAt: 33.8 }) },
]);
SO = OFF.S05 + .4; cue('hit', 29.0, .6);
// ---------------- S06 ----------------
scene(OFF.S06, DUR.S06, () => [
  { v: -.4, k: 'img', img: 'S06_01', fx: ['flashes', 'shake'], mv: 0, over: t => chip('हमला: अमेरिका + इज़राइल', 70, 180, 44, fadeA(t, A(3.7), A(5.9)), C.red) },
  { v: 5.9, k: 'map', tr: 'flash', cam: K([5.9, 56.4, 26.5, 420], [14.3, 56.45, 26.5, 640]), layers: [
      HL('Iran', 6.0, C.red),
      SHIPS(LANE_IN, 5.9, { n: 6, per: 9, col: C.amber, size: 14, stopAt: 13.7 }), SHIPS(LANE_OUT, 5.9, { n: 6, per: 9, col: C.cyan, size: 14, stopAt: 13.7 }),
      BARRIER([56.25, 26.95], [56.48, 26.25], 13.9, { stamp: 'बंद', sx: 320, sy: -60, ss: 120 }) ], shake: t => t > A(13.9) && t < A(14.5) ? 2 : 0 },
  { v: 14.3, k: 'img', img: 'S06_03', fx: ['dust'], mv: 2, tr: 'zoom' },
  { v: 18.6, k: 'map', tr: 'zoom', cam: K([18.6, 56.5, 26.45, 640], [22.9, 56.5, 26.45, 700]), layers: [
      HL('Iran', 0, C.red),
      SHIPS(LANE_IN.slice(0, 5), 18.8, { n: 3, per: 4, once: true, stagger: .9, col: (t, i) => i === 1 ? C.green : '#888', size: 16 }),
      FN(t => { if (t < A(20.6)) return; const pts = LANE_IN.slice(0, 5).map(P); [0, 2].forEach(i => { const f = clamp((t - A(18.8) - .9 * i) / 4); const [x, y] = polyAt(pts, Math.min(f, .45)); ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 18, y - 18); ctx.lineTo(x + 18, y + 18); ctx.moveTo(x + 18, y - 18); ctx.lineTo(x - 18, y + 18); ctx.stroke(); ctx.restore(); }); }),
      TITLE('सिर्फ़ ईरान की इजाज़त से', 20.0, { y: 150, size: 60, box: true }) ] },
  { v: 22.9, k: 'img', img: 'S06_04', fx: ['dust'], mv: 0, tr: 'whip', over: t => stamp('नाकाम', W / 2, 480, t, A(25.4), 130) },
  { v: 26.3, k: 'img', img: 'S06_05', fx: ['spray'], mv: 3 },
  { v: 28.3, k: 'map', tr: 'zoom', cam: K([28.3, 55.5, 27.0, 260], [37.4, 55.8, 26.8, 300]), layers: [
      HL('Iran', 0, C.red),
      RING([56.3, 27.1], 28.6, () => kmPx(160, 27), { col: C.blue, v1: 35.5 }), RING([52.6, 27.6], 28.9, () => kmPx(140, 27), { col: C.blue, v1: 35.5, cue: false }),
      ...[[56.9, 26.3], [55.5, 26.2], [57.4, 25.9], [53.8, 26.6], [52.2, 26.9]].map((p, i) => FN(t => { const a = fadeA(t, A(28.8 + i * .15), A(35.6)); if (a > 0) { const [x, y] = P(p); ctx.save(); ctx.globalAlpha = a; shipIcon(x, y, Math.sin(t + i) * .3, 20, C.blue); ctx.restore(); } })),
      TITLE('नौसैनिक घेराबंदी', 29.2, { y: 150, size: 62, box: true, col: C.blue, v1: 34.8 }),
      SHIPS(LANE_IN, 36.4, { n: 6, per: 8, col: C.green, size: 14 }), SHIPS(LANE_OUT, 36.4, { n: 6, per: 8, col: C.green, size: 14 }),
      TITLE('जून: समझौता • जहाज़ फिर चले', 34.6, { y: 150, size: 58, box: true, col: C.green }) ] },
  { v: 37.4, k: 'gfx', tr: 'zoom', fn: (t, sh) => { techBg(t, '#0b1a12'); const t0 = A(40.4), t1 = A(43.5);
      const x0 = 360, x1 = 1560, y = 520; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x0, y - 20, x1 - x0, 40);
      const f = eio(prog(t, t0, t0 + 1.0)); ctx.save(); ctx.fillStyle = C.green; ctx.shadowColor = C.green; ctx.shadowBlur = 25; ctx.fillRect(x0, y - 20, (x1 - x0) * .55 * f, 40); ctx.restore();
      txt('जून', x0, y - 90, 60, '#fff', { a: fadeA(t, A(37.6)) }); txt('जुलाई', x0 + (x1 - x0) * .55, y - 90, 60, '#fff', { a: fadeA(t, A(42.3)) });
      txt('शांति: सिर्फ़ 3 हफ़्ते', W / 2, 330, 70, '#fff', { a: fadeA(t, A(40.4)), glow: 'rgba(46,229,157,.6)' });
      if (t > t1) { const cx = x0 + (x1 - x0) * .55; ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, y - 60); ctx.lineTo(cx - 20, y - 15); ctx.lineTo(cx + 15, y + 10); ctx.lineTo(cx - 10, y + 60); ctx.stroke(); ctx.restore(); stamp('समझौता टूटा', W / 2, 760, t, t1, 90); } } },
  { v: 44.6, k: 'img', img: 'S06_02', fx: ['spray'], mv: 1, tr: 'flash', over: t => chip('घेराबंदी फिर लौटी', 70, 180, 46, fadeA(t, A(45.0)), C.blue) },
  { v: 47.0, k: 'img', img: 'S06_06', fx: ['embers', 'flicker', 'smoke'], mv: 0, tr: 'zoom' },
  { v: 51.0, k: 'gfx', tr: 'flash', fn: G_counter({ bg: 'S01_02', times: [51.2, 51.32, 51.44, 51.56, 51.68, 51.8, 51.92, 52.04], cap: 'युद्ध शुरू होने के बाद एक दिन में सबसे ज़्यादा', capAt: 53.5, unit: 'टैंकरों पर हमला' }) },
], [[-.2, '28 फ़रवरी 2026', 14.0], [22.9, 'अप्रैल 2026', 30.0], [30.0, 'जून 2026', 42.0], [42.3, 'जुलाई 2026', 47.8], [48.1, 'दिसंबर 2026']]);
// ---------------- S07 ----------------
scene(OFF.S07, DUR.S07, () => [
  { v: -.4, k: 'gfx', fn: G_slam({ at: 5.5, text: 'बहुत कुछ', size: 200, pre: 'इस जंग से भारत को क्या?', preAt: -.2, preDy: 200, preSize: 76, tint: '#1a1005',
      map: t => { setCam(78, 22, 95); ctx.globalAlpha = .4; drawBaseMap(t, [HL('India', -9, C.saffron)], ''); ctx.globalAlpha = 1; } }) },
  { v: 5.8, k: 'gfx', tr: 'zoom', fn: G_donut({ at: 8.7, end: 9.8, from: 0, to: 87.5, labAt: 9.9, col: C.saffron, lines: ['कच्चा तेल', 'बाहर से ख़रीदता है भारत'], fmt: (p, f) => f >= 1 ? '85–90%' : Math.round(p) + '%' }) },
  { v: 11.0, k: 'img', img: 'S07_01', fx: ['flicker', 'dust'], mv: 2 },
  { v: 13.4, k: 'map', tr: 'zoom', cam: K([13.4, 63, 23, 85], [20.4, 64.5, 22.5, 95]), layers: [
      HL('India', 13.5, C.saffron), LBL('होर्मुज़', STR, 13.5, { size: 44, dy: -60, cue: false }),
      PATH(ROUTE_IN, 13.8, 2, { col: C.amber, w: 8 }), SHIPS(ROUTE_IN, 14.5, { n: 8, per: 7, col: C.amber, size: 13 }),
      TITLE('आधे से ज़्यादा तेल: होर्मुज़ से होकर', 17.0, { y: 150, size: 60, box: true, col: C.amber }) ] },
  { v: 20.4, k: 'img', img: 'S07_02', fx: ['flicker'], mv: 0, tr: 'whip', over: t => chip('LPG', 1700, 170, 56, fadeA(t, A(24.2)), C.blue) },
  { v: 25.5, k: 'img', img: 'S07_03', fx: ['dust'], mv: 2 },
  { v: 28.8, k: 'map', tr: 'zoom', cam: K([28.8, 64, 23, 80], [32.5, 72, 21, 120]), layers: [
      HL('India', 0, '#5a3a10'), ARC(STR, MUMBAI, 30.5, 1.6, { col: C.red, bend: .15 }),
      FN(t => { const t0 = A(32.0); if (t < t0) return; for (let i = 0; i < 60; i++) { const ll = [70 + rnd(i) * 15, 10 + rnd(i * 3) * 16]; const a = clamp((t - t0 - i * .02) / .3); if (a > 0) { const [x, y] = P(ll); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * .9; ctx.drawImage(SP_GLOW, x - 18, y - 18, 36, 36); ctx.restore(); } } }) ] },
  { v: 32.5, k: 'img', img: 'S07_04', fx: ['dust', 'leak'], mv: 3, tr: 'zoom', over: t => chip('हर घर तक', 70, 180, 50, fadeA(t, A(33.4)), C.red) },
]);
// ---------------- S08 ----------------
scene(OFF.S08, DUR.S08, () => [
  { v: -.4, k: 'gfx', fn: G_price() },
  { v: 11.1, k: 'gfx', tr: 'whip', fn: (t, sh) => { G_rip(t, sh); } , build: d => { d._r = G_ripple(); } },
  { v: 24.5, k: 'img', img: 'S08_02', fx: ['flicker', 'glowpulse'], mv: 0, tr: 'zoom' },
  { v: 29.2, k: 'img', img: 'S08_03', fx: ['dust', 'leak'], mv: 2, tr: 'whip' },
  { v: 31.5, k: 'img', img: 'S08_04', fx: ['dust'], mv: 3 },
  { v: 33.1, k: 'img', img: 'S08_05', fx: ['dust', 'leak'], mv: 2 },
  { v: 35.0, k: 'img', img: 'S08_06', fx: ['embers'], mv: 0 },
  { v: 37.0, k: 'img', img: 'S08_01', fx: ['dust'], mv: 1, tr: 'zoom', over: t => { chip('सरकारी तेल कंपनियाँ', 70, 180, 46, fadeA(t, A(40.6)), C.amber); const a = fadeA(t, A(42.5)); if (a > 0) { chip('रोज़ भारी घाटा', 70, 270, 46, a, C.red); downArrow(560, 270, 30, C.red); } } },
  { v: 43.6, k: 'gfx', tr: 'zoom', fn: G_iceberg() },
]);
// ---------------- S09 ----------------
scene(OFF.S09, DUR.S09, () => [
  { v: -.4, k: 'img', img: 'S09_04', fx: ['leak', 'dust'], mv: 0, over: t => txt('हिम्मत की कहानी', W / 2, 200, 80, '#fff', { a: fadeA(t, A(2.6)), glow: 'rgba(255,153,51,.8)' }) },
  { v: 3.7, k: 'map', tr: 'zoom', cam: K([3.7, 66, 22.5, 80], [11.7, 63, 23.5, 95]), layers: [
      HL('India', 3.8, C.saffron), HL('Oman', 9.0, '#2a6a5a'),
      LBL('ओमान की खाड़ी', [58.6, 24.4], 9.5, { size: 44, dot: false, dy: 0 }),
      ...[0, 1, 2].map(i => FN(t => { const pts = arcPts(P(MUMBAI), P([58.3 + i * .6, 24.0 + i * .3]), .12); const f = eio(prog(t, A(6.8 + i * .3), A(10.4 + i * .3))); if (t < A(6.8)) return; const [x, y, ang] = polyAt(pts, f); ctx.save(); ctx.globalAlpha = .5; strokePart(pts, f, C.saffron, 3, { dash: [10, 10] }); ctx.restore(); shipIcon(x, y, ang, 18, '#9fd0ff'); })),
      TITLE('भारतीय नौसेना', 6.3, { y: 150, size: 64, box: true, col: C.saffron }) ] },
  { v: 11.7, k: 'img', img: 'S09_01', fx: ['spray'], mv: 2, tr: 'whip' },
  { v: 17.2, k: 'map', tr: 'zoom', cam: K([17.2, 58.5, 25, 190], [24.0, 63.5, 23.5, 110], [27.5, 67.5, 22.9, 160]), layers: [
      HL('India', 0, '#6a4a10'),
      PATH(ESCORT, 19.5, 7.5, { col: C.saffron, w: 6, dash: [16, 12] }),
      FN(t => { if (t < A(19.5)) return; const pts = ESCORT.map(P); const f = eio(prog(t, A(19.5), A(27.0))); const [x, y, ang] = polyAt(pts, f); shipIcon(x, y, ang, 20, C.amber); const [x2, y2, a2] = polyAt(pts, Math.max(0, f - .02)); shipIcon(x2 + 22 * Math.sin(ang), y2 - 22 * Math.cos(ang), a2, 15, '#9fd0ff'); txt('शिवालिक', x, y + 48, 38, '#fff', { a: clamp((t - A(22.4)) / .3) }); }),
      LBL('मुंद्रा, गुजरात', MUNDRA, 25.6, { size: 46, box: true, col: C.saffron, dx: 0, dy: -90 }), PULSE(MUNDRA, 27.0, { col: C.green }),
      TITLE('16 मार्च: रसोई गैस वाला टैंकर', 17.6, { y: 150, size: 58, box: true, col: C.amber }) ] },
  { v: 28.6, k: 'img', img: 'S09_02', fx: ['spray'], mv: 3 },
  { v: 31.6, k: 'img', img: 'S09_03', fx: ['leak', 'dust'], mv: 0, over: t => chip('करोड़ों घरों के चूल्हे', 70, 180, 48, fadeA(t, A(32.1)), C.saffron) },
  { v: 34.8, k: 'gfx', tr: 'zoom', fn: G_slam({ bg: 'S09_01', at: 39.1, text: 'ऑपरेशन ऊर्जा सुरक्षा', size: 140, glow: 'rgba(255,153,51,.9)', col: '#fff', cue: 'boom', pre: 'मिशन को मिला एक नाम', preAt: 37.3 }) },
], [[3.7, 'मार्च 2026', 17.0], [17.2, '16 मार्च 2026', 28.5]]);
// ---------------- S10 ----------------
scene(OFF.S10, DUR.S10, () => [
  { v: -.4, k: 'img', img: 'S10_02', fx: ['dust', 'leak'], mv: 0, over: t => txt('भारतीय नाविक', W / 2, 220, 96, '#fff', { a: fadeA(t, A(3.4)), glow: 'rgba(255,153,51,.7)' }) },
  { v: 6.6, k: 'gfx', tr: 'zoom', fn: G_crew() },
  { v: 11.4, k: 'map', tr: 'zoom', cam: K([11.4, 53.5, 26.8, 180], [19.9, 54.8, 26.6, 230]), layers: [
      ...[[50.6, 28.0], [51.6, 27.2], [52.6, 26.6], [53.4, 26.0], [54.6, 25.6], [50.0, 28.7], [52.0, 27.8], [55.2, 26.0], [53.0, 27.3], [51.0, 26.6]].map((p, i) => FN(t => { const a = fadeA(t, A(13.9 + i * .08)); if (a <= 0) return; const [x, y] = P(p); ctx.save(); ctx.globalAlpha = a; shipIcon(x, y, Math.sin(t * .5 + i) * .2 + (i % 2 ? 3.14 : 0), 15, (Math.floor(t * 2 + i) % 2) ? C.amber : '#fff'); ctx.restore(); })),
      TITLE('खाड़ी में फँसे जहाज़', 14.4, { y: 150, size: 62, box: true, col: C.amber }),
      MINES([[56.3, 26.6], [56.5, 26.4], [56.15, 26.45], [56.6, 26.6]], 17.9, { s: 16 }), LBL('आगे: बारूदी सुरंगें', [56.4, 26.5], 18.0, { size: 40, box: true, col: C.red, dx: 140, dy: -110, cue: false, dot: false }),
      RING([57.3, 25.6], 19.5, () => kmPx(90, 25.6), { col: C.blue }), LBL('पीछे: घेराबंदी', [57.3, 25.6], 19.6, { size: 40, box: true, col: C.blue, dx: 120, dy: 120, dot: false, cue: false }) ] },
  { v: 19.9, k: 'img', img: 'S10_01', fx: ['dust'], mv: 5, tr: 'fade', over: t => txt('हफ़्तों तक... बस इंतज़ार', W / 2, 200, 70, '#fff', { a: fadeA(t, A(22.4)) }) },
  { v: 24.2, k: 'img', img: 'S10_03', fx: ['glowpulse'], mv: 0, tr: 'zoom', over: t => { const d = t - A(25.5); if (d > 0) { for (let k = 0; k < 3; k++) { const pr = (d / 1.2 + k / 3) % 1; ctx.save(); ctx.globalAlpha = (1 - pr) * .7; ctx.strokeStyle = '#bfe3ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H / 2, 60 + pr * 300, 0, 7); ctx.stroke(); ctx.restore(); } } } },
]);
SO = OFF.S10 + .4; cue('ring', 25.6, .5);
// ---------------- S11 ----------------
scene(OFF.S11, DUR.S11, () => [
  { v: -.4, k: 'map', cam: K([-.4, 48, 25.5, 85], [17.9, 47.5, 25, 90]), layers: [
      TITLE('क्या कोई रास्ता है?', -.2, { y: 150, size: 70, box: true, col: C.cyan, v1: 4.8 }),
      HL('Saudi Arabia', 5.3, '#a06a20'), HL('United Arab Emirates', 12.7, '#a06a20'),
      LBL('होर्मुज़', STR, -.2, { size: 40, dy: -60, cue: false }), BARRIER([56.25, 26.95], [56.48, 26.25], 1.0, {}),
      PATH([ABQAIQ, [46, 25.2], [42, 24.6], YANBU], 6.7, 4.2, { col: C.green, w: 9, head: true }), LBL('लाल सागर', [37.2, 22.0], 10.1, { size: 46, dot: false, dy: 0 }), PULSE(YANBU, 10.9, { col: C.green }),
      LBL('सऊदी पाइपलाइन', [44, 24.9], 8.0, { size: 40, box: true, col: C.green, dot: false, dy: -60, cue: false }),
      PATH([HABSHAN, [55.0, 24.6], FUJAIRAH], 14.8, 2.6, { col: C.green, w: 9, head: true }), PULSE(FUJAIRAH, 17.3, { col: C.green }),
      LBL('यूएई पाइपलाइन', [54.5, 24.0], 15.2, { size: 40, box: true, col: C.green, dot: false, dx: 80, dy: 70, cue: false }) ] },
  { v: 17.9, k: 'img', img: 'S11_01', fx: ['dust'], mv: 2, tr: 'zoom' },
  { v: 19.4, k: 'gfx', fn: G_bars() },
  { v: 24.5, k: 'map', tr: 'zoom', cam: K([24.5, 79, 18, 85], [31.1, 79.5, 15.5, 115]), layers: [
      HL('India', 24.6, C.saffron),
      LBL('विशाखापत्तनम', VIZAG, 27.7, { size: 44, box: true, col: C.saffron, dx: 140, dy: -80 }), LBL('मंगलुरु', MANGALURU, 29.2, { size: 44, box: true, col: C.saffron, dx: -200, dy: 60 }), LBL('पादुर', PADUR, 30.0, { size: 44, box: true, col: C.saffron, dx: -200, dy: -60 }),
      TITLE('ज़मीन के नीचे तेल भंडार', 31.0, { y: 150, size: 60, box: true, col: C.amber }) ] },
  { v: 31.6, k: 'img', img: 'S11_03', fx: ['dust'], mv: 0, tr: 'zoom' },
  { v: 35.4, k: 'gfx', fn: G_gauge() },
]);
// ---------------- S12 ----------------
scene(OFF.S12, DUR.S12, () => [
  { v: -.4, k: 'gfx', fn: G_cycle() },
  { v: 6.7, k: 'gfx', tr: 'flash', fn: G_slam({ at: 12.0, text: 'कड़वा सबक़', size: 190, pre: '2026 ने भारत को दिया...', preAt: 8.3, tint: '#140808' }) },
  { v: 13.8, k: 'map', tr: 'zoom', cam: K([13.8, 64, 23, 85], [19.6, 58, 25.5, 170]), layers: [
      HL('India', 0, '#6a4a10'), PATH(ROUTE_IN.slice().reverse(), 14.0, 2.5, { col: C.amber, w: 7 }),
      FN(t => { const t0 = A(18.3); if (t < A(15.5)) return; const [x, y] = P(STR); const a = clamp((t - A(15.5)) / .4); const cl = eout(clamp((t - t0) / .3));
        ctx.save(); ctx.globalAlpha = a; ctx.translate(x + 60, y - 120); ctx.strokeStyle = C.red; ctx.lineWidth = 12; ctx.shadowColor = C.red; ctx.shadowBlur = 25;
        ctx.beginPath(); ctx.arc(0, -40 - (1 - cl) * 30, 38, Math.PI, 0); ctx.stroke(); ctx.fillStyle = C.red; rrect(-55, -40, 110, 90, 14); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.restore(); }),
      TITLE('हमारी चाबी, किसी और के हाथ में', 17.4, { y: 150, size: 60, box: true }) ] },
  { v: 19.6, k: 'map', tr: 'zoom', cam: K([19.6, 70, 18, 60], [25.5, 74, 18, 55]), layers: [
      HL('India', 19.7, C.saffron),
      ...[[[40, 0]], [[50, -2]], [[94, 5]], [[60, 44]], [[33, 30]]].map(([p], i) => ARC(MUMBAI, p, 22.6 + i * .25, 1.2, { col: C.green, bend: i % 2 ? .2 : -.2, cue: i === 0 })),
      TITLE('तेल के नए ठिकाने', 22.8, { y: 150, size: 64, box: true, col: C.green }) ] },
  { v: 25.5, k: 'img', img: 'S12_02', fx: ['leak'], mv: 2, tr: 'whip', over: t => chip('सौर ऊर्जा', 70, 180, 50, fadeA(t, A(25.9)), C.amber) },
  { v: 28.3, k: 'img', img: 'S12_03', fx: ['glowpulse'], mv: 3, over: t => chip('इलेक्ट्रिक गाड़ियाँ', 70, 180, 50, fadeA(t, A(28.6)), C.cyan) },
  { v: 30.4, k: 'img', img: 'S12_04', fx: ['leak', 'dust'], mv: 2 },
  { v: 32.9, k: 'img', img: 'S12_01', fx: ['leak', 'dust'], mv: 0, tr: 'zoom', over: t => { txt('असली आज़ादी...', W / 2, 330, 80, '#fff', { a: fadeA(t, A(31.5) + 1.4) }); txt('ऊर्जा की भी', W / 2, 470, 110, '#ffd27a', { a: fadeA(t, A(35.1)), glow: 'rgba(255,170,60,.9)' }); } },
]);
// ---------------- S13 ----------------
scene(OFF.S13, DUR.S13, () => [
  { v: -.4, k: 'map', cam: K([-.4, 56.42, 26.6, 900], [.6, 56.42, 26.6, 1100]), layers: [MEASURE([56.47, 26.40], [56.40, 26.78], -.3, '', { num: 33, unit: ' किमी', dur: .8, lx: 230, size: 72 })] },
  { v: .6, k: 'map', tr: 'flash', cam: K([.6, 72.9, 19.1, 2600], [3.2, 72.92, 19.1, 3200]), layers: [
      HL('India', 0, '#3a2a10'),
      MEASURE(MUMBAI, THANE, 1.8, '', { num: 33, unit: ' किमी', dur: .8, lx: 260, size: 60 }),
      LBL('मुंबई', MUMBAI, .7, { size: 48, dx: -150, dy: 30, cue: false }), LBL('ठाणे', THANE, 2.5, { size: 48, dx: 140, dy: -30, cue: false }) ] },
  { v: 3.2, k: 'img', img: 'S13_01', fx: ['leak', 'dust'], mv: 0, tr: 'zoom' },
  { v: 6.9, k: 'gfx', tr: 'whip', fn: G_toggle() },
  { v: 12.7, k: 'gfx', tr: 'zoom', fn: G_meter({ img: 'S13_03', at: 19.2 }) },
  { v: 20.4, k: 'img', img: 'S06_06', fx: ['embers', 'flicker'], mv: 5, tr: 'flash', over: t => txt('एक पूरी जंग की कहानी', W / 2, 220, 80, '#fff', { a: fadeA(t, A(20.6)), glow: 'rgba(255,90,30,.8)' }) },
]);
// ---------------- S14 ----------------
scene(OFF.S14, DUR.S14, () => [{ v: -.4, k: 'gfx', tr: 'fade', fn: G_subscribe() }]);
}
// ripple wrapper (built lazily per shot)
function G_rip(t, sh) { sh._r(t, sh); }

// SFX cues on scene starts and image cuts
function autoCues() {
  for (const s of SHOTS) { if (s.tr === 'flash') CUES.push({ t: +s.s.toFixed(3), type: 'boom', vol: .6 }); else if (s.tr === 'whip') CUES.push({ t: +(s.s - .1).toFixed(3), type: 'whoosh', vol: .7 }); else if (s.tr === 'zoom') CUES.push({ t: +(s.s - .15).toFixed(3), type: 'swoosh', vol: .45 }); }
}
