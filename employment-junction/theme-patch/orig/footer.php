<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
</main><!-- #content -->

<footer class="site-footer">
	<div class="wrap">
		<div class="footer-grid">
			<div>
				<h3>Who We Are</h3>
				<?php
				if ( has_custom_logo() ) {
					the_custom_logo();
				}
				?>
				<p><?php echo wp_kses_post( ejt_opt( 'ejt_about' ) ); ?></p>
			</div>

			<div>
				<h3>Quick Links</h3>
				<?php
				if ( has_nav_menu( 'footer' ) ) {
					wp_nav_menu( array( 'theme_location' => 'footer', 'container' => false, 'depth' => 1 ) );
				} else {
					echo '<ul>';
					foreach ( ejt_home_sections() as $slug => $label ) {
						echo '<li><a href="' . esc_url( home_url( '/category/' . $slug . '/' ) ) . '">' . esc_html( $label ) . '</a></li>';
					}
					echo '</ul>';
				}
				?>
			</div>

			<div>
				<h3>Follow Us</h3>
				<ul>
					<?php
					$socials = array(
						'ejt_telegram'  => 'Telegram',
						'ejt_whatsapp'  => 'WhatsApp',
						'ejt_facebook'  => 'Facebook',
						'ejt_youtube'   => 'YouTube',
						'ejt_instagram' => 'Instagram',
					);
					foreach ( $socials as $id => $label ) {
						if ( ejt_opt( $id ) ) {
							echo '<li><a href="' . esc_url( ejt_opt( $id ) ) . '" rel="noopener">' . esc_html( $label ) . '</a></li>';
						}
					}
					?>
				</ul>
			</div>
		</div>
	</div>
	<div class="footer-bottom">
		<div class="wrap">
			© <?php echo esc_html( date_i18n( 'Y' ) ); ?> <?php echo esc_html( get_bloginfo( 'name' ) ); ?>. All rights reserved.
		</div>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>