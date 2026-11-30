<?php
/**
 * TenderDirect theme bootstrap.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'TD_VERSION', '5.6.0' );
define( 'TD_DIR', get_template_directory() );
define( 'TD_URI', get_template_directory_uri() );

/**
 * Theme supports & menus.
 */
function td_setup() {
	load_theme_textdomain( 'tenderdirect', TD_DIR . '/languages' );
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support( 'custom-logo', array( 'height' => 60, 'width' => 200, 'flex-height' => true, 'flex-width' => true ) );

	register_nav_menus( array(
		'primary' => __( 'Primary Menu', 'tenderdirect' ),
		'footer'  => __( 'Footer Menu', 'tenderdirect' ),
	) );
}
add_action( 'after_setup_theme', 'td_setup' );

/**
 * Assets.
 */
function td_assets() {
	wp_enqueue_style( 'tenderdirect', get_stylesheet_uri(), array(), TD_VERSION );

	wp_enqueue_script( 'tenderdirect', TD_URI . '/assets/js/theme.js', array(), TD_VERSION, true );
	wp_localize_script( 'tenderdirect', 'TD', array( 'home' => esc_url_raw( home_url( '/' ) ) ) );
}
add_action( 'wp_enqueue_scripts', 'td_assets' );

/**
 * No-flash dark-mode: apply the stored theme class before paint.
 */
function td_no_flash() {
	?>
	<script>(function(){try{var t=localStorage.getItem('td-theme');if(t==='dark'||(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();</script>
	<?php
}
add_action( 'wp_head', 'td_no_flash', 1 );

/**
 * Add the theme body class so our CSS scopes cleanly.
 */
function td_body_class( $classes ) {
	$classes[] = 'tenderdirect';
	return $classes;
}
add_filter( 'body_class', 'td_body_class' );

/**
 * Widgets — footer columns.
 */
function td_widgets() {
	for ( $i = 1; $i <= 3; $i++ ) {
		register_sidebar( array(
			'name'          => sprintf( __( 'Footer %d', 'tenderdirect' ), $i ),
			'id'            => 'footer-' . $i,
			'before_widget' => '<div class="td-foot-widget %2$s">',
			'after_widget'  => '</div>',
			'before_title'  => '<h4>',
			'after_title'   => '</h4>',
		) );
	}
}
add_action( 'widgets_init', 'td_widgets' );

/* Load modules. */
require_once TD_DIR . '/inc/helpers.php';
require_once TD_DIR . '/inc/lifecycle.php';
require_once TD_DIR . '/inc/cpt.php';
require_once TD_DIR . '/inc/meta.php';
require_once TD_DIR . '/inc/rest.php';
require_once TD_DIR . '/inc/query.php';
require_once TD_DIR . '/inc/importer.php';
require_once TD_DIR . '/inc/seo.php';
require_once TD_DIR . '/inc/shortcodes.php';
require_once TD_DIR . '/inc/i18n.php';
require_once TD_DIR . '/inc/home.php';
require_once TD_DIR . '/inc/tools.php';
require_once TD_DIR . '/inc/results.php';
require_once TD_DIR . '/inc/alerts.php';
