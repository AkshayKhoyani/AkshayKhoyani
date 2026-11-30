# Content run – what the scheduled task does (every 4 hours)

Goal: every run adds fresh, accurate tender pages from official sources and keeps existing pages current. Target: **15–30 new or updated tender pages per run**, quality first.

1. **Get the latest engine.**
   `git fetch origin <branch> && git checkout <branch> && git pull`. The branch is given in the task prompt.
2. **Read the rules and follow-ups.** Read `SEO_PLAYBOOK.md` (rules) and `PENDING.md`. Do the PENDING items whose information is now out.
3. **Check the WordPress connection.**
   `curl -s -A TD-Engine/1.0 https://tenderdirect.in/wp-json/wp/v2/users/me?context=edit` must return 200 (the proxy injects the Application Password). If it returns 401/403, stop and report that the Application Password must be saved again. Change nothing.
4. **List what the site already has.**
   Run `GET /wp-json/wp/v2/tender?per_page=100&status=publish&context=edit&_fields=id,slug,meta` (page through all results) and collect the existing `_td_tender_id` values. Never create a second page for a Tender ID; update the existing one instead.
5. **Pick this run's mix from `COVERAGE.json`.**
   - Prefer states and org types that were covered least recently.
   - Soft mix: about 40% local (municipal / panchayat / state depts), about 30% central / PSU / bank, about 30% Pvt Ltd / MNC.
6. **Discover tenders** from the reachable sources in `SOURCES.md`.
   - Use several WebSearch queries in parallel to find official tender pages, e.g. `"tender notice" site:<org domain>` or `<city> municipal corporation tender 2026 pdf`.
   - An aggregator result may tell you a tender exists; then find it on the issuer's own site.
   - Only take tenders whose last date is at least 2 days away.
7. **Write the specs.** For each tender, read the official notice / PDF, then write `specs/<slug>.json` exactly as `SEO_PLAYBOOK.md` describes.
   - Validate every spec: `python3 -c "import spec; spec.load('specs/<f>.json')"`.
   - Fix the spec until it loads. Never weaken a rule to make it load.
8. **Publish.** Run `python3 td.py specs/<f>.json --status publish`. It creates the page, or updates it when the Tender ID already exists. Check that the printed link returns 200.
9. **Update existing pages.**
   - **Date extensions and corrigenda:** edit the spec (new deadline, `corrigendum`, `updated_note`) and re-publish.
   - **Awards:** fill in `award_info`.
   - **Gaps:** fill "see official tender document" fields once the official source states them.
10. **Refresh hubs.** On the first run of the day (IST), and whenever a new state got its first tender, run `python3 hubs.py`.
11. **Record follow-ups and coverage.**
    - Update `COVERAGE.json` (last run time per state and org type).
    - Add follow-ups to `PENDING.md` (e.g. "pre-bid on 14 Dec – check corrigendum for X").
    - Add what you learned about sources to `SOURCES.md`.
12. **Commit and push** to the branch. If the push is refused, say so in one line and continue.
13. **Report** briefly in Hinglish (Roman script):
    - new pages: title + link, grouped by org type
    - updated pages
    - states covered
    - anything blocked

    If nothing new was found, say so in one line, but first do the fallback below.

## When there are few new tenders

Never end a run with nothing done. Work down this list until the run has 10+ useful changes:

1. Corrigenda, date extensions and awards on existing open tenders. Re-check their official pages.
2. Fill "see official tender document" gaps on recent pages from the official documents.
3. Try sources from the "Also try" list in `SOURCES.md` and record which work.
4. Find tenders in states with no hub yet.

## Never

- Copy from aggregators, solve captchas, or log in to portals.
- Guess a figure.
- Call any paid AI API.
- Change plugins, themes, settings, menus or users.
- Delete anything less than 1 year old.
- Publish a duplicate Tender ID.
