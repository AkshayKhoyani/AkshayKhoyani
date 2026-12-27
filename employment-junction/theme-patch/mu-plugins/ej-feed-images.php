<?php
/**
 * Plugin Name: EJ Feed Images
 * Description: Adds each post's featured image to the RSS feeds (media:content + media:thumbnail) so Google News /
 * Publisher Center and feed readers show a picture with every story.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'rss2_ns', function () { echo 'xmlns:media="http://search.yahoo.com/mrss/"' . "\n"; } );
add_action( 'rss2_item', function () {
	$id = get_post_thumbnail_id();
	if ( ! $id ) { return; }
	$img = wp_get_attachment_image_src( $id, 'large' );
	if ( ! $img ) { return; }
	$type = get_post_mime_type( $id ) ?: 'image/jpeg';
	printf( "\t\t<media:content url=\"%s\" medium=\"image\" type=\"%s\" width=\"%d\" height=\"%d\" />\n\t\t<media:thumbnail url=\"%s\" />\n",
		esc_url( $img[0] ), esc_attr( $type ), (int) $img[1], (int) $img[2], esc_url( $img[0] ) );
} );
