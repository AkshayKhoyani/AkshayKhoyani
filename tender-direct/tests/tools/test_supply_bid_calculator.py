import json
from tools.nodeutil import run

SLUG = "supply-bid-calculator"
BASE = {"unitCost": 1000, "qty": 100, "gst": "18", "freightMode": "unit", "freight": 20, "packaging": 10,
        "insurancePct": 0, "install": 0, "warrantyPct": 0, "overheadsPct": 0, "ldPct": 0,
        "paymentDays": 0, "capitalRate": 12, "marginPct": 10, "localContent": 0}


def calc(**kw):
    v = dict(BASE, **kw)
    return run(SLUG, f"process.stdout.write(JSON.stringify(def.compute({json.dumps(v)})));")


def close(a, b):
    return abs(a - b) < 1e-6


def test_simple_cost_plus_margin_and_gst():
    raw = calc()["raw"]
    assert close(raw["cost"], 1030) and close(raw["price"], 1133)
    assert close(raw["priceInc"], 1133 * 1.18)
    assert close(raw["totalEx"], 113300) and close(raw["totalInc"], 113300 * 1.18)
    assert close(raw["profit"], 10300) and close(raw["profitPct"], 103 / 1133 * 100)
    assert close(raw["breakEven"], 1030)


def test_full_provisions_interest_and_lump_sums():
    raw = calc(freightMode="lump", freight=5000, insurancePct=1, install=10000, warrantyPct=2,
               overheadsPct=5, paymentDays=73, capitalRate=10)["raw"]
    assert close(raw["freightPU"], 50) and close(raw["installPU"], 100)
    assert close(raw["insurance"], (1000 + 10 + 50) * 0.01)
    direct = 1000 + 10 + 50 + 10.6 + 100 + 20
    assert close(raw["direct"], direct)
    assert close(raw["finance"], direct * 1.05 * 0.10 * 73 / 365)
    assert close(raw["cost"], direct * 1.05 * (1 + 0.02))


def test_ld_risk_preserves_margin():
    raw = calc(ldPct=10)["raw"]
    assert close(raw["price"], 1030 * 1.1 / 0.9)
    assert close(raw["profitPU"], 103) and close(raw["breakEven"], 1030 / 0.9)
    assert close(raw["ldProvision"], raw["price"] * 0.1)


def test_make_in_india_class_boundaries():
    assert calc(localContent=50)["raw"]["miiClass"] == "I"
    assert calc(localContent=49.9)["raw"]["miiClass"] == "II"
    assert calc(localContent=20)["raw"]["miiClass"] == "II"
    assert calc(localContent=19.99)["raw"]["miiClass"] == "non-local"
    assert any("PPP-MII Order" in n for n in calc()["notes"])


def test_zero_quantity_and_blank_inputs_do_not_crash():
    r = calc(qty=0, freightMode="lump", freight=5000, install=1000)
    assert r["raw"]["totalEx"] == 0 and r["raw"]["installPU"] == 0
    assert any("quantity" in w for w in r["warnings"])
    r = run(SLUG, "process.stdout.write(JSON.stringify(def.compute({unitCost:'', qty:'', marginPct:0, gst:'0'})));")
    assert r["warnings"] and r["raw"]["priceInc"] == r["raw"]["price"]
