# Google Search Console – Indexing Request Report

**Site:** https://employmentjunction.in/ (URL-prefix property)
**तारीख:** 10 दिसंबर 2026, शाम ~7:00–7:10 बजे (IST)
**किसने किया:** Claude (आपके Chrome में, आपके GSC login से)
**क्या बदला गया:** सिर्फ़ "Request Indexing" बटन दबाया गया। कोई sitemap, setting, user या Removals tool नहीं छुआ गया।

---

## 1. सारांश (एक नज़र में)

- कुल 12 URLs दिए गए थे। इनमें से **11 पर "Indexing requested" सफल रहा।**
- 12वें URL (`/exam/upsc-cse/`) पर Google ने **"Quota Exceeded"** दिखाया, इसलिए वहीं रुक गए।
- **कल करना है:** `https://employmentjunction.in/exam/upsc-cse/`
- इस समय सिर्फ़ homepage ही Google में indexed है। बाकी hub pages या तो Google को पता ही नहीं हैं, या crawl होने के बाद भी index नहीं हुए।

---

## 2. हर URL का नतीजा

| # | URL | Request से पहले का status | Google का कारण | Indexing requested? |
|---|---|---|---|---|
| 1 | https://employmentjunction.in/ | ✅ URL is on Google | Page is indexed | ✅ हाँ |
| 2 | https://employmentjunction.in/jobs/ | URL is not on Google | URL is unknown to Google | ✅ हाँ |
| 3 | https://employmentjunction.in/results/ | URL is not on Google | Crawled – currently not indexed | ✅ हाँ (दूसरी कोशिश में)* |
| 4 | https://employmentjunction.in/admit-card/ | URL is not on Google | Crawled – currently not indexed | ✅ हाँ |
| 5 | https://employmentjunction.in/answer-key/ | URL is not on Google | Crawled – currently not indexed (Sitemaps: "Temporary processing error") | ✅ हाँ |
| 6 | https://employmentjunction.in/syllabus/ | URL is not on Google | URL is unknown to Google | ✅ हाँ |
| 7 | https://employmentjunction.in/mock-test/ | URL is not on Google | Crawled – currently not indexed (Sitemaps: "Temporary processing error") | ✅ हाँ |
| 8 | https://employmentjunction.in/competitive-exams/ | URL is not on Google | URL is unknown to Google | ✅ हाँ |
| 9 | https://employmentjunction.in/exam-dates/ | URL is not on Google | URL is unknown to Google | ✅ हाँ |
| 10 | https://employmentjunction.in/site-map/ | URL is not on Google | URL is unknown to Google | ✅ हाँ |
| 11 | https://employmentjunction.in/exam/ssc-cgl/ | URL is not on Google | Crawled – currently not indexed | ✅ हाँ (दूसरी कोशिश में)* |
| 12 | https://employmentjunction.in/exam/upsc-cse/ | URL is not on Google | URL is unknown to Google | ❌ नहीं – **Quota Exceeded** |

\* `/results/` और `/exam/ssc-cgl/` पर पहली बार Google ने "Oops! Something went wrong" दिखाया था। यह quota वाला message नहीं था, इसलिए हर एक पर सिर्फ़ एक बार और कोशिश की गई, और दोनों सफल रहे।

**Status का गिनती-वार हिसाब (12 URLs):**
- Indexed: 1 (homepage)
- Crawled – currently not indexed: 5 (results, admit-card, answer-key, mock-test, ssc-cgl)
- URL is unknown to Google: 6 (jobs, syllabus, competitive-exams, exam-dates, site-map, upsc-cse)

सभी URLs पर Discovery में "No referring sitemaps detected" या "Temporary processing error" दिखा। मतलब Google ने आज के sitemaps अभी इन URLs से जोड़े नहीं हैं।

---

## 3. Search Console के आँकड़े (सिर्फ़ पढ़े गए, कुछ नहीं बदला)

### 3.1 Indexing → Pages
| Metric | Value |
|---|---|
| Indexed | **1** |
| Not indexed | **189** (2 कारण) |
| – Discovered – currently not indexed | 163 |
| – Crawled – currently not indexed | 26 |
| Last update | **7 Dec 2026** |

यह report 7 Dec के बाद update नहीं हुई है, इसलिए आज पढ़े गए sitemaps के ~1,400 URLs अभी इसमें नहीं गिने गए।

### 3.2 Indexing → Sitemaps (कुल 12)
| Sitemap | Type | Submitted | Last read | Status | Discovered pages |
|---|---|---|---|---|---|
| /page-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 302 |
| /ej_test-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 278 |
| /ej_exam-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 251 |
| /ej_job-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 211 |
| /ej_result-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 133 |
| /ej_admit_card-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 93 |
| /ej_answer_key-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 92 |
| /ej_schedule-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 59 |
| /ej_syllabus-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 56 |
| /post-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 26 |
| /news-sitemap.xml | Sitemap | 10 Dec 2026 | 10 Dec 2026 | Success | 24 |
| /sitemap_index.xml | Sitemap index | 10 Dec 2026 | 10 Dec 2026 | Success | 0 (index file) |

**कुल discovered pages: लगभग 1,525** (कुछ URLs एक से ज़्यादा sitemap में हैं)।

**ध्यान दें:**
- आज दोपहर (पहले audit के समय) ज़्यादातर sitemaps का "Last read" **7 Dec** था। अब सभी **10 Dec** दिखा रहे हैं, यानी Google ने आज नए sitemaps पढ़ लिए हैं।
- पहले 13 sitemaps थे। अब `/exam-sitemap-upsc-cse.xml` list में नहीं है। इसे इस session में हटाया नहीं गया, शायद किसी और ने या किसी और तरीके से हटाया गया है। इसके URLs पहले से `ej_exam` और `page` sitemaps में हैं, इसलिए इसका हटना ठीक है।

### 3.3 Settings → Crawl stats (पिछले 90 दिन)
| Metric | Value |
|---|---|
| Total crawl requests | **638** (रोज़ ~7) |
| Average response time | **1.3 seconds (1.3K ms)** |
| Last updated | 8 Dec 2026 |

---

## 4. इसका मतलब क्या है

1. **Request indexing से index होने की गारंटी नहीं मिलती।** इससे बस URL Google की "priority crawl queue" में चला जाता है। Crawl आम तौर पर कुछ घंटों से कुछ दिनों में होता है, लेकिन index होगा या नहीं, यह page की quality पर निर्भर करता है।
2. **5 hub pages पहले ही crawl होकर reject हो चुके हैं** ("Crawled – currently not indexed")। इन्हें दोबारा request करने से तभी फ़ायदा होगा जब page में कुछ सुधार हुआ हो। बार-बार request करने से queue में उनकी जगह नहीं बदलती।
3. **अच्छी ख़बर:** सारे sitemaps आज (10 Dec) पढ़ लिए गए हैं। अगले 3–10 दिन में Pages report में "known" URLs की गिनती 190 से बढ़कर ~1,400 के आस-पास होनी चाहिए।
4. **Response time 1.3 सेकंड ज़्यादा है।** इसी वजह से Google कम crawl कर रहा है। इसका उपाय (Cloudflare caching) पिछली report `INDEXING_DIAGNOSIS.md` में दिया है।

---

## 5. आगे क्या करना है

**कल (11 Dec):**
- [ ] `https://employmentjunction.in/exam/upsc-cse/` के लिए Request Indexing करें।
- [ ] आज वाले 11 URLs दोबारा submit **न करें**, क्योंकि इससे कुछ नहीं बदलता।

**13 Dec (3 दिन बाद) देखें:**
- [ ] Pages report का "Last update" 7 Dec से आगे बढ़ा या नहीं, और known URLs की गिनती 190 से ऊपर गई या नहीं।
- [ ] इन 12 URLs में से किसका status "unknown" से "Crawled" या "Indexed" हुआ।

**17 Dec (1 हफ़्ता) देखें:**
- [ ] Crawl stats में रोज़ के crawl requests बढ़े या नहीं, और average response time घटा या नहीं।
- [ ] Indexed count 1 से ऊपर गया या नहीं।

**24 Dec (2 हफ़्ते) देखें:**
- [ ] Indexed vs "Crawled – currently not indexed" का trend।
- [ ] अगर crawled-not-indexed बढ़ता रहे और indexed न बढ़े, तो content quality वाले fixes (P1/P2, `INDEXING_DIAGNOSIS.md` में) सबसे ज़रूरी हैं।
