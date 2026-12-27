# Brief: NEET / JEE question banks (Phase 3)

Write ONLY your own bank file(s) in `engine/mock/data/bank/`. Do not publish, do not run git, do not run any build script,
do not edit other files. (Building/publishing is done by the lead after review.)

## Format (same as the existing banks, e.g. engine/mock/data/bank/physics.json)
A JSON list of questions:
`{"q": "question text", "o": ["A", "B", "C", "D"], "a": <index 0-3 of the correct option>, "e": "worked solution / explanation", "topic": "<exact unit name below>", "level": "easy|medium|hard"}`
- Exactly 4 distinct options, exactly one correct. No "All of these"/"None of these" options.
- `e` must show the reasoning or the calculation (1–3 sentences; for numericals show the key steps and units).
- Plain text with Unicode (², ³, √, π, °, →, ⇌, Δ, θ, λ, μ). No LaTeX, no images, no "refer to the figure".
- Mix: ~30% easy, ~50% medium, ~20% hard. NCERT class 11–12 level, the kind asked in NEET (and JEE Main for Physics/Chemistry/Maths).
- Write every question yourself. Do not copy questions from coaching books, websites or past papers.

## Accuracy (most important)
- For every numerical question, compute the answer with python (`python3 -c ...`) and make sure the marked option equals it.
  Put the computed value in the solution. Distractors must be plausibly wrong, never accidentally correct.
- For theory questions, use only NCERT-certain facts. If unsure, drop the question.
- At the end, re-read every question once, checking that `a` points at the right option.

## Size and topics
Use the EXACT `topic` strings given in your task (they are wired into the mock-test blueprints). About the number of questions
per unit given in your task. Validate with:
`python3 -c "import json,sys,collections;d=json.load(open(sys.argv[1]));assert all(len(set(map(str,q['o'])))==4 and 0<=q['a']<4 for q in d);print(len(d),collections.Counter(q['topic'] for q in d))" <file>`

Final report: file, total questions, count per unit, and anything you dropped or are unsure about.
