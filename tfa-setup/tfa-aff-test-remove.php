<?php
/** One-time: remove the ads/affiliate test data. Deletes itself. */
defined( 'ABSPATH' ) || exit;
add_action( 'init', function () {
	@unlink( __FILE__ ); // phpcs:ignore
	remove_theme_mod( 'tfa_go_links' );
	$sb = get_option( 'sidebars_widgets', array() );
	$sb['ad-in-content'] = array();
	$sb['ad-in-feed']    = array();
	update_option( 'sidebars_widgets', $sb );
	$w = get_option( 'widget_custom_html', array() );
	unset( $w[901], $w[902] );
	update_option( 'widget_custom_html', $w );
	$ids = get_posts( array( 'post_type' => 'post', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids', 'meta_key' => '_tfa_test' ) ); // phpcs:ignore
	foreach ( $ids as $id ) { wp_delete_post( $id, true ); }
	delete_option( 'tfa_afftest' );
	delete_option( 'tfa_go_clicks' );
}, 99 );
