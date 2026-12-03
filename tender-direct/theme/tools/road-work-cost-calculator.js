/* Road & civil works item-wise cost calculator (see tools/README.md). */
(function () {
  'use strict';

  function num(x) { x = parseFloat(x); return isFinite(x) ? x : 0; }
  function pos(x) { return Math.max(0, num(x)); }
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

  function compute(v) {
    v = v || {};
    var warnings = [], good = [], notes = [], rows = [];

    // --- Material / item costs ---
    var earth = pos(v.earthQty) * pos(v.earthRate);
    var gsb = pos(v.gsbQty) * pos(v.gsbRate);
    var wmm = pos(v.wmmQty) * pos(v.wmmRate);
    var bitTonnes = v.bitUnit === 'cum' ? pos(v.bitQty) * pos(v.bitDensity) : pos(v.bitQty);
    var bitumenT = bitTonnes * pos(v.bitPct) / 100;
    var bitMix = bitTonnes * pos(v.bitMixRate);
    var bitBinder = bitumenT * pos(v.bitPrice);
    var bit = bitMix + bitBinder;
    var concQty = pos(v.concQty);
    var cement = concQty * pos(v.cementBags) * pos(v.cementPrice);
    var steel = concQty * pos(v.steelKg) * pos(v.steelPrice);
    var concOther = concQty * pos(v.concOther);
    var conc = cement + steel + concOther;
    var kerb = pos(v.kerbQty) * pos(v.kerbRate);
    var otherItem = pos(v.otherQty) * pos(v.otherRate);
    var material = earth + gsb + wmm + bit + conc + kerb + otherItem;

    // --- Labour, machinery, carriage ---
    var labour = pos(v.manDays) * pos(v.wage);
    var mJcb = pos(v.jcbHrs) * pos(v.jcbRate), mRoller = pos(v.rollerHrs) * pos(v.rollerRate);
    var mPaver = pos(v.paverHrs) * pos(v.paverRate), mTipper = pos(v.tipperHrs) * pos(v.tipperRate);
    var machinery = mJcb + mRoller + mPaver + mTipper;
    var carriage = pos(v.leadQty) * pos(v.leadKm) * pos(v.leadRate);

    var direct = material + labour + machinery + carriage;
    var oh = direct * pos(v.ohPct) / 100;
    var profit = direct * pos(v.profitPct) / 100;
    var beforeCess = direct + oh + profit;
    var cess = beforeCess * pos(v.cessPct) / 100;
    var exGst = beforeCess + cess;
    var gst = exGst * pos(v.gstPct) / 100;
    var total = exGst + gst;

    var est = pos(v.estimate);
    var compareBid = v.estBasis === 'ex' ? exGst : total;
    var vsEst = est > 0 && compareBid > 0 ? (compareBid - est) / est * 100 : null;

    function item(label, amt) { if (amt) rows.push([label, inr(amt)]); }
    item('Earthwork', earth);
    item('GSB', gsb);
    item('WMM', wmm);
    if (bit) {
      rows.push(['Bituminous (DBM/BC) — ' + (Math.round(bitTonnes * 100) / 100) + ' t mix', inr(bit)]);
      rows.push(['of which bitumen ' + (Math.round(bitumenT * 100) / 100) + ' t @ ' + pct(pos(v.bitPct)), inr(bitBinder), 'sub']);
    }
    if (conc) {
      rows.push(['PCC / RCC', inr(conc)]);
      rows.push(['cement ' + inr(cement) + ' · steel ' + inr(steel) + ' · other ' + inr(concOther), '', 'sub']);
    }
    item('Kerb / drain', kerb);
    item('Other item', otherItem);
    rows.push(['Materials / items', inr(material), 'strong']);
    rows.push(['Labour (' + pos(v.manDays) + ' man-days)', inr(labour), 'strong']);
    rows.push(['Machinery', inr(machinery), 'strong']);
    if (machinery) rows.push(['JCB ' + inr(mJcb) + ' · roller ' + inr(mRoller) + ' · paver ' + inr(mPaver) + ' · tipper ' + inr(mTipper), '', 'sub']);
    rows.push(['Lead / carriage', inr(carriage), 'strong']);
    if (direct > 0) rows.push(['Split material / labour / machinery / carriage', pct(material / direct * 100) + ' / ' + pct(labour / direct * 100) + ' / ' + pct(machinery / direct * 100) + ' / ' + pct(carriage / direct * 100), 'sub']);
    rows.push(['Direct cost', inr(direct), 'strong']);
    rows.push(['Overheads @ ' + pct(pos(v.ohPct)), inr(oh)]);
    rows.push(['Contractor profit @ ' + pct(pos(v.profitPct)), inr(profit)]);
    rows.push(['Labour (BOCW) cess @ ' + pct(pos(v.cessPct)), inr(cess)]);
    rows.push(['Bid value before GST', inr(exGst), 'strong']);
    rows.push(['GST @ ' + pct(pos(v.gstPct)), inr(gst)]);
    rows.push(['Bid value incl. GST', inr(total), 'strong']);
    if (est > 0) rows.push(['Estimated cost put to tender', inr(est)]);
    if (vsEst !== null) rows.push(['Your bid vs estimate', vsEst >= 0 ? pct(vsEst) + ' above' : pct(-vsEst) + ' below', 'strong']);

    if (direct <= 0) warnings.push('Enter quantities and rates for at least one item.');
    if (vsEst !== null && vsEst < -15) warnings.push('Your bid is ' + pct(-vsEst) + ' below the estimate. Abnormally low bids (often more than 15%–20% below) may need rate analysis / justification or additional performance security — check the NIT / guidelines.');
    else if (vsEst !== null && vsEst > 0) warnings.push('Your bid is ' + pct(vsEst) + ' above the estimate — many departments negotiate with or reject bids above the estimate. Check the NIT.');
    else if (vsEst !== null) good.push('Your bid is ' + pct(-vsEst) + ' below the estimate.');

    notes.push('All rates are your inputs. Take them from your state PWD Schedule of Rates (SOR) or CPWD DSR / market quotes for the tender date — the pre-filled numbers are examples only.');
    notes.push('CPWD analysis of rates adds 15% for contractor’s overheads + profit combined (shown here as 7.5% + 7.5%, editable).');
    notes.push('GST on works contract services for government civil works is generally 18% (since 18 July 2022); some cases (e.g. works mainly of earthwork for government) attract a lower rate — confirm with your CA.');
    notes.push('Labour cess: 1% of the cost of construction under the Building and Other Construction Workers’ Welfare Cess Act, 1996 — usually deducted from your running bills, so price it in.');

    return {
      total: { label: 'Estimated bid value', value: inr(total), sub: 'incl. GST' + (vsEst !== null ? ' · ' + (vsEst >= 0 ? pct(vsEst) + ' above' : pct(-vsEst) + ' below') + ' estimate' : '') },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { earth: earth, gsb: gsb, wmm: wmm, bit: bit, bitumenT: bitumenT, conc: conc, cement: cement, steel: steel, kerb: kerb, material: material, labour: labour, machinery: machinery, carriage: carriage, direct: direct, oh: oh, profit: profit, cess: cess, exGst: exGst, gst: gst, total: total, vsEst: vsEst }
    };
  }

  var EX = 'Example – replace with your SOR / DSR rate.';
  var G1 = 'Items (quantity × rate)', G2 = 'Labour, machinery & carriage', G3 = 'Overheads, taxes & estimate';
  var def = {
    title: 'Road & Civil Works Cost Calculator',
    fields: [
      { id: 'earthQty', label: 'Earthwork quantity', type: 'number', value: 500, unit: 'cum', group: G1, min: 0 },
      { id: 'earthRate', label: 'Earthwork rate', type: 'number', value: 200, unit: '₹/cum', group: G1, min: 0, help: EX },
      { id: 'gsbQty', label: 'GSB quantity', type: 'number', value: 300, unit: 'cum', group: G1, min: 0 },
      { id: 'gsbRate', label: 'GSB rate', type: 'number', value: 1800, unit: '₹/cum', group: G1, min: 0, help: EX },
      { id: 'wmmQty', label: 'WMM quantity', type: 'number', value: 250, unit: 'cum', group: G1, min: 0 },
      { id: 'wmmRate', label: 'WMM rate', type: 'number', value: 2200, unit: '₹/cum', group: G1, min: 0, help: EX },
      { id: 'bitQty', label: 'Bituminous (DBM/BC) quantity', type: 'number', value: 0, group: G1, min: 0 },
      { id: 'bitUnit', label: 'Bituminous quantity in', type: 'select', options: [['t', 'Tonnes'], ['cum', 'Cubic metres']], value: 't', group: G1 },
      { id: 'bitDensity', label: 'Compacted density (if cum)', type: 'number', value: 2.3, unit: 't/cum', group: G1, min: 0, help: 'Typical 2.3–2.4 for DBM/BC — use your mix design.' },
      { id: 'bitMixRate', label: 'Mix cost excl. bitumen', type: 'number', value: 3000, unit: '₹/t', group: G1, min: 0, help: 'Aggregates, hot-mix plant, laying. ' + EX },
      { id: 'bitPct', label: 'Bitumen content', type: 'number', value: 5, unit: '% by wt', group: G1, min: 0, help: 'From MoRTH spec / job mix formula.' },
      { id: 'bitPrice', label: 'Bitumen price', type: 'number', value: 50000, unit: '₹/t', group: G1, min: 0, help: 'Example – use current PSU refinery price + freight.' },
      { id: 'concQty', label: 'PCC / RCC quantity', type: 'number', value: 0, unit: 'cum', group: G1, min: 0 },
      { id: 'cementBags', label: 'Cement per cum', type: 'number', value: 8, unit: 'bags (50 kg)', group: G1, min: 0, help: 'From your mix design / SOR analysis.' },
      { id: 'cementPrice', label: 'Cement price', type: 'number', value: 380, unit: '₹/bag', group: G1, min: 0, help: 'Example – replace with local price.' },
      { id: 'steelKg', label: 'Steel per cum', type: 'number', value: 0, unit: 'kg/cum', group: G1, min: 0, help: '0 for PCC.' },
      { id: 'steelPrice', label: 'Steel price', type: 'number', value: 65, unit: '₹/kg', group: G1, min: 0, help: 'Example – replace with local price.' },
      { id: 'concOther', label: 'Sand, aggregate, shuttering etc.', type: 'number', value: 2500, unit: '₹/cum', group: G1, min: 0, help: EX },
      { id: 'kerbQty', label: 'Kerb / drain length', type: 'number', value: 0, unit: 'm', group: G1, min: 0 },
      { id: 'kerbRate', label: 'Kerb / drain rate', type: 'number', value: 1500, unit: '₹/m', group: G1, min: 0, help: EX },
      { id: 'otherQty', label: 'Other item quantity', type: 'number', value: 0, group: G1, min: 0 },
      { id: 'otherRate', label: 'Other item rate', type: 'number', value: 0, unit: '₹/unit', group: G1, min: 0 },
      { id: 'manDays', label: 'Labour', type: 'number', value: 300, unit: 'man-days', group: G2, min: 0 },
      { id: 'wage', label: 'Wage per day', type: 'number', value: 600, unit: '₹/day', group: G2, min: 0, help: 'Not less than the notified minimum wage for your state / zone.' },
      { id: 'jcbHrs', label: 'JCB / excavator', type: 'number', value: 40, unit: 'hours', group: G2, min: 0 },
      { id: 'jcbRate', label: 'JCB hire rate', type: 'number', value: 1200, unit: '₹/hour', group: G2, min: 0, help: 'Example – local hire rate incl. fuel & operator.' },
      { id: 'rollerHrs', label: 'Roller', type: 'number', value: 40, unit: 'hours', group: G2, min: 0 },
      { id: 'rollerRate', label: 'Roller hire rate', type: 'number', value: 1000, unit: '₹/hour', group: G2, min: 0 },
      { id: 'paverHrs', label: 'Paver', type: 'number', value: 0, unit: 'hours', group: G2, min: 0 },
      { id: 'paverRate', label: 'Paver hire rate', type: 'number', value: 3000, unit: '₹/hour', group: G2, min: 0 },
      { id: 'tipperHrs', label: 'Tipper', type: 'number', value: 60, unit: 'hours', group: G2, min: 0 },
      { id: 'tipperRate', label: 'Tipper hire rate', type: 'number', value: 800, unit: '₹/hour', group: G2, min: 0 },
      { id: 'leadQty', label: 'Material carried', type: 'number', value: 0, unit: 'cum', group: G2, min: 0, help: 'Only if lead is not already in your item rates.' },
      { id: 'leadKm', label: 'Lead distance', type: 'number', value: 0, unit: 'km', group: G2, min: 0 },
      { id: 'leadRate', label: 'Carriage rate', type: 'number', value: 10, unit: '₹/cum-km', group: G2, min: 0, help: EX },
      { id: 'ohPct', label: 'Overheads', type: 'number', value: 7.5, unit: '%', group: G3, min: 0, help: 'CPWD uses 15% combined overheads + profit — split 7.5 + 7.5 here; edit.' },
      { id: 'profitPct', label: 'Contractor profit', type: 'number', value: 7.5, unit: '%', group: G3, min: 0 },
      { id: 'cessPct', label: 'Labour (BOCW) cess', type: 'number', value: 1, unit: '%', group: G3, min: 0, help: '1% under the BOCW Welfare Cess Act, 1996.' },
      { id: 'gstPct', label: 'GST (works contract)', type: 'number', value: 18, unit: '%', group: G3, min: 0 },
      { id: 'estimate', label: 'Estimated cost put to tender', type: 'number', value: 0, unit: '₹', group: G3, min: 0, help: 'From the NIT.' },
      { id: 'estBasis', label: 'Estimate is', type: 'select', options: [['incl', 'Inclusive of GST'], ['ex', 'Exclusive of GST']], value: 'incl', group: G3, help: 'Compare like with like — check the NIT / BOQ.' }
    ],
    presets: {
      'Bituminous road (BC overlay)': { earthQty: 0, gsbQty: 0, wmmQty: 0, bitQty: 400, bitUnit: 't', bitPct: 5.5, concQty: 0, kerbQty: 0, manDays: 150, jcbHrs: 0, rollerHrs: 60, paverHrs: 40, tipperHrs: 80 },
      'WMM + GSB rural road': { earthQty: 1500, gsbQty: 900, wmmQty: 750, bitQty: 0, concQty: 0, kerbQty: 0, manDays: 400, jcbHrs: 80, rollerHrs: 100, paverHrs: 0, tipperHrs: 150 },
      'CC road (village)': { earthQty: 200, gsbQty: 150, wmmQty: 0, bitQty: 0, concQty: 180, cementBags: 8, steelKg: 0, kerbQty: 0, manDays: 500, jcbHrs: 20, rollerHrs: 20, paverHrs: 0, tipperHrs: 40 },
      'RCC drain + kerb': { earthQty: 300, gsbQty: 0, wmmQty: 0, bitQty: 0, concQty: 120, cementBags: 8, steelKg: 80, kerbQty: 500, manDays: 600, jcbHrs: 50, rollerHrs: 0, paverHrs: 0, tipperHrs: 30 }
    },
    compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('road-work-cost-calculator', def); }
})();
