<?php
/**
 * Tender lifecycle: Open -> Closing Soon (<= 3 days) -> Closed (deadline passed), or Awarded.
 * Computed from the deadline in Asia/Kolkata, so it is always right without any content run.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Deadline as a UTC timestamp (end of day when no time is stored).
 */
function td_deadline_ts( $deadline, $time = '' ) {
	if ( ! $deadline ) {
		return 0;
	}
	$t  = preg_match( '/^\d{1,2}:\d{2}$/', (string) $time ) ? $time . ':00' : '23:59:59';
	$dt = date_create( $deadline . ' ' . $t, new DateTimeZone( 'Asia/Kolkata' ) );
	return $dt ? $dt->getTimestamp() : 0;
}

/**
 * Pure status function (testable).
 */
function td_lifecycle_status_at( $deadline, $time, $award, $now ) {
	if ( '' !== trim( (string) $award ) ) {
		return 'Awarded';
	}
	$ts = td_deadline_ts( $deadline, $time );
	if ( ! $ts ) {
		return 'Open';
	}
	if ( $ts < $now ) {
		return 'Closed';
	}
	return ( $ts - $now ) <= 3 * DAY_IN_SECONDS ? 'Closing Soon' : 'Open';
}

/** Lifecycle status of a tender post. */
function td_lifecycle_status( $post_id = null ) {
	$post_id = $post_id ? $post_id : get_the_ID();
	return td_lifecycle_status_at(
		get_post_meta( $post_id, '_td_submission_deadline', true ),
		get_post_meta( $post_id, '_td_deadline_time', true ),
		get_post_meta( $post_id, '_td_award_info', true ),
		time()
	);
}

/** Today's date (Y-m-d) in IST, for listing queries. */
function td_today_ist( $plus_days = 0 ) {
	$d = new DateTime( 'now', new DateTimeZone( 'Asia/Kolkata' ) );
	if ( $plus_days ) {
		$d->modify( '+' . (int) $plus_days . ' days' );
	}
	return $d->format( 'Y-m-d' );
}
