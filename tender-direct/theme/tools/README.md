# Tender Direct tools — how to write one

Each tool is `theme/tools/<slug>.js` (plain ES5-compatible JavaScript, no libraries, no network calls,
no paid APIs). The slug must exist in `theme/inc/tools.php` `td_tools()`. The page renders
`<div id="td-tool" data-tool="<slug>">` and loads `core.js` then your file.

## Calculator tools (most): declare fields + a pure compute()

```js
(function () {
  function compute(v) {            // v = { fieldId: number | string | boolean }
    // pure maths only — no DOM; format money with fmt.inr()/fmt.inrFull() passed in or own helper
    return {
      total:    { label: 'Monthly rate per person', value: '₹23,450', sub: 'incl. GST' },
      rows:     [ ['Basic + VDA', '₹14,000'], ['EPF (13%)', '₹1,820', 'sub'], ['Total', '₹23,450', 'strong'] ],
      warnings: ['Rate is below the statutory minimum.'],   // red boxes
      good:     ['Above the statutory floor.'],              // green boxes
      notes:    ['ESIC applies only when gross wage ≤ ₹21,000.'],
      raw:      { total: 23450 }                             // numbers for tests
    };
  }
  var def = {
    title: 'Manpower Rate Calculator',
    fields: [ { id: 'wage', label: 'Minimum wage (monthly)', type: 'number', value: 12000, unit: '₹', group: 'Wages', help: '…' },
              { id: 'zone', label: 'Zone', type: 'select', options: [['A','Zone A'],['B','Zone B']], value: 'A', group: 'Wages' },
              { id: 'esic', label: 'ESIC applicable', type: 'checkbox', value: true, group: 'Statutory' } ],
    presets: { 'Security guard': { wage: 15000 } },       // optional quick-start buttons
    compute: compute
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }   // node tests
  if (typeof TDTools !== 'undefined') { TDTools.register('<slug>', def); }
})();
```

Inside `compute`, use the global helper when present and a local fallback for node:
`var fmt = (typeof TDTools !== 'undefined') ? TDTools : require('./core-fmt.js');` — or just define a small local `inr()`.

## Custom tools (tracker, checklist, eligibility): `render(root, TD)`

Provide `render(root, TD)` instead of `fields/compute`; build your own UI inside `root`. Keep data in
`TD.store(key, value)` (localStorage, per browser — nothing leaves the device). Export pure helper
functions on `module.exports` too, so they can be unit-tested in node.

## Rules
- Statutory constants must be correct and cited in a `notes` line (e.g. "EPF employer 12% + EDLI 0.5% + admin 0.5%").
- Never hard-code values that change by state/date (minimum wages, SOR rates): make them inputs with a help text pointing to the official source.
- Use classes from `tools.css` only (`tt-*`); no inline colours.
- Tests: `tender-direct/tests/tools/test_<slug>.py` running `node -e` on the exported def/helpers.
