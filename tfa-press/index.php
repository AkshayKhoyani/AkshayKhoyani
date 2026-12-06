<?php
/**
 * Archives, blog index, search results (fallback template).
 *
 * @package TFA_Press
 */

get_header();
?>
<div class="wrap">
	<?php tfa_breadcrumbs(); ?>
	<header class="archive-head">
		<?php if ( is_search() ) : ?>
			<span class="kicker"><?php esc_html_e( 'Search results', 'tfa-press' ); ?></span>
			<h1><?php echo esc_html( sprintf( /* translators: %s query */ __( '“%s”', 'tfa-press' ), get_search_query() ) ); ?></h1>
			<?php get_search_form(); ?>
		<?php elseif ( is_category() || is_tag() || is_tax() ) : ?>
			<span class="kicker"><?php echo is_category() ? esc_html__( 'Category', 'tfa-press' ) : esc_html__( 'Topic', 'tfa-press' ); ?></span>
			<h1><?php single_term_title(); ?></h1>
			<?php the_archive_description( '<div class="archive-desc">', '</div>' ); ?>
		<?php elseif ( is_author() ) : ?>
			<span class="kicker"><?php esc_html_e( 'Author', 'tfa-press' ); ?></span>
			<h1><?php echo esc_html( get_the_author_meta( 'display_name', get_queried_object_id() ) ); ?></h1>
			<p><?php echo esc_html( get_the_author_meta( 'description', get_queried_object_id() ) ); ?></p>
		<?php elseif ( is_archive() ) : ?>
			<h1><?php echo wp_kses_post( get_the_archive_title() ); ?></h1>
		<?php else : ?>
			<h1><?php echo esc_html( get_option( 'page_for_posts' ) ? get_the_title( get_option( 'page_for_posts' ) ) : __( 'Latest articles', 'tfa-press' ) ); ?></h1>
		<?php endif; ?>
	</header>

	<div class="layout">
		<div>
			<?php if ( have_posts() ) : ?>
				<div class="posts-list">
					<?php
					$tfa_i = 0;
					while ( have_posts() ) :
						the_post();
						tfa_card( get_post(), 'list', array( 'heading' => 'h2', 'lcp' => 0 === $tfa_i ) );
						tfa_maybe_feed_ad( ++$tfa_i );
					endwhile;
					?>
				</div>
				<?php tfa_pagination(); ?>
			<?php else : ?>
				<div class="empty-state">
					<h2><?php esc_html_e( 'Nothing here yet', 'tfa-press' ); ?></h2>
					<p><?php esc_html_e( 'Try a different search, or browse the latest reviews from the homepage.', 'tfa-press' ); ?></p>
					<?php get_search_form(); ?>
				</div>
			<?php endif; ?>
		</div>
		<?php get_sidebar(); ?>
	</div>
</div>
<?php
get_footer();
