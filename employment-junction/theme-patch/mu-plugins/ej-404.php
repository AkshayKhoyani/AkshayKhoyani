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
	if ( preg_match( '#^(latest-jobs|latest-jobs-updates|sarkari-naukri|govt-jobs|government-jobs|all-jobs|recruitment)/?$#', $p ) ) { return array( 301, home_url( '/jobs/' ) ); }
	if ( preg_match( '#^(feeds/posts/default|rss|feed\.xml|rss\.xml)#', $p ) ) { return array( 301, home_url( '/feed/' ) ); }
	if ( preg_match( '#^([a-z0-9]+(?:-[a-z0-9]+){0,2})-(recruitment|bharti|jobs|vacancy)$#', $p, $m ) ) { // "/itbp-recruitment/": newest page of that organisation
		global $wpdb;
		$in = "'" . implode( "','", array_map( 'esc_sql', EJ_404_TYPES ) ) . "'";
		$id = $wpdb->get_var( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_name LIKE %s AND post_status='publish' AND post_type IN ($in) ORDER BY post_date DESC LIMIT 1", $wpdb->esc_like( $m[1] . '-' ) . '%' ) );
		return array( 301, $id ? get_permalink( $id ) : home_url( '/jobs/' ) );
	}
	if ( ! preg_match( '#^(tag|state-wise-govt-jobs|jobs-by-category|jobs-by-qualification|category|state-wise-naukari)#', $p )
		&& ! preg_match( '#(^|-)(2017|2018|2019|2020)(-|/|$)|www-|-(gov|nic|ac|com|org)-in/?$|www\.#', $p ) ) {
		return null;
	}
	static $states = array( 'andhra-pradesh', 'assam', 'bihar', 'chhattisgarh', 'delhi', 'gujarat', 'haryana', 'himachal-pradesh', 'jammu-and-kashmir',
		'jharkhand', 'karnataka', 'kerala', 'madhya-pradesh', 'maharashtra', 'meghalaya', 'nagaland', 'odisha', 'punjab', 'rajasthan', 'tamil-nadu',
		'telangana', 'uttar-pradesh', 'uttarakhand', 'west-bengal' );
	$alias = array( 'jammu-kashmir' => 'jammu-and-kashmir', 'j-k' => 'jammu-and-kashmir', 'mp' => 'madhya-pradesh', 'up' => 'uttar-pradesh', 'orissa' => 'odisha', 'hp' => 'himachal-pradesh', 'wb' => 'west-bengal' );
	$hub = function ( $slug ) { $pg = get_page_by_path( $slug ); return ( $pg && 'publish' === $pg->post_status ) ? get_permalink( $pg ) : ''; };
	$is_hub = preg_match( '#^(state-wise-govt-jobs|jobs-by-category|jobs-by-qualification|category|state-wise-naukari)#', $p );
	if ( $is_hub || 0 === strpos( $p, 'tag/' ) ) {
		$t = '-' . str_replace( '/', '-', preg_replace( '#^(jobs-by-category|jobs-by-qualification|state-wise-govt-jobs|state-wise-naukari)(?=[a-z])#', '$1-', $p ) ) . '-';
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

// /favicon.png (old site / some browsers) -> the site icon
add_action( 'parse_request', function () {
	$p = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH );
	if ( in_array( $p, array( '/favicon.png', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png' ), true ) && ( $u = get_site_icon_url( 180 ) ) ) { wp_redirect( $u, 301, 'EJ' ); exit; }
}, 0 );

// Not-found / gone page: show current pages that match the words of the old URL (e.g. an old 2018 "CDAC Noida" post ->
// today's CDAC jobs), so a visitor from an old link still finds what he came for.
function ej_404_related( $path ) {
	$stop = array( 'recruitment', 'post', 'posts', 'www', 'gov', 'nic', 'org', 'com', 'in', 'ac', 'index', 'aspx', 'html', 'php', 'jobs', 'job', 'vacancy', 'vacancies', 'notification',
		'apply', 'online', 'offline', 'tag', 'category', 'state', 'wise', 'govt', 'by', 'and', 'for', 'of', 'the', 'amp', 'project', 'various', 'other', 'latest', 'updates', 'employment', 'junction', 'employmentjunction',
		'bharti', 'naukri', 'last', 'date', 'result', 'admit', 'card', 'qualification', 'pass', 'wp', 'content', 'uploads' );
	$w = array_values( array_filter( preg_split( '/[^a-z]+/', strtolower( $path ) ), function ( $x ) use ( $stop ) { return strlen( $x ) >= 3 && ! in_array( $x, $stop, true ); } ) );
	$types = array( 'ej_job', 'ej_result', 'ej_admit_card', 'ej_answer_key', 'ej_syllabus', 'ej_schedule' );
	$gen  = array( 'indian', 'india', 'national', 'central', 'government', 'department', 'board', 'commission', 'limited', 'ltd', 'corporation', 'assistant', 'officer', 'manager', 'engineer', 'staff', 'clerk', 'teacher', 'post', 'nausena', 'sarkari' );
	$w    = array_slice( $w, 0, 6 );
	$cand = array();
	for ( $i = 0; $i < count( $w ) - 1; $i++ ) { $cand[] = array( $w[ $i ], $w[ $i + 1 ] ); }
	foreach ( $w as $x ) { if ( ! in_array( $x, $gen, true ) ) { $cand[] = array( $x ); } }
	foreach ( $cand as $q ) {
		if ( ! $q ) { continue; }
		$r = get_posts( array( 'post_type' => $types, 's' => implode( ' ', $q ), 'posts_per_page' => 40, 'post_status' => 'publish', 'orderby' => 'date', 'order' => 'DESC', 'no_found_rows' => true ) );
		$r = array_slice( array_values( array_filter( $r, function ( $p ) use ( $q ) { // every word must be in the title (whole word)
			foreach ( $q as $x ) { if ( ! preg_match( '/\b' . preg_quote( $x, '/' ) . '\b/i', $p->post_title ) ) { return false; } }
			return true;
		} ) ), 0, 6 );
		if ( $r ) { return array( $q, $r ); }
	}
	return array( $w, array() );
}
add_action( 'wp_footer', function () {
	if ( ! is_404() ) { return; }
	$path = wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) ?: '/';
	if ( preg_match( '#\.(png|jpe?g|gif|webp|css|js|xml|txt|ico)$#i', $path ) ) { return; }
	list( $q, $r ) = ej_404_related( $path );
	$gone = 410 === http_response_code();
	$h = '<div id="ej404rel" style="border:2px solid #c7d2fe;background:#f8faff;border-radius:16px;padding:16px 18px;margin:0 0 22px">';
	$h .= '<p style="margin:0 0 10px;font-weight:800;color:#0b2a66;font-size:18px">' . ( $gone ? '📌 यह पुरानी भर्ती अब बंद हो चुकी है (old notification removed).' : '🔎 यह पेज नहीं मिला।' ) . '</p>';
	if ( $r ) {
		$h .= '<p style="margin:0 0 8px">' . ( $q ? 'अभी की ' . esc_html( strtoupper( implode( ' ', $q ) ) ) . ' से जुड़ी नई अपडेट:' : 'नई अपडेट:' ) . '</p><ul style="margin:0 0 6px 18px">';
		foreach ( $r as $p ) { $h .= '<li style="margin:4px 0"><a href="' . esc_url( get_permalink( $p ) ) . '" style="font-weight:700">' . esc_html( get_the_title( $p ) ) . '</a></li>'; }
		$h .= '</ul>';
	}
	$h .= '<p style="margin:8px 0 0"><a href="' . esc_url( home_url( '/jobs/' ) ) . '" style="font-weight:800">👉 सभी नई सरकारी नौकरियाँ देखें</a></p></div>';
	echo '<template id="ej404tpl">' . $h . '</template><script>(function(){var t=document.getElementById("ej404tpl");if(!t)return;var m=document.querySelector("main")||document.querySelector(".site-main")||document.querySelector("#content")||document.body;m.insertBefore(t.content.cloneNode(true),m.firstChild);})();</script>';
}, 5 );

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
