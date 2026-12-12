// "GUESS KARO!" game-show theme for brokerage-views reels: night stadium stage (3D, code-built) + card flip reveal.
// Frames for preview: t in [0,1) hook, [1,2) guess, [2,3) reveal, [3,4) final score.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mascot } from '/engine/mascot.js';

const W = 1080, H = 1920;
const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
const R = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(1); R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.9;
const sc = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(52, W / H, 0.5, 2000);
sc.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.25;
const skyC = document.createElement('canvas'); skyC.width = 16; skyC.height = 512; { const g = skyC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#020314'); gr.addColorStop(0.6, '#0b1240'); gr.addColorStop(1, '#1a0b3a'); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); }
sc.background = new THREE.CanvasTexture(skyC); sc.background.colorSpace = THREE.SRGBColorSpace;
sc.fog = new THREE.FogExp2('#0a0f33', 0.004);
sc.add(new THREE.HemisphereLight('#8ea2ff', '#120a2a', 0.5));
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
const glow = (c, i = 3) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i });
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// stage
const stage = new THREE.Mesh(new THREE.CylinderGeometry(34, 36, 3, 96), new THREE.MeshPhysicalMaterial({ color: '#0b1020', roughness: 0.15, metalness: 0.6, clearcoat: 1 }));
stage.position.y = 1.5; sc.add(stage);
[[35.2, '#f4cf6a', 4], [26, '#22d3ee', 3], [16, '#e879f9', 3]].forEach(([r, c, i]) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45, 12, 160), glow(c, i)); ring.rotation.x = Math.PI / 2; ring.position.y = 3.05; sc.add(ring); });
const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ color: '#0d1430', roughness: 0.6 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
// stands + crowd (instanced)
const crowdGeo = new THREE.SphereGeometry(0.9, 8, 6), crowd = new THREE.InstancedMesh(crowdGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 5200);
const m4 = new THREE.Matrix4(), col = new THREE.Color(); let k = 0;
const flashes = [];
for (let row = 0; row < 16; row++) {
  const r = 80 + row * 5.2, y = 4 + row * 3.6, n = Math.floor(r * 2.1);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(r + 2.5, r + 2.5, 3.6, 120, 1, true, Math.PI * 0.05, Math.PI * 1.9), new THREE.MeshStandardMaterial({ color: row % 2 ? '#141a3c' : '#1b2350', side: THREE.DoubleSide }));
  step.position.set(0, y - 1.6, -10); sc.add(step);
  for (let i = 0; i < n && k < 5200; i++) {
    const a = Math.PI * 0.05 + (i / n) * Math.PI * 1.9 + Math.PI / 2; if (Math.sin(a) > 0.6 && row < 3) continue;
    m4.makeTranslation(Math.cos(a) * r, y + 1, -10 - Math.sin(a) * r * -1);
    crowd.setMatrixAt(k, m4); col.setHSL(rnd(), 0.55, 0.35 + rnd() * 0.2); crowd.setColorAt(k, col); k++;
    if (rnd() < 0.04) flashes.push([Math.cos(a) * r, y + 2.6, -10 + Math.sin(a) * r]);
  }
}
crowd.count = k; sc.add(crowd);
const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 6, 4), glow('#ffffff', 6), flashes.length);
flashes.forEach((p, i) => { m4.makeTranslation(...p); fl.setMatrixAt(i, m4); }); sc.add(fl);
// floodlight towers
const beamMat = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
[[-95, -60], [95, -60], [-120, 30], [120, 30]].forEach(([x, z]) => {
  const tw = new THREE.Mesh(new THREE.BoxGeometry(2.5, 110, 2.5), new THREE.MeshStandardMaterial({ color: '#2a3158' })); tw.position.set(x, 55, z); sc.add(tw);
  const head = new THREE.Mesh(new THREE.BoxGeometry(18, 9, 2), glow('#f8fbff', 5)); head.position.set(x, 112, z); head.lookAt(0, 0, 0); sc.add(head);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(30, 150, 32, 1, true), beamMat); beam.position.set(x * 0.6, 60, z * 0.6); beam.lookAt(x, 112, z); beam.rotateX(Math.PI / 2); sc.add(beam);
});
// sweeping coloured spot beams from the stage
const sweeps = ['#22d3ee', '#e879f9', '#f4cf6a', '#22c55e'].map((c, i) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(9, 140, 24, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, -70, 0); m.position.set(-24 + i * 16, 3, -20); sc.add(m); return m;
});
// jumbotron
const jumboTex = tex(1600, 900, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#0b2545'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#f4cf6a'; x.lineWidth = 24; x.strokeRect(12, 12, w - 24, h - 24);
  for (let i = 0; i < 40; i++) { const hgt = 120 + Math.abs(Math.sin(i * 0.7)) * 520; const gg = x.createLinearGradient(0, h - hgt, 0, h); gg.addColorStop(0, i % 3 ? '#22d3ee' : '#f4cf6a'); gg.addColorStop(1, 'rgba(124,58,237,0.2)'); x.fillStyle = gg; x.fillRect(40 + i * 38.5, h - 40 - hgt, 26, hgt); }
});
const jumbo = new THREE.Mesh(new THREE.PlaneGeometry(80, 45), new THREE.MeshBasicMaterial({ map: jumboTex, color: '#d6d6d6' })); jumbo.position.set(0, 75, -95); sc.add(jumbo);
const jf = new THREE.Mesh(new THREE.BoxGeometry(84, 49, 2), new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.7, roughness: 0.3 })); jf.position.set(0, 75, -96.2); sc.add(jf);
// confetti
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 0.6), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, emissiveIntensity: 0.6 }), 700);
const confData = Array.from({ length: 700 }, () => [(rnd() - 0.5) * 120, rnd() * 110, (rnd() - 0.5) * 120, rnd() * 6, rnd() * 6]);
confData.forEach((d, i) => { col.set(['#f4cf6a', '#22c55e', '#e879f9', '#22d3ee', '#ffffff'][i % 5]); conf.setColorAt(i, col); }); sc.add(conf);
const comp = new EffectComposer(R); comp.setSize(W, H); comp.addPass(new RenderPass(sc, cam)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.85, 0.6, 0.72)); comp.addPass(new OutputPass());
const q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(1, 1, 1);
function render3d(t, confettiOn) {
  cam.position.set(Math.sin(t * 0.3) * 10, 22 + Math.sin(t * 0.5) * 2, 92); cam.lookAt(0, 30, -30);
  sweeps.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i * 1.7) * 0.6; m.rotation.x = 0.25 + Math.cos(t * 1.1 + i) * 0.25; });
  confData.forEach((d, i) => { const y = confettiOn ? ((d[1] - t * 18) % 110 + 110) % 110 : -50; e.set(d[3] + t * 3, d[4] + t * 2, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(d[0], y, d[2]), q, sv); conf.setMatrixAt(i, m4); });
  conf.instanceMatrix.needsUpdate = true;
  comp.render();
}

// ---------- 2D overlay ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out'; document.body.appendChild(out);
const x = out.getContext('2d');
await Promise.all(['900', '800', '700', '600'].map(w => document.fonts.load(`${w} 40px Inter`))); await document.fonts.load('800 40px "JetBrains Mono"');
await document.fonts.load('40px "Noto Color Emoji"', '🎮🏭🏍️🎯👇🔔🔁🎤❓🟢⚪🟡🔥');
const logo = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = '/brand/logo-transparent.png'; });
const F = (w, s) => `${w} ${s}px Inter, "Noto Color Emoji", sans-serif`, MO = s => `800 ${s}px "JetBrains Mono", monospace`;
const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };
const fj = { ctx: x, overlays: [] };
const tl = await (await fetch('./timeline.json')).json(); const LN = tl.lines, T = tl.total, LS = i => LN[i].start, LE = i => LN[i].end;
const BR = LE(13) + 0.05;
await mascot(fj, { appear: -1, moods: [{ t0: -1, t1: LS(1), mood: 'wave' }, { t0: LS(1), t1: LS(13), mood: 'point' }, { t0: LS(13), t1: LS(13) + 2.4, mood: 'happy' }, { t0: LS(13) + 2.4, t1: 99, mood: 'thumbs' }], pos: () => ({ x: 930, y: 1452, s: 0.5 }) });
function pill(s, X, Y, z, fg, bg, k = 1) { x.save(); x.font = F(900, z); const w = x.measureText(s).width + z * 1.1; x.translate(X, Y); x.scale(k, k); x.shadowColor = 'rgba(0,0,0,0.4)'; x.shadowBlur = 24; rr(-w / 2, -z * 0.82, w, z * 1.64, z * 0.45); x.fillStyle = bg; x.fill(); x.shadowColor = 'transparent'; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 3); x.restore(); }
function scoreboard(b, a, n, hl) {
  rr(60, 1300, 760, 120, 26); x.fillStyle = 'rgba(2,6,23,0.9)'; x.fill(); x.strokeStyle = '#f4cf6a'; x.lineWidth = 4; x.stroke();
  [['BUY', b, '#22c55e'], ['ACC', a, '#f59e0b'], ['NEUTRAL', n, '#cbd5e1']].forEach(([l, v, c], i) => { const X = 175 + i * 255; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = F(800, 28); x.fillStyle = '#94a3b8'; x.fillText(l, X, 1335); x.font = F(900, 60); x.fillStyle = c; x.fillText(v, X, 1385); if (hl === l) { x.strokeStyle = c; x.lineWidth = 5; rr(X - 105, 1308, 210, 104, 20); x.stroke(); pill('+1', X + 90, 1300, 30, '#0b1020', c); } });
}
function chrome(n) {
  x.save(); rr(48, 56, 92, 92, 22); x.fillStyle = '#fff'; x.fill(); x.drawImage(logo, 250, 75, 755, 755, 58, 66, 72, 72); x.restore();
  x.font = F(900, 30); const t = '🎮 BROKERAGE GAME · NOV 2026'; const w = x.measureText(t).width + 40; rr(160, 72, w, 60, 30); x.fillStyle = '#f4cf6a'; x.fill(); x.fillStyle = '#0b2545'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(t, 180, 103);
  if (n) { x.font = MO(30); x.textAlign = 'right'; x.fillStyle = '#fff'; x.fillText(n, 1030, 103); }
  x.fillStyle = 'rgba(2,6,23,0.85)'; x.fillRect(0, 1700, W, 70); x.font = F(700, 24); x.fillStyle = '#cbd5e1'; x.textAlign = 'center'; x.fillText('Brokerage ki raay · hamari salah nahi · Not investment advice · Source: Business Standard', 540, 1736);
  [['🔔 FOLLOW', '#f4cf6a', 330], ['🔁 REPOST', '#ffffff', 700]].forEach(([l, c, X]) => { x.font = F(900, 38); const w2 = x.measureText(l).width + 60; rr(X - w2 / 2, 1590, w2, 72, 36); x.fillStyle = c; x.fill(); x.fillStyle = '#0b1020'; x.fillText(l, X, 1628); });
}
function caption(s) { x.font = F(800, 44); const w = x.measureText(s).width + 60; rr(540 - w / 2, 1470, w, 80, 20); x.fillStyle = 'rgba(17,19,26,0.94)'; x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(s, 540, 1512); }
function card(c, flip, reveal) { // flip: 0..1 rotation (0 = front), reveal: rating or null
  const sx = Math.abs(Math.cos(flip * Math.PI)); x.save(); x.translate(540, 820); x.scale(Math.max(sx, 0.02), 1); x.translate(-540, -820);
  const g = x.createLinearGradient(110, 430, 970, 1210); g.addColorStop(0, '#fff7d6'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#ffe7a3');
  x.shadowColor = 'rgba(244,207,106,0.7)'; x.shadowBlur = 60; rr(130, 430, 820, 780, 44); x.fillStyle = g; x.fill(); x.shadowColor = 'transparent';
  x.lineWidth = 12; x.strokeStyle = '#d4a62c'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#ffffff'; rr(150, 450, 780, 740, 34); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '120px "Noto Color Emoji"'; x.fillText(c.icon, 540, 560);
  x.font = MO(54); const tw = x.measureText(c.sym).width + 50; rr(540 - tw / 2, 650, tw, 76, 16); x.fillStyle = '#0b2545'; x.fill(); x.fillStyle = '#f4cf6a'; x.fillText(c.sym, 540, 690);
  x.font = F(900, 64); x.fillStyle = '#0b2545'; x.fillText(c.name, 540, 790);
  x.font = F(700, 30); x.fillStyle = '#64748b'; x.fillText(c.sector + ' · ' + c.broker, 540, 845);
  if (!reveal) { x.font = F(900, 170); x.fillStyle = '#0b2545'; x.fillText('?', 540, 1030); x.font = F(800, 34); x.fillStyle = '#b45309'; x.fillText('BUY ya NEUTRAL? 🤔', 540, 1150); }
  else { const C = { BUY: ['#16a34a', '#dcfce7'], NEUTRAL: ['#64748b', '#f1f5f9'], ACCUMULATE: ['#d97706', '#fef3c7'] }[reveal]; x.save(); x.translate(540, 1000); x.rotate(-0.07); x.font = F(900, reveal.length > 7 ? 76 : reveal.length > 4 ? 96 : 120); const sw = x.measureText(reveal).width + 90; rr(-sw / 2, -95, sw, 190, 30); x.fillStyle = C[1]; x.fill(); x.lineWidth = 12; x.strokeStyle = C[0]; x.stroke(); x.fillStyle = C[0]; x.fillText(reveal, 0, 8); x.restore(); x.font = F(800, 34); x.fillStyle = '#0b2545'; x.fillText(`Target ₹${c.target} · ${c.date}`, 540, 1150); }
  x.restore();
}

const CARDS = [
 { icon: '✈️', sym: 'INDIGO', name: 'IndiGo', sector: 'Aviation', broker: 'Anand Rathi', r: 'BUY', target: '5,720', date: '26 Nov' },
 { icon: '💊', sym: 'ZYDUSLIFE', name: 'Zydus Lifesciences', sector: 'Pharma', broker: 'Motilal Oswal', r: 'NEUTRAL', target: '1,280', date: '27 Nov' },
 { icon: '🏭', sym: 'TATASTEEL', name: 'Tata Steel', sector: 'Metal', broker: 'Emkay', r: 'BUY', target: '210', date: '23 Nov' },
 { icon: '⛏️', sym: 'HINDZINC', name: 'Hindustan Zinc', sector: 'Metal', broker: 'Motilal Oswal', r: 'NEUTRAL', target: '600', date: '17 Nov' },
 { icon: '🏍️', sym: 'EICHERMOT', name: 'Eicher Motors', sector: 'Auto', broker: 'Motilal Oswal', r: 'NEUTRAL', target: '7,420', date: '16 Nov' },
 { icon: '🚗', sym: 'TMPV', name: 'Tata Motors PV', sector: 'Auto', broker: 'Elara Capital', r: 'ACCUMULATE', target: '314', date: '16 Nov' },
 { icon: '⚡', sym: 'TATAPOWER', name: 'Tata Power', sector: 'Power', broker: 'Elara Capital', r: 'BUY', target: '485', date: '12 Nov' },
 { icon: '🚜', sym: 'M&M', name: 'Mahindra & Mahindra', sector: 'Auto', broker: 'Motilal Oswal', r: 'BUY', target: '3,850', date: '6 Nov' },
 { icon: '📡', sym: 'BHARTIARTL', name: 'Bharti Airtel', sector: 'Telecom', broker: 'JM Financial', r: 'BUY', target: '2,410', date: '6 Nov' },
 { icon: '🛡️', sym: 'BEL', name: 'Bharat Electronics', sector: 'Defence', broker: 'Motilal Oswal', r: 'BUY', target: '540', date: '4 Nov' },
 { icon: '🏦', sym: 'BANKBARODA', name: 'Bank of Baroda', sector: 'Bank', broker: 'Motilal Oswal', r: 'NEUTRAL', target: '270', date: '2 Nov' },
 { icon: '⛽', sym: 'RELIANCE', name: 'Reliance Industries', sector: 'Oil & Gas', broker: 'Emkay', r: 'BUY', target: '1,550', date: '2 Nov' },
];
const revealAt = i => { const w = LN[i + 1].words; return w[w.length - 1].s - 0.05; };
const cardEnd = j => (j < 11 ? LS(j + 2) - 0.1 : LE(12) + 0.2);
const prg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ebk = v => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
function cardAnim(c, t, i) { // slide in, '?' until reveal, quick flip, stamp
  const s0 = LS(i + 1) - 0.12, rv = revealAt(i), e0 = cardEnd(i);
  const inK = ebk(prg(t, s0, s0 + 0.22)), outK = prg(t, e0 - 0.12, e0 + 0.05);
  const fk = prg(t, rv - 0.16, rv + 0.06);
  x.save(); x.translate((1 - inK) * 900 - outK * 1100, 0);
  const shown = t >= rv - 0.05 ? c.r : null;
  card(c, fk < 1 ? fk : 0, shown);
  x.restore();
}
function counts(t) { const n = { BUY: 0, ACCUMULATE: 0, NEUTRAL: 0 }; let last = null; CARDS.forEach((c, i) => { if (t >= revealAt(i)) { n[c.r]++; if (t < revealAt(i) + 0.8) last = c.r; } }); return [n, last]; }
window.DUR = T;
window.renderFrame = t => {
  const live = t >= LS(1) - 0.1 && t < LE(12) + 0.2, fin = t >= LS(13), brand = t >= BR;
  render3d(t, t >= revealAt(0));
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(glc, 0, 0); x.textBaseline = 'middle';
  const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(2,3,20,0.45)'); v.addColorStop(0.25, 'rgba(2,3,20,0)'); v.addColorStop(0.75, 'rgba(2,3,20,0)'); v.addColorStop(1, 'rgba(2,3,20,0.7)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  const [n, last] = counts(t); const hl = last === 'ACCUMULATE' ? 'ACC' : last;
  let ci = -1;
  if (t < LS(1) - 0.1) {
    pill('⚡ 12 SHARES · 30 SEC', 540, 300, 80, '#0b2545', '#f4cf6a', 1 + 0.03 * Math.sin(t * 7));
    pill('Brokerage ne kya bola?', 540, 430, 54, '#ffffff', '#7c3aed');
    pill('🎮 GUESS KARO!', 540, 545, 58, '#ffffff', '#e11d48', 1 + 0.05 * Math.sin(t * 9));
    caption('Guess karo: BUY ya NEUTRAL? 🤔');
  }
  if (live) {
    ci = Math.max(0, CARDS.findIndex((c, j) => t < cardEnd(j))); const c = CARDS[ci];
    const rev = t >= revealAt(ci) - 0.05;
    pill(`${ci + 1} / 12 · ${rev ? 'REVEAL! 🔥' : 'AAPKA GUESS? 🤔'}`, 540, 300, 50, rev ? '#0b2545' : '#ffffff', rev ? '#22c55e' : '#e11d48');
    cardAnim(c, t, ci); caption(`${c.name}: ${c.broker}${rev ? ' → ' + c.r : '…?'}`);
  }
  if (live || fin) scoreboard(n.BUY, n.ACCUMULATE, n.NEUTRAL, hl);
  if (fin && !brand) {
    pill('FINAL SCORE 🏆', 540, 300, 80, '#0b2545', '#f4cf6a', ebk(prg(t, LS(13), LS(13) + 0.4)));
    [['7', 'BUY', '#22c55e'], ['1', 'ACCUMULATE', '#f59e0b'], ['4', 'NEUTRAL', '#cbd5e1']].forEach(([nn, l, c], i) => {
      const k = ebk(prg(t, LS(13) + 0.2 + i * 0.25, LS(13) + 0.6 + i * 0.25)); if (k <= 0) return; const Y = 520 + i * 190;
      x.save(); x.translate(540, Y); x.scale(k, k); x.translate(-540, -Y); rr(170, Y - 75, 740, 150, 30); x.fillStyle = 'rgba(2,6,23,0.95)'; x.fill(); x.strokeStyle = c; x.lineWidth = 5; x.stroke();
      x.font = F(900, 100); x.fillStyle = c; x.textAlign = 'left'; x.fillText(nn, 230, Y + 6); x.font = F(900, 56); x.fillText(l, 360, Y + 4); x.restore();
    });
    if (t > LS(13) + 2.0) pill('Aapke kitne guess sahi? 🎯 8/12?', 540, 1160, 46, '#ffffff', '#e11d48', ebk(prg(t, LS(13) + 2.0, LS(13) + 2.4)));
    caption('Comment mein score likho! 👇');
  }
  if (!brand) { chrome(live ? `${ci + 1} / 12` : ''); fj.overlays.forEach(o => { x.save(); o(t); x.restore(); }); }
  else {
    const k = prg(t, BR, BR + 0.2); x.globalAlpha = k; x.fillStyle = '#0b2545'; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    const s = ebk(prg(t, BR + 0.05, BR + 0.45)); x.save(); x.translate(540, 820); x.scale(s, s); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 270, 0, 7); x.fill(); x.drawImage(logo, -240, -240, 480, 480); x.restore();
    pill('🔔 Follow Finance Junction', 540, 1220, 56, '#0b2545', '#f4cf6a', ebk(prg(t, BR + 0.25, BR + 0.6)));
  }
};
renderFrame(0); window.READY = true;
