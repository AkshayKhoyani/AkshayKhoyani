# MusafirBharat.com — Website Design

**Date:** 2026-11-30 · **Status:** Approved by owner (2026-12-01)

## 1. Intent

MusafirBharat ("मुसाफ़िर भारत", *Stories from every kilometre*) is a travel guide that covers the tourist places of India: every state and union territory, its cities, and the places worth visiting in each. There is also a blog for travel stories and tips. The owner wants Claude to build all of it, write the content and maintain it, and wants the site to earn money through affiliate links, ads and later its own products.

**Primary reader:** Indian domestic travellers, reading in English. They plan weekend getaways, family holidays, budget trips and pilgrimages, they think in ₹, and they arrive mostly from Google searches like "places to visit in Rajasthan" or "best time to visit Manali". Foreign visitors come later, as a separate section. Hindi pages come later.

## 2. Goals, non-goals, anti-goals

**Goals**
- Cover all 28 states and 8 union territories at launch. Each one gets a guide page, its key cities, and its top tourist places. **Launch target: about 250 place pages** (around 7 per state or UT on average, more for big tourist states like Rajasthan, Kerala, Himachal and Uttarakhand), plus 36 state pages, key city hubs, and the automatic month and theme pages. That's roughly 350–400 pages in total, growing steadily after launch. *(Builder's call.)*
- **Every place page has (owner requirement):**
  - **Photos:** a hero image and a small gallery, each with a credit.
  - **Weather:** the live current weather and a 7-day forecast, plus a month-by-month climate table (average high and low temperature, and rainfall).
  - **When to travel:** a 12-month "best time to visit" strip rating each month as Peak, Good or Avoid, with the reason (monsoon, extreme heat, snow-closed roads, festival).
- Practical information on each place: how to reach it (nearest airport, railway station, road), entry fees and timings (marked "check before you go"), how long to spend, nearby places and travel tips.
- A blog for stories, itineraries, packing lists and festival guides.
- Earning money built in from day one: hotel, tour and gear affiliate slots, ad slots and an email signup.
- Fast, mobile-first and strong for Google ranking.
- Uses the final brand: logo 12.7, the indigo/saffron/yellow/green palette, and the Yatra One and Poppins fonts.

**Non-goals (for launch)**
- No user accounts, comments, booking engine or payments on the site itself. Bookings happen on partner sites through affiliate links.
- No Hindi pages yet, and no foreign-visitor section yet.
- No WordPress or admin dashboard. Content lives as files that Claude edits.

**Anti-goals (failure even if it "works")**
- Stating wrong facts with confidence. Fees, timings and rules that change must carry "last checked" or "check before you go" notes and must never be invented.
- AI-generated images presented as photos of real places. Real places get real photos only.
- Pages so full of ads and affiliate boxes that they feel spammy, or that slow the site down.
- Using images without the right licence or credit.

## 3. Constraints

- **Hosting:** the owner's existing Hostinger Business plan, which already hosts 5 other sites and has room for more.
- **Domain:** musafirbharat.com. **It isn't bought yet**: the API purchase was declined by the card, so the owner will buy it in hPanel. Until then the site can run on a free Hostinger subdomain.
- **Affiliate and ad accounts** need the owner's identity, PAN and bank details, so the **owner signs up**. Claude adds the IDs and links once they're shared.
- **Photo sources:** Wikimedia Commons and Openverse are currently rate-limiting this build machine. The pipeline must fetch slowly, cache what it gets and commit the images to the repository, and it must have a fallback (see section 6).
- **Weather:** Open-Meteo is free, needs no key and works from this machine. The forecast loads live in the visitor's browser. The monthly climate table is built once from roughly 10 years of Open-Meteo historical data.
- **Code lives on GitHub.** Hostinger auto-deploys from the repository on every push. If Hostinger's static Git deploy can't run the Astro build, the builder deploys the built output another way, for example from a build branch. *(Builder's call.)*

## 4. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Static site (Astro) + content as files, built and filled by Claude** | Fastest, best for Google ranking, near-zero running cost and maintenance, scales to thousands of pages. No visual dashboard: changes go through Claude or by editing files on GitHub. | **Chosen.** The owner wants Claude to build and run it end to end. |
| B. WordPress on Hostinger, filled by Claude through its API | The owner gets a dashboard. But it's slower, needs plugin and security upkeep, and gets heavy with thousands of pages. | Rejected |
| C. Headless WordPress + Astro front end | A dashboard plus speed, but two systems to run. | Rejected: too complex for the need |

## 5. What gets built

### 5.1 Site structure (URLs)
- `/`: Home. A hero search ("Where do you want to go?"), "Where to go this month", featured states, latest stories.
- `/states/` lists every state and UT on an India grid. `/states/<state>/` is the state guide.
- `/places/<place>/` is the place page, the core template (see 5.2).
- `/cities/<city>/` covers city hubs such as Jaipur and Varanasi, which group several places.
- `/when-to-go/<month>/` has 12 pages, "Best places to visit in December" and so on, generated automatically from each place's month ratings. These are strong for Google searches.
- `/themes/<theme>/` groups places by theme: hill stations, beaches, pilgrimage, wildlife, heritage, adventure, honeymoon, weekend getaways from metro cities.
- `/blog/` and `/blog/<post>/`.
- `/about/`, `/contact/`, `/privacy/`, `/disclosure/`, `/terms/`. The affiliate disclosure and privacy pages are required by affiliate programmes and AdSense.
- Search across all places, built in at build time with no server needed.
- `sitemap.xml`, `robots.txt` and structured data (TouristAttraction, Article, BreadcrumbList) for Google.

### 5.2 Place page (template)
1. A hero photo with the place name, state, theme tags, and a one-line "Why go".
2. **Quick facts:** best time, ideal duration, budget level (₹/₹₹/₹₹₹), nearest airport and railway station.
3. **Weather now:** the current temperature, conditions and a 7-day forecast, loaded live from Open-Meteo using the place's coordinates.
4. **When to travel:** the 12-month strip (Peak / Good / Avoid, colour-coded with reasons) and the climate table (avg high, avg low, rainfall by month).
5. **About:** the main guide text, covering what to see and do, history and tips.
6. **How to reach:** by air, rail and road.
7. **Where to stay:** an affiliate box with hotel search links for this place.
8. **Things to book:** an affiliate box with tours and activities, where relevant.
9. **Photo gallery.** Each photo carries a small credit line in its bottom corner (owner's request), plus the licence on `/credits/`.
9a. **Map:** a free Google Maps embed of the exact location, with a "See photos & reviews on Google Maps" button. It uses the Maps Embed API, which is free and unlimited and needs the owner's free Google Cloud key. Without a key, a plain "Open in Google Maps" link shows instead.
10. **Nearby places:** cards linking to other place pages.
11. **Practical information:** entry fees and timings with "last checked" dates and a "check before you go" note.
12. Email signup ("Get a free itinerary for <state>").

### 5.3 Content model
Each place is a Markdown file with structured front matter:
- name, slug, state, city, coordinates
- themes
- `bestMonths`: a rating and reason for each of the 12 months
- duration, budget
- nearest airport and railway station
- `fees` and `timings`, each with a checked date
- images, each with its source URL, author, licence and alt text
- nearby places
- the affiliate search term

The front matter is checked against a schema at build time. A *published* page missing a hero photo, coordinates or month ratings **fails the build**, and drafts are skipped. That enforces the owner's "every place has images and weather" rule.

### 5.4 Content production (by Claude)
- Claude writes every state, city and place guide from its own knowledge, in an original, helpful, non-generic voice.
- **Checking facts (builder's call):** Claude writes from its own knowledge and doesn't research the web for every page at launch. So fees, timings and permit details are shown as **"approx." with the year of the information** and a "check before you go" line, never as "verified". Where Claude isn't confident, the field says "Check locally" instead of guessing. The schema stores an optional `source` URL for each fact, so later web-checked passes on the most visited pages can upgrade a fact to "verified on <date>".
- Launch order:
  1. All 36 states and UTs.
  2. The top 8–12 places in each.
  3. The 12 month pages and the theme pages, generated automatically.
  4. 10–15 launch blog posts (packing lists, budget trips, festival calendar).
- After launch, content keeps growing in batches whenever the owner asks.

## 6. Images
- **Primary source:** Wikimedia Commons, choosing CC0, CC BY or CC BY-SA images of the actual place. The build script fetches them slowly to respect the rate limits, then resizes them to web sizes (WebP, several widths) and commits them to the repository so they never need fetching again.
- **Fallback:** Pexels or Unsplash, which need a free API key the owner can add. Openverse is a second fallback.
- Every image keeps its author and licence, shown under the photo and listed on a `/credits/` page.
- **No photo, no publish (builder's call):** a place needs at least a hero photo of the actual place to go live. The gallery is optional, needing 0–5 more photos. A place without a properly licensed real photo stays as an unpublished draft, and the build skips it instead of failing. Photo sourcing never holds up the whole launch. Pexels and Unsplash are used only when the photo really shows that place, and the credits page lists each photo's real licence, whether CC or the Pexels or Unsplash licence.
- Images load lazily at the right size for each screen.
- **Not used:** photos copied from Google Maps reviews, from government tourism websites, or from hotel and resort websites without written permission. These are copyrighted, and a credit line doesn't make reuse legal. Claude won't fetch them. The owner can upload a photo themselves if they choose.
- **Permission route:** Claude drafts photo-permission emails to state tourism boards, hotels and resorts, asking for their media kits. The owner sends them. Permitted photos are added with credit, and the permission is recorded in the image's front matter (`license: permission`, plus the date and who granted it).
- **Hotel photos** come through the affiliate partners' widgets and APIs (Booking.com, Agoda), which allow it.
- **Later:** traveller photo submissions, with consent and credit.

## 7. Weather and "when to travel"
- **Live:** a small script on each place page calls the Open-Meteo forecast API with the page's coordinates. If the call fails, the box quietly hides.
- **Climate table:** a build-time script pulls about 10 years of daily history from Open-Meteo's archive for each place and saves the monthly averages into the place data. It runs only for new places and is cached.
- **Month ratings** are written by Claude per place, using climate, festivals, road closures and crowds. The `/when-to-go/<month>/` pages are generated from these ratings.

## 8. Earning money

| Stream | Partner (owner signs up) | Where it appears |
|---|---|---|
| Hotels | Booking.com and/or Agoda affiliate (MakeMyTrip if approved) | "Where to stay" on place and city pages |
| Tours and activities | GetYourGuide or Klook | "Things to book" on city and place pages |
| Travel gear | Amazon Associates India | Packing lists and the "what to carry" sections |
| Ads | Google AdSense first, then better-paying ad networks once traffic qualifies | Up to 2–3 slots inside long articles, never above the hero |
| Email list | A free newsletter tool (e.g. Brevo or MailerLite) | Signup boxes ("Get monthly travel ideas"). Free itinerary PDFs are **not** part of launch and come later as a sign-up incentive *(builder's call)*. The signup stays hidden until the owner's newsletter account exists. |
| Later | Paid itinerary PDFs, sponsored posts, tour-operator listings | Once traffic exists |

- All affiliate IDs live in **one settings file**, so one change updates the whole site. Before the owner's IDs exist, the boxes render as plain partner links or stay hidden.
- Affiliate links get `rel="sponsored nofollow"`, and the disclosure is linked from every page that has affiliate boxes.
- Clicks on affiliate links are tracked in analytics.

## 9. Look and feel
- Logo 12.7 in the header, the favicon set from `musafirbharat/brand/final/`, and the animated logo optionally on the home hero.
- Colours: Indigo #1B2F5B, Saffron #E8772E, Milestone yellow #F2B632, India green #138A5E, Cream #FBF6EE.
- Fonts: Yatra One for Hindi accents and Poppins for everything else.
- Photo-led pages with generous white space, designed for mobile first.

## 10. Hosting, deploy and analytics
- **New GitHub repository `musafirbharat`** (private), separate from the owner's profile repository. Hostinger Git auto-deploy builds the static output on each push.
- Add musafirbharat.com to the Hostinger Business plan with SSL and HTTPS redirect, once the domain is bought.
- Analytics: Google Analytics 4 plus Google Search Console. Both need the owner's Google account, so the owner shares access or the measurement ID.

## 11. Decided by the owner
- Option A: Claude builds and maintains everything.
- The final logo is 12.7.
- The audience is Indian domestic travellers, in English, with Hindi and foreign visitors later.
- Every place must have images, weather information and "when to travel".
- The site earns through affiliates, ads and more.

## 12. Left to the builder
- Exact visual design within the brand, component structure and the search library.
- The exact list of places in each state, beyond the top-places rule.
- The exact ad and affiliate placement, within the "not spammy" rule.
- The order in which content batches are written after launch.

## 13. Open items needing the owner
1. Buy **musafirbharat.com** in hPanel.
2. Approve creating a new private GitHub repository `musafirbharat`.
3. Sign up for the affiliate programmes, AdSense, Google Analytics and a newsletter tool (Brevo or MailerLite), then share the IDs. This can happen after launch.
4. Optional: a free Pexels or Unsplash API key, if Wikimedia keeps rate-limiting.
5. The owner said more points will follow. These get added to this document before planning.
