// "Realistic" render layer for the 3D worlds (user 29 Nov 2026: "design realistic bana do").
// Code-only: physical sky, PBR materials with procedural (canvas) textures, soft sun shadows,
// environment reflections, ACES tone mapping and a gentle bloom. No photos, no AI images.
import * as FJ from '/engine/fj3d.js';
import { EffectComposer } from '/engine/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/engine/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/engine/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '/engine/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from '/engine/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from '/engine/node_modules/three/examples/jsm/objects/Sky.js';
const { THREE } = FJ;

// ---------- procedural textures ----------
const cache = {};
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function make(key, size, draw, rep = 1) {
  const k = key + rep; if (cache[k]) return cache[k];
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size, rng(size + key.length * 7));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4;
  return (cache[k] = t);
}
function noise(x, n, R, base, v, blob = 0) {
  const img = x.createImageData(n, n), d = img.data, [r, g, b] = base;
  for (let i = 0; i < n * n; i++) { const k = 1 + (R() - 0.5) * v; d[i * 4] = r * k; d[i * 4 + 1] = g * k; d[i * 4 + 2] = b * k; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  for (let i = 0; i < blob; i++) { x.globalAlpha = 0.05 + R() * 0.06; x.fillStyle = R() < 0.5 ? '#000' : '#fff'; x.beginPath(); x.arc(R() * n, R() * n, 6 + R() * 40, 0, 7); x.fill(); }
  x.globalAlpha = 1;
}
export const TEX = {
  grain: rep => make('grain', 256, (x, n, R) => noise(x, n, R, [235, 235, 235], 0.16, 40), rep),
  asphalt: rep => make('asphalt', 512, (x, n, R) => { noise(x, n, R, [70, 72, 78], 0.35, 120); for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? '#9a9ca3' : '#2a2c30'; x.fillRect(R() * n, R() * n, 1.5, 1.5); } }, rep),
  grass: rep => make('grass', 512, (x, n, R) => { noise(x, n, R, [96, 140, 70], 0.3, 160); for (let i = 0; i < 2500; i++) { x.strokeStyle = R() < 0.5 ? 'rgba(60,110,40,0.6)' : 'rgba(150,190,90,0.5)'; x.beginPath(); const a = R() * n, b = R() * n; x.moveTo(a, b); x.lineTo(a + (R() - 0.5) * 3, b - 4 - R() * 5); x.stroke(); } }, rep),
  sand: rep => make('sand', 512, (x, n, R) => noise(x, n, R, [222, 200, 150], 0.22, 120), rep),
  dirt: rep => make('dirt', 512, (x, n, R) => noise(x, n, R, [125, 96, 64], 0.35, 160), rep),
  wood: rep => make('wood', 512, (x, n, R) => { noise(x, n, R, [150, 100, 60], 0.12, 0); for (let y = 0; y < n; y += 2) { x.fillStyle = `rgba(60,30,10,${0.05 + R() * 0.12})`; x.fillRect(0, y + Math.sin(y * 0.07) * 2, n, 1 + R() * 2); } }, rep),
  concrete: rep => make('concrete', 512, (x, n, R) => { noise(x, n, R, [190, 190, 186], 0.18, 150); x.strokeStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i <= n; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, n); x.moveTo(0, i); x.lineTo(n, i); x.stroke(); } }, rep),
  tiles: rep => make('tiles', 512, (x, n, R) => { noise(x, n, R, [205, 190, 165], 0.1, 40); x.strokeStyle = 'rgba(80,60,40,0.35)'; x.lineWidth = 3; for (let i = 0; i <= n; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, n); x.moveTo(0, i); x.lineTo(n, i); x.stroke(); } }, rep),
  rock: rep => make('rock', 512, (x, n, R) => noise(x, n, R, [140, 136, 128], 0.4, 220), rep),
  facade: rep => make('facade', 512, (x, n, R) => { noise(x, n, R, [230, 228, 222], 0.08, 20); for (let y = 16; y < n; y += 48) for (let xx = 12; xx < n; xx += 40) { const lit = R() < 0.2; x.fillStyle = lit ? '#fde9a8' : `rgb(${60 + R() * 30},${80 + R() * 30},${105 + R() * 30})`; x.fillRect(xx, y, 26, 32); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(xx, y, 26, 4); } }, rep),
};

// standard PBR material; o: { r: roughness, m: metalness, map, rep, emissive, glass }
export function pbr(color, o = {}) {
  const map = o.map === false ? null : (o.map ? (typeof o.map === 'string' ? TEX[o.map](o.rep || 1) : o.map) : TEX.grain(o.rep || 1));
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.82, metalness: o.m ?? 0.02, map });
  if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.glass) { m.roughness = 0.08; m.metalness = 0.6; m.transparent = true; m.opacity = 0.85; m.map = null; }
  return m;
}

// ---------- render setup ----------
// o: { sky: {elevation, azimuth, turbidity, rayleigh} | null, haze: '#hex' (fog colour), fog:[near,far], exposure, env, bloom:[strength,radius,threshold], sunColor, sunI, hemiI }
export function realism(fj, o = {}) {
  const { renderer: R, scene, camera } = fj;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = o.exposure ?? (o.sky ? 0.82 : 1.0);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = o.env ?? 0.55;
  let sunDir = new THREE.Vector3(0.45, 0.6, 0.35).normalize();
  if (o.sky) {
    const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky);
    const u = sky.material.uniforms; u.turbidity.value = o.sky.turbidity ?? 6; u.rayleigh.value = o.sky.rayleigh ?? 1.6; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
    const phi = THREE.MathUtils.degToRad(90 - (o.sky.elevation ?? 35)), th = THREE.MathUtils.degToRad(o.sky.azimuth ?? 160);
    sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, th); u.sunPosition.value.copy(sunDir);
    scene.background = null;
  }
  if (o.haze) scene.fog = new THREE.Fog(o.haze, ...(o.fog || [scene.fog?.near ?? 250, scene.fog?.far ?? 900]));
  let sun = null;
  scene.children.forEach(l => { if (l.isDirectionalLight) sun = l; if (l.isHemisphereLight && o.hemiI != null) l.intensity = o.hemiI; });
  if (sun) {
    if (o.sunColor) sun.color.set(o.sunColor); if (o.sunI != null) sun.intensity = o.sunI;
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
    const sc = sun.shadow.camera; sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 1; sc.far = 900;
    scene.add(sun.target);
    const fwd = new THREE.Vector3();
    fj.updaters.push(() => { camera.getWorldDirection(fwd); const tgt = camera.position.clone().addScaledVector(fwd, 90); tgt.y = 0; sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sunDir, 400); });
  }
  const comp = new EffectComposer(R); comp.setSize(R.domElement.width, R.domElement.height); comp.addPass(new RenderPass(scene, camera));
  const b = o.bloom || (o.sky ? [0.1, 0.35, 0.98] : [0.28, 0.5, 0.88]); if (b[0] > 0) comp.addPass(new UnrealBloomPass(new THREE.Vector2(R.domElement.width / 4, R.domElement.height / 4), ...b));
  comp.addPass(new OutputPass()); fj.composer = comp;
}
// call once the world is built: everything casts/receives shadows, text & glow stay un-tonemapped
export function finalize(scene) {
  scene.traverse(o => {
    if (!(o.isMesh || o.isInstancedMesh)) return;
    const big = o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters?.width >= 1000;
    o.receiveShadow = true; o.castShadow = !big && !o.material?.isMeshBasicMaterial;
    if (o.material?.isMeshBasicMaterial) o.material.toneMapped = false;
  });
}
