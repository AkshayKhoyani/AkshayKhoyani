# RhythmNest डॉक्यूमेंट्री इंजन (import)

यह वह कोड है जिससे चैनल @rythemnest-studio की तीन हिंदी डॉक्यूमेंट्री बनीं:

| फ़ोल्डर | वीडियो |
|---|---|
| `hz/` + `hz-mg/` | होर्मुज़ डॉक्यूमेंट्री (पहला वर्ज़न) |
| `ipl/` | IPL 2027 ऑक्शन डॉक्यूमेंट्री |
| `y26/` | 2026 ईयर रिकैप, सबसे नया और सबसे पूरा वर्ज़न। **नई वीडियो के लिए इसी से शुरू करें।** |

इसमें सिर्फ़ कोड और टेक्स्ट है। वीडियो, ऑडियो, इमेज, क्लिप और `geo.js` (1.5 MB) जानबूझकर शामिल नहीं हैं।

## फ़ाइलें (y26/)

**मोशन इंजन (`y26/mg/`, ब्राउज़र canvas 1920×1080, 30 fps)**
- `index.html`: पेज। ये फ़ाइलें इसी क्रम में लोड होती हैं: `words.js` → `clips/manifest.js` → `geo.js` → `engine.js` → `vid.js` → `timeline.js`। यह `window.frame(t, quality)` देता है, जो JPEG dataURL लौटाता है।
- `engine.js`: इंजन का मूल हिस्सा।
  - `scene()` और शॉट के प्रकार `img`/`map`/`gfx`/`vid`
  - ट्रांज़िशन: fade, zoom, whip, flash, cut
  - इमेज इफ़ेक्ट: smoke, embers, dust, rain, shake…
  - मैप लेयर: HL, LBL, ARC, PATH, SHIPS, BURST, MISSILE, PLANE…
  - टाइटल, चिप, स्टैम्प, और `cue()` से SFX मार्कर
- `vid.js`: AI वीडियो क्लिप (`clips/<ID>/00001.jpg…` फ़्रेम सीक्वेंस) चलाता है। क्लिप न हो तो `alt` (इमेज या कोड वाला बैकग्राउंड) दिखता है।
- `timeline.js`: पूरी वीडियो का शॉट प्लान।
  - ग्राफ़िक बिल्डर: `G_month`, `G_score`, `G_clock`, `G_house`, `G_gdp`, `G_subscribe`…
  - कोड वाले बैकग्राउंड: `bgNet`, `bgCyber`, `bgNeon`, `bgGold`
  - हर नई वीडियो के लिए यही फ़ाइल नई लिखनी होती है।
- `words.js`: सीन के OFFSET (`OFF`), कुल अवधि (`TOTAL`) और शब्दों की टाइमिंग। यह `wt.py`/`words.py` से बनती है।
- `clips/manifest.js`: `window.VID = { ID: frameCount }`।
- `prep.js`: Natural Earth 50m (world-atlas topojson) से `geo.js` बनाता है। चलाने का तरीका: `NODE_PATH=<node_modules> node prep.js` (इसे `topojson-client` और `world-atlas` चाहिए)।
- `render.js`: Playwright से चलता है।
  - `still <dir> t1 t2…`: टेस्ट फ़्रेम
  - `cues <file>`: SFX cues
  - `chunk f0 f1 out.mp4`: ffmpeg libx264 crf 18 में रेंडर
- `thumb.html` + `thumbr.js`: 3 थंबनेल (1280×720) A/B/C।

**ऑडियो और पोस्ट (`y26/`)**
- `genvo.py`: ElevenLabs से वॉइसओवर।
  - आवाज़: Vedish `l0tyP5L0GpmWY5X8dJhn`, मॉडल `eleven_multilingual_v2`, सेटिंग stability .4 / similarity .8 / style .35
  - `with-timestamps` endpoint से हर सीन के लिए `vo/Sxx.mp3` और `vo/Sxx.json` बनते हैं।
  - हेडर `xi-api-key: dummy` है; असली key प्रॉक्सी लगाती है।
- `wt.py` / `words.py`: वॉइस की JSON से `words.js` / `timing.json` बनाते हैं।
- `music/gen.py`: ElevenLabs Music API से 3 बैकग्राउंड ट्रैक (m1/m2/m3)। एक साथ अधिकतम 2 रिक्वेस्ट ही जा सकती हैं।
- `sfx.py`: `cues.json` से `sfx.wav` बनाता है (boom, hit, slam, whoosh… सब numpy से synth)। फ़ाइल में `TOT` = वीडियो की अवधि।
- `post.py`: ये चार चीज़ें बनाता है:
  - `subs.ass`: हिंदी सबटाइटल, Noto Sans Devanagari 54
  - `voice.wav`
  - `music.wav`: `SEG` सूची के हिसाब से म्यूज़िक के टुकड़े
  - `mix.wav`: म्यूज़िक .5 + आवाज़ के नीचे sidechain duck, आवाज़ ×1.15, SFX ×.55, loudnorm I=-14
- `shorts.py`: 5 वर्टिकल Shorts (1080×1920) बनाता है।
  - ब्लर बैकग्राउंड, बीच में 16:9 वीडियो, ऊपर टाइटल, नीचे CTA "@rythemnest-studio"
  - `SH = [(id, start, end, title1, title2)]`
  - ध्यान दें: फ़ाइल के ऊपर `os.chdir` में पुराना scratchpad पाथ है, उसे बदलना होगा।
- `script.md`, `narration.json`: स्क्रिप्ट और सीन-वार narration, स्रोतों की सूची के साथ।
- `final/*.md`: YouTube SEO पैक, Shorts कैप्शन, और Claude in Chrome के लिए Flow/Sora क्लिप प्रॉम्प्ट।

## वीडियो कैसे बना (क्रम से)

1. **टॉपिक और रिसर्च:** तथ्य कई स्रोतों से पक्के करें। जो बात एक ही स्रोत से हो, उसे "रिपोर्ट्स के मुताबिक़" कहें। `script.md` में सीन S01…S13 लिखें।
2. **वॉइस:** `python3 genvo.py` चलाएँ, फिर `wt.py`/`words.py` से `mg/words.js` बनाएँ। इसमें `OFF` (हर सीन की शुरुआत) और `TOTAL` होते हैं।
3. **इमेज:** Canva `generate-image` से 1920×1080 इमेज `img/F01.jpg…` बनाएँ।
   - फुल-रिज़ॉल्यूशन के लिए: Canva डिज़ाइन में इमेज जोड़ें, फिर `export-design` jpg 1920×1080 करें।
   - शर्तें: कोई पहचानने लायक असली व्यक्ति नहीं, कोई टीम/पार्टी/कंपनी लोगो नहीं।
4. **AI क्लिप (वैकल्पिक):** `final/Chrome_Prompt_Flow_Sora.md` Claude in Chrome में पेस्ट करें। क्लिप Drive फ़ोल्डर में आएँगे।
   - Drive फ़ोल्डर "Anyone with the link" पर हो, तो फ़ाइलें curl से डाउनलोड हो जाती हैं।
   - हर क्लिप के 30 fps फ़्रेम `mg/clips/<ID>/%05d.jpg` में रखें और `manifest.js` अपडेट करें।
5. **टाइमलाइन:** `mg/timeline.js` में हर सीन के शॉट लिखें।
6. **सर्वर:** scratchpad रूट से `python3 -m http.server 8765 --bind 127.0.0.1` चलाएँ। `render.js` में पेज का URL `http://127.0.0.1:8765/y26/mg/index.html` है।
7. **टेस्ट:** `node mg/render.js still test 1 20 40 …` चलाकर फ़्रेम बनाएँ, contact sheet देखें और गड़बड़ ठीक करें।
   - भारत के नक्शे में ऊपरी किनारा ~29.5°N से नीचे रहे (कश्मीर फ़्रेम से बाहर)।
   - "Siachen Glacier" हटाया हुआ है।
8. **ऑडियो:** `node mg/render.js cues cues.json`, फिर `python3 music/gen.py m1 m2 m3`, फिर `python3 sfx.py`, फिर `python3 post.py`।
9. **रेंडर:** 4 हिस्सों में एक साथ `node render.js chunk a b out/cN.mp4` चलाएँ। हर हिस्से के फ़्रेम ffprobe से जाँचें।
10. **जोड़ना:** concat करके `out/video.mp4` बनाएँ। फिर ffmpeg में `ass=subs.ass:fontsdir=/usr/share/fonts/truetype/noto:shaping=complex` के साथ `mix.wav` जोड़ें, और `-b:v 3600k` से फ़ाइल 400 MB से कम रखें।
11. **थंबनेल, SEO, Shorts:** `node mg/thumbr.js A B C` चलाएँ, `final/YouTube_SEO_Pack.md` लिखें (चैप्टर = `OFF` + 0.4 सेकंड), और `python3 shorts.py` चलाएँ।

## ज़रूरी बातें
- सिर्फ़ ElevenLabs की API इस्तेमाल हुई है। OpenAI और Gemini की API नहीं।
- इस इंजन ने कहीं भी अपने-आप अपलोड या पोस्ट नहीं किया; पोस्टिंग अलग से होती है।
- `hz-mg/` होर्मुज़ वाला पुराना इंजन है; उसका `geo.js` सिर्फ़ lon 22–95 तक का था। `y26/mg/prep.js` पूरी दुनिया का नक्शा बनाता है।
