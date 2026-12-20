// छोटा शुरुआती टेम्पलेट। बड़ा उदाहरण: templates/timeline.y26.js। सारे helpers: mg/engine.js + mg/lib.js।
// समय (v) = उस सीन की आवाज़ शुरू होने से सेकंड। शॉट: img (IMGS की फ़ोटो), map (नक्शा), gfx (कोड वाला ग्राफ़िक), vid (AI क्लिप)।
// ट्रांज़िशन tr: fade | zoom | whip | flash | cut.  नक्शा: भारत दिखाते समय कैमरे का ऊपरी किनारा ~29.5°N से नीचे रखें।
const IMGS = []; // जैसे ['F01','F02'] → v/img/F01.jpg
function buildTimeline() {
  scene(OFF.S01, DUR.S01, () => [
    // gfx शॉट में over नहीं चलता — टेक्स्ट fn के अंदर ही बनाएँ
    (() => { const T = TITLE('शीर्षक यहाँ', 0.2, { y: 480, size: 120, glow: 'rgba(255,80,30,.9)' }); return { v: -.4, k: 'gfx', fn: (t, sh) => { stageBg(t, '#2a1030'); T.draw(t); } }; })(),
    { v: 2.0, k: 'map', tr: 'zoom', cam: K([2.0, 79, 19, 60], [5.0, 78, 19.5, 70]) /* z≥60 और lat≈20: ऊपरी किनारा 29.5°N से नीचे, कश्मीर फ़्रेम से बाहर */, layers: [HL('India', 2.2, C.saffron), TITLE('भारत', 2.4, { y: 150, size: 80, box: true, col: GOLD })] },
  ]);
  scene(OFF.S02, DUR.S02, () => [
    (() => { const T = TITLE('दूसरा सीन', 0.3, { y: 900, size: 70, col: GOLD2, cue: false }); return { v: -.4, k: 'gfx', tr: 'flash', fn: (t, sh) => { bgNet(t); T.draw(t); } }; })(),
    { v: 3.0, k: 'gfx', tr: 'whip', fn: G_subscribe({ flipAt: 2.0 }) },
  ]);
}
