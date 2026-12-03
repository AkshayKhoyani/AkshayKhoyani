import json
from tools.nodeutil import run

SLUG = "emd-calculator"


def calc(v):
    return run(SLUG, f"process.stdout.write(JSON.stringify(def.compute({json.dumps(v)})));")


def test_general_bidder_emd_pbg_and_bg_costs():
    r = calc({"value": 5000000, "emdMode": "pct", "emdPct": 2, "category": "general", "pbgPct": 5,
              "emdMonths": 6, "pbgMonths": 12, "emdForm": "bg", "pbgForm": "bg",
              "bgComm": 1, "bgFee": 500, "fdMargin": 10, "costOfFunds": 12})
    raw = r["raw"]
    assert raw["emd"] == 100000 and raw["pbg"] == 250000
    assert abs(raw["emdBgCost"] - (100000 * 0.01 * 0.5 + 500)) < 1e-6
    assert abs(raw["pbgBgCost"] - (250000 * 0.01 + 500)) < 1e-6
    assert abs(raw["cashBlocked"] - 35000) < 1e-6
    assert abs(raw["emdInterest"] - 10000 * 0.12 * 0.5) < 1e-6
    assert abs(raw["total"] - (1000 + 3000 + 600 + 3000)) < 1e-6
    assert not r["warnings"]


def test_mse_startup_gem_exempt_from_emd():
    for cat in ("mse", "startup", "gem"):
        r = calc({"value": 5000000, "emdPct": 2, "category": cat})
        assert r["raw"]["exempt"] is True and r["raw"]["emd"] == 0
        assert r["raw"]["emdNominal"] == 100000
        assert r["raw"]["pbg"] == 250000          # performance security is not exempt
        assert any("proof" in g for g in r["good"])
    assert calc({"category": "general"})["raw"]["exempt"] is False


def test_fixed_emd_and_cash_mode_blocks_full_amount():
    r = calc({"value": 1000000, "emdMode": "fixed", "emdFixed": 25000, "emdForm": "cash",
              "pbgPct": 3, "pbgForm": "cash", "emdMonths": 6, "pbgMonths": 12, "costOfFunds": 10})
    raw = r["raw"]
    assert raw["emd"] == 25000 and raw["emdBgCost"] == 0 and raw["emdBlocked"] == 25000
    assert raw["pbg"] == 30000 and raw["pbgBlocked"] == 30000
    assert abs(raw["total"] - (25000 * 0.1 * 0.5 + 30000 * 0.1)) < 1e-6


def test_zero_and_blank_inputs_do_not_crash():
    r = calc({"value": 0, "emdPct": "", "pbgPct": "", "bgComm": None, "emdMonths": 0})
    assert r["raw"]["total"] == 0 and r["raw"]["emd"] == 0
    assert any("tender value" in w for w in r["warnings"])
    r = calc({})
    assert r["raw"]["emd"] > 0


def test_pbg_outside_gfr_range_warns_and_notes_cite_gfr():
    r = calc({"value": 1000000, "pbgPct": 12})
    assert any("3–10%" in w for w in r["warnings"])
    notes = " ".join(r["notes"])
    assert "Rule 170" in notes and "Rule 171" in notes and "Bid Securing Declaration" in notes
    assert "as per the tender document" in notes
