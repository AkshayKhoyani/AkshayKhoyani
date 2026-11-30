<?php
/**
 * Structured data (single source – Rank Math's rich-snippet module stays off):
 *   every page: Organization + WebSite (SearchAction)
 *   tender: WebPage + BreadcrumbList + FAQPage;  home / archives / taxonomies / hub pages: CollectionPage + ItemList
 * Rank Math owns titles, descriptions, OG and sitemaps; listing-page titles are overridden here.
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
		$out[] = array(
			trim( html_entity_decode( wp_strip_all_tags( $row[1] ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) ),
			trim( html_entity_decode( wp_strip_all_tags( $row[2] ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) ),
		);
	}
	return $out;
}

/** Logo URL for schema / OG (uploaded once by setup; site icon as fallback). */
function td_logo_url() {
	$u = get_option( 'td_logo_url', '' );
	return $u ? $u : get_site_icon_url( 512 );
}

/** Organization + WebSite (with sitelinks search box) — emitted on every page. */
function td_site_graph() {
	$home = home_url( '/' );
	$org  = array(
		'@type' => 'Organization',
		'@id'   => $home . '#organization',
		'name'  => 'Tender Direct',
		'url'   => $home,
		'description' => 'Free tender information portal for India – Central & State Govt, PSU, Bank, Municipal, Panchayat, Pvt Ltd and MNC tenders from official sources.',
		'areaServed'  => 'IN',
	);
	$logo = td_logo_url();
	if ( $logo ) {
		$org['logo'] = array( '@type' => 'ImageObject', 'url' => $logo );
	}
	$site = array(
		'@type'           => 'WebSite',
		'@id'             => $home . '#website',
		'url'             => $home,
		'name'            => 'Tender Direct',
		'inLanguage'      => 'en-IN',
		'publisher'       => array( '@id' => $home . '#organization' ),
		'potentialAction' => array(
			'@type'       => 'SearchAction',
			'target'      => array( '@type' => 'EntryPoint', 'urlTemplate' => home_url( '/tender/' ) . '?q={search_term_string}' ),
			'query-input' => 'required name=search_term_string',
		),
	);
	return array( $org, $site );
}

/** CollectionPage + ItemList for listing pages. $items = array( array( name, url ), ... ). */
function td_collection_graph( $name, $url, $items ) {
	$list = array();
	foreach ( array_values( $items ) as $i => $it ) {
		$list[] = array( '@type' => 'ListItem', 'position' => $i + 1, 'name' => $it[0], 'url' => $it[1] );
	}
	return array(
		array( '@type' => 'CollectionPage', '@id' => $url . '#webpage', 'url' => $url, 'name' => $name, 'inLanguage' => 'en-IN',
			'isPartOf' => array( '@id' => home_url( '/' ) . '#website' ), 'mainEntity' => array( '@id' => $url . '#itemlist' ) ),
		array( '@type' => 'ItemList', '@id' => $url . '#itemlist', 'numberOfItems' => count( $list ), 'itemListElement' => $list ),
	);
}

/** Title for org-type / category archives. */
function td_tax_title( $name, $tax, $y = null ) {
	$y = $y ? $y : wp_date( 'Y' );
	if ( 'org_type' === $tax ) {
		return "{$name} Tenders {$y} – Latest Open {$name} Tenders in India";
	}
	return "{$name} Tenders {$y} – Latest Open Tenders in India";
}

function td_tax_desc( $name, $tax ) {
	if ( 'org_type' === $tax ) {
		return "Latest open {$name} tenders from all over India with value, EMD, last date, eligibility and official links. Free, updated every few hours.";
	}
	return "Latest open {$name} tenders in India – Govt, PSU, bank, municipal and private – with value, EMD, last date and official links. Free.";
}

/** Rank Math title / description overrides for listing pages. */
function td_rm_title( $title ) {
	if ( is_front_page() ) {
		return 'Tender Direct – Free Tenders from All Over India | Govt, PSU, Bank & Private';
	}
	if ( is_post_type_archive( 'tender' ) ) {
		return 'All Tenders in India ' . wp_date( 'Y' ) . ' – Latest Open Govt & Private Tenders | Tender Direct';
	}
	if ( is_tax( array( 'org_type', 'tender_category' ) ) ) {
		$t = get_queried_object();
		return td_tax_title( $t->name, $t->taxonomy ) . ' | Tender Direct';
	}
	return $title;
}
add_filter( 'rank_math/frontend/title', 'td_rm_title' );

function td_rm_desc( $desc ) {
	if ( is_front_page() ) {
		return 'Free tender details from all over India – Central & State Govt, PSU, bank, municipal, panchayat, Pvt Ltd and MNC tenders with value, EMD, last date and official links.';
	}
	if ( is_post_type_archive( 'tender' ) ) {
		return 'Browse all open tenders in India – filter by state, organisation, category, value and area. Value, EMD, last date and official links on every tender. Free.';
	}
	if ( is_tax( array( 'org_type', 'tender_category' ) ) ) {
		$t = get_queried_object();
		return td_tax_desc( $t->name, $t->taxonomy );
	}
	return $desc;
}
add_filter( 'rank_math/frontend/description', 'td_rm_desc' );

/** Default share image when a page has no featured image. */
function td_default_og_image() {
	if ( is_singular() && has_post_thumbnail() ) {
		return;
	}
	$img = get_option( 'td_og_image_url', '' );
	if ( $img ) {
		echo '<meta property="og:image" content="' . esc_url( $img ) . '">' . "\n";
		echo '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' . "\n";
		echo '<meta name="twitter:image" content="' . esc_url( $img ) . '">' . "\n";
	}
}
add_action( 'wp_head', 'td_default_og_image', 30 );

/** WebApplication node for a free tool page. */
function td_tool_app_schema( $name, $desc, $url ) {
	return array(
		'@type'               => 'WebApplication',
		'@id'                 => $url . '#app',
		'name'                => $name,
		'description'         => $desc,
		'url'                 => $url,
		'applicationCategory' => 'BusinessApplication',
		'operatingSystem'     => 'Any (web browser)',
		'isAccessibleForFree' => true,
		'offers'              => array( '@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'INR' ),
		'publisher'           => array( '@id' => home_url( '/' ) . '#organization' ),
	);
}

/** Items (name, url) of a WP_Query. */
function td_query_items( $q, $max = 30 ) {
	$out = array();
	foreach ( array_slice( $q->posts, 0, $max ) as $p ) {
		$out[] = array( wp_strip_all_tags( get_the_title( $p ) ), get_permalink( $p ) );
	}
	return $out;
}

function td_seo_head() {
	$graph = td_site_graph();
	if ( is_singular( 'tender' ) ) {
		$graph = array_merge( $graph, td_tender_graph( get_the_ID() ) );
	} elseif ( is_singular( 'tender_result' ) && function_exists( 'td_res_graph' ) ) {
		$graph = array_merge( $graph, td_res_graph( get_the_ID() ) );
	} elseif ( is_post_type_archive( 'tender_result' ) ) {
		global $wp_query;
		$graph = array_merge( $graph, td_collection_graph( 'Tender Results', get_post_type_archive_link( 'tender_result' ), td_query_items( $wp_query ) ) );
	} elseif ( is_front_page() ) {
		$q     = td_tender_query( array( 'posts_per_page' => 20, 'orderby' => 'date', 'order' => 'DESC' ) );
		$graph = array_merge( $graph, td_collection_graph( 'Latest tenders in India', home_url( '/' ), td_query_items( $q ) ) );
		if ( function_exists( 'td_home_faq_schema' ) ) {
			$graph[] = td_home_faq_schema();
		}
	} elseif ( is_post_type_archive( 'tender' ) || is_tax( array( 'org_type', 'tender_category' ) ) ) {
		global $wp_query;
		$name  = is_tax() ? get_queried_object()->name . ' Tenders' : 'All Tenders';
		$url   = is_tax() ? get_term_link( get_queried_object() ) : get_post_type_archive_link( 'tender' );
		$graph = array_merge( $graph, td_collection_graph( $name, $url, td_query_items( $wp_query ) ) );
	} elseif ( is_page() && has_shortcode( (string) get_post_field( 'post_content', get_the_ID() ), 'td_tool' ) ) {
		$content = (string) get_post_field( 'post_content', get_the_ID() );
		$graph[] = td_tool_app_schema( wp_strip_all_tags( get_the_title() ), wp_strip_all_tags( get_the_excerpt() ), get_permalink() );
		$faq     = td_faq_pairs( $content );
		if ( $faq ) {
			$q = array();
			foreach ( $faq as $pair ) {
				$q[] = array( '@type' => 'Question', 'name' => $pair[0], 'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $pair[1] ) );
			}
			$graph[] = array( '@type' => 'FAQPage', '@id' => get_permalink() . '#faq', 'mainEntity' => $q );
		}
	} elseif ( is_page() && has_shortcode( (string) get_post_field( 'post_content', get_the_ID() ), 'td_hub' ) ) {
		preg_match( '/\[td_hub([^\]]*)\]/', get_post_field( 'post_content', get_the_ID() ), $m );
		$q     = td_hub_query( shortcode_parse_atts( isset( $m[1] ) ? $m[1] : '' ) );
		$graph = array_merge( $graph, td_collection_graph( wp_strip_all_tags( get_the_title() ), get_permalink(), td_query_items( $q ) ) );
	}
	echo '<script type="application/ld+json">' . wp_json_encode( array( '@context' => 'https://schema.org', '@graph' => $graph ) ) . '</script>' . "\n";
}
add_action( 'wp_head', 'td_seo_head', 5 );

/** WebPage + BreadcrumbList + FAQPage for one tender. */
function td_tender_graph( $id ) {
	$url  = get_permalink( $id );
	$desc = wp_strip_all_tags( get_the_excerpt( $id ) );
	$graph   = array();
	$graph[] = array_filter( array(
		'@type'         => 'WebPage',
		'@id'           => $url . '#webpage',
		'url'           => $url,
		'name'          => wp_strip_all_tags( get_the_title( $id ) ),
		'description'   => $desc,
		'datePublished' => get_the_date( 'c', $id ),
		'dateModified'  => get_the_modified_date( 'c', $id ),
		'isPartOf'      => array( '@id' => home_url( '/' ) . '#website' ),
		'about'         => array_filter( array( '@type' => 'Organization', 'name' => td_meta( 'org_name', $id ) ) ),
		'primaryImageOfPage' => has_post_thumbnail( $id ) ? array( '@type' => 'ImageObject', 'url' => get_the_post_thumbnail_url( $id, 'full' ) ) : null,
		'inLanguage'    => 'en-IN',
		'breadcrumb'    => array( '@id' => $url . '#breadcrumb' ),
	) );
	$crumbs = array( array( 'Home', home_url( '/' ) ), array( 'Tenders', get_post_type_archive_link( 'tender' ) ) );
	$state  = td_meta( 'location_state', $id );
	if ( $state ) {
		$crumbs[] = array( $state . ' Tenders', td_state_url( $state ) );
	}
	$crumbs[] = array( wp_strip_all_tags( get_the_title( $id ) ), $url );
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
	return $graph;
}
