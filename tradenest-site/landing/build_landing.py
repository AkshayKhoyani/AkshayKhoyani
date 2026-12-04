"""Build + publish country landing pages (USA, UK, Canada, UAE, Europe, Australia, Germany, Netherlands, Nordics, Italy) on tradenestnaturals.com via WP REST."""
import json, subprocess, sys
S = "https://tradenestnaturals.com"
P = S + "/products/"
C = S + "/product-category/"
def a(href, text): return f'<a href="{href}">{text}</a>'

CATS = [
    ("spray-dried-fruit-powders", "Spray dried fruit powders", "mango, pineapple, strawberry, blueberry, lemon juice and more for beverages, dairy, bakery and smoothie mixes"),
    ("spray-dried-vegetable-powders", "Spray dried vegetable powders", "beetroot, carrot, garlic, cabbage and tomato for soups, sauces, seasonings and colour"),
    ("dehydrated-vegetable-powders-flakes", "Dehydrated vegetable powders & flakes", "onion, potato, tomato, spinach and beetroot powders and flakes for ready meals and snack seasonings"),
    ("dehydrated-herbs-leaves", "Dehydrated herbs & leaves", "basil, oregano, rosemary, thyme, parsley, mint and bay leaves for seasoning blends"),
    ("spices-masala-powders", "Spices & masala powders", "turmeric, red chilli, coriander, black pepper and chai masala"),
    ("herbal-ayurvedic-powders", "Herbal & botanical powders", "ashwagandha, moringa, tulsi, neem, shatavari, amla and other Indian botanicals"),
    ("superfood-green-powders", "Superfood & green powders", "moringa, wheatgrass, barley grass and alfalfa"),
]

MARKETS = {
 "usa": dict(
   slug="bulk-food-ingredient-powder-supplier-usa", country="USA", place="the USA", people="US",
   title="Bulk Food Ingredient Powders Supplier for USA Importers",
   seo_title="Bulk Ingredient Powders Supplier for USA Importers | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for US food manufacturers, brands and importers. B2B bulk supply, private label.",
   buyers=["Food and beverage manufacturers", "Seasoning and spice blenders", "Supplement and wellness brands", "Private label and Amazon / DTC brands", "Ethnic and Indian grocery importers", "Distributors and ingredient traders"],
   products=[("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder"),("ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer","Ashwagandha Powder"),("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india","Dehydrated Onion Powder"),("premium-spray-dried-garlic-powder-supplier-bulk-wholesale-solutions","Spray Dried Garlic Powder"),("tomato-powder-price-dehydrated-tomato-powder-supplier","Tomato Powder"),("premium-spray-dried-beetroot-powder","Spray Dried Beetroot Powder"),("premium-spray-dried-mango-alphonso-powder","Alphonso Mango Powder")],
   import_note="For shipments to the United States, the US importer of record usually handles FDA Prior Notice and their own supplier verification process. Tell us what your compliance team needs and we will confirm which documents we can provide for your order before you commit.",
   ship="We ship by sea freight to US ports and by air or courier for samples and urgent shipments. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="We answer emails and WhatsApp messages quickly and can schedule calls in US morning or evening hours."),
 "uk": dict(
   slug="bulk-food-ingredient-powder-supplier-uk", country="UK", place="the UK", people="UK",
   title="Bulk Food Ingredient Powders Supplier for UK Importers",
   seo_title="Bulk Ingredient Powders Supplier for UK Importers | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for UK food manufacturers, brands and wholesalers. B2B bulk supply, private label.",
   buyers=["Food manufacturers and co-packers", "Spice, curry and seasoning blenders", "Health food and supplement brands", "Private label and online brands", "Asian and world-food wholesalers", "Ingredient distributors"],
   products=[("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("dehydrated-red-chilli-powder-manufacturer-and-exporter","Red Chilli Powder"),("coriander-powder-hs-code-09092200-bulk-ground-coriander","Coriander Powder"),("chai-masala-powder-bulk-chai-masala-powder-supplier-india","Chai Masala Powder"),("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder"),("ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer","Ashwagandha Powder"),("onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india","Dehydrated Onion Powder"),("premium-dehydrated-kasuri-methi-supplier-india-tradenest-naturals","Kasuri Methi")],
   import_note="For shipments to the United Kingdom, the UK importer usually handles customs clearance and any port health checks. Tell us what your compliance team needs and we will confirm which documents we can provide for your order before you commit.",
   ship="We ship by sea freight to UK ports such as Felixstowe and Southampton, and by air or courier for samples and urgent shipments. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="India is only 4.5 to 5.5 hours ahead of the UK, so we can reply and take calls within your working day."),
 "canada": dict(
   slug="bulk-food-ingredient-powder-supplier-canada", country="Canada", people="Canadian",
   title="Bulk Food Ingredient Powders Supplier for Canadian Importers",
   seo_title="Bulk Ingredient Powders Supplier for Canada Importers | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for Canadian food manufacturers, brands and importers. B2B bulk supply, private label.",
   buyers=["Food and snack manufacturers", "Seasoning and spice blenders", "Natural health and wellness brands", "Private label and online brands", "South Asian grocery importers", "Distributors and ingredient traders"],
   products=[("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder"),("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer","Ashwagandha Powder"),("onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india","Dehydrated Onion Powder"),("dehydrated-potato-powder-supplier-bulk-potato-powder-80-mesh","Dehydrated Potato Powder"),("premium-spray-dried-beetroot-powder","Spray Dried Beetroot Powder"),("premium-spray-dried-strawberry-powder","Spray Dried Strawberry Powder"),("chai-masala-powder-bulk-chai-masala-powder-supplier-india","Chai Masala Powder")],
   import_note="For shipments to Canada, the Canadian importer usually holds the import licence and handles clearance with the CFIA and CBSA. Tell us what your compliance team needs and we will confirm which documents we can provide for your order before you commit.",
   ship="We ship by sea freight to Canadian ports such as Vancouver, Montreal and Halifax, and by air or courier for samples and urgent shipments. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="We answer emails and WhatsApp messages quickly and can schedule calls in Canadian morning or evening hours."),
}

MARKETS.update({
 "uae": dict(
   slug="bulk-food-ingredient-powder-supplier-uae-middle-east", country="UAE & Middle East", place="the UAE and the Middle East", people="Middle East",
   title="Bulk Food Ingredient Powders Supplier for UAE & Middle East Importers",
   seo_title="Food Ingredient Powders Supplier for UAE & Middle East | Tradenest",
   desc="Spices, dehydrated, spray dried and herbal powders from India for importers, traders and food manufacturers in the UAE, Saudi Arabia, Qatar, Oman and Kuwait.",
   buyers=["Spice and masala traders in Dubai, Sharjah and Riyadh", "Food and snack manufacturers", "Catering and HORECA suppliers", "Private label and supermarket brands", "Herbal and wellness importers", "Re-exporters supplying Africa and Central Asia"],
   products=[("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("dehydrated-red-chilli-powder-manufacturer-and-exporter","Red Chilli Powder"),("coriander-powder-hs-code-09092200-bulk-ground-coriander","Coriander Powder"),("black-pepper-powder-wholesale-price-bulk-ground-black-pepper","Black Pepper Powder"),("onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india","Dehydrated Onion Powder"),("premium-spray-dried-garlic-powder-supplier-bulk-wholesale-solutions","Spray Dried Garlic Powder"),("premium-spray-dried-mango-alphonso-powder","Alphonso Mango Powder"),("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder")],
   import_note="For shipments to the GCC, the importer usually handles product registration and customs clearance in the destination country. Tell us which documents your clearing agent needs and we will confirm what we can provide before you order.",
   ship="We ship by sea freight to Jebel Ali, Dammam, Hamad, Sohar and other Gulf ports, and by air or courier for samples. Transit from India to the Gulf is short, which keeps freight costs low.",
   timezone="India and the Gulf are only 1.5 to 2.5 hours apart, so we reply within your working day."),
 "europe": dict(
   slug="bulk-food-ingredient-powder-supplier-europe", country="Europe", place="Europe", people="European",
   title="Bulk Food Ingredient Powders Supplier for European Importers",
   seo_title="Food Ingredient Powders Supplier for Europe | Tradenest Naturals",
   desc="Dehydrated, spray dried, spice and botanical powders from India for food manufacturers and importers in Germany, the Netherlands, France, Spain, Italy and across the EU.",
   buyers=["Food and ingredient manufacturers", "Spice and seasoning blenders", "Natural food and supplement brands", "Private label and online brands", "Ethnic and world-food importers", "Ingredient distributors and traders"],
   products=[("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder"),("ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer","Ashwagandha Powder"),("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("premium-spray-dried-beetroot-powder","Spray Dried Beetroot Powder"),("tomato-powder-price-dehydrated-tomato-powder-supplier","Tomato Powder"),("onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india","Dehydrated Onion Powder"),("premium-spray-dried-strawberry-powder","Spray Dried Strawberry Powder"),("wholesale-wheat-grass-powder-premium-bulk-supply","Wheat Grass Powder")],
   import_note="For shipments into the EU, the importer is responsible for meeting EU food law, including contaminant limits and any official controls at the border. Tell us what your quality team needs and we will confirm which documents and test reports can be arranged before you order.",
   ship="We ship by sea freight to Rotterdam, Hamburg, Antwerp, Valencia, Genoa and other EU ports, and by air or courier for samples. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="India is 3.5 to 4.5 hours ahead of Central Europe, so we can reply and take calls within your working day."),
 "australia": dict(
   slug="bulk-food-ingredient-powder-supplier-australia", country="Australia & NZ", place="Australia and New Zealand", people="Australian and New Zealand",
   title="Bulk Food Ingredient Powders Supplier for Australia & New Zealand",
   seo_title="Food Ingredient Powders Supplier Australia & NZ | Tradenest",
   desc="Dehydrated, spray dried, spice and herbal powders from India for food brands, manufacturers and importers in Australia and New Zealand. B2B bulk supply only.",
   buyers=["Food and snack manufacturers", "Spice and seasoning brands", "Health food and supplement brands", "Private label and online brands", "Indian and Asian grocery importers", "Ingredient distributors"],
   products=[("premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals","Moringa Leaf Powder"),("turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder","Turmeric Powder"),("ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer","Ashwagandha Powder"),("chai-masala-powder-bulk-chai-masala-powder-supplier-india","Chai Masala Powder"),("premium-spray-dried-mango-alphonso-powder","Alphonso Mango Powder"),("premium-spray-dried-beetroot-powder","Spray Dried Beetroot Powder"),("dehydrated-potato-powder-supplier-bulk-potato-powder-80-mesh","Dehydrated Potato Powder"),("premium-spray-dried-garlic-powder-supplier-bulk-wholesale-solutions","Spray Dried Garlic Powder")],
   import_note="Australia and New Zealand have strict biosecurity and imported food rules, and some plant products need import permits or treatment. The importer usually manages these checks, so please confirm requirements for your product with the Department of Agriculture (Australia) or MPI (New Zealand), and tell us which documents you need before you order.",
   ship="We ship by sea freight to Sydney, Melbourne, Brisbane, Fremantle and Auckland, and by air or courier for samples. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="We answer emails and WhatsApp messages quickly and can schedule calls in your morning, which overlaps with our working day."),
})

MOR="premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals"; ASH="ashwagandha-powder-price-per-kg-bulk-exporter-manufacturer"
TUR="turmeric-powder-wholesale-price-80-mesh-bulk-turmeric-powder"; ONI="onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india"
GAR="premium-spray-dried-garlic-powder-supplier-bulk-wholesale-solutions"; BEE="premium-spray-dried-beetroot-powder"; TOM="tomato-powder-price-dehydrated-tomato-powder-supplier"
MAN="premium-spray-dried-mango-alphonso-powder"; WHG="wholesale-wheat-grass-powder-premium-bulk-supply"; ORE="dehydrated-oregano-leaves-supplier-for-bulk-export"
BAS="bulk-dehydrated-basil-leaves-supplier-india-tradenest-naturals"; ROS="dehydrated-rosemary-leaves-supplier-for-bulk-export"; HIB="premium-dried-hibiscus-flower-powder-bulk-wholesale-exporter-india"
BLU="premium-spray-dried-blueberry-powder"; LEM="spray-dried-lemon-juice-powder-premium-b2b-export-quality"; CHAI="chai-masala-powder-bulk-chai-masala-powder-supplier-india"
POT="dehydrated-potato-powder-supplier-bulk-potato-powder-80-mesh"; SHA="shatavari-powder-manufacturer-india-premium-bulk-supplier"; PEP="black-pepper-powder-wholesale-price-bulk-ground-black-pepper"
EU_NOTE="For shipments into the EU, the importer is responsible for meeting EU food law, including pesticide residue (MRL) and contaminant limits and any official controls at the border. Tell us what your quality team needs and we will confirm which documents and third-party test reports can be arranged before you order."
MARKETS.update({
 "germany": dict(
   slug="bulk-food-ingredient-powder-supplier-germany", country="Germany", place="Germany, Austria and Switzerland", people="German, Austrian and Swiss",
   title="Bulk Food Ingredient Powders Supplier for Germany, Austria & Switzerland",
   seo_title="Food Ingredient Powders Supplier for Germany | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for food manufacturers, brands and importers in Germany, Austria and Switzerland. B2B bulk supply only.",
   buyers=["Food and ingredient manufacturers", "Spice and seasoning blenders (Gewürzwerke)", "Supplement and Nahrungsergänzung brands", "Private label and online brands", "Health food (Reformhaus) and organic-shop suppliers", "Ingredient distributors and traders"],
   products=[(MOR,"Moringa Leaf Powder"),(ASH,"Ashwagandha Powder"),(TUR,"Turmeric Powder"),(ONI,"Dehydrated Onion Powder"),(BEE,"Spray Dried Beetroot Powder"),(WHG,"Wheat Grass Powder"),(ORE,"Dehydrated Oregano Leaves"),(TOM,"Tomato Powder")],
   import_note=EU_NOTE,
   ship="We ship by sea freight to Hamburg, Bremerhaven and Rotterdam, and by air or courier for samples and urgent shipments. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="India is 3.5 to 4.5 hours ahead of Central Europe, so we reply and take calls within your working day. You can also read this site in German."),
 "netherlands": dict(
   slug="bulk-food-ingredient-powder-supplier-netherlands", country="Netherlands", place="the Netherlands and Belgium", people="Dutch and Belgian",
   title="Bulk Food Ingredient Powders Supplier for the Netherlands & Belgium",
   seo_title="Food Ingredient Powders Supplier Netherlands & Belgium | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for importers, traders and food manufacturers in the Netherlands and Belgium. B2B bulk supply only.",
   buyers=["Ingredient importers and traders re-exporting across the EU", "Food and snack manufacturers", "Spice and seasoning blenders", "Superfood and supplement brands", "Private label and online brands", "Ethnic and world-food wholesalers"],
   products=[(MOR,"Moringa Leaf Powder"),(TUR,"Turmeric Powder"),(ONI,"Dehydrated Onion Powder"),(GAR,"Spray Dried Garlic Powder"),(BEE,"Spray Dried Beetroot Powder"),(MAN,"Alphonso Mango Powder"),(WHG,"Wheat Grass Powder"),(ASH,"Ashwagandha Powder")],
   import_note=EU_NOTE,
   ship="We ship by sea freight to Rotterdam and Antwerp, Europe's main ingredient ports, and by air or courier for samples. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="India is 3.5 to 4.5 hours ahead of the Netherlands and Belgium, so we reply and take calls within your working day."),
 "nordics": dict(
   slug="bulk-food-ingredient-powder-supplier-sweden-nordics", country="Sweden & Nordic", place="Sweden, Denmark, Norway and Finland", people="Swedish and Nordic",
   title="Bulk Food Ingredient Powders Supplier for Sweden & the Nordics",
   seo_title="Food Ingredient Powders Supplier for Sweden & Nordics | Tradenest",
   desc="Dehydrated, spray dried, spice and botanical powders from India for food brands, importers and manufacturers in Sweden, Denmark, Norway and Finland. B2B bulk only.",
   buyers=["Food and ingredient manufacturers", "Spice and seasoning brands", "Health food and supplement brands", "Smoothie, juice and functional drink brands", "Private label and online brands", "Ingredient distributors"],
   products=[(MOR,"Moringa Leaf Powder"),(ASH,"Ashwagandha Powder"),(TUR,"Turmeric Powder"),(BLU,"Spray Dried Blueberry Powder"),(BEE,"Spray Dried Beetroot Powder"),(WHG,"Wheat Grass Powder"),(CHAI,"Chai Masala Powder"),(ONI,"Dehydrated Onion Powder")],
   import_note=EU_NOTE+" Norway follows EEA food rules, so the same documents usually apply.",
   ship="We ship by sea freight to Gothenburg, Aarhus, Oslo and Helsinki (usually via Rotterdam or Hamburg), and by air or courier for samples and urgent shipments.",
   timezone="India is 3.5 to 4.5 hours ahead of Scandinavia, so we reply and take calls within your working day. You can also read this site in Swedish."),
 "italy": dict(
   slug="bulk-food-ingredient-powder-supplier-italy", country="Italy", place="Italy", people="Italian",
   title="Bulk Food Ingredient Powders Supplier for Italian Importers",
   seo_title="Food Ingredient Powders Supplier for Italy | Tradenest Naturals",
   desc="Dehydrated, spray dried, spice and botanical powders from India for food manufacturers, erboristerie suppliers and importers in Italy. B2B bulk supply only.",
   buyers=["Food and ingredient manufacturers", "Spice and seasoning blenders", "Herbal (erboristeria) and supplement companies", "Bakery, gelato and confectionery producers", "Private label and online brands", "Ingredient distributors"],
   products=[(MOR,"Moringa Leaf Powder"),(ASH,"Ashwagandha Powder"),(TUR,"Turmeric Powder"),(HIB,"Hibiscus Flower Powder"),(MAN,"Alphonso Mango Powder"),(LEM,"Lemon Juice Powder"),(BAS,"Dehydrated Basil Leaves"),(ONI,"Dehydrated Onion Powder")],
   import_note=EU_NOTE,
   ship="We ship by sea freight to Genoa, La Spezia, Naples and Trieste, and by air or courier for samples and urgent shipments. Incoterms such as FOB or CIF can be quoted on request.",
   timezone="India is 3.5 to 4.5 hours ahead of Italy, so we reply and take calls within your working day. You can also read this site in Italian."),
})

def page(m):
    c = m["country"]; pl = m.get("place", c)
    cats = "".join(f"<li><strong>{a(C+s+'/', n)}</strong>: {w}.</li>" for s, n, w in CATS)
    prods = "".join(f"<li>{a(P+s+'/', n)}</li>" for s, n in m["products"])
    buyers = "".join(f"<li>{b}</li>" for b in m["buyers"])
    faq = [
      (f"What is your minimum order quantity for {pl}?", "We supply businesses only. The minimum order depends on the product and is confirmed with your quote."),
      ("Can I get samples before ordering?", "Yes. Samples are available on request and are usually sent by courier."),
      ("Do you offer private label packing?", "Yes. We supply bulk bags and can pack in smaller private label pouches and jars for your brand."),
      ("Which licences do you hold?", "Tradenest Naturals is an FSSAI registered food business (Reg. No. 20726031007380) and holds an Import Export Code (IEC 5216916130) from the Government of India. Copies are on our <a href=\"https://tradenestnaturals.com/licences-registrations/\">Licences &amp; Registrations</a> page. We also provide export documentation support."),
      ("How do I get a price?", "Send the product, quantity, mesh or grade, packing and destination port to export@tradenestnaturals.com or WhatsApp +91 92651 28276. We reply with a quote, usually within one business day."),
    ]
    faqh = "".join(f"<h3>{q}</h3><p>{ans}</p>" for q, ans in faq)
    return f"""<p><strong>Tradenest Naturals</strong> is a supplier and exporter of dehydrated, spray dried, spice and botanical powders based in Surat, India, with in-house manufacturing of dehydrated vegetable products. We supply {m['people']} food manufacturers, brands, importers and distributors with consistent bulk ingredients, up to full container loads. We do not take retail or household orders.</p>
<p><strong>Request a quote:</strong> {a('mailto:export@tradenestnaturals.com','export@tradenestnaturals.com')} | WhatsApp {a('https://wa.me/919265128276','+91 92651 28276')}</p>

<h2>Why {c} buyers source from Tradenest Naturals</h2>
<ul>
<li><strong>B2B bulk supply only</strong>: for importers, distributors, food manufacturers and brands.</li>
<li><strong>80+ ingredients from one supplier</strong>: consolidate fruit, vegetable, spice and herbal powders in one shipment.</li>
<li><strong>Dehydrated and spray dried options</strong>: choose the process, mesh size and grade that suits your application.</li>
<li><strong>Private label and custom packing</strong>: bulk bags or retail-ready pouches and jars.</li>
<li><strong>FSSAI and IEC registered</strong>, with export documentation support for every shipment.</li>
<li><strong>Responsive export desk</strong>: {m['timezone']}</li>
</ul>

<h2>Ingredient ranges we supply to {pl}</h2>
<ul>{cats}</ul>
<p>See the full {a(S+'/products/','product catalog')} for specifications such as mesh size, moisture and shelf life.</p>

<h2>Popular products with {c} buyers</h2>
<ul>{prods}</ul>

<h2>Who we work with in {pl}</h2>
<ul>{buyers}</ul>

<h2>Shipping and documents</h2>
<p>{m['ship']}</p>
<p>Every order ships with a commercial invoice, packing list and product specification sheet, and we support other export documents as your shipment requires. {m['import_note']}</p>

<h2>How ordering works</h2>
<ol>
<li><strong>Send your requirement</strong>: product, quantity, grade or mesh, packing and destination.</li>
<li><strong>Get a quote and samples</strong>: we confirm price, lead time and specifications.</li>
<li><strong>Confirm the order</strong>: we prepare, pack and label to your requirement.</li>
<li><strong>Dispatch</strong>: we arrange shipment and share documents and tracking.</li>
</ol>

<h2>Frequently asked questions</h2>
{faqh}

<h2>Get a quote for {pl}</h2>
<p>Email {a('mailto:export@tradenestnaturals.com','export@tradenestnaturals.com')}, message us on WhatsApp at {a('https://wa.me/919265128276','+91 92651 28276')}, or use our {a(S+'/contact/','contact page')}. Tradenest Naturals, Ashirwad Embro Park-1, Plot No. 1, 4th Floor, Saniya Hemad, Surat, Gujarat 395006, India.</p>
"""

def curl(method, url, data):
    r = subprocess.run(["curl", "-s", "-X", method, url, "-H", "Content-Type: application/json", "-d", json.dumps(data)], capture_output=True, text=True)
    return json.loads(r.stdout)

if __name__ == "__main__":
    for key in sys.argv[1:]:
        m = MARKETS[key]
        ex = json.loads(subprocess.run(["curl", "-s", f"{S}/wp-json/wp/v2/pages?slug={m['slug']}&status=any&_fields=id"], capture_output=True, text=True).stdout)
        body = {"title": m["title"], "slug": m["slug"], "content": page(m), "status": "publish", "excerpt": m["desc"]}
        res = curl("POST", f"{S}/wp-json/wp/v2/pages" + (f"/{ex[0]['id']}" if ex else ""), body)
        print(key, res.get("id"), res.get("link"), res.get("message", ""))
        r2 = curl("POST", f"{S}/wp-json/wp-abilities/v1/abilities/yoast-seo/update-post-seo-data/run", {"input": {"post_id": res["id"], "seo_title": m["seo_title"], "meta_description": m["desc"]}})
        print("  seo", r2.get("post_id"), r2.get("message", ""))
