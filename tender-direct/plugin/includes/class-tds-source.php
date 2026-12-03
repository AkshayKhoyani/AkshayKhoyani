<?php
/**
 * Source configuration store (persisted in the `tds_sources` option).
 *
 * A source config array looks like:
 * [
 *   'id'          => 'src_abc123',
 *   'name'        => 'CPPP works (data.gov.in)',
 *   'enabled'     => true,
 *   'adapter'     => 'ogd',
 *   'resource_id' => 'xxxxxxxx-....',   // OGD
 *   'endpoint'    => 'https://...',     // JSON adapter
 *   'records_path'=> 'records',         // JSON adapter: where the array lives
 *   'api_key'     => '',                // blank = use global
 *   'filters'     => [ 'state' => 'Gujarat' ],
 *   'limit'       => 100,
 *   'max_pages'   => 5,
 *   'schedule'    => 'daily',
 *   'auto_publish'=> false,
 *   'default_org_type' => 'Government',
 *   'default_category' => 'Consulting & Services',
 *   'default_status'   => 'Open',
 *   'list_delimiter'   => '|',
 *   'map'         => [ target_field => source_column, ... ],
 * ]
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Source {

	const OPTION = 'tds_sources';

	/** @return array id => config */
	public static function all() {
		$sources = get_option( self::OPTION, array() );
		return is_array( $sources ) ? $sources : array();
	}

	/** @return array enabled configs only */
	public static function enabled() {
		return array_filter(
			self::all(),
			static function ( $s ) {
				return ! empty( $s['enabled'] );
			}
		);
	}

	/**
	 * @param string $id Source id.
	 * @return array|null
	 */
	public static function get( $id ) {
		$all = self::all();
		return isset( $all[ $id ] ) ? $all[ $id ] : null;
	}

	/**
	 * Insert or update a source. Generates an id if missing.
	 *
	 * @param array $config Source config.
	 * @return string Source id.
	 */
	public static function save( $config ) {
		$all = self::all();
		if ( empty( $config['id'] ) ) {
			$config['id'] = 'src_' . substr( md5( uniqid( '', true ) ), 0, 10 );
		}
		$all[ $config['id'] ] = $config;
		update_option( self::OPTION, $all, false );
		return $config['id'];
	}

	/**
	 * @param string $id Source id.
	 */
	public static function delete( $id ) {
		$all = self::all();
		if ( isset( $all[ $id ] ) ) {
			unset( $all[ $id ] );
			update_option( self::OPTION, $all, false );
		}
	}

	/** Global settings helpers. */
	public static function global_api_key() {
		if ( defined( 'TDS_OGD_API_KEY' ) && TDS_OGD_API_KEY ) {
			return TDS_OGD_API_KEY;
		}
		return (string) get_option( 'tds_global_api_key', '' );
	}

	/**
	 * Sanitize a raw form array into a clean source config.
	 *
	 * @param array $raw Raw $_POST-ish data.
	 * @return array
	 */
	public static function sanitize( $raw ) {
		$clean = array();
		$clean['id']          = isset( $raw['id'] ) ? sanitize_text_field( $raw['id'] ) : '';
		$clean['name']        = isset( $raw['name'] ) ? sanitize_text_field( $raw['name'] ) : 'Untitled source';
		$clean['enabled']     = ! empty( $raw['enabled'] );
		$clean['adapter']     = isset( $raw['adapter'] ) && isset( tds_adapters()[ $raw['adapter'] ] ) ? $raw['adapter'] : 'ogd';
		$clean['resource_id'] = isset( $raw['resource_id'] ) ? sanitize_text_field( $raw['resource_id'] ) : '';
		$clean['endpoint']    = isset( $raw['endpoint'] ) ? esc_url_raw( trim( $raw['endpoint'] ) ) : '';
		$clean['records_path'] = isset( $raw['records_path'] ) ? sanitize_text_field( $raw['records_path'] ) : 'records';
		$clean['api_key']     = isset( $raw['api_key'] ) ? sanitize_text_field( $raw['api_key'] ) : '';
		$clean['limit']       = isset( $raw['limit'] ) ? max( 1, min( 1000, (int) $raw['limit'] ) ) : 100;
		$clean['max_pages']   = isset( $raw['max_pages'] ) ? max( 1, min( 100, (int) $raw['max_pages'] ) ) : 5;
		$allowed_sched        = array_keys( TDS_Scheduler::schedules() );
		$clean['schedule']    = isset( $raw['schedule'] ) && in_array( $raw['schedule'], $allowed_sched, true ) ? $raw['schedule'] : 'daily';
		$clean['auto_publish'] = ! empty( $raw['auto_publish'] );
		$clean['default_org_type'] = ( isset( $raw['default_org_type'] ) && in_array( $raw['default_org_type'], tds_org_types(), true ) ) ? $raw['default_org_type'] : 'Government';
		$clean['default_category'] = ( isset( $raw['default_category'] ) && in_array( $raw['default_category'], tds_categories(), true ) ) ? $raw['default_category'] : 'Consulting & Services';
		$clean['default_status']   = ( isset( $raw['default_status'] ) && in_array( $raw['default_status'], tds_statuses(), true ) ) ? $raw['default_status'] : 'Open';
		$clean['list_delimiter']   = isset( $raw['list_delimiter'] ) && '' !== $raw['list_delimiter'] ? substr( sanitize_text_field( $raw['list_delimiter'] ), 0, 3 ) : '|';

		// Filters: array of key => value.
		$clean['filters'] = array();
		if ( ! empty( $raw['filters'] ) && is_array( $raw['filters'] ) ) {
			foreach ( $raw['filters'] as $k => $v ) {
				$k = sanitize_text_field( $k );
				$v = sanitize_text_field( $v );
				if ( '' !== $k && '' !== $v ) {
					$clean['filters'][ $k ] = $v;
				}
			}
		}

		// Field map: target => source column.
		$clean['map'] = array();
		$targets      = array_keys( tds_target_fields() );
		if ( ! empty( $raw['map'] ) && is_array( $raw['map'] ) ) {
			foreach ( $targets as $t ) {
				if ( ! empty( $raw['map'][ $t ] ) ) {
					$clean['map'][ $t ] = sanitize_text_field( $raw['map'][ $t ] );
				}
			}
		}
		return $clean;
	}
}
