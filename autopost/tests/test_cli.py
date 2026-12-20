import json
from datetime import datetime, timedelta, timezone

from autopost import cli
from autopost.cli import Prepared
from autopost.config import Settings
from autopost.metadata import load_post
from fakes import FakeResponse, FakeSession


def test_missing_credentials_stop_before_upload(post_file, tmp_path, capsys, monkeypatch):
    for k in ("FB_PAGE_ID", "FB_PAGE_TOKEN"):
        monkeypatch.delenv(k, raising=False)
    code = cli.main([str(post_file()), "--platforms", "facebook", "--env-file", str(tmp_path / "none"),
                     "--out-dir", str(tmp_path / "b")])
    assert code == 2
    assert "FB_PAGE_ID" in capsys.readouterr().out


def test_dry_run_prints_plan_without_network(post_file, tmp_path, capsys):
    code = cli.main([str(post_file()), "--dry-run", "--skip-render", "--env-file", str(tmp_path / "none")])
    out = capsys.readouterr().out
    assert code == 0
    assert "DRY RUN" in out and "YOUTUBE" in out and "INSTAGRAM" in out and "#documentary" in out


def test_dry_run_renders_media(tmp_path, tiny_video, capsys):
    p = tmp_path / "post.json"
    p.write_text(json.dumps({"video": tiny_video.name, "title": "T",
                             "platforms": {"youtube": {}, "instagram": {"clip_duration": 2}}}), encoding="utf-8")
    code = cli.main([str(p), "--dry-run", "--out-dir", str(tmp_path / "build"), "--env-file", str(tmp_path / "x")])
    assert code == 0
    assert (tmp_path / "build" / "doc-reel.mp4").is_file()
    assert (tmp_path / "build" / "doc-thumb.jpg").is_file()


def test_one_platform_failing_does_not_stop_others(post_file, tmp_path, monkeypatch, capsys):
    env = {"FB_PAGE_ID": "PAGE", "FB_PAGE_TOKEN": "T", "YOUTUBE_CLIENT_ID": "i",
           "YOUTUBE_CLIENT_SECRET": "s", "YOUTUBE_REFRESH_TOKEN": "r"}
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    thumb = tmp_path / "t.jpg"
    thumb.write_bytes(b"jpg")
    s = FakeSession([
        ("POST", "oauth2", FakeResponse(400, {"error": "invalid_grant", "error_description": "expired"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"upload_session_id": "S", "video_id": "FBV",
                                                    "start_offset": "0", "end_offset": "1000"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"start_offset": "1000", "end_offset": "1000"})),
        ("POST", "/PAGE/videos", FakeResponse(200, {"success": True})),
        ("GET", "/FBV", FakeResponse(200, {"permalink_url": "/page/videos/FBV/"})),
    ])
    code = cli.main([str(post_file(thumbnail="t.jpg")), "--platforms", "youtube,facebook",
                     "--out-dir", str(tmp_path / "b"), "--env-file", str(tmp_path / "x")], session=s)
    out = capsys.readouterr().out
    assert code == 1
    assert "❌ youtube: YouTube token नहीं मिला" in out
    assert "✅ facebook: https://www.facebook.com/page/videos/FBV/" in out
    report = json.loads(next((tmp_path / "b").glob("results-*.json")).read_text(encoding="utf-8"))
    assert [r["ok"] for r in report] == [False, True]


def test_instagram_waits_until_schedule(post_file, tmp_path):
    now = datetime(2026, 12, 25, 10, 0, tzinfo=timezone.utc)
    post = load_post(post_file(schedule="2026-12-25T16:00:00+05:30"))  # = 10:30 UTC
    reel = tmp_path / "r.mp4"
    reel.write_bytes(b"r")
    s = FakeSession([
        ("POST", "/IG/media", FakeResponse(200, {"id": "C", "uri": "https://rupload/C"})),
        ("POST", "rupload/C", FakeResponse(200, {})),
        ("GET", "/C", FakeResponse(200, {"status_code": "FINISHED"})),
        ("POST", "media_publish", FakeResponse(200, {"id": "M"})),
        ("GET", "/M", FakeResponse(200, {"permalink": "https://instagram.com/reel/x"})),
    ])
    slept = []
    cfg = Settings(ig_user_id="IG", ig_token="T")
    res = cli.post_instagram(s, cfg, post, Prepared(post.video, reel), now_flag=False,
                             sleep=slept.append, now=lambda: now)
    assert res.url == "https://instagram.com/reel/x"
    assert slept == [1800.0]


def test_instagram_refuses_schedule_beyond_container_lifetime(post_file, tmp_path):
    post = load_post(post_file(schedule=(datetime.now(timezone.utc) + timedelta(days=3)).isoformat()))
    cfg = Settings(ig_user_id="IG", ig_token="T")
    try:
        cli.post_instagram(FakeSession([]), cfg, post, Prepared(post.video, post.video), now_flag=False)
    except cli.UploadError as exc:
        assert "24 घंटे" in str(exc)
    else:
        raise AssertionError("UploadError आना चाहिए था")


def test_settings_reads_dotenv_and_env_wins(tmp_path):
    f = tmp_path / ".env"
    f.write_text('FB_PAGE_ID=fromfile\nFB_PAGE_TOKEN="tok"\n# c\nIG_USER_ID=ig\n', encoding="utf-8")
    cfg = Settings.from_env({"FB_PAGE_ID": "fromenv"}, dotenv=f)
    assert cfg.fb_page_id == "fromenv" and cfg.fb_page_token == "tok"
    assert cfg.ig_token == "tok"
    assert cfg.missing_for("instagram") == [] and cfg.missing_for("youtube") == [
        "YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"]


def test_short_uses_vertical_video_directly_and_rejects_long_shorts(tmp_path):
    import subprocess
    from autopost import media
    vert = tmp_path / "short.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                    "testsrc=size=360x640:rate=30:duration=2", "-c:v", "libx264", "-pix_fmt", "yuv420p", str(vert)],
                   check=True)
    p = tmp_path / "post.json"
    p.write_text(json.dumps({"video": vert.name, "title": "T", "kind": "short"}), encoding="utf-8")
    post = load_post(p)
    prep = cli.prepare_media(post, ["youtube", "facebook", "instagram"], tmp_path / "b")
    assert prep.reel_video == post.video and prep.thumbnail is None

    long = tmp_path / "long.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                    "testsrc=size=360x640:rate=5:duration=181", "-c:v", "libx264", "-preset", "ultrafast",
                    "-pix_fmt", "yuv420p", str(long)], check=True)
    p.write_text(json.dumps({"video": long.name, "title": "T", "kind": "short"}), encoding="utf-8")
    try:
        cli.prepare_media(load_post(p), ["youtube"], tmp_path / "b")
    except media.MediaError as exc:
        assert "3 मिनट" in str(exc)
    else:
        raise AssertionError("3 मिनट से लंबा Short रुकना चाहिए था")
