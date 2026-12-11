<?php
/**
 * Plugin Name: EJ Exam Guide Links
 * Description: On job / admit card / result / answer key / syllabus / exam date pages, links the matching free exam
 *              preparation hub and all its sub-pages (syllabus, pattern, eligibility, strategy, books, mock tests).
 *              Fresh, often-crawled pages pass crawl priority and context to the exam guides (7 Dec 2026, indexing).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ej_exam_link_map() {
	// First match wins – most specific patterns first.
	return array(
		array( 'ssc-cgl', 'SSC CGL', '/\bSSC\s+CGL\b|SSC Combined Graduate Level/i' ),
		array( 'ssc-chsl', 'SSC CHSL', '/(?<!O)\bSSC\s+CHSL\b|SSC Combined Higher Secondary/i' ),
		array( 'ssc-cpo', 'SSC CPO', '/\bSSC\s+CPO\b|Sub[- ]Inspector in Delhi Police/i' ),
		array( 'ssc-gd', 'SSC GD', '/\bSSC\s+GD\b|\bGD Constable/i' ),
		array( 'ssc-mts', 'SSC MTS', '/\bSSC\s+MTS\b|Multi[- ]Tasking \(Non/i' ),
		array( 'delhi-police-constable', 'Delhi Police Constable', '/Delhi Police.*Constable/i' ),
		array( 'up-police-constable', 'UP Police Constable', '/\b(UP|Uttar Pradesh) Police\b.*Constable|UPPRPB.*Constable/i' ),
		array( 'bihar-police-constable', 'Bihar Police Constable', '/Bihar Police.*Constable|\bCSBC\b/i' ),
		array( 'ibps-po', 'IBPS PO', '/\bIBPS\s+(CRP\s+)?PO\b/i' ),
		array( 'ibps-clerk', 'IBPS Clerk', '/\bIBPS\s+(CRP\s+)?Clerk/i' ),
		array( 'sbi-po', 'SBI PO', '/\bSBI\s+PO\b|SBI Probationary/i' ),
		array( 'sbi-clerk', 'SBI Clerk', '/\bSBI\s+Clerk|SBI Junior Associate/i' ),
		array( 'rrb-alp', 'RRB ALP', '/\bRRB\s+ALP\b|Assistant Loco Pilot/i' ),
		array( 'rrb-ntpc', 'RRB NTPC', '/\bRRB\s+NTPC\b|Non[- ]Technical Popular/i' ),
		array( 'rrb-group-d', 'RRB Group D', '/\bRRB\s+(Group[- ]D|Level[- ]1)\b|\bRRC\b.*Group[- ]D/i' ),
		array( 'jee-advanced', 'JEE Advanced', '/\bJEE\s+Advanced/i' ),
		array( 'jee-main', 'JEE Main', '/\bJEE\s+Main/i' ),
		array( 'neet-ug', 'NEET UG', '/\bNEET(\s+UG)?\b(?!\s*PG)/i' ),
		array( 'cuet-ug', 'CUET UG', '/\bCUET\b(?!\s*PG)/i' ),
		array( 'ctet', 'CTET', '/\bCTET\b/i' ),
		array( 'afcat', 'AFCAT', '/\bAFCAT\b/i' ),
		array( 'upsc-cds', 'UPSC CDS', '/\bCDS\b|Combined Defence Services/i' ),
		array( 'upsc-nda', 'UPSC NDA', '/\bNDA\b|National Defence Academy/i' ),
		array( 'upsc-cse', 'UPSC CSE', '/Civil Services (Pre|Prelim|Main|Exam)|\bUPSC\s+CSE\b|\bIAS\b/i' ),
		array( 'uppsc-pcs', 'UPPSC PCS', '/\bUPPSC\b.*(\bPCS\b(?!\s*-?J)|Combined State|State Engineering Services)/i' ),
		array( 'bpsc-cce', 'BPSC CCE', '/\bBPSC\b.*(\bCCE\b|Combined Competitive|Integrated)/i' ),
		array( 'cgpsc-state-service', 'CGPSC', '/(\bCGPSC\b|Chhattisgarh Public Service).*(State Service|\bSSE\b|Civil Services)/i' ),
		array( 'gpsc-class-1-2', 'GPSC Class 1-2', '/\bGPSC\b.*(Class[- ]?1\s*(&|and|&amp;|&#038;)?\s*2|Civil Services|\bGAS\b)/i' ),
		array( 'mppsc-sse', 'MPPSC SSE', '/\bMPPSC\b.*(State Service|\bSSE\b|Rajya Seva)/i' ),
		array( 'mpsc-rajyaseva', 'MPSC Rajyaseva', '/\bMPSC\b.*(Rajyaseva|Rajya Seva|State Service|Civil Services)/i' ),
		array( 'rpsc-ras', 'RPSC RAS', '/\bRPSC\b.*\bRAS\b|\bRAS\b.*\bRTS\b/i' ),
	);
}

function ej_exam_link_match( $title ) {
	foreach ( ej_exam_link_map() as $m ) {
		if ( preg_match( $m[2], $title ) ) { return $m; }
	}
	return null;
}

add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || ! is_singular( array( 'ej_job', 'ej_admit_card', 'ej_result', 'ej_answer_key', 'ej_syllabus', 'ej_schedule', 'post' ) ) || ! in_the_loop() || ! is_main_query() ) {
		return $content;
	}
	$m = ej_exam_link_match( preg_replace( '/\s*\([a-z0-9.-]+\.[a-z]{2,}\)\s*$/i', '', get_the_title() ) );
	if ( ! $m ) { return $content; }
	$base = home_url( '/exam/' . $m[0] . '/' );
	$name = esc_html( $m[1] );
	$subs = array(
		''                     => array( '🏛️', 'Complete Guide' ),
		'syllabus'             => array( '📚', 'Syllabus' ),
		'exam-pattern'         => array( '📋', 'Exam Pattern' ),
		'eligibility'          => array( '🎓', 'Eligibility' ),
		'preparation-strategy' => array( '🧠', 'Preparation Strategy' ),
		'books'                => array( '📘', 'Best Books' ),
		'mock-tests'           => array( '🎯', 'Free Mock Tests' ),
	);
	$links = '';
	foreach ( $subs as $s => $l ) {
		$links .= '<a href="' . esc_url( $base . ( $s ? $s . '/' : '' ) ) . '" style="display:inline-block;margin:4px 6px 4px 0;padding:7px 12px;border:1px solid #c7d2fe;border-radius:999px;background:#fff;color:#3730a3;font-weight:600;font-size:14px;text-decoration:none">'
			. $l[0] . ' ' . $name . ' ' . esc_html( $l[1] ) . '</a>';
	}
	$box = '<div class="ej-exam-guide" style="margin:22px 0;padding:14px 16px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe">'
		. '<p style="margin:0 0 8px!important;font-weight:700;color:#1e1b4b">📖 Free ' . $name . ' Preparation on Employment Junction</p>' . $links . '</div>';
	return $content . $box;
}, 30 );
