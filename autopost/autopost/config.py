"""Credentials और सेटिंग्स environment variables (या .env फ़ाइल) से पढ़ना।"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Mapping

DEFAULT_GRAPH_VERSION = "v21.0"

REQUIRED = {
    "youtube": ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN"),
    "facebook": ("FB_PAGE_ID", "FB_PAGE_TOKEN"),
    "instagram": ("IG_USER_ID",),
}


def load_dotenv(path: Path) -> dict[str, str]:
    """सरल .env पार्सर: KEY=VALUE लाइनें, # से comment।"""
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        values[key.strip()] = value
    return values


@dataclass
class Settings:
    youtube_client_id: str = ""
    youtube_client_secret: str = ""
    youtube_refresh_token: str = ""
    fb_page_id: str = ""
    fb_page_token: str = ""
    ig_user_id: str = ""
    ig_token: str = ""
    graph_version: str = DEFAULT_GRAPH_VERSION

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None, dotenv: Path | None = None) -> "Settings":
        merged: dict[str, str] = {}
        if dotenv is not None:
            merged.update(load_dotenv(dotenv))
        merged.update({k: v for k, v in (env if env is not None else os.environ).items() if v})
        g = merged.get
        return cls(
            youtube_client_id=g("YOUTUBE_CLIENT_ID", ""),
            youtube_client_secret=g("YOUTUBE_CLIENT_SECRET", ""),
            youtube_refresh_token=g("YOUTUBE_REFRESH_TOKEN", ""),
            fb_page_id=g("FB_PAGE_ID", ""),
            fb_page_token=g("FB_PAGE_TOKEN", ""),
            ig_user_id=g("IG_USER_ID", ""),
            ig_token=g("IG_TOKEN", "") or g("FB_PAGE_TOKEN", ""),
            graph_version=g("GRAPH_API_VERSION", DEFAULT_GRAPH_VERSION),
        )

    def missing_for(self, platform: str) -> list[str]:
        attr = {
            "YOUTUBE_CLIENT_ID": self.youtube_client_id,
            "YOUTUBE_CLIENT_SECRET": self.youtube_client_secret,
            "YOUTUBE_REFRESH_TOKEN": self.youtube_refresh_token,
            "FB_PAGE_ID": self.fb_page_id,
            "FB_PAGE_TOKEN": self.fb_page_token,
            "IG_USER_ID": self.ig_user_id,
        }
        missing = [name for name in REQUIRED[platform] if not attr[name]]
        if platform == "instagram" and not self.ig_token:
            missing.append("IG_TOKEN या FB_PAGE_TOKEN")
        return missing
