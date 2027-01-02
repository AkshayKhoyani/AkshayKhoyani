// Mumbai, 1850s: brokers trading shares under a banyan tree (Part 2 opener). Golden hour, miniature look.
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, clothTex, std, phys, glow, mesh, cinematic, sunLight, filmLook, ui, mergeGeometries } from './lib.js';
import { Sky } from '/engine/node_modules/three/examples/jsm/objects/Sky.js';

const barkTex = () => canvasTex(512, 1024, (x, w, h) => { noiseFill(x, w, h, [96, 78, 62], 0.2, 0); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? 40 : 160},${R() < 0.5 ? 30 : 140},${R() < 0.5 ? 20 : 120},0.25)`; x.lineWidth = 1 + R() * 4; const x0 = R() * w; x.beginPath(); x.moveTo(x0, 0); for (let y = 0; y < h; y += 40) x.lineTo(x0 + Math.sin(y * 0.02 + i) * 8, y); x.stroke(); } }, { rep: [2, 2] });
const leafTex = () => canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const cx = 30 + R() * 196, cy = 30 + R() * 196, a = R() * 6.28, l = 26 + R() * 22, g = 70 + R() * 70; x.save(); x.translate(cx, cy); x.rotate(a); const gr = x.createLinearGradient(-l, 0, l, 0); gr.addColorStop(0, `rgb(${30 + R() * 20},${g},${30 + R() * 20})`); gr.addColorStop(1, `rgb(${60 + R() * 40},${g + 40},${40 + R() * 20})`); x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, l, l * 0.48, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,50,20,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); } });
function limb(parts, a, b, r0, r1) { const d = new T.Vector3().subVectors(b, a), L = d.length(); const g = new T.CylinderGeometry(r1, r0, L, 14, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (R() - 0.5) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.translate(0, L / 2, 0); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(q); g.translate(a.x, a.y, a.z); parts.push(g); }
function person(parent, pos, o) {
  const g = new T.Group(); g.position.set(...pos); g.rotation.y = o.ry || 0; parent.add(g);
  const skin = phys(o.skin || '#a8714a', { r: 0.55, sheen: 0.3, sheenColor: '#ffcaa0' }), cloth = phys(o.kurta || '#f4eee0', { r: 0.9, sheen: 0.6, sheenColor: '#ffffff', map: clothTex([240, 234, 220]) });
  mesh(g, new T.CylinderGeometry(0.26, 0.34, 0.85, 20), phys('#f6f1e6', { r: 0.9, sheen: 0.5 }), [0, 0.43, 0]);                // dhoti
  mesh(g, new T.CapsuleGeometry(0.27, 0.55, 8, 20), cloth, [0, 1.12, 0], [0, 0, 0], [1, 1, 0.8]);                           // kurta
  mesh(g, new T.SphereGeometry(0.2, 24, 18), skin, [0, 1.73, 0]);
  const pg = phys(o.pagdi || '#c8352b', { r: 0.8, sheen: 0.5, sheenColor: '#ffd0a0' });
  mesh(g, new T.TorusGeometry(0.17, 0.08, 12, 24), pg, [0, 1.86, 0], [Math.PI / 2, 0, 0]); mesh(g, new T.SphereGeometry(0.17, 20, 14), pg, [0, 1.92, 0], [0, 0, 0], [1, 0.7, 1]);
  [[-1, o.l || 0.2], [1, o.r || -0.2]].forEach(([s, rz]) => { const a = new T.Group(); a.position.set(s * 0.3, 1.38, 0); a.rotation.z = rz; a.rotation.x = o.ax || 0; g.add(a); mesh(a, new T.CapsuleGeometry(0.07, 0.45, 6, 12), cloth, [0, -0.3, 0]); mesh(a, new T.SphereGeometry(0.075, 12, 10), skin, [0, -0.6, 0]);
    if (o.paper && s === 1) mesh(a, new T.PlaneGeometry(0.22, 0.3), std('#f3ead6', { r: 0.8, side: T.DoubleSide }), [0.05, -0.75, 0.05], [0.2, 0.3, 0.2]); });
  return g;
}
export async function build(fj) {
  reseed(77);
  const { scene, camera } = fj;
  const sky = new Sky(); sky.scale.setScalar(5000); const u = sky.material.uniforms; u.turbidity.value = 6; u.rayleigh.value = 2.2; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.85;
  const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - 15), T.MathUtils.degToRad(55)); u.sunPosition.value.copy(sunDir); scene.add(sky);
  const env = new T.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(100); Object.keys(u).forEach(k => sky2.material.uniforms[k].value = u[k].value); env.add(sky2);
  cinematic(fj, { exposure: 0.78, env: 0.7, envScene: env, fov: 36, bloom: [0], dof: [25, 0.0035, 0.012] });
  scene.background = null; scene.fog = new T.Fog('#e8b27a', 30, 120);
  // ground
  const dirt = canvasTex(1024, 1024, (x, w, h) => { noiseFill(x, w, h, [176, 132, 88], 0.18, 200); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 90 : 220},${R() < 0.5 ? 70 : 190},50,0.35)`; x.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 3); } }, { rep: [12, 12] });
  mesh(scene, new T.PlaneGeometry(300, 300), std('#ffffff', { map: dirt, r: 0.95, bump: grayTex(128, 90, [24, 24]), bs: 2 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // colonial building behind
  const bld = new T.Group(); bld.position.set(4, 0, -30); scene.add(bld); const cream = std('#e6d6b8', { r: 0.8, map: grayTex(200, 30, [4, 2]) });
  mesh(bld, new T.BoxGeometry(46, 9, 8), cream, [0, 4.5, -3]); mesh(bld, new T.BoxGeometry(48, 1.2, 9), cream, [0, 9.6, -3]);
  for (let i = 0; i < 14; i++) mesh(bld, new T.CylinderGeometry(0.55, 0.62, 8.2, 18), std('#efe4cc', { r: 0.7 }), [-19.5 + i * 3, 4.6, 1.5]);
  mesh(bld, new T.BoxGeometry(46, 0.8, 4), cream, [0, 0.4, 1.2]);
  const ped = new T.Shape(); ped.moveTo(-10, 0); ped.lineTo(10, 0); ped.lineTo(0, 4); ped.closePath(); mesh(bld, new T.ExtrudeGeometry(ped, { depth: 2, bevelEnabled: false }), cream, [0, 10.2, 0.5]);
  for (let i = 0; i < 8; i++) mesh(bld, new T.BoxGeometry(1.4, 3, 0.2), std('#3c2a1e', { r: 0.6 }), [-18 + i * 5.2, 4, 1.05 - 0.5]);
  // banyan tree
  const bark = std('#ffffff', { map: barkTex(), r: 0.9, bump: grayTex(128, 90, [2, 4], true), bs: 2 });
  const parts = [], V = (a, b, c) => new T.Vector3(a, b, c);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + rnd(-0.3, 0.3); limb(parts, V(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8), V(Math.cos(a) * 0.3, 6.5, Math.sin(a) * 0.3), 0.75, 0.5); }
  const tips = [];
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + rnd(-0.2, 0.2), L = rnd(7, 11), up = rnd(5.5, 7.5); const end = V(Math.cos(a) * L, up + rnd(0.5, 2.5), Math.sin(a) * L * 0.8); limb(parts, V(0, up, 0), end, 0.55, 0.18); tips.push(end);
    for (let j = 0; j < 2; j++) { const e2 = end.clone().add(V(rnd(-3, 3), rnd(0.5, 2.5), rnd(-3, 3))); limb(parts, end, e2, 0.18, 0.06); tips.push(e2); } }
  // flaring root buttresses
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; limb(parts, V(Math.cos(a) * 2.4, -0.2, Math.sin(a) * 2.4), V(Math.cos(a) * 0.6, 2.2, Math.sin(a) * 0.6), 0.35, 0.3); }
  mesh(scene, mergeGeometries(parts), bark);
  // aerial roots (prop roots) hanging from the limbs
  const roots = [];
  for (let i = 0; i < 70; i++) { const t0 = tips[Math.floor(R() * tips.length)], f = rnd(0.25, 1); const top = V(t0.x * f, rnd(5.5, 8) , t0.z * f); const len = R() < 0.35 ? top.y : rnd(1.5, top.y - 0.8); limb(roots, top, top.clone().add(V(rnd(-0.2, 0.2), -len, rnd(-0.2, 0.2))), R() < 0.35 ? 0.09 : 0.03, R() < 0.35 ? 0.12 : 0.015); }
  mesh(scene, mergeGeometries(roots), std('#7a6450', { r: 0.9 }));
  // canopy: leaf cards
  const lt = leafTex(), lm = std('#ffffff', { map: lt, r: 0.75, side: T.DoubleSide, alphaTest: 0.45 }); lm.color = new T.Color('#c4dc96');
  const N = 9000, leaf = new T.InstancedMesh(new T.PlaneGeometry(1.4, 1.4), lm, N), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pv = new T.Vector3(), sv = new T.Vector3();
  const centers = tips.concat([V(0, 9.5, 0), V(4, 9, 2), V(-4, 9, -2)]);
  for (let i = 0; i < N; i++) { const c = centers[Math.floor(R() * centers.length)]; const r = Math.cbrt(R()) * 3.4; const th = R() * 6.28, ph = Math.acos(2 * R() - 1); pv.set(c.x + r * Math.sin(ph) * Math.cos(th), c.y + 1.2 + r * Math.cos(ph) * 0.55, c.z + r * Math.sin(ph) * Math.sin(th)); e.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.setFromEuler(e); const s = rnd(0.7, 1.3); sv.set(s, s, s); m4.compose(pv, q, sv); leaf.setMatrixAt(i, m4); const col = new T.Color().setHSL(0.24 + rnd(-0.03, 0.04), 0.45, 0.32 + rnd(-0.08, 0.1)); leaf.setColorAt(i, col); }
  leaf.castShadow = leaf.receiveShadow = true; scene.add(leaf);
  // durrie mat + ledgers + brokers
  const mat = canvasTex(512, 256, (x, w, h) => { const cs = ['#9c2f22', '#d9a441', '#24486e', '#9c2f22', '#e6dcc4']; for (let i = 0; i < 16; i++) { x.fillStyle = cs[i % 5]; x.fillRect(0, i * 16, w, 16); } x.globalAlpha = 0.25; noiseFill(x, w, h, [255, 255, 255], 0.5); x.globalAlpha = 1; });
  mesh(scene, new T.BoxGeometry(5, 0.03, 3), std('#ffffff', { map: mat, r: 0.95 }), [1.2, 0.015, 4.4], [0, 0.2, 0]);
  [[0.2, 4.2], [1.9, 4.8]].forEach(([x0, z0]) => { mesh(scene, new T.BoxGeometry(0.7, 0.12, 0.5), std('#6b2a1a', { r: 0.6 }), [x0, 0.09, z0], [0, rnd(-0.5, 0.5), 0]); });
  const pg = ['#c8352b', '#e29a2a', '#2c5fa0', '#c8352b', '#7a3f98', '#e29a2a', '#1f7a62', '#d6c07a'];
  [[-2.4, 3.2, 0.6, -0.2, 2.6], [-0.8, 2.4, 0.1, 0.4, -0.3], [3.4, 3.0, -0.8, -0.2, -2.6], [4.4, 5.2, -1.4, 0.3, -0.3], [-1.6, 6.2, 0.9, -0.4, -0.2], [2.6, 6.8, -0.4, 0.2, 2.4], [0.6, 1.8, 0, -0.3, -0.2], [-3.6, 5.4, 1.2, 0.2, -2.5]].forEach(([x0, z0, ry, l, r], i) =>
    person(scene, [x0, 0, z0], { ry, pagdi: pg[i], l, r, paper: i % 2 === 0, skin: ['#a8714a', '#8d5a38', '#b57d54'][i % 3] }));
  // golden sun + fill
  const sun = sunLight(scene, '#ffc98a', 3.2, [sunDir.x * 80, sunDir.y * 80, sunDir.z * 80], 26, 4096); sun.target.position.set(0, 0, 2);
  scene.add(new T.HemisphereLight('#ffd8a8', '#6a4a30', 1.1));
  // dust motes
  const dp = []; for (let i = 0; i < 1400; i++) dp.push(rnd(-14, 14), rnd(0.2, 7), rnd(-6, 14)); const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3));
  scene.add(new T.Points(dg, new T.PointsMaterial({ size: 0.05, color: '#ffe2b0', transparent: true, opacity: 0.7, depthWrite: false })));
  camera.position.set(12, 3.0, 27); camera.lookAt(0.8, 5.2, 0);
  filmLook(fj, { vig: 0.5, grain: 0.05 });
  ui(fj, { part: 2, series: 'Bargad ke ped se Dalal Street' });
}
