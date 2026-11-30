<?php
/**
 * Footer.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
?>
</main>

<footer class="td-footer">
	<div class="td-wrap td-footer-inner">
		<div class="brand">
			<a class="td-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" style="margin-bottom:10px">
				<span class="dot">T</span>
				<span>Tender<span class="in">Direct</span></span>
			</a>
			<p><?php esc_html_e( 'India\'s free tender information portal — Central & State Govt, PSU, Bank, Municipal, Panchayat, Pvt Ltd and MNC tenders from official sources, updated every few hours.', 'tenderdirect' ); ?></p>
		</div>

		<div>
			<h4><?php esc_html_e( 'Organisations', 'tenderdirect' ); ?></h4>
			<ul>
				<?php foreach ( td_org_types() as $slug => $cfg ) :
					$term = get_term_by( 'slug', $cfg['slug'], 'org_type' );
					$url  = $term ? get_term_link( $term ) : '#';
					if ( is_wp_error( $url ) ) { $url = '#'; } ?>
					<li><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $cfg['label'] ); ?></a></li>
				<?php endforeach; ?>
			</ul>
		</div>

		<div>
			<h4><?php esc_html_e( 'Categories', 'tenderdirect' ); ?></h4>
			<ul>
				<?php $cats = array_slice( td_categories(), 0, 6 ); foreach ( $cats as $c ) :
					$term = get_term_by( 'name', $c, 'tender_category' );
					$url  = $term ? get_term_link( $term ) : '#';
					if ( is_wp_error( $url ) ) { $url = '#'; } ?>
					<li><a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $c ); ?></a></li>
				<?php endforeach; ?>
			</ul>
		</div>

		<div>
			<h4><?php esc_html_e( 'Company', 'tenderdirect' ); ?></h4>
			<ul>
				<?php
				if ( has_nav_menu( 'footer' ) ) {
					wp_nav_menu( array( 'theme_location' => 'footer', 'container' => false, 'items_wrap' => '%3$s', 'depth' => 1, 'fallback_cb' => false ) );
				} else {
					$about = get_page_by_path( 'about' );
					$contact = get_page_by_path( 'contact' );
					echo '<li><a href="' . esc_url( $about ? get_permalink( $about ) : '#' ) . '">' . esc_html__( 'About', 'tenderdirect' ) . '</a></li>';
					echo '<li><a href="' . esc_url( $contact ? get_permalink( $contact ) : '#' ) . '">' . esc_html__( 'Contact', 'tenderdirect' ) . '</a></li>';
				}
				?>
			</ul>
		</div>
	</div>
	<div class="td-footer-bar td-wrap">
		&copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> <?php bloginfo( 'name' ); ?>. <?php esc_html_e( 'Independent information portal — not affiliated with any government body. Always verify details in the official tender document.', 'tenderdirect' ); ?>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
