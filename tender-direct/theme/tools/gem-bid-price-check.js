/* GeM Bid Price & MSE Preference Check — your price vs L1, MSE / Make-in-India purchase-preference
   bands, floor price for a target margin and reverse-auction headroom. Pure client-side maths. */
(function () {
  'use strict';

  function inr(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var neg = n < 0; n = Math.abs(n);
    return (neg ? '−₹' : '₹') + (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function pos(x) { return Math.max(0, num(x)); }
  function bool(x) { return x === true || x === 'true' || x === 1 || x === '1' || x === 'on'; }
  function pct(n) { return (Math.round(n * 100) / 100) + '%'; }
  var EPS = 1e-9;

  var fields = [
    { id: 'yourPrice', label: 'Your price', type: 'number', value: 108000, unit: '₹', min: 0, group: 'Prices', help: 'Your quoted / current RA price (same basis as L1 — usually total incl. GST on GeM).' },
    { id: 'l1', label: 'Current L1 price', type: 'number', value: 100000, unit: '₹', min: 0, group: 'Prices', help: 'From the GeM bid result / reverse-auction screen.' },
    { id: 'cost', label: 'Your cost', type: 'number', value: 90000, unit: '₹', min: 0, group: 'Prices', help: 'Full landed cost on the same basis as the price.' },
    { id: 'targetMargin', label: 'Margin you want to keep', type: 'number', value: 5, unit: '% on cost', min: 0, group: 'Prices' },
    { id: 'mse', label: 'I am an MSE (Udyam registered)', type: 'checkbox', value: true, group: 'Preferences' },
    { id: 'mseBand', label: 'MSE purchase-preference band', type: 'number', value: 15, unit: '% over L1', min: 0, group: 'Preferences', help: 'L1 + 15% under the Public Procurement Policy for MSEs — as per the bid document.' },
    { id: 'mii', label: 'I am a Make-in-India Class-I local supplier', type: 'checkbox', value: false, group: 'Preferences' },
    { id: 'miiBand', label: 'MII purchase-preference margin', type: 'number', value: 20, unit: '% over L1', min: 0, group: 'Preferences', help: '20% under the PPP-MII Order where the bid applies it — as per the bid document.' },
    { id: 'decrement', label: 'Reverse-auction decrement per step', type: 'number', value: 0.5, unit: '%', min: 0, group: 'Reverse auction', help: 'Minimum bid decrement set in the RA (taken on your current price at the start of the RA).' }
  ];

  function withDefaults(v) {
    var o = {}; v = v || {};
    fields.forEach(function (f) { o[f.id] = (v[f.id] === undefined || v[f.id] === null) ? f.value : v[f.id]; });
    return o;
  }

  function compute(input) {
    var v = withDefaults(input);
    var price = pos(v.yourPrice), l1 = pos(v.l1), cost = pos(v.cost);
    var isMse = bool(v.mse), isMii = bool(v.mii);
    var warnings = [], good = [], notes = [];
    var gapPct = l1 > 0 ? (price - l1) / l1 * 100 : 0;
    var isL1 = l1 > 0 && price > 0 && price <= l1 + EPS;
    var mseLimit = l1 * (1 + pos(v.mseBand) / 100), miiLimit = l1 * (1 + pos(v.miiBand) / 100);
    var inMseBand = l1 > 0 && price > 0 && gapPct <= pos(v.mseBand) + 1e-7;
    var inMiiBand = l1 > 0 && price > 0 && gapPct <= pos(v.miiBand) + 1e-7;
    var floor = cost * (1 + pos(v.targetMargin) / 100);
    var dec = pos(v.decrement), step = price * dec / 100;
    var steps = (step > 0 && price > floor) ? Math.floor((price - floor) / step + 1e-6) : 0;
    var priceAfterSteps = price - steps * step;
    var profitAtL1 = l1 - cost, profitAtL1Pct = l1 > 0 ? profitAtL1 / l1 * 100 : 0;
    var profitNow = price - cost;

    var position;
    if (l1 <= 0 || price <= 0) position = 'Enter prices';
    else if (isL1) position = price < l1 - EPS ? 'Below L1 by ' + pct(-gapPct) + ' — you are L1' : 'You are L1';
    else position = pct(gapPct) + ' above L1';

    var rows = [
      ['Your price', inr(price)],
      ['L1 price', inr(l1)],
      ['Gap to L1', l1 > 0 ? inr(price - l1) + ' (' + pct(gapPct) + ')' : '—', 'strong'],
      ['MSE band limit (L1 + ' + pct(pos(v.mseBand)) + ')', inr(mseLimit) + (isMse ? (inMseBand ? ' — inside' : ' — outside') : ' — not MSE'), 'sub'],
      ['MII band limit (L1 + ' + pct(pos(v.miiBand)) + ')', inr(miiLimit) + (isMii ? (inMiiBand ? ' — inside' : ' — outside') : ' — not Class-I'), 'sub'],
      ['Lowest price keeping ' + pct(pos(v.targetMargin)) + ' margin', inr(floor), 'strong'],
      ['RA step (' + pct(dec) + ' of your price)', step > 0 ? inr(step) : '—', 'sub'],
      ['RA steps you can take before your floor', step > 0 ? String(steps) : '—'],
      ['Price after those steps', step > 0 ? inr(priceAfterSteps) : '—', 'sub'],
      ['Profit at your price', inr(profitNow) + (price > 0 ? ' (' + pct(profitNow / price * 100) + ')' : '')],
      ['Profit if you match L1', inr(profitAtL1) + ' (' + pct(profitAtL1Pct) + ')', 'strong']
    ];

    if (l1 <= 0 || price <= 0) warnings.push('Enter your price and the current L1 price.');
    if (isMse && !isL1 && inMseBand) good.push('As an MSE you are within L1 + ' + pct(pos(v.mseBand)) + '. Under the Public Procurement Policy for MSEs you may be asked to match L1 and be awarded up to 25% of the quantity (as per the bid document).');
    if (isMse && !inMseBand && l1 > 0 && price > 0) warnings.push('Outside the MSE purchase-preference band: you need to come down to ' + inr(mseLimit) + ' or below to be offered a share at L1.');
    if (isMii && !isL1 && inMiiBand) good.push('As a Class-I local supplier you are within L1 + ' + pct(pos(v.miiBand)) + '. If L1 is not Class-I, you may be invited to match L1 under the PPP-MII Order — as per the bid document.');
    if (isL1) good.push('You are L1 — no preference needed.');
    if (l1 > 0 && cost > 0 && l1 < cost) warnings.push('L1 is below your cost — matching L1 means a loss of ' + inr(cost - l1) + '.');
    else if (l1 > 0 && floor > l1) warnings.push('Matching L1 leaves only ' + pct(profitAtL1 / cost * 100) + ' on cost — below your ' + pct(pos(v.targetMargin)) + ' target.');
    if (price > 0 && price < floor) warnings.push('Your current price is already below the floor for your target margin.');
    if (dec <= 0) notes.push('Enter the RA decrement % to see how many steps you can take.');

    notes.push('MSE purchase preference (Public Procurement Policy for MSEs Order, 2012, as amended): MSEs quoting within L1 + 15% may match L1 and get up to 25% of the tendered quantity (with sub-shares for SC/ST and women-owned MSEs) — applies as per the bid document.');
    notes.push('Make in India (PPP-MII Order): Class-I local suppliers within 20% of a non-Class-I L1 may be invited to match L1 — the margin and share are as per the bid document and item notification.');
    notes.push('Floor = cost × (1 + target margin). RA steps = (your price − floor) ÷ (decrement % × your price), rounded down.');

    return {
      total: { label: 'Your position', value: position, sub: 'Floor ' + inr(floor) + (step > 0 ? ' · ' + steps + ' RA steps' : '') },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { gapPct: gapPct, isL1: isL1, mseLimit: mseLimit, inMseBand: inMseBand, mseEligible: isMse && inMseBand,
        miiLimit: miiLimit, inMiiBand: inMiiBand, miiEligible: isMii && inMiiBand, floor: floor, step: step,
        steps: steps, priceAfterSteps: priceAfterSteps, profitAtL1: profitAtL1, profitAtL1Pct: profitAtL1Pct }
    };
  }

  var def = { title: 'GeM Bid Price & MSE Preference Check', fields: fields, compute: compute };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('gem-bid-price-check', def); }
})();
