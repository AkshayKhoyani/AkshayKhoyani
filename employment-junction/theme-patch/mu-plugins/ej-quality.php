<?php
/**
 * Plugin Name: EJ Content Quality (render-time)
 * Description: Dec 2026, after Search Central feedback (scaled-content concern).
 *   1. Removes the top "Practise for this exam" mock-test promo + floating button from
 *      post bodies. The promo was the first thing above the real job details and often
 *      named an unrelated exam (e.g. SSC CGL on a High Court job). Its <style> is kept
 *      because the bottom block uses the same classes.
 *   2. Re-words the bottom promo so it no longer claims the mock is "for this exam".
 *   Render-time only: stored post content is untouched, so this is fully reversible
 *   by deleting this file.
 */
defined( 'ABSPATH' ) || exit;

add_filter( 'the_content', function ( $html ) {
	if ( false === strpos( $html, 'ej-mock' ) ) {
		return $html;
	}

	// 1. Top block: keep only its <style> tags.
	$html = preg_replace_callback(
		'#<!-- ej-mock -->(.*?)<!-- /ej-mock -->#s',
		function ( $m ) {
			preg_match_all( '#<style[^>]*>.*?</style>#s', $m[1], $st );
			return '</p>' . implode( '', $st[0] ) . '<p>';
		},
		$html,
		1
	);

	// 2. Bottom block: neutral wording (general practice, not "this exam").
	$html = preg_replace(
		'#<h3>Ready for the exam\? Take the <b>#',
		'<h3>Free practice mock test: <b>',
		$html,
		1
	);

	return $html;
}, 30 );

// Styles for the hand-checked "ej-deep" sections on major recruitment pages.
add_action( 'wp_head', function () {
	if ( ! is_singular( 'ej_job' ) ) {
		return;
	}
	echo '<style id="ej-deep-css">.ej-deep-card{margin:14px 0 22px}.ej-deep-card img{display:block;width:100%;height:auto;border-radius:14px;box-shadow:0 6px 20px rgba(11,61,145,.12)}.ej-deep-card figcaption{font-size:13px;color:#64748b;margin-top:6px}.ej-steps{counter-reset:s;list-style:none;padding-left:0!important}.ej-steps li{position:relative;padding:10px 12px 10px 48px;margin:0 0 8px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc}.ej-steps li:before{counter-increment:s;content:counter(s);position:absolute;left:12px;top:10px;width:26px;height:26px;border-radius:50%;background:#15803d;color:#fff;font-weight:800;font-size:14px;display:grid;place-items:center}</style>' . "\n";
}, 20 );
