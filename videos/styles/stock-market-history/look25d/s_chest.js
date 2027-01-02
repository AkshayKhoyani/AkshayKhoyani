// Amsterdam warehouse at night: merchants' coins pour into the company chest (idea of pooling money).
import { PLUS, plusPost, flare, trail, heroCoin, worldClone, ANIM, DURQ, camMove } from './lib.js';
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, std, phys, GOLD, glow, coinGeo, addCoins, mesh, cinematic, sunLight, filmLook, ui, RoundedBoxGeometry } from './lib.js';

function brickTex() {
  return canvasTex(1024, 1024, (x, w, h) => {
    noiseFill(x, w, h, [70, 40, 30], 0.12, 0); x.fillStyle = '#3a2a22'; x.fillRect(0, 0, w, h);
    const bh = 42, bw = 120;
    for (let r = 0; r * bh < h; r++) for (let c = -1; c * bw < w; c++) { const ox = (r % 2) * bw / 2, k = 0.75 + R() * 0.45; x.fillStyle = `rgb(${128 * k},${62 * k},${44 * k})`; x.fillRect(c * bw + ox + 4, r * bh + 4, bw - 8, bh - 8); x.fillStyle = `rgba(0,0,0,${R() * 0.25})`; x.fillRect(c * bw + ox + 4, r * bh + 4 + (bh - 8) * 0.6, bw - 8, (bh - 8) * 0.4); }
    for (let i = 0; i < 40; i++) { x.globalAlpha = 0.07; x.fillStyle = '#000'; x.beginPath(); x.arc(R() * w, R() * h, 30 + R() * 140, 0, 7); x.fill(); } x.globalAlpha = 1;
  }, { rep: [3, 2] });
}
function burlapTex() {
  return canvasTex(512, 512, (x, w, h) => { noiseFill(x, w, h, [170, 135, 90], 0.15, 0); x.lineWidth = 2;
    for (let i = 0; i < w; i += 6) { x.strokeStyle = `rgba(80,55,30,${0.25 + R() * 0.2})`; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + rnd(-2, 2), h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i + rnd(-2, 2)); x.stroke(); } }, { rep: [2, 2] });
}
function sack(parent, pos, s, mat) {
  const g = new T.SphereGeometry(1, 48, 32), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const bulge = y < 0 ? 1.08 : 1 - y * 0.35; const wr = 1 + Math.sin(Math.atan2(z, x) * 9 + y * 6) * 0.025 * (y > 0.4 ? 3 : 1); x *= bulge * wr; z *= bulge * wr; y = y < -0.6 ? -0.6 - (y + 0.6) * 0.15 : y * 1.15; p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); const m = mesh(parent, g, mat, pos, [0, rnd(0, 6), 0], [s, s, s]); return m;
}
export async function build(fj) {
  reseed(31);
  const { scene, camera } = fj;
  cinematic(fj, { exposure: 1.0, env: 0.25, fov: 32, bloom: [0], dof: [9.6, 0.004, 0.01], bg: '#07090d' });
  scene.fog = new T.Fog('#0a0c12', 9, 24);
  // room
  mesh(scene, new T.PlaneGeometry(40, 40), std('#ffffff', { map: woodTex([105, 66, 36], { planks: 8, dirt: true, rep: [5, 5] }), r: 0.75, bump: grayTex(128, 50, [5, 5], true), bs: 0.5 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  mesh(scene, new T.PlaneGeometry(40, 14), std('#ffffff', { map: brickTex(), r: 0.9, bump: grayTex(128, 80, [3, 2]), bs: 1.5 }), [0, 7, -5]);
  // window with moonlight
  const win = new T.Group(); win.position.set(-3.2, 3.6, -4.95); scene.add(win);
  mesh(win, new T.PlaneGeometry(2.2, 2.8), glow('#5a7fb0', 1.2)); const fr = std('#2a1a10', { r: 0.7 });
  [[0, 1.45, 2.5, 0.14], [0, -1.45, 2.5, 0.14], [0, 0, 2.3, 0.08]].forEach(([x0, y0, w, h]) => mesh(win, new T.BoxGeometry(w, h, 0.12), fr, [x0, y0, 0.05]));
  [[-1.15, 0], [1.15, 0], [0, 0]].forEach(([x0], i) => mesh(win, new T.BoxGeometry(i < 2 ? 0.14 : 0.08, 3, 0.12), fr, [x0, 0, 0.05]));
  const moon = new T.SpotLight('#7d9fd6', 160, 30, 0.5, 0.6, 1.5); moon.position.set(-3.4, 4.2, -4.4); moon.target.position.set(0.5, 0, 1.5); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); scene.add(moon, moon.target);
  // chest
  const chest = new T.Group(); scene.add(chest); chest.rotation.y = -0.35;
  const wd = std('#ffffff', { map: woodTex([110, 64, 32], { planks: 4, nails: true }), r: 0.6, bump: grayTex(128, 60, [2, 2], true), bs: 0.8 });
  const iron = std('#3a3a40', { m: 0.85, r: 0.45, bump: grayTex(128, 90, [3, 3]), bs: 0.6 });
  const W = 2.6, H = 1.35, D = 1.6;
  mesh(chest, new T.BoxGeometry(W, 0.12, D), wd, [0, 0.12, 0]);
  [[0, H / 2, D / 2, W, H, 0.12], [0, H / 2, -D / 2, W, H, 0.12]].forEach(([x0, y0, z0, w, h, d]) => mesh(chest, new T.BoxGeometry(w, h, d), wd, [x0, y0, z0]));
  [[W / 2, 0], [-W / 2, 0]].forEach(([x0]) => mesh(chest, new T.BoxGeometry(0.12, H, D), wd, [x0, H / 2, 0]));
  [-0.9, 0.9].forEach(x0 => { mesh(chest, new T.BoxGeometry(0.16, H + 0.02, D + 0.04), iron, [x0, H / 2, 0]); });
  mesh(chest, new T.BoxGeometry(W + 0.04, 0.12, D + 0.04), iron, [0, H - 0.06, 0]);
  for (let i = 0; i < 12; i++) mesh(chest, new T.SphereGeometry(0.035, 10, 8), iron, [-0.9 + (i % 2) * 1.8, 0.2 + Math.floor(i / 2) * 0.2, D / 2 + 0.05]);
  // brass plate with VOC monogram
  const plate = canvasTex(256, 160, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6d27a'); g.addColorStop(0.5, '#b9862c'); g.addColorStop(1, '#e8bb55'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#6a4a14'; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16); x.fillStyle = '#5a3c0e'; x.font = '900 84px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOC', w / 2, h / 2 + 4); });
  mesh(chest, new T.BoxGeometry(0.8, 0.5, 0.04), phys('#ffffff', { map: plate, m: 0.9, r: 0.3 }), [0, 0.72, D / 2 + 0.08]);
  // open lid (half cylinder) hinged at back
  const lid = new T.Group(); lid.position.set(0, H, -D / 2); lid.rotation.x = -1.95; chest.add(lid);
  const lg = new T.CylinderGeometry(D / 2, D / 2, W, 32, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.rotateX(-Math.PI / 2);
  const lm = mesh(lid, lg, wd, [0, 0, D / 2]); lm.material = wd.clone(); lm.material.side = T.DoubleSide;
  [-0.9, 0.9].forEach(x0 => { const bg = new T.TorusGeometry(D / 2 + 0.02, 0.05, 8, 32, Math.PI); bg.rotateY(Math.PI / 2); bg.rotateX(-Math.PI / 2); mesh(lid, bg, iron, [x0, 0, D / 2]); });
  // coin heap inside + spill
  const gold = GOLD(); gold.envMapIntensity = 1.6;
  addCoins(chest, 900, i => { const a = R() * 6.28, rr = Math.sqrt(R()); const px = Math.cos(a) * rr * (W / 2 - 0.15), pz = Math.sin(a) * rr * (D / 2 - 0.15); const hgt = H - 0.05 + (1 - rr * rr) * 0.42 * R() + 0.08 * R(); return [px, hgt, pz, rnd(-0.6, 0.6), rnd(0, 6), rnd(-0.6, 0.6)]; }, gold, 0.11);
  addCoins(scene, 160, i => { const a = rnd(-1.4, 1.7), rr = 1.5 + Math.pow(R(), 2) * 1.6; return [Math.cos(a) * rr + 0.2, 0.012 + R() * 0.02, Math.sin(a) * rr * 0.7 + 1.1, rnd(-0.15, 0.15), rnd(0, 6), rnd(-0.15, 0.15)]; }, gold, 0.11);
  // stacks
  [[1.9, 1.6], [2.2, 1.3], [-1.9, 1.8]].forEach(([x0, z0]) => { const n = 5 + Math.floor(R() * 8); addCoins(scene, n, i => [x0 + rnd(-0.01, 0.01), 0.02 + i * 0.037, z0, rnd(-0.03, 0.03), rnd(0, 6), rnd(-0.03, 0.03)], gold, 0.11); });
  // coins falling in a stream from above (hands off-screen)
  const cg = coinGeo(0.11, 0.035);
  if (!PLUS) for (let i = 0; i < 26; i++) { const t = i / 26; mesh(scene, cg, gold, [0.25 + rnd(-0.25, 0.25) + t * 0.2, H + 0.6 + t * 2.4, 0.15 + rnd(-0.2, 0.2)], [rnd(0, 6), rnd(0, 6), rnd(0, 6)]); }
  // spice sacks + peppercorns
  const bur = std('#ffffff', { map: burlapTex(), r: 0.95, bump: grayTex(128, 80, [4, 4]), bs: 1.2 });
  sack(scene, [-2.6, 0.75, -1.2], 0.9, bur); sack(scene, [-3.4, 0.6, -0.1], 0.75, bur); sack(scene, [3.0, 0.7, -1.6], 0.85, bur);
  const pep = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), std('#2a1c14', { r: 0.6 }), 400), mm = new T.Matrix4();
  for (let i = 0; i < 400; i++) { const a = R() * 6.28, r = Math.pow(R(), 1.5) * 0.9; mm.makeTranslation(-2.3 + Math.cos(a) * r, 0.03, 0.3 + Math.sin(a) * r * 0.6); pep.setMatrixAt(i, mm); } pep.castShadow = true; scene.add(pep);
  // barrel + lantern
  const barrel = new T.LatheGeometry(Array.from({ length: 12 }, (_, i) => new T.Vector2(0.62 + Math.sin(i / 11 * Math.PI) * 0.1, i / 11 * 1.5)), 32);
  mesh(scene, barrel, wd, [2.7, 0, 0.3]); [0.15, 0.75, 1.35].forEach(y0 => mesh(scene, new T.TorusGeometry(0.66 + Math.sin(y0 / 1.5 * Math.PI) * 0.1, 0.03, 8, 40), iron, [2.7, y0, 0.3], [Math.PI / 2, 0, 0]));
  mesh(scene, new T.CircleGeometry(0.62, 32), wd, [2.7, 1.5, 0.3], [-Math.PI / 2, 0, 0]);
  const lan = new T.Group(); lan.position.set(2.6, 1.5, 0.35); scene.add(lan);
  mesh(lan, new T.CylinderGeometry(0.22, 0.26, 0.08, 16), iron, [0, 0.04, 0]); mesh(lan, new T.ConeGeometry(0.26, 0.3, 16), iron, [0, 0.85, 0]); mesh(lan, new T.TorusGeometry(0.1, 0.02, 8, 16), iron, [0, 1.08, 0]);
  [0, 1, 2, 3].forEach(k => mesh(lan, new T.BoxGeometry(0.03, 0.62, 0.03), iron, [Math.cos(k * Math.PI / 2 + 0.78) * 0.2, 0.39, Math.sin(k * Math.PI / 2 + 0.78) * 0.2]));
  mesh(lan, new T.CylinderGeometry(0.19, 0.19, 0.6, 16, 1, true), phys('#fff3d8', { tr: 0.0, r: 0.1, transparent: true, opacity: 0.25, side: T.DoubleSide }), [0, 0.39, 0]);
  const flame = mesh(lan, new T.SphereGeometry(0.06, 16, 12), glow('#ffd27a', 5), [0, 0.36, 0], [0, 0, 0], [1, 2, 1]); flame.castShadow = false;
  halo(lan, [0, 0.38, 0], 1.6, '#ffb257', 0.9); halo(lan, [0, 0.38, 0], 5, '#ff9a3a', 0.25);
  const ll = new T.PointLight('#ffb15a', 30, 14, 1.7); ll.position.set(2.6, 1.9, 0.4); ll.castShadow = true; ll.shadow.mapSize.set(1024, 1024); ll.shadow.bias = -0.002; scene.add(ll);
  // warm key from coins' glow (fake bounce) + rim
  const bounce = new T.PointLight('#ffcf7a', 6, 4, 2); bounce.position.set(0, 2.2, 0.4); scene.add(bounce);
  scene.add(new T.HemisphereLight('#26324a', '#120a06', 0.35));
  // dust motes in the moon beam
  const dp = []; for (let i = 0; i < 600; i++) { const t = R(); dp.push(-3.4 + t * 3.6 + rnd(-0.5, 0.5), 4.2 - t * 4 + rnd(-0.3, 0.3), -4.4 + t * 5.6 + rnd(-0.5, 0.5)); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); scene.add(new T.Points(dg, new T.PointsMaterial({ size: 0.025, color: '#c9d8f0', transparent: true, opacity: 0.6, depthWrite: false })));
  camera.position.set(4.4, 3.1, 8.6); camera.lookAt(0, 1.3, 0);
  const FALL = [];
  if (PLUS) {
    win.children[0].material = glow('#7da4dc', 3.2);
    for (let i = 0; i < 22; i++) { const t = i / 22, p = [0.25 + rnd(-0.22, 0.22) + t * 0.2, H + 0.5 + t * 2.6, 0.15 + rnd(-0.2, 0.2)]; const c = heroCoin(scene, 0.11, p, [rnd(0, 6), rnd(0, 6), rnd(0, 6)], gold); FALL.push(c); }
    [[0.9, 2.05], [-0.5, 2.3], [1.4, 2.6]].forEach(([x0, z0]) => heroCoin(scene, 0.11, [x0, 0.02, z0], [rnd(-0.1, 0.1), rnd(0, 6), rnd(-0.1, 0.1)], gold));
    const sp = []; for (let i = 0; i < 40; i++) sp.push(rnd(-0.4, 0.8), H + rnd(0.0, 0.25), rnd(-0.3, 0.5)); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ size: 0.04, color: '#fff0b8', transparent: true, opacity: 0.9, toneMapped: false })));
    plusPost(fj, { rays: { world: [-3.2, 3.6, -4.95], density: 1.05, weight: 0.05, threshold: 0.5, exposure: 1.4, decay: 0.975, radius: 0.16, tint: '#a8c4f0' }, grade: { sat: 1.1, contrast: 1.12, sh: [0, 0.03, 0.08], hi: [0.1, 0.05, 0], ca: 0.004 } });
    flare(fj, [2.6, 1.88, 0.35], '#ffb45a', 0.6, { ghosts: true, streak: 0.4 });
  }
  if (ANIM) {
    const st = FALL.map((m, i) => ({ m, x: m.position.x, z: m.position.z, ph: i / FALL.length, sp: [rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)], r0: m.rotation.clone() }));
    const motes = scene.children.filter(o => o.isPoints);
    fj.updaters.push(t => {
      st.forEach(f => { const u = (t * 0.55 + f.ph) % 1; const y = H + 3.4 - u * u * 3.3; f.m.position.set(f.x + Math.sin(u * 3 + f.ph * 9) * 0.05, y, f.z); f.m.rotation.set(f.r0.x + t * f.sp[0], f.r0.y + t * f.sp[1], f.r0.z + t * f.sp[2]); f.m.visible = u < 0.97; });
      const n = Math.sin(t * 19) * 0.5 + Math.sin(t * 31 + 2) * 0.3 + Math.sin(t * 53) * 0.2; ll.intensity = 30 * (1 + n * 0.1);
      motes.forEach((o, k) => { o.position.y = Math.sin(t * 0.3 + k) * 0.08; o.position.x = t * 0.04 * (k % 2 ? 1 : -1); o.rotation.y = t * 0.02; });
    });
    camMove(fj, { pos: [5.6, 3.6, 10.2], look: [0, 1.5, 0] }, { pos: [3.9, 2.9, 8.7], look: [0.1, 1.35, 0] }, { shake: 0.025, focus: [11.6, 9.5] });
  }
  filmLook(fj, { vig: 0.6, grain: 0.06 });
  ui(fj, { part: 1, series: 'Stock Market kaise bana?' });
}
