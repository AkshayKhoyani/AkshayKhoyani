<?php
/**
 * Adapter contract. Each adapter knows how to pull raw records from one kind
 * of source and hand back a flat list of associative arrays (the source's own
 * columns). Mapping to tender fields happens later in TDS_Mapper.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

interface TDS_Adapter {

	/**
	 * Fetch raw records for a source.
	 *
	 * @param array $source Source config.
	 * @return array|WP_Error List of associative records, or WP_Error on failure.
	 */
	public function fetch( $source );

	/**
	 * Human-readable description of what this adapter needs (shown in admin).
	 *
	 * @return string
	 */
	public function describe();
}
