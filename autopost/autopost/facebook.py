"""Facebook Page पर वीडियो: resumable upload (start → transfer → finish)।"""
from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

from .http import UploadError, describe, with_retries

VIDEO_HOST = "https://graph-video.facebook.com"
GRAPH_HOST = "https://graph.facebook.com"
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
    size = os.path.getsize(video)

    start = with_retries(lambda: session.post(url, data={
        "access_token": token, "upload_phase": "start", "file_size": str(size)}, timeout=60))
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
            resp = with_retries(lambda: session.post(url, data={
                "access_token": token, "upload_phase": "transfer",
                "upload_session_id": session_id, "start_offset": str(offset)},
                files={"video_file_chunk": ("chunk", chunk, "application/octet-stream")}, timeout=300))
            if resp.status_code != 200:
                raise UploadError(f"Facebook upload बीच में रुका — {describe(resp)}")
            nxt = resp.json()
            s_off, e_off = int(nxt["start_offset"]), int(nxt["end_offset"])

    finish_data = {"access_token": token, "upload_phase": "finish", "upload_session_id": session_id,
                   "title": title, "description": description}
    if schedule is not None:
        finish_data.update(published="false", scheduled_publish_time=str(int(schedule.timestamp())))
    finish = with_retries(lambda: session.post(url, data=finish_data, timeout=120))
    if finish.status_code != 200 or not finish.json().get("success", False):
        raise UploadError(f"Facebook upload पूरा नहीं हुआ — {describe(finish)}")
    return video_id


def permalink(session: requests.Session, *, token: str, version: str, video_id: str) -> str:
    resp = session.get(f"{GRAPH_HOST}/{version}/{video_id}",
                       params={"fields": "permalink_url", "access_token": token}, timeout=30)
    if resp.status_code == 200 and resp.json().get("permalink_url"):
        link = resp.json()["permalink_url"]
        return link if link.startswith("http") else f"https://www.facebook.com{link}"
    return f"https://www.facebook.com/{video_id}"
