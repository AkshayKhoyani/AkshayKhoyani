from datetime import datetime, timedelta, timezone

import pytest

from autopost import facebook, instagram, youtube
from autopost.http import UploadError, with_retries
from fakes import FakeResponse, FakeSession


def test_youtube_chunked_upload_follows_range_header(tmp_path):
    video = tmp_path / "v.mp4"
    video.write_bytes(b"a" * 10)
    s = FakeSession([
        ("POST", "upload/youtube", FakeResponse(200, headers={"Location": "https://up/session"})),
        ("PUT", "up/session", FakeResponse(308, headers={"Range": "bytes=0-3"})),
        ("PUT", "up/session", FakeResponse(308, headers={"Range": "bytes=0-7"})),
        ("PUT", "up/session", FakeResponse(200, {"id": "VID123"})),
    ])
    assert youtube.upload(s, "tok", video, {"snippet": {}}, chunk_size=4) == "VID123"
    ranges = [c["headers"]["Content-Range"] for c in s.calls if c["method"] == "PUT"]
    assert ranges == ["bytes 0-3/10", "bytes 4-7/10", "bytes 8-9/10"]
    assert s.calls[0]["headers"]["X-Upload-Content-Length"] == "10"


def test_youtube_schedule_forces_private():
    when = datetime(2026, 12, 25, 12, 30, tzinfo=timezone.utc)
    body = youtube.video_body("t", "d", [], privacy="public", publish_at=when)
    assert body["status"] == {"privacyStatus": "private", "publishAt": "2026-12-25T12:30:00Z",
                              "selfDeclaredMadeForKids": False, "containsSyntheticMedia": True}
    assert youtube.video_body("t", "d", [], synthetic=False)["status"]["containsSyntheticMedia"] is False


def test_youtube_token_error_is_readable():
    s = FakeSession([("POST", "oauth2", FakeResponse(400, {"error": "invalid_grant",
                                                         "error_description": "Token has been expired"}))])
    with pytest.raises(UploadError, match="Token has been expired"):
        youtube.access_token(s, "id", "secret", "refresh")


def test_facebook_resumable_flow(tmp_path):
    video = tmp_path / "v.mp4"
    video.write_bytes(b"0123456789")
    s = FakeSession([
        ("POST", "/PAGE/videos", FakeResponse(200, {"upload_session_id": "S", "video_id": "FBV",
                                                    "start_offset": "0", "end_offset": "6"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"start_offset": "6", "end_offset": "10"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"start_offset": "10", "end_offset": "10"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"success": True})),
    ])
    when = datetime.now(timezone.utc) + timedelta(days=1)
    vid = facebook.upload(s, page_id="PAGE", token="T", version="v21.0", video=video,
                          title="t", description="d", schedule=when)
    assert vid == "FBV"
    chunks = [c["files"]["video_file_chunk"][1] for c in s.calls if c.get("files")]
    assert chunks == [b"012345", b"6789"]
    finish = s.calls[-1]["data"]
    assert finish["upload_phase"] == "finish" and finish["published"] == "false"
    assert finish["scheduled_publish_time"] == str(int(when.timestamp()))


def test_facebook_rejects_schedule_too_soon(tmp_path):
    with pytest.raises(UploadError, match="10 मिनट"):
        facebook.check_schedule(datetime.now(timezone.utc) + timedelta(minutes=2))


def test_instagram_flow(tmp_path):
    video = tmp_path / "r.mp4"
    video.write_bytes(b"reel")
    s = FakeSession([
        ("POST", "/IG/media", FakeResponse(200, {"id": "C1", "uri": "https://rupload/x/C1"})),
        ("POST", "rupload/x/C1", FakeResponse(200, {"success": True})),
        ("GET", "/C1", FakeResponse(200, {"status_code": "IN_PROGRESS"})),
        ("GET", "/C1", FakeResponse(200, {"status_code": "FINISHED"})),
        ("POST", "/IG/media_publish", FakeResponse(200, {"id": "M1"})),
    ])
    cid, uri = instagram.create_container(s, ig_user_id="IG", token="T", version="v21.0", caption="c")
    instagram.upload_file(s, uri=uri, token="T", video=video)
    instagram.wait_until_ready(s, container_id=cid, token="T", version="v21.0", sleep=lambda _: None)
    assert instagram.publish(s, ig_user_id="IG", token="T", version="v21.0", container_id=cid) == "M1"
    assert s.calls[0]["data"]["media_type"] == "REELS"
    assert s.calls[1]["headers"] == {"Authorization": "OAuth T", "offset": "0", "file_size": "4"}


def test_instagram_processing_error():
    s = FakeSession([("GET", "/C1", FakeResponse(200, {"status_code": "ERROR", "status": "bad codec"}))])
    with pytest.raises(UploadError, match="bad codec"):
        instagram.wait_until_ready(s, container_id="C1", token="T", version="v21.0", sleep=lambda _: None)


def test_retries_on_5xx_then_succeeds():
    responses = iter([FakeResponse(503), FakeResponse(502), FakeResponse(200, {"ok": 1})])
    resp = with_retries(lambda: next(responses), sleep=lambda _: None)
    assert resp.status_code == 200


def test_no_retry_on_4xx():
    calls = []
    resp = with_retries(lambda: calls.append(1) or FakeResponse(400), sleep=lambda _: None)
    assert resp.status_code == 400 and len(calls) == 1


def test_youtube_proxy_mode_sends_basic_header_not_secret():
    s = FakeSession([("POST", "oauth2", FakeResponse(200, {"access_token": "AT"}))])
    assert youtube.access_token(s, "cid", "proxy-injected", "rt") == "AT"
    call = s.calls[0]
    assert "client_secret" not in call["data"] and call["headers"]["Authorization"].startswith("Basic ")


def test_meta_token_goes_in_header_not_body(tmp_path):
    video = tmp_path / "v.mp4"
    video.write_bytes(b"01")
    s = FakeSession([
        ("POST", "/PAGE/videos", FakeResponse(200, {"upload_session_id": "S", "video_id": "V",
                                                    "start_offset": "2", "end_offset": "2"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"success": True})),
    ])
    facebook.upload(s, page_id="PAGE", token="T", version="v21.0", video=video, title="t", description="d")
    for c in s.calls:
        assert c["headers"] == {"Authorization": "Bearer T"}
        assert "access_token" not in c["data"]


def test_facebook_reel_flow_scheduled(tmp_path):
    video = tmp_path / "r.mp4"
    video.write_bytes(b"reel!")
    s = FakeSession([
        ("POST", "/PAGE/video_reels", FakeResponse(200, {"video_id": "R1", "upload_url": "x"})),
        ("POST", "rupload.facebook.com/video-upload/v21.0/R1", FakeResponse(200, {"success": True})),
        ("POST", "/PAGE/video_reels", FakeResponse(200, {"success": True})),
        ("GET", "/R1", FakeResponse(200, {"status": {"video_status": "processing"}})),
        ("GET", "/R1", FakeResponse(200, {"status": {"video_status": "upcoming"}})),
    ])
    when = datetime.now(timezone.utc) + timedelta(hours=2)
    vid = facebook.upload_reel(s, page_id="PAGE", token="T", version="v21.0", video=video,
                               description="cap", schedule=when, sleep=lambda _: None)
    assert vid == "R1"
    assert s.calls[1]["headers"] == {"Authorization": "OAuth T", "offset": "0", "file_size": "5"}
    finish = s.calls[2]["data"]
    assert finish["video_state"] == "SCHEDULED" and finish["scheduled_publish_time"] == str(int(when.timestamp()))
