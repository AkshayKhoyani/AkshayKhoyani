# INDEXING_DIAGNOSIS — employmentjunction.in

**Audit date:** 10 Dec 2026 (IST) | **Scope:** employmentjunction.in only | **Changes made to live site:** none
**Method:** Google Search Console (Page indexing, Sitemaps, Crawl stats, Host status, Manual actions, Security, URL Inspection live tests) + same-origin fetches of the live site from a real Chrome session (headers, HTML, sitemaps, redirects) + Wayback CDX.

---

## 1. Verdict

1. **There is no technical block.** Googlebot can fetch, render and index the pages. Two live tests passed ("URL is available to Google", fetched as smartphone), robots.txt allows Googlebot, there is no noindex anywhere, canonicals point to themselves, host status is healthy now, and there are no manual actions or security issues.
2. **"URL is unknown" for about 1,400 URLs is mostly reporting lag.** The Page indexing report was last updated on **7 Dec** and knows only **190** URLs. Most sitemaps were last read on **7 Dec**. The URL Inspection API shows "No referring sitemaps detected" because Google has not yet processed the sitemaps into discovery. That count will move within days.
3. **The real problem is low crawl demand and the site-level quality signal, not access.** Google has known this site since at least March 2026. In 90 days it made only **638 requests in total (about 9% HTML)**. It indexed **only the homepage**, and it crawled and then dropped 26 URLs. Bulk publishing of templated pages, heavy affiliate blocks, slug churn and AMP duplicate URLs are holding it back.
**Confidence:** high (about 90%) that nothing is blocking access. Medium-high (about 70%) that quality and crawl demand are the main cause, because that judgement is inferred from patterns rather than from any Google message.

---

## 2. Evidence table

| # | Check | Result | Evidence | Pass/Fail |
|---|---|---|---|---|
| 1 | Live test as Googlebot | Passes: "URL is available to Google". Crawled as *Google Inspection Tool smartphone*, page fetch successful, indexing allowed. JobPosting, Breadcrumb and AMP are valid | GSC URL Inspection → Live test, 10 Dec 18:02, on `/jobs/bpsc-aedo-recruitment-2026-.../` and `/mock-test/average-questions-mock-test/` | ✅ |
| 2 | robots.txt | `User-agent: *` Allow: /. Googlebot is not named in any block. Google-Extended and GoogleOther are blocked, which does **not** affect Search | Live `/robots.txt` | ✅ |
| 3 | Host status (90 days) | "Host had problems in the past". robots.txt fetch and DNS are acceptable. One server-connectivity spike around 21 Sep (about 25% failed), fine since then | GSC → Crawl stats → Host status | ✅ (now) |
| 4 | Crawl response codes | 404 41%, 200 39%, 301 14%, 304 7%, 5xx <1%. **No 403 or 429**, so Cloudflare and the WAF are not challenging Googlebot | Crawl stats breakdown | ✅ |
| 5 | What the 404s are | 115 of 155 are `/ads.txt` (AdsBot; it now returns 200). The rest are an old logo `/wp-content/uploads/2025/01/employmentjunction-logo.png`, `/favicon.ico` (still 404), and 2 deleted old posts | Crawl stats → 404 examples (500 rows) | ⚠️ minor |
| 6 | **Crawl volume** | **638 requests in 90 days** (about 7 a day). By type: HTML 9%, Smartphone 8%, Discovery 6%, Refresh 94%. One spike of about 115 around 4–5 Dec, then about 2 a day | Crawl stats chart and breakdown | ❌ very low demand |
| 7 | Response time | Average **1.3 s** for Googlebot. Every HTML page returns `cf-cache-status: DYNAMIC` (no edge cache). Browser fetches took 600–925 ms. HTML is 95–190 KB | Crawl stats; live headers on 24 URLs | ⚠️ |
| 8 | Meta robots / X-Robots-Tag on pages | `index, follow` on all 24 sampled URLs. No X-Robots-Tag header on any page | Live HTML and headers | ✅ |
| 9 | Canonical | Self-referencing, https, trailing slash, on 24 of 24. The AMP version canonicalises to the main URL | Live HTML | ✅ |
| 10 | Trailing slash, http/www | `/exam/ssc-cgl` → 301 → `/exam/ssc-cgl/`. No chains seen | Crawl stats 301 examples; live fetch | ✅ |
| 11 | Page indexing report | Indexed **1**. Not indexed 189: *Discovered – currently not indexed* 163, *Crawled – currently not indexed* 26. Last update 7 Dec | GSC → Pages | ❌ |
| 12 | Crawled-not-indexed URLs | Include **AMP twins** (`/amp/`, `?amp=1`), old slugs that now 301 (`/results/indian-army-agniveer-final-result-2026/` → new slug), hub pages (`/results/`, `/admit-card/`, `/mock-test/`), and URLs crawled in **Mar, Apr and Aug 2026** that were never indexed | Drilldown, 26 rows | ❌ quality/duplicates |
| 13 | Sitemaps in GSC | 13 submitted, all "Success". Most were last read **7 Dec**. Only `ej_admit_card` was read on 10 Dec. Sum of discovered URLs is about 1,495 | GSC → Sitemaps | ✅ (but see 14–16) |
| 14 | **Second, conflicting sitemap system** | robots.txt also lists `/sitemap.xml`, which 301s to `/sitemap.xml/`. That index uses a different generator (`sitemap-pt_*.xml`, and **each child sitemap 301s to a trailing-slash URL**). It **omits all exam and mock-test URLs (536)** and adds 10 `/category/` archives. `/wp-sitemap.xml` also 301s there | Live fetch | ❌ |
| 15 | lastmod honesty | `ej_job`: **all 211 = 2026-12-09**. `ej_exam`: **all 251 = 2026-12-07**. `page`: 258 of 302 on 29–30 Nov. Google ignores lastmod it can't trust | Parsed sitemaps | ❌ |
| 16 | Overlapping sitemaps | `exam-sitemap-upsc-cse.xml` (submitted 29 Nov, not in the index) overlaps with ej_exam/page. The news sitemap's 24 URLs are all also in other sitemaps, which is fine | Parsed sitemaps | ⚠️ |
| 17 | Every URL has an AMP twin | `<link rel=amphtml>` on every page. Both `/amp/` and the legacy `?amp=1` return 200. This doubles the crawl surface, and Google spent crawls on AMP URLs | Live HTML; crawled-not-indexed list | ❌ crawl waste |
| 18 | Slug changes | Old slugs 301 correctly to new ones (3 of 3 tested). But Google's recent crawls hit the **old** URLs, so the 6 Dec slug change reset those pages | Live redirects; GSC examples | ⚠️ |
| 19 | Old root-level posts | `/dsssb-recruitment-2026/` and `/bsnl-senior-executive-trainee-recruitment-2026/` are live (200) and in post-sitemap, alongside the new `/jobs/` structure. Possible topic duplicates | Live fetch | ⚠️ |
| 20 | Template / boilerplate share | Job pages: **28–44%** of sentences are shared with at least half of the other sampled job pages (mainly the Amazon book block). Mock tests: 12–52%. Exam pages: 3–12% (good) | Sentence-overlap test, 7 job, 6 exam and 5 mock pages | ❌ jobs/tests |
| 21 | Affiliate density | Example job page: **33 Amazon links**, a "Best Books (27 books)" block, plus Adda247 and Testbook promos. That is more than the job information itself | Live HTML, BPSC AEDO page | ❌ |
| 22 | Publishing pattern | About 1,400 URLs, most created or modified between 27 Nov and 9 Dec. The known-URL count in GSC jumped from about 35 to 190 on about 30 Nov | lastmod data; Page indexing chart | ❌ "scaled content" pattern |
| 23 | Structured data | JobPosting is valid (datePosted, validThrough 2026-12-31, hiringOrganization, location, salary, openings). **HowTo** schema on job and result pages (Google dropped HowTo rich results in 2023, so it is just noise) | Live JSON-LD; GSC live test "Job Postings valid, non-critical issues" | ✅ / ⚠️ |
| 24 | Internal links | 85–170 internal `<a href>` links per page, crawlable HTML. The HTML site map has 1,563 links. 4 internal links per page are nofollow | Live HTML | ✅ (minor ⚠️) |
| 25 | Language | `lang="en-US"` on every page, even though there are Hindi sections | Live HTML | ⚠️ minor |
| 26 | Manual actions / Security | None / None | GSC | ✅ |
| 27 | Domain history | Same niche on `www.employmentjunction.in` from 2017 to 2019, then a gap. The current site has been live since about Jan 2025 (upload paths) and the GSC property since Mar 2026. **No spam in Wayback** | Wayback CDX + 2019 snapshot | ✅ |
| 28 | Indexing API | Used for /jobs/ (JobPosting) only, which follows the policy | Owner statement; not independently verified | ✅ |

**Not checked (no access from this session):** Cloudflare dashboard settings (Bot Fight Mode, WAF rules), a Googlebot-UA `curl` (the sandbox can't reach the host; GSC live test and crawl-stats codes cover it better), the repo (`slug_map_2026-12-06.json`, mu-plugins), Core Web Vitals (likely "not enough data"), and a full click-depth crawl.

---

## 3. Root causes, ranked by impact

1. **Low site-level quality and trust signal leads to low crawl demand.** Google crawls about 7 URLs a day and indexes none of the ones it crawls, including URLs it has known since March. Sarkari-jobs is one of the most saturated niches in India. About 1,400 templated pages were published within about 2 weeks, job pages are about a third shared boilerplate, and job pages carry 30+ affiliate links. Together these match the pattern Google treats as scaled, low-added-value content. *Inferred: Google doesn't state this directly.*
2. **Crawl budget wasted on duplicates and changing URLs.** Every page has an AMP twin (2 URL forms) and old `?amp=1` URLs. The slug changes on 6 Dec turned freshly crawled URLs into 301s. Old root-level posts duplicate topics in `/jobs/`.
3. **Mixed sitemap signals.** There are two sitemap generators, and the one listed in robots.txt (`/sitemap.xml`) leaves out 536 URLs and redirects every child. Bulk-identical lastmod values make lastmod worthless, and there is one overlapping manual sitemap.
4. **Slow, uncached HTML.** A 1.3 s average with no edge cache on shared hosting causes Google to keep crawl rate low.
5. **Ordinary new-content lag.** The sitemaps were only read on 7 Dec, which explains why 1,400 URLs are "unknown" right now. This part fixes itself.

---

## 4. Fix plan (nothing applied — each needs owner approval)

### P0 — today
| Fix | Steps | Who | Risk | Verify |
|---|---|---|---|---|
| Freeze URLs | No more slug changes or bulk re-saves. Keep all existing 301s | Owner | None | Crawl stats 301 share stays flat |
| One sitemap system | Find the plugin or mu-plugin that serves `/sitemap.xml/` and `sitemap-pt_*` and disable its sitemap module. Make `/sitemap.xml` 301 to `/sitemap_index.xml`. In robots.txt (WordPress part, not the Cloudflare block) keep only `Sitemap: https://employmentjunction.in/sitemap_index.xml` and the news sitemap | Agent drafts the change, owner approves | Low | `curl -I /sitemap.xml` → 301 to `/sitemap_index.xml`; robots.txt has 2 Sitemap lines |
| Remove the overlapping sitemap | GSC → Sitemaps → remove `/exam-sitemap-upsc-cse.xml` (its URLs are already in ej_exam and page) | Owner | None | Sitemaps list shows 12 |
| Honest lastmod | Sitemap generator must output each post's real `post_modified_gmt`. Stop bulk scripts that touch every post | Agent (code), owner approves | Low | ej_job lastmod values spread across real dates |
| Manual indexing requests | GSC "Request indexing" for about 10 hubs only: `/`, `/jobs/`, `/results/`, `/admit-card/`, `/answer-key/`, `/syllabus/`, `/mock-test/`, `/site-map/`, and 2 top exam hubs. Don't spam | Owner | None | Those URLs move to "Crawled" within a week |

### P1 — this week
| Fix | Steps | Who | Risk | Verify |
|---|---|---|---|---|
| Retire AMP | Disable the AMP plugin. 301 `/*/amp/` and `?amp=1` to the canonical URL. Remove `rel=amphtml` | Agent drafts redirect rule, owner approves | Low (AMP brings no ranking benefit now) | `curl -I .../amp/` → 301 to canonical |
| Edge caching | Cloudflare Cache Rule: cache HTML for anonymous visitors, bypass on `wordpress_logged_in*` / `wp-*` cookies, edge TTL 10–30 min, purge on publish (or LiteSpeed Cache + QUIC.cloud) | Owner (dashboard toggle) | Medium (logged-in or cart pages must bypass) | `cf-cache-status: HIT`; GSC average response time falls below 500 ms within 2 weeks |
| Cut affiliate weight on job/result pages | Replace the 27-book, 33-link block with 1 short, exam-specific "prepare with" box (max 3 links). Keep full book lists on `/exam/<slug>/books/` | Agent (template), owner approves | Small affiliate-revenue dip | Shared-sentence ratio on job pages below 15% |
| Reduce repeated boilerplate | Shorten "Final Words", the share box and the author blurb, or render them once in the footer | Agent | Low | Same overlap test |
| Old root-level posts | For each live root-level post that duplicates a `/jobs/` post, 301 it to the `/jobs/` version (redirect, not delete) | Agent lists them, owner approves | Low | No duplicate topics in sitemap |
| Small fixes | Add `/favicon.ico`. 301 the old logo URL to the current logo. Remove HowTo schema. Drop nofollow on internal links | Agent | None | 404 share in crawl stats drops |

### P2 — this month
| Fix | Steps | Who | Risk | Verify |
|---|---|---|---|---|
| Quality over quantity | Pick about 150 strongest URLs (live jobs, top exam hubs) and make them clearly better than aggregators: official PDF link, a vacancy table taken from the notification, real dates, a short Hindi summary. Merge thin near-duplicates (e.g. company "careers" pages, generic mock tests) into stronger pages with 301, **with no noindex and no deletion of posts under 1 year without approval** | Owner + agent | Medium effort | Crawled-not-indexed URLs begin moving to Indexed |
| Steady publishing | 5–15 well-sourced posts a day instead of bulk drops of hundreds | Owner | None | Crawl stats show a rising, steady line |
| Trust (E-E-A-T) | Real About, editorial policy and corrections pages, a named editor with credentials, contact details, and a source line on each post | Owner | None | Manual review |
| External signals | Get the brand mentioned and linked (Telegram/WhatsApp channel, YouTube, education forums, college placement pages). Crawl demand follows links | Owner | None | Referring domains count |
| `lang` attributes | `lang="hi"` on Hindi blocks; consider `en-IN` | Agent | None | HTML check |

---

## 5. Expected timeline and what to watch
- **3–10 days:** the Page indexing report shows about 1,400 known URLs, mostly *Discovered – currently not indexed*. That is expected and is **not** a failure.
- **1–3 weeks:** hubs and some job URLs (helped by the Indexing API) get crawled. The first watch metric is **Crawl stats → HTML requests per day** (now about 0.6 a day).
- **4–8 weeks:** if the P1 and P2 quality work is done, Indexed rises from 1 into the dozens, then hundreds. If after 6 weeks Indexed is still under about 5% and *Crawled – currently not indexed* keeps growing, quality is confirmed as the blocker and P2 has to go deeper.
- **Watch:** Pages → Indexed count; Crawled-not-indexed vs Discovered-not-indexed; Crawl stats total, HTML share, average response time; Performance → impressions.

## 6. Monitoring plan
| When | Re-check |
|---|---|
| Day 3 (13 Dec) | Sitemaps "Last read" refreshed? Page indexing known-URL count above 190? Sitemap and AMP redirects return the right codes (curl) |
| Day 7 (17 Dec) | Crawl stats: daily requests, HTML %, 404/301 share, average response time (target under 600 ms after caching). URL Inspection on the 10 hub URLs |
| Day 14 (24 Dec) | Indexed count, Crawled-not-indexed trend, impressions. Rerun `index_audit.py` (low concurrency) and compare with INDEX_STATE.json |

**Note:** the brief says all sitemaps were downloaded on 10 Dec at 07:53 UTC, but GSC shows "Last read 7 Dec" for 12 of 13 (only `ej_admit_card` shows 10 Dec). Recheck the Sitemaps page before assuming Google has the latest files.
