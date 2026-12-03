# Tender sources – where to find tenders and how to read them

Reachability was tested from the cloud run environment on 30 Nov 2026. "Blocked" means the site resets connections coming from outside India: skip it and do not try to work around it. Update this file whenever you learn how a source works. Next runs depend on these notes.

Fetch with `curl -sL -A "Mozilla/5.0 Chrome/130"`. Use Playwright (`require('playwright')`) only for pages built by JavaScript. Use `pdftotext -layout file.pdf -` to read PDFs, and check that a PDF starts with `%PDF` before linking it as a document.

## GeM and CPPP via the relay (owner-approved, 30 Nov 2026)

GeM and CPPP block this cloud, so they are read through `relay.py`, which goes through an India-hosted, admin-only relay on tenderdirect.in. Only public pages are read; there is no captcha and no login.

- **GeM ongoing bids:** `relay.gem_bids(page=N, search="road", sort="Bid-Start-Date-Latest")` returns 10 bids per page.
  - Fields: `b_id`, `b_bid_number`, `bd_category_name`, `ba_official_details_minName` (ministry/state), `ba_official_details_deptName`, `final_end_date_sort`, `b_total_quantity`.
  - `GEM/…/R/…` numbers are reverse auctions. Skip them and use `GEM/…/B/…` bids.
  - Use searches like `construction`, `repair`, `supply` and a state or city name to find a good mix.
- **GeM bid document:** `relay.fetch("https://bidplus.gem.gov.in/showbidDocument/<b_id>")` returns the official PDF, which starts with `%PDF`. Read it with pdftotext.
  - Link exactly that URL as `Official Tender Document (GeM Bid PDF)`, plus `https://gem.gov.in/` as the portal.
  - The bid PDF has: bid end date/time, opening date, ministry/department/organisation, item category, quantity, turnover, experience, EMD (often "No"), ePBG, MSE relaxation, consignee location (state/city), and buyer ATC.
  - GeM bid PDFs rarely state an estimated value, so leave it null unless it is stated.
- **CPPP:** `relay.fetch("https://eprocure.gov.in/cppp/...")`. The listing paths still need to be worked out. Tender detail pages are captcha-protected, so skip those.
- **Limits:** the relay allows 1000 requests per hour, shared by all runs. Use about 30 listing calls plus about 40 PDFs per run at most.

## Best source for state & local tenders: district S3WaaS websites (found 30 Nov 2026)

District websites (`https://<district>.gov.in/notice_category/tenders/`; some need an `/en/` prefix, and many `.nic.in` hosts redirect to `.gov.in`) list tenders in an HTML table (Title, Description, Start/End Date, File). The PDFs sit on `cdn.s3waas.gov.in/.../uploads/YYYY/MM/*.pdf`. These carry zilla parishad, gram panchayat, panchayat samiti, block, collectorate, CMOH and development-authority NITs. They are reachable even when the state e-procurement portal is blocked.

- **The listing's "End Date" is NOT the bid deadline.** It is only how long the notice is displayed. Always read the PDF.
- **Many PDFs are scans.** Render them with `pdftoppm -r 100 -png file.pdf pg` and read the page images. Legacy Marathi fonts also garble pdftotext.
- **Proven so far:** West Bengal districts (Bankura, Birbhum, Malda, Murshidabad, Nadia, Jhargram, Purba Medinipur, Purulia, South 24 Parganas, Uttar Dinajpur, Jalpaiguri, Cooch Behar, Darjeeling); Gaya and Varanasi, which are flaky; and Maharashtra districts (Nandurbar, Amravati, Akola, Jalna, Sindhudurg, Jalgaon).
- **Scan in small batches**, about 20 hosts at a time. Large parallel scans time out.
- **Multi-work NITs:** one NIT with many small works goes on one page. Put the per-work table in a section and leave the money fields null. Money in paise cannot be an int, so give the exact figure in the text and leave the field null.
- **Other local sources:**
  - Shimla MC: `shimlamc.hp.gov.in/TENDERS/INDEX`. PDFs are on mcslogin.hp.gov.in; replace `\/` with `/` in the links.
  - MSTC e-auctions: mstcecommerce.com is reachable and is used for mining and sand auctions.

## Reachable – use these

| Source | org_type | URL | How to read |
|---|---|---|---|
| Coal India HQ | PSU | https://www.coalindia.in/tenders/ | One HTML page lists all tenders. Each block has the fields Tender Reference No., Title, Tender Value, EMD, Document Cost, Sale end date (= last date), Tender Opening date, contact, and `/documents/<n>/<file>.pdf` links (GeM bid PDFs / NIT). Split the HTML on `Tender Reference No.`. Many items are GeM bids, and their GeM PDF is mirrored on coalindia.in, so link that. |
| NTPC | PSU | https://www.ntpc.co.in/tenders | Radware bot/captcha page, so SKIP it. |
| HPCL | PSU | https://www.hindustanpetroleum.com/pages/Purchase-Procurement-Advertisement | HTML with "(View)" links to `/documents/pdf/<name>.pdf` (URL-encode the spaces). Many PDFs are images, so read them with pdftoppm. Mostly leasing and EOIs. |
| AAI | PSU | https://www.aai.aero/en/tender/tender-search?field_region_tid=All&field_airport_tid=All&term_node_tid_depth=All&field_tender_status_value=0&combine= | Open tenders as a block list (Title, Region/Airport, Last Sale Date, Estimated Cost, E-Bid No, Download). NIT PDFs are at `/system/files_force/tender/<file>.pdf?download=1` and are bilingual, Hindi first then English. A very good source across all states. |
| NHAI | PSU | https://nhai.gov.in/#/tenders | JS app: use Playwright. |
| IREPS (Indian Railways) | Central Government | https://www.ireps.gov.in/ | The home page is reachable. The public search needs form posts; try the "Tenders" public listing pages. |
| ISRO | Education / Research | https://www.isro.gov.in/Tenders.html | HTML listing with links to centre tender pages. |
| IIT Bombay | Education / Research | https://www.iitb.ac.in/en/tenders | HTML listing with PDFs. |
| SBI | Bank | https://sbi.co.in/web/sbi-in-the-news/procurement-news | Procurement news with RFP PDFs. |
| PNB | Bank | https://www.pnbindia.in/Tenders.html | HTML listing with PDFs. |
| RBI | Bank | https://www.rbi.org.in/Scripts/BS_ViewTenders.aspx | HTML listing with PDFs. |
| MCGM / BMC Mumbai | Municipal | portal.mcgm.gov.in | The tender iView times out (its backend is unreachable), so SKIP it. |
| MCD Delhi | Municipal | mcdonline.nic.in | No tender list; tenders go to the blocked Delhi e-procurement portal, so SKIP it. |
| MP Tenders (GePNIC) | State Government | https://mptenders.gov.in/nicgep/app | Showed "Portal Under Maintenance" on 30 Nov. Retry later. |
| Telangana e-procurement | State Government | tender.telangana.gov.in | Login only, so SKIP it. |

## Also try (not yet tested)

Other PSU, bank and municipal sites follow the same pattern: a "Tenders" page with NIT PDFs. Candidates:
- PSUs: BHEL, SAIL, GAIL, Power Grid, NHPC, Oil India, Hindustan Copper, NMDC
- Banks: Bank of India, Canara Bank, Indian Bank
- Municipal corporations: Pune, Surat, Hyderabad (GHMC), Bengaluru (BBMP), Chennai
- Universities, AIIMS
- Private companies' "Tenders / EOI / Vendor registration" pages, e.g. Tata Power, Adani, L&T, Reliance, JSW

Record what works.

## Blocked from the run environment (skip)

- GeM bidplus and CPPP: use the relay above instead
- Most state NIC e-procurement portals: Maharashtra, UP, Rajasthan, Gujarat nProcure, Tamil Nadu, West Bengal, Punjab, Haryana, Kerala, Odisha, Bihar, Delhi, Karnataka, AP
- defproc
- ONGC, BPCL, BSNL, DMRC, DRDO, LIC, NABARD, Union Bank
- indianrailways.gov.in

When a tender on a reachable site is a GeM or CPPP bid, use the bid PDF that the issuer itself hosts.

## Coverage mix (soft target per run)

- About 40% local: municipal / panchayat / state departments.
- About 30% central govt / PSU / bank.
- About 30% Pvt Ltd / MNC.

Rotate states and org types using `COVERAGE.json`. Unfilled private slots go to government tenders.

## More source types (owner decision, 30 Nov 2026: tenders from every state and every sector)

- **Newspaper / e-paper tender ads.** Departments, municipalities, panchayats, hospitals and companies publish "Tender Notice", "e-Tender Notice", "NIT" and "Short Tender Notice" ads in newspapers. Search for e-paper pages, e.g. `"tender notice" <district> e-paper December 2026`.
  - Common e-papers: Gujarat Samachar, Sandesh, Divya Bhaskar, Dainik Bhaskar, Lokmat, Rajasthan Patrika, Amar Ujala, Hindustan, Dainik Jagran, Assam Tribune, Times of India, Indian Express, The Hindu, Deccan Herald, Eenadu, Mathrubhumi, Anandabazar.
  - Read the ad image or PDF. When the ad gives a portal and Tender ID, also check the portal listing.
- **District NIC websites** (`<district>.nic.in`, Notices → Tenders): zila parishad, DRDA, collectorate, hospital and municipal tender PDFs for every state. These are the best route to state, rural and panchayat tenders while state e-procurement portals are blocked.
- **Sector sites:**
  - Hospitals: AIIMS, state medical colleges, ESIC, state health missions.
  - Tourism: state tourism development corporations, ITDC.
  - Food: FCI, state civil supplies corporations, dairy co-ops such as Amul, mid-day meal.
  - Education: universities, IITs, NITs, Kendriya Vidyalaya.
  - Also: ports, airports, metro rails, smart-city SPVs, cooperative banks, state transport corporations, water boards.
- **Issuer social media.** The official X, Facebook or LinkedIn pages of departments and companies often post tender notices with a PDF. Use only the issuer's own verified account.

## Private companies (notes from 30 Nov 2026)

- **Tata Power** (https://www.tatapower.com/tender): an AEM page that loads its data by JavaScript.
  - Use Playwright and capture the `Tender-Details` GraphQL JSON response: `items[]` with companyName, tenderTitle, RFQNumber, advertisementDate, submissionDate and `tenderDocument[]._path` (prefix `https://www.tatapower.com`).
  - It covers Tata Power, Maithon Power (Jharkhand) and Prayagraj Power (UP).
  - **Always check the dates inside the PDF.** Maithon EOIs often differ from the listing.
  - **Skip RFQs that say the information "shall not be disclosed, published or advertised".**
- **Haldia Energy:** https://haldiaenergy.co.in/tender_notification.php is a simple HTML table.
- **Blocked or no usable listing:**
  - Tata Power-DDL, Adani Electricity, Noida Power and the TP Odisha discoms.
  - Adani Ports: JS shell with no data.
  - BHEL and SAIL: connection reset.
  - Pages not found at the paths tried: GAIL, NHPC, Power Grid, CESC, Torrent, JSW, Hindustan Zinc, L&T, Tata Steel, Apollo.
  - Find the correct tender URLs with a WebSearch for `"<company>" tender notice pdf 2026`.
- **Municipal sites that are blocked or have no tender page:** PMC Pune, BBMP, AMC Ahmedabad, Nagpur, PCMC, VMC, KDMC (reset); GHMC (403); SMC Surat and Chennai (404); NMMC (JS shell); Indore and Lucknow (no tender page). Use their newspaper ads or the district websites instead.

## IRCTC (30 Nov 2026)
- Best source: the Active Tender table at https://irctc.com/IRCTC/resources/jsps/UploadedTenderReport1.jsp (linked from irctc.com/e-tender.php). It is plain HTML with Tender Id, Tender No., Title, Zone, Last Date and the PDF name.
- PDFs: `https://irctc.com/IRCTC/downloadUploadTenderFile?fileName=uploadTender-NNNN.pdf`. Bidding happens on tenderwizard.in/IRCTC.
- irctc.co.in returns 403. On GeM, IRCTC appears under "Railways Public Sector Undertakings"; the org name is only in the bid PDF.
