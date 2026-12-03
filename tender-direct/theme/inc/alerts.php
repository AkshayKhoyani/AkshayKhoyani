<?php
/**
 * Free tender alerts: email (double opt-in, hourly or daily digest, closing-soon section, one-click unsubscribe)
 * and browser push notifications (VAPID, no payload). Subscribers live in two small custom tables.
 *
 * Page: /tender-alerts/ with [td_alerts]. REST: tdalerts/v1/{subscribe,update,unsub,push,push-latest,push-off}.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

require_once __DIR__ . '/alerts-core.php';

const TD_ALERT_DB_VER     = 1;
const TD_ALERT_FROM       = 'alerts@tenderdirect.in';
const TD_ALERT_MAX_MAILS  = 300; // per cron run (shared-hosting mail limits)
const TD_ALERT_MAX_ITEMS  = 15;  // tenders per email

function td_alert_tables() {
	global $wpdb;
	return array( 'subs' => $wpdb->prefix . 'td_alerts', 'push' => $wpdb->prefix . 'td_push' );
}

/** Create / upgrade tables (once per DB version). */
function td_alert_install() {
	if ( (int) get_option( 'td_alert_db' ) >= TD_ALERT_DB_VER ) {
		return;
	}
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$t  = td_alert_tables();
	$cs = $wpdb->get_charset_collate();
	dbDelta( "CREATE TABLE {$t['subs']} (
		id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
		email varchar(190) NOT NULL,
		token char(32) NOT NULL,
		confirm_key char(32) NOT NULL DEFAULT '',
		status varchar(10) NOT NULL DEFAULT 'pending',
		filters text NOT NULL,
		pending text NULL,
		created datetime NOT NULL,
		confirmed datetime NULL,
		last_sent datetime NULL,
		last_ts bigint(20) NOT NULL DEFAULT 0,
		sent_count int(11) NOT NULL DEFAULT 0,
		PRIMARY KEY  (id),
		UNIQUE KEY email (email),
		UNIQUE KEY token (token),
		KEY status (status)
	) $cs;" );
	dbDelta( "CREATE TABLE {$t['push']} (
		id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
		ep_hash char(32) NOT NULL,
		endpoint text NOT NULL,
		filters text NOT NULL,
		created datetime NOT NULL,
		last_ts bigint(20) NOT NULL DEFAULT 0,
		message text NULL,
		fails int(11) NOT NULL DEFAULT 0,
		PRIMARY KEY  (id),
		UNIQUE KEY ep_hash (ep_hash)
	) $cs;" );
	update_option( 'td_alert_db', TD_ALERT_DB_VER );
}
add_action( 'init', 'td_alert_install' );

function td_alert_page_url( $args = array() ) {
	return add_query_arg( $args, home_url( '/tender-alerts/' ) );
}

/** Simple per-IP limit without storing the IP (hashed with the site salt, kept 1 hour). */
function td_alert_rate_ok( $bucket, $limit ) {
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	$key = 'td_rl_' . $bucket . '_' . substr( hash_hmac( 'sha256', $ip, wp_salt( 'nonce' ) ), 0, 16 );
	$n   = (int) get_transient( $key );
	if ( $n >= $limit ) {
		return false;
	}
	set_transient( $key, $n + 1, HOUR_IN_SECONDS );
	return true;
}

/* ---------------------------------- Mail ---------------------------------- */

/** SMTP from a secrets file outside the web root: ~/td-secrets/smtp.php returning [host, port, user, pass]. */
add_action( 'phpmailer_init', function ( $m ) {
	$f = dirname( ABSPATH ) . '/td-secrets/smtp.php';
	if ( ! is_readable( $f ) ) {
		return;
	}
	$c = include $f;
	if ( ! is_array( $c ) || empty( $c['host'] ) ) {
		return;
	}
	$m->isSMTP();
	$m->Host       = $c['host'];
	$m->Port       = (int) ( $c['port'] ?? 465 );
	$m->SMTPAuth   = true;
	$m->Username   = $c['user'];
	$m->Password   = $c['pass'];
	$m->SMTPSecure = 465 === (int) ( $c['port'] ?? 465 ) ? 'ssl' : 'tls';
} );

function td_alert_mail( $to, $subject, $html, $unsub_url = '' ) {
	$headers = array( 'Content-Type: text/html; charset=UTF-8', 'From: Tender Direct Alerts <' . TD_ALERT_FROM . '>' );
	if ( $unsub_url ) {
		$headers[] = 'List-Unsubscribe: <' . $unsub_url . '>';
		$headers[] = 'List-Unsubscribe-Post: List-Unsubscribe=One-Click';
	}
	return wp_mail( $to, $subject, $html, $headers );
}

function td_alert_unsub_url( $token ) {
	return rest_url( 'tdalerts/v1/unsub' ) . '?t=' . rawurlencode( $token );
}

/* ------------------------------- Subscribers ------------------------------ */

function td_alert_row_by( $col, $val ) {
	global $wpdb;
	$t = td_alert_tables();
	if ( ! in_array( $col, array( 'email', 'token', 'confirm_key' ), true ) || '' === (string) $val ) {
		return null;
	}
	return $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$t['subs']} WHERE {$col} = %s", $val ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL
}

function td_alert_send_confirm( $row, $filters ) {
	$url  = td_alert_page_url( array( 'confirm' => $row['confirm_key'] ) );
	$html = td_alert_email_html( 'Confirm your free tender alerts', array( array( 'title' => 'Yes, send me these tender alerts →', 'url' => $url,
		'meta' => td_alert_describe( $filters ) ) ), array(), td_alert_page_url( array( 't' => $row['token'] ) ), td_alert_unsub_url( $row['token'] ) );
	return td_alert_mail( $row['email'], 'Confirm your Tender Direct alerts', $html );
}

/** POST subscribe: email + filters. Always answers the same way (no account probing). */
function td_alert_rest_subscribe( WP_REST_Request $req ) {
	if ( '' !== (string) $req->get_param( 'website' ) ) { // honeypot
		return array( 'ok' => true );
	}
	if ( ! td_alert_rate_ok( 'sub', 5 ) ) {
		return new WP_Error( 'td_rate', 'Too many requests. Please try again in an hour.', array( 'status' => 429 ) );
	}
	$email = sanitize_email( (string) $req->get_param( 'email' ) );
	if ( ! is_email( $email ) || ! $req->get_param( 'consent' ) ) {
		return new WP_Error( 'td_bad', 'Please enter a valid email and tick the consent box.', array( 'status' => 400 ) );
	}
	$filters = td_alert_norm( $req->get_params() );
	global $wpdb;
	$t   = td_alert_tables();
	$row = td_alert_row_by( 'email', strtolower( $email ) );
	$key = wp_generate_password( 32, false );
	if ( $row ) {
		if ( 'unsub' === $row['status'] ) {
			$row['status'] = 'pending';
		}
		$wpdb->update( $t['subs'], array( 'confirm_key' => $key, 'pending' => wp_json_encode( $filters ), 'status' => $row['status'] ), array( 'id' => $row['id'] ) );
	} else {
		$row = array( 'email' => strtolower( $email ), 'token' => wp_generate_password( 32, false ), 'confirm_key' => $key, 'status' => 'pending',
			'filters' => wp_json_encode( $filters ), 'pending' => wp_json_encode( $filters ), 'created' => current_time( 'mysql', true ) );
		$wpdb->insert( $t['subs'], $row );
	}
	$row['confirm_key'] = $key;
	td_alert_send_confirm( $row, $filters );
	return array( 'ok' => true, 'message' => 'Almost done! Check your inbox and click the confirmation link.' );
}

/** Confirm link (from email) -> activate and apply the pending filters. Returns the row or null. */
function td_alert_confirm( $key ) {
	$row = td_alert_row_by( 'confirm_key', $key );
	if ( ! $row ) {
		return null;
	}
	global $wpdb;
	$t = td_alert_tables();
	$wpdb->update( $t['subs'], array(
		'status'      => 'active',
		'filters'     => $row['pending'] ?: $row['filters'],
		'pending'     => null,
		'confirm_key' => '',
		'confirmed'   => current_time( 'mysql', true ),
		'last_ts'     => $row['last_ts'] ?: time(),
	), array( 'id' => $row['id'] ) );
	return td_alert_row_by( 'token', $row['token'] );
}

/** POST update with the manage token (no confirmation needed: the token proves ownership). */
function td_alert_rest_update( WP_REST_Request $req ) {
	$row = td_alert_row_by( 'token', (string) $req->get_param( 't' ) );
	if ( ! $row ) {
		return new WP_Error( 'td_bad', 'This link is not valid any more.', array( 'status' => 404 ) );
	}
	global $wpdb;
	$t = td_alert_tables();
	$wpdb->update( $t['subs'], array( 'filters' => wp_json_encode( td_alert_norm( $req->get_params() ) ), 'status' => 'active' ), array( 'id' => $row['id'] ) );
	return array( 'ok' => true, 'message' => 'Saved. Your alerts are updated.' );
}

/**
 * Unsubscribe. POST (mail client one-click per RFC 8058, or the page button) unsubscribes at once; a GET (the
 * link in the email) only opens the confirm button, because mail scanners pre-open links.
 */
function td_alert_rest_unsub( WP_REST_Request $req ) {
	$token = (string) $req->get_param( 't' );
	if ( 'GET' === $req->get_method() ) {
		wp_safe_redirect( td_alert_page_url( array( 'unsub' => $token ) ) );
		exit;
	}
	$row = td_alert_row_by( 'token', $token );
	if ( $row ) {
		global $wpdb;
		$t = td_alert_tables();
		$wpdb->update( $t['subs'], array( 'status' => 'unsub' ), array( 'id' => $row['id'] ) );
	}
	return array( 'ok' => true, 'message' => 'You are unsubscribed and will get no more alert emails.' );
}

/* ---------------------------------- Push ---------------------------------- */

function td_push_keys() {
	$k = get_option( 'td_push_vapid' );
	if ( ! is_array( $k ) || empty( $k['private'] ) ) {
		$k = td_push_keygen();
		add_option( 'td_push_vapid', $k, '', 'no' );
		$k = get_option( 'td_push_vapid' );
	}
	return $k;
}

function td_alert_rest_push( WP_REST_Request $req ) {
	if ( ! td_alert_rate_ok( 'push', 10 ) ) {
		return new WP_Error( 'td_rate', 'Too many requests.', array( 'status' => 429 ) );
	}
	$sub = $req->get_param( 'subscription' );
	$ep  = is_array( $sub ) ? (string) ( $sub['endpoint'] ?? '' ) : '';
	if ( ! td_push_endpoint_ok( $ep ) || strlen( $ep ) > 1000 ) {
		return new WP_Error( 'td_bad', 'This browser push service is not supported.', array( 'status' => 400 ) );
	}
	global $wpdb;
	$t = td_alert_tables();
	$wpdb->query( $wpdb->prepare( "INSERT INTO {$t['push']} (ep_hash, endpoint, filters, created, last_ts) VALUES (%s, %s, %s, %s, %d)
		ON DUPLICATE KEY UPDATE filters = VALUES(filters), fails = 0", md5( $ep ), $ep, wp_json_encode( td_alert_norm( $req->get_params() ) ), current_time( 'mysql', true ), time() ) ); // phpcs:ignore WordPress.DB.PreparedSQL
	return array( 'ok' => true, 'message' => 'Browser notifications are on. We will notify you about new matching tenders.' );
}

function td_alert_rest_push_off( WP_REST_Request $req ) {
	global $wpdb;
	$t = td_alert_tables();
	$wpdb->delete( $t['push'], array( 'ep_hash' => md5( (string) $req->get_param( 'endpoint' ) ) ) );
	return array( 'ok' => true );
}

/** Service worker asks what to show after an (empty) push. */
function td_alert_rest_push_latest( WP_REST_Request $req ) {
	global $wpdb;
	$t   = td_alert_tables();
	$msg = $wpdb->get_var( $wpdb->prepare( "SELECT message FROM {$t['push']} WHERE ep_hash = %s", md5( (string) $req->get_param( 'endpoint' ) ) ) ); // phpcs:ignore WordPress.DB.PreparedSQL
	$m   = $msg ? json_decode( $msg, true ) : null;
	return $m ?: array( 'title' => 'New tenders on Tender Direct', 'body' => 'Tap to see the latest tenders.', 'url' => home_url( '/new-tenders-today/' ) );
}

/** Send one empty VAPID push. Returns the HTTP status (0 on network error). */
function td_push_send( $endpoint ) {
	$k   = td_push_keys();
	$jwt = td_push_jwt( td_push_aud( $endpoint ), 'mailto:' . TD_ALERT_FROM, $k['private'], time() + 12 * HOUR_IN_SECONDS );
	$r   = wp_remote_post( $endpoint, array(
		'timeout' => 15,
		'headers' => array( 'TTL' => '86400', 'Urgency' => 'normal', 'Content-Length' => '0', 'Authorization' => 'vapid t=' . $jwt . ', k=' . $k['public'] ),
		'body'    => '',
	) );
	return is_wp_error( $r ) ? 0 : (int) wp_remote_retrieve_response_code( $r );
}

/* ------------------------------ Digest sending ----------------------------- */

/** Tenders for matching: published after $since (unix) or closing between today and +3 days. */
function td_alert_tenders( $since, $closing = false ) {
	$args = array( 'post_type' => 'tender', 'post_status' => 'publish', 'posts_per_page' => 400, 'no_found_rows' => true, 'orderby' => 'date', 'order' => 'DESC' );
	if ( $closing ) {
		$args['meta_query'] = array( array( 'key' => '_td_submission_deadline', 'value' => array( td_today_ist(), wp_date( 'Y-m-d', time() + 3 * DAY_IN_SECONDS ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' ) );
	} else {
		$args['date_query'] = array( array( 'after' => gmdate( 'Y-m-d H:i:s', $since ), 'column' => 'post_date_gmt' ) );
	}
	$out = array();
	foreach ( get_posts( $args ) as $p ) {
		$dl    = get_post_meta( $p->ID, '_td_submission_deadline', true );
		$state = get_post_meta( $p->ID, '_td_location_state', true );
		$val   = get_post_meta( $p->ID, '_td_estimated_value', true );
		$out[] = array(
			'ts'       => (int) get_post_time( 'U', true, $p ),
			'title'    => wp_strip_all_tags( get_the_title( $p ) ),
			'url'      => get_permalink( $p ),
			'org_name' => get_post_meta( $p->ID, '_td_org_name', true ),
			'state'    => $state,
			'category' => td_get_category( $p->ID ),
			'org_type' => td_get_org_type( $p->ID ),
			'text'     => wp_strip_all_tags( get_the_excerpt( $p ) ),
			'meta'     => implode( ' · ', array_filter( array( $state, $val ? 'Value ' . wp_strip_all_tags( td_format_inr( $val ) ) : '', $dl ? 'Last date ' . date_i18n( 'j M Y', strtotime( $dl ) ) : '' ) ) ),
		);
	}
	return $out;
}

function td_alert_pick( $filters, $tenders, $after_ts = 0 ) {
	$out = array();
	foreach ( $tenders as $t ) {
		if ( $t['ts'] > $after_ts && td_alert_match( $filters, $t ) ) {
			$out[] = $t;
		}
		if ( count( $out ) >= TD_ALERT_MAX_ITEMS ) {
			break;
		}
	}
	return $out;
}

/** $mode 'instant' (hourly) or 'daily'. Emails then push. */
function td_alert_run( $mode ) {
	if ( get_transient( 'td_alert_lock_' . $mode ) ) {
		return;
	}
	set_transient( 'td_alert_lock_' . $mode, 1, 15 * MINUTE_IN_SECONDS );
	global $wpdb;
	$t       = td_alert_tables();
	$fresh   = td_alert_tenders( time() - ( 'daily' === $mode ? 26 : 3 ) * HOUR_IN_SECONDS );
	$closing = 'daily' === $mode ? td_alert_tenders( 0, true ) : array();
	$sent    = 0;
	$subs    = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$t['subs']} WHERE status = 'active' AND filters LIKE %s ORDER BY last_sent ASC LIMIT 2000", '%"freq":"' . $mode . '"%' ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL
	foreach ( $subs as $s ) {
		if ( $sent >= TD_ALERT_MAX_MAILS ) {
			break;
		}
		if ( 'daily' === $mode && $s['last_sent'] && strtotime( $s['last_sent'] . ' UTC' ) > time() - 20 * HOUR_IN_SECONDS ) {
			continue;
		}
		$f     = td_alert_norm( json_decode( $s['filters'], true ) );
		$items = td_alert_pick( $f, $fresh, (int) $s['last_ts'] );
		$close = $closing ? array_slice( array_values( array_filter( $closing, function ( $x ) use ( $f ) {
			return td_alert_match( $f, $x );
		} ) ), 0, 8 ) : array();
		if ( ! $items && ! $close ) {
			continue;
		}
		$heading = $items ? sprintf( '%d new tender%s for you', count( $items ), count( $items ) > 1 ? 's' : '' ) : 'Tenders closing soon';
		$html    = td_alert_email_html( $heading, $items, $close, td_alert_page_url( array( 't' => $s['token'] ) ), td_alert_unsub_url( $s['token'] ) );
		$subject = $items ? $heading . ': ' . mb_substr( $items[0]['title'], 0, 60 ) : '⏰ ' . count( $close ) . ' matching tenders close in 3 days';
		if ( td_alert_mail( $s['email'], $subject, $html, td_alert_unsub_url( $s['token'] ) ) ) {
			$sent++;
			$wpdb->update( $t['subs'], array( 'last_sent' => current_time( 'mysql', true ), 'last_ts' => $items ? max( wp_list_pluck( $items, 'ts' ) ) : $s['last_ts'],
				'sent_count' => (int) $s['sent_count'] + 1 ), array( 'id' => $s['id'] ) );
		}
	}
	if ( 'instant' === $mode ) { // push follows the hourly rhythm
		$pushes = $wpdb->get_results( "SELECT * FROM {$t['push']} WHERE fails < 5 LIMIT 3000", ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL
		foreach ( $pushes as $p ) {
			$items = td_alert_pick( td_alert_norm( json_decode( $p['filters'], true ) ), $fresh, (int) $p['last_ts'] );
			if ( ! $items ) {
				continue;
			}
			$msg = count( $items ) > 1
				? array( 'title' => count( $items ) . ' new matching tenders', 'body' => $items[0]['title'], 'url' => $items[0]['url'] )
				: array( 'title' => 'New tender: ' . mb_substr( $items[0]['title'], 0, 70 ), 'body' => $items[0]['meta'], 'url' => $items[0]['url'] );
			$wpdb->update( $t['push'], array( 'message' => wp_json_encode( $msg ), 'last_ts' => max( wp_list_pluck( $items, 'ts' ) ) ), array( 'id' => $p['id'] ) );
			$code = td_push_send( $p['endpoint'] );
			if ( 404 === $code || 410 === $code ) {
				$wpdb->delete( $t['push'], array( 'id' => $p['id'] ) );
			} elseif ( $code < 200 || $code >= 300 ) {
				$wpdb->update( $t['push'], array( 'fails' => (int) $p['fails'] + 1 ), array( 'id' => $p['id'] ) );
			}
		}
	}
	update_option( 'td_alert_last_' . $mode, array( 'time' => time(), 'emails' => $sent ), false );
	delete_transient( 'td_alert_lock_' . $mode );
}
add_action( 'td_alerts_hourly', function () { td_alert_run( 'instant' ); } );
add_action( 'td_alerts_daily', function () { td_alert_run( 'daily' ); } );

add_action( 'init', function () {
	if ( ! wp_next_scheduled( 'td_alerts_hourly' ) ) {
		wp_schedule_event( time() + 300, 'hourly', 'td_alerts_hourly' );
	}
	if ( ! wp_next_scheduled( 'td_alerts_daily' ) ) { // 08:00 IST = 02:30 UTC
		$next = strtotime( gmdate( 'Y-m-d' ) . ' 02:30:00 UTC' );
		wp_schedule_event( $next > time() ? $next : $next + DAY_IN_SECONDS, 'daily', 'td_alerts_daily' );
	}
} );

/* ---------------------------------- REST ---------------------------------- */

add_action( 'rest_api_init', function () {
	$pub = '__return_true'; // public endpoints: protected by tokens, honeypot and rate limits
	register_rest_route( 'tdalerts/v1', '/subscribe', array( 'methods' => 'POST', 'callback' => 'td_alert_rest_subscribe', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/update', array( 'methods' => 'POST', 'callback' => 'td_alert_rest_update', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/unsub', array( 'methods' => array( 'GET', 'POST' ), 'callback' => 'td_alert_rest_unsub', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/push', array( 'methods' => 'POST', 'callback' => 'td_alert_rest_push', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/push-off', array( 'methods' => 'POST', 'callback' => 'td_alert_rest_push_off', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/push-latest', array( 'methods' => 'POST', 'callback' => 'td_alert_rest_push_latest', 'permission_callback' => $pub ) );
	register_rest_route( 'tdalerts/v1', '/stats', array( 'methods' => 'GET', 'permission_callback' => function () {
		return current_user_can( 'manage_options' );
	}, 'callback' => function () {
		global $wpdb;
		$t = td_alert_tables();
		return array(
			'subs'   => $wpdb->get_results( "SELECT status, COUNT(*) n FROM {$t['subs']} GROUP BY status", ARRAY_A ), // phpcs:ignore WordPress.DB.PreparedSQL
			'push'   => (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$t['push']}" ), // phpcs:ignore WordPress.DB.PreparedSQL
			'hourly' => get_option( 'td_alert_last_instant' ),
			'daily'  => get_option( 'td_alert_last_daily' ),
			'results'=> get_option( 'td_res_last_run' ),
		);
	} ) );
} );

/* ----------------------------- Service worker ----------------------------- */

/** /td-sw.js served from the site root so it can control every page. */
add_action( 'parse_request', function () {
	$path = isset( $_SERVER['REQUEST_URI'] ) ? strtok( wp_unslash( $_SERVER['REQUEST_URI'] ), '?' ) : ''; // phpcs:ignore
	if ( '/td-sw.js' !== $path ) {
		return;
	}
	header( 'Content-Type: application/javascript; charset=utf-8' );
	header( 'Cache-Control: no-cache' );
	header( 'Service-Worker-Allowed: /' );
	$api = esc_url_raw( rest_url( 'tdalerts/v1/push-latest' ) );
	echo "self.addEventListener('push',function(e){e.waitUntil(self.registration.pushManager.getSubscription().then(function(s){"
		. "return fetch(" . wp_json_encode( $api ) . ",{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:s?s.endpoint:''})});"
		. "}).then(function(r){return r.json();}).catch(function(){return {title:'New tenders on Tender Direct',body:'Tap to see the latest tenders.',url:'/new-tenders-today/'};})"
		. ".then(function(m){return self.registration.showNotification(m.title,{body:m.body,icon:'/favicon.ico',badge:'/favicon.ico',data:{url:m.url},tag:'td-alert'});}));});"
		. "self.addEventListener('notificationclick',function(e){e.notification.close();var u=(e.notification.data&&e.notification.data.url)||'/';"
		. "if(u.indexOf(self.location.origin)!==0&&u.charAt(0)!=='/'){u='/';}e.waitUntil(clients.openWindow(u));});";
	exit;
} );

/* ------------------------------- Shortcode -------------------------------- */

/** [td_alerts]: sign-up / manage form, browser-notification switch and status messages. */
function td_alert_shortcode() {
	$note  = '';
	$token = isset( $_GET['t'] ) ? sanitize_text_field( wp_unslash( $_GET['t'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
	$row   = null;
	if ( ! empty( $_GET['confirm'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		$row  = td_alert_confirm( sanitize_text_field( wp_unslash( $_GET['confirm'] ) ) ); // phpcs:ignore WordPress.Security.NonceVerification
		$note = $row ? '✅ Your alerts are active. You can change them below any time.' : 'This confirmation link was already used or is not valid.';
		if ( $row ) {
			$token = $row['token'];
		}
	} elseif ( ! empty( $_GET['unsub'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		$ut = sanitize_text_field( wp_unslash( $_GET['unsub'] ) ); // phpcs:ignore WordPress.Security.NonceVerification
		wp_enqueue_script( 'td-alerts', TD_URI . '/assets/js/alerts.js', array(), TD_VERSION, true );
		wp_localize_script( 'td-alerts', 'TDA', array( 'api' => esc_url_raw( rest_url( 'tdalerts/v1/' ) ), 'vapid' => '', 'token' => '' ) );
		return '<div class="ta"><div class="ta-note">' . esc_html__( 'Stop all tender alert emails to this address?', 'tenderdirect' ) . '</div>'
			. '<button type="button" class="tp-btn tp-btn-main ta-unsub-btn" data-t="' . esc_attr( $ut ) . '">' . esc_html__( 'Yes, unsubscribe me', 'tenderdirect' ) . '</button>'
			. '<p class="ta-msg" role="status" aria-live="polite"></p></div>';
	}
	if ( $token && ! $row ) {
		$row = td_alert_row_by( 'token', $token );
	}
	$f = td_alert_norm( $row ? json_decode( $row['filters'], true ) : array() );
	if ( ! $row ) {
		$f['freq'] = 'daily';
	}
	wp_enqueue_script( 'td-alerts', TD_URI . '/assets/js/alerts.js', array(), TD_VERSION, true );
	wp_localize_script( 'td-alerts', 'TDA', array(
		'api'    => esc_url_raw( rest_url( 'tdalerts/v1/' ) ),
		'vapid'  => td_push_keys()['public'],
		'token'  => $row ? $row['token'] : '',
	) );
	ob_start();
	?>
	<div class="ta">
		<?php if ( $note ) : ?><div class="ta-note"><?php echo esc_html( $note ); ?></div><?php endif; ?>
		<form class="ta-form" data-mode="<?php echo $row ? 'update' : 'subscribe'; ?>" novalidate>
			<?php if ( ! $row ) : ?>
			<label class="ta-f ta-email"><span><?php esc_html_e( 'Your email', 'tenderdirect' ); ?></span>
				<input type="email" name="email" required autocomplete="email" placeholder="name@company.com"></label>
			<?php else : ?>
			<p class="ta-who">📧 <?php echo esc_html( $row['email'] ); ?> · <?php echo esc_html( 'active' === $row['status'] ? __( 'Active', 'tenderdirect' ) : ucfirst( $row['status'] ) ); ?></p>
			<?php endif; ?>
			<label class="ta-f"><span><?php esc_html_e( 'Keywords (comma separated)', 'tenderdirect' ); ?></span>
				<input type="text" name="keywords" value="<?php echo esc_attr( implode( ', ', $f['keywords'] ) ); ?>" placeholder="<?php esc_attr_e( 'e.g. road, CCTV, housekeeping, transformer', 'tenderdirect' ); ?>"></label>
			<div class="ta-grid">
				<label class="ta-f"><span><?php esc_html_e( 'States (leave empty for all India)', 'tenderdirect' ); ?></span>
					<select name="states" multiple size="6"><?php foreach ( td_states() as $s ) : if ( 'All India' === $s ) { continue; } ?><option <?php selected( in_array( $s, $f['states'], true ) ); ?>><?php echo esc_html( $s ); ?></option><?php endforeach; ?></select></label>
				<label class="ta-f"><span><?php esc_html_e( 'Categories', 'tenderdirect' ); ?></span>
					<select name="cats" multiple size="6"><?php foreach ( td_categories() as $c ) : ?><option <?php selected( in_array( $c, $f['cats'], true ) ); ?>><?php echo esc_html( $c ); ?></option><?php endforeach; ?></select></label>
				<label class="ta-f"><span><?php esc_html_e( 'Organisation types', 'tenderdirect' ); ?></span>
					<select name="orgs" multiple size="6"><?php foreach ( td_org_types() as $o => $cfg ) : ?><option value="<?php echo esc_attr( $o ); ?>" <?php selected( in_array( $o, $f['orgs'], true ) ); ?>><?php echo esc_html( $cfg['label'] ); ?></option><?php endforeach; ?></select></label>
			</div>
			<p class="ta-hint"><?php esc_html_e( 'Tip: hold Ctrl (or long-press on phones) to pick more than one.', 'tenderdirect' ); ?></p>
			<fieldset class="ta-freq"><legend><?php esc_html_e( 'How often?', 'tenderdirect' ); ?></legend>
				<label><input type="radio" name="freq" value="daily" <?php checked( 'daily', $f['freq'] ); ?>> <?php esc_html_e( 'Daily digest at 8 AM (with closing-soon reminders)', 'tenderdirect' ); ?></label>
				<label><input type="radio" name="freq" value="instant" <?php checked( 'instant', $f['freq'] ); ?>> <?php esc_html_e( 'Every hour when there is something new', 'tenderdirect' ); ?></label>
			</fieldset>
			<input type="text" name="website" class="ta-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
			<?php if ( ! $row ) : ?>
			<label class="ta-consent"><input type="checkbox" name="consent" value="1" required> <?php esc_html_e( 'I agree to receive tender alert emails from Tender Direct. I can unsubscribe with one click at any time.', 'tenderdirect' ); ?></label>
			<?php endif; ?>
			<div class="ta-actions">
				<button type="submit" class="tp-btn tp-btn-main"><?php echo $row ? esc_html__( 'Save my alerts', 'tenderdirect' ) : '📧 ' . esc_html__( 'Get free email alerts', 'tenderdirect' ); ?></button>
				<button type="button" class="tp-btn tp-btn-alt ta-push" hidden>🔔 <?php esc_html_e( 'Turn on browser notifications', 'tenderdirect' ); ?></button>
				<?php if ( $row && 'unsub' !== $row['status'] ) : ?><a class="ta-unsub" href="<?php echo esc_url( td_alert_page_url( array( 'unsub' => $row['token'] ) ) ); ?>"><?php esc_html_e( 'Unsubscribe', 'tenderdirect' ); ?></a><?php endif; ?>
			</div>
			<p class="ta-msg" role="status" aria-live="polite"></p>
		</form>
	</div>
	<?php
	return ob_get_clean();
}
add_shortcode( 'td_alerts', 'td_alert_shortcode' );

/** The alerts page shows per-person content (manage token, confirmations): never cache it. */
add_action( 'template_redirect', function () {
	if ( is_page( 'tender-alerts' ) ) {
		nocache_headers();
		if ( ! defined( 'DONOTCACHEPAGE' ) ) {
			define( 'DONOTCACHEPAGE', true );
		}
		do_action( 'litespeed_control_set_nocache', 'tender alerts page' );
	}
} );
