/* Tender Eligibility Checker — custom tool (see tools/README.md). */
(function () {
  'use strict';

  var RULES = {
    std: { label: 'Any one of: 3 works ≥ 40% / 2 works ≥ 50% / 1 work ≥ 80% of estimated cost', opts: [[3, 40], [2, 50], [1, 80]] },
    '3x40': { label: '3 similar works, each ≥ 40% of estimated cost', opts: [[3, 40]] },
    '2x50': { label: '2 similar works, each ≥ 50% of estimated cost', opts: [[2, 50]] },
    '1x80': { label: '1 similar work ≥ 80% of estimated cost', opts: [[1, 80]] },
    custom: { label: 'Custom: N works each ≥ X% of estimated cost', opts: null }
  };
  var REGS = [['gst', 'GST registration'], ['pan', 'PAN'], ['udyam', 'Udyam (MSME) registration'], ['epf', 'EPF registration'],
    ['esic', 'ESIC registration'], ['iso', 'ISO certification'], ['contractor', 'Contractor registration of required class'], ['oem', 'OEM authorisation']];

  /* ---------- pure helpers (exported for tests) ---------- */
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function blank(v) { return v === undefined || v === null || String(v).trim() === ''; }
  function dayNum(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null;
  }
  function minusYears(iso, years) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); if (!m) return null;
    var y = +m[1] - Math.floor(+years || 0), mo = m[2], d = m[3];
    if (mo === '02' && d === '29' && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0)) d = '28';
    return y + '-' + mo + '-' + d;
  }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function rs(n) { return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0)); }

  /** Average of the latest `years` turnovers (list is latest year first; blanks count as 0). */
  function avgTurnover(list, years) {
    var n = Math.max(1, Math.floor(num(years) || 1)), sum = 0, missing = 0;
    for (var i = 0; i < n; i++) { var v = list && list[i]; if (blank(v)) missing++; sum += num(v); }
    return { avg: sum / n, years: n, missing: missing };
  }

  /**
   * Similar-work rule: each option [count, pct] passes when at least `count` works, completed within
   * [refDate − years, refDate] (inclusive), each have value ≥ pct% of estCost. Any passing option passes the rule.
   */
  function evalExperience(works, estCost, ruleKey, years, refDate, custom) {
    var rule = RULES[ruleKey] || RULES.std, opts = rule.opts;
    if (!opts) opts = [[Math.max(1, Math.floor(num(custom && custom.count) || 1)), num(custom && custom.pct)]];
    var to = refDate || todayISO(), from = minusYears(to, years || 7), tN = dayNum(to), fN = dayNum(from);
    var inWin = [], skipped = [];
    (works || []).forEach(function (w, i) {
      var d = dayNum(w.date);
      if (blank(w.value) && blank(w.date)) return;   // empty row
      if (d === null) skipped.push({ i: i, why: 'no completion date' });
      else if (d < fN) skipped.push({ i: i, why: 'completed before ' + from });
      else if (d > tN) skipped.push({ i: i, why: 'completion date after ' + to });
      else inWin.push(i);
    });
    var res = opts.map(function (o) {
      var count = o[0], pct = o[1], q = inWin.filter(function (i) { return num(works[i].value) * 100 >= pct * num(estCost); });
      return { count: count, pct: pct, threshold: pct * num(estCost) / 100, qualifying: q, pass: num(estCost) > 0 && q.length >= count };
    });
    return { pass: res.some(function (r) { return r.pass; }), options: res, from: from, to: to, inWindow: inWin, skipped: skipped };
  }

  function evaluate(a, h) {
    a = a || {}; h = h || {};
    var crit = [], missing = [], docs = [], areg = a.regs || {}, hreg = h.regs || {};
    var relaxOK = !!a.exemptionAllowed && (!!h.mse || !!h.startup), who = h.startup ? 'startup' : 'MSE';
    function add(key, label, status, reason) { crit.push({ key: key, label: label, status: status, reason: reason }); }

    if (num(a.turnoverMin) > 0) {
      var t = avgTurnover(h.turnovers || [], a.turnoverYears || 3), ok = t.avg >= num(a.turnoverMin);
      var why = 'Your average over the last ' + t.years + ' year(s) is ' + rs(t.avg) + ' against ' + rs(a.turnoverMin) + ' required' +
        (ok ? '.' : ' — short by ' + rs(num(a.turnoverMin) - t.avg) + '.') + (t.missing ? ' (' + t.missing + ' year(s) left blank were counted as ₹0.)' : '');
      if (ok) { add('turnover', 'Average annual turnover', 'go', why); docs.push('CA certificate of turnover (with UDIN) for the last ' + t.years + ' financial year(s), plus audited balance sheets'); }
      else if (relaxOK) { add('turnover', 'Average annual turnover', 'relaxed', why + ' Relaxation for ' + who + 's is claimed — valid only because you said the NIT allows it.'); docs.push(h.startup ? 'DPIIT startup recognition certificate' : 'Udyam registration certificate'); }
      else add('turnover', 'Average annual turnover', 'nogo', why);
    }

    if (num(a.estCost) > 0) {
      var x = evalExperience(h.works || [], a.estCost, a.rule, a.expYears || 7, a.refDate, { count: a.customCount, pct: a.customPct });
      var parts = x.options.map(function (o) { return o.count + ' × ≥ ' + rs(o.threshold) + ' (' + o.pct + '%): ' + o.qualifying.length + ' found' + (o.pass ? ' ✓' : ''); });
      var why2 = 'Window ' + x.from + ' to ' + x.to + '. ' + parts.join('; ') + '.' + (x.skipped.length ? ' ' + x.skipped.length + ' work(s) outside the window or undated were ignored.' : '');
      if (x.pass) {
        var best = x.options.filter(function (o) { return o.pass; })[0];
        add('experience', 'Similar work experience', 'go', why2);
        docs.push('Work orders + completion certificates for work(s) #' + best.qualifying.slice(0, best.count).map(function (i) { return i + 1; }).join(', #'));
      } else if (relaxOK) add('experience', 'Similar work experience', 'relaxed', why2 + ' Prior-experience relaxation for ' + who + 's is claimed — valid only if the NIT allows it.');
      else add('experience', 'Similar work experience', 'nogo', why2);
    }

    if (a.networthPositive) {
      if (blank(h.networth)) add('networth', 'Positive net worth', 'nogo', 'Enter your net worth from the latest audited balance sheet.');
      else if (num(h.networth) > 0) { add('networth', 'Positive net worth', 'go', 'Net worth ' + rs(h.networth) + ' is positive.'); docs.push('Net worth certificate from a CA / latest audited balance sheet'); }
      else add('networth', 'Positive net worth', 'nogo', 'Net worth ' + rs(h.networth) + ' is not positive.');
    }

    if (num(a.solvencyMin) > 0) {
      if (num(h.solvency) >= num(a.solvencyMin)) { add('solvency', 'Solvency', 'go', 'Bank solvency ' + rs(h.solvency) + ' meets ' + rs(a.solvencyMin) + '.'); docs.push('Bank solvency certificate (check the validity period the NIT asks)'); }
      else { add('solvency', 'Solvency', 'nogo', 'Need a solvency certificate of ' + rs(a.solvencyMin) + '; you have ' + rs(h.solvency) + '.'); missing.push('Solvency certificate of at least ' + rs(a.solvencyMin)); }
    }

    REGS.forEach(function (r) {
      if (!areg[r[0]]) return;
      var label = r[1] + (r[0] === 'contractor' && a.contractorClass ? ' (' + a.contractorClass + ')' : '');
      if (hreg[r[0]]) { add('reg-' + r[0], label, 'go', 'You have it — attach a copy.'); docs.push(label + ' — copy'); }
      else { add('reg-' + r[0], label, 'nogo', 'Required by the tender; you have not ticked it.'); missing.push(label); }
    });

    var nogo = crit.filter(function (c) { return c.status === 'nogo'; }).length, relaxed = crit.filter(function (c) { return c.status === 'relaxed'; }).length;
    return { criteria: crit, missing: missing, docs: docs, verdict: !crit.length ? 'incomplete' : nogo ? 'nogo' : relaxed ? 'go-relaxed' : 'go', nogo: nogo, relaxed: relaxed };
  }

  /* ---------- UI ---------- */
  var DEFAULTS = {
    a: { turnoverMin: '', turnoverYears: '3', estCost: '', rule: 'std', customCount: '2', customPct: '50', expYears: '7', refDate: '', networthPositive: false, solvencyMin: '', regs: { gst: true, pan: true }, contractorClass: '', exemptionAllowed: false },
    h: { turnovers: ['', '', ''], works: [{ name: '', value: '', date: '' }], networth: '', solvency: '', regs: {}, mse: false, startup: false }
  };

  function render(root, TD) {
    var esc = TD.esc, KEY = 'tdtool:tender-eligibility-checker';
    var st = TD.store(KEY) || JSON.parse(JSON.stringify(DEFAULTS));
    st.a = st.a || JSON.parse(JSON.stringify(DEFAULTS.a)); st.h = st.h || JSON.parse(JSON.stringify(DEFAULTS.h));
    st.a.regs = st.a.regs || {}; st.h.regs = st.h.regs || {}; st.h.turnovers = st.h.turnovers || ['', '', ''];
    if (!st.h.works || !st.h.works.length) st.h.works = [{ name: '', value: '', date: '' }];
    if (!st.a.refDate) st.a.refDate = todayISO();

    function field(side, id, label, type, val, extra, help) {
      var fid = 'tt-tec-' + side + '-' + id;
      return '<label class="tt-f" for="' + fid + '"><span>' + esc(label) + '</span><span class="tt-in"><input type="' + type + '" id="' + fid + '" data-' + side + '="' + id + '" value="' + esc(val) + '"' + (extra || '') + '></span>' + (help ? '<small class="tt-help">' + esc(help) + '</small>' : '') + '</label>';
    }
    function money(side, id, label, val, help) { return field(side, id, label, 'number', val, ' min="0" step="any" inputmode="decimal"', help); }
    function check(side, id, label, on) {
      var fid = 'tt-tec-' + side + '-' + id;
      return '<label class="tt-f tt-check" for="' + fid + '"><input type="checkbox" id="' + fid + '" data-' + side + '="' + id + '"' + (on ? ' checked' : '') + '> <span>' + esc(label) + '</span></label>';
    }
    function regBoxes(side, regs) { return REGS.map(function (r) { return check(side, r[0], r[1], regs[r[0]]); }).join(''); }
    var a = st.a, h = st.h;

    root.innerHTML = '<div class="tt-x"><div class="tt-x-cols">' +
      '<div class="tt-x-box" data-side="a"><h3>Tender asks</h3>' +
        money('a', 'turnoverMin', 'Minimum average annual turnover (₹)', a.turnoverMin) +
        '<label class="tt-f" for="tt-tec-a-turnoverYears"><span>Averaged over</span><select id="tt-tec-a-turnoverYears" data-a="turnoverYears">' +
          ['1', '2', '3'].map(function (y) { return '<option value="' + y + '"' + (String(a.turnoverYears) === y ? ' selected' : '') + '>Last ' + y + ' financial year' + (y === '1' ? '' : 's') + '</option>'; }).join('') + '</select></label>' +
        money('a', 'estCost', 'Estimated cost of the work / tender value (₹)', a.estCost) +
        '<label class="tt-f" for="tt-tec-a-rule"><span>Similar-work rule</span><select id="tt-tec-a-rule" data-a="rule">' +
          Object.keys(RULES).map(function (k) { return '<option value="' + k + '"' + (a.rule === k ? ' selected' : '') + '>' + esc(RULES[k].label) + '</option>'; }).join('') + '</select></label>' +
        '<div class="tt-x-fields" data-o="custom">' + field('a', 'customCount', 'No. of works (N)', 'number', a.customCount, ' min="1" step="1"') + field('a', 'customPct', 'Each ≥ % of est. cost (X)', 'number', a.customPct, ' min="0" step="any"') + '</div>' +
        '<div class="tt-x-fields">' + field('a', 'expYears', 'Completed in the last (years)', 'number', a.expYears, ' min="1" step="1"') +
          field('a', 'refDate', 'Counted back from', 'date', a.refDate, '', 'Usually the last day of the month before bids are invited, or the bid due date — as the NIT says.') + '</div>' +
        check('a', 'networthPositive', 'Net worth must be positive', a.networthPositive) +
        money('a', 'solvencyMin', 'Solvency certificate of at least (₹)', a.solvencyMin, 'Leave blank if not asked.') +
        '<p class="tt-help"><b>Registrations / documents required</b></p>' + regBoxes('ar', a.regs) +
        field('a', 'contractorClass', 'Class of contractor registration (if asked)', 'text', a.contractorClass) +
        check('a', 'exemptionAllowed', 'NIT allows MSE / startup relaxation of turnover & experience', a.exemptionAllowed) +
      '</div>' +
      '<div class="tt-x-box" data-side="h"><h3>You have</h3>' +
        '<p class="tt-help"><b>Annual turnover (latest financial year first)</b></p><div class="tt-x-fields">' +
          ['Latest FY', 'Previous FY', 'FY before that'].map(function (l, i) { return field('h', 't' + i, l + ' (₹)', 'number', h.turnovers[i], ' min="0" step="any" inputmode="decimal"'); }).join('') + '</div>' +
        '<p class="tt-help"><b>Completed similar works</b> (value as per completion certificate)</p><div data-o="works"></div>' +
        '<div class="tt-x-acts"><button type="button" data-act="addwork">＋ Add work</button></div>' +
        '<div class="tt-x-fields">' + field('h', 'networth', 'Net worth (₹, latest audited)', 'number', h.networth, ' step="any" inputmode="decimal"') +
          money('h', 'solvency', 'Solvency you can get (₹)', h.solvency) + '</div>' +
        '<p class="tt-help"><b>Registrations / documents you have</b></p>' + regBoxes('hr', h.regs) +
        check('h', 'mse', 'We are a micro / small enterprise (Udyam)', h.mse) + check('h', 'startup', 'We are a DPIIT-recognised startup', h.startup) +
      '</div></div>' +
      '<div class="tt-x-box" aria-live="polite" data-o="result"></div>' +
      '<div class="tt-x-acts tt-x-noprint"><button type="button" data-act="print">🖨 Print / PDF</button><button type="button" data-act="reset">↺ Reset</button></div>' +
      '<p class="tt-disclaimer">Indicative check only. The NIT\'s own definitions (similar work, financial years, updated value of past works, joint-venture rules) prevail. Relaxations for MSEs / startups apply only if the NIT expressly allows them — many works tenders do not.</p></div>';

    function q(s) { return root.querySelector(s); }
    function drawWorks() {
      q('[data-o="works"]').innerHTML = h.works.map(function (w, i) {
        return '<div class="tt-x-row" data-w="' + i + '">' +
          '<label class="tt-f"><span>#' + (i + 1) + ' Work / client</span><span class="tt-in"><input type="text" data-wf="name" value="' + esc(w.name) + '"></span></label>' +
          '<label class="tt-f"><span>Value (₹)</span><span class="tt-in"><input type="number" min="0" step="any" inputmode="decimal" data-wf="value" value="' + esc(w.value) + '"></span></label>' +
          '<label class="tt-f"><span>Completed on</span><span class="tt-in"><input type="date" data-wf="date" value="' + esc(w.date) + '"></span></label>' +
          '<button type="button" class="tt-x-del" data-act="delwork" data-i="' + i + '" aria-label="Remove work ' + (i + 1) + '">✕</button></div>';
      }).join('');
    }
    function read() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-a]'), function (el) { a[el.getAttribute('data-a')] = el.type === 'checkbox' ? el.checked : el.value; });
      Array.prototype.forEach.call(root.querySelectorAll('[data-ar]'), function (el) { a.regs[el.getAttribute('data-ar')] = el.checked; });
      Array.prototype.forEach.call(root.querySelectorAll('[data-hr]'), function (el) { h.regs[el.getAttribute('data-hr')] = el.checked; });
      Array.prototype.forEach.call(root.querySelectorAll('[data-h]'), function (el) {
        var k = el.getAttribute('data-h'), m = /^t(\d)$/.exec(k);
        if (m) h.turnovers[+m[1]] = el.value; else h[k] = el.type === 'checkbox' ? el.checked : el.value;
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-w]'), function (row) {
        var w = h.works[+row.getAttribute('data-w')];
        Array.prototype.forEach.call(row.querySelectorAll('[data-wf]'), function (el) { w[el.getAttribute('data-wf')] = el.value; });
      });
    }
    var BADGE = { go: 'Go', nogo: 'No-go', relaxed: 'Relaxed' };
    function drawResult() {
      q('[data-o="custom"]').classList.toggle('tt-x-hidden', a.rule !== 'custom');
      var r = evaluate(a, h), out = '';
      if (r.verdict === 'incomplete') out = '<div class="tt-total"><small>Overall verdict</small><b>—</b><span>Enter the tender\'s conditions on the left to start.</span></div>';
      else out = '<div class="tt-total"><small>Overall verdict</small><b>' + (r.verdict === 'nogo' ? 'NO-GO' : 'GO') + '</b><span>' +
        (r.verdict === 'nogo' ? r.nogo + ' criterion / criteria not met.' : r.verdict === 'go-relaxed' ? 'Eligible only with the MSE / startup relaxation — confirm the NIT allows it.' : 'You appear to meet every condition entered.') + '</span></div>';
      out += r.criteria.map(function (c) {
        return '<div class="tt-x-crit"><span class="tt-x-badge ' + c.status + '">' + esc(BADGE[c.status]) + '</span><div><b>' + esc(c.label) + '</b><small>' + esc(c.reason) + '</small></div></div>';
      }).join('');
      if (r.missing.length) out += '<h3>Missing documents</h3>' + r.missing.map(function (m) { return '<div class="tt-warn">⚠️ ' + esc(m) + '</div>'; }).join('');
      if (r.docs.length) out += '<h3>Attach with your bid</h3><table class="tt-table"><tbody>' + r.docs.map(function (d) { return '<tr><td>' + esc(d) + '</td><td>☐</td></tr>'; }).join('') + '</tbody></table>';
      out += '<p class="tt-note">Similar-work values are compared as entered; if the NIT allows updating past work values (e.g. by a yearly percentage), enter the updated values.</p>';
      q('[data-o="result"]').innerHTML = out;
    }
    function run() { read(); TD.store(KEY, st); drawResult(); }

    var box = q('.tt-x');   // listeners on the inner box, so a reset re-render does not stack them
    box.addEventListener('input', run); box.addEventListener('change', run);
    box.addEventListener('click', function (e) {
      var act = e.target.getAttribute('data-act'); if (!act) return;
      if (act === 'addwork') { read(); h.works.push({ name: '', value: '', date: '' }); drawWorks(); run(); }
      if (act === 'delwork') { read(); h.works.splice(+e.target.getAttribute('data-i'), 1); if (!h.works.length) h.works.push({ name: '', value: '', date: '' }); drawWorks(); run(); }
      if (act === 'print') window.print();
      if (act === 'reset' && window.confirm('Clear all entries?')) { TD.store(KEY, null); render(root, TD); }
    });
    drawWorks(); drawResult();
  }

  var def = {
    title: 'Tender Eligibility Checker',
    render: render,
    RULES: RULES, REGS: REGS,
    avgTurnover: avgTurnover, evalExperience: evalExperience, evaluate: evaluate, minusYears: minusYears
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('tender-eligibility-checker', def); }
})();
