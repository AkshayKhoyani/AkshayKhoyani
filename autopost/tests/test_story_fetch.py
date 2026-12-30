import hashlib

import pytest
from fakes import FakeResponse as R, FakeSession

from autopost import fetch, story
from autopost.http import UploadError

ENV = {"FB_PAGE_ID": "PAGE", "IG_USER_ID": "IG", "FB_PAGE_TOKEN": "proxy-injected"}


@pytest.fixture
def env(monkeypatch):
    for k, v in ENV.items():
        monkeypatch.setenv(k, v)
    monkeypatch.delenv("IG_TOKEN", raising=False)


def test_instagram_story_publishes_once(env):
    s = FakeSession([("POST", "/IG/media_publish", R(500, {"error": {"message": "boom"}})),
                     ("POST", "/IG/media", R(200, {"id": "C1"})),
                     ("GET", "/C1", R(200, {"status_code": "FINISHED"}))])
    s.routes.sort(key=lambda r: "publish" not in r[1])
    assert story.main(["--platforms", "instagram", "--video-url", "https://x/reel"], s) == 1
    assert sum("media_publish" in c["url"] for c in s.calls) == 1
    first = next(c for c in s.calls if c["url"].endswith("/IG/media"))
    assert first["data"] == {"media_type": "STORIES", "video_url": "https://x/reel"}


def test_facebook_story_uses_photo_with_proxy_token(env, tmp_path):
    p = tmp_path / "c.jpg"; p.write_bytes(b"img"); v = tmp_path / "r.mp4"; v.write_bytes(b"vid")
    s = FakeSession([("POST", "/PAGE/photos", R(200, {"id": "PH"})),
                     ("POST", "/PAGE/photo_stories", R(200, {"success": True, "post_id": "9"}))])
    assert story.main(["--platforms", "facebook", "--video", str(v), "--photo", str(p)], s) == 0
    assert s.calls[0]["data"] == {"published": "false"} and s.calls[1]["data"] == {"photo_id": "PH"}


def test_facebook_video_story_with_real_token(env, monkeypatch, tmp_path):
    monkeypatch.setenv("FB_PAGE_TOKEN", "real"); v = tmp_path / "r.mp4"; v.write_bytes(b"vid")
    s = FakeSession([("POST", "/PAGE/video_stories", R(200, {"video_id": "V"})),
                     ("POST", "rupload.facebook.com/video-upload", R(200, {"success": True})),
                     ("POST", "/PAGE/video_stories", R(200, {"success": True, "post_id": "5"}))])
    assert story.main(["--platforms", "facebook", "--video", str(v)], s) == 0
    assert s.calls[1]["headers"]["file_size"] == "3" and s.calls[2]["data"]["upload_phase"] == "finish"


class Drive:
    def __init__(self, parts): self.parts = parts
    def get(self, url, **kw):
        r = R(200); r.content = self.parts[url.split("id=")[1].split("&")[0]]; return r


def test_fetch_joins_in_order_and_checks_hash(tmp_path):
    s = Drive({"a": b"one", "b": b"two"}); good = hashlib.sha256(b"onetwo").hexdigest()
    assert fetch.fetch(s, {"f.mp4": {"sha256": good, "parts": ["a", "b"]}}, tmp_path)[0].read_bytes() == b"onetwo"
    with pytest.raises(UploadError):
        fetch.fetch(s, {"g.mp4": {"sha256": good, "parts": ["b", "a"]}}, tmp_path)
    assert not (tmp_path / "g.mp4").exists()
