import re

from tests.tools.nodeutil import run

SLUG = "emd-refund-tracker"
BASE = "const e = {type: 'EMD', mode: 'DD', amount: 100000, refDate: '2026-01-01', refundDays: 30};"


def test_status_overdue_boundary():
    # due date = 2026-01-31; due on that day, overdue from the next day
    r = run(SLUG, BASE + """
      const s = d => def.entryStatus(e, d);
      console.log(JSON.stringify({before: s('2026-01-20'), early: s('2026-01-23'), on: s('2026-01-31'), after: s('2026-02-01'), later: s('2026-03-02')}));""")
    assert r["on"]["dueDate"] == "2026-01-31"
    assert r["before"]["status"] == "pending" and r["before"]["daysLeft"] == 11
    assert r["early"]["status"] == "pending" and r["early"]["daysLeft"] == 8
    assert r["on"]["status"] == "due" and r["on"]["daysLeft"] == 0
    assert r["after"]["status"] == "overdue" and r["after"]["daysOverdue"] == 1
    assert r["later"]["daysOverdue"] == 30


def test_due_window_is_seven_days_and_refunded_and_missing_date():
    r = run(SLUG, BASE + """
      console.log(JSON.stringify({
        d7: def.entryStatus(e, '2026-01-24').status, d8: def.entryStatus(e, '2026-01-23').status,
        refunded: def.entryStatus(Object.assign({}, e, {refunded: true}), '2026-05-01').status,
        nodate: def.entryStatus(Object.assign({}, e, {refDate: ''}), '2026-05-01'),
        pbgDefault: def.entryStatus({type: 'PBG', mode: 'BG', amount: 1, refDate: '2026-01-01'}, '2026-01-01').dueDate,
        bg: def.entryStatus({type: 'PBG', mode: 'BG', amount: 1, refDate: '2026-01-01', bgExpiry: '2026-01-20'}, '2026-01-01').bgAlert}));""")
    assert r["d7"] == "due" and r["d8"] == "pending"
    assert r["refunded"] == "refunded"
    assert r["nodate"]["status"] == "pending" and r["nodate"]["dueDate"] is None
    assert r["pbgDefault"] == "2026-03-02"   # 60-day default for PBG
    assert "19 days" in r["bg"]


def test_summary_and_sort_overdue_first():
    r = run(SLUG, """
      const L = [
        {id: 'a', type: 'EMD', mode: 'DD', amount: 50000, refDate: '2026-06-01', refundDays: 30},   // due 07-01 -> pending on 06-10
        {id: 'b', type: 'EMD', mode: 'DD', amount: 20000, refDate: '2026-04-01', refundDays: 30},   // due 05-01 -> overdue 40
        {id: 'c', type: 'SD', mode: 'online', amount: 10000, refDate: '2026-01-01', refundDays: 30, refunded: true},
        {id: 'd', type: 'EMD', mode: 'BG', amount: 30000, refDate: '2026-05-01', refundDays: 30},   // due 05-31 -> overdue 10
        {id: 'e', type: 'EMD', mode: 'DD', amount: 5000, refDate: '2026-05-10', refundDays: 30}];   // due 06-09 -> overdue 1
      const t = '2026-06-10';
      console.log(JSON.stringify({sum: def.summarize(L, t), order: def.sortEntries(L, t).map(x => x.id)}));""")
    assert r["sum"]["blocked"] == 105000
    assert r["sum"]["overdueAmount"] == 55000
    assert r["sum"]["count"] == {"pending": 1, "due": 0, "overdue": 3, "refunded": 1}
    assert r["order"] == ["b", "d", "e", "a", "c"]


def test_backup_roundtrip_cleans_entries():
    r = run(SLUG, """
      const b = def.parseBackup(JSON.stringify({entries: [{org: 'PWD', amount: '1500', type: 'XX', mode: 'cash', refDate: 'bad', evil: '<x>'}, null], profile: {company: 'ABC'}}));
      const arr = def.parseBackup('[{"org":"A","amount":5}]');
      let err = null; try { def.parseBackup('{"foo":1}'); } catch (x) { err = x.message; }
      console.log(JSON.stringify({b, arr: arr.entries.length, err}));""")
    e = r["b"]["entries"][0]
    assert len(r["b"]["entries"]) == 1
    assert e["amount"] == 1500 and e["type"] == "EMD" and e["mode"] == "online" and e["refDate"] == "" and "evil" not in e
    assert e["refundDays"] == 30 and e["id"]
    assert r["b"]["profile"] == {"company": "ABC"} and r["arr"] == 1 and r["err"]


def test_letters_mention_rti_fee_and_samadhaan_portal():
    r = run(SLUG, BASE + """
      const p = {company: 'ABC Infra', signatory: 'R. Kumar'};
      const t = '2026-03-02';
      console.log(JSON.stringify({l: def.refundLetter(e, p, t), rti: def.rtiDraft(e, p, t), m: def.samadhaanNote(e, p, t)}));""")
    assert "30 day(s)" in r["l"] and "ABC Infra" in r["l"] and "31-01-2026" in r["l"]
    assert "SECTION 6(1)" in r["rti"] and "RIGHT TO INFORMATION ACT, 2005" in r["rti"]
    assert "₹10 as per the RTI Act" in r["rti"] and "state" in r["rti"].lower()
    assert set(re.findall(r"₹\s?[\d,]+", r["rti"])) <= {"₹10", "₹1,00,000"}   # only the RTI fee and the deposit itself
    assert "https://samadhaan.msme.gov.in" in r["m"] and "45 days" in r["m"]
