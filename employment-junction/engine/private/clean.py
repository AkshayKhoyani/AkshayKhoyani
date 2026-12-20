"""Tidy a grabbed logo: remove the flat background box around it, crop, and say whether it needs a dark card.
  clean(path) -> (png_path, dark_card: bool)"""
import os
from PIL import Image, ImageDraw


def clean(path):
    out = os.path.splitext(path)[0].replace(".icon", "") + ".clean.png"
    if path.endswith(".svg"):
        return path, False  # SVGs are drawn by the browser as-is
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    corners = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]
    cols = [im.getpixel(c) for c in corners]
    if all(c[3] > 30 for c in cols) and max(abs(a - b) for c in cols for a, b in zip(c[:3], cols[0][:3])) < 40:
        for c in corners:  # flood the flat background from each corner to transparent
            ImageDraw.floodfill(im, c, (0, 0, 0, 0), thresh=45)
    bbox = im.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
    if bbox:
        im = im.crop(bbox)
    px = [p for p in im.getdata() if p[3] > 120]
    lum = sum(0.299 * r + 0.587 * g + 0.114 * b for r, g, b, _ in px) / max(1, len(px))
    im.save(out)
    return out, lum > 185
