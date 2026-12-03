import base64
import relay


def test_fetch_decodes_body(monkeypatch):
    seen = []

    def fake_req(method, path, data=None, **k):
        seen.append(path)
        return {"status": 200, "content_type": "application/pdf", "final_url": "https://bidplus.gem.gov.in/x",
                "body_b64": base64.b64encode(b"%PDF-1.7 hi").decode()}
    monkeypatch.setattr(relay, "req", fake_req)
    st, ct, body = relay.fetch("https://bidplus.gem.gov.in/showbidDocument/1")
    assert st == 200 and ct == "application/pdf" and body.startswith(b"%PDF")
    assert seen[0].startswith("/tdrelay/v1/fetch?url=https%3A%2F%2Fbidplus.gem.gov.in")


def test_only_relays_allowlisted_hosts():
    import pytest
    with pytest.raises(ValueError):
        relay.fetch("https://example.com/")


def test_gem_bids_passes_params(monkeypatch):
    seen = []
    monkeypatch.setattr(relay, "req", lambda m, p, *a, **k: seen.append(p) or {"code": 200, "response": {"response": {"docs": [{"b_id": 1}]}}})
    docs = relay.gem_bids(page=2, search="road", sort="Bid-Start-Date-Latest")
    assert docs == [{"b_id": 1}]
    assert "page=2" in seen[0] and "search=road" in seen[0] and seen[0].startswith("/tdrelay/v1/gem-bids?")
