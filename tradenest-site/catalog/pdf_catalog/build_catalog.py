"""Interactive PDF product catalogue for Tradenest Naturals.
Every product photo/name links to its website page (and to IndiaMART when INDIAMART is set),
address -> Google Maps, phone -> call, WhatsApp button -> chat, email, website, Instagram.
Photos come only from the website (fetch_data.py); everything else is drawn in HTML/CSS.

Run:  python3 fetch_data.py && python3 build_catalog.py            -> build/Tradenest_Naturals_Catalogue.pdf
      python3 build_catalog.py --preview                            -> build/preview-*.png (cover, about, products, contact)
"""
import base64, html, io, json, os, subprocess, sys, urllib.parse
import qrcode

D = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(D, "build")
FONTS = os.path.join(D, "..", "..", "marketing", "creatives", "fonts")
LOGO_URL = "https://tradenestnaturals.com/wp-content/uploads/2026/11/tradenest-naturals-logo.png"   # the exact logo used on the website
LOGO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build", "site-logo.png")
if not os.path.exists(LOGO):
    import urllib.request; os.makedirs(os.path.dirname(LOGO), exist_ok=True); urllib.request.urlretrieve(LOGO_URL, LOGO)

# ---------------- company facts (as published on tradenestnaturals.com) ----------------
SITE = "https://tradenestnaturals.com"
PHONE = "+91 92651 28276"; TEL = "tel:+919265128276"
WA = "https://wa.me/919265128276?text=" + urllib.parse.quote("Hello Tradenest Naturals, I saw your product catalogue and would like a quote.")
EMAIL = "export@tradenestnaturals.com"; EMAIL2 = "info@tradenestnaturals.com"
ADDRESS = "Ashirwad Embro Park-1, Plot No. 1, 4th Floor, Saniya Hemad, Surat, Gujarat 395006, India"
MAPS = "https://www.google.com/maps/search/?api=1&query=" + urllib.parse.quote("Ashirwad Embro Park-1, Saniya Hemad, Surat, Gujarat 395006")
INSTA = "https://www.instagram.com/tradenest.naturals/"; INSTA_H = "@tradenest.naturals"
FSSAI = "20726031007380"; IEC = "5216916130"
FSSAI_VERIFY = "https://foscos.fssai.gov.in/"; IEC_VERIFY = "https://www.dgft.gov.in/CP/?opt=view-any-ice"
LICENCES = SITE + "/licences-registrations/"; QUOTE = SITE + "/contact/"
INDIAMART = os.environ.get("INDIAMART_URL", "https://www.indiamart.com/tradenest-international/")          # public IndiaMART catalogue URL, e.g. https://www.indiamart.com/<company>/
IM_PRODUCTS = {}                                          # optional: website product name -> IndiaMART product URL
if os.path.exists(os.path.join(D, "indiamart_links.json")):
    IM_PRODUCTS = json.load(open(os.path.join(D, "indiamart_links.json")))

CATS = [  # display order, website category URL, one-line description
 ("Spray Dried Fruit Powders", "spray-dried-fruit-powders", "Free-flowing, quick-dissolving fruit powders for beverages, dairy, bakery and confectionery."),
 ("Spray Dried Vegetable Powders", "spray-dried-vegetable-powders", "Fine, soluble vegetable powders for soups, sauces, seasonings and natural colour."),
 ("Dehydrated Vegetable Powders & Flakes", "dehydrated-vegetable-powders-flakes", "Tomato, potato, beetroot, spinach and chilli for soups, snacks and ready meals."),
 ("Dehydrated Onion Products", "dehydrated-onion-products", "Onion powder, flakes, minced and granules from our own dehydration line."),
 ("Spices & Masala Powders", "spices-masala-powders", "Ground Indian spices and masalas for spice brands and food manufacturers."),
 ("Dehydrated Herbs & Leaves", "dehydrated-herbs-leaves", "Culinary herbs cut or milled for seasonings, pizza and pasta toppings and sauces."),
 ("Herbal & Ayurvedic Powders", "herbal-ayurvedic-powders", "Botanical powders for herbal tea, nutraceutical, Ayurvedic and cosmetic brands."),
 ("Superfood & Green Powders", "superfood-green-powders", "Moringa, wheatgrass, barley grass and alfalfa for smoothie blends and capsules."),
 ("Seasoning & Specialty Powders", "seasoning-specialty-powders", "Cheese, soy sauce and specialty powders plus custom seasoning blends."),
]
MERGE = {"Dehydrated Onion Powder": "Dehydrated Onion Products"}
PER_PAGE = 9

e = html.escape
def f2u(p):
    """Photos go into the PDF as compressed JPEG (Chromium embeds JPEG as-is; WebP would be stored uncompressed)."""
    p = os.path.abspath(p)
    if p.endswith(".webp"):
        from PIL import Image
        j = p[:-5] + (".cert.jpg" if "/cert-" in p else ".jpg")
        if not os.path.exists(j):
            im = Image.open(p).convert("RGB"); im.thumbnail((1400, 1400) if "/cert-" in p else (560, 560))
            im.save(j, "JPEG", quality=80, optimize=True, progressive=True)
        p = j
    return "file://" + p
def qr(data):
    q = qrcode.QRCode(border=1, box_size=10); q.add_data(data); q.make(fit=True)
    b = io.BytesIO(); q.make_image(fill_color="#0B2E24", back_color="white").save(b, "PNG")
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()
def white_logo():
    from PIL import Image
    im = Image.open(LOGO).convert("RGBA"); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b_, a = px[x, y]; l = (r + g + b_) / 3
            px[x, y] = (255, 255, 255, 0) if l > 200 or a < 60 else (255, 255, 255, int(min(255, (255 - l) * 1.6)))
    p = os.path.join(B, "logo-white.png"); im.save(p); return p

# ---------------- products ----------------
prods = json.load(open(os.path.join(B, "products.json")))
by = {c[0]: [] for c in CATS}
for p in prods:
    c = MERGE.get(p["cats"][0], p["cats"][0]) if p["cats"] else "Seasoning & Specialty Powders"
    by.setdefault(c, []).append(p)
for v in by.values(): v.sort(key=lambda p: p["name"])
ordered = [(c, p) for c, _, _ in CATS for p in by.get(c, [])]
pages = [ordered[i:i + PER_PAGE] for i in range(0, len(ordered), PER_PAGE)]
first_page = {}
for i, pg in enumerate(pages):
    for c, _ in pg: first_page.setdefault(c, i)
N_FRONT = 3  # cover, about, contents
total = N_FRONT + len(pages) + 2

def btn(href, label, cls=""): return f'<a class="btn {cls}" href="{e(href)}">{label}</a>'
def foot(n):
    return (f'<footer><a href="{SITE}">tradenestnaturals.com</a><span>·</span><a href="{WA}">WhatsApp {PHONE}</a>'
            f'<span>·</span><a href="mailto:{EMAIL}">{EMAIL}</a><b>{n} / {total}</b></footer>')

def card(c, p, anchor):
    im = IM_PRODUCTS.get(p["name"]) or INDIAMART
    name = p["name"].replace("Premium ", "")
    return (f'<article class="card"{anchor}><a class="ph" href="{e(p["url"])}"><img src="{f2u(os.path.join(B, p["img"]))}" alt=""></a>'
            f'<div class="cb"><a class="nm" href="{e(p["url"])}">{e(name)}</a><span class="ct">{e(c)}</span>'
            f'<span class="sp">MOQ 5 Kg · Samples · Spec sheet</span><span class="pr">Price: on request</span>'
            f'<div class="links"><a href="{e(p["url"])}">Details ↗</a>'
            + (f'<a href="{e(im)}">IndiaMART ↗</a>' if im else "") + f'<a href="{WA}">WhatsApp</a></div></div></article>')

# ---------------- pages ----------------
mosaic = [p for c, p in ordered][::9][:9]
logo_w = LOGO   # website logo as-is, shown on a white badge on dark backgrounds
ONLINE = [(SITE, "Website", "tradenestnaturals.com", "W"), (INDIAMART, "IndiaMART", "Tradenest International", "IM"), (INSTA, "Instagram", INSTA_H, "IG")]
def online_row(cls="on-row"):
    return f'<div class="{cls}">' + "".join(f'<a href="{e(u)}"><em class="ic ic-{k.lower()}">{k}</em><span><b>{t}</b><small>{e(h)}</small></span></a>' for u, t, h, k in ONLINE) + '</div>'
cover = f'''<section class="page cover">
<div class="mosaic">{''.join(f'<a href="{e(p["url"])}"><img src="{f2u(os.path.join(B, p["img"]))}" alt=""></a>' for p in mosaic)}</div>
<div class="cv-top"><a class="logo-badge" href="{SITE}"><img class="logo" src="{f2u(logo_w)}" alt="Tradenest Naturals"></a><a class="cv-site" href="{SITE}">tradenestnaturals.com</a></div>
<div class="cv-panel"><p class="kick">Product Catalogue 2026–27</p>
<h1>Spray dried, dehydrated, spice &amp; herbal powders from India</h1>
<p class="sub">{len(prods)} bulk ingredients for food manufacturers, brands, importers and distributors. Tap any product to open its specifications.</p>
<div class="chips"><a href="{LICENCES}">FSSAI Reg. {FSSAI}</a><a href="{LICENCES}">IEC {IEC}</a><span>MOQ 5 Kg</span><span>Private label</span><span>Ships worldwide</span></div>
<div class="cv-cta">{btn(WA, "WhatsApp now", "wa")}{btn(QUOTE, "Request a quote")}{btn(SITE, "tradenestnaturals.com", "ghost")}</div></div>
</section>'''

about = f'''<section class="page about"><header class="ph-head"><img class="logo-s" src="{f2u(LOGO)}" alt=""><span>About us</span></header>
<div class="ab-grid"><div>
<h2>A B2B ingredient partner in Surat, India</h2>
<p class="lead">Tradenest Naturals is the brand of Tradenest International, a supplier and exporter of spray dried, dehydrated, spice and herbal powders, with in-house manufacturing of dehydrated vegetable products.</p>
<p>We supply food manufacturers, brands, importers and distributors with consistent bulk ingredients, from a 5 Kg trial order to full container loads, with private label and custom packing.</p>
<h3>Why buyers work with us</h3>
<ul class="ticks"><li><b>MOQ 5 Kg</b> per product, so your R&amp;D team can trial before volume</li><li><b>Samples on request</b>, sent by courier</li>
<li><b>Specification sheet</b> with every quote: mesh, moisture, shelf life</li><li><b>Private label</b> and custom packing for your brand</li>
<li><b>Export documents</b>: commercial invoice, packing list and market-specific support</li><li><b>Quote within one business day</b></li></ul>
<h3>Shipping</h3><p>Sea freight (FCL / LCL) and air or courier. FOB or CIF quotes to the USA, UK, Canada, EU, UAE &amp; GCC, Australia and New Zealand.</p>
</div><aside class="cred">
<h3>Registrations</h3>
<a class="lic" href="{LICENCES}"><span>FSSAI Registration</span><b>{FSSAI}</b><small>Food Safety and Standards Act, 2006 · valid to 29 Aug 2027</small></a>
<a class="lic" href="{LICENCES}"><span>Importer-Exporter Code (IEC)</span><b>{IEC}</b><small>DGFT, Government of India · since 17 Aug 2016</small></a>
<p class="vf">Verify: <a href="{FSSAI_VERIFY}">FoSCoS (FSSAI)</a> · <a href="{IEC_VERIFY}">DGFT IEC search</a> · <a href="{LICENCES}">certificates on our website</a></p>
<h3>Contact</h3>
<p class="ct-line"><a href="{MAPS}"><i>Address</i>{ADDRESS}</a></p>
<p class="ct-line"><a href="{TEL}"><i>Phone</i>{PHONE}</a></p>
{btn(WA, "WhatsApp now", "wa full")}
<p class="ct-line"><a href="mailto:{EMAIL}"><i>Email</i>{EMAIL}</a></p>
<h3>Find us online</h3>
{online_row()}
</aside></div>
<div class="steps"><h3>How ordering works</h3><ol>
<li><b>Send your enquiry</b><span>Product, quantity, packing and destination port, by WhatsApp, email or the website form.</span></li>
<li><b>Quote &amp; samples</b><span>Price, lead time and spec sheet within one business day; samples by courier on request.</span></li>
<li><b>Confirm the order</b><span>Agree specifications, private label artwork if needed, and FOB or CIF terms.</span></li>
<li><b>Packing &amp; dispatch</b><span>Export packing, commercial invoice and packing list; sea or air shipment.</span></li></ol>
<div class="mk"><b>Export markets</b><span>USA</span><span>UK</span><span>Canada</span><span>European Union</span><span>UAE &amp; GCC</span><span>Australia</span><span>New Zealand</span></div></div>
{foot(2)}</section>'''

rows = "".join(
    f'<li><a class="cx" href="#cat-{i}"><img src="{f2u(os.path.join(B, by[c][0]["img"]))}" alt=""><span><b>{e(c)}</b><small>{e(desc)}</small></span>'
    f'<em>{len(by[c])} products · p. {N_FRONT + 1 + first_page[c]}</em></a><a class="web" href="{SITE}/product-category/{slug}/">Website ↗</a></li>'
    for i, (c, slug, desc) in enumerate(CATS) if by.get(c))
contents = f'''<section class="page contents"><header class="ph-head"><img class="logo-s" src="{f2u(LOGO)}" alt=""><span>Product ranges</span></header>
<h2>{len(prods)} ingredients in {sum(1 for c in CATS if by.get(c[0]))} ranges</h2><p class="lead">Tap a range to jump to its products, or open it on our website.</p>
<ul class="toc">{rows}</ul>{foot(3)}</section>'''

prod_pages = []
seen = set()
for i, pg in enumerate(pages):
    cats_here = list(dict.fromkeys(c for c, _ in pg))
    cards = []
    for c, p in pg:
        a = ""
        if c not in seen:
            seen.add(c); a = f' id="cat-{[x[0] for x in CATS].index(c)}"'
        cards.append(card(c, p, a))
    prod_pages.append(f'''<section class="page prods"><header class="ph-head"><img class="logo-s" src="{f2u(LOGO)}" alt=""><span>{" · ".join(e(c) for c in cats_here)}</span></header>
<div class="grid">{"".join(cards)}</div>{foot(N_FRONT + 1 + i)}</section>''')

certs = f'''<section class="page certs"><header class="ph-head"><img class="logo-s" src="{f2u(LOGO)}" alt=""><span>Registrations &amp; certificates</span></header>
<h2>Verify us with the issuing authorities</h2><p class="lead">Personal details are blurred for privacy. Tap a certificate to see it on our website.</p>
<div class="cert-grid"><a href="{LICENCES}"><img src="{f2u(os.path.join(B, 'img/cert-fssai.webp'))}" alt=""><b>FSSAI Registration No. {FSSAI}</b><small>Valid until 29 August 2027 · verify on FoSCoS</small></a>
<a href="{LICENCES}"><img src="{f2u(os.path.join(B, 'img/cert-iec.webp'))}" alt=""><b>IEC {IEC}</b><small>DGFT, registered since 17 August 2016</small></a></div>
<p class="docs"><b>Documents with every order:</b> product specification sheet with the quote; commercial invoice and packing list with the shipment; other export documents as your market requires. Third-party lab testing can be arranged at the buyer's cost.</p>
{foot(total - 1)}</section>'''

back = f'''<section class="page back"><div class="bk-in">
<a class="logo-badge" href="{SITE}"><img class="logo" src="{f2u(logo_w)}" alt="Tradenest Naturals"></a>
<h2>Let's talk about your next order</h2><p class="sub">Send product, quantity and destination port. We reply within one business day with price, lead time and a specification sheet.</p>
<div class="bk-grid">
<a class="bk" href="{WA}"><img src="{qr(WA)}" alt=""><b>WhatsApp</b><small>{PHONE}</small></a>
<a class="bk" href="{SITE}"><img src="{qr(SITE)}" alt=""><b>Website</b><small>tradenestnaturals.com</small></a>
<a class="bk" href="{INDIAMART}"><img src="{qr(INDIAMART)}" alt=""><b>IndiaMART</b><small>Tradenest International</small></a>
<a class="bk" href="{INSTA}"><img src="{qr(INSTA)}" alt=""><b>Instagram</b><small>{INSTA_H}</small></a>
<a class="bk" href="{MAPS}"><img src="{qr(MAPS)}" alt=""><b>Find us</b><small>Google Maps</small></a></div>
<div class="bk-lines"><a href="{TEL}"><i>Call</i>{PHONE}</a>{btn(WA, "WhatsApp now", "wa")}<a href="mailto:{EMAIL}"><i>Email</i>{EMAIL}</a><a href="mailto:{EMAIL2}"><i>Email</i>{EMAIL2}</a>
<a href="{MAPS}"><i>Address</i>{ADDRESS}</a><a href="{INSTA}"><i>Instagram</i>{INSTA_H}</a><a href="{INDIAMART}"><i>IndiaMART</i>indiamart.com/tradenest-international</a></div>
<p class="fine">Tradenest Naturals is the brand of Tradenest International, Surat · FSSAI Reg. {FSSAI} · IEC {IEC} · Prices on request</p></div></section>'''

css = open(os.path.join(D, "catalog.css")).read().replace("FONTS/", f2u(FONTS) + "/")
doc = f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tradenest Naturals Product Catalogue</title><style>{css}</style></head><body>{cover}{about}{contents}{"".join(prod_pages)}{certs}{back}</body></html>'
open(os.path.join(B, "catalogue.html"), "w").write(doc)

js = r"""
const {chromium}=require('playwright');(async()=>{const [,,html,pdf,prev]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:794,height:1123},deviceScaleFactor:2});
await p.goto('file://'+html,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
if(prev){const n=await p.$$('section.page');const pick=[0,1,2,3,n.length-1];for(const i of pick){await n[i].screenshot({path:prev+'-'+i+'.png'})}}
else{await p.pdf({path:pdf,format:'A4',printBackground:true,margin:{top:0,right:0,bottom:0,left:0},preferCSSPageSize:true});}
await b.close()})();"""
open(os.path.join(B, "render.js"), "w").write(js)
args = ["node", os.path.join(B, "render.js"), os.path.join(B, "catalogue.html"), os.path.join(B, "Tradenest_Naturals_Catalogue.pdf")]
if "--preview" in sys.argv: args.append(os.path.join(B, "preview"))
subprocess.run(args, check=True, env={**os.environ, "NODE_PATH": subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip()})
print("pages:", total, "| products:", len(ordered), "| IndiaMART:", "yes" if INDIAMART else "not set")
