<?php
/* Plugin Name: EJ AI answers (Quick Answer box + llms.txt)
 * Description: 1) A "Quick Answer" box at the top of every job / result / admit card / answer key / syllabus / exam date post,
 * built from the post's own structured fields (organisation, posts, last date, pay, official link) – the one-line answer AI search
 * tools (ChatGPT, Perplexity, Google) quote. 2) A complete, always-fresh /llms.txt (replaces the short Rank Math one). */

function ej_ai_desc( $id ) {
	$d = get_post_meta( $id, 'rank_math_description', true );
	if ( ! $d ) { $d = get_post_meta( $id, 'ej_seo_desc', true ); }
	if ( ! $d ) { $d = wp_trim_words( wp_strip_all_tags( get_the_excerpt( $id ) ), 35 ); }
	$d = trim( preg_replace( '/\s+/', ' ', wp_strip_all_tags( (string) $d ) ) );
	return ( false !== strpos( $d, 'Attempt Free Mock Test' ) ) ? '' : $d;
}

function ej_ai_date( $ymd ) {
	$t = strtotime( (string) $ymd );
	return $t ? date_i18n( 'j M Y', $t ) : '';
}

/* ---------- 1. Quick Answer box ---------- */
add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || ! is_singular() || ! in_the_loop() || ! is_main_query() ) {
		return $content;
	}
	$types = array( 'ej_job' => 'Job', 'ej_result' => 'Result', 'ej_admit_card' => 'Admit Card', 'ej_answer_key' => 'Answer Key', 'ej_syllabus' => 'Syllabus', 'ej_schedule' => 'Exam Date' );
	$pt    = get_post_type();
	if ( 'post' === $pt && ! has_category( 'daily-current-affairs' ) ) {
		$types['post'] = 'Job';   // older job posts that were created as normal posts
	}
	if ( ! isset( $types[ $pt ] ) ) {
		return $content;
	}
	$id    = get_the_ID();
	$m     = function ( $k ) use ( $id ) { return trim( (string) get_post_meta( $id, $k, true ) ); };
	$facts = array();
	if ( $m( 'ej_org_name' ) ) { $facts[] = array( 'Organisation', esc_html( $m( 'ej_org_name' ) ) ); }
	if ( 'ej_job' === $pt || 'post' === $pt ) {
		if ( $m( 'ej_vacancies' ) && (int) $m( 'ej_vacancies' ) > 0 ) { $facts[] = array( 'Total posts', esc_html( number_format_i18n( (int) $m( 'ej_vacancies' ) ) ) ); }
		if ( $m( 'ej_start_date' ) ) { $facts[] = array( 'Apply from', esc_html( ej_ai_date( $m( 'ej_start_date' ) ) ) ); }
		$last = $m( 'ej_last_date' ) ? $m( 'ej_last_date' ) : $m( 'ej_valid_through' );
		if ( $last && strtotime( $last ) ) {
			$past    = strtotime( $last . ' 23:59:59' ) < current_time( 'timestamp' );
			$facts[] = array( 'Last date', esc_html( ej_ai_date( $last ) ) . ( $past ? ' <b style="color:#b91c1c">(closed)</b>' : ' <b style="color:#15803d">(open)</b>' ) );
		}
		if ( $m( 'ej_salary_min' ) && $m( 'ej_salary_max' ) ) {
			$facts[] = array( 'Pay', '₹' . esc_html( number_format_i18n( (int) $m( 'ej_salary_min' ) ) ) . ' – ₹' . esc_html( number_format_i18n( (int) $m( 'ej_salary_max' ) ) ) . ' per month' );
		}
		if ( $m( 'ej_state_name' ) ) { $facts[] = array( 'Location', esc_html( $m( 'ej_state_name' ) ) ); }
	}
	$official = $m( 'ej_apply_url' ) ? $m( 'ej_apply_url' ) : $m( 'ej_notification_url' );
	if ( $official ) {
		$host    = wp_parse_url( $official, PHP_URL_HOST );
		$facts[] = array( 'Official link', '<a href="' . esc_url( $official ) . '" target="_blank" rel="noopener nofollow">' . esc_html( $host ? $host : 'official website' ) . ' ↗</a>' );
	}
	$desc = ej_ai_desc( $id );
	if ( ! $desc && ! $facts ) {
		return $content;
	}
	$rows = '';
	foreach ( $facts as $f ) {
		$rows .= '<div><small>' . esc_html( $f[0] ) . '</small><span>' . $f[1] . '</span></div>';
	}
	$box = '<style>.ej-qa{border:2px solid #16a34a;background:linear-gradient(180deg,#f0fdf4,#fff);border-radius:16px;padding:14px 16px;margin:0 0 20px}'
		. '.ej-qa .h{font-weight:900;color:#15803d;font-size:14px;letter-spacing:.6px;text-transform:uppercase;margin-bottom:6px}'
		. '.ej-qa p{margin:0 0 10px!important;font-size:16.5px;line-height:1.6;color:#0f172a;font-weight:600}'
		. '.ej-qa .g{display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr))}@media(min-width:700px){.ej-qa .g{grid-template-columns:repeat(3,minmax(0,1fr))}}'
		. '.ej-qa .g div{background:#fff;border:1px solid #dcfce7;border-radius:10px;padding:7px 10px}'
		. '.ej-qa small{display:block;color:#64748b;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:.5px}'
		. '.ej-qa span{font-weight:800;color:#0f172a;font-size:14.5px;overflow-wrap:anywhere}.ej-qa .u{margin-top:8px;font-size:12.5px;color:#64748b}</style>'
		. '<div class="ej-qa" id="quick-answer"><div class="h">⚡ Quick Answer – ' . esc_html( $types[ $pt ] ) . '</div>'
		. ( $desc ? '<p>' . esc_html( $desc ) . '</p>' : '' ) . ( $rows ? '<div class="g">' . $rows . '</div>' : '' )
		. '<div class="u">Updated: ' . esc_html( get_the_modified_date( 'j M Y' ) ) . ' · Verify every detail on the official website before applying.</div></div>';
	return $box . $content;
}, 5 );

/* ---------- 2. /llms.txt ---------- */
add_action( 'parse_request', function () {
	$path = strtok( $_SERVER['REQUEST_URI'] ?? '', '?' );
	if ( '/llms-full.txt' === $path ) {
		ej_llms_full();
	}
	if ( '/llms.txt' !== $path ) {
		return;
	}
	$line = function ( $p ) {
		$d = ej_ai_desc( $p->ID );
		return '- [' . html_entity_decode( wp_strip_all_tags( get_the_title( $p ) ), ENT_QUOTES, 'UTF-8' ) . '](' . get_permalink( $p ) . ')' . ( $d ? ': ' . html_entity_decode( $d, ENT_QUOTES, 'UTF-8' ) : '' ) . "\n";
	};
	$recent = function ( $pt, $n, $args = array() ) {
		return get_posts( array_merge( array( 'post_type' => $pt, 'numberposts' => $n, 'post_status' => 'publish', 'orderby' => 'date', 'order' => 'DESC' ), $args ) );
	};
	$h  = home_url( '/' );
	$o  = "# Employment Junction (employmentjunction.in)\n\n";
	$o .= "> Free Indian government job portal: latest Sarkari Naukri notifications, results, admit cards, answer keys, syllabus, exam dates, "
		. "daily current affairs, free mock tests and free exam-preparation hubs (UPSC, State PSC, SSC, Banking, Railway, Defence, Teaching, Police, NEET, JEE). "
		. "Every post links to the official notification and official website. Content is free, no login.\n\n";
	$o .= "## Main sections\n";
	foreach ( array(
		'jobs/' => 'Latest government jobs (all recruitments, with vacancies, eligibility, last date and official apply link)',
		'results/' => 'Latest government exam results',
		'admit-card/' => 'Admit cards and hall tickets',
		'answer-key/' => 'Answer keys',
		'syllabus/' => 'Syllabus and exam pattern',
		'exam-dates/' => 'Exam dates and calendar',
		'competitive-exams/' => 'Free preparation hubs for 31 competitive exams (syllabus, pattern, strategy, books, notes, mock tests)',
		'free-mock-test/' => 'Free online mock tests and previous year papers',
		'daily-current-affairs/' => 'Daily current affairs (GK) for government exams, updated every morning',
	) as $u => $t ) {
		$o .= '- [' . $t . '](' . $h . $u . ")\n";
	}
	$secs = array( 'ej_job' => 'Latest jobs', 'ej_result' => 'Latest results', 'ej_admit_card' => 'Latest admit cards', 'ej_answer_key' => 'Latest answer keys', 'ej_schedule' => 'Exam dates', 'ej_syllabus' => 'Syllabus' );
	foreach ( $secs as $pt => $t ) {
		$ps = $recent( $pt, 'ej_job' === $pt ? 40 : 20 );
		if ( $ps ) {
			$o .= "\n## $t\n";
			foreach ( $ps as $p ) { $o .= $line( $p ); }
		}
	}
	$hubs = get_posts( array( 'post_type' => 'ej_exam', 'post_parent' => 0, 'numberposts' => 100, 'post_status' => 'publish', 'orderby' => 'menu_order title', 'order' => 'ASC' ) );
	if ( $hubs ) {
		$o .= "\n## Exam preparation hubs (free)\n";
		foreach ( $hubs as $p ) { $o .= $line( $p ); }
		$notes = get_posts( array( 'post_type' => 'ej_exam', 'post_parent__in' => wp_list_pluck( $hubs, 'ID' ), 'numberposts' => 200, 'post_status' => 'publish', 's' => 'Notes' ) );
		$notes = array_filter( $notes, function ( $p ) { return 0 === strpos( $p->post_name, 'notes-' ); } );
		if ( $notes ) {
			$o .= "\n## Free study notes\n";
			foreach ( $notes as $p ) { $o .= $line( $p ); }
		}
	}
	$ca = $recent( 'post', 7, array( 'category_name' => 'daily-current-affairs' ) );
	if ( $ca ) {
		$o .= "\n## Daily current affairs\n";
		foreach ( $ca as $p ) { $o .= $line( $p ); }
	}
	$o .= "\n## Sitemaps\n- [Every page with a one-line summary (llms-full.txt)](" . $h . "llms-full.txt)\n- [XML sitemap index](" . $h . "sitemap_index.xml)\n- [Google News sitemap](" . $h . "news-sitemap.xml)\n";
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=UTF-8' );
	header( 'Cache-Control: public, max-age=3600' );
	echo $o;
	exit;
}, 0 );

/** /llms-full.txt – EVERY published page of the site, grouped by section, with its one-line summary. */
function ej_llms_full() {
	$secs = array( 'ej_job' => 'Government jobs', 'post' => 'Posts (older jobs and daily current affairs)', 'ej_result' => 'Results', 'ej_admit_card' => 'Admit cards',
		'ej_answer_key' => 'Answer keys', 'ej_syllabus' => 'Syllabus & exam pattern', 'ej_schedule' => 'Exam dates', 'ej_exam' => 'Exam preparation hubs & free notes',
		'ej_test' => 'Free mock tests & previous year papers', 'page' => 'Pages' );
	$o  = "# Employment Junction (employmentjunction.in) – full index\n\n> Every page of employmentjunction.in with a one-line summary. Short version: " . home_url( '/llms.txt' ) . "\n";
	foreach ( $secs as $pt => $t ) {
		if ( ! post_type_exists( $pt ) ) { continue; }
		$ids = get_posts( array( 'post_type' => $pt, 'numberposts' => -1, 'post_status' => 'publish', 'orderby' => 'date', 'order' => 'DESC', 'fields' => 'ids' ) );
		if ( ! $ids ) { continue; }
		$o .= "\n## $t (" . count( $ids ) . ")\n";
		foreach ( $ids as $id ) {
			$d  = ej_ai_desc( $id );
			$o .= '- [' . html_entity_decode( wp_strip_all_tags( get_the_title( $id ) ), ENT_QUOTES, 'UTF-8' ) . '](' . get_permalink( $id ) . ')' . ( $d ? ': ' . html_entity_decode( $d, ENT_QUOTES, 'UTF-8' ) : '' ) . "\n";
		}
	}
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=UTF-8' );
	header( 'Cache-Control: public, max-age=3600' );
	echo $o;
	exit;
}
