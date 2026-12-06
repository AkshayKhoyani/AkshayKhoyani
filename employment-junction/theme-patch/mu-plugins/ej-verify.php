<?php
/**
 * Plugin Name: EJ Verifier
 * Description: Shows the results of the post-publish verifier (engine/verify/verify.py): every page checked after
 * publishing for broken links, wrong/mismatched dates and vacancy numbers, schema, notification PDF and data that
 * does not match the official notification. Admin -> "Verifier". The engine sends each run to /ej/v1/verify/report.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'rest_api_init', function () {
	$can = function () { return current_user_can( 'manage_options' ); };
	register_rest_route( 'ej/v1', '/verify/report', array(
		array( 'methods' => 'POST', 'permission_callback' => $can, 'callback' => function ( $req ) {
			$sum = (array) $req->get_param( 'summary' );
			$res = (array) $req->get_param( 'results' );
			// keep the latest result for every post (a run only re-checks changed posts)
			$all = get_option( 'ej_verify_posts', array() );
			foreach ( $res as $r ) {
				if ( empty( $r['id'] ) ) { continue; }
				$all[ (int) $r['id'] ] = array(
					'type' => sanitize_key( $r['type'] ?? '' ), 'title' => sanitize_text_field( $r['title'] ?? '' ), 'link' => esc_url_raw( $r['link'] ?? '' ),
					'status' => sanitize_key( $r['status'] ?? '' ), 'errors' => array_map( 'sanitize_text_field', (array) ( $r['errors'] ?? array() ) ),
					'warnings' => array_map( 'sanitize_text_field', (array) ( $r['warnings'] ?? array() ) ), 't' => sanitize_text_field( $sum['time_utc'] ?? '' ),
				);
			}
			update_option( 'ej_verify_posts', $all, false );
			$h = get_option( 'ej_verify_runs', array() );
			array_unshift( $h, array_map( 'sanitize_text_field', $sum ) );
			update_option( 'ej_verify_runs', array_slice( $h, 0, 60 ), false );
			return array( 'ok' => true, 'stored' => count( $all ) );
		} ),
		array( 'methods' => 'GET', 'permission_callback' => $can, 'callback' => function () {
			return array( 'runs' => get_option( 'ej_verify_runs', array() ), 'posts' => get_option( 'ej_verify_posts', array() ) );
		} ),
	) );
} );

add_action( 'admin_menu', function () {
	$all  = get_option( 'ej_verify_posts', array() );
	$errs = 0;
	foreach ( $all as $id => $r ) { if ( 'error' === $r['status'] && 'publish' === get_post_status( $id ) ) { $errs++; } }
	$badge = $errs ? ' <span class="awaiting-mod">' . $errs . '</span>' : '';
	add_menu_page( 'Verifier', 'Verifier' . $badge, 'manage_options', 'ej-verifier', 'ej_verify_page', 'dashicons-yes-alt', 4 );
} );

function ej_verify_page() {
	$all  = get_option( 'ej_verify_posts', array() );
	$runs = get_option( 'ej_verify_runs', array() );
	$f    = sanitize_key( $_GET['f'] ?? 'problems' );
	foreach ( $all as $id => $r ) { if ( 'publish' !== get_post_status( $id ) ) { unset( $all[ $id ] ); } }
	$cnt = array( 'error' => 0, 'warn' => 0, 'ok' => 0 );
	foreach ( $all as $r ) { $cnt[ $r['status'] ] = ( $cnt[ $r['status'] ] ?? 0 ) + 1; }
	echo '<div class="wrap"><h1>✅ Verifier – published pages check</h1>';
	echo '<p>After every page is published the engine re-opens it and checks: page opens, H1/title/canonical, broken links, official notification PDF, vacancy numbers and dates (title = table = schema), expired last dates, and numbers against the official PDF.</p>';
	$card = function ( $n, $l, $c ) { echo '<div style="background:#fff;border:1px solid #ddd;border-top:4px solid ' . $c . ';border-radius:8px;padding:12px 20px;min-width:130px"><div style="font-size:28px;font-weight:700">' . (int) $n . '</div><div>' . $l . '</div></div>'; };
	echo '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:14px 0">';
	$card( count( $all ), 'Pages checked', '#2271b1' ); $card( $cnt['error'], '❌ Errors (fix now)', '#d63638' ); $card( $cnt['warn'], '⚠️ Warnings', '#dba617' ); $card( $cnt['ok'], '✅ All OK', '#00a32a' );
	echo '</div>';
	if ( $runs ) { echo '<p><b>Last run:</b> ' . esc_html( $runs[0]['time_utc'] ?? '' ) . ' UTC – checked ' . (int) ( $runs[0]['checked'] ?? 0 ) . ', errors ' . (int) ( $runs[0]['errors'] ?? 0 ) . ', warnings ' . (int) ( $runs[0]['warnings'] ?? 0 ) . '</p>'; }
	$u = admin_url( 'admin.php?page=ej-verifier&f=' );
	echo '<p><a class="button' . ( 'problems' === $f ? ' button-primary' : '' ) . '" href="' . $u . 'problems">Errors + warnings</a> <a class="button' . ( 'error' === $f ? ' button-primary' : '' ) . '" href="' . $u . 'error">Errors only</a> <a class="button' . ( 'all' === $f ? ' button-primary' : '' ) . '" href="' . $u . 'all">All pages</a></p>';
	uasort( $all, function ( $a, $b ) { $o = array( 'error' => 0, 'warn' => 1, 'ok' => 2 ); return ( $o[ $a['status'] ] <=> $o[ $b['status'] ] ) ?: strcmp( $b['t'], $a['t'] ); } );
	echo '<table class="widefat striped"><thead><tr><th style="width:70px">Status</th><th>Page</th><th>Problems found</th><th style="width:120px">Checked (UTC)</th></tr></thead><tbody>';
	foreach ( $all as $id => $r ) {
		if ( ( 'problems' === $f && 'ok' === $r['status'] ) || ( 'error' === $f && 'error' !== $r['status'] ) ) { continue; }
		$ico = array( 'error' => '❌', 'warn' => '⚠️', 'ok' => '✅' )[ $r['status'] ] ?? '';
		$pr  = '';
		foreach ( $r['errors'] as $m ) { $pr .= '<div style="color:#b32d2e">❌ ' . esc_html( $m ) . '</div>'; }
		foreach ( $r['warnings'] as $m ) { $pr .= '<div style="color:#8a6100">⚠️ ' . esc_html( $m ) . '</div>'; }
		echo '<tr><td style="font-size:18px">' . $ico . '</td><td><a href="' . esc_url( $r['link'] ) . '" target="_blank">' . esc_html( $r['title'] ) . '</a><br><small>' . esc_html( $r['type'] ) . ' · <a href="' . esc_url( get_edit_post_link( $id ) ) . '">edit #' . (int) $id . '</a></small></td><td>' . ( $pr ?: 'All checks passed' ) . '</td><td>' . esc_html( $r['t'] ) . '</td></tr>';
	}
	echo '</tbody></table></div>';
}
