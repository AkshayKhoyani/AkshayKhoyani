import json
from tools.nodeutil import run

SLUG = "gem-bid-price-check"
BASE = {"yourPrice": 108000, "l1": 100000, "cost": 90000, "targetMargin": 5, "mse": True, "mseBand": 15,
        "mii": False, "miiBand": 20, "decrement": 0.5}


def calc(**kw):
    v = dict(BASE, **kw)
    return run(SLUG, f"process.stdout.write(JSON.stringify(def.compute({json.dumps(v)})));")


def close(a, b):
    return abs(a - b) < 1e-6


def test_position_floor_ra_steps_and_profit_at_l1():
    r = calc()
    raw = r["raw"]
    assert close(raw["gapPct"], 8) and raw["isL1"] is False
    assert close(raw["floor"], 94500) and close(raw["step"], 540)
    assert raw["steps"] == 25 and close(raw["priceAfterSteps"], 94500)
    assert close(raw["profitAtL1"], 10000) and close(raw["profitAtL1Pct"], 10)
    assert "8% above L1" in r["total"]["value"]
    assert any("25%" in g for g in r["good"])


def test_mse_band_boundary():
    assert calc(yourPrice=115000)["raw"]["mseEligible"] is True      # exactly L1 + 15%
    r = calc(yourPrice=115001)
    assert r["raw"]["inMseBand"] is False and r["raw"]["mseEligible"] is False
    assert any("Outside the MSE" in w for w in r["warnings"])
    assert calc(yourPrice=110000, mse=False)["raw"]["mseEligible"] is False


def test_mii_band_boundary_class_one():
    assert calc(yourPrice=120000, mii=True)["raw"]["miiEligible"] is True
    assert calc(yourPrice=120001, mii=True)["raw"]["miiEligible"] is False
    assert calc(yourPrice=110000, mii=False)["raw"]["miiEligible"] is False
    assert any("as per the bid document" in n for n in calc()["notes"])


def test_l1_below_cost_and_already_l1():
    r = calc(l1=85000)
    assert close(r["raw"]["profitAtL1"], -5000)
    assert any("below your cost" in w for w in r["warnings"])
    r = calc(yourPrice=99000)
    assert r["raw"]["isL1"] is True and "L1" in r["total"]["value"]


def test_zero_blank_inputs_and_zero_decrement():
    r = calc(decrement=0)
    assert r["raw"]["steps"] == 0 and r["raw"]["step"] == 0
    r = run(SLUG, "process.stdout.write(JSON.stringify(def.compute({yourPrice:'', l1:0, cost:'', decrement:''})));")
    assert r["warnings"] and r["raw"]["gapPct"] == 0
    assert calc(yourPrice=90000)["raw"]["steps"] == 0                # already below floor
