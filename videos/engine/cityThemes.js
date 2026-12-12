// 12 looks for the NEWS CITY template (user request 29 Nov 2026: "viral wali theme jaisi 12 aur").
// Same city / highway / gates / props; only sky, colours, light and weather change.
// Usage in spec.json: "theme": "sunset"  (omit = original day look)
import * as FJ from '/engine/fj3d.js';
const { THREE, PAL } = FJ;

export const THEMES = {
  sunset: { name: 'Golden Sunset', sky: '#f6b37a', fog: [200, 700], ground: '#f1d3b0', block: '#ebc9a2', road: '#463a3f', lane: '#ffe6c2',
    bld: ['#f7d9b8', '#f2c48f', '#e9a774', '#f8e3c9', '#d98d6a', '#fbead6'], tree: '#b58a4c', hemi: [0xffe0c0, 0xa0705a, 1.5], sun: [0xffb070, 1.9], extra: ['sun'] },
  night: { name: 'Night Neon', sky: '#0b1430', fog: [180, 640], ground: '#121a33', block: '#18223f', road: '#20283f', lane: '#64d2ff', edge: '#22d3ee',
    bld: ['#1e2a4d', '#24335c', '#2b3a66', '#1a2442', '#33427a'], tree: '#1f5f4a', hemi: [0x8fa8ff, 0x101830, 0.9], sun: [0x9fb6ff, 0.8], extra: ['stars', 'windows'] },
  monsoon: { name: 'Mumbai Monsoon', sky: '#8e9aa8', fog: [120, 520], ground: '#7f8b88', block: '#8d9893', road: '#2b3038', lane: '#e5e7eb',
    bld: ['#a9b3bc', '#c3cad1', '#97a3ad', '#b7c0c8', '#8a96a1'], tree: '#4f7f5a', hemi: [0xdde6f0, 0x56606a, 1.3], sun: [0xc8d4e0, 0.9], extra: ['rain'] },
  winter: { name: 'Winter Snow', sky: '#d9e8f5', fog: [200, 700], ground: '#f8fbff', block: '#eef4fb', road: '#5b6573', lane: '#ffffff',
    bld: ['#ffffff', '#e3edf7', '#cfdff0', '#f2f6fb', '#bcd2ea'], tree: '#e8f1f8', trunk: '#7d6a5a', hemi: [0xffffff, 0xbfd3ea, 1.7], sun: [0xffffff, 1.3], extra: ['snow'] },
  diwali: { name: 'Diwali Lights', sky: '#1a0f2e', fog: [180, 660], ground: '#24163a', block: '#2d1d45', road: '#2a2238', lane: '#ffcf5c', edge: '#ffb020',
    bld: ['#3b2556', '#4a2c63', '#552f6b', '#3d2a5c', '#5e3a74'], tree: '#2f6b4f', hemi: [0xffd9a0, 0x2a1a40, 1.0], sun: [0xffc080, 0.9], extra: ['stars', 'windows', 'diyas', 'fireworks'] },
  island: { name: 'Sea-face City', sky: '#bfe6f5', fog: [220, 760], ground: '#3fa7d6', block: '#f1e6cf', road: '#3c424d', lane: '#ffffff',
    bld: ['#ffffff', '#f4efe6', '#e6f2f7', '#fde7c9', '#d8ecf3'], tree: '#3f9a5c', hemi: [0xffffff, 0x6fb5d0, 1.6], sun: [0xffffff, 1.6], extra: ['waves'] },
  desert: { name: 'Rajasthan Gold', sky: '#f3dfb6', fog: [200, 720], ground: '#e6c58f', block: '#dcb57a', road: '#5a4632', lane: '#fff2d6',
    bld: ['#e8b86a', '#d9a35a', '#f0cf8f', '#c98e4a', '#f5dfb0'], tree: '#7f8f4a', trunk: '#7a5a3a', hemi: [0xfff0d0, 0xb08050, 1.6], sun: [0xffe0a0, 1.7] },
  bull: { name: 'Bull Green', sky: '#dff5e6', fog: [200, 720], ground: '#d6efdc', block: '#c6e8cf', road: '#1f3b2d', lane: '#bbf7d0', edge: '#22c55e',
    bld: ['#bdeccb', '#9fe0b4', '#e7f8ec', '#86d6a0', '#d2f3dc'], tree: '#3a9a5a', hemi: [0xf0fff4, 0x7fb08f, 1.6], sun: [0xffffff, 1.5] },
  bear: { name: 'Bear Red', sky: '#2a1012', fog: [170, 620], ground: '#3a1518', block: '#45191d', road: '#1f0d10', lane: '#fca5a5', edge: '#ef4444',
    bld: ['#5c1f24', '#6e252b', '#7f2d33', '#4a181c', '#8c3a3f'], tree: '#5a3a2a', hemi: [0xffb0b0, 0x2a0a0c, 0.95], sun: [0xff8080, 0.9], extra: ['windows', 'stars'] },
  cyber: { name: 'Tech Blue', sky: '#061a33', fog: [180, 650], ground: '#06213f', block: '#0a2a4f', road: '#04162b', lane: '#38bdf8', edge: '#38bdf8',
    bld: ['#0c3460', '#114178', '#0a2c52', '#16508f', '#0e3a6b'], tree: '#0e7490', hemi: [0x7dd3fc, 0x031024, 1.0], sun: [0x60a5fa, 0.9], extra: ['grid', 'windows'] },
  pastel: { name: 'Pastel Candy', sky: '#fde4ef', fog: [200, 720], ground: '#fbeff5', block: '#f6dde9', road: '#6b5b7b', lane: '#ffffff', edge: '#f472b6',
    bld: ['#fbcfe8', '#bae6fd', '#bbf7d0', '#fde68a', '#ddd6fe', '#fecaca'], tree: '#86efac', hemi: [0xffffff, 0xe9c6d8, 1.7], sun: [0xffffff, 1.3] },
  royal: { name: 'Royal Purple', sky: '#2e1065', fog: [180, 660], ground: '#3b1a78', block: '#4c1d95', road: '#1e0b45', lane: '#fde68a', edge: '#facc15',
    bld: ['#5b21b6', '#6d28d9', '#4c1d95', '#7c3aed', '#3b0f7a'], tree: '#a16207', hemi: [0xe9d5ff, 0x1e0b45, 1.1], sun: [0xfde68a, 1.0], extra: ['stars', 'windows'] },
};

// call BEFORE FJ.boot(): recolours the shared palette
export function applyTheme(key) {
  const th = THEMES[key]; if (!th) return null;
  ['sky', 'ground', 'block', 'road', 'lane', 'edge', 'tree', 'trunk'].forEach(k => { if (th[k]) PAL[k] = th[k]; });
  if (th.bld) PAL.bld = th.bld;
  return th;
}

const rnd = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
export function points(n, f, color, size, opacity = 1) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = f(i); pos.set(p, i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new THREE.PointsMaterial({ color, size, map: new THREE.CanvasTexture(c), transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  return new THREE.Points(g, m);
}

// call AFTER FJ.boot() + buildCity(): lights, fog and weather
export function decorate(fj, th) {
  if (!th) return;
  const { scene } = fj;
  scene.background = new THREE.Color(th.sky);
  scene.fog = new THREE.Fog(th.sky, th.fog[0], th.fog[1]);
  scene.children.forEach(o => {
    if (o.isHemisphereLight && th.hemi) { o.color.set(th.hemi[0]); o.groundColor.set(th.hemi[1]); o.intensity = th.hemi[2]; }
    if (o.isDirectionalLight && th.sun) { o.color.set(th.sun[0]); o.intensity = th.sun[1]; }
  });
  const ex = th.extra || [];
  if (ex.includes('stars')) scene.add(points(700, () => [(rnd() - 0.5) * 2400, 180 + rnd() * 500, -900 + (rnd() - 0.5) * 1600], 0xffffff, 3.2, 0.9));
  if (ex.includes('sun')) {
    const s = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false }));
    s.position.set(30, 120, -1100); scene.add(s);
  }
  if (ex.includes('windows') && fj.city) { // lit windows on building fronts
    const pts = [];
    fj.city.blds.forEach(([w, h, d, x, z]) => { const n = Math.min(14, Math.floor(h / 4)); for (let i = 0; i < n; i++) { if (rnd() < 0.45) continue; const side = rnd() < 0.5 ? 1 : -1; pts.push([x + (rnd() - 0.5) * w * 0.8, 3 + rnd() * (h - 3), z + side * (d / 2 + 0.15)]); } });
    scene.add(points(pts.length, i => pts[i], th.key === 'cyber' ? 0x7dd3fc : 0xffd37a, 2.2, 0.95));
  }
  if (ex.includes('rain')) {
    const n = 2600, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 300 + 30, y = rnd() * 220, z = (rnd() - 0.5) * 900 - 100; pos.set([x, y, z, x - 0.4, y - 5, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const r = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe6eef7, transparent: true, opacity: 0.55 })); scene.add(r);
    fj.updaters.push(t => { r.position.y = -((t * 140) % 220); r.position.z = fj.camera.position.z - 200; });
    const r2 = r.clone(); scene.add(r2); fj.updaters.push(t => { r2.position.y = 220 - ((t * 140) % 220); r2.position.z = fj.camera.position.z - 200; });
  }
  if (ex.includes('snow')) {
    const s = points(2500, () => [(rnd() - 0.5) * 320 + 30, rnd() * 240, (rnd() - 0.5) * 700], 0xffffff, 2.2, 0.95); scene.add(s);
    fj.updaters.push(t => { s.position.y = -((t * 18) % 240) + 60; s.position.x = Math.sin(t * 0.7) * 6; s.position.z = fj.camera.position.z - 250; });
  }
  if (ex.includes('diyas') && fj.city) { // warm light strings along the main road + on rooftops
    const pts = [], cols = [];
    for (let z = -500; z < 260; z += 3.2) [-1, 1].forEach(k => pts.push([30 + k * 8, 0.8, z]));
    fj.city.blds.forEach(([w, h, d, x, z]) => { for (let i = -w / 2; i <= w / 2; i += 2.2) pts.push([x + i, h + 0.8, z + d / 2]); });
    scene.add(points(pts.length, i => pts[i], 0xffb347, 2.4, 1));
  }
  if (ex.includes('fireworks')) {
    const bursts = [0, 1, 2, 3].map(k => {
      const n = 160, dirs = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, b = Math.acos(2 * rnd() - 1); dirs.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); }
      const p = points(n, () => [0, 0, 0], [0xff5fa2, 0xffd166, 0x7cf29a, 0x7cc7ff][k], 3.4, 1); p.userData = { dirs, k }; scene.add(p); return p;
    });
    fj.updaters.push(t => bursts.forEach(p => {
      const per = 3.2, ph = ((t + p.userData.k * 0.8) % per) / per, r = 40 * Math.sqrt(ph);
      const cz = fj.camera.position.z - 260, cx = [-60, 120, -20, 80][p.userData.k], cy = 140 + p.userData.k * 18;
      const a = p.geometry.attributes.position; p.userData.dirs.forEach((d, i) => a.setXYZ(i, cx + d[0] * r, cy + d[1] * r - ph * ph * 20, cz + d[2] * r)); a.needsUpdate = true;
      p.material.opacity = 1 - ph;
    }));
  }
  if (ex.includes('waves')) {
    const w = points(1800, () => [(rnd() - 0.5) * 1600, 0.6, (rnd() - 0.5) * 1600 - 200], 0xffffff, 2.6, 0.7);
    w.geometry.attributes.position.array.forEach((v, i, arr) => { if (i % 3 === 0 && Math.abs(v) < 300) arr[i] = v < 0 ? v - 320 : v + 320; });
    scene.add(w); fj.updaters.push(t => { w.material.opacity = 0.45 + 0.3 * Math.sin(t * 2); });
  }
  if (ex.includes('grid')) {
    const gh = new THREE.GridHelper(3000, 150, 0x38bdf8, 0x0e4a7a); gh.position.y = 0.05; gh.material.transparent = true; gh.material.opacity = 0.5; scene.add(gh);
  }
}
Object.keys(THEMES).forEach(k => { THEMES[k].key = k; });
