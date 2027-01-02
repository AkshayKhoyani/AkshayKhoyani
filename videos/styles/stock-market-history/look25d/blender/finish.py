# upscale Blender render to 1080x1920, add light grain + vignette + PART chip (only text)
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
src, dst, part, series = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
im = Image.open(src).convert('RGB').resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 40, 2))
a = np.asarray(im).astype(np.float32) / 255
yy, xx = np.mgrid[0:1920, 0:1080]; d = np.sqrt(((xx - 540) / 540) ** 2 + ((yy - 960) / 960) ** 2)
a *= (1 - 0.45 * np.clip(d - 0.55, 0, 1) ** 1.5)[..., None]
a += np.random.default_rng(1).normal(0, 0.018, a.shape[:2])[..., None]
im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
B = '/usr/share/fonts/opentype/inter/Inter-Black.otf'; import os
if not os.path.exists(B): B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
f1 = ImageFont.truetype(B, 34); f2 = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 34)
ta = f'PART {part}/4'; d0 = ImageDraw.Draw(im)
wa = d0.textlength(ta, font=f1) + 44; wb = d0.textlength(series, font=f2) + 44; X = 540 - (wa + wb) / 2; Y = 150
ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
d.rounded_rectangle([X, Y + 6, X + wa + wb, Y + 72], 33, fill=(0, 0, 0, 70))
d.rounded_rectangle([X, Y, X + wa + wb, Y + 66], 33, fill=(10, 12, 18, 184)); d.rounded_rectangle([X, Y, X + wa, Y + 66], 33, fill=(242, 182, 50, 255))
d.text((X + wa / 2, Y + 35), ta, font=f1, fill=(26, 20, 16), anchor='mm'); d.text((X + wa + wb / 2, Y + 35), series, font=f2, fill='white', anchor='mm')
im = Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB'); im.save(dst)
