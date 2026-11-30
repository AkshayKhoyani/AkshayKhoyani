<?php
/**
 * Helpers: org-type config, formatting, countdown, inline icons.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Organisation types (name => label, sub, icon). Names are the org_type term names.
 * Mirrored in engine/taxonomy.json; keep both in sync.
 */
function td_org_types() {
	return array(
		'Central Government'     => array( 'label' => 'Central Government',  'sub' => 'Ministries, Depts, Railways, Defence',    'icon' => 'landmark', 'slug' => 'government' ),
		'State Government'       => array( 'label' => 'State Government',    'sub' => 'State Depts, Boards & Corporations',      'icon' => 'landmark', 'slug' => 'state-government' ),
		'PSU'                    => array( 'label' => 'PSUs',                'sub' => 'Public Sector Undertakings (NTPC, ONGC)', 'icon' => 'factory', 'slug' => 'psu' ),
		'Bank'                   => array( 'label' => 'Banks & Financial',   'sub' => 'Public & Private Banks, NBFCs, Insurers', 'icon' => 'bank', 'slug' => 'bank' ),
		'Municipal'              => array( 'label' => 'Municipal Bodies',    'sub' => 'Corporations, Nagar Palikas, Dev. Authorities', 'icon' => 'city', 'slug' => 'municipal' ),
		'Panchayat / Rural'      => array( 'label' => 'Panchayat & Rural',   'sub' => 'Gram / Zila Panchayat, Block, DRDA',      'icon' => 'tree', 'slug' => 'panchayat-rural' ),
		'Pvt Ltd'                => array( 'label' => 'Pvt Ltd Companies',   'sub' => 'Private Enterprises, Infra & Startups',   'icon' => 'briefcase', 'slug' => 'pvt-ltd' ),
		'MNC'                    => array( 'label' => 'MNCs',                'sub' => 'Multinational Corporations',              'icon' => 'building', 'slug' => 'mnc' ),
		'Society'                => array( 'label' => 'Societies & NGOs',    'sub' => 'Co-operatives, Trusts & NGOs',            'icon' => 'users', 'slug' => 'society' ),
		'Education / Research'   => array( 'label' => 'Education & Research','sub' => 'Universities, IITs, Research Institutes',  'icon' => 'cap', 'slug' => 'education-research' ),
	);
}

/** Tender categories (seed the tender_category taxonomy). */
function td_categories() {
	return array(
		'IT & Software', 'Construction & Infra', 'Roads & Bridges', 'Water & Sanitation', 'Electrical',
		'Energy & Renewable', 'Healthcare & Medical', 'Railways', 'Defence & Security', 'Supply Chain & Freight',
		'Vehicles & Transport', 'Facility Management', 'Printing & Stationery', 'Education & Skill', 'Consulting & Services',
	);
}

/** Tender status options. */
function td_statuses() {
	return array( 'Open', 'Closing Soon', 'Closed', 'Awarded' );
}

/** Indian states (common) for the location dropdown. */
function td_states() {
	return array(
		'Andaman & Nicobar','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh',
		'Dadra & Nagar Haveli and Daman & Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu & Kashmir',
		'Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya',
		'Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura',
		'Uttar Pradesh','Uttarakhand','West Bengal','All India',
	);
}

/**
 * Format a rupee amount the Indian way (Cr / Lakh / grouped).
 */
function td_format_inr( $amount ) {
	$n = (float) $amount;
	if ( $n <= 0 ) {
		return '&mdash;';
	}
	if ( $n >= 10000000 ) {
		return '&#8377;' . td_trim_zeros( $n / 10000000 ) . ' Cr';
	}
	if ( $n >= 100000 ) {
		return '&#8377;' . td_trim_zeros( $n / 100000 ) . ' Lakh';
	}
	return '&#8377;' . td_indian_group( $n );
}

function td_trim_zeros( $num ) {
	return rtrim( rtrim( number_format( $num, 2 ), '0' ), '.' );
}

/** Indian digit grouping (##,##,###). */
function td_indian_group( $num ) {
	$num = (string) round( $num );
	$neg = '';
	if ( strpos( $num, '-' ) === 0 ) { $neg = '-'; $num = substr( $num, 1 ); }
	if ( strlen( $num ) <= 3 ) { return $neg . $num; }
	$last3 = substr( $num, -3 );
	$rest  = substr( $num, 0, -3 );
	$rest  = preg_replace( '/\B(?=(\d{2})+(?!\d))/', ',', $rest );
	return $neg . $rest . ',' . $last3;
}

/** Get a tender meta value. */
function td_meta( $key, $post_id = null ) {
	$post_id = $post_id ? $post_id : get_the_ID();
	return get_post_meta( $post_id, '_td_' . $key, true );
}

/** Primary org type term slug->label for a tender. */
function td_get_org_type( $post_id = null ) {
	$post_id = $post_id ? $post_id : get_the_ID();
	$terms   = get_the_terms( $post_id, 'org_type' );
	if ( $terms && ! is_wp_error( $terms ) ) {
		return $terms[0]->name;
	}
	return '';
}

/** Primary category label for a tender. */
function td_get_category( $post_id = null ) {
	$post_id = $post_id ? $post_id : get_the_ID();
	$terms   = get_the_terms( $post_id, 'tender_category' );
	if ( $terms && ! is_wp_error( $terms ) ) {
		return $terms[0]->name;
	}
	return '';
}

/**
 * Countdown chip data for a deadline (ISO date).
 * Returns array(text, class).
 */
function td_countdown( $deadline ) {
	if ( ! $deadline ) {
		return array( 'text' => '', 'class' => '' );
	}
	$now  = current_time( 'timestamp' );
	$ts   = strtotime( $deadline . ' 23:59:59' );
	$days = (int) floor( ( $ts - $now ) / DAY_IN_SECONDS );

	if ( $days < 0 ) {
		return array( 'text' => 'Closed', 'class' => 'urgent' );
	}
	if ( $days === 0 ) {
		return array( 'text' => 'Closes today', 'class' => 'urgent' );
	}
	if ( $days <= 3 ) {
		return array( 'text' => $days . 'd left', 'class' => 'urgent' );
	}
	if ( $days <= 7 ) {
		return array( 'text' => $days . 'd left', 'class' => 'soon' );
	}
	return array( 'text' => $days . 'd left', 'class' => '' );
}

/** Convert a stored textarea (one item per line) to an array. */
function td_lines_to_array( $text ) {
	$text = (string) $text;
	if ( '' === trim( $text ) ) {
		return array();
	}
	$lines = preg_split( '/\r\n|\r|\n/', $text );
	return array_values( array_filter( array_map( 'trim', $lines ) ) );
}

/**
 * Minimal inline SVG icon set (stroke, currentColor).
 */
function td_icon( $name, $size = 18 ) {
	$p = array(
		'landmark'  => '<path d="M3 22h18M6 18v-7m4 7v-7m4 7v-7m4 7v-7M2 11l10-7 10 7"/>',
		'factory'   => '<path d="M2 20h20M4 20V9l5 3V9l5 3V4h5v16"/>',
		'building'  => '<path d="M4 22V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v18M15 9h4a1 1 0 0 1 1 1v12M8 7h2m-2 4h2m-2 4h2"/>',
		'briefcase' => '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
		'users'     => '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
		'bank'      => '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6z"/>',
		'city'      => '<path d="M3 21h18M5 21V8l5-3v16M14 21V11h5v10M8 9h0m0 4h0m0 4h0"/>',
		'tree'      => '<path d="M12 22v-6M7 16h10l-5-12z"/>',
		'cap'       => '<path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5"/>',
		'grid'      => '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
		'check'     => '<path d="M20 6 9 17l-5-5"/>',
		'file'      => '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
		'shield'    => '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
		'clock'     => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
		'map'       => '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
		'mail'      => '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
		'phone'     => '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.6A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.5-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/>',
		'search'    => '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		'spark'     => '<path d="M12 2v6m0 8v6M2 12h6m8 0h6M5 5l3 3m8 8 3 3M19 5l-3 3M8 16l-3 3"/>',
		'sun'       => '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/>',
		'moon'      => '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
		'menu'      => '<path d="M3 12h18M3 6h18M3 18h18"/>',
		'print'     => '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',
		'download'  => '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
		'inbox'     => '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.4 5.5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.4-6.5A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.5z"/>',
	);
	$path = isset( $p[ $name ] ) ? $p[ $name ] : '';
	return '<svg width="' . (int) $size . '" height="' . (int) $size . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . $path . '</svg>';
}
