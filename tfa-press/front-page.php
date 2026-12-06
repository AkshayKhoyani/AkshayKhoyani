<?php
/**
 * Homepage: newspaper layout.
 *
 * Hero (1 lead + 4) → Top picks → category blocks → newsletter → latest + sidebar.
 * If a static page is set as the homepage, its content is shown above the sections.
 *
 * @package TFA_Press
 */

get_header();

$total = (int) wp_count_posts()->publish;
?>
<div class="wrap">
	<?php if ( 'page' === get_option( 'show_on_front' ) && have_posts() ) : ?>
		<?php
		while ( have_posts() ) :
			the_post();
			if ( trim( get_the_content() ) ) :
				?>
				<div class="entry-content page-content section"><?php the_content(); ?></div>
				<?php
			endif;
		endwhile;
		?>
	<?php endif; ?>

	<?php if ( 0 === $total ) : ?>
		<div class="empty-state">
			<span class="kicker"><?php esc_html_e( 'Coming soon', 'tfa-press' ); ?></span>
			<h2><?php esc_html_e( 'Honest, hands-on reviews of the best AI tools.', 'tfa-press' ); ?></h2>
			<p><?php esc_html_e( 'We are testing tools right now. The first reviews and comparisons land here very soon.', 'tfa-press' ); ?></p>
		</div>
	<?php else : ?>

		<?php
		// Hero: sticky posts first, then latest.
		$sticky   = get_option( 'sticky_posts' );
		$hero     = array();
		if ( $sticky ) {
			$hero = tfa_section_posts(
				array(
					'post__in'    => $sticky,
					'numberposts' => 5,
				)
			);
		}
		if ( count( $hero ) < 5 ) {
			$hero = array_merge( $hero, tfa_section_posts( array( 'numberposts' => 5 - count( $hero ) ) ) );
		}
		$lead = array_shift( $hero );
		?>
		<section class="hero" aria-label="<?php esc_attr_e( 'Top stories', 'tfa-press' ); ?>">
			<?php tfa_card( $lead, 'hero', array( 'lcp' => true, 'heading' => 'h2' ) ); ?>
			<?php if ( $hero ) : ?>
				<div class="hero__side">
					<?php
					foreach ( $hero as $p ) {
						tfa_card( $p, 'row' );
					}
					?>
				</div>
			<?php endif; ?>
		</section>

		<?php
		// Top picks: tagged posts, else highest rated.
		$picks_tag = get_theme_mod( 'tfa_picks_tag', 'top-pick' );
		$picks     = array();
		if ( $picks_tag && term_exists( $picks_tag, 'post_tag' ) ) {
			$picks = tfa_section_posts(
				array(
					'tag'         => $picks_tag,
					'numberposts' => 4,
				)
			);
		}
		if ( count( $picks ) < 4 ) {
			$picks = array_merge(
				$picks,
				tfa_section_posts(
					array(
						'numberposts' => 4 - count( $picks ),
						'meta_key'    => '_tfa_rating', // phpcs:ignore WordPress.DB.SlowDBQuery
						'orderby'     => 'meta_value_num',
						'order'       => 'DESC',
					)
				)
			);
		}
		if ( count( $picks ) >= 2 ) :
			?>
			<section class="section picks">
				<div class="section-head">
					<h2><?php echo esc_html( get_theme_mod( 'tfa_picks_title', "Editor's Top Picks" ) ); ?></h2>
				</div>
				<div class="grid-4">
					<?php
					foreach ( $picks as $p ) {
						tfa_card( $p, 'grid' );
					}
					?>
				</div>
			</section>
		<?php endif; ?>

		<?php
		// Category blocks.
		$slugs = array_filter( array_map( 'trim', explode( ',', (string) get_theme_mod( 'tfa_home_cats', '' ) ) ) );
		if ( $slugs ) {
			$cats = array();
			foreach ( $slugs as $slug ) {
				$c = get_category_by_slug( $slug );
				if ( $c ) {
					$cats[] = $c;
				}
			}
		} else {
			$cats = get_categories(
				array(
					'orderby' => 'count',
					'order'   => 'DESC',
					'number'  => 4,
					'exclude' => array( (int) get_option( 'default_category' ) ),
				)
			);
		}
		$blocks = array();
		foreach ( $cats as $cat ) {
			$cp = tfa_section_posts(
				array(
					'cat'         => $cat->term_id,
					'numberposts' => 4,
				)
			);
			if ( $cp ) {
				$blocks[] = array( $cat, $cp );
			}
		}

		$render_block = function ( $cat, $cp, $compact ) {
			?>
			<section class="section">
				<div class="section-head">
					<h2><?php echo esc_html( $cat->name ); ?></h2>
					<a href="<?php echo esc_url( get_category_link( $cat ) ); ?>"><?php esc_html_e( 'View all →', 'tfa-press' ); ?></a>
				</div>
				<div class="cat-block">
					<?php
					$first = array_shift( $cp );
					tfa_card( $first, $compact ? 'grid' : 'hero', array( 'excerpt' => true ) );
					if ( $cp ) {
						echo '<div class="cat-block__list">';
						foreach ( $cp as $p ) {
							tfa_card( $p, 'row' );
						}
						echo '</div>';
					}
					?>
				</div>
			</section>
			<?php
		};

		if ( $blocks ) {
			$first_block = array_shift( $blocks );
			$render_block( $first_block[0], $first_block[1], false );
		}
		if ( $blocks ) {
			echo '<div class="cats-2">';
			foreach ( array_slice( $blocks, 0, 2 ) as $b ) {
				$render_block( $b[0], $b[1], true );
			}
			echo '</div>';
		}
		?>

		<?php
		$nl_action = get_theme_mod( 'tfa_newsletter_action', '' );
		if ( $nl_action ) :
			?>
			<section class="newsletter">
				<div>
					<span class="kicker"><?php esc_html_e( 'Newsletter', 'tfa-press' ); ?></span>
					<h2><?php echo esc_html( get_theme_mod( 'tfa_newsletter_title', 'The best new AI tools, every week.' ) ); ?></h2>
					<p><?php echo esc_html( get_theme_mod( 'tfa_newsletter_text', 'One short email with the tools worth your time, honest verdicts and the deals we find. No spam.' ) ); ?></p>
				</div>
				<form action="<?php echo esc_url( $nl_action ); ?>" method="post" target="_blank">
					<label class="screen-reader-text" for="nl-email"><?php esc_html_e( 'Email address', 'tfa-press' ); ?></label>
					<input id="nl-email" type="email" name="<?php echo esc_attr( get_theme_mod( 'tfa_newsletter_field', 'EMAIL' ) ); ?>" placeholder="you@example.com" required>
					<button class="btn" type="submit"><?php esc_html_e( 'Subscribe free', 'tfa-press' ); ?></button>
				</form>
			</section>
		<?php endif; ?>

		<?php
		$latest = tfa_section_posts( array( 'numberposts' => 8 ) );
		if ( $latest ) :
			?>
			<div class="layout">
				<section class="section">
					<div class="section-head">
						<h2><?php esc_html_e( 'Latest', 'tfa-press' ); ?> <span>/</span> <?php esc_html_e( 'Reviews & Guides', 'tfa-press' ); ?></h2>
						<?php if ( get_option( 'page_for_posts' ) ) : ?>
							<a href="<?php echo esc_url( get_permalink( get_option( 'page_for_posts' ) ) ); ?>"><?php esc_html_e( 'All articles →', 'tfa-press' ); ?></a>
						<?php endif; ?>
					</div>
					<div class="posts-list">
						<?php
						foreach ( $latest as $tfa_i => $p ) {
							tfa_card( $p, 'list', array( 'heading' => 'h3' ) );
							tfa_maybe_feed_ad( $tfa_i + 1 );
						}
						?>
					</div>
				</section>
				<?php get_sidebar(); ?>
			</div>
		<?php endif; ?>

	<?php endif; ?>
</div>
<?php
get_footer();
