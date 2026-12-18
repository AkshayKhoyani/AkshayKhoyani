# Brief for writing exam hub data files (Phase 2)

You write `engine/exams/data/<slug>.json` files for the free exam-preparation hubs of employmentjunction.in.
Write ONLY your own data files. Do not publish, do not run git, do not edit other files.

## Read first
- `engine/exams/SCHEMA.md` – exact format.
- `engine/exams/data/upsc-cse.json` – a finished example. Match its depth: 3 `about` paragraphs, full `posts`, `calendar`,
  `eligibility`, every stage with papers/questions/marks/time/negative, the FULL syllabus paper by paper (every subject/unit
  in the official syllabus, summarised in your own words), `strategy` (4–5 phases + 6 tips specific to this exam),
  `books` (well-known standard titles only), 7–8 `faqs`, `sources`, `last_checked` "2026-11-29". `notes` stays [].

## Research (accuracy is the top priority)
- Use the OFFICIAL website / latest official notification of each exam. Shell works: `curl -sL -A "Mozilla/5.0" "<url>"`
  (the WebFetch tool may fail on some hosts; WebSearch is fine for finding URLs). Download PDFs to `/tmp/<slug>/` and extract
  text with `pdftotext` if available, else python (`pypdf`), else use the official HTML pages.
- Things that change every cycle (dates, vacancies, fee, cut-offs) → write "usually …" / "as per the latest notification".
- If an official detail cannot be confirmed, write the safe general version – never guess numbers.
- Write in your own words; never copy coaching-site text. English, simple.

## Linking fields
- `mock_exam_keys`: only from this list (full mock tests that exist):
  bihar-police-constable, ctet-paper-1, ctet-paper-2-maths-science, ctet-paper-2-social-studies, delhi-police-constable,
  gpssb-talati-cum-mantri, gsssb-cce-prelims, gujarat-police-lrd, ibps-clerk-prelims, ibps-po-prelims, rrb-alp-cbt-1,
  rrb-group-d, rrb-ntpc-graduate-cbt-1, rrb-ntpc-undergraduate-cbt-1, sbi-clerk-prelims, ssc-cgl-tier-1, ssc-chsl-tier-1,
  ssc-cpo-paper-1, ssc-gd-constable, ssc-mts, up-police-constable, upsc-cse-prelims-gs-1
- `mock_topics`: exact names from: Ancient History, Medieval History, Modern History, Art & Culture, Indian Geography,
  World Geography, Geography, Economy, Banking, Environment, Physics, Chemistry, Biology, Static GK, Current Affairs,
  Constitution & Panchayati Raj, English Grammar, English Vocabulary, Child Development & Pedagogy, NEP 2020,
  Percentage, Profit & Loss, Simple Interest, Ratio & Proportion, Average, Time & Work, Speed Time Distance, Number System,
  Simplification, Algebra, Geometry, Mensuration, Trigonometry, Data Interpretation, Number Series, Coding-Decoding,
  Analogy, Classification, Blood Relation, Direction, Syllogism-free reasoning topics like Order & Ranking, Inequality,
  plus state GK tests: "<State> GK" (Uttar Pradesh GK, Bihar GK, Rajasthan GK, Madhya Pradesh GK, Maharashtra GK,
  Chhattisgarh GK, Haryana GK, Uttarakhand GK, Jharkhand GK, Punjab GK, Delhi GK, …).
- `pyq_keywords`: words that appear in titles of previous year papers for this exam (it's fine if none exist yet).
- `job_search`: short search word for our job posts (e.g. "UPPSC", "SSC CGL").
- `group` and `order` as given in your task.

## Finish
Validate each file: `python3 -c "import json,sys;[json.load(open(f)) for f in sys.argv[1:]]" <files>`, re-read once hunting
for factual mistakes. Final report: files written, official sources used, and every detail you could NOT confirm.
