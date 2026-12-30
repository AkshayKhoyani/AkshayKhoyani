"""Story: वही Reel Instagram और Facebook Page की Story में।

python -m autopost.story --platforms instagram --video-url URL
python -m autopost.story --platforms facebook --video reel.mp4 --photo cover.jpg
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import requests

from . import instagram
from .config import Settings
from .http import UploadError, bearer, describe, is_proxy, with_retries

GRAPH = "https://graph.facebook.com"
RUPLOAD = "https://rupload.facebook.com"


def _once(session: requests.Session, url: str, token: str, data: dict) -> requests.Response:
    """publish वाला कदम सिर्फ़ एक बार: दोबारा कोशिश से Story दो बार लग सकती है।"""
    return session.post(url, headers=bearer(token), data=data, timeout=120)


def instagram_story(session: requests.Session, *, ig_user_id: str, token: str, version: str,
                    video_url: str, **wait) -> str:
    made = with_retries(lambda: session.post(f"{GRAPH}/{version}/{ig_user_id}/media", headers=bearer(token),
                                             data={"media_type": "STORIES", "video_url": video_url}, timeout=60))
    if made.status_code != 200:
        raise UploadError(f"Instagram Story container नहीं बना — {describe(made)}")
    cid = made.json()["id"]
    instagram.wait_until_ready(session, container_id=cid, token=token, version=version, **wait)
    done = _once(session, f"{GRAPH}/{version}/{ig_user_id}/media_publish", token, {"creation_id": cid})
    if done.status_code != 200:
        raise UploadError(f"Instagram Story publish नहीं हुई — {describe(done)}")
    return done.json()["id"]


def facebook_video_story(session: requests.Session, *, page_id: str, token: str, version: str, video: Path) -> str:
    """वीडियो Story। फ़ाइल rupload.facebook.com पर जाती है, जिसे असली token चाहिए।"""
    url = f"{GRAPH}/{version}/{page_id}/video_stories"
    start = with_retries(lambda: session.post(url, headers=bearer(token), data={"upload_phase": "start"}, timeout=60))
    if start.status_code != 200:
        raise UploadError(f"Facebook Story शुरू नहीं हुई — {describe(start)}")
    vid = start.json()["video_id"]
    data = video.read_bytes()
    up = with_retries(lambda: session.post(f"{RUPLOAD}/video-upload/{version}/{vid}", data=data, timeout=600, headers={
        "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(len(data))}))
    if up.status_code != 200:
        raise UploadError(f"Facebook Story की फ़ाइल अपलोड नहीं हुई — {describe(up)}")
    done = _once(session, url, token, {"upload_phase": "finish", "video_id": vid})
    if done.status_code != 200 or not done.json().get("success"):
        raise UploadError(f"Facebook Story पूरी नहीं हुई — {describe(done)}")
    return str(done.json().get("post_id", vid))


def facebook_photo_story(session: requests.Session, *, page_id: str, token: str, version: str, photo: Path) -> str:
    """तस्वीर वाली Story: सब कुछ graph.facebook.com से, इसलिए proxy token से भी चलती है।"""
    data = photo.read_bytes()
    up = with_retries(lambda: session.post(f"{GRAPH}/{version}/{page_id}/photos", headers=bearer(token),
                                           data={"published": "false"},
                                           files={"source": (photo.name, data, "image/jpeg")}, timeout=120))
    if up.status_code != 200:
        raise UploadError(f"Facebook Story की तस्वीर अपलोड नहीं हुई — {describe(up)}")
    done = _once(session, f"{GRAPH}/{version}/{page_id}/photo_stories", token, {"photo_id": up.json()["id"]})
    if done.status_code != 200 or not done.json().get("success"):
        raise UploadError(f"Facebook Story पूरी नहीं हुई — {describe(done)}")
    return str(done.json().get("post_id", ""))


def main(argv: list[str] | None = None, session: requests.Session | None = None) -> int:
    ap = argparse.ArgumentParser(prog="autopost.story")
    ap.add_argument("--platforms", required=True, help="instagram,facebook")
    ap.add_argument("--video-url", help="Instagram के लिए वीडियो का public लिंक")
    ap.add_argument("--video", type=Path, help="Facebook वीडियो Story की फ़ाइल")
    ap.add_argument("--photo", type=Path, help="Facebook तस्वीर Story (जब असली token न हो)")
    a = ap.parse_args(argv)
    cfg, s, ok = Settings.from_env(), session or requests.Session(), True
    for p in [x.strip() for x in a.platforms.split(",") if x.strip()]:
        try:
            if p == "instagram":
                if not a.video_url:
                    raise UploadError("--video-url चाहिए")
                sid, kind = instagram_story(s, ig_user_id=cfg.ig_user_id, token=cfg.ig_token,
                                            version=cfg.graph_version, video_url=a.video_url), "वीडियो"
            elif p == "facebook":
                fb = dict(page_id=cfg.fb_page_id, token=cfg.fb_page_token, version=cfg.graph_version)
                if a.video and not is_proxy(cfg.fb_page_token):
                    sid, kind = facebook_video_story(s, video=a.video, **fb), "वीडियो"
                elif a.photo:
                    sid, kind = facebook_photo_story(s, photo=a.photo, **fb), "तस्वीर"
                else:
                    raise UploadError("proxy token से सिर्फ़ --photo वाली Story लग सकती है")
            else:
                raise UploadError("प्लेटफ़ॉर्म instagram या facebook हो")
            print(f"✅ {p} story ({kind}): {sid}", flush=True)
        except (UploadError, requests.RequestException, KeyError, ValueError, OSError) as exc:
            ok = False
            print(f"❌ {p} story: {exc}", flush=True)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
