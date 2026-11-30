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

/** Tool card grid (hub page and homepage). */
function td_tool_cards( $slugs = null ) {
	$out = '<div class="tt-grid">';
	foreach ( td_tools() as $slug => $t ) {
		if ( $slugs && ! in_array( $slug, $slugs, true ) ) {
			continue;
		}
		$out .= '<a class="tt-card" href="' . esc_url( td_tool_url( $slug ) ) . '"><span class="tt-ico">' . td_icon( $t[2], 22 ) . '</span><b>' . esc_html( $t[0] ) . '</b><small>' . esc_html( $t[1] ) . '</small><span class="tt-go">Open tool &rarr;</span></a>';
	}
	return $out . '</div>';
}
add_shortcode( 'td_tools_hub', function () { return td_tool_cards(); } );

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
