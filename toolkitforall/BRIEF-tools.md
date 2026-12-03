# Brief: building browser-only tools for toolkitforall.com

Working dir: /tmp/claude-0/-home-user-AkshayKhoyani/19c28d96-1418-54f3-b5d4-d1acc1e5e900/scratchpad
DO NOT touch the live website. Only create files in `tools/` and `newtools/`. Do not edit any existing file in `tools/` (other agents work in parallel) — only create your own assigned `tools/<slug>.html` files and `newtools/<slug>.json`.

## How a tool is made
Each tool is ONE HTML fragment file `tools/<slug>.html` = markup + `<script>` blocks. It is embedded in a WordPress page inside `<div class="tk not-prose">` together with a shared CSS kit and JS helper.
- Read first: `tools/_kit.css` (classes: tk-card, tk-grid, tk-row, tk-btn, tk-ghost, tk-full, tk-acts, tk-out, tk-drop, tk-muted, tk-err, tk-ok, tk-tbl, tk-stat, tk-bar, tk-hide, tk-mono, tk-chk) and `tools/_kit.js` (global `TK.copy(text,btn)`, `TK.dl(blobOrString,name,type)`, `TK.esc(s)`, `TK.load(src)->Promise` to lazy-load a script, `TK.drop(el,cb(files))` for a drop zone containing `<input type=file>`, `TK.size(bytes)`).
- Good examples to copy the style from: `tools/image-resizer.html`, `tools/ocr-text-extractor.html` (pdf.js usage + progress bar), `tools/invoice-generator.html` (jsPDF), `tools/qr-code-generator.html`.
- Use ONLY the kit classes plus small inline styles. The page has light AND dark mode (dark = `.dark` class on <html>); use `currentColor`, `var(--ln)` borders and translucent fills like the kit so both modes look right. Must work on a 360px-wide phone (no horizontal overflow; use `.tk-row` grids, `overflow-x:auto` wrappers for wide things, canvases scaled with `max-width:100%`).
- Prefix every element id with a short unique prefix for that tool (e.g. `sg-` for sign-pdf). Wrap all JS in an IIFE. Don't use `localStorage` without try/catch.
- External libraries: load ONLY from `https://cdn.jsdelivr.net/npm/<pkg>@<exact-version>/...` (pinned exact versions). Prefer lazy-loading heavy libs with `TK.load()` when the user first needs them. Suggested: pdf-lib@1.17.1 (`dist/pdf-lib.min.js`, global `PDFLib`), pdfjs-dist@3.11.174 (`build/pdf.min.js` + set `pdfjsLib.GlobalWorkerOptions.workerSrc` to `build/pdf.worker.min.js`), jspdf@2.5.1, html2canvas@1.4.1, pptxgenjs@3.12.0 (`dist/pptxgen.bundle.js`), xlsx@0.18.5 (`dist/xlsx.full.min.js`), diff@5.2.0 (`dist/diff.min.js`), gifenc@1.0.3, @mediapipe/tasks-vision@0.10.14 (models may load from storage.googleapis.com). Verify each URL returns 200 with curl before relying on it.
- NO external APIs, no API keys, no uploads to any server: everything runs in the browser. Files never leave the device.
- No emojis in UI text. Clear labels, helpful empty/error states, progress for slow work, a Download button for every output, sensible file names.

## Build & test (required)
`python3 build.py <slug>` creates `local-<slug>.html` (kit included). Test it with Playwright (`require('playwright')`, chromium.launch() needs no options; file:// URL) using REAL generated sample files (make PDFs with pdf-lib in node or with Python reportlab/PIL if available, images with PIL). For every tool, script a real end-to-end run: load input, run, assert output (download event fired, sizes > 0, page count right, etc.), assert no `pageerror`/console errors, and check `document.documentElement.scrollWidth <= 360` at a 360px viewport. Take one screenshot per tool and look at it. Fix until clean.

## Page content (required) — `newtools/<slug>.json`
{"slug","title" (short H1, e.g. "Sign PDF"), "category" (one of: pdf-tools, image-tools), "icon" (a Lucide icon name, PascalCase, e.g. "PenTool"), "short_desc" (≤160 chars), "intro" (70–110 words, specific, mention it runs in the browser and files are not uploaded), "how" (4 steps), "faq" (4 [q,a] pairs, answers 25–60 words, accurate to what YOU built), "seo_title" (≤60 chars, keyword first), "meta_description" (140–158 chars, keyword, no double quotes), "focus_keyword"}.

Report back: per tool – what it does, libraries + versions, test evidence (what you asserted), any limitations.
