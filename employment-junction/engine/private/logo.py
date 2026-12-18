"""Find a company's logo on its own website and save it to engine/private/logos/<slug>.<ext>.

Order: registry "logo" URL -> header <img>/<svg> whose src/class/id/alt says "logo" -> SVG/large icon links
(apple-touch-icon, icon) -> None (the image then shows a clean name badge instead).

  python3 engine/private/logo.py <slug> <website-or-careers-url> [name]
"""
import html
import os
import re
import subprocess
import sys
from urllib.parse import urljoin, urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, "logos")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
ATS_HOSTS = ("myworkdayjobs.com", "oraclecloud.com", "greenhouse.io", "lever.co", "smartrecruiters.com", "ashbyhq.com",
             "successfactors", "darwinbox", "taleo.net", "icims.com", "eightfold.ai", "phenompeople", "keka.com", "zohorecruit")


def get(url, binary=False):
    r = subprocess.run(["curl", "-s", "-L", "--max-time", "25", "-A", UA, "-w", "\n%{content_type}", url], capture_output=True)
    body, _, ctype = r.stdout.rpartition(b"\n")
    return (body if binary else body.decode("utf-8", "ignore")), ctype.decode().lower()


def home(c):
    """Company homepage: explicit 'website', else the root of the careers URL (unless it is an ATS host)."""
    if c.get("website"):
        return c["website"]
    u = urlparse(c.get("careers") or "")
    host = u.netloc
    if not host or any(h in host for h in ATS_HOSTS):
        return None
    parts = host.split(".")
    if parts[0] in ("careers", "career", "jobs", "join", "work", "hiring") and len(parts) > 2:
        host = ".".join(parts[1:])
    return f"https://{host}/"


def candidates(page, base):
    out = []
    head = page[:200000]
    # 1. <img> or <source> that is clearly the logo (header first)
    for m in re.finditer(r"<img\b[^>]*>", head, re.I):
        tag = m.group(0)
        if re.search(r"logo", tag, re.I) and not re.search(r"(partner|client|award|footer|sprite|loader|whatsapp|facebook|twitter|linkedin|instagram|youtube|app-?store|play-?store|google-play)", tag, re.I):
            src = re.search(r"\b(?:src|data-src|data-lazy-src)=[\"']([^\"']+)", tag, re.I)
            if src and not src.group(1).startswith("data:image/gif"):
                out.append(urljoin(base, html.unescape(src.group(1).strip())))
    # 2. icon links: svg icon, apple-touch-icon (180px), large png icons
    for m in re.finditer(r"<link\b[^>]*>", head, re.I):
        tag = m.group(0)
        rel = (re.search(r"rel=[\"']([^\"']+)", tag, re.I) or [None, ""])[1].lower()
        href = re.search(r"href=[\"']([^\"']+)", tag, re.I)
        if href and ("apple-touch-icon" in rel or ("icon" in rel and (".svg" in href.group(1) or re.search(r"(192|180|256|512)", tag)))):
            out.append(urljoin(base, html.unescape(href.group(1).strip())))
    seen, uniq = set(), []
    for u in out:
        if u not in seen and u.startswith("http"):
            seen.add(u)
            uniq.append(u)
    return uniq[:8]


def good(data, ctype):
    if "svg" in ctype or data.lstrip()[:5] in (b"<?xml", b"<svg ") or b"<svg" in data[:400]:
        return ".svg" if b"<svg" in data[:3000] else None
    try:
        from io import BytesIO
        from PIL import Image
        im = Image.open(BytesIO(data))
        w, h = im.size
        if w >= 90 and h >= 28 and w * h >= 9000:
            return "." + (im.format or "png").lower().replace("jpeg", "jpg")
    except Exception:
        return None
    return None


def find(c):
    """Return a local path to the logo, downloading it if needed (cached)."""
    os.makedirs(DIR, exist_ok=True)
    for ext in (".svg", ".png", ".webp", ".jpg", ".icon.svg", ".icon.png", ".icon.img"):
        p = os.path.join(DIR, c["slug"] + ext)
        if os.path.exists(p):
            return p
    if os.path.exists(os.path.join(DIR, c["slug"] + ".none")):
        return None
    urls = [c["logo"]] if c.get("logo") else []
    base = home(c)
    if base:
        page, _ = get(base)
        urls += candidates(page, base)
    for u in urls:
        data, ctype = get(u, binary=True)
        ext = good(data, ctype) if data else None
        if ext:
            p = os.path.join(DIR, c["slug"] + ext)
            open(p, "wb").write(data)
            return p
    open(os.path.join(DIR, c["slug"] + ".none"), "w").write(" ".join(urls))  # don't retry every day; delete to retry
    return None


def grab_all(cs):
    """Browser pass for every company that has no logo yet (one Chromium for all). Then find() picks the files up."""
    os.makedirs(DIR, exist_ok=True)
    todo = []
    for c in cs:
        have = any(os.path.exists(os.path.join(DIR, c["slug"] + e)) for e in (".svg", ".png", ".webp", ".jpg", ".icon.svg", ".icon.png", ".icon.img", ".none"))
        if not have and home(c):
            todo.append({"slug": c["slug"], "url": home(c)})
    for i in range(0, len(todo), 25):
        subprocess.run(["node", os.path.join(HERE, "logo_grab.js"), __import__("json").dumps(todo[i:i + 25]), DIR], timeout=1800)


if __name__ == "__main__":
    c = {"slug": sys.argv[1], "careers": sys.argv[2], "website": sys.argv[2] if "careers" not in sys.argv[2] else None,
         "name": sys.argv[3] if len(sys.argv) > 3 else sys.argv[1]}
    print(find(c))
