import json
import pytest
from tests.tools.nodeutil import run

SLUG = "building-cost-estimator"
ZERO = dict(elecPct=0, plumbPct=0, firePct=0, liftPct=0, contPct=0, ohpPct=0, cessPct=0, gstPct=0)


def raw(v):
    return run(SLUG, f"console.log(JSON.stringify(def.compute({json.dumps(v)}).raw))")


def test_plinth_area_with_addons():
    r = raw(dict(ZERO, mode="plinth", area=100, plinthRate=20000, elecPct=12.5, plumbPct=7.5, contPct=3, gstPct=18))
    assert r["base"] == 2000000
    assert r["services"] == pytest.approx(400000)
    assert r["contingency"] == pytest.approx(72000)
    assert r["total"] == pytest.approx(2472000 * 1.18)
    assert r["perSqm"] == pytest.approx(2472000 * 1.18 / 100)
    assert r["perSqft"] == pytest.approx(r["perSqm"] / 10.7639)


def test_item_wise_sum():
    r = raw(dict(ZERO, mode="item", area=50, excQty=10, excRate=300, rccQty=5, rccRate=14000, doorsQty=2, doorsRate=6000))
    assert r["base"] == pytest.approx(3000 + 70000 + 12000)
    assert r["total"] == pytest.approx(85000)


def test_vs_estimate_sign():
    v = dict(ZERO, mode="plinth", area=100, plinthRate=10000)
    assert raw(dict(v, estimate=800000))["vsEst"] == pytest.approx(25)
    assert raw(dict(v, estimate=1250000))["vsEst"] == pytest.approx(-20)


def test_low_bid_warning_and_cess():
    out = run(SLUG, "const r = def.compute({mode:'plinth', area:100, plinthRate:10000, cessPct:1, gstPct:0, estimate:2000000});"
                    "console.log(JSON.stringify([r.raw.cess, r.warnings.some(w=>w.indexOf('NIT')>=0)]))")
    assert out[0] == pytest.approx(10000) and out[1] is True


def test_blank_inputs_do_not_crash():
    r = run(SLUG, "const r = def.compute({}); console.log(JSON.stringify([r.raw.total, r.raw.perSqm, r.warnings.length]))")
    assert r[0] == 0 and r[1] is None and r[2] >= 1
    r = run(SLUG, "const r = def.compute({mode:'item', area:''}); console.log(JSON.stringify(r.raw.total))")
    assert r == 0
