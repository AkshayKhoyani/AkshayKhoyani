<?php
/**
 * Free bidder tools: registry, [td_tool] / [td_tools_hub] shortcodes, and tender-page suggestions.
 * Each tool is a client-side script theme/tools/<slug>.js built on theme/tools/core.js (no server, no paid API).
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** slug => [ title, short description, icon, keywords that suggest it on a tender page ]. */
function td_tools() {
	return array(
		'emd-calculator'          => array( 'EMD & Performance Security Calculator', 'EMD, ePBG / performance security, MSE & startup exemption and bank-guarantee cost in one go.', 'shield', array( '*' ) ),
		'manpower-rate-calculator' => array( 'Manpower / Security / Housekeeping Rate Calculator', 'Per-person monthly rate with minimum wage, EPF, ESIC, bonus, leave, uniform, service charge and GST — flags rates below the statutory floor.', 'users', array( 'manpower', 'security', 'housekeeping', 'cleaning', 'sanitation', 'guard', 'outsourc', 'facility', 'attendant', 'driver', 'staff', 'Facility Management' ) ),
		'supply-bid-calculator'   => array( 'Supply Bid Price Calculator', 'Quote price from cost, GST, freight, insurance, installation, margin and the interest cost of late payment.', 'factory', array( 'supply', 'purchase', 'procurement', 'equipment', 'goods', 'Supply Chain & Freight', 'Printing & Stationery', 'Healthcare & Medical', 'IT & Software' ) ),
		'space-licence-fee-calculator' => array( 'Airport / Railway / Municipal Space Licence-Fee Calculator', 'Bid for shops, kiosks, parking or advertising space: licence fee with escalation, MAG vs revenue share, deposit and break-even sales.', 'building', array( 'licence', 'license', 'lease', 'kiosk', 'shop', 'outlet', 'parking', 'advertis', 'space', 'f&b', 'food & beverage', 'cafe', 'premises', 'rent' ) ),
		'road-work-cost-calculator' => array( 'Road & Civil Works Cost Calculator', 'Item-wise cost of material, labour and machinery with overheads, profit and GST — and how far your bid is above or below the estimate.', 'map', array( 'road', 'bridge', 'drain', 'culvert', 'pavement', 'bitumen', 'concrete', 'civil', 'cc road', 'kharanja', 'Roads & Bridges', 'Construction & Infra', 'Water & Sanitation' ) ),
		'building-cost-estimator' => array( 'Building Construction Cost Estimator', 'Quick plinth-area estimate and item-wise building cost with your local rates, overheads, profit and GST.', 'city', array( 'building', 'construction', 'hostel', 'school', 'hall', 'renovation', 'repair', 'flat', 'quarter', 'Construction & Infra' ) ),
		'l1-margin-check'         => array( 'L1 Bid Margin Check', 'See your profit at every discount below the estimate and the % below which your bid turns loss-making.', 'grid', array( '*' ) ),
		'gem-bid-price-check'     => array( 'GeM Bid Price & MSE Preference Check', 'Check your GeM price against L1, the MSE purchase-preference band (L1 + 15%) and reverse-auction steps.', 'check', array( 'gem/', 'gem bid', 'government e-marketplace' ) ),
		'bid-document-checklist'  => array( 'Bid Document Checklist & Annexure Templates', 'Never get rejected on paperwork: a ready checklist plus affidavit and undertaking formats in Hindi and English.', 'file', array( '*' ) ),
		'emd-refund-tracker'      => array( 'EMD / PBG Refund Tracker', 'Track every EMD and bank guarantee, get due-date reminders and auto-draft RTI / MSME Samadhaan letters for delayed refunds.', 'clock', array( '*' ) ),
		'tender-eligibility-checker' => array( 'Tender Eligibility Checker', 'Enter the tender\'s turnover, experience and certificate conditions and your own — get go / no-go and the missing documents.', 'cap', array( '*' ) ),
	);
}

function td_tool_url( $slug ) {
	return home_url( '/tools/' . $slug . '/' );
}

/** [td_tool slug="..."] — mount point + scripts for one tool. */
function td_tool_shortcode( $atts ) {
	$a     = shortcode_atts( array( 'slug' => '' ), $atts );
	$tools = td_tools();
	if ( ! isset( $tools[ $a['slug'] ] ) ) {
		return '';
	}
	wp_enqueue_style( 'td-tools', TD_URI . '/tools/tools.css', array(), TD_VERSION );
	wp_enqueue_style( 'td-tools-extra', TD_URI . '/tools/tools-extra.css', array( 'td-tools' ), TD_VERSION );
	wp_enqueue_script( 'td-tools-core', TD_URI . '/tools/core.js', array(), TD_VERSION, true );
	wp_enqueue_script( 'td-tool-' . $a['slug'], TD_URI . '/tools/' . $a['slug'] . '.js', array( 'td-tools-core' ), TD_VERSION, true );
	return '<div class="tt-app" id="td-tool" data-tool="' . esc_attr( $a['slug'] ) . '"><noscript>Please enable JavaScript to use this calculator.</noscript></div>';
}
add_shortcode( 'td_tool', 'td_tool_shortcode' );

/** Tool groups for the hub and card colours: key => [label, one-line purpose, colour class, slugs]. */
function td_tool_groups() {
	return array(
		'price' => array( 'Price your bid', 'Work out a rate that wins and still makes money.', 'g-orange', array( 'supply-bid-calculator', 'manpower-rate-calculator', 'road-work-cost-calculator', 'building-cost-estimator', 'space-licence-fee-calculator' ) ),
		'win'   => array( 'Win at L1 & on GeM', 'Check how low you can go and where you stand against L1.', 'g-green', array( 'l1-margin-check', 'gem-bid-price-check' ) ),
		'money' => array( 'EMD & bank guarantees', 'Know the deposit you need and get your money back on time.', 'g-blue', array( 'emd-calculator', 'emd-refund-tracker' ) ),
		'docs'  => array( 'Eligibility & paperwork', 'Check if you qualify and never miss a document.', 'g-purple', array( 'tender-eligibility-checker', 'bid-document-checklist' ) ),
	);
}

/** Group key of a tool ('price' when unknown). */
function td_tool_group_of( $slug ) {
	foreach ( td_tool_groups() as $k => $g ) {
		if ( in_array( $slug, $g[3], true ) ) {
			return $k;
		}
	}
	return 'price';
}

/** One tool card. */
function td_tool_card( $slug ) {
	$tools = td_tools();
	if ( ! isset( $tools[ $slug ] ) ) {
		return '';
	}
	$t   = $tools[ $slug ];
	$g   = td_tool_groups()[ td_tool_group_of( $slug ) ];
	$kw  = strtolower( $t[0] . ' ' . $t[1] . ' ' . implode( ' ', array_diff( $t[3], array( '*' ) ) ) );
	return '<a class="tt-card ' . esc_attr( $g[2] ) . '" href="' . esc_url( td_tool_url( $slug ) ) . '" data-kw="' . esc_attr( $kw ) . '">'
		. '<span class="tt-card-top"><span class="tt-ico">' . td_icon( $t[2], 22 ) . '</span><span class="tt-tag">' . esc_html( $g[0] ) . '</span></span>'
		. '<b class="tt-name">' . esc_html( $t[0] ) . '</b>'
		. '<span class="tt-desc">' . esc_html( $t[1] ) . '</span>'
		. '<span class="tt-foot"><span class="tt-free">✓ Free · No login</span><span class="tt-go">Open tool &rarr;</span></span></a>';
}

/** Tool card grid (homepage and anywhere a short list is wanted). */
function td_tool_cards( $slugs = null ) {
	$out = '<div class="tt-grid">';
	foreach ( $slugs ? $slugs : array_keys( td_tools() ) as $slug ) {
		$out .= td_tool_card( $slug );
	}
	return $out . '</div>';
}

/** [td_tools_hub]: highlights, search, group chips, grouped cards, how-it-works and alerts CTA. */
function td_tools_hub() {
	$groups = td_tool_groups();
	$out    = '<div class="th">';
	$out   .= '<div class="th-stats"><div><b>' . count( td_tools() ) . '</b><span>free tools</span></div><div><b>₹0</b><span>no fee, ever</span></div><div><b>0</b><span>login needed</span></div><div><b>100%</b><span>runs in your browser</span></div></div>';
	$out   .= '<div class="th-bar"><label class="th-search">' . td_icon( 'search', 18 ) . '<input type="search" placeholder="Find a tool: EMD, manpower, road, GeM, eligibility…" aria-label="Find a tool" data-th-search></label>';
	$out   .= '<nav class="th-chips" aria-label="Tool groups">';
	foreach ( $groups as $k => $g ) {
		$out .= '<a class="th-chip ' . esc_attr( $g[2] ) . '" href="#tools-' . esc_attr( $k ) . '">' . esc_html( $g[0] ) . ' <small>' . count( $g[3] ) . '</small></a>';
	}
	$out .= '</nav></div>';
	foreach ( $groups as $k => $g ) {
		$out .= '<section class="th-group" id="tools-' . esc_attr( $k ) . '"><div class="th-head"><h2>' . esc_html( $g[0] ) . '</h2><p>' . esc_html( $g[1] ) . '</p></div>' . td_tool_cards( $g[3] ) . '</section>';
	}
	$out .= '<p class="th-none" hidden>No tool matches. Try "EMD", "rate" or "GeM".</p>';
	$out .= '<section class="th-how"><h2>How the tools work</h2><ol><li><b>Open a tool</b><span>Pick the calculator for your tender — no sign-up.</span></li><li><b>Enter your numbers</b><span>Ready presets for common tenders; change anything.</span></li><li><b>Get the answer</b><span>Totals, warnings and a printable / shareable summary.</span></li></ol></section>';
	$out .= '<section class="tr-cta"><div><h2>Found your rate? Now find the tender.</h2><p>Free alerts for your items and states, by email or browser notification.</p></div><a class="tp-btn tp-btn-main" href="' . esc_url( home_url( '/tender-alerts/' ) ) . '">🔔 Get free alerts</a></section>';
	$out .= '<script>(function(){var i=document.querySelector("[data-th-search]");if(!i)return;var none=document.querySelector(".th-none");i.addEventListener("input",function(){var q=i.value.toLowerCase().trim(),n=0;document.querySelectorAll(".th .tt-card").forEach(function(c){var ok=!q||c.getAttribute("data-kw").indexOf(q)>-1;c.hidden=!ok;if(ok)n++;});document.querySelectorAll(".th-group").forEach(function(g){g.hidden=!g.querySelector(".tt-card:not([hidden])");});none.hidden=n>0;});})();</script>';
	return $out . '</div>';
}
add_shortcode( 'td_tools_hub', 'td_tools_hub' );

/** Tools worth suggesting for a tender (pure: title + category). Universal tools come last. */
function td_tools_for( $title, $category, $max = 3 ) {
	$hay   = strtolower( $title . ' ' . $category );
	$hits  = array();
	$univ  = array();
	foreach ( td_tools() as $slug => $t ) {
		if ( array( '*' ) === $t[3] ) {
			$univ[] = $slug;
			continue;
		}
		foreach ( $t[3] as $kw ) {
			if ( false !== strpos( $hay, strtolower( $kw ) ) ) {
				$hits[] = $slug;
				break;
			}
		}
	}
	return array_slice( array_merge( $hits, array( 'emd-calculator', 'bid-document-checklist', 'l1-margin-check' ) ), 0, $max );
}
