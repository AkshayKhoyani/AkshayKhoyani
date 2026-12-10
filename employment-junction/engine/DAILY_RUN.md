# Content run – what the scheduled task does (ONCE a day, 15:11 IST)

Goal (owner's order, 10 Dec 2026): **everything genuinely new in the last 24 hours goes on the site in this one run — no minimum and no maximum.**
If 25 new job notifications came out today, publish 25; if 5 came out, publish 5. Same for admit cards, results, answer keys, syllabus and exam dates.
Never pad (no rewrites of old news, no thin pages to reach a number) and never skip a real new official notice to stay under a number.

1. `git fetch origin claude/employment-junction-website-p8ywzx && git checkout claude/employment-junction-website-p8ywzx && git pull`.
2. Read `SEO_PLAYBOOK.md` and `PENDING.md`. Do every PENDING item whose information is now out.
3. Scan everything since the previous run (the last 24 hours) (WebSearch, standard mode; several searches in parallel):
   new notifications, admit cards, results, answer keys, exam dates/schedules, syllabus, date extensions/corrigenda.
4. **Before writing anything**, list what the site already has (titles + slugs) for ej_job, ej_admit_card, ej_result, ej_answer_key, ej_syllabus, ej_schedule
   (`GET /wp-json/wp/v2/<type>?per_page=100&_fields=id,slug,title`). An earlier run may already have published the same item — never duplicate; update instead.
5. Publish **every** new item found in step 3 — all of them, every section (Jobs, Admit Card, Result, Answer Key, Syllabus/Exam Date), one page per official notice (update the existing page if we already have that topic). Spend the time saved from reels on more and better pages, and on updating existing pages (date extensions, admit card/result links added to job pages):
   - Jobs: full spec like `jobs/dsssb-je-mts-2026.json` → `python3 wp.py jobs/<f>.json --status publish`. Always put an `Advertisement No` row (official advt/notification number) and an `Official Website` link in the spec: a NEW job's URL is built automatically as short title + official website + notification number (e.g. `/jobs/uksssc-constable-recruitment-2026-sssc-uk-gov-in-advt-84-uksssc-2026/`) and written back into the spec; existing pages keep their URL (`--update`). wp.py also adds the official website to the end of every title, e.g. `… Posts (sssc.uk.gov.in)` – don't add it yourself.
   - Admit card / result / answer key / syllabus: write `updates/<slug>.in.json` like the existing ones, `python3 updates/make.py updates/<slug>.in.json`, then `python3 wp.py updates/<slug>.json --status publish`. The same URL rule applies to these new pages (short title + official website + advt/CEN number): mention the official website link and the advertisement number (e.g. "Advt No. 05/2026", "CEN 05/2026") in the recruitment/exam row so wp.py can build the URL.
   - **Official notification rule:** every spec needs a `Notification` link that is the official PDF itself (download it and check it starts with `%PDF`). If the board has no direct PDF link, download it from wherever the board publishes it and put the local path in `notification_pdf` — `wp.py` mirrors it to our media library and links every "official notification" mention automatically.
   - Images automatically carry the official Employment Junction logo (`assets/logo.webp`) — never remove it.
   - When an admit card/result/answer key belongs to a job we already have, also add a "Latest Update: … (link)" line at the top of that job's spec intro and re-publish it with `--update <id>`.
6. No reels. (Owner decision 25 Nov 2026: put the whole effort into the website.)
6b. **Saturdays:** update the evergreen page `/employment-news-this-week/` (page id 2336) with the new Employment News issue – top jobs table (org, posts, vacancies, last date, link to our page or official site). Create full job pages for the biggest new ones. Use aggregator lists (e.g. schools360.in/employment-news-of-this-week) for the job list; never re-host the Employment News PDF (copyrighted).
6c. **Verifier (mandatory after publishing).** `wp.py` already runs `verify/verify.py --id <id>` on every page it publishes. After all publishing (and after hubs.py), run `python3 verify/verify.py` – it re-checks every page whose data changed since its last pass (live page, H1/canonical/noindex, broken internal & official links, notification PDF, vacancy count and last date equal in title / overview table / meta / schema / SEO title, expired "Apply Online" pages, numbers vs the official PDF text).
   - Every ❌ ERROR must be fixed in this run (correct the spec → `python3 wp.py <spec> --status publish --update <id>`), then re-run the verifier until it shows 0 errors.
   - ⚠️ WARNINGS: open the official source and fix what is really wrong (date extension, corrigendum, expired page → add "Latest Update"/closed note). Warnings like "not reachable from checker" for a govt site are fine when the link opens in a normal browser.
   - Results show in WP admin → **Verifier** and in `verify/LATEST.md`. Put the error/warning counts in the run report.
7. Run `python3 mock/job_mocks.py --new` first: it builds a job-wise mock test for every new job/syllabus/admit-card post whose exam-pattern table (or a pattern sentence with question counts) can be read, skips exams that already have an exact full mock, and records it in mock/JOB_MOCKS.json. Then run `python3 hubs.py` (takes ~5 min): refreshes the qualification hubs (10th/12th/ITI/Diploma/Graduate/PG), state hubs, the "Related Updates" box on every page and the Hindi summary on every job page. New states get their page automatically. Then add follow-ups to `PENDING.md`. Commit and push.
8. Report (Hinglish, short): published/updated links per section, anything blocked. If nothing new was found, say so in one line.

Retention: never delete anything published less than 1 year ago. Pages older than 1 year may be moved to Trash (not permanently deleted), at most one batch per month, listed in the report.


## When there is little or no new government-job news in this run
Never end a run with nothing done. Pick from this list (top first) until the run has 6–10 useful changes:
1. Update existing pages: date extensions, corrigenda, admit card / answer key / result links added as "Latest Update" on the job page, expired last dates noted.
2. Fill "see official notification" gaps (fee, age, category-wise vacancy) on recent job pages now that official sites are reachable.
3. Add new mock tests: new Reasoning/Maths sectional tests with new generator seeds (answers are computed, always safe), and new full mocks for exams that have open jobs but no full mock yet (add to SECTIONAL / FULL / EXAMS in mock/build_tests.py, run it, then hubs.py). Only add GK/Science/Polity questions to mock/banks.py if they are well-established static facts.
4. Syllabus / exam-pattern pages for open recruitments that do not have one yet.
5. Previous-year cut-off pages for big exams (official figures only).
Then run hubs.py for the changed pages and report.
