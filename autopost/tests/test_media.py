import pytest

from autopost import media
from autopost.media import MediaError, VideoInfo, reel_window


def test_reel_window_clamps_to_video_and_15_minutes():
    assert reel_window(VideoInfo(1920, 1080, 30.0), 10, 60) == (10.0, 20.0)
    assert reel_window(VideoInfo(1920, 1080, 3600.0), 0, None) == (0.0, 900.0)
    with pytest.raises(MediaError):
        reel_window(VideoInfo(1920, 1080, 30.0), 40, 10)


def test_filter_depends_on_orientation():
    assert "boxblur" in media.reel_filter(VideoInfo(1920, 1080, 10))
    assert "pad=1080:1920" in media.reel_filter(VideoInfo(1080, 1920, 10))


def test_make_reel_outputs_vertical_1080x1920(tiny_video, tmp_path):
    out = media.make_reel(tiny_video, tmp_path / "out" / "reel.mp4", start=1, duration=2)
    info = media.probe(out)
    assert (info.width, info.height) == (1080, 1920)
    assert 1.8 <= info.duration <= 2.3


def test_make_thumbnail(tiny_video, tmp_path):
    out = media.make_thumbnail(tiny_video, tmp_path / "thumb.jpg")
    assert out.stat().st_size > 0
