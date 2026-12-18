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
