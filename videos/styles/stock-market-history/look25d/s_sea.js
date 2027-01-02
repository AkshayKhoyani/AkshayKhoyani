// Storm at sea: 1600s Dutch merchant ship. shot 'sea' = hook, 'sink' = ship lost + coins.
import { PLUS, plusPost, flare, trail, heroCoin, worldClone, ANIM, DURQ, camMove, screenFade, ease, lerp, clamp01 } from './lib.js';
let WT = 0;
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, clothTex, std, phys, GOLD, glow, coinGeo, mesh, cinematic, sunLight, filmLook, ui, mergeGeometries } from './lib.js';

// ---------- storm sky (shader dome) ----------
function skyMat(flashDir) {
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { flash: { value: flashDir }, top: { value: new T.Color('#0b1220') }, hor: { value: new T.Color('#3b4d63') }, cl: { value: new T.Color('#6d7d93') } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 flash, top, hor, cl;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<7;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec2 uv=d.xz/(y+.12)*1.4;
        float c=fbm(uv+vec2(3.,1.)), c2=fbm(uv*2.3+vec2(8.,4.));
        vec3 col=mix(hor, top, pow(y,.55));
        float clouds=smoothstep(.35,.85,c);
        vec3 ccol=mix(cl*0.45, cl, smoothstep(.3,.9,c2));
        float f=pow(max(dot(d,normalize(flash)),0.),6.);
        ccol += vec3(.55,.68,1.)*f*1.6*clouds; col += vec3(.35,.45,.7)*f*.8;
        col=mix(col, ccol, clouds*smoothstep(-.02,.12,d.y));
        col=mix(col, hor*0.9, smoothstep(.06,-.02,d.y));
        gl_FragColor=vec4(col,1.); }`
  });
}
// ---------- ocean (Gerstner) ----------
const WAVES = [[0.9, 0.0, 70, 1.5], [0.55, 0.9, 38, 1.1], [0.35, -0.7, 22, 0.8], [0.2, 2.1, 12, 0.6], [0.12, -1.8, 7, 0.4]];
function waveAt(x0, z0, amp) {
  let x = x0, y = 0, z = z0;
  WAVES.forEach(([a, dir, L, st]) => { const k = 2 * Math.PI / L, dx = Math.cos(dir), dz = Math.sin(dir), ph = k * (dx * x0 + dz * z0) - Math.sqrt(9.8 * k) * 0.85 * WT; const A = a * amp; x += dx * st * A * Math.cos(ph) * 0.6; z += dz * st * A * Math.cos(ph) * 0.6; y += A * Math.sin(ph); });
  return [x, y, z];
}
function ocean(scene, amp) {
  const S = 700, N = 340, g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x0 = p.getX(i), z0 = p.getZ(i), [x, y, z] = waveAt(x0, z0, amp); p.setXYZ(i, x, y, z);
    const foam = Math.pow(Math.max(0, Math.min(1, (y - amp * 1.45) / (amp * 0.7))), 1.5) * 0.9 + (R() < 0.01 ? 0.25 : 0);
    const c = new T.Color('#0b2a38').lerp(new T.Color('#d9e6ea'), Math.min(1, foam)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ripple = canvasTex(512, 512, (x, w, h) => { const img = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = Math.sin(i * 0.11 + Math.sin(j * 0.05) * 3) + Math.sin(j * 0.13 + i * 0.04) + Math.sin((i + j) * 0.07) * 0.6 + (R() - 0.5) * 0.6; const v = 128 + a * 22; const o = (j * w + i) * 4; img.data[o] = v; img.data[o + 1] = v; img.data[o + 2] = v; img.data[o + 3] = 255; } x.putImageData(img, 0, 0); }, { rep: [60, 60], color: false });
  const m = new T.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, bumpMap: ripple, bumpScale: 1.2, envMapIntensity: 0.45 });
  const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o);
  o.userData.base = Float32Array.from(p.array); o.userData.amp = amp; return o;
}
function oceanUpdate(o) {
  const g = o.geometry, p = g.attributes.position, col = g.attributes.color, B = o.userData.base, amp = o.userData.amp, c0 = new T.Color('#0b2a38'), c1 = new T.Color('#d9e6ea'), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const [x, y, z] = waveAt(B[i * 3], B[i * 3 + 2], amp); p.setXYZ(i, x, y, z);
    const foam = Math.pow(Math.max(0, Math.min(1, (y - amp * 1.45) / (amp * 0.7))), 1.5) * 0.9; c.copy(c0).lerp(c1, Math.min(1, foam)); col.setXYZ(i, c.r, c.g, c.b); }
  p.needsUpdate = true; col.needsUpdate = true; g.computeVertexNormals();
}
// ---------- ship ----------
function hullTex() {
  return canvasTex(2048, 1024, (x, w, h) => {
    noiseFill(x, w, h, [92, 56, 30], 0.12, 0);
    const half = h / 2;
    for (let side = 0; side < 2; side++) {
      const Y = v => side ? h - v * half : v * half; // v: 0 deck -> 1 keel
      const band = (a, b, c) => { x.fillStyle = c; x.fillRect(0, Math.min(Y(a), Y(b)), w, Math.abs(Y(b) - Y(a))); };
      band(0, 0.045, '#3a2414'); band(0.045, 0.075, '#d9a23a'); band(0.075, 0.09, '#2a1a0e'); band(0.25, 0.27, '#d9a23a'); band(0.27, 0.3, '#2a1a0e'); band(0.62, 1.0, 'rgba(25,18,12,0.85)');
      for (let k = 0; k < 40; k++) { const v = 0.09 + k * 0.023; x.fillStyle = `rgba(20,10,4,${0.25 + R() * 0.2})`; x.fillRect(0, Y(v), w, 2); }
      for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 230 : 0},200,0.04)`; x.fillRect(R() * w, Y(R()), 30 + R() * 80, 2); }
      for (let u = 0.2; u < 0.82; u += 0.065) { const X = u * w, y0 = Y(0.15), hh = Math.abs(Y(0.21) - y0); x.fillStyle = '#d9a23a'; x.fillRect(X - 26, Math.min(y0, Y(0.21)) - 4, 52, hh + 8); x.fillStyle = '#0d0805'; x.fillRect(X - 20, Math.min(y0, Y(0.21)), 40, hh); }
    }
  });
}
function shipBuild() {
  const g = new T.Group(), L = 20, N = 46, M = 26;
  const wF = t => 3.1 * (t < 0.66 ? 0.86 + 0.14 * Math.sin(t / 0.66 * Math.PI / 2) : Math.max(0.04, Math.pow(Math.cos((t - 0.66) / 0.34 * Math.PI / 2), 0.75)));
  const deckF = t => 1.5 + 2.6 * Math.pow(1 - t, 4) + 1.3 * Math.pow(t, 3);
  const keelF = t => -1.5 + 2.6 * Math.pow(Math.max(0, t - 0.78) / 0.22, 2) + 0.4 * Math.pow(Math.max(0, 0.08 - t) / 0.08, 1);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, X = -L / 2 + L * t, w = wF(t), dk = deckF(t), kl = keelF(t);
    for (let j = 0; j <= M; j++) { const th = j / M * Math.PI, c = Math.cos(th), s = Math.sin(th); const z = w * Math.sign(c) * Math.pow(Math.abs(c), 0.62) * (1 + 0.06 * s); const y = dk - (dk - kl) * Math.pow(s, 0.85); pos.push(X, y, z); uv.push(t, 1 - j / M); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
  mesh(g, hg, std('#ffffff', { map: hullTex(), r: 0.55, bump: grayTex(128, 60, [6, 2], true), bs: 0.6, side: T.DoubleSide }));
  // deck
  const dp = [], di = [];
  for (let i = 0; i <= N; i++) { const t = i / N, X = -L / 2 + L * t, w = wF(t) * 0.97, y = deckF(t) - 0.12; dp.push(X, y, w, X, y, -w); }
  for (let i = 0; i < N; i++) { const a = i * 2; di.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setIndex(di); dg.computeVertexNormals();
  mesh(g, dg, std('#7b5634', { r: 0.8, side: T.DoubleSide }));
  // transom with lit windows
  const tr = canvasTex(512, 512, (x, w, h) => { noiseFill(x, w, h, [70, 42, 22], 0.15, 0); x.fillStyle = '#d9a23a'; x.fillRect(0, 60, w, 16); x.fillRect(0, 300, w, 14); for (let k = 0; k < 4; k++) { x.fillStyle = '#1a0f07'; x.fillRect(60 + k * 105, 130, 80, 120); x.fillStyle = '#ffc86b'; x.fillRect(68 + k * 105, 138, 64, 104); x.fillStyle = '#1a0f07'; x.fillRect(98 + k * 105, 138, 4, 104); x.fillRect(68 + k * 105, 188, 64, 4); } x.fillStyle = '#d9a23a'; x.font = '900 60px Georgia'; x.textAlign = 'center'; x.fillText('AMSTERDAM', w / 2, 400); });
  const em = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { x.fillStyle = '#ffb84a'; x.fillRect(68 + k * 105, 138, 64, 104); } });
  const tm = std('#ffffff', { map: tr, r: 0.6 }); tm.emissiveMap = em; tm.emissive = new T.Color('#ffb24a'); tm.emissiveIntensity = 2.2;
  mesh(g, new T.PlaneGeometry(5.4, 4.6), tm, [-L / 2 - 0.02, deckF(0) - 1.6, 0], [0, -Math.PI / 2, 0]);
  // castle rails
  const rail = std('#4a2c16', { r: 0.6 });
  for (let i = 0; i <= N; i += 2) { const t = i / N, X = -L / 2 + L * t; if (t > 0.92) continue; [1, -1].forEach(sd => mesh(g, new T.CylinderGeometry(0.06, 0.06, 0.7, 6), rail, [X, deckF(t) + 0.3, sd * wF(t) * 0.96])); }
  // masts, yards, sails
  const wood = std('#5a3a20', { r: 0.6, map: woodTex([110, 70, 38], { planks: 1 }) }), cloth = PLUS ? sailTex() : clothTex(), smat = std('#d9c8a4', { map: cloth, r: 0.95, side: T.DoubleSide });
  smat.emissive = new T.Color('#2a2418'); smat.emissiveIntensity = 0.25;
  const masts = [[5.2, 17, [[16.2, 5.2], [11.6, 6.4], [6.8, 7.2]]], [-0.3, 20, [[19, 5.8], [14, 7.2], [8.4, 8.4]]], [-6, 13.5, [[12.8, 4.2], [8.6, 5.2]]]];
  const sails = [];
  masts.forEach(([mx, hgt, yards]) => {
    const base = deckF((mx + L / 2) / L);
    mesh(g, new T.CylinderGeometry(0.16, 0.3, hgt, 12), wood, [mx, base + hgt / 2, 0]);
    mesh(g, new T.CylinderGeometry(0.75, 0.6, 0.3, 14), wood, [mx, base + hgt * 0.62, 0]);
    yards.forEach(([yy, half], k) => {
      mesh(g, new T.CylinderGeometry(0.1, 0.1, half * 2.2, 8), wood, [mx, base + yy, 0], [Math.PI / 2, 0, 0]);
      const top = base + yy, bot = k + 1 < yards.length ? base + yards[k + 1][0] + 0.4 : base + 2.6, sh = top - bot;
      const sg = new T.PlaneGeometry(half * 2.05, sh, 24, 16), sp = sg.attributes.position;
      for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / half, v = sp.getY(i) / (sh / 2); const wr = PLUS ? Math.sin(u * 31 + v * 7) * 0.05 + Math.sin(u * 13 - v * 17) * 0.06 + Math.sin(u * 57) * 0.02 : 0; const belly = wr + (1 - u * u * 0.9) * (1 - Math.pow(v, 2) * 0.55) * sh * 0.3; sp.setZ(i, belly + Math.sin(u * 9 + v * 4) * 0.08 + Math.sin(u * 23 - v * 11) * 0.03); sp.setX(i, sp.getX(i) * (1 - (v + 1) * 0.06)); sp.setY(i, sp.getY(i) - Math.pow(u, 2) * (v < 0 ? 0.25 : 0) * sh * 0.3); }
      sg.computeVertexNormals();
      const s = mesh(g, sg, smat, [mx + 0.25, (top + bot) / 2, 0], [0, Math.PI / 2, 0]); sails.push(s);
    });
    // flag
    const fg = new T.PlaneGeometry(2.6, 1.4, 16, 4), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const u = (fp.getX(i) + 1.3) / 2.6; fp.setZ(i, Math.sin(u * 5) * 0.25 * u); }
    fg.computeVertexNormals(); const ft = canvasTex(256, 128, (x, w, h) => { ['#ef7d22', '#f6f3ea', '#22468f'].forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * h / 3, w, h / 3 + 1); }); });
    mesh(g, fg, std('#ffffff', { map: ft, r: 0.85, side: T.DoubleSide }), [mx - 1.3, base + hgt + 0.7, 0]);
  });
  // bowsprit + jib
  mesh(g, new T.CylinderGeometry(0.1, 0.22, 9, 10), wood, [L / 2 + 2.2, deckF(1) + 1.2, 0], [0, 0, -1.15]);
  const jg = new T.BufferGeometry(); jg.setAttribute('position', new T.Float32BufferAttribute([L / 2 + 5.8, deckF(1) + 2.8, 0, 5.4, deckF(0.76) + 15.5, 0, L / 2 - 0.5, deckF(0.95) + 1.2, 0], 3)); jg.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 1, 1, 0], 2)); jg.computeVertexNormals();
  mesh(g, jg, smat);
  // rigging lines
  const lp = [];
  masts.forEach(([mx, hgt]) => { const base = deckF((mx + L / 2) / L), t = (mx + L / 2) / L; for (let k = -3; k <= 3; k++) { if (!k) continue; lp.push(mx, base + hgt * 0.95, 0, mx + k * 0.5, deckF(t) + 0.2, Math.sign(k) * wF(t)); } });
  lp.push(-0.3, deckF(0.48) + 20, 0, 5.2, deckF(0.76) + 17, 0, 5.2, deckF(0.76) + 17, 0, L / 2 + 5.8, deckF(1) + 2.8, 0, -0.3, deckF(0.48) + 20, 0, -6, deckF(0.2) + 13.5, 0, -6, deckF(0.2) + 13.5, 0, -L / 2, deckF(0) + 0.5, 0);
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); g.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#1b120b', transparent: true, opacity: 0.85 })));
  // stern lanterns
  [[-L / 2 - 0.3, deckF(0) + 1.2, 1.6], [-L / 2 - 0.3, deckF(0) + 1.2, -1.6], [-L / 2 - 0.4, deckF(0) + 1.9, 0]].forEach(p => { mesh(g, new T.SphereGeometry(0.28, 16, 12), glow('#ffcf7a', 4), p); halo(g, p, 3.2, '#ffb760', 0.9); const pl = new T.PointLight('#ffb35a', 26, 18, 2); pl.position.set(...p); g.add(pl); });
  return g;
}
function sailTex() {
  return canvasTex(1024, 1024, (x, w, h) => {
    noiseFill(x, w, h, [226, 210, 176], 0.1, 0);
    x.strokeStyle = 'rgba(90,70,40,0.1)'; for (let i = 0; i < w; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    x.strokeStyle = 'rgba(80,60,35,0.45)'; x.lineWidth = 4; for (let i = 0; i < w; i += 110) { x.beginPath(); x.moveTo(i + R() * 4, 0); x.lineTo(i + R() * 4, h); x.stroke(); }
    for (let k = 0; k < 3; k++) { const px = R() * w * 0.8, py = R() * h * 0.8, pw = 80 + R() * 140, ph = 60 + R() * 120; x.fillStyle = `rgba(${150 + R() * 40},${125 + R() * 30},${90},0.22)`; x.fillRect(px, py, pw, ph); x.strokeStyle = 'rgba(70,50,30,0.6)'; x.setLineDash([6, 6]); x.lineWidth = 2; x.strokeRect(px, py, pw, ph); x.setLineDash([]); }
    for (let i = 0; i < 18; i++) { x.globalAlpha = 0.05 + R() * 0.05; x.fillStyle = R() < 0.7 ? '#4a3418' : '#2e3a2a'; x.beginPath(); x.ellipse(R() * w, h * (0.4 + R() * 0.6), 30 + R() * 160, 20 + R() * 90, R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,40,20,0.35)'); g.addColorStop(0.1, 'rgba(60,40,20,0)'); g.addColorStop(0.85, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(40,30,20,0.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(120,90,50,0.6)'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
  });
}
function lightningBolt(scene, start, end) {
  const pts = [], n = 22; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new T.Vector3().lerpVectors(start, end, t).add(new T.Vector3(rnd(-9, 9) * Math.sin(t * Math.PI), 0, rnd(-4, 4)))); }
  const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.1);
  scene.add(new T.Mesh(new T.TubeGeometry(c, 120, 0.7, 6), glow('#dfe9ff', 6)));
  pts.forEach((p, i) => i % 2 || halo(scene, [p.x, p.y, p.z], 34, '#9fbaff', 0.35));
  for (let b = 0; b < 3; b++) { const i0 = 5 + b * 5, p0 = pts[i0], br = [p0]; for (let k = 1; k < 6; k++) br.push(br[k - 1].clone().add(new T.Vector3(rnd(-6, 6), -rnd(6, 12), rnd(-2, 2)))); scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(br), 40, 0.3, 5), glow('#c9d9ff', 4))); }
}
function rain(scene, center, n = 5000) {
  const p = []; for (let i = 0; i < n; i++) { const x = center.x + rnd(-40, 40), y = rnd(-2, 50), z = center.z + rnd(-40, 30); p.push(x, y, z, x + 0.35, y - 2.2, z); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#b9c9dd', transparent: true, opacity: 0.2 })));
}
function spray(scene, around, n = 1500, spread = 14) {
  const p = []; for (let i = 0; i < n; i++) { const a = R() * 6.28, r = rnd(2, spread); p.push(around.x + Math.cos(a) * r * 1.4, around.y + rnd(-0.5, 3) * (1 - r / spread), around.z + Math.sin(a) * r * 0.6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  const sp = canvasTex(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  scene.add(new T.Points(g, new T.PointsMaterial({ size: 0.5, map: sp, transparent: true, opacity: 0.7, depthWrite: false, color: '#e8f0f5' })));
}

export async function build(fj, shot) {
  reseed(shot === 'sink' ? 99 : 7);
  const { scene, camera } = fj, sink = shot === 'sink';
  WT = sink ? 40 : 10;
  const flashDir = new T.Vector3(-0.35, 0.35, -1).normalize();
  const sky = new T.Mesh(new T.SphereGeometry(1500, 64, 32), skyMat(flashDir)); scene.add(sky);
  const envScene = new T.Scene(); envScene.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), skyMat(flashDir)));
  cinematic(fj, { exposure: 1.05, env: 0.9, envScene, fov: 34, bloom: [0], dof: sink ? [30, 0.0012, 0.006] : [56, 0.0006, 0.004] });
  scene.background = null; scene.fog = new T.FogExp2('#2c3b4e', 0.0042);
  const voyage = shot === 'voyage'; const amp = sink ? 1.35 : voyage ? 0.9 : 1.15; const sea = ocean(scene, amp);
  // lights: cold moon rim + lightning flash + hemi
  scene.add(new T.HemisphereLight('#6f86a6', '#0b1520', 0.9));
  const moon = sunLight(scene, '#9fb6d6', 2.4, [-30, 60, -50], 30); moon.target.position.set(0, 6, 0);
  const fill = new T.DirectionalLight('#c3cfe0', 1.9); fill.position.set(80, 25, 20); scene.add(fill);
  const fl = new T.PointLight('#c9dbff', 9000, 400, 1.6); fl.position.set(-60, 70, -120); scene.add(fl);
  const nBefore = scene.children.length; lightningBolt(scene, new T.Vector3(-70, 130, -230), new T.Vector3(-55, 0, -200)); const boltObjs = scene.children.slice(nBefore);
  const ship = shipBuild(); scene.add(ship);
  const [wx, wy] = waveAt(0, 0, amp);
  if (!sink) { ship.position.set(0, wy + 0.4, 0); ship.rotation.set(0.07, -0.62, -0.08); }
  else { ship.position.set(0, wy - 3.2, -4); ship.rotation.set(0.42, -0.95, 0.38); }
  const Q = new URLSearchParams(location.search);
  if (!Q.has('nos')) spray(scene, new T.Vector3(0, wy, 0), sink ? 2600 : 1300, sink ? 18 : 13);
  if (!Q.has('nor')) rain(scene, new T.Vector3(10, 0, 18));
  if (!sink) { camera.position.set(31, 3.2, 46); camera.lookAt(-1, 9.2, 0); }
  else {
    camera.position.set(30, 5, 40); camera.lookAt(-1, 5.5, -3);
    // coins tumbling down in front of the camera into the sea
    const gm = GOLD(); gm.envMapIntensity = 3; const cl = new T.PointLight('#ffd08a', 120, 30, 2); cl.position.set(12, 8, 16); scene.add(cl); const cg = coinGeo(0.55, 0.09);
    var fallers = []; for (let i = 0; i < 26; i++) { const t = i / 26; const m = mesh(scene, cg, gm, [rnd(2, 12), rnd(0.5, 11), rnd(4, 13)], [rnd(0, 6), rnd(0, 6), rnd(0, 6)]); fallers.push(m); }
    // splashes
    spray(scene, new T.Vector3(7, waveAt(7, 9, amp)[1], 9), 500, 5);
  }
  if (PLUS) {
    fl.intensity = 15000;
    const bow = ship.localToWorld(new T.Vector3(11, 0, 0)); spray(scene, new T.Vector3(bow.x, wy, bow.z), sink ? 600 : 1600, 6);
    if (sink) {
      const gm = GOLD(); gm.envMapIntensity = 3;
      for (let i = 0; i < 9; i++) { const p = [rnd(5, 13), rnd(1.5, 10), rnd(8, 15)]; const c = heroCoin(scene, 0.55, p, [rnd(0, 6), rnd(0, 6), rnd(0, 6)], gm); if (typeof fallers !== 'undefined') fallers.push(c); }
      for (let k = 0; k < 7; k++) { const sx = rnd(2, 14), sz = rnd(5, 14); spray(scene, new T.Vector3(sx, waveAt(sx, sz, amp)[1] + 0.3, sz), 180, 1.4); }
    }
    plusPost(fj, { rays: sink ? null : { world: [-62, 75, -215], density: 1.0, weight: 0.045, threshold: 0.9, exposure: 1.4, decay: 0.975, radius: 0.3, tint: '#bcd2ff' }, grade: { sat: 1.12, contrast: 1.14, sh: [0, 0.04, 0.09], hi: [0.09, 0.05, 0.0], ca: 0.004 } });
    flare(fj, ship.localToWorld(new T.Vector3(-10.4, 5.6, 1.6)).toArray(), '#ffbe6a', 0.5, { ghosts: false, streak: 0.35 });
    flare(fj, [-62, 75, -215], '#b9ceff', 1.1, { glow: 0.35, streak: 0.5 });
  }
  if (ANIM) {
    const D = DURQ, rainObj = scene.children.find(o => o.isLineSegments && o.material.opacity === 0.2);
    const base = { pos: ship.position.clone(), rot: ship.rotation.clone() };
    const fallState = (typeof fallers !== 'undefined' ? fallers : []).map(m => ({ m, y0: m.position.y, v: rnd(3.5, 6), ph: R() * 12, sp: [rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)], r0: m.rotation.clone() }));
    const flashes = shot === 'sea' ? [1.15, 3.3] : voyage ? [] : [0.6];
    const flashA = t => flashes.reduce((a, f) => { const d = t - f; return Math.max(a, d < 0 ? 0 : d < 0.08 ? 1 : d < 0.18 ? 0.35 : d < 0.26 ? 0.8 : Math.exp(-(d - 0.26) * 9) * 0.8); }, 0);
    fj.updaters.unshift(t => {
      WT = t + (sink ? 40 : 10); oceanUpdate(sea);
      const [, yC] = waveAt(0, 0, amp), [, yB] = waveAt(9, -4, amp), [, yS] = waveAt(-9, 4, amp), [, yP] = waveAt(2, 4, amp), [, yQ] = waveAt(-2, -4, amp);
      if (!sink) { ship.position.y = yC + 0.4; ship.rotation.z = base.rot.z + (yB - yS) * 0.045; ship.rotation.x = base.rot.x + (yP - yQ) * 0.05;  }
      else { const k = clamp01(t / D); ship.position.y = yC - 3.2 - k * k * 4.5; ship.rotation.x = base.rot.x + k * 0.25 + (yP - yQ) * 0.03; ship.rotation.z = base.rot.z + k * 0.2; }
      fallState.forEach(f => { const y = f.y0 - ((t * f.v + f.ph) % 13) + 6; f.m.position.y = y; f.m.rotation.set(f.r0.x + t * f.sp[0], f.r0.y + t * f.sp[1], f.r0.z + t * f.sp[2]); f.m.visible = y > yC - 2; });
      if (rainObj) rainObj.position.y = -((t * 34) % 12);
      const a = flashA(t); boltObjs.forEach(o => o.visible = a > 0.3); fl.intensity = 2000 + a * 40000;
    });
    screenFade(fj, '#dfe8ff', t => flashA(t) * 0.22);
    if (shot === 'sea') camMove(fj, { pos: [38, 3.8, 56], look: [-1, 9.4, 0] }, { pos: [28.5, 3.0, 42], look: [-1, 9.0, 0] }, { shake: 0.12 });
    else if (voyage) camMove(fj, { pos: [66, 24, 46], look: [0, 6, 0] }, { pos: [50, 12, 56], look: [0, 7, 0] }, { shake: 0.1 });
    else camMove(fj, { pos: [33, 6.5, 44], look: [-1, 5.0, -3] }, { pos: [27, 3.6, 37], look: [-1, 3.6, -3] }, { shake: 0.14 });
  }
  filmLook(fj, { vig: 0.62, grain: 0.07 });
  if (!sink) ui(fj, { part: 1, series: 'Stock Market kaise bana?', big: [['Duniya ka pehla SHARE', '#ffffff', '#d63d33'], ['ek JAHAZ se bana tha! 🚢', '#1a1410', '#ffd66b']], bigY: 420, cap: 'Duniya ka pehla share... ek *jahaz* ki wajah se bana tha!' });
  else ui(fj, { part: 1, series: 'Stock Market kaise bana?', big: [['Jahaz dooba = PAISA dooba 😱', '#ffffff', '#d63d33']], bigY: 420, cap: 'Ek jahaz dooba, to usme laga *saara paisa* bhi doob gaya.' });
}
