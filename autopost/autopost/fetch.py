"""Drive के हिस्सों से पूरी फ़ाइल बनाना और SHA-256 जाँचना।

python -m autopost.fetch manifest.json OUT_DIR
manifest: {"full.mp4": {"sha256": "...", "parts": ["driveId1", "driveId2"]}, ...}
"""
from __future__ import annotations

import hashlib
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

from .http import UploadError, describe, with_retries

LINK = "https://drive.usercontent.google.com/download?id={}&export=download&confirm=t"


def get_part(session: requests.Session, drive_id: str) -> bytes:
    resp = with_retries(lambda: session.get(LINK.format(drive_id), timeout=300))
    if resp.status_code != 200:
        raise UploadError(f"Drive से हिस्सा {drive_id} नहीं मिला — {describe(resp)}")
    return resp.content


def fetch(session: requests.Session, manifest: dict, out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    done = []
    for name, info in manifest.items():
        if Path(name).name != name:
            raise UploadError(f"गलत फ़ाइल नाम: {name}")
        with ThreadPoolExecutor(6) as ex:
            data = b"".join(ex.map(lambda i: get_part(session, i), info["parts"]))
        got = hashlib.sha256(data).hexdigest()
        if got != info["sha256"]:
            raise UploadError(f"{name} का SHA-256 मेल नहीं खाता: {got}")
        path = out_dir / name
        path.write_bytes(data)
        print(f"✅ {name}: {len(data)} bytes, SHA-256 सही", flush=True)
        done.append(path)
    return done


if __name__ == "__main__":
    try:
        fetch(requests.Session(), json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), Path(sys.argv[2]))
    except (UploadError, requests.RequestException) as exc:
        print(f"❌ {exc}")
        sys.exit(1)
