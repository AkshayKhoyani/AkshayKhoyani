"""कमांड: python -m autopost post.json [--platforms ...] [--dry-run]"""
from __future__ import annotations

import argparse
import json
import sys
import time
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

import requests

from . import facebook, instagram, media, youtube
from .http import is_proxy
from .config import Settings
from .http import UploadError
from .metadata import (PLATFORMS, Post, PostError, load_post, social_caption,
                       youtube_description, youtube_tags, youtube_title)

IG_CONTAINER_LIFETIME = timedelta(hours=23)


@dataclass
class Result:
    platform: str
    ok: bool
    url: str = ""
    id: str = ""
    error: str = ""
    notes: list[str] = field(default_factory=list)


@dataclass
class Prepared:
    main_video: Path
    reel_video: Path | None = None
    thumbnail: Path | None = None


def log(msg: str) -> None:
    print(msg, flush=True)


SHORTS_MAX_SECONDS = 180


def prepare_media(post: Post, platforms: list[str], out_dir: Path) -> Prepared:
    prep = Prepared(main_video=post.video, thumbnail=post.thumbnail)
    stem = post.video.stem
    if post.is_short:
        info = media.probe(post.video)
        if info.is_vertical:
            prep.reel_video = post.video
        else:
            log("🎬 Short को 9:16 में बदला जा रहा है…")
            ig = post.options("instagram")
            prep.reel_video = media.make_reel(post.video, out_dir / f"{stem}-vertical.mp4",
                                              start=ig.get("clip_start", 0), duration=ig.get("clip_duration"))
        if "youtube" in platforms:
            length = media.probe(prep.reel_video).duration
            if length > SHORTS_MAX_SECONDS:
                raise media.MediaError(f"YouTube Short 3 मिनट तक की होनी चाहिए, यह {length:.0f} सेकंड की है")
        return prep
    if "instagram" in platforms or post.options("facebook").get("use_reel_version"):
        ig = post.options("instagram")
        log("🎬 Reel (9:16) वर्ज़न बन रहा है…")
        prep.reel_video = media.make_reel(post.video, out_dir / f"{stem}-reel.mp4",
                                          start=ig.get("clip_start", 0), duration=ig.get("clip_duration"))
    if "youtube" in platforms and prep.thumbnail is None:
        log("🖼️  Thumbnail बन रहा है…")
        prep.thumbnail = media.make_thumbnail(post.video, out_dir / f"{stem}-thumb.jpg")
    return prep


def post_youtube(s: requests.Session, cfg: Settings, post: Post, prep: Prepared) -> Result:
    opts = post.options("youtube")
    token = youtube.access_token(s, cfg.youtube_client_id, cfg.youtube_client_secret, cfg.youtube_refresh_token)
    body = youtube.video_body(youtube_title(post), youtube_description(post), youtube_tags(post),
                              privacy=opts.get("privacy", "public"), category_id=opts.get("category_id", "27"),
                              publish_at=post.schedule, language=opts.get("language"),
                              made_for_kids=bool(opts.get("made_for_kids", False)),
                              synthetic=post.ai_generated)
    video = prep.reel_video if post.is_short and prep.reel_video else prep.main_video
    log("⬆️  YouTube " + ("Short" if post.is_short else "") + " अपलोड हो रहा है…")
    vid = youtube.upload(s, token, video, body)
    url = f"https://youtube.com/shorts/{vid}" if post.is_short else f"https://youtu.be/{vid}"
    res = Result("youtube", True, url=url, id=vid)
    if prep.thumbnail and not post.is_short:
        try:
            youtube.set_thumbnail(s, token, vid, prep.thumbnail)
        except UploadError as exc:
            res.notes.append(f"thumbnail नहीं लगा (चैनल verify होना ज़रूरी हो सकता है): {exc}")
    return res


def post_facebook(s: requests.Session, cfg: Settings, post: Post, prep: Prepared) -> Result:
    opts = post.options("facebook")
    if post.is_short and (opts.get("as_video") or is_proxy(cfg.fb_page_token)):
        # rupload.facebook.com को असली token चाहिए (OAuth prefix)। proxy mode में Short को
        # सामान्य Page वीडियो की तरह graph.facebook.com से भेजते हैं (vertical रहती है)।
        log("⬆️  Facebook पर Short (वीडियो के रूप में) अपलोड हो रहा है…")
        vid = facebook.upload(s, page_id=cfg.fb_page_id, token=cfg.fb_page_token, version=cfg.graph_version,
                              video=prep.reel_video, title=opts.get("title") or post.title,
                              description=social_caption(post, "facebook", limit=2200), schedule=post.schedule)
        url = facebook.permalink(s, token=cfg.fb_page_token, version=cfg.graph_version, video_id=vid)
        return Result("facebook", True, url=url, id=vid)
    if post.is_short:
        log("⬆️  Facebook Reel अपलोड हो रही है…")
        vid = facebook.upload_reel(s, page_id=cfg.fb_page_id, token=cfg.fb_page_token, version=cfg.graph_version,
                                   video=prep.reel_video, description=social_caption(post, "facebook", limit=2200),
                                   schedule=post.schedule)
        return Result("facebook", True, url=f"https://www.facebook.com/reel/{vid}", id=vid)
    video = prep.reel_video if opts.get("use_reel_version") and prep.reel_video else prep.main_video
    log("⬆️  Facebook Page पर अपलोड हो रहा है…")
    vid = facebook.upload(s, page_id=cfg.fb_page_id, token=cfg.fb_page_token, version=cfg.graph_version,
                          video=video, title=opts.get("title") or post.title,
                          description=social_caption(post, "facebook", limit=60000),
                          schedule=post.schedule)
    url = facebook.permalink(s, token=cfg.fb_page_token, version=cfg.graph_version, video_id=vid)
    return Result("facebook", True, url=url, id=vid)


def post_instagram(s: requests.Session, cfg: Settings, post: Post, prep: Prepared, *, now_flag: bool,
                   sleep: Callable[[float], Any] = time.sleep,
                   now: Callable[[], datetime] = lambda: datetime.now(timezone.utc)) -> Result:
    assert prep.reel_video is not None
    opts = post.options("instagram")
    wait_for = None
    if post.schedule and not now_flag:
        wait_for = post.schedule - now()
        if wait_for > IG_CONTAINER_LIFETIME:
            raise UploadError("Instagram API में schedule नहीं होता, और upload 24 घंटे में expire हो जाता है। "
                              "पोस्ट के दिन यह कमांड चलाएँ (या cron लगाएँ), या --instagram-now दें।")
    log("⬆️  Instagram Reel अपलोड हो रही है…")
    cid, uri = instagram.create_container(s, ig_user_id=cfg.ig_user_id, token=cfg.ig_token,
                                          version=cfg.graph_version, caption=social_caption(post, "instagram"),
                                          share_to_feed=bool(opts.get("share_to_feed", True)),
                                          cover_offset_ms=opts.get("cover_offset_ms"),
                                          video_url=opts.get("video_url"))
    if not opts.get("video_url"):
        instagram.upload_file(s, uri=uri, token=cfg.ig_token, video=prep.reel_video)
    log("⏳ Instagram वीडियो प्रोसेस कर रहा है…")
    instagram.wait_until_ready(s, container_id=cid, token=cfg.ig_token, version=cfg.graph_version)
    if wait_for and wait_for.total_seconds() > 0:
        remaining = (post.schedule - now()).total_seconds()
        if remaining > 0:
            log(f"🕒 तय समय तक इंतज़ार: {post.schedule.isoformat()} ({remaining / 60:.0f} मिनट)")
            sleep(remaining)
    mid = instagram.publish(s, ig_user_id=cfg.ig_user_id, token=cfg.ig_token,
                            version=cfg.graph_version, container_id=cid)
    url = instagram.permalink(s, token=cfg.ig_token, version=cfg.graph_version, media_id=mid)
    return Result("instagram", True, url=url, id=mid)


HANDLERS = {"youtube": post_youtube, "facebook": post_facebook}


def plan_text(post: Post, platforms: list[str], prep: Prepared | None) -> str:
    lines = [f"प्रकार: {'Short/Reel' if post.is_short else 'पूरी डॉक्यूमेंट्री'}", f"वीडियो: {post.video}", f"Schedule: {post.schedule.isoformat() if post.schedule else 'अभी'}"]
    if prep:
        lines += [f"Reel: {prep.reel_video or '-'}", f"Thumbnail: {prep.thumbnail or '-'}"]
    for p in platforms:
        lines.append(f"\n── {p.upper()} ──")
        if p == "youtube":
            lines += [f"Title: {youtube_title(post)}", f"Tags: {', '.join(youtube_tags(post)) or '-'}",
                      f"Description:\n{youtube_description(post)}"]
        else:
            lines.append(f"Caption:\n{social_caption(post, p, limit=60000 if p == 'facebook' else 2200)}")
    return "\n".join(lines)


def main(argv: list[str] | None = None, session: requests.Session | None = None) -> int:
    ap = argparse.ArgumentParser(prog="autopost", description="डॉक्यूमेंट्री को YouTube/Facebook/Instagram पर पोस्ट करें")
    ap.add_argument("post", help="post.json फ़ाइल")
    ap.add_argument("--platforms", default="", help="कॉमा से अलग: youtube,facebook,instagram (डिफ़ॉल्ट: post.json वाले)")
    ap.add_argument("--dry-run", action="store_true", help="कुछ अपलोड न करें, सिर्फ़ प्लान और वीडियो वर्ज़न दिखाएँ")
    ap.add_argument("--skip-render", action="store_true", help="--dry-run में ffmpeg न चलाएँ")
    ap.add_argument("--instagram-now", action="store_true", help="schedule होने पर भी Instagram पर तुरंत पोस्ट करें")
    ap.add_argument("--env-file", default=".env", help="credentials वाली फ़ाइल (डिफ़ॉल्ट .env)")
    ap.add_argument("--out-dir", default="build", help="बने हुए वीडियो/thumbnail कहाँ रखें")
    args = ap.parse_args(argv)

    try:
        post = load_post(args.post)
    except PostError as exc:
        log(f"❌ {exc}")
        return 2

    platforms = [p.strip() for p in args.platforms.split(",") if p.strip()] or \
        [p for p in PLATFORMS if p in post.platforms]
    bad = [p for p in platforms if p not in PLATFORMS]
    if bad:
        log(f"❌ अनजान प्लेटफ़ॉर्म: {', '.join(bad)}")
        return 2

    cfg = Settings.from_env(dotenv=Path(args.env_file))
    if not args.dry_run:
        missing = {p: cfg.missing_for(p) for p in platforms if cfg.missing_for(p)}
        if missing:
            for p, keys in missing.items():
                log(f"❌ {p}: ये credentials नहीं मिले — {', '.join(keys)} (.env.example देखें)")
            return 2

    out_dir = Path(args.out_dir)
    prep = None
    if not (args.dry_run and args.skip_render):
        try:
            prep = prepare_media(post, platforms, out_dir)
        except media.MediaError as exc:
            log(f"❌ {exc}")
            return 3

    if args.dry_run:
        log("🔍 DRY RUN — कुछ भी अपलोड नहीं होगा\n")
        log(plan_text(post, platforms, prep))
        return 0

    s = session or requests.Session()
    results: list[Result] = []
    for p in platforms:
        try:
            if p == "instagram":
                res = post_instagram(s, cfg, post, prep, now_flag=args.instagram_now)
            else:
                res = HANDLERS[p](s, cfg, post, prep)
        except (UploadError, requests.RequestException, KeyError, ValueError) as exc:
            res = Result(p, False, error=str(exc))
        results.append(res)
        if res.ok:
            log(f"✅ {p}: {res.url}")
            for note in res.notes:
                log(f"   ⚠️  {note}")
        else:
            log(f"❌ {p}: {res.error}")

    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    report = out_dir / f"results-{stamp}.json"
    report.write_text(json.dumps([r.__dict__ for r in results], ensure_ascii=False, indent=2), encoding="utf-8")
    log(f"\n📄 नतीजे: {report}")
    return 0 if all(r.ok for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
