# एक बार का सेटअप: Claude in Chrome सारी चाबियाँ खुद environment में डाल दे

**कैसे इस्तेमाल करें**
1. कंप्यूटर पर Chrome खोलें। इन तीनों में लॉग-इन रहें:
   - claude.ai
   - Facebook
   - ElevenLabs
2. Claude in Chrome का साइड पैनल खोलें।
3. नीचे वाले बॉक्स का पूरा टेक्स्ट उसमें चिपकाएँ।

इसमें कोई चाबी चैट में नहीं जाती। Chrome वाला Claude चाबियाँ सीधे environment की settings में डाल देता है।

---

```
Set up API credentials for my video auto-posting. Work in this Chrome browser where I am logged in to claude.ai, Facebook and ElevenLabs.

STRICT RULES
- Never paste any key, token or secret into any chat message (not on claude.ai, not anywhere). Only type them into the settings fields described below.
- Do not post, publish or delete anything on Facebook, Instagram, YouTube or ElevenLabs.

STEP 1 — Collect the YouTube values from my own earlier message
1. On claude.ai, open my Claude Code chat titled "YouTube, Facebook, Instagram पर ऑटो पोस्ट" (search the chat list / claude.ai/code sessions).
2. Find MY OWN message that contains YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and YOUTUBE_REFRESH_TOKEN. Copy the three values exactly (no spaces, no quotes).
   - Client ID ends with .apps.googleusercontent.com
   - Client secret usually starts with GOCSPX-
   - Refresh token usually starts with 1//

STEP 2 — Facebook Page token (never-expiring)
1. Open https://developers.facebook.com/tools/explorer/ . In "Meta App" choose my app used for this page (the newest Business-type app I own if unsure).
2. "User or Page" = User Token. Add permissions: pages_show_list, pages_read_engagement, pages_manage_posts, publish_video, instagram_basic, instagram_content_publish, business_management. Click "Generate Access Token" and approve everything in the popup, including the page "Designer dresses world" (id 1988015434659094) and Instagram "employmentjunction.in".
3. Click the (i) next to the token -> "Open in Access Token Tool" -> at the bottom click "Extend Access Token". Copy the long-lived user token.
4. Back in Graph API Explorer, paste that long-lived token in the Access Token box and run GET  me/accounts?fields=id,name,access_token
5. Copy the access_token of the entry with id 1988015434659094. Check it at https://developers.facebook.com/tools/debug/accesstoken/ : it should say Expires: Never.

STEP 3 — ElevenLabs key
Open https://elevenlabs.io/app/settings/api-keys , create a new key named "rhythmnest" with access to Text to Speech, Music, Voices (read) and User (read). Copy it.

STEP 4 — Put everything into the Claude cloud environment
1. Open https://claude.ai/code . Open the environment settings for the environment named "AkshayKhoyani-autopost" (environment menu in a session's title bar, or Settings -> Environments -> AkshayKhoyani-autopost -> Edit).
2. Under "Network secrets" (or "API credentials"): DELETE the entry named "YouTube Client ID + Secret" (host oauth2.googleapis.com). Keep "Facebook Page token".
3. Under "Environment variables", add these lines exactly (NAME=value, one per line), using the values you collected:
   YOUTUBE_CLIENT_ID=<client id>
   YOUTUBE_CLIENT_SECRET=<client secret>
   YOUTUBE_REFRESH_TOKEN=<refresh token>
   FB_PAGE_TOKEN=<page token from step 2>
   FB_PAGE_ID=1988015434659094
   IG_USER_ID=17841404202078715
   ELEVENLABS_API_KEY=<elevenlabs key>
4. Save.

FINISH
Tell me in simple Hindi which steps worked and which did not. Do NOT show the secret values.
```
