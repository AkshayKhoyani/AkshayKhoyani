# TenderDirect Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn tenderdirect.in into an Employment Junction–style tender site. A scheduled AI run publishes one premium page per official tender.

**Architecture:**
- The existing `tenderdirect` theme and `tenderdirect-sync` plugin are brought into git under `tender-direct/`, fixed, and redeployed to Hostinger by a small upload script.
- A Python engine in `tender-direct/engine/` (`td.py`, a copy of EJ `wp.py`) turns a JSON tender spec into page HTML, `_td_*` meta, terms and a locally rendered featured image, and writes them through WP REST. The proxy injects the Application Password.
- `hubs.py` builds state, org, category and closing-soon hub pages.
- A cloud scheduled task runs `DAILY_RUN.md` every 4 hours.

**Tech Stack:** WordPress 7 / PHP 8.3 theme + plugin, Python 3 (stdlib urllib, Pillow), Playwright (pre-installed, image render), pytest, Hostinger file API (TUS upload + filebrowser DELETE).

**Spec:** `docs/superpowers/specs/2026-11-30-tenderdirect-design.md`

## Global Constraints

- Never call OpenAI, Gemini or any paid AI/image API. Featured images are rendered locally from an HTML template.
- No fake, sample or guessed tender is ever visible on the live site. Never load `sample-tenders.csv`.
- Any figure not confirmed by the official notice (or ≥ 2 non-aggregator sources) reads `see official tender document`.
- A page is published only with: org name, what it is for, Tender ID / reference no., last date, ≥ 1 official link.
- Aggregator domains (tendertiger, tender247, tendersinfo, biddetail, tendersontime, bidassist, tenderdetail) never appear as a link or a source.
- Captchas are never solved or bypassed, and there is no portal login.
- Retention: nothing < 1 year old is deleted. Older items may go to Trash only.
- Scheduled runs change content only, never plugins, themes, settings or users.
- WP REST base `https://tenderdirect.in/wp-json`. Send a `User-Agent` header and never an Authorization header.
- SEO title format: `<Org> Tender 2026 – <Work/Item>, <City/State> | Tender Direct`. The title is ≤ 65 chars before the suffix, the meta description ≤ 160 chars.
- Featured images are 1536×1024 JPEG, quality ~82–84.
- Hostinger account `u311135737`, site root `domains/tenderdirect.in/public_html`.

## Review Focus

1. **Deadline time zones and formats.** Notices give `15-12-2026 15:00`, `15/12/2026`, `15 Dec 2026 03:00 PM`. Expect stored ISO `2026-12-15` + `15:00`, and status computed in Asia/Kolkata. The test goes in Task 2 (`test_status_closing_soon_ist`) and Task 4 (`test_parse_deadline_formats`).
2. **Re-running the same tender.** Expect an update in place, matched by `tender_id`, never a duplicate post. Test `test_find_existing_by_tender_id` in Task 4.
3. **Missing money fields.** Expect "see official tender document" tiles and no `₹0`. Test `test_missing_value_renders_placeholder` in Task 4.
4. **Hindi or Devanagari in titles or org names.** Expect a correct slug and image text that does not overflow. Test `test_slug_devanagari` in Task 4.
5. **Old `/category/<slug>/` URLs.** Expect a 301 to the new tender-category URL. This is checked by curl in Task 2, Step 6.

---

### Task 1: Theme + plugin into git, deploy script

**Files:**
- Create: `tender-direct/theme/**` (all 31 files, copied from the server)
- Create: `tender-direct/plugin/**` (all 19 files)
- Create: `tender-direct/deploy.py`
- Test: `tender-direct/tests/test_deploy.py`

**Interfaces:**
- Produces:
  - `deploy.py <local-file> <remote-path-under-public_html>`
  - `deploy.py --theme` uploads every changed file under `theme/` to `wp-content/themes/tenderdirect/`.
  - It runs `php -l` on every `.php` file first and aborts on any error.
  - It reads the upload URL/keys from `TD_UPLOAD_JSON` (a JSON file path written by the interactive session from `hosting_files_generate-upload-url`). The file is never committed.

- [ ] Copy every file with the Hostinger `hosting_files_website-content`. Binary `screenshot.png` cannot be previewed: leave it out and add it to `.gitignore` notes. `sample-tenders.csv` is not copied (never loaded).
- [ ] Test `test_php_lint_blocks_upload`: a temp `.php` with a syntax error makes `deploy.lint()` return False.
- [ ] Run `pytest tender-direct/tests/test_deploy.py`. It should FAIL, then implement, then PASS.
- [ ] Commit: `tender-direct: import theme + plugin, add deploy script`.

### Task 2: Theme data model + URL fixes

**Files:**
- Modify: `tender-direct/theme/inc/meta.php` (`td_fields()`)
- Modify: `tender-direct/theme/inc/cpt.php`
- Modify: `tender-direct/theme/inc/helpers.php`
- Modify: `tender-direct/theme/inc/seo.php`
- Create: `tender-direct/theme/inc/rest.php`
- Create: `tender-direct/theme/inc/lifecycle.php`
- Test: `tender-direct/tests/test_theme_php.py` (runs `php` CLI on small harness scripts with WP stubs)

**Interfaces:**
- Produces:
  - **New meta keys** (all `_td_<key>`, registered with `register_post_meta('tender', …, show_in_rest => true, single => true, type => string, auth_callback => edit_posts)`):
    - existing keys
    - `tender_id`, `portal_name`, `portal_url`, `tender_doc_url`, `tender_type` (Works|Goods|Services|Consultancy|EOI|Auction)
    - `deadline_time` (HH:MM), `bid_opening_date`, `area` (Urban|Rural), `district`
    - `corrigendum`, `award_info`, `updated_note`, `official_source_url`
  - **Taxonomy `tender_category`:** rewrite slug `tender-category`. `template_redirect` 301s from `/category/<slug>/` when `<slug>` is a tender_category term.
  - **`org_type` terms:** ensured by `td_seed_terms_v4()`, keeping existing slugs:
    - Central Government, State Government, PSU, Bank / Financial Institution
    - Municipal / Urban Local Body, Panchayat / Rural Body
    - Pvt Ltd, MNC, Society / Co-op / NGO, Education / Research
    - The old term `Government` is kept and renamed to `Central Government`; slug `government` is unchanged.
  - **Categories added:** Railways, Defence & Security, Water & Sanitation, Roads & Bridges, Electrical, Printing & Stationery, Vehicles & Transport, Facility Management (existing 8 kept).
  - **`td_lifecycle_status( int $post_id ): string`**
    - Returns `Awarded` if `award_info` is set.
    - Returns `Closed` if the deadline has passed (Asia/Kolkata).
    - Returns `Closing Soon` if ≤ 3 days are left.
    - Otherwise returns `Open`.
    - The theme uses it everywhere instead of the stored `status`.
  - **`seo.php`:** schema is one `@graph` (WebPage + BreadcrumbList + FAQPage built from the content's FAQ h3s). The GovernmentService type is dropped. Output is skipped when Rank Math's schema module is on.

- [ ] Tests, in order: `test_status_open`, `test_status_closing_soon_ist` (a deadline of today 23:59 IST at 20:00 UTC gives `Closing Soon`, not `Closed`), `test_status_closed`, `test_status_awarded`.
- [ ] Run. Expect FAIL. Implement. Expect PASS.
- [ ] Deploy with `deploy.py --theme`.
- [ ] Hit `/wp-admin/` once (seeding runs on admin init) through REST, using the authed request `GET /wp-json/wp/v2/org_type?per_page=50`. Expect 10 org terms.
- [ ] `GET /wp-json/wp/v2/tender?context=edit` shows `meta._td_tender_id`.
- [ ] Flush rewrites: add a one-time `td_flush_v4` option check in `cpt.php`.
- [ ] Run `curl -sI https://tenderdirect.in/category/it-software/`. Expect `301` → `/tender-category/it-software/` → 200.
- [ ] Commit.

### Task 3: One-time site setup (interactive only)

**Files:**
- Create: `tender-direct/setup/site_setup.py` (idempotent, REST)
- Create: `tender-direct/setup/pages/*.html` (about, contact, privacy-policy, disclaimer, terms-and-conditions)
- Create: `tender-direct/theme/mu/td-hardening.php` (deployed to `wp-content/mu-plugins/`: `xmlrpc_enabled` → false, remove the `X-Pingback` header)

**Interfaces:**
- Produces:
  - Settings:
    - `title`: `Tender Direct`
    - `description`: `Free tender details from all over India – Govt, PSU, Bank, Municipal, Pvt Ltd & MNC`
  - Pages at `/about/`, `/contact/`, `/privacy-policy/`, `/disclaimer/`, `/terms-and-conditions/`.
  - Menus `primary` and `footer` (term ids saved to `tender-direct/engine/SITE.json`).
  - Rank Math installed and active (`POST /wp/v2/plugins {"slug":"seo-by-rank-math","status":"active"}`), with its schema module left off.
  - "Hello world!" (post 1) moved to Trash. It is a default demo post, so the retention rule doesn't protect it.

- [ ] The Contact page uses only what the owner gives. Until then it shows a contact form placeholder `Email: (owner to provide)`, which is not published. If the owner has not given details, publish Contact with the WhatsApp channel/email left out, plus the "Submit a correction" note and Instagram link only if they exist.
- [ ] Run `python3 tender-direct/setup/site_setup.py`. Run it again: the second run reports `0 changes`.
- [ ] Verify each page returns 200, `/xmlrpc.php` POST returns 403/405, and the homepage `<title>` contains `Tender Direct`.
- [ ] Commit.

### Task 4: Publisher `td.py`

**Files:**
- Create: `tender-direct/engine/td.py`
- Create: `tender-direct/engine/spec.py` (validation + normalisation)
- Create: `tender-direct/engine/specs/_example.json` (structure only, not real data, never published: `"_example": true` blocks publish)
- Test: `tender-direct/tests/test_spec.py`
- Test: `tender-direct/tests/test_render.py`

**Interfaces:**
- Consumes: the Task 2 meta keys and terms.
- Produces:
  - **`spec.load(path) -> dict`** raises `SpecError` on a rule break.
    - Required: `title`, `slug`, `org_name`, `org_type` (one of the 10), `category`, `state`, `tender_id`, `deadline`, `links` (list of `[label, url]` with ≥ 1 official URL), `summary_tiles`, `sections`, `faq` (4–8), `hindi_summary`, `seo{title,description,keyword}`.
    - `links` must not include any aggregator domain.
    - Money values are int rupees or `null`.
  - **`spec.parse_deadline(s) -> (date_iso, time_hhmm|None)`**
  - **`spec.slugify(title) -> str`** (ASCII, ≤ 80 chars, transliterates or drops Devanagari)
  - **`td.render(spec) -> str`**: the EJ-style premium HTML (one inline CSS line `TCSS`), in this order:
    1. Badges
    2. Quick Summary tiles (Tender Value, EMD, Doc Fee, Last Date, Pre-bid, Bid Opening, Portal, Tender ID)
    3. Buttons (Official Tender PDF / Official Portal / WhatsApp)
    4. Intro
    5. Details table
    6. Spec sections
    7. Important dates table
    8. How to bid
    9. Important Links table
    10. FAQ
    11. Hindi summary
    12. Disclaimer
  - When `updated_note` is set, an "Updated on …" line goes at the top. When `corrigendum` or `award_info` is set, a "Corrigendum" or "Awarded to" section is rendered before Important Links.
  - **`td.find_existing(tender_id) -> int|None`** (`GET /wp/v2/tender?search=` is unreliable, so use `meta_key` through a theme REST filter added in Task 2's `rest.php`: `/wp/v2/tender?td_tender_id=<id>`).
  - **CLI:** `python3 td.py specs/<f>.json --status publish|draft [--update <id>]`. Prints `{"id","status","link","media"}`.
  - Status rule: `--update` is implied when `find_existing` finds a match.
  - Rank Math meta is set through `/rankmath/v1/updateMeta`, the same as EJ.
- Tests:
  - `test_parse_deadline_formats`: `15-12-2026 15:00`, `15/12/2026`, `15 Dec 2026 03:00 PM` give `2026-12-15` and `15:00` / `None` / `15:00`.
  - `test_rejects_aggregator_link`
  - `test_rejects_missing_tender_id`
  - `test_missing_value_renders_placeholder`: the HTML contains `see official tender document` and no `₹0`.
  - `test_slug_devanagari`: `"नगर निगम Tender"` gives a non-empty ASCII slug.
  - `test_find_existing_by_tender_id`: urllib is monkeypatched to return `[{"id": 42}]`, so the result is 42.
  - `test_example_spec_never_publishes`

- [ ] Write tests, then FAIL, then implement, then PASS (`pytest tender-direct/tests -q`).
- [ ] Commit.

### Task 5: Featured image

**Files:**
- Create: `tender-direct/engine/featured.html`
- Create: `tender-direct/engine/assets/` (logo SVG/text logo; org-type icon set as inline SVG)
- Modify: `tender-direct/engine/td.py` (add `featured_image(spec, path)`)

**Interfaces:**
- Produces: `featured_image(spec, path) -> None`, which writes a 1536×1024 JPEG.
  - Layout: navy premium background, org-type accent colour, org-type icon, headline (≤ 2 lines, auto-shrink), 3 chips (Value / EMD / Last Date, the last date in red), `TENDER OPEN` sticker, Tender Direct logo.
  - Rendered by Playwright as in EJ.
- [ ] Test `test_featured_image_size`: the output opens with PIL at size `(1536, 1024)`, format JPEG.
- [ ] Look at 3 renders (central, municipal and Pvt Ltd specs) and check that no text overflows.
- [ ] Commit.

### Task 6: First real tender, end to end

- [ ] Find 1 live tender with a directly downloadable official NIT PDF (GeM bid or a PSU tender page).
- [ ] Write `specs/<slug>.json` from the PDF only. Publish it as a **draft**, check the rendered page in a browser screenshot, then publish.
- [ ] Verify:
  - the live URL returns 200
  - the meta shows in the theme's single page
  - the homepage grid count is 1
  - the Rank Math title is set
- [ ] Commit the spec.

### Task 7: Premium front end + hubs

**Files:**
- Modify: `tender-direct/theme/front-page.php`
- Modify: `tender-direct/theme/template-parts/browser.php`
- Modify: `tender-direct/theme/template-parts/tender-card.php`
- Modify: `tender-direct/theme/single-tender.php`
- Modify: `tender-direct/theme/header.php`
- Modify: `tender-direct/theme/footer.php`
- Modify: `tender-direct/theme/style.css`
- Create: `tender-direct/engine/hubs.py`

**Interfaces:**
- **Homepage, top to bottom:**
  1. LIVE strip (`Last update: <relative time of newest tender modified>`)
  2. Counts (live tenders, states covered, org types)
  3. Search bar
  4. "Aaj ke naye tenders" (12 newest)
  5. "Closing soon" (next 3 days)
  6. Org-type tiles (10)
  7. State grid (all states/UTs with count)
  8. Category tiles
  9. Big tenders (value ≥ ₹10 Cr)
  10. The existing filter browser, with an added Area (Urban/Rural) filter and the expanded org types
- **Header menu:** Home, All Tenders, Central, State, PSU, Bank, Municipal, Panchayat, Pvt Ltd/MNC, Closing Soon.
- **Footer:** hubs + legal pages.
- **`hubs.py`** creates or updates pages, idempotent by slug, saved in `HUB_PAGES.json`:
  - `/tenders-in-<state-slug>/` for every state and UT
  - `/closing-soon-tenders/`
  - `/new-tenders-today/`
  - `/big-value-tenders/`
  - Each hub page is a WordPress page whose content is a shortcode `[td_hub state="Gujarat"]`, rendered live by the theme (add `inc/shortcodes.php`), plus an SEO intro paragraph.
  - Related tenders (same state, then same category) are rendered by the theme on single pages, not by hubs.py.
- [ ] Check: Playwright screenshots of the homepage, one hub and one tender at 390 px and 1366 px width. There should be no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`), and both dark and light modes should render.
- [ ] Deploy, run `hubs.py`, curl every hub URL and get 200.
- [ ] Commit.

### Task 8: Engine run docs + first full run + schedule

**Files:**
- Create: `tender-direct/engine/DAILY_RUN.md`
- Create: `tender-direct/engine/SEO_PLAYBOOK.md`
- Create: `tender-direct/engine/SOURCES.md`
- Create: `tender-direct/engine/PENDING.md`
- Create: `tender-direct/engine/COVERAGE.json`

**Content:**
- **`DAILY_RUN.md`**
  - Steps:
    1. git pull the branch
    2. read the playbook + PENDING
    3. pick states/org types from `COVERAGE.json` (rotate, about 40/30/30 soft mix)
    4. discover from `SOURCES.md`
    5. list existing tender_ids
    6. write specs from official documents only
    7. `td.py --status publish`
    8. update corrigenda/awards
    9. `hubs.py` on the first run of the day
    10. update COVERAGE/PENDING, commit, push
    11. Hinglish report
  - Target: 15–30 new or updated pages.
  - The "little news" fallback list goes here: fill gaps on recent pages, award updates, new hub intros.
- **`SOURCES.md`**
  - Per source: URL, how to read it (curl or Playwright), what is public, and the gated parts to skip.
  - Sources:
    - GeM bidplus
    - CPPP latest-active listing
    - each state GePNIC portal
    - IREPS public listings
    - PSU and bank tender pages (SBI, BoB, PNB, NTPC, ONGC, IOCL, BHEL, SAIL, Coal India, NHAI, AAI, BSNL)
    - municipal corporations of the 20 biggest cities
    - companies' own tender/EOI pages
- **`SEO_PLAYBOOK.md`:** the Global Constraints above, plus the page format and title rules.

**Steps:**
- [ ] Do run #1 by hand, following `DAILY_RUN.md` exactly. It should publish ≥ 10 real tenders across ≥ 4 states and ≥ 4 org types. Fix the doc wherever a step was unclear.
- [ ] Create a scheduled task `TenderDirect content run (every 4 hours)`.
  - Cron `CRON_TZ=Asia/Kolkata 41 */4 * * *`, fresh session each fire, push notifications on.
  - The prompt mirrors the EJ content-run prompt: repo + branch, read DAILY_RUN/SEO_PLAYBOOK/PENDING, the cost rule, the "no plugin/theme/setting changes" rule, the retention rule, commit + push, Hinglish report.
- [ ] Commit, push, update PR #7.
