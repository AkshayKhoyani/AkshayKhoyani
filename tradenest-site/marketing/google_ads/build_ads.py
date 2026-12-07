"""Build a Google Ads Editor import (CSV) + review workbook for Tradenest Naturals B2B search campaigns.
All campaigns are created PAUSED. Output: Tradenest_GoogleAds_Editor_Import.csv and Tradenest_GoogleAds_Plan.xlsx"""
import csv, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

D = os.path.dirname(os.path.abspath(__file__))
S = "https://tradenestnaturals.com"
P = S + "/products/"
C = S + "/product-category/"
LP = S + "/bulk-food-ingredient-powder-supplier-"
UTM = "?utm_source=google&utm_medium=cpc&utm_campaign={c}"

# ---------- product ad groups (English) ----------
# name, final url, [keyword roots], headline pool (product-specific), path2
G = [
 ("Moringa Powder", P + "premium-moringa-leaf-powder-manufacturers-exporters-tradenest-naturals/",
  ["moringa powder supplier", "bulk moringa powder", "moringa leaf powder wholesale", "moringa powder exporter india",
   "moringa powder bulk supplier", "moringa powder private label", "moringa leaf powder supplier", "wholesale moringa powder",
   "moringa powder price per kg", "moringa powder importer"],
  ["Bulk Moringa Leaf Powder", "Moringa Powder from India", "Moringa Powder Wholesale"], "moringa"),
 ("Ashwagandha & Herbal Powders", C + "herbal-ayurvedic-powders/",
  ["ashwagandha powder bulk", "ashwagandha root powder supplier", "ashwagandha powder wholesale", "ashwagandha powder exporter",
   "bulk herbal powders", "ayurvedic herbs wholesale supplier", "shatavari powder bulk", "tulsi powder bulk", "neem powder bulk supplier",
   "amla powder bulk", "botanical powder supplier india", "herbal powder exporter india"],
  ["Bulk Ashwagandha Powder", "Herbal Powders from India", "25+ Indian Botanicals"], "herbal-powders"),
 ("Turmeric & Spices", C + "spices-masala-powders/",
  ["turmeric powder bulk supplier", "wholesale turmeric powder", "turmeric powder exporter india", "bulk spices supplier india",
   "spice powder wholesale supplier", "red chilli powder bulk", "coriander powder bulk", "black pepper powder bulk",
   "chai masala powder bulk", "indian spices importer", "ground spices wholesale"],
  ["Bulk Turmeric Powder", "Indian Spices Wholesale", "Spices Direct from India"], "spices"),
 ("Onion & Garlic Powder", P + "onion-powder-price-per-kg-premium-dehydrated-onion-powder-manufacturer-india/",
  ["dehydrated onion powder supplier", "bulk onion powder", "onion powder wholesale", "dehydrated onion flakes bulk",
   "onion powder manufacturer india", "minced onion bulk", "garlic powder bulk supplier", "spray dried garlic powder",
   "garlic powder wholesale", "dehydrated onion exporter"],
  ["Dehydrated Onion Powder", "Onion Flakes & Minced", "Onion & Garlic Powder"], "onion-garlic"),
 ("Fruit Powders", C + "spray-dried-fruit-powders/",
  ["spray dried fruit powder supplier", "mango powder bulk", "fruit powder wholesale", "strawberry powder bulk",
   "pineapple powder bulk", "lemon juice powder bulk", "blueberry powder bulk", "fruit powder for beverages",
   "spray dried mango powder", "fruit powder exporter india"],
  ["Spray Dried Fruit Powders", "Alphonso Mango Powder", "Fruit Powders for Drinks"], "fruit-powders"),
 ("Vegetable Powders", C + "spray-dried-vegetable-powders/",
  ["beetroot powder bulk", "spray dried beetroot powder", "tomato powder bulk supplier", "carrot powder bulk",
   "vegetable powder supplier", "dehydrated vegetable powder wholesale", "potato powder bulk", "spinach powder bulk",
   "vegetable powder exporter india", "dehydrated tomato flakes"],
  ["Bulk Vegetable Powders", "Beetroot & Tomato Powder", "Dehydrated Vegetables"], "vegetable-powders"),
 ("Dehydrated Herbs", C + "dehydrated-herbs-leaves/",
  ["dried oregano bulk", "dehydrated basil leaves bulk", "dried rosemary wholesale", "dried thyme bulk",
   "dried herbs wholesale supplier", "dehydrated herbs supplier", "dried parsley flakes bulk", "bay leaves wholesale",
   "kasuri methi bulk", "culinary herbs bulk supplier"],
  ["Bulk Dried Herbs", "Oregano, Basil, Thyme", "Dried Herbs from India"], "dried-herbs"),
 ("Superfood Greens", C + "superfood-green-powders/",
  ["wheatgrass powder bulk", "barley grass powder bulk", "alfalfa powder bulk", "green superfood powder wholesale",
   "superfood powder supplier", "wheat grass powder supplier", "greens powder ingredient supplier", "superfood ingredients wholesale"],
  ["Bulk Superfood Powders", "Wheatgrass & Barley Grass", "Green Powders Wholesale"], "superfoods"),
 ("Private Label & Seasoning", C + "seasoning-specialty-powders/",
  ["private label spices", "private label superfood powder", "custom seasoning blend supplier", "seasoning blends wholesale",
   "private label herbal powder", "white label spice supplier", "contract packing spices", "cheese powder bulk",
   "snack seasoning supplier", "private label moringa"],
  ["Private Label Packing", "Custom Seasoning Blends", "Your Brand, Our Powders"], "private-label"),
 ("Generic Supplier", None,
  ["food ingredient supplier india", "bulk food powder supplier", "dehydrated powder supplier", "spray dried powder supplier",
   "food powder exporter india", "bulk ingredients from india", "indian food ingredient exporter", "natural food ingredients wholesale",
   "food ingredients importer india", "food powder wholesale supplier"],
  ["Food Powders from India", "80+ Bulk Ingredients", "Ingredient Supplier India"], "ingredients"),
]

COMMON_H = ["Tradenest Naturals", "MOQ Just 5 Kg", "Free Samples on Request", "Private Label Available",
            "FSSAI & IEC Registered", "Quote in 1 Business Day", "Ships Worldwide from India",
            "Spec Sheet with Every Quote", "Export Docs Support", "WhatsApp Our Export Desk"]
COMMON_H8 = [h for h in COMMON_H if h not in ("Export Docs Support", "WhatsApp Our Export Desk")]
DESC = ["Bulk powders from India. MOQ 5 Kg, free samples and spec sheet with every quote.",
        "FSSAI and IEC registered exporter. Private label packing and worldwide shipping.",
        "Choose mesh, grade and packing. Sea, air and courier shipping. Ask for FOB or CIF price.",
        "80+ fruit, vegetable, spice and herbal powders from one supplier. Request a quote today."]

# ---------- campaigns ----------
# key, name, budget INR/day, locations, languages, max cpc INR, landing generic url
CAMPS = [
 ("usa", "TN | Search | USA", 400, ["United States"], "en", 90, LP + "usa/"),
 ("uk", "TN | Search | UK", 200, ["United Kingdom"], "en", 80, LP + "uk/"),
 ("eu", "TN | Search | Europe EN", 250, ["Germany", "Netherlands", "Belgium", "Italy", "Sweden", "Denmark", "Norway", "Finland", "France", "Spain", "Austria", "Switzerland", "Ireland", "Poland"], "en;de;nl;it;sv;da;no;fi;fr;es;pl", 70, LP + "europe/"),
 ("ca", "TN | Search | Canada", 150, ["Canada"], "en;fr", 70, LP + "canada/"),
 ("au", "TN | Search | Australia NZ", 100, ["Australia", "New Zealand"], "en", 70, LP + "australia/"),
 ("gcc", "TN | Search | UAE GCC", 100, ["United Arab Emirates", "Saudi Arabia", "Qatar", "Oman", "Kuwait", "Bahrain"], "en;ar", 40, LP + "uae-middle-east/"),
]
# EU sub-country generic ad groups route to the matching landing page
EU_GENERIC = [("Germany", LP + "germany/", "germany"), ("Netherlands", LP + "netherlands/", "netherlands"),
              ("Italy", LP + "italy/", "italy"), ("Sweden Nordics", LP + "sweden-nordics/", "sweden")]

# ---------- native-language campaigns ----------
NATIVE = [
 ("TN | Search | Italy IT", 80, ["Italy"], "it", 60, S + "/it/", "Fornitori Ingrosso", [
   ("Spezie e Erbe", ["fornitore spezie ingrosso", "spezie all'ingrosso", "curcuma in polvere ingrosso", "erbe essiccate ingrosso",
                      "origano essiccato ingrosso", "fornitore spezie india", "importatore spezie"]),
   ("Polveri Botaniche", ["moringa in polvere ingrosso", "ashwagandha polvere ingrosso", "polveri vegetali ingrosso", "fornitore materie prime erboristeria",
                          "polvere di frutta ingrosso", "polvere di barbabietola", "materie prime integratori botanici"])],
  ["Tradenest Naturals", "Ordine Minimo 5 Kg", "Campioni su Richiesta", "Private Label", "Spezie e Erbe dall'India",
   "Polveri Disidratate", "Polveri Atomizzate", "Registrati FSSAI e IEC", "Preventivo in 1 Giorno", "Spedizioni in Italia",
   "Oltre 80 Ingredienti", "Scheda Tecnica Inclusa"],
  ["Polveri disidratate, spezie ed erbe dall'India. Ordine minimo 5 Kg e campioni gratuiti.",
   "Esportatore registrato FSSAI e IEC. Private label, spedizioni via mare o aerea.",
   "Scegliete granulometria, grado e confezione. Scheda tecnica con ogni preventivo.",
   "Oltre 80 polveri di frutta, verdura, spezie ed erbe. Chiedete un preventivo."]),
 ("TN | Search | Germany DE", 80, ["Germany", "Austria", "Switzerland"], "de", 70, S + "/de/", "Grosshandel", [
   ("Gewürze und Kräuter", ["gewürze großhandel", "gewürzpulver großhandel", "kurkuma pulver großhandel", "getrocknete kräuter großhandel",
                            "oregano getrocknet großhandel", "gewürze lieferant indien", "gewürze import indien"]),
   ("Pflanzenpulver", ["moringa pulver großhandel", "ashwagandha pulver großhandel", "gemüsepulver großhandel", "fruchtpulver großhandel",
                       "rote bete pulver großhandel", "zwiebelpulver großhandel", "superfood pulver großhandel"])],
  ["Tradenest Naturals", "Mindestmenge nur 5 Kg", "Muster auf Anfrage", "Private Label möglich", "Gewürze aus Indien",
   "Getrocknete Pulver", "Sprühgetrocknete Pulver", "FSSAI & IEC registriert", "Angebot in 1 Werktag", "Versand nach Deutschland",
   "Über 80 Zutaten", "Spezifikation inklusive"],
  ["Getrocknete Pulver, Gewürze und Kräuter aus Indien. Ab 5 Kg, Muster auf Anfrage.",
   "FSSAI- und IEC-registriert. Private Label, Versand per See- oder Luftfracht.",
   "Mesh, Qualität und Verpackung nach Wunsch. Produktspezifikation mit jedem Angebot.",
   "Über 80 Frucht-, Gemüse-, Gewürz- und Kräuterpulver. Jetzt Angebot anfragen."]),
]

NEG = ["recipe", "recipes", "benefits", "side effects", "how to", "how to make", "near me", "amazon", "walmart", "costco",
       "capsules", "tablets", "dosage", "uses", "meaning", "in hindi", "jobs", "job", "salary", "careers", "free download",
       "wikipedia", "homemade", "diy", "at home", "plant", "tree", "seeds for planting", "grow", "nutrition facts", "calories",
       "for hair", "for skin", "for face", "weight loss", "review", "reviews", "reddit", "tesco", "1 kg pack", "100g", "200g",
       "sainsbury", "woolworths", "1kg", "1 kg", "2kg", "2 kg", "500g", "500 gm", "250g", "small pack", "household", "home use", "buy online", "flipkart", "ebay", "etsy", "iherb", "holland and barrett", "asda", "morrisons", "waitrose", "kroger", "whole foods", "trader joe", "coles", "lidl", "aldi", "machine", "dryer machine", "project report", "business plan"]
NEG_NATIVE = {"it": ["ricetta", "ricette", "benefici", "controindicazioni", "come fare", "fatto in casa", "lavoro", "amazon", "capsule", "proprietà", "1 kg", "500 g", "uso domestico"],
              "de": ["rezept", "rezepte", "wirkung", "nebenwirkungen", "selber machen", "kaufen dm", "rossmann", "amazon", "kapseln", "job", "1 kg", "500 g", "für zuhause"]}

SITELINKS = [("Request a Quote", S + "/contact/", "Send product, quantity, port", "Reply within one business day"),
             ("Product Catalog", S + "/products/", "80+ bulk ingredient powders", "Specs, mesh, moisture, shelf life"),
             ("Licences & Registrations", S + "/licences-registrations/", "FSSAI registered, IEC exporter", "View our certificates"),
             ("Export Markets", S + "/export-markets/", "USA, UK, EU, GCC, Australia", "Shipping and documents")]
CALLOUTS = ["MOQ 5 Kg", "Free Samples", "Private Label", "Worldwide Shipping", "Spec Sheet Included", "FSSAI Registered", "IEC Exporter", "FOB / CIF Quotes"]

def chk(h, d):
    for x in h:
        assert len(x) <= 30, ("headline too long", x, len(x))
    for x in d:
        assert len(x) <= 90, ("description too long", x, len(x))

SMALL = {"di", "e", "in", "per", "and", "for", "of", "from", "und", "für", "all'ingrosso"}
def tc(k):
    return " ".join(w if w in SMALL else (w.upper() if w in ("uk", "usa", "eu") else w[:1].upper() + w[1:]) for w in k.split())
import re as _re
def _ws(h):
    return frozenset(w for w in _re.findall(r"[a-z\u00e0-\u00ff0-9]+", h.lower()) if w not in ("and", "e", "und", "from", "the", "&"))
def _similar(x, y):
    a, b = _ws(x), _ws(y)
    return a == b or a <= b or b <= a or (len(a & b) >= 2 and len(a ^ b) <= 1)
NOT_US = _re.compile(r"import|price|\bkg\b")
def kw_heads(kws, have, n):
    """Keyword headlines (Google 'include popular keywords'), skipping any that are near-duplicates of existing ones."""
    out = []
    for k in sorted(kws, key=len):
        if NOT_US.search(k): continue  # buyer-side words would make us sound like the importer
        h = tc(k)
        if len(h) <= 30 and not any(_similar(h, x) for x in have + out):
            out.append(h)
        if len(out) == n: break
    return out
D1 = {"en": "{k} from India. MOQ 5 Kg, free samples and a spec sheet with every quote.",
      "it": "{k} dall'India. Ordine minimo 5 Kg, campioni e scheda tecnica.",
      "de": "{k} aus Indien. Ab 5 Kg, Muster und Spezifikation auf Anfrage."}
def strong(hp, kws, common, descs, d_spec, lang="en", nkw=6):
    """15 distinct headlines: product pool + up to nkw keyword headlines + common pool; 4 descriptions, 2 keyword-specific."""
    heads = []
    for h in hp + kw_heads(kws, hp, nkw) + common:
        if not any(_similar(h, x) for x in heads): heads.append(h)
    for h in kw_heads(kws, heads, 15):
        if len(heads) >= 15: break
        heads.append(h)
    heads = heads[:15]
    d1 = next((D1[lang].format(k=tc(k)) for k in sorted(kws, key=len) if not NOT_US.search(k) and len(D1[lang].format(k=tc(k))) <= 90), descs[0])
    return heads, [d1] + descs[1:3] + [d_spec]

def rsa(camp, ag, heads, descs, url, p1, p2):
    heads = list(dict.fromkeys(heads))[:15]; chk(heads, descs)
    r = {"Campaign": camp, "Ad Group": ag, "Ad type": "Responsive search ad", "Final URL": url, "Path 1": p1[:15], "Path 2": p2[:15], "Status": "Enabled"}
    for i, h in enumerate(heads, 1):
        r[f"Headline {i}"] = h
    for i, x in enumerate(descs, 1):
        r[f"Description {i}"] = x
    return r

rows = []; plan = {"Campaigns": [], "Ad groups": [], "Keywords": [], "Ads": [], "Negatives": [], "Assets": []}
def add(sheet, r):
    rows.append(r); plan[sheet].append(r)

for key, name, budget, locs, langs, cpc, generic in CAMPS:
    tag = UTM.format(c=key)
    add("Campaigns", {"Campaign": name, "Campaign Type": "Search", "Networks": "Google search", "Budget": budget, "Budget type": "Daily",
                      "Bid Strategy Type": "Maximize clicks", "Campaign Status": "Paused", "Languages": langs})
    for l in locs:
        add("Campaigns", {"Campaign": name, "Location": l})
    groups = list(G)
    if key == "eu":
        groups = [g for g in G if g[0] != "Generic Supplier"] + [("Generic " + n, u, None, None, s) for n, u, s in EU_GENERIC]
    for g in groups:
        ag, url, kws, hp, p2 = g
        if ag.startswith("Generic ") and key == "eu":
            base = next(x for x in G if x[0] == "Generic Supplier"); kws, hp = base[2], base[3]
            country = ag.replace("Generic ", "")
            extra = {"Germany": ["food ingredient supplier germany", "spice importer germany"], "Netherlands": ["food ingredient supplier netherlands", "ingredient importer rotterdam"],
                     "Italy": ["food ingredient supplier italy", "spice importer italy"], "Sweden Nordics": ["food ingredient supplier sweden", "spice wholesaler sweden"]}[country]
            kws = kws + extra
        url = url or generic
        add("Ad groups", {"Campaign": name, "Ad Group": ag, "Max CPC": cpc, "Ad Group Status": "Enabled"})
        for k in kws:
            for mt in ("Phrase", "Exact"):
                add("Keywords", {"Campaign": name, "Ad Group": ag, "Keyword": k, "Criterion Type": mt, "Status": "Enabled"})
        H15, D4 = strong(hp, kws, COMMON_H, DESC, f"{hp[0]} for food manufacturers and importers. Ask for specs and price.")
        add("Ads", rsa(name, ag, H15, D4, url + tag, "bulk", p2, ))
    for n in NEG:
        add("Negatives", {"Campaign": name, "Keyword": n, "Criterion Type": "Campaign negative phrase"})
    for t, u, d1, d2 in SITELINKS:
        add("Assets", {"Campaign": name, "Sitelink text": t, "Final URL": u + tag, "Description line 1": d1, "Description line 2": d2})
    for c in CALLOUTS:
        add("Assets", {"Campaign": name, "Callout text": c})

for name, budget, locs, lang, cpc, url, p1, groups, heads, descs in NATIVE:
    tag = UTM.format(c=lang + "-native")
    add("Campaigns", {"Campaign": name, "Campaign Type": "Search", "Networks": "Google search", "Budget": budget, "Budget type": "Daily",
                      "Bid Strategy Type": "Maximize clicks", "Campaign Status": "Paused", "Languages": lang})
    for l in locs:
        add("Campaigns", {"Campaign": name, "Location": l})
    for ag, kws in groups:
        add("Ad groups", {"Campaign": name, "Ad Group": ag, "Max CPC": cpc, "Ad Group Status": "Enabled"})
        for k in kws:
            for mt in ("Phrase", "Exact"):
                add("Keywords", {"Campaign": name, "Ad Group": ag, "Keyword": k, "Criterion Type": mt, "Status": "Enabled"})
        spec = {"it": f"{ag} all'ingrosso dall'India per industrie alimentari e importatori.",
                "de": f"{ag} im Großhandel aus Indien für Lebensmittelhersteller und Importeure."}[lang]
        H15, D4 = strong([], kws, heads, descs, spec, lang, nkw=5)
        add("Ads", rsa(name, ag, H15, D4, url + tag, p1.lower().replace(" ", "-"), ag.lower().replace(" ", "-")))
    for n in NEG + NEG_NATIVE[lang]:
        add("Negatives", {"Campaign": name, "Keyword": n, "Criterion Type": "Campaign negative phrase"})
    for c in CALLOUTS:
        add("Assets", {"Campaign": name, "Callout text": c})

cols = []
for r in rows:
    for k in r:
        if k not in cols:
            cols.append(k)
with open(os.path.join(D, "Tradenest_GoogleAds_Editor_Import.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(rows)

wb = Workbook(); ws = wb.active; ws.title = "READ ME"
guide = [
 "Tradenest Naturals - Google Ads search campaigns (all PAUSED until you review)",
 "",
 "HOW TO IMPORT",
 "1. Install Google Ads Editor (free) and sign in with your Google Ads account.",
 "2. Account > Import > From file... > choose Tradenest_GoogleAds_Editor_Import.csv. Review the changes, click 'Keep'.",
 "3. Check the budgets (INR per day, assumes the account currency is INR), then click 'Post'.",
 "4. Before enabling: set up conversion tracking (send Tradenest the Google Ads conversion ID) so we can switch to 'Maximize conversions' later.",
 "5. Enable 2-3 campaigns first (suggested: USA, UK, Europe EN). Watch Search terms report daily for the first week and add negatives.",
 "",
 "STRUCTURE",
 "- 6 regional English campaigns + 2 native-language campaigns (Italian, German).",
 "- Ad groups by product range; each has phrase + exact keywords and one responsive search ad (15 headlines, 4 descriptions).",
 "- Europe EN uses country ad groups that land on the Germany / Netherlands / Italy / Sweden pages.",
 "- Campaign negatives remove retail and recipe searches (recipe, benefits, capsules, near me, amazon...).",
 "- Sitelinks and callouts are included. Add your logo image and business name in the Assets section of the Google Ads web interface.",
 "",
 "SUGGESTED STARTING BUDGET (INR/day)",
]
for k, n, b, *_ in CAMPS:
    guide.append(f"- {n}: {b}")
for n, b, *_ in NATIVE:
    guide.append(f"- {n}: {b}")
guide.append(f"- TOTAL if all enabled: {sum(c[2] for c in CAMPS) + sum(c[1] for c in NATIVE)}")
guide += ["", "Max CPC values are starting caps; raise them if impressions are low, lower them if clicks are expensive with no enquiries.",
          "Ad text uses only verified claims: FSSAI registered, IEC exporter, MOQ 5 Kg, samples, private label. No health claims (Google restricts them)."]
for g in guide:
    ws.append([g])
ws.column_dimensions["A"].width = 120; ws["A1"].font = Font(bold=True, size=14)
for sheet, data in plan.items():
    s2 = wb.create_sheet(sheet); keys = []
    for r in data:
        for k in r:
            if k not in keys:
                keys.append(k)
    s2.append(keys)
    for r in data:
        s2.append([r.get(k, "") for k in keys])
    for i in range(1, len(keys) + 1):
        s2.cell(1, i).font = Font(bold=True, color="FFFFFF"); s2.cell(1, i).fill = PatternFill("solid", fgColor="1B4332")
        s2.column_dimensions[s2.cell(1, i).column_letter].width = 22
    s2.freeze_panes = "A2"
wb.save(os.path.join(D, "Tradenest_GoogleAds_Plan.xlsx"))
print({k: len(v) for k, v in plan.items()}, "rows", len(rows))
