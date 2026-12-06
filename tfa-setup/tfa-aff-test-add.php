<?php
/** One-time: temporary test of ads + affiliate features. Deletes itself. Undone by tfa-aff-test-remove.php */
defined( 'ABSPATH' ) || exit;
add_action( 'init', function () {
	@unlink( __FILE__ ); // phpcs:ignore
	if ( get_option( 'tfa_afftest' ) ) { return; }
	set_theme_mod( 'tfa_go_links', "demo = https://example.com/?ref=tfa-demo" );
	// Dummy ad boxes in two areas.
	$w = get_option( 'widget_custom_html', array() );
	$w[901] = array( 'title' => '', 'content' => '<div style="height:250px;background:repeating-linear-gradient(45deg,#ddd,#ddd 10px,#eee 10px,#eee 20px);display:grid;place-items:center;font:700 14px sans-serif;color:#555">TEST AD 300x250</div>' );
	$w[902] = $w[901];
	update_option( 'widget_custom_html', $w );
	$sb = get_option( 'sidebars_widgets', array() );
	$sb['ad-in-content'] = array( 'custom_html-901' );
	$sb['ad-in-feed']    = array( 'custom_html-902' );
	update_option( 'sidebars_widgets', $sb );
	$cat = get_category_by_slug( 'reviews' );
	$p   = str_repeat( "<p>Paragraph text for testing ad placement between top-level paragraphs in a long article.</p>\n", 4 );
	$id  = wp_insert_post( array(
		'post_title'   => 'Theme Test: Best AI Writers (Affiliate Layout)',
		'post_name'    => 'tfa-aff-test',
		'post_status'  => 'publish',
		'post_author'  => 1,
		'post_excerpt' => 'Temporary test post. It will be deleted.',
		'post_category' => $cat ? array( $cat->term_id ) : array(),
		'post_content' => "[tfa_compare]\nExample Writer | Best overall | 4.7 | \$29/mo | /go/demo/\nBudget Writer | Best budget pick | 4.3 | \$12/mo | /go/demo/\nTeam Writer | Best for teams | 4.4 | \$59/mo | /go/demo/\n[/tfa_compare]\n\n$p<h2>1. Example Writer</h2>\n[tfa_product rank=\"1\" badge=\"Best overall\" name=\"Example Writer\" rating=\"4.7\" price=\"From \$29/mo\" url=\"/go/demo/\" button=\"Try Example Writer\" coupon=\"SAVE20\" pros=\"Fast | Great templates | Brand voice\" cons=\"No free plan\"]Short summary of why this is the best overall pick.[/tfa_product]\n$p<h2>2. Budget Writer</h2>\n[tfa_product rank=\"2\" badge=\"Best budget\" name=\"Budget Writer\" rating=\"4.3\" price=\"\$12/mo\" url=\"/go/demo/\" pros=\"Cheap | Simple\" cons=\"Fewer templates\"]Good for beginners.[/tfa_product]\n$p<h2>Final verdict</h2>\n$p",
	) );
	update_post_meta( $id, '_tfa_test', 1 );
	update_option( 'tfa_afftest', 1 );
}, 99 );
