<?php
/* Plugin Name: EJ Mock Tests in Sitemap
 * Description: Puts every mock test page (post type ej_test) into the Rank Math sitemap so Google finds them. */
add_filter( 'option_rank-math-options-sitemap', function ( $o ) {
	if ( is_array( $o ) ) { $o['pt_ej_test_sitemap'] = 'on'; }
	return $o;
} );
add_filter( 'rank_math/sitemap/exclude_post_type', function ( $exclude, $type ) {
	return 'ej_test' === $type ? false : $exclude;
}, 99, 2 );
