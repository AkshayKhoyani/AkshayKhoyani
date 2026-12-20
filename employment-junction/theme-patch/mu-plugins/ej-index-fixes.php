<?php
/**
 * Plugin Name: EJ Indexing Fixes
 * Description: Fixes from the Dec 2026 indexing audit (INDEXING_DIAGNOSIS.md):
 *   1. One sitemap system: Rank Math's /sitemap_index.xml. The SEO Suite's /sitemap.xml + /sitemap-pt_*.xml
 *      index (which missed every exam and mock-test URL) now 301s there, and robots.txt lists only Rank Math + news.
 *   2. AMP retired: /amp/ and ?amp URLs 301 to the canonical page; no rel=amphtml.
 *   3. Honest <lastmod>: sitemap dates change only when a post's title/content really changes, not on bulk re-saves.
 *   4. lang="en-IN"; duplicate in-content share box removed (the ej-share end box stays).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

/* ---------- 1 + 2: redirects that must run before anything renders ---------- */
add_action( 'init', function () {
	if ( is_admin() || wp_doing_ajax() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) { return; }
	$uri  = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '';
	$path = (string) wp_parse_url( $uri, PHP_URL_PATH );
	$meth = isset( $_SERVER['REQUEST_METHOD'] ) ? strtoupper( $_SERVER['REQUEST_METHOD'] ) : 'GET';
	// REST_REQUEST is not defined yet at init: skip the API, admin, cron and anything that is not a page view
	if ( ! in_array( $meth, array( 'GET', 'HEAD' ), true ) || preg_match( '~^/wp-(json|admin|login|cron|content|includes)~', $path ) || isset( $_GET['rest_route'] ) ) { return; }

	// second sitemap generator -> Rank Math index
	if ( preg_match( '~^/(sitemap\.xml/?|sitemap-(pt|tx)_[a-z0-9_]+-[0-9]+\.xml/?|wp-sitemap[a-z0-9._-]*\.xml/?)$~i', $path ) ) {
		wp_redirect( home_url( '/sitemap_index.xml' ), 301, 'EJ' );
		exit;
	}

	// bare exam folders have no page of their own: send them to the exams hub
	if ( preg_match( '~^/(exam|exams)/?$~i', $path ) ) {
		wp_redirect( home_url( '/competitive-exams/' ), 301, 'EJ' );
		exit;
	}

	// AMP twins -> canonical
	$q = (string) wp_parse_url( $uri, PHP_URL_QUERY );
	parse_str( $q, $qa );
	$amp_q = array_key_exists( 'amp', $qa );
	if ( preg_match( '~^(.*?/)amp/?$~', $path, $m ) || $amp_q ) {
		$to = isset( $m[1] ) ? $m[1] : $path;
		unset( $qa['amp'] );
		$to = home_url( $to ) . ( $qa ? '?' . http_build_query( $qa ) : '' );
		wp_redirect( $to, 301, 'EJ' );
		exit;
	}
}, 0 );

// keep the SEO Suite from emitting its own sitemap lines in robots.txt; list only Rank Math + news
add_filter( 'robots_txt', function ( $txt ) {
	$txt = preg_replace( '~^Sitemap:.*$\R?~mi', '', $txt );
	return rtrim( $txt ) . "\n\nSitemap: " . home_url( '/sitemap_index.xml' ) . "\nSitemap: " . home_url( '/news-sitemap.xml' ) . "\n";
}, 999 );

// theme's own AMP module (inc/amp.php) is switched off: no /amp/ variant, no rel=amphtml
add_filter( 'theme_mod_ejt_amp_transitional', '__return_false' );
add_filter( 'theme_mod_ejt_amp_full', '__return_false' );

// no AMP discovery links even if the AMP plugin is ever re-enabled
add_filter( 'amp_frontend_show_canonical', '__return_false' );
add_action( 'wp', function () {
	remove_action( 'wp_head', 'amp_add_amphtml_link' );
	remove_action( 'wp_head', 'amp_frontend_add_canonical' );
}, 99 );

/* ---------- 3: honest lastmod ---------- */
// remember a content fingerprint; bump _ej_lastmod only when title/content actually change
add_action( 'save_post', function ( $id, $p ) {
	if ( wp_is_post_revision( $id ) || 'publish' !== $p->post_status ) { return; }
	// auto-generated boxes (<!-- ej-related -->, ej-mock, ej-hindi … from hubs.py) don't count as a real change
	$body = preg_replace( '~<!-- ej-([a-z0-9]+) -->.*?<!-- /ej-\1 -->~s', '', $p->post_content );
	$h    = md5( $p->post_title . "\n" . trim( $body ) );
	$old = get_post_meta( $id, '_ej_chash2', true );
	if ( $old === $h ) { return; }
	update_post_meta( $id, '_ej_chash2', $h );
	if ( '' !== $old ) { update_post_meta( $id, '_ej_lastmod', gmdate( 'Y-m-d H:i:s' ) ); }
}, 10, 2 );

function ej_real_lastmod( $id ) {
	$p = get_post( $id );
	if ( ! $p ) { return ''; }
	$m = get_post_meta( $id, '_ej_lastmod', true );
	$d = $p->post_date_gmt && '0000-00-00 00:00:00' !== $p->post_date_gmt ? $p->post_date_gmt : $p->post_modified_gmt;
	return ( $m && $m > $d ) ? $m : $d;
}

add_filter( 'rank_math/sitemap/entry', function ( $url, $type, $obj ) {
	if ( 'post' === $type && is_object( $obj ) && ! empty( $obj->ID ) ) {
		$lm = ej_real_lastmod( $obj->ID );
		if ( $lm ) { $url['mod'] = $lm; }
	}
	return $url;
}, 10, 3 );

/* ---------- 4: lang + duplicate share box ---------- */
add_filter( 'language_attributes', function ( $o ) {
	return preg_replace( '~lang="[^"]*"~', 'lang="en-IN"', $o );
} );

add_filter( 'the_content', function ( $c ) {
	if ( false === strpos( $c, 'ejp-share' ) ) { return $c; }
	return preg_replace( '~<div class="ejp-share">.*?</div>\s*</div>~s', '', $c, 1 );
}, 25 );

/* ---------- 5: server page cache (Hostinger LiteSpeed) — faster responses for Googlebot ---------- */
// guests only, 6 h lifetime (keeps guest nonces on cached pages valid: WP nonces live 12-24 h)
add_action( 'send_headers', function () {
	if ( is_admin() || is_user_logged_in() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || 'GET' !== ( $_SERVER['REQUEST_METHOD'] ?? 'GET' ) ) {
		header( 'X-LiteSpeed-Cache-Control: no-cache' );
		return;
	}
	header( 'X-LiteSpeed-Cache-Control: public,max-age=21600' );
} );
add_action( 'template_redirect', function () {
	if ( is_404() || is_search() || is_preview() ) { header( 'X-LiteSpeed-Cache-Control: no-cache', true ); }
}, 0 );
// any publish/update/delete purges the whole page cache so jobs and results are never stale
function ej_lsc_purge_all() {
	if ( ! headers_sent() ) { header( 'X-LiteSpeed-Purge: *' ); }
}
add_action( 'save_post', function ( $id ) { if ( ! wp_is_post_revision( $id ) ) { ej_lsc_purge_all(); } } );
foreach ( array( 'deleted_post', 'trashed_post', 'edited_terms', 'wp_update_nav_menu', 'switch_theme', 'customize_save_after', 'update_option_sidebars_widgets' ) as $h ) {
	add_action( $h, 'ej_lsc_purge_all' );
}
