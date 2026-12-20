# Tender Direct – Content & SEO Playbook

Every tender page the engine publishes must follow this playbook. `spec.py` enforces the structural rules, so a spec that breaks them cannot be published.

## Owner rules (strict)

1. **Issuer sources only.** Every fact on a page must come from something the issuing organisation itself published, and you must have read it in this run. Allowed sources (owner decision, 30 Nov 2026):
   - the issuer's notice, tender document (NIT/RFP/EOI/bid PDF) or official portal page
   - a tender advertisement the issuer placed in a newspaper or e-paper
   - a post on the issuer's own verified social-media account
   - any PDF published by the issuer, e.g. on a district NIC website

   When the source is a newspaper ad, put the newspaper name and date in `sections` and link the e-paper page. When the source is a social post, link the post and also link the issuer's own document if the post links one.
2. **Never guess.** If a figure (value, EMD, fee, date, turnover, experience) is not stated, write `see official tender document`. In the spec, money fields not stated are `null`. Use `0` only when the document says *Nil / Not required / Exempted*.
3. **No aggregators.** TenderTiger, Tender247, TendersInfo, BidDetail, TendersOnTime, BidAssist, TenderDetail and similar sites are protected compilations. You may use them only to *discover* that a tender exists. Never copy from them, never link them and never cite them. `spec.py` rejects their links. Third-party social posts or news articles that merely repeat a tender count as discovery only: the facts must come from the issuer's own notice or ad.
4. **No captcha bypass, no logins.** Read only what is publicly reachable. Use the relay only for GeM and CPPP public pages. Skip a tender if its details sit behind a captcha or login and no open official copy exists.
5. **Minimum to publish.** All of these must come from the official source; otherwise skip the tender, and add it to PENDING if it looks important:
   - organisation name
   - what the tender is for
   - Tender ID / reference no.
   - last date
   - at least one official link
6. **No paid AI.** Never call OpenAI, Gemini or any other paid AI, image or voice API. Featured images are rendered locally by `featured.py`.
7. **No fake content.** Never load `sample-tenders.csv` and never publish example or test tenders. `specs/_example.json` is structure only and is refused by `spec.load`.
8. **Retention.**
   - Never delete or unpublish anything less than 1 year old. Closed tenders stay, because they still bring search traffic.
   - Older pages may be moved to Trash only, never deleted permanently, and must be listed in the report.
9. **Scheduled runs change content only.**
   - Never change plugins, themes, settings, menus or users.
   - Theme/plugin work happens only in interactive sessions, through `deploy.py`.

## One tender = one URL

- De-dup key: the portal **Tender ID**, or the reference no. when the portal has no ID. `td.py` finds the existing post by Tender ID and updates it in place.
- **Corrigendum or date extension:**
  - update the same spec: new `deadline`, an item in `corrigendum`, and `updated_note`, e.g. `"Updated on 5 Dec 2026: last date extended to 20 Dec 2026"`
  - re-publish with `td.py`
- **Award published:** set `award_info` (who it was awarded to, value and date, as stated officially).
- The theme computes Open / Closing Soon / Closed / Awarded by itself. Never write a status by hand.

## Spec format (`specs/<slug>.json`)

Copy `specs/_example.json`, drop `_example` and `_note`, and fill every field from the official source.

**Required fields**
- `title`, `slug`, `org_name`
- `org_type`: one of the 10 org types in `taxonomy.json`
- `category`: one of the 15 categories
- `state`: an exact state name from `taxonomy.json`, or `All India`
- `tender_id`, `deadline`, `links`, `official_source_url`
- `intro` (2 paragraphs)
- `sections`
- `faq` (4–8 pairs; 6–8 for new pages)
- `documents_read` (new pages): `[{title, url, pages}]` for every official document read in full
- `hindi_summary` (Devanagari)
- `seo` {title ≤ 65 chars, description ≤ 160 chars, keyword}

**Optional fields** (fill when stated)
- `city`, `district`
- `area`: Urban / Rural
- `tender_type`: Works / Goods / Services / Consultancy / EOI / Auction
- `reference_no`, `portal_name`
- `publish_date`, `prebid_date`, `bid_opening_date`
- `money` {estimated_value, emd_value, document_fee} in int rupees or null
- `eligibility`, `documents_required`, `how_to_bid`
- `contact_address`, `contact_email`, `contact_phone`
- `corrigendum`, `award_info`, `updated_note`
- `image_headline`: ≤ 72 chars, for long titles

**`links` order and labels**
1. The official tender PDF, if directly downloadable, labelled `Official Tender Document (PDF)`. Verify that the file starts with `%PDF`.
2. The official tender page or portal.
3. Further official PDFs (corrigendum, BoQ).

**Dates** are accepted as `15-12-2026 15:00`, `15/12/2026`, `15 Dec 2026 03:00 PM` or `2026-12-15`. All times are IST.

## Org type rules

| Issuer | org_type |
|---|---|
| Union ministries, departments, attached offices, CPWD, Railways zones, defence establishments, central autonomous bodies | Central Government |
| State departments, state boards & corporations (PWD, Jal Board, state transport) | State Government |
| Central/State PSUs: NTPC, ONGC, Coal India, IOCL, BHEL, SAIL, AAI, NHAI* | PSU |
| Banks, RBI, NABARD, LIC/insurers, NBFCs | Bank |
| Municipal corporations, nagar palikas/parishads, development authorities, smart city SPVs | Municipal |
| Gram/zila panchayat, block, DRDA, rural development agencies | Panchayat / Rural |
| Indian private companies | Pvt Ltd |
| Multinationals | MNC |
| Co-operatives, trusts, NGOs, societies | Society |
| Universities, IITs/NITs, research institutes, ISRO centres | Education / Research |

\*NHAI and AAI are statutory authorities; classify them as PSU for readers.

Set `area` to Rural for panchayat, block, village or rural-scheme work. Set it to Urban for city or municipal work. Leave it blank when unclear.

## Titles & SEO

- **Page title:** `<Short Org> Tender 2026 – <Work/Item>, <City/State>`, or `… EOI 2026 …` for an EOI.
- **SEO title** (≤ 65 chars, ` | Tender Direct` is added automatically): short org, work, year.
- **Meta description** (≤ 160 chars): what the tender is, the Tender ID, the last date, and EMD/value if known.
- **Focus keyword:** how people search, e.g. `NTPC tender 2026`, `Ahmedabad municipal tender road work`.
- **Slug:** keyword-first, lowercase, ascii, with no dates beyond the year.
- The page has one H1, which the theme prints. Section headings are H2, and FAQ questions are H3. Schema (WebPage, BreadcrumbList, FAQPage) is emitted by the theme from the FAQ. Do not add schema yourself.

## Page content (rendered by `td.py`)

Quick Summary card → intro → Tender Details table → your `sections` (scope of work, key terms, notes) → eligibility → documents → Important Dates → How to Bid → Contact → Corrigendum / Award → Important Links → FAQ → Hindi summary → Disclaimer.

Writing rules:
- **Language:** plain English for small contractors.
- **Sentences:** short. Explain jargon once (EMD, ePBG, two-packet bid).
- **FAQ:** answer the real questions people ask: last date, EMD, eligibility, where to bid, pre-bid meeting, documents.
- **Hindi summary:** 4–6 sentences in Devanagari covering org, work, Tender ID, last date, EMD/value and eligibility.

## Depth standard (owner decision, 20 Dec 2026) — every new page

The owner wants each page to explain the tender so well that a small contractor can decide and apply from it alone. Write it the way Employment Junction writes a job post after reading the whole notification. `spec.check_depth` enforces the minimums when `td.py` creates a new page.

1. **Read the complete official document(s) first:** every page of the NIT / bid document, ATC, BoQ, specs and corrigenda. List them in `documents_read`: `[{"title": "GeM Bid Document", "url": "https://…", "pages": 23}]`. The page prints this as "How this page was written".
2. **Minimums** (all from the document; nothing invented):
   - 1,200+ words of content
   - 2 intro paragraphs
   - 6+ `sections`
   - 4+ `eligibility` points, 5+ `documents_required`, 5+ `how_to_bid` steps
   - 6–8 FAQs
3. **Sections to write whenever the document has the information.** Use clear H2s and tables:
   - **Scope of Work / Items:** every item, quantity, unit, delivery location and consignee, as a table.
   - **Technical Specifications:** the key specs and standards (IS/BIS, make, model, grade) in simple words.
   - **Eligibility explained:** turnover, experience, past orders, OEM / authorisation, MSE / startup exemptions. Say what each one means for the bidder.
   - **EMD, ePBG and Fees:** amounts, exemptions and validity, and how to pay.
   - **Delivery / Completion Period and Payment Terms**
   - **Evaluation Method:** L1 / QCBS / technical then financial, reverse auction, two-packet bid.
   - **Penalty / Liquidated Damages, Warranty, Inspection and Testing**
   - **Special Conditions / ATC:** buyer-added terms, in plain words.
   - **Who should bid:** the kind of firm or supplier this suits.
   - **Common mistakes to avoid:** taken from this document's conditions.
4. **Unique writing:** your own explanation in simple English. Explain jargon once. Never paste long blocks from the PDF. Quote short clauses only where the exact wording matters.
5. **Hindi summary:** 6–8 Devanagari sentences covering what, who, Tender ID, last date, EMD / value, key eligibility and where to apply.
6. If the document does not state something, write "see official tender document". Never guess to reach the word count.

## Hubs

`hubs.py` creates hub pages and refreshes them, idempotently:
- `/tenders-in-<state>/` for each state that has tenders
- `/closing-soon-tenders/`
- `/new-tenders-today/`
- `/big-value-tenders/`

The tender grids on these pages are live shortcodes. Run `hubs.py` on the first run of each day, and after publishing in a state that has no hub yet.
