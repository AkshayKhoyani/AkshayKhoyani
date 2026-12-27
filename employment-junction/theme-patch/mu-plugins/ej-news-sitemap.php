<?php
/* Plugin Name: EJ Google News sitemap
 * Description: /news-sitemap.xml – posts of the last 48 hours (jobs, results, admit cards, answer keys, exam dates, syllabus, daily current affairs) in Google News sitemap format. Also adds it to robots.txt. */
add_action( 'parse_request', function () {
	$path = strtok( $_SERVER['REQUEST_URI'] ?? '', '?' );
	if ( '/news-sitemap.xml' !== $path ) {
		return;
	}
	$q = new WP_Query( array(
		'post_type'      => array( 'post', 'ej_job', 'ej_result', 'ej_admit_card', 'ej_answer_key', 'ej_schedule', 'ej_syllabus' ),
		'post_status'    => 'publish',
		'posts_per_page' => 1000,
		'date_query'     => array( array( 'after' => '48 hours ago', 'column' => 'post_date_gmt' ) ),
		'orderby'        => 'date',
		'order'          => 'DESC',
		'no_found_rows'  => true,
	) );
	status_header( 200 );
	nocache_headers();
	header( 'Content-Type: application/xml; charset=UTF-8' );
	header( 'X-Robots-Tag: noindex, follow' );
	echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
	echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">' . "\n";
	foreach ( $q->posts as $p ) {
		printf(
			"<url><loc>%s</loc><news:news><news:publication><news:name>Employment Junction</news:name><news:language>en</news:language></news:publication><news:publication_date>%s</news:publication_date><news:title>%s</news:title></news:news></url>\n",
			esc_url( get_permalink( $p ) ),
			esc_html( get_post_time( 'c', true, $p ) ),
			esc_html( wp_strip_all_tags( get_the_title( $p ) ) )
		);
	}
	if ( ! $q->posts ) {
		// No posts in the last 48h (posting paused): list the latest updates as plain URLs so the sitemap is never empty.
		foreach ( get_posts( array( 'post_type' => array( 'ej_job', 'ej_result', 'ej_admit_card', 'ej_answer_key' ), 'post_status' => 'publish', 'numberposts' => 20 ) ) as $p ) {
			printf( "<url><loc>%s</loc><lastmod>%s</lastmod></url>\n", esc_url( get_permalink( $p ) ), esc_html( get_post_modified_time( 'c', true, $p ) ) );
		}
	}
	echo '</urlset>';
	exit;
}, 0 );
add_filter( 'robots_txt', function ( $out ) {
	return $out . "\nSitemap: " . home_url( '/news-sitemap.xml' ) . "\n";
}, 99 );
