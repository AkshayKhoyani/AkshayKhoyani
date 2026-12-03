<?php
/**
 * Admin screens for TenderDirect Sync.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Admin {

	const PAGE = 'tds-sync';

	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );

		// Form handlers (admin-post).
		add_action( 'admin_post_tds_save_source', array( __CLASS__, 'handle_save_source' ) );
		add_action( 'admin_post_tds_delete_source', array( __CLASS__, 'handle_delete_source' ) );
		add_action( 'admin_post_tds_save_settings', array( __CLASS__, 'handle_save_settings' ) );
		add_action( 'admin_post_tds_clear_logs', array( __CLASS__, 'handle_clear_logs' ) );

		// AJAX.
		add_action( 'wp_ajax_tds_test_fetch', array( __CLASS__, 'ajax_test_fetch' ) );
		add_action( 'wp_ajax_tds_run_now', array( __CLASS__, 'ajax_run_now' ) );
	}

	public static function menu() {
		$parent = post_type_exists( 'tender' ) ? 'edit.php?post_type=tender' : 'options-general.php';
		add_submenu_page(
			$parent,
			__( 'TenderDirect Auto-Sync', 'tenderdirect-sync' ),
			__( 'Auto-Sync (Fetch)', 'tenderdirect-sync' ),
			'manage_options',
			self::PAGE,
			array( __CLASS__, 'render' )
		);
	}

	public static function assets( $hook ) {
		if ( false === strpos( (string) $hook, self::PAGE ) ) {
			return;
		}
		wp_enqueue_style( 'tds-admin', TDS_URL . 'assets/admin.css', array(), TDS_VERSION );
		wp_enqueue_script( 'tds-admin', TDS_URL . 'assets/admin.js', array( 'jquery' ), TDS_VERSION, true );
		wp_localize_script(
			'tds-admin',
			'TDSAdmin',
			array(
				'ajax'  => admin_url( 'admin-ajax.php' ),
				'nonce' => wp_create_nonce( 'tds_ajax' ),
			)
		);
	}

	protected static function base_url( $args = array() ) {
		$base = post_type_exists( 'tender' )
			? admin_url( 'edit.php?post_type=tender&page=' . self::PAGE )
			: admin_url( 'options-general.php?page=' . self::PAGE );
		return add_query_arg( $args, $base );
	}

	/* ---------------- Router ---------------- */

	public static function render() {
		$tab = isset( $_GET['tab'] ) ? sanitize_key( $_GET['tab'] ) : 'sources'; // phpcs:ignore WordPress.Security.NonceVerification
		echo '<div class="wrap tds-wrap">';
		echo '<h1>' . esc_html__( 'TenderDirect Auto-Sync', 'tenderdirect-sync' ) . '</h1>';

		$tabs = array(
			'sources'  => __( 'Sources', 'tenderdirect-sync' ),
			'library'  => __( 'Source Library', 'tenderdirect-sync' ),
			'edit'     => __( 'Add / Edit', 'tenderdirect-sync' ),
			'logs'     => __( 'Logs', 'tenderdirect-sync' ),
			'settings' => __( 'Settings', 'tenderdirect-sync' ),
		);
		echo '<h2 class="nav-tab-wrapper">';
		foreach ( $tabs as $key => $label ) {
			$active = $tab === $key ? ' nav-tab-active' : '';
			echo '<a class="nav-tab' . esc_attr( $active ) . '" href="' . esc_url( self::base_url( array( 'tab' => $key ) ) ) . '">' . esc_html( $label ) . '</a>';
		}
		echo '</h2>';

		self::flash();

		switch ( $tab ) {
			case 'edit':
				self::render_edit();
				break;
			case 'library':
				self::render_library();
				break;
			case 'logs':
				self::render_logs();
				break;
			case 'settings':
				self::render_settings();
				break;
			default:
				self::render_sources();
		}
		echo '</div>';
	}

	protected static function flash() {
		if ( isset( $_GET['tds_msg'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html( wp_unslash( $_GET['tds_msg'] ) ) . '</p></div>'; // phpcs:ignore
		}
		if ( isset( $_GET['tds_err'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			echo '<div class="notice notice-error is-dismissible"><p>' . esc_html( wp_unslash( $_GET['tds_err'] ) ) . '</p></div>'; // phpcs:ignore
		}
	}

	/* ---------------- Sources list ---------------- */

	protected static function render_sources() {
		$sources = TDS_Source::all();
		echo '<p>' . esc_html__( 'Each source pulls tenders from an official/open feed on a schedule, de-duplicates them, and files them under your Tenders.', 'tenderdirect-sync' ) . ' <a href="' . esc_url( self::base_url( array( 'tab' => 'edit' ) ) ) . '" class="button button-primary">' . esc_html__( '+ Add source', 'tenderdirect-sync' ) . '</a></p>';

		if ( empty( $sources ) ) {
			echo '<div class="tds-empty"><p>' . esc_html__( 'No sources yet. Add one to start auto-fetching tenders.', 'tenderdirect-sync' ) . '</p></div>';
			return;
		}

		echo '<table class="widefat striped tds-table"><thead><tr>';
		echo '<th>' . esc_html__( 'Name', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Adapter', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Schedule', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Publishing', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Last run', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Next run', 'tenderdirect-sync' ) . '</th><th></th>';
		echo '</tr></thead><tbody>';

		$adapters = tds_adapters();
		foreach ( $sources as $s ) {
			$next = wp_next_scheduled( TDS_Scheduler::HOOK, array( $s['id'] ) );
			$last = get_option( 'tds_last_run_' . $s['id'], '' );
			echo '<tr>';
			echo '<td><strong>' . esc_html( $s['name'] ) . '</strong>' . ( empty( $s['enabled'] ) ? ' <span class="tds-pill tds-off">' . esc_html__( 'disabled', 'tenderdirect-sync' ) . '</span>' : ' <span class="tds-pill tds-on">' . esc_html__( 'active', 'tenderdirect-sync' ) . '</span>' ) . '</td>';
			echo '<td>' . esc_html( isset( $adapters[ $s['adapter'] ] ) ? $adapters[ $s['adapter'] ]['label'] : $s['adapter'] ) . '</td>';
			echo '<td>' . esc_html( isset( TDS_Scheduler::schedules()[ $s['schedule'] ] ) ? TDS_Scheduler::schedules()[ $s['schedule'] ]['label'] : $s['schedule'] ) . '</td>';
			echo '<td>' . ( ! empty( $s['auto_publish'] ) ? esc_html__( 'Auto-publish', 'tenderdirect-sync' ) : esc_html__( 'Review queue (draft)', 'tenderdirect-sync' ) ) . '</td>';
			echo '<td>' . ( $last ? esc_html( $last ) : '—' ) . '</td>';
			echo '<td>' . ( $next ? esc_html( human_time_diff( time(), $next ) . ' →' ) : '—' ) . '</td>';
			echo '<td class="tds-actions">';
			echo '<a class="button button-small" href="' . esc_url( self::base_url( array( 'tab' => 'edit', 'id' => $s['id'] ) ) ) . '">' . esc_html__( 'Edit', 'tenderdirect-sync' ) . '</a> ';
			echo '<button type="button" class="button button-small tds-run-now" data-id="' . esc_attr( $s['id'] ) . '">' . esc_html__( 'Run now', 'tenderdirect-sync' ) . '</button> ';
			$del = wp_nonce_url( admin_url( 'admin-post.php?action=tds_delete_source&id=' . $s['id'] ), 'tds_delete_' . $s['id'] );
			echo '<a class="button button-small button-link-delete" href="' . esc_url( $del ) . '" onclick="return confirm(\'Delete this source? Imported tenders are kept.\')">' . esc_html__( 'Delete', 'tenderdirect-sync' ) . '</a>';
			echo '</td></tr>';
		}
		echo '</tbody></table>';
		echo '<div class="tds-run-result" id="tds-run-result"></div>';
	}

	/* ---------------- Source library ---------------- */

	protected static function render_library() {
		echo '<p>' . esc_html__( 'Pick a provider to pre-fill a new source. Free/official sources are the legal default; paid providers cover what open data can\'t (notably private & MNC tenders). Paid entries are independent third parties — review their terms and licensing yourself.', 'tenderdirect-sync' ) . '</p>';

		$lib    = tds_source_library();
		$tiers  = array();
		foreach ( $lib as $p ) {
			$tiers[ $p['tier'] ][] = $p;
		}
		foreach ( $tiers as $tier => $items ) {
			echo '<h2>' . esc_html( $tier ) . '</h2>';
			echo '<div class="tds-lib-grid">';
			foreach ( $items as $p ) {
				$use = self::base_url( array( 'tab' => 'edit', 'preset' => $p['key'] ) );
				echo '<div class="tds-lib-card">';
				echo '<h3>' . esc_html( $p['name'] ) . '</h3>';
				echo '<p>' . esc_html( $p['notes'] ) . '</p>';
				echo '<a class="button button-primary" href="' . esc_url( $use ) . '">' . esc_html__( 'Use this', 'tenderdirect-sync' ) . '</a>';
				echo '</div>';
			}
			echo '</div>';
		}
		echo '<p class="description">' . esc_html__( 'After choosing one, you\'ll land on the Add form with the connection pre-filled. Paste your key, run Test fetch to see the columns, then map the fields.', 'tenderdirect-sync' ) . '</p>';
	}

	/* ---------------- Add / edit ---------------- */

	protected static function render_edit() {
		$id     = isset( $_GET['id'] ) ? sanitize_text_field( wp_unslash( $_GET['id'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$s      = $id ? TDS_Source::get( $id ) : null;
		$s      = $s ? $s : array();

		// Pre-fill from the Source Library for a brand-new source.
		$preset_note = '';
		if ( ! $id && isset( $_GET['preset'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			$pk = sanitize_key( wp_unslash( $_GET['preset'] ) );
			foreach ( tds_source_library() as $p ) {
				if ( $p['key'] === $pk ) {
					if ( empty( $s['name'] ) ) {
						$s['name'] = $p['name'];
					}
					$s['adapter']      = $p['adapter'];
					$s['endpoint']     = $p['endpoint'];
					$s['records_path'] = $p['records_path'];
					$preset_note       = $p['notes'];
					break;
				}
			}
		}
		if ( $preset_note ) {
			echo '<div class="notice notice-info inline"><p><strong>' . esc_html__( 'Preset loaded.', 'tenderdirect-sync' ) . '</strong> ' . esc_html( $preset_note ) . '</p></div>';
		}
		$get    = static function ( $k, $d = '' ) use ( $s ) {
			return isset( $s[ $k ] ) ? $s[ $k ] : $d;
		};
		$map    = isset( $s['map'] ) && is_array( $s['map'] ) ? $s['map'] : array();
		$filters = isset( $s['filters'] ) && is_array( $s['filters'] ) ? $s['filters'] : array();

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" class="tds-form" id="tds-source-form">';
		wp_nonce_field( 'tds_save_source', 'tds_nonce' );
		echo '<input type="hidden" name="action" value="tds_save_source">';
		echo '<input type="hidden" name="id" value="' . esc_attr( $get( 'id' ) ) . '">';

		echo '<table class="form-table" role="presentation"><tbody>';

		// Name + enabled.
		self::row( __( 'Source name', 'tenderdirect-sync' ), '<input type="text" name="name" class="regular-text" required value="' . esc_attr( $get( 'name' ) ) . '" placeholder="e.g. CPPP works — data.gov.in">' );
		self::row( __( 'Enabled', 'tenderdirect-sync' ), '<label><input type="checkbox" name="enabled" value="1" ' . checked( ! empty( $s['enabled'] ) || empty( $s ), true, false ) . '> ' . esc_html__( 'Fetch on schedule', 'tenderdirect-sync' ) . '</label>' );

		// Adapter.
		$adapter = $get( 'adapter', 'ogd' );
		$opts    = '';
		foreach ( tds_adapters() as $slug => $def ) {
			$opts .= '<option value="' . esc_attr( $slug ) . '" ' . selected( $adapter, $slug, false ) . '>' . esc_html( $def['label'] ) . '</option>';
		}
		self::row( __( 'Data source type', 'tenderdirect-sync' ), '<select name="adapter" id="tds-adapter">' . $opts . '</select><p class="description tds-adapter-desc"></p>' );

		echo '</tbody>';
		// OGD fields.
		echo '<tbody class="tds-when-ogd">';
		self::row( __( 'data.gov.in Resource ID', 'tenderdirect-sync' ), '<input type="text" name="resource_id" class="regular-text code" value="' . esc_attr( $get( 'resource_id' ) ) . '" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"><p class="description">' . esc_html__( 'Open a dataset on data.gov.in → API tab → copy the resource id from the URL. Find datasets at data.gov.in (search “tender”, “procurement”).', 'tenderdirect-sync' ) . '</p>' );
		echo '</tbody>';

		// JSON fields.
		echo '<tbody class="tds-when-json">';
		self::row( __( 'Endpoint URL', 'tenderdirect-sync' ), '<input type="url" name="endpoint" class="large-text code" value="' . esc_attr( $get( 'endpoint' ) ) . '" placeholder="https://example.com/tenders.json"><p class="description">' . esc_html__( 'Any endpoint returning JSON (a paid scraper feed, your own worker, an OCDS releases feed).', 'tenderdirect-sync' ) . '</p>' );
		self::row( __( 'Records path', 'tenderdirect-sync' ), '<input type="text" name="records_path" class="regular-text code" value="' . esc_attr( $get( 'records_path', 'records' ) ) . '" placeholder="records"><p class="description">' . esc_html__( 'Key that holds the array (records, results, data, releases). Blank if the response is a bare array.', 'tenderdirect-sync' ) . '</p>' );
		echo '</tbody>';

		// Shared: api key, limits, schedule.
		echo '<tbody>';
		self::row( __( 'API key (optional)', 'tenderdirect-sync' ), '<input type="text" name="api_key" class="regular-text code" value="' . esc_attr( $get( 'api_key' ) ) . '" placeholder="' . esc_attr__( 'blank = use global key in Settings', 'tenderdirect-sync' ) . '">' );
		self::row( __( 'Rows per request', 'tenderdirect-sync' ), '<input type="number" name="limit" min="1" max="1000" value="' . esc_attr( $get( 'limit', 100 ) ) . '" class="small-text"> &nbsp; ' . esc_html__( 'Max pages', 'tenderdirect-sync' ) . ' <input type="number" name="max_pages" min="1" max="100" value="' . esc_attr( $get( 'max_pages', 5 ) ) . '" class="small-text"><p class="description">' . esc_html__( 'Rows × pages caps how many records one run pulls.', 'tenderdirect-sync' ) . '</p>' );

		$sched_opts = '';
		foreach ( TDS_Scheduler::schedules() as $key => $def ) {
			$sched_opts .= '<option value="' . esc_attr( $key ) . '" ' . selected( $get( 'schedule', 'daily' ), $key, false ) . '>' . esc_html( $def['label'] ) . '</option>';
		}
		self::row( __( 'Fetch schedule', 'tenderdirect-sync' ), '<select name="schedule">' . $sched_opts . '</select>' );
		self::row( __( 'Publishing', 'tenderdirect-sync' ), '<label><input type="checkbox" name="auto_publish" value="1" ' . checked( ! empty( $s['auto_publish'] ), true, false ) . '> ' . esc_html__( 'Publish imported tenders immediately (unchecked = save as drafts for review)', 'tenderdirect-sync' ) . '</label>' );

		// Filters.
		$filter_rows = '';
		$fi          = 0;
		foreach ( $filters as $k => $v ) {
			$filter_rows .= self::filter_row( $fi, $k, $v );
			$fi++;
		}
		$filter_rows .= self::filter_row( $fi, '', '' );
		self::row( __( 'Filters (optional)', 'tenderdirect-sync' ), '<div id="tds-filters">' . $filter_rows . '</div><button type="button" class="button" id="tds-add-filter">' . esc_html__( '+ Add filter', 'tenderdirect-sync' ) . '</button><p class="description">' . esc_html__( 'Sent as filters[field]=value (OGD) or query args (JSON). e.g. state = Gujarat.', 'tenderdirect-sync' ) . '</p>' );

		echo '</tbody></table>';

		// Test fetch.
		echo '<h2>' . esc_html__( '1. Test fetch', 'tenderdirect-sync' ) . '</h2>';
		echo '<p>' . esc_html__( 'Pull a few live records to see the exact column names, then map them below.', 'tenderdirect-sync' ) . '</p>';
		echo '<p><button type="button" class="button button-secondary" id="tds-test-fetch">' . esc_html__( 'Test fetch (sample 5)', 'tenderdirect-sync' ) . '</button> <span class="spinner tds-spinner"></span></p>';
		echo '<div id="tds-test-out"></div>';

		// Field mapping.
		echo '<h2>' . esc_html__( '2. Map fields', 'tenderdirect-sync' ) . '</h2>';
		echo '<p>' . esc_html__( 'Type the source column name for each tender field. Title and Reference No. are required. Leave the rest blank if the source has no equivalent — org type & category are auto-classified from the title/org if unmapped.', 'tenderdirect-sync' ) . '</p>';
		echo '<datalist id="tds-columns"></datalist>';
		echo '<table class="widefat striped tds-map"><thead><tr><th>' . esc_html__( 'Tender field', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Source column', 'tenderdirect-sync' ) . '</th></tr></thead><tbody>';
		foreach ( tds_target_fields() as $target => $label ) {
			$val = isset( $map[ $target ] ) ? $map[ $target ] : '';
			echo '<tr><td><label for="tds-map-' . esc_attr( $target ) . '">' . esc_html( $label ) . '</label></td>';
			echo '<td><input list="tds-columns" id="tds-map-' . esc_attr( $target ) . '" type="text" class="regular-text code" name="map[' . esc_attr( $target ) . ']" value="' . esc_attr( $val ) . '"></td></tr>';
		}
		echo '</tbody></table>';

		// Defaults for unmapped classification.
		echo '<h2>' . esc_html__( '3. Defaults', 'tenderdirect-sync' ) . '</h2>';
		echo '<table class="form-table"><tbody>';
		self::row( __( 'Default org type', 'tenderdirect-sync' ), self::select( 'default_org_type', tds_org_types(), $get( 'default_org_type', 'Government' ) ) );
		self::row( __( 'Default category', 'tenderdirect-sync' ), self::select( 'default_category', tds_categories(), $get( 'default_category', 'Consulting & Services' ) ) );
		self::row( __( 'Default status', 'tenderdirect-sync' ), self::select( 'default_status', tds_statuses(), $get( 'default_status', 'Open' ) ) );
		self::row( __( 'List delimiter', 'tenderdirect-sync' ), '<input type="text" name="list_delimiter" class="small-text code" value="' . esc_attr( $get( 'list_delimiter', '|' ) ) . '"><p class="description">' . esc_html__( 'Splits eligibility / documents strings into list items.', 'tenderdirect-sync' ) . '</p>' );
		echo '</tbody></table>';

		echo '<p class="submit"><button type="submit" class="button button-primary button-hero">' . esc_html__( 'Save source', 'tenderdirect-sync' ) . '</button> <a class="button" href="' . esc_url( self::base_url( array( 'tab' => 'sources' ) ) ) . '">' . esc_html__( 'Cancel', 'tenderdirect-sync' ) . '</a></p>';
		echo '</form>';
	}

	protected static function filter_row( $i, $k, $v ) {
		return '<div class="tds-filter-row"><input type="text" name="filters_k[]" placeholder="field" value="' . esc_attr( $k ) . '" class="code"> = <input type="text" name="filters_v[]" placeholder="value" value="' . esc_attr( $v ) . '" class="code"></div>';
	}

	protected static function select( $name, $options, $current ) {
		$html = '<select name="' . esc_attr( $name ) . '">';
		foreach ( $options as $o ) {
			$html .= '<option value="' . esc_attr( $o ) . '" ' . selected( $current, $o, false ) . '>' . esc_html( $o ) . '</option>';
		}
		return $html . '</select>';
	}

	protected static function row( $label, $field ) {
		echo '<tr><th scope="row">' . esc_html( $label ) . '</th><td>' . $field . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput
	}

	/* ---------------- Logs ---------------- */

	protected static function render_logs() {
		$rows = TDS_Logger::recent( 100 );
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="margin:10px 0">';
		wp_nonce_field( 'tds_clear_logs', 'tds_nonce' );
		echo '<input type="hidden" name="action" value="tds_clear_logs">';
		echo '<button class="button" onclick="return confirm(\'Clear all logs?\')">' . esc_html__( 'Clear logs', 'tenderdirect-sync' ) . '</button></form>';

		if ( empty( $rows ) ) {
			echo '<p>' . esc_html__( 'No import runs logged yet.', 'tenderdirect-sync' ) . '</p>';
			return;
		}
		echo '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Time', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Source', 'tenderdirect-sync' ) . '</th><th></th><th>' . esc_html__( 'New', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Updated', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Skipped', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Errors', 'tenderdirect-sync' ) . '</th><th>' . esc_html__( 'Message', 'tenderdirect-sync' ) . '</th></tr></thead><tbody>';
		foreach ( $rows as $r ) {
			$cls = 'error' === $r['level'] ? 'tds-log-err' : ( 'warn' === $r['level'] ? 'tds-log-warn' : '' );
			echo '<tr class="' . esc_attr( $cls ) . '">';
			echo '<td>' . esc_html( $r['ts'] ) . '</td>';
			echo '<td>' . esc_html( $r['source_name'] ) . '</td>';
			echo '<td><span class="tds-pill tds-lvl-' . esc_attr( $r['level'] ) . '">' . esc_html( $r['level'] ) . '</span></td>';
			echo '<td>' . (int) $r['created'] . '</td><td>' . (int) $r['updated'] . '</td><td>' . (int) $r['skipped'] . '</td><td>' . (int) $r['errors'] . '</td>';
			echo '<td>' . esc_html( $r['message'] ) . '</td></tr>';
		}
		echo '</tbody></table>';
	}

	/* ---------------- Settings ---------------- */

	protected static function render_settings() {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( 'tds_save_settings', 'tds_nonce' );
		echo '<input type="hidden" name="action" value="tds_save_settings">';
		echo '<table class="form-table"><tbody>';
		$key      = get_option( 'tds_global_api_key', '' );
		$constant = defined( 'TDS_OGD_API_KEY' ) && TDS_OGD_API_KEY;
		$field    = '<input type="text" name="tds_global_api_key" class="regular-text code" value="' . esc_attr( $key ) . '" ' . ( $constant ? 'disabled' : '' ) . ' placeholder="data.gov.in API key">';
		$field   .= '<p class="description">' . ( $constant ? esc_html__( 'Set via the TDS_OGD_API_KEY constant in wp-config.php.', 'tenderdirect-sync' ) : esc_html__( 'Get a free key from data.gov.in → sign in → Profile → APIs. Used by any source that leaves its own key blank.', 'tenderdirect-sync' ) ) . '</p>';
		self::row( __( 'data.gov.in API key', 'tenderdirect-sync' ), $field );
		echo '</tbody></table>';

		// Front-end submission settings.
		$so = TDS_Submit::opts();
		echo '<h2>' . esc_html__( 'Front-end submissions', 'tenderdirect-sync' ) . '</h2>';
		echo '<p class="description">' . esc_html__( 'Let issuers (private companies, MNCs, banks, municipal & social bodies) post tenders directly. Put the shortcode', 'tenderdirect-sync' ) . ' <code>[tenderdirect_submit]</code> ' . esc_html__( 'on any page.', 'tenderdirect-sync' ) . '</p>';
		echo '<table class="form-table"><tbody>';
		self::row( __( 'Enable submissions', 'tenderdirect-sync' ), '<label><input type="checkbox" name="submit_enabled" value="1" ' . checked( ! empty( $so['enabled'] ), true, false ) . '> ' . esc_html__( 'Show the submission form where the shortcode appears', 'tenderdirect-sync' ) . '</label>' );
		self::row( __( 'Require login', 'tenderdirect-sync' ), '<label><input type="checkbox" name="submit_require_login" value="1" ' . checked( ! empty( $so['require_login'] ), true, false ) . '> ' . esc_html__( 'Only logged-in users can submit', 'tenderdirect-sync' ) . '</label>' );
		$ps = '<label><input type="radio" name="submit_default_status" value="pending" ' . checked( 'draft' !== $so['default_status'], true, false ) . '> ' . esc_html__( 'Pending review', 'tenderdirect-sync' ) . '</label> &nbsp; <label><input type="radio" name="submit_default_status" value="draft" ' . checked( 'draft' === $so['default_status'], true, false ) . '> ' . esc_html__( 'Draft', 'tenderdirect-sync' ) . '</label>';
		self::row( __( 'Submissions land as', 'tenderdirect-sync' ), $ps . '<p class="description">' . esc_html__( 'Either way they stay hidden until an editor publishes them.', 'tenderdirect-sync' ) . '</p>' );
		self::row( __( 'Notify email', 'tenderdirect-sync' ), '<input type="email" name="submit_notify_email" class="regular-text" value="' . esc_attr( $so['notify_email'] ) . '">' );
		self::row( __( 'Success message', 'tenderdirect-sync' ), '<input type="text" name="submit_success_msg" class="large-text" value="' . esc_attr( $so['success_msg'] ) . '">' );
		echo '</tbody></table>';

		// AI crawler intake (push endpoint).
		$io     = TDS_Intake::opts();
		$secret = $io['secret'] ? $io['secret'] : '(generated when you enable & save)';
		echo '<h2>' . esc_html__( 'AI crawler intake', 'tenderdirect-sync' ) . '</h2>';
		echo '<p class="description">' . esc_html__( 'Lets the external AI crawler worker push tenders in over REST. Endpoint:', 'tenderdirect-sync' ) . ' <code>' . esc_html( rest_url( 'tenderdirect/v1/ingest' ) ) . '</code></p>';
		echo '<table class="form-table"><tbody>';
		self::row( __( 'Enable intake', 'tenderdirect-sync' ), '<label><input type="checkbox" name="intake_enabled" value="1" ' . checked( ! empty( $io['enabled'] ), true, false ) . '> ' . esc_html__( 'Accept pushes from the crawler', 'tenderdirect-sync' ) . '</label>' );
		self::row( __( 'Shared secret', 'tenderdirect-sync' ), '<input type="text" class="regular-text code" value="' . esc_attr( $secret ) . '" readonly onclick="this.select()"> <label style="margin-left:8px"><input type="checkbox" name="intake_regen" value="1"> ' . esc_html__( 'Regenerate on save', 'tenderdirect-sync' ) . '</label><p class="description">' . esc_html__( 'Send this as the X-TDS-Secret header (or "secret" in the JSON body) from the worker.', 'tenderdirect-sync' ) . '</p>' );
		$sopts = '';
		foreach ( array( 'pending' => 'Pending review', 'draft' => 'Draft', 'publish' => 'Publish immediately' ) as $v => $lbl ) {
			$sopts .= '<option value="' . esc_attr( $v ) . '" ' . selected( $io['status'], $v, false ) . '>' . esc_html( $lbl ) . '</option>';
		}
		self::row( __( 'Pushed tenders land as', 'tenderdirect-sync' ), '<select name="intake_status">' . $sopts . '</select>' );
		echo '</tbody></table>';
		echo '<p class="submit"><button class="button button-primary">' . esc_html__( 'Save settings', 'tenderdirect-sync' ) . '</button></p>';
		echo '</form>';

		echo '<hr><h2>' . esc_html__( 'How it works', 'tenderdirect-sync' ) . '</h2>';
		echo '<ol class="tds-help">';
		echo '<li>' . esc_html__( 'Add a source, point it at a data.gov.in resource (or any JSON feed), and Test fetch to see the columns.', 'tenderdirect-sync' ) . '</li>';
		echo '<li>' . esc_html__( 'Map the columns to tender fields, choose review-queue or auto-publish, and pick a schedule.', 'tenderdirect-sync' ) . '</li>';
		echo '<li>' . esc_html__( 'WP-Cron fetches on schedule; new tenders are de-duplicated by reference number. Use “Run now” to import immediately.', 'tenderdirect-sync' ) . '</li>';
		echo '</ol>';
		echo '<p class="description">' . esc_html__( 'Tip: WP-Cron only fires on site traffic. For reliable timing, set a real server cron to hit wp-cron.php.', 'tenderdirect-sync' ) . '</p>';
	}

	/* ---------------- Handlers ---------------- */

	protected static function guard( $action ) {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Insufficient permissions.' );
		}
		check_admin_referer( $action, 'tds_nonce' );
	}

	protected static function redirect( $args ) {
		wp_safe_redirect( self::base_url( $args ) );
		exit;
	}

	public static function handle_save_source() {
		self::guard( 'tds_save_source' );
		$raw = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput

		// Rebuild filters from parallel arrays.
		$raw['filters'] = array();
		if ( ! empty( $raw['filters_k'] ) && is_array( $raw['filters_k'] ) ) {
			foreach ( $raw['filters_k'] as $i => $k ) {
				$v = isset( $raw['filters_v'][ $i ] ) ? $raw['filters_v'][ $i ] : '';
				if ( '' !== trim( $k ) ) {
					$raw['filters'][ trim( $k ) ] = $v;
				}
			}
		}

		$clean = TDS_Source::sanitize( $raw );
		if ( empty( $clean['map']['title'] ) || empty( $clean['map']['reference_no'] ) ) {
			// Allow saving without a reference map (auto-ref will kick in), but title is required.
			if ( empty( $clean['map']['title'] ) ) {
				self::redirect( array( 'tab' => 'edit', 'id' => $clean['id'], 'tds_err' => 'Please map at least the Title field.' ) );
			}
		}
		$id = TDS_Source::save( $clean );
		$saved = TDS_Source::get( $id );
		TDS_Scheduler::schedule_source( $saved );
		self::redirect( array( 'tab' => 'sources', 'tds_msg' => 'Source saved.' ) );
	}

	public static function handle_delete_source() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Insufficient permissions.' );
		}
		$id = isset( $_GET['id'] ) ? sanitize_text_field( wp_unslash( $_GET['id'] ) ) : '';
		check_admin_referer( 'tds_delete_' . $id );
		TDS_Scheduler::unschedule_source( $id );
		TDS_Source::delete( $id );
		delete_option( 'tds_last_run_' . $id );
		self::redirect( array( 'tab' => 'sources', 'tds_msg' => 'Source deleted.' ) );
	}

	public static function handle_save_settings() {
		self::guard( 'tds_save_settings' );
		if ( ! ( defined( 'TDS_OGD_API_KEY' ) && TDS_OGD_API_KEY ) ) {
			update_option( 'tds_global_api_key', sanitize_text_field( wp_unslash( $_POST['tds_global_api_key'] ?? '' ) ) );
		}
		$status = ( isset( $_POST['submit_default_status'] ) && 'draft' === $_POST['submit_default_status'] ) ? 'draft' : 'pending';
		update_option(
			'tds_submit_opts',
			array(
				'enabled'        => ! empty( $_POST['submit_enabled'] ) ? 1 : 0,
				'require_login'  => ! empty( $_POST['submit_require_login'] ) ? 1 : 0,
				'default_status' => $status,
				'notify_email'   => sanitize_email( wp_unslash( $_POST['submit_notify_email'] ?? get_option( 'admin_email' ) ) ),
				'success_msg'    => sanitize_text_field( wp_unslash( $_POST['submit_success_msg'] ?? '' ) ),
			)
		);
		// AI crawler intake.
		$io     = TDS_Intake::opts();
		$secret = $io['secret'];
		if ( ! empty( $_POST['intake_regen'] ) || ( ! empty( $_POST['intake_enabled'] ) && '' === $secret ) ) {
			$secret = wp_generate_password( 40, false );
		}
		$istatus = isset( $_POST['intake_status'] ) && in_array( $_POST['intake_status'], array( 'pending', 'draft', 'publish' ), true ) ? $_POST['intake_status'] : 'pending';
		update_option(
			'tds_intake_opts',
			array(
				'enabled' => ! empty( $_POST['intake_enabled'] ) ? 1 : 0,
				'secret'  => sanitize_text_field( $secret ),
				'status'  => $istatus,
			)
		);

		self::redirect( array( 'tab' => 'settings', 'tds_msg' => 'Settings saved.' ) );
	}


	public static function handle_clear_logs() {
		self::guard( 'tds_clear_logs' );
		TDS_Logger::clear();
		self::redirect( array( 'tab' => 'logs', 'tds_msg' => 'Logs cleared.' ) );
	}

	/* ---------------- AJAX ---------------- */

	protected static function ajax_guard() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => 'Insufficient permissions.' ) );
		}
		check_ajax_referer( 'tds_ajax', 'nonce' );
	}

	public static function ajax_test_fetch() {
		self::ajax_guard();
		$raw = wp_unslash( $_POST ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput

		$raw['filters'] = array();
		if ( ! empty( $raw['filters_k'] ) && is_array( $raw['filters_k'] ) ) {
			foreach ( $raw['filters_k'] as $i => $k ) {
				if ( '' !== trim( $k ) ) {
					$raw['filters'][ trim( $k ) ] = isset( $raw['filters_v'][ $i ] ) ? $raw['filters_v'][ $i ] : '';
				}
			}
		}
		$source  = TDS_Source::sanitize( $raw );
		$adapter = tds_get_adapter( $source );
		if ( is_wp_error( $adapter ) ) {
			wp_send_json_error( array( 'message' => $adapter->get_error_message() ) );
		}
		if ( ! method_exists( $adapter, 'sample' ) ) {
			wp_send_json_error( array( 'message' => 'This adapter has no sample mode.' ) );
		}
		$sample = $adapter->sample( $source, 5 );
		if ( is_wp_error( $sample ) ) {
			wp_send_json_error( array( 'message' => $sample->get_error_message() ) );
		}
		wp_send_json_success( $sample );
	}

	public static function ajax_run_now() {
		self::ajax_guard();
		$id     = isset( $_POST['id'] ) ? sanitize_text_field( wp_unslash( $_POST['id'] ) ) : '';
		$source = TDS_Source::get( $id );
		if ( ! $source ) {
			wp_send_json_error( array( 'message' => 'Source not found.' ) );
		}
		$summary = TDS_Importer::run( $source );
		wp_send_json_success( $summary );
	}
}
