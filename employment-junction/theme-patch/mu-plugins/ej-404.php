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

add_action( 'template_redirect', function () {
	if ( ! is_404() || is_admin() ) { return; }
	$path = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) ?: '/';
	$to   = ej_404_guess( $path );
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
