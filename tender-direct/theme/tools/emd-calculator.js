/* EMD & Performance Security Calculator — EMD / bid security, performance security (PBG),
   exemptions and the cost of bank guarantees / blocked cash. Pure client-side maths. */
(function () {
  'use strict';

  function inr(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    if (typeof TDTools !== 'undefined' && TDTools.inr) return TDTools.inr(n);
    var neg = n < 0; n = Math.abs(n);
    var s = n >= 1e7 ? '₹' + (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' Cr'
      : n >= 1e5 ? '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' Lakh'
      : '₹' + Math.round(n).toLocaleString('en-IN');
    return (neg ? '−' : '') + s;
  }
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function pos(x) { return Math.max(0, num(x)); }
  function bool(x) { return x === true || x === 'true' || x === 1 || x === '1' || x === 'on'; }
  function pct(n) { return (Math.round(n * 100) / 100) + '%'; }

  var CATEGORY = {
    general: 'General bidder',
    mse: 'MSE registered for the tendered item (Udyam / NSIC)',
    startup: 'DPIIT-recognised startup',
    gem: 'GeM bid — buyer has allowed EMD exemption'
  };

  var fields = [
    { id: 'value', label: 'Estimated tender value', type: 'number', value: 5000000, unit: '₹', min: 0, group: 'Tender', help: 'Estimated cost / value put to tender, as given in the NIT.' },
    { id: 'emdMode', label: 'EMD stated in the NIT as', type: 'select', options: [['pct', '% of tender value'], ['fixed', 'Fixed amount']], value: 'pct', group: 'Tender' },
    { id: 'emdPct', label: 'EMD %', type: 'number', value: 2, unit: '%', min: 0, group: 'Tender', help: 'Typically 2% (GFR range 2–5%). Used when EMD is a % of value.' },
    { id: 'emdFixed', label: 'EMD fixed amount', type: 'number', value: 0, unit: '₹', min: 0, group: 'Tender', help: 'Used when the NIT states a fixed EMD amount.' },
    { id: 'category', label: 'Bidder category', type: 'select', options: [['general', CATEGORY.general], ['mse', CATEGORY.mse], ['startup', CATEGORY.startup], ['gem', CATEGORY.gem]], value: 'general', group: 'Tender', help: 'Exemption applies only if the tender document allows it — upload the proof with the bid.' },
    { id: 'pbgPct', label: 'Performance security %', type: 'number', value: 5, unit: '%', min: 0, group: 'Performance security', help: 'As stated in the NIT / contract. GFR 2017 Rule 171 allows 3–10%.' },
    { id: 'emdMonths', label: 'EMD validity', type: 'number', value: 6, unit: 'months', min: 0, group: 'Validity', help: 'Bid validity + 45 days (GFR Rule 170). E.g. 120-day bid validity → about 6 months.' },
    { id: 'pbgMonths', label: 'Performance security validity', type: 'number', value: 14, unit: 'months', min: 0, group: 'Validity', help: 'Contract period incl. warranty + 60 days (GFR Rule 171).' },
    { id: 'emdForm', label: 'EMD submitted as', type: 'select', options: [['bg', 'Bank guarantee'], ['cash', 'Online / DD / FDR (cash)']], value: 'bg', group: 'How you furnish it' },
    { id: 'pbgForm', label: 'Performance security submitted as', type: 'select', options: [['bg', 'Bank guarantee / ePBG'], ['cash', 'Online / DD / FDR (cash)']], value: 'bg', group: 'How you furnish it' },
    { id: 'bgComm', label: 'BG commission', type: 'number', value: 1, unit: '% p.a.', min: 0, group: 'Bank charges', help: 'Ask your bank — commonly 0.5–2% p.a. depending on your limits and rating.' },
    { id: 'bgFee', label: 'Processing / stamp fee per BG', type: 'number', value: 500, unit: '₹', min: 0, group: 'Bank charges', help: 'One-time charges per guarantee (processing, stamp duty, SFMS).' },
    { id: 'fdMargin', label: 'FD / cash margin the bank asks against a BG', type: 'number', value: 10, unit: '%', min: 0, group: 'Bank charges', help: 'Banks often ask 10–100% margin for BGs without a sanctioned limit. Enter what your bank asks.' },
    { id: 'costOfFunds', label: 'Your cost of money', type: 'number', value: 10, unit: '% p.a.', min: 0, group: 'Bank charges', help: 'Interest you pay (or lose) on cash that stays blocked — e.g. your OD / CC rate.' }
  ];

  function withDefaults(v) {
    var o = {}; v = v || {};
    fields.forEach(function (f) { o[f.id] = (v[f.id] === undefined || v[f.id] === null || v[f.id] === '') ? f.value : v[f.id]; });
    return o;
  }

  /* Cost of one security: BG commission for the validity + fee, plus interest on cash blocked. */
  function securityCost(amount, form, months, v) {
    if (amount <= 0) return { bg: 0, blocked: 0, interest: 0, total: 0 };
    var bg = 0, blocked;
    if (form === 'bg') {
      bg = amount * pos(v.bgComm) / 100 * months / 12 + pos(v.bgFee);
      blocked = amount * Math.min(100, pos(v.fdMargin)) / 100;
    } else {
      blocked = amount;
    }
    var interest = blocked * pos(v.costOfFunds) / 100 * months / 12;
    return { bg: bg, blocked: blocked, interest: interest, total: bg + interest };
  }

  function compute(input) {
    var v = withDefaults(input);
    var value = pos(v.value), cat = CATEGORY[v.category] ? v.category : 'general';
    var exempt = cat !== 'general';
    var emdNominal = v.emdMode === 'fixed' ? pos(v.emdFixed) : value * pos(v.emdPct) / 100;
    var emd = exempt ? 0 : emdNominal;
    var pbgPct = pos(v.pbgPct), pbg = value * pbgPct / 100;
    var emdM = pos(v.emdMonths), pbgM = pos(v.pbgMonths);
    var e = securityCost(emd, v.emdForm, emdM, v), p = securityCost(pbg, v.pbgForm, pbgM, v);
    var total = e.total + p.total;

    var rows = [
      ['Estimated tender value', inr(value)],
      ['EMD as per NIT', inr(emdNominal) + (v.emdMode === 'fixed' ? ' (fixed)' : ' (' + pct(pos(v.emdPct)) + ')'), 'sub'],
      ['EMD payable', exempt ? 'Exempt (₹0)' : inr(emd), 'strong'],
      ['Performance security (' + pct(pbgPct) + ')', inr(pbg), 'strong']
    ];
    if (emd > 0) {
      if (v.emdForm === 'bg') rows.push(['EMD bank-guarantee cost (' + emdM + ' months)', inr(e.bg), 'sub']);
      rows.push(['Cash blocked for EMD', inr(e.blocked), 'sub']);
      rows.push(['Interest on EMD cash blocked', inr(e.interest), 'sub']);
    }
    if (pbg > 0) {
      if (v.pbgForm === 'bg') rows.push(['PBG bank-guarantee cost (' + pbgM + ' months)', inr(p.bg), 'sub']);
      rows.push(['Cash blocked for performance security', inr(p.blocked), 'sub']);
      rows.push(['Interest on PBG cash blocked', inr(p.interest), 'sub']);
    }
    rows.push(['Total cash blocked (EMD + PBG)', inr(e.blocked + p.blocked)]);
    rows.push(['Total cost of securities', inr(total), 'strong']);
    if (value > 0) rows.push(['Cost as % of tender value', pct(total / value * 100)]);

    var warnings = [], good = [], notes = [];
    if (value <= 0) warnings.push('Enter the estimated tender value from the NIT.');
    if (exempt) {
      good.push('EMD exempt as ' + CATEGORY[cat] + ' — if the tender document allows it. Upload the proof (Udyam / NSIC certificate for the same item, DPIIT recognition, or the GeM seller exemption) with the bid; most tenders ask for a Bid Securing Declaration instead.');
    }
    if (!exempt && v.emdMode === 'pct' && emdNominal > 0 && (pos(v.emdPct) < 2 || pos(v.emdPct) > 5)) {
      notes.push('EMD of ' + pct(pos(v.emdPct)) + ' is outside the usual GFR 2–5% range — double-check the NIT.');
    }
    if (pbgPct > 0 && (pbgPct < 3 || pbgPct > 10)) warnings.push('Performance security of ' + pct(pbgPct) + ' is outside the GFR 2017 Rule 171 range of 3–10% — check the NIT.');
    if (pos(v.fdMargin) > 100) warnings.push('FD margin above 100% is treated as 100%.');

    notes.push('GFR 2017 Rule 170: bid security (EMD) ordinarily ranges 2–5% of the estimated value, valid 45 days beyond the bid validity; a Bid Securing Declaration may be accepted instead where the tender document provides for it.');
    notes.push('GFR 2017 Rule 171 (as amended): performance security of 3–10% of the contract value, valid 60 days beyond completion of all contractual obligations including warranty.');
    notes.push('Micro & Small Enterprises registered for the tendered item are exempt from EMD under the Public Procurement Policy for MSEs, and DPIIT-recognised startups under GFR Rule 170 — as per the tender document; buyers and item categories vary.');
    notes.push('BG cost = amount × commission % × months ÷ 12 + one-time fee. Banks may charge a quarterly minimum; cash blocked is costed at your cost of money.');

    return {
      total: { label: 'Total cost of securities', value: inr(total), sub: 'EMD ' + (exempt ? 'exempt' : inr(emd)) + ' · PBG ' + inr(pbg) },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { emd: emd, emdNominal: emdNominal, exempt: exempt, pbg: pbg, emdBgCost: e.bg, pbgBgCost: p.bg,
        emdBlocked: e.blocked, pbgBlocked: p.blocked, cashBlocked: e.blocked + p.blocked,
        emdInterest: e.interest, pbgInterest: p.interest, total: total }
    };
  }

  var def = {
    title: 'EMD & Performance Security Calculator',
    fields: fields,
    presets: {
      'General bidder': { category: 'general', emdMode: 'pct', emdPct: 2, pbgPct: 5 },
      'MSE (exempt)': { category: 'mse', pbgPct: 5 },
      'Startup (exempt)': { category: 'startup', pbgPct: 5 },
      'Works (3% PBG)': { category: 'general', emdPct: 2, pbgPct: 3 }
    },
    compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('emd-calculator', def); }
})();
