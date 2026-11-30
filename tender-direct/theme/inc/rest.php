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
		$args['meta_query'] = array(
			'relation' => 'OR',
			array( 'key' => '_td_tender_id', 'value' => sanitize_text_field( $tid ) ),
			array( 'key' => '_td_reference_no', 'value' => sanitize_text_field( $tid ) ),
		);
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
