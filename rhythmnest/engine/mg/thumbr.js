const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
 p.on('pageerror', e => console.log('ERR', e.message));
 await p.goto((process.env.RN_URL || 'http://127.0.0.1:8765') + '/v/thumb.html'); await p.waitForFunction(() => window.READY);
 for (const k of process.argv.slice(2)) { const d = await p.evaluate(k => render(k), k); fs.writeFileSync(`${process.env.RN_OUT || 'final'}/thumb_${k}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(k); }
 await b.close(); })();
