# RhythmNest RUNBOOK: one Hindi documentary, from topic to post

This runbook is written for a fresh Claude session. Follow it top to bottom.

**Channel**
- YouTube: @rythemnest-studio (https://www.youtube.com/@rythemnest-studio)
- Facebook Page: the "Designer dresses world" page (id `1988015434659094`). It is being renamed to RhythmNest.
- Instagram: `employmentjunction.in` (id `17841404202078715`). It is linked to that Page.

**Owner**
- Akshay speaks Hindi and is not technical.
- Talk to him in short, simple Hindi, one step at a time.
- Never ask him to paste a token or password into chat.

## 0. Rules (never break)

- **No public post without approval** until scheduled runs have been approved. During the first runs, show the video and Shorts to the user (SendUserFile) and wait for an explicit "हाँ".
- **Content**
  - Style: Hindi trending-topic news documentary.
  - No recognisable real people, no team, party or company logos.
  - India maps: the camera's top edge must stay below ~29.5°N (use zoom ≥ 60 with centre lat ≈ 20) so Kashmir is never in frame.
  - Mark all AI content (`ai_generated: true` in post.json).
- **Facts**
  - Every fact needs 2 independent sources, or 1 official source. List them in `videos/<slug>/SOURCES.md`.
  - A claim with only one source must be softened with "रिपोर्ट्स के मुताबिक़" in narration, plus an `RP()` overlay.
  - Keep scripts neutral. ElevenLabs once flagged the account for "money-multiplying" lines, so avoid get-rich or returns-promise wording.
- **Paid APIs**: ElevenLabs only (voice and music). Do **not** use OpenAI or Gemini APIs. Canva AI image credits are nearly exhausted, so draw visuals in code (maps, charts, `bg*` backgrounds, `G_*` builders).
- **Git**
  - Never commit mp4, mp3, wav, or images. `rhythmnest/.gitignore` handles this.
  - Commit only code, `script.md`, `narration.json`, `video.json`, `timeline.js`, `thumb.html`, `SOURCES.md`, `seo.md`, the `post*.json` files, and one `LOG.md` line per post.
- **Repeats**: check `TOPICS.md` before picking a topic. Add the new topic there.

## 1. Setup (about 2 minutes)

```bash
git fetch origin claude/tender-gates-jb1gyx && git checkout claude/tender-gates-jb1gyx
```

```bash
rhythmnest/engine/rn.sh rhythmnest/engine setup
```

`setup` installs the npm map data, builds `geo.js`, and installs the Noto Devanagari fonts, numpy, and pillow. Playwright and Chromium are preinstalled.

Then install the uploader's packages:

```bash
pip install -q -r autopost/requirements.txt
```

**Credentials.** Since 2026-12-20, credentials are environment variables on `AkshayKhoyani-autopost`:
`YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN`, `FB_PAGE_TOKEN`, `FB_PAGE_ID`, `IG_USER_ID`, `ELEVENLABS_API_KEY`.
The user adds them via `SETUP_CHROME_PROMPT.md`. If they are set, run commands as-is, without the `proxy-injected` placeholders.
Older note: the proxy network secret on `graph.facebook.com` still exists, but `rupload.facebook.com` needs the real token as `OAuth <token>`, which only the environment variable gives.

| Host | Secret | Status (2026-12-19) |
|---|---|---|
| `graph.facebook.com` | FB Page token (Bearer) | ✅ works: FB full video, IG containers and publish |
| `rupload.facebook.com` | same token, as `OAuth <token>` | ❌ missing. FB Reels and IG Reel file upload fail until added |
| `oauth2.googleapis.com` | Basic: YouTube client id : client secret | ❌ missing |
| `api.elevenlabs.io` | `xi-api-key` | ❌ missing |

The YouTube refresh token is a plain environment variable (`YOUTUBE_REFRESH_TOKEN`) set by the user in environment settings.

Check all three platforms:

```bash
cd autopost && FB_PAGE_TOKEN=proxy-injected YOUTUBE_CLIENT_SECRET=proxy-injected python -m autopost.check
```

Check ElevenLabs quota:

```bash
cd rhythmnest/videos/<slug> && PYTHONPATH=../../engine/py python3 ../../engine/py/quota.py
```

## 2. Pick a topic (15 min)

1. Search the web for what is trending in India in the last 3–7 days: news, sport, tech, economy, world events that affect India.
2. Prefer topics that work as an 8–13 minute explainer and can be shown with maps, charts, and timelines.
3. Avoid anything in `TOPICS.md`. Avoid topics centred on one living person.
4. Choose a slug, for example `2027-01-04-budget-preview`.
5. Create the video folder and copy the starter templates:

```bash
mkdir -p rhythmnest/videos/<slug>
```

```bash
cp rhythmnest/engine/templates/timeline.starter.js rhythmnest/videos/<slug>/timeline.js
```

## 3. Research and script (45 min)

- **`SOURCES.md`**: every claim with links and dates. Mark which claims have only one source.
- **`script.md`**: scenes `S01…S13`.
  - `S01`: hook, about 35 s.
  - `S02`: title card. Make it a silent gap, 8 s.
  - `S03…S11`: chapters, 50–110 s each.
  - `S12`: question to the audience, for comments.
  - `S13`: subscribe ask.
  - Total narration about 1,300–1,900 Hindi words. That gives 8–13 minutes.
- **`narration.json`**: `{"S01": "…", "S03": "…", …}`. These are the exact spoken lines.
  - Write numbers as words when the pronunciation matters.
  - Use "…" for pauses and "।" for full stops.
- **`video.json`**:

```json
{
  "slug": "<slug>",
  "title": "…",
  "gaps": {"S02": 8.0},
  "voice": {"id": "l0tyP5L0GpmWY5X8dJhn"},
  "music": {"prompts": {
    "m1": ["<tense cinematic documentary theme …, instrumental only>", 180000],
    "m2": ["<dark suspense underscore …>", 180000],
    "m3": ["<uplifting Indian cinematic outro …>", 170000]}},
  "shorts": []
}
```

The voice is Vedish with `eleven_multilingual_v2`. Fill in `shorts` after rendering (step 6).

Examples to copy style from:
- `engine-import/y26/script.md` and `narration.json` (best example)
- `engine-import/ipl/`

## 4. Voice and timing (10 min, uses ElevenLabs credits)

```bash
rhythmnest/engine/rn.sh rhythmnest/videos/<slug> quota voice words
```

- `quota` exits non-zero if the remaining characters are fewer than the narration needs. If so, stop and tell the user.
- `voice` writes `vo/Sxx.mp3` and `vo/Sxx.json`. It skips scenes already done, so it is safe to re-run.
- `words` writes `words.js` (`OFF`, `DUR`, `TOTAL`, `WORDS`) and `timing.json`. It prints every word with its time. Use those times for `v` values in the timeline.

## 5. Visuals: `timeline.js` (60–90 min, the creative part)

- Start from `templates/timeline.starter.js` (small) and copy ideas from `templates/timeline.y26.js` (full 13-minute example).
- Helpers are in `engine/mg/engine.js` (map layers `HL LBL ARC PATH SHIPS BURST MISSILE PLANE RING PULSE MEASURE`, `TITLE`, `chip`, `stamp`, `scene`) and `engine/mg/lib.js` (`stageBg bgNet bgCyber bgNeon bgGold`, `G_month G_score G_clock G_stats G_donut G_gdp G_poll G_subscribe G_split2 G_strip …`, `OV CH ST RP`).
- Times inside a scene are seconds after that scene's voice starts.
- Change shots every 2–5 s. Use a mix of maps, data graphics, and big titles. Put `RP()` on single-source claims.
- `gfx` shots do not run `over`. Draw text inside `fn` (see the starter).
- Optional photos: put `img/F01.jpg…` (1920×1080) in the video folder and list them in `IMGS`. A missing image falls back to a dark gradient, never an error.
- Check frames often. `out/still/f_<t>.jpg` files are written; make a contact sheet with ffmpeg and look at it.

```bash
rhythmnest/engine/rn.sh rhythmnest/videos/<slug> still 2 30 60 120 300
```

## 6. Audio, render, Shorts, thumbnails (30–45 min)

```bash
rhythmnest/engine/rn.sh rhythmnest/videos/<slug> music cues audio render
```

- `music`: 3 ElevenLabs tracks. At most 2 requests run in parallel.
- `cues`: SFX markers from the timeline.
- `audio`: writes `sfx.wav`, `subs.ass`, `voice.wav`, `music.wav`, and `mix.wav` at −14 LUFS.
- `render`: 4 parallel chunks (about 0.15 s per frame each), joined into `final/<slug>.mp4` with burned-in Hindi subtitles, kept under 400 MB. A 12-minute video takes about 20–30 minutes.

Watch a few points of `final/<slug>.mp4`: extract frames, and check the loudness with `ffmpeg -af loudnorm=print_format=summary`.

**Shorts**
- Pick 5 strong 30–60 s moments, using the `OFF` values from `timing.json`.
- Put them in `video.json` as `"shorts": [["1", start, end, "बड़ा टाइटल", "छोटा टाइटल"], …]`.
- Run:

```bash
rhythmnest/engine/rn.sh rhythmnest/videos/<slug> shorts
```

- Output: `final/shorts/<slug>_short1..5.mp4` (1080×1920, ending with the CTA "पूरी डॉक्यूमेंट्री: @rythemnest-studio").

**Thumbnails**
- Copy `engine/templates/thumb.y26.html` to `videos/<slug>/thumb.html` and adapt the text and art. It has 3 variants: A, B, and C.
- Run:

```bash
rhythmnest/engine/rn.sh rhythmnest/videos/<slug> thumbs
```

- Output: `final/thumb_A.png`, `thumb_B.png`, `thumb_C.png`.

**SEO**: write `seo.md` with:
- the title (≤ 70 characters, Hindi plus an English keyword)
- the description, with chapters (each chapter time = `OFF` + 0.4 s) and the sources
- tags
- hashtags
- a pinned comment

## 7. Post (see `autopost/README.md`)

**Documentary post file**: `videos/<slug>/post.json` with:
- `kind: "full"`, `video: "final/<slug>.mp4"`, `thumbnail: "final/thumb_A.png"`
- title, description, tags, hashtags from `seo.md`
- `ai_generated: true`
- `schedule`: today at 18:30 +05:30, if more than 30 minutes ahead
- `instagram.clip_start: null` (the full video becomes a long Reel, max 15 min)

**Shorts post files**: `post.short1.json…post.short5.json` with `kind: "short"`.
- Schedule them 1–2 per day at about 12:30 and 19:30 IST, over the days until the next documentary.
- YouTube and Facebook can schedule.
- Instagram cannot schedule. See "Daily Shorts" below.

Dry-run first:

```bash
cd autopost && python -m autopost ../rhythmnest/videos/<slug>/post.json --dry-run
```

Then post for real:

```bash
cd autopost && FB_PAGE_TOKEN=proxy-injected YOUTUBE_CLIENT_SECRET=proxy-injected python -m autopost ../rhythmnest/videos/<slug>/post.json
```

`autopost` writes `build/results-*.json` with the links.

Add one line per post to `LOG.md`, then commit and push:

```bash
git add rhythmnest && git commit -m "RhythmNest: <slug>" && git push
```

## Daily Shorts on non-documentary days

Status: still open. The decision is pending with the user.

Each scheduled run is a fresh session with an empty disk, and Instagram cannot schedule. So:
- Upload all 5 Shorts to YouTube and Facebook during the documentary run, with scheduled publish times.
- For Instagram, post one Short per run day, or keep the files where a later session can fetch them. GitHub Releases are blocked for this session type. Google Drive is a candidate, pending the user's choice.

## Cost per run (rough)

- **ElevenLabs**: about 9–12k characters of voice plus 3 music tracks (about 9 minutes of music) per documentary.
- **Claude usage**: one documentary run is a long session (research, timeline writing, 30 minutes of render waiting).
- Keep each scheduled run in its own fresh session.
