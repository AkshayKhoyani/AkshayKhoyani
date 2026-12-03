# TenderDirect — WordPress Theme

A free tender-details & listings platform for India, converted from the TenderDirect AI Studio app. Government, PSU, MNC, Pvt Ltd and Society tenders — browse, filter, and read full specs with AI-powered analysis on every listing.

## Install

1. In WordPress admin go to **Appearance → Themes → Add New → Upload Theme**.
2. Upload `tenderdirect.zip` and click **Activate**.
3. On activation the theme auto-creates the *Tender* content type, the 5 organisation types, and the 8 categories, and flushes permalinks.
4. Go to **Settings → Permalinks** and click **Save** once (ensures pretty tender URLs).

## Load sample data (recommended first step)

**Tenders → Import / Sample Data → “Load 9 sample tenders.”**
This inserts nine ready-made demo tenders across all org types so the homepage works immediately. Delete them any time.

## Add your own tenders

**Tenders → Add Tender.** Fill in the title and description, set **Org Type** and **Category** (boxes on the right), then complete the **Tender Details** panel (reference no., value, EMD, deadline, eligibility, documents, contacts, etc.). Publish.

Bulk import: **Tenders → Import / Sample Data → Import your own CSV.** Use the column list shown on that page; multi-value fields (`eligibility`, `documents_required`) separate items with ` | `.

## AI tender analysis (optional)

Works out of the box with a structured checklist fallback. To enable real Gemini analysis:

- **Tenders → AI Settings** and paste a Google Gemini API key, **or**
- add `define( 'TD_GEMINI_KEY', 'your-key' );` to `wp-config.php`.

Endpoint: `POST /wp-json/tenderdirect/v1/ai-summarize`. Model defaults to `gemini-2.5-flash` (filter `td_gemini_model`). Rate-limited to 20 requests/hour per IP.

## The homepage

The homepage is the tender browser (hero + org-type selector + filter bar + grid). It works whether **Settings → Reading** is set to “Your latest posts” or a static page.

## Features

- `tender` custom post type with the full data model (value, EMD, doc fee, state/city, publish/pre-bid/deadline, status, eligibility, documents, contacts, verified, featured, activity counts).
- `org_type` (5) and `tender_category` (8) taxonomies with per-type accent colours.
- Filter bar: keyword, category, state, status, min value, free-details-only, and sort by deadline / value / EMD / recency.
- Single-tender page: spec grid, eligibility, documents, contact card, deadline countdown, print/PDF.
- Class-based **dark mode** (toggle + localStorage + no flash of the wrong theme).
- Per-tender JSON-LD structured data (defers to Yoast/Rank Math if installed).
- Fully responsive; print stylesheet for clean tender PDFs.

## Notes

- Front-end account creation, posting tenders from the front-end, bidding, and saved-alert notifications from the source app are **admin-side** here (you post/manage tenders from wp-admin). Those front-end member features need user accounts + email infrastructure and can be added as a follow-up.
- Tested structurally; run once on a staging site before going live.
