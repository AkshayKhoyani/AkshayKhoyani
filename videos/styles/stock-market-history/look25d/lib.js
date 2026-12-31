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
    if (new URLSearchParams(location.search).has('reel')) o = { ...o, part: 1, series: 'Stock Market kaise bana?' };
    if (o.part) { x.font = F(900, 34); const a = `PART ${o.part}/4`, wa = x.measureText(a).width + 44; x.font = F(700, 34); const wb = x.measureText(o.series).width + 44, X = 540 - (wa + wb) / 2, Y = 150;
      sh(x, 20, 6); rr(x, X, Y, wa + wb, 66, 33); x.fillStyle = 'rgba(10,12,18,0.72)'; x.fill(); nsh(x); rr(x, X, Y, wa, 66, 33); x.fillStyle = C.gold; x.fill();
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = F(900, 34); x.fillStyle = C.ink; x.fillText(a, X + wa / 2, Y + 35); x.font = F(700, 34); x.fillStyle = '#fff'; x.fillText(o.series, X + wa + wb / 2, Y + 35); }
    // user 30 Dec 2026: no other text on video (only the PART chip)
  });
}

// ======================= 2.5D PLUS =======================
// (user 30 Dec 2026: "2.5D se thoda upar") — god rays, film grade + lens effects, flares, motion trails, embossed coins.
import { ShaderPass } from '/engine/node_modules/three/examples/jsm/postprocessing/ShaderPass.js';
export const PRO = new URLSearchParams(location.search).has('pro');
export const PLUS = PRO || new URLSearchParams(location.search).has('plus');
import { GTAOPass } from '/engine/node_modules/three/examples/jsm/postprocessing/GTAOPass.js';
// 2.5D PRO: tilt-shift miniature + painterly (Kuwahara) + halation
const TiltShader = { uniforms: { tDiffuse: { value: null }, focusY: { value: 0.45 }, band: { value: 0.22 }, amt: { value: 1.0 }, res: { value: new T.Vector2(1080, 1920) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float focusY, band, amt; uniform vec2 res; varying vec2 vUv;
    void main(){ float d=max(0.,abs(vUv.y-focusY)-band)/(1.-band); float r=pow(d,1.3)*10.*amt; vec3 acc=vec3(0.); float w=0.;
      for(int i=-4;i<=4;i++) for(int j=-4;j<=4;j++){ vec2 o=vec2(float(i),float(j))*r/res*1.5; float k=exp(-float(i*i+j*j)/12.); acc+=texture2D(tDiffuse,vUv+o).rgb*k; w+=k; }
      gl_FragColor=vec4(acc/w,1.); }` };
const KuwaShader = { uniforms: { tDiffuse: { value: null }, res: { value: new T.Vector2(1080, 1920) }, mixv: { value: 0.65 } },
  vertexShader: TiltShader.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float mixv; varying vec2 vUv;
    void main(){ const int R=3; vec3 m[4]; vec3 s[4]; for(int k=0;k<4;k++){m[k]=vec3(0.);s[k]=vec3(0.);}
      for(int j=-R;j<=0;j++) for(int i=-R;i<=0;i++){ vec3 c=texture2D(tDiffuse,vUv+vec2(i,j)/res).rgb; m[0]+=c; s[0]+=c*c; }
      for(int j=-R;j<=0;j++) for(int i=0;i<=R;i++){ vec3 c=texture2D(tDiffuse,vUv+vec2(i,j)/res).rgb; m[1]+=c; s[1]+=c*c; }
      for(int j=0;j<=R;j++) for(int i=0;i<=R;i++){ vec3 c=texture2D(tDiffuse,vUv+vec2(i,j)/res).rgb; m[2]+=c; s[2]+=c*c; }
      for(int j=0;j<=R;j++) for(int i=-R;i<=0;i++){ vec3 c=texture2D(tDiffuse,vUv+vec2(i,j)/res).rgb; m[3]+=c; s[3]+=c*c; }
      float n=float((R+1)*(R+1)); float best=1e9; vec3 col=vec3(0.);
      for(int k=0;k<4;k++){ vec3 mu=m[k]/n; vec3 v=abs(s[k]/n-mu*mu); float sg=v.r+v.g+v.b; if(sg<best){best=sg;col=mu;} }
      gl_FragColor=vec4(mix(texture2D(tDiffuse,vUv).rgb,col,mixv),1.); }` };
const HalShader = { uniforms: { tDiffuse: { value: null }, res: { value: new T.Vector2(1080, 1920) }, k: { value: 0.35 }, th: { value: 0.72 } },
  vertexShader: TiltShader.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 res; uniform float k, th; varying vec2 vUv;
    void main(){ vec3 b=texture2D(tDiffuse,vUv).rgb; vec3 acc=vec3(0.); float w=0.;
      for(int i=0;i<24;i++){ float a=float(i)*2.39996; float r=sqrt(float(i)+.5)*7.; vec2 o=vec2(cos(a),sin(a))*r/res; vec3 c=texture2D(tDiffuse,vUv+o).rgb; float l=dot(c,vec3(.3,.6,.1)); acc+=c*smoothstep(th,1.,l); w+=1.; }
      gl_FragColor=vec4(b+acc/w*k*vec3(1.,.8,.6),1.); }` };
const GodRayShader = {
  uniforms: { tDiffuse: { value: null }, lightPos: { value: new T.Vector2(0.5, 0.5) }, density: { value: 0.9 }, decay: { value: 0.965 }, weight: { value: 0.06 }, exposure: { value: 1.0 }, threshold: { value: 0.8 }, radius: { value: 0.18 }, tint: { value: new T.Color(1, 1, 1) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 lightPos; uniform float density, decay, weight, exposure, threshold, radius; uniform vec3 tint; varying vec2 vUv;
    float hsh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 base=texture2D(tDiffuse,vUv).rgb; vec2 d=(vUv-lightPos)*density/96.; vec2 uv=vUv-d*hsh(vUv*1000.); float ill=1.; vec3 acc=vec3(0.);
      for(int i=0;i<96;i++){ uv-=d; vec3 s=texture2D(tDiffuse,clamp(uv,0.,1.)).rgb; float l=dot(s,vec3(.2126,.7152,.0722)); vec2 q=(uv-lightPos)*vec2(1.,1.777); float m=smoothstep(radius,0.,length(q)); acc+=s*smoothstep(threshold,threshold*1.8,l)*m*ill*weight; ill*=decay; }
      gl_FragColor=vec4(base+acc*exposure*tint,1.); }`
};
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.08 }, contrast: { value: 1.08 }, sh: { value: new T.Color(0.0, 0.05, 0.1) }, hi: { value: new T.Color(0.1, 0.05, 0.0) }, ca: { value: 0.0025 }, lift: { value: 0.0 } },
  vertexShader: GodRayShader.vertexShader,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float sat, contrast, ca, lift; uniform vec3 sh, hi; varying vec2 vUv;
    void main(){ vec2 dir=(vUv-.5); float r2=dot(dir,dir); vec3 c; c.r=texture2D(tDiffuse,vUv+dir*ca*r2*4.).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv-dir*ca*r2*4.).b;
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=(c-.5)*contrast+.5+lift;
      c+=sh*pow(1.-l,2.)*.6+hi*pow(l,2.)*.5; gl_FragColor=vec4(clamp(c,0.,1.),1.); }`
};
// add after cinematic(): rays {world:[x,y,z], density, weight, threshold, exposure, tint}; grade {sat, contrast, sh, hi, ca}
export function plusPost(fj, o = {}) {
  const comp = fj.composer, out = comp.passes.pop();
  if (o.rays) { const p = new ShaderPass(GodRayShader); const u = p.uniforms; ['density', 'weight', 'threshold', 'exposure', 'decay', 'radius'].forEach(k => o.rays[k] != null && (u[k].value = o.rays[k])); if (o.rays.tint) u.tint.value = new T.Color(o.rays.tint);
    fj.updaters.push(() => { const v = new T.Vector3(...o.rays.world).project(fj.camera); u.lightPos.value.set((v.x + 1) / 2, (v.y + 1) / 2); }); comp.insertPass(p, Math.max(1, comp.passes.length - (fj.bokeh ? 1 : 0))); }
  if (PRO && new URLSearchParams(location.search).has('ao')) {
    const ao = new GTAOPass(fj.scene, fj.camera, comp.renderTarget1.width, comp.renderTarget1.height); ao.blendIntensity = o.ao ?? 1.0;
    ao.updateGtaoMaterial({ radius: o.aoRadius ?? 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.2 }); comp.insertPass(ao, 1);
  }
  comp.addPass(out);
  if (PRO) {
    const W = comp.renderTarget1.width, H = comp.renderTarget1.height;
    const hal = new ShaderPass(HalShader); hal.uniforms.res.value.set(W, H); comp.addPass(hal);
    const ku = new ShaderPass(KuwaShader); ku.uniforms.res.value.set(W, H); ku.uniforms.mixv.value = o.paint ?? 0.6; comp.addPass(ku);
    const ts = new ShaderPass(TiltShader); ts.uniforms.res.value.set(W, H); ts.uniforms.focusY.value = o.focusY ?? 0.45; ts.uniforms.band.value = o.band ?? 0.2; comp.addPass(ts);
  }
  const g = new ShaderPass(GradeShader); const gu = g.uniforms; const gr = o.grade || {};
  ['sat', 'contrast', 'ca', 'lift'].forEach(k => gr[k] != null && (gu[k].value = gr[k])); if (gr.sh) gu.sh.value = new T.Color(...gr.sh); if (gr.hi) gu.hi.value = new T.Color(...gr.hi);
  comp.addPass(g);
}
// lens flare (2D overlay) at a world position
export function flare(fj, world, color = '#ffc27a', size = 1, o = {}) {
  fj.overlays.push(() => {
    const v = new T.Vector3(...world).project(fj.camera); if (v.z > 1) return; const X = (v.x + 1) / 2 * 1080, Y = (1 - v.y) / 2 * 1920, x = fj.ctx;
    x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(X, Y, 0, X, Y, 160 * size); g.addColorStop(0, color); g.addColorStop(0.15, color + '88'); g.addColorStop(1, color + '00'); x.globalAlpha = o.glow ?? 0.55; x.fillStyle = g; x.fillRect(X - 200 * size, Y - 200 * size, 400 * size, 400 * size);
    if (o.streak !== false) { const s = x.createLinearGradient(X - 700 * size, 0, X + 700 * size, 0); s.addColorStop(0, color + '00'); s.addColorStop(0.5, color + 'cc'); s.addColorStop(1, color + '00'); x.globalAlpha = o.streak ?? 0.45; x.fillStyle = s; x.fillRect(X - 700 * size, Y - 3 * size, 1400 * size, 6 * size); }
    if (o.ghosts !== false) { const cx = 540, cy = 960; [[0.35, 26, '#7fb0ff'], [0.6, 14, '#ffd27a'], [1.25, 40, '#9cff9c'], [1.6, 22, '#ff9ad0']].forEach(([k, r, c]) => { const gx = X + (cx - X) * k * 2, gy = Y + (cy - Y) * k * 2; const gg = x.createRadialGradient(gx, gy, 0, gx, gy, r * size * 2); gg.addColorStop(0, c + '00'); gg.addColorStop(0.7, c + '30'); gg.addColorStop(1, c + '00'); x.globalAlpha = 0.5; x.fillStyle = gg; x.beginPath(); x.arc(gx, gy, r * size * 2, 0, 7); x.fill(); }); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  });
}
// motion-blur trail: fading copies behind a moving mesh
export function trail(parent, m, vel, n = 6, len = 0.6) {
  const d = new T.Vector3(...vel).normalize();
  for (let i = 1; i <= n; i++) { const c = m.clone(); c.material = m.material.clone(); c.material.transparent = true; c.material.opacity = 0.45 * (1 - i / (n + 1)); c.material.depthWrite = false; c.position.addScaledVector(d, -len * i / n); c.castShadow = false; parent.add(c); }
}
// embossed coin faces (bump + colour) for hero coins
let FACE = null;
export function coinFaceTex() {
  if (FACE) return FACE;
  FACE = canvasTex(512, 512, (x, w, h) => {
    const g = x.createRadialGradient(200, 180, 20, 256, 256, 280); g.addColorStop(0, '#fff0b0'); g.addColorStop(0.5, '#e0a53a'); g.addColorStop(1, '#9a6a18'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#7a5210'; x.lineWidth = 10; x.beginPath(); x.arc(256, 256, 220, 0, 7); x.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.28; x.fillStyle = '#b07a1c'; x.beginPath(); x.arc(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236, 7, 0, 7); x.fill(); }
    x.fillStyle = '#8a5c12'; x.font = '900 150px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VOC', 256, 250);
    x.font = '700 40px Georgia'; x.fillText('1602', 256, 360);
    for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 255 : 60},${R() < 0.5 ? 230 : 40},120,0.08)`; x.fillRect(R() * w, R() * h, 2, 2); }
  });
  return FACE;
}
export function heroCoin(parent, r, pos, rot, gold) {
  const g = new T.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g);
  const body = mesh(g, coinGeo(r, r * 0.16), gold); const ft = coinFaceTex();
  const fm = phys('#ffffff', { map: ft, m: 1, r: 0.3, bump: ft, bs: 3, cc: 0.4 }); fm.envMapIntensity = gold.envMapIntensity ?? 1.4;
  [1, -1].forEach(s => mesh(g, new T.CircleGeometry(r * 0.88, 48), fm, [0, s * r * 0.081, 0], [-s * Math.PI / 2, 0, 0]));
  return g;
}
// rain splash rings on a surface
export function splashes(parent, n, area, y, color = '#d8e6f5') {
  const p = []; for (let i = 0; i < n; i++) { const cx = rnd(area[0], area[1]), cz = rnd(area[2], area[3]), r = rnd(0.05, 0.25); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, b = (k + 1) / 10 * 6.28; p.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, cx + Math.cos(b) * r, y, cz + Math.sin(b) * r); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); parent.add(new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity: 0.5 })));
}
export function worldClone(m) { const c = m.clone(); m.getWorldPosition(c.position); m.getWorldQuaternion(c.quaternion); return c; }
// ---------- animation helpers (Part 1 reel) ----------
export const QP = new URLSearchParams(location.search);
export const ANIM = QP.has('anim');
export const DURQ = Number(QP.get('dur') || 6);
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
export const easeOut = v => 1 - Math.pow(1 - clamp01(v), 3);
export const lerp = (a, b, k) => a + (b - a) * k;
export const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// smooth pseudo-random handheld wobble
export function wob(t, s = 1) { return [Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9 + 1) * 0.3, Math.sin(t * 1.7 + 2) * 0.5 + Math.sin(t * 3.7) * 0.2, Math.sin(t * 1.1 + 4) * 0.4].map(v => v * s); }
// camera move: from {pos,look} to {pos,look} over the shot, with easing + handheld
export function camMove(fj, a, b, o = {}) {
  const cam = fj.camera, e = o.ease || ease;
  fj.updaters.push(t => { const k = e(t / (o.dur || DURQ)); const w = wob(t, o.shake ?? 0.05); const p = lerp3(a.pos, b.pos, k), l = lerp3(a.look, b.look, k);
    cam.position.set(p[0] + w[0], p[1] + w[1], p[2] + w[2]); cam.lookAt(l[0] + w[0] * 0.5, l[1] + w[1] * 0.5, l[2]); if (o.fov) { cam.fov = lerp(o.fov[0], o.fov[1], k); cam.updateProjectionMatrix(); }
    if (o.focus && fj.bokeh) fj.bokeh.uniforms.focus.value = lerp(o.focus[0], o.focus[1], k); });
}
// full-screen overlay flash / fade (white or black) driven by fn(t)->alpha
export function screenFade(fj, color, fn) { fj.overlays.unshift(t => { const a = fn(t); if (a <= 0.001) return; const x = fj.ctx; x.globalAlpha = Math.min(1, a); x.fillStyle = color; x.fillRect(0, 0, 1080, 1920); x.globalAlpha = 1; }); }
