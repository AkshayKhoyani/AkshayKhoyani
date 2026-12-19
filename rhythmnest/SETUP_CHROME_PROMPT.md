# एक बार का सेटअप: Claude in Chrome से नई चाबियाँ (keys) बनवाना

**कैसे इस्तेमाल करें**

1. कंप्यूटर पर Chrome खोलें।
2. इन तीनों में लॉग-इन कर लें:
   - Google: वही अकाउंट जिससे RhythmNest YouTube चैनल चलता है
   - Facebook
   - ElevenLabs
3. Claude in Chrome का साइड पैनल खोलें।
4. नीचे वाले बॉक्स का पूरा टेक्स्ट उसमें चिपकाएँ।
5. आख़िर में Chrome वाला Claude चार चीज़ें स्क्रीन पर दिखाएगा। उन्हें **चैट में मत भेजिए**। मैं (RhythmNest वाली चैट में) एक-एक सुरक्षित फ़ॉर्म खोलूँगा, आप उनमें कॉपी-पेस्ट कर दीजिए।

---

```
Help me create fresh API credentials for my YouTube channel automation. Work in this Chrome browser where I am logged in. Do NOT post, publish, delete or share anything. Do NOT send any key, token or secret to any website, chat or email; only show them to me on screen at the end.

PART A — YouTube (Google Cloud)
1. Open https://console.cloud.google.com/apis/credentials . Find the project that has "YouTube Data API v3" enabled and an OAuth 2.0 Client ID of type "Web application" (it was made for YouTube uploads). If there are several projects, pick the one whose OAuth client has the redirect URI https://developers.google.com/oauthplayground .
   - If no such client exists: create a project "rhythmnest-uploader", enable "YouTube Data API v3", configure the OAuth consent screen (External, app name "RhythmNest uploader", my email as support/developer email), then Create credentials -> OAuth client ID -> Web application, with Authorized redirect URI https://developers.google.com/oauthplayground .
2. On the OAuth consent screen / Audience page, make sure Publishing status is "In production" (click "Publish app" if it says Testing). Unverified is fine.
3. Open the OAuth client. Click "Add secret" (or "Reset secret" if adding is not possible) to create a NEW client secret. Copy the Client ID and the new Client secret (shown only once).
4. Open https://developers.google.com/oauthplayground . Click the gear icon (top right) -> tick "Use your own OAuth credentials" -> paste the Client ID and the new Client secret.
5. In "Step 1", type these two scopes in the input box (one at a time, press Enter or add both separated by a space) and click "Authorize APIs":
   https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube
   Choose my Google account and, if asked, the RhythmNest brand channel (@rythemnest-studio). Accept the "unverified app" warning (Advanced -> Go to app) and allow.
6. In "Step 2", click "Exchange authorization code for tokens". Copy the Refresh token.

PART B — Facebook Page token (never-expiring)
1. Open https://developers.facebook.com/tools/explorer/ . In "Meta App" choose my app used for the RhythmNest page (if unsure, the newest Business-type app I own).
2. "User or Page" = User Token. Add these permissions: pages_show_list, pages_read_engagement, pages_manage_posts, publish_video, instagram_basic, instagram_content_publish, business_management. Click "Generate Access Token" and approve all pages/Instagram accounts in the popup, including the page "Designer dresses world" (id 1988015434659094) and Instagram "employmentjunction.in".
3. Click the blue (i) next to the token -> "Open in Access Token Tool". At the bottom click "Extend Access Token" and copy the new long-lived user token.
4. Back in Graph API Explorer, paste that long-lived token into the Access Token box and run GET: me/accounts?fields=id,name,access_token
5. Find the entry with id 1988015434659094. Copy its access_token (this page token does not expire). Then open https://developers.facebook.com/tools/debug/accesstoken/ , paste it and confirm "Expires: Never" and that the scopes include pages_manage_posts, publish_video and instagram_content_publish. Do not save it anywhere.

PART C — ElevenLabs
1. Open https://elevenlabs.io/app/settings/api-keys . Create a new API key named "rhythmnest". Give it access to Text to Speech, Music, Voices (read) and User (read). Copy the key.

FINISH
Show me, clearly labelled, on screen only:
1. YouTube Client ID
2. YouTube Client Secret (new)
3. YouTube Refresh token
4. Facebook Page token (Designer dresses world, never expires)
5. ElevenLabs API key
Remind me: do not paste these into any chat. I will enter them in secure forms.
```
