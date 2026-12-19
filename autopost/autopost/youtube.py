"""YouTube Data API v3: resumable upload, schedule, thumbnail।"""
from __future__ import annotations

import os
from datetime import datetime
from pathlib import Path
from typing import Any

import requests

from .http import UploadError, describe, is_proxy, with_retries

TOKEN_URL = "https://oauth2.googleapis.com/token"
UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos"
THUMB_URL = "https://www.googleapis.com/upload/youtube/v3/thumbnails/set"
CHUNK = 8 * 1024 * 1024  # 256 KiB का गुणज होना ज़रूरी


def access_token(session: requests.Session, client_id: str, client_secret: str, refresh_token: str) -> str:
    data = {"client_id": client_id, "refresh_token": refresh_token, "grant_type": "refresh_token"}
    headers = {}
    if is_proxy(client_secret):
        # Cloud environment: client_id:secret proxy एक Basic header में जोड़ता है।
        headers["Authorization"] = "Basic cHJveHk6cHJveHk="
    else:
        data["client_secret"] = client_secret
    resp = session.post(TOKEN_URL, data=data, headers=headers, timeout=30)
    if resp.status_code != 200:
        raise UploadError(f"YouTube token नहीं मिला — {describe(resp)}")
    return resp.json()["access_token"]


def video_body(title: str, description: str, tags: list[str], *, privacy: str = "public",
               category_id: str = "27", publish_at: datetime | None = None,
               language: str | None = None, made_for_kids: bool = False,
               synthetic: bool = True) -> dict[str, Any]:
    snippet: dict[str, Any] = {"title": title, "description": description, "categoryId": str(category_id)}
    if tags:
        snippet["tags"] = tags
    if language:
        snippet["defaultLanguage"] = language
        snippet["defaultAudioLanguage"] = language
    # containsSyntheticMedia = YouTube का "Altered or synthetic content" निशान (AI से बनी आवाज़/तस्वीरें)।
    status: dict[str, Any] = {"privacyStatus": privacy, "selfDeclaredMadeForKids": made_for_kids,
                              "containsSyntheticMedia": synthetic}
    if publish_at is not None:
        # तय समय पर पब्लिश के लिए वीडियो पहले private रहना चाहिए।
        status["privacyStatus"] = "private"
        status["publishAt"] = publish_at.strftime("%Y-%m-%dT%H:%M:%SZ")
    return {"snippet": snippet, "status": status}


def _next_offset(resp: requests.Response) -> int:
    rng = resp.headers.get("Range")
    return int(rng.rsplit("-", 1)[1]) + 1 if rng else 0


def upload(session: requests.Session, token: str, video: Path, body: dict[str, Any],
           chunk_size: int = CHUNK) -> str:
    size = os.path.getsize(video)
    auth = {"Authorization": f"Bearer {token}"}
    init = with_retries(lambda: session.post(
        UPLOAD_URL, params={"uploadType": "resumable", "part": "snippet,status"},
        headers={**auth, "Content-Type": "application/json; charset=UTF-8",
                 "X-Upload-Content-Length": str(size), "X-Upload-Content-Type": "video/mp4"},
        json=body, timeout=60))
    if init.status_code != 200 or "Location" not in init.headers:
        raise UploadError(f"YouTube upload शुरू नहीं हुआ — {describe(init)}")
    location = init.headers["Location"]

    offset = 0
    with open(video, "rb") as fh:
        while offset < size:
            fh.seek(offset)
            data = fh.read(chunk_size)
            end = offset + len(data) - 1
            resp = with_retries(
                lambda: session.put(location, data=data, timeout=300, headers={
                    **auth, "Content-Length": str(len(data)),
                    "Content-Range": f"bytes {offset}-{end}/{size}"}),
                ok=lambda r: r.status_code in (200, 201, 308))
            if resp.status_code in (200, 201):
                return resp.json()["id"]
            if resp.status_code != 308:
                raise UploadError(f"YouTube upload बीच में रुका — {describe(resp)}")
            offset = _next_offset(resp)
    raise UploadError("YouTube upload पूरा हुआ पर video id नहीं मिली")


def set_thumbnail(session: requests.Session, token: str, video_id: str, image: Path) -> None:
    ctype = "image/png" if image.suffix.lower() == ".png" else "image/jpeg"
    resp = session.post(THUMB_URL, params={"videoId": video_id, "uploadType": "media"},
                        headers={"Authorization": f"Bearer {token}", "Content-Type": ctype},
                        data=image.read_bytes(), timeout=120)
    if resp.status_code >= 400:
        raise UploadError(f"thumbnail सेट नहीं हुआ — {describe(resp)}")
