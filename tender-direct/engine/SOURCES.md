# Tender sources – where to find tenders and how to read them

Reachability was tested from the cloud run environment on 30 Nov 2026. "Blocked" means the site resets connections coming from outside India: skip it and do not try to work around it. Update this file whenever you learn how a source works. Next runs depend on these notes.

Fetch with `curl -sL -A "Mozilla/5.0 Chrome/130"`. Use Playwright (`require('playwright')`) only for pages built by JavaScript. Use `pdftotext -layout file.pdf -` to read PDFs, and check that a PDF starts with `%PDF` before linking it as a document.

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

- GeM bidplus
- CPPP (eprocure.gov.in)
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
