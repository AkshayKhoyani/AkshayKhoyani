<?php
/**
 * Plugin Name: EJ HTML Site Map
 * Description: Renders the page /site-map/ as a complete, human-readable list of every published page – jobs, results,
 * admit cards, answer keys, syllabus, exam dates, exam guides, mock tests, private-job company pages, state & category
 * pages – so every URL is one click from a page linked in the footer of the whole site (7 Dec 2026, indexing).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ej_hsm_html() {
	$c = get_transient( 'ej_hsm_v3' );
	if ( false !== $c ) { return $c; }
	$groups = array(
		'ej_job'        => '💼 Latest Govt Jobs',
		'ej_admit_card' => '🎫 Admit Cards',
		'ej_result'     => '🏆 Results',
		'ej_answer_key' => '🔑 Answer Keys',
		'ej_syllabus'   => '📚 Syllabus & Exam Pattern',
		'ej_schedule'   => '📅 Exam Dates',
		'post'          => '📰 News & Updates',
		'ej_exam'       => '🏛️ Free Exam Preparation Guides',
		'ej_test'       => '🎯 Free Mock Tests',
	);
	$out = '<style>.ej-hsm h2{margin:26px 0 8px!important;font-size:20px!important}.ej-hsm ul{columns:2 320px;column-gap:24px;margin:0 0 8px!important;padding-left:18px!important}'
		. '.ej-hsm li{break-inside:avoid;margin:0 0 6px!important;font-size:15px;line-height:1.4}.ej-hsm nav a{display:inline-block;margin:3px 8px 3px 0}</style><div class="ej-hsm">';
	$toc = '';
	$body = '';
	foreach ( $groups as $type => $label ) {
		$args = array( 'post_type' => $type, 'post_status' => 'publish', 'numberposts' => -1, 'orderby' => 'date', 'order' => 'DESC', 'no_found_rows' => true, 'suppress_filters' => true );
		if ( 'ej_exam' === $type ) { $args['orderby'] = 'menu_order title'; $args['order'] = 'ASC'; $args['post_parent'] = 0; }
		$ps = get_posts( $args );
		if ( ! $ps ) { continue; }
		$id   = 'sm-' . $type;
		$toc .= '<a href="#' . $id . '">' . esc_html( $label ) . ' (' . count( $ps ) . ')</a>';
		$body .= '<h2 id="' . $id . '">' . esc_html( $label ) . '</h2><ul>';
		foreach ( $ps as $p ) {
			$body .= '<li><a href="' . esc_url( get_permalink( $p ) ) . '">' . esc_html( html_entity_decode( get_the_title( $p ), ENT_QUOTES, 'UTF-8' ) ) . '</a>';
			if ( 'ej_exam' === $type ) {   // exam guide sub-pages
				$kids = get_posts( array( 'post_type' => 'ej_exam', 'post_parent' => $p->ID, 'numberposts' => -1, 'orderby' => 'menu_order', 'order' => 'ASC', 'post_status' => 'publish' ) );
				if ( $kids ) {
					$body .= '<br><small>' . implode( ' · ', array_map( function ( $k ) { return '<a href="' . esc_url( get_permalink( $k ) ) . '">' . esc_html( preg_replace( '/\s+\d{4}\b.*$/', '', html_entity_decode( get_the_title( $k ), ENT_QUOTES, 'UTF-8' ) ) ) . '</a>'; }, $kids ) ) . '</small>';
				}
			}
			$body .= '</li>';
		}
		$body .= '</ul>';
	}
	// pages: state / qualification hubs, private-jobs company pages, other pages
	$pages = get_posts( array( 'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => -1, 'orderby' => 'title', 'order' => 'ASC' ) );
	$pj    = get_page_by_path( 'private-jobs' );
	$hub = $other = '';
	$comp = 0; // private company careers pages: not listed one by one (keeps the govt-jobs focus), linked via their hub
	foreach ( $pages as $p ) {
		if ( 'site-map' === $p->post_name || 'private-jobs' === $p->post_name ) { continue; }
		$li = '<li><a href="' . esc_url( get_permalink( $p ) ) . '">' . esc_html( html_entity_decode( get_the_title( $p ), ENT_QUOTES, 'UTF-8' ) ) . '</a></li>';
		if ( $pj && (int) $p->post_parent === (int) $pj->ID ) { $comp++; continue; }
		elseif ( preg_match( '/govt-jobs|pass-govt|graduate-govt|private-jobs|competitive-exams|free-mock-test|current-affairs|employment-news/', $p->post_name ) ) { $hub .= $li; }
		else { $other .= $li; }
	}
	$extra = '';
	if ( $hub ) { $toc .= '<a href="#sm-hubs">📍 State, Qualification &amp; Category Pages</a>'; $extra .= '<h2 id="sm-hubs">📍 State, Qualification &amp; Category Pages</h2><ul>' . $hub . '</ul>'; }
	$tail = '';
	if ( $other ) { $tail .= '<h2 id="sm-other">ℹ️ Other Pages</h2><ul>' . $other . '</ul>'; }
	if ( $comp && $pj ) { $tail .= '<h2 id="sm-private">🏢 Private Company Jobs</h2><ul><li><a href="' . esc_url( get_permalink( $pj ) ) . '">Private company careers directory</a> (' . (int) $comp . ' companies)</li></ul>'; }
	$out .= '<p>Every page on Employment Junction in one place – updated automatically.</p><nav>' . $toc . '</nav>' . $extra . $body . $tail . '</div>';
	set_transient( 'ej_hsm_v3', $out, 6 * HOUR_IN_SECONDS );
	return $out;
}

add_filter( 'the_content', function ( $content ) {
	if ( is_page( 'site-map' ) && in_the_loop() && is_main_query() ) { return ej_hsm_html(); }
	return $content;
}, 5 );

add_action( 'save_post', function ( $id, $post ) {
	if ( 'publish' === $post->post_status ) { delete_transient( 'ej_hsm_v3' ); }
}, 10, 2 );
