/* Bid Document Checklist & Annexure Templates — custom tool (see tools/README.md). */
(function () {
  'use strict';

  var TYPES = [['all', 'All tender types'], ['works', 'Works (civil / electrical)'], ['goods', 'Goods / supply'],
    ['services', 'Services'], ['manpower', 'Manpower / security / housekeeping'], ['gem', 'GeM bid']];

  var CATS = ['Registration & identity', 'Financial', 'Technical', 'Bid security', 'Declarations', 'Submission'];

  // t: tender types the item applies to ('*' = every type).
  var ITEMS = [
    { id: 'pan', cat: 0, t: '*', text: 'PAN card of the firm', help: 'Proprietor\'s PAN for a proprietorship.' },
    { id: 'gst', cat: 0, t: '*', text: 'GST registration certificate', help: 'GSTIN must match the bidder name and state of supply.' },
    { id: 'udyam', cat: 0, t: '*', text: 'Udyam (MSME) registration certificate', help: 'Needed to claim MSE benefits such as EMD exemption or purchase preference.' },
    { id: 'incorp', cat: 0, t: '*', text: 'Certificate of incorporation / partnership deed / proprietorship proof', help: 'With MoA-AoA or LLP agreement where relevant.' },
    { id: 'dsc', cat: 0, t: 'works goods services manpower', text: 'Class 3 Digital Signature Certificate (DSC), valid on bid date', help: 'Signing + encryption DSC in the authorised signatory\'s name.' },
    { id: 'gemprofile', cat: 0, t: 'gem', text: 'GeM seller profile complete (vendor assessment / OEM panel, Aadhaar e-sign ready)', help: 'Bank account, PAN, GST and offices verified on GeM.' },
    { id: 'epf', cat: 0, t: 'services manpower', text: 'EPF registration (establishment code)', help: 'Mandatory for manpower contracts; quote the code in the bid.' },
    { id: 'esic', cat: 0, t: 'services manpower', text: 'ESIC registration', help: 'Where ESIC is notified for the work location.' },
    { id: 'clra', cat: 0, t: 'manpower', text: 'Labour licence under CLRA Act / PSARA licence (security agencies), if asked', help: 'Usually obtained after award; check the NIT.' },
    { id: 'contreg', cat: 0, t: 'works', text: 'Contractor registration of the required class (if the NIT asks)', help: 'e.g. CPWD / PWD / MES enlistment.' },

    { id: 'turnover', cat: 1, t: '*', text: 'Turnover certificate from a CA (with UDIN) for the years asked', help: 'Match the financial years and format in the NIT.' },
    { id: 'itr', cat: 1, t: '*', text: 'Income-tax returns (ITR acknowledgements) — last 3 years' },
    { id: 'bs', cat: 1, t: '*', text: 'Audited balance sheets and P&L accounts' },
    { id: 'solvency', cat: 1, t: 'works services manpower', text: 'Solvency certificate from a bank (if asked)', help: 'Check the minimum amount and validity (often issued within the last 6–12 months).' },
    { id: 'bank', cat: 1, t: '*', text: 'Bank details / cancelled cheque / e-payment mandate form' },

    { id: 'wo', cat: 2, t: '*', text: 'Work orders + completion / performance certificates for similar works', help: 'Certificates should show value, date of completion and client.' },
    { id: 'similar', cat: 2, t: '*', text: 'Experience checked against the NIT\'s definition of "similar work"', help: 'Value, period (last N years) and type of client as defined in the NIT.' },
    { id: 'oem', cat: 2, t: 'goods gem', text: 'OEM authorisation (manufacturer authorisation form)', help: 'Specific to this tender ID, on OEM letterhead.' },
    { id: 'iso', cat: 2, t: 'goods services gem', text: 'ISO / BIS / other licences and test reports asked in the NIT' },
    { id: 'equip', cat: 2, t: 'works', text: 'List of plant & equipment (owned / leased) with proof' },
    { id: 'staff', cat: 2, t: 'works services manpower', text: 'Key personnel CVs with qualification certificates' },

    { id: 'emd', cat: 3, t: '*', text: 'EMD: DD / bank guarantee / online payment receipt', help: 'Amount, validity and beneficiary exactly as in the NIT.' },
    { id: 'emdex', cat: 3, t: '*', text: 'EMD exemption proof, if claiming (Udyam / DPIIT startup certificate)', help: 'Exemption applies only if the NIT allows it for the item / category.' },
    { id: 'bsd', cat: 3, t: '*', text: 'Bid security declaration (if the NIT allows it in lieu of EMD)' },

    { id: 'blacklist', cat: 4, t: '*', text: 'Non-blacklisting affidavit / undertaking' },
    { id: 'accept', cat: 4, t: '*', text: 'Undertaking of acceptance of tender terms & conditions' },
    { id: 'ip', cat: 4, t: '*', text: 'Integrity pact, signed (if applicable)' },
    { id: 'mii', cat: 4, t: 'works goods services gem', text: 'Make in India local-content self-certificate (Class-I / Class-II)' },
    { id: 'coi', cat: 4, t: '*', text: 'No-conflict-of-interest declaration' },
    { id: 'annex', cat: 4, t: '*', text: 'All other annexures / forms in the exact format of the NIT' },

    { id: 'boq', cat: 5, t: 'works goods services manpower', text: 'Price bid filled only in the BOQ format (BOQ file not altered)' },
    { id: 'gemprice', cat: 5, t: 'gem', text: 'Price entered only on the GeM portal — no prices in technical documents' },
    { id: 'sign', cat: 5, t: '*', text: 'Every page signed & stamped by the authorised signatory (with POA / board resolution)' },
    { id: 'size', cat: 5, t: '*', text: 'Files within the size limit and allowed format (readable PDF scans)' },
    { id: 'time', cat: 5, t: '*', text: 'Submit well before the closing time — not in the last hour' },
    { id: 'ack', cat: 5, t: '*', text: 'Download and keep the bid submission acknowledgement' }
  ];

  /* ---------- pure helpers (exported for tests) ---------- */
  function appliesTo(item, type) {
    if (!type || type === 'all' || item.t === '*') return true;
    return (' ' + item.t + ' ').indexOf(' ' + type + ' ') >= 0;
  }
  function filterItems(items, type) {
    var out = [];
    for (var i = 0; i < items.length; i++) if (appliesTo(items[i], type)) out.push(items[i]);
    return out;
  }
  function progress(items, ticked) {
    var done = 0; ticked = ticked || {};
    for (var i = 0; i < items.length; i++) if (ticked[items[i].id]) done++;
    var total = items.length;
    return { done: done, total: total, pct: total ? Math.round(done * 100 / total) : 0 };
  }
  function fillTemplate(text, values) {
    return String(text).replace(/\[([A-Z %]+)\]/g, function (m, key) {
      var v = values && values[key];
      return v !== undefined && v !== null && String(v).trim() !== '' ? String(v) : m;
    });
  }

  /* ---------- annexure templates (generic drafts) ---------- */
  var PH = [['COMPANY NAME', 'Company / firm name'], ['COMPANY ADDRESS', 'Registered address'], ['TENDER ID', 'Tender ID / NIT no.'],
    ['TENDER TITLE', 'Name of work / item'], ['AUTHORITY NAME', 'Tendering authority'], ['SIGNATORY NAME', 'Authorised signatory'],
    ['DESIGNATION', 'Designation'], ['PLACE', 'Place'], ['DATE', 'Date'],
    ['SUSPENSION PERIOD', 'Suspension period (bid security decl.)'], ['LOCAL CONTENT %', 'Local content % (MII)'], ['CLASS', 'Class-I / Class-II (MII)'],
    ['LOCATION OF VALUE ADDITION', 'Location of value addition (MII)']];

  var TPL = {
    blacklist: {
      title: 'Non-blacklisting affidavit',
      en: 'AFFIDAVIT / UNDERTAKING REGARDING NON-BLACKLISTING\n(On non-judicial stamp paper of the value required by the NIT / State, attested by a Notary if the NIT so requires)\n\n' +
        'I, [SIGNATORY NAME], [DESIGNATION] of M/s [COMPANY NAME], having its office at [COMPANY ADDRESS], do hereby solemnly affirm and declare as under:\n\n' +
        '1. That I am the authorised signatory of M/s [COMPANY NAME] and am competent to make this declaration.\n' +
        '2. That M/s [COMPANY NAME] and its proprietor / partners / directors have not been blacklisted, debarred or suspended by any Central / State Government department, PSU or autonomous body as on the date of submission of the bid for Tender No. [TENDER ID] – [TENDER TITLE] of [AUTHORITY NAME].\n' +
        '3. That no such blacklisting / debarment order is in force against the firm on the date of this affidavit. [If any past order existed and has expired, give its details here.]\n' +
        '4. That if the above statement is found false at any stage, [AUTHORITY NAME] shall be at liberty to reject the bid / terminate the contract, forfeit the EMD / performance security and take any other action as per the tender conditions and law.\n\n' +
        'Deponent\n[SIGNATORY NAME], [DESIGNATION]\nM/s [COMPANY NAME]\n\n' +
        'VERIFICATION\nVerified at [PLACE] on [DATE] that the contents of the above affidavit are true and correct to the best of my knowledge and belief and nothing material has been concealed therefrom.\n\nDeponent',
      hi: 'काली सूची में न होने (नॉन-ब्लैकलिस्टिंग) संबंधी शपथ-पत्र / वचन-पत्र\n(निविदा सूचना (NIT) / राज्य द्वारा निर्धारित मूल्य के गैर-न्यायिक स्टाम्प पेपर पर; NIT में अपेक्षित हो तो नोटरी द्वारा सत्यापित)\n\n' +
        'मैं, [SIGNATORY NAME], [DESIGNATION], मैसर्स [COMPANY NAME], कार्यालय पता [COMPANY ADDRESS], सत्यनिष्ठा से प्रतिज्ञान करता/करती हूँ और निम्नानुसार घोषणा करता/करती हूँ:\n\n' +
        '1. मैं मैसर्स [COMPANY NAME] का/की अधिकृत हस्ताक्षरकर्ता हूँ और यह घोषणा करने के लिए सक्षम हूँ।\n' +
        '2. [AUTHORITY NAME] की निविदा संख्या [TENDER ID] – [TENDER TITLE] में बोली जमा करने की तिथि तक मैसर्स [COMPANY NAME] तथा इसके स्वामी / साझेदार / निदेशक किसी भी केंद्र / राज्य सरकार के विभाग, सार्वजनिक उपक्रम (PSU) या स्वायत्त निकाय द्वारा न तो काली सूची में डाले गए हैं, न ही प्रतिबंधित (डिबार) या निलंबित किए गए हैं।\n' +
        '3. इस शपथ-पत्र की तिथि को फर्म के विरुद्ध ऐसा कोई आदेश प्रभावी नहीं है। [यदि पहले कोई आदेश था जो समाप्त हो चुका है, तो उसका विवरण यहाँ दें।]\n' +
        '4. यदि उपरोक्त कथन किसी भी चरण में असत्य पाया जाए, तो [AUTHORITY NAME] बोली अस्वीकार करने / अनुबंध समाप्त करने, बयाना राशि (EMD) / कार्य-निष्पादन प्रतिभूति जब्त करने तथा निविदा शर्तों एवं विधि के अनुसार अन्य कार्रवाई करने के लिए स्वतंत्र होगा।\n\n' +
        'अभिसाक्षी\n[SIGNATORY NAME], [DESIGNATION]\nमैसर्स [COMPANY NAME]\n\n' +
        'सत्यापन\nमैं सत्यापित करता/करती हूँ कि उपरोक्त शपथ-पत्र की सामग्री मेरी जानकारी और विश्वास के अनुसार सत्य एवं सही है और इसमें कोई महत्वपूर्ण तथ्य छिपाया नहीं गया है।\nस्थान: [PLACE]   दिनांक: [DATE]\n\nअभिसाक्षी'
    },
    accept: {
      title: 'Acceptance of tender terms',
      en: 'UNDERTAKING FOR ACCEPTANCE OF TENDER TERMS & CONDITIONS\n(On the bidder\'s letterhead)\n\nTo,\n[AUTHORITY NAME]\n\n' +
        'Subject: Unconditional acceptance of tender conditions – Tender No. [TENDER ID] – [TENDER TITLE]\n\nSir / Madam,\n\n' +
        '1. I / We have downloaded / obtained the tender document(s) for the above tender from the official portal / website of [AUTHORITY NAME].\n' +
        '2. I / We have read and understood all the terms and conditions of the tender, including all corrigenda / addenda issued up to the date of bid submission, and I / we accept them unconditionally.\n' +
        '3. I / We have not tampered with or modified the tender document(s), including the BOQ, in any manner. If any such change is found, our bid may be rejected and the EMD / bid security forfeited.\n' +
        '4. Our bid shall remain valid for the period specified in the tender document.\n' +
        '5. All information and documents submitted with the bid are true and correct. If anything is found false or incorrect at any stage, [AUTHORITY NAME] may reject our bid or terminate the contract and take action as per the tender conditions.\n\n' +
        'Yours faithfully,\n\n(Signature of authorised signatory with seal)\n[SIGNATORY NAME], [DESIGNATION]\nM/s [COMPANY NAME], [COMPANY ADDRESS]\nPlace: [PLACE]   Date: [DATE]',
      hi: 'निविदा नियम एवं शर्तों की स्वीकृति हेतु वचन-पत्र\n(बोलीदाता के लेटरहेड पर)\n\nसेवा में,\n[AUTHORITY NAME]\n\n' +
        'विषय: निविदा संख्या [TENDER ID] – [TENDER TITLE] की शर्तों की बिना शर्त स्वीकृति\n\nमहोदय / महोदया,\n\n' +
        '1. मैंने / हमने उपरोक्त निविदा के दस्तावेज़ [AUTHORITY NAME] के आधिकारिक पोर्टल / वेबसाइट से डाउनलोड / प्राप्त किए हैं।\n' +
        '2. मैंने / हमने बोली जमा करने की तिथि तक जारी सभी शुद्धिपत्रों (corrigenda / addenda) सहित निविदा की सभी नियम एवं शर्तें पढ़ और समझ ली हैं तथा उन्हें बिना किसी शर्त के स्वीकार करता/करते हैं।\n' +
        '3. मैंने / हमने निविदा दस्तावेज़ों, जिसमें BOQ भी शामिल है, में किसी भी प्रकार का परिवर्तन या छेड़छाड़ नहीं की है। ऐसा पाए जाने पर हमारी बोली अस्वीकार की जा सकती है और बयाना राशि (EMD) / बोली प्रतिभूति जब्त की जा सकती है।\n' +
        '4. हमारी बोली निविदा दस्तावेज़ में निर्दिष्ट अवधि तक वैध रहेगी।\n' +
        '5. बोली के साथ प्रस्तुत सभी जानकारी एवं दस्तावेज़ सत्य एवं सही हैं। किसी भी चरण में कुछ भी असत्य या गलत पाए जाने पर [AUTHORITY NAME] हमारी बोली अस्वीकार कर सकता है या अनुबंध समाप्त कर निविदा शर्तों के अनुसार कार्रवाई कर सकता है।\n\n' +
        'भवदीय,\n\n(अधिकृत हस्ताक्षरकर्ता के हस्ताक्षर एवं मुहर)\n[SIGNATORY NAME], [DESIGNATION]\nमैसर्स [COMPANY NAME], [COMPANY ADDRESS]\nस्थान: [PLACE]   दिनांक: [DATE]'
    },
    bsd: {
      title: 'Bid security declaration',
      en: 'BID SECURITY DECLARATION (in lieu of EMD)\n(Generic draft consistent with the bid-securing declaration allowed under Rule 170 of GFR 2017. Use the NIT\'s own format if one is given.)\n\nTo,\n[AUTHORITY NAME]\n\n' +
        'Tender No. [TENDER ID] – [TENDER TITLE]\n\nI / We, M/s [COMPANY NAME], [COMPANY ADDRESS], hereby accept and declare that:\n\n' +
        '1. If I / we withdraw or modify our bid during the period of bid validity; or\n' +
        '2. If, having been notified of the acceptance of our bid during the period of bid validity, I / we fail or refuse to sign the contract or to furnish the performance security within the time specified in the tender document,\n\n' +
        'then I / we shall be suspended from being eligible to bid in any contract with [AUTHORITY NAME] for the period of [SUSPENSION PERIOD] (as stated in the tender document) from the date of such notification.\n\n' +
        '3. I / We understand that this declaration shall expire if we are not the successful bidder, upon the earlier of (i) receipt of the notification of the name of the successful bidder, or (ii) thirty days after the expiry of the validity of our bid — or as otherwise stated in the tender document.\n\n' +
        '(Signature of authorised signatory with seal)\n[SIGNATORY NAME], [DESIGNATION]\nM/s [COMPANY NAME]\nPlace: [PLACE]   Date: [DATE]',
      hi: 'बोली प्रतिभूति घोषणा-पत्र (बयाना राशि / EMD के स्थान पर)\n(सामान्य वित्तीय नियमावली (GFR) 2017 के नियम 170 के अंतर्गत अनुमत बोली प्रतिभूति घोषणा के अनुरूप सामान्य प्रारूप। यदि NIT में अपना प्रारूप दिया है तो वही प्रयोग करें।)\n\nसेवा में,\n[AUTHORITY NAME]\n\n' +
        'निविदा संख्या [TENDER ID] – [TENDER TITLE]\n\nमैं / हम, मैसर्स [COMPANY NAME], [COMPANY ADDRESS], स्वीकार एवं घोषणा करते हैं कि:\n\n' +
        '1. यदि मैं / हम बोली की वैधता अवधि के दौरान अपनी बोली वापस लेते हैं या उसमें संशोधन करते हैं; अथवा\n' +
        '2. यदि बोली की वैधता अवधि के दौरान हमारी बोली स्वीकार होने की सूचना मिलने के बाद मैं / हम निविदा दस्तावेज़ में निर्दिष्ट समय में अनुबंध पर हस्ताक्षर करने या कार्य-निष्पादन प्रतिभूति जमा करने में विफल रहते हैं या इनकार करते हैं,\n\n' +
        'तो ऐसी सूचना की तिथि से [SUSPENSION PERIOD] (निविदा दस्तावेज़ में बताई गई अवधि) के लिए मुझे / हमें [AUTHORITY NAME] के किसी भी अनुबंध में बोली लगाने हेतु अयोग्य (निलंबित) माना जाएगा।\n\n' +
        '3. मैं / हम समझते हैं कि यदि हम सफल बोलीदाता नहीं हैं, तो यह घोषणा (i) सफल बोलीदाता के नाम की सूचना प्राप्त होने, या (ii) हमारी बोली की वैधता समाप्त होने के तीस दिन बाद — इनमें से जो पहले हो — अथवा निविदा दस्तावेज़ में बताए अनुसार समाप्त हो जाएगी।\n\n' +
        '(अधिकृत हस्ताक्षरकर्ता के हस्ताक्षर एवं मुहर)\n[SIGNATORY NAME], [DESIGNATION]\nमैसर्स [COMPANY NAME]\nस्थान: [PLACE]   दिनांक: [DATE]'
    },
    mii: {
      title: 'Local content (Make in India)',
      en: 'SELF-CERTIFICATE OF LOCAL CONTENT\n(Public Procurement (Preference to Make in India) Order, 2017, as revised. Use the format prescribed in the NIT, if any.)\n\nTo,\n[AUTHORITY NAME]\n\n' +
        'Tender No. [TENDER ID] – [TENDER TITLE]\n\nI / We, M/s [COMPANY NAME], [COMPANY ADDRESS], hereby certify that:\n\n' +
        '1. The item(s) / work / service offered against the above tender has / have a local content of [LOCAL CONTENT %]% and we qualify as a [CLASS] local supplier. (Class-I local supplier: local content of 50% or more; Class-II local supplier: 20% or more but less than 50% — unless the NIT or the nodal ministry\'s notification prescribes a different percentage.)\n' +
        '2. The local value addition is made at: [LOCATION OF VALUE ADDITION].\n' +
        '3. I / We understand that a false declaration is a violation of the Order and may attract action, including debarment, as provided in the Order and the tender conditions.\n' +
        '4. [Where the procurement value is above ₹10 crore: a certificate from the statutory auditor or cost auditor (for companies), or a practising Cost Accountant / Chartered Accountant (for others), giving the percentage of local content, is enclosed.]\n\n' +
        '(Signature of authorised signatory with seal)\n[SIGNATORY NAME], [DESIGNATION]\nM/s [COMPANY NAME]\nPlace: [PLACE]   Date: [DATE]',
      hi: 'स्थानीय सामग्री (लोकल कंटेंट) का स्व-प्रमाणपत्र\n(सार्वजनिक खरीद (मेक इन इंडिया को वरीयता) आदेश, 2017, यथा संशोधित। यदि NIT में प्रारूप निर्धारित है तो वही प्रयोग करें।)\n\nसेवा में,\n[AUTHORITY NAME]\n\n' +
        'निविदा संख्या [TENDER ID] – [TENDER TITLE]\n\nमैं / हम, मैसर्स [COMPANY NAME], [COMPANY ADDRESS], प्रमाणित करते हैं कि:\n\n' +
        '1. उपरोक्त निविदा में प्रस्तावित वस्तु / कार्य / सेवा में स्थानीय सामग्री [LOCAL CONTENT %]% है और हम [CLASS] स्थानीय आपूर्तिकर्ता की श्रेणी में आते हैं। (श्रेणी-I स्थानीय आपूर्तिकर्ता: स्थानीय सामग्री 50% या अधिक; श्रेणी-II स्थानीय आपूर्तिकर्ता: 20% या अधिक किंतु 50% से कम — जब तक NIT या नोडल मंत्रालय की अधिसूचना में भिन्न प्रतिशत निर्धारित न हो।)\n' +
        '2. स्थानीय मूल्य संवर्धन (value addition) का स्थान: [LOCATION OF VALUE ADDITION]।\n' +
        '3. मैं / हम समझते हैं कि गलत घोषणा उक्त आदेश का उल्लंघन है और इस पर आदेश तथा निविदा शर्तों के अनुसार प्रतिबंध (डिबारमेंट) सहित कार्रवाई की जा सकती है।\n' +
        '4. [₹10 करोड़ से अधिक की खरीद में: स्थानीय सामग्री का प्रतिशत दर्शाने वाला सांविधिक लेखा परीक्षक या लागत लेखा परीक्षक (कंपनियों हेतु), अथवा प्रैक्टिसिंग कॉस्ट अकाउंटेंट / चार्टर्ड अकाउंटेंट (अन्य हेतु) का प्रमाणपत्र संलग्न है।]\n\n' +
        '(अधिकृत हस्ताक्षरकर्ता के हस्ताक्षर एवं मुहर)\n[SIGNATORY NAME], [DESIGNATION]\nमैसर्स [COMPANY NAME]\nस्थान: [PLACE]   दिनांक: [DATE]'
    }
  };
  var TPL_KEYS = ['blacklist', 'accept', 'bsd', 'mii'];

  /* ---------- UI ---------- */
  function render(root, TD) {
    var esc = TD.esc, KEY = 'tdtool:bid-document-checklist';
    var st = TD.store(KEY) || {};
    st.ticked = st.ticked || {}; st.type = st.type || 'all'; st.tpl = st.tpl || 'blacklist'; st.lang = st.lang || 'en';
    st.vals = st.vals || {}; st.edits = st.edits || {};
    function save() { TD.store(KEY, st); }

    root.innerHTML = '<div class="tt-x">' +
      '<div class="tt-x-box"><div class="tt-x-bar">' +
        '<label class="tt-f tt-x-grow" for="tt-bdc-type"><span>Tender type</span><select id="tt-bdc-type">' +
          TYPES.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === st.type ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') +
        '</select></label>' +
        '<button type="button" class="tt-x-btn" data-act="print">🖨 Print checklist</button>' +
        '<button type="button" class="tt-x-btn" data-act="clear">↺ Untick all</button></div>' +
        '<div class="tt-x-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><span></span></div><p class="tt-x-progtxt"></p></div>' +
      '<div class="tt-x-cats"></div>' +
      '<div class="tt-x-box tt-x-noprint"><h3>Annexure templates (English & हिंदी)</h3>' +
        '<div class="tt-warn">⚠️ If the tender document prescribes a format, use that format. These are generic drafts — get them checked by your CA / advocate before signing.</div>' +
        '<div class="tt-x-bar"><div class="tt-x-tabs" data-role="tpl">' + TPL_KEYS.map(function (k) {
          return '<button type="button" class="tt-btn" data-tpl="' + k + '">' + esc(TPL[k].title) + '</button>'; }).join('') + '</div>' +
        '<div class="tt-x-tabs" data-role="lang"><button type="button" class="tt-btn" data-lang="en">English</button><button type="button" class="tt-btn" data-lang="hi">हिंदी</button></div></div>' +
        '<p class="tt-note">Fill the details once — they replace the [PLACEHOLDERS] in every template. You can also edit the text directly.</p>' +
        '<div class="tt-x-fields">' + PH.map(function (p) {
          return '<label class="tt-f" for="tt-bdc-ph-' + esc(p[0].replace(/ /g, '-')) + '"><span>' + esc(p[1]) + '</span><span class="tt-in"><input type="text" id="tt-bdc-ph-' + esc(p[0].replace(/ /g, '-')) + '" data-ph="' + esc(p[0]) + '" value="' + esc(st.vals[p[0]] || '') + '" placeholder="[' + esc(p[0]) + ']"></span></label>'; }).join('') + '</div>' +
        '<textarea class="tt-x-ta" aria-label="Template text" spellcheck="false"></textarea>' +
        '<div class="tt-x-acts"><button type="button" data-act="copy">📋 Copy</button><button type="button" data-act="tprint">🖨 Print this template</button><button type="button" data-act="treset">↺ Reset template text</button></div></div>' +
      '<p class="tt-disclaimer">General guidance only. Always follow the tender document (NIT), its corrigenda and your CA / advocate. Your ticks and drafts are saved only in this browser.</p>' +
      '<pre class="tt-x-print"></pre></div>';

    var cats = root.querySelector('.tt-x-cats'), bar = root.querySelector('.tt-x-progress span'),
      ptxt = root.querySelector('.tt-x-progtxt'), ta = root.querySelector('.tt-x-ta'), pre = root.querySelector('.tt-x-print');

    function drawList() {
      var items = filterItems(ITEMS, st.type), h = '';
      CATS.forEach(function (c, ci) {
        var list = items.filter(function (it) { return it.cat === ci; }); if (!list.length) return;
        h += '<div class="tt-x-box"><h3>' + esc(c) + '</h3>' + list.map(function (it) {
          var on = !!st.ticked[it.id];
          return '<label class="tt-x-item' + (on ? ' is-done' : '') + '"><input type="checkbox" data-item="' + esc(it.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(it.text) +
            (it.help ? '<small>' + esc(it.help) + '</small>' : '') + '</span></label>'; }).join('') + '</div>';
      });
      cats.innerHTML = h; drawProgress();
    }
    function drawProgress() {
      var p = progress(filterItems(ITEMS, st.type), st.ticked);
      bar.style.width = p.pct + '%'; bar.parentNode.setAttribute('aria-valuenow', p.pct);
      ptxt.textContent = p.done + ' of ' + p.total + ' documents ready (' + p.pct + '%)' + (p.pct === 100 ? ' — all set, submit early!' : '');
    }
    function tplText() {
      var k = st.tpl + ':' + st.lang;
      return st.edits[k] !== undefined ? st.edits[k] : fillTemplate(TPL[st.tpl][st.lang], st.vals);
    }
    function drawTpl() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-tpl]'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-tpl') === st.tpl); });
      Array.prototype.forEach.call(root.querySelectorAll('[data-lang]'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-lang') === st.lang); });
      ta.value = tplText(); ta.setAttribute('lang', st.lang);
    }
    function printText(t) {
      pre.textContent = t; root.setAttribute('data-print', 'text');
      var done = function () { root.removeAttribute('data-print'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done); window.print(); setTimeout(done, 1500);
    }

    root.querySelector('#tt-bdc-type').addEventListener('change', function (e) { st.type = e.target.value; save(); drawList(); });
    cats.addEventListener('change', function (e) {
      var id = e.target.getAttribute('data-item'); if (!id) return;
      if (e.target.checked) st.ticked[id] = 1; else delete st.ticked[id];
      e.target.parentNode.classList.toggle('is-done', e.target.checked); save(); drawProgress();
    });
    root.querySelector('.tt-x-fields').addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-ph'); if (!k) return;
      st.vals[k] = e.target.value; st.edits = {}; save(); drawTpl();   // re-fill all templates from the new details
    });
    ta.addEventListener('input', function () { st.edits[st.tpl + ':' + st.lang] = ta.value; save(); });
    root.addEventListener('click', function (e) {
      var t = e.target, a = t.getAttribute('data-act');
      if (t.getAttribute('data-tpl')) { st.tpl = t.getAttribute('data-tpl'); save(); drawTpl(); return; }
      if (t.getAttribute('data-lang')) { st.lang = t.getAttribute('data-lang'); save(); drawTpl(); return; }
      if (a === 'print') window.print();
      if (a === 'clear') { st.ticked = {}; save(); drawList(); }
      if (a === 'copy') {
        var txt = ta.value;
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { t.textContent = '✓ Copied'; }, function () { ta.select(); });
        else { ta.select(); try { document.execCommand('copy'); t.textContent = '✓ Copied'; } catch (er) { /* user can copy manually */ } }
      }
      if (a === 'tprint') printText(ta.value);
      if (a === 'treset') { delete st.edits[st.tpl + ':' + st.lang]; save(); drawTpl(); }
    });
    drawList(); drawTpl();
  }

  var def = {
    title: 'Bid Document Checklist & Annexure Templates',
    render: render,
    ITEMS: ITEMS, CATS: CATS, TYPES: TYPES, TEMPLATES: TPL, PLACEHOLDERS: PH,
    appliesTo: appliesTo, filterItems: filterItems, progress: progress, fillTemplate: fillTemplate
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = def; }
  if (typeof TDTools !== 'undefined') { TDTools.register('bid-document-checklist', def); }
})();
