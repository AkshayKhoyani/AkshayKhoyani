"""post.json पढ़ना, जाँचना, और हर प्लेटफ़ॉर्म के लिए टेक्स्ट तैयार करना।"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PLATFORMS = ("youtube", "facebook", "instagram")

YT_TITLE_MAX = 100
YT_DESCRIPTION_MAX = 5000
YT_TAGS_TOTAL_MAX = 500
IG_CAPTION_MAX = 2200
IG_HASHTAGS_MAX = 30
REEL_MAX_SECONDS = 15 * 60


class PostError(ValueError):
    """post.json में कोई गलती।"""


@dataclass
class Post:
    video: Path
    title: str
    description: str
    tags: list[str] = field(default_factory=list)
    hashtags: list[str] = field(default_factory=list)
    thumbnail: Path | None = None
    schedule: datetime | None = None
    platforms: dict[str, dict[str, Any]] = field(default_factory=dict)
    kind: str = "full"          # "full" = पूरी डॉक्यूमेंट्री, "short" = Shorts/Reel
    ai_generated: bool = True   # YouTube पर "synthetic content" निशान

    @property
    def is_short(self) -> bool:
        return self.kind == "short"

    def options(self, platform: str) -> dict[str, Any]:
        return self.platforms.get(platform, {}) or {}


def parse_schedule(value: str | None) -> datetime | None:
    """ISO समय पढ़ें। timezone ज़रूरी है (जैसे +05:30), ताकि गलत समय पर पोस्ट न हो।"""
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value)
    except ValueError as exc:
        raise PostError(f"schedule का फ़ॉर्मेट गलत है: {value!r} (उदाहरण: 2026-12-25T18:00:00+05:30)") from exc
    if dt.tzinfo is None:
        raise PostError(f"schedule में timezone दें, जैसे {value}+05:30")
    return dt.astimezone(timezone.utc)


def _clean_hashtag(tag: str) -> str:
    return "#" + "".join(str(tag).strip().lstrip("#").split())


def load_post(path: str | Path) -> Post:
    path = Path(path)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise PostError(f"फ़ाइल नहीं मिली: {path}") from exc
    except json.JSONDecodeError as exc:
        raise PostError(f"{path} सही JSON नहीं है: {exc}") from exc

    base = path.parent
    for key in ("video", "title"):
        if not str(data.get(key, "")).strip():
            raise PostError(f"post.json में '{key}' ज़रूरी है")

    video = (base / data["video"]).resolve()
    if not video.is_file():
        raise PostError(f"वीडियो फ़ाइल नहीं मिली: {video}")

    thumbnail = None
    if data.get("thumbnail"):
        thumbnail = (base / data["thumbnail"]).resolve()
        if not thumbnail.is_file():
            raise PostError(f"thumbnail फ़ाइल नहीं मिली: {thumbnail}")

    platforms = data.get("platforms") or {p: {} for p in PLATFORMS}
    unknown = set(platforms) - set(PLATFORMS)
    if unknown:
        raise PostError(f"अनजान प्लेटफ़ॉर्म: {', '.join(sorted(unknown))}")

    kind = str(data.get("kind", "full")).strip().lower()
    if kind not in ("full", "short"):
        raise PostError(f"'kind' सिर्फ़ 'full' या 'short' हो सकता है, मिला: {kind!r}")

    return Post(
        kind=kind,
        ai_generated=bool(data.get("ai_generated", True)),
        video=video,
        title=str(data["title"]).strip(),
        description=str(data.get("description", "")).strip(),
        tags=[str(t).strip() for t in data.get("tags", []) if str(t).strip()],
        hashtags=[_clean_hashtag(h) for h in data.get("hashtags", []) if str(h).strip("# ")],
        thumbnail=thumbnail,
        schedule=parse_schedule(data.get("schedule")),
        platforms={k: (v or {}) for k, v in platforms.items()},
    )


def _truncate(text: str, limit: int) -> str:
    if len(text) <= limit:
        return text
    return text[: max(0, limit - 1)].rstrip() + "…"


def youtube_title(post: Post) -> str:
    # YouTube API title/description में < और > स्वीकार नहीं करता।
    title = (post.options("youtube").get("title") or post.title).replace("<", "").replace(">", "")
    if post.is_short and "#shorts" not in title.lower():
        return _truncate(title, YT_TITLE_MAX - len(" #Shorts")) + " #Shorts"
    return _truncate(title, YT_TITLE_MAX)


def youtube_description(post: Post) -> str:
    text = post.options("youtube").get("description") or post.description
    if post.hashtags:
        text = f"{text}\n\n{' '.join(post.hashtags)}".strip()
    return _truncate(text.replace("<", "").replace(">", ""), YT_DESCRIPTION_MAX)


def youtube_tags(post: Post) -> list[str]:
    tags, total = [], 0
    for tag in post.tags:
        tag = tag.replace("<", "").replace(">", "")
        cost = len(tag) + (2 if " " in tag else 0) + (1 if tags else 0)
        if total + cost > YT_TAGS_TOTAL_MAX:
            break
        tags.append(tag)
        total += cost
    return tags


def social_caption(post: Post, platform: str, limit: int = IG_CAPTION_MAX,
                   max_hashtags: int = IG_HASHTAGS_MAX) -> str:
    """FB/IG कैप्शन: description + hashtags, सीमा के अंदर।"""
    opts = post.options(platform)
    body = opts.get("caption") or "\n\n".join(x for x in (post.title, post.description) if x)
    tags = " ".join(post.hashtags[:max_hashtags])
    if not tags:
        return _truncate(body, limit)
    room = limit - len(tags) - 2
    if room <= 0:
        return _truncate(tags, limit)
    return f"{_truncate(body, room)}\n\n{tags}"
