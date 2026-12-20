// IPL 2027 auction — motion timeline. OFF/DUR/TOTAL/WORDS come from words.js
const IMGS = ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'B01', 'B02', 'B03', 'B04', 'J01', 'J02', 'J03', 'J04', 'J05', 'K01', 'K02', 'O01', 'O02', 'O03', 'O04', 'P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'U01', 'U02', 'X01', 'X02', 'X03', 'X04', 'X05', 'X06'];
const GOLD = '#ffcf4a', GOLD2 = '#ffe9a8', GOA = [73.95, 15.35];
const TM = {
  CSK: { n: 'चेन्नई', c: '#f9cd05', tc: '#1a1400' }, PBKS: { n: 'पंजाब', c: '#e0262f' }, MI: { n: 'मुंबई', c: '#0b5fd8' },
  DC: { n: 'दिल्ली', c: '#1d47b0', b: '#ef1b23' }, LSG: { n: 'लखनऊ', c: '#0aa6dc' }, RR: { n: 'राजस्थान', c: '#e91e8c' },
  KKR: { n: 'कोलकाता', c: '#5b2d9e' }, SRH: { n: 'हैदराबाद', c: '#f26a1b' },
};
const K = (...ks) => ks.map(([v, lo, la, z]) => [A(v), lo, la, z]);

// ---------- helpers ----------
const BLUR = {};
function blurred(n) {
  if (BLUR[n]) return BLUR[n]; const im = IMG[n]; const c = document.createElement('canvas'); c.width = 960; c.height = 540;
  const x = c.getContext('2d'); x.filter = 'blur(10px) brightness(.55)'; x.drawImage(im, -40, -24, 1040, 588); BLUR[n] = c; return c;
}
function imgBg(n, t, s, e, o = {}) {
  const p = clamp((t - s) / (e - s)); const z = lerp(1.05, 1.18, p);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z);
  if (o.sharp) { const im = IMG[n]; const k = Math.max(W / im.width, H / im.height); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); }
  else ctx.drawImage(blurred(n), -W / 2, -H / 2, W, H);
  ctx.restore();
  ctx.fillStyle = `rgba(0,0,0,${o.dark ?? .35})`; ctx.fillRect(0, 0, W, H);
  if (o.tint) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = o.tint; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
// premium stage background: deep gradient, sweeping spotlights, gold dust
function stageBg(t, tint = '#1b1160') {
  const g = ctx.createRadialGradient(W / 2, H * .42, 60, W / 2, H / 2, W * .75); g.addColorStop(0, tint); g.addColorStop(1, '#030210');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  beams(t);
  ctx.save(); ctx.strokeStyle = 'rgba(255,207,74,.05)'; ctx.lineWidth = 1; const o = (t * 18) % 90; ctx.beginPath();
  for (let x = -90 + o; x < W; x += 90) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = -90 + o; y < H; y += 90) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke(); ctx.restore();
  goldDust(t, .8);
}
function beams(t, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  for (let i = 0; i < 3; i++) {
    const ang = Math.sin(t * .35 + i * 2.1) * .35 + (i - 1) * .45; const x0 = W * (.2 + .3 * i);
    ctx.save(); ctx.translate(x0, -60); ctx.rotate(ang);
    const lg = ctx.createLinearGradient(0, 0, 0, H * 1.3); lg.addColorStop(0, 'rgba(255,215,120,.16)'); lg.addColorStop(1, 'rgba(255,215,120,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(260, H * 1.3); ctx.lineTo(-260, H * 1.3); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function goldDust(t, a = 1, n = 60) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const sp = .02 + rnd(i * 3.1) * .05; const y = H - ((t * sp * H * .25 + rnd(i) * H) % (H + 40)); const x = rnd(i * 7.7) * W + Math.sin(t * .7 + i) * 30;
    const s = 6 + rnd(i * 1.3) * 14; ctx.globalAlpha = a * (.25 + .6 * rnd(i * 2.2)) * (.6 + .4 * Math.sin(t * 2 + i));
    ctx.drawImage(SP_EMBER, x - s / 2, y - s / 2, s, s);
  }
  ctx.restore();
}
function bigNum(s, x, y, size, col = '#fff', a = 1, o = {}) { txt(s, x, y, size, col, { f: LF, w: 900, a, glow: o.glow, gb: o.gb, ls: o.ls ?? -2, al: o.al }); }
function fmtV(v) { if (v < 1) return { n: String(Math.round(v * 100)), u: 'लाख' }; return { n: String(Math.round(v * 100) / 100), u: 'करोड़' }; }
function pill(k, x, y, size, a = 1, o = {}) {
  const tm = TM[k]; if (!tm || a <= 0) return; const w = tw(tm.n, size) + size * 1.3, h = size * 1.6;
  ctx.save(); ctx.globalAlpha *= a * (o.out ? .35 : 1); ctx.translate(x, y); if (o.k) ctx.scale(o.k, o.k);
  ctx.fillStyle = tm.c; if (!o.out) { ctx.shadowColor = tm.c; ctx.shadowBlur = 24; } rrect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
  if (tm.b) { ctx.fillStyle = tm.b; ctx.fillRect(-w / 2 + h / 2, h / 2 - 7, w - h, 5); }
  txt(tm.n, 0, size * .05, size, tm.tc || '#fff', { sh: false });
  if (o.out) { ctx.globalAlpha = a; ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-w / 2 - 6, 4); ctx.lineTo(w / 2 + 6, -4); ctx.stroke(); }
  ctx.restore(); return w;
}
function liveBug(t, a = 1, label = 'LIVE • ऑक्शन') {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; const x = W - 70, y = 80; const w = tw(label, 36) + 90;
  ctx.fillStyle = 'rgba(10,6,30,.85)'; rrect(x - w, y - 30, w, 60, 30); ctx.fill(); ctx.strokeStyle = 'rgba(255,207,74,.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ff2d2d'; ctx.globalAlpha = a * (.55 + .45 * Math.sin(t * 6)); ctx.beginPath(); ctx.arc(x - w + 34, y, 11, 0, 7); ctx.fill(); ctx.globalAlpha = a;
  txt(label, x - w + 58, y + 2, 36, '#fff', { al: 'left', sh: false }); ctx.restore();
}
function goldLine(x, y, w, p, col = GOLD) { ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillRect(x - w / 2 * p, y, w * p, 6); ctx.restore(); }
function coverIn(im, x, y, w, h, z = 1, fx = .5, fy = .5) {
  if (!im) return; const s = Math.max(w / im.width, h / im.height) * z; const dw = im.width * s, dh = im.height * s;
  ctx.drawImage(im, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh);
}
function slamText(s, x, y, size, col, t, t0, o = {}) {
  const d = t - t0; if (d < 0) return; const k = d < .3 ? lerp(1.9, 1, eout(d / .3)) : 1 + Math.min(d - .3, 3) * .012; const sk = d < .3 ? (1 - d / .3) * 14 : 0;
  ctx.save(); ctx.translate(x + (rnd(Math.floor(t * 30)) - .5) * sk, y + (rnd(Math.floor(t * 30) + 1) - .5) * sk); ctx.scale(k, k);
  if (o.f === LF) bigNum(s, 0, 0, size, col, clamp(d / .12), { glow: o.glow || 'rgba(255,190,40,.8)', gb: 40 });
  else txt(s, 0, 0, size, col, { a: clamp(d / .12), glow: o.glow || 'rgba(255,190,40,.8)', gb: 40 });
  ctx.restore();
}
function flashAt(t, t0, a = .35) { const d = t - t0; if (d >= 0 && d < .2) { ctx.fillStyle = `rgba(255,240,200,${a * (1 - d / .2)})`; ctx.fillRect(0, 0, W, H); } }

// ---------- builders (times in VO seconds of current scene) ----------
function G_slam(o) {
  const t0 = A(o.at); cue(o.cue || 'slam', o.at, 1);
  const t1 = o.sub ? A(o.subAt ?? o.at + .6) : 0; if (o.sub) cue('hit', o.subAt ?? o.at + .6, .5);
  return (t, sh) => {
    if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: o.dark ?? .5, sharp: o.sharp, tint: o.tint }); else stageBg(t, o.stage);
    if (o.dust) goldDust(t, 1);
    if (o.pre) txt(o.pre, W / 2, (o.y || 450) - (o.preDy || ((o.size || 170) * .75 + 50)), o.preSize || 64, o.preCol || GOLD2, { a: fadeA(t, A(o.preAt ?? -1)) });
    const d = t - t0;
    if (d >= 0) {
      const k = d < .3 ? lerp(1.8, 1, eout(d / .3)) : 1 + Math.min(d - .3, 4) * .012; const sk = d < .3 ? (1 - d / .3) * 14 : 0;
      ctx.save(); ctx.translate(W / 2 + (rnd(Math.floor(t * 30)) - .5) * sk, (o.y || 450) + (rnd(Math.floor(t * 30) + 1) - .5) * sk); ctx.scale(k, k);
      txt(o.text, 0, 0, o.size || 170, o.col || GOLD, { glow: o.glow || 'rgba(255,170,30,.85)', gb: 45, ls: o.ls || 0, f: o.f, w: o.f === LF ? 900 : 800 }); ctx.restore();
      flashAt(t, t0);
    }
    if (o.sub && t >= t1) { const a = clamp((t - t1) / .4); txt(o.sub, W / 2, (o.y || 450) + (o.subDy || 150), o.subSize || 60, o.subCol || '#fff', { a }); }
    if (o.over) o.over(t, sh);
  };
}
function G_title() {
  cue('rise', -.6, .8); cue('slam', .2, 1); cue('hit', 1.4, .6);
  return (t, sh) => {
    imgBg('A06', t, sh.s, sh.e, { dark: .55, sharp: true }); goldDust(t, 1.2, 90);
    const t0 = A(.2), d = t - t0;
    slamText('₹28 करोड़', W / 2, 400, 230, GOLD, t, t0, { glow: 'rgba(255,170,30,.95)' });
    goldLine(W / 2, 545, 900, eout(prog(t, t0 + .4, t0 + 1.1)));
    const a2 = clamp((d - 1.2) / .4); const k2 = lerp(1.3, 1, eout(clamp((d - 1.2) / .4)));
    ctx.save(); ctx.translate(W / 2, 640); ctx.scale(k2, k2); txt('आईपीएल 2027 ऑक्शन', 0, 0, 96, '#fff', { a: a2, glow: 'rgba(80,120,255,.8)' }); ctx.restore();
    txt('रिकॉर्ड • ट्विस्ट • सपने', W / 2, 760, 52, GOLD2, { a: clamp((d - 2.2) / .5), ls: 4 });
    if (d > 6.6) { ctx.fillStyle = `rgba(0,0,0,${clamp((d - 6.6) / 1.0)})`; ctx.fillRect(0, 0, W, H); }
  };
}
// Live bidding ticker. data: {prices:[[v,val,team]], teams:[[v,key,'in'|'out']], sold:[v,team], max, marks:[[val,label]], title}
function WAR(o) {
  o.P = o.prices.map(([v, val, tm]) => ({ t: A(v), val, tm })); o.T = (o.teams || []).map(([v, k, s]) => ({ t: A(v), k, s }));
  o.S = o.sold ? A(o.sold[0]) : 1e9;
  o.prices.forEach(([v]) => { cue('tick', v, .9); cue('cash', v + .02, .55); }); (o.teams || []).forEach(([v, k, s]) => cue(s === 'in' ? 'blip' : 'click', v, .6));
  if (o.sold) { cue('gavel', o.sold[0], 1); cue('boom', o.sold[0] + .05, .8); }
  return o;
}
function G_war(o, bg, extra) {
  return (t, sh) => {
    imgBg(bg, t, sh.s, sh.e, { dark: .3 });
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(25,10,70,.35)'); g.addColorStop(1, 'rgba(5,2,20,.7)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    beams(t, .8); goldDust(t, .7, 50);
    ctx.save(); ctx.fillStyle = 'rgba(8,4,28,.55)'; ctx.strokeStyle = 'rgba(255,207,74,.55)'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(255,190,60,.35)'; ctx.shadowBlur = 30; rrect(860 - 520, 190, 1040, 420, 30); ctx.fill(); ctx.stroke(); ctx.restore(); liveBug(t, clamp((t - sh.s) / .4));
    if (o.title) chip(o.title, 70, 80, 40, clamp((t - sh.s) / .4), GOLD);
    let idx = -1; for (let i = 0; i < o.P.length; i++) if (t >= o.P[i].t) idx = i;
    const cx = 860;
    if (idx < 0) { txt('बोली शुरू...', cx, 420, 90, GOLD2, { a: .6 + .4 * Math.sin(t * 5) }); }
    else {
      const cur = o.P[idx], prev = idx > 0 ? o.P[idx - 1].val : cur.val, d = t - cur.t;
      const disp = d < .45 ? lerp(prev, cur.val, eout(d / .45)) : cur.val; const f = d < .45 ? (disp < 1 ? fmtV(disp) : { n: String(Math.floor(disp)), u: 'करोड़' }) : fmtV(cur.val);
      const k = 1 + .16 * (1 - eout(clamp(d / .35)));
      ctx.save(); ctx.translate(cx, 390); ctx.scale(k, k);
      const nw = tw(f.n, 250, { f: LF, w: 900 }); const rw = tw('₹', 150);
      txt('₹', -nw / 2 - 20, 10, 150, GOLD, { al: 'right', glow: 'rgba(255,170,30,.8)' });
      bigNum(f.n, 0, 0, 250, '#fff', 1, { glow: 'rgba(255,200,80,.9)', gb: 40 }); ctx.restore();
      txt(f.u, cx, 545, 78, GOLD, { glow: 'rgba(255,170,30,.6)' });
      if (d < .25) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - d / .25; ctx.drawImage(SP_GLOW, cx - 420, 160, 840, 460); ctx.restore(); }
      if (cur.tm) { const a = clamp(d / .25); txt('बोली:', cx - 40, 645, 46, 'rgba(255,255,255,.8)', { al: 'right', a }); pill(cur.tm, cx + 110, 645, 46, a, { k: lerp(1.3, 1, eout(clamp(d / .3))) }); }
      // history column
      const hx = 1600; txt('बोलियाँ', hx, 210, 38, GOLD2, { a: .9 });
      for (let j = 0; j < 6 && idx - j >= 0; j++) {
        const p = o.P[idx - j], ff = fmtV(p.val), y = 280 + j * 78, a = (1 - j * .15) * clamp((t - p.t) / .3);
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = j === 0 ? 'rgba(255,207,74,.18)' : 'rgba(255,255,255,.06)'; rrect(hx - 170, y - 32, 340, 64, 12); ctx.fill();
        if (p.tm) { ctx.fillStyle = TM[p.tm].c; ctx.fillRect(hx - 170, y - 32, 10, 64); }
        txt('₹' + ff.n + ' ' + ff.u, hx, y + 2, 40, j === 0 ? GOLD : '#fff', { sh: false }); ctx.restore();
      }
      // meter
      if (o.max) {
        const mx0 = 300, mw = 1120, my = 852; const fr = clamp(disp / o.max);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; rrect(mx0, my - 9, mw, 18, 9); ctx.fill();
        const mg = ctx.createLinearGradient(mx0, 0, mx0 + mw, 0); mg.addColorStop(0, '#ffb300'); mg.addColorStop(1, '#ff3b30');
        ctx.save(); ctx.fillStyle = mg; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 20; rrect(mx0, my - 9, mw * fr, 18, 9); ctx.fill(); ctx.restore();
        for (const [mv, lab] of (o.marks || [])) { const x = mx0 + mw * mv / o.max, hit = disp >= mv; ctx.fillStyle = hit ? GOLD : 'rgba(255,255,255,.6)'; ctx.fillRect(x - 2, my - 26, 4, 52); txt(lab, x, my - 42, 30, hit ? GOLD : 'rgba(255,255,255,.75)', { sh: false }); }
      }
    }
    // teams row
    const seen = []; for (const e of o.T) { if (t < e.t) continue; let s = seen.find(q => q.k === e.k); if (!s) { s = { k: e.k, t: e.t }; seen.push(s); } s.out = e.s === 'out' ? e.t : 0; }
    if (seen.length) { const ws = seen.map(s => tw(TM[s.k].n, 40) + 52 + 30); let x = cx - ws.reduce((a, b) => a + b, 0) / 2; seen.forEach((s, i) => { const a = clamp((t - s.t) / .3); pill(s.k, x + ws[i] / 2, 728, 40, a, { out: !!s.out, k: lerp(1.4, 1, eout(clamp((t - s.t) / .3))) }); x += ws[i]; }); }
    if (t >= o.S) { stamp(o.soldText || 'SOLD!', cx, 400, t, o.S, 150, '#2ee59d', -.1); flashAt(t, o.S, .5); }
    if (extra) extra(t, sh);
  };
}
// player card
function G_card(o) {
  const tn = A(o.nameAt); cue('whoosh', o.nameAt - .3, .6); o.rows.forEach(r => cue('blip', r[0], .5));
  return (t, sh) => {
    stageBg(t, o.tint || '#1b1160');
    const ca = eback(clamp((t - sh.s) / .6)); const cx0 = 170, cy0 = 150, cw = 600, ch = 680;
    ctx.save(); ctx.translate(cx0 + cw / 2 + (1 - ca) * -500, cy0 + ch / 2); ctx.rotate((1 - ca) * -.15 + Math.sin(t * .8) * .006);
    ctx.shadowColor = 'rgba(255,190,60,.5)'; ctx.shadowBlur = 50; ctx.fillStyle = '#0c0820'; rrect(-cw / 2, -ch / 2, cw, ch, 26); ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); rrect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, ch - 20, 20); ctx.clip();
    coverIn(IMG[o.img], -cw / 2 + 10, -ch / 2 + 10, cw - 20, ch - 20, lerp(1.05, 1.15, clamp((t - sh.s) / (sh.e - sh.s))), o.fx ?? .5, o.fy ?? .4);
    const gg = ctx.createLinearGradient(0, ch / 2 - 260, 0, ch / 2); gg.addColorStop(0, 'rgba(8,4,24,0)'); gg.addColorStop(1, 'rgba(8,4,24,.95)'); ctx.fillStyle = gg; ctx.fillRect(-cw / 2, ch / 2 - 260, cw, 260);
    // shine sweep
    const sp = ((t - sh.s) * .4) % 1.6 - .3; ctx.globalCompositeOperation = 'lighter'; const sg = ctx.createLinearGradient(-cw / 2 + sp * cw * 1.5 - 120, 0, -cw / 2 + sp * cw * 1.5 + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,240,200,.18)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; rrect(-cw / 2, -ch / 2, cw, ch, 26); ctx.stroke(); ctx.shadowBlur = 0;
    if (o.tag) txt(o.tag, 0, ch / 2 - 60, 46, GOLD, { glow: 'rgba(0,0,0,.9)' });
    if (o.team) pill(o.team, 0, -ch / 2 + 50, 36, 1);
    ctx.restore();
    // name typewriter
    const d = t - tn; if (d > 0) {
      const nw = tw(o.name, 104); const p = eout(clamp(d / .6));
      ctx.save(); ctx.beginPath(); ctx.rect(880, 200, nw * p + 20, 200); ctx.clip(); txt(o.name, 880, 300, 104, '#fff', { al: 'left', glow: 'rgba(255,190,60,.6)' }); ctx.restore();
      ctx.fillStyle = GOLD; ctx.fillRect(880, 372, (nw) * eout(clamp((d - .3) / .5)), 6);
    }
    o.rows.forEach(([v, s, col], i) => {
      const tr = A(v), a = clamp((t - tr) / .35); if (a <= 0) return; const y = 460 + i * 92, x = 880 + (1 - eout(a)) * 60;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col || GOLD; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 18, y); ctx.lineTo(x, y + 14); ctx.fill(); ctx.restore();
      txt(s, x + 40, y + 2, 54, col === 'red' ? '#ff6a5a' : '#fff', { al: 'left', a });
    });
    if (o.over) o.over(t, sh);
  };
}
// split bar: total -> parts
function G_split(o) {
  const tt = A(o.totAt); cue('swoosh', o.totAt, .6); o.parts.forEach(p => cue('hit', p[3], .7));
  return (t, sh) => {
    if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: .6 }); else stageBg(t, o.stage || '#1b1160');
    txt(o.title, W / 2, 190, 70, '#fff', { a: fadeA(t, sh.s + .1), glow: 'rgba(255,190,60,.4)' });
    const x0 = 260, bw = 1400, y = 430, bh = 130; const p = eout(prog(t, tt, tt + .7));
    txt(o.totLabel, W / 2, y - 90, 64, GOLD, { a: p });
    ctx.fillStyle = 'rgba(255,255,255,.08)'; rrect(x0, y, bw, bh, 20); ctx.fill();
    const parts = o.parts.filter(q => t >= A(q[3]));
    if (!parts.length) { ctx.save(); ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 30; rrect(x0, y, bw * p, bh, 20); ctx.fill(); ctx.restore(); if (p > .5) bigNum(o.totText, x0 + bw * p / 2, y + bh / 2 + 4, 84, '#1a1000', clamp(p * 2 - 1)); }
    let x = x0;
    o.parts.forEach(([val, lab, col, v], i) => {
      const ts = A(v); const w = bw * val / o.total; const a = clamp((t - ts) / .4);
      if (a > 0) {
        const gap = i ? 14 * eout(a) : 0;
        ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 30 * a; rrect(x + gap, y, w - gap, bh, 20); ctx.fill(); ctx.restore();
        bigNum(o.fmt ? o.fmt(val) : '₹' + val + ' करोड़', x + gap + (w - gap) / 2, y + bh / 2 + 4, w > 400 ? 72 : 56, '#fff', a, { glow: 'rgba(0,0,0,.6)' });
        txt(lab, x + gap + (w - gap) / 2, y + bh + 80, 54, col, { a, glow: 'rgba(0,0,0,.9)' });
      } else if (parts.length) { ctx.fillStyle = 'rgba(255,207,74,.25)'; rrect(x, y, w, bh, 20); ctx.fill(); txt('?', x + w / 2, y + bh / 2, 90, GOLD, { a: .5 + .5 * Math.sin(t * 6) }); }
      x += w;
    });
    if (o.note) txt(o.note, W / 2, 790, 38, 'rgba(255,255,255,.7)', { a: fadeA(t, A(o.noteAt ?? o.totAt)) });
  };
}
// horizontal record bars
function G_record(o) {
  o.rows.forEach(r => cue(r[5] ? 'slam' : 'swoosh', r[3], r[5] ? 1 : .55));
  return (t, sh) => {
    stageBg(t, o.stage || '#16103f');
    txt(o.title, W / 2, 150, 68, GOLD, { a: fadeA(t, sh.s + .1), glow: 'rgba(255,170,30,.6)' });
    const n = o.rows.length, sp = Math.min(130, 560 / n);
    o.rows.forEach(([name, sub, val, v, col, hi, stx], i) => {
      const ts = A(v), a = clamp((t - ts) / .3); if (a <= 0) return; const y = 290 + i * sp; const bx = 760, bwm = 900;
      const g = eout(clamp((t - ts) / .9)); const w = bwm * val / o.max * g;
      txt(name, 720, y - 12, 50, hi ? GOLD : '#fff', { al: 'right', a }); txt(sub, 720, y + 34, 30, 'rgba(255,255,255,.65)', { al: 'right', a });
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hi ? GOLD : (col || '#5b7cff'); if (hi) { ctx.shadowColor = GOLD; ctx.shadowBlur = 40 + 15 * Math.sin(t * 6); } rrect(bx, y - 34, Math.max(w, 6), 68, 12); ctx.fill(); ctx.restore();
      bigNum('₹' + (Math.round(val * g * 100) / 100), bx + w + 20, y, 54, hi ? GOLD : '#fff', a, { al: 'left' });
      if (hi && t - ts > .9) stamp(stx || 'नया रिकॉर्ड', bx + w - 150, y + 62, t, ts + .9, 34, '#2ee59d', -.05);
    });
  };
}
// from -> to with multiplier slam
function G_multi(o) {
  cue('rise', o.at - 1.0, .6); cue('slam', o.at, 1);
  return (t, sh) => {
    imgBg(o.bg, t, sh.s, sh.e, { dark: .62 }); goldDust(t, .8);
    const a0 = clamp((t - sh.s) / .4), t0 = A(o.at);
    txt(o.fromLabel, 480, 250, 46, 'rgba(255,255,255,.75)', { a: a0 }); bigNum(o.fromText, 480, 350, 110, '#fff', a0);
    const ap = eout(clamp((t - sh.s - .3) / .6)); ctx.save(); ctx.globalAlpha = a0; ctx.strokeStyle = GOLD; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(760, 350); ctx.lineTo(760 + 360 * ap, 350); ctx.stroke(); if (ap > .9) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(1140, 350); ctx.lineTo(1100, 320); ctx.lineTo(1100, 380); ctx.fill(); } ctx.restore();
    txt(o.toLabel, 1440, 250, 46, GOLD2, { a: a0 }); bigNum(o.toText, 1440, 350, 110, GOLD, a0, { glow: 'rgba(255,170,30,.7)' });
    slamText(o.mult, W / 2, 610, 260, '#fff', t, t0, { f: LF, glow: 'rgba(255,80,40,.9)' });
    if (o.multSub) txt(o.multSub, W / 2, 770, 56, GOLD2, { a: clamp((t - t0 - .4) / .4) });
    flashAt(t, t0);
  };
}
// BCCI rule document
function G_rule(o) {
  o.lines.forEach(l => cue('tick', l[0], .5)); cue('slam', o.bigAt, 1);
  return (t, sh) => {
    imgBg('B03', t, sh.s, sh.e, { dark: .6 });
    const a = eback(clamp((t - sh.s) / .5)); const x = W / 2, y = 470, w = 1180, h = 620;
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
    ctx.fillStyle = 'rgba(250,246,235,.96)'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 50; rrect(-w / 2, -h / 2, w, h, 18); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#1b2a6b'; rrect(-w / 2, -h / 2, w, 110, [18, 18, 0, 0]); ctx.fill();
    txt(o.head, 0, -h / 2 + 58, 56, '#fff', { sh: false });
    o.lines.forEach(([v, s], i) => { const tl = A(v), p = clamp((t - tl) / .6); if (p <= 0) return; const tws = tw(s, 52); ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 70, -h / 2 + 150 + i * 90, (tws + 20) * p, 90); ctx.clip(); txt(s, -w / 2 + 80, -h / 2 + 195 + i * 90, 52, '#1a1a2a', { al: 'left', sh: false }); ctx.restore(); });
    ctx.restore();
    stamp(o.big, x + 230, y + 200, t, A(o.bigAt), 110, '#e0262f', -.08);
  };
}
// three deal cards
function G_three(o) {
  o.cols.forEach(c => { cue('whoosh', c.at - .2, .6); cue('cash', c.priceAt, .9); cue('hit', c.priceAt, .6); });
  return (t, sh) => {
    stageBg(t, '#120c38');
    if (o.title) txt(o.title, W / 2, 110, 56, GOLD2, { a: fadeA(t, sh.s + .1) });
    o.cols.forEach((c, i) => {
      const ts = A(c.at), a = clamp((t - ts) / .45); if (a <= 0) return; const cx = 380 + i * 580, cw = 500, ch = 640, y0 = 160;
      const act = (i === o.cols.length - 1 || t < A(o.cols[i + 1].at)) ? 1 : 0; const k = lerp(.8, 1, eback(a)) * (act ? 1.02 : .97);
      ctx.save(); ctx.globalAlpha = a * (act ? 1 : .8); ctx.translate(cx, y0 + ch / 2); ctx.scale(k, k);
      ctx.fillStyle = '#0d0924'; ctx.shadowColor = act ? TM[c.team].c : 'rgba(0,0,0,.6)'; ctx.shadowBlur = act ? 50 : 20; rrect(-cw / 2, -ch / 2, cw, ch, 22); ctx.fill(); ctx.shadowBlur = 0;
      ctx.save(); rrect(-cw / 2 + 8, -ch / 2 + 8, cw - 16, 360, [16, 16, 0, 0]); ctx.clip(); coverIn(IMG[c.img], -cw / 2 + 8, -ch / 2 + 8, cw - 16, 360, lerp(1.05, 1.15, clamp((t - ts) / 8)), .5, c.fy ?? .35); ctx.restore();
      ctx.strokeStyle = TM[c.team].c; ctx.lineWidth = 5; rrect(-cw / 2, -ch / 2, cw, ch, 22); ctx.stroke();
      pill(c.team, 0, -ch / 2 + 370, 34, 1);
      txt(c.name, 0, -ch / 2 + 445, c.name.length > 14 ? 44 : 52, '#fff');
      txt(c.sub, 0, -ch / 2 + 505, 32, 'rgba(255,255,255,.75)');
      const pa = clamp((t - A(c.priceAt)) / .3); if (pa > 0) { const kk = lerp(1.6, 1, eout(pa)); ctx.save(); ctx.translate(0, -ch / 2 + 580); ctx.scale(kk, kk); txt(c.price, 0, 0, 62, GOLD, { a: pa, glow: 'rgba(255,170,30,.8)' }); ctx.restore(); }
      ctx.restore();
    });
  };
}
// unsold names
function G_unsold(o) {
  cue('hit', o.titleAt, .7); o.rows.forEach(r => { cue('blip', r[2], .5); cue('slam', r[2] + .45, .55); });
  return (t, sh) => {
    imgBg('U01', t, sh.s, sh.e, { dark: .55, sharp: true });
    ctx.fillStyle = 'rgba(5,3,15,.55)'; ctx.fillRect(0, 0, W, H);
    slamText('बिना बिके', W / 2, 150, 92, '#ff5b4a', t, A(o.titleAt), { glow: 'rgba(255,40,40,.7)' });
    o.rows.forEach(([name, ctry, v], i) => {
      const ts = A(v), a = clamp((t - ts) / .35); if (a <= 0) return; const y = 290 + i * 108, x = 260 + (1 - eout(a)) * -80;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,255,255,.07)'; rrect(220, y - 44, 1480, 88, 14); ctx.fill(); ctx.restore();
      txt(name, x, y, 54, '#fff', { al: 'left', a }); txt(ctry, x + tw(name, 54) + 30, y + 4, 38, 'rgba(255,255,255,.6)', { al: 'left', a });
      stamp('UNSOLD', 1480, y, t, ts + .45, 46, '#ff3b30', -.07);
    });
  };
}
function G_splitScreen(o) {
  cue('whoosh', o.at - .2, .6);
  return (t, sh) => {
    const p = eio(clamp((t - sh.s) / .6)); const ta = A(o.aAt), tb = A(o.bAt);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W / 2 * p + 1, H); ctx.clip(); coverIn(IMG[o.a], 0, 0, W / 2, H, lerp(1.1, 1.2, clamp((t - sh.s) / 6))); goldDust(t, 1.2); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(W - W / 2 * p, 0, W / 2, H); ctx.clip(); coverIn(IMG[o.b], W / 2, 0, W / 2, H, lerp(1.2, 1.1, clamp((t - sh.s) / 6))); ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.fillRect(W / 2, 0, W / 2, H); ctx.restore();
    ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; ctx.fillRect(W / 2 - 3, 0, 6, H * p); ctx.shadowBlur = 0;
    slamText(o.aText, W / 4, 420, 80, GOLD, t, ta); slamText(o.bText, W * .75, 420, 80, '#cfe0ff', t, tb, { glow: 'rgba(80,120,255,.7)' });
  };
}
function G_stats(o) {
  o.items.forEach(it => cue('hit', it.at, .8));
  return (t, sh) => {
    if (o.bg) imgBg(o.bg, t, sh.s, sh.e, { dark: .6 }); else stageBg(t, o.stage || '#1b1160');
    if (o.title) txt(o.title, W / 2, 190, 66, GOLD2, { a: fadeA(t, A(o.titleAt ?? -1)) });
    const n = o.items.length; o.items.forEach((it, i) => {
      const ts = A(it.at), a = clamp((t - ts) / .3); if (a <= 0) return; const x = W / 2 + (i - (n - 1) / 2) * (n > 2 ? 560 : 640), y = 470;
      const g = eout(clamp((t - ts) / .9)); const v = it.val * g; const s = (it.pre || '') + (it.dec ? (Math.round(v * 100) / 100) : Math.round(v));
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(10,6,30,.6)'; ctx.strokeStyle = 'rgba(255,207,74,.55)'; ctx.lineWidth = 3; rrect(x - 240, y - 170, 480, 360, 26); ctx.fill(); ctx.stroke(); ctx.restore();
      bigNum(s, x, y - 30, it.size || 170, it.col || GOLD, a, { glow: 'rgba(255,170,30,.7)' });
      txt(it.lab, x, y + 115, 54, '#fff', { a });
    });
  };
}
function G_purse(o) {
  cue('swoosh', o.aAt, .6); cue('hit', o.bAt, .7);
  return (t, sh) => {
    stageBg(t, '#16103f'); txt('बटुए में बचा पैसा', W / 2, 200, 66, GOLD2, { a: fadeA(t, sh.s + .1) });
    const rows = [['CSK', 'सबसे ज़्यादा', 1, o.aAt], ['MI', '₹15 लाख', .012, o.bAt]];
    rows.forEach(([k, lab, f, v], i) => {
      const ts = A(v), a = clamp((t - ts) / .3); if (a <= 0) return; const y = 400 + i * 200; const w = 1000 * f * eout(clamp((t - ts) / 1));
      pill(k, 380, y, 46, a);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,255,255,.08)'; rrect(560, y - 45, 1000, 90, 14); ctx.fill(); ctx.fillStyle = TM[k].c; ctx.shadowColor = TM[k].c; ctx.shadowBlur = 25; rrect(560, y - 45, Math.max(w, 10), 90, 14); ctx.fill(); ctx.restore();
      txt(lab, i ? 620 : 1060, y + 2, 54, i ? '#ff6a5a' : TM[k].tc || '#fff', { a, al: i ? 'left' : 'center', sh: !!i });
    });
  };
}
function G_poll(o) {
  cue('blip', 1.4, .6); cue('hit', 4.4, .6); cue('hit', 6.7, .6); cue('swoosh', 10.4, .6); cue('click', 13.8, .8);
  return (t, sh) => {
    stageBg(t, '#1a0f4a');
    const q2 = A(10.4); const qa = fadeA(t, A(1.3), q2); const qb = fadeA(t, q2);
    txt('₹28 करोड़ एक खिलाड़ी पर...', W / 2, 200, 76, '#fff', { a: qa });
    txt('इस ऑक्शन का मास्टरस्ट्रोक किसका?', W / 2, 200, 76, GOLD, { a: qb, glow: 'rgba(255,170,30,.6)' });
    [['A', 'सही दाँव', '#2ee59d', 4.4], ['B', 'पैसों का पागलपन', '#ff5b4a', 6.7]].forEach(([L, s, col, v], i) => {
      const a = clamp((t - A(v)) / .4) * (1 - qb); if (a <= 0) return; const x = W / 2 + (i ? 380 : -380), y = 480, k = lerp(.7, 1, eback(clamp((t - A(v)) / .4))) * (1 + .02 * Math.sin(t * 4 + i));
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = 'rgba(10,6,30,.75)'; ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.shadowColor = col; ctx.shadowBlur = 30; rrect(-320, -150, 640, 300, 30); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -60, 50, 0, 7); ctx.fill(); txt(L, 0, -56, 64, '#000', { f: LF, w: 900, sh: false }); txt(s, 0, 70, 64, '#fff'); ctx.restore();
    });
    if (qb > 0) { const teams = Object.keys(TM); teams.forEach((k, i) => { const a = clamp((t - q2 - .15 * i) / .3); pill(k, W / 2 + ((i % 4) - 1.5) * 380, 420 + Math.floor(i / 4) * 140, 52, a, { k: lerp(1.4, 1, eout(a)) }); }); }
    const ca = fadeA(t, A(13.7)); if (ca > 0) { const k = eback(clamp((t - A(13.7)) / .4)); ctx.save(); ctx.globalAlpha = ca; ctx.translate(W / 2, 760); ctx.scale(k, k); ctx.fillStyle = '#fff'; rrect(-300, -55, 600, 110, 55); ctx.fill(); txt('कमेंट में लिखिए', 0, 4, 58, '#111', { sh: false }); ctx.restore(); }
  };
}
function G_subscribe() {
  const tc = A(2.9), tb = A(5.0); cue('click', 3.1, 1); cue('blip', 5.0, .8);
  return (t, sh) => {
    drawImg({ img: 'X05', s: sh.s, e: sh.e, i: 0, fx: ['leak', 'dust'], mv: 0 }, t);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H); goldDust(t, 1);
    const a = fadeA(t, A(.6), A(8.4)); if (a > 0) {
      ctx.save(); ctx.globalAlpha = a; const k = eback(clamp((t - A(.6)) / .5)); const x = W / 2, y = 560; ctx.translate(x, y); ctx.scale(k, k);
      const clicked = t > tc + .2; const press = t > tc && t < tc + .2 ? .92 : 1; ctx.scale(press, press);
      ctx.fillStyle = clicked ? '#3a3a3a' : '#e62117'; rrect(-300, -70, 600, 140, 70); ctx.fill();
      txt(clicked ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 4, 58, '#fff', { f: LF, w: 800, sh: false });
      const ba = clamp((t - tc - .4) / .3); ctx.globalAlpha = a * ba; ctx.fillStyle = '#fff';
      ctx.save(); ctx.translate(390, 0); ctx.rotate(Math.sin(t * 18) * .25 * clamp(1 - (t - tb) / 1.2)); ctx.beginPath(); ctx.arc(0, -8, 30, Math.PI, 0); ctx.lineTo(36, 28); ctx.lineTo(-36, 28); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 36, 9, 0, 7); ctx.fill(); ctx.restore();
      ctx.restore();
      const cp = eio(prog(t, A(1.0), tc)); const mx = lerp(W * .75, W / 2 + 120, cp), my = lerp(H * .85, 590, cp);
      if (t < tc + 1.2) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my + 44); ctx.lineTo(mx + 12, my + 33); ctx.lineTo(mx + 30, my + 36); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    }
    txt('मिलते हैं अगली कहानी में', W / 2, 330, 64, '#fff', { a: fadeA(t, A(7.0)), glow: 'rgba(255,190,60,.7)' });
  };
}
// overlay helpers for image shots
const OV = (...fs) => (t, sh) => fs.forEach(f => f.draw ? f.draw(t) : f(t, sh));
const CH = (s, v0, v1, col = GOLD) => t => chip(s, 70, 160, 44, fadeA(t, A(v0), v1 === undefined ? undefined : A(v1)), col);
const ST = (s, v0, x = W / 2, y = 420, size = 120, col = '#ff3b30') => { cue('slam', v0, .9); return t => stamp(s, x, y, t, A(v0), size, col); };

function buildTimeline() {
// ================= S01 hook =================
SO = OFF.S01 + .4; const war1 = WAR({ max: 30, prices: [[15.65, 2], [18.15, 5], [19.43, 10], [20.62, 15], [21.61, 20]], title: 'मंच पर एक नाम...' });
scene(OFF.S01, DUR.S01, () => [
  { v: -.4, k: 'map', cam: K([-.4, 80, 21, 52], [2.8, 76, 18, 90], [6.0, 74.3, 15.6, 260]), layers: [
      HL('India', .4, C.saffron), LBL('गोवा', GOA, 3.4, { size: 64, dy: -90, box: true, col: GOLD }),
      TITLE('16 दिसंबर 2026', .6, { y: 150, size: 64, box: true, col: GOLD }) ] },
  { v: 6.0, k: 'img', img: 'A02', fx: ['dust', 'leak'], mv: 0, tr: 'zoom', over: OV(TITLE('10 टीमें • 10 टेबलें', 6.65, { y: 160, size: 70, glow: 'rgba(255,190,60,.8)' }), TITLE('हर टेबल पर करोड़ों का बजट', 8.6, { y: 260, size: 52, col: GOLD2, cue: false })) },
  { v: 11.6, k: 'img', img: 'A04', fx: ['dust', 'flicker'], mv: 5, tr: 'whip', over: OV(TITLE('?', 12.2, { y: 420, size: 260, glow: 'rgba(255,190,60,.9)' })) },
  { v: 13.8, k: 'gfx', tr: 'flash', fn: G_war(war1, 'A02') },
  { v: 23.4, k: 'img', img: 'A02', fx: ['dust'], mv: 1, z: 1.2, tr: 'fade', dark: .35, over: OV(TITLE('सन्नाटा...', 23.5, { y: 200, size: 80, col: '#ddd', cue: false })) },
  { v: 24.7, k: 'img', img: 'A03', fx: ['dust', 'shake'], mv: 0, tr: 'flash' },
  { v: 26.9, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'A05', sharp: true, dark: .45, text: '₹28 करोड़', size: 230, at: 27.13, sub: 'आईपीएल इतिहास का सबसे महँगा खिलाड़ी', subAt: 29.4, dust: true }) },
  { v: 33.4, k: 'img', img: 'P04', fx: ['dust'], mv: 0, tr: 'whip', dark: .2, over: OV(TITLE('पिछले सीज़न में सिर्फ़...', 34.6, { y: 170, size: 64, col: GOLD2 }), ST('8 गेंदें', 37.92, W / 2, 470, 150)) },
]);
cue('gavel', 24.89, 1); cue('boom', 24.95, .7);
// ================= S02 title =================
scene(OFF.S02, DUR.S02, () => [{ v: -.4, k: 'gfx', fn: G_title(), tr: 'flash' }]);
// ================= S03 Pathirana =================
scene(OFF.S03, DUR.S03, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_card({ img: 'P07', name: 'मथीशा पथिराना', nameAt: .97, tag: 'तेज़ गेंदबाज़', rows: [[3.48, 'श्रीलंका • तेज़ गेंदबाज़'], [6.3, 'उम्र: 23 साल'], [8.9, '24 का होने में सिर्फ़ 2 दिन बाकी']] }) },
  { v: 11.3, k: 'img', img: 'P02', fx: ['dust', 'leak'], mv: 2, tr: 'whip', over: OV(CH('पहचान', 12.4, 16.4)) },
  { v: 16.6, k: 'img', img: 'P01', fx: ['dust', 'glowpulse'], mv: 4, tr: 'zoom', over: OV(TITLE('स्लिंगिंग एक्शन', 16.87, { y: 160, size: 84, glow: 'rgba(255,190,60,.9)' }), TITLE('लसिथ मलिंगा जैसा', 21.68, { y: 820 - 560, size: 56, col: GOLD2 })) },
  { v: 24.3, k: 'img', img: 'P06', fx: ['dust', 'flashes'], mv: 1, tr: 'flash', over: OV(TITLE('2022', 25.3, { y: 160, size: 110, glow: 'rgba(255,200,0,.9)', f: LF }), t => pill('CSK', W / 2, 280, 50, fadeA(t, A(26.4))), TITLE('रिप्लेसमेंट खिलाड़ी', 28.6, { y: 380, size: 60, col: '#fff' })) },
  { v: 31.2, k: 'gfx', tr: 'zoom', fn: G_stats({ bg: 'P03', title: '2023 सीज़न', titleAt: 32.8, items: [{ val: 12, lab: 'मैच', at: 35.45 }, { val: 19, lab: 'विकेट', at: 36.75, col: '#2ee59d' }] }) },
  { v: 40.0, k: 'img', img: 'P03', fx: ['dust', 'flashes'], mv: 5, tr: 'flash', over: OV(TITLE('डेथ ओवर्स का हथियार', 41.0, { y: 170, size: 80, glow: 'rgba(255,80,40,.9)' })) },
  { v: 45.4, k: 'gfx', tr: 'whip', fn: G_slam({ bg: 'O03', text: '₹18 करोड़', size: 200, at: 50.57, pre: 'पिछला ऑक्शन', preAt: 45.8, over: (t) => pill('KKR', W / 2, 640, 54, fadeA(t, A(48.17))) }) },
  { v: 52.8, k: 'img', img: 'P04', fx: ['dust', 'shake'], mv: 0, tr: 'flash', dark: .15, over: OV(TITLE('हैमस्ट्रिंग की चोट', 55.79, { y: 160, size: 80, glow: 'rgba(255,40,40,.9)' }), ST('8 गेंदें', 59.59, W / 2, 480, 140)) },
  { v: 61.4, k: 'img', img: 'P05', fx: ['dust', 'flicker'], mv: 3, tr: 'whip', dark: .2, over: OV(ST('RELEASED', 62.71, W / 2, 440, 140), TITLE('कहानी ख़त्म?', 66.9, { y: 720 - 80, size: 70, col: '#ddd' })) },
  { v: 68.9, k: 'img', img: 'X06', fx: ['leak', 'dust'], mv: 0, tr: 'zoom', over: OV(TITLE('असली कहानी अब शुरू...', 69.5, { y: 420, size: 96, glow: 'rgba(255,170,30,.9)', cueT: 'rise' })) },
], [[.2, 'कौन है पथिराना?', 4.5]]);
// ================= S04 bidding war =================
SO = OFF.S04 + .4; const war = WAR({
  title: 'मथीशा पथिराना • बेस ₹2 करोड़', max: 30, marks: [[18, 'पिछली क़ीमत'], [27, 'पंत रिकॉर्ड']],
  prices: [[11.98, 2, 'CSK'], [17.94, 6], [23.36, 10.5, 'MI'], [30.75, 13.25, 'PBKS'], [34.41, 14.5, 'MI'], [36.16, 15], [37.24, 16], [38.31, 18], [48.73, 23], [57.32, 24], [58.39, 25], [59.51, 26], [60.66, 27], [73.58, 28, 'MI']],
  teams: [[11.98, 'CSK', 'in'], [14.74, 'PBKS', 'in'], [20.11, 'CSK', 'out'], [26.73, 'MI', 'in'], [50.13, 'PBKS', 'out'], [53.59, 'DC', 'in'], [75.38, 'DC', 'out']],
  sold: [75.38, 'MI'],
});
scene(OFF.S04, DUR.S04, () => [
  { v: -.4, k: 'img', img: 'A02', fx: ['dust', 'leak'], mv: 2, dark: .45, over: OV(TITLE('गोवा • ऑक्शन हॉल', .2, { y: 160, size: 70, box: true, col: GOLD }), TITLE('मथीशा पथिराना', 2.5, { y: 420, size: 120, glow: 'rgba(255,190,60,.9)' }), TITLE('बेस प्राइस ₹2 करोड़', 5.77, { y: 560, size: 66, col: GOLD2 })) },
  { v: 8.0, k: 'img', img: 'A04', fx: ['dust', 'flicker'], mv: 0, tr: 'whip', over: OV(TITLE('पहला हाथ...', 8.5, { y: 170, size: 70 })) },
  { v: 11.5, k: 'gfx', tr: 'flash', fn: G_war(war, 'A02') },
  { v: 40.0, k: 'img', img: 'B01', fx: ['dust', 'flicker'], mv: 4, tr: 'whip', over: OV(TITLE('पिछली क़ीमत भी पार!', 40.3, { y: 160, size: 76, glow: 'rgba(255,190,60,.9)' }), TITLE('रुकने का नाम कोई नहीं', 43.9, { y: 270, size: 56, col: GOLD2, cue: false })) },
  { v: 47.4, k: 'gfx', tr: 'whip', fn: G_war(war, 'B04') },
  { v: 62.0, k: 'gfx', tr: 'zoom', fn: G_record({ title: 'आईपीएल ऑक्शन • सबसे महँगे खिलाड़ी', max: 30, rows: [['कैमरन ग्रीन', '2025 • कोलकाता', 25.2, 62.4, '#6b4bd1'], ['श्रेयस अय्यर', '2024 • पंजाब', 26.75, 62.9, '#d7343c'], ['ऋषभ पंत', '2024 • लखनऊ', 27, 63.88, '#0aa6dc', true, 'अब तक का रिकॉर्ड']] }) },
  { v: 70.4, k: 'gfx', tr: 'flash', fn: G_war(war, 'A05') },
  { v: 78.6, k: 'gfx', tr: 'whip', fn: G_multi({ bg: 'A05', fromLabel: 'बेस प्राइस', fromText: '₹2 करोड़', toLabel: 'अंतिम बोली', toText: '₹28 करोड़', mult: '14×', at: 79.47, multSub: 'चौदह गुना ऊपर' }) },
  { v: 84.2, k: 'img', img: 'X04', fx: ['dust', 'leak', 'glowpulse'], mv: 0, tr: 'flash', over: OV(TITLE('मथीशा पथिराना', 85.22, { y: 400, size: 120, glow: 'rgba(255,190,60,.95)', cueT: 'slam' }), TITLE('आईपीएल इतिहास का सबसे महँगा', 85.6, { y: 530, size: 56, col: GOLD2, cue: false })) },
], [[.2, 'बोली की जंग', 4.5]]);
// ================= S05 twist =================
scene(OFF.S05, DUR.S05, () => [
  { v: -.4, k: 'gfx', fn: G_slam({ bg: 'B02', text: 'ट्विस्ट!', size: 220, at: 2.11, col: '#ff5b4a', glow: 'rgba(255,40,40,.9)', pre: 'लेकिन रुकिए...', preAt: -.2 }) },
  { v: 4.5, k: 'gfx', tr: 'zoom', fn: G_split({ title: 'मुंबई ने ख़र्च किए ₹28 करोड़', totLabel: 'टीम का ख़र्च', totText: '₹28 करोड़', totAt: 4.6, total: 28, parts: [[18, 'पथिराना की जेब में', '#2ee59d', 9.6], [10, 'कहाँ गए?', '#ff5b4a', 11.7]] }) },
  { v: 14.0, k: 'gfx', tr: 'whip', fn: G_rule({ head: 'बीसीसीआई नियम', lines: [[14.6, 'मिनी ऑक्शन • विदेशी खिलाड़ी'], [22.02, 'सैलरी की ऊपरी सीमा तय'], [24.2, 'इस बार की सीमा:']], big: '₹18 करोड़', bigAt: 26.27 }) },
  { v: 29.6, k: 'img', img: 'X02', fx: ['dust'], mv: 2, tr: 'zoom', dark: .25, over: OV(TITLE('नियम क्यों?', 29.8, { y: 150, size: 72, box: true, col: GOLD }), TITLE('बड़े ऑक्शन से बचकर, छोटे ऑक्शन में ज़्यादा पैसा', 32.5, { y: 260, size: 50, col: '#fff', cue: false }), ST('रोक', 38.0, W / 2, 470, 120)) },
  { v: 41.6, k: 'gfx', tr: 'whip', fn: G_split({ title: 'पूरा हिसाब', totLabel: 'टीम के बजट से कटे', totText: '₹28 करोड़', totAt: 42.78, total: 28, parts: [[18, 'खिलाड़ी को', '#2ee59d', 46.31], [10, 'प्लेयर वेलफ़ेयर फ़ंड', '#ffb300', 49.31]], note: '* वेलफ़ेयर फ़ंड: रिपोर्ट्स के मुताबिक़', noteAt: 52.0 }) },
  { v: 57.2, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'X01', text: '₹15 लाख', size: 210, at: 60.48, pre: 'मुंबई के बटुए में बचे सिर्फ़', preAt: 57.6, col: '#ff6a5a', glow: 'rgba(255,60,40,.85)', over: t => pill('MI', W / 2, 650, 50, fadeA(t, A(57.8))) }) },
], [[.2, 'ट्विस्ट', 4.0]]);
// ================= S06 Sonny Baker =================
scene(OFF.S06, DUR.S06, () => [
  { v: -.4, k: 'img', img: 'B04', fx: ['dust', 'flicker'], mv: 0, over: OV(TITLE('पागलपन जारी...', .8, { y: 420, size: 110, glow: 'rgba(255,60,40,.9)' })) },
  { v: 5.4, k: 'gfx', tr: 'zoom', fn: G_card({ img: 'K01', name: 'सोनी बेकर', nameAt: 6.15, tint: '#0f1d55', rows: [[8.72, 'इंग्लैंड • तेज़ गेंदबाज़'], [9.6, 'उम्र: 23 साल'], [14.7, 'डेब्यू: 0 विकेट, 76 रन', 'red'], [20.3, 'आईपीएल मैच: 0', 'red']] }) },
  { v: 23.8, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'K02', text: '₹24 करोड़', size: 210, at: 27.84, pre: 'फिर भी...', preAt: 24.0, sub: 'बोली में: लखनऊ • राजस्थान', subAt: 31.18, over: t => pill('DC', W / 2, 720, 50, fadeA(t, A(24.4))) }) },
  { v: 34.2, k: 'gfx', tr: 'zoom', fn: G_record({ title: 'सबसे महँगा इंग्लिश खिलाड़ी', max: 26, rows: [['सैम करन', '2022 • पंजाब', 18.5, 42.47, '#d7343c'], ['सोनी बेकर', '2026 • दिल्ली', 24, 45.0, GOLD, true]] }) },
  { v: 47.6, k: 'gfx', tr: 'whip', fn: G_split({ title: 'बेकर का हिसाब भी वही', totLabel: 'दिल्ली का ख़र्च', totText: '₹24 करोड़', totAt: 47.8, total: 24, parts: [[18, 'बेकर को', '#2ee59d', 49.02], [6, 'बीसीसीआई फ़ंड', '#ffb300', 51.09]] }) },
], [[.2, 'सोनी बेकर', 4.0]]);
// ================= S07 Siddharth Joon =================
SO = OFF.S07 + .4; const war7 = WAR({ title: 'सिद्धार्थ जून • बेस ₹30 लाख', max: 21, marks: [[0.3, 'बेस']], prices: [[33.4, .3], [36.85, 19, 'DC'], [42.64, 19.75, 'LSG']], teams: [[30.7, 'DC', 'in'], [32.25, 'LSG', 'in'], [42.64, 'DC', 'out']], sold: [44.6, 'LSG'] });
scene(OFF.S07, DUR.S07, () => [
  { v: -.4, k: 'img', img: 'J02', fx: ['dust', 'leak'], mv: 2, over: OV(TITLE('सबसे फ़िल्मी कहानी', .3, { y: 420, size: 110, glow: 'rgba(255,190,60,.9)', cueT: 'rise' })) },
  { v: 6.4, k: 'gfx', tr: 'zoom', fn: G_card({ img: 'J01', name: 'सिद्धार्थ जून', nameAt: 7.61, tint: '#0e2a5a', rows: [[3.2, 'दिल्ली • 20 साल'], [10.0, 'बाएँ हाथ का विकेटकीपर-बल्लेबाज़'], [13.5, 'भारत के लिए मैच: 0'], [20.4, 'बेस प्राइस: ₹30 लाख']] }) },
  { v: 22.8, k: 'img', img: 'J03', fx: ['dust', 'flashes'], mv: 5, tr: 'whip', over: OV(TITLE('दिल्ली प्रीमियर लीग', 23.0, { y: 160, size: 70, box: true, col: GOLD }), TITLE('6', 25.4, { x: 600, y: 470, size: 200, f: LF, glow: 'rgba(255,190,60,.9)' }), TITLE('6', 26.0, { x: 960, y: 470, size: 200, f: LF, glow: 'rgba(255,190,60,.9)' }), TITLE('6', 26.6, { x: 1320, y: 470, size: 200, f: LF, glow: 'rgba(255,190,60,.9)' })) },
  { v: 29.7, k: 'gfx', tr: 'flash', fn: G_war(war7, 'A02') },
  { v: 45.9, k: 'gfx', tr: 'whip', fn: G_multi({ bg: 'J04', fromLabel: 'बेस प्राइस', fromText: '₹30 लाख', toLabel: 'अंतिम बोली', toText: '₹19.75 करोड़', mult: '65×', at: 46.72, multSub: 'पैंसठ गुना ज़्यादा' }) },
  { v: 49.2, k: 'gfx', tr: 'zoom', fn: G_slam({ bg: 'J01', text: 'सबसे महँगा अनकैप्ड', size: 130, at: 51.8, pre: 'आईपीएल इतिहास', preAt: 49.3, sub: 'जिसने देश के लिए अभी खेला ही नहीं', subAt: 56.1 }) },
  { v: 60.4, k: 'img', img: 'J04', fx: ['dust', 'flashes', 'leak'], mv: 0, tr: 'flash', over: OV(TITLE('20 साल की उम्र', 61.8, { y: 160, size: 76 }), TITLE('एक दिन में करोड़पति', 64.84, { y: 280, size: 90, glow: 'rgba(255,190,60,.95)', cueT: 'slam' })) },
  { v: 66.2, k: 'img', img: 'J05', fx: ['dust'], mv: 1, tr: 'whip', dark: .25, over: OV(TITLE('लेकिन... एक झटका', 66.4, { y: 160, size: 70 }), CH('रिपोर्ट्स के मुताबिक़', 70.1, 77.8, '#ff5b4a'), ST('0', 75.35, W / 2, 460, 200)) },
  { v: 78.0, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'J05', dark: .7, text: 'दबाव', size: 220, at: 80.74, pre: '₹20 करोड़ के टैग का', preAt: 78.3, col: '#ff5b4a', glow: 'rgba(255,40,40,.9)' }) },
], [[.2, 'सिद्धार्थ जून', 4.0]]);
// ================= S08 other big deals =================
scene(OFF.S08, DUR.S08, () => [
  { v: -.4, k: 'gfx', fn: G_three({ title: 'बाकी बड़े सौदे', cols: [
      { img: 'O01', team: 'SRH', name: 'बैलापुडी यशवंत', sub: 'अनकैप्ड लेग-स्पिनर • आंध्र', price: '₹15.25 करोड़', at: 1.2, priceAt: 9.22 },
      { img: 'O02', team: 'RR', name: 'नाहिद राणा', sub: 'सबसे महँगा बांग्लादेशी', price: '₹15 करोड़', at: 14.56, priceAt: 18.32 },
      { img: 'O03', team: 'KKR', name: 'बेन स्टोक्स', sub: 'इंग्लैंड के पूर्व कप्तान', price: '₹14 करोड़', at: 28.19, priceAt: 31.24 }] }) },
  { v: 33.6, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'O04', text: 'टॉप 2 = तेज़ गेंदबाज़', size: 120, at: 34.62, sub: 'पथिराना ₹28 करोड़  •  बेकर ₹24 करोड़', subAt: 36.0 }) },
  { v: 39.4, k: 'img', img: 'X02', fx: ['dust', 'glowpulse'], mv: 0, tr: 'zoom', over: OV(TITLE('डेथ ओवर्स स्पेशलिस्ट', 39.8, { y: 160, size: 66, col: '#fff' }), TITLE('सोने से भी महँगा', 44.12, { y: 280, size: 100, glow: 'rgba(255,190,60,.95)', cueT: 'slam' })) },
], [[.2, 'बाकी बड़े सौदे', 4.0]]);
// ================= S09 unsold =================
scene(OFF.S09, DUR.S09, () => [
  { v: -.4, k: 'img', img: 'U02', fx: ['dust', 'flicker'], mv: 0, over: OV(TITLE('सिर्फ़ जश्न नहीं...', .5, { y: 170, size: 80 })) },
  { v: 6.2, k: 'gfx', tr: 'whip', fn: G_unsold({ titleAt: 6.92, rows: [['डेवन कॉनवे', 'न्यूज़ीलैंड', 11.02], ['रहमानुल्लाह गुरबाज़', 'अफ़ग़ानिस्तान', 14.35], ['मुजीब उर रहमान', 'अफ़ग़ानिस्तान', 15.51], ['मयंक अग्रवाल', 'भारत', 18.6], ['करुण नायर', 'भारत', 20.4]] }) },
  { v: 23.2, k: 'gfx', tr: 'flash', fn: G_splitScreen({ a: 'A05', b: 'U01', aText: 'करोड़ों की बारिश', bText: 'लंबी ख़ामोशी', at: 23.2, aAt: 23.77, bAt: 26.81 }) },
  { v: 29.2, k: 'img', img: 'X03', fx: ['dust', 'leak'], mv: 0, tr: 'zoom', over: OV(TITLE('सपने बनते भी हैं...', 30.2, { y: 380, size: 90, glow: 'rgba(255,190,60,.9)' }), TITLE('...और टूटते भी', 33.6, { y: 520, size: 90, col: '#ff8a7a', glow: 'rgba(255,40,40,.7)' })) },
], [[.2, 'अनसोल्ड', 4.0]]);
// ================= S10 totals =================
scene(OFF.S10, DUR.S10, () => [
  { v: -.4, k: 'gfx', fn: G_stats({ title: 'पूरा हिसाब', titleAt: -.2, items: [{ val: 10, lab: 'टीमें', at: 2.87 }, { val: 68, lab: 'खिलाड़ी बिके', at: 4.12 }, { val: 223, pre: '₹', lab: 'करोड़ (लगभग)', at: 9.35, col: '#2ee59d', size: 150 }] }) },
  { v: 13.0, k: 'gfx', tr: 'whip', fn: G_purse({ aAt: 14.19, bAt: 18.66 }) },
], [[.2, 'पूरा हिसाब', 3.5]]);
// ================= S11 challenge =================
scene(OFF.S11, DUR.S11, () => [
  { v: -.4, k: 'img', img: 'X06', fx: ['leak', 'dust'], mv: 0, over: OV(TITLE('ऑक्शन में क़ीमत', 1.7, { y: 360, size: 80 }), TITLE('मैदान पर इज़्ज़त', 4.0, { y: 480, size: 92, glow: 'rgba(255,190,60,.95)' })) },
  { v: 7.0, k: 'gfx', tr: 'zoom', fn: G_card({ img: 'P04', name: 'चुनौती', nameAt: 7.61, tint: '#3a0f1f', fy: .5, rows: [[10.9, 'चोट से वापसी', 'red'], [12.75, '₹28 करोड़ के टैग का बोझ', 'red']] }) },
  { v: 16.4, k: 'img', img: 'P07', fx: ['dust', 'glowpulse'], mv: 4, tr: 'whip', over: OV(TITLE('बुमराह + पथिराना', 17.47, { y: 170, size: 90, glow: 'rgba(80,140,255,.95)' }), t => pill('MI', W / 2, 290, 50, fadeA(t, A(19.4))), TITLE('कागज़ पर सबसे ख़तरनाक', 21.6, { y: 400, size: 62, col: GOLD2, cue: false })) },
  { v: 25.2, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'X02', text: 'क्या ये दाँव सही साबित होगा?', size: 100, at: 28.1, pre: 'सवाल बस इतना है...', preAt: 25.6 }) },
]);
// ================= S12 poll =================
scene(OFF.S12, DUR.S12, () => [{ v: -.4, k: 'gfx', fn: G_poll() }]);
// ================= S13 subscribe =================
scene(OFF.S13, DUR.S13, () => [{ v: -.4, k: 'gfx', tr: 'fade', fn: G_subscribe() }]);
}
function autoCues() {
  for (const s of SHOTS) { if (s.tr === 'flash') CUES.push({ t: +s.s.toFixed(3), type: 'boom', vol: .5 }); else if (s.tr === 'whip') CUES.push({ t: +(s.s - .1).toFixed(3), type: 'whoosh', vol: .7 }); else if (s.tr === 'zoom') CUES.push({ t: +(s.s - .15).toFixed(3), type: 'swoosh', vol: .45 }); }
}
