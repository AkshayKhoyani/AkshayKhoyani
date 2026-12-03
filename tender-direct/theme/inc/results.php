<?php
/**
 * Free tender RESULTS database: `tender_result` post type filled automatically from GeM's public
 * "Bid/RA Awarded" list (every few minutes by WP-Cron, triggered by a server cron), plus links between a
 * tender page and its result.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

require_once __DIR__ . '/results-parse.php';

const TD_RES_PER_RUN   = 8;   // results imported per cron run
const TD_RES_MAX_PAGES = 500; // backfill depth of the awarded list (10 per page)

function td_res_register() {
	register_post_type( 'tender_result', array(
		'labels'       => array(
			'name'          => __( 'Tender Results', 'tenderdirect' ),
			'singular_name' => __( 'Tender Result', 'tenderdirect' ),
			'all_items'     => __( 'All Results', 'tenderdirect' ),
			'search_items'  => __( 'Search Results', 'tenderdirect' ),
			'menu_name'     => __( 'Results', 'tenderdirect' ),
		),
		'public'       => true,
		'has_archive'  => 'tender-results',
		'menu_icon'    => 'dashicons-awards',
		'menu_position'=> 6,
		'supports'     => array( 'title', 'editor', 'custom-fields' ),
		'rewrite'      => array( 'slug' => 'tender-result', 'with_front' => false ),
		'show_in_rest' => true,
	) );
}
add_action( 'init', 'td_res_register' );

/** One-time rewrite flush after the post type is first added. */
add_action( 'init', function () {
	if ( get_option( 'td_res_rewrite_v1' ) ) {
		return;
	}
	flush_rewrite_rules( false );
	update_option( 'td_res_rewrite_v1', 1 );
}, 99 );

/** Stored record of a result post (array) or null. */
function td_res_get( $id ) {
	$j = get_post_meta( $id, '_tdr_json', true );
	$r = $j ? json_decode( $j, true ) : null;
	return is_array( $r ) ? $r : null;
}

function td_res_find( $b_id ) {
	$q = get_posts( array( 'post_type' => 'tender_result', 'post_status' => 'any', 'fields' => 'ids', 'posts_per_page' => 1,
		'meta_key' => '_tdr_b_id', 'meta_value' => (string) (int) $b_id, 'no_found_rows' => true ) );
	return $q ? (int) $q[0] : 0;
}

/** Result post for a tender's GeM bid number (0 when none). */
function td_res_for_bid_number( $bid_number ) {
	if ( ! $bid_number || ! preg_match( '/^GEM\/\d{4}\/B\/\d+$/', $bid_number ) ) {
		return 0;
	}
	$q = get_posts( array( 'post_type' => 'tender_result', 'fields' => 'ids', 'posts_per_page' => 1,
		'meta_key' => '_tdr_bid_number', 'meta_value' => $bid_number, 'no_found_rows' => true ) );
	return $q ? (int) $q[0] : 0;
}

/** Searchable plain-text summary stored as post content (seller names make "who won what" searchable). */
function td_res_summary( $r ) {
	$buyer = td_res_buyer( $r );
	$s     = sprintf( 'GeM bid %s for %s (quantity %s) by %s%s. ', $r['bid_number'], $r['items'], $r['quantity'] ?: '—',
		$buyer ?: 'a government buyer', $r['city'] ? ', ' . ucwords( strtolower( $r['city'] ) ) : '' );
	$s    .= sprintf( '%d sellers participated and %d qualified technically. ', $r['participants'], $r['qualified'] );
	if ( $r['l1_seller'] ) {
		$s .= sprintf( 'L1 (lowest bidder): %s at %s. ', $r['l1_seller'], td_res_money( $r['l1_price'] ) );
	}
	$names = array_unique( array_merge( wp_list_pluck( $r['financial'], 'seller' ), wp_list_pluck( $r['technical'], 'seller' ) ) );
	if ( $names ) {
		$s .= 'Bidders: ' . implode( ', ', $names ) . '.';
	}
	return $s;
}

/** Insert or update the result post for a record; links the matching tender page. Returns the post id. */
function td_res_save( $r ) {
	$id   = td_res_find( $r['b_id'] );
	$post = array(
		'post_type'    => 'tender_result',
		'post_status'  => 'publish',
		'post_title'   => td_res_title( $r ),
		'post_name'    => td_res_slug( $r ),
		'post_content' => td_res_summary( $r ),
	);
	if ( $id ) {
		$post['ID'] = $id;
		wp_update_post( $post );
	} else {
		$id = wp_insert_post( $post, true );
		if ( is_wp_error( $id ) ) {
			return 0;
		}
	}
	update_post_meta( $id, '_tdr_json', wp_slash( wp_json_encode( $r ) ) );
	update_post_meta( $id, '_tdr_b_id', (string) $r['b_id'] );
	update_post_meta( $id, '_tdr_bid_number', $r['bid_number'] );
	update_post_meta( $id, '_tdr_l1_price', null === $r['l1_price'] ? '' : (string) $r['l1_price'] );
	update_post_meta( $id, '_tdr_l1_seller', $r['l1_seller'] );
	update_post_meta( $id, '_tdr_buyer', td_res_buyer( $r ) );
	update_post_meta( $id, '_tdr_end', $r['end'] );
	td_res_link_tender( $r, $id );
	return $id;
}

/** Mark the tender page (same GeM bid number) as awarded, unless an editor already wrote award info. */
function td_res_link_tender( $r, $result_id ) {
	$t = get_posts( array( 'post_type' => 'tender', 'fields' => 'ids', 'posts_per_page' => 1,
		'meta_key' => '_td_tender_id', 'meta_value' => $r['bid_number'], 'no_found_rows' => true ) );
	if ( ! $t || ! $r['l1_seller'] || get_post_meta( $t[0], '_td_award_info', true ) ) {
		return;
	}
	update_post_meta( $t[0], '_td_award_info', sprintf( 'L1: %s at %s (GeM result)', $r['l1_seller'], td_res_money( $r['l1_price'] ) ) );
	update_post_meta( $t[0], '_td_result_id', (string) $result_id );
}

/** Fetch body of a public GeM page through the relay helper (server-side, no REST round trip). */
function td_res_http( $url ) {
	if ( ! function_exists( 'td_relay_fetch' ) ) {
		return '';
	}
	$r = td_relay_fetch( $url );
	return ( ! is_wp_error( $r ) && 200 === (int) $r['status'] ) ? base64_decode( $r['body_b64'] ) : '';
}

/** Import one listing doc. Returns 'new', 'known', 'skip' or 'fail'. */
function td_res_import_doc( $doc ) {
	$b_id = (int) td_res_v( $doc, 'b_id', 0 );
	if ( ! $b_id ) {
		return 'skip';
	}
	if ( td_res_find( $b_id ) ) {
		return 'known';
	}
	$urls = td_res_urls( $doc );
	if ( ! $urls ) {
		return 'skip';
	}
	$pages = array();
	foreach ( $urls as $u ) {
		$pages[] = td_res_http( $u );
	}
	$rec = td_res_build( $doc, $pages );
	if ( ! $rec || ! $rec['bid_number'] ) {
		return 'fail';
	}
	return td_res_save( $rec ) ? 'new' : 'fail';
}

/**
 * Cron job: newest awarded bids first (page 1), then one deeper backfill page per run.
 * At most TD_RES_PER_RUN new results and ~100 s per run; a lock prevents overlapping runs.
 */
function td_res_ingest() {
	if ( ! function_exists( 'td_relay_gem_list' ) || get_transient( 'td_res_lock' ) ) {
		return;
	}
	set_transient( 'td_res_lock', 1, 5 * MINUTE_IN_SECONDS );
	$t0    = time();
	$added = 0;
	$pages = array( 1, max( 2, (int) get_option( 'td_res_backfill', 2 ) ) );
	foreach ( $pages as $i => $page ) {
		$data = td_relay_gem_list( $page, '', 'Bid-End-Date-Latest', 'awarded' );
		$docs = is_wp_error( $data ) ? array() : ( $data['response']['response']['docs'] ?? array() );
		foreach ( $docs as $doc ) {
			if ( $added >= TD_RES_PER_RUN || time() - $t0 > 100 ) {
				break 2;
			}
			$st = td_res_import_doc( $doc );
			if ( 'new' === $st ) {
				$added++;
			}
			if ( 'known' !== $st ) {
				usleep( 300000 ); // be gentle with GeM
			}
		}
		if ( 1 === $i && $docs && $added < TD_RES_PER_RUN ) { // backfill page fully handled -> go deeper next time
			$next = $page + 1 > TD_RES_MAX_PAGES ? 2 : $page + 1;
			update_option( 'td_res_backfill', $next, false );
		}
	}
	update_option( 'td_res_last_run', array( 'time' => time(), 'added' => $added, 'backfill' => get_option( 'td_res_backfill', 2 ) ), false );
	delete_transient( 'td_res_lock' );
}
add_action( 'td_res_ingest', 'td_res_ingest' );

add_filter( 'cron_schedules', function ( $s ) {
	$s['td_5min'] = array( 'interval' => 5 * MINUTE_IN_SECONDS, 'display' => 'Every 5 minutes (TenderDirect)' );
	return $s;
} );
add_action( 'init', function () {
	if ( ! wp_next_scheduled( 'td_res_ingest' ) ) {
		wp_schedule_event( time() + 60, 'td_5min', 'td_res_ingest' );
	}
} );

/** Counters for the results hub (cached 10 minutes). */
function td_res_stats() {
	$s = get_transient( 'td_res_stats' );
	if ( false === $s ) {
		global $wpdb;
		$s = array(
			'count' => (int) wp_count_posts( 'tender_result' )->publish,
			'value' => (float) $wpdb->get_var( "SELECT SUM(CAST(m.meta_value AS DECIMAL(20,2))) FROM {$wpdb->postmeta} m JOIN {$wpdb->posts} p ON p.ID=m.post_id WHERE m.meta_key='_tdr_l1_price' AND m.meta_value<>'' AND p.post_status='publish' AND p.post_type='tender_result'" ),
		);
		set_transient( 'td_res_stats', $s, 10 * MINUTE_IN_SECONDS );
	}
	return $s;
}

/** Results without any price list are thin: keep them out of the index (still visible to visitors). */
add_filter( 'rank_math/frontend/robots', function ( $robots ) {
	if ( is_singular( 'tender_result' ) ) {
		$r = td_res_get( get_the_ID() );
		if ( ! $r || ! $r['financial'] ) {
			$robots['index'] = 'noindex';
		}
	}
	return $robots;
} );

/** Rank Math title/description for result pages and the results hub. */
add_filter( 'rank_math/frontend/title', function ( $t ) {
	if ( is_singular( 'tender_result' ) ) {
		return wp_strip_all_tags( get_the_title() ) . ' | Tender Direct';
	}
	if ( is_post_type_archive( 'tender_result' ) ) {
		return 'Tender Results ' . wp_date( 'Y' ) . ': GeM Bid Results, L1 Price & Winners (Free) | Tender Direct';
	}
	return $t;
}, 20 );
add_filter( 'rank_math/frontend/description', function ( $d ) {
	if ( is_singular( 'tender_result' ) ) {
		return wp_trim_words( wp_strip_all_tags( get_post_field( 'post_content', get_the_ID() ) ), 40, '…' );
	}
	if ( is_post_type_archive( 'tender_result' ) ) {
		return 'Free tender results database: GeM bid results with L1 price, winning seller, all bidders and technical status. Search by seller, item, bid number or buyer.';
	}
	return $d;
}, 20 );

/** JSON-LD graph for a result page. */
function td_res_graph( $id ) {
	$r   = td_res_get( $id );
	$url = get_permalink( $id );
	if ( ! $r ) {
		return array();
	}
	$graph   = array();
	$graph[] = array_filter( array(
		'@type'         => 'WebPage',
		'@id'           => $url . '#webpage',
		'url'           => $url,
		'name'          => wp_strip_all_tags( get_the_title( $id ) ),
		'description'   => wp_trim_words( wp_strip_all_tags( get_post_field( 'post_content', $id ) ), 40, '…' ),
		'datePublished' => get_the_date( 'c', $id ),
		'dateModified'  => get_the_modified_date( 'c', $id ),
		'isPartOf'      => array( '@id' => home_url( '/' ) . '#website' ),
		'about'         => array_filter( array( '@type' => 'GovernmentOrganization', 'name' => td_res_buyer( $r ) ) ),
		'inLanguage'    => 'en-IN',
		'breadcrumb'    => array( '@id' => $url . '#breadcrumb' ),
	) );
	$crumbs = array( array( 'Home', home_url( '/' ) ), array( 'Tender Results', get_post_type_archive_link( 'tender_result' ) ), array( $r['bid_number'], $url ) );
	$items  = array();
	foreach ( $crumbs as $i => $c ) {
		$items[] = array( '@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => $c[1] );
	}
	$graph[] = array( '@type' => 'BreadcrumbList', '@id' => $url . '#breadcrumb', 'itemListElement' => $items );
	if ( $r['l1_seller'] ) {
		$q   = array();
		$q[] = array( 'Who is L1 in GeM bid ' . $r['bid_number'] . '?', sprintf( '%s is L1 (lowest bidder) at %s.', $r['l1_seller'], td_res_money( $r['l1_price'] ) ) );
		$q[] = array( 'How many sellers participated in ' . $r['bid_number'] . '?', sprintf( '%d sellers participated and %d qualified in technical evaluation.', $r['participants'], $r['qualified'] ) );
		$main = array();
		foreach ( $q as $p ) {
			$main[] = array( '@type' => 'Question', 'name' => $p[0], 'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $p[1] ) );
		}
		$graph[] = array( '@type' => 'FAQPage', '@id' => $url . '#faq', 'mainEntity' => $main );
	}
	return $graph;
}

/** Results hub query args from the request (search + optional min value). */
function td_res_query_args( $get, $paged = 1 ) {
	$args = array( 'post_type' => 'tender_result', 'post_status' => 'publish', 'posts_per_page' => 20, 'paged' => max( 1, (int) $paged ) );
	$s    = isset( $get['rq'] ) ? sanitize_text_field( wp_unslash( $get['rq'] ) ) : '';
	if ( '' !== $s ) {
		$args['s'] = $s;
	}
	$sort = isset( $get['sort'] ) ? sanitize_key( $get['sort'] ) : '';
	if ( 'value' === $sort ) {
		$args['meta_key'] = '_tdr_l1_price';
		$args['orderby']  = 'meta_value_num';
		$args['order']    = 'DESC';
	}
	return $args;
}

/** Results hub main query: newest first, 20 per page, search (?rq=) and sort (?sort=value). */
add_action( 'pre_get_posts', function ( $q ) {
	if ( is_admin() || ! $q->is_main_query() || ! $q->is_post_type_archive( 'tender_result' ) ) {
		return;
	}
	foreach ( td_res_query_args( $_GET, $q->get( 'paged' ) ) as $k => $v ) { // phpcs:ignore WordPress.Security.NonceVerification
		if ( 'paged' !== $k ) {
			$q->set( $k, $v );
		}
	}
} );

/** Admin-only: run one import batch now (used to check the importer). */
add_action( 'rest_api_init', function () {
	register_rest_route( 'tdops/v1', '/results-run', array(
		'methods'             => 'POST',
		'permission_callback' => function () {
			return current_user_can( 'manage_options' );
		},
		'callback'            => function () {
			delete_transient( 'td_res_lock' );
			td_res_ingest();
			delete_transient( 'td_res_stats' );
			return get_option( 'td_res_last_run' );
		},
	) );
} );
