<?php
/**
 * Push intake — a secured REST endpoint the external AI crawler worker POSTs
 * structured tenders to. Records are run through the same Mapper + Importer as
 * every other source (classification, de-dup, review-queue), so nothing about
 * the WordPress side changes.
 *
 * Endpoint: POST /wp-json/tenderdirect/v1/ingest
 * Auth:     header  X-TDS-Secret: <secret>   (or JSON body { "secret": "..." })
 * Body:     { "tenders": [ { title, reference_no, org_name, org_type, category,
 *            estimated_value, emd_value, document_fee, location_state,
 *            location_city, publish_date, prebid_date, submission_deadline,
 *            status, eligibility, documents_required, contact_email,
 *            contact_phone, source_url }, ... ] }
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Intake {

	public static function init() {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	/** Intake settings. */
	public static function opts() {
		return wp_parse_args(
			get_option( 'tds_intake_opts', array() ),
			array(
				'enabled' => 0,
				'secret'  => '',
				'status'  => 'pending', // pending | draft | publish
			)
		);
	}

	/** Ensure a secret exists once intake is enabled. */
	public static function ensure_secret() {
		$o = self::opts();
		if ( empty( $o['secret'] ) ) {
			$o['secret'] = wp_generate_password( 40, false );
			update_option( 'tds_intake_opts', $o );
		}
		return $o['secret'];
	}

	public static function routes() {
		register_rest_route(
			'tenderdirect/v1',
			'/ingest',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'handle' ),
				'permission_callback' => '__return_true', // secret checked inside.
			)
		);
	}

	/**
	 * @param WP_REST_Request $req Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public static function handle( $req ) {
		$o = self::opts();
		if ( empty( $o['enabled'] ) ) {
			return new WP_Error( 'tds_intake_off', 'Intake is disabled.', array( 'status' => 403 ) );
		}
		$provided = $req->get_header( 'x-tds-secret' );
		if ( ! $provided ) {
			$body     = $req->get_json_params();
			$provided = is_array( $body ) && isset( $body['secret'] ) ? $body['secret'] : '';
		}
		if ( ! $o['secret'] || ! hash_equals( (string) $o['secret'], (string) $provided ) ) {
			return new WP_Error( 'tds_intake_auth', 'Bad or missing secret.', array( 'status' => 401 ) );
		}

		$body    = $req->get_json_params();
		$tenders = array();
		if ( isset( $body['tenders'] ) && is_array( $body['tenders'] ) ) {
			$tenders = $body['tenders'];
		} elseif ( isset( $body['title'] ) ) {
			$tenders = array( $body ); // single record.
		}
		if ( empty( $tenders ) ) {
			return new WP_Error( 'tds_intake_empty', 'No tenders in payload.', array( 'status' => 400 ) );
		}

		// A virtual source: identity map (records already use our field names).
		$source = self::virtual_source( $o, isset( $body['source_name'] ) ? $body['source_name'] : 'AI crawler' );

		$created = 0;
		$updated = 0;
		$skipped = 0;
		$errors  = 0;
		foreach ( $tenders as $record ) {
			if ( ! is_array( $record ) ) {
				$skipped++;
				continue;
			}
			$mapped = TDS_Mapper::map( $record, $source );
			if ( is_wp_error( $mapped ) ) {
				$skipped++;
				continue;
			}
			$res = TDS_Importer::upsert( $mapped, $source );
			if ( 'created' === $res ) {
				$created++;
			} elseif ( 'updated' === $res ) {
				$updated++;
			} else {
				$errors++;
			}
		}

		TDS_Logger::add(
			array(
				'source_id'   => 'intake',
				'source_name' => $source['name'],
				'level'       => $errors ? 'warn' : 'info',
				'message'     => sprintf( 'Intake: %d new, %d updated, %d skipped, %d errors (%d received).', $created, $updated, $skipped, $errors, count( $tenders ) ),
				'created'     => $created,
				'updated'     => $updated,
				'skipped'     => $skipped,
				'errors'      => $errors,
			)
		);

		return new WP_REST_Response(
			array(
				'ok'      => true,
				'created' => $created,
				'updated' => $updated,
				'skipped' => $skipped,
				'errors'  => $errors,
			),
			200
		);
	}

	/**
	 * Build the virtual source config used to normalise pushed records.
	 *
	 * @param array  $o    Intake opts.
	 * @param string $name Source name.
	 * @return array
	 */
	protected static function virtual_source( $o, $name ) {
		$map = array();
		foreach ( array_keys( tds_target_fields() ) as $t ) {
			$map[ $t ] = $t; // identity.
		}
		return array(
			'id'               => 'intake',
			'name'             => sanitize_text_field( $name ),
			'map'              => $map,
			'list_delimiter'   => '|',
			'default_org_type' => 'Government',
			'default_category' => 'Consulting & Services',
			'default_status'   => 'Open',
			'auto_publish'     => ( 'publish' === $o['status'] ),
			'new_status'       => $o['status'],
			'intake_status'    => $o['status'],
		);
	}
}
