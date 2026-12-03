/* Manpower / Security / Housekeeping Rate Calculator — per-person monthly rate built up from the
   minimum wage and statutory contributions, with service charge and GST. Pure client-side maths. */
(function () {
  'use strict';

  function inr(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var neg = n < 0; n = Math.abs(n);
    return (neg ? '−₹' : '₹') + Math.round(n).toLocaleString('en-IN');
  }
  function big(n) {
    if (typeof TDTools !== 'undefined' && TDTools.inr) return TDTools.inr(n);
    return inr(n);
  }
  function num(x) { var v = parseFloat(x); return isFinite(v) ? v : 0; }
  function pos(x) { return Math.max(0, num(x)); }
  function bool(x) { return x === true || x === 'true' || x === 1 || x === '1' || x === 'on'; }
  function pct(n) { return (Math.round(n * 100) / 100) + '%'; }

  var CATS = { unskilled: 'Unskilled', semiskilled: 'Semi-skilled', skilled: 'Skilled', highly: 'Highly skilled' };

  var fields = [
    { id: 'category', label: 'Skill category', type: 'select', options: [['unskilled', 'Unskilled'], ['semiskilled', 'Semi-skilled'], ['skilled', 'Skilled'], ['highly', 'Highly skilled']], value: 'unskilled', group: 'Minimum wage', help: 'Pick the category the NIT / scope of work puts the post in, then enter that category\'s notified rate below.' },
    { id: 'basic', label: 'Minimum basic wage', type: 'number', value: 12000, unit: '₹/month', min: 0, group: 'Minimum wage', help: 'From the latest minimum wage notification for your category and area: Chief Labour Commissioner (clc.gov.in) for central-sphere work, or the State Labour Department for state work. Use the rate for the zone / area class of the work site. Example figure — replace it.' },
    { id: 'vda', label: 'VDA (Variable Dearness Allowance)', type: 'number', value: 0, unit: '₹/month', min: 0, group: 'Minimum wage', help: 'Revised every April and October in most notifications — use the VDA in force on the bid date. Enter 0 if the notified rate is all-inclusive.' },
    { id: 'wageBasis', label: 'Rates above are', type: 'select', options: [['month', 'Per month'], ['day', 'Per day']], value: 'month', group: 'Minimum wage', help: 'Daily rates are multiplied by working days.' },
    { id: 'paid', label: 'Wage you will actually pay (optional)', type: 'number', value: 0, unit: '₹/month', min: 0, group: 'Minimum wage', help: 'Leave 0 to pay exactly the minimum wage. Enter more if the NIT fixes a higher wage.' },
    { id: 'days', label: 'Working days per month', type: 'number', value: 26, unit: 'days', min: 0, group: 'Deployment' },
    { id: 'hours', label: 'Duty hours per day', type: 'number', value: 8, unit: 'hours', min: 0, group: 'Deployment', help: 'Hours beyond 8 a day are overtime at twice the ordinary rate (Minimum Wages / Factories law). 12-hour shifts add 4 hours OT daily.' },
    { id: 'persons', label: 'Number of persons', type: 'number', value: 10, min: 0, group: 'Deployment' },
    { id: 'relievers', label: 'Relievers / weekly-off cover', type: 'number', value: 0, unit: '%', min: 0, group: 'Deployment', help: 'For 24×7 posts one reliever per 6 persons (≈16.67%) covers the weekly off. 0 for day-shift posts.' },
    { id: 'epf', label: 'EPF applicable', type: 'checkbox', value: true, group: 'EPF' },
    { id: 'epfFull', label: 'EPF on full wage (no ceiling)', type: 'checkbox', value: false, group: 'EPF', help: 'Some NITs ask for EPF on the full wage. Otherwise 12% is on wage up to the ceiling.' },
    { id: 'epfCeiling', label: 'EPF wage ceiling', type: 'number', value: 15000, unit: '₹/month', min: 0, group: 'EPF', help: 'Statutory ceiling ₹15,000 (since Sept 2014). Edit if revised.' },
    { id: 'epfRate', label: 'Employer EPF + EPS', type: 'number', value: 12, unit: '%', min: 0, group: 'EPF' },
    { id: 'epfAdmin', label: 'EPF admin charges', type: 'number', value: 0.5, unit: '%', min: 0, group: 'EPF' },
    { id: 'edli', label: 'EDLI', type: 'number', value: 0.5, unit: '%', min: 0, group: 'EPF' },
    { id: 'esicMode', label: 'ESIC', type: 'select', options: [['auto', 'Auto (only if wage ≤ threshold)'], ['yes', 'Always apply'], ['no', 'Not applicable']], value: 'auto', group: 'ESIC', help: 'Use "Not applicable" for non-implemented areas.' },
    { id: 'esicThreshold', label: 'ESIC wage threshold', type: 'number', value: 21000, unit: '₹/month', min: 0, group: 'ESIC', help: '₹21,000 since Jan 2017 (₹25,000 for persons with disability). Edit if revised.' },
    { id: 'esicRate', label: 'Employer ESIC', type: 'number', value: 3.25, unit: '%', min: 0, group: 'ESIC' },
    { id: 'bonus', label: 'Statutory bonus', type: 'checkbox', value: true, group: 'Bonus & leave' },
    { id: 'bonusPct', label: 'Bonus rate', type: 'number', value: 8.33, unit: '%', min: 0, group: 'Bonus & leave', help: 'Minimum 8.33% under the Payment of Bonus Act; maximum 20%.' },
    { id: 'bonusFloor', label: 'Bonus calculation ceiling', type: 'number', value: 7000, unit: '₹/month', min: 0, group: 'Bonus & leave', help: 'Bonus is worked out on wage capped at ₹7,000 or the minimum wage, whichever is higher (Sec 12).' },
    { id: 'bonusElig', label: 'Bonus eligibility limit', type: 'number', value: 21000, unit: '₹/month', min: 0, group: 'Bonus & leave', help: 'Employees drawing up to ₹21,000/month are covered (Sec 2(13)).' },
    { id: 'leavePct', label: 'Leave & holiday reserve', type: 'number', value: 5, unit: '% of wage', min: 0, group: 'Bonus & leave', help: 'Paid national / festival holidays and earned leave as per the state Shops & Establishments Act or the NIT. E.g. 7 holidays + 15 days EL ≈ 7%.' },
    { id: 'gratuity', label: 'Gratuity provision', type: 'checkbox', value: false, group: 'Other statutory', help: '4.81% = 15 days ÷ 26 ÷ 12. Add if the NIT asks for it.' },
    { id: 'gratuityPct', label: 'Gratuity rate', type: 'number', value: 4.81, unit: '%', min: 0, group: 'Other statutory' },
    { id: 'lwf', label: 'Labour Welfare Fund (employer)', type: 'number', value: 0, unit: '₹/month', min: 0, group: 'Other statutory', help: 'State-specific; enter the monthly equivalent of the employer share (0 if your state has none).' },
    { id: 'uniform', label: 'Uniform, kit & equipment', type: 'number', value: 300, unit: '₹/month', min: 0, group: 'Other statutory', help: 'Uniform, shoes, torch / lathi, ID card — spread over the contract months.' },
    { id: 'service', label: 'Agency service charge', type: 'number', value: 5, unit: '%', min: 0, group: 'Rate', help: 'Your margin on the statutory cost. Many NITs fix a minimum — check it.' },
    { id: 'gst', label: 'GST', type: 'number', value: 18, unit: '%', min: 0, group: 'Rate', help: '18% for manpower / security services. RCM or exemptions may apply to some buyers — check the NIT.' }
  ];

  function withDefaults(v) {
    var o = {}; v = v || {};
    fields.forEach(function (f) { o[f.id] = (v[f.id] === undefined || v[f.id] === null) ? f.value : v[f.id]; });
    return o;
  }

  function compute(input) {
    var v = withDefaults(input);
    var days = pos(v.days), hours = pos(v.hours), persons = pos(v.persons);
    var mult = v.wageBasis === 'day' ? days : 1;
    var basic = pos(v.basic) * mult, vda = pos(v.vda) * mult;
    var minWage = basic + vda;                       // statutory minimum per month
    var paidIn = pos(v.paid);
    var wage = paidIn > 0 ? Math.max(paidIn, 0) : minWage;  // what is paid (basic + DA)
    var warnings = [], good = [], notes = [];
    if (paidIn > 0 && paidIn < minWage) warnings.push('The wage you entered (' + inr(paidIn) + ') is below the minimum wage (' + inr(minWage) + ').');

    // Overtime: hours beyond 8/day at twice the ordinary hourly rate.
    var otHours = Math.max(0, hours - 8);
    var ot = (days > 0) ? (wage / days / 8) * 2 * otHours * days : 0;

    // EPF
    var epfOn = bool(v.epf), epfFull = bool(v.epfFull), ceiling = pos(v.epfCeiling);
    var epfBase = epfOn ? (epfFull ? wage : Math.min(wage, ceiling)) : 0;
    var epf = epfBase * pos(v.epfRate) / 100;
    var epfAdmin = epfBase * pos(v.epfAdmin) / 100;
    var edliBase = epfOn ? Math.min(wage, ceiling) : 0;     // EDLI is always on wage up to the ceiling
    var edli = edliBase * pos(v.edli) / 100;

    // ESIC — coverage decided on wage (excluding overtime), contribution on wage + OT
    var thr = pos(v.esicThreshold);
    var esicOn = v.esicMode === 'yes' ? true : v.esicMode === 'no' ? false : wage <= thr;
    var esic = esicOn ? (wage + ot) * pos(v.esicRate) / 100 : 0;

    // Bonus — Payment of Bonus Act Sec 12: wage capped at max(₹7,000, minimum wage); eligible up to ₹21,000
    var bonusOn = bool(v.bonus), bonusEligible = wage <= pos(v.bonusElig);
    var bonusCap = Math.max(pos(v.bonusFloor), minWage);
    var bonusBase = bonusOn && bonusEligible ? Math.min(wage, bonusCap) : 0;
    var bonus = bonusBase * pos(v.bonusPct) / 100;

    var leave = wage * pos(v.leavePct) / 100;
    var gratuity = bool(v.gratuity) ? wage * pos(v.gratuityPct) / 100 : 0;
    var lwf = pos(v.lwf), uniform = pos(v.uniform);

    var perPerson = wage + ot + epf + epfAdmin + edli + esic + bonus + leave + gratuity + lwf + uniform;
    var relieverLoad = perPerson * pos(v.relievers) / 100;
    var floor = perPerson + relieverLoad;              // statutory floor, no service charge

    var scPct = num(v.service);
    var service = floor * scPct / 100;
    var exGst = floor + service;
    var gst = exGst * pos(v.gst) / 100;
    var rate = exGst + gst;
    var monthly = rate * persons, annual = monthly * 12;

    var rows = [
      ['Minimum wage (basic ' + inr(basic) + ' + VDA ' + inr(vda) + ')', inr(minWage), 'sub'],
      ['Wage paid', inr(wage)]
    ];
    if (ot > 0) rows.push(['Overtime (' + otHours + ' h/day at 2×)', inr(ot)]);
    if (epfOn) {
      rows.push(['EPF employer ' + pct(pos(v.epfRate)) + ' on ' + inr(epfBase), inr(epf)]);
      rows.push(['EPF admin ' + pct(pos(v.epfAdmin)), inr(epfAdmin), 'sub']);
      rows.push(['EDLI ' + pct(pos(v.edli)) + ' on ' + inr(edliBase), inr(edli), 'sub']);
    }
    rows.push(['ESIC employer ' + pct(pos(v.esicRate)) + (esicOn ? '' : ' — not applicable'), inr(esic)]);
    rows.push(['Bonus ' + pct(pos(v.bonusPct)) + ' on ' + inr(bonusBase), inr(bonus)]);
    rows.push(['Leave & holiday reserve ' + pct(pos(v.leavePct)), inr(leave)]);
    if (gratuity > 0) rows.push(['Gratuity ' + pct(pos(v.gratuityPct)), inr(gratuity)]);
    if (lwf > 0) rows.push(['Labour Welfare Fund', inr(lwf)]);
    rows.push(['Uniform & kit', inr(uniform)]);
    if (relieverLoad > 0) rows.push(['Reliever cover ' + pct(pos(v.relievers)), inr(relieverLoad)]);
    rows.push(['Statutory floor per person (no service charge)', inr(floor), 'strong']);
    rows.push(['Service charge ' + pct(scPct), inr(service)]);
    rows.push(['Rate per person excl. GST', inr(exGst)]);
    rows.push(['GST ' + pct(pos(v.gst)), inr(gst), 'sub']);
    rows.push(['Quoted rate per person incl. GST', inr(rate), 'strong']);
    rows.push(['Monthly contract value (' + persons + ' persons)', big(monthly), 'strong']);
    rows.push(['Annual contract value', big(annual)]);

    if (minWage <= 0) warnings.push('Enter the minimum basic wage + VDA from the latest notification.');
    if (scPct <= 0) {
      warnings.push('Service charge is ' + pct(scPct) + '. A nil or negative service charge means you are quoting at or below the statutory floor of ' + inr(floor) + ' per person — bids below this are liable to rejection as per court rulings. Check the NIT for a minimum service charge.');
    } else {
      good.push('Rate is ' + inr(service) + ' per person above the statutory floor of ' + inr(floor) + '. Check the NIT for any minimum service charge.');
    }
    if (v.esicMode === 'auto') {
      notes.push(esicOn ? 'ESIC applies because the wage (' + inr(wage) + ') is within the ' + inr(thr) + ' threshold.'
        : 'ESIC not added: wage (' + inr(wage) + ') is above the ' + inr(thr) + ' threshold — the worker then needs other medical cover.');
    }
    if (bonusOn && !bonusEligible) notes.push('Statutory bonus not added: wage is above the ' + inr(pos(v.bonusElig)) + ' eligibility limit of the Payment of Bonus Act.');
    if (bonusOn && bonusEligible && wage > bonusCap) notes.push('Bonus worked on ' + inr(bonusCap) + ' (the higher of ' + inr(pos(v.bonusFloor)) + ' and the minimum wage), not the full wage of ' + inr(wage) + ' — Payment of Bonus Act, Sec 12.');

    notes.push('EPF: employer 12% (3.67% EPF + 8.33% EPS) on wage up to the ₹15,000 ceiling, plus 0.5% admin charges and 0.5% EDLI (EPF & MP Act, 1952). Ceilings are editable.');
    notes.push('ESIC: employer 3.25% (employee 0.75%, deducted from wage) where wage ≤ ₹21,000 — ESI Act, 1948, rates from 1 July 2019.');
    notes.push('Bonus: minimum 8.33%, maximum 20%, on wage capped at ₹7,000 or the scheduled minimum wage, whichever is higher, for employees drawing up to ₹21,000 — Payment of Bonus Act, 1965 (as amended 2015).');
    notes.push('Gratuity 4.81% = 15 days ÷ 26 working days ÷ 12 months (Payment of Gratuity Act, 1972). Overtime at twice the ordinary rate beyond 8 hours a day.');
    notes.push('Minimum wages and VDA differ by state, zone, category and date — always take them from the current notification. GST 18% on manpower supply; RCM / exemptions for some government buyers vary — check the NIT.');

    return {
      total: { label: 'Quoted rate per person (incl. GST)', value: inr(rate), sub: 'Floor ' + inr(floor) + ' · ' + persons + ' persons ' + big(monthly) + '/month' },
      rows: rows, warnings: warnings, good: good, notes: notes,
      raw: { minWage: minWage, wage: wage, ot: ot, epfBase: epfBase, epf: epf, epfAdmin: epfAdmin, edli: edli,
        esicApplies: esicOn, esic: esic, bonusBase: bonusBase, bonus: bonus, leave: leave, gratuity: gratuity,
        perPerson: perPerson, relieverLoad: relieverLoad, floor: floor, service: service, exGst: exGst,
        gst: gst, rate: rate, monthly: monthly, annual: annual, category: CATS[v.category] || '' }
    };
  }

  var def = {
    title: 'Manpower / Security / Housekeeping Rate Calculator',
    fields: fields,
    presets: {
      'Security guard (unskilled)': { category: 'unskilled', hours: 8, relievers: 16.67, uniform: 400, gratuity: false },
      'Housekeeping (unskilled)': { category: 'unskilled', hours: 8, relievers: 0, uniform: 250, gratuity: false },
      'Data entry operator (semi-skilled)': { category: 'semiskilled', hours: 8, relievers: 0, uniform: 0, gratuity: false },
      'Driver (skilled)': { category: 'skilled', hours: 8, relievers: 0, uniform: 300, gratuity: false }
    },
    compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('manpower-rate-calculator', def); }
})();
