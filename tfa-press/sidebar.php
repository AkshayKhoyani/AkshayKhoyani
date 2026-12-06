<?php
/**
 * Sidebar. Uses widgets when set, otherwise sensible defaults (popular posts + categories).
 *
 * @package TFA_Press
 */

?>
<aside class="sidebar" aria-label="<?php esc_attr_e( 'Sidebar', 'tfa-press' ); ?>">
	<?php if ( is_active_sidebar( 'sidebar-1' ) ) : ?>
		<?php dynamic_sidebar( 'sidebar-1' ); ?>
	<?php else : ?>
		<?php
		$exclude = is_singular() ? array( get_the_ID() ) : array();
		$popular = get_posts(
			array(
				'numberposts'   => 5,
				'meta_key'      => '_tfa_views', // phpcs:ignore WordPress.DB.SlowDBQuery
				'orderby'       => 'meta_value_num',
				'order'         => 'DESC',
				'post__not_in'  => $exclude,
				'no_found_rows' => true,
			)
		);
		if ( count( $popular ) < 3 ) {
			$popular = get_posts(
				array(
					'numberposts'   => 5,
					'post__not_in'  => $exclude,
					'no_found_rows' => true,
				)
			);
		}
		if ( $popular ) :
			?>
			<section class="widget">
				<h2 class="widget-title"><?php esc_html_e( 'Most read', 'tfa-press' ); ?></h2>
				<div class="popular-list">
					<?php
					foreach ( $popular as $p ) :
						?>
						<article class="card card--row">
							<div class="card__body">
								<h3 class="card__title"><a href="<?php echo esc_url( get_permalink( $p ) ); ?>"><?php echo esc_html( get_the_title( $p ) ); ?></a></h3>
								<?php tfa_kicker( $p ); ?>
							</div>
						</article>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>

		<?php
		$cats = get_categories(
			array(
				'orderby' => 'count',
				'order'   => 'DESC',
				'number'  => 12,
				'exclude' => array( (int) get_option( 'default_category' ) ),
			)
		);
		if ( $cats ) :
			?>
			<section class="widget">
				<h2 class="widget-title"><?php esc_html_e( 'Explore topics', 'tfa-press' ); ?></h2>
				<div class="cat-pills">
					<?php foreach ( $cats as $cat ) : ?>
						<a href="<?php echo esc_url( get_category_link( $cat ) ); ?>"><?php echo esc_html( $cat->name ); ?></a>
					<?php endforeach; ?>
				</div>
			</section>
		<?php endif; ?>
	<?php endif; ?>

	<?php if ( is_active_sidebar( 'ad-sidebar' ) ) : ?>
		<div class="sidebar__sticky ad-slot"><?php dynamic_sidebar( 'ad-sidebar' ); ?></div>
	<?php endif; ?>
</aside>
