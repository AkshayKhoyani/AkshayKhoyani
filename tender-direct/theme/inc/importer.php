<?php
/**
 * Tender CSV importer + one-click sample loader.
 *
 * Tenders → Import Tenders.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=tender', __( 'Import Tenders', 'tenderdirect' ), __( 'Import / Sample Data', 'tenderdirect' ), 'manage_options', 'td-import', 'td_import_page' );
} );

/** Column list expected in the CSV (matches sample-tenders.csv). */
function td_import_columns() {
	return array(
		'title','reference_no','org_name','org_type','category','is_verified','is_featured',
		'estimated_value','emd_value','document_fee','location_state','location_city',
		'publish_date','prebid_date','submission_deadline','status','description',
		'eligibility','documents_required','contact_email','contact_phone',
		'downloads_count','views_count','bids_count',
	);
}

/**
 * Insert one tender from an associative row. Returns post ID or 0.
 */
function td_import_row( $row ) {
	$title = isset( $row['title'] ) ? trim( $row['title'] ) : '';
	if ( '' === $title ) {
		return 0;
	}

	$post_id = wp_insert_post( array(
		'post_type'    => 'tender',
		'post_status'  => 'publish',
		'post_title'   => sanitize_text_field( $title ),
		'post_content' => isset( $row['description'] ) ? wp_kses_post( $row['description'] ) : '',
	) );
	if ( is_wp_error( $post_id ) || ! $post_id ) {
		return 0;
	}

	// Taxonomies.
	if ( ! empty( $row['org_type'] ) ) {
		wp_set_object_terms( $post_id, sanitize_text_field( $row['org_type'] ), 'org_type' );
	}
	if ( ! empty( $row['category'] ) ) {
		wp_set_object_terms( $post_id, sanitize_text_field( $row['category'] ), 'tender_category' );
	}

	// Convert " | " separated lists back to newline textareas.
	$elig = isset( $row['eligibility'] ) ? str_replace( ' | ', "\n", $row['eligibility'] ) : '';
	$docs = isset( $row['documents_required'] ) ? str_replace( ' | ', "\n", $row['documents_required'] ) : '';

	$map = array(
		'reference_no'       => 'reference_no',
		'org_name'           => 'org_name',
		'is_verified'        => 'is_verified',
		'is_featured'        => 'is_featured',
		'estimated_value'    => 'estimated_value',
		'emd_value'          => 'emd_value',
		'document_fee'       => 'document_fee',
		'location_state'     => 'location_state',
		'location_city'      => 'location_city',
		'publish_date'       => 'publish_date',
		'prebid_date'        => 'prebid_date',
		'submission_deadline'=> 'submission_deadline',
		'status'             => 'status',
		'contact_email'      => 'contact_email',
		'contact_phone'      => 'contact_phone',
		'downloads_count'    => 'downloads_count',
		'views_count'        => 'views_count',
		'bids_count'         => 'bids_count',
	);
	foreach ( $map as $csv => $meta ) {
		if ( isset( $row[ $csv ] ) ) {
			update_post_meta( $post_id, '_td_' . $meta, sanitize_text_field( $row[ $csv ] ) );
		}
	}
	update_post_meta( $post_id, '_td_eligibility', sanitize_textarea_field( $elig ) );
	update_post_meta( $post_id, '_td_documents_required', sanitize_textarea_field( $docs ) );

	return $post_id;
}

/** Read a CSV file handle into rows keyed by header. */
function td_parse_csv( $handle ) {
	$rows   = array();
	$header = null;
	while ( ( $data = fgetcsv( $handle, 0, ',' ) ) !== false ) {
		if ( null === $header ) {
			$header = array_map( 'trim', $data );
			continue;
		}
		$row = array();
		foreach ( $header as $i => $col ) {
			$row[ $col ] = isset( $data[ $i ] ) ? $data[ $i ] : '';
		}
		$rows[] = $row;
	}
	return $rows;
}

function td_import_page() {
	$notice = '';

	// Handle sample load.
	if ( isset( $_POST['td_load_sample'] ) && check_admin_referer( 'td_import' ) ) {
		$file = TD_DIR . '/sample-tenders.csv';
		if ( file_exists( $file ) ) {
			$handle = fopen( $file, 'r' );
			$rows   = td_parse_csv( $handle );
			fclose( $handle );
			$count = 0;
			foreach ( $rows as $r ) {
				if ( td_import_row( $r ) ) { $count++; }
			}
			$notice = sprintf( __( 'Loaded %d sample tenders.', 'tenderdirect' ), $count );
		} else {
			$notice = __( 'sample-tenders.csv not found in the theme folder.', 'tenderdirect' );
		}
	}

	// Handle CSV upload.
	if ( isset( $_POST['td_do_import'] ) && check_admin_referer( 'td_import' ) && ! empty( $_FILES['td_csv']['tmp_name'] ) ) {
		$handle = fopen( $_FILES['td_csv']['tmp_name'], 'r' );
		if ( $handle ) {
			$rows  = td_parse_csv( $handle );
			fclose( $handle );
			$count = 0;
			foreach ( $rows as $r ) {
				if ( td_import_row( $r ) ) { $count++; }
			}
			$notice = sprintf( __( 'Imported %d tenders.', 'tenderdirect' ), $count );
		}
	}
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Import Tenders', 'tenderdirect' ); ?></h1>
		<?php if ( $notice ) : ?>
			<div class="notice notice-success"><p><?php echo esc_html( $notice ); ?></p></div>
		<?php endif; ?>

		<h2><?php esc_html_e( 'Quick start — load sample data', 'tenderdirect' ); ?></h2>
		<p><?php esc_html_e( 'Insert 9 ready-made demo tenders (across all five org types) so you can see the site working immediately. Safe to delete later.', 'tenderdirect' ); ?></p>
		<form method="post">
			<?php wp_nonce_field( 'td_import' ); ?>
			<?php submit_button( __( 'Load 9 sample tenders', 'tenderdirect' ), 'primary', 'td_load_sample' ); ?>
		</form>

		<hr>

		<h2><?php esc_html_e( 'Import your own CSV', 'tenderdirect' ); ?></h2>
		<p><?php esc_html_e( 'Upload a CSV with these columns (header row required):', 'tenderdirect' ); ?></p>
		<p><code style="display:block;padding:10px;background:#fff;border:1px solid #dcdcde;white-space:pre-wrap"><?php echo esc_html( implode( ', ', td_import_columns() ) ); ?></code></p>
		<p><?php esc_html_e( 'Multi-value fields (eligibility, documents_required) use " | " as the separator between items.', 'tenderdirect' ); ?></p>
		<form method="post" enctype="multipart/form-data">
			<?php wp_nonce_field( 'td_import' ); ?>
			<input type="file" name="td_csv" accept=".csv" required>
			<?php submit_button( __( 'Import CSV', 'tenderdirect' ), 'secondary', 'td_do_import' ); ?>
		</form>
	</div>
	<?php
}
