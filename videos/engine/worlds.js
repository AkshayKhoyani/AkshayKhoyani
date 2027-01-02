// 12 different 3D WORLDS for the NEWS CITY template (user 29 Nov 2026: "sirf colour nahi, alag 3D theme chahiye").
// Same reel grammar as the viral reel (camera travels down a path along -z, a date GATE per news item,
// floating prop per stop, Junction Bhai + captions on top) but a totally different place each time.
// spec.json: "world": "rail" | "space" | "ocean" | "mountain" | "floor" | "race" | "airport" | "bazaar" |
//                     "underwater" | "board" | "jungle" | "tunnel"    (omit = original city)
// Everything is code-drawn low-poly geometry; no images, no logos, no real brands.
import * as FJ from '/engine/fj3d.js';
import { points } from '/engine/cityThemes.js';
import { pbr, TEX } from '/engine/realism.js';
const { THREE } = FJ;
const lam = (c, o) => pbr(c, o);
const basic = c => new THREE.MeshBasicMaterial({ color: c });
const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

// ---------- helpers ----------
function env(fj, o) {
  const { scene } = fj;
  scene.background = new THREE.Color(o.sky); scene.fog = new THREE.Fog(o.fogColor || o.sky, o.fog[0], o.fog[1]);
  scene.children.forEach(l => {
    if (l.isHemisphereLight) { l.color.set(o.hemi[0]); l.groundColor.set(o.hemi[1]); l.intensity = o.hemi[2]; }
    if (l.isDirectionalLight) { l.color.set(o.sun[0]); l.intensity = o.sun[1]; }
  });
}
const box = (g, w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? lam(m) : m); b.position.set(x, y, z); g.add(b); return b; };
const cyl = (g, rt, rb, h, x, y, z, m, seg = 10) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof m === 'string' ? lam(m) : m); c.position.set(x, y, z); g.add(c); return c; };
// instanced: items = [{p:[x,y,z], s:number|[sx,sy,sz], r:[rx,ry,rz], c:'#hex'}]
function inst(g, geom, color, items, mo) {
  if (!items.length) return null;
  const colored = items.some(i => i.c);
  const m = new THREE.InstancedMesh(geom, lam(colored ? '#ffffff' : color, mo), items.length), o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.set(...it.p); o.rotation.set(...(it.r || [0, 0, 0]));
    const s = it.s ?? 1; Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    if (colored) m.setColorAt(i, new THREE.Color(it.c || color));
  });
  g.add(m); return m;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// standard gate board at y=40 between two pillars (pillar(g, x, z) draws one pillar)
function gateBoard(c, s, st) {
  const [day, date, sub, accent] = s.gate, z = s.z + 36, g = new THREE.Group(), X = c.ROADX;
  [-1, 1].forEach(k => st.pillar(g, X + k * (st.px || 11), z, k));
  if (st.beam !== false) box(g, 2 * (st.px || 11) + 4, 7.5, 2.2, X, 40, z, st.beamColor || '#0b2545');
  c.plane(g, c.tex([[`${day} · ${date}`, 104, st.main || '#ffffff', 100], [sub, 62, st.sub || accent || '#f4cf6a', 196]], { bg: st.bg || '#0b2545', border: st.border || '#d4a62c' }), 24, 6, new THREE.Vector3(X, 40, z + 1.2));
  if (st.extra) st.extra(g, X, z);
  c.scene.add(g); return g;
}
const range = c => { const zFar = c.Z0 - c.GAP * (c.stops.length + 4), zNear = 460; return { zFar, zNear, len: zNear - zFar, zc: (zNear + zFar) / 2 }; };
const ground = (g, color, zc, y = 0, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), lam(color, map ? { map, rep: 260, r: 0.95 } : { rep: 200 })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, zc); g.add(m); return m; };
function trees(g, list, leaf = '#3f8f4f', trunk = '#7a5a3a') {
  inst(g, new THREE.CylinderGeometry(0.4, 0.5, 1, 5), trunk, list.map(([x, z, s, y = 0]) => ({ p: [x, y + 2 * s, z], s: [s, 4 * s, s] })));
  const lc = new THREE.Color(leaf), L = [];
  list.forEach(([x, z, s, y = 0], i) => [[0, 5.6, 0, 2.6], [1.3, 4.6, 0.6, 1.9], [-1.1, 4.8, -0.8, 2.0]].forEach(([dx, dy, dz, r], j) => L.push({ p: [x + dx * s, y + dy * s, z + dz * s], s: r * s, c: '#' + lc.clone().offsetHSL(0, 0, ((i * 7 + j * 3) % 9 - 4) * 0.012).getHexString() })));
  inst(g, new THREE.IcosahedronGeometry(1, 1), leaf, L, { r: 0.9 });
}
function pines(g, list, col = '#2f6b45') {
  inst(g, new THREE.ConeGeometry(1, 1, 9), col, list.map(([x, z, s, y = 0]) => ({ p: [x, y + 5 * s, z], s: [3 * s, 9 * s, 3 * s] })));
  inst(g, new THREE.CylinderGeometry(0.4, 0.5, 1, 5), '#6b4f35', list.map(([x, z, s, y = 0]) => ({ p: [x, y + 0.8 * s, z], s: [s, 2 * s, s] })));
}

// ---------- worlds ----------
export const WORLDS = {
  // 1. Indian railway: fields, electric poles, passing train, yellow station-name boards
  rail: {
    look: { sky: { elevation: 28, azimuth: 150, turbidity: 2, rayleigh: 2.6 }, haze: '#b9d3ea', fog: [320, 1200], sunI: 2.4, hemiI: 0.9 },
    name: 'Railway Safar', build(c) {
      const { fj } = c, R = rng(3), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#cfe8f7', fog: [240, 820], hemi: [0xffffff, 0x8fa36b, 1.6], sun: [0xfff4e0, 1.6] });
      ground(g, '#ffffff', zc, 0, 'grass');
      const fields = []; for (let z = zFar; z < zNear; z += 46) [-1, 1].forEach(k => { for (let i = 0; i < 4; i++) fields.push({ p: [X + k * (40 + i * 56), 0.15, z], s: [50, 0.3, 40], c: ['#e8c547', '#7fb24a', '#a6cf5b', '#d9b44a'][(i + Math.floor(z / 46)) & 3] }); });
      inst(g, new THREE.BoxGeometry(1, 1, 1), '#9cc46b', fields);
      [0, -22].forEach(dx => {
        box(g, 13, 0.8, len, X + dx, 0.4, zc, lam('#9a958e', { map: 'rock', rep: 30 }));
        const sl = []; for (let z = zFar; z < zNear; z += 2.4) sl.push({ p: [X + dx, 0.95, z] }); inst(g, new THREE.BoxGeometry(10, 0.35, 1.1), '#8a6a4a', sl, { map: 'wood' });
        [-3.6, 3.6].forEach(k => box(g, 0.5, 0.6, len, X + dx + k, 1.3, zc, lam('#c9ced6', { m: 0.9, r: 0.28, map: false })));
      });
      const poles = []; for (let z = zFar; z < zNear; z += 32) poles.push({ p: [X + 12, 11, z] }, { p: [X - 34, 11, z] });
      inst(g, new THREE.BoxGeometry(0.8, 22, 0.8), '#6b7280', poles);
      const arms = []; for (let z = zFar; z < zNear; z += 32) arms.push({ p: [X + 6, 21, z] }, { p: [X - 28, 21, z] }); inst(g, new THREE.BoxGeometry(12, 0.5, 0.5), '#6b7280', arms);
      [-0, -22].forEach(dx => box(g, 0.12, 0.12, len, X + dx, 19.5, zc, '#374151'));
      const tl = []; for (let i = 0; i < 160; i++) { const z = zFar + R() * len, k = R() < 0.5 ? -1 : 1; tl.push([X + k * (30 + R() * 220), z, 1.2 + R()]); } trees(g, tl, '#4f8f3f');
      const hills = []; for (let i = 0; i < 18; i++) hills.push({ p: [X + (R() - 0.5) * 1400, 0, zFar - 100 - R() * 300], s: [80 + R() * 120, 60 + R() * 80, 80], c: R() < 0.5 ? '#7fa38a' : '#6d9480' });
      inst(g, new THREE.ConeGeometry(1, 1, 5), '#7fa38a', hills.map(h => ({ ...h, p: [h.p[0], h.s[1] / 2, h.p[2]] })));
      // passing train on the left track
      const tr = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const coach = box(tr, 9, 8, 22, 0, 6, i * 24, i === 0 ? '#b91c1c' : '#1e40af');
        box(tr, 9.2, 1.4, 22.2, 0, 6.5, i * 24, i === 0 ? '#facc15' : '#e5e7eb');
        box(tr, 9.4, 1, 20, 0, 10.4, i * 24, '#9ca3af');
      }
      tr.position.x = X - 22; g.add(tr);
      fj.updaters.push(t => { tr.position.z = 380 - ((t * 38) % (len + 200)); });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#facc15', border: '#111827', main: '#111827', sub: '#7c2d12', beam: false,
      pillar: (g, x, z) => { for (let i = 0; i < 10; i++) box(g, 1.4, 4, 1.4, x, 2 + i * 4, z, i % 2 ? '#111827' : '#f9fafb'); } }),
  },

  // 2. Space: glowing star path, planets, asteroids, ring portals
  space: {
    look: { exposure: 1.0, env: 0.3, bloom: [0.35, 0.4, 0.9], sunI: 2.2 },
    name: 'Space Mission', build(c) {
      const { fj } = c, R = rng(5), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#030712', fog: [400, 1400], hemi: [0xc7d2fe, 0x0b1020, 1.2], sun: [0xffffff, 1.4] });
      g.add(points(2200, () => { const a = R() * 6.28, b = R() * 3.14, r = 700 + R() * 500; return [X + r * Math.sin(b) * Math.cos(a), r * Math.cos(b) * 0.6 + 80, zc + r * Math.sin(b) * Math.sin(a)]; }, 0xffffff, 3, 0.95));
      const tiles = []; for (let z = zFar; z < zNear; z += 7) tiles.push({ p: [X, 0, z], c: (Math.round(z / 7) & 1) ? '#312e81' : '#4338ca' });
      inst(g, new THREE.BoxGeometry(14, 0.8, 6), '#312e81', tiles);
      [-7.4, 7.4].forEach(k => box(g, 0.6, 0.9, len, X + k, 0.3, zc, basic('#22d3ee')));
      const planets = [[X - 150, 60, -80, 55, '#f97316', true], [X + 190, 120, -320, 75, '#60a5fa', false], [X - 120, 160, -560, 40, '#a78bfa', true], [X + 140, 40, 80, 30, '#34d399', false], [X + 60, 260, -900, 110, '#fbbf24', true]];
      const spin = [];
      planets.forEach(([x, y, z, r, col, ring]) => {
        const pt = canvasTex(512, 256, (x, w, h) => { const c0 = new THREE.Color(col); for (let y = 0; y < h; y += 2) { const k = 0.75 + 0.25 * Math.sin(y * 0.09 + Math.sin(y * 0.021) * 4) + (Math.random() - 0.5) * 0.06; x.fillStyle = '#' + c0.clone().multiplyScalar(k).getHexString(); x.fillRect(0, y, w, 2); } }); const p = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), lam('#ffffff', { map: pt, r: 0.9 })); p.position.set(x, y, z); g.add(p); spin.push(p);
        if (ring) { const rg = new THREE.Mesh(new THREE.TorusGeometry(r * 1.6, r * 0.08, 4, 48), basic('#fde68a')); rg.position.copy(p.position); rg.rotation.x = 1.25; g.add(rg); }
      });
      const ast = new THREE.Group(); const al = []; for (let i = 0; i < 140; i++) { const k = R() < 0.5 ? -1 : 1; al.push({ p: [X + k * (25 + R() * 160), 5 + R() * 90, zFar + R() * len], s: 1 + R() * 5, r: [R() * 3, R() * 3, 0], c: R() < 0.5 ? '#78716c' : '#57534e' }); }
      inst(ast, new THREE.IcosahedronGeometry(1, 0), '#78716c', al); g.add(ast);
      fj.updaters.push(t => { spin.forEach((p, i) => { p.rotation.y = t * (0.1 + i * 0.03); }); ast.position.y = Math.sin(t * 0.5) * 2; });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#1e1b4b', border: '#22d3ee', beam: false,
      pillar: () => {}, extra: (g, x, z) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(15, 1.3, 8, 48), basic('#a78bfa')); ring.position.set(x, 20, z); g.add(ring);
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(17, 0.4, 6, 48), basic('#22d3ee')); ring2.position.set(x, 20, z); g.add(ring2);
        c.fj.updaters.push(t => { ring2.rotation.z = t; ring.scale.setScalar(1 + Math.sin(t * 3) * 0.03); });
      } }),
  },

  // 3. Ocean: animated waves, buoys, islands with palms, lighthouse gates, sailboat
  ocean: {
    look: { sky: { elevation: 22, azimuth: 170, turbidity: 2, rayleigh: 2.6 }, haze: '#b9d3ea', fog: [320, 1200], sunI: 2.4, hemiI: 0.8, env: 0.8 },
    name: 'Samundar Safar', build(c) {
      const { fj } = c, R = rng(7), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#9fd8f0', fog: [260, 900], hemi: [0xffffff, 0x2a6f9a, 1.5], sun: [0xfff2d0, 1.7] });
      const geo = new THREE.PlaneGeometry(1600, len + 600, 80, 90); geo.rotateX(-Math.PI / 2); geo.translate(X, 0, zc);
      const sea = new THREE.Mesh(geo, lam('#0c5a8f', { r: 0.1, m: 0.3, map: false })); g.add(sea);
      const pos = geo.attributes.position, base = Float32Array.from(pos.array);
      fj.updaters.push(t => { for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; pos.array[i * 3 + 1] = Math.sin(x * 0.045 + t * 1.6) * 1.1 + Math.cos(z * 0.035 + t * 1.2) * 1.1; } pos.needsUpdate = true; geo.computeVertexNormals(); });
      const buoys = []; for (let z = zFar; z < zNear; z += 26) [-1, 1].forEach(k => buoys.push({ x: X + k * 16, z }));
      const bg = new THREE.Group(); buoys.forEach(b => { cyl(bg, 1.2, 1.6, 4, b.x, 1.5, b.z, '#ef4444'); cyl(bg, 1.0, 1.2, 1.2, b.x, 4, b.z, '#ffffff'); }); g.add(bg);
      fj.updaters.push(t => { bg.position.y = Math.sin(t * 2) * 0.5; });
      for (let i = 0; i < 12; i++) {
        const k = i % 2 ? -1 : 1, x = X + k * (70 + R() * 160), z = zFar + R() * len, r = 14 + R() * 18;
        cyl(g, r * 0.7, r, 4, x, 1, z, lam('#ffffff', { map: 'sand', rep: 3 }), 16);
        const palms = []; for (let j = 0; j < 4; j++) palms.push([x + (R() - 0.5) * r, z + (R() - 0.5) * r, 1.3, 2]); trees(g, palms, '#2f9e55', '#8a6a45');
      }
      const boat = new THREE.Group(); box(boat, 6, 2.5, 16, 0, 1.5, 0, '#ffffff'); const sail = new THREE.Mesh(new THREE.ConeGeometry(6, 16, 3), lam('#fef3c7')); sail.position.y = 11; sail.scale.z = 0.15; boat.add(sail);
      boat.position.set(X - 60, 0, -100); g.add(boat); fj.updaters.push(t => { boat.position.z = 200 - ((t * 12) % 600); boat.rotation.z = Math.sin(t * 2) * 0.08; });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#0b3b5c', border: '#ffffff', beamColor: '#ffffff', px: 14.8,
      pillar: (g, x, z) => { for (let i = 0; i < 8; i++) cyl(g, 2.2 - i * 0.1, 2.4 - i * 0.1, 5, x, 2.5 + i * 5, z, i % 2 ? '#ef4444' : '#ffffff'); cyl(g, 1.6, 1.6, 2.5, x, 43, z, basic('#fde047')); } }),
  },

  // 4. Mountain road: terrain, pines, snow peaks, milestone gates
  mountain: {
    look: { sky: { elevation: 38, azimuth: 140, turbidity: 2, rayleigh: 2.6 }, haze: '#b9d3ea', fog: [300, 1100], sunI: 2.5, hemiI: 0.8 },
    name: 'Pahadi Raasta', build(c) {
      const { fj } = c, R = rng(9), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#cde3f0', fog: [260, 900], hemi: [0xffffff, 0x6b8f6b, 1.5], sun: [0xfff8e8, 1.6] });
      const h = (x, z) => { const d = Math.abs(x - X), flat = Math.min(1, Math.max(0, (d - 22) / 40)); return flat * (Math.max(0, Math.sin(x * 0.018 + 1) * Math.cos(z * 0.014) * 70 + Math.sin(x * 0.05 + z * 0.03) * 18 + 30) + (d - 22) * 0.35); };
      const geo = new THREE.PlaneGeometry(1400, len + 600, 100, 110); geo.rotateX(-Math.PI / 2); geo.translate(X, 0, zc);
      const pos = geo.attributes.position, cols = [];
      for (let i = 0; i < pos.count; i++) { const y = h(pos.getX(i), pos.getZ(i)); pos.setY(i, y); const cc = new THREE.Color(y > 95 ? '#ffffff' : y > 60 ? '#8d8a80' : y > 4 ? '#5f9a52' : '#7aa860'); cols.push(cc.r, cc.g, cc.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: TEX.rock(40) })));
      box(g, 16, 0.4, len, X, 0.2, zc, lam('#ffffff', { map: 'asphalt', rep: 20 }));
      const dash = []; for (let z = zFar; z < zNear; z += 9) dash.push({ p: [X, 0.5, z] }); inst(g, new THREE.BoxGeometry(0.5, 0.1, 4), '#facc15', dash);
      const rail = []; for (let z = zFar; z < zNear; z += 4) [-1, 1].forEach(k => rail.push({ p: [X + k * 9, 1, z], c: (Math.round(z / 4) & 1) ? '#ffffff' : '#111827' })); inst(g, new THREE.BoxGeometry(0.6, 2, 0.6), '#ffffff', rail);
      const pl = []; for (let i = 0; i < 380; i++) { const x = X + (R() < 0.5 ? -1 : 1) * (28 + R() * 300), z = zFar + R() * len, y = h(x, z); if (y < 70) pl.push([x, z, 1 + R() * 1.2, y]); } pines(g, pl);
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#f8fafc', border: '#facc15', main: '#111827', sub: '#b45309', beamColor: '#f8fafc',
      pillar: (g, x, z) => { box(g, 4, 34, 3, x, 17, z, lam('#f1f1ee', { map: 'concrete' })); const cap = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 3, 12, 1, false, 0, Math.PI), lam('#facc15')); cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2; cap.position.set(x, 34, z); g.add(cap); } }),
  },

  // 5. Trading floor (indoor): ticker walls, desks with glowing monitors, LED gate boards
  floor: {
    look: { exposure: 0.95, env: 0.6, bloom: [0.22, 0.4, 0.93], sunI: 1.4 },
    name: 'Trading Floor', build(c) {
      const { fj } = c, R = rng(11), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#0b1222', fog: [200, 700], hemi: [0xdbeafe, 0x0b1222, 1.3], sun: [0xffffff, 1.0] });
      const tl = []; for (let z = zFar; z < zNear; z += 10) for (let x = X - 70; x <= X + 70; x += 10) tl.push({ p: [x, 0, z], c: ((x + z) / 10 & 1) ? '#1f2937' : '#273449' });
      inst(g, new THREE.BoxGeometry(10, 0.4, 10), '#1f2937', tl, { r: 0.22, m: 0.35, map: false });
      const words = ['NIFTY ▲', 'SENSEX ▼', 'BANK ▲', 'IT ▼', 'AUTO ▲', 'FMCG ▲', 'METAL ▼', 'PHARMA ▲', 'ENERGY ▼', 'REALTY ▲'];
      const tick = canvasTex(2048, 128, (x, w, h) => { x.fillStyle = '#020617'; x.fillRect(0, 0, w, h); x.font = '900 70px Inter'; let px = 20; words.forEach(s => { x.fillStyle = s.includes('▲') ? '#22c55e' : '#ef4444'; x.fillText(s, px, 92); px += x.measureText(s).width + 70; }); });
      tick.wrapS = THREE.RepeatWrapping;
      const chart = canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#020617'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1e293b'; for (let i = 0; i < w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } let y = 300; for (let i = 0; i < 30; i++) { const o = y, cl = y + (R() - 0.55) * 60; x.fillStyle = cl < o ? '#22c55e' : '#ef4444'; x.fillRect(20 + i * 33, Math.min(o, cl), 20, Math.max(6, Math.abs(cl - o))); x.fillRect(29 + i * 33, Math.min(o, cl) - 18, 2, Math.abs(cl - o) + 36); y = Math.max(80, Math.min(440, cl)); } });
      [-1, 1].forEach(k => {
        box(g, 2, 70, len, X + k * 75, 35, zc, '#111827');
        for (let z = zFar + 40; z < zNear; z += 90) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 35), new THREE.MeshBasicMaterial({ map: chart })); m.position.set(X + k * 73.8, 38, z); m.rotation.y = -k * Math.PI / 2; g.add(m);
        }
        const tk = new THREE.Mesh(new THREE.PlaneGeometry(len, 8), new THREE.MeshBasicMaterial({ map: tick })); tk.position.set(X + k * 73.8, 62, zc); tk.rotation.y = -k * Math.PI / 2; g.add(tk);
      });
      tick.repeat.x = len / 160; fj.updaters.push(t => { tick.offset.x = t * 0.15; });
      const desks = [], mons = []; for (let z = zFar; z < zNear; z += 14) [-1, 1].forEach(k => [24, 42, 60].forEach(d => { desks.push({ p: [X + k * d, 3, z] }); mons.push({ p: [X + k * d - 3, 7.5, z], c: R() < 0.5 ? '#22c55e' : '#38bdf8' }, { p: [X + k * d + 3, 7.5, z], c: R() < 0.5 ? '#ef4444' : '#38bdf8' }); }));
      inst(g, new THREE.BoxGeometry(14, 6, 6), '#475569', desks, { r: 0.4, m: 0.5 });
      const mm = inst(g, new THREE.BoxGeometry(5, 3.5, 0.4), '#38bdf8', mons); mm.material = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const lights = []; for (let z = zFar; z < zNear; z += 30) [-30, 0, 30].forEach(dx => lights.push({ p: [X + dx, 72, z] })); const lm = inst(g, new THREE.BoxGeometry(18, 0.6, 2), '#ffffff', lights); lm.material = basic('#e0f2fe');
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#020617', border: '#f59e0b', main: '#fbbf24', beamColor: '#111827',
      pillar: (g, x, z) => { box(g, 2.4, 40, 2.4, x, 20, z, '#1f2937'); for (let i = 0; i < 9; i++) box(g, 2.6, 0.6, 2.6, x, 3 + i * 4.2, z, basic(i % 2 ? '#22c55e' : '#ef4444')); } }),
  },

  // 6. Race track: kerbs, grandstands with crowd, start gantry with lights, zooming cars
  race: {
    look: { sky: { elevation: 50, azimuth: 200, turbidity: 2, rayleigh: 2.6 }, haze: '#b9d3ea', fog: [320, 1200], sunI: 2.6, hemiI: 0.8 },
    name: 'Race Track', build(c) {
      const { fj } = c, R = rng(13), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#bae6fd', fog: [260, 900], hemi: [0xffffff, 0x5b8f4f, 1.6], sun: [0xffffff, 1.6] });
      ground(g, '#ffffff', zc, 0, 'grass');
      box(g, 34, 0.4, len, X, 0.2, zc, lam('#ffffff', { map: 'asphalt', rep: 30 }));
      const kb = []; for (let z = zFar; z < zNear; z += 4) [-1, 1].forEach(k => kb.push({ p: [X + k * 18.5, 0.45, z], c: (Math.round(z / 4) & 1) ? '#ef4444' : '#ffffff' })); inst(g, new THREE.BoxGeometry(3, 0.5, 4), '#ef4444', kb);
      const dash = []; for (let z = zFar; z < zNear; z += 10) dash.push({ p: [X, 0.45, z] }); inst(g, new THREE.BoxGeometry(0.6, 0.1, 5), '#ffffff', dash);
      const crowd = [];
      [-1, 1].forEach(k => {
        for (let i = 0; i < 6; i++) box(g, 14, 3 + i * 3, len, X + k * (36 + i * 9), 1.5 + i * 1.5, zc, i % 2 ? '#64748b' : '#94a3b8');
        box(g, 4, 30, len, X + k * 94, 15, zc, '#475569');
        for (let z = zFar; z < zNear; z += 3.2) for (let i = 0; i < 6; i++) if (R() < 0.8) crowd.push({ p: [X + k * (36 + i * 9) + (R() - 0.5) * 8, 3.5 + i * 3, z], c: ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#f97316', '#ffffff', '#a855f7'][Math.floor(R() * 7)] });
      });
      inst(g, new THREE.BoxGeometry(1.4, 2, 1.4), '#ffffff', crowd);
      const car = (col) => { const cg = new THREE.Group(); box(cg, 5, 1.6, 10, 0, 1.2, 0, col); box(cg, 3, 1.4, 3, 0, 2.6, 0.5, '#111827'); box(cg, 7, 0.4, 2, 0, 1.2, -5, col); box(cg, 6, 0.4, 1.6, 0, 3, 4.6, col); [-1, 1].forEach(a => [-1, 1].forEach(b => cyl(cg, 1.1, 1.1, 1, a * 3, 1.1, b * 3.4, '#111827', 10).rotation.z = Math.PI / 2)); g.add(cg); return cg; };
      const cars = [car('#ef4444'), car('#facc15'), car('#3b82f6')];
      fj.updaters.push(t => cars.forEach((cg, i) => { cg.position.set(X + (i - 1) * 9, 0, 420 - ((t * (70 + i * 9) + i * 150) % (len + 300))); }));
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#111827', border: '#ef4444', beamColor: '#111827',
      pillar: (g, x, z) => { box(g, 2.4, 44, 2.4, x, 22, z, '#e5e7eb'); for (let i = 0; i < 11; i++) box(g, 2.6, 0.5, 2.6, x, 2 + i * 4, z, '#111827'); },
      extra: (g, x, z) => {
        const ls = []; for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), basic('#3f0d0d')); l.position.set(x - 8 + i * 4, 46, z + 1.2); g.add(l); ls.push(l); }
        box(g, 24, 4, 1.6, x, 46, z, '#111827');
        const li = s.line; c.fj.updaters.push(t => { const n = Math.floor(5 * FJ.prog(t, c.fj.L(li) - 1.6, c.fj.L(li) + 0.2)); ls.forEach((l, i) => l.material.color.set(i < n ? '#ef4444' : '#3f0d0d')); });
      } }),
  },

  // 7. Airport: runway lights, parked planes, control tower, departure-board gates, plane taking off
  airport: {
    look: { sky: { elevation: 42, azimuth: 120, turbidity: 2, rayleigh: 2.6 }, haze: '#b9d3ea', fog: [320, 1200], sunI: 2.5, hemiI: 0.85, env: 0.8 },
    name: 'Airport Runway', build(c) {
      const { fj } = c, R = rng(15), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#dbeafe', fog: [260, 900], hemi: [0xffffff, 0x7a9a6a, 1.6], sun: [0xffffff, 1.6] });
      ground(g, '#e8f0d8', zc, 0, 'grass');
      box(g, 44, 0.3, len, X, 0.15, zc, lam('#d4d4d4', { map: 'concrete', rep: 40 }));
      const ds = []; for (let z = zFar; z < zNear; z += 16) ds.push({ p: [X, 0.35, z] }); inst(g, new THREE.BoxGeometry(1, 0.1, 9), '#ffffff', ds);
      g.add(points(Math.floor(len / 8) * 2, i => [X + (i & 1 ? 23 : -23), 1, zFar + Math.floor(i / 2) * 8], 0xfde047, 3.5, 1));
      box(g, 30, 0.25, len, X + 60, 0.12, zc, '#6b7280');
      const plane = (col) => { const p = new THREE.Group(); const f = cyl(p, 2.2, 2.2, 26, 0, 3, 0, '#f8fafc', 12); f.rotation.x = Math.PI / 2; const nose = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), lam('#f8fafc')); nose.position.set(0, 3, -13); p.add(nose); box(p, 28, 0.6, 5, 0, 2.6, 1, '#e5e7eb'); box(p, 0.6, 6, 4, 0, 7, 11, col); box(p, 10, 0.5, 3, 0, 4, 11.5, '#e5e7eb'); box(p, 4.6, 0.8, 26, 0, 3.6, 0, col); g.add(p); return p; };
      for (let i = 0; i < 6; i++) { const p = plane(['#ef4444', '#2563eb', '#f97316', '#16a34a'][i % 4]); p.position.set(X + 85 + (i % 2) * 12, 0, zFar + 80 + i * (len / 6)); p.rotation.y = Math.PI / 2; }
      for (let z = zFar + 40; z < zNear; z += 160) { box(g, 20, 18, 120, X - 85, 9, z, '#cbd5e1'); box(g, 20.4, 6, 120.4, X - 85, 12, z, lam('#7dd3fc', { glass: true })); }
      cyl(g, 3, 4, 50, X - 60, 25, -150, '#e5e7eb'); cyl(g, 8, 6, 8, X - 60, 54, -150, basic('#7dd3fc')); cyl(g, 9, 9, 2, X - 60, 59, -150, '#475569');
      const fly = plane('#7c3aed'); fly.position.x = X; fj.updaters.push(t => { const u = (t * 0.08) % 1; fly.position.z = 380 - u * (len + 300); fly.position.y = Math.max(0, (u - 0.35) * 260); fly.rotation.x = u > 0.35 ? 0.18 : 0; });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#0a0a0a', border: '#3f3f46', main: '#fde047', sub: '#fbbf24', beamColor: '#27272a',
      pillar: (g, x, z) => { box(g, 2.6, 40, 2.6, x, 20, z, '#a1a1aa'); } }),
  },

  // 8. Indian bazaar street: colourful shops, awnings, bunting, marigold toran gates
  bazaar: {
    look: { sky: { elevation: 16, azimuth: 250, turbidity: 2, rayleigh: 2.6 }, haze: '#f0dcb8', fog: [260, 1000], sunColor: '#ffd8a0', sunI: 2.6, hemiI: 0.9 },
    name: 'Bazaar Gali', build(c) {
      const { fj } = c, R = rng(17), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#fde7b0', fog: [220, 800], hemi: [0xfff3d6, 0xa77b4f, 1.6], sun: [0xffe1a8, 1.6] });
      ground(g, '#ffffff', zc, 0, 'tiles');
      const pv = []; for (let z = zFar; z < zNear; z += 6) for (let x = X - 18; x <= X + 18; x += 6) pv.push({ p: [x, 0.1, z], c: ((x + z) / 6 & 1) ? '#c8b08a' : '#bfa47c' }); inst(g, new THREE.BoxGeometry(5.8, 0.2, 5.8), '#c8b08a', pv);
      const shopC = ['#f97316', '#0ea5e9', '#e11d48', '#16a34a', '#facc15', '#a855f7', '#14b8a6', '#f43f5e'];
      const fac = [], aw = [], sg = [];
      for (let z = zFar; z < zNear; z += 16) [-1, 1].forEach(k => { const h = 18 + R() * 22, col = shopC[Math.floor(R() * 8)]; fac.push({ p: [X + k * 30, h / 2, z], s: [16, h, 15], c: col }); aw.push({ p: [X + k * 22.5, 9, z], s: [6, 0.6, 14], r: [0, 0, k * 0.35], c: shopC[Math.floor(R() * 8)] }); sg.push({ p: [X + k * 22.2, 14, z], s: [0.4, 3, 12], c: '#fef3c7' }); });
      inst(g, new THREE.BoxGeometry(1, 1, 1), '#f97316', fac, { map: 'facade' }); inst(g, new THREE.BoxGeometry(1, 1, 1), '#e11d48', aw); inst(g, new THREE.BoxGeometry(1, 1, 1), '#fef3c7', sg);
      const flags = []; const gz = c.stops.map(st => st.z + 36); for (let z = zFar; z < zNear; z += 22) { if (gz.some(q => Math.abs(q - z) < 30)) continue; for (let x = X - 21; x <= X + 21; x += 2.2) flags.push({ p: [x, 52 - Math.abs(x - X) * 0.12, z], r: [Math.PI, 0, 0], s: [1, 1.6, 0.2], c: shopC[Math.floor(R() * 8)] }); }
      inst(g, new THREE.ConeGeometry(0.9, 1.6, 3), '#f97316', flags);
      const carts = []; for (let i = 0; i < 26; i++) { const k = R() < 0.5 ? -1 : 1; carts.push({ p: [X + k * 15, 2.5, zFar + R() * len], c: shopC[Math.floor(R() * 8)] }); } inst(g, new THREE.BoxGeometry(5, 3, 7), '#f97316', carts);
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#7c2d12', border: '#fbbf24', beamColor: '#b45309',
      pillar: (g, x, z) => { box(g, 2.6, 40, 2.6, x, 20, z, lam('#c08a5a', { map: 'wood', rep: 2 })); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lam(i % 2 ? '#f97316' : '#facc15')); m.position.set(x, 4 + i * 3, z + 1.6); g.add(m); } },
      extra: (g, x, z) => { for (let i = 0; i < 13; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), lam(i % 2 ? '#f97316' : '#facc15')); m.position.set(x - 12 + i * 2, 36.2 - Math.sin(i / 12 * Math.PI) * 2.5, z + 1.6); g.add(m); } } }),
  },

  // 9. Underwater: sand, corals, swaying seaweed, rising bubbles, fish schools, ruin-arch gates
  underwater: {
    look: { haze: '#0b4a72', fog: [90, 460], exposure: 0.9, env: 0.35, bloom: [0.15, 0.4, 0.95], sunI: 1.3, hemiI: 1.0 },
    name: 'Samundar ke Neeche', build(c) {
      const { fj } = c, R = rng(19), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#0a4f7a', fog: [90, 460], hemi: [0x9ee7ff, 0x0b3550, 1.5], sun: [0xbff3ff, 1.2] });
      ground(g, '#b7a57c', zc, 0, 'sand');
      const cor = []; for (let i = 0; i < 260; i++) { const k = R() < 0.5 ? -1 : 1; cor.push({ p: [X + k * (16 + R() * 160), 2, zFar + R() * len], s: [1.5 + R() * 3, 2 + R() * 6, 1.5 + R() * 3], c: ['#f472b6', '#fb923c', '#a78bfa', '#facc15', '#f87171'][Math.floor(R() * 5)] }); }
      inst(g, new THREE.IcosahedronGeometry(1, 0), '#f472b6', cor);
      const weed = new THREE.Group(); const wl = []; for (let i = 0; i < 220; i++) { const k = R() < 0.5 ? -1 : 1; wl.push({ p: [X + k * (14 + R() * 120), 7, zFar + R() * len], s: [0.6, 14 + R() * 8, 0.6] }); } inst(weed, new THREE.BoxGeometry(1, 1, 1), '#16a34a', wl); g.add(weed);
      fj.updaters.push(t => { weed.rotation.z = Math.sin(t * 1.3) * 0.03; });
      const bub = points(900, () => [X + (R() - 0.5) * 220, R() * 120, zFar + R() * len], 0xe0f7ff, 2.4, 0.8); g.add(bub);
      fj.updaters.push(t => { bub.position.y = (t * 9) % 40; });
      const fish = []; for (let s = 0; s < 6; s++) { const sg = new THREE.Group(); const fl = []; for (let i = 0; i < 18; i++) fl.push({ p: [(R() - 0.5) * 16, (R() - 0.5) * 8, (R() - 0.5) * 16], r: [0, 0, -Math.PI / 2], s: [1, 2.4, 1], c: s % 2 ? '#fbbf24' : '#38bdf8' }); inst(sg, new THREE.ConeGeometry(0.8, 1, 4), '#fbbf24', fl); g.add(sg); fish.push([sg, s]); }
      fj.updaters.push(t => fish.forEach(([sg, s]) => { const a = t * 0.4 + s; sg.position.set(X + Math.cos(a) * (40 + s * 10), 20 + s * 6, fj.camera.position.z - 120 - s * 40 + Math.sin(a) * 30); sg.rotation.y = -a; }));
      const rays = canvasTex(64, 256, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(200,240,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
      for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 120), new THREE.MeshBasicMaterial({ map: rays, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.set(X + (R() - 0.5) * 200, 60, zFar + R() * len); m.rotation.z = 0.25; g.add(m); }
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#0b3b5c', border: '#fbbf24', beamColor: '#a8a29e',
      pillar: (g, x, z) => { for (let i = 0; i < 6; i++) box(g, 3.2 - (i % 2) * 0.4, 6.6, 3.2 - (i % 2) * 0.4, x, 3.3 + i * 6.6, z, i % 2 ? '#a8a29e' : '#d6d3d1'); const sh = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), lam('#f9a8d4')); sh.position.set(x, 3, z + 2); g.add(sh); } }),
  },

  // 10. Saanp-Seedhi board game: giant tiles, ladders, snakes, rolling dice
  board: {
    look: { sky: { elevation: 55, azimuth: 180, turbidity: 2, rayleigh: 2.6 }, haze: '#f3ead2', fog: [320, 1200], sunI: 2.3, hemiI: 1.0, env: 0.8 },
    name: 'Saanp Seedhi', build(c) {
      const { fj } = c, R = rng(21), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#fef3c7', fog: [260, 900], hemi: [0xffffff, 0xd4a373, 1.7], sun: [0xffffff, 1.4] });
      ground(g, '#a16207', zc, -1);
      const T = 14, cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ffffff'], tl = [];
      for (let z = zFar; z < zNear; z += T) for (let x = X - 140; x <= X + 140; x += T) tl.push({ p: [x, 0, z], c: cols[(Math.round(x / T) * 3 + Math.round(z / T)) % 5 + (0)] || '#ffffff' });
      inst(g, new THREE.BoxGeometry(T - 0.6, 1, T - 0.6), '#ffffff', tl.map(t => ({ ...t, c: cols[Math.abs(Math.round(t.p[0] / T) * 3 + Math.round(t.p[2] / T)) % 5] })), { r: 0.3, m: 0.05, map: false });
      for (let i = 0; i < 9; i++) {
        const k = i % 2 ? -1 : 1, x = X + k * (34 + R() * 70), z = zFar + 60 + i * (len - 120) / 9, L2 = 40 + R() * 30, lg = new THREE.Group();
        [-2.5, 2.5].forEach(d => box(lg, 1, L2, 1, d, L2 / 2, 0, '#92400e')); for (let r = 3; r < L2; r += 4) box(lg, 5, 0.7, 0.7, 0, r, 0, '#b45309');
        lg.position.set(x, 0.5, z); lg.rotation.x = -0.9; lg.rotation.y = R() * 3; g.add(lg);
      }
      for (let i = 0; i < 7; i++) {
        const k = i % 2 ? 1 : -1, x0 = X + k * (30 + R() * 80), z0 = zFar + 40 + i * (len - 80) / 7, pts = [];
        for (let j = 0; j < 7; j++) pts.push(new THREE.Vector3(x0 + Math.sin(j * 1.3) * 8, 1.6, z0 + j * 9));
        const sn = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 1.6, 8), lam(i % 2 ? '#16a34a' : '#7c3aed')); g.add(sn);
        const hd = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), lam(i % 2 ? '#15803d' : '#6d28d9')); hd.position.copy(pts[6]); hd.scale.set(1, 0.7, 1.3); g.add(hd);
      }
      const face = n => canvasTex(128, 128, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#111827'; const P = { 1: [[64, 64]], 2: [[32, 32], [96, 96]], 3: [[32, 32], [64, 64], [96, 96]], 4: [[32, 32], [96, 32], [32, 96], [96, 96]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[32, 28], [96, 28], [32, 64], [96, 64], [32, 100], [96, 100]] }[n]; P.forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); }); });
      const mats = [1, 6, 2, 5, 3, 4].map(n => new THREE.MeshLambertMaterial({ map: face(n) }));
      const dice = []; for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 9), mats); d.position.set(X + (i % 2 ? -1 : 1) * (26 + i * 8), 6, zFar + 100 + i * (len - 200) / 5); g.add(d); dice.push(d); }
      fj.updaters.push(t => dice.forEach((d, i) => { d.rotation.set(t * (0.7 + i * 0.1), t * 0.5, 0); d.position.y = 8 + Math.abs(Math.sin(t * 2 + i)) * 6; }));
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#7c2d12', border: '#fde047', beamColor: '#92400e',
      pillar: (g, x, z) => { box(g, 3, 40, 3, x, 20, z, lam('#c08a5a', { map: 'wood', rep: 2 })); const top = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), lam('#ef4444')); top.position.set(x, 46, z); g.add(top); } }),
  },

  // 11. Jungle trail: dense trees, river, rocks, fireflies, wooden arch gates
  jungle: {
    look: { sky: { elevation: 32, azimuth: 160, turbidity: 2, rayleigh: 2.6 }, haze: '#bcd6c0', fog: [160, 720], sunColor: '#fff0c8', sunI: 2.4, hemiI: 0.9 },
    name: 'Jungle Safari', build(c) {
      const { fj } = c, R = rng(23), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#9fd3ae', fog: [140, 620], hemi: [0xe8ffe8, 0x2f4f2f, 1.4], sun: [0xfff3c4, 1.4] });
      ground(g, '#b8d0a8', zc, 0, 'grass');
      box(g, 18, 0.3, len, X, 0.15, zc, lam('#ffffff', { map: 'dirt', rep: 25 }));
      box(g, 26, 0.35, len, X - 48, 0.2, zc, lam('#1f6f8f', { r: 0.08, m: 0.4, map: false }));
      const tl = []; for (let i = 0; i < 520; i++) { const k = R() < 0.5 ? -1 : 1; const d = 16 + R() * 220; if (k < 0 && d > 34 && d < 62) continue; tl.push([X + k * d, zFar + R() * len, 1.4 + R() * 1.8]); }
      trees(g, tl.slice(0, 300), '#2f8f46', '#5b3a1e'); pines(g, tl.slice(300), '#1f6b3a');
      const bush = []; for (let i = 0; i < 300; i++) { const k = R() < 0.5 ? -1 : 1; bush.push({ p: [X + k * (11 + R() * 40), 1, zFar + R() * len], s: 1.5 + R() * 2.5, c: R() < 0.5 ? '#3f9a4f' : '#4caf50' }); } inst(g, new THREE.IcosahedronGeometry(1, 0), '#3f9a4f', bush);
      const rock = []; for (let i = 0; i < 80; i++) rock.push({ p: [X + (R() < 0.5 ? -1 : 1) * (12 + R() * 60), 1, zFar + R() * len], s: 1 + R() * 3, c: '#7c7c74' }); inst(g, new THREE.DodecahedronGeometry(1, 0), '#9a968c', rock, { map: 'rock' });
      const ff = points(600, () => [X + (R() - 0.5) * 120, 3 + R() * 30, zFar + R() * len], 0xfef08a, 2.6, 1); g.add(ff);
      fj.updaters.push(t => { ff.material.opacity = 0.55 + 0.45 * Math.sin(t * 5); ff.position.y = Math.sin(t) * 1.5; });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#5b3a1e', border: '#a3e635', beamColor: '#6b4423', px: 14.5,
      pillar: (g, x, z) => { cyl(g, 1.8, 2.2, 44, x, 22, z, lam('#ffffff', { map: 'wood', rep: 2 }), 12); for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), lam('#4caf50')); v.position.set(x + (i % 2 ? 1 : -1), 8 + i * 7, z + 1.5); g.add(v); } } }),
  },

  // 12. Neon hyper-tunnel: glowing ring arches, speed lines, pulse floor, holo gates
  tunnel: {
    look: { exposure: 0.95, env: 0.4, bloom: [0.45, 0.4, 0.85], sunI: 1.0 },
    name: 'Neon Tunnel', build(c) {
      const { fj } = c, R = rng(25), g = new THREE.Group(), { zFar, zNear, len, zc } = range(c), X = c.ROADX;
      env(fj, { sky: '#020617', fog: [160, 620], hemi: [0xa5b4fc, 0x020617, 1.1], sun: [0xc4b5fd, 0.9] });
      ground(g, '#0b1026', zc);
      box(g, 40, 0.3, len, X, 0.15, zc, lam('#111a3a', { r: 0.15, m: 0.7, map: false }));
      const rings = [], cols = ['#22d3ee', '#a855f7', '#f472b6', '#22c55e'];
      for (let z = zFar; z < zNear; z += 14) { const r = new THREE.Mesh(new THREE.TorusGeometry(46, 0.9, 6, 40, Math.PI), basic(cols[Math.abs(Math.round(z / 14)) % 4])); r.position.set(X, 0, z); g.add(r); rings.push(r); }
      fj.updaters.push(t => rings.forEach((r, i) => { const v = 0.5 + 0.5 * Math.sin(t * 4 - i * 0.5); r.scale.setScalar(1 + v * 0.03); }));
      const lines = []; for (let i = 0; i < 160; i++) { const a = R() * Math.PI, rr = 30 + R() * 12; lines.push({ p: [X + Math.cos(a) * rr, Math.sin(a) * rr, zFar + R() * len], s: [0.3, 0.3, 10 + R() * 20] }); }
      const sl = inst(g, new THREE.BoxGeometry(1, 1, 1), '#e0f2fe', lines); sl.material = basic('#e0f2fe');
      fj.updaters.push(t => { sl.position.z = (t * 60) % 140; });
      [-1, 1].forEach(k => box(g, 0.8, 0.4, len, X + k * 20, 0.4, zc, basic('#22d3ee')));
      const pulse = box(g, 40, 0.35, 6, X, 0.45, 0, basic('#a855f7'));
      fj.updaters.push(t => { pulse.position.z = fj.camera.position.z - 40 - ((t * 120) % 300); });
      c.scene.add(g);
    },
    gate: (c, s) => gateBoard(c, s, { bg: '#0f172a', border: '#22d3ee', main: '#e0f2fe', beamColor: '#0f172a',
      pillar: (g, x, z) => { box(g, 2.4, 40, 2.4, x, 20, z, basic('#a855f7')); } }),
  },
};
