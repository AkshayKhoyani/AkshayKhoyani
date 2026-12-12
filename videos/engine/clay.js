// CLAYMATION kit (user 30 Nov 2026: "aisa claymation reel bana sakte hai?").
// Everything code-made: lumpy hand-shaped geometry, clay material with thumb-print texture,
// warm studio lights + soft shadows, miniature depth-of-field, and stop-motion timing (12 fps holds + "boil" jitter).
import * as FJ from '/engine/fj3d.js';
import { EffectComposer } from '/engine/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/engine/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { BokehPass } from '/engine/node_modules/three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from '/engine/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
const { THREE } = FJ;

// ---------- stop motion ----------
export const STEP = 1 / 12;                       // clay animators shoot "on twos": 12 poses per second
export const hold = t => Math.floor(t / STEP) * STEP;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// every object gets a tiny different nudge on each held frame, like real hands touching the puppets
export function boil(fj, objs, amt = 1) {
  objs.forEach((o, k) => { o.userData.base = { p: o.position.clone(), r: o.rotation.clone() }; });
  fj.updaters.push(t => {
    const f = Math.floor(t / STEP);
    objs.forEach((o, k) => {
      const b = o.userData.base, h = i => (hash(f * 13 + k * 7 + i) - 0.5) * amt;
      o.position.set(b.p.x + h(1) * 0.05, b.p.y + h(2) * 0.04, b.p.z + h(3) * 0.05);
      o.rotation.set(b.r.x + h(4) * 0.012, b.r.y + h(5) * 0.012, b.r.z + h(6) * 0.012);
    });
  });
}

// ---------- clay material ----------
let PRINT = null;
function printTex() {
  if (PRINT) return PRINT;
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) { const v = 100 + R() * 60; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * n, R() * n, 2, 2); }
  for (let i = 0; i < 40; i++) { // thumb prints: little groups of concentric arcs
    const cx = R() * n, cy = R() * n, r0 = 8 + R() * 18, a0 = R() * 6.28;
    for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(${R() < 0.5 ? 70 : 170},${R() < 0.5 ? 70 : 170},${R() < 0.5 ? 70 : 170},0.35)`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(cx, cy, r0 + k * 3.2, (r0 + k * 3.2) * 0.7, a0, 0, Math.PI * (1.1 + R() * 0.6)); x.stroke(); }
  }
  for (let i = 0; i < 120; i++) { x.strokeStyle = 'rgba(60,60,60,0.25)'; x.lineWidth = 1; x.beginPath(); const a = R() * n, b = R() * n; x.moveTo(a, b); x.lineTo(a + (R() - 0.5) * 40, b + (R() - 0.5) * 12); x.stroke(); } // tool scratches
  PRINT = new THREE.CanvasTexture(c); PRINT.wrapS = PRINT.wrapT = THREE.RepeatWrapping; return PRINT;
}
export function clay(color, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.r ?? 0.66, metalness: 0, sheen: 0.35, sheenRoughness: 0.9, sheenColor: new THREE.Color('#ffffff'),
    clearcoat: o.cc ?? 0.06, clearcoatRoughness: 0.6, bumpMap: printTex(), bumpScale: o.bump ?? 1.4 });
  return m;
}

// ---------- lumpy hand-made shapes ----------
function lumpy(geo, amt = 0.035, seed = 1) {
  geo = geo.toNonIndexed ? geo : geo; const p = geo.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  geo.computeVertexNormals(); const nr = geo.attributes.normal;
  const size = new THREE.Box3().setFromBufferAttribute(p).getSize(new THREE.Vector3()).length();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); n.fromBufferAttribute(nr, i);
    const q = v.clone().multiplyScalar(3.1 / size);
    const d = Math.sin(q.x * 2.3 + seed) * Math.cos(q.y * 1.9 + seed * 2) * Math.sin(q.z * 2.7 + seed * 3) + 0.4 * Math.sin(q.x * 5.1 + q.y * 4.3 + seed);
    v.addScaledVector(n, d * amt * size * 0.5); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}
export const G = {
  ball: (r, s = 1) => lumpy(new THREE.SphereGeometry(r, 48, 36), 0.03, s),
  pill: (r, l, s = 1) => lumpy(new THREE.CapsuleGeometry(r, l, 12, 28), 0.03, s),
  slab: (w, h, d, s = 1) => { const g = new THREE.BoxGeometry(w, h, d, 24, 12, 24); const p = g.attributes.position, v = new THREE.Vector3(); // round the edges
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82; const nx = v.x / (w / 2), ny = v.y / (h / 2), nz = v.z / (d / 2); const m = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)); const sx = Math.sign(nx) * Math.pow(Math.abs(nx), 1), r = Math.min(w, h, d) * 0.18;
      const cx = Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), cy = Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), cz = Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)); const dir = new THREE.Vector3(v.x - cx, v.y - cy, v.z - cz); if (dir.length() > 0) { dir.normalize().multiplyScalar(r); v.set(cx + dir.x, cy + dir.y, cz + dir.z); } p.setXYZ(i, v.x, v.y, v.z); }
    return lumpy(g, 0.012, s); },
  disc: (r, h, s = 1) => lumpy(new THREE.CylinderGeometry(r, r, h, 40, 2), 0.02, s),
  cone: (r, h, s = 1) => lumpy(new THREE.ConeGeometry(r, h, 32, 4), 0.03, s),
  roll: (r, len, s = 1) => lumpy(new THREE.CapsuleGeometry(r, len, 8, 16), 0.04, s),
};
export function mesh(parent, geo, color, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, o.mat || clay(color, o)); m.position.set(x, y, z); if (o.r3) m.rotation.set(...o.r3); if (o.s3) m.scale.set(...o.s3);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- the clay version of Junction Bhai ----------
export function clayBhai(parent, o = {}) {
  const g = new THREE.Group(), skin = '#e8b38a', suit = o.suit || '#1e3a6e';
  mesh(g, G.pill(1.15, 1.6, 2), suit, 0, 2.9, 0, { s3: [1, 1, 0.85] });                          // body
  mesh(g, G.slab(0.5, 1.7, 0.12, 3), '#f3f4f6', 0, 3.25, 0.98);                                     // shirt
  mesh(g, G.slab(0.28, 1.3, 0.14, 4), '#d4a62c', 0, 3.1, 1.06);                                      // tie
  const head = new THREE.Group(); head.position.set(0, 5.25, 0); g.add(head);
  mesh(head, G.ball(1.25, 5), skin, 0, 0, 0, { s3: [1, 1.05, 0.95] });
  mesh(head, G.ball(1.3, 6), '#3b2416', 0, 0.55, -0.12, { s3: [1.02, 0.62, 1.0] });                 // hair
  [-0.45, 0.45].forEach((x, i) => {
    mesh(head, G.ball(0.3, 7 + i), '#fafafa', x, 0.12, 1.05, { s3: [1, 1.15, 0.6] });              // eye white
    mesh(head, G.ball(0.13, 9 + i), '#111111', x + 0.03, 0.1, 1.25, { cc: 0.6, r: 0.3 });            // pupil
    mesh(head, G.roll(0.06, 0.38, 11 + i), '#2a1a10', x, 0.55, 1.08, { r3: [0, 0, Math.PI / 2 + (i ? -0.15 : 0.15)] }); // brow
    mesh(head, new THREE.TorusGeometry(0.33, 0.05, 8, 24), '#222222', x, 0.12, 1.12);              // glasses
  });
  mesh(head, G.ball(0.2, 13), '#dd9a72', 0, -0.2, 1.22, { s3: [1, 0.9, 1.1] });                     // nose
  const mouth = mesh(head, new THREE.TorusGeometry(0.32, 0.07, 8, 24, Math.PI), '#7f1d1d', 0, -0.55, 1.08, { r3: [0, 0, Math.PI] });
  [-1, 1].forEach(k => mesh(head, G.ball(0.25, 14 + k), skin, k * 1.22, 0, 0, { s3: [0.5, 1, 0.8] })); // ears
  const arms = [-1, 1].map(k => {
    const a = new THREE.Group(); a.position.set(k * 1.2, 3.8, 0); g.add(a);
    mesh(a, G.pill(0.34, 1.3, 16 + k), suit, 0, -0.85, 0); mesh(a, G.ball(0.36, 18 + k), skin, 0, -1.75, 0);
    a.rotation.z = k * 0.25; return a;
  });
  [-1, 1].forEach(k => { mesh(g, G.pill(0.38, 0.9, 20 + k), '#1f2937', k * 0.5, 1.0, 0); mesh(g, G.ball(0.5, 22 + k), '#111827', k * 0.5, 0.3, 0.25, { s3: [1, 0.55, 1.4] }); });
  parent.add(g); return { g, head, arms, mouth };
}

// ---------- studio look ----------
export function studio(fj, o = {}) {
  const { renderer: R, scene, camera } = fj;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposure ?? 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.children.filter(l => l.isLight).forEach(l => scene.remove(l));
  scene.background = new THREE.Color(o.bg || '#f3d9b1'); scene.fog = null;
  scene.add(new THREE.HemisphereLight(0xfff1e0, 0x8a6a50, 0.9));
  const key = new THREE.DirectionalLight(0xffe2c0, 2.6); key.position.set(8, 16, 12); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0005; Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd8ff, 0.7); fill.position.set(-12, 8, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1); rim.position.set(-4, 10, -12); scene.add(rim);
  const comp = new EffectComposer(R); comp.setSize(R.domElement.width, R.domElement.height); comp.addPass(new RenderPass(scene, camera));
  if (o.focus !== false) { const bp = new BokehPass(scene, camera, { focus: o.focus || 20, aperture: o.aperture ?? 0.0022, maxblur: 0.006 }); comp.addPass(bp); fj.bokeh = bp; }
  comp.addPass(new OutputPass()); fj.composer = comp;
}

// ---------- Chintu (kid) ----------
export function clayKid(parent, o = {}) {
  const g = new THREE.Group(), skin = '#e3a47a', shirt = o.shirt || '#f97316';
  mesh(g, G.pill(0.95, 1.0, 31), shirt, 0, 2.35, 0, { s3: [1, 1, 0.85] });
  mesh(g, G.slab(1.2, 0.35, 0.1, 32), '#fde68a', 0, 2.6, 0.82);                                    // shirt stripe
  const head = new THREE.Group(); head.position.set(0, 4.35, 0); g.add(head);
  mesh(head, G.ball(1.35, 33), skin, 0, 0, 0, { s3: [1, 0.98, 0.95] });
  mesh(head, G.ball(1.4, 34), '#2b1a10', 0, 0.45, -0.2, { s3: [1.0, 0.65, 0.98] });               // hair
  mesh(head, G.ball(1.38, 35), o.cap || '#dc2626', 0, 0.75, -0.05, { s3: [1.02, 0.45, 1.02] });    // cap
  mesh(head, G.slab(1.6, 0.18, 1.1, 36), o.cap || '#dc2626', 0, 0.62, 1.15, { r3: [0.15, 0, 0] }); // cap peak
  const eyes = [-0.48, 0.48].map((x, i) => { mesh(head, G.ball(0.34, 37 + i), '#fafafa', x, 0.0, 1.08, { s3: [1, 1.2, 0.6] }); return mesh(head, G.ball(0.16, 39 + i), '#111111', x + 0.02, -0.02, 1.3, { cc: 0.6, r: 0.3 }); });
  [-0.48, 0.48].forEach((x, i) => mesh(head, G.roll(0.06, 0.35, 41 + i), '#2a1a10', x, 0.42, 1.15, { r3: [0, 0, Math.PI / 2 + (i ? -0.2 : 0.2)] }));
  mesh(head, G.ball(0.18, 43), '#d48a62', 0, -0.3, 1.3);
  [-0.85, 0.85].forEach(x => mesh(head, G.ball(0.25, 44), '#f4a0a0', x, -0.35, 1.0, { s3: [1, 0.6, 0.4] }));   // cheeks
  const mouth = mesh(head, new THREE.TorusGeometry(0.3, 0.07, 8, 24, Math.PI), '#7f1d1d', 0, -0.62, 1.12, { r3: [0, 0, Math.PI] });
  const arms = [-1, 1].map(k => { const a = new THREE.Group(); a.position.set(k * 1.0, 3.0, 0); g.add(a); mesh(a, G.pill(0.3, 0.9, 45 + k), shirt, 0, -0.6, 0); mesh(a, G.ball(0.32, 47 + k), skin, 0, -1.3, 0); a.rotation.z = k * 0.25; return a; });
  [-1, 1].forEach(k => { mesh(g, G.pill(0.36, 0.5, 49 + k), '#2563eb', k * 0.42, 1.05, 0); mesh(g, G.pill(0.26, 0.4, 51 + k), skin, k * 0.42, 0.55, 0); mesh(g, G.ball(0.42, 53 + k), '#f8fafc', k * 0.42, 0.22, 0.2, { s3: [1, 0.55, 1.4] }); });
  parent.add(g); return { g, head, arms, mouth, eyes };
}
export function piggy(parent, color = '#f6a5c0') {
  const pig = new THREE.Group(); parent.add(pig);
  mesh(pig, G.ball(2.6, 40), color, 0, 2.8, 0, { s3: [1.2, 1, 1] });
  mesh(pig, G.disc(0.9, 0.7, 41), '#ef8fae', 3.1, 2.7, 0, { r3: [0, 0, Math.PI / 2] });
  [-0.3, 0.3].forEach(z => mesh(pig, G.ball(0.14, 42), '#7a2e44', 3.48, 2.7, z));
  [-1, 1].forEach(z => { mesh(pig, G.cone(0.6, 1, 43), '#ef8fae', 1.9, 4.8, z * 0.9, { r3: [0, 0, -0.4] }); mesh(pig, G.ball(0.25, 44), '#111', 2.3, 3.6, z * 1.0); });
  [[-1.6, -1], [-1.6, 1], [1.6, -1], [1.6, 1]].forEach(([x, z], i) => mesh(pig, G.pill(0.5, 0.6, 45 + i), '#ef8fae', x, 0.6, z));
  mesh(pig, G.slab(1.4, 0.2, 0.3, 50), '#5b1d2f', 0, 5.55, 0);
  return pig;
}
