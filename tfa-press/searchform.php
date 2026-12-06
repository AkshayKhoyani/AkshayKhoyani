<?php
/**
 * Search form.
 *
 * @package TFA_Press
 */

$tfa_sid = wp_unique_id( 's-' );
?>
<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
	<label class="screen-reader-text" for="<?php echo esc_attr( $tfa_sid ); ?>"><?php esc_html_e( 'Search for:', 'tfa-press' ); ?></label>
	<input type="search" id="<?php echo esc_attr( $tfa_sid ); ?>" name="s" value="<?php echo esc_attr( get_search_query() ); ?>" placeholder="<?php esc_attr_e( 'Search AI tools, reviews, guides…', 'tfa-press' ); ?>">
	<button type="submit"><?php esc_html_e( 'Search', 'tfa-press' ); ?></button>
</form>
