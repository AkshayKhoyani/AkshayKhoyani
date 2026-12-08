# Finance Junction: roz ka schedule (scheduled tasks isi file ko follow karte hain)
User ka order (27 Nov 2026). Repo `AkshayKhoyani/AkshayKhoyani`, branch `claude/finance-videos-pz24zv` (sirf isi par push).

## Schedule (IST), user ka order 29 Nov 2026: shaam 5:30 + 8:30 ki jagah EK lambi 7 PM reel
| Slot | Run shuru | Post (lagbhag) | Reel |
|---|---|---|---|
| A (combo) | Mon–Thu 6:11 PM | ~7:00 PM | **"Aaj kya hua + Kal kya hoga"** (neeche format). FII/DII ~6 PM aa jata hai, wo bhi daalo |
| W | **Friday 6:41 PM** (user 29 Nov) | **~7:30 PM** | **"Agle hafte ke dhamake"** (sabse hit format, 27 Nov wala 61K views): hafte ka recap (Friday close + hafte ka badlaav) + agle hafte ki zaroori dates. Friday ko A combo NAHI banta, ye hi us din ki reel hai. Sunday ko kuch nahi |
| I (IPO) | **Saturday 6:11 PM** (user 29 Nov) | ~7:00 PM | **"Agle hafte ke IPO"**: agle Mon–Fri khulne/band hone wale mainboard IPO (format neeche). |
| D (Dividend) | **Sunday 6:11 PM** (user 29 Nov) | ~7:00 PM | **"Is hafte Dividend, Bonus aur Split"**: agle Mon–Fri ki record/ex-date wale corporate actions (format neeche) |
| B (8:30 PM) | BAND (A combo mein mil gaya) | | |
| N, subah, dopahar | BAND | | user baad mein batayega |

> **Slot W trigger ka prompt** "Sun 8:30" likhta hai, par ab wo Friday 7:30 PM par chalta hai; is file ka format sahi hai.
> **Slot A trigger ka prompt purana hai** (5:30 PM, "30-45 sec, aaj ka close"). Wo ab is file ke 29 Nov wale combo format se override hota hai: PART 1 + PART 2 (brokerage) + PART 3 (kal ka plan), 75–100 sec. Agar prompt aur ye file alag kahein, to ye file sahi hai.

> **OVERRIDE 7 Dec 2026 (Mon), user ka order 6 Dec:** is din A combo (market news) reel NAHI banegi. Uski jagah explainer reel: **"Reliance kitna bada hai?"** (Mukesh Ambani ki Reliance Industries: kaun kaun si companies, kya kaam, profit kahan se, kitni badi). Folder `videos/daily/2026-12-07/01-reliance-kitna-bada/`. Post ~7 PM. Agle din (8 Dec) se normal A combo wapas.

### 3D duniya (user 30 Nov 2026)
Mon–Thu A combo reel ab **Trading Floor** duniya mein banegi: spec.json mein `"world": "floor"` (realistic layer apne aap lagta hai; `videos/styles/3d-worlds/README.md`). Baaki slots (W, I, D) abhi purane city look mein, jab tak user na bole.
Realistic render lamba hai, isliye A trigger ab **6:01 PM** par chalta hai (user: reel 7:00–7:15 tak live). Time-table:
- 6:01–6:30: research. Market close data + 6:30 tak ki khabrein (FII/DII provisional ~6 PM). 6:30 ke baad nayi khabar mat jodo.
- ~6:30: script + voice + amp + music.
- 6:30–6:58: render **sirf is command se**: `GL_SCALE=0.6 node engine/render3d.js <dir> --workers 4` (45s ≈ 12 min, 90s ≈ 24 min). Pehle 2-3 frame ka --preview zaroor dekho.
- Phir compress (20 MB se kam, jsDelivr ke liye): `ffmpeg -i in.mp4 -c:v libx264 -crf 27 -preset medium -c:a copy -movflags +faststart out.mp4`.
- 7:00–7:15: commit + push + ig_post.py --publish. Reel 80 sec se lambi mat banao (render time).

### A combo reel ka format (75–100 sec, lambi chalegi; videos/daily/FORMATS_TV.md dekho)
### I: Saturday IPO reel ka format (example: videos/daily/2026-11-29/ipo-is-hafte/, 542 views/35 min, 7 saves; avg watch sirf 8.5s)
- Agle hafte (Mon–Fri) khulne ya band hone wale **mainboard** IPO, har ek: naam, 1 line kaam, open–close date, price band, 1 lot (shares + ~₹), issue size, listing date. SME sirf tab jab koi bahut bada ho (1 line).
- Har number 2 sources: Chittorgarh (chittorgarh.com/ipo/...) + IPO Watch (ipowatch.in/mainboard-ipo-2026/) ya NSE/BSE ya badi news site. Sirf 1 source mile to wo field mat dikhao.
- Dates aane baaki wale bade IPO: aakhri card "Line mein: ..." (sirf naam).
- GMP KABHI nahi (SEBI advisory 23 Nov 2026). "Apply karo / listing gain" nahi. Har frame: "RHP padho · Not investment advice".
- Watch time badhane ke liye: hook mein count + "aakhri wala sabse bada/khaas hai" (sirf jab sach ho), har card ~4–5s, counter "1/5", sabse bada/charchit IPO aakhri mein.
- 0 mainboard IPO ho to SME ki 3–4 badi + "line mein" wali chhoti reel; woh bhi na ho to skip + report.

### D: Sunday "Dividend · Bonus · Split" reel ka format
- Agle hafte (Mon–Fri) ki **ex-date/record date** wale corporate actions: dividend (₹ per share), bonus (ratio jaise 1:1), stock split (₹10 → ₹2 face value), rights. 5–7 sabse jaani-maani companies (Nifty 500 pehle; badi PSU/blue-chip ko upar). Har card: company + NSE code, kya mil raha hai, ex-date (din + date).
- Sources (2 chahiye): weekly news lists ("stocks trading ex-dividend/bonus/split next week": Business Standard, Economic Times, Moneycontrol, BusinessToday, Zee Biz) + company ki exchange filing / NSE-BSE corporate action page. Ek hi source mile to wo company chhodo. Automated NSE/BSE API scraping mat karo; public pages/news padho.
- Ek seekh line hamesha: "India mein T+1 hai, isliye ex-date aur record date aksar ek hi din. Ex-date ke din share ka bhaav lagbhag dividend jitna adjust ho sakta hai." (bonus/split mein bhaav ratio se adjust hota hai, value nahi badhti.)
- Mana: "dividend ke liye kharido", "free paisa", yield ka laalach, prediction. Har frame "Not investment advice".
- Hook example: "Agle hafte 6 companies paisa baant rahi hain! Aakhri wali mein 1:1 bonus." (sirf sach ho to)
- Kam se kam 3 na milen to skip + report.

#### HOOK (0–2 sec), sabse zaroori (A combo aur W dono)
Niyam: pehle frame se hi bada text + awaaz, koi logo/intro nahi. Bola hua hook max ~8 shabd. Usme ek **asli number ya date** + ek **khula sawaal (open loop)** ho, jiska jawab reel ke end mein mile. Screen ka bada text = hook ke 3–5 shabd.
Din ke hisaab se hook chuno:
1. **Bada move (Nifty/Sensex ±1% se zyada):** shock number pehle. "Sensex 989 point dhadaam! Aur 2 December ko ek aur dhamaka..."
2. **Kal bada event (RBI, Fed, GDP, bada result, expiry):** event pehle. "Ruko! 2 December ko market se pehle ye jaan lo."
3. **Shaant din:** ulta sawaal. "Market aaj chup kyun tha? Asli khel 2 December ko hai."
4. **W weekly:** number + dhamake count, jaisa viral reel: "Agle hafte market mein 4 bade dhamake! Pehla 7 December ko hi."
Open loop zinda rakho: "aakhri wali khabar sabse badi hai", "teesra point miss mat karna". Har chapter card par chhota counter ("2/5").
Mana: jhootha darr ya lalach ("crash aane wala hai", "paisa double"), bina source ka number, prediction. Shock sirf sach number se.
Chapter cards screen par ("PART 1: AAJ KA HISAAB" / "PART 2: BROKERAGE KI RAAY" / "PART 3: KAL KA PLAN") taaki viewer ko pata rahe aage kya aa raha hai.
- PART 1 (aaj ka hisaab, us din ka close): Sensex/Nifty close + %, Bank Nifty/midcap, sabse upar/neeche sector, 2–3 top gainers/losers, girne/chadhne ki 2–3 wajah, FII/DII provisional (2 sources milein to).
- PART 2 "BROKERAGE KI RAAY" (user 29 Nov; rapid-fire reel ka content yahan): 3–4 companies, har card ~4 sec. Card par: company ka naam + NSE code badge, brokerage firm ka naam (sirf text, asli logo NAHI), raay (Buy hara / Neutral-Hold grey / Sell-Reduce laal), target (sirf screen par), report date, aur **1 line wajah** jo report/news mein likhi ho (jaise "naye orders", "margin dabav"), khud ki banayi wajah nahi.
  Chunav: sirf Nifty 100; report pichhle 1–3 trading din ki; source Business Standard Research Reports (business-standard.com/markets/research-report) ya 2 badi news sites; Buy ke saath kam se kam 1 Neutral/Sell (sab Buy nahi); pichhle 7 din mein dikhayi company repeat nahi (LOG.md); NSE code Yahoo .NS se verify. Example data: videos/daily/2026-11-29/brokerage-ki-raay/CONTENT.md.
  Voice: "Tata Steel par Emkay ki raay Buy, wajah naye orders." "Kharido/becho", upside %, "paisa banega" kabhi nahi. Is part ke har frame par: "Brokerage ki raay hai, hamari salah nahi · Not investment advice · Source: <naam>, <date>".
- PART 3 (agle trading din ka plan, uski DATE bolo): results, economic data (India + US/global, IST time ke saath), RBI/Fed/IPO/expiry/F&O ban, 2–3 bade stocks in news (sirf khabar).
- **GALTI 30 Nov (user ne pakdi): "kal ka plan" khaali tha.** Usme GDP (us din ki khabar), MSCI (us din lagu) aur 4 Dec RBI daala, agle din ka kuch nahi. Ab PART 3 ka niyam:
  - Kam se kam **3 cheezein jo SIRF agle trading din (date ke saath) hongi**, har ek ke saath time/IST jahan ho: India data (1 tareekh: auto sales, GST, PMI; jo sach mein us din aaye), US/global data IST time ke saath, IPO khulna/band/listing, bade results, F&O ban/expiry, 2–3 stocks in news (sirf khabar).
  - Us din ki khabar (jaise aaj aaya GDP) PART 3 mein nahi; wo PART 1 mein "aaj market band hone ke baad aaya" ke roop mein.
  - Har item ke liye chhota "dhyan kyun" (1 line, prediction nahi). PART 3 ko kam se kam ~20 sec do; Part 1 chhota karo agar zaroori.
  - Kuch na mile to bhi khaali mat chhodo: agle din ke din-bhar ke events dhoondo (NSE/BSE corporate announcements, IPO calendar, economic calendar). Sirf aage ki tareekh (4 Dec RBI jaisi) "aage" line mein ek baar, mukhya item nahi.
- 7 PM par US market abhi khula nahi (8 PM IST khulta hai) aur subah ka GIFT Nifty abhi nahi pata. Isliye "kal market upar/neeche khulega" KABHI mat bolo. Sirf "aaj raat US mein ye data aayega" jaise events.
- Agle din chhutti ho to PART 3 = agla trading din (date ke saath). Friday ko combo nahi, W weekly.
- NSE aaj band tha: PART 1 skip, sirf PART 2 + 3. Nayi brokerage report na mile to PART 2 skip (purani mat dikhao).
- Levels/targets/kharido-becho/prediction kabhi nahi.

**Timing review (har Sunday W run ke saath):** `GET graph.facebook.com/v21.0/17841415627923533/media?fields=timestamp,like_count,comments_count` se
pichle 2 hafte ke posts ka IST time vs likes/comments dekho. Koi slot lagatar kam chale aur doosra time behtar dikhe, to LOG.md mein likho aur final report mein user ko suggest karo (trigger khud mat badlo).

Har run sirf apne slot ki EK reel banata hai. Mon–Thu: 7 PM combo. Friday: 7:30 PM weekly W. Sat/Sun: market reel nahi.

## Instagram handle (user 1 Dec 2026)
- Caption, pehla comment aur screen text mein account hamesha **@financejunction.in** likho. "@FinanceJunction" ya sirf "Finance Junction" (bina .in) KABHI nahi, wo kisi aur ka hai. Voice mein "Finance Junction follow karo" chal sakta hai.
- Story 60 sec se lambi nahi jaati (Graph API 2207032). Reel 60s se lambi ho to story ke liye `-t 59.5` wala cut push karke alag se story daalo.
- Post hone ke baad caption API se nahi badalta (Graph API: Unknown method), isliye post se pehle caption.txt mein handle check karo.
- Comment pin aur "@mentions kaun kar sakta hai" setting API se nahi hote; user app se karta hai.

## Har reel ke steps
1. `git pull`; `cd videos/engine && npm install` (pehli baar).
2. Research: internet ab khula hai. Official pages (RBI, MoSPI, PIB, BSE) aur badi news sites seedha padho; jo site block kare use chhod do, doosra source lo. Index closes: Yahoo Finance chart API (query1.finance.yahoo.com) + 1 news site se match. Har number SOURCE RULES ke hisaab se. Closing data market band hone ke **baad** lo.
3. Folder `videos/daily/<YYYY-MM-DD>/<NN-slot-slug>/` mein **NEWS CITY template** se reel banao: `videos/engine/NEWSCITY.md` padho, example `videos/daily/2026-11-27/04-agle-hafte-4-dhamake/`.
   - Theme: hamesha NEWS CITY (3D city + gates + Junction Bhai cartoon). Purani 2D "reelkit"/evergreen theme mat use karo.
   - Voice: **Bunty** (`7b9mYhmnp0y2qSH1FnBL`, `eleven_v4`, emotion tags). Script chhota: kul TTS text ~350–450 characters (ElevenLabs Starter: 30k/month).
     Pehle quota check: `curl -s https://api.elevenlabs.io/v1/user/subscription -H "xi-api-key: proxy-injected"`. Agar (limit − count) < 1500 to `voice.py --silent` (bina awaaz, text + music) aur report mein batao.
   - 30–45 sec. Pehle 2 sec mein sabse badi baat (number/shock). Date bolo ("27 November"), "aaj/kal" nahi. End: aasaan comment sawaal (1/2/3 ya emoji) + "Finance Junction follow karo".
4. Preview PNG dekho, theek karo, final MP4, freezedetect check, MP4 < 20 MB.
5. `SOURCES.md` + `caption.txt` (pehli line hook, data bullets, comment sawaal, "Not investment advice. Sources: ...", 8–10 hashtags) reel folder mein.
6. Commit + push. Phir **Instagram par seedha post** (user ne is session mein bhi 1 Dec 2026 ko khud kaha: "roz publish kar dena, permission ke liye mat rukna") + pehla comment (pin user app se karta hai) (user ne har reel ke liye approval hata diya hai):
   `cd videos && python3 engine/ig_post.py <videos/... mp4 path> <caption.txt> --publish` (ye reel ke saath story bhi daalta hai; user ki request 28 Nov). Error 2207076 aaye to 2 min baad ek baar retry.
7. `videos/daily/LOG.md` mein ek line (slot, reel, IG link, voice/silent, dikkat). Commit + push.
8. Final message Hinglish mein: kaunsi reel, IG link, koi dikkat.


## ElevenLabs SAFETY (28 Nov 2026: ElevenLabs ne "Fraudulent, predatory" warning email bheja)
Wajah ka andaaza: skit ki line "₹1 lakh se har mahine ₹40,000" jaisi paisa-guna-karne wali baat, jo automated filter ko scam/get-rich-quick jaisi lagi.
Repeat violation par account suspend ho sakta hai, isliye VOICE (TTS) text mein ye KABHI mat daalo:
- Paisa double/guna karne, pakka/fixed munafa, "har mahine ₹X kamao" jaise daave. Numbers zaroori hon to "maan lo / example" ke saath, aur bade claims sirf SCREEN par likho, voice mein nahi.
- Scammer ki zubaan: "OTP batao", "paise bhejo", "account band ho jayega", dhamki, kisi ko dhokha dene ke steps. Scam reels mein voice sirf narrator / victim / Junction Bhai ki ho; scammer ki baatein screen par text bubble mein.
- Loan/udhaar se darana ya kisi ko pressure dena.
Shak ho to line ko neutral, educational tone mein likho ("Business mein paisa ghoomta kaise hai?").

## Engagement (user 7 Dec 2026, NAYA niyam)
Like/Follow/Repost/Save ab **sirf ek jagah**: neeche ek fixed animated action bar (`engine/actionbar.js`, NEWS CITY mein apne aap). Instagram UI ki taraf alag-alag jagah pointers (engage.js) BAND. Custom scene mein: `actionBar(ctx, t, { start: 2.6, end: total - 1.5, ctaStart, y: 1690 })`, captions us bar se upar rakho.

## (PURANA, ab band) Engagement pointers (user request 29 Nov)
Har reel mein apne nakli FOLLOW/REPOST button nahi. `engine/engage.js` se Instagram ke ASLI buttons ki taraf ishaara: 👇 Follow (neeche-baayein, username ke paas), 👉 Like ❤️ / Comment 💬 / Share ✈️ (daayein column). NEWS CITY mein ye pehle se laga hai; custom scene mein `engagement(ctx, t, { total, plan })` use karo aur share ke waqt captions chhupao (`isOn`).

## Kabhi mat karo
- OpenAI / ChatGPT / Gemini ya koi aur paid AI API (images, voice, transcription). Sab visuals code se (NEWS CITY, mascot). Sirf ElevenLabs voice allowed.
- Guaranteed return, buy/sell advice, target price ki salah, "market kal pakka girega/chadhega" jaisi prediction.
- Bina source ka number. Asli bank/brand ka logo ya asli vyakti ki nakal.
- Ek slot mein ek se zyada post. 100 posts/24h IG limit.

## AUDIENCE DATA (Instagram insights, 28 Nov 2026, 598 followers)
- Umar: 35–44 = 40%, 25–34 = 33%, 45–54 = 16%, 18–24 = sirf 5%. Gender: purush 71%, mahila 7%, unknown 22%.
- Shehar: Mumbai 15%, Surat 12%, Delhi 8%, Ahmedabad 7%, Bengaluru 6%, Indore, Pune, Jaipur. (Gujarat ~19%)
- Matlab: 25–44 saal ke kamaane wale purush, investors/traders/business owners. Content inke liye: market dates, RBI/tax/GDP ka asar, business ke paise ki baatein. College/teen wale topics nahi.
- Reel data: weekly "dates" reels = 34,288 views (460 saves, 485 shares) aur 9,683 views; baaki market news ~2.2–2.8k views; evergreen (SIP/scam/F&O) 274–761 views.
  Avg watch time ~20 sec (dates reels), 11–16 sec (baaki). Sabse zaroori baat pehle 10 sec mein.
- Har Sunday: `media?fields=...` + `/{id}/insights?metric=views,reach,saved,shares,ig_reels_avg_watch_time` aur `follower_demographics` dekh kar LOG.md mein 3 line likho.

## Insights se seekh
- 27 Nov raat 9:37 PM: NEWS CITY + Junction Bhai weekly reel ("Agle hafte 4 dhamake") = 3 ghante mein 115 likes; 12 ghante mein 268 likes, followers 242 → 435 (+80%). VIRAL. Yahi format (dates list + cartoon + save karo) sabse best.

- 28 Nov skit "paisa ghumao" (business gyaan, cartoon skit, 42s): 4 ghante mein 853 views, avg watch 13.9s (33%), sirf 1 share. Seekh: audience (25–44 trader/investor) ko market/dates chahiye; general skit + bada paisa-daava hook nahi chala. Skit sirf market topic ke saath, 25–30s, aur naye format Instagram "Trial reel" se test (app se).

- 6 Dec Sunday "Dividend · Bonus · Split" reel (5 companies, 49s, NEWS CITY, 7 PM): ~21 ghante mein 13,437 views, reach 10,574, 206 likes, 263 saves, 153 shares, 10 comments, avg watch 15.7s. Isi din subah 10:31 wali IPO reel: 5,355 views, 43 saves. Seekh: "list + dates + 1 seekh line (T+1)" wala utility format sabse zyada save hota hai; D slot jaari rakho, hook mein sabse chaunkane wala action (5:1 bonus) pehle.

- 7 Dec "Reliance kitna bada hai?" explainer (61s, custom 2D magazine design, 7 PM): ~20 ghante mein sirf 1,474 views, 13 likes, 6 saves, 2 shares, avg watch 11.1s (61s ka 18%). Usi waqt 6 Dec D reel 17,333 views / 312 saves. Seekh: (1) bina khabar wala evergreen explainer hamari audience par nahi chalta (pehle bhi 274–761 views), (2) 61s bahut lamba, log ~11s mein chale gaye, (3) "Morocco GDP" hook dur ki baat hai, viewer ke kaam ka nahi. Aage: explainer sirf kisi khabar ke din (results, IPO, bada event), 30–35s, hook mein viewer ke kaam ki baat; aur pehle Instagram "Trial reel" se test.

### 23 Nov: weekly calendar reel = 5,887 views, 80 follows, 81 saves, 52 shares
- "Kal / aaj" mat bolo, **date bolo** (jaise "23 November 2026 ko"). Voice aur screen dono par.
- Reel **≤ 35–40 sec**. 63 sec wali reel ka average watch 20 sec tha.
- **Pehle 2 sec mein sabse badi baat / suspense** (shuru ke 5–6 sec mein ~50% drop tha).
- End mein **aasaan comment sawaal** ("1, 2 ya 3 comment karo"); comments 0 the.
- Utility / save-worthy content (calendar, list, dates) sabse achha chalta hai.

## SOURCE RULES (user ki request, 23 Nov 2026), har content par lagu
1. User ko dikhane se **pehle** poora verify karo. Pehle draft dikhaakar baad mein number badalna mana hai.
2. Har number ke liye: **2+ alag publishers** (ek hi article copy karne wale nahi) YA 1 official source (NSE/BSE, RBI, PIB, govt stats, exchange, company filing).
3. Official/primary source sabse upar: China customs, NBS, LME, RBI, NSE/BSE. Blog/aggregator (SteelOnTheNet, accio, etc.) sirf hint hain, script mein nahi.
4. Har reel folder mein `SOURCES.md`: number → exact figure → publisher → URL → date. Script sirf isi table se.
5. Number ek baar **FINAL** mark ho gaya to badalna nahi. Agar galti mile to user ko saaf batao: "ye pehle galat tha, ye sahi hai, is source se".
6. Jo verify na ho, woh script se bahar. ⚠️ wale numbers reel mein nahi jaate.

## Instagram
- Account: financejunction.in (IG id 17841415627923533). Token: system-user, never expires, proxy graph.facebook.com par inject karta hai.
- Video URL jsDelivr se (commit SHA pinned), isliye post se pehle push zaroori.
