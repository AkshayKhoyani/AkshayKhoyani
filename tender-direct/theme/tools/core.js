/* Tender Direct tools core — renders a calculator from a declarative definition (see tools/README.md). */
(function () {
  'use strict';

  var INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  function inr(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    var neg = n < 0; n = Math.abs(n);
    var s = n >= 1e7 ? '₹' + (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' Cr'
      : n >= 1e5 ? '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' Lakh'
      : '₹' + INR.format(Math.round(n));
    return (neg ? '−' : '') + s;
  }
  function inrFull(n) { return (n < 0 ? '−₹' : '₹') + INR.format(Math.round(Math.abs(n || 0))); }
  function pct(n, d) { return (isNaN(n) ? 0 : n).toFixed(d === undefined ? 2 : d).replace(/\.?0+$/, '') + '%'; }
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  function fieldHTML(f, v) {
    var id = 'tt-' + f.id, help = f.help ? '<small class="tt-help">' + esc(f.help) + '</small>' : '';
    var unit = f.unit ? '<span class="tt-unit">' + esc(f.unit) + '</span>' : '';
    if (f.type === 'select') {
      return '<label class="tt-f" for="' + id + '"><span>' + esc(f.label) + '</span><select id="' + id + '" data-id="' + f.id + '">' +
        f.options.map(function (o) { var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
          return '<option value="' + esc(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>' + help + '</label>';
    }
    if (f.type === 'checkbox') {
      return '<label class="tt-f tt-check" for="' + id + '"><input type="checkbox" id="' + id + '" data-id="' + f.id + '"' + (v ? ' checked' : '') + '> <span>' + esc(f.label) + '</span>' + help + '</label>';
    }
    var type = f.type === 'text' || f.type === 'date' ? f.type : 'number';
    return '<label class="tt-f" for="' + id + '"><span>' + esc(f.label) + '</span><span class="tt-in"><input type="' + type + '" id="' + id + '" data-id="' + f.id + '" value="' + esc(v) + '"' +
      (type === 'number' ? ' inputmode="decimal" step="any"' + (f.min !== undefined ? ' min="' + f.min + '"' : '') : '') + '>' + unit + '</span>' + help + '</label>';
  }

  function readValues(root, fields) {
    var v = {};
    fields.forEach(function (f) {
      var el = root.querySelector('[data-id="' + f.id + '"]'); if (!el) return;
      if (f.type === 'checkbox') v[f.id] = el.checked;
      else if (f.type === 'select' || f.type === 'text' || f.type === 'date') v[f.id] = el.value;
      else v[f.id] = el.value === '' ? 0 : parseFloat(el.value);
    });
    return v;
  }

  function resultHTML(r) {
    var h = '';
    if (r.total) h += '<div class="tt-total"><small>' + esc(r.total.label) + '</small><b>' + esc(r.total.value) + '</b>' + (r.total.sub ? '<span>' + esc(r.total.sub) + '</span>' : '') + '</div>';
    (r.warnings || []).forEach(function (w) { h += '<div class="tt-warn">⚠️ ' + esc(w) + '</div>'; });
    (r.good || []).forEach(function (w) { h += '<div class="tt-ok">✅ ' + esc(w) + '</div>'; });
    if (r.rows && r.rows.length) {
      h += '<table class="tt-table"><tbody>' + r.rows.map(function (row) {
        return '<tr class="' + (row[2] || '') + '"><td>' + esc(row[0]) + '</td><td>' + esc(row[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    (r.notes || []).forEach(function (n) { h += '<p class="tt-note">' + esc(n) + '</p>'; });
    return h;
  }

  var registry = {};
  window.TDTools = {
    inr: inr, inrFull: inrFull, pct: pct, esc: esc, store: store,
    register: function (slug, def) { registry[slug] = def; mount(); }
  };

  function mount() {
    var root = document.getElementById('td-tool'); if (!root || root.getAttribute('data-ready')) return;
    var slug = root.getAttribute('data-tool'), def = registry[slug]; if (!def) return;
    root.setAttribute('data-ready', '1');
    if (def.render) { def.render(root, window.TDTools); return; }   // custom tools (tracker, checklist…)

    var saved = store('tdtool:' + slug) || {};
    var vals = {}; def.fields.forEach(function (f) { vals[f.id] = saved[f.id] !== undefined ? saved[f.id] : f.value; });
    var groups = []; def.fields.forEach(function (f) { var g = f.group || 'Inputs'; if (groups.indexOf(g) < 0) groups.push(g); });
    var presets = def.presets ? '<div class="tt-presets"><span>Quick start:</span>' + Object.keys(def.presets).map(function (k) {
      return '<button type="button" data-preset="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' : '';
    root.innerHTML = '<div class="tt-wrap"><form class="tt-form" onsubmit="return false">' + presets + groups.map(function (g) {
      return '<fieldset><legend>' + esc(g) + '</legend><div class="tt-fields">' + def.fields.filter(function (f) { return (f.group || 'Inputs') === g; })
        .map(function (f) { return fieldHTML(f, vals[f.id]); }).join('') + '</div></fieldset>'; }).join('') +
      '</form><div class="tt-result" aria-live="polite"><div class="tt-result-in"></div><div class="tt-actions">' +
      '<button type="button" data-act="print">🖨 Print / PDF</button><button type="button" data-act="copy">📋 Copy result</button>' +
      '<button type="button" data-act="share">💬 WhatsApp</button><button type="button" data-act="reset">↺ Reset</button></div>' +
      '<p class="tt-disclaimer">Indicative calculation only. Always follow the tender document, the latest government notifications and your CA / engineer.</p></div></div>';
    var form = root.querySelector('.tt-form'), out = root.querySelector('.tt-result-in'), last = null;
    function run() {
      var v = readValues(root, def.fields); store('tdtool:' + slug, v);
      try { last = def.compute(v); out.innerHTML = resultHTML(last); } catch (e) { out.innerHTML = '<div class="tt-warn">Please check the inputs.</div>'; }
    }
    form.addEventListener('input', run); form.addEventListener('change', run);
    root.querySelectorAll('[data-preset]').forEach(function (b) { b.addEventListener('click', function () {
      var p = def.presets[b.getAttribute('data-preset')];
      Object.keys(p).forEach(function (k) { var el = root.querySelector('[data-id="' + k + '"]'); if (!el) return; if (el.type === 'checkbox') el.checked = !!p[k]; else el.value = p[k]; });
      run(); }); });
    function text() { if (!last) return ''; var t = (def.title || document.title) + '\n';
      if (last.total) t += last.total.label + ': ' + last.total.value + '\n';
      (last.rows || []).forEach(function (r) { t += r[0] + ': ' + r[1] + '\n'; }); return t + location.href; }
    root.querySelector('.tt-actions').addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-act'); if (!a) return;
      if (a === 'print') window.print();
      if (a === 'copy' && navigator.clipboard) navigator.clipboard.writeText(text()).then(function () { e.target.textContent = '✓ Copied'; });
      if (a === 'share') window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank', 'noopener');
      if (a === 'reset') { store('tdtool:' + slug, {}); def.fields.forEach(function (f) { var el = root.querySelector('[data-id="' + f.id + '"]'); if (!el) return; if (el.type === 'checkbox') el.checked = !!f.value; else el.value = f.value; }); run(); }
    });
    run();
  }
  document.addEventListener('DOMContentLoaded', mount);
})();
