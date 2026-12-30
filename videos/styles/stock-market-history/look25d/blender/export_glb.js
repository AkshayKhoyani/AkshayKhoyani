const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = '/home/user/AkshayKhoyani/videos', OUT = process.argv[2], shots = process.argv[3].split(','), gl = process.argv[4] || '1';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); });
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const s of shots) {
    const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    pg.on('pageerror', e => console.log('ERR', s, e.message)); pg.on('console', m => { const t = m.text(); if (!t.includes('GL Driver') && !t.includes('GPU stall')) console.log('page', s, t.slice(0, 300)); });
    const t0 = Date.now();
    await pg.goto(`http://127.0.0.1:${port}/styles/stock-market-history/look25d/index.html?shot=${s}&gl=${gl}${process.env.Q||""}`);
    try { await pg.waitForFunction(() => window.READY === true, null, { timeout: 240000 }); } catch (e) { console.log('timeout', s); await pg.close(); continue; }
    const r = await pg.evaluate(() => window.exportGLB());
    fs.writeFileSync(`${OUT}/${s}.glb`, Buffer.from(r.glb, "base64")); delete r.glb; fs.writeFileSync(`${OUT}/${s}.json`, JSON.stringify(r)); console.log('ok', s, ((Date.now() - t0) / 1000).toFixed(0) + 's'); await pg.close();
  }
  await b.close(); srv.close();
})();
