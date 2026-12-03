# TenderDirect (tenderdirect.in) – Design

Date: 30 Nov 2026 · Owner: site owner (same owner as Employment Junction) · Status: draft for owner approval

## 1. Intent – what and why

tenderdirect.in should do for **tenders** what employmentjunction.in (EJ) does for **government jobs**: a free, trusted, always-fresh site with one detailed page per tender. Each page carries the official link, the important dates and money figures, eligibility and documents, all taken from the official notice. Content is created automatically by a scheduled AI run that reads the official tender notice (NIT / tender document) and publishes the page. This is the same model as EJ, which the owner already runs.

The owner wants **every kind of tender from all over India**:
- Pvt Ltd companies and MNCs
- Central (national) government
- State governments
- PSUs and banks
- Municipal corporations and nagar palikas
- Rural bodies: gram or zila panchayat, block, rural development
- City and urban bodies

The readers are **both** small contractors and MSMEs looking for local tenders worth a few lakh **and** larger companies looking for crore-value PSU and central tenders. The site should look "ekdam jabardast", meaning a premium, modern look in the same visual league as EJ.

**Success looks like:**
- The site is never empty or stale. A "LIVE · last update" time is always within a few hours.
- Tenders from every state and every organisation type appear each week.
- Every figure on a page can be traced to the official notice.
- Pages get indexed and bring search traffic. This is the same SEO playbook that works for EJ.

## 2. Current state (checked 29–30 Nov 2026)

**Hosting**
- WordPress 7.0.9, PHP 8.3, LiteSpeed Cache, on Hostinger.
- Account `u311135737`, addon domain, site root `/home/u311135737/domains/tenderdirect.in/public_html`.

**Theme `tenderdirect` v3.0.0 (custom, files only on the server, not in git)**
- Post type `tender` (REST: `/wp/v2/tender`, archive `/tender/`).
- Taxonomies:
  - `org_type` (5 terms: Government, PSU, MNC, Pvt Ltd, Society; URLs `/org/<slug>/`)
  - `tender_category` (8 terms; rewrite slug **`category`**)
- Meta fields `_td_*`, see `inc/meta.php` `td_fields()`: reference_no, org_name, is_verified, is_featured, estimated_value, emd_value, document_fee, location_state, location_city, publish_date, prebid_date, submission_deadline, status, eligibility, documents_required, contact_email, contact_phone, plus downloads, views and bids counts. **These meta fields are not registered for REST.**
- Front page:
  - hero, org-type selector
  - filter bar (keyword, category, state, status, min value, free-only, sort)
  - grid
- Single tender page:
  - spec grid, eligibility, documents, contact card, countdown
  - print/PDF
  - "AI analysis" button that calls `POST /tenderdirect/v1/ai-summarize`, which uses Gemini if a key is set, otherwise a checklist fallback
- Dark mode.
- JSON-LD with `@type: GovernmentService`.

**Plugin `tenderdirect-sync` v1.2.1**
- data.gov.in and generic-JSON fetch adapters, mapper, de-dup on reference_no, WP-Cron scheduler, log table `wp_tds_log`.
- Push endpoint `POST /tenderdirect/v1/ingest`, with an `X-TDS-Secret` header and the same mapper and de-dup.
- Front-end submit shortcode `[tenderdirect_submit]`.

**State of the data and the site**
- **Nothing is configured.** No sources, no data.gov.in key, intake disabled, no secret, 0 tenders, empty log.

**Known defects**
- Category links `/category/<slug>/` return 404, because the `tender_category` slug `category` collides with WordPress's own post-category base.
- About and Contact links are `#`, and no pages exist.
- A default "Hello world!" post is published.
- The `<title>` is just "tenderdirect.in".
- No SEO plugin is installed.
- `xmlrpc.php` is open.

**Employment Junction, the model to copy**
- Engine on branch `claude/employment-junction-website-p8ywzx`, in `employment-junction/engine/`:
  - `DAILY_RUN.md`, `SEO_PLAYBOOK.md`, `PENDING.md`
  - `wp.py`: JSON spec → premium HTML layout + locally rendered featured image → WP REST
  - `hubs.py`: hub pages, related box, Hindi summary
- Scheduled cloud task every 4 h, fresh session, publishes directly.
- The network proxy injects the WordPress Application Password for employmentjunction.in.

## 3. Goals

1. **AI content engine, EJ-style.** A scheduled run every 4 hours finds new tenders from official sources. For each one it reads the official notice and publishes a full tender page. It also updates existing pages with corrigenda, date extensions and awards.
2. **Coverage mix per run** (owner accepted these targets):
   - about 40% small and local: municipal, nagar palika, panchayat, zila, state departments
   - about 30% central govt, PSU and banks
   - about 30% Pvt Ltd and MNC
   - States rotate between runs, so every state shows up during the week.
   - Target **15–30 new or updated tender pages per run**, quality first.
3. **Premium tender page**, laid out in this order:
   1. Badges: org type, state, ✔ Official source.
   2. Quick Summary card: Tender Value, EMD, Doc Fee, Last Date + time, Pre-bid, Bid opening, Mode/Portal, Tender ID.
   3. Buttons: Official Tender PDF / Official Portal / WhatsApp share.
   4. Intro.
   5. Details table.
   6. Scope of work.
   7. Eligibility.
   8. Documents required.
   9. Important dates table.
   10. How to bid (steps on that portal).
   11. Contact.
   12. Important Links table.
   13. FAQ.
   14. Related tenders: same state, category and org.
   15. Hindi summary.
   16. Disclaimer.
4. **Whole site made right and premium:**
   - New homepage in EJ style:
     - LIVE strip with last-update time, counts
     - "Aaj ke naye tenders", "Closing soon" (next 3 days)
     - by org type, by state, by category, by value band, big tenders
   - Working hub pages:
     - every state
     - org types, expanded (see 5)
     - categories
     - major cities
     - "Closing today / this week"
   - About, Contact, Privacy Policy, Disclaimer, Terms.
   - Proper site title, tagline and logo.
   - Fixed category URLs.
   - Delete "Hello world!".
5. **Organisation types expanded** to cover what the owner listed:
   - Central Government
   - State Government
   - PSU
   - Bank / Financial Institution
   - Municipal / Urban Local Body
   - Panchayat / Rural Body
   - Pvt Ltd
   - MNC
   - Society / Co-op / Trust / NGO
   - Education / Research Institutes
   - Defence / Railways (as categories or org types; builder's call)

   Area (Urban / Rural) is shown on each tender and is filterable.
6. **SEO like EJ:**
   - keyword-first titles: `<Org> Tender 2026 – <Work/Item>, <City/State> | Tender Direct`
   - meta descriptions, one H1
   - FAQ, BreadcrumbList, Organization, WebSite schema and suitable tender schema
   - sitemap, internal links via hubs
   - Rank Math for titles, meta and sitemaps
   - fast pages, with JPEG featured images
7. **Tender lifecycle on the same URL:**
   - Open → Closing Soon (≤ 3 days to deadline) → Closed (deadline passed). The theme computes this from `submission_deadline`, so it is always correct without a run.
   - Corrigendum or extension: update the same page, with an "Updated on …" line at the top.
   - Award or result, when published: add an "Awarded to …" section.

## 4. Non-goals (for this project)

- Online bidding, payments, member accounts, saved alerts, email notifications.
- Reels or social-media posting. This can be added later, like EJ's FB share.
- A bulk feed of thousands of thin listings, i.e. approach B/C below. It can be revisited later as a separate project.
- Paid tender-data APIs.

## 5. Anti-goals – this fails even if it "works" if…

- **Any fake, sample or guessed tender is visible on the live site.** The theme's 9 demo tenders are never loaded. A figure not confirmed by the official notice, or by ≥ 2 independent sources, reads "see official tender document".
- **Content is copied from commercial tender aggregators**, such as TenderTiger, Tender247, TendersInfo, BidDetail and similar. Their compilations are protected. They may be used only to *discover* that a tender exists; every fact on our page comes from the official notice or portal.
- **Paid AI or image APIs are called** (OpenAI, Gemini, ElevenLabs, etc.). This is the owner's strict cost rule from EJ, and it applies here too. The theme's Gemini "AI analysis" must therefore stay on its free checklist fallback: no key is set, and the run never sets one.
- **Pages are published without an official source link.**
- **Anything less than 1 year old is deleted.** The EJ retention rule applies: closed tenders stay because they still bring traffic. Items older than 1 year may go to Trash only.
- **Scheduled runs change plugins, themes, settings or users.** Those changes happen only in interactive build sessions.

## 6. Constraints

**Access**
- The scheduled run needs WordPress REST write access to tenderdirect.in.
- Plan: the owner creates a **WordPress Application Password** (admin user). We save it as a network secret for host `tenderdirect.in` with `request_credential`, so the proxy injects it, exactly as for employmentjunction.in. Until then nothing can be published automatically.

**Code location**
- Theme and plugin files live only on the Hostinger server.
- The builder brings both into git (`tender-direct/theme/`, `tender-direct/plugin/`) and deploys changes through the Hostinger connector, with a file upload plus `php -l` before upload, as EJ's `theme-patch/up.sh` does.
- Scheduled runs only touch content.

**Meta via REST**
- `_td_*` meta are not REST-visible today. The builder chooses how to fix this (see 9):
  - register them with `register_post_meta(... 'show_in_rest' => true ...)`, or
  - use the existing `/tenderdirect/v1/ingest` route.

**Official sources** (the scheduled environment has unrestricted internet, as EJ does)
- CPPP / eprocure.gov.in (central). Search and detail pages are captcha-protected, but the "Latest Active Tenders" and "Tenders by Organisation" listings are readable.
- GeM bids (bidplus.gem.gov.in). Bid documents are public PDFs.
- State NIC GePNIC portals (`<state>tenders.gov.in`, e.g. etenders.gov.in, mahatenders, eproc.rajasthan, nprocure for Gujarat).
- PSU, bank and municipal websites' own "Tenders" pages.
- Company "Tenders/EOI/RFQ" pages, plus newspaper tender notices published by the issuer.
- Indian Railways IREPS, defence portals.

Many NIT PDFs are behind a portal login or captcha. The rule for that case is in 7.

**Volume reality**
- India publishes thousands of tenders a day. The engine curates and does not try to mirror everything.
- Runs should finish in under ~45 minutes, like EJ runs.

## 7. Approaches considered and chosen

**A. EJ-style AI engine (chosen by owner, 30 Nov 2026)**
- Scheduled AI runs read official notices and publish a full page per tender into the existing `tender` post type through a JSON-spec → `wp.py`-style publisher.
- Rich, trustworthy pages, good SEO, proven on EJ.
- Volume is limited to ~15–30 pages per run.

**B. Bulk feed via the plugin**
- data.gov.in or a paid API → thousands of rows.
- Thin, duplicate-looking pages. data.gov.in procurement data is stale snapshots, and paid feeds carry cost and licence problems.
- Rejected.

**C. Mix** (full pages for big tenders plus short listing entries for volume)
- More AI work and cost per run.
- Deferred and possibly revisited later.

## 8. Decided parts of the "how"

**Owner decisions**
- Approach A.
- EJ is the template for both the engine and the look.
- Readers are both small and large bidders, and the content covers all tender types.
- The 40/30/30 mix and state rotation were proposed by Claude; the owner did not object.

**Engine**
- New folder `tender-direct/engine/` in this repo, on its own branch. It mirrors EJ:
  - `DAILY_RUN.md` (run procedure)
  - `SEO_PLAYBOOK.md` (format, accuracy, schema, cost and retention rules)
  - `PENDING.md` (follow-ups, e.g. "check corrigendum for X")
  - `td.py` publisher (spec JSON → HTML + meta + terms + featured image → REST; `--update <id>`)
  - `hubs.py` (hub pages, related tenders, Hindi summary)
  - `specs/` (one JSON per tender)
  - `COVERAGE.json` (last state and org type covered, to drive rotation)

**De-dup**
- The key is the portal Tender ID (or the reference_no plus org).
- Before writing, the run lists existing tenders. It updates rather than duplicates.

**Official-document rule**
- Link the official tender PDF when it can be downloaded directly (verify it starts with `%PDF`).
- If the PDF sits behind a portal login or captcha, link the official portal page and the **Tender ID**, and give "how to download" steps for that portal.
- Never mirror a PDF that the portal itself gates.
- Every page has at least one official link.

**Gated portals** (Claude's call)
- The run reads only what is publicly reachable.
- It never solves or bypasses captchas automatically.
- It never logs in to portals with anyone's account.
- Captcha- or login-gated CPPP/GePNIC details are therefore out of reach. The run leans on sources whose documents are openly downloadable:
  - GeM bid PDFs
  - PSU, bank, municipal and company "Tenders" pages with direct NIT links
  - the issuer's own newspaper notices
  - public listing/detail pages of state portals

**Minimum to publish** (Claude's call)
- Publish only when the official notice or official page itself was read and gives at least:
  - org name
  - what the tender is for
  - Tender ID or reference no.
  - last date
  - an official link
- Otherwise skip it and maybe add it to `PENDING.md`. No thin listing-only pages.
- Value, EMD, fee and eligibility are filled when stated, otherwise "see official tender document".
- "Two independent sources" means two non-aggregator sources, e.g. the issuer website + a portal listing, or the issuer website + the issuer's newspaper notice. Aggregators never count as a source.

**Private tenders** (Claude's call)
- The 40/30/30 mix is a soft target. Unfilled Pvt/MNC slots go to government tenders.
- "✔ Official source" for a private tender means the company's own website/procurement page or a notice the company itself published (newspaper/e-paper).

**Plugin `tenderdirect-sync`** (Claude's call)
- Keep it installed.
- Its data.gov.in sources stay unconfigured, and ingest stays disabled unless the builder chooses that write path.
- The public `[tenderdirect_submit]` form is not placed on any page in this project. It already saves submissions as `pending`, never live.

**Schedule and reports**
- A scheduled cloud task every 4 hours, fresh session, publishes directly.
- At the end of each run, a short Hinglish report: published and updated links, and anything blocked.
- Push notification, as for EJ.

**Featured images**
- Rendered locally from an HTML template, as EJ's `featured.html` is, in the Tender Direct brand.
- Org/sector icons or EJ's existing character art where it fits (e.g. engineer, bank, office).
- **No new AI images.**

**Theme**
- Keep and upgrade the existing `tenderdirect` theme. Its post type, filters and data model are already right.
- Restyle it to the premium EJ-like look.
- Fix the `tender_category` rewrite slug (e.g. `/tender-category/<slug>/`) and redirect the old paths.

**One-time setup in the interactive build session (allowed outside scheduled runs)**
- Install Rank Math.
- Close `xmlrpc.php`.
- Set the site title and tagline.
- Create the legal, About and Contact pages and the menus.
- Delete "Hello world!".
- Keep LiteSpeed Cache.

## 9. Left to the builder

- **How meta gets written:**
  - REST-registered meta via a theme update, or
  - the plugin's ingest route.

  Prefer REST + Application Password, to match EJ.
- Exact new field list. Likely additions:
  - tender_id (portal)
  - portal name/URL
  - tender type (Works/Goods/Services/Consultancy/EOI/Auction)
  - bid opening date
  - deadline time
  - area (Urban/Rural)
  - district
  - tender document URL
  - corrigendum notes
  - award info
- Final org-type and category taxonomy terms (keep existing slugs where possible).
- Hub URL scheme and which cities get hubs.
- Featured image template design.
- Homepage layout details within the EJ style.
- Schema type for tender pages:
  - Google has no tender rich result.
  - Avoid invalid types.
  - Keep a single schema source to avoid duplicates, as EJ does.
- Per-portal scraping method (curl vs Playwright, which listings) and the source list in `SOURCES.md`.
- Order of work. Suggested order:
  1. credentials
  2. theme/plugin into git + fixes
  3. publisher + 1 hand-checked tender
  4. homepage + hubs
  5. first full run
  6. schedule

## 10. Needed from the owner

- A WordPress Application Password for tenderdirect.in, saved through the secure credential form, never pasted in chat.
- Contact details to show on the Contact page, and a logo if one exists. Otherwise the builder makes a text logo.
