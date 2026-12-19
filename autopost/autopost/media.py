"""ffmpeg से हर प्लेटफ़ॉर्म के लिए वीडियो वर्ज़न और thumbnail बनाना।"""
from __future__ import annotations

import json
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path

from .metadata import REEL_MAX_SECONDS

REEL_W, REEL_H = 1080, 1920


class MediaError(RuntimeError):
    pass


@dataclass
class VideoInfo:
    width: int
    height: int
    duration: float

    @property
    def is_vertical(self) -> bool:
        return self.height > self.width


def _require(tool: str) -> str:
    found = shutil.which(tool)
    if not found:
        raise MediaError(f"'{tool}' इंस्टॉल नहीं है। ffmpeg इंस्टॉल करें: https://ffmpeg.org/download.html")
    return found


def probe(path: Path) -> VideoInfo:
    cmd = [_require("ffprobe"), "-v", "error", "-select_streams", "v:0",
           "-show_entries", "stream=width,height:format=duration", "-of", "json", str(path)]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise MediaError(f"ffprobe विफल: {result.stderr.strip()}")
    data = json.loads(result.stdout)
    streams = data.get("streams") or []
    if not streams:
        raise MediaError(f"{path} में वीडियो stream नहीं मिली")
    return VideoInfo(
        width=int(streams[0]["width"]),
        height=int(streams[0]["height"]),
        duration=float(data.get("format", {}).get("duration") or 0.0),
    )


def reel_window(info: VideoInfo, start: float = 0.0, duration: float | None = None) -> tuple[float, float]:
    """Reel के लिए (start, length) तय करें — 15 मिनट की सीमा के अंदर।"""
    start = max(0.0, float(start))
    if info.duration and start >= info.duration:
        raise MediaError(f"clip_start ({start}s) वीडियो की लंबाई ({info.duration:.1f}s) से ज़्यादा है")
    available = (info.duration - start) if info.duration else float(REEL_MAX_SECONDS)
    length = available if duration is None else min(float(duration), available)
    length = min(length, float(REEL_MAX_SECONDS))
    if length <= 0:
        raise MediaError("clip_duration शून्य से ज़्यादा होना चाहिए")
    return start, length


def reel_filter(info: VideoInfo) -> str:
    """9:16 फ्रेम: आड़े वीडियो के पीछे उसी का धुंधला बैकग्राउंड, बीच में पूरा वीडियो।"""
    if info.is_vertical:
        return (f"scale={REEL_W}:{REEL_H}:force_original_aspect_ratio=decrease,"
                f"pad={REEL_W}:{REEL_H}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1")
    return (
        f"split[a][b];"
        f"[a]scale={REEL_W}:{REEL_H}:force_original_aspect_ratio=increase,"
        f"crop={REEL_W}:{REEL_H},boxblur=20:5[bg];"
        f"[b]scale={REEL_W}:-2[fg];"
        f"[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1"
    )


def reel_command(src: Path, dst: Path, info: VideoInfo, start: float, length: float) -> list[str]:
    return [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-ss", f"{start:.3f}", "-i", str(src), "-t", f"{length:.3f}",
        "-filter_complex", reel_filter(info),
        "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
        "-r", "30", "-c:a", "aac", "-b:a", "128k", "-ar", "48000",
        "-movflags", "+faststart", str(dst),
    ]


def thumbnail_command(src: Path, dst: Path, at: float) -> list[str]:
    return [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-ss", f"{at:.3f}", "-i", str(src), "-frames:v", "1",
        "-vf", "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2",
        "-q:v", "2", str(dst),
    ]


def run(cmd: list[str]) -> None:
    cmd = [_require(cmd[0]), *cmd[1:]]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise MediaError(f"ffmpeg विफल: {result.stderr.strip()[-800:]}")


def make_reel(src: Path, dst: Path, start: float = 0.0, duration: float | None = None) -> Path:
    info = probe(src)
    s, length = reel_window(info, start, duration)
    dst.parent.mkdir(parents=True, exist_ok=True)
    run(reel_command(src, dst, info, s, length))
    return dst


def make_thumbnail(src: Path, dst: Path) -> Path:
    info = probe(src)
    at = info.duration * 0.1 if info.duration else 0.0
    dst.parent.mkdir(parents=True, exist_ok=True)
    run(thumbnail_command(src, dst, at))
    return dst
