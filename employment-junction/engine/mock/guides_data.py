"""Knowledge content for mock-test pages (exam guides, section strategy, topic notes).
Only stable, well-known facts. Things that change every cycle (vacancies, exact dates, age relaxations, cut-offs) are NOT stated —
the page tells the reader to check the latest notification and links our job / syllabus posts instead.
"""

# exam_key -> guide
EXAMS = {
    "ssc-cgl-tier-1": dict(
        short="SSC CGL", full="Staff Selection Commission – Combined Graduate Level Examination", body="Staff Selection Commission (SSC)", site="ssc.gov.in",
        posts="Group B and Group C posts in central ministries and departments – Assistant Section Officer, Inspector (Income Tax, Central Excise, Examiner), "
              "Sub-Inspector (CBI, NIA), Auditor, Accountant, Junior Statistical Officer, Tax Assistant, Upper Division Clerk and more.",
        qual="Bachelor's degree from a recognised university (a few posts such as JSO / Statistical Investigator need Maths or Statistics).",
        age="Usually 18 to 32 years depending on the post (relaxation for reserved categories as per rules).",
        stages=["Tier 1 – Computer Based Examination (qualifying / screening)", "Tier 2 – Computer Based Examination (Paper I compulsory; Paper II/III for specific posts)",
                "Document verification (and skill test / CPT / DEST for the posts that need it)"],
        level="Graduate level", lang="English and Hindi (English section in English only)", search=["SSC CGL", "CGL"]),
    "ssc-chsl-tier-1": dict(
        short="SSC CHSL", full="Staff Selection Commission – Combined Higher Secondary (10+2) Level Examination", body="Staff Selection Commission (SSC)", site="ssc.gov.in",
        posts="Lower Division Clerk (LDC) / Junior Secretariat Assistant (JSA), Postal Assistant / Sorting Assistant and Data Entry Operator (DEO) in central government offices.",
        qual="12th (10+2) pass from a recognised board (DEO in some departments needs 12th with Science and Maths).",
        age="Usually 18 to 27 years (relaxation for reserved categories as per rules).",
        stages=["Tier 1 – Computer Based Examination", "Tier 2 – Computer Based Examination with skill / typing test module", "Document verification"],
        level="10+2 level", lang="English and Hindi (English section in English only)", search=["SSC CHSL", "CHSL"]),
    "ssc-mts": dict(
        short="SSC MTS", full="Staff Selection Commission – Multi Tasking (Non-Technical) Staff and Havaldar (CBIC & CBN) Examination", body="Staff Selection Commission (SSC)",
        site="ssc.gov.in", posts="Multi Tasking Staff (Group C, non-gazetted, non-ministerial) in central government offices, and Havaldar in CBIC and CBN.",
        qual="10th (Matriculation) pass from a recognised board.",
        age="Usually 18 to 25 years for MTS (18 to 27 for Havaldar and some MTS posts), with relaxation as per rules.",
        stages=["Computer Based Examination – Session I and Session II (both compulsory)", "Physical Efficiency Test (PET) / Physical Standard Test (PST) – Havaldar only",
                "Document verification"],
        level="10th (Matric) level", lang="English, Hindi and 13 regional languages", search=["SSC MTS", "MTS"]),
    "ssc-gd-constable": dict(
        short="SSC GD", full="Staff Selection Commission – Constable (General Duty) in CAPFs, SSF, Rifleman (GD) in Assam Rifles and Sepoy in NCB",
        body="Staff Selection Commission (SSC)", site="ssc.gov.in",
        posts="Constable (GD) in BSF, CISF, CRPF, ITBP, SSB, SSF, Rifleman (GD) in Assam Rifles and Sepoy in NCB.",
        qual="10th (Matriculation) pass from a recognised board.", age="Usually 18 to 23 years (relaxation for reserved categories as per rules).",
        stages=["Computer Based Examination (CBE)", "Physical Efficiency Test (PET) and Physical Standard Test (PST)", "Detailed / Review Medical Examination and document verification"],
        level="10th (Matric) level", lang="English, Hindi and 13 regional languages", search=["SSC GD", "GD Constable"]),
    "ssc-cpo-paper-1": dict(
        short="SSC CPO", full="Staff Selection Commission – Sub-Inspector in Delhi Police and Central Armed Police Forces Examination", body="Staff Selection Commission (SSC)",
        site="ssc.gov.in", posts="Sub-Inspector (Executive) in Delhi Police and Sub-Inspector (GD) in BSF, CISF, CRPF, ITBP and SSB.",
        qual="Bachelor's degree from a recognised university.", age="Usually 20 to 25 years (relaxation for reserved categories as per rules).",
        stages=["Paper I – Computer Based Examination", "Physical Standard Test (PST) and Physical Endurance Test (PET)", "Paper II – English Language & Comprehension",
                "Detailed Medical Examination and document verification"],
        level="Graduate level", lang="English and Hindi", search=["SSC CPO", "Sub Inspector"]),
    "rrb-ntpc-graduate-cbt-1": dict(
        short="RRB NTPC (Graduate)", full="Railway Recruitment Boards – Non-Technical Popular Categories (Graduate Level)", body="Railway Recruitment Boards (RRBs), Ministry of Railways",
        site="rrbcdg.gov.in and the regional RRB websites", posts="Station Master, Goods Train Manager, Chief Commercial cum Ticket Supervisor, Junior Account Assistant cum Typist and Senior Clerk cum Typist.",
        qual="Bachelor's degree from a recognised university.", age="Usually 18 to 36 years (relaxation as per rules).",
        stages=["CBT 1 (common screening test)", "CBT 2 (post-wise)", "Typing Skill Test or Computer Based Aptitude Test (for the posts that need it)", "Document verification and medical examination"],
        level="Graduate level", lang="English, Hindi and regional languages", search=["RRB NTPC", "NTPC"]),
    "rrb-ntpc-undergraduate-cbt-1": dict(
        short="RRB NTPC (Undergraduate)", full="Railway Recruitment Boards – Non-Technical Popular Categories (Undergraduate / 10+2 Level)",
        body="Railway Recruitment Boards (RRBs), Ministry of Railways", site="rrbcdg.gov.in and the regional RRB websites",
        posts="Commercial cum Ticket Clerk, Accounts Clerk cum Typist, Junior Clerk cum Typist and Trains Clerk.",
        qual="12th (10+2) pass from a recognised board.", age="Usually 18 to 33 years (relaxation as per rules).",
        stages=["CBT 1 (common screening test)", "CBT 2 (post-wise)", "Typing Skill Test (for typist posts)", "Document verification and medical examination"],
        level="10+2 level", lang="English, Hindi and regional languages", search=["RRB NTPC", "NTPC"]),
    "rrb-group-d": dict(
        short="RRB Group D", full="Railway Recruitment Boards – Level 1 posts (Group D)", body="Railway Recruitment Boards (RRBs), Ministry of Railways",
        site="rrbcdg.gov.in and the regional RRB websites", posts="Track Maintainer Grade IV, Helper / Assistant (Electrical, Mechanical, S&T, Engineering), Assistant Pointsman and other Level 1 posts.",
        qual="10th pass, or ITI / National Apprenticeship Certificate (as per the notification).", age="Usually 18 to 33 years (relaxation as per rules).",
        stages=["Computer Based Test (CBT)", "Physical Efficiency Test (PET)", "Document verification and medical examination"],
        level="10th / ITI level", lang="English, Hindi and regional languages", search=["RRB Group D", "Group D"]),
    "rrb-alp-cbt-1": dict(
        short="RRB ALP", full="Railway Recruitment Boards – Assistant Loco Pilot", body="Railway Recruitment Boards (RRBs), Ministry of Railways",
        site="rrbcdg.gov.in and the regional RRB websites", posts="Assistant Loco Pilot (Level 2) in Indian Railways.",
        qual="10th pass plus ITI / Course Completed Act Apprenticeship in the notified trades, or Diploma / Degree in Engineering (as per the notification).",
        age="Usually 18 to 30 years (relaxation as per rules).",
        stages=["CBT 1 (qualifying)", "CBT 2 (Part A and qualifying Part B)", "Computer Based Aptitude Test (CBAT)", "Document verification and medical examination (A-1 standard)"],
        level="ITI / Diploma level", lang="English, Hindi and regional languages", search=["RRB ALP", "Loco Pilot"]),
    "ibps-po-prelims": dict(
        short="IBPS PO", full="Institute of Banking Personnel Selection – Common Recruitment Process for Probationary Officers / Management Trainees",
        body="Institute of Banking Personnel Selection (IBPS)", site="ibps.in", posts="Probationary Officer / Management Trainee (Scale I officer) in the participating public sector banks.",
        qual="Bachelor's degree in any discipline from a recognised university.", age="Usually 20 to 30 years (relaxation as per rules).",
        stages=["Preliminary Examination (qualifying, three sections with sectional timing)", "Main Examination (objective + descriptive English)", "Interview",
                "Provisional allotment to banks"],
        level="Graduate level", lang="English and Hindi (English section in English)", search=["IBPS PO"]),
    "ibps-clerk-prelims": dict(
        short="IBPS Clerk", full="Institute of Banking Personnel Selection – Common Recruitment Process for Customer Service Associates (Clerks)",
        body="Institute of Banking Personnel Selection (IBPS)", site="ibps.in", posts="Customer Service Associate (Clerk) in the participating public sector banks.",
        qual="Bachelor's degree in any discipline; computer literacy; proficiency in the official language of the state applied for.",
        age="Usually 20 to 28 years (relaxation as per rules).",
        stages=["Preliminary Examination (qualifying)", "Main Examination (final merit)", "Language Proficiency Test (local language)", "Provisional allotment"],
        level="Graduate level", lang="English, Hindi and regional languages (English section in English)", search=["IBPS Clerk"]),
    "sbi-clerk-prelims": dict(
        short="SBI Clerk", full="State Bank of India – Junior Associate (Customer Support & Sales)", body="State Bank of India (SBI)", site="sbi.co.in/careers",
        posts="Junior Associate (Customer Support & Sales) – clerical cadre in SBI branches.",
        qual="Bachelor's degree in any discipline; knowledge of the local language of the state applied for.", age="Usually 20 to 28 years (relaxation as per rules).",
        stages=["Preliminary Examination (qualifying)", "Main Examination (final merit)", "Test of specified opted local language"],
        level="Graduate level", lang="English, Hindi and regional languages (English section in English)", search=["SBI Clerk", "Junior Associate"]),
    "gujarat-police-lrd": dict(
        short="Gujarat Police LRD", full="Gujarat Police – Lokrakshak (LRD) and Constable Recruitment", body="Gujarat Police Recruitment Board / Lokrakshak Recruitment Board (LRB)",
        site="ojas.gujarat.gov.in and lrdgujarat2021.in (current board website)", posts="Unarmed / Armed Police Constable, Lokrakshak (LRD) and SRPF Constable in Gujarat Police.",
        qual="12th (Higher Secondary) pass – check the latest notification for the exact qualification.", age="Usually 18 to 33 years (relaxation as per Gujarat government rules).",
        stages=["Physical test (running – qualifying)", "Objective written examination (Part A + Part B)", "Document verification and medical examination"],
        level="12th level", lang="Gujarati (English for some sections)", search=["Gujarat Police", "LRD", "Lokrakshak"]),
    "gsssb-cce-prelims": dict(
        short="GSSSB CCE", full="Gujarat Subordinate Service Selection Board – Combined Competitive Examination (Class-3, Group A & B)",
        body="Gujarat Subordinate Service Selection Board (GSSSB)", site="gsssb.gujarat.gov.in and ojas.gujarat.gov.in",
        posts="Class-3 posts in Gujarat government departments – Senior Clerk, Head Clerk, Office Assistant, Revenue Talati and other Group A / Group B posts.",
        qual="Graduation or 12th pass depending on the post (as per the notification); knowledge of Gujarati and Hindi; basic computer knowledge.",
        age="Usually 18 to 33–35 years depending on the post (relaxation as per rules).",
        stages=["Preliminary Examination (qualifying)", "Main Examination (Group A descriptive / Group B objective)", "Document verification"],
        level="12th / Graduate level", lang="Gujarati and English", search=["GSSSB", "CCE"]),
    "gpssb-talati-cum-mantri": dict(
        short="Talati cum Mantri", full="Gujarat – Talati cum Mantri (Panchayat Secretary)", body="Gujarat Panchayat Service Selection Board (GPSSB) / Gujarat government",
        site="gpssb.gujarat.gov.in and ojas.gujarat.gov.in", posts="Talati cum Mantri (Panchayat Secretary) in Gujarat gram panchayats.",
        qual="Graduation as per the latest rules (check the notification); basic computer knowledge; Gujarati and Hindi.", age="Usually 20 to 35 years (relaxation as per rules).",
        stages=["Objective written examination", "Document verification"], level="Graduate level", lang="Gujarati and English", search=["Talati", "GPSSB"]),
    "up-police-constable": dict(
        short="UP Police Constable", full="Uttar Pradesh Police – Constable (Civil Police) Recruitment", body="Uttar Pradesh Police Recruitment and Promotion Board (UPPRPB)",
        site="uppbpb.gov.in", posts="Constable (Civil Police), and Constable PAC / Armed Police in the same drive.",
        qual="12th (Intermediate) pass from a recognised board.", age="Usually 18 to 22 years for men and 18 to 25 for women (check the latest notification).",
        stages=["Written examination", "Document verification and Physical Standard Test (PST)", "Physical Efficiency Test (running – qualifying)", "Medical examination"],
        level="12th level", lang="Hindi and English", search=["UP Police Constable", "UP Police"]),
    "delhi-police-constable": dict(
        short="Delhi Police Constable", full="Delhi Police – Constable (Executive) Male and Female, conducted by SSC", body="Staff Selection Commission (SSC) for Delhi Police",
        site="ssc.gov.in", posts="Constable (Executive) in Delhi Police.",
        qual="12th (10+2) pass (some categories of Delhi Police employees' wards and ex-servicemen get relaxations). Male candidates need a valid LMV driving licence (as per recent notifications).",
        age="Usually 18 to 25 years (relaxation as per rules).",
        stages=["Computer Based Examination", "Physical Endurance & Measurement Test (PE&MT)", "Detailed medical examination and document verification"],
        level="12th level", lang="English and Hindi", search=["Delhi Police Constable", "Delhi Police"]),
    "bihar-police-constable": dict(
        short="Bihar Police Constable", full="Bihar Police – Constable Recruitment (CSBC)", body="Central Selection Board of Constable (CSBC), Bihar", site="csbc.bihar.gov.in",
        posts="Constable in Bihar Police (and related Bihar constable posts announced by CSBC).", qual="12th (Intermediate) pass from a recognised board.",
        age="Usually 18 to 25 years (relaxation for reserved categories and women as per Bihar rules).",
        stages=["Written examination (qualifying)", "Physical Efficiency Test (running, high jump, shot put – merit)", "Document verification and medical examination"],
        level="12th level (questions of 10th standard)", lang="Hindi and English", search=["Bihar Police Constable", "CSBC"]),
    "ctet-paper-1": dict(
        short="CTET Paper 1", full="Central Teacher Eligibility Test – Paper I (Primary Stage, Classes I to V)", body="Central Board of Secondary Education (CBSE)", site="ctet.nic.in",
        posts="An eligibility certificate (valid for life) required for primary teacher posts in central government schools (KVS, NVS etc.) and many state / private schools.",
        qual="12th with at least 50% marks plus D.El.Ed / B.El.Ed (or as per NCTE norms; check the notification).", age="No upper age limit for CTET.",
        stages=["Single written test – qualifying marks 60% (relaxation as per the appointing authority's rules)", "CTET certificate (life-time validity)"],
        level="Teacher eligibility (primary)", lang="Bilingual paper; two languages chosen from the 20 offered", search=["CTET"]),
    "ctet-paper-2-maths-science": dict(
        short="CTET Paper 2 (Maths & Science)", full="Central Teacher Eligibility Test – Paper II (Elementary Stage, Classes VI to VIII) – Mathematics & Science",
        body="Central Board of Secondary Education (CBSE)", site="ctet.nic.in",
        posts="Eligibility certificate for upper-primary (TGT-level) Mathematics & Science teacher posts in KVS, NVS and other schools.",
        qual="Graduation plus B.Ed (or as per NCTE norms; check the notification).", age="No upper age limit for CTET.",
        stages=["Single written test – qualifying marks 60%", "CTET certificate (life-time validity)"], level="Teacher eligibility (upper primary)",
        lang="Bilingual paper; two languages chosen from the 20 offered", search=["CTET"]),
    "ctet-paper-2-social-studies": dict(
        short="CTET Paper 2 (Social Studies)", full="Central Teacher Eligibility Test – Paper II (Elementary Stage, Classes VI to VIII) – Social Studies / Social Science",
        body="Central Board of Secondary Education (CBSE)", site="ctet.nic.in",
        posts="Eligibility certificate for upper-primary Social Studies teacher posts in KVS, NVS and other schools.",
        qual="Graduation plus B.Ed (or as per NCTE norms; check the notification).", age="No upper age limit for CTET.",
        stages=["Single written test – qualifying marks 60%", "CTET certificate (life-time validity)"], level="Teacher eligibility (upper primary)",
        lang="Bilingual paper; two languages chosen from the 20 offered", search=["CTET"]),
    "upsc-cse-prelims-gs-1": dict(
        short="UPSC Prelims", full="Union Public Service Commission – Civil Services Examination (Preliminary), General Studies Paper I",
        body="Union Public Service Commission (UPSC)", site="upsc.gov.in",
        posts="IAS, IPS, IFS, IRS and the other Group A and Group B central services filled through the Civil Services Examination.",
        qual="Bachelor's degree from a recognised university.", age="21 to 32 years for general category (relaxation and number of attempts as per rules).",
        stages=["Preliminary Examination – GS Paper I (merit for Mains) and CSAT Paper II (qualifying, 33%)", "Main Examination (9 descriptive papers)", "Personality Test (Interview)"],
        level="Graduate level", lang="English and Hindi", search=["UPSC", "Civil Services"]),
}

# section-name regex -> strategy for that kind of section
SECTION_TIPS = [
    (r"reason|intelligence|mental|iq", dict(
        why="Reasoning is the most scoring section — the questions are logic-based, so with practice you can reach near-full accuracy.",
        tips=["Start with the quick types: analogy, classification, series, coding-decoding.", "Draw a small diagram for blood relation, direction and seating questions — never solve them in your head.",
              "For syllogism use Venn diagrams and check every conclusion separately.", "Skip any puzzle that takes more than 2 minutes; come back at the end."])),
    (r"quant|math|numer|arith|data interp", dict(
        why="Maths decides the rank in most exams. Speed comes from formulas, tables and shortcuts you have already practised.",
        tips=["Learn squares up to 30, cubes up to 20 and percentage–fraction equivalents (1/8 = 12.5% etc.).", "Arithmetic (percentage, profit & loss, SI/CI, ratio, time & work, speed) gives the easiest marks — do these first.",
              "Use options: back-substitute answers when the algebra is long.", "Keep geometry and trigonometry formulas on one revision sheet and read it daily."])),
    (r"english", dict(
        why="English is a vocabulary + grammar section. Daily reading builds both, and error-spotting rules repeat across papers.",
        tips=["Revise subject–verb agreement, tenses, articles and prepositions — most error-spotting questions test these.", "Read the full cloze passage once before filling any blank.",
              "Keep a notebook of synonyms, antonyms, idioms and one-word substitutions you get wrong.", "In reading comprehension, read the questions first, then the passage."])),
    (r"hindi|हिं", dict(
        why="सामान्य हिंदी में व्याकरण के नियम हर साल दोहराए जाते हैं — संधि, समास, पर्यायवाची, विलोम, मुहावरे।",
        tips=["संधि और समास के प्रकार उदाहरण सहित याद करें।", "पर्यायवाची, विलोम और तत्सम-तद्भव की सूची रोज़ दोहराएँ।", "मुहावरे और लोकोक्तियों का अर्थ वाक्य में प्रयोग करके याद करें।",
              "वाक्य शुद्धि में लिंग, वचन और कारक की गलती पहले देखें।"])),
    (r"gujarati", dict(
        why="ગુજરાતી વ્યાકરણમાં સંધિ, સમાસ, જોડણી, રૂઢિપ્રયોગ અને સાહિત્યના પ્રશ્નો વારંવાર પુછાય છે.",
        tips=["સંધિ અને સમાસના પ્રકારો ઉદાહરણ સાથે યાદ રાખો.", "સાચી જોડણી (હ્રસ્વ-દીર્ઘ) ની યાદી રોજ વાંચો.", "રૂઢિપ્રયોગ અને કહેવતોના અર્થ વાક્યમાં વાપરીને શીખો.",
              "મુખ્ય ગુજરાતી સાહિત્યકારો, તેમનાં ઉપનામ અને કૃતિઓની યાદી બનાવો."])),
    (r"pedagog|child", dict(
        why="Child Development & Pedagogy questions test NCF / RTE ideas and learning theories, not memorised facts — read the question for the 'child-centred' answer.",
        tips=["Know Piaget, Vygotsky, Kohlberg, Bruner and Gardner — their stages and key terms.", "Prefer options that are child-centred, inclusive and activity-based.",
              "Learn the difference between assessment of / for / as learning, and CCE.", "Revise inclusive education terms (dyslexia, dysgraphia, ADHD) and RTE 2009 basics."])),
    (r"computer", dict(
        why="Computer questions are short and factual — MS Word / Excel shortcuts, internet terms and basic hardware.",
        tips=["Learn common shortcuts (Ctrl+C/V/X/Z/Y, Ctrl+S, Ctrl+P, F5, F7).", "Know input/output devices, memory units (bit → byte → KB → MB → GB → TB) and file extensions.",
              "Revise internet terms: URL, HTTP/HTTPS, browser, e-mail fields (To, CC, BCC).", "Excel: cell reference, SUM/AVERAGE/COUNT functions, chart types."])),
    (r"science", dict(
        why="General Science is mostly from NCERT classes 6 to 10 — physics units, chemistry basics and human biology.",
        tips=["Read NCERT Science 6–10 summaries; most questions come straight from them.", "Make a table of SI units, scientists and inventions.",
              "Biology: human body systems, vitamins and deficiency diseases, cells.", "Chemistry: acids, bases, metals, common chemical names and formulas."])),
    (r"constitution|polity", dict(
        why="Polity questions come from the Constitution itself — articles, parts, schedules, amendments and bodies.",
        tips=["Learn important articles (12–35, 36–51, 51A, 72, 112, 123, 280, 324, 352, 356, 360, 368).", "Know the 12 schedules and what each contains.",
              "Revise Panchayati Raj (73rd) and Municipalities (74th amendment).", "Make one-line notes on constitutional bodies: Election Commission, CAG, UPSC, Finance Commission."])),
    (r"current", dict(
        why="Current affairs of the last 6–8 months is asked — schemes, appointments, awards, sports and summits.",
        tips=["Read one monthly current-affairs compilation and revise it twice.", "Keep separate lists for awards, sports winners, appointments and government schemes.",
              "Note the venue and theme of major summits and days.", "Link news to static GK (a new scheme → its ministry; a summit → the host country)."])),
    (r"history|geograph|heritage|social", dict(
        why="History, geography and culture are static topics — once learnt they stay useful for every exam.",
        tips=["Make a timeline of Indian history (ancient → medieval → modern) with key dates.", "Geography: rivers, mountains, national parks, soils and climate — use a map while revising.",
              "Culture: dances, festivals, temples and art forms by state.", "Revise the freedom struggle: movements, sessions of INC and the people associated."])),
    (r"general|awareness|knowledge|gk|studies|social", dict(
        why="General Awareness is the fastest section: you either know the answer or you don't — so attempt it first and save time for maths and reasoning.",
        tips=["Spend no more than 10–15 seconds per question; skip what you don't know.", "Static GK: national parks, dances, books & authors, firsts of India, important days.",
              "Polity, history, geography and economy from NCERT give most of the static questions.", "Revise last 6 months of current affairs every week."])),
]

# topic test title (before " Mock Test"/" Questions") -> short notes / formulas
TOPIC_NOTES = {
    "Percentage": ["x% of y = y% of x.", "Increase of a% then decrease of b%: net change = a − b − ab/100 %.",
                   "If A is r% more than B, B is r/(100+r) × 100 % less than A.", "Fractions: 1/2=50%, 1/3=33.33%, 1/4=25%, 1/5=20%, 1/6=16.66%, 1/8=12.5%, 1/9=11.11%."],
    "Profit & Loss": ["Profit % = (Profit / CP) × 100; Loss % = (Loss / CP) × 100.", "SP = CP × (100 + P%)/100.", "Discount is always on the Marked Price; SP = MP × (100 − D%)/100.",
                      "Successive discounts a% and b% = a + b − ab/100 %."],
    "Simple Interest": ["SI = P × R × T / 100.", "Amount = P + SI.", "If money doubles in T years at SI, R = 100 / T %."],
    "Compound Interest": ["A = P(1 + R/100)^T.", "CI − SI for 2 years = P(R/100)².", "Half-yearly: rate R/2, time 2T."],
    "Ratio & Proportion": ["a : b = c : d ⇒ ad = bc.", "Mean proportional of a and b = √(ab).", "To divide N in ratio a : b, parts are Na/(a+b) and Nb/(a+b)."],
    "Average": ["Average = Sum / Number of items.", "Average of first n natural numbers = (n + 1)/2.", "If every value increases by x, the average increases by x."],
    "Time & Work": ["If A does work in a days, A's 1-day work = 1/a.", "A and B together: ab/(a + b) days.", "Use LCM of days as total work to avoid fractions."],
    "Speed Time Distance": ["Distance = Speed × Time.", "km/h → m/s multiply by 5/18; m/s → km/h multiply by 18/5.", "Average speed for equal distances = 2xy/(x + y).",
                            "Train crossing a pole: time = train length / speed; crossing a platform: (train + platform) / speed."],
    "Boats & Streams": ["Downstream speed = u + v; upstream = u − v.", "Boat speed u = (D + U)/2; stream speed v = (D − U)/2."],
    "Number System": ["Divisibility: 3 / 9 – sum of digits; 11 – difference of alternate digit sums.", "Product of two numbers = HCF × LCM.",
                      "Unit digit cycles of powers repeat every 4."],
    "LCM & HCF": ["HCF × LCM = product of two numbers.", "HCF of fractions = HCF of numerators / LCM of denominators.", "LCM of fractions = LCM of numerators / HCF of denominators."],
    "Simplification": ["Follow BODMAS (Brackets, Of, Division, Multiplication, Addition, Subtraction).", "Use (a+b)² = a² + 2ab + b² and (a−b)(a+b) = a² − b² for quick squares."],
    "Approximation": ["Round each number to the nearest easy value, then pick the closest option.", "Percentages: 49.9% ≈ 50%, 24.8% ≈ 25%."],
    "Algebra": ["(a + b)² = a² + 2ab + b²; (a − b)² = a² − 2ab + b².", "a³ + b³ = (a + b)(a² − ab + b²).", "If x + 1/x = k, then x² + 1/x² = k² − 2."],
    "Geometry": ["Sum of angles of a triangle = 180°; of a polygon = (n − 2) × 180°.", "Pythagoras: hypotenuse² = base² + height².", "Angle in a semicircle = 90°."],
    "Mensuration": ["Circle: area πr², circumference 2πr.", "Cylinder: volume πr²h, CSA 2πrh.", "Cone: volume ⅓πr²h; Sphere: volume ⁴⁄₃πr³, surface 4πr².", "Cube: volume a³, TSA 6a²."],
    "Trigonometry": ["sin²θ + cos²θ = 1; 1 + tan²θ = sec²θ.", "sin 30° = 1/2, sin 45° = 1/√2, sin 60° = √3/2.", "tan 45° = 1; tan 60° = √3."],
    "Height & Distance": ["tan θ = height / base.", "Angle of elevation from below, angle of depression from above — both are equal for the same line of sight."],
    "Statistics": ["Mean = sum / count; median = middle value of sorted data; mode = most frequent value.", "Empirical relation: Mode = 3 Median − 2 Mean."],
    "Data Interpretation": ["Read the units and the title first.", "Convert to approximate numbers before calculating percentages.", "Percentage change = (new − old)/old × 100."],
    "Mixture & Alligation": ["Alligation: (dearer − mean) : (mean − cheaper) = quantity of cheaper : quantity of dearer."],
    "Partnership": ["Profit is shared in the ratio of (capital × time).", "A working partner's salary is paid first, then the rest is shared."],
    "Quadratic Equations": ["Roots of ax² + bx + c = 0: sum = −b/a, product = c/a.", "Compare roots using signs of the coefficients."],
    "Age": ["Write present ages as x and y, then form equations from 'years ago' / 'years hence'.", "The age difference between two people never changes."],
    "Number Series": ["Check differences, then second differences.", "Look for squares, cubes, primes, ×n+k patterns and alternate series."],
    "Alphabet Series": ["Remember position numbers: A=1 … Z=26 (EJOTY = 5, 10, 15, 20, 25).", "Reverse position = 27 − position."],
    "Coding-Decoding": ["Find the shift of each letter (+1, −2 …) or the reverse-alphabet code.", "For number codes, check position sums and products."],
    "Analogy": ["Find the relation in the first pair (worker–tool, product–raw material, number ×/÷) and apply it to the second."],
    "Classification": ["Find the common property of three items; the odd one breaks it (prime / even, vowel, category)."],
    "Blood Relation": ["Draw a family tree: + for male, − for female, horizontal line for marriage.", "Read 'only son of my grandfather' as 'my father'."],
    "Direction": ["Draw axes: right turn from North → East, left turn from North → West.", "Shortest distance = √(x² + y²)."],
    "Order & Ranking": ["Total = rank from top + rank from bottom − 1."],
    "Inequality": ["A > B ≥ C ⇒ A > C is true.", "Opposite signs (> and <) between a common term give no conclusion."],
    "Dictionary Order": ["Compare words letter by letter; the first different letter decides."],
    "Mathematical Operations": ["Replace the symbols first, then use BODMAS."],
    "Missing Number": ["Check row-wise and column-wise sums, products and squares."],
    "Calendar": ["Odd days: ordinary year 1, leap year 2.", "A century year is a leap year only if divisible by 400."],
    "Clock": ["Angle between hands = |30H − 5.5M| degrees.", "Hands coincide 11 times in 12 hours."],
}

TOPIC_ABOUT = {  # GK / language topic pages (keyword in title -> intro)
    "History": "History questions cover Ancient, Medieval and Modern India — dynasties, rulers, art, reforms and the freedom struggle. NCERT books (classes 6–12) are the base for most questions.",
    "Geography": "Geography questions cover physical features, rivers, climate, soils, agriculture, minerals and national parks of India and the world. Studying with a map helps you remember faster.",
    "Polity": "Polity questions come from the Constitution of India — fundamental rights, DPSP, Parliament, President, judiciary, amendments and constitutional bodies.",
    "Constitution": "Questions come from the Constitution of India and the Panchayati Raj system (73rd and 74th amendments), asked in almost every state exam.",
    "Economy": "Economy questions test basic concepts — GDP, inflation, RBI and monetary policy, budget, taxes, banking and government schemes.",
    "Banking": "Banking awareness covers RBI functions, types of banks, banking terms, financial institutions and recent banking news — important for IBPS, SBI and RBI exams.",
    "Physics": "Physics questions are from NCERT Science 6–10 — units, motion, light, sound, electricity and magnetism.",
    "Chemistry": "Chemistry questions test acids and bases, metals, the periodic table, common compounds and everyday chemistry.",
    "Biology": "Biology questions cover the human body, nutrition, diseases, plants and animals — mostly NCERT level.",
    "Art": "Art & Culture covers classical and folk dances, music, paintings, architecture, festivals and UNESCO heritage sites of India.",
    "Static GK": "Static GK is the set of facts that do not change — national symbols, books and authors, firsts of India, important days, dances, stadiums and organisations.",
    "Current": "Current affairs covers recent national and international events — schemes, appointments, awards, sports and summits.",
    "Environment": "Environment questions cover ecology, biodiversity, national parks, climate change and environmental laws and conventions.",
    "English": "English questions test grammar (error spotting, sentence improvement, fill in the blanks) and vocabulary (synonyms, antonyms, idioms, one-word substitution).",
    "Vocabulary": "Vocabulary questions test synonyms, antonyms, idioms & phrases, one-word substitution and spellings.",
    "Pedagogy": "Child Development & Pedagogy is compulsory in every TET — learning theories, inclusive education, assessment and NCF ideas.",
    "NEP": "NEP 2020 questions test the new 5+3+3+4 structure, foundational literacy, assessment reforms and other key ideas of the National Education Policy 2020.",
    "Gujarati": "ગુજરાતી ભાષા અને સાહિત્યના પ્રશ્નો GPSC, GSSSB, તલાટી, પોલીસ અને TET જેવી ગુજરાતની તમામ પરીક્ષાઓમાં પુછાય છે.",
    "Gujarat": "Gujarat GK covers the history, geography, culture, rulers, rivers, festivals and personalities of Gujarat — asked in all Gujarat government exams.",
}

# Book suggestions (well-known standard books) by section kind. Links are Amazon search links with our affiliate tag
# (engine/affiliate.json -> {"amazon_tag": "xxxx-21"}); without a tag the links still work but earn nothing.
BOOKS = [
    (r"reason|intelligence|mental|iq", [("A Modern Approach to Verbal & Non-Verbal Reasoning", "R.S. Aggarwal"), ("Analytical Reasoning", "M.K. Pandey")]),
    (r"quant|math|numer|arith|data interp", [("Quantitative Aptitude for Competitive Examinations", "R.S. Aggarwal"), ("Fast Track Objective Arithmetic", "Rajesh Verma (Arihant)")]),
    (r"english", [("Objective General English", "S.P. Bakshi (Arihant)"), ("Word Power Made Easy", "Norman Lewis")]),
    (r"hindi|हिं", [("Samanya Hindi", "Lucent"), ("Vastunishth Samanya Hindi", "Arihant")]),
    (r"pedagog|child", [("Child Development and Pedagogy for CTET & TETs", "Arihant"), ("CTET Success Master Paper 1", "Arihant")]),
    (r"computer", [("Objective Computer Awareness", "Arihant")]),
    (r"constitution|polity", [("Indian Polity", "M. Laxmikanth")]),
    (r"current", [("Manorama Yearbook", "Malayala Manorama")]),
    (r"history|geograph|heritage|social", [("India's Ancient Past", "R.S. Sharma"), ("Certificate Physical and Human Geography", "G.C. Leong")]),
    (r"science", [("Lucent's General Science", "Lucent")]),
    (r"general|awareness|knowledge|gk|studies|banking|economy", [("Lucent's General Knowledge", "Lucent"), ("General Knowledge", "Manohar Pandey (Arihant)")]),
]
EXAM_BOOKS = {  # exam-specific previous-year / guide books (searched by name, no fixed edition)
    "ssc": ("SSC Previous Year Solved Papers", "Kiran Prakashan"), "rrb": ("RRB NTPC / Group D Previous Year Solved Papers", "Kiran / Arihant"),
    "ibps": ("IBPS / SBI Previous Year Solved Papers", "Arihant / Disha"), "sbi": ("SBI Clerk Previous Year Solved Papers", "Arihant / Disha"),
    "ctet": ("CTET Previous Year Solved Papers", "Arihant"), "upsc": ("UPSC Prelims Previous Year Solved Papers", "Disha / Arihant"),
    "police": ("Police Constable Previous Year Solved Papers", "Youth / Arihant"), "gujarat": ("Gujarat Competitive Exam Guide", "Yuva Upnishad / Liberty"),
}
