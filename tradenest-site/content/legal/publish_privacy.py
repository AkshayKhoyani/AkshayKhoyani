"""Publish /privacy-policy/ (needed for Google Ads + Meta lead ads; linked from quote forms and the cookie banner)."""
import json, subprocess
S = "https://tradenestnaturals.com/wp-json/wp/v2/pages"
BODY = """<p><em>Last updated: 4 December 2026</em></p>
<p>This policy explains how <strong>Tradenest Naturals</strong> (a trade name of Tradenest International), Ashirwad Embro Park-1, Plot No. 1, 4th Floor, Saniya Hemad, Surat, Gujarat 395006, India (&ldquo;we&rdquo;, &ldquo;us&rdquo;) handles personal data when you visit tradenestnaturals.com or contact us. For any privacy question, email <a href="mailto:export@tradenestnaturals.com">export@tradenestnaturals.com</a>.</p>
<h2>What we collect</h2>
<ul>
<li><strong>Enquiry details you send us</strong> through our quote and contact forms, by email or on WhatsApp: your name, company, email address, phone or WhatsApp number, country, and the products, quantities and other details you write in your message, plus any file you attach.</li>
<li><strong>Usage data</strong> collected by cookies and similar technologies, such as pages viewed, the ad or website that brought you here, device and browser type, approximate location (country/city) and interactions such as clicking our WhatsApp or email links. See &ldquo;Cookies&rdquo; below.</li>
</ul>
<p>We do not ask for, and ask you not to send, sensitive personal data.</p>
<h2>How we use it</h2>
<ul>
<li>To answer your enquiry, send quotations, samples and specifications, and to carry out and document any order (legal basis: steps taken at your request before entering into a contract, and performance of a contract).</li>
<li>To follow up on business enquiries and keep in touch with business customers about products relevant to them (legitimate interest in developing our export business). You can opt out at any time.</li>
<li>To measure and improve our website and advertising, for example to see which ads lead to enquiries (your consent where the law requires it, otherwise legitimate interest).</li>
<li>To meet legal, tax and export documentation obligations.</li>
</ul>
<h2>Cookies and advertising</h2>
<p>We use Google Analytics and Google Ads conversion measurement, and we may use the Meta (Facebook/Instagram) Pixel, to understand how visitors use the site and how our ads perform. These services may set cookies and receive information such as your IP address and browser details. Visitors in the European Economic Area, the United Kingdom and Switzerland are asked for consent before analytics and advertising cookies are used; until you accept, these tags run in a restricted, cookieless mode (Google Consent Mode). You can change your choice at any time using the <a href="#cookie-settings">cookie settings</a> link. The site also uses a translation widget (GTranslate) and strictly necessary cookies needed for the site to work.</p>
<p>More information: <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">How Google uses information from sites that use its services</a> and <a href="https://www.facebook.com/privacy/policy/" rel="noopener">Meta Privacy Policy</a>.</p>
<h2>Who we share it with</h2>
<p>We do not sell your personal data. We share it only with service providers who help us run the business &mdash; such as our website host (Hostinger), email provider (Google Workspace), WhatsApp, Google and Meta for analytics and advertising &mdash; and, when you place an order, with logistics, freight, banking, testing and customs partners as needed to deliver it, or where the law requires.</p>
<h2>International transfers</h2>
<p>We are based in India and our service providers may process data in India, the United States and other countries. Where data from the EEA or UK is transferred, we rely on our providers&rsquo; standard contractual clauses or equivalent safeguards.</p>
<h2>How long we keep it</h2>
<p>Enquiry data is kept for up to 3 years after our last contact, and order records for as long as tax and export laws require (usually up to 8 years). Analytics data is kept for the period set in our Google Analytics account (14 months).</p>
<h2>Your rights</h2>
<p>Depending on where you live (for example under the EU/UK GDPR or US state privacy laws), you can ask to access, correct, delete or receive a copy of your personal data, object to or restrict its use, opt out of marketing, and withdraw consent at any time. Email <a href="mailto:export@tradenestnaturals.com">export@tradenestnaturals.com</a> and we will reply within 30 days. You also have the right to complain to your local data protection authority.</p>
<h2>Security</h2>
<p>We use HTTPS across the site and limit access to enquiry data to people who need it to serve you. No method of transmission or storage is completely secure, but we work to protect your data.</p>
<h2>Changes</h2>
<p>We may update this policy; the date at the top shows the latest version.</p>"""
BODY = BODY.replace("\n", "")
ex = json.loads(subprocess.run(["curl", "-s", S + "?slug=privacy-policy&status=any&_fields=id"], capture_output=True, text=True).stdout)
r = json.loads(subprocess.run(["curl", "-s", "-X", "POST", S + (f"/{ex[0]['id']}" if ex else ""), "-H", "Content-Type: application/json", "--data-binary", "@-"],
                              input=json.dumps({"title": "Privacy Policy", "slug": "privacy-policy", "status": "publish", "content": BODY}), capture_output=True, text=True).stdout)
print(r.get("id"), r.get("link"), r.get("message", ""))
y = subprocess.run(["curl", "-s", "-X", "POST", "https://tradenestnaturals.com/wp-json/wp-abilities/v1/abilities/yoast-seo/update-post-seo-data/run", "-H", "Content-Type: application/json",
                    "-d", json.dumps({"input": {"post_id": r["id"], "seo_title": "Privacy Policy | Tradenest Naturals", "meta_description": "How Tradenest Naturals collects, uses and protects personal data from website visitors, enquiries and customers, including cookies and advertising."}})], capture_output=True, text=True).stdout
print(y[:150])
