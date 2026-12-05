// Claymation sample: "Gullak" diorama with clay Junction Bhai, coins dropping into a piggy bank, phone chart.
import * as FJ from '/engine/fj3d.js';
import { clay, G, mesh, clayBhai, studio, boil, hold, STEP } from '/engine/clay.js';
const { THREE } = FJ;
const fj = await FJ.boot();
const { scene, camera } = fj;
studio(fj, { bg: '#f2d3a8', focus: 24, aperture: 0.0018 });
const set = new THREE.Group(); scene.add(set);
// backdrop (curved paper-clay wall) + table
const wall = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 50, 96, 1, true, Math.PI * 0.5, Math.PI), clay('#9ad3c9', { bump: 0.8 }));
wall.material.side = THREE.DoubleSide; wall.position.set(0, 14, 18); wall.receiveShadow = true; set.add(wall);
mesh(set, G.slab(30, 2, 18, 1), '#c98b55', 0, -1, 0, { bump: 2 });                       // table
mesh(set, G.ball(1.8, 2), '#ffcf5a', -4.5, 15.5, -14, { s3: [1, 1, 0.4] });                    // clay sun
[[2, 14.5, -15, 1.6], [-1, 18.5, -15, 1.3]].forEach(([x, y, z, s], i) => [0, 1, 2].forEach(j => mesh(set, G.ball(s * (j === 1 ? 1.2 : 0.9), 30 + i * 3 + j), '#ffffff', x + (j - 1) * s * 1.2, y, z, { s3: [1, 0.8, 0.4] })));
// clay bhai
const B = clayBhai(set); B.g.position.set(-3.4, 0, 2); B.g.rotation.y = 0.3;
// piggy bank
const pig = new THREE.Group(); pig.position.set(3.2, 0, -1); pig.rotation.y = -0.35; pig.scale.setScalar(0.85); set.add(pig);
mesh(pig, G.ball(2.6, 40), '#f6a5c0', 0, 2.8, 0, { s3: [1.2, 1, 1] });
mesh(pig, G.disc(0.9, 0.7, 41), '#ef8fae', 3.1, 2.7, 0, { r3: [0, 0, Math.PI / 2] });
[-0.3, 0.3].forEach(z => mesh(pig, G.ball(0.14, 42), '#7a2e44', 3.48, 2.7, z));
[-1, 1].forEach(z => { mesh(pig, G.cone(0.6, 1, 43), '#ef8fae', 1.9, 4.8, z * 0.9, { r3: [0, 0, -0.4] }); mesh(pig, G.ball(0.25, 44), '#111', 2.3, 3.6, z * 1.0); });
[[-1.6, -1], [-1.6, 1], [1.6, -1], [1.6, 1]].forEach(([x, z], i) => mesh(pig, G.pill(0.5, 0.6, 45 + i), '#ef8fae', x, 0.6, z));
mesh(pig, G.slab(1.4, 0.2, 0.3, 50), '#5b1d2f', 0, 5.55, 0);
// coins: stack + falling ones
const gold = '#e7b53c';
for (let i = 0; i < 6; i++) mesh(set, G.disc(0.8, 0.3, 60 + i), gold, 1.2 + (i % 2) * 0.08, 0.15 + i * 0.32, 6.5, { cc: 0.5, r: 0.4 });
const falling = [0, 1, 2].map(i => mesh(set, G.disc(0.8, 0.3, 70 + i), gold, 3.2, 14, -1, { cc: 0.5, r: 0.4, r3: [Math.PI / 2, 0, 0] }));
// phone with growing green bars
const phone = new THREE.Group(); phone.position.set(-5.2, 0, 7.5); phone.rotation.y = 0.45; phone.scale.setScalar(0.6); set.add(phone);
mesh(phone, G.slab(3.2, 6, 0.5, 80), '#1f2937', 0, 3.2, 0, { r3: [-0.25, 0, 0] });
const bars = [0, 1, 2, 3].map(i => mesh(phone, G.slab(0.5, 1, 0.3, 81 + i), '#22c55e', -0.9 + i * 0.6, 1.4, 0.75, { r3: [-0.25, 0, 0] }));
// plant
mesh(set, G.disc(1.1, 1.8, 90), '#c2410c', 6.5, 0.9, -5); [0, 1, 2, 3, 4].forEach(i => mesh(set, G.ball(0.8, 91 + i), '#4caf50', 6.5 + Math.cos(i * 1.3) * 0.8, 2.6 + i * 0.4, -5 + Math.sin(i * 1.3) * 0.8, { s3: [0.6, 1.2, 0.6] }));
// animation (stop-motion: everything reads the HELD time)
fj.updaters.push(t0 => {
  const t = hold(t0);
  B.arms[1].rotation.z = 0.25 + (t > 0.5 ? 2.2 + Math.sin(t * 7) * 0.35 : 0);          // waving
  B.head.rotation.z = Math.sin(t * 3) * 0.06; B.head.rotation.y = Math.sin(t * 1.3) * 0.15;
  B.mouth.scale.y = 1 + Math.abs(Math.sin(t * 9)) * 0.6;                                // "talking"
  falling.forEach((c, i) => { const a = 1.5 + i * 1.8, k = Math.min(1, Math.max(0, (t - a) / 0.9)); c.visible = t > a && k < 1; c.position.y = 14 - k * 8.6; c.rotation.z = k * 6; });
  const bounce = [1.5, 3.3, 5.1].reduce((s, a) => s + Math.max(0, 1 - Math.abs(t - a - 0.95) * 5), 0); pig.scale.set(1 + bounce * 0.06, 1 - bounce * 0.08, 1 + bounce * 0.06);
  bars.forEach((b, i) => { const h = 0.6 + Math.min(1, Math.max(0, (t - 1 - i * 0.5) / 2)) * (1 + i * 0.7); b.scale.y = h; b.position.y = 0.9 + h * 0.5; });
  const cz = 33 - t * 0.9; camera.position.set(Math.sin(t * 0.25) * 1.5, 10 - t * 0.1, cz); camera.lookAt(0, 4.2, 0);
  if (fj.bokeh) fj.bokeh.uniforms.focus.value = camera.position.distanceTo(new THREE.Vector3(-1, 4, 1));
});
boil(fj, [B.g, pig, phone], 1);
FJ.bigText(fj, 'CLAYMATION TEST 🧱', 540, 230, 0.2, 7.8, { size: 64, color: '#ffffff', bg: 'rgba(122,62,30,0.92)' });
FJ.ready(fj);
