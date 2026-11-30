<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
<form role="search" method="get" class="td-searchform" action="<?php echo esc_url( get_post_type_archive_link( 'tender' ) ?: home_url( '/' ) ); ?>">
	<input type="search" class="td-input" name="q" placeholder="<?php esc_attr_e( 'Search tenders…', 'tenderdirect' ); ?>" value="<?php echo esc_attr( isset( $_GET['q'] ) ? wp_unslash( $_GET['q'] ) : get_search_query() ); ?>">
	<button class="td-btn td-btn-primary" type="submit"><?php esc_html_e( 'Search', 'tenderdirect' ); ?></button>
</form>
