"""Premium ad landing pages for each export market (replaces the text-only country pages, same URLs).

Uses only photos already on the website (product pouch shots and close-ups), the theme's own AJAX quote
form ([data-inquiry-form] -> tradenest_inquiry), and CSS from landing/premium_lp.css which is merged into
the bridge config page. No JavaScript in the page itself.

Usage: python3 build_premium_lp.py usa uk ...   (or "all");  --dry writes HTML to /tmp-like out dir only.
"""
import html, json, os, subprocess, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_landing import MARKETS, CATS, MOR, ASH, TUR, ONI, GAR, BEE, TOM, MAN, WHG, ORE  # noqa: F401

D = os.path.dirname(os.path.abspath(__file__))
S = "https://tradenestnaturals.com"
WA = "919265128276"
MEDIA = json.load(open(os.path.join(D, "media_map.json")))["products"]
e = html.escape

# Representative product per range (photo used on the range card).
CAT_REP = {
    "spray-dried-fruit-powders": MAN, "spray-dried-vegetable-powders": BEE,
    "dehydrated-vegetable-powders-flakes": ONI, "dehydrated-herbs-leaves": ORE,
    "spices-masala-powders": TUR, "herbal-ayurvedic-powders": ASH, "superfood-green-powders": WHG,
}
COUNTRY_OPT = {
    "usa": "United States", "uk": "United Kingdom", "canada": "Canada", "uae": "United Arab Emirates",
    "europe": "Other", "australia": "Australia", "germany": "Other", "netherlands": "Netherlands",
    "nordics": "Other", "italy": "Other",
}
COUNTRIES = ["United States", "Canada", "United Kingdom", "Germany", "Netherlands", "Belgium", "France", "Italy", "Spain",
             "Sweden", "Denmark", "Norway", "Finland", "Austria", "Switzerland", "Ireland", "United Arab Emirates",
             "Saudi Arabia", "Qatar", "Oman", "Kuwait", "Australia", "New Zealand", "Singapore", "Other"]
OPT_FOR = {"germany": "Germany", "nordics": "Sweden", "italy": "Italy", "europe": "Germany"}


def img(slug, kind="tn-featured", size="medium_large"):
    m = MEDIA.get(slug, {}).get("imgs", {}).get(kind) or MEDIA.get(slug, {}).get("imgs", {}).get("tn-featured")
    if not m:
        return ""
    return m["sizes"].get(size) or m["url"]


def title_of(slug):
    return html.unescape(MEDIA[slug]["title"])


def wa_link(text):
    return f"https://wa.me/{WA}?text=" + urllib.parse.quote(text)


def check(t):
    return f'<li class="tnlp-tick">{t}</li>'


def page(key):
    m = MARKETS[key]
    c = m["country"]; pl = m.get("place", c)
    prods = m["products"]
    wa = wa_link(f"Hello Tradenest, I am a buyer in {c}. Please share prices for: ")
    h1 = m["title"].replace("Bulk Food Ingredient Powders Supplier for ", "Bulk ingredient powders from India, for ")
    h1 = e(h1)

    hero_imgs = [img(prods[0][0], "tn-featured", "full"), img(prods[1][0]), img(prods[2][0])]
    collage = (f'<figure class="tnlp-c1"><img src="{hero_imgs[0]}" alt="{e(prods[0][1])} bulk supplier India" width="1024" height="1024" fetchpriority="high"></figure>'
               f'<figure class="tnlp-c2"><img src="{hero_imgs[1]}" alt="{e(prods[1][1])} bulk supply" width="768" height="768"></figure>'
               f'<figure class="tnlp-c3"><img src="{hero_imgs[2]}" alt="{e(prods[2][1])} bulk supply" width="768" height="768"></figure>'
               '<div class="tnlp-badge"><strong>B2B only</strong><span>Bulk supply for businesses</span></div>')

    ranges = "".join(
        f'<a class="tnlp-range" href="{S}/product-category/{s}/"><span class="tnlp-range-img"><img src="{img(CAT_REP[s], "tn-gallery-1")}" alt="{e(n)}" loading="lazy" width="768" height="768"></span>'
        f'<span class="tnlp-range-body"><strong>{e(n)}</strong><span>{e(w[0].upper() + w[1:])}.</span><em>Explore range &rarr;</em></span></a>'
        for s, n, w in CATS) + (
        f'<a class="tnlp-range tnlp-range-all" href="#tnlp-quote"><span class="tnlp-range-img"><img src="{img(MOR, "tn-gallery-2")}" alt="Bulk and private label packing" loading="lazy" width="768" height="768"></span>'
        '<span class="tnlp-range-body"><strong>Bulk &amp; private label</strong><span>Bulk bags, or your own brand in pouches and jars. Custom mesh and blends on request.</span><em>Ask for packing options &rarr;</em></span></a>')

    cards = "".join(
        f'<a class="tnlp-prod" href="{S}/products/{s}/"><span class="tnlp-prod-img"><img src="{img(s)}" alt="{e(n)} bulk supplier India" loading="lazy" width="768" height="768"></span>'
        f'<span class="tnlp-prod-name">{e(n)}</span><span class="tnlp-prod-meta">Bulk B2B &middot; Specs &amp; spec sheet &rarr;</span></a>'
        for s, n in prods)

    why = "".join(check(x) for x in [
        "<strong>B2B bulk supply only</strong> &mdash; we work with importers, distributors, food manufacturers and brands, not retail or household buyers.",
        "<strong>80+ ingredients, one supplier</strong> &mdash; consolidate fruit, vegetable, spice and botanical powders in one shipment.",
        "<strong>Dehydrated or spray dried</strong> &mdash; choose the process, mesh size and grade for your application.",
        "<strong>Private label &amp; custom packing</strong> &mdash; bulk bags, or retail-ready pouches and jars for your brand.",
        "<strong>FSSAI registered &amp; IEC registered</strong> &mdash; export documentation support on every shipment.",
        f"<strong>Responsive export desk</strong> &mdash; {e(m['timezone'])}",
    ])
    buyers = "".join(f"<li>{e(b)}</li>" for b in m["buyers"])

    steps = "".join(
        f'<li><span class="tnlp-step-n">{i}</span><strong>{t}</strong><span>{d}</span></li>' for i, (t, d) in enumerate([
            ("Send your requirement", "Product, quantity, mesh or grade, packing and destination port."),
            ("Quote &amp; samples", "We confirm price, lead time and specifications, and courier samples on request."),
            ("Confirm the order", "We prepare, pack and label to your requirement."),
            ("Dispatch &amp; documents", "We arrange shipment and share documents and tracking."),
        ], 1))

    faq = [
        (f"What is your minimum order quantity for {pl}?", "We supply businesses only: importers, distributors, food manufacturers and brands. We do not take retail or household orders. The minimum order depends on the product and packing, and is confirmed with your quote, up to full container loads."),
        ("Can I get samples before ordering?", "Yes, for business buyers evaluating a bulk order. Tell us your company, product and expected volume, and tick &ldquo;Sample request&rdquo; in the form below."),
        ("Do you offer private label packing?", "Yes. We supply bulk bags and can pack in smaller private label pouches and jars for your brand."),
        ("Which licences do you hold?", f'Tradenest Naturals is an FSSAI registered food business (Reg. No. 20726031007380) and holds an Import Export Code (IEC 5216916130) from the Government of India. Copies are on our <a href="{S}/licences-registrations/">Licences &amp; Registrations</a> page.'),
        ("Which documents ship with an order?", f"Every order ships with a commercial invoice, packing list and product specification sheet, and we support other export documents as your shipment requires. {e(m['import_note'])}"),
        ("How quickly will I get a price?", "Send the product, quantity, mesh or grade, packing and destination port. We usually reply with a quote within one business day."),
    ]
    faqh = "".join(f'<details class="tnlp-faq"{" open" if i == 0 else ""}><summary>{q}</summary><p>{a}</p></details>' for i, (q, a) in enumerate(faq))

    sel = OPT_FOR.get(key, COUNTRY_OPT.get(key, "Other"))
    opts = "".join(f'<option value="{e(x)}"{" selected" if x == sel else ""}>{e(x)}</option>' for x in COUNTRIES)
    prod_opts = "".join(f'<option value="{e(n)}">{e(n)}</option>' for _, n in prods) + '<option value="Other / multiple products">Other / multiple products</option>'
    src = f"{S}/{m['slug']}/"

    form = f"""<div class="tnlp-formcard">
<div data-inquiry-success class="tnlp-success hidden"><span class="tnlp-success-ico">&#10003;</span><h3>Thank you &mdash; enquiry received</h3><p data-inquiry-success-text>Our export desk will reply with a quote, usually within one business day.</p><a class="tnlp-btn tnlp-btn-wa" href="{wa}" target="_blank" rel="noopener">Follow up on WhatsApp</a></div>
<form data-inquiry-form class="tnlp-form" novalidate>
<div class="tnlp-row"><label>Your name *<input type="text" name="name" required autocomplete="name" placeholder="Full name"></label><label>Company *<input type="text" name="company" required autocomplete="organization" placeholder="Company name"></label></div>
<div class="tnlp-row"><label>Work email *<input type="email" name="email" required autocomplete="email" placeholder="you@company.com"></label><label>Country *<select name="country">{opts}</select></label></div>
<div class="tnlp-row"><label>Product of interest<select name="product_interest">{prod_opts}</select></label><label>Quantity<input type="text" name="estimated_quantity" placeholder="e.g. 500 Kg, 1 MT, 20ft FCL"></label></div>
<div class="tnlp-row"><label>WhatsApp / phone<input type="tel" name="whatsapp" autocomplete="tel" placeholder="+1 555 000 0000"></label><label>Enquiry type<select name="inquiry_type"><option value="Bulk Order">Bulk order / price</option><option value="Sample Request">Sample request</option><option value="Private Label">Private label packing</option><option value="Custom Specification">Custom mesh / specification</option></select></label></div>
<label>Requirement *<textarea name="message" rows="3" required placeholder="Mesh/grade, packing, destination port, target date&hellip;"></textarea></label>
<input type="text" name="tn_website" value="" tabindex="-1" autocomplete="off" class="tnlp-hp" aria-hidden="true">
<input type="hidden" name="source_url" value="{src}">
<button type="submit" class="tnlp-btn tnlp-btn-gold tnlp-submit"><span data-submit-label>Get my quote</span></button>
<p class="tnlp-fine">We reply within one business day. We use your details only to answer this enquiry &mdash; see our <a href="{S}/privacy-policy/">Privacy Policy</a>.</p>
</form></div>"""

    return f"""<div class="tnlp">
<section class="tnlp-hero"><div class="tnlp-wrap tnlp-hero-grid"><div class="tnlp-hero-copy">
<p class="tnlp-eyebrow">Supplier &amp; exporter &middot; Surat, India &middot; Shipping to {e(pl)}</p>
<h1>{h1}</h1>
<p class="tnlp-lead">Dehydrated, spray dried, spice and botanical powders for {e(m['people'])} food manufacturers, brands and importers &mdash; bulk B2B supply up to full container loads, with in-house manufacturing of dehydrated vegetable products.</p>
<ul class="tnlp-chips"><li>FSSAI Registered</li><li>IEC Registered</li><li>B2B bulk only</li><li>Private label</li><li>Samples on request</li></ul>
<div class="tnlp-ctas"><a class="tnlp-btn tnlp-btn-gold" href="#tnlp-quote">Get a quote</a><a class="tnlp-btn tnlp-btn-wa" href="{wa}" target="_blank" rel="noopener">WhatsApp +91 92651 28276</a></div>
<p class="tnlp-micro">Reply within one business day &middot; <a href="mailto:export@tradenestnaturals.com">export@tradenestnaturals.com</a></p>
</div><div class="tnlp-collage">{collage}</div></div></section>
<section class="tnlp-stats"><div class="tnlp-wrap"><div><strong>80+</strong><span>ingredients in one catalogue</span></div><div><strong>B2B</strong><span>bulk supply only, no retail</span></div><div><strong>7</strong><span>ingredient ranges</span></div><div><strong>Sea &amp; air</strong><span>FCL / LCL, courier samples</span></div></div></section>
<section class="tnlp-sec"><div class="tnlp-wrap"><p class="tnlp-kicker">Ingredient ranges</p><h2>Everything your formulation needs, from one Indian supplier</h2><div class="tnlp-ranges">{ranges}</div></div></section>
<section class="tnlp-sec tnlp-alt"><div class="tnlp-wrap"><p class="tnlp-kicker">Popular with {e(m['people'])} buyers</p><h2>Best-selling powders for {e(pl)}</h2><div class="tnlp-prods">{cards}</div><p class="tnlp-center"><a class="tnlp-btn tnlp-btn-line" href="{S}/products/">View the full catalogue</a></p></div></section>
<section class="tnlp-sec"><div class="tnlp-wrap tnlp-two"><div><p class="tnlp-kicker">Why Tradenest Naturals</p><h2>Why {e(c)} buyers source from us</h2><ul class="tnlp-ticks">{why}</ul></div><div class="tnlp-panel"><h3>Who we work with in {e(pl)}</h3><ul class="tnlp-dots">{buyers}</ul><h3>Shipping</h3><p>{e(m['ship'])}</p><a class="tnlp-btn tnlp-btn-gold" href="#tnlp-quote">Request prices &amp; samples</a></div></div></section>
<section class="tnlp-sec tnlp-dark"><div class="tnlp-wrap"><p class="tnlp-kicker">How ordering works</p><h2>From enquiry to dispatch in four steps</h2><ol class="tnlp-steps">{steps}</ol></div></section>
<section class="tnlp-sec"><div class="tnlp-wrap tnlp-narrow"><p class="tnlp-kicker">FAQ</p><h2>Questions buyers in {e(pl)} ask us</h2>{faqh}</div></section>
<section class="tnlp-sec tnlp-quote" id="tnlp-quote"><div class="tnlp-wrap tnlp-two"><div class="tnlp-quote-copy"><p class="tnlp-kicker">Get a quote</p><h2>Tell us what you need &mdash; we reply within one business day</h2><ul class="tnlp-ticks"><li class="tnlp-tick">Price per Kg for your quantity and Incoterm (FOB / CIF)</li><li class="tnlp-tick">Specification sheet: mesh, moisture, shelf life, packing</li><li class="tnlp-tick">Sample dispatch by courier on request</li></ul><div class="tnlp-contact"><a href="{wa}" target="_blank" rel="noopener">WhatsApp +91 92651 28276</a><a href="mailto:export@tradenestnaturals.com">export@tradenestnaturals.com</a></div><p class="tnlp-addr">Tradenest Naturals (Tradenest International), Ashirwad Embro Park-1, Plot No. 1, 4th Floor, Saniya Hemad, Surat, Gujarat 395006, India &middot; FSSAI Reg. No. 20726031007380 &middot; IEC 5216916130</p></div>{form}</div></section>
<div class="tnlp-sticky"><a class="tnlp-btn tnlp-btn-gold" href="#tnlp-quote">Get a quote</a><a class="tnlp-btn tnlp-btn-wa" href="{wa}" target="_blank" rel="noopener">WhatsApp</a></div>
</div>""".replace("\n", "")


def curl(method, url, data):
    r = subprocess.run(["curl", "-s", "-X", method, url, "-H", "Content-Type: application/json", "--data-binary", "@-"],
                       input=json.dumps(data), capture_output=True, text=True)
    return json.loads(r.stdout)


if __name__ == "__main__":
    keys = list(MARKETS) if "all" in sys.argv else [k for k in sys.argv[1:] if not k.startswith("--")]
    dry = "--dry" in sys.argv
    for key in keys:
        m = MARKETS[key]; body = page(key)
        if dry:
            open(os.path.join(D, f"_preview_{key}.html"), "w").write(body); print("wrote", key); continue
        ex = json.loads(subprocess.run(["curl", "-s", f"{S}/wp-json/wp/v2/pages?slug={m['slug']}&status=any&_fields=id"], capture_output=True, text=True).stdout)
        res = curl("POST", f"{S}/wp-json/wp/v2/pages" + (f"/{ex[0]['id']}" if ex else ""),
                   {"title": m["title"], "slug": m["slug"], "content": body, "status": "publish", "excerpt": m["desc"]})
        print(key, res.get("id"), res.get("link"), res.get("message", ""))
