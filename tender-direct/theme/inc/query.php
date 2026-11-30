<?php
/**
 * Front-end filtering / sorting for tender listings.
 * GET params: q, org, cat, state, status, sort, minval, free.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Build tender listing query args from the current GET params.
 *
 * @param array $base Base args to merge into (e.g. paged).
 * @return array
 */
function td_listing_query_args( $base = array() ) {
	$args = array_merge( array(
		'post_type'      => 'tender',
		'post_status'    => 'publish',
		'posts_per_page' => 12,
	), $base );

	$tax  = array();
	$meta = array( 'relation' => 'AND' );

	if ( isset( $_GET['q'] ) && '' !== trim( wp_unslash( $_GET['q'] ) ) ) {
		$args['s'] = sanitize_text_field( wp_unslash( $_GET['q'] ) );
	}
	if ( ! empty( $_GET['org'] ) ) {
		$orgs  = array_map( 'sanitize_text_field', explode( ',', wp_unslash( $_GET['org'] ) ) );
		$tax[] = array( 'taxonomy' => 'org_type', 'field' => 'name', 'terms' => $orgs );
	}
	if ( ! empty( $_GET['cat'] ) ) {
		$tax[] = array( 'taxonomy' => 'tender_category', 'field' => 'name', 'terms' => sanitize_text_field( wp_unslash( $_GET['cat'] ) ) );
	}
	if ( $tax ) {
		if ( count( $tax ) > 1 ) { $tax['relation'] = 'AND'; }
		$args['tax_query'] = $tax;
	}

	if ( ! empty( $_GET['state'] ) ) {
		$meta[] = array( 'key' => '_td_location_state', 'value' => sanitize_text_field( wp_unslash( $_GET['state'] ) ), 'compare' => '=' );
	}
	$status = ! empty( $_GET['status'] ) ? sanitize_text_field( wp_unslash( $_GET['status'] ) ) : '';
	$today  = td_today_ist();
	if ( 'Closed' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '<', 'type' => 'DATE' );
	} elseif ( 'Closing Soon' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => array( $today, td_today_ist( 3 ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' );
	} elseif ( 'Awarded' === $status ) {
		$meta[] = array( 'key' => '_td_award_info', 'value' => '', 'compare' => '!=' );
	} elseif ( 'Open' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => td_today_ist( 3 ), 'compare' => '>', 'type' => 'DATE' );
	} elseif ( empty( $base['td_include_closed'] ) ) {
		// Default listings show only tenders that can still be bid on.
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' );
	}
	unset( $args['td_include_closed'] );
	if ( ! empty( $_GET['area'] ) ) {
		$meta[] = array( 'key' => '_td_area', 'value' => sanitize_text_field( wp_unslash( $_GET['area'] ) ), 'compare' => '=' );
	}
	if ( ! empty( $_GET['minval'] ) ) {
		$meta[] = array( 'key' => '_td_estimated_value', 'value' => (float) $_GET['minval'], 'type' => 'NUMERIC', 'compare' => '>=' );
	}
	if ( ! empty( $_GET['free'] ) ) {
		$meta[] = array(
			'relation' => 'OR',
			array( 'key' => '_td_document_fee', 'value' => 0, 'type' => 'NUMERIC', 'compare' => '=' ),
			array( 'key' => '_td_document_fee', 'value' => '', 'compare' => '=' ),
			array( 'key' => '_td_document_fee', 'compare' => 'NOT EXISTS' ),
		);
	}
	if ( count( $meta ) > 1 ) { $args['meta_query'] = $meta; }

	$sort = ! empty( $_GET['sort'] ) ? sanitize_text_field( wp_unslash( $_GET['sort'] ) ) : 'deadline';
	switch ( $sort ) {
		case 'value_desc':
			$args['meta_key'] = '_td_estimated_value'; $args['orderby'] = 'meta_value_num'; $args['order'] = 'DESC'; break;
		case 'emd_asc':
			$args['meta_key'] = '_td_emd_value'; $args['orderby'] = 'meta_value_num'; $args['order'] = 'ASC'; break;
		case 'recently_posted':
			$args['orderby'] = 'date'; $args['order'] = 'DESC'; break;
		case 'deadline':
		default:
			$args['meta_key'] = '_td_submission_deadline'; $args['orderby'] = 'meta_value'; $args['order'] = 'ASC'; break;
	}
	return $args;
}

/** Should we filter this main query? */
function td_is_tender_listing( $query ) {
	if ( is_admin() || ! $query->is_main_query() ) { return false; }
	return ( $query->is_post_type_archive( 'tender' )
		|| $query->is_tax( 'org_type' )
		|| $query->is_tax( 'tender_category' )
		|| ( $query->is_home() && 'page' !== get_option( 'show_on_front' ) ) );
}

/** Apply shared args to the main query on listing pages. */
function td_filter_query( $query ) {
	if ( ! td_is_tender_listing( $query ) ) { return; }
	$args = td_listing_query_args();
	foreach ( $args as $k => $v ) {
		// On term archives keep the queried term's tax context intact.
		if ( 'tax_query' === $k && $query->is_tax() ) { continue; }
		if ( 'post_status' === $k && $query->is_tax() ) { continue; }
		$query->set( $k, $v );
	}
}
add_action( 'pre_get_posts', 'td_filter_query' );

/** Count published tenders for a given org type (for the selector chips). */
function td_org_count( $org = 'ALL' ) {
	if ( 'ALL' === $org ) {
		$counts = wp_count_posts( 'tender' );
		return (int) ( isset( $counts->publish ) ? $counts->publish : 0 );
	}
	$term = get_term_by( 'name', $org, 'org_type' );
	return $term && ! is_wp_error( $term ) ? (int) $term->count : 0;
}
