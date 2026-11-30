<?php
/**
 * Pure parsing of GeM's PUBLIC bid-result pages (no WordPress calls, unit-tested on saved pages).
 *
 * A GeM awarded-bids listing doc -> td_res_urls() -> fetch those pages -> td_res_build() -> one result record.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

const TD_RES_GEM = 'https://bidplus.gem.gov.in/bidding/bid/';

/** First value of a GeM listing field (they come as one-element arrays). */
function td_res_v( $doc, $key, $default = '' ) {
	if ( ! isset( $doc[ $key ] ) ) {
		return $default;
	}
	return is_array( $doc[ $key ] ) ? ( $doc[ $key ][0] ?? $default ) : $doc[ $key ];
}

/**
 * Result pages to read for a listing doc, in order [technical/evaluation, financial].
 * null when the result is schedule-wise (not supported) or the doc is incomplete.
 */
function td_res_urls( $doc ) {
	if ( (int) td_res_v( $doc, 'b_eval_type', 0 ) > 0 ) {
		return null;
	}
	$id   = (int) td_res_v( $doc, 'b_id', 0 );
	$view = 1 === (int) td_res_v( $doc, 'ba_is_single_packet', 0 ) ? 'getSinglePacketResultView' : 'getBidResultView';
	if ( ! $id ) {
		return null;
	}
	if ( 2 === (int) td_res_v( $doc, 'b_bid_type', 1 ) ) { // reverse auction: parent bid (technical) + RA (financial)
		$parent = (int) td_res_v( $doc, 'b_id_parent', 0 );
		return $parent ? array( TD_RES_GEM . $view . '/' . $parent, TD_RES_GEM . $view . '/' . $id ) : null;
	}
	if ( 5 === (int) td_res_v( $doc, 'b_bid_type', 1 ) ) { // direct RA: not supported
		return null;
	}
	return array( TD_RES_GEM . $view . '/' . $id );
}

function td_res_clean( $s ) {
	$s = html_entity_decode( (string) $s, ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$s = str_replace( "\xc2\xa0", ' ', $s );
	return trim( preg_replace( '/\s+/u', ' ', $s ) );
}

/** dd-mm-yyyy[ hh:mm:ss] -> yyyy-mm-dd ('' when absent). */
function td_res_date( $s ) {
	return preg_match( '/(\d{2})-(\d{2})-(\d{4})/', (string) $s, $m ) ? "{$m[3]}-{$m[2]}-{$m[1]}" : '';
}

/** One table row cell set -> normalised seller row, keyed by the table headers. */
function td_res_row( $headers, $cells ) {
	$row = array( 'seller' => '', 'mse' => false, 'mii' => false, 'item' => '', 'price' => null, 'rank' => '', 'status' => '', 'participated' => '' );
	foreach ( $headers as $i => $h ) {
		$raw = $cells[ $i ] ?? '';
		$txt = td_res_clean( $raw );
		$h   = strtolower( $h );
		if ( false !== strpos( $h, 'seller' ) ) {
			$row['mse']    = (bool) preg_match( '/\(\s*MSE\s*\)/i', $txt ) || $row['mse'];
			$row['mii']    = (bool) preg_match( '/\(\s*MII\s*\)/i', $txt );
			$txt           = preg_replace( '/\(\s*(?:MSE|MII)[^)]*\)|\bUnder PMA\b/i', '', $txt );
			$row['seller'] = td_res_clean( $txt );
		} elseif ( false !== strpos( $h, 'offered' ) ) {
			$row['item'] = td_res_clean( preg_replace( '/^\s*Item Categories\s*:\s*/i', '', $txt ) );
		} elseif ( false !== strpos( $h, 'price' ) ) {
			$row['price'] = preg_match( '/(\d[\d,]*(?:\.\d+)?)/', $txt, $m ) ? (float) str_replace( ',', '', $m[1] ) : null;
		} elseif ( false !== strpos( $h, 'rank' ) ) {
			$row['rank'] = preg_match( '/\b(L\d+|H\d+)\b/', $txt, $m ) ? $m[1] : $txt;
		} elseif ( false !== strpos( $h, 'mse' ) ) {
			$row['mse'] = $row['mse'] || 0 === stripos( $txt, 'MSE' );
		} elseif ( false !== strpos( $h, 'participated' ) ) {
			$row['participated'] = td_res_date( $txt );
		} elseif ( 'status' === $h ) {
			$row['status'] = preg_match( '/\b(Disqualified|Qualified|Rejected|Accepted|Awarded)\b/i', $txt, $m ) ? ucfirst( strtolower( $m[1] ) ) : $txt;
		}
	}
	return $row;
}

/** Parse one GeM result page: bid details + every seller table (technical / financial / evaluation). */
function td_res_parse_page( $html ) {
	$out = array( 'details' => array(), 'tables' => array() );
	if ( ! $html ) {
		return $out;
	}
	$dom = new DOMDocument();
	libxml_use_internal_errors( true );
	$dom->loadHTML( '<?xml encoding="UTF-8">' . $html );
	libxml_clear_errors();

	$text = td_res_clean( $dom->textContent );
	$grab = function ( $label, $until ) use ( $text ) {
		return preg_match( '/' . $label . '\s*:\s*(.*?)\s*(?:' . $until . ')/u', $text, $m ) ? td_res_clean( $m[1] ) : '';
	};
	$d = array(
		'bid_number'   => preg_match( '/Bid Number:\s*(GEM\/\d{4}\/B\/\d+)/', $text, $m ) ? $m[1] : '',
		'ra_number'    => preg_match( '/RA Number:\s*(GEM\/\d{4}\/R\/\d+)/', $text, $m ) ? $m[1] : '',
		'quantity'     => preg_match( '/Quantity:\s*([\d,]+)/', $text, $m ) ? str_replace( ',', '', $m[1] ) : '',
		'start'        => td_res_date( $grab( '(?:Bid|RA) Start Date \/ Time', '(?:Bid|RA) End' ) ),
		'end'          => td_res_date( $grab( '(?:Bid|RA) End Date \/ Time', '(?:Bid|RA) Opening|Average|Buyer' ) ),
		'opening'      => td_res_date( $grab( 'Bid Opening Date \/ Time', 'Average|Buyer' ) ),
		'city'         => td_res_clean( str_replace( '*', '', $grab( 'Address', 'Ministry:' ) ) ),
		'ministry'     => $grab( 'Ministry', 'Department:' ),
		'department'   => $grab( 'Department', 'Organisation:' ),
		'organisation' => $grab( 'Organisation', 'Office:' ),
	);
	$out['details'] = $d;

	foreach ( $dom->getElementsByTagName( 'table' ) as $table ) {
		$headers = array();
		foreach ( $table->getElementsByTagName( 'th' ) as $th ) {
			$headers[] = td_res_clean( $th->textContent );
		}
		$hl = strtolower( implode( '|', $headers ) );
		if ( false === strpos( $hl, 'seller name' ) ) {
			continue;
		}
		$has_price = false !== strpos( $hl, 'total price' );
		$kind      = $has_price ? ( preg_match( '/\|status/', $hl ) ? 'evaluation' : 'financial' ) : 'technical';
		$rows      = array();
		foreach ( $table->getElementsByTagName( 'tr' ) as $tr ) {
			$cells = array();
			foreach ( $tr->childNodes as $c ) {
				if ( XML_ELEMENT_NODE === $c->nodeType && 'td' === strtolower( $c->nodeName ) ) {
					$cells[] = $c->textContent;
				}
			}
			if ( count( $cells ) < 3 ) {
				continue;
			}
			$r = td_res_row( $headers, $cells );
			if ( '' !== $r['seller'] ) {
				$rows[] = $r;
			}
		}
		if ( $rows ) {
			$out['tables'][] = array( 'kind' => $kind, 'rows' => $rows );
		}
	}
	return $out;
}

/** Item list without GeM's repeated names ("A,A,B" -> "A, B"). */
function td_res_items( $cat ) {
	$seen = array();
	foreach ( explode( ',', td_res_clean( $cat ) ) as $it ) {
		$it = trim( $it );
		if ( '' !== $it && ! isset( $seen[ mb_strtolower( $it ) ] ) ) {
			$seen[ mb_strtolower( $it ) ] = $it;
		}
	}
	return implode( ', ', $seen );
}

/** Rank number for sorting ("L3" -> 3; unknown last). */
function td_res_rank_n( $rank ) {
	return preg_match( '/(\d+)/', (string) $rank, $m ) ? (int) $m[1] : 999;
}

/**
 * One result record from a listing doc and the raw HTML of its td_res_urls() pages.
 * Returns null when no seller table was found.
 */
function td_res_build( $doc, $pages ) {
	$details = array();
	$tech    = array();
	$fin     = array();
	foreach ( $pages as $html ) {
		$p = td_res_parse_page( $html );
		foreach ( $p['details'] as $k => $v ) {
			if ( '' !== $v && empty( $details[ $k ] ) ) {
				$details[ $k ] = $v;
			}
		}
		foreach ( $p['tables'] as $t ) {
			if ( 'technical' === $t['kind'] ) {
				$tech = $t['rows'];
			} elseif ( 'financial' === $t['kind'] ) {
				$fin = $t['rows'];
			} else { // single-packet evaluation: both participation and price in one table
				$tech = $t['rows'];
				$fin  = array_values( array_filter( $t['rows'], function ( $r ) {
					return null !== $r['price'];
				} ) );
			}
		}
	}
	if ( ! $tech && ! $fin ) {
		return null;
	}
	usort( $fin, function ( $a, $b ) {
		return td_res_rank_n( $a['rank'] ) <=> td_res_rank_n( $b['rank'] );
	} );
	$participants = $tech ? count( $tech ) : count( $fin );
	$qualified    = $tech ? count( array_filter( $tech, function ( $r ) {
		return 'Qualified' === $r['status'];
	} ) ) : count( $fin );
	$cat = td_res_v( $doc, 'bd_category_name', '' ) ?: td_res_v( $doc, 'b_category_name', '' );
	return array(
		'source'       => 'GeM',
		'b_id'         => (int) td_res_v( $doc, 'b_id', 0 ),
		'bid_number'   => $details['bid_number'] ?? (string) ( td_res_v( $doc, 'b_bid_number_parent', '' ) ?: td_res_v( $doc, 'b_bid_number', '' ) ),
		'ra_number'    => $details['ra_number'] ?? '',
		'items'        => td_res_items( $cat ),
		'quantity'     => $details['quantity'] ?? (string) td_res_v( $doc, 'b_total_quantity', '' ),
		'ministry'     => $details['ministry'] ?? td_res_clean( td_res_v( $doc, 'ba_official_details_minName', '' ) ),
		'department'   => $details['department'] ?? td_res_clean( td_res_v( $doc, 'ba_official_details_deptName', '' ) ),
		'organisation' => $details['organisation'] ?? '',
		'city'         => $details['city'] ?? '',
		'start'        => $details['start'] ?? '',
		'end'          => $details['end'] ?? '',
		'participants' => $participants,
		'qualified'    => $qualified,
		'l1_seller'    => $fin ? $fin[0]['seller'] : '',
		'l1_price'     => $fin ? $fin[0]['price'] : null,
		'l2_price'     => isset( $fin[1] ) ? $fin[1]['price'] : null,
		'technical'    => $tech,
		'financial'    => $fin,
		'urls'         => td_res_urls( $doc ) ?: array(),
	);
}

/** "₹3.91 Lakh" / "₹1.25 Cr" / "₹26,892". */
function td_res_money( $v ) {
	if ( null === $v || '' === $v ) {
		return '';
	}
	$v = (float) $v;
	if ( $v >= 1e7 ) {
		return '₹' . rtrim( rtrim( number_format( $v / 1e7, 2, '.', '' ), '0' ), '.' ) . ' Cr';
	}
	if ( $v >= 1e5 ) {
		return '₹' . rtrim( rtrim( number_format( $v / 1e5, 2, '.', '' ), '0' ), '.' ) . ' Lakh';
	}
	return '₹' . number_format( $v, 0, '.', ',' );
}

/** Short item name for titles (first item, trimmed). */
function td_res_item_short( $items, $max = 60 ) {
	$first = td_res_clean( explode( ',', (string) $items )[0] );
	return mb_strlen( $first ) > $max ? rtrim( mb_substr( $first, 0, $max - 1 ) ) . '…' : $first;
}

function td_res_buyer( $r ) {
	return $r['organisation'] ?: ( $r['department'] ?: $r['ministry'] );
}

function td_res_title( $r ) {
	$t = 'GeM Bid Result ' . $r['bid_number'] . ' – ' . td_res_item_short( $r['items'] );
	if ( td_res_buyer( $r ) ) {
		$t .= ', ' . td_res_buyer( $r );
	}
	if ( null !== $r['l1_price'] ) {
		$t .= ' | L1 ' . td_res_money( $r['l1_price'] );
	}
	return $t;
}

function td_res_slug( $r ) {
	return 'gem-bid-result-' . trim( preg_replace( '/[^a-z0-9]+/', '-', strtolower( $r['bid_number'] ) ), '-' );
}
