<?php
/**
 * Shared helpers for TenderDirect Sync.
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Target fields we can map incoming data onto. Keys match the theme's `_td_*`
 * meta (plus the two special "content" targets: title and description, and the
 * two taxonomy targets: org_type and category).
 *
 * @return array key => label
 */
function tds_target_fields() {
	return array(
		'title'               => 'Title (post title) *',
		'reference_no'        => 'Reference No. * (used to de-duplicate)',
		'description'         => 'Description (post content)',
		'org_name'            => 'Organisation Name',
		'org_type'            => 'Org Type (Government / PSU / MNC / Pvt Ltd / Society)',
		'category'            => 'Category (one of the 8 theme categories)',
		'estimated_value'     => 'Estimated Value (₹)',
		'emd_value'           => 'EMD (₹)',
		'document_fee'        => 'Document Fee (₹)',
		'location_state'      => 'State',
		'location_city'       => 'City',
		'publish_date'        => 'Publish Date',
		'prebid_date'         => 'Pre-Bid Date',
		'submission_deadline' => 'Submission Deadline',
		'status'              => 'Status (Open / Closing Soon / Under Evaluation / Awarded / Draft)',
		'eligibility'         => 'Eligibility (list)',
		'documents_required'  => 'Documents Required (list)',
		'contact_email'       => 'Contact Email',
		'contact_phone'       => 'Contact Phone',
		'source_url'          => 'Source URL (link back to the original tender)',
	);
}

/** Meta fields that are stored as `_td_*` post meta (i.e. everything except title/description/org_type/category/source_url). */
function tds_meta_targets() {
	$skip = array( 'title', 'description', 'org_type', 'category', 'source_url' );
	return array_values( array_diff( array_keys( tds_target_fields() ), $skip ) );
}

/** Canonical org types (must match the theme's org_type terms). */
function tds_org_types() {
	return array( 'Government', 'PSU', 'MNC', 'Pvt Ltd', 'Society' );
}

/** Canonical categories (must match the theme's tender_category terms). */
function tds_categories() {
	return array(
		'IT & Software',
		'Construction & Infra',
		'Healthcare & Medical',
		'Defense & Aerospace',
		'Energy & Renewable',
		'Supply Chain & Freight',
		'Education & Skill',
		'Consulting & Services',
	);
}

/** Valid tender statuses (theme). */
function tds_statuses() {
	return array( 'Open', 'Closing Soon', 'Under Evaluation', 'Awarded', 'Draft' );
}

/** Indian states / UTs for the submission form's dropdown. */
function tds_states_list() {
	return array(
		'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
		'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
		'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
		'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
		'Andaman & Nicobar', 'Chandigarh', 'Dadra & Nagar Haveli and Daman & Diu', 'Delhi',
		'Jammu & Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry', 'All India',
	);
}

/**
 * Best-effort map of a free-text organisation string to one of the 5 org types.
 *
 * @param string $text    Raw value.
 * @param string $default Fallback if nothing matches.
 * @return string
 */
function tds_classify_org_type( $text, $default = 'Government' ) {
	$t = strtolower( (string) $text );
	if ( '' === trim( $t ) ) {
		return $default;
	}
	// Direct hits first.
	foreach ( tds_org_types() as $ot ) {
		if ( false !== strpos( $t, strtolower( $ot ) ) ) {
			return $ot;
		}
	}
	$rules = array(
		'PSU'        => array( 'psu', 'public sector', 'ntpc', 'ongc', 'bhel', 'gail', 'sail', 'coal india', 'ioc', 'hpcl', 'bpcl', 'nhpc', 'powergrid', 'railtel', 'bsnl', 'limited (govt' ),
		'Government' => array( 'ministry', 'department', 'govt', 'government', 'municipal', 'corporation', 'nagar', 'panchayat', 'directorate', 'commissioner', 'board', 'authority', 'nhai', 'cpwd', 'pwd', 'district', 'zilla', 'university', 'institute', 'aiims', 'cantonment' ),
		'MNC'        => array( 'pvt. ltd. (mnc', 'multinational', 'inc.', 'gmbh', 'plc' ),
		'Society'    => array( 'society', 'co-op', 'cooperative', 'sangh', 'trust', 'ngo', 'samiti', 'foundation' ),
		'Pvt Ltd'    => array( 'pvt', 'private limited', 'private ltd', 'llp', 'enterprise', 'industries', 'startup' ),
	);
	foreach ( $rules as $type => $needles ) {
		foreach ( $needles as $n ) {
			if ( false !== strpos( $t, $n ) ) {
				return $type;
			}
		}
	}
	return $default;
}

/**
 * Best-effort map of a free-text category/title to one of the 8 categories.
 *
 * @param string $text    Raw value (category and/or title).
 * @param string $default Fallback.
 * @return string
 */
function tds_classify_category( $text, $default = 'Consulting & Services' ) {
	$t = strtolower( (string) $text );
	if ( '' === trim( $t ) ) {
		return $default;
	}
	$rules = array(
		'IT & Software'          => array( 'software', ' it ', 'ict', 'computer', 'application', 'web ', 'portal', 'erp', 'cloud', 'data center', 'datacenter', 'network', 'cyber', 'digital', 'saas', 'server' ),
		'Construction & Infra'   => array( 'construction', 'building', 'road', 'bridge', 'highway', 'infrastructure', 'civil', 'works', 'expressway', 'flyover', 'metro', 'pipeline', 'drainage', 'sewer', 'renovation' ),
		'Healthcare & Medical'   => array( 'hospital', 'medical', 'health', 'drug', 'pharma', 'medicine', 'surgical', 'diagnostic', 'ambulance', 'clinic', 'ppe' ),
		'Defense & Aerospace'    => array( 'defence', 'defense', 'army', 'navy', 'air force', 'aerospace', 'missile', 'ordnance', 'weapon', 'ammunition', 'radar', 'military' ),
		'Energy & Renewable'     => array( 'solar', 'wind', 'power', 'energy', 'electric', 'renewable', 'pv ', 'transformer', 'grid', 'turbine', 'hydro', 'battery' ),
		'Supply Chain & Freight' => array( 'supply', 'logistics', 'transport', 'freight', 'warehouse', 'procurement of', 'delivery', 'fleet', 'cargo', 'storage' ),
		'Education & Skill'      => array( 'education', 'school', 'college', 'training', 'skill', 'university', 'scholarship', 'e-learning', 'academic', 'teacher' ),
	);
	foreach ( $rules as $cat => $needles ) {
		foreach ( $needles as $n ) {
			if ( false !== strpos( $t, $n ) ) {
				return $cat;
			}
		}
	}
	return $default;
}

/**
 * Parse a rupee-ish string ("Rs. 45,00,000", "4.5 Cr", "45 lakh") to integer rupees.
 *
 * @param mixed $raw Raw value.
 * @return string Integer rupees as string, or '' if not parseable.
 */
function tds_parse_inr( $raw ) {
	if ( is_numeric( $raw ) ) {
		return (string) (int) round( (float) $raw );
	}
	$s = strtolower( trim( (string) $raw ) );
	if ( '' === $s ) {
		return '';
	}
	$mult = 1;
	if ( preg_match( '/\bcr(ore)?\b/', $s ) ) {
		$mult = 10000000;
	} elseif ( preg_match( '/\bla(kh|c)s?\b/', $s ) ) {
		$mult = 100000;
	} elseif ( preg_match( '/\bk\b/', $s ) ) {
		$mult = 1000;
	}
	// Extract the first number (allow decimals, strip Indian comma grouping).
	$clean = preg_replace( '/[^0-9.]/', '', str_replace( ',', '', $s ) );
	if ( '' === $clean || ! is_numeric( $clean ) ) {
		return '';
	}
	return (string) (int) round( (float) $clean * $mult );
}

/**
 * Normalise a date string to Y-m-d (what the theme's date inputs store).
 *
 * @param mixed $raw Raw date.
 * @return string Y-m-d or '' if not parseable.
 */
function tds_parse_date( $raw ) {
	$s = trim( (string) $raw );
	if ( '' === $s ) {
		return '';
	}
	// Common Indian formats first: dd-mm-yyyy, dd/mm/yyyy.
	if ( preg_match( '#^(\d{1,2})[-/](\d{1,2})[-/](\d{4})#', $s, $m ) ) {
		return sprintf( '%04d-%02d-%02d', $m[3], $m[2], $m[1] );
	}
	$ts = strtotime( $s );
	return $ts ? gmdate( 'Y-m-d', $ts ) : '';
}

/**
 * Split a list-ish value into newline-separated text (theme stores lists this way).
 *
 * @param mixed  $raw       Raw value (string or array).
 * @param string $delimiter Delimiter for string input.
 * @return string
 */
function tds_to_lines( $raw, $delimiter = '|' ) {
	if ( is_array( $raw ) ) {
		$parts = $raw;
	} else {
		$s = (string) $raw;
		if ( '' === trim( $s ) ) {
			return '';
		}
		$delimiter = $delimiter ? $delimiter : '|';
		$parts     = explode( $delimiter, $s );
	}
	$parts = array_filter( array_map( 'trim', $parts ), 'strlen' );
	return implode( "\n", $parts );
}

/**
 * Read a dotted/bracketed path out of a nested array record.
 * Supports "a.b.c" and "a.0.b". Returns '' if missing.
 *
 * @param array  $record Data record.
 * @param string $path   Field path.
 * @return mixed
 */
function tds_dig( $record, $path ) {
	if ( '' === (string) $path ) {
		return '';
	}
	if ( is_array( $record ) && array_key_exists( $path, $record ) ) {
		return $record[ $path ];
	}
	$node = $record;
	foreach ( explode( '.', $path ) as $seg ) {
		if ( is_array( $node ) && array_key_exists( $seg, $node ) ) {
			$node = $node[ $seg ];
		} else {
			return '';
		}
	}
	return $node;
}

/**
 * A starting library of tender data providers — free/official and paid.
 * "Use" prefills the Add source form; you then paste your own key/endpoint.
 * Paid entries are independent third parties: review each provider's terms and
 * licensing yourself. Endpoints marked {PLACEHOLDER} must be completed by you.
 *
 * @return array
 */
function tds_source_library() {
	return array(
		// ---- Free / official ----
		array(
			'key'     => 'ogd',
			'tier'    => 'Free / official',
			'name'    => 'data.gov.in (OGD Platform)',
			'adapter' => 'ogd',
			'endpoint' => '',
			'records_path' => '',
			'notes'   => 'Official open-data API. Add a dataset Resource ID (from a dataset\'s API tab on data.gov.in) and a free API key. Best for government/PSU snapshot datasets.',
		),
		array(
			'key'     => 'ungm',
			'tier'    => 'Free / official',
			'name'    => 'UNGM / World Bank (UN & donor tenders)',
			'adapter' => 'json',
			'endpoint' => '',
			'records_path' => '',
			'notes'   => 'UN Global Marketplace aggregates UN, World Bank, UNICEF, WHO tenders (social/donor bodies). No open public API; feed it via a compliant export/worker that returns JSON. Registration at ungm.org is free.',
		),
		array(
			'key'     => 'ocds',
			'tier'    => 'Free / official',
			'name'    => 'Generic OCDS / your own worker',
			'adapter' => 'json',
			'endpoint' => 'https://YOUR-WORKER.example.com/tenders.json',
			'records_path' => 'releases',
			'notes'   => 'Any endpoint that returns JSON — an Open Contracting (OCDS) "releases" feed, or your own scraper worker output. Set Records path to the array key.',
		),
		// ---- Paid providers (licensed data / scraper APIs) ----
		array(
			'key'     => 'bidassist',
			'tier'    => 'Paid — licensed aggregator API',
			'name'    => 'BidAssist Tender API (govt + private, India + global)',
			'adapter' => 'json',
			'endpoint' => '{PASTE BIDASSIST API ENDPOINT}',
			'records_path' => '',
			'notes'   => 'Licensed data API covering government AND private/MNC tenders (the categories with no free feed). Contact BidAssist (contact@bidassist.com) for API access, then paste their endpoint here and your key in the API key field. Set Records path after a Test fetch. Cleanest paid route — you are licensing their data, not scraping.',
		),
		array(
			'key'     => 'apify_cppp',
			'tier'    => 'Paid — scraper API',
			'name'    => 'Apify — India eProcure (CPPP) tender actor',
			'adapter' => 'json',
			'endpoint' => 'https://api.apify.com/v2/acts/{ACTOR_ID}/run-sync-get-dataset-items?token={YOUR_APIFY_TOKEN}',
			'records_path' => '',
			'notes'   => 'Apify actors scrape CPPP/GeM/state/PSU and return a JSON array. Replace {ACTOR_ID} (from the actor\'s page, e.g. jungle_synthesizer~india-eprocure-tender-scraper) and {YOUR_APIFY_TOKEN}. Leave Records path blank (bare array). Metered per run.',
		),
		array(
			'key'     => 'parsebot',
			'tier'    => 'Paid — scraper API',
			'name'    => 'Parse.bot — tenders.gov.in JSON API',
			'adapter' => 'json',
			'endpoint' => '{PASTE PARSE.BOT ENDPOINT}',
			'records_path' => '',
			'notes'   => 'Structured JSON API over the CPPP/GePNIC ecosystem. Get your endpoint + key from parse.bot, paste the endpoint here and the key in the API key field.',
		),
	);
}
