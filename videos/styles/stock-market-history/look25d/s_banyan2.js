// Mumbai, 1850s: brokers trading shares under a banyan tree (Part 2 opener). Golden hour, miniature look.
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, clothTex, std, phys, glow, mesh, cinematic, sunLight, filmLook, ui, mergeGeometries } from './lib.js';
import { PLUS, plusPost, flare, ANIM, DURQ, camMove, screenFade, clamp01 } from './lib.js';
import { Sky } from '/engine/node_modules/three/examples/jsm/objects/Sky.js';

const GOLDISH = new T.MeshStandardMaterial({ color: '#d9a23a', metalness: 0.9, roughness: 0.3 });
const barkTex = () => canvasTex(512, 1024, (x, w, h) => { noiseFill(x, w, h, [96, 78, 62], 0.2, 0); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? 40 : 160},${R() < 0.5 ? 30 : 140},${R() < 0.5 ? 20 : 120},0.25)`; x.lineWidth = 1 + R() * 4; const x0 = R() * w; x.beginPath(); x.moveTo(x0, 0); for (let y = 0; y < h; y += 40) x.lineTo(x0 + Math.sin(y * 0.02 + i) * 8, y); x.stroke(); } }, { rep: [2, 2] });
const leafTex = () => canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const cx = 30 + R() * 196, cy = 30 + R() * 196, a = R() * 6.28, l = 26 + R() * 22, g = 70 + R() * 70; x.save(); x.translate(cx, cy); x.rotate(a); const gr = x.createLinearGradient(-l, 0, l, 0); gr.addColorStop(0, `rgb(${30 + R() * 20},${g},${30 + R() * 20})`); gr.addColorStop(1, `rgb(${60 + R() * 40},${g + 40},${40 + R() * 20})`); x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, l, l * 0.48, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(20,50,20,0.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke(); x.restore(); } });
function limb(parts, a, b, r0, r1) { const d = new T.Vector3().subVectors(b, a), L = d.length(); const g = new T.CylinderGeometry(r1, r0, L, 14, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (R() - 0.5) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.translate(0, L / 2, 0); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(q); g.translate(a.x, a.y, a.z); parts.push(g); }
const foldTex = () => canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); for (let k = 0; k <= 12; k++) { const v = 128 + Math.sin(k * 1.7) * 60 + (R() - 0.5) * 40; g.addColorStop(k / 12, `rgb(${v},${v},${v})`); } x.fillStyle = g; x.fillRect(0, 0, w, h); }, { color: false, rep: [3, 1] });
let FOLD = null;
function lathe(pts, seg = 28) { return new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), seg); }
function broker(parent, pos, o = {}) {
  FOLD = FOLD || foldTex();
  const g = new T.Group(); g.position.set(...pos); g.rotation.y = o.ry || 0; parent.add(g);
  const skin = phys(o.skin || '#a8714a', { r: 0.5, sheen: 0.4, sheenColor: '#ffc8a0', cc: 0.1 });
  const kurta = phys(o.kurta || '#f2ece0', { r: 0.85, sheen: 0.7, sheenColor: '#ffffff', bump: FOLD, bs: 2.5, map: clothTex([244, 238, 226]) });
  const dhotiM = phys('#f7f3ea', { r: 0.9, sheen: 0.6, bump: FOLD, bs: 2 });
  const dark = std('#1d140e', { r: 0.6 });
  const sit = o.pose === 'write';
  const body = new T.Group(); body.position.y = sit ? -0.62 : 0; g.add(body);
  if (!sit) {
    mesh(body, lathe([[0, 0.1], [0.2, 0.1], [0.24, 0.35], [0.22, 0.65], [0.18, 0.72], [0, 0.72]]), dhotiM, [-0.11, 0, 0], [0, 0, 0], [0.9, 1, 0.9]);
    mesh(body, lathe([[0, 0.1], [0.2, 0.1], [0.24, 0.35], [0.22, 0.65], [0.18, 0.72], [0, 0.72]]), dhotiM, [0.11, 0, 0], [0, 0, 0], [0.9, 1, 0.9]);
    [-0.12, 0.12].forEach(x0 => { mesh(body, new T.SphereGeometry(0.07, 12, 8), skin, [x0, 0.07, 0.04], [0, 0, 0], [1, 0.6, 1.6]); mesh(body, new T.BoxGeometry(0.15, 0.025, 0.28), dark, [x0, 0.012, 0.05]); });
  } else {
    [-1, 1].forEach(s => { mesh(body, new T.CapsuleGeometry(0.12, 0.5, 8, 14), dhotiM, [s * 0.08, 0.72, 0.18], [Math.PI / 2, 0, s * 1.25]); mesh(body, new T.SphereGeometry(0.07, 10, 8), skin, [-s * 0.32, 0.7, 0.32], [0, 0, 0], [1.6, 0.6, 1]); });
  }
  // kurta
  mesh(body, lathe([[0, 1.52], [0.2, 1.5], [0.27, 1.42], [0.26, 1.2], [0.27, 0.95], [0.33, 0.7], [0.35, 0.62], [0, 0.62]], 32), kurta, [0, 0, 0], [0, 0, 0], [1, 1, 0.78]);
  mesh(body, new T.TorusGeometry(0.1, 0.022, 8, 20), kurta, [0, 1.52, 0], [Math.PI / 2, 0, 0]);
  [0, 1, 2].forEach(k => mesh(body, new T.SphereGeometry(0.014, 8, 6), GOLDISH, [0, 1.44 - k * 0.07, 0.205]));
  if (o.shawl) { const sg = new T.TorusGeometry(0.26, 0.05, 10, 30, Math.PI * 1.15); mesh(body, sg, phys(o.shawl, { r: 0.8, sheen: 0.6 }), [0.02, 1.25, 0], [0.3, Math.PI / 2, 0.9], [1, 1.25, 0.8]); }
  // head
  const head = new T.Group(); head.position.set(0, 1.74, 0.02); head.rotation.set(o.hx || 0, o.hy || 0, o.hz || 0); body.add(head);
  mesh(body, new T.CylinderGeometry(0.06, 0.07, 0.14, 12), skin, [0, 1.6, 0]);
  mesh(head, new T.SphereGeometry(0.16, 32, 24), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.1, 1]);
  mesh(head, new T.SphereGeometry(0.1, 20, 14), skin, [0, -0.08, 0.06], [0, 0, 0], [1, 0.7, 0.9]);                    // jaw
  [-1, 1].forEach(s => { mesh(head, new T.SphereGeometry(0.035, 12, 8), skin, [s * 0.155, 0, 0], [0, 0, 0], [0.5, 1, 0.8]);
    mesh(head, new T.SphereGeometry(0.026, 14, 10), phys('#f4f1ea', { r: 0.2, cc: 1 }), [s * 0.056, 0.03, 0.135]);
    mesh(head, new T.SphereGeometry(0.014, 10, 8), phys('#140c08', { r: 0.1, cc: 1 }), [s * 0.056, 0.03, 0.158]);
    mesh(head, new T.CapsuleGeometry(0.009, 0.045, 4, 8), dark, [s * 0.058, 0.075, 0.14], [0, 0, Math.PI / 2 + s * 0.15]);
    if (o.mustache !== false) mesh(head, new T.CapsuleGeometry(0.014, 0.06, 4, 8), dark, [s * 0.036, -0.06, 0.15], [0, 0, Math.PI / 2 - s * 0.35]); });
  mesh(head, new T.ConeGeometry(0.03, 0.07, 10), skin, [0, -0.01, 0.17], [Math.PI / 2 + 0.3, 0, 0]);
  mesh(head, new T.CapsuleGeometry(0.008, 0.05, 4, 8), std('#6a2a22', { r: 0.5 }), [0, -0.1, 0.15], [0, 0, Math.PI / 2]);
  if (o.tilak) mesh(head, new T.SphereGeometry(0.012, 8, 6), std('#c0201a', { r: 0.4 }), [0, 0.09, 0.155]);
  // pagdi (layered turban + tail)
  const pc = o.pagdi || '#c8352b', pm = phys(pc, { r: 0.75, sheen: 0.7, sheenColor: '#ffe0b0', bump: FOLD, bs: 1.5 });
  for (let k = 0; k < 4; k++) mesh(head, new T.TorusGeometry(0.15 - k * 0.012, 0.045, 12, 28), pm, [0, 0.09 + k * 0.045, -0.01], [Math.PI / 2 + (k % 2 ? 0.18 : -0.12), (k - 1.5) * 0.2, 0]);
  mesh(head, new T.SphereGeometry(0.13, 20, 14), pm, [0, 0.17, -0.01], [0, 0, 0], [1, 0.7, 1]);
  const tail = new T.PlaneGeometry(0.1, 0.35, 2, 8); const tp = tail.attributes.position; for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.pow((0.175 - tp.getY(i)) / 0.35, 2) * -0.08); tail.computeVertexNormals();
  const tm = pm.clone(); tm.side = T.DoubleSide; mesh(head, tail, tm, [0.02, -0.02, -0.17], [0.15, 0, 0]);
  // arms: shoulder -> elbow
  const arm = (s, sh, el, prop) => {
    const S = new T.Group(); S.position.set(s * 0.27, 1.42, 0); S.rotation.set(sh[0], sh[1], sh[2]); body.add(S);
    mesh(S, new T.CapsuleGeometry(0.07, 0.26, 6, 12), kurta, [0, -0.17, 0]);
    const E = new T.Group(); E.position.set(0, -0.34, 0); E.rotation.set(el[0], el[1], el[2]); S.add(E);
    mesh(E, new T.CapsuleGeometry(0.06, 0.22, 6, 12), kurta, [0, -0.14, 0]);
    const hand = mesh(E, new T.SphereGeometry(0.055, 14, 10), skin, [0, -0.31, 0.01], [0, 0, 0], [0.8, 1.1, 0.55]);
    if (prop === 'paper') mesh(E, new T.PlaneGeometry(0.2, 0.27), std('#efe3c8', { r: 0.85, side: T.DoubleSide }), [0.02, -0.42, 0.06], [0.25, 0.2, 0.15]);
    if (prop === 'pen') mesh(E, new T.CylinderGeometry(0.006, 0.006, 0.16, 6), dark, [0, -0.36, 0.05], [0.9, 0, 0]);
  };
  const P = o.pose || 'listen';
  if (P === 'talk') { arm(-1, [0, 0, 0.12], [0, 0, 0]); arm(1, [-0.9, 0, -0.25], [-1.1, 0, 0.3]); }
  else if (P === 'raise') { arm(-1, [0, 0, 0.15], [-0.4, 0, 0]); arm(1, [0, 0, -2.75], [-0.25, 0, 0], 'paper'); }
  else if (P === 'write') { arm(-1, [-0.6, 0, 0.35], [-1.0, 0, 0]); arm(1, [-0.7, 0, -0.3], [-1.0, 0, 0], 'pen'); mesh(body, new T.BoxGeometry(0.42, 0.04, 0.3), std('#7a2a1a', { r: 0.6 }), [0, 0.8, 0.36], [0.2, 0, 0]); mesh(body, new T.BoxGeometry(0.4, 0.02, 0.28), std('#efe3c8', { r: 0.85 }), [0, 0.83, 0.36], [0.2, 0, 0]); }
  else if (P === 'offer') { arm(-1, [-1.1, 0.2, 0.1], [-0.4, 0, 0], 'paper'); arm(1, [0, 0, -0.12], [0, 0, 0]); }
  else { arm(-1, [-0.25, 0, 0.18], [-0.9, 0, -0.4]); arm(1, [-0.25, 0, -0.18], [-0.9, 0, 0.4]); }
  return g;
}
export async function build(fj) {
  reseed(77);
  const { scene, camera } = fj;
  const sky = new Sky(); sky.scale.setScalar(5000); const u = sky.material.uniforms; u.turbidity.value = 6; u.rayleigh.value = 2.2; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.85;
  const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - 14), T.MathUtils.degToRad(-120)); u.sunPosition.value.copy(sunDir); scene.add(sky);
  const env = new T.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(100); Object.keys(u).forEach(k => sky2.material.uniforms[k].value = u[k].value); env.add(sky2);
  cinematic(fj, { exposure: 0.6, env: 0.7, envScene: env, fov: 39, bloom: [0], dof: [17.2, 0.0035, 0.012] });
  scene.background = null; scene.fog = new T.Fog('#d9a46c', 18, 90);
  // ground
  const dirt = canvasTex(1024, 1024, (x, w, h) => { noiseFill(x, w, h, [176, 132, 88], 0.18, 200); for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 90 : 220},${R() < 0.5 ? 70 : 190},50,0.35)`; x.fillRect(R() * w, R() * h, 2 + R() * 3, 2 + R() * 3); } }, { rep: [12, 12] });
  mesh(scene, new T.PlaneGeometry(300, 300), std('#ffffff', { map: dirt, r: 0.95, bump: grayTex(128, 90, [24, 24]), bs: 2 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // old Bombay street behind: 2-3 storey houses with balconies, warm washed colours
  const bld = new T.Group(); bld.position.set(0, 0, -20); scene.add(bld);
  const walls = ['#c98d4e', '#b8654a', '#d8b27a', '#8fa79a', '#c7a06a', '#a45a3c', '#d9c29a'];
  let bx = -34;
  while (bx < 40) { const w = rnd(5, 8), hh = rnd(7, 12), col = walls[Math.floor(R() * walls.length)]; const wm = std(col, { r: 0.9, map: grayTex(200, 40, [2, 2]) }), trim = std('#efe2c6', { r: 0.8 }), wood = std('#4a2e1c', { r: 0.7 });
    mesh(bld, new T.BoxGeometry(w, hh, 6), wm, [bx + w / 2, hh / 2, rnd(-1.5, 1.5)]);
    mesh(bld, new T.BoxGeometry(w + 0.5, 0.5, 6.6), trim, [bx + w / 2, hh + 0.25, 0]);
    const fl = Math.floor(hh / 3.4);
    for (let f = 0; f < fl; f++) { const y = 1.8 + f * 3.4; for (let k = 0; k < Math.floor(w / 1.8); k++) { const x0 = bx + 1.1 + k * 1.8; mesh(bld, new T.BoxGeometry(0.9, 1.7, 0.1), wood, [x0, y, 3.05]); mesh(bld, new T.BoxGeometry(1.1, 0.15, 0.3), trim, [x0, y + 0.95, 3.1]); }
      if (f > 0) { mesh(bld, new T.BoxGeometry(w - 0.4, 0.15, 1.1), wood, [bx + w / 2, y - 1.0, 3.5]); for (let k = 0; k < w * 2.2; k++) mesh(bld, new T.BoxGeometry(0.05, 0.8, 0.05), wood, [bx + 0.3 + k * 0.45, y - 0.55, 4.0]); mesh(bld, new T.BoxGeometry(w - 0.4, 0.08, 0.1), wood, [bx + w / 2, y - 0.15, 4.0]); } }
    bx += w + rnd(0, 0.4); }
  // bullock cart (simple) at the side of the street
  const cart = new T.Group(); cart.position.set(-9, 0, -8); cart.rotation.y = 0.5; scene.add(cart); const cw = std('#6a4428', { r: 0.8 });
  mesh(cart, new T.BoxGeometry(2.6, 0.15, 1.6), cw, [0, 1.0, 0]); [-1, 1].forEach(s2 => { mesh(cart, new T.TorusGeometry(0.75, 0.07, 8, 24), cw, [0, 0.78, s2 * 0.9]); for (let k = 0; k < 6; k++) mesh(cart, new T.BoxGeometry(0.05, 1.4, 0.05), cw, [0, 0.78, s2 * 0.9], [0, 0, k / 6 * 3.14]); });
  mesh(cart, new T.BoxGeometry(2.6, 0.06, 0.06), cw, [2.4, 0.9, 0.3]); mesh(cart, new T.BoxGeometry(2.6, 0.06, 0.06), cw, [2.4, 0.9, -0.3]);
  [[0.4, -0.3], [-0.5, 0.35], [0.1, 0.4]].forEach(([x0, z0]) => mesh(cart, new T.SphereGeometry(0.4, 12, 10), std('#b89a6a', { r: 0.95 }), [x0, 1.35, z0], [0, 0, 0], [1.2, 0.8, 1]));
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
  for (let i = 0; i < 45; i++) { const t0 = tips[Math.floor(R() * tips.length)], f = rnd(0.25, 1); const top = V(t0.x * f, rnd(5.5, 8) , t0.z * f); const thick = R() < 0.35, len = thick ? top.y : rnd(0.8, 2.6); limb(roots, top, top.clone().add(V(rnd(-0.2, 0.2), -len, rnd(-0.2, 0.2))), thick ? 0.09 : 0.018, thick ? 0.12 : 0.006); }
  mesh(scene, mergeGeometries(roots), std('#7a6450', { r: 0.9 }));
  // canopy: leaf cards
  const lt = leafTex(), lm = std('#ffffff', { map: lt, r: 0.75, side: T.DoubleSide, alphaTest: 0.45 }); lm.color = new T.Color('#c4dc96'); lm.emissive = new T.Color('#2e4a12'); lm.emissiveIntensity = 0.5;
  const N = 9000, leaf = new T.InstancedMesh(new T.PlaneGeometry(1.4, 1.4), lm, N), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), pv = new T.Vector3(), sv = new T.Vector3();
  const centers = tips.concat([V(0, 9.5, 0), V(4, 9, 2), V(-4, 9, -2)]);
  for (let i = 0; i < N; i++) { const c = centers[Math.floor(R() * centers.length)]; const r = Math.cbrt(R()) * 3.4; const th = R() * 6.28, ph = Math.acos(2 * R() - 1); pv.set(c.x + r * Math.sin(ph) * Math.cos(th), c.y + 1.2 + r * Math.cos(ph) * 0.55, c.z + r * Math.sin(ph) * Math.sin(th)); e.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.setFromEuler(e); const s = rnd(0.7, 1.3); sv.set(s, s, s); m4.compose(pv, q, sv); leaf.setMatrixAt(i, m4); const col = new T.Color().setHSL(0.24 + rnd(-0.03, 0.04), 0.45, 0.32 + rnd(-0.08, 0.1)); leaf.setColorAt(i, col); }
  leaf.castShadow = leaf.receiveShadow = true; scene.add(leaf);
  // durrie mat + ledgers + brokers
  const mat = canvasTex(512, 256, (x, w, h) => { const cs = ['#9c2f22', '#d9a441', '#24486e', '#9c2f22', '#e6dcc4']; for (let i = 0; i < 16; i++) { x.fillStyle = cs[i % 5]; x.fillRect(0, i * 16, w, 16); } x.globalAlpha = 0.25; noiseFill(x, w, h, [255, 255, 255], 0.5); x.globalAlpha = 1; });
  { const dg = new T.Group(); dg.position.set(1.2, 0.015, 4.4); dg.rotation.y = 0.2; scene.add(dg); const cs = ['#8e2a20', '#c9962e', '#22436a', '#8e2a20', '#d8ccb0', '#22436a', '#8e2a20']; cs.forEach((c, i) => mesh(dg, new T.BoxGeometry(5.4, 0.03, 3.4 / cs.length), std(c, { r: 0.95, map: clothTex() }), [0, 0, -1.7 + (i + 0.5) * 3.4 / cs.length])); mesh(dg, new T.BoxGeometry(5.6, 0.02, 3.6), std('#5a1a12', { r: 0.95 }), [0, -0.005, 0]); }
  [[0.2, 4.2], [1.9, 4.8]].forEach(([x0, z0]) => { mesh(scene, new T.BoxGeometry(0.7, 0.12, 0.5), std('#6b2a1a', { r: 0.6 }), [x0, 0.09, z0], [0, rnd(-0.5, 0.5), 0]); });
  const crowd = [
    [-1.4, 3.6, 0.5, { pose: 'talk', pagdi: '#c8352b', shawl: '#d9a441', hy: 0.3, tilak: 1 }],
    [0.0, 4.4, -2.6, { pose: 'offer', pagdi: '#e29a2a', skin: '#8d5a38', hy: -0.2 }],
    [1.4, 4.8, -0.2, { pose: 'write', pagdi: '#2c5fa0', skin: '#b57d54', hx: 0.35 }],
    [3.0, 3.4, -0.9, { pose: 'raise', pagdi: '#7a3f98', hy: 0.2, hx: -0.2 }],
    [-3.0, 5.4, 0.9, { pose: 'listen', pagdi: '#1f7a62', skin: '#8d5a38', shawl: '#9c2f22' }],
    [4.2, 5.6, -2.0, { pose: 'talk', pagdi: '#e6d6a0', skin: '#a8714a', hy: 0.4 }],
    [-0.4, 6.4, 0.2, { pose: 'write', pagdi: '#c8352b', skin: '#8d5a38', hx: 0.3, mustache: false }],
  ];
  crowd.forEach(([x0, z0, ry, o]) => broker(scene, [x0, 0, z0], { ...o, ry: Math.atan2(8 - x0, 17.5 - z0) + (ry - 0.3) * 0.9 }));
  // golden sun + fill
  const sun = sunLight(scene, '#ffc98a', 3.2, [sunDir.x * 80, sunDir.y * 80, sunDir.z * 80], 26, 4096); sun.target.position.set(0, 0, 2);
  scene.add(new T.HemisphereLight('#ffd8a8', '#6a4a30', 1.1));
  // dust motes
  const dp = []; for (let i = 0; i < 1400; i++) dp.push(rnd(-14, 14), rnd(0.2, 7), rnd(-6, 14)); const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3));
  scene.add(new T.Points(dg, new T.PointsMaterial({ size: 0.05, color: '#ffe2b0', transparent: true, opacity: 0.7, depthWrite: false })));
  camera.position.set(9, 1.6, 20); camera.lookAt(0.9, 3.4, 3.6);
  if (ANIM) {
    const motes = scene.children.filter(o => o.isPoints);
    fj.updaters.push(t => motes.forEach((o, k) => { o.position.x = t * 0.12; o.position.y = Math.sin(t * 0.4 + k) * 0.15; }));
    camMove(fj, { pos: [12, 2.6, 26], look: [0.9, 4.0, 3.6] }, { pos: [7.4, 1.45, 16.2], look: [0.9, 2.7, 3.8] }, { shake: 0.04, focus: [23, 13.4] });
    screenFade(fj, '#ffe2a8', t => Math.pow(1 - clamp01(t / 0.5), 2) * 0.9);
  }
  const front = new T.DirectionalLight('#ffd9a8', 1.3); front.position.set(12, 6, 20); scene.add(front);
  // fallen leaves + stones
  const fl = new T.InstancedMesh(new T.PlaneGeometry(0.16, 0.1), std('#b08a4a', { r: 0.9, side: T.DoubleSide }), 300), fm = new T.Matrix4(), fq = new T.Quaternion();
  for (let i = 0; i < 300; i++) { fq.setFromEuler(new T.Euler(-Math.PI / 2 + rnd(-0.3, 0.3), rnd(0, 6), 0)); fm.compose(new T.Vector3(rnd(-8, 9), 0.01, rnd(-4, 7.5)), fq, new T.Vector3(1, 1, 1)); fl.setMatrixAt(i, fm); fl.setColorAt(i, new T.Color().setHSL(rnd(0.06, 0.14), 0.5, rnd(0.4, 0.55))); } fl.receiveShadow = true; scene.add(fl);
  plusPost(fj, { rays: { world: sunDir.clone().multiplyScalar(2000).toArray(), density: 1.0, weight: 0.05, threshold: 1.2, exposure: 1.3, decay: 0.975, radius: 0.55, tint: '#ffcf8a' }, grade: { sat: 1.1, contrast: 1.1, sh: [0.02, 0.02, 0.06], hi: [0.12, 0.07, 0.0], ca: 0.003 } });
  flare(fj, sunDir.clone().multiplyScalar(2000).toArray(), '#ffd28a', 1.2, { glow: 0.5, streak: 0.4 });
  filmLook(fj, { vig: 0.5, grain: 0.05 });
  ui(fj, { part: 2, series: 'Bargad ke ped se Dalal Street' });
}
