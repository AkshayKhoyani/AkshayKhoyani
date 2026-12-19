from autopost import check
from fakes import FakeResponse, FakeSession


def _env(tmp_path, text):
    f = tmp_path / ".env"
    f.write_text(text, encoding="utf-8")
    return str(f)


def test_facebook_check_reports_page_and_never_expiring_token(tmp_path, capsys, monkeypatch):
    for k in ("FB_PAGE_ID", "FB_PAGE_TOKEN"):
        monkeypatch.delenv(k, raising=False)
    s = FakeSession([
        ("GET", "/P1", FakeResponse(200, {"name": "Doc Page"})),
        ("GET", "debug_token", FakeResponse(200, {"data": {"is_valid": True, "type": "PAGE", "expires_at": 0,
                                                           "scopes": ["pages_manage_posts", "pages_read_engagement",
                                                                      "publish_video"]}})),
    ])
    code = check.main(["--env-file", _env(tmp_path, "FB_PAGE_ID=P1\nFB_PAGE_TOKEN=T\n"),
                       "--platforms", "facebook"], session=s)
    out = capsys.readouterr().out
    assert code == 0
    assert "Page: Doc Page" in out and "कभी expire नहीं" in out


def test_facebook_check_warns_on_missing_permission_and_expiry(tmp_path, capsys, monkeypatch):
    for k in ("FB_PAGE_ID", "FB_PAGE_TOKEN"):
        monkeypatch.delenv(k, raising=False)
    s = FakeSession([
        ("GET", "/P1", FakeResponse(200, {"name": "Doc Page"})),
        ("GET", "debug_token", FakeResponse(200, {"data": {"is_valid": True, "type": "USER",
                                                           "expires_at": 1893456000, "scopes": ["pages_show_list"]}})),
    ])
    code = check.main(["--env-file", _env(tmp_path, "FB_PAGE_ID=P1\nFB_PAGE_TOKEN=T\n"),
                       "--platforms", "facebook"], session=s)
    out = capsys.readouterr().out
    assert code == 1
    assert "Page token नहीं" in out and "publish_video" in out and "expire होगा" in out


def test_missing_values_are_skipped(tmp_path, capsys, monkeypatch):
    for k in ("IG_USER_ID", "IG_TOKEN", "FB_PAGE_TOKEN"):
        monkeypatch.delenv(k, raising=False)
    code = check.main(["--env-file", _env(tmp_path, ""), "--platforms", "instagram"], session=FakeSession([]))
    assert code == 1
    assert "IG_USER_ID" in capsys.readouterr().out
