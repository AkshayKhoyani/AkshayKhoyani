import json
import pytest
from tests.tools.nodeutil import run

SLUG = "l1-margin-check"


def raw(v):
    return run(SLUG, f"console.log(JSON.stringify(def.compute({json.dumps(v)}).raw))")


def test_break_even_and_target_on_bid():
    r = raw(dict(estimate=1000000, cost=850000, target=8, basis="bid"))
    assert r["breakEven"] == pytest.approx(15)
    # bid must be 850000 / 0.92
    assert r["targetBid"] == pytest.approx(850000 / 0.92)
    assert r["targetDiscount"] == pytest.approx((1 - 850000 / 0.92 / 1000000) * 100)


def test_target_on_cost_markup():
    r = raw(dict(estimate=1000000, cost=800000, target=10, basis="cost"))
    assert r["targetDiscount"] == pytest.approx(12)


def test_table_steps_and_loss_rows():
    r = raw(dict(estimate=1000000, cost=850000, target=8))
    t = r["table"]
    assert [x["discount"] for x in t] == [i * 2.5 for i in range(13)]
    assert t[6]["discount"] == 15 and t[6]["profit"] == pytest.approx(0) and not t[6]["loss"]
    assert t[7]["loss"] and t[7]["bid"] == pytest.approx(825000) and t[7]["profit"] == pytest.approx(-25000)
    assert t[0]["profitPct"] == pytest.approx(15)


def test_past_l1_average_and_competitiveness():
    assert run(SLUG, "console.log(JSON.stringify(def.parseList('12, 15.5%; -9  x')))") == [12, 15.5, 9]
    r = raw(dict(estimate=1000000, cost=850000, target=8, past="10, 12, 14"))
    assert r["pastAvg"] == pytest.approx(12) and r["canCompete"] is True
    r = raw(dict(estimate=1000000, cost=900000, target=8, past="15, 20"))
    assert r["canCompete"] is False


def test_cost_above_estimate_and_blank_inputs():
    r = run(SLUG, "const r = def.compute({estimate:100, cost:120, target:5}); console.log(JSON.stringify([r.raw.breakEven, r.warnings.length]))")
    assert r[0] == pytest.approx(-20) and r[1] >= 1
    r = run(SLUG, "const r = def.compute({}); console.log(JSON.stringify([r.raw.breakEven, r.total.value, r.warnings.length]))")
    assert r == [None, "—", 1]
