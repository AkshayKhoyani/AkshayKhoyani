=== TenderDirect Sync ===
Contributors: tradenest
Requires at least: 6.0
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPLv2 or later

Auto-fetches tenders from official/open data sources and imports them into the TenderDirect theme's Tender listings — on a schedule, de-duplicated, with a review queue.

== What it does ==

* Pulls tenders from India's Open Government Data platform (data.gov.in / OGD API) out of the box.
* Ships a generic JSON/REST adapter too, so you can point it at any endpoint that returns JSON — a paid scraper feed, your own worker, or an OCDS "releases" feed — without code changes.
* Maps incoming columns onto the TenderDirect theme's fields (title, reference no., value, EMD, deadline, org type, category, eligibility, documents, contacts…).
* De-duplicates on the tender reference number: re-runs update instead of creating duplicates, and never demote an already-published tender back to draft.
* Auto-classifies org type (Government / PSU / MNC / Pvt Ltd / Society) and category from the title/organisation when the source doesn't provide them.
* Review queue (import as drafts) or auto-publish — per source.
* Runs on WP-Cron at an interval you choose (15 min → weekly), with a "Run now" button and a full import log.

== Setup ==

1. Install and activate the **TenderDirect** theme first (it registers the `tender` post type this plugin fills).
2. Activate this plugin.
3. Get a free data.gov.in API key (sign in at data.gov.in → Profile → APIs) and paste it in **Tenders → Auto-Sync (Fetch) → Settings**. (Or define `TDS_OGD_API_KEY` in wp-config.php.)
4. **Add a source**: pick "data.gov.in", paste a dataset Resource ID (from the dataset's API tab on data.gov.in), and click **Test fetch** to see the columns.
5. **Map** the columns to tender fields (Title is required; Reference No. is strongly recommended for de-duplication).
6. Choose **review queue** or **auto-publish**, pick a schedule, and Save. Use **Run now** to import immediately.

== Notes ==

* data.gov.in is the legal, structured route, but many procurement datasets there are periodic snapshots rather than a live feed. For live central data (CPPP/GeM, which have no public API), add a JSON source pointed at a compliant third-party feed or your own scraper worker.
* Do not point this at a commercial aggregator's site — that's their protected compilation, not open data.
* WP-Cron only fires on site traffic; for precise timing set a real server cron to hit wp-cron.php.

== Changelog ==

= 1.0.0 =
* Initial release: OGD + JSON adapters, mapper, importer with de-dup, scheduler, admin UI, logs.
