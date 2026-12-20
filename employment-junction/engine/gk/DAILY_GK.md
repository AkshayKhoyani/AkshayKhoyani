# Daily Current Affairs (GK) – automatic morning post

Runs every morning ~05:15 IST and publishes the **previous day's** current affairs (IST date) on employmentjunction.in.
Example: run on 30 Nov 2026 morning -> post "Daily Current Affairs 29 November 2026".

## Steps
1. `git fetch origin claude/employment-junction-website-p8ywzx && git checkout claude/employment-junction-website-p8ywzx && git pull`
2. D = yesterday's date (IST). If `engine/gk/data/<D>.json` already exists and the post is live, stop.
3. Collect the news of D (use `curl -sL -A "Mozilla/5.0" <url>` – the WebFetch tool cannot reach these hosts; WebSearch works for finding URLs):
   - Daily digests for D, e.g. bankersadda.com "daily-current-affairs-and-gk-updates-<D>", affairscloud, gktoday, jagranjosh, legacyias.
   - Primary sources where possible: pib.gov.in (releases of D), rbi.org.in press releases, thehindu.com / indianexpress.com.
   Pick 12–16 items useful for govt exams (SSC, Railway, Bank, Police, UPSC, State PSC): schemes, bills/laws, RBI & economy data,
   international summits/organisations, defence, science & space, environment, awards, appointments, sports, important days.
   Skip politics gossip, crime, celebrity news.
4. Accuracy rules (most important):
   - Every number, name, date and place must be written on a source page you read. Never fill from memory.
   - Prefer items that appear in 2 sources; if two sources disagree, leave the item out.
   - Static facts (HQ, founded year, Article numbers) only if the source states them or they are textbook-certain.
   - Write in your own words (no copy-paste of sentences). English, simple.
5. Write `engine/gk/data/<D>.json` (format: see the docstring of `engine/gk/daily_gk.py` and `data/2026-11-28.json`):
   items with `cat` from: National, International, States, Economy & Banking, Science & Tech, Defence, Environment,
   Awards & Honours, Appointments, Sports, Important Days; each with `summary`, 2–3 `points`, one-line `exam` point, `source` URL, `source_name`.
   `quiz`: 10 MCQs from these items (4 options, `a` = index of the correct option, `e` = explanation).
6. `cd employment-junction/engine && python3 gk/daily_gk.py gk/data/<D>.json` (publishes the post + updates the hub /daily-current-affairs/).
   Then purge cache: `python3 -c "import wp;wp.req('POST','/wp/v2/menus/56',{'name':'Main Menu Header'})"`.
7. Open the live post once (curl, HTTP 200, title has the date). Commit the JSON and push.
8. Report in Hinglish: post link, number of news items, any problem.

## Rules
- Only add/update: the daily post, its featured image and the hub page. Never change plugins, themes or settings.
- No OpenAI / Gemini. Never re-host copyrighted PDFs. Facts only from sources read in this run.
