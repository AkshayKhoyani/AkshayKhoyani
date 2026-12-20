import pytest

from autopost.metadata import (IG_CAPTION_MAX, PostError, load_post, parse_schedule, social_caption,
                               youtube_description, youtube_tags, youtube_title)


def test_load_post_resolves_paths_and_cleans_hashtags(post_file, fake_video):
    post = load_post(post_file())
    assert post.video == fake_video.resolve()
    assert post.hashtags == ["#documentary", "#India"]
    assert set(post.platforms) == {"youtube", "facebook", "instagram"}


def test_missing_video_is_an_error(post_file):
    with pytest.raises(PostError, match="वीडियो फ़ाइल नहीं मिली"):
        load_post(post_file(video="nope.mp4"))


def test_missing_title_is_an_error(post_file):
    with pytest.raises(PostError, match="title"):
        load_post(post_file(title=" "))


def test_unknown_platform_rejected(post_file):
    with pytest.raises(PostError, match="tiktok"):
        load_post(post_file(platforms={"tiktok": {}}))


def test_schedule_needs_timezone():
    with pytest.raises(PostError, match="timezone"):
        parse_schedule("2026-12-25T18:00:00")
    dt = parse_schedule("2026-12-25T18:00:00+05:30")
    assert dt.hour == 12 and dt.minute == 30 and dt.utcoffset().total_seconds() == 0


def test_youtube_text_limits(post_file):
    post = load_post(post_file(title="<b>" + "क" * 150, tags=["a" * 200, "b" * 200, "c" * 200]))
    assert len(youtube_title(post)) == 100 and "<" not in youtube_title(post)
    assert youtube_tags(post) == ["a" * 200, "b" * 200]
    assert youtube_description(post).endswith("#documentary #India")


def test_caption_fits_instagram_limit_and_keeps_hashtags(post_file):
    post = load_post(post_file(description="ल" * 5000, hashtags=[f"t{i}" for i in range(40)]))
    cap = social_caption(post, "instagram")
    assert len(cap) <= IG_CAPTION_MAX
    assert cap.count("#") == 30
    assert cap.endswith("#t29")


def test_platform_caption_override(post_file):
    post = load_post(post_file(platforms={"instagram": {"caption": "छोटा कैप्शन"}}))
    assert social_caption(post, "instagram").startswith("छोटा कैप्शन")


def test_short_kind_adds_shorts_tag(post_file):
    post = load_post(post_file(kind="short", title="होर्मुज़ का सच"))
    assert post.is_short and youtube_title(post) == "होर्मुज़ का सच #Shorts"
    assert youtube_title(load_post(post_file(title="x"))) == "x"


def test_bad_kind_rejected(post_file):
    with pytest.raises(PostError, match="kind"):
        load_post(post_file(kind="story"))
