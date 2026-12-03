/* Building construction cost estimator — plinth-area or item-wise (see tools/README.md). */
(function () {
  'use strict';

  var SQFT_PER_SQM = 10.7639;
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
  function bar(share) {
    var n = Math.max(0, Math.min(10, Math.round(share * 10))), s = '', i;
    for (i = 0; i < 10; i++) s += i < n ? '█' : '░';
    return s;
  }

  var ITEMS = [
    ['exc', 'Excavation', 'cum', 300],
    ['pcc', 'PCC', 'cum', 6500],
    ['rcc', 'RCC (incl. steel & shuttering)', 'cum', 14000],
    ['brick', 'Brickwork', 'cum', 7500],
    ['plaster', 'Plaster', 'sq m', 350],
    ['floor', 'Flooring', 'sq m', 1400],
    ['paint', 'Painting', 'sq m', 150],
    ['doors', 'Doors & windows', 'sq m', 6000]
  ];
  var SERVICES = [['elec', 'Electrical'], ['plumb', 'Plumbing & sanitary'], ['fire', 'Fire fighting'], ['lift', 'Lift']];

  function compute(v) {
    v = v || {};
    var warnings = [], good = [], notes = [], rows = [], parts = [];
    var mode = v.mode === 'item' ? 'item' : 'plinth';
    var area = pos(v.area);
    var base = 0;

    if (mode === 'plinth') {
      base = area * pos(v.plinthRate);
      parts.push(['Building (plinth area × rate)', base]);
    } else {
      ITEMS.forEach(function (it) {
        var amt = pos(v[it[0] + 'Qty']) * pos(v[it[0] + 'Rate']);
        base += amt; if (amt) parts.push([it[1], amt]);
      });
    }
    var services = 0;
    SERVICES.forEach(function (s) {
      var amt = base * pos(v[s[0] + 'Pct']) / 100;
      services += amt; if (amt) parts.push([s[1], amt]);
    });
    var sub = base + services;
    var contingency = sub * pos(v.contPct) / 100;
    var ohp = sub * pos(v.ohpPct) / 100;
    var beforeCess = sub + contingency + ohp;
    var cess = beforeCess * pos(v.cessPct) / 100;
    var exGst = beforeCess + cess;
    var gst = exGst * pos(v.gstPct) / 100;
    var total = exGst + gst;
    if (contingency) parts.push(['Contingencies', contingency]);
    if (ohp) parts.push(['Overheads & profit', ohp]);
    if (cess) parts.push(['Labour cess', cess]);
    if (gst) parts.push(['GST', gst]);

    var perSqm = area > 0 ? total / area : null;
    var perSqft = perSqm !== null ? perSqm / SQFT_PER_SQM : null;
    var est = pos(v.estimate);
    var compareBid = v.estBasis === 'ex' ? exGst : total;
    var vsEst = est > 0 && compareBid > 0 ? (compareBid - est) / est * 100 : null;

    parts.forEach(function (p) { rows.push([p[0], inr(p[1])]); });
    rows.push(['Cost before GST', inr(exGst), 'strong']);
    rows.push(['Total cost incl. GST', inr(total), 'strong']);
    rows.push(['Cost per sq m (built-up)', perSqm === null ? '—' : inr(perSqm), 'strong']);
    rows.push(['Cost per sq ft', perSqft === null ? '—' : inr(perSqft)]);
    if (total > 0) parts.forEach(function (p) { rows.push([p[0] + ' share', bar(p[1] / total) + ' ' + pct(p[1] / total * 100), 'sub']); });
    if (est > 0) rows.push(['Estimated cost put to tender', inr(est)]);
    if (vsEst !== null) rows.push(['Your cost vs estimate', vsEst >= 0 ? pct(vsEst) + ' above' : pct(-vsEst) + ' below', 'strong']);

    if (area <= 0) warnings.push('Enter the built-up area to get the cost per sq m / sq ft' + (mode === 'plinth' ? ' and the plinth-area estimate.' : '.'));
    if (base <= 0) warnings.push(mode === 'plinth' ? 'Enter the plinth-area rate per sq m.' : 'Enter quantities and rates for the items.');
    if (vsEst !== null && vsEst < -15) warnings.push('You are ' + pct(-vsEst) + ' below the estimate — abnormally low bids may need justification or extra performance security. Check the NIT / guidelines.');
    else if (vsEst !== null && vsEst > 0) warnings.push('You are ' + pct(vsEst) + ' above the estimate — bids above the estimate are often negotiated or rejected.');
    else if (vsEst !== null) good.push('You are ' + pct(-vsEst) + ' below the estimate.');

    notes.push(mode === 'plinth'
      ? 'Plinth-area rate: take it from the latest CPWD Plinth Area Rates (with the cost index for your city) or your state PWD — rates change every revision.'
      : 'Item rates: take them from your state SOR / CPWD DSR or your own rate analysis. Pre-filled rates are examples only.');
    notes.push('Service add-ons (electrical, plumbing, fire, lift) are typical percentages of the building cost — editable; replace with your department’s norms.');
    notes.push('SOR / DSR / PAR rates usually already include contractor overheads + profit (CPWD: 15%) — add overheads & profit only if your rates are bare costs.');
    notes.push('Labour cess: 1% of cost of construction under the BOCW Welfare Cess Act, 1996. GST on works contract for government buildings is generally 18% — confirm the rate for your case with your CA.');

    return {
      total: { label: 'Estimated building cost', value: inr(total), sub: 'incl. GST' + (perSqm !== null ? ' · ' + inr(perSqm) + '/sq m · ' + inr(perSqft) + '/sq ft' : '') },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { mode: mode, base: base, services: services, contingency: contingency, ohp: ohp, cess: cess, exGst: exGst, gst: gst, total: total, perSqm: perSqm, perSqft: perSqft, vsEst: vsEst }
    };
  }

  var G0 = 'Estimate type', G1 = 'Plinth-area estimate', G2 = 'Item-wise estimate', G3 = 'Services (typical % — editable)', G4 = 'Add-ons, taxes & estimate';
  var fields = [
    { id: 'mode', label: 'Estimate by', type: 'select', options: [['plinth', 'Quick plinth-area rate'], ['item', 'Item-wise quantities']], value: 'plinth', group: G0 },
    { id: 'area', label: 'Built-up (plinth) area', type: 'number', value: 500, unit: 'sq m', group: G0, min: 0 },
    { id: 'plinthRate', label: 'Plinth-area rate', type: 'number', value: 25000, unit: '₹/sq m', group: G1, min: 0, help: 'Example – take from CPWD Plinth Area Rates × cost index, or your local rate.' }
  ];
  ITEMS.forEach(function (it) {
    fields.push({ id: it[0] + 'Qty', label: it[1] + ' quantity', type: 'number', value: 0, unit: it[2], group: G2, min: 0 });
    fields.push({ id: it[0] + 'Rate', label: it[1] + ' rate', type: 'number', value: it[3], unit: '₹/' + it[2], group: G2, min: 0, help: 'Example – replace with your SOR / DSR rate.' });
  });
  fields.push(
    { id: 'elecPct', label: 'Electrical', type: 'number', value: 12.5, unit: '% of building', group: G3, min: 0, help: 'Typical internal electrical installation — editable.' },
    { id: 'plumbPct', label: 'Plumbing & sanitary', type: 'number', value: 8, unit: '% of building', group: G3, min: 0, help: 'Typical — editable.' },
    { id: 'firePct', label: 'Fire fighting', type: 'number', value: 0, unit: '% of building', group: G3, min: 0, help: 'Typical 3–5% where required — editable.' },
    { id: 'liftPct', label: 'Lift', type: 'number', value: 0, unit: '% of building', group: G3, min: 0, help: 'Or enter 0 and add the lift quote separately.' },
    { id: 'contPct', label: 'Contingencies', type: 'number', value: 3, unit: '%', group: G4, min: 0 },
    { id: 'ohpPct', label: 'Overheads & profit', type: 'number', value: 0, unit: '%', group: G4, min: 0, help: '0 if your rates already include them (SOR/DSR/PAR do); CPWD norm is 15%.' },
    { id: 'cessPct', label: 'Labour (BOCW) cess', type: 'number', value: 1, unit: '%', group: G4, min: 0 },
    { id: 'gstPct', label: 'GST', type: 'number', value: 18, unit: '%', group: G4, min: 0 },
    { id: 'estimate', label: 'Estimated cost put to tender', type: 'number', value: 0, unit: '₹', group: G4, min: 0 },
    { id: 'estBasis', label: 'Estimate is', type: 'select', options: [['incl', 'Inclusive of GST'], ['ex', 'Exclusive of GST']], value: 'incl', group: G4 }
  );

  var def = {
    title: 'Building Construction Cost Estimator',
    fields: fields,
    presets: {
      'School block (plinth area)': { mode: 'plinth', area: 800, plinthRate: 24000, elecPct: 12.5, plumbPct: 8, firePct: 3, liftPct: 0, ohpPct: 0 },
      'Hostel G+3 with lift': { mode: 'plinth', area: 2400, plinthRate: 26000, elecPct: 12.5, plumbPct: 8, firePct: 4, liftPct: 3, ohpPct: 0 },
      'Small hall (item-wise)': { mode: 'item', area: 200, excQty: 150, pccQty: 20, rccQty: 70, brickQty: 90, plasterQty: 900, floorQty: 200, paintQty: 900, doorsQty: 40, elecPct: 10, plumbPct: 4, firePct: 0, liftPct: 0, ohpPct: 15 }
    },
    compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('building-cost-estimator', def); }
})();
