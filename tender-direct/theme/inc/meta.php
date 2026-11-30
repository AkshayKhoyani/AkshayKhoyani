<?php
/**
 * Tender meta boxes (admin editor UI) + save handler.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** All meta fields: key => [label, type, help]. */
function td_fields() {
	return array(
		'tender_id'         => array( 'Portal Tender ID', 'text', 'e.g. 2026_NHAI_123456_1 or GEM/2026/B/1234567' ),
		'reference_no'      => array( 'Reference / NIT No.', 'text', 'e.g. GOVT/NHAI/EXPR/2026/04' ),
		'tender_type'       => array( 'Tender Type', 'text', 'Works / Goods / Services / Consultancy / EOI / Auction' ),
		'portal_name'       => array( 'Portal', 'text', 'e.g. CPPP, GeM, IREPS, Gujarat nProcure, company website' ),
		'portal_url'        => array( 'Official Portal / Tender Page URL', 'text', '' ),
		'tender_doc_url'    => array( 'Official Tender Document (PDF) URL', 'text', 'Only a directly downloadable official PDF' ),
		'official_source_url' => array( 'Official Source Read', 'text', 'The official page/PDF the details were taken from' ),
		'org_name'          => array( 'Organisation Name', 'text', 'Full name of the issuing body' ),
		'is_verified'       => array( 'Verified organisation', 'checkbox', 'Show the green verified tick' ),
		'is_featured'       => array( 'Featured tender', 'checkbox', 'Highlight in listings' ),
		'estimated_value'   => array( 'Estimated Value (₹)', 'number', 'Numeric rupees, e.g. 45000000' ),
		'emd_value'         => array( 'EMD (₹)', 'number', 'Earnest Money Deposit in rupees' ),
		'document_fee'      => array( 'Document Fee (₹)', 'number', '0 = free details' ),
		'location_state'    => array( 'State', 'state', '' ),
		'location_city'     => array( 'City', 'text', '' ),
		'district'          => array( 'District', 'text', '' ),
		'area'              => array( 'Area', 'text', 'Urban or Rural' ),
		'publish_date'      => array( 'Publish Date', 'date', '' ),
		'prebid_date'       => array( 'Pre-Bid Meeting Date', 'date', 'Optional' ),
		'submission_deadline' => array( 'Submission Deadline', 'date', 'Drives the countdown & sorting' ),
		'deadline_time'     => array( 'Deadline Time (HH:MM, IST)', 'text', 'e.g. 15:00' ),
		'bid_opening_date'  => array( 'Bid Opening Date', 'date', '' ),
		'eligibility'       => array( 'Eligibility Criteria', 'textarea', 'One criterion per line' ),
		'documents_required'=> array( 'Documents Required', 'textarea', 'One document per line' ),
		'contact_email'     => array( 'Contact Email', 'text', '' ),
		'contact_phone'     => array( 'Contact Phone', 'text', '' ),
		'updated_note'      => array( 'Update Note', 'text', 'e.g. Updated on 2 Dec 2026: last date extended' ),
		'corrigendum'       => array( 'Corrigendum / Changes', 'textarea', 'One change per line' ),
		'award_info'        => array( 'Award Info', 'textarea', 'Filled when the tender is awarded' ),
		'downloads_count'   => array( 'Downloads count', 'number', 'Optional stat' ),
		'views_count'       => array( 'Views count', 'number', 'Optional stat' ),
		'bids_count'        => array( 'Bids count', 'number', 'Optional stat' ),
	);
}

function td_add_meta_boxes() {
	add_meta_box( 'td_tender_details', __( 'Tender Details', 'tenderdirect' ), 'td_render_meta_box', 'tender', 'normal', 'high' );
}
add_action( 'add_meta_boxes', 'td_add_meta_boxes' );

function td_render_meta_box( $post ) {
	wp_nonce_field( 'td_save_meta', 'td_meta_nonce' );
	echo '<style>.td-mb{display:grid;grid-template-columns:1fr 1fr;gap:14px 22px}.td-mb .full{grid-column:1/-1}.td-mb label{display:block;font-weight:600;margin-bottom:4px}.td-mb input[type=text],.td-mb input[type=number],.td-mb input[type=date],.td-mb select,.td-mb textarea{width:100%}.td-mb .desc{color:#787c82;font-size:12px;margin-top:2px}.td-mb textarea{min-height:110px}</style>';
	echo '<div class="td-mb">';
	foreach ( td_fields() as $key => $f ) {
		list( $label, $type, $help ) = $f;
		$val  = get_post_meta( $post->ID, '_td_' . $key, true );
		$full = in_array( $type, array( 'textarea' ), true ) ? ' full' : '';
		echo '<div class="td-field-wrap' . esc_attr( $full ) . '">';

		if ( 'checkbox' === $type ) {
			echo '<label><input type="checkbox" name="td_' . esc_attr( $key ) . '" value="1" ' . checked( $val, '1', false ) . '> ' . esc_html( $label ) . '</label>';
		} else {
			echo '<label for="td_' . esc_attr( $key ) . '">' . esc_html( $label ) . '</label>';
			switch ( $type ) {
				case 'textarea':
					echo '<textarea id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '">' . esc_textarea( $val ) . '</textarea>';
					break;
				case 'number':
					echo '<input type="number" step="1" id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '" value="' . esc_attr( $val ) . '">';
					break;
				case 'date':
					echo '<input type="date" id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '" value="' . esc_attr( $val ) . '">';
					break;
				case 'state':
					echo '<select id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '"><option value="">— Select —</option>';
					foreach ( td_states() as $st ) {
						echo '<option value="' . esc_attr( $st ) . '" ' . selected( $val, $st, false ) . '>' . esc_html( $st ) . '</option>';
					}
					echo '</select>';
					break;
				case 'status':
					echo '<select id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '">';
					foreach ( td_statuses() as $s ) {
						echo '<option value="' . esc_attr( $s ) . '" ' . selected( $val, $s, false ) . '>' . esc_html( $s ) . '</option>';
					}
					echo '</select>';
					break;
				default:
					echo '<input type="text" id="td_' . esc_attr( $key ) . '" name="td_' . esc_attr( $key ) . '" value="' . esc_attr( $val ) . '">';
			}
		}
		if ( $help ) {
			echo '<p class="desc">' . esc_html( $help ) . '</p>';
		}
		echo '</div>';
	}
	echo '</div>';
	echo '<p style="margin-top:14px;color:#787c82"><strong>Tip:</strong> set the <em>Org Type</em> and <em>Category</em> in the boxes on the right — those power the filters and per-type colours.</p>';
}

function td_save_meta( $post_id ) {
	if ( ! isset( $_POST['td_meta_nonce'] ) || ! wp_verify_nonce( $_POST['td_meta_nonce'], 'td_save_meta' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
		return;
	}
	if ( ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}

	foreach ( td_fields() as $key => $f ) {
		$type = $f[1];
		$name = 'td_' . $key;
		if ( 'checkbox' === $type ) {
			update_post_meta( $post_id, '_td_' . $key, isset( $_POST[ $name ] ) ? '1' : '' );
			continue;
		}
		if ( ! isset( $_POST[ $name ] ) ) {
			continue;
		}
		$raw = wp_unslash( $_POST[ $name ] );
		if ( 'textarea' === $type ) {
			$val = sanitize_textarea_field( $raw );
		} elseif ( 'number' === $type ) {
			$val = preg_replace( '/[^0-9.\-]/', '', $raw );
		} else {
			$val = sanitize_text_field( $raw );
		}
		update_post_meta( $post_id, '_td_' . $key, $val );
	}
}
add_action( 'save_post_tender', 'td_save_meta' );

/**
 * Admin list columns for quick scanning.
 */
function td_admin_columns( $cols ) {
	$new = array();
	foreach ( $cols as $k => $v ) {
		$new[ $k ] = $v;
		if ( 'title' === $k ) {
			$new['td_org']    = __( 'Organisation', 'tenderdirect' );
			$new['td_value']  = __( 'Value', 'tenderdirect' );
			$new['td_status'] = __( 'Status', 'tenderdirect' );
			$new['td_dead']   = __( 'Deadline', 'tenderdirect' );
		}
	}
	return $new;
}
add_filter( 'manage_tender_posts_columns', 'td_admin_columns' );

function td_admin_column_content( $col, $post_id ) {
	switch ( $col ) {
		case 'td_org':
			echo esc_html( td_meta( 'org_name', $post_id ) );
			$ot = td_get_org_type( $post_id );
			if ( $ot ) { echo ' <span style="color:#787c82">(' . esc_html( $ot ) . ')</span>'; }
			break;
		case 'td_value':
			echo wp_kses_post( td_format_inr( td_meta( 'estimated_value', $post_id ) ) );
			break;
		case 'td_status':
			echo esc_html( td_lifecycle_status( $post_id ) );
			break;
		case 'td_dead':
			echo esc_html( td_meta( 'submission_deadline', $post_id ) );
			break;
	}
}
add_action( 'manage_tender_posts_custom_column', 'td_admin_column_content', 10, 2 );
