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

See `BRIEF-tools.md` and `BRIEF-pro.md` for the full build brief given to builders.
