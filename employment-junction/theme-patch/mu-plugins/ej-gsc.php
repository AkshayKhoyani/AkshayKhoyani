<?php
/**
 * Plugin Name: EJ Search Console API
 * Description: Uses the service-account key saved for EJ Google Indexing (Settings -> EJ Google Indexing; the account is
 * an owner of the Search Console property) to read the real index status of every URL (URL Inspection API) and to
 * submit sitemaps (Sitemaps API). Admin-only REST endpoints used by engine/tools/index_audit.py (7 Dec 2026).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ej_gsc_token() {
	$t = get_transient( 'ej_gsc_token' );
	if ( $t ) { return $t; }
	if ( ! function_exists( 'ej_gia_key' ) || ! ej_gia_key() ) { return new WP_Error( 'ej_gsc', 'No service-account key saved' ); }
	$k   = ej_gia_key();
	$now = time();
	$jwt = ej_gia_b64( wp_json_encode( array( 'alg' => 'RS256', 'typ' => 'JWT' ) ) ) . '.' . ej_gia_b64( wp_json_encode( array(
		'iss' => $k['client_email'], 'scope' => 'https://www.googleapis.com/auth/webmasters',
		'aud' => 'https://oauth2.googleapis.com/token', 'iat' => $now, 'exp' => $now + 3600,
	) ) );
	if ( ! openssl_sign( $jwt, $sig, $k['private_key'], 'sha256WithRSAEncryption' ) ) { return new WP_Error( 'ej_gsc', 'Could not sign' ); }
	$r = wp_remote_post( 'https://oauth2.googleapis.com/token', array( 'timeout' => 20, 'body' => array(
		'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $jwt . '.' . ej_gia_b64( $sig ),
	) ) );
	$b = json_decode( wp_remote_retrieve_body( $r ), true );
	if ( empty( $b['access_token'] ) ) { return new WP_Error( 'ej_gsc', 'Token error: ' . wp_remote_retrieve_body( $r ) ); }
	set_transient( 'ej_gsc_token', $b['access_token'], 3000 );
	return $b['access_token'];
}

function ej_gsc_call( $method, $url, $body = null ) {
	$tok = ej_gsc_token();
	if ( is_wp_error( $tok ) ) { return array( 'code' => 0, 'body' => $tok->get_error_message() ); }
	$args = array( 'method' => $method, 'timeout' => 30, 'headers' => array( 'Authorization' => 'Bearer ' . $tok, 'Content-Type' => 'application/json' ) );
	if ( null !== $body ) { $args['body'] = wp_json_encode( $body ); }
	elseif ( 'PUT' === $method || 'POST' === $method ) { $args['body'] = ''; $args['headers']['Content-Length'] = '0'; }   // Google wants a length (411 otherwise)
	$r = wp_remote_request( $url, $args );
	if ( is_wp_error( $r ) ) { return array( 'code' => 0, 'body' => $r->get_error_message() ); }
	$raw = wp_remote_retrieve_body( $r );
	$j   = json_decode( $raw, true );
	return array( 'code' => (int) wp_remote_retrieve_response_code( $r ), 'body' => null === $j ? $raw : $j );
}

add_action( 'rest_api_init', function () {
	$can  = function () { return current_user_can( 'manage_options' ); };
	$site = function ( $req ) { return $req->get_param( 'site' ) ? $req->get_param( 'site' ) : 'https://employmentjunction.in/'; };
	register_rest_route( 'ej/v1', '/gsc/sites', array( 'methods' => 'GET', 'permission_callback' => $can, 'callback' => function () {
		return ej_gsc_call( 'GET', 'https://www.googleapis.com/webmasters/v3/sites' );
	} ) );
	register_rest_route( 'ej/v1', '/gsc/inspect', array( 'methods' => 'POST', 'permission_callback' => $can, 'callback' => function ( $req ) use ( $site ) {
		$out = array();
		foreach ( array_slice( (array) $req->get_param( 'urls' ), 0, 20 ) as $u ) {
			$out[ $u ] = ej_gsc_call( 'POST', 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
				array( 'inspectionUrl' => esc_url_raw( $u ), 'siteUrl' => $site( $req ), 'languageCode' => 'en-US' ) );
		}
		return $out;
	} ) );
	register_rest_route( 'ej/v1', '/gsc/sitemaps', array( 'methods' => 'GET', 'permission_callback' => $can, 'callback' => function ( $req ) use ( $site ) {
		return ej_gsc_call( 'GET', 'https://www.googleapis.com/webmasters/v3/sites/' . rawurlencode( $site( $req ) ) . '/sitemaps' );
	} ) );
	register_rest_route( 'ej/v1', '/gsc/sitemap-submit', array( 'methods' => 'POST', 'permission_callback' => $can, 'callback' => function ( $req ) use ( $site ) {
		$feed = esc_url_raw( $req->get_param( 'feed' ) );
		if ( 0 !== strpos( $feed, home_url( '/' ) ) ) { return new WP_Error( 'ej_gsc', 'Only this site\'s sitemaps' ); }
		return ej_gsc_call( 'PUT', 'https://www.googleapis.com/webmasters/v3/sites/' . rawurlencode( $site( $req ) ) . '/sitemaps/' . rawurlencode( $feed ) );
	} ) );
	// remove a stale/overlapping sitemap submission (indexing audit Dec 2026)
	register_rest_route( 'ej/v1', '/gsc/sitemap-delete', array( 'methods' => 'POST', 'permission_callback' => $can, 'callback' => function ( $req ) use ( $site ) {
		$feed = esc_url_raw( $req->get_param( 'feed' ) );
		if ( 0 !== strpos( $feed, home_url( '/' ) ) ) { return new WP_Error( 'ej_gsc', 'Only this site\'s sitemaps' ); }
		return ej_gsc_call( 'DELETE', 'https://www.googleapis.com/webmasters/v3/sites/' . rawurlencode( $site( $req ) ) . '/sitemaps/' . rawurlencode( $feed ) );
	} ) );
} );
