<?php
/**
 * Lightweight SEO: per-tender JSON-LD. Plays nicely with Yoast/RankMath if present.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Emit meta description + JSON-LD on single tenders. */
function td_seo_head() {
	if ( ! is_singular( 'tender' ) ) {
		return;
	}
	$id   = get_the_ID();
	$desc = wp_strip_all_tags( get_the_excerpt() );
	if ( ! $desc ) {
		$desc = wp_trim_words( wp_strip_all_tags( get_the_content() ), 30, '…' );
	}

	// Only add a description tag if no SEO plugin is active.
	if ( ! defined( 'WPSEO_VERSION' ) && ! class_exists( 'RankMath' ) ) {
		echo '<meta name="description" content="' . esc_attr( $desc ) . '">' . "\n";
	}

	$data = array(
		'@context'    => 'https://schema.org',
		'@type'       => 'GovernmentService', // closest schema for a public procurement notice
		'name'        => wp_strip_all_tags( get_the_title() ),
		'description' => $desc,
		'url'         => get_permalink( $id ),
		'provider'    => array(
			'@type' => 'Organization',
			'name'  => td_meta( 'org_name', $id ),
		),
		'areaServed'  => trim( td_meta( 'location_city', $id ) . ' ' . td_meta( 'location_state', $id ) ),
		'category'    => td_get_category( $id ),
	);
	$deadline = td_meta( 'submission_deadline', $id );
	if ( $deadline ) {
		$data['availabilityEnds'] = $deadline;
	}

	echo '<script type="application/ld+json">' . wp_json_encode( array_filter( $data ) ) . '</script>' . "\n";
}
add_action( 'wp_head', 'td_seo_head', 5 );
