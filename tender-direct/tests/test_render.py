import json
import spec
import td
from test_spec import BASE


def S(**over):
    d = json.loads(json.dumps(BASE))
    d.update(over)
    spec.validate(d)
    return spec.normalise(d)


def test_missing_value_renders_placeholder():
    html = td.render(S(money={"estimated_value": None, "emd_value": None, "document_fee": None}))
    assert "see official tender document" in html
    assert "₹0" not in html


def test_money_formats_indian():
    html = td.render(S())
    assert "₹2.4 Cr" in html and "₹4.8 Lakh" in html


def test_official_link_and_deadline_in_summary():
    html = td.render(S())
    assert 'href="https://bidplus.gem.gov.in/showbidDocument/1234567"' in html
    assert "15 Dec 2026, 3:00 PM" in html
    assert "GEM/2026/B/1234567" in html


def test_faq_and_hindi_summary_sections():
    html = td.render(S())
    assert "Frequently Asked Questions" in html and "<h3>Q1?</h3>" in html
    assert "NTPC ne transformer spares" in html


def test_award_and_corrigendum_sections_only_when_set():
    plain = td.render(S())
    assert "Awarded" not in plain and "Corrigendum" not in plain
    html = td.render(S(award_info="Awarded to ABC Ltd on 20 Jan 2027", corrigendum=["Last date extended to 22 Dec 2026"],
                       updated_note="Updated on 10 Dec 2026: last date extended"))
    assert "Awarded to ABC Ltd" in html and "Last date extended to 22 Dec 2026" in html
    assert html.index("Updated on 10 Dec 2026") < html.index("Quick Summary")


def test_html_escapes_text():
    html = td.render(S(org_name="M/s A & B <Pvt> Ltd"))
    assert "A &amp; B &lt;Pvt&gt;" in html


def test_post_payload_meta_keys():
    p = td.post_payload(S(), "<p>x</p>", status="draft", media_id=7)
    m = p["meta"]
    assert m["_td_tender_id"] == "GEM/2026/B/1234567"
    assert m["_td_submission_deadline"] == "2026-12-15" and m["_td_deadline_time"] == "15:00"
    assert m["_td_estimated_value"] == "24000000" and m["_td_document_fee"] == ""
    assert p["status"] == "draft" and p["featured_media"] == 7


def test_find_existing_by_tender_id(monkeypatch):
    calls = []

    def fake_req(method, path, data=None, **k):
        calls.append(path)
        return [{"id": 42}]
    monkeypatch.setattr(td, "req", fake_req)
    assert td.find_existing("GEM/2026/B/1234567") == 42
    assert "td_tender_id=GEM%2F2026%2FB%2F1234567" in calls[0] and "status=" in calls[0]


def test_find_existing_none(monkeypatch):
    monkeypatch.setattr(td, "req", lambda *a, **k: [])
    assert td.find_existing("X") is None


def test_term_ids_matches_html_escaped_names(monkeypatch):
    calls = []

    def fake_req(method, path, data=None, **k):
        calls.append(path)
        return [{"id": 3, "name": "IT &amp; Software"}, {"id": 4, "name": "Railways"}]
    monkeypatch.setattr(td, "req", fake_req)
    assert td.term_ids("tender_category", "IT & Software") == [3]
    assert "search=" not in calls[0]


def test_needs_image_only_for_new_or_forced():
    assert td.needs_image(target=None, no_image=False, new_image=False) is True
    assert td.needs_image(target=45, no_image=False, new_image=False) is False
    assert td.needs_image(target=45, no_image=False, new_image=True) is True
    assert td.needs_image(target=None, no_image=True, new_image=False) is False


def test_submit_indexnow_calls_rank_math(monkeypatch):
    seen = []
    monkeypatch.setattr(td, "req", lambda m, p, d=None, **k: seen.append((m, p, d)) or {})
    td.submit_indexnow("https://tenderdirect.in/tender/x/")
    assert seen == [("POST", "/rankmath/v1/in/submitUrls", {"urls": "https://tenderdirect.in/tender/x/"})]


def test_find_existing_sends_org_and_rejects_ambiguous(monkeypatch):
    seen = []
    monkeypatch.setattr(td, "req", lambda m, p, *a, **k: seen.append(p) or [{"id": 1}, {"id": 2}])
    import pytest
    with pytest.raises(SystemExit, match="ambiguous"):
        td.find_existing("NIT-03/2026-27", "Some Municipal Council")
    assert "td_org=Some+Municipal+Council" in seen[0]


def test_create_conflict_falls_back_to_update(monkeypatch):
    calls = []

    def fake_req(method, path, data=None, **k):
        calls.append((method, path))
        if method == "POST" and path == "/wp/v2/tender":
            raise td.Conflict("exists")
        if method == "GET":
            return [{"id": 77}]
        return {"id": 77, "status": "publish", "link": "x"}
    monkeypatch.setattr(td, "req", fake_req)
    post = td.save_tender({"title": "t"}, target=None, tender_id="T1", org_name="O")
    assert post["id"] == 77 and ("POST", "/wp/v2/tender/77") in calls


def test_square_brackets_cannot_become_shortcodes():
    html = td.render(S(intro=["See [td_hub limit=60] and [embed]x[/embed]"]))
    assert "[td_hub" not in html and "[embed]" not in html
    assert "&#91;td_hub limit=60&#93;" in html
