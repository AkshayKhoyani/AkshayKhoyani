<?php
/**
 * REST: expose every `_td_*` field for the content engine, and let it look up a tender by Tender ID.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

function td_register_rest_meta() {
	foreach ( array_keys( td_fields() ) as $key ) {
		register_post_meta( 'tender', '_td_' . $key, array(
			'type'          => 'string',
			'single'        => true,
			'show_in_rest'  => true,
			'auth_callback' => function () {
				return current_user_can( 'edit_posts' );
			},
		) );
	}
}
add_action( 'init', 'td_register_rest_meta', 20 );

/**
 * GET /wp/v2/tender?td_tender_id=<id>&status=any  -> tenders with that portal Tender ID (or reference no.).
 */
function td_rest_tender_query( $args, $request ) {
	$tid = $request->get_param( 'td_tender_id' );
	if ( $tid ) {
		$tid = sanitize_text_field( $tid );
		$org = sanitize_text_field( (string) $request->get_param( 'td_org' ) );
		// A reference no. is only unique within one issuer, so it counts only together with the same org name.
		$by_ref = array( 'relation' => 'AND', array( 'key' => '_td_reference_no', 'value' => $tid ) );
		$by_ref[] = '' !== $org ? array( 'key' => '_td_org_name', 'value' => $org ) : array( 'key' => '_td_org_name', 'value' => '__none__' );
		$args['meta_query'] = array( 'relation' => 'OR', array( 'key' => '_td_tender_id', 'value' => $tid ), $by_ref );
	}
	return $args;
}
add_filter( 'rest_tender_query', 'td_rest_tender_query', 10, 2 );

/** Expose computed lifecycle status (read-only). */
function td_rest_fields() {
	register_rest_field( 'tender', 'td_status', array(
		'get_callback' => function ( $obj ) {
			return td_lifecycle_status( $obj['id'] );
		},
	) );
}
add_action( 'rest_api_init', 'td_rest_fields' );

/**
 * Parallel content runs: refuse to create a second tender with an existing Tender ID.
 * An atomic add_option() acts as the lock between two simultaneous creates.
 */
function td_rest_prevent_duplicate( $prepared, $request ) {
	if ( ! empty( $prepared->ID ) ) {
		return $prepared; // update
	}
	$meta = (array) $request->get_param( 'meta' );
	$tid  = isset( $meta['_td_tender_id'] ) ? sanitize_text_field( $meta['_td_tender_id'] ) : '';
	if ( '' === $tid ) {
		return $prepared;
	}
	$dupe = get_posts( array( 'post_type' => 'tender', 'post_status' => 'any', 'fields' => 'ids', 'numberposts' => 1,
		'meta_query' => array( array( 'key' => '_td_tender_id', 'value' => $tid ) ) ) );
	$lock = 'td_lock_' . md5( $tid );
	if ( ! $dupe && (int) get_option( $lock, 0 ) && time() - (int) get_option( $lock ) > 600 ) {
		delete_option( $lock ); // stale lock: an earlier create never produced a post
	}
	if ( $dupe || ! add_option( $lock, time(), '', 'no' ) ) {
		return new WP_Error( 'td_duplicate_tender', 'A tender with this Tender ID already exists.', array( 'status' => 409 ) );
	}
	return $prepared;
}
add_filter( 'rest_pre_insert_tender', 'td_rest_prevent_duplicate', 10, 2 );
