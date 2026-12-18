<?php
/**
 * Plugin Name: EJ Google Indexing API
 * Description: Tells Google instantly when a job post (JobPosting page) is published, updated or removed, using the
 * Google Indexing API with a service-account key. The key is uploaded once at Settings -> EJ Google Indexing and is
 * never shown again (only the service-account email). Only ej_job pages are sent: Google allows this API for
 * JobPosting pages only.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const EJ_GIA_TYPES = array( 'ej_job' );

function ej_gia_key() {
	$k = json_decode( (string) get_option( 'ej_gia_key', '' ), true );
	return ( is_array( $k ) && ! empty( $k['client_email'] ) && ! empty( $k['private_key'] ) ) ? $k : null;
}

function ej_gia_b64( $s ) { return rtrim( strtr( base64_encode( $s ), '+/', '-_' ), '=' ); }

function ej_gia_token() {
	$t = get_transient( 'ej_gia_token' );
	if ( $t ) { return $t; }
	$k = ej_gia_key();
	if ( ! $k ) { return new WP_Error( 'ej_gia', 'No service-account key saved' ); }
	$now = time();
	$jwt = ej_gia_b64( wp_json_encode( array( 'alg' => 'RS256', 'typ' => 'JWT' ) ) ) . '.' . ej_gia_b64( wp_json_encode( array(
		'iss' => $k['client_email'], 'scope' => 'https://www.googleapis.com/auth/indexing',
		'aud' => 'https://oauth2.googleapis.com/token', 'iat' => $now, 'exp' => $now + 3600,
	) ) );
	if ( ! openssl_sign( $jwt, $sig, $k['private_key'], 'sha256WithRSAEncryption' ) ) { return new WP_Error( 'ej_gia', 'Could not sign with the key' ); }
	$r = wp_remote_post( 'https://oauth2.googleapis.com/token', array( 'timeout' => 20, 'body' => array(
		'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $jwt . '.' . ej_gia_b64( $sig ),
	) ) );
	$b = json_decode( wp_remote_retrieve_body( $r ), true );
	if ( empty( $b['access_token'] ) ) { return new WP_Error( 'ej_gia', 'Token error: ' . wp_remote_retrieve_body( $r ) ); }
	set_transient( 'ej_gia_token', $b['access_token'], 3000 );
	return $b['access_token'];
}

function ej_gia_send( $url, $type = 'URL_UPDATED' ) {
	$tok = ej_gia_token();
	if ( is_wp_error( $tok ) ) { $res = array( 'code' => 0, 'msg' => $tok->get_error_message() ); }
	else {
		$r   = wp_remote_post( 'https://indexing.googleapis.com/v3/urlNotifications:publish', array( 'timeout' => 20,
			'headers' => array( 'Authorization' => 'Bearer ' . $tok, 'Content-Type' => 'application/json' ),
			'body'    => wp_json_encode( array( 'url' => $url, 'type' => $type ) ) ) );
		$code = (int) wp_remote_retrieve_response_code( $r );
		$b    = json_decode( wp_remote_retrieve_body( $r ), true );
		$res  = array( 'code' => $code, 'msg' => 200 === $code ? 'ok' : ( $b['error']['message'] ?? wp_remote_retrieve_body( $r ) ) );
	}
	$log = get_option( 'ej_gia_log', array() );
	array_unshift( $log, array( 't' => gmdate( 'Y-m-d H:i' ), 'url' => $url, 'type' => $type ) + $res );
	update_option( 'ej_gia_log', array_slice( $log, 0, 100 ), false );
	return $res;
}

// publish / update / unpublish of a job post
add_action( 'transition_post_status', function ( $new, $old, $post ) {
	if ( ! in_array( $post->post_type, EJ_GIA_TYPES, true ) || ! ej_gia_key() || wp_is_post_revision( $post ) ) { return; }
	if ( 'publish' === $new ) {
		$id = $post->ID;
		add_action( 'shutdown', function () use ( $id ) { ej_gia_send( get_permalink( $id ), 'URL_UPDATED' ); } );
	} elseif ( 'publish' === $old ) {
		ej_gia_send( get_permalink( $post ), 'URL_DELETED' );
	}
}, 10, 3 );

// Settings -> EJ Google Indexing (upload the JSON key file once)
add_action( 'admin_menu', function () {
	add_options_page( 'EJ Google Indexing', 'EJ Google Indexing', 'manage_options', 'ej-google-indexing', 'ej_gia_page' );
} );

function ej_gia_page() {
	if ( ! current_user_can( 'manage_options' ) ) { return; }
	$msg = '';
	if ( isset( $_POST['ej_gia_nonce'] ) && wp_verify_nonce( $_POST['ej_gia_nonce'], 'ej_gia' ) ) {
		$json = '';
		if ( ! empty( $_FILES['ej_gia_file']['tmp_name'] ) && is_uploaded_file( $_FILES['ej_gia_file']['tmp_name'] ) ) {
			$json = file_get_contents( $_FILES['ej_gia_file']['tmp_name'] );
		} elseif ( ! empty( $_POST['ej_gia_json'] ) ) {
			$json = wp_unslash( $_POST['ej_gia_json'] );
		}
		if ( $json ) {
			$k = json_decode( $json, true );
			if ( is_array( $k ) && ( $k['type'] ?? '' ) === 'service_account' && ! empty( $k['private_key'] ) ) {
				update_option( 'ej_gia_key', wp_json_encode( array_intersect_key( $k, array_flip( array( 'type', 'project_id', 'client_email', 'private_key', 'private_key_id' ) ) ) ), false );
				delete_transient( 'ej_gia_token' );
				$msg = '✅ Key saved for ' . esc_html( $k['client_email'] );
			} else {
				$msg = '❌ This is not a Google service-account JSON key file.';
			}
		}
		if ( isset( $_POST['ej_gia_test'] ) ) {
			$r   = ej_gia_send( home_url( '/jobs/' ), 'URL_UPDATED' );
			$msg = 200 === $r['code'] ? '✅ TEST PASSED – Google accepted the request. Indexing API is working.' : '❌ TEST FAILED: ' . esc_html( $r['msg'] );
		}
		if ( isset( $_POST['ej_gia_remove'] ) ) { delete_option( 'ej_gia_key' ); delete_transient( 'ej_gia_token' ); $msg = 'Key removed.'; }
	}
	$k = ej_gia_key();
	echo '<div class="wrap"><h1>EJ Google Indexing API</h1>';
	if ( $msg ) { echo '<div class="notice notice-info"><p style="font-size:15px"><b>' . $msg . '</b></p></div>'; }
	echo '<p>Status: ' . ( $k ? '<b style="color:green">Key saved</b> – service account: <code>' . esc_html( $k['client_email'] ) . '</code>' : '<b style="color:#b00">No key yet</b>' ) . '</p>';
	echo '<p>This service-account email must be added as an <b>Owner</b> in Google Search Console (Settings → Users and permissions) for https://employmentjunction.in/.</p>';
	echo '<form method="post" enctype="multipart/form-data">' . wp_nonce_field( 'ej_gia', 'ej_gia_nonce', true, false );
	echo '<h2>1. Upload the JSON key file</h2><p><input type="file" name="ej_gia_file" accept=".json,application/json"></p>';
	echo '<p>or paste its contents:<br><textarea name="ej_gia_json" rows="4" cols="80" placeholder="{ &quot;type&quot;: &quot;service_account&quot;, ... }"></textarea></p>';
	echo '<p><button class="button button-primary" name="ej_gia_save" value="1">Save key</button></p>';
	echo '<h2>2. Test</h2><p><button class="button button-primary" name="ej_gia_test" value="1"' . ( $k ? '' : ' disabled' ) . '>Test connection</button>';
	if ( $k ) { echo ' &nbsp; <button class="button" name="ej_gia_remove" value="1" onclick="return confirm(\'Remove key?\')">Remove key</button>'; }
	echo '</p></form><h2>Recent requests</h2><table class="widefat striped"><tr><th>Time (UTC)</th><th>URL</th><th>Type</th><th>Result</th></tr>';
	foreach ( array_slice( get_option( 'ej_gia_log', array() ), 0, 20 ) as $l ) {
		echo '<tr><td>' . esc_html( $l['t'] ) . '</td><td>' . esc_html( $l['url'] ) . '</td><td>' . esc_html( $l['type'] ) . '</td><td>' . esc_html( $l['code'] . ' ' . $l['msg'] ) . '</td></tr>';
	}
	echo '</table></div>';
}

// admin-only REST: status + bulk submit (used by the engine to send existing job pages once)
add_action( 'rest_api_init', function () {
	$can = function () { return current_user_can( 'manage_options' ); };
	register_rest_route( 'ej/v1', '/gia-status', array( 'methods' => 'GET', 'permission_callback' => $can, 'callback' => function () {
		$k = ej_gia_key();
		return array( 'key' => $k ? $k['client_email'] : null, 'log' => array_slice( get_option( 'ej_gia_log', array() ), 0, 30 ) );
	} ) );
	register_rest_route( 'ej/v1', '/gia-submit', array( 'methods' => 'POST', 'permission_callback' => $can, 'callback' => function ( $req ) {
		$out = array();
		foreach ( array_slice( (array) $req->get_param( 'urls' ), 0, 50 ) as $u ) {
			if ( 0 === strpos( $u, home_url( '/jobs/' ) ) ) { $out[ $u ] = ej_gia_send( esc_url_raw( $u ), 'URL_UPDATED' ); }
		}
		return $out;
	} ) );
} );
