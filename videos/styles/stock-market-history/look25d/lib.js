// 2.5D "realistic illustration" kit for the Stock Market history series.
// three.js PBR + procedural (canvas) textures + cinematic post (bloom, tilt-shift DOF) + 2D overlays. Code only, no photos.
import * as FJ from '/engine/fj3d.js';
import { EffectComposer } from '/engine/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/engine/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/engine/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from '/engine/node_modules/three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from '/engine/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from '/engine/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from '/engine/node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '/engine/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
export const { THREE } = FJ;
const T = FJ.THREE;
export { RoundedBoxGeometry, mergeGeometries };

// ---------- random ----------
let s0 = 12345; export const R = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; export const rnd = (a, b) => a + R() * (b - a);
export const reseed = v => { s0 = v; };

// ---------- canvas textures ----------
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); if (o.color !== false) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.rep); }
  return t;
}
export function noiseFill(x, w, h, base, v, blobs = 0) {
  const img = x.createImageData(w, h), d = img.data;
  for (let i = 0; i < w * h; i++) { const k = 1 + (R() - 0.5) * v; d[i * 4] = base[0] * k; d[i * 4 + 1] = base[1] * k; d[i * 4 + 2] = base[2] * k; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < blobs; i++) { x.globalAlpha = 0.04 + R() * 0.07; x.fillStyle = R() < 0.5 ? '#000' : '#fff'; x.beginPath(); x.arc(R() * w, R() * h, 5 + R() * w * 0.08, 0, 7); x.fill(); }
  x.globalAlpha = 1;
}
// wood planks (u along grain)
export function woodTex(base = [120, 74, 40], o = {}) {
  return canvasTex(1024, 1024, (x, w, h) => {
    noiseFill(x, w, h, base, 0.1, 0);
    const n = o.planks || 6, ph = h / n;
    for (let p = 0; p < n; p++) {
      const k = 0.85 + R() * 0.3; x.fillStyle = `rgba(${base[0] * k},${base[1] * k},${base[2] * k},0.55)`; x.fillRect(0, p * ph, w, ph);
      for (let g = 0; g < 70; g++) { const y = p * ph + R() * ph; x.strokeStyle = `rgba(40,20,8,${0.05 + R() * 0.14})`; x.lineWidth = 0.6 + R() * 2.2; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= w; xx += 32) x.lineTo(xx, y + Math.sin(xx * 0.01 + g) * 3 + Math.sin(xx * 0.043 + p) * 1.5); x.stroke(); }
      for (let kn = 0; kn < 2; kn++) if (R() < 0.6) { const kx = R() * w, ky = p * ph + ph * (0.3 + R() * 0.4); for (let r = 14; r > 2; r -= 3) { x.strokeStyle = `rgba(50,25,10,${0.12})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(kx, ky, r * 2.2, r, 0, 0, 7); x.stroke(); } }
      x.fillStyle = 'rgba(20,10,4,0.75)'; x.fillRect(0, p * ph, w, 3);
      const j = R() * w; x.fillRect(j, p * ph, 3, ph);
      if (o.nails) { x.fillStyle = 'rgba(30,30,34,0.8)'; [8, w / 2, w - 12].forEach(nx => { x.beginPath(); x.arc(nx, p * ph + 12, 4, 0, 7); x.arc(nx, p * ph + ph - 12, 4, 0, 7); x.fill(); }); }
    }
    if (o.dirt) { for (let i = 0; i < 60; i++) { x.globalAlpha = 0.06; x.fillStyle = '#000'; x.beginPath(); x.arc(R() * w, R() * h, 20 + R() * 120, 0, 7); x.fill(); } x.globalAlpha = 1; }
  }, { rep: o.rep || [1, 1] });
}
// roughness / bump companion: grayscale noise
export function grayTex(v = 128, amp = 60, rep = [1, 1], streak = false) {
  return canvasTex(512, 512, (x, w, h) => { noiseFill(x, w, h, [v, v, v], amp / v, 80); if (streak) for (let i = 0; i < 400; i++) { x.strokeStyle = `rgba(${R() < 0.5 ? 0 : 255},0,0,0.05)`; x.beginPath(); const y = R() * h; x.moveTo(0, y); x.lineTo(w, y + (R() - 0.5) * 6); x.stroke(); } }, { rep, color: false });
}
export function parchmentTex(draw) {
  return canvasTex(1024, 1400, (x, w, h) => {
    noiseFill(x, w, h, [236, 218, 178], 0.07, 0);
    x.fillStyle = (() => { const g = x.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.85); g.addColorStop(0, 'rgba(255,245,220,0.35)'); g.addColorStop(1, 'rgba(120,80,30,0.55)'); return g; })(); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { x.globalAlpha = 0.05 + R() * 0.07; x.fillStyle = '#7a5022'; x.beginPath(); x.arc(R() * w, R() * h, 10 + R() * 90, 0, 7); x.fill(); } x.globalAlpha = 1;
    draw && draw(x, w, h);
  });
}
export function clothTex(base = [238, 226, 198]) {
  return canvasTex(512, 512, (x, w, h) => {
    noiseFill(x, w, h, base, 0.08, 0);
    x.strokeStyle = 'rgba(90,70,40,0.12)'; x.lineWidth = 1; for (let i = 0; i < w; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    x.strokeStyle = 'rgba(90,70,40,0.35)'; x.lineWidth = 3; for (let i = 0; i < w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    for (let i = 0; i < 18; i++) { x.globalAlpha = 0.08; x.fillStyle = '#5a3a1a'; x.beginPath(); x.arc(R() * w, h * (0.6 + R() * 0.4), 20 + R() * 80, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = 'rgba(120,90,50,0.25)'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10);
  });
}

// ---------- materials ----------
export const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: o.r ?? 0.7, metalness: o.m ?? 0, map: o.map || null, roughnessMap: o.rmap || null, bumpMap: o.bump || null, bumpScale: o.bs ?? 1, side: o.side ?? T.FrontSide, emissive: o.em ? new T.Color(o.em) : new T.Color(0), emissiveIntensity: o.ei ?? 1, transparent: !!o.transparent, opacity: o.opacity ?? 1, alphaTest: o.alphaTest ?? 0, alphaMap: o.alphaMap || null, envMapIntensity: o.env ?? 1, flatShading: !!o.flat });
export const phys = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: o.r ?? 0.5, metalness: o.m ?? 0, map: o.map || null, clearcoat: o.cc ?? 0, clearcoatRoughness: o.ccr ?? 0.2, sheen: o.sheen ?? 0, sheenColor: new T.Color(o.sheenColor || '#ffffff'), sheenRoughness: 0.8, transmission: o.tr ?? 0, thickness: o.th ?? 0, ior: o.ior ?? 1.5, side: o.side ?? T.FrontSide, bumpMap: o.bump || null, bumpScale: o.bs ?? 1, roughnessMap: o.rmap || null, envMapIntensity: o.env ?? 1, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
export const GOLD = () => phys('#f1b93c', { m: 1, r: 0.26, cc: 0.3, ccr: 0.25, rmap: grayTex(110, 70, [2, 2]) });
let HALO = null;
export function halo(parent, pos, size, color, op = 0.8) {
  if (!HALO) HALO = canvasTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const sp = new T.Sprite(new T.SpriteMaterial({ map: HALO, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
  sp.position.set(...pos); sp.scale.set(size, size, 1); parent.add(sp); return sp;
}
export const glow = (color, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), toneMapped: false });

// ---------- geometry ----------
export function coinGeo(r = 1, th = 0.12) {
  const h = th / 2, p = [[0, -h * 0.75], [r * 0.72, -h * 0.75], [r * 0.76, -h], [r * 0.86, -h], [r * 0.9, -h * 0.75], [r * 0.97, -h * 0.75], [r, -h * 0.4], [r, h * 0.4], [r * 0.97, h * 0.75], [r * 0.9, h * 0.75], [r * 0.86, h], [r * 0.76, h], [r * 0.72, h * 0.75], [0, h * 0.75]];
  return new T.LatheGeometry(p.map(([a, b]) => new T.Vector2(a, b)), 56);
}
export function addCoins(parent, n, place, mat, r = 0.5) {
  const geo = coinGeo(r, r * 0.16), im = new T.InstancedMesh(geo, mat, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) { const [px, py, pz, rx, ry, rz] = place(i); p.set(px, py, pz); e.set(rx, ry, rz); q.setFromEuler(e); m.compose(p, q, sc); im.setMatrixAt(i, m); }
  im.castShadow = im.receiveShadow = true; parent.add(im); return im;
}
export function mesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) { const m = new T.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scl); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }

// ---------- render setup ----------
export function cinematic(fj, o = {}) {
  const { renderer: Rr, scene, camera } = fj;
  Rr.toneMapping = T.ACESFilmicToneMapping; Rr.toneMappingExposure = o.exposure ?? 1;
  Rr.shadowMap.enabled = true; Rr.shadowMap.type = T.PCFSoftShadowMap;
  scene.children.filter(l => l.isLight).forEach(l => scene.remove(l));
  scene.fog = null; scene.background = new T.Color(o.bg || '#000');
  const pm = new T.PMREMGenerator(Rr);
  scene.environment = (o.envScene ? pm.fromScene(o.envScene, 0.02) : pm.fromScene(new RoomEnvironment(), 0.04)).texture;
  scene.environmentIntensity = o.env ?? 0.5;
  camera.fov = o.fov ?? 35; camera.near = o.near ?? 0.1; camera.far = o.far ?? 3000; camera.updateProjectionMatrix();
  const comp = new EffectComposer(Rr); comp.setSize(Rr.domElement.width, Rr.domElement.height); comp.addPass(new RenderPass(scene, camera));
  const Q = new URLSearchParams(location.search);
  if (o.dof && !Q.has('nod')) { const bp = new BokehPass(scene, camera, { focus: o.dof[0], aperture: o.dof[1], maxblur: o.dof[2] ?? 0.008 }); comp.addPass(bp); fj.bokeh = bp; }
  const b = o.bloom || [0.5, 0.5, 1.4]; if (!Q.has('nob') && b[0] > 0) comp.addPass(new UnrealBloomPass(new T.Vector2(Rr.domElement.width / 3, Rr.domElement.height / 3), ...b));
  comp.addPass(new OutputPass()); fj.composer = comp;
}
export function finalize(scene) { scene.traverse(o => { if (o.isMesh && o.material?.isMeshBasicMaterial) { o.castShadow = false; } }); }
export function sunLight(scene, color, I, pos, size = 30, map = 2048) {
  const l = new T.DirectionalLight(color, I); l.position.set(...pos); l.castShadow = true; l.shadow.mapSize.set(map, map); l.shadow.bias = -0.0003; l.shadow.normalBias = 0.02; l.shadow.radius = 4;
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 400 }); scene.add(l); scene.add(l.target); return l;
}

// ---------- 2D overlays (film look + typography) ----------
const W = 1080, H = 1920, F = (w, s, fam = 'Inter') => `${w} ${s}px ${fam}, "Noto Color Emoji", sans-serif`;
const C = { gold: '#f2b632', gold2: '#ffd66b', ink: '#1a1410', red: '#e2483d' };
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function sh(x, b = 30, oy = 12, c = 'rgba(0,0,0,0.45)') { x.shadowColor = c; x.shadowBlur = b; x.shadowOffsetY = oy; }
function nsh(x) { x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }
let GRAIN = null;
export function filmLook(fj, o = {}) {
  if (!GRAIN) { GRAIN = document.createElement('canvas'); GRAIN.width = 540; GRAIN.height = 960; const g = GRAIN.getContext('2d'), img = g.createImageData(540, 960); for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (R() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } g.putImageData(img, 0, 0); }
  fj.overlays.push(() => {
    const x = fj.ctx; const g = x.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.5, H * 0.78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${o.vig ?? 0.55})`); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = o.grain ?? 0.06; x.globalCompositeOperation = 'overlay'; x.drawImage(GRAIN, 0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  });
}
function wrap(x, text, maxW) { const out = []; let line = ''; text.split(' ').forEach(w => { const t = line ? line + ' ' + w : w; if (x.measureText(t.replace(/\*/g, '')).width > maxW && line) { out.push(line); line = w; } else line = t; }); out.push(line); return out; }
function rich(x, line, cx, cy) { const parts = line.split(/(\*[^*]+\*)/).filter(Boolean), ws = parts.map(p => x.measureText(p.replace(/\*/g, '')).width); let X = cx - ws.reduce((a, b) => a + b, 0) / 2; x.textAlign = 'left'; parts.forEach((p, i) => { x.fillStyle = p.startsWith('*') ? C.gold2 : '#fff'; x.fillText(p.replace(/\*/g, ''), X, cy); X += ws[i]; }); }
export function ui(fj, o) {
  fj.overlays.push(() => {
    const x = fj.ctx;
    if (o.part) { x.font = F(900, 34); const a = `PART ${o.part}/4`, wa = x.measureText(a).width + 44; x.font = F(700, 34); const wb = x.measureText(o.series).width + 44, X = 540 - (wa + wb) / 2, Y = 150;
      sh(x, 20, 6); rr(x, X, Y, wa + wb, 66, 33); x.fillStyle = 'rgba(10,12,18,0.72)'; x.fill(); nsh(x); rr(x, X, Y, wa, 66, 33); x.fillStyle = C.gold; x.fill();
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = F(900, 34); x.fillStyle = C.ink; x.fillText(a, X + wa / 2, Y + 35); x.font = F(700, 34); x.fillStyle = '#fff'; x.fillText(o.series, X + wa + wb / 2, Y + 35); }
    // user 30 Dec 2026: no other text on video (only the PART chip)
  });
}
