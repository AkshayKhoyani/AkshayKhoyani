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

/** Admin-only cache purge used by deploy.py after theme/plugin uploads. */
add_action( 'rest_api_init', function () {
	register_rest_route( 'tdops/v1', '/purge', array(
		'methods'             => 'POST',
		'callback'            => function () {
			do_action( 'litespeed_purge_all' );
			return array( 'purged' => true );
		},
		'permission_callback' => function () {
			return current_user_can( 'manage_options' );
		},
	) );
} );
