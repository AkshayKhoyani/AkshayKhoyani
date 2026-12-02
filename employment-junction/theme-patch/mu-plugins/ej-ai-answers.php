<?php
/* Plugin Name: EJ AI files (llms.txt + llms-full.txt)
 * Description: Machine-readable files for AI search tools (ChatGPT, Claude, Perplexity …): an always-fresh /llms.txt
 * (main sections + latest posts) and /llms-full.txt (every page with its one-line summary). Nothing is shown on the pages. */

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

/* (The visible "Quick Answer" box was removed on the owner's request: job posts already show a Quick Summary box,
 * so the same facts appeared twice. Machine-readable versions stay: /llms.txt, /llms-full.txt and the JSON-LD schema.) */

/* ---------- Live application status inside the post's own "Quick Summary" box (jobs) ----------
 * Adds "✅ Open – N days left" / "⏰ Last day today" / "❌ Closed" next to the Last Date, worked out from the job's
 * ej_last_date field at page-view time, so the status is always correct without editing the post. */
add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || ! is_singular( 'ej_job' ) || ! in_the_loop() || ! is_main_query() ) {
		return $content;
	}
	$id   = get_the_ID();
	$last = trim( (string) get_post_meta( $id, 'ej_last_date', true ) );
	if ( ! $last ) { $last = trim( (string) get_post_meta( $id, 'ej_valid_through', true ) ); }
	$ts = $last ? strtotime( $last ) : false;
	if ( ! $ts && preg_match( '#<small>\s*Last Date\s*</small>\s*<b>(.*?)</b>#is', $content, $lm ) ) {
		// fallback: read the date written in the Quick Summary itself, e.g. "22 December 2026" or "22.12.2026"
		$txt = wp_strip_all_tags( $lm[1] );
		if ( preg_match( '#\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(20\d\d)\b#i', $txt, $dm ) ) {
			$ts = strtotime( $dm[1] . ' ' . $dm[2] . ' ' . $dm[3] );
		} elseif ( preg_match( '#\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d)\b#', $txt, $dm ) ) {
			$ts = strtotime( $dm[3] . '-' . $dm[2] . '-' . $dm[1] );
		}
	}
	$add_cell = '';
	if ( ! $ts && false !== strpos( $content, 'ejp-sum' ) ) {
		// summary has no Last Date cell: take the date from the post's own text ("Last Date to Apply 22 December 2026")
		$plain = preg_replace( '#\s+#', ' ', html_entity_decode( wp_strip_all_tags( $content ), ENT_QUOTES, 'UTF-8' ) );
		if ( preg_match( '#(?:Last|Closing) [Dd]ate(?: to [Aa]pply| for [Oo]nline [Aa]pplication| of [Aa]pplication)?[^0-9]{0,25}?(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(20\d\d)#', $plain, $dm ) ) {
			$ts = strtotime( $dm[1] . ' ' . $dm[2] . ' ' . $dm[3] );
		} elseif ( preg_match( '#(?:Last|Closing) [Dd]ate(?: to [Aa]pply)?[^0-9]{0,25}?(\d{1,2})[./-](\d{1,2})[./-](20\d\d)#', $plain, $dm ) ) {
			$ts = strtotime( $dm[3] . '-' . $dm[2] . '-' . $dm[1] );
		}
		if ( $ts ) {
			$add_cell = wp_date( 'j F Y', $ts );
		}
	}
	if ( ! $ts || false === strpos( $content, 'ejp-sum' ) ) {
		return $content;
	}
	if ( ! $add_cell && ! preg_match( '#<small>\s*Last Date\s*</small>#i', $content ) ) {
		$add_cell = wp_date( 'j F Y', $ts );   // date known from the post's field, but the summary has no Last Date cell
	}
	$today = strtotime( wp_date( 'Y-m-d' ) );
	$days  = (int) round( ( strtotime( wp_date( 'Y-m-d', $ts ) ) - $today ) / DAY_IN_SECONDS );
	if ( $days > 1 ) {
		$st = array( 'open', '✅ Applications open · ' . $days . ' days left' );
	} elseif ( 1 === $days ) {
		$st = array( 'soon', '⏰ Open · last date tomorrow' );
	} elseif ( 0 === $days ) {
		$st = array( 'soon', '⏰ Open · today is the last date' );
	} else {
		$st = array( 'closed', '❌ Applications closed' );
	}
	$badge = '<span class="ej-st ej-st-' . $st[0] . '">' . esc_html( $st[1] ) . '</span>';
	$css   = '<style>.ej-st{display:inline-block;margin-top:6px;padding:3px 10px;border-radius:999px;font-size:12.5px;font-weight:800}'
		. '.ej-st-open{background:#dcfce7;color:#166534}.ej-st-soon{background:#fef3c7;color:#92400e}.ej-st-closed{background:#fee2e2;color:#991b1b}</style>';
	$n = 0;
	if ( $add_cell ) {
		$cell    = '<div class="hot"><small>Last Date</small><b>' . esc_html( $add_cell ) . '</b>' . $badge . '</div>';
		$content = preg_replace( '#(<div class="ejp-g">(?:\s*<div[^>]*>(?:(?!</div>).)*</div>)*)#is', '$1' . $cell, $content, 1, $n );
	} else {
		$content = preg_replace( '#(<small>\s*Last Date\s*</small>\s*<b>.*?</b>)#is', '$1' . $badge, $content, 1, $n );
	}
	return $n ? $css . $content : $content;
}, 20 );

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
