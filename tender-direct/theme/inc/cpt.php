<?php
/**
 * Custom post type + taxonomies.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Register the `tender` post type.
 */
function td_register_cpt() {
	$labels = array(
		'name'               => __( 'Tenders', 'tenderdirect' ),
		'singular_name'      => __( 'Tender', 'tenderdirect' ),
		'add_new'            => __( 'Add Tender', 'tenderdirect' ),
		'add_new_item'       => __( 'Add New Tender', 'tenderdirect' ),
		'edit_item'          => __( 'Edit Tender', 'tenderdirect' ),
		'new_item'           => __( 'New Tender', 'tenderdirect' ),
		'view_item'          => __( 'View Tender', 'tenderdirect' ),
		'search_items'       => __( 'Search Tenders', 'tenderdirect' ),
		'not_found'          => __( 'No tenders found', 'tenderdirect' ),
		'not_found_in_trash' => __( 'No tenders in Trash', 'tenderdirect' ),
		'all_items'          => __( 'All Tenders', 'tenderdirect' ),
		'menu_name'          => __( 'Tenders', 'tenderdirect' ),
	);

	register_post_type( 'tender', array(
		'labels'        => $labels,
		'public'        => true,
		'has_archive'   => true,
		'menu_icon'     => 'dashicons-portfolio',
		'menu_position' => 5,
		'supports'      => array( 'title', 'editor', 'excerpt', 'thumbnail', 'custom-fields' ),
		'rewrite'       => array( 'slug' => 'tender', 'with_front' => false ),
		'show_in_rest'  => true,
	) );
}
add_action( 'init', 'td_register_cpt' );

/**
 * Register `org_type` and `tender_category` taxonomies.
 */
function td_register_tax() {
	register_taxonomy( 'org_type', 'tender', array(
		'labels'            => array(
			'name'          => __( 'Organisation Types', 'tenderdirect' ),
			'singular_name' => __( 'Organisation Type', 'tenderdirect' ),
			'menu_name'     => __( 'Org Types', 'tenderdirect' ),
		),
		'hierarchical'      => true,
		'public'            => true,
		'show_admin_column' => true,
		'show_in_rest'      => true,
		'rewrite'           => array( 'slug' => 'org', 'with_front' => false ),
	) );

	register_taxonomy( 'tender_category', 'tender', array(
		'labels'            => array(
			'name'          => __( 'Tender Categories', 'tenderdirect' ),
			'singular_name' => __( 'Category', 'tenderdirect' ),
			'menu_name'     => __( 'Categories', 'tenderdirect' ),
		),
		'hierarchical'      => true,
		'public'            => true,
		'show_admin_column' => true,
		'show_in_rest'      => true,
		'rewrite'           => array( 'slug' => 'tender-category', 'with_front' => false ),
	) );
}
add_action( 'init', 'td_register_tax' );

/**
 * Seed org types + categories, then flush rewrites. Runs once.
 */
function td_seed_terms() {
	if ( get_option( 'td_seeded_v3' ) ) {
		return;
	}
	td_register_cpt();
	td_register_tax();

	foreach ( array_keys( td_org_types() ) as $org ) {
		if ( ! term_exists( $org, 'org_type' ) ) {
			wp_insert_term( $org, 'org_type' );
		}
	}
	foreach ( td_categories() as $cat ) {
		if ( ! term_exists( $cat, 'tender_category' ) ) {
			wp_insert_term( $cat, 'tender_category' );
		}
	}

	flush_rewrite_rules();
	update_option( 'td_seeded_v3', 1 );
}
add_action( 'after_switch_theme', 'td_seed_terms' );

/** Also seed on init the first time in case theme was uploaded via FTP. */
add_action( 'init', function () {
	if ( is_admin() && ! get_option( 'td_seeded_v3' ) ) {
		td_seed_terms();
	}
}, 99 );


/**
 * v4 seeding: rename/insert the 10 org types (keeping existing slugs), add new categories.
 */
function td_seed_terms_v4() {
	if ( get_option( 'td_seeded_v4' ) ) {
		return;
	}
	foreach ( td_org_types() as $name => $cfg ) {
		$t = get_term_by( 'slug', $cfg['slug'], 'org_type' );
		if ( $t ) {
			if ( $t->name !== $name ) {
				wp_update_term( $t->term_id, 'org_type', array( 'name' => $name ) );
			}
		} elseif ( ! term_exists( $name, 'org_type' ) ) {
			wp_insert_term( $name, 'org_type', array( 'slug' => $cfg['slug'] ) );
		}
	}
	$old = get_term_by( 'name', 'Defense & Aerospace', 'tender_category' );
	if ( $old ) {
		wp_update_term( $old->term_id, 'tender_category', array( 'name' => 'Defence & Security' ) );
	}
	foreach ( td_categories() as $cat ) {
		if ( ! term_exists( $cat, 'tender_category' ) ) {
			wp_insert_term( $cat, 'tender_category' );
		}
	}
	flush_rewrite_rules();
	update_option( 'td_seeded_v4', 1 );
}
add_action( 'init', 'td_seed_terms_v4', 100 );

/** 301 old /category/<tender-category-slug>/ URLs to the new base. */
function td_redirect_old_category() {
	if ( ! is_404() ) {
		return;
	}
	$path = trim( (string) wp_parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH ), '/' );
	if ( preg_match( '#^category/([^/]+)/?$#', $path, $m ) ) {
		$term = get_term_by( 'slug', $m[1], 'tender_category' );
		if ( $term ) {
			wp_safe_redirect( get_term_link( $term ), 301 );
			exit;
		}
	}
}
add_action( 'template_redirect', 'td_redirect_old_category' );
