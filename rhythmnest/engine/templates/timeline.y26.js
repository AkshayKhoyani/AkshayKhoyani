// 2026 Year Recap — motion timeline. OFF/DUR/TOTAL/WORDS from words.js. 'vid' shots use AI clips when present, else stills / code backgrounds.
const IMGS = ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'F16', 'F17', 'F18', 'F19'];
// helpers/builders/autoCues live in engine/mg/lib.js
function buildTimeline() {
// ================= S01 hook =================
scene(OFF.S01, DUR.S01, () => [
  { v: -.4, k: 'gfx', fn: G_365() },
  { v: 2.3, k: 'vid', id: 'F08', fx: ['embers', 'shake'], tr: 'flash', over: OV(TITLE('एक जंग', 2.4, { y: 170, size: 110, glow: 'rgba(255,80,30,.9)' }), TITLE('जिसने आपके पेट्रोल का बिल बदल दिया', 3.6, { y: 900, size: 56, col: GOLD2, cue: false })) },
  { v: 4.7, k: 'img', img: 'F10', fx: ['rain'], mv: 0, tr: 'cut', dark: .1 },
  { v: 6.9, k: 'vid', id: 'F02', fx: ['embers', 'flashes'], tr: 'whip', over: OV(TITLE('एक रात', 7.0, { y: 170, size: 110 })) },
  { v: 10.6, k: 'vid', id: 'F03', fx: ['rain', 'flicker'], tr: 'zoom', over: OV(TITLE('राष्ट्रपति को घर से उठा लिया गया', 10.8, { y: 900, size: 64, col: '#fff', cue: false })) },
  { v: 13.1, k: 'vid', id: 'F04', fx: ['dust'], tr: 'whip', over: OV(TITLE('एक धमाका', 13.3, { y: 170, size: 110, glow: 'rgba(255,80,30,.9)' }), TITLE('महाराष्ट्र हिल गया', 15.2, { y: 900, size: 60, col: GOLD2, cue: false })) },
  { v: 14.4, k: 'img', img: 'F05', fx: ['flashes', 'shake'], mv: 5, tr: 'flash' },
  { v: 17.7, k: 'vid', id: 'F11', fx: ['flashes', 'embers'], tr: 'flash', over: OV(TITLE('पूरा भारत झूम उठा', 18.6, { y: 170, size: 96, glow: 'rgba(255,190,60,.9)' })) },
  { v: 22.5, k: 'gfx', tr: 'whip', fn: G_split2({ at: 22.5, a: 'F13', b: 'F16', aText: 'सपने', aAt: 24.6, bText: 'सदमा', bAt: 26.9 }) },
  { v: 29.0, k: 'gfx', tr: 'zoom', fn: G_strip({ at: 29.4 }) },
]);
// ================= S02 title =================
scene(OFF.S02, DUR.S02, () => [{ v: -.4, k: 'gfx', fn: G_title26(), tr: 'flash' }]);
// ================= S03 January =================
scene(OFF.S03, DUR.S03, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_month(0, { sub: 'तीन झटके', subAt: 1.0 }) },
  { v: 3.6, k: 'map', tr: 'zoom', cam: K([3.6, -66.5, 9, 60], [9.2, -66.9, 10.4, 260]), layers: [HL('Venezuela', 4.0, RED), TITLE('3 जनवरी • रात', 4.0, { y: 150, size: 64, box: true, col: GOLD }), LBL('काराकास', CARACAS, 5.6, { size: 60, dy: -90, box: true, col: RED }), BURST([-66.85, 10.48], 7.0, { big: true }), BURST([-66.95, 10.52], 7.6, {}), BURST([-66.8, 10.44], 8.2, {})] },
  { v: 9.3, k: 'vid', id: 'F02', fx: ['flashes', 'embers'], tr: 'flash' },
  { v: 11.3, k: 'map', tr: 'whip', cam: K([11.3, -72, 18, 38], [21.0, -70, 16, 34]), layers: [HL('Venezuela', 11.3, RED), HL('United States of America', 11.3, C.blue), TITLE('अमेरिका का हमला', 11.5, { y: 140, size: 70 }),
      ARC([-80.2, 25.8], CARACAS, 12.1, 1.4, { col: CYAN, bend: .2 }), LBL('हवा', [-74, 20], 12.3, { dot: false, size: 54 }),
      ARC([-71, 18.5], [-67.2, 11.0], 12.7, 1.2, { col: GRN, bend: -.25 }), LBL('ज़मीन', [-69.6, 15.2], 12.9, { dot: false, size: 54 }),
      SHIPS([[-64, 17], [-65.5, 13.5], [-66.6, 11.2]], 13.4, { n: 4, per: 5, once: true, stagger: .4, col: '#ddd' }), LBL('समंदर', [-63.4, 14.5], 13.6, { dot: false, size: 54 }),
      FN(t => { if (t > A(17.6)) chip('रिपोर्ट्स के मुताबिक़', 70, 980, 36, fadeA(t, A(17.6)), GOLD); }), TITLE('150+ विमान', 19.2, { y: 520, size: 130, glow: 'rgba(60,180,255,.9)', cueT: 'slam' })] },
  { v: 21.7, k: 'vid', id: 'F03', fx: ['rain', 'flicker'], tr: 'flash', over: OV(TITLE('मादुरो और उनकी पत्नी पकड़े गए', 22.6, { y: 900, size: 66, glow: 'rgba(255,60,40,.8)' })) },
  { v: 27.2, k: 'map', tr: 'zoom', cam: K([27.2, -70, 24, 26], [31.0, -71, 27, 24]), layers: [HL('United States of America', 27.4, C.blue), LBL('काराकास', CARACAS, 27.4, { size: 48, dy: 70, cue: false }), LBL('न्यूयॉर्क', NYC, 29.4, { size: 54, dy: -70, box: true, col: CYAN }), PLANE(CARACAS, NYC, 27.6, 3.0)] },
  { v: 31.0, k: 'gfx', tr: 'whip', fn: G_slam({ bg: 'F03', dark: .65, text: 'ड्रग्स और हथियारों के आरोप', size: 90, at: 31.3, over: OV(ST('बेक़सूर', 34.6, W / 2, 680, 110, CYAN), TITLE('मादुरो का दावा:', 34.2, { y: 570, size: 46, col: '#ddd', cue: false })) }) },
  { v: 37.7, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'F01', dark: .55, pre: 'दुनिया हैरान', preAt: 37.9, text: 'क्या कोई देश दूसरे देश के', size: 84, at: 39.6, sub: 'राष्ट्रपति को ऐसे उठा सकता है?', subAt: 41.4, subSize: 84, subCol: GOLD, subDy: 120 }) },
  { v: 46.5, k: 'gfx', tr: 'zoom', fn: G_deal({ title: '27 जनवरी • नई दिल्ली', titleAt: 46.7, inAt: 49.4, euAt: 51.0, ftaAt: 55.0 }) },
  { v: 57.8, k: 'vid', id: 'M03', alt: 'F06', fx: ['leak', 'dust'], tr: 'whip', over: OV(TITLE('"मदर ऑफ़ ऑल डील्स"', 60.3, { y: 450, size: 110, glow: 'rgba(255,190,60,.95)', cueT: 'slam' })) },
  { v: 63.3, k: 'gfx', tr: 'zoom', fn: G_stats({ bg: 'F01', items: [{ val: 200, lab: 'करोड़ लोगों का बाज़ार', at: 63.6, size: 200 }] }) },
  { v: 65.9, k: 'gfx', tr: 'whip', fn: G_trade({ rows: [[0, 'कारें', 67.5], [0, 'वाइन', 69.0], [1, 'कपड़े', 71.6], [1, 'दवाइयाँ', 73.0]], subAt: [69.8, 74.2] }) },
  { v: 76.7, k: 'img', img: 'F06', fx: ['dust'], mv: 3, tr: 'fade', dark: .45, over: OV(ST('अभी लागू नहीं', 77.8, W / 2, 420, 110, '#ffcc00'), TITLE('दोनों तरफ़ की मंज़ूरी बाकी', 80.4, { y: 620, size: 66, col: '#fff' })) },
  { v: 84.0, k: 'map', tr: 'flash', cam: K([84.0, 78, 20, 60], [88.2, 75.2, 18.6, 200]), layers: [TITLE('28 जनवरी • सुबह', 84.3, { y: 150, size: 64, box: true, col: RED }), LBL('बारामती', BARAMATI, 85.8, { size: 60, dy: -90, box: true, col: RED }), PULSE(BARAMATI, 86.2, { col: RED })] },
  { v: 88.3, k: 'vid', id: 'F04', fx: ['dust', 'flicker'], tr: 'whip', over: OV(CH('उपमुख्यमंत्री अजित पवार का विमान', 92.8)) },
  { v: 98.4, k: 'img', img: 'F05', fx: ['flashes', 'smoke'], mv: 0, tr: 'flash', dark: .3, over: OV(ST('5 मौतें', 101.7, W / 2, 380, 120), TITLE('राज्य में तीन दिन का शोक', 104.4, { y: 600, size: 66, col: '#fff' }), TITLE('हादसे की वजह पर अब भी सवाल', 107.2, { y: 720, size: 56, col: GOLD2 })) },
]);
// ================= S04 February =================
scene(OFF.S04, DUR.S04, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_month(1, { sub: 'AI और आग', subAt: .8 }) },
  { v: 4.1, k: 'vid', id: 'M01', alt: bgNet, tr: 'whip', over: OV(TITLE('AI इम्पैक्ट समिट', 5.0, { y: 420, size: 120, glow: 'rgba(60,180,255,.95)' }), TITLE('16-21 फ़रवरी • नई दिल्ली', 6.6, { y: 560, size: 64, col: GOLD2 })) },
  { v: 11.0, k: 'gfx', tr: 'zoom', fn: G_stats({ bgf: bgNet, title: '"न्यू दिल्ली डिक्लेरेशन"', titleAt: 11.2, items: [{ val: 80, post: '+', lab: 'देश', at: 12.3 }, { val: 200, pre: '$', lab: 'अरब तक निवेश की बात', at: 19.2, col: GRN }], over: RP(17.6) }) },
  { v: 22.7, k: 'vid', id: 'F07', fx: ['dust'], tr: 'whip', over: OV(TITLE('इटली • विंटर ओलंपिक्स', 23.0, { y: 170, size: 80 })) },
  { v: 27.4, k: 'gfx', tr: 'fade', fn: G_slam({ bg: 'F08', dark: .7, text: 'आख़िरी दिन...', size: 130, at: 28.4, cue: 'rise' }) },
  { v: 32.4, k: 'map', tr: 'flash', cam: K([32.4, 46, 31, 42], [44.0, 48, 32, 46]), layers: [TITLE('28 फ़रवरी', 32.6, { y: 140, size: 72, box: true, col: RED }), HL('Iran', 35.4, RED), HL('Israel', 35.8, C.blue), LBL('ईरान', [54, 32.5], 35.6, { dot: false, size: 64 }), LBL('इज़राइल', [35, 31.4], 36.0, { size: 46, dy: 80 }),
      MISSILE(TELAVIV, TEHRAN, 41.9, 1.4, { big: true }), MISSILE([35.5, 31], [51.0, 35.2], 42.3, 1.4, {}), MISSILE([34.5, 32.5], [52.5, 32.6], 42.7, 1.5, {}), BURST(TEHRAN, 43.4, { s: 1.4, big: true })] },
  { v: 44.2, k: 'vid', id: 'F08', fx: ['embers', 'flashes'], tr: 'flash', over: OV(TITLE('सुप्रीम लीडर ख़ामेनेई मारे गए', 49.0, { y: 860, size: 70, glow: 'rgba(255,60,30,.9)', cueT: 'slam' }), RP(48.0, undefined, 960)) },
  { v: 53.7, k: 'map', tr: 'whip', theme: 'red', cam: K([53.7, 48, 31, 42], [57.5, 50, 30, 44]), layers: [HL('Iran', 53.7, RED), TITLE('ईरान का जवाब', 54.0, { y: 140, size: 72 }), MISSILE([51.4, 35.0], [35.0, 32.0], 55.3, 1.6, {}), MISSILE([52.0, 33.0], [34.9, 31.5], 55.7, 1.6, {}), MISSILE([50.5, 34.0], [35.2, 32.6], 56.1, 1.6, {})] },
  { v: 58.3, k: 'map', tr: 'zoom', cam: K([58.3, 55, 27, 90], [62.5, 56.4, 26.6, 330]), layers: [HL('Iran', 58.3, RED), LBL('होर्मुज़', [56.6, 26.6], 59.5, { dot: false, size: 64, dy: -160 }), SHIPS([[57.6, 25.6], [56.9, 26.2], [56.5, 26.45], [55.9, 26.55]], 58.6, { n: 6, per: 14, size: 13, stopAt: 63.0 }), BARRIER([56.25, 26.95], [56.48, 26.25], 63.0, { stamp: 'सबसे बड़ा हथियार', sx: 360, sy: -40, ss: 70 })] },
]);
// ================= S05 March =================
scene(OFF.S05, DUR.S05, () => [
  { v: -.4, k: 'map', cam: K([-.4, 56.4, 26.6, 330], [8, 56.45, 26.6, 380]), layers: [HL('Iran', -.4, RED), HL('Oman', -.4, C.amber), MEASURE([56.47, 26.40], [56.40, 26.78], .8, '', { num: 33, unit: ' किमी', dur: 1.3, lx: 230, size: 64 }), SHIPS([[57.6, 25.6], [56.9, 26.2], [56.5, 26.45], [55.9, 26.55]], -.4, { n: 6, per: 14, size: 13, stopAt: 8.8 }), BARRIER([56.25, 26.95], [56.48, 26.25], 8.8, { stamp: 'रास्ता बंद', sx: 330, sy: -60, ss: 100 }), TITLE('मार्च', -.2, { y: 140, size: 64, box: true, col: GOLD })] },
  { v: 11.0, k: 'gfx', tr: 'whip', fn: G_oil({ at: 11.2, pctAt: 18.9, recAt: 15.0 }) },
  { v: 21.6, k: 'vid', id: 'F10', fx: ['rain'], tr: 'zoom', over: OV(TITLE('भारत में भी पेट्रोल-डीज़ल महँगे', 22.2, { y: 160, size: 70 })) },
  { v: 26.2, k: 'vid', id: 'F11', fx: ['flashes'], tr: 'fade', dark: .2, over: OV(TITLE('लेकिन एक शाम...', 27.0, { y: 170, size: 90, glow: 'rgba(255,190,60,.9)', cueT: 'rise' })) },
  { v: 34.0, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'F11', dark: .55, pre: '8 मार्च • अहमदाबाद', preAt: 34.2, text: 'T20 वर्ल्ड कप फ़ाइनल', size: 120, at: 36.0, sub: 'भारत बनाम न्यूज़ीलैंड', subAt: 38.6 }) },
  { v: 42.7, k: 'gfx', tr: 'whip', fn: G_score({ indAt: 43.4, nzAt: 52.0, winAt: 56.1 }) },
  { v: 59.5, k: 'vid', id: 'F12', fx: ['dust', 'flashes'], tr: 'zoom', over: OV(TITLE('बुमराह: 4 विकेट, 15 रन', 60.2, { y: 160, size: 80, glow: 'rgba(60,140,255,.9)' }), TITLE('संजू सैमसन • प्लेयर ऑफ़ द टूर्नामेंट', 64.3, { y: 880, size: 62, col: GOLD })) },
  { v: 69.1, k: 'gfx', tr: 'flash', fn: G_records({ bg: 'F13', title: 'भारत: तीन रिकॉर्ड', rows: [['पहली टीम जिसने ख़िताब बचाया', 69.4], ['पहली टीम जिसने घर में जीता', 74.7], ['पहली टीम: तीसरी ट्रॉफ़ी', 79.6]] }) },
]);
// ================= S06 April–May =================
scene(OFF.S06, DUR.S06, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_slam({ bg: 'F09', dark: .65, pre: '8 अप्रैल', preAt: -.2, text: 'दो हफ़्ते का युद्धविराम', size: 110, at: 1.6, over: ST('बार-बार टूटा', 7.5, W / 2, 680, 100) }) },
  { v: 10.0, k: 'gfx', tr: 'whip', fn: G_month(4, { tint: '#3a0f1f', glow: 'rgba(255,80,60,.9)', at: 10.4 }) },
  { v: 12.0, k: 'vid', id: 'M06', alt: 'F14', fx: ['dust'], tr: 'zoom', over: OV(TITLE('22 लाख+ बच्चे', 12.6, { y: 420, size: 130, glow: 'rgba(255,190,60,.9)', cueT: 'slam' }), TITLE('एक बुरा सपना', 15.0, { y: 580, size: 70, col: '#ddd', cue: false })) },
  { v: 17.9, k: 'vid', id: 'F14', fx: ['dust', 'flicker'], tr: 'whip', over: OV(TITLE('3 मई • NEET-UG', 18.2, { y: 160, size: 80, box: true, col: RED }), ST('परीक्षा रद्द', 25.0, W / 2, 520, 130)) },
  { v: 27.7, k: 'img', img: 'F14', fx: ['dust'], mv: 1, tr: 'fade', dark: .45, over: OV(TITLE('सालों की मेहनत...', 27.9, { y: 420, size: 100 }), TITLE('एक झटके में अधर में', 30.0, { y: 560, size: 66, col: GOLD2 })) },
  { v: 32.9, k: 'vid', id: 'M06', alt: bgCyber, tr: 'whip', over: OV(...['दिल्ली', 'कोलकाता', 'पटना', 'रांची'].map((c, i) => TITLE(c, 33.2 + i * .9, { x: 360 + i * 400, y: 300, size: 66, box: true, col: GOLD })), TITLE('इस्तीफ़े की माँग', 39.6, { y: 560, size: 90 }), ST('जाँच CBI को', 42.8, W / 2, 760, 90, CYAN)) },
  { v: 46.3, k: 'vid', id: 'F15', fx: ['dust'], tr: 'flash', over: OV(TITLE('4 मई • चुनाव नतीजे', 46.6, { y: 420, size: 110, glow: 'rgba(255,190,60,.9)' })) },
  { v: 52.1, k: 'gfx', tr: 'whip', fn: G_results({ cards: [
      { state: 'पश्चिम बंगाल', at: 52.3, head: 'पहली बार BJP', lines: [['15 साल का राज ख़त्म', 57.8], ['ममता भवानीपुर से हारीं', 62.8]] },
      { state: 'तमिलनाडु', at: 66.8, head: 'TVK सबसे बड़ी', lines: [['विजय की नई पार्टी', 67.6], ['द्रविड़ राजनीति को झटका', 71.0]] },
      { state: 'केरल', at: 79.2, head: 'UDF की वापसी', lines: [] },
      { state: 'असम', at: 83.2, head: 'BJP ने सत्ता बचाई', lines: [] }] }) },
]);
// ================= S07 June–July =================
scene(OFF.S07, DUR.S07, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_month(5, { tint: '#2a1a08', at: 0 }) },
  { v: 1.7, k: 'map', tr: 'flash', shake: t => (t > A(5.9) && t < A(7.4)) || (t > A(8.0) && t < A(9.8)) ? 3 : 0, cam: K([1.7, -66.5, 8.5, 70], [11.4, -66.8, 9.5, 110]), layers: [HL('Venezuela', 2.0, RED), TITLE('24 जून • वेनेज़ुएला', 2.0, { y: 140, size: 64, box: true, col: RED }), RING([-67.5, 10.4], 5.9, 140, { col: C.orange }), BURST([-67.5, 10.4], 5.9, { big: true, s: 1.3 }), TITLE('7.2', 6.0, { x: 560, y: 520, size: 160, glow: 'rgba(255,140,30,.9)', cueT: 'slam' }), RING([-66.0, 10.3], 8.0, 200, { col: RED }), BURST([-66.0, 10.3], 8.0, { big: true, s: 1.6 }), TITLE('7.5', 8.1, { x: 1360, y: 520, size: 180, glow: 'rgba(255,50,30,.95)', cueT: 'slam' })] },
  { v: 11.6, k: 'vid', id: 'F16', fx: ['dust', 'shake'], tr: 'flash', over: OV(TITLE('इमारतें ताश के पत्तों की तरह गिरीं', 12.8, { y: 900, size: 60, col: '#fff' })) },
  { v: 16.5, k: 'vid', id: 'F17', fx: ['dust', 'smoke'], tr: 'whip', over: OV(ST('मौतें 6,500+', 21.7, W / 2, 400, 120), TITLE('2026 का सबसे जानलेवा भूकंप', 25.2, { y: 620, size: 66, col: GOLD2 })) },
  { v: 29.8, k: 'gfx', tr: 'zoom', fn: G_month(6, { sub: 'भारत के लिए गर्व का महीना', subAt: 31.0, at: 30.1, glow: 'rgba(255,170,30,.9)' }) },
  { v: 35.0, k: 'vid', id: 'F18', fx: ['smoke', 'shake'], tr: 'flash', over: OV(TITLE('18 जुलाई • श्रीहरिकोटा', 35.3, { y: 150, size: 66, box: true, col: GOLD }), TITLE('विक्रम-1 • स्काईरूट', 41.0, { y: 880, size: 80, glow: 'rgba(255,170,30,.9)' })) },
  { v: 46.3, k: 'vid', id: 'F19', alt: 'F01', fx: ['dust'], tr: 'zoom', over: OV(TITLE('पहली ही कोशिश में', 46.6, { y: 160, size: 64, col: GOLD2 }), TITLE('2 सैटेलाइट अंतरिक्ष में', 47.8, { y: 880, size: 84, glow: 'rgba(60,180,255,.9)', cueT: 'slam' })) },
  { v: 52.2, k: 'gfx', tr: 'flash', fn: G_slam({ bg: 'F18', dark: .55, pre: 'भारत की धरती से', preAt: 52.4, text: 'पहला प्राइवेट ऑर्बिटल लॉन्च', size: 100, at: 54.0, dust: true }) },
  { v: 60.3, k: 'img', img: 'F01', fx: ['dust'], mv: 0, tr: 'zoom', dark: .3, over: OV(TITLE('भारत अब उन गिने-चुने देशों में', 61.0, { y: 420, size: 80, glow: 'rgba(255,190,60,.8)' })) },
  { v: 70.3, k: 'gfx', tr: 'whip', fn: G_slam({ bgf: t => { if (hasImg('F20')) imgBg('F20', t, A(70.3), A(79.7), { dark: .55 }); else stageBg(t, '#3a0a0a'); }, pre: '19 जुलाई • अमेरिका', preAt: 70.5, text: 'फ़ुटबॉल वर्ल्ड कप फ़ाइनल', size: 100, at: 72.0, sub: 'स्पेन बनाम अर्जेंटीना', subAt: 76.0 }) },
  { v: 79.7, k: 'gfx', tr: 'zoom', fn: G_clock({ at: 79.9, ninetyAt: 82.2, etAt: 83.2, goalAt: 86.0, scoreAt: 86.8, champAt: 90.4 }) },
]);
// ================= S08 Aug–Oct =================
scene(OFF.S08, DUR.S08, () => [
  { v: -.4, k: 'vid', id: 'M04', alt: bgCyber, over: OV(TITLE('अपराध जो आपके फ़ोन तक पहुँच चुका है', .4, { y: 300, size: 64, col: '#ddd' }), t => glitchTxt('"डिजिटल अरेस्ट"', W / 2, 540, 150, t, A(5.3))) },
  { v: 7.7, k: 'vid', id: 'M04', alt: bgCyber, tr: 'whip', over: OV(...['पुलिस', 'CBI', 'जज'].map((c, i) => TITLE(c, 8.6 + i * .8, { x: 560 + i * 400, y: 300, size: 80, box: true, col: RED })), ST('नकली कोर्ट', 13.4, W / 2, 560, 110, '#ffcc00'), TITLE('डराकर पैसे ट्रांसफ़र', 15.6, { y: 780, size: 66, col: '#fff' })) },
  { v: 19.1, k: 'vid', id: 'M07', alt: bgCyber, tr: 'flash', over: OV(TITLE('सरकार ने सुप्रीम कोर्ट को बताया', 19.4, { y: 300, size: 56, col: '#ddd' }), TITLE('₹3,000 करोड़', 24.3, { y: 500, size: 170, glow: 'rgba(255,40,60,.95)', cueT: 'slam' }), TITLE('लोग गँवा चुके', 25.6, { y: 650, size: 60, col: GOLD2, cue: false })) },
  { v: 27.8, k: 'vid', id: 'M05', alt: bgCyber, tr: 'whip', over: OV(TITLE('मुंबई • 72 साल के कारोबारी', 28.4, { y: 300, size: 66 }), ST('₹58 करोड़ ठगे', 32.6, W / 2, 520, 120), RP(28.4)) },
  { v: 35.5, k: 'vid', id: 'M14', alt: t => stageBg(t, '#2a1a08'), tr: 'zoom', over: OV(TITLE('अगस्त', 35.7, { y: 160, size: 64, box: true, col: GOLD }), TITLE('सुप्रीम कोर्ट के सख़्त आदेश', 36.4, { y: 440, size: 96, glow: 'rgba(255,190,60,.9)' }), TITLE('बैंकों के लिए नए नियम', 39.4, { y: 580, size: 66, col: GOLD2 })) },
  { v: 42.6, k: 'gfx', tr: 'flash', fn: G_warn({ at: 42.6, lines: [['"डिजिटल अरेस्ट" जैसी कोई चीज़ नहीं', 43.4], ['पुलिस वीडियो कॉल पर गिरफ़्तार नहीं करती', 47.6], ['ऐसा कॉल आए, तो फ़ौरन काटिए', 52.8]], numAt: 57.4 }) },
  { v: 61.2, k: 'gfx', tr: 'whip', fn: G_month(9, { sub: 'खेल के मैदान से अच्छी ख़बर', subAt: 62.0, at: 61.5, glow: 'rgba(46,229,157,.9)' }) },
  { v: 65.6, k: 'gfx', tr: 'zoom', fn: G_medals({ totAt: 68.1, m: [['गोल्ड', 21, 71.4, '#ffcf4a'], ['सिल्वर', 27, 72.8, '#d6dde6'], ['ब्रॉन्ज़', 37, 74.4, '#d98a4a']], rankAt: 76.3 }) },
]);
// ================= S09 November =================
scene(OFF.S09, DUR.S09, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_month(10, { at: -.1 }) },
  { v: 1.2, k: 'gfx', tr: 'whip', fn: G_house({ at: 3.6, bigAt: 8.7, trumpAt: 17.8 }) },
  { v: 23.7, k: 'vid', id: 'M12', alt: bgNeon, tr: 'flash', over: OV(TITLE('और फिर... एक वीडियो गेम', 24.0, { y: 440, size: 100, glow: 'rgba(255,79,163,.95)', cueT: 'rise' }), TITLE('जिसने दुनिया हिला दी', 26.2, { y: 580, size: 70, col: '#ffd23f' })) },
  { v: 29.8, k: 'vid', id: 'F23', alt: bgNeon, tr: 'zoom', over: OV(TITLE('सालों के इंतज़ार के बाद', 30.0, { y: 300, size: 60, col: '#ddd' }), TITLE('GTA 6', 32.1, { y: 500, size: 220, glow: 'rgba(255,79,163,.95)', cueT: 'slam' })) },
  { v: 36.4, k: 'gfx', tr: 'flash', fn: G_game({ at: 37.0 }) },
  { v: 40.9, k: 'gfx', tr: 'whip', fn: G_slam({ bgf: bgNeon, text: 'मनोरंजन इतिहास का', size: 100, at: 41.3, sub: 'सबसे बड़ा लॉन्च', subAt: 42.4, subSize: 110, subCol: '#ffd23f', glow: 'rgba(255,79,163,.95)', col: '#fff', over: (t) => txt('किसी भी फ़िल्म, किताब या गेम से बड़ा', W / 2, 820, 52, '#fff', { a: fadeA(t, A(44.6)) }) }) },
]);
// ================= S10 December =================
scene(OFF.S10, DUR.S10, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_month(11, { sub: 'साल का आख़िरी धमाका', subAt: .4, at: -.1, glow: 'rgba(255,80,60,.9)' }) },
  { v: 2.0, k: 'gfx', tr: 'whip', fn: G_donut({ yearAt: 6.6, pctAt: 11.4 }) },
  { v: 16.0, k: 'vid', id: 'F24', alt: t => stageBg(t, '#0c2040'), tr: 'zoom', over: OV(TITLE('10 दिसंबर • इज़राइल', 16.3, { y: 200, size: 72, box: true, col: GOLD }), TITLE('नेतन्याहू सत्ता से बाहर', 19.6, { y: 460, size: 96, glow: 'rgba(80,140,255,.9)', cueT: 'slam' }), TITLE('गादी आइज़नकोट नए प्रधानमंत्री', 22.8, { y: 620, size: 70, col: GOLD2 })) },
  { v: 28.9, k: 'gfx', tr: 'flash', fn: G_slam({ bgf: bgGold, pre: '16 दिसंबर • IPL ऑक्शन', preAt: 29.0, text: '₹28 करोड़', size: 220, at: 30.6, sub: 'मथीशा पथिराना • IPL इतिहास की सबसे बड़ी बोली', subAt: 32.8, subSize: 54, dust: true }) },
  { v: 40.1, k: 'map', tr: 'whip', theme: 'red', cam: K([40.1, 56.2, 26.6, 200], [53, 56.4, 26.5, 260]), layers: [HL('Iran', 40.1, RED), HL('Oman', 40.1, C.amber), TITLE('होर्मुज़ अब भी अशांत', 40.4, { y: 140, size: 70 }), TITLE('18 दिसंबर', 45.8, { y: 240, size: 64, box: true, col: RED }),
      ...[[56.0, 26.3], [56.7, 26.1], [56.3, 26.0], [57.0, 25.7], [55.7, 26.5], [56.9, 26.3], [55.4, 26.2], [57.2, 26.0]].map((ll, i) => BURST(ll, 49.6 + i * .25, { big: i === 0, s: 1.1 })),
      TITLE('एक दिन में 8 जहाज़ों पर हमला', 50.0, { y: 900, size: 70, glow: 'rgba(255,60,30,.9)', cue: false }), FN(t => { if (t > A(52.7)) stamp('रिकॉर्ड', 1500, 560, t, A(52.7), 80, RED, .06); })] },
  { v: 56.2, k: 'vid', id: 'M13', alt: 'F18', fx: ['smoke'], tr: 'zoom', over: OV(TITLE('गगनयान की पहली उड़ान', 56.6, { y: 180, size: 84 }), ST('2027', 59.9, W / 2, 520, 160, GOLD)) },
]);
// ================= S11 ledger =================
scene(OFF.S11, DUR.S11, () => [
  { v: -.4, k: 'gfx', tr: 'zoom', fn: G_ledger({ gAt: 4.2, lAt: 1e6, gains: [['वर्ल्ड कप ट्रॉफ़ी', 5.2], ['85 एशियन गेम्स मेडल', 7.1], ['अंतरिक्ष में प्राइवेट रॉकेट', 9.9], ['यूरोप के साथ बड़ी डील', 12.5], ['महिलाओं के लिए 33% सीटें', 15.8]], losses: [] }) },
  { v: 19.7, k: 'gfx', tr: 'whip', fn: G_gdp({ numAt: 23.1, passAt: 26.4, fourAt: 29.5, imfAt: 33.6 }) },
  { v: 40.1, k: 'gfx', tr: 'whip', fn: G_ledger({ gAt: 40.1, lAt: 40.6, gains: [['वर्ल्ड कप ट्रॉफ़ी', -9], ['85 एशियन गेम्स मेडल', -9], ['अंतरिक्ष में प्राइवेट रॉकेट', -9], ['यूरोप के साथ बड़ी डील', -9], ['महिलाओं के लिए 33% सीटें', -9]], losses: [['जंग जो अब भी जारी', 43.1], ['महँगा तेल', 47.2], ['NEET का टूटा भरोसा', 48.6], ['डिजिटल ठगी', 50.9], ['हादसे, उजड़े घर', 52.9]] }) },
]);
// ================= S12 poll =================
scene(OFF.S12, DUR.S12, () => [{ v: -.4, k: 'gfx', fn: G_poll({ q2: 7.2, cAt: 12.4 }) }]);
// ================= S13 subscribe =================
scene(OFF.S13, DUR.S13, () => [{ v: -.4, k: 'gfx', tr: 'fade', fn: G_subscribe({ flipAt: 8.4 }) }]);
}
