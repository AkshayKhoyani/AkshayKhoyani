/* L1 bid margin check — profit at each discount below the estimate (see tools/README.md). */
(function () {
  'use strict';

  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function inr(n) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    var neg = n < 0; n = Math.abs(n);
    var s;
    if (n >= 1e7) s = '₹' + (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
    else if (n >= 1e5) s = '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' Lakh';
    else s = '₹' + Math.round(n).toString().replace(/(\d)(?=(\d\d)+\d$)/g, '$1,');
    return (neg ? '−' : '') + s;
  }
  function pct(n) { return (isFinite(n) ? n : 0).toFixed(2).replace(/\.?0+$/, '') + '%'; }

  /* "12, 15.5%, -18 ; 9" -> [12, 15.5, 18, 9] (discounts as positive % below estimate). */
  function parseList(s) {
    if (s === null || s === undefined) return [];
    var parts = String(s).split(/[\s,;\/]+/), out = [], i, x;
    for (i = 0; i < parts.length; i++) {
      x = parseFloat(parts[i].replace(/[%−]/g, function (c) { return c === '−' ? '-' : ''; }));
      if (isFinite(x)) out.push(Math.abs(x));
    }
    return out;
  }

  /* Profit % for a bid: on bid value (margin) or on cost (mark-up). */
  function profitPct(bid, cost, basis) {
    if (basis === 'cost') return cost > 0 ? (bid - cost) / cost * 100 : null;
    return bid > 0 ? (bid - cost) / bid * 100 : null;
  }

  function compute(v) {
    v = v || {};
    var est = Math.max(0, num(v.estimate)), cost = Math.max(0, num(v.cost));
    var target = num(v.target) / 100, basis = v.basis === 'cost' ? 'cost' : 'bid';
    var past = parseList(v.past);
    var rows = [], warnings = [], good = [], notes = [], table = [];

    if (est <= 0 || cost <= 0) {
      warnings.push('Enter the estimated cost put to tender and your total cost to execute.');
      return { total: { label: 'Break-even discount', value: '—', sub: 'enter estimate and cost' }, rows: rows, warnings: warnings, good: good, notes: notes,
        raw: { breakEven: null, targetDiscount: null, table: table, pastAvg: past.length ? avg(past) : null, canCompete: null } };
    }

    var breakEven = (1 - cost / est) * 100;   // % below estimate where profit = 0 (negative = must quote above)
    var targetBid = basis === 'cost' ? cost * (1 + target) : (target < 1 ? cost / (1 - target) : Infinity);
    var targetDiscount = isFinite(targetBid) ? (1 - targetBid / est) * 100 : null;

    for (var d = 0; d <= 30 + 1e-9; d += 2.5) {
      var bid = est * (1 - d / 100), profit = bid - cost, pp = profitPct(bid, cost, basis);
      var loss = profit < 0, belowTarget = !loss && pp !== null && pp < target * 100 - 1e-9;
      table.push({ discount: d, bid: bid, profit: profit, profitPct: pp, loss: loss, belowTarget: belowTarget });
      rows.push([(loss ? '✗ LOSS · ' : belowTarget ? '△ ' : '✓ ') + pct(d) + ' below → bid ' + inr(bid), inr(profit) + ' (' + pct(pp) + ')', loss ? 'sub' : '']);
    }
    rows.push(['Break-even discount', breakEven >= 0 ? pct(breakEven) + ' below estimate' : pct(-breakEven) + ' ABOVE estimate', 'strong']);
    rows.push(['Deepest discount meeting ' + pct(target * 100) + ' profit (on ' + (basis === 'cost' ? 'cost' : 'bid') + ')',
      targetDiscount === null ? 'Not possible' : targetDiscount >= 0 ? pct(targetDiscount) + ' below → bid ' + inr(targetBid) : pct(-targetDiscount) + ' ABOVE → bid ' + inr(targetBid), 'strong']);

    var pastAvg = null, canCompete = null;
    if (past.length) {
      pastAvg = avg(past);
      canCompete = breakEven >= pastAvg;
      rows.push(['Average past L1 discount (' + past.length + ' tenders)', pct(pastAvg) + ' below', 'strong']);
      rows.push(['Lowest / highest past L1 discount', pct(Math.min.apply(null, past)) + ' / ' + pct(Math.max.apply(null, past)), 'sub']);
      rows.push(['Your profit at the average L1 discount', inr(est * (1 - pastAvg / 100) - cost) + ' (' + pct(profitPct(est * (1 - pastAvg / 100), cost, basis)) + ')']);
      if (canCompete) {
        good.push('You can compete: your break-even (' + pct(breakEven) + ' below) is deeper than the average past L1 discount (' + pct(pastAvg) + ').');
        if (targetDiscount !== null && targetDiscount < pastAvg) warnings.push('But matching the average L1 (' + pct(pastAvg) + ' below) leaves less than your ' + pct(target * 100) + ' target profit.');
      } else {
        warnings.push('Hard to compete: you break even at ' + pct(breakEven) + ' below, shallower than the average past L1 discount of ' + pct(pastAvg) + '. Cut costs or skip this tender.');
      }
    }
    if (breakEven < 0) warnings.push('Your cost is above the estimate — any bid at or below the estimate loses money.');
    if (breakEven > 15) notes.push('Bids far below the estimate (often more than 15%–20%) may need justification or additional performance security — check the NIT / guidelines.');
    notes.push('Discount = % below the estimated cost put to tender. Keep the estimate and your cost on the same basis (both incl. or both excl. GST).');
    notes.push('Profit % here is ' + (basis === 'cost' ? 'mark-up on your cost.' : 'margin on your bid value.') + ' Past L1 discounts: enter figures seen in award results (CPPP / GeM / department sites).');

    return {
      total: { label: 'Break-even discount', value: breakEven >= 0 ? pct(breakEven) + ' below' : pct(-breakEven) + ' above', sub: 'estimate ' + inr(est) + ' · your cost ' + inr(cost) },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { breakEven: breakEven, targetDiscount: targetDiscount, targetBid: isFinite(targetBid) ? targetBid : null, table: table, pastAvg: pastAvg, canCompete: canCompete }
    };
  }
  function avg(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }

  var def = {
    title: 'L1 Bid Margin Check',
    fields: [
      { id: 'estimate', label: 'Estimated cost put to tender', type: 'number', value: 10000000, unit: '₹', min: 0, group: 'Tender', help: 'From the NIT / BOQ.' },
      { id: 'cost', label: 'Your total cost to execute', type: 'number', value: 8500000, unit: '₹', min: 0, group: 'Tender', help: 'All-in: material, labour, machinery, overheads, finance, taxes you bear.' },
      { id: 'target', label: 'Target minimum profit', type: 'number', value: 8, unit: '%', group: 'Target' },
      { id: 'basis', label: 'Profit % measured on', type: 'select', options: [['bid', 'Bid value (margin)'], ['cost', 'My cost (mark-up)']], value: 'bid', group: 'Target' },
      { id: 'past', label: 'Past L1 discounts seen', type: 'text', value: '', group: 'Competition', help: 'Comma separated % below estimate, e.g. 12, 15.5, 9' }
    ],
    presets: {
      'Road work (₹1 Cr)': { estimate: 10000000, cost: 8500000, target: 8, past: '12, 15, 18, 10' },
      'Building (₹5 Cr)': { estimate: 50000000, cost: 44000000, target: 6, past: '8, 11, 6.5' },
      'Small repair (₹10 Lakh)': { estimate: 1000000, cost: 900000, target: 10, past: '20, 25, 18' }
    },
    compute: compute,
    parseList: parseList
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('l1-margin-check', def); }
})();
