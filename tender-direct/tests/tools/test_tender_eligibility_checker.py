from tests.tools.nodeutil import run

SLUG = "tender-eligibility-checker"


def test_turnover_average_over_selected_years():
    r = run(SLUG, """
      console.log(JSON.stringify({a3: def.avgTurnover(['300', '200', '100'], 3), a2: def.avgTurnover([300, 200, 100], 2),
        a1: def.avgTurnover([300, 200, 100], 1), blank: def.avgTurnover(['300', '', '0'], 3)}));""")
    assert r["a3"]["avg"] == 200 and r["a2"]["avg"] == 250 and r["a1"]["avg"] == 300
    assert r["blank"]["avg"] == 100 and r["blank"]["missing"] == 1


def test_experience_standard_rule_any_of_three_options():
    r = run(SLUG, """
      const C = 1000000, ref = '2026-06-30';
      const ev = w => def.evalExperience(w, C, 'std', 7, ref);
      const three40 = ev([{value: 400000, date: '2024-01-01'}, {value: 450000, date: '2023-01-01'}, {value: 400000, date: '2022-01-01'}]);
      const two50 = ev([{value: 500000, date: '2024-01-01'}, {value: 600000, date: '2023-01-01'}]);
      const one80 = ev([{value: 800000, date: '2025-01-01'}]);
      const fail = ev([{value: 799999, date: '2025-01-01'}, {value: 399999, date: '2024-01-01'}, {value: 450000, date: '2024-02-01'}]);
      console.log(JSON.stringify({three40: three40.pass, two50: two50.pass, one80: one80.pass, fail: fail.pass,
        failCounts: fail.options.map(o => o.qualifying.length), thr: one80.options.map(o => o.threshold)}));""")
    assert r["three40"] and r["two50"] and r["one80"]
    assert not r["fail"] and r["failCounts"] == [2, 1, 0]
    assert r["thr"] == [400000, 500000, 800000]


def test_experience_date_window_boundaries_and_single_rules():
    r = run(SLUG, """
      const C = 1000000, ref = '2026-06-30';
      const big = d => [{value: 900000, date: d}];
      console.log(JSON.stringify({
        edge: def.evalExperience(big('2019-06-30'), C, '1x80', 7, ref).pass,       // exactly 7 years back: inside
        before: def.evalExperience(big('2019-06-29'), C, '1x80', 7, ref),           // one day earlier: outside
        future: def.evalExperience(big('2026-07-01'), C, '1x80', 7, ref).pass,
        undated: def.evalExperience([{value: 900000, date: ''}], C, '1x80', 7, ref).skipped.length,
        only3x40: def.evalExperience([{value: 900000, date: '2025-01-01'}], C, '3x40', 7, ref).pass,
        custom: def.evalExperience([{value: 300000, date: '2025-01-01'}, {value: 300000, date: '2024-01-01'}], C, 'custom', 5, ref, {count: 2, pct: 30}).pass,
        noCost: def.evalExperience(big('2025-01-01'), 0, '1x80', 7, ref).pass}));""")
    assert r["edge"] is True
    assert r["before"]["pass"] is False and r["before"]["from"] == "2019-06-30"
    assert r["future"] is False and r["undated"] == 1
    assert r["only3x40"] is False and r["custom"] is True and r["noCost"] is False


def test_evaluate_verdict_missing_docs_and_relaxation():
    r = run(SLUG, """
      const a = {turnoverMin: 5000000, turnoverYears: 3, estCost: 1000000, rule: 'std', expYears: 7, refDate: '2026-06-30',
                 networthPositive: true, solvencyMin: 400000, regs: {gst: true, pan: true, epf: true}, exemptionAllowed: false};
      const h = {turnovers: [6000000, 5000000, 4000000], works: [{value: 850000, date: '2025-03-01'}], networth: 1000000, solvency: 500000,
                 regs: {gst: true, pan: true}, mse: true};
      const ok = def.evaluate(a, Object.assign({}, h, {regs: {gst: true, pan: true, epf: true}}));
      const miss = def.evaluate(a, h);
      const low = Object.assign({}, h, {turnovers: [1000000, 1000000, 1000000], regs: {gst: true, pan: true, epf: true}});
      const noRelax = def.evaluate(a, low);
      const relax = def.evaluate(Object.assign({}, a, {exemptionAllowed: true}), low);
      const relaxNotMse = def.evaluate(Object.assign({}, a, {exemptionAllowed: true}), Object.assign({}, low, {mse: false}));
      const st = r => r.criteria.reduce((m, c) => (m[c.key] = c.status, m), {});
      console.log(JSON.stringify({ok: ok.verdict, okSt: st(ok), miss: miss.verdict, missing: miss.missing, noRelax: noRelax.verdict,
        relax: relax.verdict, relaxT: st(relax).turnover, relaxNotMse: relaxNotMse.verdict, empty: def.evaluate({}, {}).verdict,
        neg: st(def.evaluate({networthPositive: true}, {networth: -5}))}));""")
    assert r["ok"] == "go" and set(r["okSt"].values()) == {"go"}
    assert r["miss"] == "nogo" and r["missing"] == ["EPF registration"]
    assert r["noRelax"] == "nogo"
    assert r["relax"] == "go-relaxed" and r["relaxT"] == "relaxed"
    assert r["relaxNotMse"] == "nogo"
    assert r["empty"] == "incomplete"
    assert r["neg"] == {"networth": "nogo"}
