<?php
/**
 * Plugin Name: TenderDirect hardening
 * Description: Disables XML-RPC (brute-force target) and the X-Pingback header.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
add_filter( 'xmlrpc_enabled', '__return_false' );
add_filter( 'wp_headers', function ( $h ) { unset( $h['X-Pingback'] ); return $h; } );
add_action( 'init', function () {
	if ( defined( 'XMLRPC_REQUEST' ) && XMLRPC_REQUEST ) {
		status_header( 403 );
		exit( 'XML-RPC is disabled.' );
	}
}, 0 );
