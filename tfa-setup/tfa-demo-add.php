<?php
/** One-time: add temporary layout-test posts (meta _tfa_test). Deletes itself. */
defined( 'ABSPATH' ) || exit;
add_action( 'init', function () {
	@unlink( __FILE__ ); // phpcs:ignore
	if ( get_option( 'tfa_demo_added' ) ) { return; }
	update_option( 'tfa_demo_added', 1 );
	$items = array(
		array( 'Best AI Video Generators for YouTube Creators', 'ai-video-tools', 4.7 ),
		array( 'ElevenLabs vs Murf: Which AI Voice Tool Sounds More Human?', 'comparisons', 4.4 ),
		array( 'How to Make Faceless YouTube Videos with AI in 30 Minutes', 'guides', null ),
		array( 'Jasper Review: Is It Still Worth $49 a Month?', 'ai-writing-tools', 4.1 ),
		array( 'The 9 Best AI Image Generators, Tested Side by Side', 'ai-image-tools', 4.6 ),
		array( 'Notion AI Review: The Assistant Inside Your Notes', 'ai-productivity-tools', 4.3 ),
		array( 'Best Free AI Background Removers Compared', 'ai-image-tools', 4.2 ),
		array( 'OpenAI Ships a Cheaper Voice Model: What Changes for Creators', 'ai-news', null ),
		array( 'Descript vs CapCut: Best AI Video Editor for Podcasters', 'comparisons', 4.5 ),
	);
	$i = 0;
	foreach ( $items as $it ) {
		$cat = get_category_by_slug( $it[1] );
		$id  = wp_insert_post( array(
			'post_title'   => $it[0],
			'post_status'  => 'publish',
			'post_excerpt' => 'A short layout-test summary so the card shows how a real excerpt looks on the homepage.',
			'post_content' => '<p>Temporary layout test content.</p>',
			'post_date'    => wp_date( 'Y-m-d H:i:s', time() - ( 9 - $i ) * 3600 ),
			'post_category' => $cat ? array( $cat->term_id ) : array(),
		) );
		update_post_meta( $id, '_tfa_test', 1 );
		if ( $it[2] ) { update_post_meta( $id, '_tfa_rating', $it[2] ); }
		$i++;
	}
}, 99 );
