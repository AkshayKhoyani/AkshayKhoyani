# autopost — डॉक्यूमेंट्री को YouTube, Facebook, Instagram पर अपने-आप पोस्ट करें

एक कमांड से आपकी तैयार MP4 वीडियो:

| प्लेटफ़ॉर्म | क्या अपलोड होता है | Schedule |
|---|---|---|
| **YouTube** | पूरी वीडियो (16:9) + thumbnail, title/description/tags | ✅ YouTube खुद तय समय पर पब्लिक करता है |
| **Facebook Page** | पूरी वीडियो (या चाहें तो Reel वर्ज़न) | ✅ Facebook खुद तय समय पर पब्लिश करता है |
| **Instagram** | 9:16 Reel (अपने-आप बनती है, धुंधले बैकग्राउंड के साथ) | ⚠️ API में schedule नहीं — स्क्रिप्ट तय समय तक इंतज़ार करके पोस्ट करती है (24 घंटे के अंदर) |

बड़ी फ़ाइलें टुकड़ों (chunks) में जाती हैं, नेटवर्क गड़बड़ी पर अपने-आप दोबारा कोशिश होती है,
और एक प्लेटफ़ॉर्म फ़ेल हो तो बाकी पर पोस्ट होती रहती है। आख़िर में सारे लिंक `build/results-*.json` में मिलते हैं।

## 1. इंस्टॉल

ज़रूरत: Python 3.10+ और [ffmpeg](https://ffmpeg.org/download.html)।

```bash
cd autopost
```

```bash
pip install -r requirements.txt
```

## 2. Credentials (एक बार का काम)

```bash
cp .env.example .env
```

फिर `.env` में ये भरें:

### YouTube
1. [Google Cloud Console](https://console.cloud.google.com/) में नया project बनाएँ → **YouTube Data API v3** Enable करें।
2. **OAuth consent screen** सेट करें (External), अपना Gmail "Test users" में डालें।
3. **Credentials → Create OAuth client ID → Web application** बनाएँ। "Authorized redirect URIs" में
   `https://developers.google.com/oauthplayground` डालें → Client ID और Secret कॉपी करें।
   OAuth consent screen को **In production** पर publish करें — "Testing" में refresh token 7 दिन में expire हो जाता है।
4. Refresh token पाने का आसान तरीका: [OAuth Playground](https://developers.google.com/oauthplayground/) →
   ⚙️ में "Use your own OAuth credentials" चुनें → scope `https://www.googleapis.com/auth/youtube.upload`
   और `https://www.googleapis.com/auth/youtube` → Authorize → "Exchange authorization code for tokens" → refresh token कॉपी करें।

> ⚠️ जब तक Google आपके API project का audit नहीं करता, API से अपलोड हुई वीडियो **private** रहती हैं।
> Audit के लिए: <https://support.google.com/youtube/contact/yt_api_form>।
> 15 मिनट से लंबी वीडियो और custom thumbnail के लिए चैनल का phone-verified होना ज़रूरी है: <https://www.youtube.com/verify>।

### Facebook + Instagram
1. Instagram को **Business या Creator** account बनाएँ और अपने Facebook Page से जोड़ें।
2. [developers.facebook.com](https://developers.facebook.com/apps) पर नया App (Business type) बनाएँ।
3. [Graph API Explorer](https://developers.facebook.com/tools/explorer/) में ये permissions लेकर token बनाएँ:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `publish_video`,
   `instagram_basic`, `instagram_content_publish`, `business_management`।
4. उस token को [long-lived](https://developers.facebook.com/docs/facebook-login/guides/access-long-lived) बनाएँ,
   फिर `GET /me/accounts` से अपने Page का `id` और `access_token` लें → `FB_PAGE_ID`, `FB_PAGE_TOKEN`।
5. `GET /{page-id}?fields=instagram_business_account` से `IG_USER_ID` लें।

### Credentials जाँचें (कुछ post नहीं होता)

```bash
python -m autopost.check
```

यह चैनल/Page/Instagram का नाम, token कब expire होगा, और कौन सी permission कम है — सब बता देता है।

## 3. हर वीडियो के लिए `post.json`

```bash
cp post.example.json my-video.json
```

`video` का path इस JSON फ़ाइल के हिसाब से होता है। मुख्य फ़ील्ड:

| फ़ील्ड | मतलब |
|---|---|
| `kind` | `full` = पूरी डॉक्यूमेंट्री, `short` = Shorts/Reel (YouTube Short + Facebook Reel + Instagram Reel); देखें `post.short.example.json` |
| `ai_generated` | `true` हो तो YouTube पर "Altered or synthetic content" निशान लगता है (डिफ़ॉल्ट `true`) |
| `video` | MP4 फ़ाइल (ज़रूरी) |
| `title`, `description` | सब जगह के लिए टेक्स्ट |
| `tags` | YouTube tags |
| `hashtags` | YouTube description, FB और IG caption के आख़िर में (IG पर 30 तक) |
| `thumbnail` | YouTube thumbnail; खाली हो तो वीडियो से अपने-आप बनेगा |
| `schedule` | `2026-12-25T18:00:00+05:30` — timezone ज़रूरी; हटा दें तो अभी पोस्ट |
| `platforms` | सिर्फ़ जो प्लेटफ़ॉर्म लिखे हैं उन्हीं पर पोस्ट होगी |
| `instagram.clip_start` / `clip_duration` | Reel किस सेकंड से और कितनी लंबी; खाली (`null`) = पूरी वीडियो, अधिकतम 15 मिनट |
| `instagram.caption` / `youtube.title` आदि | किसी एक प्लेटफ़ॉर्म के लिए अलग टेक्स्ट |

## 4. चलाएँ

पहले बिना अपलोड के जाँचें (Reel और thumbnail `build/` में बन जाएँगे, उन्हें देख लें):

```bash
python -m autopost my-video.json --dry-run
```

असली पोस्ट:

```bash
python -m autopost my-video.json
```

सिर्फ़ कुछ प्लेटफ़ॉर्म पर:

```bash
python -m autopost my-video.json --platforms youtube,facebook
```

Instagram पर schedule होते हुए भी तुरंत पोस्ट करनी हो:

```bash
python -m autopost my-video.json --instagram-now
```

Exit code: `0` सब सफल, `1` कोई प्लेटफ़ॉर्म फ़ेल, `2` post.json/credentials की गलती, `3` ffmpeg की गलती।

## Tests

```bash
pip install -r requirements-dev.txt
```

```bash
python -m pytest -q
```

Tests नेटवर्क इस्तेमाल नहीं करते; ffmpeg वाले tests असली छोटी वीडियो बनाकर Reel की 1080×1920 साइज़ जाँचते हैं।

## Cloud environment (proxy) में चलाना

जहाँ tokens environment के network secrets में रखे हों, वहाँ script को असली token नहीं चाहिए।
`.env` या environment variables में ये लिखें — proxy हर request में असली token जोड़ देता है:

```
FB_PAGE_TOKEN=proxy-injected
YOUTUBE_CLIENT_SECRET=proxy-injected
```

- Meta: `graph.facebook.com` पर Page token (Bearer) होना चाहिए। पूरी वीडियो, Instagram container और publish, सब इसी host से जाते हैं (2026-12-19 को लाइव जाँचा)।
  Facebook Reels और Instagram की फ़ाइल `rupload.facebook.com` पर जाती है। इस host को भी वही token चाहिए, `OAuth <token>` रूप में।
  यह token अभी उस host पर सेव नहीं है, इसलिए FB Reel और IG Reel फ़िलहाल फ़ेल होंगे।
  Instagram, FB की `source` (fbcdn) वाली URL से वीडियो नहीं लेता (error 2207076), यह भी जाँच लिया गया है।
- YouTube: `oauth2.googleapis.com` के लिए Basic credential (username = client ID, password = client secret)।
  `YOUTUBE_CLIENT_ID` और `YOUTUBE_REFRESH_TOKEN` environment variables में रहते हैं।

## Story और बड़े वीडियो (Drive के हिस्सों से)

- `python -m autopost.story --platforms instagram --video-url URL`: Reel को Instagram Story में डालता है। URL public होना चाहिए (Drive का download लिंक चलता है)।
- `python -m autopost.story --platforms facebook --video reel.mp4 --photo cover.jpg`: असली token हो तो वीडियो Story, `proxy-injected` हो तो तस्वीर वाली Story, क्योंकि `rupload.facebook.com` पर proxy का token नहीं चलता (2026-12-30 को लाइव जाँचा)।
- `python -m autopost.fetch manifest.json OUT_DIR`: Drive पर रखे हिस्सों को जोड़कर पूरी फ़ाइल बनाता है और SHA-256 जाँचता है।
