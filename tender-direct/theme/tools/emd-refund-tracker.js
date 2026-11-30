/* EMD / PBG / Security-deposit Refund Tracker — custom tool (see tools/README.md). Data stays in localStorage. */
(function () {
  'use strict';

  var DUE_WINDOW = 7;                         // "due" = refund date is today or within the next 7 days
  var BG_ALERT_DAYS = 30;                     // warn when a bank guarantee expires within 30 days
  var DEFAULT_DAYS = { EMD: 30, PBG: 60, SD: 60 };
  var TYPES = [['EMD', 'EMD / bid security'], ['PBG', 'Performance bank guarantee / security'], ['SD', 'Security deposit / retention']];
  var MODES = [['DD', 'Demand draft'], ['BG', 'Bank guarantee'], ['online', 'Online / NEFT / portal'], ['FDR', 'FDR / TDR pledged']];
  var FIELDS = ['id', 'org', 'tenderId', 'type', 'mode', 'ref', 'amount', 'paidDate', 'refDate', 'refundDays', 'bgExpiry', 'refunded', 'note'];

  /* ---------- pure helpers (exported for tests) ---------- */
  function dayNum(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return null;
    return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
  }
  function fromDayNum(n) {
    var d = new Date(n * 86400000);
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }
  function addDays(iso, days) { var n = dayNum(iso); return n === null ? null : fromDayNum(n + (+days || 0)); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDate(iso) { var n = dayNum(iso); if (n === null) return '—'; var p = iso.split('-'); return p[2] + '-' + p[1] + '-' + p[0]; }
  function refundDaysOf(e) {
    var d = parseFloat(e.refundDays);
    return isNaN(d) || d < 0 ? (DEFAULT_DAYS[e.type] || 30) : d;
  }

  /** status: pending | due | overdue | refunded. Overdue starts the day AFTER the refund due date. */
  function entryStatus(e, today) {
    var t = dayNum(today || todayISO()), r = { status: 'pending', dueDate: null, daysOverdue: 0, daysLeft: null, bgAlert: null };
    if (e.mode === 'BG' && e.bgExpiry && !e.refunded && t !== null) {
      var x = dayNum(e.bgExpiry);
      if (x !== null) {
        if (x < t) r.bgAlert = 'BG expired on ' + fmtDate(e.bgExpiry) + ' — get it returned / cancelled in writing.';
        else if (x - t <= BG_ALERT_DAYS) r.bgAlert = 'BG expires in ' + (x - t) + ' day' + (x - t === 1 ? '' : 's') + ' (' + fmtDate(e.bgExpiry) + ').';
      }
    }
    if (e.refunded) { r.status = 'refunded'; return r; }
    if (dayNum(e.refDate) === null || t === null) return r;
    r.dueDate = addDays(e.refDate, refundDaysOf(e));
    var diff = t - dayNum(r.dueDate);
    if (diff > 0) { r.status = 'overdue'; r.daysOverdue = diff; }
    else { r.daysLeft = -diff; r.status = -diff <= DUE_WINDOW ? 'due' : 'pending'; }
    return r;
  }

  var RANK = { overdue: 0, due: 1, pending: 2, refunded: 3 };
  function sortEntries(entries, today) {
    return entries.map(function (e, i) { return { e: e, s: entryStatus(e, today), i: i }; }).sort(function (a, b) {
      if (RANK[a.s.status] !== RANK[b.s.status]) return RANK[a.s.status] - RANK[b.s.status];
      if (a.s.status === 'overdue' && a.s.daysOverdue !== b.s.daysOverdue) return b.s.daysOverdue - a.s.daysOverdue;
      var da = dayNum(a.s.dueDate), db = dayNum(b.s.dueDate);
      if (da !== db) { if (da === null) return 1; if (db === null) return -1; return da - db; }
      return a.i - b.i;
    }).map(function (x) { return x.e; });
  }
  function summarize(entries, today) {
    var s = { blocked: 0, overdueAmount: 0, count: { pending: 0, due: 0, overdue: 0, refunded: 0 } };
    entries.forEach(function (e) {
      var st = entryStatus(e, today).status, amt = parseFloat(e.amount) || 0;
      s.count[st]++;
      if (st !== 'refunded') s.blocked += amt;
      if (st === 'overdue') s.overdueAmount += amt;
    });
    return s;
  }
  function clean(e) {
    var o = {};
    FIELDS.forEach(function (k) { if (e[k] !== undefined && e[k] !== null) o[k] = e[k]; });
    o.org = String(o.org || '').slice(0, 200); o.tenderId = String(o.tenderId || '').slice(0, 120);
    o.ref = String(o.ref || '').slice(0, 120); o.note = String(o.note || '').slice(0, 500);
    o.type = DEFAULT_DAYS[o.type] ? o.type : 'EMD';
    o.mode = /^(DD|BG|online|FDR)$/.test(o.mode) ? o.mode : 'online';
    o.amount = Math.max(0, parseFloat(o.amount) || 0);
    ['paidDate', 'refDate', 'bgExpiry'].forEach(function (k) { o[k] = dayNum(o[k]) === null ? '' : o[k]; });
    o.refundDays = refundDaysOf(o);
    o.refunded = !!o.refunded;
    o.id = String(o.id || ('e' + Math.random().toString(36).slice(2, 10)));
    return o;
  }
  /** Parse an exported backup (object with entries[] or a bare array). Throws on bad input. */
  function parseBackup(text) {
    var d = JSON.parse(text), list = Object.prototype.toString.call(d) === '[object Array]' ? d : (d && d.entries);
    if (Object.prototype.toString.call(list) !== '[object Array]') throw new Error('No entries found in this file.');
    return { entries: list.filter(function (e) { return e && typeof e === 'object'; }).map(clean), profile: (d && d.profile && typeof d.profile === 'object') ? d.profile : null };
  }

  function rs(n) { return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0)); }
  var TYPE_WORD = { EMD: 'Earnest Money Deposit (EMD)', PBG: 'Performance Security / Bank Guarantee', SD: 'Security Deposit' };
  var MODE_WORD = { DD: 'Demand Draft', BG: 'Bank Guarantee', online: 'online payment', FDR: 'FDR / TDR' };
  function P(p, k, ph) { return (p && p[k] && String(p[k]).trim()) || ph; }
  function deposit(e) {
    return TYPE_WORD[e.type] + ' of ' + rs(e.amount) + ' deposited by ' + MODE_WORD[e.mode] + (e.ref ? ' no. ' + e.ref : '') +
      (e.paidDate ? ' dated ' + fmtDate(e.paidDate) : '') + ' against Tender / Contract No. ' + (e.tenderId || '[TENDER ID]');
  }

  function refundLetter(e, p, today) {
    var s = entryStatus(e, today), co = P(p, 'company', '[COMPANY NAME]');
    var rule = e.type === 'EMD'
      ? 'As per the tender conditions (and Rule 170 of GFR 2017, under which bid security of unsuccessful bidders is to be returned latest by the 30th day after award of contract), '
      : 'As per the contract conditions (and Rule 171 of GFR 2017, under which performance security is to remain valid only up to 60 days beyond completion of all contractual obligations, including warranty), ';
    return 'M/s ' + co + '\n' + P(p, 'address', '[ADDRESS]') + '\n' + P(p, 'contact', '[PHONE / EMAIL]') + '\n\nDate: ' + fmtDate(today || todayISO()) + '\n\n' +
      'To,\nThe [Executive Engineer / Purchase Officer / Accounts Officer],\n' + (e.org || '[ORGANISATION]') + '\n\n' +
      'Subject: Request for refund / release of ' + TYPE_WORD[e.type] + ' of ' + rs(e.amount) + ' – Tender / Contract No. ' + (e.tenderId || '[TENDER ID]') + '\n\n' +
      'Respected Sir / Madam,\n\n' +
      'We had participated in / executed the above tender and furnished the ' + deposit(e) + '.\n\n' +
      rule + 'the amount was due for refund / release by ' + fmtDate(s.dueDate) + '. It has remained pending for ' + s.daysOverdue + ' day(s) beyond that date.\n\n' +
      'We therefore request you to kindly ' + (e.mode === 'BG' ? 'return the original Bank Guarantee duly discharged / send the release letter to the issuing bank' : 'release the amount to our bank account (details below)') +
      ' at the earliest. If any document or formality is pending from our side, please let us know so that we can complete it immediately.\n\n' +
      (e.mode === 'BG' ? '' : 'Bank details: [ACCOUNT NAME, ACCOUNT NO., IFSC, BANK & BRANCH]\n\n') +
      'Thanking you,\nYours faithfully,\n\n' + P(p, 'signatory', '[AUTHORISED SIGNATORY]') + ', ' + P(p, 'designation', '[DESIGNATION]') + '\nFor M/s ' + co +
      '\n\nEnclosures: copy of ' + MODE_WORD[e.mode] + ' / payment receipt' + (e.type === 'EMD' ? ', bid submission acknowledgement' : ', completion certificate');
  }

  function rtiDraft(e, p, today) {
    var s = entryStatus(e, today);
    return 'APPLICATION UNDER SECTION 6(1) OF THE RIGHT TO INFORMATION ACT, 2005\n\n' +
      'To,\nThe Public Information Officer (PIO),\n' + (e.org || '[ORGANISATION / PUBLIC AUTHORITY]') + '\n[ADDRESS OF THE OFFICE]\n\n' +
      '1. Full name of the applicant: ' + P(p, 'signatory', '[YOUR NAME]') + ' (' + P(p, 'designation', '[DESIGNATION]') + ', M/s ' + P(p, 'company', '[COMPANY NAME]') + ')\n' +
      '2. Address for correspondence: ' + P(p, 'address', '[ADDRESS]') + '\n' +
      '3. Contact: ' + P(p, 'contact', '[PHONE / EMAIL]') + '\n\n' +
      '4. Particulars of information sought:\n' +
      'Subject: Status of refund of the ' + deposit(e) + '.\n' +
      (s.dueDate ? 'The amount was due for refund by ' + fmtDate(s.dueDate) + ' and has not been received till date.\n' : '') +
      'Kindly provide the following information:\n' +
      '(a) The present status of refund / release of the above ' + TYPE_WORD[e.type] + ', and the date on which it was or will be released.\n' +
      '(b) Copies of the file notings and correspondence relating to the processing of this refund, from ' + (e.refDate ? fmtDate(e.refDate) : 'the date of bid opening / completion') + ' till the date of this application.\n' +
      '(c) The name and designation of the officer(s) with whom the refund file is presently pending, with the date on which it was received and forwarded at each level.\n' +
      '(d) The reasons recorded for the delay, if any, and a copy of the rule / instruction prescribing the time limit for refund of ' + TYPE_WORD[e.type] + ' in your organisation.\n\n' +
      '5. Application fee: ₹10 as per the RTI Act, paid by [IPO / DD / online payment / court-fee stamp] no. __________ dated __________.\n' +
      '6. I am a citizen of India. The information sought pertains to your office and is not covered by sections 8 and 9 of the Act. Copies may be sent by post / e-mail to the address above.\n\n' +
      'Place: [PLACE]\nDate: ' + fmtDate(today || todayISO()) + '\n\n(Signature of applicant)\n' + P(p, 'signatory', '[YOUR NAME]') +
      '\n\n---\nNotes: ₹10 is the application fee under the RTI Rules for Central public authorities (applications to them can also be filed online at rtionline.gov.in). State public authorities follow their own state RTI rules — the fee and mode of payment may differ. ' +
      'The RTI right belongs to citizens, so sign as an individual (e.g. the proprietor / partner / director), not only in the company\'s name. The PIO must reply within 30 days (section 7(1)); if there is no reply or it is unsatisfactory, a first appeal lies to the First Appellate Authority within 30 days (section 19(1)).';
  }

  function samadhaanNote(e, p, today) {
    var s = entryStatus(e, today);
    return 'MSME SAMADHAAN — DELAYED PAYMENT NOTE\nPortal: https://samadhaan.msme.gov.in\n\n' +
      'Who can file: micro and small enterprises with a valid Udyam registration, against a buyer (including Government departments and PSUs) that has not paid within the agreed period, which cannot exceed 45 days (MSMED Act 2006, section 15). ' +
      'Delayed amounts carry compound interest at three times the bank rate notified by RBI (section 16), and the case goes to the State Micro & Small Enterprises Facilitation Council (section 18).\n\n' +
      'Check first: an EMD / bank guarantee is a deposit, not a payment for goods or services supplied, so the Facilitation Council decides whether it can admit such a claim. ' +
      'Security deposit / retention money deducted from your bills for supplies or services already accepted is more commonly claimed as part of the delayed dues. Take advice from your CA / advocate before filing.\n\n' +
      'Case summary (to paste into the application):\n' +
      '• Buyer: ' + (e.org || '[ORGANISATION]') + '\n' +
      '• Tender / contract no.: ' + (e.tenderId || '[TENDER ID]') + '\n' +
      '• Amount withheld: ' + rs(e.amount) + ' — ' + TYPE_WORD[e.type] + ' by ' + MODE_WORD[e.mode] + (e.ref ? ' no. ' + e.ref : '') + (e.paidDate ? ' dated ' + fmtDate(e.paidDate) : '') + '\n' +
      '• Due for refund on: ' + fmtDate(s.dueDate) + (s.daysOverdue ? ' (' + s.daysOverdue + ' days overdue as on ' + fmtDate(today || todayISO()) + ')' : '') + '\n' +
      '• Supplier: M/s ' + P(p, 'company', '[COMPANY NAME]') + ', Udyam no. [UDYAM-XX-00-0000000]\n' +
      '• Follow-ups made: refund request letter dated [DATE]; RTI application dated [DATE]\n\n' +
      'Keep ready (PDF): Udyam certificate, work order / contract, completion or acceptance certificate, proof of the deposit / BG, invoices (if any), and copies of all follow-up letters.\n\n' +
      'This is only a summary note — filing is done by you on the portal; this tool does not submit anything.';
  }

  /* ---------- UI ---------- */
  function render(root, TD) {
    var esc = TD.esc, KEY = 'tdtool:emd-refund-tracker';
    var st = TD.store(KEY) || {};
    var entries = (st.entries || []).map(clean), profile = st.profile || {}, editing = null, today = todayISO();
    function save() { TD.store(KEY, { entries: entries, profile: profile }); }
    function opt(list, v) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
    function inp(id, label, type, extra, help) {
      return '<label class="tt-f" for="tt-ert-' + id + '"><span>' + esc(label) + '</span><span class="tt-in"><input type="' + type + '" id="tt-ert-' + id + '" data-f="' + id + '"' + (extra || '') + '></span>' +
        (help ? '<small class="tt-help">' + esc(help) + '</small>' : '') + '</label>';
    }
    function pinp(id, label) {
      return '<label class="tt-f" for="tt-ert-p-' + id + '"><span>' + esc(label) + '</span><span class="tt-in"><input type="text" id="tt-ert-p-' + id + '" data-p="' + id + '" value="' + esc(profile[id] || '') + '"></span></label>';
    }

    root.innerHTML = '<div class="tt-x">' +
      '<div class="tt-ok tt-x-noprint">🔒 Your entries are saved only in this browser (localStorage). Nothing leaves your device — use “Export backup” to keep a copy or move to another computer.</div>' +
      '<div class="tt-x-box"><div class="tt-total"><small>Money blocked (not yet refunded)</small><b data-o="blocked">₹0</b><span data-o="counts"></span></div>' +
        '<div class="tt-x-bar tt-x-noprint"><button type="button" class="tt-x-btn" data-act="export">⬇ Export backup (JSON)</button>' +
        '<button type="button" class="tt-x-btn" data-act="import">⬆ Import backup</button><input type="file" accept="application/json,.json" class="tt-x-hidden" data-o="file">' +
        '<button type="button" class="tt-x-btn" data-act="print">🖨 Print list</button></div><div data-o="msg"></div></div>' +
      '<div class="tt-x-box tt-x-noprint"><h3 data-o="formtitle">Add a deposit</h3><div class="tt-x-fields">' +
        inp('org', 'Organisation / department', 'text') + inp('tenderId', 'Tender ID / contract no.', 'text') +
        '<label class="tt-f" for="tt-ert-type"><span>Type</span><select id="tt-ert-type" data-f="type">' + opt(TYPES, 'EMD') + '</select></label>' +
        '<label class="tt-f" for="tt-ert-mode"><span>Mode</span><select id="tt-ert-mode" data-f="mode">' + opt(MODES, 'online') + '</select></label>' +
        inp('ref', 'DD / BG / UTR no.', 'text') + inp('amount', 'Amount (₹)', 'number', ' min="0" step="any" inputmode="decimal"') +
        inp('paidDate', 'Date paid / BG issued', 'date') +
        inp('refDate', 'Award or bid-opening date (EMD) / contract completion date (PBG, SD)', 'date', '', 'Refund is counted from this date.') +
        inp('refundDays', 'Expected refund within (days)', 'number', ' min="0" step="1" value="30"', 'Default 30 for EMD (GFR 170: latest by 30th day after award) and 60 for PBG / SD (GFR 171) — change it to what your NIT / contract says.') +
        inp('bgExpiry', 'BG expiry date (if BG)', 'date') + inp('note', 'Note', 'text') +
      '</div><div class="tt-x-acts"><button type="button" class="is-primary" data-act="save">＋ Add entry</button><button type="button" data-act="cancel" class="tt-x-hidden">Cancel edit</button></div></div>' +
      '<div class="tt-x-box"><h3>Your deposits (overdue first)</h3><div class="tt-x-scroll" data-o="list"></div></div>' +
      '<div class="tt-x-box tt-x-noprint tt-x-hidden" data-o="letterbox"><h3 data-o="lettertitle">Draft</h3>' +
        '<textarea class="tt-x-ta" aria-label="Draft letter" spellcheck="false" data-o="letter"></textarea>' +
        '<div class="tt-x-acts"><button type="button" data-act="lcopy">📋 Copy</button><button type="button" data-act="lprint">🖨 Print draft</button><button type="button" data-act="lclose">✕ Close</button></div>' +
        '<p class="tt-note">Drafts only — edit before sending. MSME Samadhaan filing is done by you at <a href="https://samadhaan.msme.gov.in" target="_blank" rel="noopener">samadhaan.msme.gov.in</a>.</p></div>' +
      '<details class="tt-x-box tt-x-noprint"><summary><b>Your details for letters</b> (optional, saved in this browser)</summary><div class="tt-x-fields">' +
        pinp('company', 'Company / firm name') + pinp('address', 'Address') + pinp('signatory', 'Authorised signatory') + pinp('designation', 'Designation') + pinp('contact', 'Phone / e-mail') +
      '</div></details>' +
      '<p class="tt-disclaimer">Status is calculated from the dates you enter; refund timelines in your NIT / contract prevail. Letters are generic drafts — check before sending.</p>' +
      '<pre class="tt-x-print"></pre></div>';

    function q(s) { return root.querySelector(s); }
    function f(id) { return q('[data-f="' + id + '"]'); }
    var daysTouched = false;

    function readForm() {
      var e = {}; ['org', 'tenderId', 'type', 'mode', 'ref', 'amount', 'paidDate', 'refDate', 'refundDays', 'bgExpiry', 'note'].forEach(function (k) { e[k] = f(k).value; });
      return e;
    }
    function fillForm(e) {
      ['org', 'tenderId', 'type', 'mode', 'ref', 'amount', 'paidDate', 'refDate', 'refundDays', 'bgExpiry', 'note'].forEach(function (k) { f(k).value = e[k] === undefined ? '' : e[k]; });
    }
    function resetForm() {
      editing = null; daysTouched = false;
      fillForm({ type: 'EMD', mode: 'online', refundDays: DEFAULT_DAYS.EMD });
      q('[data-o="formtitle"]').textContent = 'Add a deposit'; q('[data-act="save"]').textContent = '＋ Add entry';
      q('[data-act="cancel"]').classList.add('tt-x-hidden');
    }
    function msg(t, bad) { q('[data-o="msg"]').innerHTML = t ? '<div class="' + (bad ? 'tt-warn' : 'tt-ok') + '">' + esc(t) + '</div>' : ''; }

    function draw() {
      var sum = summarize(entries, today);
      q('[data-o="blocked"]').textContent = TD.inr(sum.blocked);
      q('[data-o="counts"]').textContent = sum.count.overdue + ' overdue (' + TD.inr(sum.overdueAmount) + ') · ' + sum.count.due + ' due within ' + DUE_WINDOW + ' days · ' +
        sum.count.pending + ' pending · ' + sum.count.refunded + ' refunded';
      if (!entries.length) { q('[data-o="list"]').innerHTML = '<p class="tt-note">No deposits yet. Add your first EMD / PBG above.</p>'; return; }
      q('[data-o="list"]').innerHTML = '<table class="tt-x-list"><thead><tr><th>Organisation / tender</th><th>Type</th><th>Amount</th><th>Refund due</th><th>Status</th><th class="tt-x-noprint">Actions</th></tr></thead><tbody>' +
        sortEntries(entries, today).map(function (e) {
          var s = entryStatus(e, today), label = s.status === 'overdue' ? 'Overdue ' + s.daysOverdue + 'd' : s.status === 'due' ? (s.daysLeft === 0 ? 'Due today' : 'Due in ' + s.daysLeft + 'd') : s.status === 'refunded' ? 'Refunded' : 'Pending';
          var id = esc(e.id);
          return '<tr><td><b>' + esc(e.org || '—') + '</b><br><small>' + esc(e.tenderId || '') + (e.note ? ' · ' + esc(e.note) : '') + '</small>' +
            (s.bgAlert ? '<div class="tt-warn">⚠️ ' + esc(s.bgAlert) + '</div>' : '') + '</td>' +
            '<td>' + esc(e.type) + '<br><small>' + esc(MODE_WORD[e.mode]) + (e.ref ? ' ' + esc(e.ref) : '') + '</small></td>' +
            '<td class="num">' + esc(TD.inrFull(e.amount)) + '</td><td>' + esc(s.dueDate ? fmtDate(s.dueDate) : 'Add date') + '</td>' +
            '<td><span class="tt-x-badge ' + s.status + '">' + esc(label) + '</span></td>' +
            '<td class="tt-x-noprint"><div class="tt-x-acts">' +
              (s.status === 'overdue' ? '<button type="button" data-act="letter" data-id="' + id + '">✉ Refund letter</button><button type="button" data-act="rti" data-id="' + id + '">📄 RTI draft</button><button type="button" data-act="msme" data-id="' + id + '">🏛 MSME Samadhaan note</button>' : '') +
              '<button type="button" data-act="toggle" data-id="' + id + '">' + (e.refunded ? '↺ Mark not refunded' : '✓ Mark refunded') + '</button>' +
              '<button type="button" data-act="edit" data-id="' + id + '">✎ Edit</button><button type="button" data-act="del" data-id="' + id + '">🗑 Delete</button></div></td></tr>';
        }).join('') + '</tbody></table>';
    }
    function find(id) { for (var i = 0; i < entries.length; i++) if (entries[i].id === id) return i; return -1; }
    function showLetter(title, text) {
      q('[data-o="lettertitle"]').textContent = title; q('[data-o="letter"]').value = text;
      var box = q('[data-o="letterbox"]'); box.classList.remove('tt-x-hidden');
      if (box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function printText(t) {
      q('.tt-x-print').textContent = t; root.setAttribute('data-print', 'text');
      var done = function () { root.removeAttribute('data-print'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done); window.print(); setTimeout(done, 1500);
    }

    f('type').addEventListener('change', function () { if (!daysTouched) f('refundDays').value = DEFAULT_DAYS[f('type').value]; });
    f('refundDays').addEventListener('input', function () { daysTouched = true; });
    q('details').addEventListener('input', function (ev) { var k = ev.target.getAttribute('data-p'); if (k) { profile[k] = ev.target.value; save(); } });
    q('[data-o="file"]').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0]; if (!file) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var b = parseBackup(String(rd.result)), have = {}, added = 0;
          entries.forEach(function (x) { have[x.id] = 1; });
          b.entries.forEach(function (x) { if (!have[x.id]) { entries.push(x); added++; } });
          if (b.profile && !Object.keys(profile).length) {
            profile = b.profile;
            Array.prototype.forEach.call(root.querySelectorAll('[data-p]'), function (el) { el.value = profile[el.getAttribute('data-p')] || ''; });
          }
          save(); draw(); msg('Imported ' + added + ' new entr' + (added === 1 ? 'y' : 'ies') + ' (duplicates skipped).');
        } catch (er) { msg('Could not read that file: ' + er.message, true); }
        ev.target.value = '';
      };
      rd.readAsText(file);
    });

    root.addEventListener('click', function (ev) {
      var t = ev.target, a = t.getAttribute('data-act'); if (!a) return;
      var id = t.getAttribute('data-id'), i = id ? find(id) : -1, e = i >= 0 ? entries[i] : null;
      if (a === 'save') {
        var v = readForm();
        if (!v.org && !v.tenderId) { msg('Enter at least the organisation or tender ID.', true); return; }
        if (!(parseFloat(v.amount) > 0)) { msg('Enter the amount.', true); return; }
        if (editing) { var j = find(editing); v.id = editing; v.refunded = j >= 0 ? entries[j].refunded : false; if (j >= 0) entries[j] = clean(v); }
        else entries.push(clean(v));
        save(); resetForm(); draw(); msg('Saved.');
      }
      if (a === 'cancel') resetForm();
      if (a === 'edit' && e) {
        editing = e.id; daysTouched = true; fillForm(e);
        q('[data-o="formtitle"]').textContent = 'Edit deposit'; q('[data-act="save"]').textContent = '✓ Save changes';
        q('[data-act="cancel"]').classList.remove('tt-x-hidden');
        if (f('org').scrollIntoView) f('org').scrollIntoView({ block: 'center' });
      }
      if (a === 'del' && e && window.confirm('Delete this entry?')) { entries.splice(i, 1); save(); draw(); }
      if (a === 'toggle' && e) { e.refunded = !e.refunded; save(); draw(); }
      if (a === 'letter' && e) showLetter('Refund request letter', refundLetter(e, profile, today));
      if (a === 'rti' && e) showLetter('RTI application draft (RTI Act, 2005)', rtiDraft(e, profile, today));
      if (a === 'msme' && e) showLetter('MSME Samadhaan note', samadhaanNote(e, profile, today));
      if (a === 'lclose') q('[data-o="letterbox"]').classList.add('tt-x-hidden');
      if (a === 'lcopy') {
        var ta = q('[data-o="letter"]');
        if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { t.textContent = '✓ Copied'; }, function () { ta.select(); });
        else ta.select();
      }
      if (a === 'lprint') printText(q('[data-o="letter"]').value);
      if (a === 'print') window.print();
      if (a === 'import') q('[data-o="file"]').click();
      if (a === 'export') {
        var blob = new Blob([JSON.stringify({ tool: 'emd-refund-tracker', exported: today, entries: entries, profile: profile }, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob), lnk = document.createElement('a');
        lnk.href = url; lnk.download = 'emd-refund-backup-' + today + '.json'; document.body.appendChild(lnk); lnk.click();
        setTimeout(function () { URL.revokeObjectURL(url); lnk.parentNode.removeChild(lnk); }, 500);
      }
    });
    resetForm(); draw();
  }

  var def = {
    title: 'EMD / PBG Refund Tracker',
    render: render,
    DEFAULT_DAYS: DEFAULT_DAYS, DUE_WINDOW: DUE_WINDOW,
    dayNum: dayNum, addDays: addDays, entryStatus: entryStatus, sortEntries: sortEntries, summarize: summarize,
    clean: clean, parseBackup: parseBackup, refundLetter: refundLetter, rtiDraft: rtiDraft, samadhaanNote: samadhaanNote
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('emd-refund-tracker', def); }
})();
