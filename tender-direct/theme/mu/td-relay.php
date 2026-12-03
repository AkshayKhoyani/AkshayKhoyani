<?php
/**
 * Plugin Name: TenderDirect fetch relay
 * Description: Lets the content engine read PUBLIC pages of GeM and CPPP (which block non-Indian servers)
 *              through this India-reachable server. Admin-only (Application Password), GET-only,
 *              strict host allowlist, redirects re-checked, size and rate limited. Nothing is stored.
 *
 * GET /wp-json/tdrelay/v1/fetch?url=<https url>  ->  { status, content_type, final_url, body_b64 }
 * GET /wp-json/tdrelay/v1/gem-bids?page=1&search=&sort=Bid-Start-Date-Latest[&status=awarded]  ->  GeM public bids JSON
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const TD_RELAY_HOSTS     = array( 'bidplus.gem.gov.in', 'gem.gov.in', 'eprocure.gov.in' );
const TD_RELAY_MAX_BYTES = 15728640; // 15 MB
const TD_RELAY_PER_HOUR  = 1000;

/** True only for https URLs on an allowlisted host, default port, no credentials. */
function td_relay_allowed( $url ) {
	$p = parse_url( (string) $url );
	if ( ! $p || ( $p['scheme'] ?? '' ) !== 'https' || empty( $p['host'] ) ) {
		return false;
	}
	if ( isset( $p['user'] ) || isset( $p['pass'] ) || isset( $p['port'] ) ) {
		return false;
	}
	return in_array( strtolower( $p['host'] ), TD_RELAY_HOSTS, true );
}

function td_relay_fetch( $url ) {
	for ( $hop = 0; $hop < 5; $hop++ ) {
		if ( ! td_relay_allowed( $url ) ) {
			return new WP_Error( 'td_relay_host', 'URL not allowed: ' . $url, array( 'status' => 400 ) );
		}
		$c = curl_init( $url );
		curl_setopt_array( $c, array(
			CURLOPT_RETURNTRANSFER => true,
			CURLOPT_FOLLOWLOCATION => false,
			CURLOPT_TIMEOUT        => 45,
			CURLOPT_PROTOCOLS      => CURLPROTO_HTTPS,
			CURLOPT_USERAGENT      => 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130 TenderDirect',
			CURLOPT_HTTPHEADER     => array( 'Accept: text/html,application/pdf,application/json,*/*' ),
			CURLOPT_BUFFERSIZE     => 65536,
			CURLOPT_NOPROGRESS     => false,
			CURLOPT_PROGRESSFUNCTION => function ( $ch, $dl_total, $dl_now ) {
				return $dl_now > TD_RELAY_MAX_BYTES ? 1 : 0; // abort oversized downloads
			},
		) );
		$body  = curl_exec( $c );
		$code  = (int) curl_getinfo( $c, CURLINFO_HTTP_CODE );
		$ctype = (string) curl_getinfo( $c, CURLINFO_CONTENT_TYPE );
		$next  = (string) curl_getinfo( $c, CURLINFO_REDIRECT_URL );
		$err   = curl_error( $c );
		curl_close( $c );
		if ( false === $body ) {
			return new WP_Error( 'td_relay_fetch', 'Fetch failed: ' . $err, array( 'status' => 502 ) );
		}
		if ( $code >= 300 && $code < 400 && $next ) {
			$url = $next; // re-checked against the allowlist at the top of the loop
			continue;
		}
		return array( 'status' => $code, 'content_type' => $ctype, 'final_url' => $url, 'body_b64' => base64_encode( $body ) );
	}
	return new WP_Error( 'td_relay_redirects', 'Too many redirects', array( 'status' => 502 ) );
}

/** CSRF token GeM embeds in its public all-bids page ('' when absent). */
function td_relay_gem_csrf( $html ) {
	return preg_match( "/'csrf_bd_gem_nk'\s*:\s*'([a-f0-9]{16,64})'/", (string) $html, $m ) ? $m[1] : '';
}

/**
 * Payload for GeM's public all-bids-data listing. $status: 'ongoing' (default) or 'awarded'
 * (Bid/RA Status list filtered to awarded bids). Sort comes from a fixed list.
 */
function td_relay_gem_payload( $page, $search, $sort, $status = 'ongoing' ) {
	$sorts  = array( 'Bid-Start-Date-Latest', 'Bid-Start-Date-Oldest', 'Bid-End-Date-Latest', 'Bid-End-Date-Oldest' );
	$filter = array(
		'bidStatusType' => 'ongoing_bids', 'byType' => 'all', 'highBidValue' => '',
		'byEndDate'     => array( 'from' => '', 'to' => '' ),
		'sort'          => in_array( $sort, $sorts, true ) ? $sort : 'Bid-End-Date-Oldest',
	);
	if ( 'awarded' === $status ) {
		$filter['bidStatusType'] = 'bidrastatus';
		$filter['byStatus']      = 'bid_awarded';
	}
	return json_encode( array(
		'page'   => max( 1, min( 500, (int) $page ) ),
		'param'  => array( 'searchBid' => substr( preg_replace( '/[^\w \-\/.&]/u', '', (string) $search ), 0, 100 ), 'searchType' => 'fullText' ),
		'filter' => $filter,
	) );
}

function td_relay_gem_bids( $req ) {
	return td_relay_gem_list( $req->get_param( 'page' ), $req->get_param( 'search' ), $req->get_param( 'sort' ), (string) $req->get_param( 'status' ) );
}

/** GeM public bids listing (also used server-side by the results importer). */
function td_relay_gem_list( $page_no, $search = '', $sort = '', $status = 'ongoing' ) {
	$jar = tempnam( sys_get_temp_dir(), 'tdgem' );
	$ua  = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130 TenderDirect';
	$c   = curl_init( 'https://bidplus.gem.gov.in/all-bids' );
	curl_setopt_array( $c, array( CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 45, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
		CURLOPT_COOKIEJAR => $jar, CURLOPT_COOKIEFILE => $jar, CURLOPT_USERAGENT => $ua ) );
	$page  = curl_exec( $c );
	curl_close( $c );
	$token = td_relay_gem_csrf( $page );
	if ( ! $token ) {
		@unlink( $jar );
		return new WP_Error( 'td_relay_gem', 'GeM page token not found', array( 'status' => 502 ) );
	}
	$payload = td_relay_gem_payload( $page_no, $search, $sort, $status );
	$c = curl_init( 'https://bidplus.gem.gov.in/all-bids-data' );
	curl_setopt_array( $c, array( CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 45, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
		CURLOPT_COOKIEJAR => $jar, CURLOPT_COOKIEFILE => $jar, CURLOPT_USERAGENT => $ua, CURLOPT_POST => true,
		CURLOPT_POSTFIELDS => http_build_query( array( 'payload' => $payload, 'csrf_bd_gem_nk' => $token ) ),
		CURLOPT_HTTPHEADER => array( 'X-Requested-With: XMLHttpRequest', 'Referer: https://bidplus.gem.gov.in/all-bids' ),
		CURLOPT_NOPROGRESS => false,
		CURLOPT_PROGRESSFUNCTION => function ( $ch, $dl_total, $dl_now ) {
			return $dl_now > TD_RELAY_MAX_BYTES ? 1 : 0; // abort oversized responses
		} ) );
	$body = curl_exec( $c );
	$code = (int) curl_getinfo( $c, CURLINFO_HTTP_CODE );
	curl_close( $c );
	@unlink( $jar );
	$data = json_decode( (string) $body, true );
	if ( 200 !== $code || ! is_array( $data ) ) {
		return new WP_Error( 'td_relay_gem', 'GeM listing failed (HTTP ' . $code . ')', array( 'status' => 502 ) );
	}
	return $data;
}

/** Atomic hourly counter (single SQL increment, safe for parallel runs). */
function td_relay_rate_ok( $limit = TD_RELAY_PER_HOUR ) {
	global $wpdb;
	$key = 'td_relay_' . gmdate( 'YmdH' );
	add_option( $key, 0, '', 'no' ); // no-op when it already exists
	delete_option( 'td_relay_' . gmdate( 'YmdH', time() - 2 * HOUR_IN_SECONDS ) ); // tidy an old counter
	$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->options} SET option_value = option_value + 1 WHERE option_name = %s", $key ) );
	$used = (int) $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", $key ) );
	return $used <= $limit;
}

function td_relay_handle( $req ) {
	if ( ! td_relay_rate_ok() ) {
		return new WP_Error( 'td_relay_rate', 'Hourly relay limit reached', array( 'status' => 429 ) );
	}
	return td_relay_fetch( (string) $req->get_param( 'url' ) );
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'tdrelay/v1', '/fetch', array(
		'methods'             => 'GET',
		'callback'            => 'td_relay_handle',
		'permission_callback' => function () {
			return current_user_can( 'manage_options' );
		},
		'args'                => array( 'url' => array( 'required' => true, 'type' => 'string' ) ),
	) );
	register_rest_route( 'tdrelay/v1', '/gem-bids', array(
		'methods'             => 'GET',
		'callback'            => function ( $req ) {
			if ( ! td_relay_rate_ok() ) {
				return new WP_Error( 'td_relay_rate', 'Hourly relay limit reached', array( 'status' => 429 ) );
			}
			return td_relay_gem_bids( $req );
		},
		'permission_callback' => function () {
			return current_user_can( 'manage_options' );
		},
	) );
} );
