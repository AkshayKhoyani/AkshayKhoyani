// Amsterdam Exchange (Beurs van Hendrick de Keyser, opened 1611): arcaded courtyard, merchants trading share papers. Morning light.
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, grayTex, clothTex, std, phys, mesh, cinematic, filmLook, ui, mergeGeometries } from './lib.js';
import { PLUS, plusPost, flare, ANIM, DURQ, camMove } from './lib.js';
import { Sky } from '/engine/node_modules/three/examples/jsm/objects/Sky.js';

const brickTex = () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#d9cbb0'; x.fillRect(0, 0, w, h); for (let r = 0; r < 32; r++) for (let c = 0; c < 9; c++) { const o = (r % 2) * 28; x.fillStyle = `rgb(${150 + R() * 40},${62 + R() * 22},${44 + R() * 16})`; x.fillRect(c * 57 + o - 28, r * 16 + 1, 54, 13); } }, { rep: [6, 3] });
const stoneTex = () => canvasTex(512, 512, (x, w, h) => { noiseFill(x, w, h, [196, 184, 160], 0.12, 0); x.strokeStyle = 'rgba(60,50,40,0.45)'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke(); } for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) { const X = c * 128 + (r % 2) * 64; x.beginPath(); x.moveTo(X, r * 64); x.lineTo(X, r * 64 + 64); x.stroke(); } }, { rep: [10, 8] });
let MATS = null;
function merchant(parent, pos, ry, o = {}) {
  MATS = MATS || { coat: phys('#15151a', { r: 0.7, sheen: 0.8, sheenColor: '#6a6a80' }), coat2: phys('#2a1d16', { r: 0.7, sheen: 0.6, sheenColor: '#8a6a50' }), coat3: phys('#1e2a3a', { r: 0.7, sheen: 0.6 }), ruff: phys('#f4f1ea', { r: 0.8, sheen: 0.5 }), skin: phys('#e2b08c', { r: 0.5, sheen: 0.3 }), skin2: phys('#c98f6a', { r: 0.5 }), hat: std('#0e0e12', { r: 0.6 }), dark: std('#120c08', { r: 0.6 }), paper: std('#efe3c8', { r: 0.85, side: T.DoubleSide }), hose: std('#20201f', { r: 0.7 }) };
  const M = MATS, g = new T.Group(); g.position.set(...pos); g.rotation.y = ry; g.scale.setScalar(o.s || 1); parent.add(g);
  const coat = [M.coat, M.coat2, M.coat3][o.c ?? 0], skin = o.k ? M.skin2 : M.skin;
  [-0.1, 0.1].forEach(x0 => { mesh(g, new T.CylinderGeometry(0.06, 0.055, 0.6, 10), M.hose, [x0, 0.3, 0]); mesh(g, new T.BoxGeometry(0.12, 0.05, 0.24), M.dark, [x0, 0.025, 0.04]); });
  mesh(g, new T.LatheGeometry([[0, 0.55], [0.3, 0.55], [0.32, 0.75], [0.27, 1.05], [0.25, 1.35], [0.21, 1.47], [0, 1.47]].map(([a, b]) => new T.Vector2(a, b)), 28), coat, [0, 0, 0], [0, 0, 0], [1, 1, 0.8]);
  mesh(g, new T.CylinderGeometry(0.2, 0.2, 0.08, 24), M.ruff, [0, 1.5, 0], [0, 0, 0], [1, 1, 0.9]);
  for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28; mesh(g, new T.SphereGeometry(0.045, 8, 6), M.ruff, [Math.cos(a) * 0.17, 1.51, Math.sin(a) * 0.15]); }
  const head = new T.Group(); head.position.set(0, 1.68, 0); head.rotation.set(o.hx || 0, o.hy || 0, 0); g.add(head);
  mesh(head, new T.SphereGeometry(0.14, 24, 18), skin, [0, 0, 0], [0, 0, 0], [0.95, 1.1, 1]);
  [-1, 1].forEach(s => { mesh(head, new T.SphereGeometry(0.018, 10, 8), std('#1a120c', { r: 0.2 }), [s * 0.05, 0.025, 0.125]); if (o.beard !== false) mesh(head, new T.CapsuleGeometry(0.012, 0.05, 4, 8), M.dark, [s * 0.032, -0.05, 0.13], [0, 0, Math.PI / 2 - s * 0.35]); });
  if (o.beard !== false) mesh(head, new T.ConeGeometry(0.05, 0.12, 10), M.dark, [0, -0.15, 0.08], [Math.PI + 0.25, 0, 0]);
  mesh(head, new T.ConeGeometry(0.025, 0.06, 8), skin, [0, -0.005, 0.15], [Math.PI / 2 + 0.3, 0, 0]);
  // tall brimmed hat
  mesh(head, new T.CylinderGeometry(0.3, 0.3, 0.02, 28), M.hat, [0, 0.12, 0], [0.06, 0, 0]); mesh(head, new T.CylinderGeometry(0.13, 0.15, o.tall ? 0.3 : 0.2, 22), M.hat, [0, o.tall ? 0.27 : 0.22, 0]);
  const arm = (s, sh, el, paper) => { const S = new T.Group(); S.position.set(s * 0.25, 1.38, 0); S.rotation.set(...sh); g.add(S); mesh(S, new T.CapsuleGeometry(0.065, 0.25, 6, 10), coat, [0, -0.16, 0]);
    const E = new T.Group(); E.position.set(0, -0.32, 0); E.rotation.set(...el); S.add(E); mesh(E, new T.CapsuleGeometry(0.055, 0.2, 6, 10), coat, [0, -0.13, 0]); mesh(E, new T.SphereGeometry(0.05, 12, 10), skin, [0, -0.29, 0.01]);
    if (paper) mesh(E, new T.PlaneGeometry(0.2, 0.26), M.paper, [0.02, -0.38, 0.07], [0.3, 0.2, 0.1]); return S; };
  const P = o.pose || 'talk';
  const arms = P === 'offer' ? [arm(-1, [0, 0, 0.12], [0, 0, 0]), arm(1, [-1.2, 0, -0.1], [-0.3, 0, 0], true)]
    : P === 'raise' ? [arm(-1, [0, 0, 0.12], [-0.3, 0, 0]), arm(1, [0, 0, -2.7], [-0.2, 0, 0], true)]
    : P === 'read' ? [arm(-1, [-0.8, 0, 0.3], [-1.0, 0, 0], true), arm(1, [-0.8, 0, -0.3], [-1.0, 0, 0])]
    : [arm(-1, [-0.3, 0, 0.15], [-0.8, 0, -0.3]), arm(1, [-0.9, 0, -0.3], [-1.0, 0, 0.3])];
  g.userData = { arms, P, ph: R() * 6 };
  return g;
}
export async function build(fj, shot) {
  reseed(11);
  const { scene, camera } = fj;
  const sky = new Sky(); sky.scale.setScalar(5000); const u = sky.material.uniforms; u.turbidity.value = 4; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.85;
  const sunDir = new T.Vector3().setFromSphericalCoords(1, T.MathUtils.degToRad(90 - 24), T.MathUtils.degToRad(-35)); u.sunPosition.value.copy(sunDir); scene.add(sky);
  const env = new T.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(100); Object.keys(u).forEach(k => sky2.material.uniforms[k].value = u[k].value); env.add(sky2);
  cinematic(fj, { exposure: 0.42, env: 0.6, envScene: env, fov: 40, bloom: [0], dof: [20, 0.003, 0.01] });
  scene.background = null; scene.fog = new T.Fog('#e9cfa8', 40, 160);
  const W = 34, D = 22;
  mesh(scene, new T.PlaneGeometry(200, 200), std('#ffffff', { map: stoneTex(), r: 0.85, bump: grayTex(128, 60, [20, 20]), bs: 0.6 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  const brick = std('#ffffff', { map: brickTex(), r: 0.85, bump: grayTex(128, 60, [6, 3]), bs: 0.8 }), sand = std('#e4d2b0', { r: 0.7, map: grayTex(256, 40, [2, 2]) }), slate = std('#3a3f46', { r: 0.6, map: grayTex(256, 60, [8, 4]) }), win = phys('#2a3a48', { r: 0.1, m: 0.2, cc: 1 }), wood = std('#3a2414', { r: 0.6 });
  // four arcaded wings around the courtyard
  const wing = (len, x0, z0, ry) => {
    const g = new T.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry; scene.add(g);
    const n = Math.round(len / 3.2), step = len / n, depth = 6;
    mesh(g, new T.BoxGeometry(len + 6, 0.3, depth), sand, [0, 0.15, -depth / 2]);
    mesh(g, new T.BoxGeometry(len + 6, 6.6, 0.6), brick, [0, 8.1, -0.1]); mesh(g, new T.BoxGeometry(len + 6, 0.6, depth + 0.8), sand, [0, 4.75, -depth / 2 + 0.2]);
    mesh(g, new T.BoxGeometry(len + 6, 5.2, 0.4), brick, [0, 2.6, -depth + 0.2]);
    mesh(g, new T.BoxGeometry(len + 6, 0.5, 0.9), sand, [0, 11.5, 0]);
    // steep slate roof with dormers
    const rs = new T.Shape(); rs.moveTo(-depth / 2 - 0.6, 0); rs.lineTo(depth / 2 + 0.6, 0); rs.lineTo(0, 6.5); rs.closePath();
    mesh(g, new T.ExtrudeGeometry(rs, { depth: len + 6, bevelEnabled: false }), slate, [len / 2 + 3, 11.7, -depth / 2 + 0.2], [0, -Math.PI / 2, 0]);
    for (let i = 0; i < n; i++) { const x = -len / 2 + step * (i + 0.5);
      const col = mesh(g, new T.CylinderGeometry(0.32, 0.38, 4.2, 18), sand, [x - step / 2, 2.4, 0.15]); mesh(g, new T.BoxGeometry(0.95, 0.3, 0.95), sand, [x - step / 2, 0.45, 0.15]); mesh(g, new T.BoxGeometry(0.9, 0.3, 0.9), sand, [x - step / 2, 4.5, 0.15]);
      mesh(g, new T.TorusGeometry(step / 2 - 0.35, 0.28, 8, 24, Math.PI), sand, [x, 4.35 - (step / 2 - 0.35) * 0 - 0.15, 0.15], [0, 0, 0], [1, 0.55, 1]);
      mesh(g, new T.BoxGeometry(1.3, 2.1, 0.1), win, [x, 7.9, 0.22]); mesh(g, new T.BoxGeometry(1.6, 0.22, 0.3), sand, [x, 9.05, 0.3]); mesh(g, new T.BoxGeometry(1.5, 0.18, 0.3), sand, [x, 6.8, 0.3]);
      mesh(g, new T.BoxGeometry(0.06, 2.1, 0.12), wood, [x, 7.9, 0.27]); mesh(g, new T.BoxGeometry(1.3, 0.06, 0.12), wood, [x, 7.9, 0.27]);
      if (i % 2 === 0) { const dm = new T.Group(); dm.position.set(x, 13.4, -0.6); g.add(dm); mesh(dm, new T.BoxGeometry(1.4, 1.8, 1.4), brick, [0, 0, 0]); mesh(dm, new T.BoxGeometry(0.8, 1.0, 0.1), win, [0, 0, 0.71]);
        const ds = new T.Shape(); ds.moveTo(-0.85, 0); ds.lineTo(0.85, 0); ds.lineTo(0, 0.9); ds.closePath(); mesh(dm, new T.ExtrudeGeometry(ds, { depth: 1.5, bevelEnabled: false }), sand, [0, 0.9, -0.75]); } }
    return g;
  };
  wing(W, 0, -D / 2, 0); wing(W, 0, D / 2, Math.PI); wing(D, -W / 2, 0, Math.PI / 2); wing(D, W / 2, 0, -Math.PI / 2);
  // bell tower on the far wing
  const tw = new T.Group(); tw.position.set(0, 0, -D / 2 - 3); scene.add(tw);
  mesh(tw, new T.BoxGeometry(5, 20, 5), brick, [0, 10, 0]); mesh(tw, new T.BoxGeometry(5.6, 0.6, 5.6), sand, [0, 20.3, 0]);
  mesh(tw, new T.CylinderGeometry(2.1, 2.1, 5, 8), sand, [0, 23, 0]); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28 + 0.39; mesh(tw, new T.BoxGeometry(0.8, 2.8, 0.1), std('#14100c', { r: 0.8 }), [Math.cos(a) * 2.02, 23.2, Math.sin(a) * 2.02], [0, -a + Math.PI / 2, 0]); }
  mesh(tw, new T.CylinderGeometry(0.2, 2.3, 7, 8), slate, [0, 29, 0]); mesh(tw, new T.SphereGeometry(0.35, 16, 12), std('#d9a23a', { m: 1, r: 0.3 }), [0, 32.7, 0]);
  const clk = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#efe6d0'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.strokeStyle = '#2a2018'; x.lineWidth = 10; x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; x.lineWidth = 8; x.beginPath(); x.moveTo(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); } x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 52); x.stroke(); x.beginPath(); x.moveTo(128, 128); x.lineTo(180, 150); x.stroke(); });
  mesh(tw, new T.CircleGeometry(1.6, 40), std('#ffffff', { map: clk, r: 0.6 }), [0, 16, 2.52]);
  // merchants: clusters trading papers
  const people = [];
  const spots = [[-6, 2], [-2, -3], [3, 1], [7, -2], [-9, -4], [0, 5], [9, 4], [-4, 6], [5, 7], [-11, 3], [11, -5], [1, -6]];
  spots.forEach(([cx, cz], gi) => { const n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + R(); const x = cx + Math.cos(a) * 0.75, z = cz + Math.sin(a) * 0.75; const ry = Math.atan2(cx - x, cz - z);
    people.push(merchant(scene, [x, 0.3, z], ry, { c: Math.floor(R() * 3), pose: ['talk', 'offer', 'read', 'raise', 'talk'][Math.floor(R() * 5)], k: R() < 0.3, tall: R() < 0.5, beard: R() < 0.7, s: rnd(0.95, 1.08), hy: rnd(-0.3, 0.3) })); } });
  // light
  scene.add(new T.HemisphereLight('#cfe0ff', '#8a6a48', 0.7));
  const sun = new T.DirectionalLight('#ffe1b8', 3.2); sun.position.copy(sunDir.clone().multiplyScalar(80)); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.far = 220; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  // dust in the air
  const dp = []; for (let i = 0; i < 900; i++) dp.push(rnd(-14, 14), rnd(0.3, 9), rnd(-9, 9)); const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ size: 0.05, color: '#fff2d0', transparent: true, opacity: 0.55, depthWrite: false })); scene.add(dust);
  camera.position.set(6.5, 2.4, 9); camera.lookAt(0, 3, -4);
  if (ANIM) {
    fj.updaters.push(t => { people.forEach(p => { const [a, b] = p.userData.arms; const w = Math.sin(t * 2.2 + p.userData.ph); b.rotation.x += 0; b.rotation.z = (p.userData.P === 'raise' ? -2.7 : b.rotation.z) + 0; b.rotation.x = (p.userData.P === 'raise' ? 0 : p.userData.P === 'offer' ? -1.2 : -0.9) + w * 0.12; p.children[0] && (p.rotation.y += Math.sin(t * 0.7 + p.userData.ph) * 0.0006); });
      dust.position.y = Math.sin(t * 0.3) * 0.2; dust.position.x = t * 0.15; });
    camMove(fj, { pos: [4, 17, 9.5], look: [0, 15, -14] }, { pos: [8.5, 3.0, 10.5], look: [0, 2.8, -4] }, { shake: 0.05, focus: [26, 14] });
  }
  if (PLUS) { plusPost(fj, { rays: { world: sunDir.clone().multiplyScalar(2000).toArray(), density: 0.9, weight: 0.05, threshold: 1.1, exposure: 1.2, decay: 0.975, radius: 0.5, tint: '#ffd9a0' }, grade: { sat: 1.12, contrast: 1.1, sh: [0.0, 0.02, 0.07], hi: [0.12, 0.07, 0.0], ca: 0.003 }, focusY: 0.42, band: 0.26 });
    flare(fj, sunDir.clone().multiplyScalar(2000).toArray(), '#ffe0a8', 1.0, { glow: 0.45, streak: 0.4 }); }
  filmLook(fj, { vig: 0.55, grain: 0.05 });
  ui(fj, { part: 1, series: 'Stock Market kaise bana?' });
}
