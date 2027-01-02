// Candle-lit desk: the share certificate (paper proof of owning a small part of the company).
import { PLUS, plusPost, flare, heroCoin, ANIM, DURQ, camMove, ease, easeOut, lerp, clamp01 } from './lib.js';
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, parchmentTex, std, phys, GOLD, glow, coinGeo, addCoins, mesh, cinematic, filmLook, ui } from './lib.js';

function paper(parent, w, h, tex, pos, rotY, curl = 0.08) {
  const g = new T.PlaneGeometry(w, h, 40, 50), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const e = Math.pow(Math.abs(y) / (h / 2), 6) * curl * 3 + Math.pow(Math.abs(x) / (w / 2), 8) * curl + Math.sin(x * 3 + y * 2) * 0.006; p.setZ(i, e); }
  g.computeVertexNormals(); g.rotateX(-Math.PI / 2);
  const m = mesh(parent, g, std('#ffffff', { map: tex, r: 0.85, bump: grayTex(128, 40, [2, 2]), bs: 0.4, side: T.DoubleSide }), pos, [0, rotY, 0]); return m;
}
export async function build(fj, shot) {
  reseed(5);
  const { scene, camera } = fj;
  cinematic(fj, { exposure: 1.05, env: 0.18, fov: 30, bloom: [0], dof: [10.4, 0.004, 0.01], bg: '#050403' });
  scene.fog = new T.Fog('#070504', 8, 20);
  // desk
  mesh(scene, new T.BoxGeometry(14, 0.3, 9), std('#ffffff', { map: woodTex([96, 56, 28], { planks: 5, dirt: true, rep: [2, 1] }), r: 0.45, bump: grayTex(128, 50, [3, 2], true), bs: 0.5 }), [0, -0.15, 0]);
  // certificate
  const cert = parchmentTex((x, w, h) => {
    x.strokeStyle = '#6b4a22'; x.lineWidth = 10; x.strokeRect(46, 46, w - 92, h - 92); x.lineWidth = 3; x.strokeRect(66, 66, w - 132, h - 132);
    for (let k = 0; k < 4; k++) { x.save(); x.translate(k % 2 ? w - 110 : 110, k < 2 ? 110 : h - 110); x.strokeStyle = '#6b4a22'; x.lineWidth = 3; for (let r = 10; r < 50; r += 10) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } x.restore(); }
    x.fillStyle = '#3a2410'; x.textAlign = 'center'; x.font = '700 120px Kalam'; x.fillText('Aandeel', w / 2, 260);
    x.font = '700 46px Kalam'; x.fillText('Vereenigde Oostindische Compagnie', w / 2, 340); x.fillText('Amsterdam  ·  1602', w / 2, 400);
    x.strokeStyle = 'rgba(58,36,16,0.75)'; x.lineWidth = 3.2; x.lineCap = 'round';
    for (let k = 0; k < 15; k++) { const y0 = 490 + k * 44, x1 = 150 + (k % 4 === 0 ? 60 : 0), x2 = w - 150 - R() * (k === 14 ? 300 : 40); x.beginPath(); x.moveTo(x1, y0); for (let xx = x1; xx < x2; xx += 9) { const word = Math.floor((xx - x1) / 70) % 5 === 4; if (word) x.moveTo(xx + 9, y0); else x.lineTo(xx + 9, y0 + Math.sin(xx * 0.9 + k) * 4 - (R() < 0.08 ? 10 : 0)); } x.stroke(); }
    x.beginPath(); x.moveTo(180, 1250); x.bezierCurveTo(240, 1170, 300, 1300, 360, 1220); x.bezierCurveTo(400, 1180, 430, 1270, 500, 1230); x.stroke();
  });
  const certM = paper(scene, 2.5, 3.4, cert, [0.2, 0.05, 0.4], -0.12, 0.05);
  // second sheet under + rolled map
  const old = parchmentTex((x, w, h) => { x.strokeStyle = 'rgba(58,36,16,0.6)'; x.lineWidth = 3; for (let k = 0; k < 24; k++) { x.beginPath(); x.moveTo(120, 140 + k * 48); x.lineTo(w - 120 - R() * 200, 140 + k * 48); x.stroke(); } });
  paper(scene, 2.4, 3.3, old, [-1.5, 0.004, -0.9], 0.45, 0.02);
  const roll = new T.Group(); roll.position.set(2.6, 0.18, -1.5); roll.rotation.y = 0.5; scene.add(roll);
  mesh(roll, new T.CylinderGeometry(0.18, 0.18, 2.4, 32, 1, true), std('#ffffff', { map: old, r: 0.85, side: T.DoubleSide }), [0, 0, 0], [0, 0, Math.PI / 2]);
  mesh(roll, new T.TorusGeometry(0.19, 0.03, 8, 24), std('#7a1d16', { r: 0.6 }), [0.3, 0, 0], [0, Math.PI / 2, 0]);
  // wax seal (red, embossed)
  const sealProf = [[0, 0.06], [0.2, 0.07], [0.27, 0.05], [0.3, 0.02], [0.33, 0], [0, 0]].map(([a, b]) => new T.Vector2(a, b));
  const sg = new T.LatheGeometry(sealProf.reverse(), 40), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)); const r = Math.hypot(sp.getX(i), sp.getZ(i)); const k = 1 + Math.sin(a * 7) * 0.05 * (r / 0.33); sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k); } sg.computeVertexNormals();
  const sealTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#9b1c14'; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a0a06'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 70, 0, 7); x.stroke(); x.fillStyle = '#5a0a06'; x.font = '900 64px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOC', 128, 132); });
  mesh(scene, sg, phys('#ffffff', { map: sealTex, r: 0.35, cc: 0.6, ccr: 0.3, bump: sealTex, bs: 2 }), [0.75, 0.03, 1.4]);
  // candle
  const candle = new T.Group(); candle.position.set(-1.5, 0, 1.3); scene.add(candle);
  mesh(candle, new T.CylinderGeometry(0.55, 0.62, 0.08, 32), GOLD(), [0, 0.04, 0]);
  mesh(candle, new T.CylinderGeometry(0.16, 0.17, 1.5, 32), phys('#f1e6cf', { r: 0.5, sheen: 0.5, sheenColor: '#ffe9c0', tr: 0.0 }), [0, 0.83, 0]);
  const drip = [[0.16, 1.4, 0], [-0.1, 1.3, 0.12]]; drip.forEach(p => mesh(candle, new T.SphereGeometry(0.05, 12, 8), phys('#f1e6cf', { r: 0.4 }), p, [0, 0, 0], [1, 2.4, 1]));
  mesh(candle, new T.CylinderGeometry(0.012, 0.012, 0.12, 6), std('#111', { r: 0.9 }), [0, 1.63, 0]);
  const fl = mesh(candle, new T.SphereGeometry(0.06, 20, 16), glow('#ffd88a', 6), [0, 1.78, 0], [0, 0, 0], [1, 2.6, 1]); fl.castShadow = false;
  mesh(candle, new T.SphereGeometry(0.03, 12, 10), glow('#8fb0ff', 2), [0, 1.7, 0], [0, 0, 0], [1, 1.4, 1]).castShadow = false;
  halo(candle, [0, 1.8, 0], 1.1, '#ffc46a', 0.95); halo(candle, [0, 1.8, 0], 4.2, '#ff9b40', 0.3);
  const cl = new T.PointLight('#ffb15a', 22, 16, 1.6); cl.position.set(-1.5, 1.95, 1.3); cl.castShadow = true; cl.shadow.mapSize.set(2048, 2048); cl.shadow.bias = -0.001; cl.shadow.radius = 3; scene.add(cl);
  // inkwell (glass) + quill
  const ink = new T.Group(); ink.position.set(1.95, 0, 0.9); scene.add(ink);
  mesh(ink, new T.CylinderGeometry(0.34, 0.4, 0.42, 32), phys('#1d2a36', { r: 0.05, tr: 0.6, th: 0.4, ior: 1.5, env: 2, transparent: true, opacity: 0.9 }), [0, 0.21, 0]);
  mesh(ink, new T.CylinderGeometry(0.3, 0.34, 0.3, 32), std('#05060a', { r: 0.1 }), [0, 0.16, 0]);
  mesh(ink, new T.CylinderGeometry(0.15, 0.15, 0.1, 24), GOLD(), [0, 0.46, 0]);
  const quill = new T.Group(); quill.position.set(1.95, 0.5, 0.9); quill.rotation.set(-0.35, 0.2, 0.42); scene.add(quill);
  mesh(quill, new T.CylinderGeometry(0.012, 0.02, 2.4, 8), std('#efe6d2', { r: 0.4 }), [0, 1.2, 0]);
  const feather = canvasTex(256, 1024, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = 60 + i * 3.4, len = Math.sin(i / 260 * Math.PI) * 110 + 10; x.strokeStyle = `rgba(${235 - R() * 30},${228 - R() * 30},${215 - R() * 30},0.9)`; x.lineWidth = 2; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 - len * 0.5, y - 20, 128 - len, y - 40); x.moveTo(128, y); x.quadraticCurveTo(128 + len * 0.5, y - 20, 128 + len * 0.9, y - 36); x.stroke(); } });
  const fg = new T.PlaneGeometry(0.55, 2.0, 1, 12), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.pow(fp.getY(i) / 1, 2) * 0.08); fg.computeVertexNormals();
  const fm = std('#ffffff', { map: feather, r: 0.8, side: T.DoubleSide, alphaTest: 0.3, transparent: true }); mesh(quill, fg, fm, [0, 1.45, 0.01]); quill.visible = false;
  // coins
  const gold = GOLD(); gold.envMapIntensity = 1.4;
  addCoins(scene, 9, i => [-0.9 + i * 0.012, 0.02 + i * 0.037, 2.1 + i * 0.004, 0, rnd(0, 6), 0], gold, 0.2);
  addCoins(scene, 7, i => [-1.25 + rnd(-0.5, 0.6), 0.02, 2.4 + rnd(-0.3, 0.3), rnd(-0.08, 0.08), rnd(0, 6), rnd(-0.08, 0.08)], gold, 0.2);
  mesh(scene, coinGeo(0.2, 0.035), gold, [-0.4, 0.15, 2.3], [1.25, 0, 0.3]);
  scene.add(new T.HemisphereLight('#2a2f3c', '#140b05', 0.25));
  const rim = new T.DirectionalLight('#6f88b8', 0.6); rim.position.set(4, 5, -6); scene.add(rim);
  camera.position.set(-0.6, 7.6, 8.4); camera.lookAt(-0.5, 0.5, 0.6);
  if (PLUS) {
    // smoke wisp from the flame
    const pts = []; for (let i = 0; i < 14; i++) pts.push(new T.Vector3(-1.5 + Math.sin(i * 0.9) * 0.08 * i * 0.3, 2.0 + i * 0.28, 1.3 + Math.cos(i * 0.7) * 0.05 * i * 0.3));
    const sm = new T.MeshBasicMaterial({ color: '#c8b8a8', transparent: true, opacity: 0.12, depthWrite: false }); for (let k = 0; k < 3; k++) scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.clone().add(new T.Vector3(k * 0.03, 0, -k * 0.02)))), 80, 0.025 + k * 0.02, 8), sm));
    heroCoin(scene, 0.2, [-0.75, 0.02 + 9 * 0.037, 2.1], [0, 0.4, 0], (() => { const g = GOLD(); g.envMapIntensity = 1.4; return g; })());
    heroCoin(scene, 0.2, [-0.2, 0.025, 2.7], [0.05, 1.2, 0], GOLD());
    plusPost(fj, { rays: { world: [-1.5, 1.78, 1.3], density: 0.8, weight: 0.035, threshold: 1.3, exposure: 1.0, decay: 0.96, radius: 0.06, tint: '#ffc27a' }, grade: { sat: 1.08, contrast: 1.12, sh: [0.02, 0.02, 0.06], hi: [0.12, 0.06, 0.0], ca: 0.004 } });
    flare(fj, [-1.5, 1.78, 1.3], '#ffbf6a', 0.55, { ghosts: true, streak: 0.5 });
  }
  if (ANIM) {
    const D = DURQ, fl0 = fl.scale.clone();
    fj.updaters.push(t => { const n = Math.sin(t * 23) * 0.5 + Math.sin(t * 37 + 1) * 0.3 + Math.sin(t * 61) * 0.2; fl.scale.set(fl0.x * (1 + n * 0.08), fl0.y * (1 + n * 0.12), fl0.z); fl.position.x = Math.sin(t * 9) * 0.012; cl.intensity = 22 * (1 + n * 0.12); });
    if (shot === 'trade') {
      // the share changes hands: paper slides away across the desk, a bag of coins slides back
      const pouch = new T.Group(); pouch.scale.setScalar(0.75); scene.add(pouch); ink.visible = false; const pl2 = new T.PointLight('#ffc27a', 8, 8, 2); pl2.position.set(0.5, 2.2, 0.5); scene.add(pl2); const gm = GOLD(); gm.envMapIntensity = 1.6;
      const bag = mesh(pouch, new T.SphereGeometry(0.55, 32, 24), phys('#b07a48', { r: 0.75, sheen: 0.6, sheenColor: '#ffd9a8', bump: grayTex(128, 70, [3, 3]), bs: 1.2 }), [0, 0.45, 0], [0, 0, 0], [1, 0.85, 1]);
      mesh(pouch, new T.CylinderGeometry(0.16, 0.3, 0.35, 16), std('#5a3c20', { r: 0.9 }), [0, 0.95, 0]); mesh(pouch, new T.TorusGeometry(0.17, 0.035, 8, 20), std('#a8312a', { r: 0.6 }), [0, 0.88, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) heroCoin(pouch, 0.2, [rnd(-0.9, 0.9), 0.03, rnd(0.4, 0.9)], [rnd(-0.1, 0.1), rnd(0, 6), 0], gm);
      const c0 = certM.position.clone();
      fj.updaters.push(t => { const a = easeOut((t - 0.4) / 2.6); certM.position.set(c0.x + a * 0.8, c0.y + Math.sin(a * Math.PI) * 0.05, c0.z - a * 3.6); certM.rotation.y = -0.12 + a * 0.35;
        const b = easeOut((t - 1.4) / 2.4); pouch.position.set(-0.2 + b * 0.1, 0, -4.6 + b * 4.4); pouch.rotation.y = b * 0.6; });
      camMove(fj, { pos: [1.8, 4.6, 6.4], look: [0.4, 0.1, -1.2] }, { pos: [1.2, 5.6, 7.2], look: [0.5, 0.1, -1.6] }, { shake: 0.03, focus: [7.6, 8.8] });
    } else camMove(fj, { pos: [-0.9, 8.8, 9.8], look: [-0.5, 0.4, 0.6] }, { pos: [0.1, 5.4, 6.0], look: [0.1, 0.3, 0.5] }, { shake: 0.03, focus: [11.5, 7.6] });
  }
  filmLook(fj, { vig: 0.65, grain: 0.06 });
  ui(fj, { part: 1, series: 'Stock Market kaise bana?' });
}
