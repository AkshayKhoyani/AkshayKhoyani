# Fact extraction brief (Employment Junction job pages)

Goal: for each assigned job page, collect VERIFIED facts from the OFFICIAL source so we can add original,
useful sections to the page. You only research and write JSON; you do not edit the website.

Files (dir D = /tmp/claude-0/-home-user-AkshayKhoyani/86c6539b-be5f-5a9a-a5f4-6bbc2850eae1/scratchpad):
- D/deep/<id>_page.txt  : current page text + its meta JSON (line 2) incl. ej_notification_url / ej_apply_url.
- D/pdfs/<id>.txt       : text of the official notification (pdftotext, or Hindi OCR when the PDF was scanned).
- D/pdfs/ocr<id>/p-NN.png : page images of scanned PDFs. OCR is noisy (numbers, dates!) — when a number
  matters and the OCR looks odd, open the PNG with the Read tool and read it yourself.
- If there is no D/pdfs/<id>.txt, find the official notification on the organisation's OFFICIAL site
  (gov.in / nic.in / the org's own domain) via web search/fetch. Download PDFs with
  `curl -sL -A "Mozilla/5.0 Chrome/131" -o D/pdfs/<id>.pdf <url>` then pdftotext -layout.
  For scanned PDFs: `pdftoppm -r 200 -gray -png` then `OMP_THREAD_LIMIT=1 tesseract img out -l hin+eng --psm 6`.
  Never use aggregator sites (sarkariresult, freejobalert, etc.) as a source.

Write D/deep/<id>.json with exactly these keys (use null when the source does not say it; NEVER guess):
{
 "id": <int>,
 "source_url": "official URL you used",
 "org_full": "full official name",
 "org_about": "2-3 plain English sentences: what this body is, which state/ministry it belongs to, where its HQ is (only what the notice/official site states)",
 "state": "state/UT name, or 'All India'",
 "posting_area": "where selected candidates will work, per the notice",
 "advt_no": "...", "advt_date": "YYYY-MM-DD",
 "posts_total": <int>,
 "post_breakdown": [{"post": "...", "count": <int>}],
 "category_breakdown": [{"category": "...", "count": <int>}],
 "pay": {"text": "exactly as notice says", "level": "e.g. Level-3 / Pay Band ... / stipend", "basic_min": <int|null>, "basic_max": <int|null>, "scale_type": "central_7cpc|state_matrix|stipend|other"},
 "age": {"cutoff_date": "YYYY-MM-DD", "min": <int|null>, "max": [{"category": "...", "max": <int>}], "notes": "..."},
 "domicile_rule": "who can apply from outside the state, reservation only for domicile, etc.",
 "education": "...",
 "physical_standards": [{"group": "e.g. Male Gen/OBC", "height_cm": "...", "chest_cm": "...", "run": "..."}] or null,
 "selection_stages": [{"stage": "...", "details": "marks, qualifying/merit, duration"}],
 "exam_pattern": [{"part": "...", "questions": <int|null>, "marks": <int|null>}],
 "exam_duration": "...", "negative_marking": "...", "qualifying_marks": "...",
 "fee": [{"category": "...", "amount": "..."}],
 "key_dates": [{"event": "...", "date": "YYYY-MM-DD or text"}],
 "documents": ["documents the notice asks for"],
 "photo_signature": "specs if given",
 "gotchas": ["3-6 SPECIFIC rules from this notice that applicants commonly miss (e.g. one application only, OTR needed, height certificate, Hindi typing test) — each must be in the notice"],
 "page_errors": ["anything on the current page (<id>_page.txt) that CONTRADICTS the official notice, with the correct value and notice page number"],
 "evidence": [{"fact": "short", "where": "notice page N / URL"}],
 "not_found": ["things you looked for but the notice does not state"]
}

Rules: facts only from the official source; quote numbers exactly; dates as YYYY-MM-DD when exact.
Do not invent salary in-hand, cut-offs, previous-year data or exam dates that are not in the source.
English only in JSON. When done, reply with a 5-line summary: file written, source used, number of page_errors, anything doubtful.
