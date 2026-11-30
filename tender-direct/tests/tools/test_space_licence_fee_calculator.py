import pytest
from tests.tools.nodeutil import run

SLUG = "space-licence-fee-calculator"
BASE = dict(area=10, feeMode="rate", rate=1000, lump=0, esc=10, escEvery=1, years=3, model="fixed", share=0,
            sales=100000, salesGrowth=0, stockPct=0, staff=0, utilities=0, other=0, capex=0, depMonths=6,
            upfront=0, gst=18, gstCost=False, margin=10)


def calc(**kw):
    v = dict(BASE, **kw)
    import json
    return run(SLUG, f"console.log(JSON.stringify(def.compute({json.dumps(v)}).raw))")


def test_escalation_compounds_yearly():
    r = calc()
    fees = [y["monthlyFee"] for y in r["schedule"]]
    assert fees == pytest.approx([10000, 11000, 12100])
    assert r["totalFee"] == pytest.approx(12 * (10000 + 11000 + 12100))
    assert r["deposit"] == pytest.approx(60000)


def test_escalation_every_three_years_and_partial_year():
    r = calc(escEvery=3, esc=15, years=4.5)
    fees = [y["monthlyFee"] for y in r["schedule"]]
    assert fees == pytest.approx([10000, 10000, 10000, 11500, 11500])
    assert [y["months"] for y in r["schedule"]] == [12, 12, 12, 12, 6]


def test_mag_vs_share_switch():
    # MAG 10000 escalating 10%; share 11% of 100000 = 11000 -> share in Y1, tie Y2 (MAG), MAG in Y3
    r = calc(model="mag", share=11)
    s = r["schedule"]
    assert [y["basis"] for y in s] == ["share", "mag", "mag"]
    assert [y["monthlyFee"] for y in s] == pytest.approx([11000, 11000, 12100])


def test_break_even_fixed_and_share_region():
    # fixed: (staff 20000 + fee 10000*1.18) / (1 - 0.4)
    r = calc(staff=20000, stockPct=40, gstCost=True)
    assert r["breakEven"] == pytest.approx((20000 + 11800) / 0.6)
    # MAG model where break-even falls in the revenue-share region
    r = calc(model="mag", share=20, staff=20000, stockPct=40, rate=100)  # MAG 1000
    assert r["breakEven"] == pytest.approx(20000 / (1 - 0.4 - 0.2))
    assert r["monthlyProfit"] == pytest.approx(100000 - 20000 - 40000 - 20000)


def test_max_rate_meets_target_margin():
    r = calc(staff=30000, stockPct=40, margin=10, years=1, esc=0)
    # profit margin 10% of 100000 => fee = 100000 - 40000 - 30000 - 10000 = 20000 => 2000 / sq m
    assert r["maxBaseFee"] == pytest.approx(20000, rel=1e-6)
    assert r["maxRate"] == pytest.approx(2000, rel=1e-6)


def test_lump_mode_and_blank_inputs():
    r = calc(feeMode="lump", lump=50000, area=0)
    assert r["baseFee"] == 50000 and r["maxRate"] is None
    out = run(SLUG, "const r = def.compute({}); console.log(JSON.stringify({t: r.total.value, n: r.rows.length, w: r.warnings.length}))")
    assert out["n"] > 0 and out["w"] >= 1
    out = run(SLUG, "const r = def.compute({area:'', rate:'', years:''}); console.log(JSON.stringify(r.raw.totalFee))")
    assert out == 0
