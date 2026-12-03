# PRO quality bar (added by the owner – applies on top of BRIEF-tools.md)

The owner wants these tools to be clearly better than the best-known competitor sites (iLovePDF, Smallpdf, iLoveIMG) – more capable, faster and nicer to use. Raise the bar:

## Speed
- Lazy-load libraries only when a file is added; start loading pdf.js/pdf-lib as soon as the user hovers/focuses the drop zone (prefetch) so the first action feels instant.
- Thumbnails: render progressively (first visible ones first) with IntersectionObserver; low scale (~0.25–0.35) + devicePixelRatio cap; never block the UI on large PDFs (yield with requestAnimationFrame/setTimeout between pages, or use OffscreenCanvas/worker where simple). Must stay responsive with a 200-page PDF – test with a generated 200-page PDF and record timing (first thumbnail < 1.5 s locally).
- Heavy output work (merging/saving/encoding) shows a real progress bar with page counts and never freezes the page.
- Reuse the loaded PDF document; don't re-parse for every action.

## Power features (competitors usually lack these)
- Drag-and-drop files anywhere on the tool, Ctrl+V paste for images, "Add more files" at any time.
- Undo/redo (Ctrl+Z / Ctrl+Shift+Z) for edits that change state (reorder, rotate, remove, position changes).
- Keyboard: arrows to navigate/move, Delete to remove, Enter to apply, Esc to cancel; visible focus styles; aria-labels on icon buttons.
- Batch where it makes sense (many files at once), and sensible smart defaults (e.g. auto orientation, auto file names like `name-split-1-3.pdf`).
- Big-screen friendly: page preview + options side by side on desktop (≥900px), stacked on phones.
- Zoom (fit / 100% / +/-) on page or image previews where the user interacts with content.
- A clear "Start over" and a final success panel showing what was produced (file names, sizes, pages) with Download again.
- Remember the user's last options in localStorage (wrapped in try/catch).

## Quality
- Output must be exact and lossless where possible (vector text kept, original image data reused when not modified, no needless re-encoding).
- Friendly errors: password-protected PDF, corrupt file, unsupported type, too large for the browser – each with a clear message and next step.
- Polished visuals in light AND dark mode, consistent with the kit; smooth small transitions; no layout jumps.
- Test all of the above (including the 200-page performance test, undo, keyboard and mobile 360px), look at screenshots, and report timings.
