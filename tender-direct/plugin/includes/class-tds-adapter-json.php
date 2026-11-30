<?php
/**
 * Generic JSON / REST adapter. Point it at any endpoint that returns a JSON
 * array of tender objects (a paid scraper feed such as an Apify dataset URL,
 * your own worker, an OCDS "releases" feed, etc.). `records_path` says where
 * the array lives in the response (e.g. "records", "results", "releases").
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Adapter_JSON implements TDS_Adapter {

	public function describe() {
		return 'Needs an endpoint URL that returns JSON. Set "Records path" to the key holding the array (e.g. records, results, data, releases). Leave it blank if the response is a bare array.';
	}

	/**
	 * @param array $source Source config.
	 * @return array|WP_Error
	 */
	public function fetch( $source ) {
		$endpoint = isset( $source['endpoint'] ) ? trim( $source['endpoint'] ) : '';
		if ( '' === $endpoint ) {
			return new WP_Error( 'tds_json_no_endpoint', 'No endpoint URL configured for this JSON source.' );
		}
		// Append filters as query args.
		if ( ! empty( $source['filters'] ) && is_array( $source['filters'] ) ) {
			$endpoint = add_query_arg( array_map( 'rawurlencode', $source['filters'] ), $endpoint );
		}

		$headers = array( 'Accept' => 'application/json' );
		if ( ! empty( $source['api_key'] ) ) {
			// Passed as a bearer token by default; adjust via the tds_json_headers filter.
			$headers['Authorization'] = 'Bearer ' . $source['api_key'];
		}
		$headers = apply_filters( 'tds_json_headers', $headers, $source );

		$response = wp_remote_get(
			$endpoint,
			array(
				'timeout'    => 30,
				'user-agent' => 'TenderDirectSync/' . TDS_VERSION . '; ' . home_url( '/' ),
				'headers'    => $headers,
			)
		);
		if ( is_wp_error( $response ) ) {
			return $response;
		}
		$code = (int) wp_remote_retrieve_response_code( $response );
		if ( 200 !== $code ) {
			return new WP_Error( 'tds_json_http', sprintf( 'Endpoint returned HTTP %d.', $code ) );
		}
		$data = json_decode( wp_remote_retrieve_body( $response ), true );
		if ( null === $data ) {
			return new WP_Error( 'tds_json_decode', 'Could not decode JSON from the endpoint.' );
		}

		$path = isset( $source['records_path'] ) ? trim( $source['records_path'] ) : '';
		if ( '' !== $path ) {
			$data = tds_dig( $data, $path );
		}
		if ( ! is_array( $data ) ) {
			return new WP_Error( 'tds_json_shape', 'The records path did not resolve to an array of records.' );
		}
		// If it's an associative array (single record), wrap it.
		if ( array_keys( $data ) !== range( 0, count( $data ) - 1 ) ) {
			$data = array( $data );
		}
		$limit = isset( $source['limit'] ) ? (int) $source['limit'] : 0;
		if ( $limit > 0 ) {
			$data = array_slice( $data, 0, $limit * max( 1, (int) ( $source['max_pages'] ?? 1 ) ) );
		}
		return $data;
	}

	/**
	 * Sample helper for the admin "Test fetch".
	 *
	 * @param array $source Source config.
	 * @param int   $n      Sample size.
	 * @return array|WP_Error
	 */
	public function sample( $source, $n = 5 ) {
		$records = $this->fetch( $source );
		if ( is_wp_error( $records ) ) {
			return $records;
		}
		$columns = array();
		foreach ( array_slice( $records, 0, 20 ) as $r ) {
			if ( is_array( $r ) ) {
				$columns = array_merge( $columns, array_keys( $r ) );
			}
		}
		return array(
			'records' => array_slice( $records, 0, $n ),
			'columns' => array_values( array_unique( $columns ) ),
		);
	}
}
