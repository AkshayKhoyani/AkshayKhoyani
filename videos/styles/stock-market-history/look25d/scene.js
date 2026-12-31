// Loads one look-dev shot: index.html?shot=sea|sink|chest|share|banyan|phone
import * as FJ from '/engine/fj3d.js';
import * as THREE from 'three';
const shot = new URLSearchParams(location.search).get('shot') || 'sea';
const fj = await FJ.boot();
const MAP = { sink: 'sea', voyage: 'sea', trade: 'share' }; const mod = await import(`./s_${MAP[shot] || shot}.js`);
await mod.build(fj, shot);
FJ.ready(fj);
// Blender bridge: export the built scene as GLB (+ camera) for Cycles rendering
window.exportGLB = async () => {
  const { GLTFExporter } = await import('/engine/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
  renderFrame(0.5);
  const s = fj.scene, cam = fj.camera;
  s.traverse(o => { if (o.isSprite || o.isPoints || o.isLineSegments || o.isLine || (o.material && (o.material.isShaderMaterial || o.material.isPointsMaterial))) o.visible = false; if (o.material && o.material.transparent && o.material.opacity < 0.3 && !o.isMesh) o.visible = false; });
  s.updateMatrixWorld(true);
  const lights = []; s.traverse(o => { if ((o.isDirectionalLight || o.isSpotLight) && o.target) lights.push(o); });
  lights.forEach(L => { const tp = L.target.getWorldPosition(new THREE.Vector3()); L.lookAt(tp); const t = new THREE.Object3D(); t.position.set(0, 0, -1); L.add(t); L.target = t; });
  const c = cam.clone(); c.name = 'FJCam'; s.add(c);
  const buf = await new GLTFExporter().parseAsync(s, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  const u8 = new Uint8Array(buf); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return { glb: btoa(bin), cam: { pos: cam.position.toArray(), quat: cam.quaternion.toArray(), fov: cam.fov, aspect: cam.aspect }, focus: fj.bokeh ? fj.bokeh.uniforms.focus.value : null, exposure: fj.renderer.toneMappingExposure };
};
