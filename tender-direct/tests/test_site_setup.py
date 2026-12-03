from setup import site_setup as ss


def test_setting_changes_only_differences():
    cur = {"title": "tenderdirect.in", "description": "Free tender details from all over India – Govt, PSU, Bank, Municipal, Pvt Ltd & MNC"}
    assert ss.setting_changes(cur) == {"title": "Tender Direct"}
    assert ss.setting_changes(dict(cur, title="Tender Direct")) == {}


def test_page_action_create_update_none():
    want = {"slug": "about", "title": "About Us", "content": "<p>x</p>", "status": "publish"}
    assert ss.page_action(None, want) == "create"
    same = {"id": 5, "slug": "about", "title": {"raw": "About Us"}, "content": {"raw": "<p>x</p>"}, "status": "publish"}
    assert ss.page_action(same, want) is None
    diff = dict(same, content={"raw": "<p>old</p>"})
    assert ss.page_action(diff, want) == "update"


def test_setting_changes_ignores_html_entities():
    cur = {"title": "Tender Direct", "description": "Free tender details from all over India – Govt, PSU, Bank, Municipal, Pvt Ltd &amp; MNC"}
    assert ss.setting_changes(cur) == {}
