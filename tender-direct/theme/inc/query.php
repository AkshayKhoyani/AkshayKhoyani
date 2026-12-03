<?php
/**
 * Front-end filtering / sorting for tender listings.
 * GET params: q, org, cat, state, status, sort, minval, free.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Build tender listing query args from the current GET params.
 *
 * @param array $base Base args to merge into (e.g. paged).
 * @return array
 */
function td_listing_query_args( $base = array() ) {
	$args = array_merge( array(
		'post_type'      => 'tender',
		'post_status'    => 'publish',
		'posts_per_page' => 12,
	), $base );

	$tax  = array();
	$meta = array( 'relation' => 'AND' );

	if ( isset( $_GET['q'] ) && '' !== trim( wp_unslash( $_GET['q'] ) ) ) {
		$args['s'] = sanitize_text_field( wp_unslash( $_GET['q'] ) );
	}
	if ( ! empty( $_GET['org'] ) ) {
		$orgs  = array_map( 'sanitize_text_field', explode( ',', wp_unslash( $_GET['org'] ) ) );
		$tax[] = array( 'taxonomy' => 'org_type', 'field' => 'name', 'terms' => $orgs );
	}
	if ( ! empty( $_GET['cat'] ) ) {
		$tax[] = array( 'taxonomy' => 'tender_category', 'field' => 'name', 'terms' => sanitize_text_field( wp_unslash( $_GET['cat'] ) ) );
	}
	if ( $tax ) {
		if ( count( $tax ) > 1 ) { $tax['relation'] = 'AND'; }
		$args['tax_query'] = $tax;
	}

	if ( ! empty( $_GET['state'] ) ) {
		$meta[] = array( 'key' => '_td_location_state', 'value' => sanitize_text_field( wp_unslash( $_GET['state'] ) ), 'compare' => '=' );
	}
	$status = ! empty( $_GET['status'] ) ? sanitize_text_field( wp_unslash( $_GET['status'] ) ) : '';
	$today  = td_today_ist();
	if ( 'Closed' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '<', 'type' => 'DATE' );
	} elseif ( 'Closing Soon' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => array( $today, td_today_ist( 3 ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' );
	} elseif ( 'Awarded' === $status ) {
		$meta[] = array( 'key' => '_td_award_info', 'value' => '', 'compare' => '!=' );
	} elseif ( 'Open' === $status ) {
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => td_today_ist( 3 ), 'compare' => '>', 'type' => 'DATE' );
	} elseif ( empty( $base['td_include_closed'] ) ) {
		// Default listings show only tenders that can still be bid on.
		$meta[] = array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' );
	}
	unset( $args['td_include_closed'] );
	if ( ! empty( $_GET['area'] ) ) {
		$meta[] = array( 'key' => '_td_area', 'value' => sanitize_text_field( wp_unslash( $_GET['area'] ) ), 'compare' => '=' );
	}
	if ( ! empty( $_GET['minval'] ) ) {
		$meta[] = array( 'key' => '_td_estimated_value', 'value' => (float) $_GET['minval'], 'type' => 'NUMERIC', 'compare' => '>=' );
	}
	if ( ! empty( $_GET['free'] ) ) {
		// Only tenders whose document fee is stated as nil; an unknown fee is not "free".
		$meta[] = array( 'key' => '_td_document_fee', 'value' => '0', 'compare' => '=' );
	}
	if ( count( $meta ) > 1 ) { $args['meta_query'] = $meta; }

	$sort = ! empty( $_GET['sort'] ) ? sanitize_text_field( wp_unslash( $_GET['sort'] ) ) : 'deadline';
	switch ( $sort ) {
		case 'value_desc':
			$args['meta_key'] = '_td_estimated_value'; $args['orderby'] = 'meta_value_num'; $args['order'] = 'DESC'; break;
		case 'emd_asc':
			$args['meta_key'] = '_td_emd_value'; $args['orderby'] = 'meta_value_num'; $args['order'] = 'ASC'; break;
		case 'recently_posted':
			$args['orderby'] = 'date'; $args['order'] = 'DESC'; break;
		case 'deadline':
		default:
			$args['meta_key'] = '_td_submission_deadline'; $args['orderby'] = 'meta_value'; $args['order'] = 'ASC'; break;
	}
	return $args;
}

/** Should we filter this main query? */
function td_is_tender_listing( $query ) {
	if ( is_admin() || ! $query->is_main_query() ) { return false; }
	return ( $query->is_post_type_archive( 'tender' )
		|| $query->is_tax( 'org_type' )
		|| $query->is_tax( 'tender_category' )
		|| ( $query->is_home() && 'page' !== get_option( 'show_on_front' ) ) );
}

/** Apply shared args to the main query on listing pages. */
function td_filter_query( $query ) {
	if ( ! td_is_tender_listing( $query ) ) { return; }
	$args = td_listing_query_args();
	foreach ( $args as $k => $v ) {
		// On term archives keep the queried term's tax context intact.
		if ( 'tax_query' === $k && $query->is_tax() ) { continue; }
		if ( 'post_status' === $k && $query->is_tax() ) { continue; }
		$query->set( $k, $v );
	}
}
add_action( 'pre_get_posts', 'td_filter_query' );

/** Count published tenders for a given org type (for the selector chips). */
function td_org_count( $org = 'ALL' ) {
	if ( 'ALL' === $org ) {
		$counts = wp_count_posts( 'tender' );
		return (int) ( isset( $counts->publish ) ? $counts->publish : 0 );
	}
	$term = get_term_by( 'name', $org, 'org_type' );
	return $term && ! is_wp_error( $term ) ? (int) $term->count : 0;
}

/** Timestamp of the most recently modified published tender (0 when none). Cached 10 min. */
function td_last_update_ts() {
	$ts = get_transient( 'td_last_update_ts' );
	if ( false === $ts ) {
		$q  = get_posts( array( 'post_type' => 'tender', 'post_status' => 'publish', 'numberposts' => 1, 'orderby' => 'modified', 'order' => 'DESC', 'fields' => 'ids' ) );
		$ts = $q ? (int) get_post_modified_time( 'U', true, $q[0] ) : 0;
		set_transient( 'td_last_update_ts', $ts, 10 * MINUTE_IN_SECONDS );
	}
	return (int) $ts;
}

/** Published tenders whose deadline is today or later (IST). Cached 10 min. */
function td_open_count() {
	$n = get_transient( 'td_open_count' );
	if ( false === $n ) {
		$q = new WP_Query( array(
			'post_type' => 'tender', 'post_status' => 'publish', 'posts_per_page' => 1, 'fields' => 'ids',
			'meta_query' => array( array( 'key' => '_td_submission_deadline', 'value' => td_today_ist(), 'compare' => '>=', 'type' => 'DATE' ) ),
		) );
		$n = (int) $q->found_posts;
		set_transient( 'td_open_count', $n, 10 * MINUTE_IN_SECONDS );
	}
	return (int) $n;
}

/** Open-tender counts per state: array( state => count ). Cached 10 min. */
function td_state_counts() {
	$c = get_transient( 'td_state_counts' );
	if ( false === $c ) {
		global $wpdb;
		$rows = $wpdb->get_results( $wpdb->prepare(
			"SELECT s.meta_value AS st, COUNT(*) AS n FROM {$wpdb->posts} p
			 JOIN {$wpdb->postmeta} s ON s.post_id = p.ID AND s.meta_key = '_td_location_state'
			 JOIN {$wpdb->postmeta} d ON d.post_id = p.ID AND d.meta_key = '_td_submission_deadline'
			 WHERE p.post_type = 'tender' AND p.post_status = 'publish' AND d.meta_value >= %s
			 GROUP BY s.meta_value", td_today_ist() ) );
		$c = array();
		foreach ( $rows as $r ) { $c[ $r->st ] = (int) $r->n; }
		set_transient( 'td_state_counts', $c, 10 * MINUTE_IN_SECONDS );
	}
	return $c;
}

/**
 * Live totals for the homepage: sum of stated tender values of open tenders, how many have a value,
 * and how many tenders were added today (IST). Cached 10 min.
 */
function td_live_totals() {
	$t = get_transient( 'td_live_totals' );
	if ( false === $t ) {
		global $wpdb;
		$row = $wpdb->get_row( $wpdb->prepare(
			"SELECT COALESCE(SUM(CAST(v.meta_value AS DECIMAL(20,2))),0) AS total, COUNT(v.meta_value) AS n
			 FROM {$wpdb->posts} p
			 JOIN {$wpdb->postmeta} d ON d.post_id = p.ID AND d.meta_key = '_td_submission_deadline'
			 JOIN {$wpdb->postmeta} v ON v.post_id = p.ID AND v.meta_key = '_td_estimated_value' AND v.meta_value <> ''
			 WHERE p.post_type = 'tender' AND p.post_status = 'publish' AND d.meta_value >= %s", td_today_ist() ) );
		$today_start = ( new DateTime( td_today_ist() . ' 00:00:00', new DateTimeZone( 'Asia/Kolkata' ) ) )->getTimestamp();
		$today = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT COUNT(*) FROM {$wpdb->posts} WHERE post_type = 'tender' AND post_status = 'publish' AND post_date_gmt >= %s",
			gmdate( 'Y-m-d H:i:s', $today_start ) ) );
		$t = array( 'value' => (float) $row->total, 'with_value' => (int) $row->n, 'today' => $today );
		set_transient( 'td_live_totals', $t, 10 * MINUTE_IN_SECONDS );
	}
	return $t;
}

/** Drop the cached counters whenever a tender is saved. */
function td_flush_counters() {
	delete_transient( 'td_live_totals' );
	delete_transient( 'td_last_update_ts' );
	delete_transient( 'td_open_count' );
	delete_transient( 'td_state_counts' );
}
add_action( 'save_post_tender', 'td_flush_counters' );

/** URL for a state: its hub page when one exists, else the filtered archive. */
function td_state_url( $state ) {
	$hub = get_page_by_path( 'tenders-in-' . td_state_slug( $state ) );
	return $hub ? get_permalink( $hub ) : add_query_arg( 'state', $state, get_post_type_archive_link( 'tender' ) );
}

/** Small query helper for homepage / hub sections. */
function td_tender_query( $args ) {
	$base = array( 'post_type' => 'tender', 'post_status' => 'publish', 'posts_per_page' => 6, 'no_found_rows' => true );
	return new WP_Query( array_merge( $base, $args ) );
}
