<?php
/**
 * Maps a raw source record onto normalized tender fields using a source's
 * field map, then cleans/classifies values so they fit the theme exactly.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Mapper {

	/**
	 * @param array $record Raw source record.
	 * @param array $source Source config.
	 * @return array|WP_Error Normalized [ target => value ]; WP_Error if title/ref missing.
	 */
	public static function map( $record, $source ) {
		$map   = isset( $source['map'] ) && is_array( $source['map'] ) ? $source['map'] : array();
		$delim = isset( $source['list_delimiter'] ) ? $source['list_delimiter'] : '|';
		$out   = array();

		foreach ( tds_target_fields() as $target => $label ) {
			$col = isset( $map[ $target ] ) ? $map[ $target ] : '';
			$out[ $target ] = '' !== $col ? tds_dig( $record, $col ) : '';
		}

		// Title is mandatory.
		$out['title'] = is_scalar( $out['title'] ) ? trim( wp_strip_all_tags( (string) $out['title'] ) ) : '';
		if ( '' === $out['title'] ) {
			return new WP_Error( 'tds_map_no_title', 'Record has no title after mapping.' );
		}

		// Reference number drives de-duplication; synthesize a stable one if absent.
		$out['reference_no'] = is_scalar( $out['reference_no'] ) ? trim( (string) $out['reference_no'] ) : '';
		if ( '' === $out['reference_no'] ) {
			$out['reference_no'] = 'AUTO-' . substr( md5( $out['title'] . '|' . self::scalar( $out['org_name'] ) ), 0, 12 );
		}

		// Description → plain-ish text (theme runs it through the_content).
		$out['description'] = self::scalar( $out['description'] );

		// Organisation name.
		$out['org_name'] = self::scalar( $out['org_name'] );

		// Org type: use mapped value if valid, else classify, else source default.
		$org_default = isset( $source['default_org_type'] ) ? $source['default_org_type'] : 'Government';
		$org_raw     = self::scalar( $out['org_type'] );
		if ( in_array( $org_raw, tds_org_types(), true ) ) {
			$out['org_type'] = $org_raw;
		} else {
			$hint            = trim( $org_raw . ' ' . $out['org_name'] );
			$out['org_type'] = tds_classify_org_type( $hint, $org_default );
		}

		// Category.
		$cat_default = isset( $source['default_category'] ) ? $source['default_category'] : 'Consulting & Services';
		$cat_raw     = self::scalar( $out['category'] );
		if ( in_array( $cat_raw, tds_categories(), true ) ) {
			$out['category'] = $cat_raw;
		} else {
			$hint            = trim( $cat_raw . ' ' . $out['title'] );
			$out['category'] = tds_classify_category( $hint, $cat_default );
		}

		// Money.
		$out['estimated_value'] = tds_parse_inr( $out['estimated_value'] );
		$out['emd_value']       = tds_parse_inr( $out['emd_value'] );
		$out['document_fee']    = '' === self::scalar( $out['document_fee'] ) ? '' : tds_parse_inr( $out['document_fee'] );

		// Dates.
		$out['publish_date']        = tds_parse_date( $out['publish_date'] );
		$out['prebid_date']         = tds_parse_date( $out['prebid_date'] );
		$out['submission_deadline'] = tds_parse_date( $out['submission_deadline'] );

		// Status.
		$status_raw = self::scalar( $out['status'] );
		$out['status'] = in_array( $status_raw, tds_statuses(), true )
			? $status_raw
			: ( isset( $source['default_status'] ) ? $source['default_status'] : 'Open' );

		// Lists.
		$out['eligibility']        = tds_to_lines( $out['eligibility'], $delim );
		$out['documents_required'] = tds_to_lines( $out['documents_required'], $delim );

		// Location / contact / stats — plain scalars.
		foreach ( array( 'location_state', 'location_city', 'contact_email', 'contact_phone' ) as $k ) {
			$out[ $k ] = self::scalar( $out[ $k ] );
		}
		$out['contact_email'] = $out['contact_email'] ? sanitize_email( $out['contact_email'] ) : '';

		// Source URL for link-back.
		$out['source_url'] = self::scalar( $out['source_url'] );
		if ( $out['source_url'] ) {
			$out['source_url'] = esc_url_raw( $out['source_url'] );
		}

		return $out;
	}

	/**
	 * Flatten a value to a trimmed scalar string.
	 *
	 * @param mixed $v Value.
	 * @return string
	 */
	protected static function scalar( $v ) {
		if ( is_array( $v ) ) {
			$v = implode( ', ', array_filter( array_map( 'strval', $v ), 'strlen' ) );
		}
		return is_scalar( $v ) ? trim( (string) $v ) : '';
	}
}
