import json
from tools.nodeutil import run

SLUG = "manpower-rate-calculator"
BASE = {"basic": 12000, "vda": 0, "wageBasis": "month", "paid": 0, "days": 26, "hours": 8, "persons": 10,
        "relievers": 0, "epf": True, "epfFull": False, "epfCeiling": 15000, "epfRate": 12, "epfAdmin": 0.5,
        "edli": 0.5, "esicMode": "auto", "esicThreshold": 21000, "esicRate": 3.25, "bonus": True,
        "bonusPct": 8.33, "bonusFloor": 7000, "bonusElig": 21000, "leavePct": 5, "gratuity": False,
        "gratuityPct": 4.81, "lwf": 0, "uniform": 300, "service": 5, "gst": 18}


def calc(**kw):
    v = dict(BASE, **kw)
    return run(SLUG, f"process.stdout.write(JSON.stringify(def.compute({json.dumps(v)})));")


def close(a, b):
    return abs(a - b) < 1e-6


def test_normal_unskilled_rate_build_up():
    raw = calc()["raw"]
    assert close(raw["epf"], 1440) and close(raw["epfAdmin"], 60) and close(raw["edli"], 60)
    assert raw["esicApplies"] and close(raw["esic"], 390)
    assert close(raw["bonus"], 12000 * 0.0833)
    floor = 12000 + 1440 + 60 + 60 + 390 + 999.6 + 600 + 300
    assert close(raw["floor"], floor)
    assert close(raw["rate"], floor * 1.05 * 1.18)
    assert close(raw["monthly"], raw["rate"] * 10) and close(raw["annual"], raw["rate"] * 120)


def test_epf_ceiling_and_full_wage_option():
    raw = calc(basic=18000)["raw"]
    assert close(raw["epfBase"], 15000) and close(raw["epf"], 1800)
    raw = calc(basic=18000, epfFull=True)["raw"]
    assert close(raw["epf"], 2160) and close(raw["edli"], 75)   # EDLI stays on the ceiling
    raw = calc(basic=18000, epf=False)["raw"]
    assert raw["epf"] == 0 and raw["edli"] == 0


def test_esic_threshold_crossing_and_override():
    assert calc(basic=21000)["raw"]["esicApplies"] is True
    r = calc(basic=21001)
    assert r["raw"]["esicApplies"] is False and r["raw"]["esic"] == 0
    assert any("above the" in n for n in r["notes"])
    assert calc(basic=25000, esicMode="yes")["raw"]["esic"] > 0
    assert calc(basic=10000, esicMode="no")["raw"]["esic"] == 0


def test_bonus_cap_at_higher_of_7000_and_minimum_wage():
    # paid above minimum: bonus worked on max(7000, min wage) = 12000, not 15000
    r = calc(basic=12000, paid=15000)
    assert close(r["raw"]["bonusBase"], 12000) and close(r["raw"]["bonus"], 12000 * 0.0833)
    assert any("Sec 12" in n for n in r["notes"])
    # minimum wage below 7000: cap is 7000
    raw = calc(basic=6000, paid=9000)["raw"]
    assert close(raw["bonusBase"], 7000)
    # above the ₹21,000 eligibility limit: no statutory bonus
    assert calc(basic=22000)["raw"]["bonus"] == 0


def test_zero_service_charge_warns_with_floor():
    r = calc(service=0)
    assert any("liable to rejection as per court rulings" in w for w in r["warnings"])
    assert any("minimum service charge" in w for w in r["warnings"])
    assert close(r["raw"]["exGst"], r["raw"]["floor"])
    assert calc(service=-2)["warnings"]
    assert not calc(service=5)["warnings"]


def test_overtime_relievers_daily_and_blank_inputs():
    raw = calc(hours=12)["raw"]
    assert close(raw["ot"], 12000 / 26 / 8 * 2 * 4 * 26)
    raw = calc(relievers=16.67)["raw"]
    assert close(raw["relieverLoad"], raw["perPerson"] * 0.1667)
    assert close(calc(basic=500, wageBasis="day")["raw"]["minWage"], 13000)
    r = run(SLUG, "process.stdout.write(JSON.stringify(def.compute({basic:'', vda:'', days:0, persons:0, hours:''})));")
    assert r["raw"]["monthly"] == 0 and r["warnings"]
