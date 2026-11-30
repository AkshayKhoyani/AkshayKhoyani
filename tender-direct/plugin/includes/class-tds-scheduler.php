<?php
/**
 * WP-Cron scheduling for source fetches.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Scheduler {

	const HOOK       = 'tds_run_source';
	const HEARTBEAT  = 'tds_heartbeat';

	public static function init() {
		add_filter( 'cron_schedules', array( __CLASS__, 'add_schedules' ) );
		add_action( self::HOOK, array( __CLASS__, 'run_source_event' ), 10, 1 );
		add_action( self::HEARTBEAT, array( __CLASS__, 'heartbeat' ) );
		if ( ! wp_next_scheduled( self::HEARTBEAT ) ) {
			wp_schedule_event( time() + 300, 'daily', self::HEARTBEAT );
		}
	}

	/** Selectable schedules (label + interval seconds). */
	public static function schedules() {
		return array(
			'tds_15min' => array( 'label' => 'Every 15 minutes', 'interval' => 15 * MINUTE_IN_SECONDS ),
			'tds_hourly'=> array( 'label' => 'Hourly', 'interval' => HOUR_IN_SECONDS ),
			'tds_6h'    => array( 'label' => 'Every 6 hours', 'interval' => 6 * HOUR_IN_SECONDS ),
			'tds_12h'   => array( 'label' => 'Every 12 hours', 'interval' => 12 * HOUR_IN_SECONDS ),
			'daily'     => array( 'label' => 'Daily', 'interval' => DAY_IN_SECONDS ),
			'tds_weekly'=> array( 'label' => 'Weekly', 'interval' => WEEK_IN_SECONDS ),
		);
	}

	/**
	 * Register our custom intervals with WP-Cron.
	 *
	 * @param array $schedules Existing schedules.
	 * @return array
	 */
	public static function add_schedules( $schedules ) {
		foreach ( self::schedules() as $key => $def ) {
			if ( 'daily' === $key ) {
				continue; // Built-in.
			}
			$schedules[ $key ] = array(
				'interval' => $def['interval'],
				'display'  => $def['label'],
			);
		}
		return $schedules;
	}

	/** Schedule (or reschedule) a single source based on its config. */
	public static function schedule_source( $source ) {
		self::unschedule_source( $source['id'] );
		if ( empty( $source['enabled'] ) ) {
			return;
		}
		$recurrence = isset( $source['schedule'] ) ? $source['schedule'] : 'daily';
		if ( ! isset( self::schedules()[ $recurrence ] ) ) {
			$recurrence = 'daily';
		}
		wp_schedule_event( time() + 120, $recurrence, self::HOOK, array( $source['id'] ) );
	}

	/** Remove a source's scheduled event. */
	public static function unschedule_source( $source_id ) {
		$ts = wp_next_scheduled( self::HOOK, array( $source_id ) );
		while ( $ts ) {
			wp_unschedule_event( $ts, self::HOOK, array( $source_id ) );
			$ts = wp_next_scheduled( self::HOOK, array( $source_id ) );
		}
	}

	/** Reschedule every enabled source (activation / settings change). */
	public static function reschedule_all() {
		foreach ( TDS_Source::all() as $source ) {
			self::schedule_source( $source );
		}
	}

	/** Clear all our scheduled events (deactivation). */
	public static function unschedule_all() {
		foreach ( TDS_Source::all() as $source ) {
			self::unschedule_source( $source['id'] );
		}
		$hb = wp_next_scheduled( self::HEARTBEAT );
		if ( $hb ) {
			wp_unschedule_event( $hb, self::HEARTBEAT );
		}
	}

	/**
	 * Cron callback: run one source by id.
	 *
	 * @param string $source_id Source id.
	 */
	public static function run_source_event( $source_id ) {
		$source = TDS_Source::get( $source_id );
		if ( $source && ! empty( $source['enabled'] ) ) {
			TDS_Importer::run( $source );
		}
	}

	/** Daily safety net: make sure enabled sources are still scheduled. */
	public static function heartbeat() {
		foreach ( TDS_Source::enabled() as $source ) {
			if ( ! wp_next_scheduled( self::HOOK, array( $source['id'] ) ) ) {
				self::schedule_source( $source );
			}
		}
	}
}
