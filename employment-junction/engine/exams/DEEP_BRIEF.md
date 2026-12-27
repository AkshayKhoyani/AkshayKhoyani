# Brief: unique deep content for exam sub-pages ("deep" field)

Google crawls but does not index our exam sub-pages (`/exam/<slug>/syllabus/`, `/exam-pattern/`, `/eligibility/`,
`/preparation-strategy/`, `/books/`, `/mock-tests/`) because they look templated: the same headings and boilerplate for
every exam with little text that is specific to that exam. Your job: give every sub-page 450–700 words of genuinely
useful, exam-specific content that a serious aspirant of THAT exam would not find on our other exam pages.

## What you edit
Only the files you are assigned: `engine/exams/data/<slug>.json`. Add ONE new top-level key `"deep"`. Do not change any
other key. Do not publish, do not run git, do not edit any other file.

## Format
```json
"deep": {
  "syllabus":             {"intro": ["para", "para"], "sections": [{"h": "heading", "points": ["...", "..."]}], "faqs": [["Q?", "A."]]},
  "exam-pattern":         { same shape },
  "eligibility":          { same shape },
  "preparation-strategy": { same shape },
  "books":                { same shape },
  "mock-tests":           { same shape }
}
```
Per page: `intro` 2 paragraphs (60–110 words each), `sections` 3–4 (each heading + 4–7 points, a point is 1–2 sentences),
`faqs` exactly 4 (answers 30–70 words). Plain text only (no HTML, no markdown). English, simple and direct.

## What each page must cover (specific to THIS exam – name real papers, sections, posts, numbers)
- **syllabus**: which topics carry the most questions/marks in this exam and why; topic priority list (high / medium /
  low); how the syllabus overlaps between stages/papers of this exam; topics candidates usually skip and should not;
  what changed in the latest notification (only if confirmed).
- **exam-pattern**: what each section/paper actually tests in this exam; how marks become the final merit (qualifying vs
  counted papers, normalisation, interview weight, sectional cut-offs, tie-breaking) as per the official notice; time
  management per section; common mistakes in this exam's format (negative marking maths, OMR/CBT specifics).
- **eligibility**: post-wise / branch-wise differences of this exam; how age is calculated (cut-off date + one worked
  example with real dates of the latest cycle, or "as on <date> given in the notification"); category relaxations;
  attempts; physical / medical standards if any; documents checked at verification; common reasons forms get rejected.
- **preparation-strategy**: a sample daily timetable (for full-time and for working aspirants); first-attempt vs repeat
  attempt plan; the last 30 days plan; how to use previous year papers of this exam.
- **books**: how to use each listed book (which chapters/parts matter for THIS exam, what to skip); reading order;
  what is "enough"; free official resources (NCERTs, official PYQs/answer keys, official websites) relevant to this exam.
- **mock-tests**: when to start mocks for this exam; how many; how to analyse a mock (section-wise); attempt strategy
  per section for this exam's pattern and negative marking; how to use our free tests listed on the page.

## Accuracy (top priority)
- Use the official website / latest official notification (shell: `curl -sL -A "Mozilla/5.0" "<url>"`, PDFs with
  `pdftotext`). The data file's `website`, `sources`, `stages`, `eligibility`, `syllabus` are already checked – build on
  them and stay consistent with them.
- Cycle-specific numbers (dates, vacancies, cut-offs, fees) → say "usually …" or "as per the latest notification"; never
  invent cut-off marks. If a detail cannot be confirmed, write the safe general version.
- Your own words. Never copy coaching-site text. No promises ("guaranteed selection").
- Do not repeat the text that already exists in the file (`about`, `strategy`, `faqs`) – add new information.
- Avoid generic filler that would fit any exam ("stay consistent", "believe in yourself"). Every point should mention
  something particular to this exam.

## Finish
Validate: `python3 -c "import json,sys;[json.load(open(f))['deep'] for f in sys.argv[1:]]" <files>`. Check each page
has 2 intro paras, 3–4 sections and 4 faqs. Final report: files done, sources used, details you could not confirm.
