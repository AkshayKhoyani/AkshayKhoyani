# Brief: complete book list for each exam (engine/exams/data/<slug>.json → "books")

Goal: every exam page must recommend EVERY relevant, popular book a serious aspirant would buy – not 2–4 books.
These lists drive the exam's "Best Books" page and the Amazon/Flipkart affiliate block (book covers + Buy links).

Edit ONLY the "books" key of your assigned files. Keep every other key byte-for-byte. Write with
`json.dump(d, f, indent=1, ensure_ascii=False)` + trailing newline (the files' current format).

Format (unchanged): "books": [{"subject": "<subject>", "items": [["<Book title>", "<Author (Publisher)>"], ...]}, ...]

Rules
- Cover EVERY subject/paper/stage in the exam's own syllabus/pattern (read the file's syllabus/pattern keys), plus:
  "Previous Year Papers" (2–4 sets), "Practice Sets / Mock Papers" (2–3), and a "Complete Guide" group where good all-in-one guides exist.
- 3–6 books per subject; total 22–40 books per exam (civil-services/PSC exams can go to 45).
- Include Hindi-medium editions as separate items for exams written in Hindi (SSC, Railway, Police, UP/Bihar/MP/RJ/CG PSC, CTET, NDA/CDS GK etc.),
  e.g. ["Samanya Gyan (Hindi)", "Lucent Publications"]. Put "(Hindi)" in the title.
- ONLY real books that are currently sold on Amazon India / Flipkart, with the correct author/publisher. Well-known names:
  Kiran Prakashan, Arihant, Lucent, Disha, Pinnacle, Rakesh Yadav, Neetu Singh (KD Campus), Abhijeet Sharma, MB Publication, Youth Competition Times,
  Agrawal Examcart, Sahitya Bhawan, Oswaal, McGraw Hill, S. Chand, Pearson, Cengage, Wiley, GKP, Spectrum, Tata/ Cengage, Mittal (Kumar Mittal),
  Arun Sharma, Sarvesh Verma, Ramesh Publishing, Upkar, Chronicle, Drishti, Vision, Laxmikanth, Spectrum, Ramesh Singh, Nitin Singhania, Majid Husain,
  Shankar IAS, Lexicon, H.C. Verma, D.C. Pandey, N. Awasthi, O.P. Tandon, M.S. Chouhan, Cengage (G. Tewani), Trueman, MTG, Allen, Physics Wallah, etc.
  If unsure a book exists → leave it out. No fake titles. No year/edition in the title (we search without edition).
- Do NOT add newspapers, magazines, websites, govt reports, or "NCERT (Classes 6–12)" bundles as new items (existing ones may stay).
- Keep existing good items (you may rename the subject to match the syllabus better); remove only clear duplicates.
- Order within a subject: the most-bought / best book first.
- No other files. No git commands. No build/publish scripts. Validate each file with `python3 -m json.tool <file> >/dev/null`.
Report back: per file, number of books before → after and subjects covered (one line per file).
