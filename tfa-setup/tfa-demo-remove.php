<?php
/** One-time: delete the layout-test posts and the theme test post. Deletes itself. */
defined( 'ABSPATH' ) || exit;
add_action( 'init', function () {
	@unlink( __FILE__ ); // phpcs:ignore
	$ids = get_posts( array( 'post_type' => 'post', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids', 'meta_key' => '_tfa_test' ) ); // phpcs:ignore
	$t   = get_page_by_path( 'tfa-theme-test', OBJECT, 'post' );
	if ( $t ) { $ids[] = $t->ID; }
	foreach ( $ids as $id ) { wp_delete_post( $id, true ); }
	delete_option( 'tfa_demo_added' );
}, 99 );
