<?php
/**
 * Plugin Name: TenderDirect SEO & speed
 * Description: Sitemap includes tender taxonomies and is never served stale; trims front-end weight (emoji, embeds).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

// Sitemaps: include organisation-type and category archives; build fresh (REST-created tenders must appear at once).
add_filter( 'rank_math/sitemap/exclude_taxonomy', function ( $exclude, $type ) {
	return in_array( $type, array( 'org_type', 'tender_category' ), true ) ? false : $exclude;
}, 10, 2 );
add_filter( 'rank_math/sitemap/enable_caching', '__return_false' );
add_filter( 'rank_math/sitemap/entries_per_page', function () { return 1000; } );

// Speed: no emoji script/styles, no oEmbed discovery JS, no RSD/WLW links.
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'wp_head', 'rsd_link' );
remove_action( 'wp_head', 'wlwmanifest_link' );
remove_action( 'wp_head', 'wp_oembed_add_host_js' );
add_action( 'wp_enqueue_scripts', function () {
	wp_dequeue_style( 'wp-block-library' );
	wp_dequeue_style( 'wp-block-library-theme' );
	wp_dequeue_style( 'classic-theme-styles' );
	wp_dequeue_style( 'global-styles' );
	wp_deregister_script( 'wp-embed' );
}, 100 );

// Logo + default share image URLs (set by setup/brand_assets.py through REST).
add_action( 'init', function () {
	foreach ( array( 'td_logo_url', 'td_og_image_url' ) as $k ) {
		register_setting( 'general', $k, array( 'type' => 'string', 'show_in_rest' => true, 'sanitize_callback' => 'esc_url_raw', 'default' => '' ) );
	}
} );

// Rank Math sitemap settings: turn on the two tender taxonomies without touching the stored options.
add_filter( 'option_rank-math-options-sitemap', function ( $o ) {
	$o = is_array( $o ) ? $o : array();
	$o['tax_org_type_sitemap']        = 'on';
	$o['tax_tender_category_sitemap'] = 'on';
	$o['pt_tender_sitemap']           = 'on';
	$o['pt_tender_result_sitemap']    = 'on';
	return $o;
} );

// Google AdSense site verification (owner's publisher account).
add_action( 'wp_head', function () {
	echo '<meta name="google-adsense-account" content="ca-pub-6629654098143412">' . "\n";
}, 1 );
