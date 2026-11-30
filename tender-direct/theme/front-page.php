<?php
/**
 * Front page — always the tender browser, regardless of Reading settings.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();

// If the main query already IS the tender listing (Reading = latest posts),
// just render the browser against it. Otherwise (static front page) run our own.
if ( is_home() && 'page' !== get_option( 'show_on_front' ) ) {
	get_template_part( 'template-parts/browser' );
} else {
	global $wp_query;
	$paged   = max( 1, (int) get_query_var( 'paged' ), (int) get_query_var( 'page' ) );
	$td_args = td_listing_query_args( array( 'paged' => $paged ) );
	$saved   = $wp_query;
	$wp_query = new WP_Query( $td_args ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride
	get_template_part( 'template-parts/browser' );
	$wp_query = $saved; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
	wp_reset_postdata();
}

get_footer();
