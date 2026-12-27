<?php
/**
 * Plugin Name: EJ Hub intros
 * Description: The listing hubs (/jobs/, /results/, /admit-card/, /answer-key/, /syllabus/, /exam-dates/, /mock-test/)
 *   were bare lists of post titles, and Google crawled and dropped them ("Crawled – currently not indexed",
 *   indexing audit Dec 2026). Page 1 of each hub now opens with a short guide written for that hub: what is
 *   listed, live counts, how to use it, links to the main exam hubs and a short FAQ (with FAQPage schema).
 *   Pages 2+ keep the plain list so the text is not duplicated.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ej_hub_exams( $slugs ) {
	$names = array(
		'ssc-cgl' => 'SSC CGL', 'ssc-chsl' => 'SSC CHSL', 'ssc-mts' => 'SSC MTS', 'ssc-gd' => 'SSC GD', 'ssc-cpo' => 'SSC CPO',
		'upsc-cse' => 'UPSC Civil Services', 'upsc-nda' => 'UPSC NDA', 'upsc-cds' => 'UPSC CDS', 'ibps-po' => 'IBPS PO', 'ibps-clerk' => 'IBPS Clerk',
		'sbi-po' => 'SBI PO', 'sbi-clerk' => 'SBI Clerk', 'rrb-ntpc' => 'RRB NTPC', 'rrb-group-d' => 'RRB Group D', 'rrb-alp' => 'RRB ALP',
		'ctet' => 'CTET', 'bpsc-cce' => 'BPSC CCE', 'uppsc-pcs' => 'UPPSC PCS', 'rpsc-ras' => 'RPSC RAS', 'mppsc-sse' => 'MPPSC',
		'up-police-constable' => 'UP Police Constable', 'delhi-police-constable' => 'Delhi Police Constable', 'neet-ug' => 'NEET UG', 'jee-main' => 'JEE Main',
	);
	$o = array();
	foreach ( $slugs as $s ) {
		if ( isset( $names[ $s ] ) ) { $o[] = '<a href="' . esc_url( home_url( '/exam/' . $s . '/' ) ) . '">' . esc_html( $names[ $s ] ) . '</a>'; }
	}
	return implode( ' · ', $o );
}

function ej_hub_count( $pt, $days = 0 ) {
	$args = array( 'post_type' => $pt, 'post_status' => 'publish', 'fields' => 'ids', 'posts_per_page' => 1, 'no_found_rows' => false );
	if ( $days ) { $args['date_query'] = array( array( 'after' => $days . ' days ago' ) ); }
	$q = new WP_Query( $args );
	return (int) $q->found_posts;
}

function ej_hub_data() {
	$hub = function ( $p ) { return '<a href="' . esc_url( home_url( $p ) ) . '">'; };
	return array(
		'ej_job' => array(
			'what' => 'Every central and state government recruitment notification we publish – SSC, Railway, Banking, Defence, Police, Teaching, PSU and state commission jobs – newest first. Each job page gives the vacancy table, eligibility (age, qualification), application fee, important dates, selection process and the direct link to the official notification PDF and apply page.',
			'how'  => array( 'Open a job and check the eligibility table first – age limit and qualification decide whether you can apply.', 'Note the last date and the fee payment date; many forms close 1–2 days before the last date because of server load.', 'Apply only on the official website linked on the page. Employment Junction never charges any fee for a job.' ),
			'hi'   => 'नई सरकारी नौकरियों की पूरी जानकारी – योग्यता, आयु सीमा, फीस, ज़रूरी तारीखें और official notification का direct link – हर दिन यहाँ अपडेट होती है।',
			'exams' => array( 'ssc-cgl', 'ssc-gd', 'rrb-ntpc', 'rrb-group-d', 'ibps-po', 'sbi-clerk', 'up-police-constable', 'ctet' ),
			'faq'  => array(
				array( 'How often is this list updated?', 'New notifications are added every day as soon as the official notice is released, and existing pages are updated when a corrigendum or date extension comes out.' ),
				array( 'Where do I apply?', 'Only on the official website of the recruiting body. Every job page links the official apply page and the notification PDF.' ),
				array( 'Is any fee charged by Employment Junction?', 'No. The information is free. The only fee you pay is the application fee to the recruiting body, as given in its notification.' ),
			),
		),
		'ej_result' => array(
			'what' => 'Latest results, merit lists, cut-off marks and DV / interview shortlists of government exams – SSC, UPSC, Railway (RRB/RRC), IBPS and SBI, state PSCs, police and teaching exams. Each result page explains which stage the result is for, how many candidates qualified, the cut-off where released, and the official link to check your result.',
			'how'  => array( 'Keep your roll number / registration number and date of birth ready.', 'Open the result page and use the official “check result” link – results are always declared on the recruiting body’s website.', 'Check the next stage (DV, medical, interview or mains) and its dates on the same page.' ),
			'hi'   => 'सरकारी परीक्षाओं के रिज़ल्ट, मेरिट लिस्ट और कट-ऑफ – किस स्टेज का रिज़ल्ट है, कितने पास हुए और रिज़ल्ट चेक करने का official link।',
			'exams' => array( 'ssc-cgl', 'ssc-chsl', 'upsc-cse', 'ibps-po', 'rrb-ntpc', 'bpsc-cce', 'uppsc-pcs', 'rpsc-ras' ),
			'faq'  => array(
				array( 'How do I check my result?', 'Open the result page and follow the official link given there. You will usually need your roll number or registration number and date of birth.' ),
				array( 'When are cut-off marks released?', 'Most commissions publish cut-off marks with the result or a few days later. We add them to the same page when the official notice is out.' ),
				array( 'My result is not showing – what should I do?', 'Wait for the official website to load (traffic is high on result day), check the roll-number PDF if one is given, and contact the commission’s helpline listed in the notice.' ),
			),
		),
		'ej_admit_card' => array(
			'what' => 'Admit cards and hall tickets of upcoming government exams with the exam date, shift timing, exam city slip release and the official download link. Each page also lists the documents to carry and the reporting rules given in the official notice.',
			'how'  => array( 'Download the admit card only from the official link on the page using your registration number and password / date of birth.', 'Check your name, photo, exam centre address and reporting time; report any mistake to the commission immediately.', 'Carry a printed copy with an original photo ID as listed in the instructions.' ),
			'hi'   => 'आने वाली सरकारी परीक्षाओं के एडमिट कार्ड – परीक्षा तारीख, शिफ्ट टाइमिंग, सिटी स्लिप और डाउनलोड का official link।',
			'exams' => array( 'ssc-gd', 'ssc-cgl', 'rrb-group-d', 'rrb-alp', 'ibps-clerk', 'sbi-po', 'ctet', 'upsc-nda' ),
			'faq'  => array(
				array( 'When is the admit card released?', 'Usually 3–10 days before the exam; many exams release an exam city slip about a week earlier. The page shows the date from the official notice.' ),
				array( 'I forgot my registration number – how do I download?', 'Most portals have a “Forgot registration number” option using your name, date of birth and mobile number. The official link on the page leads there.' ),
				array( 'What do I need to carry to the exam?', 'The printed admit card and an original photo ID (Aadhaar, voter ID, PAN, etc.) as listed in the admit card instructions.' ),
			),
		),
		'ej_answer_key' => array(
			'what' => 'Provisional and final answer keys of government exams with the objection window, objection fee and the official link to view your response sheet. Use them to calculate your expected score before the result.',
			'how'  => array( 'Open the official response sheet link and compare your marked answers with the key.', 'Calculate your score using the marking scheme on the page (marks per question and negative marking).', 'If you find a wrong answer, raise an objection with proof before the last date – the fee per question is given on the page.' ),
			'hi'   => 'सरकारी परीक्षाओं की आंसर की – रिस्पॉन्स शीट देखने और objection दर्ज करने का official link, आखिरी तारीख और फीस।',
			'exams' => array( 'ssc-cgl', 'ssc-gd', 'ssc-chsl', 'rrb-ntpc', 'ctet', 'upsc-cse', 'uppsc-pcs', 'bpsc-cce' ),
			'faq'  => array(
				array( 'What is the difference between provisional and final answer key?', 'The provisional key is released first for objections. After reviewing objections the commission publishes the final key, and the result is prepared from it.' ),
				array( 'How do I calculate my marks?', 'Add the marks for correct answers and subtract the negative marks for wrong ones using the marking scheme given on the answer key page.' ),
				array( 'Is the objection fee refunded?', 'Many commissions refund the fee if your objection is accepted. Check the official notice linked on the page.' ),
			),
		),
		'ej_syllabus' => array(
			'what' => 'Detailed syllabus and exam pattern of government exams – subjects, number of questions, marks, time, negative marking and stages – taken from the official notification. Each page links the official syllabus PDF and the free mock tests for that exam.',
			'how'  => array( 'Start with the exam pattern table to see which subjects carry the most marks.', 'Go topic by topic through the syllabus and mark what you already know.', 'Practise with the free mock tests linked on the page to check your speed and accuracy.' ),
			'hi'   => 'सरकारी परीक्षाओं का पूरा सिलेबस और एग्ज़ाम पैटर्न – विषय, प्रश्न, अंक, समय और नेगेटिव मार्किंग – official notification से।',
			'exams' => array( 'ssc-cgl', 'upsc-cse', 'ibps-po', 'rrb-ntpc', 'ctet', 'bpsc-cce', 'uppsc-pcs', 'delhi-police-constable' ),
			'faq'  => array(
				array( 'Is this the latest syllabus?', 'Each page is based on the latest official notification of that exam and is updated when the commission changes the pattern.' ),
				array( 'Is there negative marking?', 'It depends on the exam. The exam pattern table on each page shows the marks per question and the negative marking, if any.' ),
				array( 'Where can I practise?', 'Every syllabus page links free mock tests for the same exam on Employment Junction.' ),
			),
		),
		'ej_schedule' => array(
			'what' => 'Exam dates, exam calendars and schedules of government recruitment exams – when the exam, admit card and result are expected – from the official calendars and notices of SSC, UPSC, Railway, banking and state commissions.',
			'how'  => array( 'Find your exam and note the exam date and the expected admit card release.', 'Plan revision and mock tests backwards from the exam date.', 'Re-check the page near the exam: commissions sometimes revise dates, and we update the page when they do.' ),
			'hi'   => 'सरकारी परीक्षाओं की तारीखें और एग्ज़ाम कैलेंडर – कब परीक्षा, कब एडमिट कार्ड और कब रिज़ल्ट – official सूचना के आधार पर।',
			'exams' => array( 'ssc-cgl', 'upsc-cse', 'rrb-ntpc', 'ibps-po', 'sbi-clerk', 'bpsc-cce', 'rpsc-ras', 'mppsc-sse' ),
			'faq'  => array(
				array( 'Are these dates final?', 'They are the dates in the latest official notice or calendar. Commissions can revise them; the page is updated when a revised schedule is published.' ),
				array( 'When will the admit card come?', 'Usually 3–10 days before the exam. The admit card section lists each release as soon as it is out.' ),
				array( 'Where is the official calendar?', 'Each page links the commission’s official calendar or notice.' ),
			),
		),
		'ej_test' => array(
			'what' => 'Free online mock tests for SSC, Railway, Banking, Police, Teaching (CTET), Defence and state exams. Each test follows the official exam pattern with a timer, instant score, correct answers and explanations. No login or payment is needed.',
			'how'  => array( 'Pick the test for your exam and take it in one sitting with the timer on, like the real exam.', 'After submitting, read the explanation of every wrong answer.', 'Retake the test after revising, and track your score improvement.' ),
			'hi'   => 'सभी सरकारी परीक्षाओं के फ्री ऑनलाइन मॉक टेस्ट – असली एग्ज़ाम पैटर्न, टाइमर, तुरंत स्कोर और हर सवाल का हल। कोई लॉगिन या फीस नहीं।',
			'exams' => array( 'ssc-cgl', 'ssc-gd', 'ssc-mts', 'rrb-ntpc', 'rrb-group-d', 'ibps-clerk', 'ctet', 'up-police-constable' ),
			'faq'  => array(
				array( 'Are the mock tests really free?', 'Yes. All mock tests on Employment Junction are free and need no login.' ),
				array( 'Do the tests follow the latest pattern?', 'Each test follows the exam pattern given in the latest official notification of that exam.' ),
				array( 'Can I see the answers?', 'Yes. After you submit, you get your score with the correct answer and explanation for each question.' ),
			),
		),
	);
}

add_filter( 'get_the_archive_description', function ( $d ) {
	if ( ! is_post_type_archive() || is_paged() ) { return $d; }
	$pt   = get_query_var( 'post_type' );
	$pt   = is_array( $pt ) ? reset( $pt ) : $pt;
	$data = ej_hub_data();
	if ( ! isset( $data[ $pt ] ) ) { return $d; }
	$x     = $data[ $pt ];
	$total = ej_hub_count( $pt );
	$last  = get_posts( array( 'post_type' => $pt, 'post_status' => 'publish', 'numberposts' => 1, 'orderby' => 'date', 'order' => 'DESC', 'fields' => 'ids' ) );
	$lastd = $last ? get_the_date( 'j F Y', $last[0] ) : '';
	$o  = '<div class="ej-hub">';
	$o .= '<p>' . esc_html( $x['what'] ) . '</p>';
	$o .= '<p class="ej-hub-n"><strong>' . number_format_i18n( $total ) . '</strong> pages in this section' . ( $lastd ? ' · latest added on <strong>' . esc_html( $lastd ) . '</strong>' : '' ) . '</p>';
	$o .= '<p lang="hi">' . esc_html( $x['hi'] ) . '</p>';
	$o .= '<details class="ej-hub-more"><summary>How to use this page &amp; FAQ</summary>';
	$o .= '<ol>' . implode( '', array_map( function ( $s ) { return '<li>' . esc_html( $s ) . '</li>'; }, $x['how'] ) ) . '</ol>';
	$o .= '<p><strong>Popular exams:</strong> ' . ej_hub_exams( $x['exams'] ) . ' · <a href="' . esc_url( home_url( '/competitive-exams/' ) ) . '">All exams →</a></p>';
	foreach ( $x['faq'] as $f ) { $o .= '<h3>' . esc_html( $f[0] ) . '</h3><p>' . esc_html( $f[1] ) . '</p>'; }
	$o .= '</details></div>';
	return $o;
}, 20 );

// FAQPage schema for the same Q&A (page 1 of each hub only)
add_action( 'wp_head', function () {
	if ( ! is_post_type_archive() || is_paged() ) { return; }
	$pt   = get_query_var( 'post_type' );
	$pt   = is_array( $pt ) ? reset( $pt ) : $pt;
	$data = ej_hub_data();
	if ( ! isset( $data[ $pt ] ) ) { return; }
	$q = array();
	foreach ( $data[ $pt ]['faq'] as $f ) {
		$q[] = array( '@type' => 'Question', 'name' => $f[0], 'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $f[1] ) );
	}
	echo '<script type="application/ld+json">' . wp_json_encode( array( '@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $q ), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . "</script>\n";
	echo '<style>.ej-hub{background:#f8fbff;border:1px solid #dbeafe;border-radius:12px;padding:12px 14px;margin:8px 0 16px;font-size:15px;line-height:1.55}.ej-hub p{margin:0 0 8px}.ej-hub-n{color:#334155;font-size:14px}.ej-hub-more summary{cursor:pointer;font-weight:700;color:#0b3d91}.ej-hub-more h3{font-size:15px;margin:10px 0 4px}.ej-hub-more ol{margin:8px 0 8px 18px}</style>' . "\n";
}, 30 );
