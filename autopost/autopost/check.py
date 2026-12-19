"""Credentials की जाँच — कुछ भी post नहीं करता, सिर्फ़ पढ़ता है।

चलाएँ:  python -m autopost.check [--env-file .env]
"""
from __future__ import annotations

import argparse
import sys
from datetime import datetime, timezone
from pathlib import Path

import requests

from . import youtube
from .config import Settings
from .http import UploadError, bearer, describe, is_proxy

GRAPH = "https://graph.facebook.com"
FB_NEEDED = {"pages_manage_posts", "pages_read_engagement", "publish_video"}
IG_NEEDED = {"instagram_basic", "instagram_content_publish"}


def check_youtube(s: requests.Session, cfg: Settings) -> list[str]:
    tok = youtube.access_token(s, cfg.youtube_client_id, cfg.youtube_client_secret, cfg.youtube_refresh_token)
    r = s.get("https://www.googleapis.com/youtube/v3/channels",
              params={"part": "snippet,status", "mine": "true"},
              headers={"Authorization": f"Bearer {tok}"}, timeout=30)
    if r.status_code != 200:
        raise UploadError(f"चैनल नहीं पढ़ा गया — {describe(r)}")
    items = r.json().get("items") or []
    if not items:
        raise UploadError("इस Google account पर कोई YouTube चैनल नहीं मिला")
    c = items[0]
    lines = [f"चैनल: {c['snippet']['title']}"]
    if c.get("status", {}).get("longUploadsStatus") != "allowed":
        lines.append("⚠️  15 मिनट से लंबी वीडियो की अनुमति नहीं — https://www.youtube.com/verify पर phone verify करें")
    return lines


def token_info(s: requests.Session, cfg: Settings, token: str) -> dict:
    r = s.get(f"{GRAPH}/{cfg.graph_version}/debug_token",
              params={"input_token": token, "access_token": token}, timeout=30)
    if r.status_code != 200:
        raise UploadError(f"token की जानकारी नहीं मिली — {describe(r)}")
    data = r.json().get("data", {})
    if not data.get("is_valid", False):
        raise UploadError(f"token valid नहीं है: {data.get('error', {}).get('message', 'कारण अज्ञात')}")
    return data


def _expiry(data: dict) -> str:
    exp = int(data.get("expires_at") or 0)
    if exp == 0:
        return "कभी expire नहीं होगा ✅"
    when = datetime.fromtimestamp(exp, timezone.utc).astimezone()
    return f"⚠️  {when:%Y-%m-%d %H:%M} को expire होगा — Prompt 2 का step 5-7 दोबारा करें"


def check_facebook(s: requests.Session, cfg: Settings) -> list[str]:
    r = s.get(f"{GRAPH}/{cfg.graph_version}/{cfg.fb_page_id}", headers=bearer(cfg.fb_page_token),
              params={"fields": "name"}, timeout=30)
    if r.status_code != 200:
        raise UploadError(f"Page नहीं पढ़ा गया — {describe(r)}")
    if is_proxy(cfg.fb_page_token):
        return [f"Page: {r.json().get('name')}", "Token: environment के proxy से (expiry की जाँच यहाँ से नहीं हो सकती)"]
    data = token_info(s, cfg, cfg.fb_page_token)
    lines = [f"Page: {r.json().get('name')}", f"Token type: {data.get('type')}", f"Token: {_expiry(data)}"]
    if data.get("type") != "PAGE":
        lines.append("⚠️  यह Page token नहीं है — me/accounts से Page का access_token लें")
    missing = FB_NEEDED - set(data.get("scopes", []))
    if missing:
        lines.append(f"⚠️  permissions कम हैं: {', '.join(sorted(missing))}")
    return lines


def check_instagram(s: requests.Session, cfg: Settings) -> list[str]:
    v = cfg.graph_version
    r = s.get(f"{GRAPH}/{v}/{cfg.ig_user_id}", headers=bearer(cfg.ig_token), params={"fields": "username"}, timeout=30)
    if r.status_code != 200:
        raise UploadError(f"Instagram account नहीं पढ़ा गया — {describe(r)}")
    lines = [f"Instagram: @{r.json().get('username')}"]
    missing = set()
    if not is_proxy(cfg.ig_token):
        missing = IG_NEEDED - set(token_info(s, cfg, cfg.ig_token).get("scopes", []))
    if missing:
        lines.append(f"⚠️  permissions कम हैं: {', '.join(sorted(missing))} — Prompt 3 का step 4-6 करें")
    lim = s.get(f"{GRAPH}/{v}/{cfg.ig_user_id}/content_publishing_limit",
                headers=bearer(cfg.ig_token), params={"fields": "quota_usage,config"}, timeout=30)
    if lim.status_code == 200 and lim.json().get("data"):
        d = lim.json()["data"][0]
        lines.append(f"आज की पोस्ट: {d.get('quota_usage', 0)}/{d.get('config', {}).get('quota_total', '?')}")
    return lines


CHECKS = {"youtube": check_youtube, "facebook": check_facebook, "instagram": check_instagram}


def main(argv: list[str] | None = None, session: requests.Session | None = None) -> int:
    ap = argparse.ArgumentParser(prog="autopost.check", description="credentials जाँचें (कुछ post नहीं होगा)")
    ap.add_argument("--env-file", default=".env")
    ap.add_argument("--platforms", default="youtube,facebook,instagram")
    args = ap.parse_args(argv)
    cfg = Settings.from_env(dotenv=Path(args.env_file))
    s = session or requests.Session()
    all_ok = True
    for p in [x.strip() for x in args.platforms.split(",") if x.strip()]:
        missing = cfg.missing_for(p)
        if missing:
            print(f"⏭️  {p}: .env में नहीं भरा — {', '.join(missing)}")
            all_ok = False
            continue
        try:
            lines = CHECKS[p](s, cfg)
        except (UploadError, requests.RequestException) as exc:
            print(f"❌ {p}: {exc}")
            all_ok = False
            continue
        print(f"✅ {p}")
        for line in lines:
            print(f"   {line}")
            all_ok = all_ok and not line.startswith("⚠️")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
