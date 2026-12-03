# ToolkitForAll – Tool Standards (हमेशा follow करने वाले नियम)

These rules apply to **every new tool and every update** on toolkitforall.com. The owner asked for them to be followed permanently.
ये नियम toolkitforall.com पर हर नए tool और हर update पर लागू होते हैं।

## 0. Ground rules (owner decisions)
- **No API keys, no paid/external APIs.** Tools run in the visitor's browser with open-source libraries. Tools that need an API key are removed, not added.
- **Do not copy competitors' branding.** Same *functionality* as iLovePDF / iLoveIMG / Smallpdf is fine; names, logos, design, text are our own.
- **Goal: clearly better than competitors** – more capable, faster, nicer to use. Claims about "better" must be backed by tests/timings, not guesses.
- Hard/low-quality-without-server tools (Word→PDF, PowerPoint→PDF, AI upscale, translate) are skipped unless the owner decides otherwise.

## 1. Architecture
- Each custom tool = one fragment `tools/<slug>.html` (markup + `<script>`), built by `scripts/build.py` into the post content with the shared kit (`tools/_kit.css`, `tools/_kit.js`). Scripts are embedded as base64 `data:` URIs so WordPress cannot mangle them.
- Libraries only from `https://cdn.jsdelivr.net/npm/<pkg>@<exact-version>/…`, lazy-loaded with `TK.load()`.
- Files never leave the device. If a tool must use the server (old OmniTools plugin tools), never claim it stays in the browser.
- New slugs must not collide with OmniTools plugin handlers (check `/wp-json/omnitools/v1/tools/<slug>/run` returns "Unknown tool").

## 2. Speed (PRO bar)
- Prefetch libraries on drop-zone hover/focus; load only when needed.
- Progressive thumbnails (IntersectionObserver), low render scale, DPR capped; never block the UI. Must stay smooth with a **200-page PDF** / **100 images** / **24 MP photos**.
- Real progress bars for heavy work; reuse parsed documents.

## 3. Power features (PRO bar)
- File shown **on screen** with direct interaction (drag to select like a screenshot, drag to reorder, click to rotate, live preview of watermarks/numbers…).
- Drag-and-drop files anywhere on the tool, Ctrl+V paste for images, "Add more files" anytime, batch processing where it makes sense.
- Undo/redo (Ctrl+Z / Ctrl+Shift+Z), keyboard shortcuts, zoom (fit / +/-), visible focus, aria-labels.
- Desktop (≥900px): preview + options side by side; phones: stacked, **no horizontal overflow at 360px**.
- Remember last options (localStorage in try/catch); success panel with what was produced + Download again + Start over.

## 4. Quality
- Exact and lossless output where possible (vector text kept, unmodified images not re-encoded).
- Friendly errors: password-protected, corrupt, unsupported, too large – each with a next step.
- Light **and** dark mode look right (dark = `.dark` on `<html>`). No emojis in UI.

## 5. Testing (required before publishing)
- Playwright end-to-end with **real generated files**: assert outputs (page count, sizes, pixels/text), no `pageerror`/console errors, 360px width, screenshots reviewed (light + dark), performance timings recorded.
- After publishing: re-test on the live site (desktop + iPhone emulation): tool present, no errors, title/description/FAQ/OG image present.

## 6. Page & SEO checklist (every tool)
- `newtools/<slug>.json`: title, category, Lucide icon, short_desc, intro (70–110 words), 4 how-steps, 4 FAQs (accurate to what was built), seo_title ≤60, meta_description 140–158 (keyword, no double quotes), focus_keyword.
- Theme meta keys: `_ot_meta_title`, `_ot_meta_desc`, `_ot_how_to_use`, `_ot_faqs` (FAQ schema), `_ot_short_desc`, `_ot_icon`, `_ot_category`, `_ot_og_image` (per-tool 1200×630 share image), `_ot_is_new`. Written via the temporary admin-only snippet "TK site API" (activate → use → deactivate).
- When a new tool replaces an old one: trash the old post and add a **301 redirect** (Redirection plugin); update internal links/guides.
- Never show fake ratings/user counts.

## 7. Site infrastructure to keep
- Code Snippets: **"ToolkitForAll SEO enhancements" must stay active** (OG/Twitter tags, meta for home/categories/pages/guides, sitemap cleanup, XML-RPC off, mobile header fix, label fixes). "TK site API" stays **inactive** except while publishing.
- Do not install another SEO plugin (Rank Math/Yoast): the OmniTools theme disables its own SEO when one is active.
- Guides live at `/guides/` (post type `ot_blog`).
- Hosting (Hostinger, WP install id 29841035): server cache ON, Memcached object cache ON, LiteSpeed Cache plugin ON, CDN ON. After big content changes clear caches (Hostinger `hosting_cache_clear` + LiteSpeed purge). Known issue (3 Dec 2026): Hostinger CDN returns `X-Hcdn-Cache-Status: BYPASS` even for static files – check CDN settings in hPanel.

See `BRIEF-tools.md` and `BRIEF-pro.md` for the full build brief given to builders.

## 8. PRO SEO rules (owner request – apply to every tool, guide and update)
Follow Google Search Essentials, the helpful-content system and E-E-A-T. No keyword stuffing, no doorway/thin pages, no fake reviews/ratings, no hidden text, no paid/spam links.

### 8.1 Keyword targeting
- Research real queries from Google Autocomplete (`suggestqueries.google.com`, `gl=in`) for: `<keyword>`, `+ online`, `+ free`, `how to …`, `… for`, `… in`, `… kaise` (Hinglish). Ignore competitor brand queries (ilovepdf, smallpdf, adobe…).
- One **primary keyword** per page (unique across the site – no two pages target the same primary keyword = no cannibalisation) + 3–6 **secondary/long-tail** keywords (sizes like "100kb", "online free", use-cases like "for passport", Indian intents like GST/UPI/Aadhaar where relevant).
- Primary keyword in: SEO title (start), H1 (tool name), first 100 words of the intro, meta description, URL slug, image alt/OG image, at least one FAQ question. Secondary keywords naturally in intro, how-to steps and FAQs. Density stays natural (~0.5–2.5%).

### 8.2 On-page
- Title ≤ 60 chars (keyword first, benefit, brand if it fits); meta description 140–158 chars with a call to action; one H1; logical H2/H3; short paragraphs.
- Content that answers the search intent fully: what it does, how to use (4+ steps), 4–6 FAQs from real long-tail questions, limits stated honestly. Tool first, text below (users come to use the tool).
- Internal links: related tools (theme block), contextual links in intros/guides with descriptive anchors, category hub ↔ tools, guide ↔ main tool. No orphan pages.
- Clean slugs (`/tools/<keyword>/`), canonical on every page, 301 for every renamed/removed URL, no broken links, `noindex` on search/404, XML sitemap without thin types (users, tags, media).
- Images: descriptive alt text, 1200×630 OG image per page, WebP/compressed where possible.

### 8.3 Schema markup (JSON-LD, must validate)
- Site: `WebSite` (+ SearchAction), `Organization` (logo, contactPoint).
- Tool pages: `SoftwareApplication` + `WebApplication` (free offer, isAccessibleForFree, browserRequirements, image, featureList, applicationSubCategory, dateModified), `BreadcrumbList`, `FAQPage` (only real visible FAQs).
- Category pages: `CollectionPage` with `ItemList` of tools + `BreadcrumbList`. Guides: `Article` + `BreadcrumbList`. About/Contact: `AboutPage`/`ContactPage`. Home: `WebPage` + categories `ItemList`.
- Never add `aggregateRating`/`Review` without real user ratings.

### 8.4 Fast loading (Core Web Vitals targets, mobile)
- Targets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1, Lighthouse Performance ≥ 85 where third-party ads allow; measure with Lighthouse (mobile) before/after every major change and record the numbers.
- Theme CSS inlined, non-critical JS deferred, tool libraries lazy-loaded on first use, Google Analytics delayed until interaction (max 6 s), only one AdSense loader, no emoji script, preconnect to cdn.jsdelivr.net, LiteSpeed page cache on, favicon present.
- Do not modify AdSense ad code timing without the owner's OK (policy risk + revenue).

### 8.5 Off-page SEO (owner actions + prepared assets)
- Google Search Console + Bing Webmaster Tools: verify, submit `/wp-sitemap.xml`, request indexing for new pages; IndexNow ping for new/updated URLs.
- Brand profiles with consistent name/URL/description (NAP): GitHub, LinkedIn page, X, Facebook, Pinterest, YouTube (short how-to videos).
- Directory/listing sites for tools (e.g. AlternativeTo, SaaSHub, Product Hunt launch), genuine answers on Quora/Reddit where a tool truly helps, guest posts/HARO-style expert quotes, outreach to "best free PDF tools" list articles.
- Never buy links or use link farms/PBNs, never spam comments/forums.
