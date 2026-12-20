import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


@pytest.fixture
def tiny_video(tmp_path: Path) -> Path:
    if not shutil.which("ffmpeg"):
        pytest.skip("ffmpeg नहीं है")
    out = tmp_path / "doc.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error",
                    "-f", "lavfi", "-i", "testsrc=size=640x360:rate=30:duration=4",
                    "-f", "lavfi", "-i", "sine=frequency=440:duration=4",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(out)],
                   check=True)
    return out


@pytest.fixture
def fake_video(tmp_path: Path) -> Path:
    path = tmp_path / "doc.mp4"
    path.write_bytes(b"x" * 1000)
    return path


@pytest.fixture
def post_file(tmp_path: Path, fake_video: Path):
    def make(**overrides) -> Path:
        data = {"video": fake_video.name, "title": "गाँव की कहानी", "description": "एक डॉक्यूमेंट्री",
                "tags": ["documentary", "india"], "hashtags": ["documentary", "#India"]}
        data.update(overrides)
        p = tmp_path / "post.json"
        p.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        return p
    return make
