<?php
/* Plugin Name: EJ Exam Prep hubs
 * Description: "ej_exam" section – one hub per competitive exam (/exam/upsc-cse/) with child pages (syllabus, pattern, strategy, books, notes…),
 * a designed landing page /competitive-exams/ (built by engine/exams/build.py), and one sitemap per exam (/exam-sitemap-<slug>.xml) listed in the Rank Math sitemap index. */

add_action( 'init', function () {
	register_post_type( 'ej_exam', array(
		'labels'       => array( 'name' => 'Exam Prep', 'singular_name' => 'Exam Prep Page', 'add_new_item' => 'Add exam page', 'edit_item' => 'Edit exam page' ),
		'public'       => true,
		'hierarchical' => true,
		'has_archive'  => false,
		'rewrite'      => array( 'slug' => 'exam', 'with_front' => false ),
		'show_in_rest' => true,
		'rest_base'    => 'ej_exam',
		'menu_icon'    => 'dashicons-welcome-learn-more',
		'supports'     => array( 'title', 'editor', 'thumbnail', 'excerpt', 'page-attributes', 'author', 'custom-fields' ),
	) );
	register_post_meta( 'ej_exam', 'ej_exam_key', array( 'type' => 'string', 'single' => true, 'show_in_rest' => true ) );
	register_post_meta( 'ej_exam', 'ej_exam_tests', array( 'type' => 'string', 'single' => true, 'show_in_rest' => true ) );
	add_rewrite_rule( '^exam-sitemap-([a-z0-9-]+)\.xml$', 'index.php?ej_exam_sitemap=$matches[1]', 'top' );
	if ( get_option( 'ej_exams_rw' ) !== '3' ) {
		flush_rewrite_rules( false );
		update_option( 'ej_exams_rw', '3' );
	}
}, 5 );

add_filter( 'query_vars', function ( $v ) { $v[] = 'ej_exam_sitemap'; return $v; } );

// Rank Math: include the section in its sitemap.
add_filter( 'option_rank-math-options-sitemap', function ( $o ) {
	if ( is_array( $o ) ) { $o['pt_ej_exam_sitemap'] = 'on'; }
	return $o;
} );

/** All hubs (top-level exam pages). */
function ej_exam_hubs() {
	return get_posts( array( 'post_type' => 'ej_exam', 'post_parent' => 0, 'numberposts' => 500, 'post_status' => 'publish', 'orderby' => 'menu_order title', 'order' => 'ASC' ) );
}

// One sitemap per exam: the hub, all its child pages and the mock tests linked from it.
add_action( 'parse_request', function () {
	$path = strtok( $_SERVER['REQUEST_URI'] ?? '', '?' );
	if ( ! preg_match( '#^/exam-sitemap-([a-z0-9-]+)\.xml$#', $path, $mm ) ) {
		return;
	}
	$slug = $mm[1];
	$hub = get_page_by_path( $slug, OBJECT, 'ej_exam' );
	if ( ! $hub || 'publish' !== $hub->post_status ) {
		status_header( 404 ); exit;
	}
	$urls = array( array( get_permalink( $hub ), get_post_modified_time( 'c', true, $hub ) ) );
	foreach ( get_pages( array( 'post_type' => 'ej_exam', 'child_of' => $hub->ID, 'post_status' => 'publish' ) ) as $c ) {
		$urls[] = array( get_permalink( $c ), get_post_modified_time( 'c', true, $c ) );
	}
	$tests = json_decode( (string) get_post_meta( $hub->ID, 'ej_exam_tests', true ), true );
	foreach ( is_array( $tests ) ? $tests : array() as $u ) {
		$urls[] = array( esc_url_raw( $u ), '' );
	}
	status_header( 200 );
	nocache_headers();
	header( 'Content-Type: application/xml; charset=UTF-8' );
	echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
	foreach ( $urls as $u ) {
		echo '<url><loc>' . esc_url( $u[0] ) . '</loc>' . ( $u[1] ? '<lastmod>' . esc_html( $u[1] ) . '</lastmod>' : '' ) . "</url>\n";
	}
	echo '</urlset>';
	exit;
} );

// List every per-exam sitemap in the Rank Math sitemap index.
// 7 Dec 2026: no longer listed. Every URL in them is already in ej_exam-sitemap.xml / ej_test-sitemap.xml, so they only
// repeated ~1,300 URLs (mock tests 31 times over) and some redirecting URLs – bad signals for "Crawled – not indexed".
add_filter( 'rank_math/sitemap/index', function ( $xml ) {
	return $xml;
	foreach ( ej_exam_hubs() as $h ) {
		$xml .= '<sitemap><loc>' . esc_url( home_url( '/exam-sitemap-' . $h->post_name . '.xml' ) ) . '</loc><lastmod>' . esc_html( get_post_modified_time( 'c', true, $h ) ) . "</lastmod></sitemap>\n";
	}
	return $xml;
} );
