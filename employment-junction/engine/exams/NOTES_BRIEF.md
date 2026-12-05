# Brief: free study notes for exam hubs

Write ONLY the note files named in your task, in `engine/exams/notes/<exam-slug>/<id>.json`.
Never run build.py or any other publish/build script, never run git, never edit other files. Keep any scratch/helper
files in your OWN subfolder of the scratchpad (e.g. `scratchpad/notes-<your-topic>/`) – the scratchpad is shared.

## Format (valid JSON, UTF-8) – see engine/exams/SCHEMA.md "Notes as separate files"
```
{"id": "<file name without .json>", "order": N, "title": "...",
 "intro": "2–3 sentences: which exams this helps with and how to use these notes",
 "sections": [{"h": "section heading", "points": ["one complete sentence", ...]}],   // 8–10 sections × 6–10 points
 "quick_revision": ["one-line fact", ...]}                                          // 15–20 items
```
Good examples to match in depth and style: `engine/exams/notes/upsc-cse/indian-polity.json`, `.../indian-economy.json`.

## Rules (accuracy first – lakhs of students will read this)
- Only textbook-certain facts (NCERT / standard-book level). Numbers, years, names and formulas must be exactly right.
  If you are not fully sure of a detail, leave it out.
- Nothing that changes over time (current office-holders, latest counts of districts/sites, current rates, recent
  scheme figures). Explain the concept instead, or say "check the latest figure".
- Formulas: write in plain Unicode (x², √, π, ∫, Σ, ≤, ≥, →). For every worked example or numeric fact you compute,
  check it with python.
- Write entirely in your own words – never copy text from books, coaching notes or websites. English, simple, exam-focused.
- No web fetching is needed; your own standard-textbook knowledge is enough (state GK: only well-established facts).

## Finish
Validate: `python3 -c "import json,sys;[json.load(open(f)) for f in sys.argv[1:]]" <files>`; check section/point counts;
re-read once hunting for factual mistakes. Final report: files, counts, anything left out because you were unsure.
