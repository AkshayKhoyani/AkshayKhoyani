<?php
/**
 * 404.
 *
 * @package TFA_Press
 */

get_header();
?>
<div class="wrap">
	<div class="empty-state">
		<span class="kicker">404</span>
		<h1><?php esc_html_e( 'This page has moved or no longer exists.', 'tfa-press' ); ?></h1>
		<p><?php esc_html_e( 'Search for the tool or guide you were looking for:', 'tfa-press' ); ?></p>
		<div style="max-width:520px;margin:0 auto 24px"><?php get_search_form(); ?></div>
		<a class="btn" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Go to the homepage', 'tfa-press' ); ?></a>
	</div>
</div>
<?php
get_footer();
