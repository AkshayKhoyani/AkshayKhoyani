/* Airport / Railway / Municipal space licence-fee calculator (see tools/README.md). */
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

  /* Normalise raw form values into numbers / flags. */
  function norm(v) {
    v = v || {};
    return {
      area: Math.max(0, num(v.area)),
      feeMode: v.feeMode === 'lump' ? 'lump' : 'rate',
      rate: Math.max(0, num(v.rate)),
      lump: Math.max(0, num(v.lump)),
      esc: num(v.esc) / 100,
      escEvery: Math.max(1, Math.round(num(v.escEvery)) || 1),
      years: Math.max(0, num(v.years)),
      model: v.model === 'mag' ? 'mag' : 'fixed',
      share: Math.max(0, num(v.share)) / 100,
      sales: Math.max(0, num(v.sales)),
      salesGrowth: num(v.salesGrowth) / 100,
      depMonths: Math.max(0, num(v.depMonths)),
      upfront: Math.max(0, num(v.upfront)),
      gst: Math.max(0, num(v.gst)) / 100,
      gstCost: v.gstCost === undefined ? true : !!v.gstCost,
      staff: Math.max(0, num(v.staff)),
      utilities: Math.max(0, num(v.utilities)),
      other: Math.max(0, num(v.other)),
      stockPct: Math.max(0, num(v.stockPct)) / 100,
      capex: Math.max(0, num(v.capex)),
      margin: num(v.margin) / 100
    };
  }

  /* Year-wise schedule for a given starting monthly fee (MAG). Pure. */
  function schedule(p, baseFee) {
    var months = Math.round(p.years * 12), out = [], y = 0, left = months;
    while (left > 0) {
      var m = Math.min(12, left);
      var factor = Math.pow(1 + p.esc, Math.floor(y / p.escEvery));
      var mag = baseFee * factor;
      var sales = p.sales * Math.pow(1 + p.salesGrowth, y);
      var shareAmt = sales * p.share;
      var useShare = p.model === 'mag' && shareAmt > mag;
      var fee = p.model === 'mag' ? Math.max(mag, shareAmt) : mag;
      out.push({ year: y + 1, months: m, mag: mag, sales: sales, shareAmt: shareAmt, basis: useShare ? 'share' : (p.model === 'mag' ? 'mag' : 'fixed'), monthlyFee: fee, annualFee: fee * m });
      y++; left -= m;
    }
    return out;
  }

  /* Profit over the whole period for a given starting monthly fee. */
  function periodResult(p, baseFee) {
    var sch = schedule(p, baseFee), months = 0, fee = 0, sales = 0, cost = 0;
    var gstCostRate = p.gstCost ? p.gst : 0;
    sch.forEach(function (r) {
      months += r.months; fee += r.annualFee; sales += r.sales * r.months;
      cost += r.annualFee * (1 + gstCostRate) + (p.staff + p.utilities + p.other + r.sales * p.stockPct) * r.months;
    });
    cost += p.capex + p.upfront;
    return { schedule: sch, months: months, totalFee: fee, totalSales: sales, totalCost: cost, profit: sales - cost, margin: sales > 0 ? (sales - cost) / sales : null };
  }

  /* Monthly break-even sales in year 1 for MAG/fee `mag`. Returns null if never reachable. */
  function breakEven(p, mag, fixedMonthly) {
    var g = p.gstCost ? p.gst : 0, v = p.stockPct;
    if (1 - v <= 0) return null;
    var s1 = (fixedMonthly + mag * (1 + g)) / (1 - v);
    if (p.model !== 'mag' || p.share * s1 <= mag) return s1;
    var d = 1 - v - p.share * (1 + g);
    if (d <= 0) return null;
    return fixedMonthly / d;
  }

  /* Highest starting monthly fee that still gives the target margin over the period (bisection). */
  function maxBaseFee(p) {
    if (p.sales <= 0 || p.years <= 0) return null;
    var ok = function (f) { var r = periodResult(p, f); return r.margin !== null && r.margin >= p.margin - 1e-12; };
    if (!ok(0)) return null;
    var lo = 0, hi = Math.max(p.sales, 1) * 2;
    while (ok(hi) && hi < 1e13) { lo = hi; hi *= 2; }   // revenue-share dominated cases
    for (var i = 0; i < 80; i++) { var mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
    return lo;
  }

  function compute(raw) {
    var p = norm(raw), warnings = [], good = [], notes = [], rows = [];
    var baseFee = p.feeMode === 'lump' ? p.lump : p.rate * p.area;
    if (p.feeMode === 'rate' && p.area <= 0) warnings.push('Enter the area in sq m to work out the licence fee from the rate.');
    if (p.years <= 0) warnings.push('Enter the licence period in years.');

    var res = periodResult(p, baseFee), sch = res.schedule;
    var months = res.months || 0;
    var amort = months > 0 ? (p.capex + p.upfront) / months : 0;
    var fixedMonthly = p.staff + p.utilities + p.other + amort;
    var y1 = sch[0] || { mag: baseFee, sales: p.sales, shareAmt: p.sales * p.share, monthlyFee: p.model === 'mag' ? Math.max(baseFee, p.sales * p.share) : baseFee, basis: 'fixed' };
    var gstMonthly = y1.monthlyFee * p.gst;
    var gstCostRate = p.gstCost ? p.gst : 0;
    var monthlyCost = y1.monthlyFee * (1 + gstCostRate) + fixedMonthly + y1.sales * p.stockPct;
    var monthlyProfit = y1.sales - monthlyCost;
    var be = breakEven(p, y1.mag, fixedMonthly);
    var deposit = p.depMonths * baseFee;
    var maxFee = maxBaseFee(p);

    rows.push(['Starting monthly fee' + (p.model === 'mag' ? ' (MAG)' : ''), inr(baseFee) + (p.feeMode === 'rate' && p.area > 0 ? ' (' + inr(p.rate) + '/sq m)' : '')]);
    sch.forEach(function (r) {
      var lab = 'Year ' + r.year + (r.months < 12 ? ' (' + r.months + ' months)' : '') + ': ' + inr(r.monthlyFee) + '/month';
      if (p.model === 'mag') lab += r.basis === 'share' ? ' — revenue share (' + inr(r.shareAmt) + ' > MAG ' + inr(r.mag) + ')' : ' — MAG (share ' + inr(r.shareAmt) + ')';
      rows.push([lab, inr(r.annualFee), 'sub']);
    });
    rows.push(['Total licence fee over ' + (p.years || 0) + ' years (excl. GST)', inr(res.totalFee), 'strong']);
    rows.push(['GST on licence fee @ ' + pct(p.gst * 100) + ' (total)', inr(res.totalFee * p.gst), 'sub']);
    rows.push(['Security deposit (' + p.depMonths + ' months of starting fee)', inr(deposit)]);
    if (p.upfront) rows.push(['Upfront / one-time fee', inr(p.upfront)]);
    if (p.capex) rows.push(['Fit-out capex', inr(p.capex)]);
    rows.push(['Year-1 monthly cost (fee' + (p.gstCost ? ' + GST' : '') + ', staff, CAM, stock, amortisation)', inr(monthlyCost)]);
    rows.push(['GST on year-1 monthly fee', inr(gstMonthly), 'sub']);
    rows.push(['Capex + upfront fee amortised per month', inr(amort), 'sub']);
    rows.push(['Monthly break-even sales (year 1)', be === null ? 'Not reachable' : inr(be), 'strong']);
    rows.push(['Profit / loss per month at expected sales (year 1)', inr(monthlyProfit), 'strong']);
    rows.push(['Profit over the whole period', inr(res.profit) + (res.margin !== null ? ' (' + pct(res.margin * 100) + ' of sales)' : '')]);
    if (maxFee !== null) {
      rows.push(['Max starting fee for ' + pct(p.margin * 100) + ' margin', inr(maxFee) + '/month', 'strong']);
      if (p.area > 0) rows.push(['Max rate you can bid', inr(maxFee / p.area) + ' per sq m per month', 'strong']);
    } else if (p.sales > 0 && p.years > 0) {
      warnings.push('Even at zero licence fee the target margin of ' + pct(p.margin * 100) + ' is not reached — costs are too high for the expected sales.');
    }

    if (p.sales > 0 && monthlyProfit < 0) warnings.push('Loss of ' + inr(-monthlyProfit) + ' per month in year 1 at the expected sales.');
    else if (p.sales > 0) good.push('Profit of ' + inr(monthlyProfit) + ' per month in year 1 at the expected sales.');
    if (be === null && p.sales > 0) warnings.push('Break-even is not reachable: stock cost % plus revenue share (with GST) take up 100% or more of every rupee of sales.');
    if (maxFee !== null && p.feeMode === 'rate' && p.area > 0 && p.rate > maxFee / p.area) warnings.push('Your rate of ' + inr(p.rate) + '/sq m is above the maximum (' + inr(maxFee / p.area) + ') for your target margin.');
    if (p.model === 'mag') {
      var shareYears = sch.filter(function (r) { return r.basis === 'share'; }).length;
      notes.push('MAG vs revenue share: each year you pay the higher of the Minimum Annual/Monthly Guarantee and ' + pct(p.share * 100) + ' of sales. Share applies in ' + shareYears + ' of ' + sch.length + ' year(s) here. Check whether the tender reconciles monthly or annually.');
    }
    notes.push('Escalation: ' + pct(p.esc * 100) + ' compounded every ' + p.escEvery + ' year(s) on the fee/MAG. AAI, railway and municipal NITs commonly use 7.5%–10% a year or 15% every 3 years — use the figure in your NIT.');
    notes.push('GST at 18% applies to licence fees for commercial space (renting of immovable property, SAC 9972) and is payable by the licensee on top of the fee. It is a cost unless you can claim input tax credit (e.g. restaurants paying 5% GST without ITC cannot).');
    notes.push('Security deposit is usually interest-free and refundable at the end; some tenders compute it on MAG, others on annual fee — check the NIT.');
    return {
      total: { label: 'Total licence fee over the period', value: inr(res.totalFee), sub: 'excl. GST · deposit ' + inr(deposit) + ' · break-even ' + (be === null ? 'n/a' : inr(be) + '/month') },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { baseFee: baseFee, schedule: sch, totalFee: res.totalFee, deposit: deposit, monthlyCost: monthlyCost, monthlyProfit: monthlyProfit, breakEven: be, maxBaseFee: maxFee, maxRate: maxFee !== null && p.area > 0 ? maxFee / p.area : null, periodProfit: res.profit, periodMargin: res.margin }
    };
  }

  var G1 = 'Space & licence fee', G2 = 'Licence model', G3 = 'Your business', G4 = 'Deposit, GST & target';
  var def = {
    title: 'Space Licence-Fee Calculator',
    fields: [
      { id: 'area', label: 'Area', type: 'number', value: 15, unit: 'sq m', group: G1, min: 0 },
      { id: 'feeMode', label: 'Fee quoted as', type: 'select', options: [['rate', 'Rate per sq m per month'], ['lump', 'Lump-sum monthly fee']], value: 'rate', group: G1 },
      { id: 'rate', label: 'Licence fee rate you offer', type: 'number', value: 4000, unit: '₹/sq m/month', group: G1, min: 0, help: 'Used when "Rate per sq m" is selected.' },
      { id: 'lump', label: 'Lump-sum monthly fee you offer', type: 'number', value: 0, unit: '₹/month', group: G1, min: 0, help: 'Used when "Lump-sum" is selected (parking, advertising rights).' },
      { id: 'esc', label: 'Escalation', type: 'number', value: 7.5, unit: '%', group: G1, help: 'From the NIT — often 7.5% or 10% a year.' },
      { id: 'escEvery', label: 'Escalation applies every', type: 'number', value: 1, unit: 'years', group: G1, min: 1, help: '1 = annual; 3 if the NIT says "15% every 3 years".' },
      { id: 'years', label: 'Licence period', type: 'number', value: 5, unit: 'years', group: G1, min: 0 },
      { id: 'model', label: 'Fee model', type: 'select', options: [['fixed', 'Fixed licence fee only'], ['mag', 'Higher of MAG or revenue share']], value: 'fixed', group: G2, help: 'Airport F&B/retail usually use MAG vs revenue share.' },
      { id: 'share', label: 'Revenue share', type: 'number', value: 0, unit: '% of sales', group: G2, min: 0, help: 'Used with the MAG model.' },
      { id: 'sales', label: 'Expected monthly sales', type: 'number', value: 600000, unit: '₹/month', group: G3, min: 0, help: 'Excluding GST collected from customers.' },
      { id: 'salesGrowth', label: 'Sales growth per year', type: 'number', value: 0, unit: '%', group: G3 },
      { id: 'stockPct', label: 'Stock / material cost', type: 'number', value: 35, unit: '% of sales', group: G3, min: 0 },
      { id: 'staff', label: 'Staff cost', type: 'number', value: 90000, unit: '₹/month', group: G3, min: 0 },
      { id: 'utilities', label: 'Utilities + CAM charges', type: 'number', value: 30000, unit: '₹/month', group: G3, min: 0, help: 'Electricity, water, common-area maintenance billed by the authority.' },
      { id: 'other', label: 'Other monthly costs', type: 'number', value: 10000, unit: '₹/month', group: G3, min: 0 },
      { id: 'capex', label: 'Fit-out capex', type: 'number', value: 800000, unit: '₹', group: G3, min: 0, help: 'Amortised evenly over the licence period.' },
      { id: 'depMonths', label: 'Security deposit', type: 'number', value: 6, unit: 'months of fee', group: G4, min: 0 },
      { id: 'upfront', label: 'Upfront / one-time fee', type: 'number', value: 0, unit: '₹', group: G4, min: 0, help: 'Amortised over the period.' },
      { id: 'gst', label: 'GST on licence fee', type: 'number', value: 18, unit: '%', group: G4, min: 0, help: '18% on commercial licence fees, paid by the licensee.' },
      { id: 'gstCost', label: 'GST on fee is a cost to me (no input tax credit)', type: 'checkbox', value: true, group: G4 },
      { id: 'margin', label: 'Target margin', type: 'number', value: 10, unit: '% of sales', group: G4, help: 'Used to find the maximum rate you can bid.' }
    ],
    presets: {
      'Airport F&B kiosk': { area: 12, feeMode: 'rate', rate: 6000, esc: 7.5, escEvery: 1, years: 5, model: 'mag', share: 25, sales: 900000, salesGrowth: 5, stockPct: 35, staff: 150000, utilities: 45000, other: 15000, capex: 1500000, depMonths: 6, upfront: 0, gst: 18, margin: 10 },
      'Railway parcel/catering stall': { area: 10, feeMode: 'rate', rate: 1500, esc: 10, escEvery: 1, years: 5, model: 'fixed', share: 0, sales: 300000, salesGrowth: 0, stockPct: 50, staff: 50000, utilities: 8000, other: 5000, capex: 200000, depMonths: 3, upfront: 0, gst: 18, margin: 10 },
      'Municipal shop': { area: 20, feeMode: 'rate', rate: 400, esc: 5, escEvery: 1, years: 5, model: 'fixed', share: 0, sales: 250000, salesGrowth: 0, stockPct: 60, staff: 30000, utilities: 5000, other: 5000, capex: 150000, depMonths: 6, upfront: 0, gst: 18, margin: 10 },
      'Parking contract': { area: 0, feeMode: 'lump', lump: 200000, esc: 10, escEvery: 1, years: 3, model: 'fixed', share: 0, sales: 350000, salesGrowth: 0, stockPct: 0, staff: 90000, utilities: 5000, other: 10000, capex: 100000, depMonths: 3, upfront: 0, gst: 18, margin: 10 }
    },
    compute: compute,
    schedule: function (v, baseFee) { return schedule(norm(v), baseFee); }
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('space-licence-fee-calculator', def); }
})();
