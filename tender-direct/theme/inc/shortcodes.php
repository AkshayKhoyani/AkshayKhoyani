<?php
/**
 * [td_hub state="Gujarat" org="PSU" category="Railways" status="Closing Soon" min_value="100000000" new_days="1" limit="24"]
 * Live grid of open tenders for hub pages (rendered at view time, so hubs never go stale).
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

function td_hub_query( $atts ) {
	$a = shortcode_atts( array( 'state' => '', 'org' => '', 'category' => '', 'status' => '', 'min_value' => '', 'new_days' => '', 'limit' => 24 ), $atts );
	$today = td_today_ist();
	$meta  = array( array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' ) );
	$tax   = array();
	$args  = array( 'posts_per_page' => max( 1, min( 60, (int) $a['limit'] ) ), 'meta_key' => '_td_submission_deadline', 'orderby' => 'meta_value', 'order' => 'ASC' );
	if ( $a['state'] ) {
		$meta[] = array( 'key' => '_td_location_state', 'value' => $a['state'] );
	}
	if ( 'Closing Soon' === $a['status'] ) {
		$meta[0] = array( 'key' => '_td_submission_deadline', 'value' => array( $today, td_today_ist( 3 ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' );
	}
	if ( $a['min_value'] ) {
		$meta[] = array( 'key' => '_td_estimated_value', 'value' => (float) $a['min_value'], 'compare' => '>=', 'type' => 'NUMERIC' );
		$args['meta_key'] = '_td_estimated_value';
		$args['orderby']  = 'meta_value_num';
		$args['order']    = 'DESC';
	}
	if ( $a['new_days'] ) {
		$args['date_query'] = array( array( 'after' => (int) $a['new_days'] . ' days ago' ) );
		$args['orderby']    = 'date';
		$args['order']      = 'DESC';
		unset( $args['meta_key'] );
	}
	if ( $a['org'] ) {
		$tax[] = array( 'taxonomy' => 'org_type', 'field' => 'name', 'terms' => $a['org'] );
	}
	if ( $a['category'] ) {
		$tax[] = array( 'taxonomy' => 'tender_category', 'field' => 'name', 'terms' => $a['category'] );
	}
	$args['meta_query'] = $meta;
	if ( $tax ) {
		$args['tax_query'] = $tax;
	}
	return td_tender_query( $args );
}

function td_hub_shortcode( $atts ) {
	$q = td_hub_query( (array) $atts );
	ob_start();
	if ( $q->have_posts() ) {
		echo '<div class="td-grid td-hub-grid">';
		while ( $q->have_posts() ) {
			$q->the_post();
			get_template_part( 'template-parts/tender-card' );
		}
		echo '</div>';
		wp_reset_postdata();
	} else {
		echo '<div class="td-empty"><h3>' . esc_html__( 'No open tenders here right now', 'tenderdirect' ) . '</h3><p>' .
			esc_html__( 'New tenders are added every few hours. Check back soon or browse all tenders.', 'tenderdirect' ) . '</p><a class="td-btn td-btn-primary" href="' .
			esc_url( get_post_type_archive_link( 'tender' ) ) . '">' . esc_html__( 'Browse all tenders', 'tenderdirect' ) . '</a></div>';
	}
	return ob_get_clean();
}
add_shortcode( 'td_hub', 'td_hub_shortcode' );
