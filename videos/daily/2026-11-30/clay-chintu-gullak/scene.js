// Claymation story reel: "Chintu ki gullak" (mehngai vs gullak vs Post Office RD). Code-made clay, no AI images.
// Facts: CPI Oct 2026 6.09% (MoSPI); Post Office 5-yr RD 6.7% for Oct–Dec 2026 (Finance Ministry). See SOURCES.md.
import * as FJ from '/engine/fj3d.js';
import { clay, G, mesh, clayBhai, clayKid, piggy, studio, boil, hold } from '/engine/clay.js';
import { engagement, isOn } from '/engine/engage.js';
const { THREE } = FJ;
const fj = await FJ.boot();
const { scene, camera, L, E, A } = fj, T = fj.tl.total, LN = fj.tl.lines;
const amp = (await (await fetch('./amp.json')).json()).amp;
studio(fj, { bg: '#f2d3a8', focus: 22, aperture: 0.0016 });
const set = new THREE.Group(); scene.add(set);
// set: curved paper wall, long table, clay sky bits
const wall = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 60, 128, 1, true, Math.PI * 0.5, Math.PI), clay('#9ad3c9', { bump: 0.8 }));
wall.material.side = THREE.DoubleSide; wall.position.set(7, 20, 36); wall.receiveShadow = true; set.add(wall);
mesh(set, G.slab(48, 2, 20, 1), '#c98b55', 7, -1, 0, { bump: 2 });
mesh(set, G.ball(1.8, 2), '#ffcf5a', 0, 15, -20, { s3: [1, 1, 0.4] });
[[-4, 13.5, 1.5], [9, 16, 1.3], [17, 13, 1.6]].forEach(([x, y, s], i) => [0, 1, 2].forEach(j => mesh(set, G.ball(s * (j === 1 ? 1.2 : 0.9), 30 + i * 3 + j), '#ffffff', x + (j - 1) * s * 1.2, y, -21, { s3: [1, 0.8, 0.4] })));
// station A: Chintu + gullak + coins
const C = clayKid(set); C.g.position.set(-3.2, 0, 2.2); C.g.rotation.y = 0.35;
const pig = piggy(set); pig.position.set(1.6, 0, 0.3); pig.rotation.y = -0.4; pig.scale.setScalar(0.75);
const gold = '#e7b53c'; for (let i = 0; i < 7; i++) mesh(set, G.disc(0.7, 0.28, 60 + i), gold, -0.4 + (i % 2) * 0.06, 0.15 + i * 0.29, 5.2, { cc: 0.5, r: 0.4 });
// Junction Bhai (between stations)
const B = clayBhai(set); B.g.position.set(6.5, 0, -1.5); B.g.rotation.y = -0.25;
// station B: vegetable basket (mehngai)
const bas = new THREE.Group(); bas.position.set(12.5, 0, 1.5); set.add(bas);
mesh(bas, G.disc(2.4, 2.0, 100), '#a16207', 0, 1.0, 0, { bump: 2.4 });
const veg = [['#dc2626', 0.75], ['#ea580c', 0.7], ['#a16207', 0.8], ['#7c3aed', 0.65], ['#16a34a', 0.6], ['#dc2626', 0.7], ['#facc15', 0.6]];
veg.forEach(([c, r], i) => mesh(bas, G.ball(r * 0.8, 101 + i), c, Math.cos(i * 0.9) * 1.2, 2.3 + (i % 3) * 0.35, Math.sin(i * 0.9) * 1.0));
const tagC = document.createElement('canvas'); tagC.width = 256; tagC.height = 160; const tagT = new THREE.CanvasTexture(tagC); tagT.colorSpace = THREE.SRGBColorSpace;
const drawTag = txt => { const x = tagC.getContext('2d'); x.fillStyle = '#fef3c7'; x.fillRect(0, 0, 256, 160); x.fillStyle = txt === '₹100' ? '#14532d' : '#b91c1c'; x.font = '900 92px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 84); tagT.needsUpdate = true; };
drawTag('₹100'); let tagNow = '₹100';
const tag = new THREE.Mesh(G.slab(2.2, 1.4, 0.12, 110), new THREE.MeshPhysicalMaterial({ map: tagT, roughness: 0.7, sheen: 0.3 })); tag.position.set(2.7, 3.2, 1.3); tag.rotation.set(0, -0.3, 0.1); tag.castShadow = true; bas.add(tag); // price tag
// station C: red post box + RD passbook
const post = new THREE.Group(); post.position.set(19.5, 0, -0.5); set.add(post);
mesh(post, G.pill(1.6, 3.2, 120), '#c8102e', 0, 3.2, 0); mesh(post, G.ball(1.75, 121), '#a50d25', 0, 5.6, 0, { s3: [1, 0.45, 1] });
mesh(post, G.slab(1.8, 0.25, 0.4, 122), '#111111', 0, 4.4, 1.5);
const pbTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 360; const x = c.getContext('2d'); x.fillStyle = '#1d4ed8'; x.fillRect(0, 0, 256, 360); x.fillStyle = '#fde68a'; x.font = '900 64px Inter'; x.textAlign = 'center'; x.fillText('RD', 128, 150); x.font = '700 30px Inter'; x.fillStyle = '#ffffff'; x.fillText('PASSBOOK', 128, 210); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const pb = new THREE.Mesh(G.slab(2.4, 3.3, 0.35, 123), new THREE.MeshPhysicalMaterial({ map: pbTex, roughness: 0.7, sheen: 0.3 })); pb.position.set(16.6, 1.75, 2.4); pb.rotation.set(-0.15, 0.35, 0); pb.castShadow = true; set.add(pb);
// ---------- shots (hard cuts on line starts, slow stepped dolly inside a shot) ----------
const SHOT = [
  { line: 0, pos: [-1.2, 6, 22], at: [-1.0, 3.4, 1.5] },
  { line: 1, pos: [2.5, 6.5, 24], at: [2.5, 3.8, 0] },
  { line: 2, pos: [12, 7, 20], at: [12.8, 3, 1.2] },
  { line: 4, pos: [-1.6, 5.5, 20], at: [-1.4, 3.4, 1.5] },
  { line: 5, pos: [6.5, 6.5, 13], at: [6.5, 4.8, -1.5] },
  { line: 6, pos: [18.2, 6.5, 22], at: [18.4, 3.6, 0.5] },
  { line: 7, pos: [7, 8, 34], at: [7.5, 4, 0] },
];
const shotAt = t => { let s = SHOT[0]; SHOT.forEach(x => { if (t >= L(x.line) - 0.08) s = x; }); return s; };
const v = new THREE.Vector3();
fj.updaters.push(t0 => {
  const t = hold(t0), s = shotAt(t0), k = t - (L(s.line) - 0.08);
  camera.position.set(s.pos[0], s.pos[1], s.pos[2] - Math.min(k, 6) * 0.35); camera.lookAt(...s.at);
  if (fj.bokeh) fj.bokeh.uniforms.focus.value = camera.position.distanceTo(v.set(...s.at));
  // who is talking?
  const li = LN.findIndex(l => t0 >= l.start && t0 <= l.end), who = li >= 0 ? LN[li].who : '';
  const a = amp[Math.min(amp.length - 1, Math.floor(t * 30))] || 0;
  C.mouth.scale.set(1, who === 'C' ? 0.6 + a * 1.6 : 0.6, 1); B.mouth.scale.set(1, who === 'J' ? 0.6 + a * 1.6 : 0.6, 1);
  const blink = (t % 3.1) < 0.12 ? 0.15 : 1; C.eyes.forEach(e => e.scale.y = blink);
  // poses
  const worried = t >= L(4) && t < L(5);
  C.arms[1].rotation.z = t < E(0) ? 2.4 + Math.sin(t * 8) * 0.25 : (t >= L(7) ? 2.5 + Math.sin(t * 7) * 0.4 : 0.25);
  C.arms[0].rotation.z = worried ? -2.6 : -0.25; C.head.rotation.z = worried ? 0.18 : Math.sin(t * 2.3) * 0.05;
  B.arms[0].rotation.z = (t >= L(1) && t < E(3)) || t >= L(6) ? -1.9 + Math.sin(t * 3) * 0.2 : -0.25;
  B.arms[1].rotation.z = t >= L(7) ? 2.3 + Math.sin(t * 7) * 0.4 : 0.25;
  B.head.rotation.y = Math.sin(t * 1.1) * 0.15;
  pig.scale.setScalar(0.75 * (worried ? 0.92 : 1)); pig.rotation.z = worried ? Math.sin(t * 6) * 0.04 : 0;
  const grow = FJ.prog(t, A(3, 0.3), A(3, 0.8)); bas.scale.setScalar(0.8 + grow * 0.1); const want = grow > 0.5 ? '₹106' : '₹100'; if (want !== tagNow) { drawTag(want); tagNow = want; }
});
boil(fj, [C.g, B.g, pig, bas, post, pb], 1);
// ---------- 2D overlays ----------
const BRAND = T - 1.5;
FJ.hookTitle(fj, [['₹3,650 ki GULLAK 🐷'], ['...par value GHAT rahi hai? 😱', '#ffffff', '#7a3e1e']], E(0) - 0.1, { y: 470, size: 84 });
FJ.bigText(fj, '₹10 × 365 din = ₹3,650', 540, 380, L(1) + 0.4, E(1), { size: 56, color: '#ffffff', bg: 'rgba(122,62,30,0.92)' });
FJ.bigText(fj, 'Mehngai (Oct 2026): 6.09%', 540, 380, L(2) + 0.2, E(2), { size: 56, color: '#ffffff', bg: 'rgba(185,28,28,0.92)' });
FJ.bigText(fj, '₹100 ka saaman → ~₹106 📈', 540, 380, L(3) + 0.3, E(3), { size: 58, color: '#ffffff', bg: 'rgba(185,28,28,0.92)' });
FJ.bigText(fj, 'Gullak ka byaaj: 0% 😴', 540, 380, L(4) + 0.2, E(5), { size: 60, color: '#ffffff', bg: 'rgba(31,41,55,0.92)' });
FJ.bigText(fj, 'Post Office RD: 6.7% 📮', 540, 360, L(6) + 0.3, E(6), { size: 60, color: '#0b2545', bg: 'rgba(253,230,138,0.96)' });
FJ.bigText(fj, 'Oct–Dec 2026 · rate har quarter badal sakta hai', 540, 450, L(6) + 0.6, E(6), { size: 30, color: '#ffffff', bg: 'rgba(11,37,69,0.9)' });
FJ.bigText(fj, 'Aap bachat kahan karte ho? 👇', 540, 380, L(7), BRAND, { size: 58, color: '#ffffff', bg: 'rgba(122,62,30,0.92)' });
const PLAN = [['like', A(1, 0.4), A(1, 0.4) + 2], ['follow', L(3), L(3) + 2.2], ['share', L(5), L(5) + 2.2, 'Gullak wale dost ko bhejo ✈️'], ['comment', L(7) + 0.2, BRAND - 0.1]];
FJ.captions(fj, { y: 1500, hideIf: t => isOn(t, PLAN, 'share') || t >= BRAND });
FJ.brandBadge(fj, 0.01, BRAND);
FJ.tag(fj, 'not advice', 0, BRAND);
fj.overlays.push(t => { if (t >= BRAND) return; const x = fj.ctx; x.font = '600 22px "JetBrains Mono", monospace'; const n = 'Kahani kaalpanik · claymation · not advice'; const w = x.measureText(n).width + 26; x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(540 - w / 2, 1820, w, 36); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 540, 1838); });
fj.overlays.push(t => engagement(fj.ctx, t, { total: T, plan: PLAN }));
FJ.endCard(fj, BRAND, { cta: 'Follow karo 🔔', note: 'Sources: MoSPI (CPI Oct 2026) · Finance Ministry (small savings Oct–Dec 2026)\nNot investment advice.' });
FJ.ready(fj);
