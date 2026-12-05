// Grab company logos from their own websites with a real browser (handles inline SVG, JS sites, lazy images).
// Usage: node engine/private/logo_grab.js '<json list of {slug, url}>' <outDir>
// Writes <outDir>/<slug>.png (transparent background, 3x scale) for every site where a header logo is found.
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const list = JSON.parse(process.argv[2]);
  const outDir = process.argv[3];
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 900 }, deviceScaleFactor: 3, locale: 'en-IN',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  });
  for (const { slug, url } of list) {
    const page = await ctx.newPage();
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(3500);
      let idx = -1;
      for (let attempt = 0; attempt < 2; attempt++) {
        try { idx = await page.evaluate(() => {
        const bad = /(partner|client|award|footer|sprite|loader|whatsapp|facebook|twitter|linkedin|instagram|youtube|app-?store|play-?store|google-play|cookie|flag|search|menu|close|hamburger)/i;
        const sel = 'img, svg, picture';
        const all = [...document.querySelectorAll(sel)];
        const score = el => {
          const r = el.getBoundingClientRect();
          if (r.width < 50 || r.height < 16 || r.width > 520 || r.height > 220 || r.top > 260 || r.top < -5) return -1;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return -1;
          let s = 0, n = el, txt = '';
          for (let i = 0; n && i < 4; i++, n = n.parentElement) {
            txt += ' ' + (n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className || '') + ' ' + (n.id || '') + ' ' +
              (n.getAttribute && (n.getAttribute('alt') || '') + ' ' + (n.getAttribute('aria-label') || '') + ' ' + (n.getAttribute('src') || '') + ' ' + (n.getAttribute('title') || ''));
          }
          if (bad.test(txt) && !/logo/i.test(txt)) return -1;
          if (/logo|brand/i.test(txt)) s += 10;
          if (el.closest('header, [class*=header i], nav, [role=banner]')) s += 4;
          if (el.closest('a[href="/"], a[href$=".com/"], a[href$=".in/"], a[href*="/home"], a[href="./"]')) s += 3;
          if (r.left < 400) s += 2;
          s -= r.top / 100;
          return s;
        };
        let best = -1, bi = -1;
        all.forEach((el, i) => { const s = score(el); if (s > best) { best = s; bi = i; } });
        if (best < 8) return -1;
        all.forEach((el, i) => el.setAttribute('data-ej-i', i));
        return bi;
      }); break; } catch (e) { await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(3000); }
      }
      if (idx >= 0) {
        // hide everything around it so the shot has a transparent background
        const el = await page.$(`[data-ej-i="${idx}"]`);
        await page.evaluate(i => {
          const t = document.querySelector(`[data-ej-i="${i}"]`);
          for (let n = t; n && n !== document.documentElement; n = n.parentElement) n.style.setProperty('background', 'transparent', 'important');
          document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
        }, idx);
        await el.screenshot({ path: path.join(outDir, slug + '.png'), omitBackground: true });
        console.log('ok', slug);
      } else {
        // fallback: the site's own app icon (apple-touch-icon / svg icon), fetched through the page so bot walls let it through
        const href = await page.evaluate(() => {
          const l = document.querySelector('link[rel*="apple-touch-icon"]') || document.querySelector('link[rel*="icon"][href*=".svg"]') ||
            [...document.querySelectorAll('link[rel*="icon"]')].find(x => /(192|180|256|512)/.test(x.getAttribute('sizes') || x.href));
          return l ? l.href : null;
        }).catch(() => null);
        if (href) {
          const r = await page.request.get(href).catch(() => null);
          const ct = r ? (r.headers()['content-type'] || '') : '';
          if (r && r.ok() && /image/.test(ct)) {
            require('fs').writeFileSync(path.join(outDir, slug + '.icon' + (/svg/.test(ct) ? '.svg' : /png/.test(ct) ? '.png' : '.img')), await r.body());
            console.log('icon', slug);
          } else console.log('none', slug);
        } else console.log('none', slug);
      }
    } catch (e) {
      console.log('fail', slug, String(e).slice(0, 120));
    }
    await page.close();
  }
  await browser.close();
})();
