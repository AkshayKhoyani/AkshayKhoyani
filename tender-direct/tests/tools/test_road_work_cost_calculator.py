import json
import pytest
from tests.tools.nodeutil import run

SLUG = "road-work-cost-calculator"


def raw(v):
    return run(SLUG, f"console.log(JSON.stringify(def.compute({json.dumps(v)}).raw))")


def full(v):
    return run(SLUG, f"console.log(JSON.stringify(def.compute({json.dumps(v)})))")


def test_bitumen_and_concrete_item_maths():
    r = raw(dict(bitQty=100, bitUnit="cum", bitDensity=2.4, bitMixRate=3000, bitPct=5, bitPrice=50000,
                 concQty=10, cementBags=8, cementPrice=400, steelKg=80, steelPrice=60, concOther=2000))
    assert r["bitumenT"] == pytest.approx(12)            # 240 t mix x 5 %
    assert r["bit"] == pytest.approx(240 * 3000 + 12 * 50000)
    assert r["cement"] == pytest.approx(32000) and r["steel"] == pytest.approx(48000)
    assert r["conc"] == pytest.approx(32000 + 48000 + 20000)


def test_split_overheads_cess_gst_chain():
    r = raw(dict(earthQty=100, earthRate=100, manDays=10, wage=500, jcbHrs=5, jcbRate=1000,
                 leadQty=100, leadKm=2, leadRate=5, ohPct=7.5, profitPct=7.5, cessPct=1, gstPct=18))
    assert (r["material"], r["labour"], r["machinery"], r["carriage"]) == (10000, 5000, 5000, 1000)
    assert r["direct"] == 21000
    assert r["oh"] + r["profit"] == pytest.approx(21000 * 0.15)
    assert r["exGst"] == pytest.approx(21000 * 1.15 * 1.01)
    assert r["total"] == pytest.approx(21000 * 1.15 * 1.01 * 1.18)


def test_vs_estimate_sign_and_basis():
    base = dict(earthQty=1000, earthRate=100, ohPct=0, profitPct=0, cessPct=0, gstPct=18)
    above = raw(dict(base, estimate=100000, estBasis="incl"))   # 118000 vs 100000
    assert above["vsEst"] == pytest.approx(18)
    below = raw(dict(base, estimate=125000, estBasis="ex"))     # 100000 vs 125000
    assert below["vsEst"] == pytest.approx(-20)


def test_abnormally_low_warning():
    v = dict(earthQty=1000, earthRate=100, ohPct=0, profitPct=0, cessPct=0, gstPct=0)
    low = full(dict(v, estimate=125000))
    assert any("check the NIT" in w for w in low["warnings"])
    ok = full(dict(v, estimate=110000))
    assert not any("check the NIT" in w for w in ok["warnings"]) and ok["good"]


def test_blank_inputs_do_not_crash():
    r = full({})
    assert r["raw"]["total"] == 0 and r["raw"]["vsEst"] is None and r["warnings"]
    fields = run(SLUG, "const v={}; def.fields.forEach(f=>v[f.id]=f.value); const r=def.compute(v); console.log(JSON.stringify([r.raw.total>0, Object.keys(def.presets).length]))")
    assert fields == [True, 4]
