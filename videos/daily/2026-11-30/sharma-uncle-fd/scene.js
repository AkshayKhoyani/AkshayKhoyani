// Story reel: "Sharma Uncle ki FD" (Sharma Uncle, Chintu, Junction Bhai). Fictional story, example numbers.
// 3D clay town: bank street (day) -> hospital (night, ambulance lights) -> bank (day). 2D cast + story cards.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { character } from '/engine/cast.js';
import { engagement, isOn } from '/engine/engage.js';

const W = 1080, H = 1920;
const tl = await (await fetch('./timeline.json')).json();
const LN = tl.lines, LS = i => LN[i].start, LE = i => LN[i].end, T = tl.total;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pr = (t, a, b) => cl((t - a) / (b - a));
const eo = v => 1 - Math.pow(1 - v, 3), eio = v => v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
const eb = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const BRAND = LE(7) + 0.05;
const HOSP0 = LS(3) - 0.25, HOSP1 = LS(6) - 0.2; // hospital part of the story

// ---------- 3D ----------
const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
const R = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, 0.5, 1500);
sc.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.3;
const skyTex = (a, b) => { const c = document.createElement('canvas'); c.width = 16; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 16, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const DAY = skyTex('#9ad7ff', '#fff3e6'), NIGHT = skyTex('#0b1033', '#3b1d5e');
sc.fog = new THREE.Fog('#ffe9dc', 160, 460);
const hemi = new THREE.HemisphereLight('#fff5ec', '#f4b8a0', 1.0); sc.add(hemi);
const sun = new THREE.DirectionalLight('#fff1e6', 2.2); sun.position.set(70, 120, 90); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 160, bottom: -160, far: 600 }); sc.add(sun);
let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
const C = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.55, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.2 });
const glow = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const box = (w, h, d, m, x, y, z, r = 1.5) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; sc.add(o); return o; };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const signTex = (txt, bg, fg) => tex(1024, 205, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#f4cf6a'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); x.font = '900 110px Inter, "Noto Color Emoji"'; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 6); });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 900), C('#f7d6c4')); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 30), C('#efe3d3')); road.rotation.x = -Math.PI / 2; road.position.set(80, 0.05, -20); sc.add(road);
const cols = ['#fda4af', '#fcd34d', '#93c5fd', '#86efac', '#c4b5fd', '#fdba74'];
for (let i = 0; i < 60; i++) { const x = -150 + rnd() * 460, z = -90 - rnd() * 200, h = 10 + rnd() * 22, w = 12 + rnd() * 8; box(w, h, w, C(cols[i % 6]), x, h / 2, z, 2.4); const r = new THREE.Mesh(new THREE.SphereGeometry(w * 0.55, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), C('#ffffff')); r.position.set(x, h, z); sc.add(r); }
// bank
box(46, 26, 16, C('#e0f2fe'), 0, 13, -50, 2); box(50, 3, 18, C('#1e3a8a'), 0, 27.5, -50, 1);
for (let i = -2; i <= 2; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 20, 16), C('#ffffff')); c.position.set(i * 9, 10, -40.5); c.castShadow = true; sc.add(c); }
const bankSign = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), new THREE.MeshBasicMaterial({ map: signTex('BANK · FD 🏦', '#0b2545', '#f4cf6a'), color: '#e6e6e6' })); bankSign.position.set(0, 34, -41.5); sc.add(bankSign);
// hospital (x = 200)
const HX = 200;
box(54, 34, 18, C('#ffffff'), HX, 17, -50, 2); box(58, 3, 20, C('#ef4444'), HX, 35.5, -50, 1);
for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) box(6, 5, 1, glow('#bae6fd', 0.6), HX - 20 + c * 10, 10 + r * 8, -40.6, 0.5);
const cross = new THREE.Group(); cross.add(box(4, 14, 2, glow('#ef4444', 2.5), 0, 0, 0, 0.5)); cross.add(box(14, 4, 2, glow('#ef4444', 2.5), 0, 0, 0, 0.5)); cross.position.set(HX, 46, -42); sc.add(cross);
const hospSign = new THREE.Mesh(new THREE.PlaneGeometry(44, 8), new THREE.MeshBasicMaterial({ map: signTex('HOSPITAL 🏥', '#b91c1c', '#ffffff'), color: '#e6e6e6' })); hospSign.position.set(HX, 30, -40.4); sc.add(hospSign);
const amb = new THREE.Group(); amb.add(box(22, 10, 10, C('#ffffff'), 0, 6, 0, 1.6)); amb.add(box(8, 6, 9.6, C('#ffffff'), 13, 4, 0, 1.2)); amb.add(box(22, 1.6, 10.2, C('#ef4444'), 0, 6, 0, 0.3));
[[-7, 0], [7, 0], [13, 0]].forEach(([x]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 11, 16), C('#1f2937')); w.rotation.x = Math.PI / 2; w.position.set(x, 1.8, 0); amb.add(w); });
const sirenR = box(3, 1.6, 3, glow('#ef4444', 6), 0, 0, 0, 0.4), sirenB = box(3, 1.6, 3, glow('#3b82f6', 6), 0, 0, 0, 0.4);
sc.remove(sirenR); sc.remove(sirenB); sirenR.position.set(-3, 12, 0); sirenB.position.set(3, 12, 0); amb.add(sirenR, amb.add(sirenB) && sirenB);
amb.position.set(HX - 30, 0, -22); amb.traverse(o => o.castShadow = true); sc.add(amb);
const sirenL = new THREE.PointLight('#ef4444', 0, 80); sirenL.position.set(HX - 30, 14, -22); sc.add(sirenL);
function render3d(t) {
  const toH = eio(pr(t, HOSP0 - 0.5, HOSP0 + 0.4)), back = eio(pr(t, HOSP1 - 0.4, HOSP1 + 0.5)), k = toH * (1 - back);
  const cx = HX * k, drift = Math.sin(t * 0.3) * 6;
  cam.position.set(cx + drift, 24, 78 - 6 * pr(t, 0, T)); cam.lookAt(cx, 18, -45);
  const night = k; sc.background = night > 0.5 ? NIGHT : DAY; sc.fog.color.set(night > 0.5 ? '#1e1446' : '#ffe9dc');
  hemi.intensity = 1.0 - 0.65 * night; sun.intensity = 2.2 - 1.8 * night; R.toneMappingExposure = 0.85 - 0.15 * night;
  const fl = Math.floor(t * 6) % 2; sirenR.material.emissiveIntensity = night > 0.3 ? (fl ? 8 : 0.5) : 0.3; sirenB.material.emissiveIntensity = night > 0.3 ? (fl ? 0.5 : 8) : 0.3;
  sirenL.color.set(fl ? '#ef4444' : '#3b82f6'); sirenL.intensity = night > 0.3 ? 900 : 0;
  R.render(sc, cam);
}

// ---------- 2D ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out'; document.body.appendChild(out);
const x = out.getContext('2d');
await Promise.all(['900', '800', '700', '600'].map(w => document.fonts.load(`${w} 40px Inter`)));
await document.fonts.load('40px "Noto Color Emoji"', '😎🏦🏥💔📋✅❌👇🔔🔁👆💸🛡️⏳');
const logo = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = '/brand/logo-transparent.png'; });
const F = (w, s) => `${w} ${s}px Inter, "Noto Color Emoji", sans-serif`;
const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
function pill(text, X, Y, size, fg, bg, s = 1, maxW = 1000) {
  if (s <= 0) return; x.save(); x.font = F(900, size); const w = x.measureText(text).width + size * 1.1, k = Math.min(1, maxW / w);
  x.translate(X, Y); x.scale(s * k, s * k); x.shadowColor = 'rgba(0,0,0,0.25)'; x.shadowBlur = 24; x.shadowOffsetY = 8;
  rr(-w / 2, -size * 0.85, w, size * 1.7, size * 0.4); x.fillStyle = bg; x.fill(); x.shadowColor = 'transparent';
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, 4); x.restore();
}
const fj = { ctx: x, overlays: [] };
const speaks = who => LN.map((l, i) => l.who === who ? [l.start, LS(i) + (l.audio || (l.end - l.start)) + 0.05] : null).filter(Boolean);
const mood = table => table.map(([i, m]) => ({ t0: LS(i) - 0.1, t1: LN[i + 1] ? LS(i + 1) - 0.1 : T + 1, mood: m }));
const JB = { name: 'Junction Bhai', skin: 'wheat', hair: 'swoop', hairC: '#2a1b12', outfit: 'blazer', main: '#0b2545', inner: '#ffffff', tie: '#d4a62c', specs: 'square', moustache: 'thin' };
const slide = (t, tin, tout, X, from) => { const a = eo(pr(t, tin, tin + 0.35)), b = pr(t, tout - 0.3, tout); return X + (from - X) * (1 - a) + (from - X) * b; };
await character(fj, { who: 'sharma', speaks: speaks('U'), appear: -1, pos: t => ({ x: 250, y: 1450, s: 0.78 }), moods: mood([[0, 'happy'], [1, 'talk'], [2, 'happy'], [3, 'shock'], [4, 'worried'], [5, 'worried'], [6, 'think'], [7, 'thumbs']]) });
await character(fj, { who: 'chintu', speaks: speaks('C'), appear: -1, pos: t => ({ x: t < LS(5) - 0.2 ? slide(t, -1, LS(5) - 0.2, 840, 1300) : slide(t, LS(7) - 0.3, 99, 840, 1300), y: 1450, s: 0.76, flip: true }), moods: mood([[0, 'talk'], [1, 'think'], [2, 'worried'], [3, 'shock'], [4, 'worried'], [7, 'point']]) });
await character(fj, { who: JB, speaks: speaks('J'), appear: -1, pos: t => ({ x: t >= LS(5) - 0.2 && t < LS(7) - 0.2 ? slide(t, LS(5) - 0.2, LS(7) - 0.2, 840, 1300) : 1400, y: 1450, s: 0.8, flip: true }), moods: mood([[5, 'talk'], [6, 'point']]) });
// captions with speaker label
const chunks = []; LN.forEach(L => { let cur = []; L.words.forEach((w, i) => { cur.push(w); const ch = cur.map(c => c.w).join(' ').length; if (cur.length >= 4 || ch >= 22 || (/[.,!?…:]$/.test(w.w) && cur.length >= 2) || i === L.words.length - 1) { cur.who = L.who; chunks.push(cur); cur = []; } }); });
chunks.forEach((c, i) => { c.s = c[0].s - 0.05; c.e = i + 1 < chunks.length ? Math.min(chunks[i + 1][0].s - 0.05, c[c.length - 1].e + 0.7) : c[c.length - 1].e + 0.5; });
const WHO = { U: ['SHARMA UNCLE', '#f59e0b'], C: ['CHINTU', '#a78bfa'], J: ['JUNCTION BHAI', '#38bdf8'] };
function captions(t) {
  const c = chunks.find(c => t >= c.s && t < c.e); if (!c || t > BRAND) return;
  x.font = F(800, 46); const sp = x.measureText(' ').width, ws = c.map(w => x.measureText(w.w).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (c.length - 1);
  const pw = tw + 60, X0 = 540 - pw / 2, Y = 1505; x.globalAlpha = Math.min(pr(t, c.s, c.s + 0.08), 1 - pr(t, c.e - 0.08, c.e));
  rr(X0, Y - 42, pw, 84, 20); x.fillStyle = 'rgba(17,19,26,0.94)'; x.fill(); x.strokeStyle = WHO[c.who][1]; x.lineWidth = 4; x.stroke();
  x.font = F(900, 24); x.fillStyle = WHO[c.who][1]; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(WHO[c.who][0], X0 + 18, Y - 58);
  x.font = F(800, 46); let cx = X0 + 30; c.forEach((w, i) => { x.fillStyle = t >= w.s ? '#ffffff' : '#6b7280'; x.fillText(w.w, cx, Y + 3); cx += ws[i] + sp; }); x.globalAlpha = 1;
}
function footer(t) {
  const Y = 1625, slot = Math.floor(t / 2.4) % 2, ph = (t % 2.4) / 2.4;
  [['🔔 FOLLOW', '#f4cf6a', 330, 0], ['🔁 REPOST', '#ffffff', 700, 1]].forEach(([l, bg, X, s]) => { const act = slot === s, pz = act && ph > 0.35 && ph < 0.5 ? 0.9 : 1; x.save(); x.translate(X, Y); x.scale(pz, pz); x.font = F(900, 38); const w = x.measureText(l).width + 60; x.shadowColor = act ? bg : 'rgba(0,0,0,0.3)'; x.shadowBlur = act ? 28 : 8; rr(-w / 2, -36, w, 72, 36); x.fillStyle = bg; x.fill(); x.shadowColor = 'transparent'; x.fillStyle = '#0b1020'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, 0, 3); x.restore(); });
  x.font = '58px "Noto Color Emoji"'; x.textAlign = 'center'; x.fillText('👆', (slot ? 700 : 330) + 55, Y + 56 - (ph > 0.35 && ph < 0.5 ? 0 : 14));
}
function chrome(t) {
  x.save(); rr(48, 56, 92, 92, 22); x.fillStyle = '#fff'; x.fill(); x.drawImage(logo, 250, 75, 755, 755, 58, 66, 72, 72); x.restore();
  x.font = '600 22px "JetBrains Mono", monospace'; const n = 'Kahani kaalpanik · example numbers · not advice'; const w = x.measureText(n).width + 26;
  rr(1032 - w, 84, w, 42, 10); x.fillStyle = 'rgba(255,255,255,0.86)'; x.fill(); x.fillStyle = '#475569'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(n, 1019, 105);
  x.fillStyle = 'rgba(0,0,0,0.1)'; x.fillRect(0, 0, W, 8); x.fillStyle = '#f59e0b'; x.fillRect(0, 0, W * cl(t / BRAND), 8);
}
// FD counter card
function fdCard(t, val, red, sub) {
  x.save(); rr(190, 330, 700, 300, 36); x.fillStyle = 'rgba(255,255,255,0.96)'; x.shadowColor = 'rgba(0,0,0,0.3)'; x.shadowBlur = 30; x.fill(); x.shadowColor = 'transparent';
  x.lineWidth = 6; x.strokeStyle = red ? '#dc2626' : '#16a34a'; x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(800, 34); x.fillStyle = '#64748b'; x.fillText('🏦 Sharma Uncle ki FD', 540, 385);
  x.font = F(900, 110); x.fillStyle = red ? '#dc2626' : '#0b2545'; x.fillText('₹' + Math.round(val).toLocaleString('en-IN'), 540, 480);
  x.font = F(700, 30); x.fillStyle = red ? '#dc2626' : '#16a34a'; x.fillText(sub, 540, 580); x.restore();
}
function beats(t) {
  // 0: hook + FD counting up
  if (t < LS(3) - 0.3) {
    const k = eo(pr(t, 0.0, 1.2)); pill('Sharma Uncle ki FD 🏦', 540, 230, 56, '#ffffff', '#0b2545');
    fdCard(t, 1000000 + 200000 * k, false, '20 saal ki bachat 😎');
    if (t > LS(1)) pill('Health insurance? 🤔', 540, 720, 50, '#0b2545', '#fde68a', eb(pr(t, LS(1), LS(1) + 0.35)));
    if (t > LS(2)) pill('"Mujhe kuch nahi hota!" 😎', 540, 830, 46, '#ffffff', '#7c3aed', eb(pr(t, LS(2), LS(2) + 0.35)));
  }
  // 3: hospital flash + bill
  if (t >= LS(3) - 0.3 && t < LS(6) - 0.2) {
    const fl = 1 - pr(t, LS(3) - 0.3, LS(3) + 0.2); if (fl > 0) { x.fillStyle = `rgba(239,68,68,${0.6 * fl})`; x.fillRect(0, 0, W, H); }
    pill('⏳ 3 mahine baad...', 540, 230, 54, '#ffffff', '#b91c1c', eb(pr(t, LS(3) - 0.2, LS(3) + 0.2)));
    if (t > LS(3) + 1.0) { const s = eb(pr(t, LS(3) + 1.0, LS(3) + 1.4)); x.save(); x.translate(540, 470); x.rotate(-0.05); x.scale(s, s); rr(-330, -120, 660, 240, 26); x.fillStyle = '#fff7ed'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#dc2626'; x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(800, 34); x.fillStyle = '#64748b'; x.fillText('🏥 SURGERY BILL', 0, -60); x.font = F(900, 100); x.fillStyle = '#dc2626'; x.fillText('₹5,00,000', 0, 30); x.restore(); }
    if (t > LS(4)) { const k = eio(pr(t, LS(5) + 0.2, LS(5) + 1.6)); fdCard(t, 1200000 - 500000 * k, true, k > 0.5 ? 'FD TOOTI 💔 (penalty bhi lag sakti hai)' : 'todni padegi?'); }
    if (t > LS(5) + 2.2) pill('Saal ka chhota sa premium = FD safe 🛡️', 540, 760, 40, '#0b2545', '#86efac', eb(pr(t, LS(5) + 2.2, LS(5) + 2.6)));
  }
  // 6: checklist
  if (t >= LS(6) - 0.2 && t < LS(7) - 0.1) {
    pill('📋 Health insurance lete waqt dekho', 540, 230, 44, '#ffffff', '#0b2545', eb(pr(t, LS(6) - 0.2, LS(6) + 0.2)));
    const items = [['cashless', 'Cashless hospital list'], ['waiting', 'Waiting period'], ['room', 'Room rent limit']];
    items.forEach(([k, s], i) => { const w = LN[6].words.find(w => w.w.toLowerCase().startsWith(k)); const at = w ? w.s : LS(6) + 1 + i; const a = eb(pr(t, at - 0.1, at + 0.3)); if (a <= 0) return;
      const Y = 400 + i * 150; x.save(); x.translate(540, Y); x.scale(a, a); rr(-400, -58, 800, 116, 28); x.fillStyle = 'rgba(255,255,255,0.96)'; x.fill(); x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '60px "Noto Color Emoji"'; x.fillText('✅', -370, 2); x.font = F(900, 50); x.fillStyle = '#0b2545'; x.fillText(s, -280, 4); x.restore(); });
  }
  // 7: CTA
  if (t >= LS(7) - 0.1 && t < BRAND) {
    pill('Aapke ghar mein health insurance hai?', 540, 300, 46, '#0b2545', '#ffffff', eb(pr(t, LS(7) - 0.1, LS(7) + 0.3)));
    [['✅ HAAN', '#16a34a', 330], ['❌ NAHI', '#dc2626', 750]].forEach(([s, c, X], i) => pill(s, X, 470, 70, '#ffffff', c, eb(pr(t, LS(7) + 0.3 + i * 0.2, LS(7) + 0.7 + i * 0.2)) * (1 + 0.04 * Math.sin(t * 8 + i))));
    x.font = '90px "Noto Color Emoji"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👇', 540, 640 + Math.sin(t * 8) * 12);
  }
}
function branding(t) {
  if (t < BRAND) return; const k = pr(t, BRAND, BRAND + 0.2);
  x.globalAlpha = k; x.fillStyle = '#0b2545'; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
  const s = eb(pr(t, BRAND + 0.05, BRAND + 0.45)); x.save(); x.translate(540, 800); x.scale(s, s); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 270, 0, 7); x.fill(); x.drawImage(logo, -240, -240, 480, 480); x.restore();
  pill('🔔 Follow Finance Junction', 540, 1220, 56, '#0b2545', '#f4cf6a', eb(pr(t, BRAND + 0.25, BRAND + 0.6)));
}
window.DUR = T;
window.renderFrame = t => {
  render3d(t);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(glc, 0, 0);
  beats(t);
  if (t < BRAND) fj.overlays.forEach(o => { x.save(); o(t); x.restore(); });
  const PLAN = [['like', LS(1), LS(1) + 2.0], ['follow', LS(4) + 0.1, LS(4) + 2.3], ['share', LS(5) + 4.6, LS(5) + 6.6, 'Parents ko SHARE ✈️'], ['comment', LS(7) + 1.0, LS(7) + 3.2], ['follow', BRAND + 0.3, T]];
  if (!isOn(t, PLAN, 'share')) captions(t); if (t < BRAND) chrome(t); branding(t);
  engagement(x, t, { total: T, plan: PLAN });
};
renderFrame(0); window.READY = true;
