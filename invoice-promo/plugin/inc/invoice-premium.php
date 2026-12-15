<?php
/**
 * Premium invoice design (Festive Peacock theme) with:
 * - a personal loyalty coupon on every invoice: FIRSTNAME + amount (e.g. ZAHID100), fixed ₹ off the next order,
 *   only for that customer's email, one use, and it works ON TOP of any other coupon (also "individual use" ones)
 *   and on top of the automatic offers (bundle / launch / look ...)
 * - the customer's Refer & Earn code (growth.php)
 * - review QR, "also in other colours" (colours.php), a promo banner editable in Yashi Fashion → GST & Invoices,
 *   saree care, return-policy QR and Instagram DM help.
 *
 * Credit notes keep the plain layout of gst.php. Add &classic=1 to an invoice link to see the plain layout.
 */
defined( 'ABSPATH' ) || exit;

/* ---------- one-time settings (so the GST settings page shows the right values) ---------- */
add_action( 'init', function () {
	if ( get_option( 'yf_inv_premium_v1' ) ) {
		return;
	}
	$s = get_option( 'yf_settings', array() );
	$s = is_array( $s ) ? $s : array();
	$s['ref_reward_amount'] = 149;
	$defaults = array(
		'inv_gift_on'      => 1,
		'inv_gift_amount'  => 100,
		'inv_gift_min'     => 999,
		'inv_gift_days'    => 30,
		'inv_promo_on'     => 1,
		'inv_promo_kicker' => 'New this season',
		'inv_promo_title'  => 'The {Wedding Edit} 2027',
		'inv_promo_text'   => 'Lehengas, sarees and festive sets for every function of the wedding season.',
		'inv_promo_link'   => '/product-category/women/lehengas/',
		'inv_promo_img'    => '',
	);
	foreach ( $defaults as $k => $v ) {
		if ( ! isset( $s[ $k ] ) ) {
			$s[ $k ] = $v;
		}
	}
	update_option( 'yf_settings', $s );
	add_option( 'yf_inv_premium_v1', time(), '', 'no' );
}, 1 );

// v2: the default banner link was saved with the domain of the request (.com); keep it as a path.
add_action( 'init', function () {
	if ( get_option( 'yf_inv_premium_v2' ) ) {
		return;
	}
	$s = get_option( 'yf_settings', array() );
	if ( is_array( $s ) && isset( $s['inv_promo_link'] ) && preg_match( '~^https?://[^/]+(/product-category/women/lehengas/)$~', $s['inv_promo_link'], $m ) ) {
		$s['inv_promo_link'] = $m[1];
		update_option( 'yf_settings', $s );
	}
	add_option( 'yf_inv_premium_v2', time(), '', 'no' );
}, 2 );

/** Link on the main shop domain (from the saved Site Address, not the domain of the request). */
function yf_inv_home( $path = '/' ) {
	if ( preg_match( '~^https?://~i', $path ) ) {
		return $path;
	}
	return untrailingslashit( (string) get_option( 'home' ) ) . '/' . ltrim( $path, '/' );
}

/* ---------- personal loyalty coupon ---------- */

/** Is this coupon an invoice loyalty gift? */
function yf_inv_is_gift( $coupon ) {
	return $coupon instanceof WC_Coupon && (bool) $coupon->get_meta( '_yf_gift_order' );
}

/**
 * The order's loyalty gift: [ code, amount, min, valid (d-m-Y), used ] or null.
 * Created the first time it is needed (invoice issued / invoice opened).
 */
function yf_inv_gift( $o, $create = true ) {
	if ( ! $o || ! yf_opt( 'inv_gift_on', 1 ) ) {
		return null;
	}
	$code = (string) $o->get_meta( '_yf_gift_code' );
	$id   = $code ? wc_get_coupon_id_by_code( $code ) : 0;
	if ( ! $id ) {
		if ( ! $create || in_array( $o->get_status(), array( 'cancelled', 'refunded', 'failed', 'pending', 'checkout-draft', 'trash' ), true ) ) {
			return null;
		}
		$amount = max( 1, (int) yf_opt( 'inv_gift_amount', 100 ) );
		$days   = max( 1, (int) yf_opt( 'inv_gift_days', 30 ) );
		$base   = strtoupper( preg_replace( '/[^A-Za-z]/', '', remove_accents( (string) $o->get_billing_first_name() ) ) );
		$base   = substr( $base ? $base : 'YASHI', 0, 10 );
		// Same first name already used? Add surname letters: ZAHID100 -> ZAHIDK100 -> ZAHIDKH100 -> ZAHIDKHA100, then ZAHIDK100-2, -3 ...
		$last  = strtoupper( preg_replace( '/[^A-Za-z]/', '', remove_accents( (string) $o->get_billing_last_name() ) ) );
		$tries = array( $base . $amount );
		for ( $i = 1; $i <= min( 3, strlen( $last ) ); $i++ ) {
			$tries[] = $base . substr( $last, 0, $i ) . $amount;
		}
		$stem = $base . substr( $last, 0, 1 ) . $amount;
		for ( $n = 2; $n < 1000; $n++ ) {
			$tries[] = $stem . '-' . $n;
		}
		foreach ( $tries as $code ) {
			if ( ! wc_get_coupon_id_by_code( $code ) ) {
				break;
			}
		}
		$email = strtolower( sanitize_email( $o->get_billing_email() ) );
		$c     = new WC_Coupon();
		$c->set_code( $code );
		$c->set_discount_type( 'fixed_cart' );
		$c->set_amount( $amount );
		$c->set_minimum_amount( max( 0, (float) yf_opt( 'inv_gift_min', 999 ) ) );
		$c->set_individual_use( false );
		$c->set_usage_limit( 1 );
		$c->set_usage_limit_per_user( 1 );
		if ( $email ) {
			$c->set_email_restrictions( array( $email ) );
		}
		// Expires at the start of the day after the "valid till" date (site time).
		$c->set_date_expires( wp_date( 'Y-m-d', time() + ( $days + 1 ) * DAY_IN_SECONDS ) );
		$c->set_description( 'Loyalty gift from invoice of order #' . $o->get_order_number() . ' — works on top of other coupons.' );
		$c->update_meta_data( '_yf_gift_order', $o->get_id() );
		$id = $c->save();
		$o->update_meta_data( '_yf_gift_code', $code );
		$o->save_meta_data();
	}
	$c   = new WC_Coupon( $id );
	$exp = $c->get_date_expires();
	return array(
		'code'   => strtoupper( $c->get_code() ),
		'amount' => (float) $c->get_amount(),
		'min'    => (float) $c->get_minimum_amount(),
		'valid'  => $exp ? wp_date( 'd-m-Y', $exp->getTimestamp() - DAY_IN_SECONDS ) : '',
		'used'   => $c->get_usage_count() > 0,
	);
}

// Make the gift when the invoice is issued (gst.php issues it on processing / completed at the default priority).
foreach ( array( 'woocommerce_order_status_processing', 'woocommerce_order_status_completed' ) as $yf_hook ) {
	add_action( $yf_hook, function ( $order_id ) {
		$o = wc_get_order( $order_id );
		if ( $o && function_exists( 'yf_gst_invoice_no' ) && yf_gst_invoice_no( $o ) ) {
			yf_inv_gift( $o );
		}
	}, 30 );
}

// Stacking: the gift can be added next to an "individual use" coupon, and an individual-use coupon keeps the gift.
add_filter( 'woocommerce_apply_with_individual_use_coupon', function ( $ok, $the_coupon ) {
	return yf_inv_is_gift( $the_coupon ) ? true : $ok;
}, 10, 2 );
add_filter( 'woocommerce_apply_individual_use_coupon', function ( $keep, $the_coupon, $applied ) {
	foreach ( (array) $applied as $code ) {
		if ( yf_inv_is_gift( new WC_Coupon( $code ) ) ) {
			$keep[] = $code;
		}
	}
	return $keep;
}, 10, 3 );

/* ---------- small helpers ---------- */

function yf_inv_logo( $suffix ) {
	return str_replace( 'm55236', 'm' . $suffix, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="gm55236" gradientUnits="userSpaceOnUse" x1="20" y1="10" x2="100" y2="115"><stop offset="0" stop-color="#F6DE94"/><stop offset=".5" stop-color="#D4A84B"/><stop offset="1" stop-color="#9E7020"/></linearGradient><linearGradient id="tm55236" gradientUnits="userSpaceOnUse" x1="70" y1="14" x2="96" y2="56"><stop offset="0" stop-color="#1C8A8F"/><stop offset="1" stop-color="#083A3E"/></linearGradient><radialGradient id="eyem55236" gradientUnits="userSpaceOnUse" cx="82" cy="39" r="9"><stop offset="0" stop-color="#141F5C"/><stop offset=".6" stop-color="#1E5C9E"/><stop offset="1" stop-color="#1C8A8F"/></radialGradient></defs><path d="M16 114 V52 A44 44 0 0 1 104 52 V114" fill="none" stroke="url(#gm55236)" stroke-width="2.4"/><path d="M22.5 114 V53 A37.5 37.5 0 0 1 97.5 53 V114" fill="none" stroke="url(#gm55236)" stroke-width=".9" opacity=".75"/><path d="M29 33 C35 33 43 39 50 48 C55 55 58.5 62 60.5 70 L63.5 70 C61 60 56 50 49 42 C42 35 35 31 29 33 Z" fill="url(#gm55236)"/><path d="M58 68 C62 60 67 53 74 48 L76 50.5 C70 55 65.5 62 63.5 70 Z" fill="url(#gm55236)"/><path d="M58.2 68 L63.8 68 L62.6 101 Q61 106 59.4 101 Z" fill="url(#gm55236)"/><circle cx="28.5" cy="33" r="3.6" fill="url(#gm55236)"/><path d="M82 16 C97 21 102 38 92 49 C85 56 74 54 71.5 45 C69 35 72.5 22 82 16Z" fill="url(#tm55236)"/><path d="M82 23.5 C92 27 95 38 89.5 44.5 C85 49 78 48 76.5 42.5 C75 36 77 28 82 23.5Z" fill="url(#gm55236)"/><path d="M82 30 C87.5 32.5 89 39 86 42.3 C83.5 44.5 79.6 43.8 79 40.8 C78.3 37 79.5 32.8 82 30Z" fill="url(#eyem55236)"/><g stroke="url(#gm55236)" stroke-width="1.1" stroke-linecap="round"><path d="M71 38 L63 35.5"/><path d="M70.5 45 L62.5 46"/><path d="M74.5 52 L69.5 58"/><path d="M93 51 L98.5 57"/><path d="M98 41 L105 40"/><path d="M96.5 29 L103 24.5"/><path d="M87 17.5 L89.5 11"/><path d="M75 20 L70.5 13.5"/></g><path d="M50 114 H70" stroke="url(#gm55236)" stroke-width="2.2" stroke-linecap="round"/><path d="M60 107.5 l3.2 3.2 -3.2 3.2 -3.2 -3.2z" fill="url(#gm55236)"/></svg>' );
}

/** Image URL of a product (thumbnail size). */
function yf_inv_img( $p, $size = 'medium' ) { // medium = whole photo, never cropped (woocommerce_thumbnail is a square crop)
	if ( ! $p ) {
		return '';
	}
	$id = $p->get_image_id();
	if ( ! $id && $p->get_parent_id() ) {
		$parent = wc_get_product( $p->get_parent_id() );
		$id     = $parent ? $parent->get_image_id() : 0;
	}
	return $id ? (string) wp_get_attachment_image_url( $id, $size ) : '';
}

function yf_inv_utm( $url, $medium ) {
	return add_query_arg( array( 'utm_source' => 'invoice', 'utm_medium' => $medium ), $url );
}

/** Promo banner image: the chosen image, else the newest in-stock product photo of the linked category. */
function yf_inv_promo_img( $link ) {
	$img = (int) yf_opt( 'inv_promo_img', 0 );
	if ( $img ) {
		return (string) wp_get_attachment_image_url( $img, 'medium' );
	}
	$path = trim( (string) wp_parse_url( $link, PHP_URL_PATH ), '/' );
	if ( preg_match( '~product-category/(?:.*/)?([^/]+)$~', $path, $m ) ) {
		$ids = wc_get_products( array( 'status' => 'publish', 'limit' => 1, 'category' => array( $m[1] ), 'stock_status' => 'instock', 'orderby' => 'date', 'order' => 'DESC', 'return' => 'ids' ) );
		if ( $ids ) {
			return yf_inv_img( wc_get_product( $ids[0] ), 'medium' );
		}
	}
	return '';
}

/** Up to 2 other colours of the same design (else related products), not in the order. */
function yf_inv_also( $pid, $skip ) {
	$out  = array();
	$more = 0;
	$sib  = function_exists( 'yf_cg_siblings' ) ? yf_cg_siblings( $pid ) : array();
	$ids  = array_values( array_diff( $sib, $skip ) );
	$cg   = (bool) $ids;
	if ( ! $ids && function_exists( 'wc_get_related_products' ) ) {
		$ids = wc_get_related_products( $pid, 6, $skip );
	}
	foreach ( $ids as $id ) {
		$p = wc_get_product( $id );
		if ( ! $p || 'publish' !== $p->get_status() || ! $p->is_in_stock() ) {
			continue;
		}
		if ( count( $out ) < 2 ) {
			$out[] = $p;
		} else {
			$more++;
		}
	}
	$key = '';
	if ( $cg && function_exists( 'yf_cg_split' ) ) {
		$key = yf_cg_split( wc_get_product( $pid ) ? wc_get_product( $pid )->get_name() : '' )[0];
	}
	return array( $out, $more, $cg, $key );
}

/* ---------- the invoice page ---------- */
add_action( 'template_redirect', function () {
	if ( empty( $_GET['yf_invoice'] ) || isset( $_GET['cn'] ) || ! empty( $_GET['classic'] ) ) { // phpcs:ignore
		return; // credit notes and the plain layout: gst.php
	}
	$o = wc_get_order( absint( $_GET['yf_invoice'] ) ); // phpcs:ignore
	$k = sanitize_text_field( wp_unslash( $_GET['k'] ?? '' ) ); // phpcs:ignore
	if ( ! $o || ! ( current_user_can( 'manage_woocommerce' ) || ( $k && hash_equals( $o->get_order_key(), $k ) ) ) ) {
		return; // gst.php shows the error
	}
	$doc = $o->get_meta( '_yf_gst' );
	if ( ! is_array( $doc ) || ! function_exists( 'yf_gst_invoice_no' ) ) {
		return;
	}
	try {
		$html = yf_inv_premium_html( $o, $doc );
	} catch ( Throwable $e ) {
		return; // never lose the invoice: fall back to the plain layout
	}
	nocache_headers();
	header( 'X-Robots-Tag: noindex' );
	do_action( 'litespeed_control_set_nocache', 'invoice' );
	echo $html; // phpcs:ignore -- built and escaped below
	exit;
}, 9 );

function yf_inv_premium_html( $o, $doc ) {
	$no    = yf_gst_invoice_no( $o );
	$date  = $o->get_meta( '_yf_inv_date' );
	$reg   = (bool) $o->get_meta( '_yf_gst_reg' );
	$title = $reg ? 'TAX INVOICE' : 'INVOICE';
	$inter = 'intra' !== $doc['type'];
	$m     = function ( $v ) { return number_format( (float) $v, 2 ); };
	$e     = 'esc_html';

	$first = trim( (string) ( $o->get_shipping_first_name() ?: $o->get_billing_first_name() ) );
	$first = $first ? ucwords( strtolower( $first ) ) : 'Dear customer';
	$name  = ucwords( strtolower( trim( ( $o->get_shipping_first_name() ?: $o->get_billing_first_name() ) . ' ' . ( $o->get_shipping_last_name() ?: $o->get_billing_last_name() ) ) ) );
	$addr  = WC()->countries->get_formatted_address( array( 'company' => $o->get_billing_company(), 'address_1' => $o->get_shipping_address_1() ?: $o->get_billing_address_1(), 'address_2' => $o->get_shipping_address_2() ?: $o->get_billing_address_2(), 'city' => $o->get_shipping_city() ?: $o->get_billing_city(), 'state' => $o->get_shipping_state() ?: $o->get_billing_state(), 'postcode' => $o->get_shipping_postcode() ?: $o->get_billing_postcode(), 'country' => $doc['country'] ) );

	$ig      = ltrim( (string) yf_opt( 'creator_ig_handle', 'yashifashion.in' ), '@' );
	$ig_at   = '@' . $ig;
	$ig_url  = 'https://www.instagram.com/' . rawurlencode( $ig ) . '/';
	$pol_url = yf_inv_utm( yf_inv_home( '/return-exchange-policy/' ), 'qr_policy' );
	$site    = preg_replace( '~^https?://(www\.)?~', '', untrailingslashit( yf_inv_home( '/' ) ) );
	$ret     = (int) yf_opt( 'return_days', 7 );

	// Items with photos.
	$items = array_values( $o->get_items() );
	$rows  = array();
	$pids  = array();
	foreach ( $doc['lines'] as $i => $l ) {
		$pid = ! empty( $l['pid'] ) ? (int) $l['pid'] : ( isset( $items[ $i ] ) ? $items[ $i ]->get_product_id() : 0 );
		$vid = isset( $items[ $i ] ) && $items[ $i ]->get_product_id() === $pid ? $items[ $i ]->get_variation_id() : 0;
		$p   = wc_get_product( $vid ? $vid : $pid );
		if ( $pid ) {
			$pids[] = $pid;
		}
		$rows[] = array( $l, $p, $pid );
	}
	$main = $pids ? $pids[0] : 0;
	$many = count( $rows ) > 3;

	$gift = yf_inv_gift( $o );
	$ref  = function_exists( 'yf_ref_code' ) ? strtoupper( (string) yf_ref_code( $o->get_billing_email() ) ) : '';
	$adv  = (float) $o->get_meta( '_yf_adv_paid' );
	$cod  = 'cod' === $o->get_payment_method();

	$rev_url = $main ? yf_inv_utm( yf_inv_home( wp_make_link_relative( get_permalink( $main ) ) ), 'qr_review' ) . '#tab-reviews' : yf_inv_utm( yf_inv_home( '/' ), 'qr_review' );
	$cat     = '';
	if ( $main ) {
		$terms = wp_get_post_terms( $main, 'product_cat', array( 'fields' => 'names' ) );
		$cat   = $terms && ! is_wp_error( $terms ) ? strtolower( preg_replace( '/s$/i', '', end( $terms ) ) ) : '';
	}
	$rate_word = $cat ? $cat : 'order';

	$promo_on   = (bool) yf_opt( 'inv_promo_on', 1 );
	$promo_link = yf_inv_home( (string) yf_opt( 'inv_promo_link', '/' ) );
	$promo_img  = $promo_on ? yf_inv_promo_img( $promo_link ) : '';
	$promo_t    = preg_replace( '/\{(.+?)\}/', '<em>$1</em>', esc_html( (string) yf_opt( 'inv_promo_title', '' ) ) );

	list( $also, $also_more, $also_cg, $also_key ) = $main && ! $many ? yf_inv_also( $main, $pids ) : array( array(), 0, false, '' );

	$pay = $o->get_payment_method_title();
	if ( $cod && $adv > 0 && false === stripos( $pay, 'advance' ) ) {
		$pay .= ' (₹' . wc_format_decimal( $adv, 0 ) . ' advance paid online)';
	}

	ob_start();
	?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title><?php echo $e( $title . ' ' . $no ); ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=Marcellus&family=Mulish:wght@400;600;700;800&family=Noto+Sans:wght@400;600&family=Noto+Sans+Devanagari:wght@500;600&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
:root{--pri:#0B4A4E;--pri2:#14676B;--deep:#072F32;--ink:#152625;--muted:#55625F;--line:#EFE5D8;--line2:#E2D3BE;--bg:#FFFBF5;--pink:#A51C45;--acc:#8E1B36;--gold:#B0821F;--gold2:#E9C46A;--gg:linear-gradient(135deg,#F6DE94 0%,#D4A84B 50%,#A97A23 100%)}
*{box-sizing:border-box}
html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Mulish','Noto Sans','Noto Sans Devanagari',sans-serif;color:var(--ink);font-size:10.2px;line-height:1.45;background:#E9E4DA}
.bar{text-align:center;padding:14px;font-family:'Mulish',sans-serif}
.bar button{background:#0B4A4E;color:#fff;border:0;padding:11px 26px;border-radius:24px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 0 0 2px #E9C46A}
.bar small{display:block;margin-top:6px;color:#55625F;font-size:11px}
.page{width:210mm;min-height:297mm;margin:0 auto 24px;background:var(--bg);position:relative;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 6px 30px rgba(0,0,0,.18)}
.wm{position:absolute;right:-80px;top:250px;width:430px;opacity:.04;pointer-events:none}
.lbl{font-size:7.8px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.hdr{position:relative;color:#fff;padding:16px 30px 13px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;background:radial-gradient(90% 160% at 0% 0%,#17706F 0%,#0B4A4E 42%,#072F32 100%);overflow:hidden}
.hdr .pat{position:absolute;inset:0;opacity:.07}
.hdr:after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--gg)}
.brand{display:flex;gap:13px;align-items:center;position:relative}
.brand .mark{width:66px;height:66px;border-radius:50%;padding:7px;background:rgba(255,255,255,.05);box-shadow:0 0 0 1px rgba(233,196,106,.55),0 0 0 4px rgba(233,196,106,.08)}
.word b{display:block;font-family:'Marcellus',serif;font-weight:400;font-size:30px;letter-spacing:.22em;line-height:1}
.word i{font-style:normal;font-size:8.2px;font-weight:800;letter-spacing:.62em;color:var(--gold2);display:flex;align-items:center;gap:6px;margin-top:6px}
.word i:before,.word i:after{content:"";width:14px;height:1px;background:var(--gold2)}
.addr{position:relative;margin-top:11px;font-size:9.3px;color:rgba(255,255,255,.8);line-height:1.55}
.addr b{color:var(--gold2)}
.meta{position:relative;text-align:right}
.meta h1{margin:2px 0 9px;font-family:'Fraunces',serif;font-weight:500;font-size:22px;letter-spacing:.2em;color:var(--gold2)}
.meta table{border-collapse:separate;border-spacing:0;overflow:hidden;font-size:9.6px;margin-left:auto;background:rgba(0,0,0,.14);border:1px solid rgba(233,196,106,.4);border-radius:10px}
.meta td{padding:4px 12px;text-align:left}
.meta td:first-child{color:rgba(255,255,255,.65)}
.meta td:last-child{font-weight:700}
.meta tr+tr td{border-top:1px solid rgba(255,255,255,.08)}
.body{padding:12px 30px 8px;flex:1;display:flex;flex-direction:column;position:relative}
.parties{display:grid;grid-template-columns:1.3fr 1fr;gap:11px}
.pc{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 14px;position:relative;overflow:hidden}
.pc:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--pri)}
.pc.pay:before{background:var(--pink)}
.pc .nm{font-family:'Fraunces',serif;font-size:14px;color:var(--pri);font-weight:600;margin:3px 0 1px}
.cod{display:inline-block;margin-top:6px;background:#FBE8EC;color:var(--pink);font-weight:800;font-size:8.2px;letter-spacing:.12em;padding:3px 9px;border-radius:20px}
.cod.paid{background:#E3F3EA;color:#18794E}
.items{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.items th{background:var(--pri);color:#fff;font-weight:700;font-size:8.8px;letter-spacing:.05em;padding:8px 10px;text-align:right}
.items th:nth-child(-n+2){text-align:left}
.items td{padding:4px 10px;text-align:right;border-bottom:1px solid var(--line);vertical-align:middle}
.items td:nth-child(-n+2){text-align:left}
.prod{display:flex;align-items:center;gap:10px}
.prod img{width:54px;height:72px;object-fit:contain;background:#F6F1E8;border-radius:6px;box-shadow:0 0 0 1px var(--line2);flex:none}
.prod b{display:block;font-size:10.6px}
.prod span{font-size:8.6px;color:var(--muted)}
.items tr.tot td{background:#F7E6B5;border-top:1.5px solid #D4A84B;font-weight:800;color:#3B2A06;border-bottom:0;font-size:10.6px}
.sum{display:grid;grid-template-columns:1.3fr 1fr;gap:11px;margin-top:10px}
.sum.one{grid-template-columns:1fr}
.words{background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 14px}
.words .v{font-family:'Fraunces',serif;font-style:italic;font-size:11.5px;color:var(--pri);margin-top:2px}
.pay2{border-radius:12px;overflow:hidden;border:1px solid var(--line)}
.pay2 div{display:flex;justify-content:space-between;align-items:center;padding:5px 14px;background:#fff}
.pay2 .adv b{color:#18794E}
.pay2 .bal{background:linear-gradient(135deg,#A51C45,#7A1430);color:#fff;padding:8px 14px}
.pay2 .bal span{font-weight:700;letter-spacing:.03em}
.pay2 .bal b{font-size:15px;font-family:'Fraunces',serif;font-weight:600}
.legal{margin-top:7px;font-size:8.3px;color:var(--muted)}
.legal p{margin:1px 0}
.promo{margin-top:auto;padding-top:6px}
.thx{text-align:center}
.orn{display:flex;align-items:center;gap:10px;justify-content:center}
.orn:before,.orn:after{content:"";height:1px;flex:1;background:linear-gradient(90deg,transparent,#D4A84B)}
.orn:after{background:linear-gradient(90deg,#D4A84B,transparent)}
.orn svg{width:22px;height:22px}
.thx h2{margin:0;font-family:'Fraunces',serif;font-weight:500;font-size:21px;color:var(--pri)}
.thx h2 em{color:var(--pink);font-weight:500}
.thx p{margin:3px auto 0;max-width:560px;color:var(--muted)}
.thx .hi{font-family:'Noto Sans Devanagari',sans-serif;color:var(--acc);font-weight:600;font-size:10.8px;margin-top:2px}
.grid3{display:grid;grid-template-columns:1.12fr 1.04fr .84fr;gap:10px;margin-top:7px}
.grid3.g2{grid-template-columns:1.2fr 1fr}
.card{border-radius:12px;padding:10px 12px;background:#fff;border:1px solid var(--line);position:relative;overflow:hidden}
.ticket{background:linear-gradient(150deg,#0E5559,#072F32);color:#fff;text-align:center;border:0}
.ticket:before,.ticket:after{content:"";position:absolute;top:50%;width:14px;height:14px;border-radius:50%;background:var(--bg)}
.ticket:before{left:-7px}.ticket:after{right:-7px}
.ticket .lbl{color:var(--gold2)}
.ticket .off{font-family:'Fraunces',serif;font-size:24px;font-weight:500;color:var(--gold2);line-height:1.05;margin-top:2px}
.ticket .off small{font-size:12px;letter-spacing:.12em}
.ticket .code{display:inline-block;margin:4px 0 3px;padding:3px 13px;border:1.4px dashed var(--gold2);border-radius:6px;font-weight:800;letter-spacing:.2em;font-size:11.5px}
.ticket .s{font-size:7.9px;color:rgba(255,255,255,.82);line-height:1.35}
.ticket .s b{color:var(--gold2)}
.ticket .v{font-size:7.6px;color:rgba(255,255,255,.62);margin-top:3px}
.refer{background:linear-gradient(150deg,#A51C45,#6E1129);color:#fff;border:0}
.refer .lbl{color:#F6D7A0}
.refer h3{margin:2px 0 6px;font-family:'Fraunces',serif;font-weight:500;font-size:15px;line-height:1.2}
.refer .pts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px}
.refer .pts div{background:rgba(255,255,255,.1);border:1px solid rgba(246,215,160,.35);border-radius:8px;padding:5px 6px;text-align:center;font-size:8.4px;line-height:1.3}
.refer .pts b{display:block;font-family:'Fraunces',serif;font-size:14px;color:#F6D7A0;font-weight:500}
.refer .s{font-size:8.2px;color:rgba(255,255,255,.85);margin-top:5px}
.refer .s b{letter-spacing:.08em}
.rev{text-align:center;background:#fff}
.rev .stars{color:#D4A84B;font-size:12px;letter-spacing:2px;line-height:1;margin-top:4px}
.rev .box{width:64px;height:64px;margin:4px auto 3px}
.rev .t{font-size:8.6px;color:var(--muted);line-height:1.35}
.rev .t b{color:var(--pri)}
.grid2{display:grid;grid-template-columns:1.18fr 1fr;gap:10px;margin-top:8px}
.grid2.g1{grid-template-columns:1fr}
.edit{display:flex;padding:0;background:linear-gradient(135deg,#FBF0D6,#F3DDA8);border-color:#EAD39A}
.edit img{width:102px;align-self:center;aspect-ratio:3/4;height:auto;object-fit:contain;margin:6px 0 6px 6px;border-radius:8px;background:#fff;flex:none}
.edit .tx{padding:10px 12px;flex:1;display:flex;flex-direction:column}
.edit h3{margin:2px 0 3px;font-family:'Fraunces',serif;font-weight:500;font-size:16px;color:var(--pri);line-height:1.15}
.edit h3 em{color:var(--pink)}
.edit p{margin:0;color:#5b4a26;font-size:8.8px}
.edit .row{display:flex;align-items:flex-end;gap:8px;margin-top:auto;padding-top:6px}
.edit .row .q{width:54px;height:54px;background:#fff;padding:3px;border-radius:6px;flex:none}
.edit .row span{font-size:8.4px;color:#5b4a26;line-height:1.3}
.edit .row b{color:var(--pri)}
.look .thumbs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.look .th{display:flex;gap:7px;align-items:center}
.look .th img{width:54px;height:72px;object-fit:contain;background:#F6F1E8;border-radius:6px;box-shadow:0 0 0 1px var(--line2);flex:none}
.look .th b{display:block;font-size:9px;line-height:1.25}
.look .th span{font-size:8px;color:var(--muted)}
.look .s{margin-top:4px;font-size:8.4px;color:var(--muted)}
.look .s b{color:var(--pri)}
.care{margin-top:8px;display:grid;grid-template-columns:auto repeat(4,1fr);align-items:stretch;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden}
.care .h{background:var(--pri);color:var(--gold2);padding:7px 11px;display:flex;align-items:center;font-size:7.8px;font-weight:800;letter-spacing:.2em;line-height:1.3}
.care div:not(.h){padding:6px 9px;font-size:8.4px;line-height:1.3;display:flex;gap:6px;align-items:center;border-left:1px solid var(--line)}
.care i{font-style:normal;color:var(--gold);font-size:11px}
.strip{display:grid;grid-template-columns:1.12fr 1fr;gap:10px;margin-top:7px}
.strip>div{padding:7px 11px;border-radius:10px;font-size:8.6px;line-height:1.38}
.strip .pol{display:flex;gap:9px;align-items:center}
.strip .pol .q{width:48px;height:48px;flex:none;background:#fff;padding:3px;border-radius:6px}
.strip .u{display:block;margin-top:2px;color:var(--pri);font-weight:700}
.strip .b .u{color:var(--acc)}
.strip .a{background:#E7F1F0;border-left:3px solid var(--pri)}
.strip .b{background:#FBE8EC;border-left:3px solid var(--pink)}
.strip .a b{color:var(--pri)}.strip .b b{color:var(--acc)}
.hdr,.ftr{flex:none}
.ftr{background:var(--deep);color:rgba(255,255,255,.85);padding:9px 30px;display:flex;justify-content:space-between;align-items:center;font-size:9px;position:relative}
.ftr:before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--gg)}
.ftr .so{display:flex;gap:16px;align-items:center}
.ftr .so span{display:flex;gap:5px;align-items:center}
.ftr svg{width:12px;height:12px;stroke:var(--gold2);fill:none;stroke-width:1.8}
.ftr b{color:var(--gold2);letter-spacing:.05em;font-weight:700}
.q svg,.box svg{display:block;width:100%;height:100%}
@media screen and (max-width:820px){.page{zoom:.46}}
@media print{body{background:none}.bar{display:none}.page{margin:0;box-shadow:none;height:297mm;min-height:0}.page.long{height:auto;min-height:297mm}}
</style></head><body>
<div class="bar"><button onclick="window.print()">Print / Save as PDF</button><small>Tip: in the print window choose “Save as PDF”, paper A4, margins None, and tick “Background graphics”.</small></div>
<div class="page<?php echo $many ? ' long' : ''; ?>">
<div class="wm"><?php echo yf_inv_logo( 'C' ); // phpcs:ignore ?></div>
<header class="hdr">
 <svg class="pat" width="100%" height="100%"><defs><pattern id="pf" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><path d="M23 6c7 6 8 14 0 24C15 20 16 12 23 6Z" fill="none" stroke="#E9C46A" stroke-width=".9"/><path d="M23 13c3 3 3.5 7 0 11-3.5-4-3-8 0-11Z" fill="#E9C46A"/><path d="M23 30v12" stroke="#E9C46A" stroke-width=".7"/></pattern></defs><rect width="100%" height="100%" fill="url(#pf)"/></svg>
 <div>
  <div class="brand"><div class="mark"><?php echo yf_inv_logo( 'A' ); // phpcs:ignore ?></div><div class="word"><b>YASHI</b><i>FASHION</i></div></div>
  <div class="addr"><?php echo nl2br( $e( (string) yf_opt( 'gst_address', '' ) ) ); ?><br>
  <?php if ( yf_opt( 'gst_gstin', '' ) ) : ?><b>GSTIN:</b> <?php echo $e( yf_opt( 'gst_gstin' ) ); ?> &nbsp;·&nbsp; <?php endif; ?>State: <?php echo $e( yf_gst_state_label( yf_gst_home_state() ) ); ?></div>
 </div>
 <div class="meta"><h1><?php echo $e( $title ); ?></h1>
  <table><tr><td>Invoice no.</td><td><?php echo $e( $no ); ?></td></tr><tr><td>Date</td><td><?php echo $e( mysql2date( 'd-m-Y', $date ) ); ?></td></tr><tr><td>Order no.</td><td>#<?php echo $e( $o->get_order_number() ); ?></td></tr><tr><td>Place of supply</td><td><?php echo $e( 'export' === $doc['type'] ? 'Outside India (' . $doc['country'] . ')' : yf_gst_state_label( $doc['pos'] ) ); ?></td></tr></table>
 </div>
</header>
<main class="body">
 <div class="parties">
  <div class="pc"><div class="lbl">Bill / ship to</div><div class="nm"><?php echo $e( $name ); ?></div><?php echo wp_kses_post( $addr ); ?><?php if ( $doc['gstin'] ) : ?><br><b>GSTIN:</b> <?php echo $e( $doc['gstin'] ); ?><?php endif; ?></div>
  <div class="pc pay"><div class="lbl">Payment</div><div style="margin-top:3px"><?php echo $e( $pay ); ?></div>
  <?php if ( 'INR' !== $o->get_currency() ) : ?><div>Paid in <?php echo $e( $o->get_currency() ); ?> (1 INR = <?php echo $e( $doc['fx'] ); ?>). Amounts below in INR.</div><?php endif; ?>
  <span class="cod<?php echo $cod ? '' : ' paid'; ?>"><?php echo $cod ? 'CASH ON DELIVERY' : 'PAID ONLINE'; ?></span></div>
 </div>
 <table class="items">
  <tr><th style="width:24px">#</th><th>Item</th><th>HSN</th><th>Qty</th><th>Taxable value</th><th>GST %</th><?php echo $inter ? '<th>IGST</th>' : '<th>CGST</th><th>SGST</th>'; ?><th>Total ₹</th></tr>
  <?php foreach ( $rows as $i => $r ) : list( $l, $p ) = $r; $img = yf_inv_img( $p ); $sku = $p ? $p->get_sku() : ''; ?>
  <tr><td><?php echo (int) $i + 1; ?></td><td><div class="prod"><?php if ( $img ) : ?><img src="<?php echo esc_url( $img ); ?>" alt=""><?php endif; ?><div><b><?php echo $e( $l['name'] ); ?></b><?php if ( $sku ) : ?><span>Code: <?php echo $e( $sku ); ?></span><?php endif; ?></div></div></td><td><?php echo $e( $l['hsn'] ); ?></td><td><?php echo $e( $l['qty'] ? $l['qty'] : '—' ); ?></td><td><?php echo $e( $m( $l['taxable'] ) ); ?></td><td><?php echo $e( $reg ? $l['rate'] . '%' : '—' ); ?></td><?php echo $inter ? '<td>' . $e( $m( $l['igst'] ) ) . '</td>' : '<td>' . $e( $m( $l['cgst'] ) ) . '</td><td>' . $e( $m( $l['sgst'] ) ) . '</td>'; ?><td><?php echo $e( $m( $l['total'] ) ); ?></td></tr>
  <?php endforeach; ?>
  <tr class="tot"><td></td><td>Total</td><td></td><td></td><td><?php echo $e( $m( $doc['taxable'] ) ); ?></td><td></td><?php echo $inter ? '<td>' . $e( $m( $doc['igst'] ) ) . '</td>' : '<td>' . $e( $m( $doc['cgst'] ) ) . '</td><td>' . $e( $m( $doc['sgst'] ) ) . '</td>'; ?><td>₹<?php echo $e( $m( $doc['total'] ) ); ?></td></tr>
 </table>
 <div class="sum<?php echo $adv > 0 ? '' : ' one'; ?>">
  <div class="words"><div class="lbl">Amount in words</div><div class="v">Rupees <?php echo $e( yf_gst_words( $doc['total'] ) ); ?> only</div></div>
  <?php if ( $adv > 0 ) : ?><div class="pay2"><div class="adv"><span>Advance received online</span><b>₹<?php echo $e( $m( $adv ) ); ?></b></div><div class="bal"><span>Balance payable on delivery</span><b>₹<?php echo $e( $m( $o->get_total() ) ); ?></b></div></div><?php endif; ?>
 </div>
 <div class="legal">
  <?php if ( 'export' === $doc['type'] ) : ?><p><b>Supply meant for export under LUT without payment of integrated tax.</b><?php echo yf_opt( 'gst_lut', '' ) ? ' LUT ARN: ' . $e( yf_opt( 'gst_lut' ) ) : ''; ?></p><?php endif; ?>
  <?php if ( ! $reg ) : ?><p>Seller not registered under GST — no GST charged separately.</p><?php else : ?><p>Prices include GST. Tax payable on reverse charge: No. Shipping and packing are included in the item values (composite supply).</p><?php endif; ?>
  <p>This is a computer-generated document and does not need a signature.</p>
 </div>

 <section class="promo">
  <div class="thx">
   <div class="orn"><svg viewBox="0 0 24 24"><path d="M12 2c3 3 4 7 0 12C8 9 9 5 12 2Z" fill="#14676B"/><path d="M12 5.5c1.6 1.8 2 4 0 6.6-2-2.6-1.6-4.8 0-6.6Z" fill="#D4A84B"/><path d="M12 8c.7.8.8 1.8 0 2.9-.8-1.1-.7-2.1 0-2.9Z" fill="#1E5C9E"/><path d="M12 14v8" stroke="#B0821F" stroke-width="1.2"/></svg></div>
   <h2>Thank you, <em><?php echo $e( $first ); ?> ji</em>, for shopping with Yashi Fashion</h2>
   <p>Handpicked and quality-checked in Surat, packed with care just for you. We hope it adds sparkle to your special moments.</p>
   <div class="hi">आपका भरोसा ही हमारी सबसे बड़ी कमाई है — दिल से धन्यवाद!</div>
  </div>
  <?php $cards = (int) (bool) $gift + (int) (bool) $ref; ?>
  <div class="grid3<?php echo $cards < 2 ? ' g2' : ''; ?>">
   <?php if ( $gift ) : ?>
   <div class="card ticket"><div class="lbl">Loyal customer gift</div><div class="off">₹<?php echo $e( wc_format_decimal( $gift['amount'], 0 ) ); ?> <small>EXTRA OFF</small></div><div class="code"><?php echo $e( $gift['code'] ); ?></div>
    <div class="s">On your next order — <b>on top of</b> any official coupon running on our website. A separate thank-you gift, because you have already shopped with us.</div>
    <div class="v">Valid till <?php echo $e( $gift['valid'] ); ?><?php echo $gift['min'] > 0 ? ' · Orders above ₹' . $e( wc_format_decimal( $gift['min'], 0 ) ) : ''; ?> · Only for you</div></div>
   <?php endif; ?>
   <?php if ( $ref ) : ?>
   <div class="card refer"><div class="lbl">Refer &amp; earn</div><h3>Share the love with your friends</h3>
    <div class="pts"><div><b><?php echo $e( wc_format_decimal( yf_opt( 'ref_friend_percent', 10 ), 0 ) ); ?>% OFF</b>for your friend on their first order</div><div><b>₹<?php echo $e( wc_format_decimal( yf_opt( 'ref_reward_amount', 149 ), 0 ) ); ?></b>credit for you when they shop</div></div>
    <div class="s">Share your referral code <b><?php echo $e( $ref ); ?></b> with friends &amp; family.</div></div>
   <?php endif; ?>
   <div class="card rev"><div class="lbl">Rate your <?php echo $e( $rate_word ); ?></div><div class="stars">★★★★★</div><div class="box" data-qr="<?php echo esc_attr( $rev_url ); ?>" data-c="#0B4A4E"></div><div class="t">Scan &amp; <b>write a review</b><br>It means the world to us</div></div>
  </div>
  <?php if ( $promo_on || $also ) : ?>
  <div class="grid2<?php echo ( $promo_on && $also ) ? '' : ' g1'; ?>">
   <?php if ( $promo_on ) : ?>
   <div class="card edit"><?php if ( $promo_img ) : ?><img src="<?php echo esc_url( $promo_img ); ?>" alt=""><?php endif; ?><div class="tx"><div class="lbl"><?php echo $e( yf_opt( 'inv_promo_kicker', '' ) ); ?></div><h3><?php echo $promo_t; // phpcs:ignore -- escaped above ?></h3><p><?php echo $e( yf_opt( 'inv_promo_text', '' ) ); ?></p>
    <div class="row"><div class="q" data-qr="<?php echo esc_attr( yf_inv_utm( $promo_link, 'qr_promo' ) ); ?>" data-c="#3B2A06"></div><span>Scan to explore<br><b><?php echo $e( $site ); ?></b></span></div></div></div>
   <?php endif; ?>
   <?php if ( $also ) : ?>
   <div class="card look"><div class="lbl" style="margin-bottom:6px"><?php echo $also_cg ? 'Loved this design? Also in' : 'You may also love'; ?></div>
    <div class="thumbs"><?php foreach ( $also as $ap ) : $ai = yf_inv_img( $ap ); ?><div class="th"><?php if ( $ai ) : ?><img src="<?php echo esc_url( $ai ); ?>" alt=""><?php endif; ?><div><b><?php echo $e( $ap->get_name() ); ?></b><span>₹<?php echo $e( wc_format_decimal( $ap->get_price(), 0 ) ); ?></span></div></div><?php endforeach; ?></div>
    <div class="s"><?php if ( $also_cg && $also_more ) : ?>Plus <?php echo (int) $also_more; ?> more colour<?php echo $also_more > 1 ? 's' : ''; ?> — <?php endif; ?>search <b>“<?php echo $e( $also_cg && $also_key ? $also_key : 'new arrivals' ); ?>”</b> on <?php echo $e( $site ); ?></div></div>
   <?php endif; ?>
  </div>
  <?php endif; ?>
  <?php if ( ! $many ) : ?>
  <div class="care"><div class="h"><?php echo 'saree' === $cat ? 'SAREE<br>CARE' : 'CARE<br>TIPS'; ?></div><div><i>✦</i>Dry clean only for sequin &amp; handwork</div><div><i>✦</i>Iron on reverse, low heat, never on sequins</div><div><i>✦</i>Store folded in soft cotton or muslin</div><div><i>✦</i>Spray perfume before draping, not on fabric</div></div>
  <?php endif; ?>
  <div class="strip">
   <div class="a pol"><div class="q" data-qr="<?php echo esc_attr( $pol_url ); ?>" data-c="#0B4A4E"></div><div><b>Opening your parcel?</b> Record an unboxing video from the sealed parcel and check that the piece-code tag matches. Damaged, defective, wrong or missing item? Tell us within <b><?php echo (int) $ret; ?> days of delivery</b>. <span class="u">Scan for our Return &amp; Exchange Policy</span></div></div>
   <div class="b pol"><div class="q" data-qr="<?php echo esc_attr( $ig_url ); ?>" data-c="#8E1B36"></div><div><b>Need help or have a question?</b> DM us on Instagram <b><?php echo $e( $ig_at ); ?></b> with your order no. <b>#<?php echo $e( $o->get_order_number() ); ?></b> and photos. We are always happy to help. <span class="u">Scan to open our Instagram</span></div></div>
  </div>
 </section>
</main>
<footer class="ftr">
 <div class="so">
  <span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg><b><?php echo $e( $site ); ?></b></span>
  <span><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="#E9C46A"/></svg><b><?php echo $e( $ig_at ); ?></b></span>
 </div>
 <span>Made with love in Surat, Gujarat</span>
</footer>
</div>
<script src="<?php echo esc_url( YF_URL . 'assets/qrcode.js?v=' . YF_VER ); ?>"></script>
<script>
(function(){document.querySelectorAll('[data-qr]').forEach(function(el){try{var q=qrcode(0,'M');q.addData(el.getAttribute('data-qr'));q.make();var n=q.getModuleCount(),d='';for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))d+='M'+c+' '+r+'h1v1h-1z';el.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><path fill="'+(el.getAttribute('data-c')||'#000')+'" d="'+d+'"/></svg>';}catch(e){}});
/* More than one A4 page of content (long order or address): print on 2 pages instead of cutting the footer. */
var pg=document.querySelector('.page'),t=document.createElement('div');t.style.height='297mm';document.body.appendChild(t);var a4=t.getBoundingClientRect().height;t.remove();
function fit(){if(pg.scrollHeight>a4+1)pg.classList.add('long');}fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);})();
</script>
</body></html>
	<?php
	return ob_get_clean();
}
