<?php
/**
 * Footer.
 *
 * @package TFA_Press
 */

?>
</main>

<footer class="site-footer">
	<div class="wrap">
		<div class="footer-grid">
			<div class="footer-brand">
				<p class="brand__name"><?php echo tfa_wordmark( get_bloginfo( 'name' ) ); // phpcs:ignore ?></p>
				<p><?php echo esc_html( get_theme_mod( 'tfa_footer_about', 'Independent, hands-on reviews of AI tools for creators, marketers and small businesses. We test the tools so you can pick the right one faster.' ) ); ?></p>
				<?php if ( tfa_social_links() ) : ?>
					<div class="share"><?php tfa_social_icons(); ?></div>
				<?php endif; ?>
			</div>
			<?php
			for ( $i = 1; $i <= 3; $i++ ) :
				if ( is_active_sidebar( 'footer-' . $i ) ) :
					?>
					<div class="footer-col"><?php dynamic_sidebar( 'footer-' . $i ); ?></div>
					<?php
				elseif ( 1 === $i ) :
					$cats = get_categories(
						array(
							'orderby' => 'count',
							'order'   => 'DESC',
							'number'  => 6,
							'exclude' => array( (int) get_option( 'default_category' ) ),
						)
					);
					?>
					<div class="footer-col">
						<h3><?php esc_html_e( 'Categories', 'tfa-press' ); ?></h3>
						<ul>
							<?php foreach ( $cats as $cat ) : ?>
								<li><a href="<?php echo esc_url( get_category_link( $cat ) ); ?>"><?php echo esc_html( $cat->name ); ?></a></li>
							<?php endforeach; ?>
						</ul>
					</div>
					<?php
				elseif ( 2 === $i ) :
					$recent = get_posts(
						array(
							'numberposts'   => 5,
							'no_found_rows' => true,
						)
					);
					?>
					<div class="footer-col">
						<h3><?php esc_html_e( 'Latest', 'tfa-press' ); ?></h3>
						<ul>
							<?php foreach ( $recent as $rp ) : ?>
								<li><a href="<?php echo esc_url( get_permalink( $rp ) ); ?>"><?php echo esc_html( get_the_title( $rp ) ); ?></a></li>
							<?php endforeach; ?>
						</ul>
					</div>
					<?php
				else :
					$pages = get_pages(
						array(
							'sort_column' => 'menu_order,post_title',
							'number'      => 6,
						)
					);
					?>
					<div class="footer-col">
						<h3><?php esc_html_e( 'Company', 'tfa-press' ); ?></h3>
						<ul>
							<?php foreach ( $pages as $pg ) : ?>
								<li><a href="<?php echo esc_url( get_permalink( $pg ) ); ?>"><?php echo esc_html( get_the_title( $pg ) ); ?></a></li>
							<?php endforeach; ?>
						</ul>
					</div>
					<?php
				endif;
			endfor;
			?>
		</div>
		<div class="footer-bottom">
			<span>
				<?php
				$copy = get_theme_mod( 'tfa_copyright', '' );
				echo $copy ? esc_html( $copy ) : esc_html( '© ' . wp_date( 'Y' ) . ' ' . get_bloginfo( 'name' ) . '. ' . __( 'All rights reserved.', 'tfa-press' ) );
				?>
			</span>
			<?php
			if ( has_nav_menu( 'footer' ) ) {
				wp_nav_menu(
					array(
						'theme_location' => 'footer',
						'container'      => false,
						'menu_class'     => 'menu',
						'depth'          => 1,
					)
				);
			}
			?>
		</div>
	</div>
</footer>

<button class="to-top" type="button" aria-label="<?php esc_attr_e( 'Back to top', 'tfa-press' ); ?>"><?php echo tfa_icon( 'up' ); // phpcs:ignore ?></button>
<?php wp_footer(); ?>
</body>
</html>
