// Old parchment map on a candle-lit desk: a glowing route draws from Amsterdam around Africa to Mumbai, a tiny ship follows; camera dives into Mumbai.
import { THREE as T, halo, R, rnd, reseed, canvasTex, noiseFill, woodTex, grayTex, std, phys, glow, mesh, cinematic, filmLook, ui } from './lib.js';
import { PLUS, plusPost, flare, ANIM, DURQ, ease, easeOut, lerp, lerp3, wob, clamp01, screenFade } from './lib.js';
const LON0 = -20, LON1 = 88, LAT0 = -40, LAT1 = 58, MW = 10, MH = MW * (LAT1 - LAT0) / (LON1 - LON0);
const u = lon => (lon - LON0) / (LON1 - LON0), v = lat => (LAT1 - lat) / (LAT1 - LAT0);
const wp = (lon, lat) => new T.Vector3((u(lon) - 0.5) * MW, 0.06, (v(lat) - 0.5) * MH);
const LAND = [[88,58],[88,22],[86.5,20.5],[84.8,19.3],[82.3,17],[80.3,15.9],[80.3,13.3],[79.8,11.5],[79.3,10.3],[78.2,8.9],[77.5,8.1],[76.5,8.8],[75.8,11],[74.5,13],[73.5,15.5],[72.8,18.9],[72.6,21.3],[70.3,21],[68.9,22.3],[68.5,23.5],[66.5,25.4],[61.5,25.2],[57.3,25.8],[56.4,26.6],[54.5,26.7],[51.5,27.9],[50,30],[48,29.5],[48.5,28],[50,26.5],[51.5,24.5],[54,24.2],[56.3,26.3],[56.6,24.5],[58.5,23.6],[59.8,22.5],[57.8,19],[55,17.2],[52,15.6],[45,12.8],[43.4,12.7],[42.7,16],[39,21.5],[35,28],[34.6,29.5],[34.2,27.7],[32.6,29.9],[33.6,27.2],[35.6,23.9],[37.3,21],[38.6,18],[39.7,15.5],[41.7,13.3],[43.3,11.6],[44.5,10.4],[51.2,11.8],[51,10.4],[49,6],[47.8,4.4],[44,0],[41.5,-1.8],[39.2,-4.7],[39.5,-7],[40.4,-10.5],[40.6,-15],[36.8,-18],[35.4,-22.1],[35.5,-24],[32.9,-25.9],[32.5,-28.5],[30.9,-30.5],[27.5,-33.3],[25.6,-33.9],[22,-34],[20,-34.8],[18.5,-34.3],[18.3,-32],[17,-29],[15.2,-27],[14.5,-22.9],[13.8,-21],[11.8,-17.2],[12.3,-13.1],[13.3,-8.9],[12.2,-6],[9.4,-0.7],[9.6,3.8],[8.5,4.5],[6,4.3],[4.5,6.3],[1.6,6.1],[-2,4.8],[-4,5.2],[-7.5,4.4],[-9.3,5.5],[-11.5,6.9],[-13.2,8.5],[-15.1,10.8],[-17,12.5],[-17.5,14.7],[-16.5,19.6],[-17,21],[-15,24.5],[-13.2,27.6],[-9.8,29.6],[-9.6,32],[-6.8,34],[-5.9,35.8],[-2,35.1],[1,36.5],[5,36.8],[10,37.3],[11,36.8],[10.2,34.3],[11.1,33.2],[15.2,32.3],[18.9,30.4],[20.1,32.1],[23.1,32.6],[25.2,31.6],[29,30.9],[32.3,31.3],[34.2,31.3],[34.9,32.8],[35.5,33.9],[35.9,35.5],[36.2,36.6],[34.5,36.8],[32.5,36.1],[30.6,36.8],[28.2,36.7],[26.5,38.2],[26.2,40.1],[26,40.8],[24,40.8],[23,40.3],[22.6,40],[23,38.5],[23.4,38],[22,36.5],[21.6,37.5],[21.1,38.4],[19.4,40.3],[19.4,41.9],[18.4,42.5],[16,43.5],[13.7,45.6],[12.3,45.4],[12.4,44.2],[13.6,43.5],[16,41.9],[18.5,40.3],[16.5,38.5],[15.7,38],[15.6,40],[14.3,40.6],[12.5,41.9],[11,42.4],[10.2,43.9],[8.8,44.4],[7,43.6],[5,43.3],[3.2,43.3],[3,41.8],[0.9,40.8],[-0.3,39.4],[0.2,38.7],[-0.8,37.6],[-2.1,36.7],[-4.4,36.7],[-5.6,36],[-6.3,36.8],[-7.4,37.2],[-8.9,37],[-8.8,38.7],[-9.5,38.8],[-8.7,40.6],[-8.9,42.6],[-9.3,43],[-8,43.7],[-4,43.4],[-1.5,43.4],[-1.2,46],[-2.3,47.2],[-4.7,48.4],[-1.9,48.7],[-1.6,49.6],[0.2,49.7],[1.6,50.9],[3.4,51.4],[4.2,52],[4.8,52.9],[7,53.4],[8.6,53.9],[8.1,55.5],[8.6,57.1],[10.6,57.7],[10.3,56.4],[10.9,56.2],[9.8,55],[10.8,54],[14,54],[18.5,54.5],[21,55],[21,57],[24,57.3],[24.2,58]];
const ISL = [[[-5.7,50],[1.4,51.2],[1.7,52.7],[0.2,53.5],[-0.1,54.5],[-1.6,55.6],[-2.1,57],[-1.8,57.6],[-3,58],[-5,58],[-5.7,56.5],[-4.9,55],[-3,54],[-3.1,53.3],[-4.6,53.3],[-4.2,52.2],[-5.3,51.7],[-3,51.4],[-4,51.2]],
  [[-6,52.2],[-6,54],[-5.5,54.5],[-8,55.2],[-10,54.2],[-10.2,52],[-8.5,51.6]],
  [[49.3,-12],[50.5,-15.5],[49.5,-17.2],[47.7,-23.5],[47.1,-24.9],[45.2,-25.6],[43.6,-23.4],[44.4,-16.2],[46.3,-15.7],[48.2,-13.5]],
  [[79.9,9.8],[81,8.5],[81.9,7.3],[81.4,6.2],[80.2,6],[79.8,7.5]], [[8.2,41],[9.8,41],[9.6,39],[8.4,39]], [[12.4,38.1],[15.6,38.3],[15.1,36.7],[12.6,37.6]], [[23.5,35.3],[26.3,35.2],[24.5,34.9]]];
const WATER = [[[28,41.6],[28.6,43.4],[29.7,45.2],[30.8,46.5],[33.5,46],[32.5,45.4],[33.5,44.5],[36.5,45.2],[38,47],[39.7,47.2],[37.5,46.4],[38.3,46],[37.8,44.7],[41.6,41.6],[41.5,41.2],[39,41],[36,41.7],[33.3,42],[31,41.2],[29,41.2]],
  [[47,44.5],[49,46.6],[51.6,47],[53.2,46.7],[53.1,45],[51.3,44.5],[52.7,42],[54,40.7],[53.9,37.3],[51,36.8],[49,37.6],[49.5,40.3],[47.5,41.8],[47.4,43]]];
const ROUTE = [[4.9,52.4],[3.2,52.6],[1.5,51.1],[-1.5,50.2],[-6,48.6],[-11,44],[-15,36],[-18.5,27],[-19,18],[-17,8],[-10,1],[0,-10],[6,-22],[12,-31],[18.5,-36.8],[26,-36.2],[34,-33],[41,-27],[45.5,-19],[52,-9],[57,0],[61,8],[66,14],[70.5,17.5],[72.8,18.9]];
function mapTex() {
  return canvasTex(2048, Math.round(2048 * MH / MW), (x, w, h) => {
    const X = lon => u(lon) * w, Y = lat => v(lat) * h;
    noiseFill(x, w, h, [226, 205, 160], 0.1, 0);
    const vg = x.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,55,20,0.55)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { x.globalAlpha = 0.06 + R() * 0.06; x.fillStyle = '#7a5020'; x.beginPath(); x.ellipse(R() * w, R() * h, 40 + R() * 160, 30 + R() * 120, R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = 'rgba(70,105,115,0.22)'; x.fillRect(0, 0, w, h);
    // rhumb lines from two compass roses
    x.strokeStyle = 'rgba(110,70,30,0.22)'; x.lineWidth = 2; [[X(-10), Y(-20)], [X(65), Y(-25)]].forEach(([cx, cy]) => { for (let k = 0; k < 32; k++) { const a = k / 32 * 6.28; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 3000, cy + Math.sin(a) * 3000); x.stroke(); } });
    const poly = (pts) => { x.beginPath(); pts.forEach(([lo, la], i) => i ? x.lineTo(X(lo), Y(la)) : x.moveTo(X(lo), Y(la))); x.closePath(); };
    // coast ripple lines (sea side)
    x.save(); x.strokeStyle = 'rgba(70,90,100,0.12)'; for (let k = 4; k >= 1; k--) { x.lineWidth = k * 5; poly(LAND); x.stroke(); ISL.forEach(p => { poly(p); x.stroke(); }); } x.restore();
    // land fill
    const lg = x.createLinearGradient(0, 0, w, h); lg.addColorStop(0, '#c9a05a'); lg.addColorStop(1, '#b58a48');
    x.fillStyle = lg; poly(LAND); x.fill(); ISL.forEach(p => { poly(p); x.fill(); });
    x.fillStyle = 'rgb(186,184,160)'; WATER.forEach(p => { poly(p); x.fill(); });
    // hatching / mountains on land
    x.save(); poly(LAND); x.clip(); x.strokeStyle = 'rgba(110,70,30,0.35)'; x.lineWidth = 2.2;
    for (let i = 0; i < 260; i++) { const mx = R() * w, my = R() * h; x.beginPath(); x.moveTo(mx - 14, my + 8); x.lineTo(mx, my - 10); x.lineTo(mx + 14, my + 8); x.stroke(); }
    for (let i = 0; i < 160; i++) { const mx = R() * w, my = R() * h; x.fillStyle = 'rgba(80,100,40,0.35)'; x.beginPath(); x.arc(mx, my, 5, 0, 7); x.fill(); }
    x.restore();
    // coastlines ink
    x.strokeStyle = '#4a2e12'; x.lineWidth = 4; x.lineJoin = 'round'; poly(LAND); x.stroke(); ISL.forEach(p => { poly(p); x.stroke(); }); WATER.forEach(p => { poly(p); x.stroke(); });
    // sea waves glyphs
    x.strokeStyle = 'rgba(70,80,90,0.35)'; x.lineWidth = 2.5; for (let i = 0; i < 70; i++) { const sx = X(rnd(-19, 85)), sy = Y(rnd(-38, 30)); x.beginPath(); x.arc(sx, sy, 12, Math.PI * 1.1, Math.PI * 1.9); x.arc(sx + 22, sy, 12, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    // compass roses (no letters)
    [[X(-10), Y(-20), 150], [X(65), Y(-25), 110]].forEach(([cx, cy, r]) => { x.save(); x.translate(cx, cy);
      for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28, rr = k % 4 === 0 ? r : k % 2 ? r * 0.45 : r * 0.7; x.fillStyle = k % 2 ? '#7a5020' : '#2a1a0a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - 0.12) * rr * 0.25, Math.sin(a - 0.12) * rr * 0.25); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); x.lineTo(Math.cos(a + 0.12) * rr * 0.25, Math.sin(a + 0.12) * rr * 0.25); x.closePath(); x.fill(); }
      x.strokeStyle = '#4a2e12'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r * 0.78, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, r * 0.82, 0, 7); x.stroke(); x.restore(); });
    // border
    x.strokeStyle = '#4a2e12'; x.lineWidth = 14; x.strokeRect(30, 30, w - 60, h - 60); x.lineWidth = 4; x.strokeRect(54, 54, w - 108, h - 108);
  });
}
export async function build(fj) {
  reseed(21);
  const { scene, camera } = fj;
  cinematic(fj, { exposure: 1.0, env: 0.2, fov: 34, bloom: [0], dof: [9, 0.004, 0.01], bg: '#050403' });
  scene.fog = new T.Fog('#070504', 14, 40);
  mesh(scene, new T.BoxGeometry(30, 0.3, 24), std('#ffffff', { map: woodTex([90, 52, 26], { planks: 6, dirt: true, rep: [2, 1] }), r: 0.5, bump: grayTex(128, 50, [3, 2], true), bs: 0.5 }), [0, -0.15, 0]);
  const mt = mapTex();
  const g = new T.PlaneGeometry(MW, MH, 60, 60), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i); p.setZ(i, Math.pow(Math.abs(X) / (MW / 2), 8) * 0.12 + Math.pow(Math.abs(Y) / (MH / 2), 8) * 0.1 + Math.sin(X * 1.3 + Y * 0.9) * 0.015); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2);
  mesh(scene, g, std('#ffffff', { map: mt, r: 0.85, bump: grayTex(256, 40, [3, 3]), bs: 0.5 }), [0, 0.02, 0]);
  // route tube (draw progressively)
  const pts = ROUTE.map(([lo, la]) => wp(lo, la)), curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  const tube = new T.TubeGeometry(curve, 600, 0.028, 8), tm = glow('#ffcf6a', 3.5); const route = new T.Mesh(tube, tm); route.castShadow = false; scene.add(route);
  const shadowTube = new T.Mesh(new T.TubeGeometry(curve, 600, 0.05, 6), new T.MeshBasicMaterial({ color: '#5a2a08', transparent: true, opacity: 0.35 })); shadowTube.position.y = -0.03; scene.add(shadowTube);
  const total = tube.index.count;
  // markers: Amsterdam + Mumbai pins
  const pin = (lo, la, col) => { const gp = new T.Group(); gp.position.copy(wp(lo, la)); scene.add(gp); mesh(gp, new T.CylinderGeometry(0.09, 0.09, 0.04, 24), std(col, { r: 0.4, m: 0.3 }), [0, 0.02, 0]); mesh(gp, new T.TorusGeometry(0.14, 0.015, 8, 32), glow('#ffd98a', 3), [0, 0.03, 0], [Math.PI / 2, 0, 0]); halo(gp, [0, 0.1, 0], 0.7, '#ffc46a', 0.7); return gp; };
  const ams = pin(4.9, 52.4, '#c8352b'), mum = pin(72.8, 18.9, '#c8352b'); mum.scale.setScalar(0.001);
  // tiny ship token
  const ship = new T.Group(); ship.scale.setScalar(0.65); scene.add(ship); const hm = std('#5a3418', { r: 0.6 }), sm = std('#efe3c8', { r: 0.8, side: T.DoubleSide });
  mesh(ship, new T.BoxGeometry(0.34, 0.08, 0.12), hm, [0, 0.06, 0]); mesh(ship, new T.ConeGeometry(0.06, 0.12, 4), hm, [0.21, 0.06, 0], [0, 0, -Math.PI / 2]);
  [-0.06, 0.06].forEach(x0 => { mesh(ship, new T.CylinderGeometry(0.006, 0.006, 0.34, 6), hm, [x0, 0.25, 0]); mesh(ship, new T.PlaneGeometry(0.02, 0.2), sm, [x0 + 0.005, 0.26, 0], [0, Math.PI / 2, 0], [1, 1, 1]); const sg = new T.BoxGeometry(0.015, 0.18, 0.2); mesh(ship, sg, sm, [x0, 0.27, 0]); });
  // candle off to the side + coins
  const cl = new T.PointLight('#ffb15a', 30, 26, 1.5); cl.position.set(-6.5, 3.2, 4); cl.castShadow = true; scene.add(cl);
  scene.add(new T.HemisphereLight('#2a2f3c', '#140b05', 0.45)); const key = new T.SpotLight('#ffd9a0', 60, 30, 0.6, 0.6, 1.5); key.position.set(2, 12, 6); key.target.position.set(0, 0, 0); key.castShadow = true; scene.add(key, key.target);
  camera.position.set(0, 9, 6); camera.lookAt(0, 0, 0);
  if (ANIM) {
    const D = DURQ, tmp = new T.Vector3(), tmp2 = new T.Vector3();
    fj.updaters.push(t => {
      const k = ease(clamp01((t - 0.3) / (D - 1.6)));
      route.geometry.setDrawRange(0, Math.floor(total * k / 3) * 3); shadowTube.geometry.setDrawRange(0, Math.floor(total * k / 3) * 3);
      curve.getPointAt(Math.min(0.999, k), tmp); curve.getPointAt(Math.min(1, k + 0.002), tmp2); ship.position.copy(tmp); ship.position.y = 0.04 + Math.sin(t * 6) * 0.01; ship.rotation.y = -Math.atan2(tmp2.z - tmp.z, tmp2.x - tmp.x);
      const arrive = easeOut(clamp01((k - 0.97) / 0.03)); mum.scale.setScalar(Math.max(0.001, arrive * (1 + Math.sin(t * 8) * 0.08)));
      // camera follows the ship from above, then dives into Mumbai
      const dive = ease(clamp01((t - (D - 1.25)) / 1.25)); const w = wob(t, 0.02);
      const h = lerp(7.2, 0.5, dive), fx = lerp(tmp.x * 0.55, wp(72.8, 18.9).x, dive), fz = lerp(tmp.z * 0.6, wp(72.8, 18.9).z, dive);
      camera.position.set(fx + w[0], h + 1.2 + w[1], fz + 3.2 - dive * 2.9); camera.lookAt(fx, 0, fz - 0.15);
      if (fj.bokeh) fj.bokeh.uniforms.focus.value = camera.position.distanceTo(new T.Vector3(fx, 0, fz));
      const n = Math.sin(t * 19) * 0.5 + Math.sin(t * 31) * 0.3; cl.intensity = 30 * (1 + n * 0.1);
    });
    screenFade(fj, '#ffe2a8', t => Math.pow(clamp01((t - (D - 0.35)) / 0.35), 2) * 0.9);
  }
  if (PLUS) plusPost(fj, { grade: { sat: 1.1, contrast: 1.1, sh: [0.02, 0.02, 0.06], hi: [0.12, 0.06, 0.0], ca: 0.003 }, focusY: 0.5, band: 0.22 });
  filmLook(fj, { vig: 0.65, grain: 0.06 });
  ui(fj, { part: 1, series: 'Stock Market kaise bana?' });
}
