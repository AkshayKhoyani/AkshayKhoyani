<?php
/**
 * TFA Press functions and definitions.
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

define( 'TFA_VERSION', '1.0.1' );
define( 'TFA_DIR', get_template_directory() );
define( 'TFA_URI', get_template_directory_uri() );

require TFA_DIR . '/inc/template-tags.php';
require TFA_DIR . '/inc/seo.php';
require TFA_DIR . '/inc/shortcodes.php';
require TFA_DIR . '/inc/customizer.php';

/**
 * Theme setup.
 */
function tfa_setup() {
	load_theme_textdomain( 'tfa-press', TFA_DIR . '/languages' );

	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'align-wide' );
	add_theme_support( 'editor-styles' );
	add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script', 'navigation-widgets' ) );
	add_theme_support(
		'custom-logo',
		array(
			'height'      => 112,
			'width'       => 400,
			'flex-height' => true,
			'flex-width'  => true,
		)
	);

	add_image_size( 'tfa-hero', 1200, 675, true );
	add_image_size( 'tfa-card', 640, 360, true );
	add_image_size( 'tfa-thumb', 240, 180, true );

	register_nav_menus(
		array(
			'primary' => __( 'Primary menu', 'tfa-press' ),
			'footer'  => __( 'Footer links (bottom bar)', 'tfa-press' ),
		)
	);
}
add_action( 'after_setup_theme', 'tfa_setup' );

/**
 * Content width for embeds.
 */
function tfa_content_width() {
	$GLOBALS['content_width'] = 760;
}
add_action( 'after_setup_theme', 'tfa_content_width', 0 );

/**
 * Widget areas, including ad slots.
 */
function tfa_widgets_init() {
	$common = array(
		'before_widget' => '<section id="%1$s" class="widget %2$s">',
		'after_widget'  => '</section>',
		'before_title'  => '<h2 class="widget-title">',
		'after_title'   => '</h2>',
	);
	$areas  = array(
		'sidebar-1'        => array( __( 'Sidebar', 'tfa-press' ), __( 'Shown beside posts and archives.', 'tfa-press' ) ),
		'ad-header'        => array( __( 'Ad: Header (728x90)', 'tfa-press' ), __( 'Right side of the logo on desktop. Paste an AdSense unit in a Custom HTML widget.', 'tfa-press' ) ),
		'ad-below-nav'     => array( __( 'Ad: Below navigation', 'tfa-press' ), __( 'Full-width slot under the menu on every page.', 'tfa-press' ) ),
		'ad-in-content'    => array( __( 'Ad: Inside article', 'tfa-press' ), __( 'Inserted after the paragraph number set in Customizer > TFA Press > Ads.', 'tfa-press' ) ),
		'ad-after-content' => array( __( 'Ad: After article', 'tfa-press' ), __( 'Below the post content.', 'tfa-press' ) ),
		'ad-sidebar'       => array( __( 'Ad: Sidebar sticky', 'tfa-press' ), __( 'Sticks while scrolling at the bottom of the sidebar.', 'tfa-press' ) ),
		'footer-1'         => array( __( 'Footer column 1', 'tfa-press' ), '' ),
		'footer-2'         => array( __( 'Footer column 2', 'tfa-press' ), '' ),
		'footer-3'         => array( __( 'Footer column 3', 'tfa-press' ), '' ),
	);
	foreach ( $areas as $id => $info ) {
		register_sidebar(
			array_merge(
				$common,
				array(
					'id'          => $id,
					'name'        => $info[0],
					'description' => $info[1],
				)
			)
		);
	}
}
add_action( 'widgets_init', 'tfa_widgets_init' );

/**
 * Styles and scripts.
 */
function tfa_assets() {
	wp_enqueue_style( 'tfa-style', get_stylesheet_uri(), array(), TFA_VERSION );

	$accent = get_theme_mod( 'tfa_accent', '#4b3bff' );
	if ( $accent && '#4b3bff' !== strtolower( $accent ) ) {
		wp_add_inline_style( 'tfa-style', ':root{--tfa-accent:' . sanitize_hex_color( $accent ) . ';}' );
	}

	wp_enqueue_script( 'tfa-main', TFA_URI . '/assets/js/main.js', array(), TFA_VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );

	if ( is_singular() && comments_open() && get_option( 'thread_comments' ) ) {
		wp_enqueue_script( 'comment-reply' );
	}
}
add_action( 'wp_enqueue_scripts', 'tfa_assets' );

/**
 * Set the colour scheme before paint, to avoid a flash.
 */
function tfa_theme_mode_script() {
	$default = get_theme_mod( 'tfa_default_mode', 'light' );
	$js_def  = 'false';
	if ( 'dark' === $default ) {
		$js_def = 'true';
	} elseif ( 'auto' === $default ) {
		$js_def = "!!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)";
	}
	?>
<script>(function(){try{var s=localStorage.getItem('tfa_mode');var d=s?s==='dark':<?php echo $js_def; // phpcs:ignore WordPress.Security.EscapeOutput -- fixed strings above. ?>;if(d)document.documentElement.classList.add('dark');}catch(e){}})();</script>
	<?php
}
add_action( 'wp_head', 'tfa_theme_mode_script', 0 );

/**
 * Performance: remove what a content site does not need.
 */
function tfa_cleanup() {
	remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
	remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
	remove_action( 'wp_print_styles', 'print_emoji_styles' );
	remove_action( 'admin_print_styles', 'print_emoji_styles' );
	remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
	remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
	remove_filter( 'wp_mail', 'wp_staticize_emoji_for_email' );
	add_filter( 'emoji_svg_url', '__return_false' );

	remove_action( 'wp_head', 'rsd_link' );
	remove_action( 'wp_head', 'wlwmanifest_link' );
	remove_action( 'wp_head', 'wp_generator' );
	remove_action( 'wp_head', 'wp_shortlink_wp_head' );
	remove_action( 'wp_head', 'wp_oembed_add_discovery_links' );
	remove_action( 'wp_head', 'wp_oembed_add_host_js' );

	// Global styles and SVG duotone filters are block-theme features this theme does not use.
	remove_action( 'wp_enqueue_scripts', 'wp_enqueue_global_styles' );
	remove_action( 'wp_body_open', 'wp_global_styles_render_svg_filters' );
}
add_action( 'init', 'tfa_cleanup' );

/**
 * Remove the classic-theme helper stylesheet and the embed script on the front end.
 */
function tfa_dequeue() {
	wp_dequeue_style( 'classic-theme-styles' );
	wp_deregister_script( 'wp-embed' );
}
add_action( 'wp_enqueue_scripts', 'tfa_dequeue', 100 );

/**
 * The first image on the page (hero or featured) loads eagerly with high priority.
 *
 * @param array $attr Image attributes.
 * @return array
 */
function tfa_lcp_image( $attr ) {
	static $done = false;
	if ( ! $done && ! is_admin() && isset( $GLOBALS['tfa_lcp'] ) && $GLOBALS['tfa_lcp'] ) {
		$attr['loading']       = 'eager';
		$attr['fetchpriority'] = 'high';
		$attr['decoding']      = 'async';
		$done                  = true;
		$GLOBALS['tfa_lcp']    = false;
	}
	return $attr;
}
add_filter( 'wp_get_attachment_image_attributes', 'tfa_lcp_image' );

/**
 * Excerpt length and ending.
 */
add_filter(
	'excerpt_length',
	function () {
		return 26;
	}
);
add_filter(
	'excerpt_more',
	function () {
		return '…';
	}
);

/**
 * Body classes.
 *
 * @param array $classes Classes.
 * @return array
 */
function tfa_body_class( $classes ) {
	if ( ! is_active_sidebar( 'sidebar-1' ) && ! is_active_sidebar( 'ad-sidebar' ) ) {
		$classes[] = 'no-widgets';
	}
	return $classes;
}
add_filter( 'body_class', 'tfa_body_class' );

/**
 * Add ids to headings, build a table of contents, and insert the in-article ad.
 *
 * @param string $content Post content.
 * @return string
 */
function tfa_filter_content( $content ) {
	if ( ! is_singular( 'post' ) || ! in_the_loop() || ! is_main_query() ) {
		return $content;
	}

	// Heading ids.
	$toc  = array();
	$used = array();
	$content = preg_replace_callback(
		'#<h([23])([^>]*)>(.*?)</h\1>#is',
		function ( $m ) use ( &$toc, &$used ) {
			$attrs = $m[2];
			$text  = trim( wp_strip_all_tags( $m[3] ) );
			if ( '' === $text ) {
				return $m[0];
			}
			if ( preg_match( '/\sid=["\']([^"\']+)["\']/', $attrs, $idm ) ) {
				$id = $idm[1];
			} else {
				$base = sanitize_title( $text );
				$base = $base ? $base : 'section';
				$id   = $base;
				$i    = 2;
				while ( isset( $used[ $id ] ) ) {
					$id = $base . '-' . $i++;
				}
				$attrs .= ' id="' . esc_attr( $id ) . '"';
			}
			$used[ $id ] = true;
			$toc[]       = array(
				'level' => (int) $m[1],
				'id'    => $id,
				'text'  => $text,
			);
			return '<h' . $m[1] . $attrs . '>' . $m[3] . '</h' . $m[1] . '>';
		},
		$content
	);

	// In-article ad after paragraph N.
	if ( is_active_sidebar( 'ad-in-content' ) ) {
		$after = max( 1, (int) get_theme_mod( 'tfa_ad_paragraph', 3 ) );
		ob_start();
		echo '<div class="ad-slot ad-slot--content">';
		dynamic_sidebar( 'ad-in-content' );
		echo '</div>';
		$ad    = ob_get_clean();
		$parts = explode( '</p>', $content );
		$last  = count( $parts ) - 1;
		if ( $last > $after ) {
			$out = '';
			foreach ( $parts as $i => $part ) {
				$out .= $part;
				if ( $i < $last ) {
					$out .= '</p>';
				}
				if ( $i === $after - 1 ) {
					$out .= $ad;
				}
			}
			$content = $out;
		}
	}

	// Table of contents before the first H2.
	$h2_count = count( array_filter( $toc, fn( $t ) => 2 === $t['level'] ) );
	if ( get_theme_mod( 'tfa_toc', true ) && $h2_count >= 3 ) {
		$list = '';
		foreach ( $toc as $item ) {
			$list .= sprintf( '<li class="toc-h%1$d"><a href="#%2$s">%3$s</a></li>', $item['level'], esc_attr( $item['id'] ), esc_html( $item['text'] ) );
		}
		$box  = '<details class="toc" open><summary>' . esc_html__( 'In this article', 'tfa-press' ) . '</summary><ol>' . $list . '</ol></details>';
		$pos  = stripos( $content, '<h2' );
		if ( false !== $pos ) {
			$content = substr( $content, 0, $pos ) . $box . substr( $content, $pos );
		}
	}

	// Plain tables (not already in a table block) scroll sideways on phones.
	$content = preg_replace( '#(?<!<figure class="wp-block-table">)(<table\b.*?</table>)#is', '<div class="table-wrap">$1</div>', $content );

	return $content;
}
add_filter( 'the_content', 'tfa_filter_content', 20 );

/**
 * External links in post content that point to affiliate programmes get rel="sponsored nofollow".
 * Any link wrapped by the [tfa_button]/[tfa_verdict] shortcodes is already marked. This catches
 * links added by hand whose URL contains a common affiliate marker.
 *
 * @param string $content Content.
 * @return string
 */
function tfa_mark_affiliate_links( $content ) {
	if ( ! is_singular() ) {
		return $content;
	}
	$markers = apply_filters( 'tfa_affiliate_markers', array( 'ref=', 'via=', 'aff', 'partner', 'fpr=', 'impact.com', 'sjv.io', 'pxf.io', 'go.', 'try.', 'get.' ) );
	return preg_replace_callback(
		'#<a\s([^>]*href=["\']https?://[^"\']+["\'][^>]*)>#i',
		function ( $m ) use ( $markers ) {
			$tag = $m[1];
			if ( stripos( $tag, 'rel=' ) !== false ) {
				return $m[0];
			}
			if ( ! preg_match( '/href=["\'](https?:\/\/[^"\']+)["\']/i', $tag, $hm ) ) {
				return $m[0];
			}
			$url  = $hm[1];
			$host = wp_parse_url( $url, PHP_URL_HOST );
			if ( ! $host || wp_parse_url( home_url(), PHP_URL_HOST ) === $host ) {
				return $m[0];
			}
			foreach ( $markers as $marker ) {
				if ( stripos( $url, $marker ) !== false ) {
					return '<a ' . $tag . ' rel="sponsored nofollow noopener" target="_blank">';
				}
			}
			return '<a ' . $tag . ' rel="noopener" target="_blank">';
		},
		$content
	);
}
add_filter( 'the_content', 'tfa_mark_affiliate_links', 30 );

/**
 * Store the review rating from a [tfa_verdict] shortcode in post meta, so cards can show it.
 *
 * @param int $post_id Post id.
 */
function tfa_save_rating_meta( $post_id ) {
	if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
		return;
	}
	$content = get_post_field( 'post_content', $post_id );
	if ( preg_match( '/\[tfa_verdict[^\]]*\srating=["\']?([0-9.]+)/i', $content, $m ) ) {
		update_post_meta( $post_id, '_tfa_rating', min( 5, max( 0, (float) $m[1] ) ) );
	} else {
		delete_post_meta( $post_id, '_tfa_rating' );
	}
}
add_action( 'save_post_post', 'tfa_save_rating_meta' );

/**
 * Count post views cheaply (used for "Popular" lists). Skips logged-in users and bots.
 */
function tfa_count_view() {
	if ( ! is_singular( 'post' ) || is_user_logged_in() || is_preview() ) {
		return;
	}
	$ua = isset( $_SERVER['HTTP_USER_AGENT'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ) : '';
	if ( '' === $ua || preg_match( '/bot|crawl|spider|slurp|preview|lighthouse/i', $ua ) ) {
		return;
	}
	$id = get_queried_object_id();
	update_post_meta( $id, '_tfa_views', (int) get_post_meta( $id, '_tfa_views', true ) + 1 );
}
add_action( 'template_redirect', 'tfa_count_view' );

/**
 * Editor stylesheet so the block editor looks closer to the front end.
 */
function tfa_editor_styles() {
	add_editor_style( 'style.css' );
}
add_action( 'admin_init', 'tfa_editor_styles' );
