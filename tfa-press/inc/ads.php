<?php
/**
 * Ads: head code (AdSense / Auto ads / analytics), ads.txt, in-article and in-feed slots,
 * per-post "hide ads" switch.
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Whether ads may show on the current view.
 *
 * @return bool
 */
function tfa_ads_enabled() {
	if ( is_singular() && get_post_meta( get_queried_object_id(), '_tfa_no_ads', true ) ) {
		return false;
	}
	if ( is_404() || is_search() && ! have_posts() ) {
		return false;
	}
	return (bool) apply_filters( 'tfa_ads_enabled', true );
}

/**
 * Render a widget area as an ad slot, or nothing.
 *
 * @param string $area  Widget area id.
 * @param string $class Extra class.
 * @return string
 */
function tfa_get_ad( $area, $class = '' ) {
	if ( ! tfa_ads_enabled() || ! is_active_sidebar( $area ) ) {
		return '';
	}
	ob_start();
	dynamic_sidebar( $area );
	$html = trim( ob_get_clean() );
	if ( '' === $html ) {
		return '';
	}
	return '<div class="ad-slot ' . esc_attr( $class ) . '">' . $html . '</div>';
}

/**
 * Echo an ad slot.
 *
 * @param string $area  Widget area id.
 * @param string $class Extra class.
 */
function tfa_ad( $area, $class = '' ) {
	echo tfa_get_ad( $area, $class ); // phpcs:ignore WordPress.Security.EscapeOutput -- admin-provided widget HTML.
}

/**
 * Insert the in-article ad after top-level paragraph N, then every M paragraphs, up to a cap.
 * Paragraphs inside review boxes, tables, lists, quotes and figures are skipped.
 *
 * @param string $content Content.
 * @return string
 */
function tfa_insert_content_ads( $content ) {
	$ad = tfa_get_ad( 'ad-in-content', 'ad-slot--content' );
	if ( '' === $ad ) {
		return $content;
	}
	$first = max( 1, (int) get_theme_mod( 'tfa_ad_paragraph', 3 ) );
	$every = (int) get_theme_mod( 'tfa_ad_every', 6 );
	$max   = max( 1, (int) get_theme_mod( 'tfa_ad_max', 3 ) );

	$tokens = preg_split(
		'#(</p>|<(?:div|figure|table|details|ul|ol|blockquote|section|aside)\b[^>]*>|</(?:div|figure|table|details|ul|ol|blockquote|section|aside)>)#i',
		$content,
		-1,
		PREG_SPLIT_DELIM_CAPTURE
	);

	// Count top-level paragraphs first so we never put an ad after the last one.
	$depth = 0;
	$total = 0;
	foreach ( $tokens as $t ) {
		if ( preg_match( '#^<(div|figure|table|details|ul|ol|blockquote|section|aside)\b#i', $t ) ) {
			$depth++;
		} elseif ( preg_match( '#^</(div|figure|table|details|ul|ol|blockquote|section|aside)>#i', $t ) ) {
			$depth = max( 0, $depth - 1 );
		} elseif ( 0 === $depth && 0 === strcasecmp( $t, '</p>' ) ) {
			$total++;
		}
	}

	$out    = '';
	$depth  = 0;
	$count  = 0;
	$placed = 0;
	foreach ( $tokens as $t ) {
		$out .= $t;
		if ( preg_match( '#^<(div|figure|table|details|ul|ol|blockquote|section|aside)\b#i', $t ) ) {
			$depth++;
			continue;
		}
		if ( preg_match( '#^</(div|figure|table|details|ul|ol|blockquote|section|aside)>#i', $t ) ) {
			$depth = max( 0, $depth - 1 );
			continue;
		}
		if ( 0 !== $depth || 0 !== strcasecmp( $t, '</p>' ) ) {
			continue;
		}
		$count++;
		$due = $count === $first || ( $every > 0 && $count > $first && 0 === ( $count - $first ) % $every );
		if ( $due && $placed < $max && $count < $total ) {
			$out .= $ad;
			$placed++;
		}
	}
	return $out;
}

/**
 * In-feed ad between list items (after item N).
 *
 * @param int $index 1-based position of the item just printed.
 */
function tfa_maybe_feed_ad( $index ) {
	$after = (int) get_theme_mod( 'tfa_ad_feed_after', 3 );
	if ( $after > 0 && $index === $after ) {
		tfa_ad( 'ad-in-feed', 'ad-slot--feed' );
	}
}

/**
 * Header code from the Customizer (AdSense Auto ads / verification, Analytics...).
 */
function tfa_head_code() {
	$code = get_theme_mod( 'tfa_head_code', '' );
	if ( $code && tfa_ads_enabled() ) {
		echo "\n" . $code . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput -- only admins with unfiltered_html can save it.
	}
}
add_action( 'wp_head', 'tfa_head_code', 30 );

/**
 * Body-open code (e.g. Google Tag Manager noscript).
 */
function tfa_body_code() {
	$code = get_theme_mod( 'tfa_body_code', '' );
	if ( $code ) {
		echo "\n" . $code . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput -- only admins with unfiltered_html can save it.
	}
}
add_action( 'wp_body_open', 'tfa_body_code', 1 );

/**
 * Sanitize raw code: kept only for users allowed to post unfiltered HTML.
 *
 * @param string $value Value.
 * @return string
 */
function tfa_sanitize_code( $value ) {
	return current_user_can( 'unfiltered_html' ) ? (string) $value : wp_kses_post( $value );
}

/**
 * Serve /ads.txt from the Customizer when no physical file exists.
 */
function tfa_serve_ads_txt() {
	$uri = isset( $_SERVER['REQUEST_URI'] ) ? strtok( wp_unslash( $_SERVER['REQUEST_URI'] ), '?' ) : ''; // phpcs:ignore
	if ( '/ads.txt' !== $uri ) {
		return;
	}
	$txt = trim( (string) get_theme_mod( 'tfa_ads_txt', '' ) );
	if ( '' === $txt ) {
		return;
	}
	status_header( 200 );
	header( 'Content-Type: text/plain; charset=utf-8' );
	header( 'Cache-Control: public, max-age=3600' );
	echo $txt . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput -- plain text file.
	exit;
}
add_action( 'init', 'tfa_serve_ads_txt', 0 );

/**
 * "Hide ads on this post" checkbox in the editor sidebar (classic meta box, works in Gutenberg).
 */
function tfa_ads_meta_box() {
	foreach ( array( 'post', 'page' ) as $type ) {
		add_meta_box( 'tfa-ads', __( 'Ads', 'tfa-press' ), 'tfa_ads_meta_box_html', $type, 'side', 'low' );
	}
}
add_action( 'add_meta_boxes', 'tfa_ads_meta_box' );

/**
 * Meta box markup.
 *
 * @param WP_Post $post Post.
 */
function tfa_ads_meta_box_html( $post ) {
	wp_nonce_field( 'tfa_ads_meta', 'tfa_ads_nonce' );
	printf(
		'<label><input type="checkbox" name="tfa_no_ads" value="1" %s> %s</label>',
		checked( (bool) get_post_meta( $post->ID, '_tfa_no_ads', true ), true, false ),
		esc_html__( 'Hide ads on this page', 'tfa-press' )
	);
}

/**
 * Save the checkbox.
 *
 * @param int $post_id Post id.
 */
function tfa_ads_meta_save( $post_id ) {
	if ( ! isset( $_POST['tfa_ads_nonce'] ) || ! wp_verify_nonce( sanitize_key( $_POST['tfa_ads_nonce'] ), 'tfa_ads_meta' ) ) {
		return;
	}
	if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE || ! current_user_can( 'edit_post', $post_id ) ) {
		return;
	}
	if ( ! empty( $_POST['tfa_no_ads'] ) ) {
		update_post_meta( $post_id, '_tfa_no_ads', 1 );
	} else {
		delete_post_meta( $post_id, '_tfa_no_ads' );
	}
}
add_action( 'save_post', 'tfa_ads_meta_save' );
