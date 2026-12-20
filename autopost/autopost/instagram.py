"""Instagram Reels: container बनाना → फ़ाइल अपलोड → प्रोसेसिंग का इंतज़ार → publish।"""
from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any, Callable

import requests

from .http import UploadError, bearer, describe, with_retries

GRAPH_HOST = "https://graph.facebook.com"


def create_container(session: requests.Session, *, ig_user_id: str, token: str, version: str,
                     caption: str, share_to_feed: bool = True, cover_offset_ms: int | None = None,
                     video_url: str | None = None) -> tuple[str, str]:
    """video_url हो तो Instagram खुद उस public URL से वीडियो लेता है (जैसे Drive का download लिंक);
    तब rupload की ज़रूरत नहीं और लौटने वाला uri खाली होता है।"""
    data: dict[str, Any] = {"media_type": "REELS", "caption": caption,
                            "share_to_feed": "true" if share_to_feed else "false"}
    if video_url:
        data["video_url"] = video_url
    else:
        data["upload_type"] = "resumable"
    if cover_offset_ms is not None:
        data["thumb_offset"] = str(int(cover_offset_ms))
    resp = with_retries(lambda: session.post(f"{GRAPH_HOST}/{version}/{ig_user_id}/media", headers=bearer(token), data=data, timeout=60))
    if resp.status_code != 200:
        raise UploadError(f"Instagram container नहीं बना — {describe(resp)}")
    body = resp.json()
    return body["id"], body.get("uri", "")


def upload_file(session: requests.Session, *, uri: str, token: str, video: Path) -> None:
    size = os.path.getsize(video)
    data = video.read_bytes()
    resp = with_retries(lambda: session.post(uri, data=data, timeout=600, headers={
        "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(size)}))
    if resp.status_code != 200:
        raise UploadError(f"Instagram पर फ़ाइल अपलोड नहीं हुई — {describe(resp)}")


def wait_until_ready(session: requests.Session, *, container_id: str, token: str, version: str,
                     timeout_s: float = 1800, interval_s: float = 10,
                     sleep: Callable[[float], Any] = time.sleep,
                     clock: Callable[[], float] = time.monotonic) -> None:
    deadline = clock() + timeout_s
    while True:
        resp = session.get(f"{GRAPH_HOST}/{version}/{container_id}",
                           headers=bearer(token), params={"fields": "status_code,status"}, timeout=30)
        if resp.status_code != 200:
            raise UploadError(f"Instagram स्टेटस नहीं मिला — {describe(resp)}")
        body = resp.json()
        code = body.get("status_code")
        if code in ("FINISHED", "PUBLISHED"):
            return
        if code in ("ERROR", "EXPIRED"):
            raise UploadError(f"Instagram ने वीडियो प्रोसेस नहीं किया: {body.get('status', code)}")
        if clock() >= deadline:
            raise UploadError("Instagram प्रोसेसिंग में बहुत समय लगा (timeout)")
        sleep(interval_s)


def publish(session: requests.Session, *, ig_user_id: str, token: str, version: str, container_id: str) -> str:
    resp = with_retries(lambda: session.post(f"{GRAPH_HOST}/{version}/{ig_user_id}/media_publish",
                                             headers=bearer(token), data={"creation_id": container_id}, timeout=60))
    if resp.status_code != 200:
        raise UploadError(f"Instagram publish नहीं हुआ — {describe(resp)}")
    return resp.json()["id"]


def permalink(session: requests.Session, *, token: str, version: str, media_id: str) -> str:
    resp = session.get(f"{GRAPH_HOST}/{version}/{media_id}",
                       headers=bearer(token), params={"fields": "permalink"}, timeout=30)
    if resp.status_code == 200 and resp.json().get("permalink"):
        return resp.json()["permalink"]
    return f"(media id {media_id})"
