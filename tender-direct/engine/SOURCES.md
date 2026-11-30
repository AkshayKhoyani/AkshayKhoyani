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

## Reachable – use these

| Source | org_type | URL | How to read |
|---|---|---|---|
| Coal India HQ | PSU | https://www.coalindia.in/tenders/ | One HTML page lists all tenders. Each block has the fields Tender Reference No., Title, Tender Value, EMD, Document Cost, Sale end date (= last date), Tender Opening date, contact, and `/documents/<n>/<file>.pdf` links (GeM bid PDFs / NIT). Split the HTML on `Tender Reference No.`. Many items are GeM bids, and their GeM PDF is mirrored on coalindia.in, so link that. |
| NTPC | PSU | https://www.ntpc.co.in/tenders | Small HTML page. Follow the tender links to NTPC's tender pages / PDFs. |
| HPCL | PSU | https://www.hindustanpetroleum.com/tenders | HTML listing. |
| AAI | PSU | https://www.aai.aero/en/tender/tender-search | HTML listing (often points to the CPPP e-tender ID). |
| NHAI | PSU | https://nhai.gov.in/#/tenders | JS app: use Playwright. |
| IREPS (Indian Railways) | Central Government | https://www.ireps.gov.in/ | The home page is reachable. The public search needs form posts; try the "Tenders" public listing pages. |
| ISRO | Education / Research | https://www.isro.gov.in/Tenders.html | HTML listing with links to centre tender pages. |
| IIT Bombay | Education / Research | https://www.iitb.ac.in/en/tenders | HTML listing with PDFs. |
| SBI | Bank | https://sbi.co.in/web/sbi-in-the-news/procurement-news | Procurement news with RFP PDFs. |
| PNB | Bank | https://www.pnbindia.in/Tenders.html | HTML listing with PDFs. |
| RBI | Bank | https://www.rbi.org.in/Scripts/BS_ViewTenders.aspx | HTML listing with PDFs. |
| MCGM / BMC Mumbai | Municipal | https://portal.mcgm.gov.in/irj/portal/anonymous/qltender | Tender listing (may be heavy). |
| MCD Delhi | Municipal | https://mcdonline.nic.in/portal | Portal home is reachable. Look for the tenders section. |
| MP Tenders (GePNIC) | State Government | https://mptenders.gov.in/nicgep/app | The GePNIC "Latest Tenders" / "Tenders by Organisation" listings are public. Tender detail and documents need a captcha, so use only what the listing shows plus any department PDF published elsewhere officially. |
| Telangana e-procurement | State Government | https://tender.telangana.gov.in/ | Small landing page. Explore it. |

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
