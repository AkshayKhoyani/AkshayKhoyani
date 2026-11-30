<?php
/**
 * Structured data for tender pages: one @graph (WebPage + BreadcrumbList + FAQPage).
 * Single schema source: Rank Math's rich-snippet module stays off (see setup/site_setup.py).
 * Rank Math (when active) owns titles, meta descriptions and sitemaps.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** FAQ pairs from the rendered content: every <h3> after the FAQ <h2>, with the paragraph that follows. */
function td_faq_pairs( $html ) {
	$pos = stripos( $html, 'Frequently Asked Questions' );
	if ( false === $pos ) {
		return array();
	}
	$part = substr( $html, $pos );
	$end  = stripos( $part, '<h2', 10 );
	if ( false !== $end ) {
		$part = substr( $part, 0, $end );
	}
	preg_match_all( '#<h3[^>]*>(.*?)</h3>\s*<p[^>]*>(.*?)</p>#is', $part, $m, PREG_SET_ORDER );
	$out = array();
	foreach ( $m as $row ) {
		$out[] = array( trim( wp_strip_all_tags( $row[1] ) ), trim( wp_strip_all_tags( $row[2] ) ) );
	}
	return $out;
}

function td_seo_head() {
	if ( ! is_singular( 'tender' ) ) {
		return;
	}
	$id   = get_the_ID();
	$url  = get_permalink( $id );
	$desc = wp_strip_all_tags( get_the_excerpt() );
	if ( ! $desc ) {
		$desc = wp_trim_words( wp_strip_all_tags( get_the_content() ), 30, '…' );
	}
	if ( ! defined( 'WPSEO_VERSION' ) && ! class_exists( 'RankMath' ) ) {
		echo '<meta name="description" content="' . esc_attr( $desc ) . '">' . "\n";
	}

	$graph   = array();
	$graph[] = array_filter( array(
		'@type'         => 'WebPage',
		'@id'           => $url . '#webpage',
		'url'           => $url,
		'name'          => wp_strip_all_tags( get_the_title() ),
		'description'   => $desc,
		'datePublished' => get_the_date( 'c', $id ),
		'dateModified'  => get_the_modified_date( 'c', $id ),
		'about'         => array_filter( array( '@type' => 'Organization', 'name' => td_meta( 'org_name', $id ) ) ),
		'inLanguage'    => 'en-IN',
	) );

	$crumbs = array( array( 'Home', home_url( '/' ) ), array( 'Tenders', get_post_type_archive_link( 'tender' ) ) );
	$state  = td_meta( 'location_state', $id );
	if ( $state ) {
		$crumbs[] = array( $state . ' Tenders', add_query_arg( 'state', $state, get_post_type_archive_link( 'tender' ) ) );
	}
	$crumbs[] = array( wp_strip_all_tags( get_the_title() ), $url );
	$items    = array();
	foreach ( $crumbs as $i => $c ) {
		$items[] = array( '@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => $c[1] );
	}
	$graph[] = array( '@type' => 'BreadcrumbList', '@id' => $url . '#breadcrumb', 'itemListElement' => $items );

	$faq = td_faq_pairs( get_post_field( 'post_content', $id ) );
	if ( $faq ) {
		$q = array();
		foreach ( $faq as $pair ) {
			$q[] = array( '@type' => 'Question', 'name' => $pair[0], 'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $pair[1] ) );
		}
		$graph[] = array( '@type' => 'FAQPage', '@id' => $url . '#faq', 'mainEntity' => $q );
	}

	echo '<script type="application/ld+json">' . wp_json_encode( array( '@context' => 'https://schema.org', '@graph' => $graph ) ) . '</script>' . "\n";
}
add_action( 'wp_head', 'td_seo_head', 5 );
