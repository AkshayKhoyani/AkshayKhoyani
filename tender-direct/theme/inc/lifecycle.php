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

/** "5 min ago" / "2 hours ago" / "3 days ago". */
function td_rel_time( $ts, $now = null ) {
	$now = null === $now ? time() : $now;
	$d   = max( 0, $now - $ts );
	if ( $d < 60 ) {
		return 'just now';
	}
	if ( $d < 3600 ) {
		return floor( $d / 60 ) . ' min ago';
	}
	if ( $d < DAY_IN_SECONDS ) {
		$h = floor( $d / 3600 );
		return $h . ( 1 == $h ? ' hour ago' : ' hours ago' );
	}
	$days = floor( $d / DAY_IN_SECONDS );
	return $days . ( 1 == $days ? ' day ago' : ' days ago' );
}

/** URL slug for a state name: "Jammu & Kashmir" -> "jammu-kashmir". */
function td_state_slug( $state ) {
	return trim( preg_replace( '/[^a-z0-9]+/', '-', strtolower( str_replace( '&', ' ', $state ) ) ), '-' );
}

/** Countdown chip for a deadline date + optional time (IST). Returns array(text, class). */
function td_countdown_at( $deadline, $time, $now ) {
	$ts = td_deadline_ts( $deadline, $time );
	if ( ! $ts ) {
		return array( 'text' => '', 'class' => '' );
	}
	if ( $ts < $now ) {
		return array( 'text' => 'Closed', 'class' => 'closed' );
	}
	$tz    = new DateTimeZone( 'Asia/Kolkata' );
	$today = ( new DateTime( '@' . $now ) )->setTimezone( $tz )->format( 'Y-m-d' );
	$dday  = ( new DateTime( '@' . $ts ) )->setTimezone( $tz )->format( 'Y-m-d' );
	$days  = (int) ( ( strtotime( $dday ) - strtotime( $today ) ) / DAY_IN_SECONDS );
	if ( 0 === $days ) {
		return array( 'text' => 'Closes today', 'class' => 'urgent' );
	}
	$cls = $days <= 3 ? 'urgent' : ( $days <= 7 ? 'soon' : '' );
	return array( 'text' => $days . 'd left', 'class' => $cls );
}

/** Next 00:05 IST strictly after $now (UTC timestamp). */
function td_next_purge_ts( $now ) {
	$tz = new DateTimeZone( 'Asia/Kolkata' );
	$d  = ( new DateTime( '@' . $now ) )->setTimezone( $tz );
	$t  = new DateTime( $d->format( 'Y-m-d' ) . ' 00:05:00', $tz );
	if ( $t->getTimestamp() <= $now ) {
		$t->modify( '+1 day' );
	}
	return $t->getTimestamp();
}

/**
 * Cached pages carry a rendered status ("Open", "2d left") and listings hide closed tenders by date,
 * so the page cache is purged once a day just after midnight IST.
 */
function td_schedule_daily_purge() {
	if ( ! wp_next_scheduled( 'td_daily_purge' ) ) {
		wp_schedule_event( td_next_purge_ts( time() ), 'daily', 'td_daily_purge' );
	}
}
add_action( 'init', 'td_schedule_daily_purge' );
add_action( 'td_daily_purge', function () {
	do_action( 'litespeed_purge_all' );
	if ( function_exists( 'td_flush_counters' ) ) {
		td_flush_counters();
	}
} );

/** % of the bidding window already used (0 when the start is unknown, 100 once closed). */
function td_deadline_progress( $published, $deadline, $time, $now ) {
	$end = td_deadline_ts( $deadline, $time );
	if ( ! $end ) {
		return 0;
	}
	if ( $now >= $end ) {
		return 100;
	}
	$start = $published ? td_deadline_ts( $published, '00:00' ) : 0;
	if ( ! $start || $start >= $end ) {
		return 0;
	}
	return (int) max( 0, min( 100, round( 100 * ( $now - $start ) / ( $end - $start ) ) ) );
}

/** Crore figure for big totals: 254300000 -> "25.4", 123456789012 -> "12,346". */
function td_crore_number( $rupees ) {
	$cr = $rupees / 10000000;
	return $cr >= 100 ? number_format( round( $cr ) ) : rtrim( rtrim( number_format( $cr, 1 ), '0' ), '.' );
}

function td_crore_label( $rupees ) {
	return $rupees > 0 ? '₹' . td_crore_number( $rupees ) . ' Cr' : '₹0';
}
