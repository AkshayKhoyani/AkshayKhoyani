# Exam Prep hub – data file format (`engine/exams/data/<slug>.json`)

One file = one exam hub at `https://employmentjunction.in/exam/<slug>/` with child pages, built by `engine/exams/build.py`.
Accuracy first: every fact must come from the official notification / official website (put the URLs in `sources`).
Things that change every year (dates, vacancies, fee) are written as "usually …" or "check the latest notification".
All text is original (never copy coaching material). English, simple; Hindi words where natural.

```jsonc
{
  "slug": "upsc-cse",                       // URL: /exam/upsc-cse/
  "name": "UPSC Civil Services Examination (IAS/IPS/IFS)",
  "short": "UPSC CSE",                      // used in titles: "UPSC CSE Syllabus 2026"
  "group": "UPSC & State PSC",              // landing-page group: UPSC & State PSC | SSC | Banking | Railway | Defence | Teaching | Police | Entrance Exams
  "order": 10,                              // sort inside the group
  "body": "Union Public Service Commission (UPSC)",
  "website": "https://upsc.gov.in",
  "tagline": "One line for the hero",
  "about": ["paragraph", "paragraph"],      // what the exam is, which posts, why popular
  "posts": ["Indian Administrative Service (IAS)", "..."],
  "calendar": [["Notification", "usually February"], ["Prelims", "usually late May / June"]],
  "eligibility": {"Qualification": "...", "Age limit": "...", "Attempts": "...", "Nationality": "..."},   // label -> text
  "stages": [                              // selection process, in order
    {"name": "Preliminary Examination", "nature": "Screening (marks not counted in final merit)",
     "papers": [{"paper": "GS Paper I", "questions": 100, "marks": 200, "duration": "2 hours", "negative": "1/3 of the marks of the question", "note": ""}]}
  ],
  "syllabus": [                            // detailed syllabus, paper by paper
    {"paper": "Prelims – GS Paper I", "units": [{"title": "History of India and Indian National Movement", "topics": ["...", "..."]}]}
  ],
  "strategy": {
    "intro": "paragraph",
    "phases": [{"title": "Months 1–3: Foundation", "tasks": ["...", "..."]}],
    "tips": ["...", "..."]
  },
  "books": [{"subject": "Polity", "items": [["Indian Polity", "M. Laxmikanth"]]}],
  "notes": [                               // free study notes – each becomes /exam/<slug>/notes-<id>/
    {"id": "indian-polity", "title": "Indian Polity Notes for UPSC Prelims",
     "intro": "paragraph",
     "sections": [{"h": "Making of the Constitution", "points": ["fact", "fact"]}],
     "quick_revision": ["one-liner", "..."]}
  ],
  "mock_exam_keys": ["upsc-cse-prelims-gs-1"],     // exam_key values from engine/mock/MOCK_INDEX_V2.json (full mocks)
  "mock_topics": ["Polity", "Modern History"],      // topic-wise tests to link (titles before " Mock Test")
  "pyq_keywords": ["UPSC"],                         // previous-year-paper titles containing these words are linked
  "job_search": "UPSC",                             // our latest job/admit card/result posts are searched with this
  "faqs": [["question", "answer"]],
  "sources": ["https://upsc.gov.in/..."],
  "last_checked": "2026-11-29"
}
```

Pages built per exam: hub, `syllabus`, `exam-pattern`, `eligibility`, `preparation-strategy`, `books`, `mock-tests`, and one page per note.
Each exam also gets its own sitemap: `/exam-sitemap-<slug>.xml` (listed in `/sitemap_index.xml`).

## Notes as separate files
`engine/exams/notes/<exam-slug>/<id>.json` – one note per file, same fields as an item of `notes` above plus optional `"order"` (number).
Each note: 6–10 `sections`, each with 5–10 factual `points` (one complete sentence each), and 12–20 `quick_revision` one-liners.
