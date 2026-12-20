# Content run – what the scheduled tasks do

Goal: every run adds fresh, accurate tender pages from issuer sources and keeps existing pages current. Target: **20–30 new or updated tender pages per run**, quality first.

## Full-document mode — CURRENT (owner decision, 20 Dec 2026)

The owner restarted posting on 20 Dec 2026: post a lot ("दबा के"), but **every page must be written only after reading the whole tender document, the way Employment Junction pages are written from the full notification.** This overrides the page targets below.

- **Schedule:** the one combined task now runs **3 times a day** (about 08:50, 13:50 and 18:50 IST). This is the owner's maximum: never more than 3 runs a day.
- **Target per run: 30–40 new pages**, every one at the depth standard in `SEO_PLAYBOOK.md` ("Depth standard"). Depth wins over count: if time runs short, publish fewer, never thinner.
- **Read the full document:**
  1. Download every official PDF of the tender: bid document / NIT / RFP, ATC (GeM "additional terms"), BoQ, technical specification, corrigenda. For GeM use `relay.fetch` on the bid PDF and on every document linked inside it.
  2. Check each file starts with `%PDF`, then extract all pages: `pdftotext -layout file.pdf -` (fallback: `pip install pypdf` and read every page).
  3. Read every page. For a scanned PDF with no text, read the page images; skip the tender only if it is unreadable.
  4. Record each document in the spec's `documents_read` as `{"title", "url", "pages"}`.
- `td.py` refuses to create a new page without `documents_read`, 6+ sections, 1,200+ words and the minimum eligibility / documents / how-to-bid points. Fix the spec; never pad it with filler.

## Combined mode (owner decision, 1 Dec 2026): ONE run, 2 times a day — superseded on 20 Dec by full-document mode above

The owner said the hourly runs used too many credits. **Only one scheduled task now runs, twice a day (about 10:50 and 17:50 IST). Never more than 3 runs a day.** The ten slice tasks below are disabled; keep their rules only as reference.

- **Slice name `ALL`.** One run covers every source (GeM through the relay, state and district sites, PSU / bank / institution pages, IRCTC, private and food companies, newspaper ads), all states and all sectors. GeM bids are allowed.
- **Fetch in bulk first, then write.** Start with a few broad listing calls: GeM `gem_bids` pages with the sector search terms below, the IRCTC active-tender table, and 5–8 district / department tender pages from the states with the fewest tenders. Pick the batch, then read the documents and write the specs. Do not explore source by source.
- **Target: 40–60 new pages per run** (quality first), plus updates and corrigenda you see on the way. Stop when the batch is done; do not start a second round.
- **Balance:**
  - Start with the 3 categories and the 5 states with the fewest open tenders (`GET /wp/v2/tender_category?per_page=100&_fields=name,count`).
  - About a third of the pages must be Defence, Railways or Food. Also cover IRCTC, transport and trucks, textiles and the sector rotation below.
- **Files:** follow-ups go in `runs/ALL-pending.md`. Coverage goes in `runs/ALL-coverage.json` (`"states"` and `"sectors"` → last run date).
- **hubs.py:** run it on the first run of each IST day.
- **Commit:** commit your specs and run files, then `git pull --no-rebase && git push`.

## Build-up mode (owner decision, 30 Nov 2026)

Ten scheduled tasks, each on its own **slice**. **Owner slowed posting down on 30 Nov 2026:** each slice now runs **every 3 hours** (staggered so a few slices run every hour), so about a third of the earlier pace. Keep quality first; do not try to make up the volume. The slice is named in the task prompt. Stay inside your slice so parallel runs do not publish the same tender.

| Slice | What | Main sources |
|---|---|---|
| **A – GeM** | Any buyer on GeM: central ministries, PSUs, state departments, universities, hospitals, all states | `relay.gem_bids` + bid PDFs |
| **B – State & local** | State government departments, municipal bodies, panchayat / rural, district offices, all 36 states and UTs | District NIC sites, municipal sites, state department sites, newspaper / e-paper tender ads, the MP / Telangana portals |
| **C – PSU, bank & institutions** | PSUs, banks / financial, education / research, hospitals (govt), tourism corporations, ports, airports, metro | Their own tender pages (Coal India, AAI, ISRO, IITs, AIIMS, SBI, PNB, RBI…), newspaper ads |
| **D – Private & food** | Pvt Ltd, MNC, private hospitals and hotels, food / agri / dairy companies and co-ops, FCI and state civil supplies | Company tender / EOI / vendor pages (Tata Power via Playwright…), newspaper ads, the issuer's own social posts |

- **State groups** (use them wherever a slice names a group):
  - **G1:** Gujarat, Rajasthan, Madhya Pradesh, Chhattisgarh, Goa, Dadra & Nagar Haveli and Daman & Diu
  - **G2:** Maharashtra, Karnataka, Kerala, Tamil Nadu, Puducherry, Lakshadweep, Andaman & Nicobar
  - **G3:** Andhra Pradesh, Telangana, Odisha, West Bengal, Jharkhand, Bihar
  - **G4:** Uttar Pradesh, Uttarakhand, Delhi, Haryana, Punjab, Chandigarh, Himachal Pradesh, Jammu & Kashmir, Ladakh
  - **G5:** Assam, Arunachal Pradesh, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim, Tripura
- **Slices and their states:**
  - **A1:** GeM bids for G1 + G2
  - **A2:** GeM bids for G3 + G4
  - **A3:** GeM bids for G5, plus central ministries with no single state
  - **B1–B5:** state and local tenders for G1–G5 respectively
  - **C** and **D:** all states
  - A tender outside your states belongs to another slice, so skip it.
- **Sector quotas (owner request, 30 Nov 2026): Defence, Railways and Food were missing.** In every run, at least **a third of your new pages** must be in these three categories (`Defence & Security`, `Railways`, `Food & Agriculture`), split between them, as long as your slice has open ones:
  - **A slices:** search GeM with `ba_official_details_minName` = Ministry of Defence, Ministry of Railways, Department of Food and Public Distribution, Ministry of Agriculture and Farmers Welfare, Ministry of Food Processing Industries, and with search terms such as `ration`, `rice`, `atta`, `pulses`, `milk`, `track`, `coach`, `RDSO`, `military`.
  - **B slices:** state police, state civil supplies and warehousing corporations, mandi boards, agriculture / horticulture / dairy departments, ICDS and mid-day-meal food supply, and state metro rail.
  - **C slice:** defence PSUs (BEL, HAL, BEML, BDL, Mazagon Dock, GRSE, GSL, AWEIL, MIDHANI), DRDO labs, MES, CAPFs (BSF, CRPF, ITBP, CISF, SSB, Assam Rifles), Indian Railways zones and divisions (IREPS public listings), RVNL, IRCON, RITES, CONCOR, DFCCIL and the metro rail corporations.
  - **D slice:** FCI, NAFED, NCCF, the state milk federations (Amul/GCMMF, Mahananda, Aavin, Nandini/KMF, Verka, Sudha and others), sugar mills and food companies.
  - Proven GeM veins (30 Nov run, 55 pages): Railways via searches for `Ministry of Railways`, `DRM`, `loco shed`, `OHE`, `wagon`, `LHB` and the zone names. Defence via `army`, `navy`, `air force`, `BSF`, `CRPF`, `ITBP` and Department of Defence Production (MIDHANI, Munitions India, Yantra India). Where the buyer is hidden, take the state from the city after the asterisks in the consignee line. Food via `Ministry of Tribal Affairs` (Eklavya school hostel rations, many states), FCI transport and warehousing, ICAR, prisons, police dog ration, dairy departments and ESIC kitchens. GeM search is full-text, so drop off-sector hits.
  - If `relay.fetch` of a bid PDF returns an HTML page, retry 2–3 times with a 3-second pause.
  - Use the category `Food & Agriculture` for food grains, rations, provisions, dairy, seeds, fertiliser supply, agri equipment and food processing.
- **Cover every sector (owner request, 30 Nov 2026): whatever comes in tenders.** Besides the quotas above, rotate through **all** categories so none stays thin, and track it in `runs/<slice>-coverage.json` under `"sectors"` (category → last run date). Start each run with the 3 categories that have the fewest open tenders (`GET /wp/v2/tender_category?per_page=100&_fields=name,count`). Sectors the owner named:
  - **IRCTC:** catering licences, e-catering, base kitchens, food plazas, Rail Neer, tourist trains, IRCTC office services. Sources: IRCTC tenders page and the IRCTC zones on IREPS / GeM. Use `Railways`, or `Food & Agriculture` for food supply.
  - **Transport & trucks:** truck / lorry / tipper / tanker hiring, goods transport, bus and taxi hiring, vehicle purchase, fleet maintenance, logistics and C&F agents (FCI, Railways, PSUs, state transport corporations). Use `Vehicles & Transport` or `Supply Chain & Freight`.
  - **Textiles & garments:** cloth, uniforms, readymade garments, blankets, bedsheets, khadi, school uniforms. Use `Textiles & Garments`.
  - **Food products:** spices / masala, rice, wheat, atta, pulses, edible oil, cooked food, mess / canteen / catering ("roti sabzi"), tiffin. Use `Food & Agriculture`.
  - GeM search terms that work (30 Nov run, 73 pages):
    - Textiles: `trouser`, `quilt`, `blanket`, `uniform`, `khadi`, `tracksuit`, `linen`, `woollen`, `kurta`, `saree`, `shirting`. `fabric` and `readymade garment` give mostly noise.
    - Spices: `masala`, `turmeric`, `chilli powder` (Army units in many states).
    - Grains: `arhar`, `aata`, `chana`, `besan`, `refined oil`, `mustard oil`, `basmati`.
    - Cooked food: `canteen`, `catering service`, `kitchen`, `diet` (hospital patient diet), `meal` (railway subsidised meals).
  - Plus every other kind: medical, IT, electrical, solar, water, printing, housekeeping / security manpower, consultancy, scrap and e-auctions, hiring of halls, events and advertising.
- **GeM bids belong to slice A.** Slices B–D skip any tender whose ID is a GeM bid number (`GEM/…`), even when the issuer's own site lists it. The A slices (A1–A3) cover them from the bid PDF.
- **Rotate states:** in slices A, B and C, rotate through all 36 states and UTs so each one gets tenders within the first few days. Track this in `runs/<slice>-coverage.json` (state → last run date).
- **Target:** once the site has **1500 published tenders** (`X-WP-Total` header of `GET /wp/v2/tender?per_page=1`), switch to maintenance: about 10 changes per run, focused on updates, corrigenda, awards and new tenders in thin states. Say "TARGET REACHED" in the report.
- **Parallel safety:**
  - Before publishing each spec, `td.py` looks up the Tender ID. Never edit another slice's spec files.
  - Each slice writes follow-ups and coverage only to `runs/<slice>-pending.md` and `runs/<slice>-coverage.json`.
  - Only slice A1 runs `hubs.py`, on its first run of each IST day and whenever a state got its first tender. Slices B–D just list such states in their report.
  - **Git:** commit only your slice's files and your new specs. Then run `git pull --no-rebase && git push`. If the merge conflicts in a file that is not yours, keep the remote version (`git checkout --theirs <file>`), commit and push.

1. **Get the latest engine.**
   `git fetch origin <branch> && git checkout <branch> && git pull`. The branch is given in the task prompt.
2. **Read the rules and follow-ups.** Read `SEO_PLAYBOOK.md` (rules), `PENDING.md` and `runs/<slice>-pending.md`. Do the items whose information is now out.
3. **Check the WordPress connection.**
   `curl -s -A TD-Engine/1.0 https://tenderdirect.in/wp-json/wp/v2/users/me?context=edit` must return 200 (the proxy injects the Application Password). If it returns 401/403, stop and report that the Application Password must be saved again. Change nothing.
4. **List what the site already has.**
   Run `GET /wp-json/wp/v2/tender?per_page=100&status=publish&context=edit&_fields=id,slug,meta` (page through all results) and collect the existing `_td_tender_id` values. Never create a second page for a Tender ID; update the existing one instead.
5. **Pick this run's mix from `runs/<slice>-coverage.json`** (create it if missing).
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
    - Update `runs/<slice>-coverage.json` (last run date per state).
    - Add follow-ups to `runs/<slice>-pending.md` (e.g. "pre-bid on 14 Dec – check corrigendum for X").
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
