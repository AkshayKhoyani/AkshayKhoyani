const { chromium } = require('playwright'); const fs = require('fs'); const { spawn } = require('child_process');
(async () => {
  const mode = process.argv[2];
  const b = await chromium.launch({ args: ['--disable-web-security'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => { const t = m.text(); if (/ERR|Error/.test(t)) console.log('PAGE', t); });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto((process.env.RN_URL || 'http://127.0.0.1:8765') + '/mg/index.html');
  await p.waitForFunction(() => window.READY || window.ERR, null, { timeout: 120000 });
  const err = await p.evaluate(() => window.ERR); if (err) { console.log(err); process.exit(1); }
  if (mode === 'cues') { fs.writeFileSync(process.argv[3], JSON.stringify(await p.evaluate(() => CUES))); }
  else if (mode === 'still') {
    const out = process.argv[3]; const ts = process.argv.slice(4).map(Number);
    for (const t of ts) { const d = await p.evaluate(t => frame(t, .9), t); fs.writeFileSync(`${out}/f_${t.toFixed(2)}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  } else if (mode === 'chunk') {
    const f0 = +process.argv[3], f1 = +process.argv[4], out = process.argv[5];
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = f0; f < f1; f++) {
      const d = await p.evaluate(t => frame(t, .92), f / 30);
      const buf = Buffer.from(d.split(',')[1], 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - f0) % 300 === 0) console.log(out, f, ((Date.now() - t0) / (f - f0 + 1)).toFixed(0) + 'ms/f');
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  await b.close();
})();
