<?php
/**
 * Turns normalized tender records into `tender` posts: de-dupes on the
 * reference number, sets the org_type / tender_category terms and all `_td_*`
 * meta, and records provenance for a link-back.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Importer {

	/**
	 * Run a full import for one source: fetch → map → upsert.
	 *
	 * @param array $source Source config.
	 * @return array Summary { created, updated, skipped, errors, message }
	 */
	public static function run( $source ) {
		$summary = array(
			'created' => 0,
			'updated' => 0,
			'skipped' => 0,
			'errors'  => 0,
			'message' => '',
		);

		if ( ! post_type_exists( 'tender' ) ) {
			$summary['errors']  = 1;
			$summary['message'] = 'The "tender" post type is not registered (activate the TenderDirect theme).';
			self::log( $source, 'error', $summary );
			return $summary;
		}

		$adapter = tds_get_adapter( $source );
		if ( is_wp_error( $adapter ) ) {
			$summary['errors']  = 1;
			$summary['message'] = $adapter->get_error_message();
			self::log( $source, 'error', $summary );
			return $summary;
		}

		$records = $adapter->fetch( $source );
		if ( is_wp_error( $records ) ) {
			$summary['errors']  = 1;
			$summary['message'] = $records->get_error_message();
			self::log( $source, 'error', $summary );
			return $summary;
		}

		foreach ( $records as $record ) {
			if ( ! is_array( $record ) ) {
				$summary['skipped']++;
				continue;
			}
			$mapped = TDS_Mapper::map( $record, $source );
			if ( is_wp_error( $mapped ) ) {
				$summary['skipped']++;
				continue;
			}
			$result = self::upsert( $mapped, $source );
			if ( 'created' === $result ) {
				$summary['created']++;
			} elseif ( 'updated' === $result ) {
				$summary['updated']++;
			} else {
				$summary['errors']++;
			}
		}

		$summary['message'] = sprintf(
			'%d new, %d updated, %d skipped, %d errors (%d records fetched).',
			$summary['created'],
			$summary['updated'],
			$summary['skipped'],
			$summary['errors'],
			count( $records )
		);
		self::log( $source, $summary['errors'] ? 'warn' : 'info', $summary );

		update_option( 'tds_last_run_' . $source['id'], current_time( 'mysql' ), false );
		return $summary;
	}

	/**
	 * Insert or update a single tender.
	 *
	 * @param array $t      Normalized tender fields.
	 * @param array $source Source config.
	 * @return string 'created' | 'updated' | 'error'
	 */
	public static function upsert( $t, $source ) {
		$existing = self::find_by_reference( $t['reference_no'] );

		$postarr = array(
			'post_type'    => 'tender',
			'post_title'   => $t['title'],
			'post_content' => $t['description'],
		);

		if ( $existing ) {
			$postarr['ID'] = $existing;
			// Never demote an already-published tender back to draft on refresh.
			$post_id = wp_update_post( $postarr, true );
			$status  = 'updated';
		} else {
			$new_status = ! empty( $source['new_status'] )
				? $source['new_status']
				: ( ! empty( $source['auto_publish'] ) ? 'publish' : 'draft' );
			$allowed = array( 'publish', 'pending', 'draft' );
			$postarr['post_status'] = in_array( $new_status, $allowed, true ) ? $new_status : 'draft';
			$post_id = wp_insert_post( $postarr, true );
			$status  = 'created';
		}

		if ( is_wp_error( $post_id ) || ! $post_id ) {
			return 'error';
		}

		// Taxonomies.
		if ( ! empty( $t['org_type'] ) ) {
			wp_set_object_terms( $post_id, $t['org_type'], 'org_type' );
		}
		if ( ! empty( $t['category'] ) ) {
			wp_set_object_terms( $post_id, $t['category'], 'tender_category' );
		}

		// Meta (`_td_*`), only writing non-empty values so refreshes don't wipe good data.
		foreach ( tds_meta_targets() as $key ) {
			if ( ! isset( $t[ $key ] ) ) {
				continue;
			}
			$val = $t[ $key ];
			if ( '' === $val && in_array( $key, array( 'is_verified', 'is_featured', 'downloads_count', 'views_count', 'bids_count' ), true ) ) {
				continue;
			}
			if ( '' === $val && ! $existing ) {
				// On create, still set required-ish fields; skip blank optionals.
				continue;
			}
			if ( '' === $val ) {
				continue;
			}
			if ( in_array( $key, array( 'eligibility', 'documents_required' ), true ) ) {
				update_post_meta( $post_id, '_td_' . $key, sanitize_textarea_field( $val ) );
			} else {
				update_post_meta( $post_id, '_td_' . $key, sanitize_text_field( $val ) );
			}
		}

		// Provenance.
		update_post_meta( $post_id, '_tds_source_id', sanitize_text_field( $source['id'] ) );
		update_post_meta( $post_id, '_tds_source_name', sanitize_text_field( $source['name'] ) );
		update_post_meta( $post_id, '_tds_imported_at', current_time( 'mysql' ) );
		if ( ! empty( $t['source_url'] ) ) {
			update_post_meta( $post_id, '_tds_source_url', esc_url_raw( $t['source_url'] ) );
		}

		return $status;
	}

	/**
	 * Find an existing tender by its reference number.
	 *
	 * @param string $reference Reference no.
	 * @return int Post ID or 0.
	 */
	public static function find_by_reference( $reference ) {
		if ( '' === (string) $reference ) {
			return 0;
		}
		$q = new WP_Query(
			array(
				'post_type'      => 'tender',
				'post_status'    => 'any',
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'no_found_rows'  => true,
				'meta_query'     => array(
					array(
						'key'   => '_td_reference_no',
						'value' => (string) $reference,
					),
				),
			)
		);
		return ! empty( $q->posts ) ? (int) $q->posts[0] : 0;
	}

	/**
	 * @param array  $source  Source config.
	 * @param string $level   info|warn|error
	 * @param array  $summary Run summary.
	 */
	protected static function log( $source, $level, $summary ) {
		TDS_Logger::add(
			array(
				'source_id'   => isset( $source['id'] ) ? $source['id'] : '',
				'source_name' => isset( $source['name'] ) ? $source['name'] : '',
				'level'       => $level,
				'message'     => isset( $summary['message'] ) ? $summary['message'] : '',
				'created'     => isset( $summary['created'] ) ? $summary['created'] : 0,
				'updated'     => isset( $summary['updated'] ) ? $summary['updated'] : 0,
				'skipped'     => isset( $summary['skipped'] ) ? $summary['skipped'] : 0,
				'errors'      => isset( $summary['errors'] ) ? $summary['errors'] : 0,
			)
		);
	}
}
