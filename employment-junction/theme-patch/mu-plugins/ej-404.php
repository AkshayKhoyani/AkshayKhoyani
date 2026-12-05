<?php
/**
 * Plugin Name: EJ 404 Fixer
 * Description: (1) 301-redirects a "Page not found" URL to the post it most likely meant (same slug under another
 * section, or an old/longer/shorter slug of the same post). (2) Logs remaining 404s (path, count, referrer) in the
 * option ej_404_log, readable at /wp-json/ej/v1/404-log by admins. (3) Sends a GA4 event page_not_found with the path.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const EJ_404_TYPES = array( 'ej_job', 'ej_result', 'ej_admit_card', 'ej_answer_key', 'ej_syllabus', 'ej_schedule', 'ej_test', 'ej_exam', 'post', 'page' );

function ej_404_guess( $path ) {
	global $wpdb;
	$path = preg_replace( '#/(amp|page/\d+|feed|embed)/?$#', '', trim( $path, '/' ) );
	$seg  = sanitize_title( basename( $path ) );
	if ( strlen( $seg ) < 4 ) { return ''; }
	$in = "'" . implode( "','", array_map( 'esc_sql', EJ_404_TYPES ) ) . "'";
	// exact slug anywhere (moved between sections, wrong prefix like /jobs/ vs /results/)
	$id = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_name=%s AND post_status='publish' AND post_type IN ($in) ORDER BY post_date DESC LIMIT 1", $seg ) );
	if ( ! $id ) {
		// old WordPress slug history
		$id = $wpdb->get_var( $wpdb->prepare( "SELECT p.ID FROM {$wpdb->postmeta} m JOIN {$wpdb->posts} p ON p.ID=m.post_id WHERE m.meta_key='_wp_old_slug' AND m.meta_value=%s AND p.post_status='publish' LIMIT 1", $seg ) );
	}
	if ( ! $id ) {
		// same beginning of the slug (a longer/shorter/renamed version of the same post), at least 3 words must match
		$w = explode( '-', $seg );
		for ( $n = count( $w ); $n >= 3 && ! $id; $n-- ) {
			$pre = implode( '-', array_slice( $w, 0, $n ) );
			if ( strlen( $pre ) < 12 ) { break; }
			$id = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_name LIKE %s AND post_status='publish' AND post_type IN ($in) ORDER BY post_date DESC LIMIT 1", $wpdb->esc_like( $pre ) . '%' ) );
		}
	}
	$url = $id ? get_permalink( $id ) : '';
	return ( $url && trailingslashit( wp_parse_url( $url, PHP_URL_PATH ) ) !== '/' . trailingslashit( $path ) ) ? $url : '';
}

function ej_404_log( $path, $to ) {
	if ( preg_match( '#\.(php|env|ini|sql|bak|zip|gz|log|ya?ml|git)|wp-login|xmlrpc|/\.#i', $path ) ) { return; } // hacker probes: not real pages
	$log = get_option( 'ej_404_log', array() );
	$e   = $log[ $path ] ?? array( 'n' => 0 );
	$e['n']++;
	$e['last'] = gmdate( 'Y-m-d H:i' );
	$ref       = wp_get_referer() ?: ( $_SERVER['HTTP_REFERER'] ?? '' );
	if ( $ref ) { $e['ref'] = substr( esc_url_raw( $ref ), 0, 200 ); }
	$e['ua']   = preg_match( '/bot|crawl|spider|slurp|headless/i', $_SERVER['HTTP_USER_AGENT'] ?? '' ) ? 'bot' : 'browser';
	$e['to']   = $to;
	$log[ $path ] = $e;
	if ( count( $log ) > 300 ) {
		uasort( $log, function ( $a, $b ) { return strcmp( $b['last'], $a['last'] ); } );
		$log = array_slice( $log, 0, 300, true );
	}
	update_option( 'ej_404_log', $log, false );
}


// Old website on this domain (2018-19 job portal): its category / state / qualification / tag / post URLs are still
// crawled. Send hub-type URLs to today's matching hub (301) and old posts to "410 Gone" so Google drops them fast.
function ej_404_legacy( $path ) {
	$p = strtolower( trim( $path, '/' ) );
	if ( 'null' === $p ) { return array( 301, home_url( '/' ) ); }
	if ( preg_match( '#^(.*)/null$#', $p, $m ) ) { return array( 301, home_url( '/' . ( $m[1] ? $m[1] . '/' : '' ) ) ); }
	if ( ! preg_match( '#^(tag|state-wise-govt-jobs|jobs-by-category|jobs-by-qualification|category|state-wise-naukari)(/|$)#', $p )
		&& ! preg_match( '#(^|-)(2017|2018|2019|2020)(-|/|$)|www-|-(gov|nic|ac|com|org)-in/?$|www\.#', $p ) ) {
		return null;
	}
	static $states = array( 'andhra-pradesh', 'assam', 'bihar', 'chhattisgarh', 'delhi', 'gujarat', 'haryana', 'himachal-pradesh', 'jammu-and-kashmir',
		'jharkhand', 'karnataka', 'kerala', 'madhya-pradesh', 'maharashtra', 'meghalaya', 'nagaland', 'odisha', 'punjab', 'rajasthan', 'tamil-nadu',
		'telangana', 'uttar-pradesh', 'uttarakhand', 'west-bengal' );
	$alias = array( 'jammu-kashmir' => 'jammu-and-kashmir', 'j-k' => 'jammu-and-kashmir', 'mp' => 'madhya-pradesh', 'up' => 'uttar-pradesh', 'orissa' => 'odisha', 'hp' => 'himachal-pradesh', 'wb' => 'west-bengal' );
	$hub = function ( $slug ) { $pg = get_page_by_path( $slug ); return ( $pg && 'publish' === $pg->post_status ) ? get_permalink( $pg ) : ''; };
	$is_hub = preg_match( '#^(state-wise-govt-jobs|jobs-by-category|jobs-by-qualification|category|state-wise-naukari)(/|$)#', $p );
	if ( $is_hub || 0 === strpos( $p, 'tag/' ) ) {
		$t = '-' . str_replace( '/', '-', $p ) . '-';
		foreach ( array_merge( array_combine( $states, $states ), $alias ) as $k => $st ) {
			if ( false !== strpos( $t, '-' . $k . '-' ) && ( $u = $hub( $st . '-govt-jobs-2026' ) ) ) { return array( 301, $u ); }
		}
		$q = array( 'iti' => 'iti-govt-jobs', 'diploma' => 'diploma-govt-jobs', '10th' => '10th-pass-govt-jobs', 'highschool' => '10th-pass-govt-jobs',
			'12th' => '12th-pass-govt-jobs', 'intermediate' => '12th-pass-govt-jobs', 'post-graduate' => 'post-graduate-govt-jobs', 'msw' => 'post-graduate-govt-jobs',
			'mba' => 'post-graduate-govt-jobs', 'm-sc' => 'post-graduate-govt-jobs', 'm-com' => 'post-graduate-govt-jobs', 'post-graduation' => 'post-graduate-govt-jobs',
			'b-pharma' => 'graduate-govt-jobs', 'b-com' => 'graduate-govt-jobs', 'b-sc' => 'graduate-govt-jobs', 'b-tech' => 'graduate-govt-jobs', 'ba' => 'graduate-govt-jobs',
			'graduate' => 'graduate-govt-jobs', 'graduation' => 'graduate-govt-jobs', 'nursing' => 'graduate-govt-jobs' );
		foreach ( $q as $k => $slug ) {
			if ( false !== strpos( $t, '-' . $k . '-' ) && ( $u = $hub( $slug ) ) ) { return array( 301, $u ); }
		}
		if ( preg_match( '#(result)#', $t ) ) { return array( 301, home_url( '/results/' ) ); }
		if ( preg_match( '#(admit|hall-ticket)#', $t ) ) { return array( 301, home_url( '/admit-card/' ) ); }
		if ( $is_hub ) { return array( 301, preg_match( '#private#', $t ) ? home_url( '/private-jobs/' ) : home_url( '/jobs/' ) ); }
	}
	return array( 410, '' ); // an old post / tag of the previous site: permanently gone
}

add_action( 'template_redirect', function () {
	if ( ! is_404() || is_admin() ) { return; }
	$path = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) ?: '/';
	$to   = ej_404_guess( $path );
	if ( ! $to && ( $lg = ej_404_legacy( $path ) ) ) {
		ej_404_log( $path, 410 === $lg[0] ? '410' : $lg[1] );
		if ( 301 === $lg[0] ) { wp_safe_redirect( $lg[1], 301, 'EJ legacy' ); exit; }
		status_header( 410 ); nocache_headers();
		return; // theme's not-found page is shown, with status 410 Gone
	}
	ej_404_log( $path, $to );
	if ( $to ) { wp_safe_redirect( $to, 301, 'EJ 404 Fixer' ); exit; }
}, 1 );

// GA4: which URL was not found (Reports -> Engagement -> Events -> page_not_found)
add_action( 'wp_head', function () {
	if ( ! is_404() ) { return; }
	echo '<script>window.dataLayer=window.dataLayer||[];addEventListener("load",function(){(window.gtag||function(){dataLayer.push(arguments)})("event","page_not_found",{page_path:location.pathname,page_referrer:document.referrer||"(direct)"});});</script>' . "\n";
}, 2 );

// WordPress's own fuzzy guess sends e.g. /hi/ to "hilton-careers"; ours above is stricter, so turn core's off.
add_filter( 'do_redirect_guess_404_permalink', '__return_false' );

add_action( 'rest_api_init', function () {
	register_rest_route( 'ej/v1', '/404-log', array(
		'methods'             => 'GET',
		'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback'            => function () { return get_option( 'ej_404_log', array() ); },
	) );
	register_rest_route( 'ej/v1', '/404-log', array(
		'methods'             => 'DELETE',
		'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback'            => function () { return delete_option( 'ej_404_log' ); },
	) );
} );

// Explicit fixes that must win over other plugins' redirects (Rank Math sent this old URL to the homepage = soft 404).
add_action( 'parse_request', function () {
	$map = array(
		'/uppcb-recruitment-2026/' => '/uppcb-recruitment-2026-apply-online-40-aee-aso-vacancy-last-date-28-march/',
		'/sitemap_news.xml'        => '/news-sitemap.xml',
	);
	$p = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH );
	if ( isset( $map[ $p ] ) ) { wp_safe_redirect( home_url( $map[ $p ] ), 301, 'EJ 404 Fixer' ); exit; }
}, 0 );
