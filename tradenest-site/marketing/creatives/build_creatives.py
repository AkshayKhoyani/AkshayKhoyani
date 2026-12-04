"""Ad creatives for Google Ads and Meta (Facebook/Instagram), composed only from existing Tradenest product photos
(catalog/out/<slug>/01-hero-pouch.jpg etc.) and the existing logo. No AI image generation.

Output: marketing/creatives/out/{google,meta}/...  Run: python3 build_creatives.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

D = os.path.dirname(os.path.abspath(__file__))
CAT = os.path.join(D, "..", "..", "catalog", "out")
LOGO = os.path.join(D, "..", "..", "brand-kit", "assets", "tradenest-logo.png")
OUT = os.path.join(D, "out")
F = lambda w, s: ImageFont.truetype(os.path.join(D, "fonts", f"PlusJakartaSans-{w}.ttf"), s)
SERIF = lambda s: ImageFont.truetype(os.path.join(D, "fonts", "Fraunces-700.ttf"), s)

G9, G8, G7, GOLD, GOLD2, CREAM, WHITE = (11, 46, 36), (15, 56, 44), (20, 74, 59), (201, 162, 74), (226, 196, 119), (250, 249, 245), (255, 255, 255)

HERO = [  # (catalog folder, display name)
    ("moringa-leaf-powder", "Moringa Leaf Powder"), ("ashwagandha-powder", "Ashwagandha Powder"),
    ("turmeric-powder", "Turmeric Powder"), ("dehydrated-onion-powder", "Dehydrated Onion Powder"),
    ("spray-dried-garlic-powder", "Spray Dried Garlic Powder"), ("spray-dried-beetroot-powder", "Spray Dried Beetroot Powder"),
    ("mango-alphonso-powder", "Alphonso Mango Powder"), ("tomato-powder", "Tomato Powder"),
    ("wheat-grass-powder", "Wheat Grass Powder"), ("chai-masala-powder", "Chai Masala Powder"),
    ("strawberry-powder", "Strawberry Powder"), ("hibiscus-flower-powder", "Hibiscus Flower Powder"),
]
LANG = {
    "en": dict(head="Bulk ingredient powders from India", sub="Spray dried · Dehydrated · Spices · Botanicals",
               chips=["MOQ 5 Kg", "Private label", "Samples on request"], cta="Get a quote", url="tradenestnaturals.com",
               prod_sub="Bulk supply · MOQ 5 Kg · Export from India", trust="FSSAI Registered · IEC Registered"),
    "it": dict(head="Ingredienti in polvere all'ingrosso dall'India", sub="Spray dried · Disidratati · Spezie · Erbe",
               chips=["MOQ 5 Kg", "Private label", "Campioni su richiesta"], cta="Richiedi un preventivo", url="tradenestnaturals.com/it",
               prod_sub="Fornitura all'ingrosso · MOQ 5 Kg · Export dall'India", trust="FSSAI Registered · IEC Registered"),
    "de": dict(head="Lebensmittelpulver in großen Mengen aus Indien", sub="Sprühgetrocknet · Dehydriert · Gewürze · Botanicals",
               chips=["MOQ 5 kg", "Private Label", "Muster auf Anfrage"], cta="Angebot anfordern", url="tradenestnaturals.com/de",
               prod_sub="Großhandel · MOQ 5 kg · Export aus Indien", trust="FSSAI Registered · IEC Registered"),
}


def photo(slug, n="01-hero-pouch.jpg"):
    return Image.open(os.path.join(CAT, slug, n)).convert("RGB")


def cover(im, w, h, cy=0.5, cx=0.5):
    s = max(w / im.width, h / im.height)
    r = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    x = round((r.width - w) * cx); y = round((r.height - h) * cy)
    return r.crop((x, y, x + w, y + h))


def rounded(im, rad):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), rad, fill=255)
    o = Image.new("RGBA", im.size); o.paste(im, (0, 0), m); return o


def shadow_paste(base, im, xy, rad=28, blur=28, off=16, alpha=110):
    sh = Image.new("RGBA", (im.width + blur * 4, im.height + blur * 4), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((blur * 2, blur * 2, blur * 2 + im.width, blur * 2 + im.height), rad, fill=(0, 0, 0, alpha))
    sh = sh.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(sh, (xy[0] - blur * 2, xy[1] - blur * 2 + off))
    base.alpha_composite(rounded(im, rad), xy)


def grad_bg(w, h):
    bg = Image.new("RGB", (w, h), G9); px = ImageDraw.Draw(bg)
    for y in range(h):
        t = y / h; c = tuple(round(G8[i] * (1 - t) + G9[i] * t) for i in range(3)); px.line((0, y, w, y), fill=c)
    glow = Image.new("L", (w, h), 0); ImageDraw.Draw(glow).ellipse((int(w * .45), -int(h * .35), int(w * 1.35), int(h * .55)), fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(min(w, h) // 5))
    bg = Image.composite(Image.new("RGB", (w, h), (34, 102, 80)), bg, glow)
    return bg.convert("RGBA")


def wrap(draw, text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if draw.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = wd
    lines.append(cur); return lines


def fit_text(draw, text, weight, size, maxw, maxlines):
    while size > 20:
        f = F(weight, size); ls = wrap(draw, text, f, maxw)
        if len(ls) <= maxlines: return f, ls
        size -= 2
    return F(weight, size), wrap(draw, text, F(weight, size), maxw)


def chip_row(d, x, y, chips, size, fill=(32, 68, 57), stroke=(74, 108, 97), color=WHITE, maxw=10**6):
    f = F(700, size); h = round(size * 2.1); cx = x; cy = y
    for c in chips:
        w = round(d.textlength(c, font=f) + size * 2.6)
        if cx + w > x + maxw: cx = x; cy += h + round(size * .6)
        d.rounded_rectangle((cx, cy, cx + w, cy + h), h // 2, fill=fill, outline=stroke, width=2)
        # tick
        tx, ty = cx + round(size * .9), cy + h // 2
        d.line((tx - size * .28, ty, tx - size * .05, ty + size * .25, tx + size * .38, ty - size * .3), fill=GOLD2, width=max(2, size // 8))
        d.text((cx + round(size * 1.6), cy + h // 2), c, font=f, fill=color, anchor="lm")
        cx += w + round(size * .6)
    return cy + h


def button(d, x, y, text, size, w=None):
    f = F(800, size); tw = d.textlength(text + "  →", font=f); h = round(size * 2.6); w = w or round(tw + size * 2.8)
    d.rounded_rectangle((x, y, x + w, y + h), h // 2, fill=GOLD)
    d.text((x + w // 2, y + h // 2), text + "  →", font=f, fill=G9, anchor="mm"); return y + h


def logo_badge(base, x, y, h):
    lg = Image.open(LOGO).convert("RGBA"); s = h / lg.height
    lg = lg.resize((round(lg.width * s), h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    pad = round(h * .22); card = Image.new("RGBA", (lg.width + pad * 2, h + pad * 2), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle((0, 0, card.width - 1, card.height - 1), round(h * .3), fill=CREAM + (255,))
    card.alpha_composite(lg, (pad, pad)); base.alpha_composite(card, (x, y)); return card.size


def save(im, *parts):
    p = os.path.join(OUT, *parts); os.makedirs(os.path.dirname(p), exist_ok=True)
    im.convert("RGB").save(p, "JPEG", quality=90, optimize=True, progressive=True); return p


# ---------- Meta: range (multi-product) creative ----------
def range_creative(w, h, lang, prods):
    L = LANG[lang]; im = grad_bg(w, h); d = ImageDraw.Draw(im, "RGBA"); m = round(w * .07)
    lw, lh = logo_badge(im, m, m, round(w * .075))
    d.text((w - m, m + lh // 2), L["trust"], font=F(700, round(w * .022)), fill=GOLD2, anchor="rm")
    y = m + lh + round(h * .045)
    f, ls = fit_text(d, L["head"], 800, round(w * .083), w - 2 * m, 3)
    for ln in ls:
        d.text((m, y), ln, font=f, fill=WHITE); y += round(f.size * 1.08)
    y += round(f.size * .25)
    d.text((m, y), L["sub"], font=F(600, round(w * .03)), fill=(255, 255, 255, 205)); y += round(w * .065)
    # photo grid
    tall = h / w > 1.4
    cols = 2; rows = 3 if tall else 2
    bottom_reserved = round(h * (.17 if tall else .2))
    gh = h - y - bottom_reserved; gap = round(w * .025)
    cw = (w - 2 * m - gap) // 2; ch = min(cw, (gh - gap * (rows - 1)) // rows)
    gx = (w - (cw * 2 + gap)) // 2
    for i in range(cols * rows):
        slug = prods[i % len(prods)]
        tile = cover(photo(slug), cw, ch, cy=.45)
        shadow_paste(im, tile.convert("RGBA"), (gx + (i % 2) * (cw + gap), y + (i // 2) * (ch + gap)), rad=round(w * .03), blur=round(w * .02), alpha=120)
    y2 = y + rows * ch + (rows - 1) * gap + round(h * .03)
    y3 = chip_row(d, m, y2, L["chips"], round(w * .024), maxw=w - 2 * m)
    by = y3 + round(h * .025)
    button(d, m, by, L["cta"], round(w * .03))
    d.text((w - m, by + round(w * .03 * 1.3)), L["url"], font=F(700, round(w * .026)), fill=WHITE, anchor="rm")
    return im


# ---------- Meta: single product creative ----------
def product_creative(w, h, lang, slug, name):
    L = LANG[lang]; im = Image.new("RGBA", (w, h), G9); d = ImageDraw.Draw(im, "RGBA")
    panel = round(h * (.30 if h / w > 1.4 else .34 if h / w > 1.1 else .36))
    ph = cover(photo(slug), w, h - panel + round(w * .06), cy=.42)
    im.alpha_composite(ph.convert("RGBA"), (0, 0))
    # panel with curved top
    pn = grad_bg(w, panel + round(w * .06)); mk = Image.new("L", pn.size, 0)
    ImageDraw.Draw(mk).rounded_rectangle((0, 0, w, pn.height + 200), round(w * .06), fill=255)
    im.paste(pn, (0, h - pn.height), mk); d = ImageDraw.Draw(im, "RGBA")
    m = round(w * .07); y = h - panel + round(w * .025)
    d.text((m, y), "BULK SUPPLIER · INDIA", font=F(800, round(w * .022)), fill=GOLD2); y += round(w * .045)
    f, ls = fit_text(d, name, 800, round(w * .072), w - 2 * m, 2)
    for ln in ls:
        d.text((m, y), ln, font=f, fill=WHITE); y += round(f.size * 1.1)
    d.text((m, y + 4), L["prod_sub"], font=F(600, round(w * .029)), fill=(255, 255, 255, 215))
    by = h - round(w * .07) - round(w * .03 * 2.6)
    button(d, m, by, L["cta"], round(w * .03))
    d.text((w - m, by + round(w * .03 * 1.3)), L["url"], font=F(700, round(w * .026)), fill=WHITE, anchor="rm")
    logo_badge(im, m, m, round(w * .07))
    return im


# ---------- Google: clean photo assets (little/no overlay text, per Google image-asset guidance) ----------
def google_assets():
    sizes = {"landscape_1200x628": (1200, 628), "square_1200x1200": (1200, 1200), "portrait_960x1200": (960, 1200)}
    n = 0
    for slug, name in HERO:
        for tag, (w, h) in sizes.items():
            im = cover(photo(slug), w, h, cy=.45)
            save(im, "google", "images", f"{slug}_{tag}.jpg"); n += 1
    # collage landscape + square of several products (no overlay text)
    for tag, (w, h), k in [("landscape_1200x628", (1200, 628), 3), ("square_1200x1200", (1200, 1200), 4)]:
        bg = grad_bg(w, h); gap = 18; m = 36
        if k == 3:
            tw = (w - 2 * m - 2 * gap) // 3; th = h - 2 * m
            for i in range(3):
                shadow_paste(bg, cover(photo(HERO[i][0]), tw, th).convert("RGBA"), (m + i * (tw + gap), m), rad=26, blur=16, alpha=110)
        else:
            tw = (w - 2 * m - gap) // 2
            for i in range(4):
                shadow_paste(bg, cover(photo(HERO[i + 3][0]), tw, tw).convert("RGBA"), (m + (i % 2) * (tw + gap), m + (i // 2) * (tw + gap)), rad=26, blur=16, alpha=110)
        save(bg, "google", "images", f"_range-collage_{tag}.jpg"); n += 1
    # logos
    lg = Image.open(LOGO).convert("RGBA")
    for tag, (w, h), lh in [("logo_square_1200x1200", (1200, 1200), 620), ("logo_landscape_1200x300", (1200, 300), 250)]:
        c = Image.new("RGBA", (w, h), CREAM + (255,)); s = lh / lg.height
        l2 = lg.resize((round(lg.width * s), lh), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 80, 2))
        c.alpha_composite(l2, ((w - l2.width) // 2, (h - lh) // 2))
        c.convert("RGB").save(os.path.join(OUT, "google", f"{tag}.png")); n += 1
    return n


def meta_assets():
    n = 0
    sizes = {"feed_1080x1080": (1080, 1080), "feed_1080x1350": (1080, 1350), "story_1080x1920": (1080, 1920)}
    groups = {"en": [h[0] for h in HERO[:6]], "it": ["moringa-leaf-powder", "hibiscus-flower-powder", "mango-alphonso-powder", "ashwagandha-powder", "turmeric-powder", "lemon-juice-powder"],
              "de": ["moringa-leaf-powder", "ashwagandha-powder", "spray-dried-beetroot-powder", "wheat-grass-powder", "turmeric-powder", "dehydrated-oregano-leaves"]}
    for lang, prods in groups.items():
        for tag, (w, h) in sizes.items():
            save(range_creative(w, h, lang, prods), "meta", lang, f"range_{tag}.jpg"); n += 1
    for slug, name in HERO:
        for tag, (w, h) in sizes.items():
            save(product_creative(w, h, "en", slug, name), "meta", "en", "products", f"{slug}_{tag}.jpg"); n += 1
    return n


if __name__ == "__main__":
    print("google", google_assets()); print("meta", meta_assets())
