<?php
/**
 * Plugin Name: EJ AdSense
 * Description: Google AdSense site code in <head> (Auto ads) and /ads.txt for the publisher account.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'EJ_ADSENSE_CLIENT', 'ca-pub-6629654098143412' );

add_action( 'wp_head', function () {
	if ( is_admin() || is_preview() ) { return; }
	echo '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' . esc_attr( EJ_ADSENSE_CLIENT ) . '" crossorigin="anonymous"></script>' . "\n";
}, 1 );

// /ads.txt (authorises Google to sell ads on this site)
add_action( 'parse_request', function () {
	$path = trim( parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ), '/' );
	if ( 'ads.txt' !== $path ) { return; }
	header( 'Content-Type: text/plain; charset=utf-8' );
	echo 'google.com, ' . str_replace( 'ca-', '', EJ_ADSENSE_CLIENT ) . ", DIRECT, f08c47fec0942fa0\n";
	exit;
}, 0 );
