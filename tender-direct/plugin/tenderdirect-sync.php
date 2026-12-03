<?php
/**
 * Plugin Name:       TenderDirect Sync
 * Plugin URI:        https://tenderdirect.in/
 * Description:        Auto-fetches tenders from official/open data sources (starting with India's data.gov.in OGD Platform) and imports them into the TenderDirect theme's Tender listings — on a schedule, with de-duplication and a review queue.
 * Version:           1.2.1
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Tradenest / TenderDirect
 * License:           GPL-2.0-or-later
 * Text Domain:       tenderdirect-sync
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'TDS_VERSION', '1.2.1' );
define( 'TDS_FILE', __FILE__ );
define( 'TDS_DIR', plugin_dir_path( __FILE__ ) );
define( 'TDS_URL', plugin_dir_url( __FILE__ ) );

require_once TDS_DIR . 'includes/helpers.php';
require_once TDS_DIR . 'includes/class-tds-logger.php';
require_once TDS_DIR . 'includes/class-tds-source.php';
require_once TDS_DIR . 'includes/interface-tds-adapter.php';
require_once TDS_DIR . 'includes/class-tds-adapter-ogd.php';
require_once TDS_DIR . 'includes/class-tds-adapter-json.php';
require_once TDS_DIR . 'includes/class-tds-mapper.php';
require_once TDS_DIR . 'includes/class-tds-importer.php';
require_once TDS_DIR . 'includes/class-tds-scheduler.php';
require_once TDS_DIR . 'includes/class-tds-submit.php';
require_once TDS_DIR . 'includes/class-tds-intake.php';

if ( is_admin() ) {
	require_once TDS_DIR . 'includes/admin/class-tds-admin.php';
	TDS_Admin::init();
}

TDS_Scheduler::init();
TDS_Submit::init();
TDS_Intake::init();

/**
 * Registered adapters. Filterable so more sources can be added later
 * (a paid scraper feed, your own worker, a CSV/RSS endpoint) with no core edits.
 *
 * @return array slug => [ 'label' => string, 'class' => string ]
 */
function tds_adapters() {
	$adapters = array(
		'ogd'  => array( 'label' => 'data.gov.in (OGD Platform API)', 'class' => 'TDS_Adapter_OGD' ),
		'json' => array( 'label' => 'Generic JSON / REST endpoint', 'class' => 'TDS_Adapter_JSON' ),
	);
	return apply_filters( 'tds_adapters', $adapters );
}

/**
 * Resolve an adapter instance for a source config.
 *
 * @param array $source Source config.
 * @return TDS_Adapter|WP_Error
 */
function tds_get_adapter( $source ) {
	$type     = isset( $source['adapter'] ) ? $source['adapter'] : 'ogd';
	$adapters = tds_adapters();
	if ( ! isset( $adapters[ $type ] ) || ! class_exists( $adapters[ $type ]['class'] ) ) {
		return new WP_Error( 'tds_no_adapter', sprintf( 'Unknown adapter "%s".', $type ) );
	}
	$class = $adapters[ $type ]['class'];
	return new $class();
}

/* ---------- Activation / deactivation ---------- */

function tds_activate() {
	TDS_Logger::install();
	// Ensure enabled sources are scheduled.
	TDS_Scheduler::reschedule_all();
	// Warn (softly) if the theme's tender CPT is not present yet.
	update_option( 'tds_activated_version', TDS_VERSION );
}
register_activation_hook( __FILE__, 'tds_activate' );

function tds_deactivate() {
	TDS_Scheduler::unschedule_all();
}
register_deactivation_hook( __FILE__, 'tds_deactivate' );

/**
 * Admin notice if the target Tender post type is missing (theme not active).
 */
function tds_theme_check_notice() {
	if ( post_type_exists( 'tender' ) ) {
		return;
	}
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	echo '<div class="notice notice-warning"><p><strong>TenderDirect Sync:</strong> the <code>tender</code> content type was not found. Activate the <strong>TenderDirect</strong> theme (or another plugin that registers a <code>tender</code> post type) so imported tenders have somewhere to go.</p></div>';
}
add_action( 'admin_notices', 'tds_theme_check_notice' );
