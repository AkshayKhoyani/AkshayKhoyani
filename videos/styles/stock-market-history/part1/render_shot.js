// node anim.js <shot> <dur> <out.mp4|outdir> [t1,t2,...]  (env Q extra params)
const { chromium } = require('playwright'); const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/AkshayKhoyani/videos'; const [shot, dur, out, times] = process.argv.slice(2); const FPS = 30;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { const t = m.text(); if (!/GL Driver|GPU stall|GLTFExporter/.test(t)) console.log('page', t.slice(0, 200)); });
  await pg.goto(`http://127.0.0.1:${port}/styles/stock-market-history/look25d/index.html?shot=${shot}&gl=${process.env.GL || 0.5}&pro&anim&reel&dur=${dur}${process.env.Q || ''}`);
  await pg.waitForFunction(() => window.READY === true, null, { timeout: 240000 });
  const grab = async (t, fmt) => Buffer.from(await pg.evaluate(([t, f]) => { renderFrame(t); return document.getElementById('out').toDataURL(f, 0.92).split(',')[1]; }, [t, fmt]), 'base64');
  const t0 = Date.now();
  if (times) { fs.mkdirSync(out, { recursive: true }); for (const t of times.split(',').map(Number)) fs.writeFileSync(`${out}/${shot}_${t}.jpg`, await grab(t, 'image/jpeg')); }
  else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const N = Math.round(Number(dur) * FPS);
    for (let i = 0; i < N; i++) { const buf = await grab(i / FPS, 'image/jpeg'); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); if (i % 60 === 0) console.log(shot, i, '/', N, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  console.log('done', shot, ((Date.now() - t0) / 1000).toFixed(1) + 's'); await b.close(); srv.close();
})();
