// Today: the old paper share lies next to a phone with a trading app (Part 4 opener). Night desk, city bokeh.
import { PLUS, plusPost, flare, heroCoin } from './lib.js';
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, parchmentTex, std, phys, GOLD, glow, addCoins, mesh, cinematic, filmLook, ui, RoundedBoxGeometry } from './lib.js';

function screenTex() {
  return canvasTex(720, 1560, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1426'); g.addColorStop(1, '#0a0f1c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e8edf7'; x.font = '800 54px Inter'; x.fillText('Portfolio', 50, 190); x.fillStyle = '#7d8aa5'; x.font = '600 30px Inter'; x.fillText('Demo · udaharan', 50, 240);
    x.fillStyle = '#121c33'; x.beginPath(); x.roundRect(36, 290, w - 72, 600, 36); x.fill();
    // candles
    let v = 560; for (let i = 0; i < 24; i++) { const o = v, c = v + rnd(-40, 46); v = Math.max(360, Math.min(840, c)); const cx = 70 + i * 25, top = Math.min(o, v), bot = Math.max(o, v), up = v < o; x.fillStyle = up ? '#2ee07a' : '#ff5b4d'; x.fillRect(cx + 8, top - 18 - R() * 20, 3, bot - top + 36 + R() * 20); x.fillRect(cx, top, 18, Math.max(8, bot - top)); }
    x.strokeStyle = 'rgba(255,214,107,0.9)'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 24; i++) x.lineTo(78 + i * 25, 700 - i * 9 + Math.sin(i) * 30); x.stroke();
    for (let r = 0; r < 5; r++) { const y = 940 + r * 118; x.fillStyle = '#121c33'; x.beginPath(); x.roundRect(36, y, w - 72, 96, 26); x.fill(); x.fillStyle = ['#f2b632', '#2f6fdb', '#22a565', '#e2483d', '#9b6bff'][r]; x.beginPath(); x.arc(96, y + 48, 26, 0, 7); x.fill(); x.fillStyle = '#c9d3e6'; x.fillRect(146, y + 30, 200, 14); x.fillStyle = '#56637e'; x.fillRect(146, y + 56, 130, 10); x.fillStyle = r % 2 ? '#ff5b4d' : '#2ee07a'; x.beginPath(); x.roundRect(w - 200, y + 28, 130, 40, 20); x.fill(); }
    x.fillStyle = '#e8edf7'; x.font = '700 30px Inter'; x.fillText('9:41', 60, 70);
  });
}
export async function build(fj) {
  reseed(21);
  const { scene, camera } = fj;
  cinematic(fj, { exposure: 1.0, env: 0.35, fov: 30, bloom: [0], dof: [8.6, 0.005, 0.014], bg: '#05070c' });
  // desk
  mesh(scene, new T.BoxGeometry(16, 0.3, 10), std('#ffffff', { map: woodTex([70, 46, 30], { planks: 6, rep: [2, 1] }), r: 0.35, bump: grayTex(128, 40, [3, 2], true), bs: 0.4 }), [0, -0.15, 0]);
  // city bokeh behind (window)
  for (let i = 0; i < 160; i++) { const c = ['#ffcf7a', '#ff9e5a', '#9fc4ff', '#ffffff', '#ffd9a0'][i % 5]; halo(scene, [rnd(-22, 22), rnd(0.5, 14), rnd(-30, -18)], rnd(0.8, 2.6), c, rnd(0.35, 0.8)); }
  mesh(scene, new T.PlaneGeometry(80, 40), std('#0a1020', { r: 1 }), [0, 6, -34]);
  // phone
  const ph = new T.Group(); ph.position.set(0.6, 0.12, 0.6); ph.rotation.set(-Math.PI / 2 + 0.0, 0, -0.18); scene.add(ph);
  mesh(ph, new RoundedBoxGeometry(1.5, 3.1, 0.16, 6, 0.18), phys('#20242c', { m: 0.8, r: 0.3, cc: 1, ccr: 0.1 }));
  const scr = new T.MeshBasicMaterial({ map: screenTex(), toneMapped: false }); scr.color = new T.Color(1.15, 1.15, 1.15);
  mesh(ph, new T.PlaneGeometry(1.38, 2.98), scr, [0, 0, 0.081]).castShadow = false;
  mesh(ph, new T.PlaneGeometry(1.4, 3.0), phys('#ffffff', { r: 0.02, transparent: true, opacity: 0.08, cc: 1 }), [0, 0, 0.083]).castShadow = false;
  const sl = new T.RectAreaLight ? null : null;
  
  // old share certificate beside it
  const cert = parchmentTex((x, w, h) => { x.strokeStyle = '#6b4a22'; x.lineWidth = 10; x.strokeRect(46, 46, w - 92, h - 92); x.fillStyle = '#3a2410'; x.textAlign = 'center'; x.font = '700 120px Kalam'; x.fillText('Aandeel', w / 2, 260); x.font = '700 46px Kalam'; x.fillText('Amsterdam · 1602', w / 2, 340); x.strokeStyle = 'rgba(58,36,16,0.7)'; x.lineWidth = 3; for (let k = 0; k < 16; k++) { x.beginPath(); x.moveTo(150, 460 + k * 44); x.lineTo(w - 150 - R() * 60, 460 + k * 44); x.stroke(); } x.fillStyle = '#8f1d16'; x.beginPath(); x.arc(w - 220, h - 240, 80, 0, 7); x.fill(); });
  const cg = new T.PlaneGeometry(2.4, 3.3, 30, 40), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.pow(Math.abs(cp.getY(i)) / 1.65, 6) * 0.15); cg.computeVertexNormals(); cg.rotateX(-Math.PI / 2);
  mesh(scene, cg, std('#ffffff', { map: cert, r: 0.85, side: T.DoubleSide }), [-1.9, 0.02, -0.2], [0, 0.32, 0]);
  // coins + chai glass
  const gold = GOLD(); addCoins(scene, 8, i => [-1.2 + i * 0.01, 0.02 + i * 0.037, 2.0, 0, rnd(0, 6), 0], gold, 0.2); addCoins(scene, 4, i => [-1.6 + rnd(-0.4, 0.4), 0.02, 2.3 + rnd(-0.2, 0.2), 0, rnd(0, 6), 0], gold, 0.2);
  const glass = new T.Group(); glass.position.set(2.4, 0, -0.9); scene.add(glass);
  mesh(glass, new T.CylinderGeometry(0.38, 0.3, 0.9, 32, 1, true), phys('#ffffff', { r: 0.05, tr: 1, th: 0.05, ior: 1.5, transparent: true, opacity: 0.35, side: T.DoubleSide, env: 2 }), [0, 0.45, 0]);
  mesh(glass, new T.CylinderGeometry(0.35, 0.29, 0.62, 32), phys('#b8742e', { r: 0.2, tr: 0.2, transparent: true, opacity: 0.92 }), [0, 0.33, 0]);
  // lamp (warm key from left) + cool rim
  const lamp = new T.SpotLight('#ffc27a', 120, 20, 0.6, 0.7, 1.4); lamp.position.set(-4.5, 5.5, 2.5); lamp.target.position.set(0, 0, 0.3); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0005; scene.add(lamp, lamp.target);
  const rim = new T.DirectionalLight('#7aa0ff', 0.8); rim.position.set(3, 4, -6); scene.add(rim);
  scene.add(new T.HemisphereLight('#1c2640', '#0c0806', 0.3));
  camera.position.set(0.8, 6.8, 7.2); camera.lookAt(0, 0.1, 0.4);
  if (PLUS) {
    // screen spill light on the desk (below the glass, so no reflection sparkle)
    halo(scene, [0.6, 0.02, 0.6], 5, '#4f78ff', 0.18);
    heroCoin(scene, 0.2, [-1.2 + 0.07, 0.02 + 8 * 0.037, 2.0], [0, 0.3, 0], GOLD());
    // steam from chai
    const sm = new T.MeshBasicMaterial({ color: '#d8dde8', transparent: true, opacity: 0.08, depthWrite: false });
    for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i < 12; i++) pts.push(new T.Vector3(2.4 + Math.sin(i * 0.8 + k) * 0.08 * i * 0.25 + (k - 1.5) * 0.08, 0.95 + i * 0.16, -0.9 + Math.cos(i * 0.6 + k) * 0.05)); scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.04, 8), sm)); }
    plusPost(fj, { grade: { sat: 1.12, contrast: 1.12, sh: [0, 0.03, 0.12], hi: [0.12, 0.05, 0.0], ca: 0.004 } });
  }
  filmLook(fj, { vig: 0.6, grain: 0.05 });
  ui(fj, { part: 4, series: 'Kaagaz se App tak' });
}
