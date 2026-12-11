# Verifier agent – what the scheduled checker run does (ONCE a day, 18:41 IST, after the daily content run)

Owner's order (6 Dec 2026): the checker is the last line of defence. If the content agent made any mistake, the checker
finds it, analyses it against the official source, FIXES it on the live site and reports. After the checker, no mistake
may remain on the website.

## 1. Setup
`git fetch origin claude/employment-junction-website-p8ywzx && git checkout claude/employment-junction-website-p8ywzx && git pull`
then `cd employment-junction/engine`. Check the API: `python3 -c "import wp;print(wp.req('GET','/wp/v2/users/me?context=edit')['id'])"`.

## 2. Run the checker with auto-fix
`python3 verify/verify.py --fix` – checks every page whose data changed since its last pass (new and updated pages,
admit cards, results, answer keys, syllabus, exam dates, GK posts). It already fixes the safe mechanical errors itself
(schema validThrough ≠ last date, wrong date in SEO title/description, meta vacancies when title + table agree).
First run of the IST day: also `python3 verify/verify.py --days 30 --no-links --fix` (catches pages whose last date has
passed since yesterday and data that went stale).

## 3. Fix every remaining ❌ ERROR yourself (mandatory – none may be left)
For each error in `verify/LATEST.md`:
1. **Analyse**: open the live page and the OFFICIAL source (notification PDF with pdftotext, the board's website; for
   JS sites use Playwright). Decide which value is right. Never guess – the official notice wins; if officials
   published a corrigendum / date extension, use the newest one.
2. **Fix at the source of truth**: edit the spec (`jobs/<f>.json` or `updates/<f>.json`; find it with
   `grep -l '"slug": "<slug>"' jobs/*.json updates/*.json`) and re-publish: `python3 wp.py <spec> --status publish --update <id>`.
   Pages without a spec: fix with the REST API (content / meta) the same way wp.py does, keeping the layout.
   Change EVERY place the wrong value appears (title, summary tiles, overview table, dates table, FAQ, final words,
   SEO title/description, meta `ej_*` fields) so the page is consistent.
3. Typical fixes:
   - Dead official link → find the new official URL (board website, notification page); never link aggregators.
   - Notification link is a web page → find the official PDF; if the board only allows it with a Referer / blocks
     foreign IPs, download it and mirror it (`notif.mirror_pdf`) and link the mirror. If the board truly publishes no
     PDF (HTML-only notice, e.g. Rajya Sainik Board jobs, Petronet LNG openings), add the id to `verify/ALLOW.json`
     under `html_notice` with a one-line reason.
   - Vacancy / date mismatch → official value everywhere; date extended → also add "Latest Update: last date extended
     to …" at the top of the intro.
   - Broken internal link → link the right page (search the site) or remove the link.
   - Placeholder text / empty cells → official value or "see official notification".
4. Re-run `python3 verify/verify.py --id <id>` after each fix until that page shows no ❌.

## 4. Warnings ⚠️ – analyse, fix what is really wrong
- "Not found in official PDF": open the PDF and check the number/date by eye; fix the page if it is wrong. If it is right
  (e.g. corrigendum, total of a table, Hindi PDF) add `{"id": <id>, "check": "<text of the warning>", "why": "..."}`
  to `verify/ALLOW.json` → `pdf_ok` so it is not reported again.
- "Last date has passed": change the title/intro to show the application is closed (e.g. "… – Application Closed,
  Admit Card/Exam Date Soon") and add the next stage if out; never delete the page.
- "not reachable from checker": govt sites often block foreign IPs – fine if a search result / another source shows the
  link is current. Only fix if the link is really wrong.
- "scanned PDF": compare the key numbers by eye (open the PDF images if needed) once; then add to `pdf_ok`.

## 5. Finish
Run `python3 verify/verify.py` once more (must show `"errors": 0`; if an error cannot be fixed – e.g. official site
down – write it in PENDING.md with the reason). Commit + push (`git pull --no-rebase && git push`).
Report to the owner in Hinglish (Roman script), short:
`Checked N pages · auto-fixed X · fixed by analysis Y (list: page – what was wrong → what it is now) · open warnings Z · blocked (reason)`.

Rules: never call OpenAI, Gemini or any paid AI API; never change plugins, themes, settings, menus or users; never
delete content less than 1 year old; never re-host the Employment News PDF; never link aggregators as the official source.
