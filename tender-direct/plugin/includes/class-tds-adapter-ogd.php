<?php
/**
 * Adapter for India's Open Government Data (OGD) Platform — data.gov.in.
 *
 * Endpoint shape:
 *   https://api.data.gov.in/resource/{RESOURCE_ID}?api-key={KEY}&format=json&offset={o}&limit={l}&filters[field]=value
 * Response JSON:
 *   { "records": [ { col: val, ... }, ... ], "total": N, "count": n, "field": [ {id,name,type}, ... ] }
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Adapter_OGD implements TDS_Adapter {

	const BASE = 'https://api.data.gov.in/resource/';

	public function describe() {
		return 'Needs a data.gov.in Resource ID (the UUID in a dataset\'s API tab) and an API key (Profile → APIs on data.gov.in, or set the global key in Settings).';
	}

	/**
	 * Build the request URL for a given page offset.
	 *
	 * @param array $source Source config.
	 * @param int   $offset Row offset.
	 * @return string|WP_Error
	 */
	protected function url( $source, $offset ) {
		$rid = isset( $source['resource_id'] ) ? trim( $source['resource_id'] ) : '';
		if ( '' === $rid ) {
			return new WP_Error( 'tds_ogd_no_resource', 'No data.gov.in Resource ID configured for this source.' );
		}
		$key = ! empty( $source['api_key'] ) ? $source['api_key'] : TDS_Source::global_api_key();
		if ( '' === $key ) {
			return new WP_Error( 'tds_ogd_no_key', 'No data.gov.in API key. Add one to this source or in Settings.' );
		}
		$args = array(
			'api-key' => $key,
			'format'  => 'json',
			'offset'  => (int) $offset,
			'limit'   => isset( $source['limit'] ) ? (int) $source['limit'] : 100,
		);
		$url = self::BASE . rawurlencode( $rid ) . '?' . http_build_query( $args );
		// Filters use the filters[field]=value convention.
		if ( ! empty( $source['filters'] ) && is_array( $source['filters'] ) ) {
			foreach ( $source['filters'] as $f => $v ) {
				$url .= '&' . rawurlencode( 'filters[' . $f . ']' ) . '=' . rawurlencode( $v );
			}
		}
		return $url;
	}

	/**
	 * @param array $source Source config.
	 * @return array|WP_Error
	 */
	public function fetch( $source ) {
		$limit     = isset( $source['limit'] ) ? max( 1, (int) $source['limit'] ) : 100;
		$max_pages = isset( $source['max_pages'] ) ? max( 1, (int) $source['max_pages'] ) : 5;
		$records   = array();

		for ( $page = 0; $page < $max_pages; $page++ ) {
			$offset = $page * $limit;
			$url    = $this->url( $source, $offset );
			if ( is_wp_error( $url ) ) {
				return $url;
			}

			$response = wp_remote_get(
				$url,
				array(
					'timeout'    => 25,
					'user-agent' => 'TenderDirectSync/' . TDS_VERSION . '; ' . home_url( '/' ),
					'headers'    => array( 'Accept' => 'application/json' ),
				)
			);
			if ( is_wp_error( $response ) ) {
				return $response;
			}
			$code = wp_remote_retrieve_response_code( $response );
			if ( 200 !== (int) $code ) {
				return new WP_Error( 'tds_ogd_http', sprintf( 'data.gov.in returned HTTP %s.', $code ) );
			}
			$body = json_decode( wp_remote_retrieve_body( $response ), true );
			if ( ! is_array( $body ) ) {
				return new WP_Error( 'tds_ogd_json', 'Could not decode the JSON response from data.gov.in.' );
			}
			if ( isset( $body['message'] ) && empty( $body['records'] ) && ! isset( $body['total'] ) ) {
				return new WP_Error( 'tds_ogd_api', sanitize_text_field( $body['message'] ) );
			}

			$page_records = isset( $body['records'] ) && is_array( $body['records'] ) ? $body['records'] : array();
			$records      = array_merge( $records, $page_records );

			$total = isset( $body['total'] ) ? (int) $body['total'] : count( $records );
			if ( count( $page_records ) < $limit || count( $records ) >= $total ) {
				break; // Last page reached.
			}
			// Be polite to the API between pages.
			if ( $page + 1 < $max_pages ) {
				usleep( 300000 );
			}
		}
		return $records;
	}

	/**
	 * Peek at a source: return the first few raw records + the column names.
	 *
	 * @param array $source Source config.
	 * @param int   $n      Sample size.
	 * @return array|WP_Error [ 'records' => [...], 'columns' => [...] ]
	 */
	public function sample( $source, $n = 5 ) {
		$s          = $source;
		$s['limit'] = max( 1, min( 20, (int) $n ) );
		$s['max_pages'] = 1;
		$records    = $this->fetch( $s );
		if ( is_wp_error( $records ) ) {
			return $records;
		}
		$columns = array();
		foreach ( $records as $r ) {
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
