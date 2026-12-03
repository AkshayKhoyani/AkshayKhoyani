<?php
/**
 * Plugin Name: EJ Cuelinks affiliate
 * Description: Loads the Cuelinks widget (converts Amazon/Flipkart/other merchant links into affiliate links) and shows an affiliate disclosure. Does nothing until EJ_CUELINKS_ID is set.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'EJ_CUELINKS_ID', '' ); // Cuelinks Channel / Publisher ID (cId) from the Cuelinks dashboard

add_action( 'wp_footer', function () {
	if ( is_admin() || '' === EJ_CUELINKS_ID ) { return; }
	echo '<p class="ej-aff-note" style="max-width:1100px;margin:10px auto;padding:0 16px;font-size:12px;color:#64748b;text-align:center">'
		. 'Disclosure: some links on this site (books, products) are affiliate links. If you buy through them we may earn a small commission at no extra cost to you. Govt job links are never affiliate links.'
		. '</p>';
	echo "<script>var cId='" . esc_js( EJ_CUELINKS_ID ) . "';(function(d,t){var s=d.createElement(t);s.async=true;s.src='https://cdn0.cuelinks.com/js/cuelinksv2.js';d.getElementsByTagName('body')[0].appendChild(s);}(document,'script'));</script>\n";
}, 99 );
