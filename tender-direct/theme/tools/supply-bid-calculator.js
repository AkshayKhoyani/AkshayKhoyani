/* Supply Bid Price Calculator — quote price for goods from ex-works cost, logistics, provisions,
   overheads, margin, interest cost of late payment and LD risk. Pure client-side maths. */
(function () {
  'use strict';

  function inr(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var neg = n < 0; n = Math.abs(n);
    return (neg ? '−₹' : '₹') + (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  function big(n) {
    if (typeof TDTools !== 'undefined' && TDTools.inr) return TDTools.inr(n);
    return inr(Math.round(n));
  }
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function pos(x) { return Math.max(0, num(x)); }
  function pct(n) { return (Math.round(n * 100) / 100) + '%'; }

  var fields = [
    { id: 'unitCost', label: 'Unit cost (ex-works)', type: 'number', value: 1000, unit: '₹', min: 0, group: 'Item', help: 'Your purchase / manufacturing cost per unit, before GST.' },
    { id: 'qty', label: 'Quantity', type: 'number', value: 100, min: 0, group: 'Item' },
    { id: 'gst', label: 'GST rate', type: 'select', options: [['0', '0%'], ['5', '5%'], ['12', '12%'], ['18', '18%'], ['28', '28%']], value: '18', group: 'Item', help: 'Check the HSN code of the item on the CBIC GST rate schedule (cbic-gst.gov.in) — rates are revised by the GST Council.' },
    { id: 'freightMode', label: 'Freight entered as', type: 'select', options: [['unit', 'Per unit'], ['lump', 'Lump sum for the order']], value: 'unit', group: 'Delivery' },
    { id: 'freight', label: 'Freight', type: 'number', value: 20, unit: '₹', min: 0, group: 'Delivery', help: 'To the consignee\'s site (FOR destination is the usual GeM / tender term).' },
    { id: 'packaging', label: 'Packaging per unit', type: 'number', value: 10, unit: '₹', min: 0, group: 'Delivery' },
    { id: 'insurancePct', label: 'Transit insurance', type: 'number', value: 0.5, unit: '% of value', min: 0, group: 'Delivery', help: 'On ex-works cost + packaging + freight.' },
    { id: 'install', label: 'Installation / commissioning (lump sum)', type: 'number', value: 0, unit: '₹', min: 0, group: 'Delivery' },
    { id: 'warrantyPct', label: 'Warranty provision', type: 'number', value: 2, unit: '% of unit cost', min: 0, group: 'Provisions', help: 'Expected cost of replacements / service visits during the warranty.' },
    { id: 'overheadsPct', label: 'Overheads', type: 'number', value: 5, unit: '%', min: 0, group: 'Provisions', help: 'Office, staff, bid costs — on direct cost.' },
    { id: 'ldPct', label: 'LD / penalty risk (optional)', type: 'number', value: 0, unit: '% of price', min: 0, group: 'Provisions', help: 'Expected liquidated damages for late delivery. Contracts often cap LD at 10%.' },
    { id: 'paymentDays', label: 'Payment expected after', type: 'number', value: 30, unit: 'days', min: 0, group: 'Finance', help: 'GeM mandates payment within 10 days of CRAC; other buyers often take 30–90 days.' },
    { id: 'capitalRate', label: 'Your cost of capital', type: 'number', value: 12, unit: '% p.a.', min: 0, group: 'Finance', help: 'Interest on your working capital (CC / OD rate).' },
    { id: 'marginPct', label: 'Margin', type: 'number', value: 10, unit: '% on cost', min: 0, group: 'Finance' },
    { id: 'localContent', label: 'Local content (Make in India)', type: 'number', value: 0, unit: '%', min: 0, group: 'Make in India', help: 'Info only — as self-certified under the PPP-MII Order. Item-specific notifications may set higher thresholds.' }
  ];

  function withDefaults(v) {
    var o = {}; v = v || {};
    fields.forEach(function (f) { o[f.id] = (v[f.id] === undefined || v[f.id] === null) ? f.value : v[f.id]; });
    return o;
  }

  function compute(input) {
    var v = withDefaults(input);
    var qty = pos(v.qty), unitCost = pos(v.unitCost), gstPct = pos(v.gst);
    var warnings = [], good = [], notes = [];
    var freightPU = v.freightMode === 'lump' ? (qty > 0 ? pos(v.freight) / qty : 0) : pos(v.freight);
    var packaging = pos(v.packaging);
    var insurance = (unitCost + packaging + freightPU) * pos(v.insurancePct) / 100;
    var installPU = qty > 0 ? pos(v.install) / qty : 0;
    var warranty = unitCost * pos(v.warrantyPct) / 100;
    var direct = unitCost + packaging + freightPU + insurance + installPU + warranty;
    var overheads = direct * pos(v.overheadsPct) / 100;
    var finance = (direct + overheads) * pos(v.capitalRate) / 100 * pos(v.paymentDays) / 365;
    var cost = direct + overheads + finance;            // full cost per unit before LD and margin
    var ld = Math.min(pos(v.ldPct), 99) / 100;
    var margin = pos(v.marginPct) / 100;
    var price = cost * (1 + margin) / (1 - ld);           // unit price ex-GST
    var ldProvision = price * ld;
    var profitPU = price - cost - ldProvision;            // = cost × margin
    var breakEven = cost / (1 - ld);
    var priceInc = price * (1 + gstPct / 100);
    var totalEx = price * qty, totalInc = priceInc * qty, profit = profitPU * qty;
    var profitPctPrice = price > 0 ? profitPU / price * 100 : 0;

    var rows = [
      ['Ex-works cost', inr(unitCost)],
      ['Packaging', inr(packaging), 'sub'],
      ['Freight per unit', inr(freightPU), 'sub'],
      ['Transit insurance ' + pct(pos(v.insurancePct)), inr(insurance), 'sub'],
      ['Installation per unit', inr(installPU), 'sub'],
      ['Warranty provision ' + pct(pos(v.warrantyPct)), inr(warranty), 'sub'],
      ['Overheads ' + pct(pos(v.overheadsPct)), inr(overheads), 'sub'],
      ['Interest for ' + pos(v.paymentDays) + ' days @ ' + pct(pos(v.capitalRate)) + ' p.a.', inr(finance), 'sub'],
      ['Full cost per unit', inr(cost), 'strong']
    ];
    if (ld > 0) rows.push(['LD risk provision ' + pct(ld * 100), inr(ldProvision), 'sub']);
    rows.push(['Margin ' + pct(margin * 100) + ' on cost', inr(profitPU), 'sub']);
    rows.push(['Unit price excl. GST', inr(price), 'strong']);
    rows.push(['GST ' + pct(gstPct), inr(price * gstPct / 100), 'sub']);
    rows.push(['Unit price incl. GST', inr(priceInc), 'strong']);
    rows.push(['Total bid value excl. GST (' + qty + ' units)', big(totalEx)]);
    rows.push(['Total bid value incl. GST', big(totalInc), 'strong']);
    rows.push(['Profit', big(profit) + ' (' + pct(profitPctPrice) + ' of price)']);
    rows.push(['Break-even unit price excl. GST', inr(breakEven)]);

    if (qty <= 0) warnings.push('Enter the quantity — lump-sum freight and installation cannot be spread over zero units.');
    if (unitCost <= 0) warnings.push('Enter the ex-works unit cost.');
    if (margin <= 0) warnings.push('Zero margin: you only recover cost. Any delay or rejection makes the order loss-making.');
    if (pos(v.ldPct) >= 100) warnings.push('LD risk is capped at 99% for the calculation.');

    var lc = pos(v.localContent), cls;
    if (lc >= 50) cls = 'Class-I local supplier (local content ≥ 50%)';
    else if (lc >= 20) cls = 'Class-II local supplier (local content ≥ 20% and < 50%)';
    else cls = 'Non-local supplier (local content < 20%)';
    if (lc >= 50) good.push('Make in India: ' + cls + ' — eligible for purchase preference where the bid document applies the PPP-MII Order.');
    else notes.push('Make in India: ' + cls + '. Some tenders are open only to Class-I / Class-II suppliers.');

    notes.push('Make in India thresholds as per the Public Procurement (Preference to Make in India) Order, 2017 as amended (PPP-MII Order): Class-I ≥ 50%, Class-II ≥ 20% local content. Nodal ministries can notify higher thresholds for specific items.');
    notes.push('Price = full cost × (1 + margin) ÷ (1 − LD risk). Break-even is the price at zero margin. Interest cost = (direct cost + overheads) × rate × days ÷ 365.');
    notes.push('GST rate depends on the HSN code and is revised from time to time — confirm it before quoting. Quote GST separately if the BoQ asks for it.');

    return {
      total: { label: 'Unit price excl. GST', value: inr(price), sub: 'Incl. GST ' + inr(priceInc) + ' · total ' + big(totalInc) },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { freightPU: freightPU, insurance: insurance, installPU: installPU, warranty: warranty, direct: direct,
        overheads: overheads, finance: finance, cost: cost, price: price, priceInc: priceInc, totalEx: totalEx,
        totalInc: totalInc, profitPU: profitPU, profit: profit, profitPct: profitPctPrice, breakEven: breakEven,
        ldProvision: ldProvision, miiClass: lc >= 50 ? 'I' : lc >= 20 ? 'II' : 'non-local' }
    };
  }

  var def = { title: 'Supply Bid Price Calculator', fields: fields, compute: compute };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('supply-bid-calculator', def); }
})();
