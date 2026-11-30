<?php
/**
 * Import run logger (custom table).
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Logger {

	/** @return string */
	public static function table() {
		global $wpdb;
		return $wpdb->prefix . 'tds_log';
	}

	/** Create the log table on activation. */
	public static function install() {
		global $wpdb;
		$table   = self::table();
		$charset = $wpdb->get_charset_collate();
		$sql     = "CREATE TABLE {$table} (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			ts DATETIME NOT NULL,
			source_id VARCHAR(40) NOT NULL DEFAULT '',
			source_name VARCHAR(191) NOT NULL DEFAULT '',
			level VARCHAR(10) NOT NULL DEFAULT 'info',
			message TEXT NULL,
			created INT NOT NULL DEFAULT 0,
			updated INT NOT NULL DEFAULT 0,
			skipped INT NOT NULL DEFAULT 0,
			errors INT NOT NULL DEFAULT 0,
			PRIMARY KEY (id),
			KEY source_id (source_id),
			KEY ts (ts)
		) {$charset};";
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta( $sql );
	}

	/**
	 * Write a log row.
	 *
	 * @param array $data { source_id, source_name, level, message, created, updated, skipped, errors }
	 */
	public static function add( $data ) {
		global $wpdb;
		$row = wp_parse_args(
			$data,
			array(
				'source_id'   => '',
				'source_name' => '',
				'level'       => 'info',
				'message'     => '',
				'created'     => 0,
				'updated'     => 0,
				'skipped'     => 0,
				'errors'      => 0,
			)
		);
		$row['ts'] = current_time( 'mysql' );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery
		$wpdb->insert(
			self::table(),
			$row,
			array( '%s', '%s', '%s', '%s', '%d', '%d', '%d', '%d', '%s' )
		);
		self::trim();
	}

	/**
	 * Get recent log rows.
	 *
	 * @param int $limit Rows.
	 * @return array
	 */
	public static function recent( $limit = 100 ) {
		global $wpdb;
		$limit = max( 1, min( 500, (int) $limit ) );
		// phpcs:ignore WordPress.DB
		return $wpdb->get_results( $wpdb->prepare( 'SELECT * FROM ' . self::table() . ' ORDER BY id DESC LIMIT %d', $limit ), ARRAY_A );
	}

	/** Keep the table from growing forever. */
	public static function trim( $keep = 1000 ) {
		global $wpdb;
		$table = self::table();
		// phpcs:ignore WordPress.DB
		$max = (int) $wpdb->get_var( "SELECT MAX(id) FROM {$table}" );
		if ( $max > $keep ) {
			// phpcs:ignore WordPress.DB
			$wpdb->query( $wpdb->prepare( "DELETE FROM {$table} WHERE id < %d", $max - $keep ) );
		}
	}

	/** Empty the log. */
	public static function clear() {
		global $wpdb;
		// phpcs:ignore WordPress.DB
		$wpdb->query( 'TRUNCATE TABLE ' . self::table() );
	}
}
