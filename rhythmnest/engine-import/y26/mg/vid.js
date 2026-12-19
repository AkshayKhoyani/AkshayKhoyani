// 'vid' shot kind: AI video clip as a JPEG frame sequence (/y26/clips/<ID>/00001.jpg, 30fps), still-image fallback
const VFR = {}; // id -> {n, im}
const VCACHE = new Map();
function loadFrame(src) {
  if (VCACHE.has(src)) return VCACHE.get(src);
  const p = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  VCACHE.set(src, p); if (VCACHE.size > 120) VCACHE.delete(VCACHE.keys().next().value); return p;
}
function vidIndex(sh, t) {
  const n = VID[sh.id]; const sp = sh.speed || 1; let f = Math.floor(((t - sh.s) * sp + (sh.in || 0)) * 30);
  // ping-pong if the shot is longer than the clip
  const per = 2 * (n - 1); f = ((f % per) + per) % per; if (f >= n) f = per - f; return f + 1;
}
async function prepVid(t) {
  let i = SHOTS.findIndex(s => t >= s.s && t < s.e); if (i < 0) i = t < SHOTS[0].s ? 0 : SHOTS.length - 1;
  const list = [SHOTS[i]]; if (i > 0 && t - SHOTS[i].s < XF) list.push(SHOTS[i - 1]);
  for (const sh of list) {
    if (sh.k !== 'vid' || !VID[sh.id]) continue;
    const idx = vidIndex(sh, t); const im = await loadFrame(`/y26/clips/${sh.id}/${String(idx).padStart(5, '0')}.jpg`);
    if (im) VFR[sh.id] = im;
    // prefetch next
    loadFrame(`/y26/clips/${sh.id}/${String(Math.min(VID[sh.id], idx + 1)).padStart(5, '0')}.jpg`);
  }
}
function drawVid(sh, t) {
  const im = VID[sh.id] ? VFR[sh.id] : null;
  if (!im) { const a = IMG[sh.id] ? sh.id : sh.alt; if (typeof a === 'function') { a(t, sh); if (sh.over) sh.over(t, sh); return; } drawImg(Object.assign({}, sh, { img: a || sh.id }), t); return; }
  const p = clamp((t - sh.s) / (sh.e - sh.s)); const z = (sh.z || 1) * lerp(1.04, 1.12, p);
  drawImageCover(im, 0, 0, z, 0);
  if (sh.dark) { ctx.fillStyle = `rgba(0,0,0,${sh.dark})`; ctx.fillRect(0, 0, W, H); }
  if (sh.fx) fxLayer(sh.fx.filter(f => f !== 'shake'), t, sh.s, sh.e, sh.i * 7.3);
  if (sh.over) sh.over(t, sh);
}
