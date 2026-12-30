// Loads one look-dev shot: index.html?shot=sea|sink|chest|share|banyan|phone
import * as FJ from '/engine/fj3d.js';
const shot = new URLSearchParams(location.search).get('shot') || 'sea';
const fj = await FJ.boot();
const mod = await import(`./s_${shot === 'sink' ? 'sea' : shot}.js`);
await mod.build(fj, shot);
FJ.ready(fj);
