import hubs


def test_state_hubs_only_for_states_with_tenders():
    pages = hubs.desired_pages({"Gujarat": 3, "Jammu & Kashmir": 1, "Bihar": 0})
    slugs = [p["slug"] for p in pages]
    assert "tenders-in-gujarat" in slugs and "tenders-in-jammu-kashmir" in slugs
    assert "tenders-in-bihar" not in slugs


def test_fixed_hubs_always_present():
    slugs = [p["slug"] for p in hubs.desired_pages({})]
    assert {"closing-soon-tenders", "new-tenders-today", "big-value-tenders"} <= set(slugs)


def test_state_hub_content_uses_live_shortcode():
    p = next(p for p in hubs.desired_pages({"Gujarat": 2}) if p["slug"] == "tenders-in-gujarat")
    assert '[td_hub state="Gujarat"]' in p["content"]
    assert p["title"] == "Gujarat Tenders 2026 – Latest Govt, PSU, Municipal & Private Tenders"
    assert len(p["seo_title"]) <= 65 and len(p["seo_description"]) <= 160


def test_page_needs_update():
    want = {"title": "A", "content": "<p>x</p>"}
    assert hubs.needs_update(None, want) == "create"
    assert hubs.needs_update({"title": {"raw": "A"}, "content": {"raw": "<p>x</p>"}}, want) is None
    assert hubs.needs_update({"title": {"raw": "A"}, "content": {"raw": "<p>y</p>"}}, want) == "update"


def test_hub_titles_use_current_year(monkeypatch):
    monkeypatch.setattr(hubs, "YEAR", "2031")
    p = next(p for p in hubs.desired_pages({"Goa": 1}) if p["slug"] == "tenders-in-goa")
    assert "2031" in p["title"] and "2026" not in p["title"]


def test_year_is_current_ist_year():
    from datetime import datetime, timedelta, timezone
    assert hubs.current_year() == str(datetime.now(timezone(timedelta(hours=5, minutes=30))).year)
