"""Facebook Page: पूरी वीडियो (resumable start → transfer → finish) और Reels (video_reels)।"""
from __future__ import annotations

import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Callable

import requests

from .http import UploadError, bearer, describe, with_retries

# graph.facebook.com पर भी chunked upload चलता है (2026-12-19 को लाइव जाँचा)।
# इससे token सिर्फ़ एक host (graph.facebook.com) पर चाहिए।
VIDEO_HOST = "https://graph.facebook.com"
GRAPH_HOST = "https://graph.facebook.com"
RUPLOAD_HOST = "https://rupload.facebook.com"
MIN_SCHEDULE_AHEAD = timedelta(minutes=10)


def check_schedule(when: datetime | None, now: datetime | None = None) -> None:
    if when is None:
        return
    now = now or datetime.now(timezone.utc)
    if when - now < MIN_SCHEDULE_AHEAD:
        raise UploadError("Facebook पर schedule कम से कम 10 मिनट आगे का होना चाहिए")


def upload(session: requests.Session, *, page_id: str, token: str, version: str, video: Path,
           title: str, description: str, schedule: datetime | None = None) -> str:
    check_schedule(schedule)
    url = f"{VIDEO_HOST}/{version}/{page_id}/videos"
    auth = bearer(token)
    size = os.path.getsize(video)

    start = with_retries(lambda: session.post(url, headers=auth, data={
        "upload_phase": "start", "file_size": str(size)}, timeout=60))
    if start.status_code != 200:
        raise UploadError(f"Facebook upload शुरू नहीं हुआ — {describe(start)}")
    info = start.json()
    session_id, video_id = info["upload_session_id"], info["video_id"]
    s_off, e_off = int(info["start_offset"]), int(info["end_offset"])

    with open(video, "rb") as fh:
        while s_off < e_off:
            fh.seek(s_off)
            chunk = fh.read(e_off - s_off)
            offset = s_off
            resp = with_retries(lambda: session.post(url, headers=auth, data={
                "upload_phase": "transfer", "upload_session_id": session_id, "start_offset": str(offset)},
                files={"video_file_chunk": ("chunk", chunk, "application/octet-stream")}, timeout=300))
            if resp.status_code != 200:
                raise UploadError(f"Facebook upload बीच में रुका — {describe(resp)}")
            nxt = resp.json()
            s_off, e_off = int(nxt["start_offset"]), int(nxt["end_offset"])

    finish_data = {"upload_phase": "finish", "upload_session_id": session_id,
                   "title": title, "description": description}
    if schedule is not None:
        finish_data.update(published="false", scheduled_publish_time=str(int(schedule.timestamp())))
    finish = with_retries(lambda: session.post(url, headers=auth, data=finish_data, timeout=120))
    if finish.status_code != 200 or not finish.json().get("success", False):
        raise UploadError(f"Facebook upload पूरा नहीं हुआ — {describe(finish)}")
    return video_id


def upload_reel(session: requests.Session, *, page_id: str, token: str, version: str, video: Path,
                description: str, schedule: datetime | None = None,
                sleep: Callable[[float], Any] = time.sleep, timeout_s: float = 1200) -> str:
    """Facebook Reel: start → फ़ाइल rupload पर → finish (PUBLISHED या SCHEDULED)।"""
    check_schedule(schedule)
    url = f"{GRAPH_HOST}/{version}/{page_id}/video_reels"
    auth = bearer(token)
    start = with_retries(lambda: session.post(url, headers=auth, data={"upload_phase": "start"}, timeout=60))
    if start.status_code != 200:
        raise UploadError(f"Facebook Reel शुरू नहीं हुई — {describe(start)}")
    video_id = start.json()["video_id"]

    data = video.read_bytes()
    up = with_retries(lambda: session.post(f"{RUPLOAD_HOST}/video-upload/{version}/{video_id}", data=data,
                                           timeout=600, headers={"Authorization": f"OAuth {token}",
                                                                 "offset": "0", "file_size": str(len(data))}))
    if up.status_code != 200:
        raise UploadError(f"Facebook Reel फ़ाइल अपलोड नहीं हुई — {describe(up)}")

    finish_data: dict[str, Any] = {"upload_phase": "finish", "video_id": video_id, "description": description,
                                   "video_state": "PUBLISHED"}
    if schedule is not None:
        finish_data.update(video_state="SCHEDULED", scheduled_publish_time=str(int(schedule.timestamp())))
    finish = with_retries(lambda: session.post(url, headers=auth, data=finish_data, timeout=120))
    if finish.status_code != 200 or not finish.json().get("success", False):
        raise UploadError(f"Facebook Reel पूरी नहीं हुई — {describe(finish)}")

    deadline = time.monotonic() + timeout_s
    while True:
        st = session.get(f"{GRAPH_HOST}/{version}/{video_id}", headers=auth,
                         params={"fields": "status"}, timeout=30)
        status = st.json().get("status", {}) if st.status_code == 200 else {}
        if status.get("processing_phase", {}).get("status") == "error":
            raise UploadError(f"Facebook ने Reel प्रोसेस नहीं की: {status}")
        if status.get("video_status") in ("ready", "upcoming") or st.status_code != 200 or time.monotonic() > deadline:
            return video_id
        sleep(10)


def permalink(session: requests.Session, *, token: str, version: str, video_id: str) -> str:
    resp = session.get(f"{GRAPH_HOST}/{version}/{video_id}", headers=bearer(token),
                       params={"fields": "permalink_url"}, timeout=30)
    if resp.status_code == 200 and resp.json().get("permalink_url"):
        link = resp.json()["permalink_url"]
        return link if link.startswith("http") else f"https://www.facebook.com{link}"
    return f"https://www.facebook.com/{video_id}"
