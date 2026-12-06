<?php
/**
 * Single post.
 *
 * @package TFA_Press
 */

get_header();

while ( have_posts() ) :
	the_post();
	$post_obj = get_post();
	?>
	<div class="wrap">
		<?php tfa_breadcrumbs(); ?>
		<div class="layout">
			<article id="post-<?php the_ID(); ?>" <?php post_class(); ?>>
				<header class="article-head">
					<?php tfa_kicker(); ?>
					<h1><?php the_title(); ?></h1>
					<?php if ( has_excerpt() ) : ?>
						<p class="dek"><?php echo esc_html( get_the_excerpt() ); ?></p>
					<?php endif; ?>
					<div class="byline">
						<?php echo get_avatar( $post_obj->post_author, 84, '', '', array( 'loading' => 'eager' ) ); ?>
						<div>
							<div class="byline__name"><?php the_author_posts_link(); ?></div>
							<?php tfa_meta( $post_obj, false ); ?>
						</div>
					</div>
				</header>

				<?php if ( has_post_thumbnail() ) : ?>
					<figure class="article-figure">
						<div class="thumb">
							<?php
							$GLOBALS['tfa_lcp'] = true;
							the_post_thumbnail( 'tfa-hero', array( 'sizes' => '(max-width: 1024px) 100vw, 860px' ) );
							$GLOBALS['tfa_lcp'] = false;
							?>
						</div>
						<?php if ( get_the_post_thumbnail_caption() ) : ?>
							<figcaption><?php the_post_thumbnail_caption(); ?></figcaption>
						<?php endif; ?>
					</figure>
				<?php endif; ?>

				<?php if ( get_theme_mod( 'tfa_disclosure', true ) ) : ?>
					<p class="disclosure">
						<?php echo esc_html( get_theme_mod( 'tfa_disclosure_text', 'We test every tool we write about. If you buy through our links we may earn a commission, at no extra cost to you.' ) ); ?>
						<?php
						$disc_url = get_theme_mod( 'tfa_disclosure_url', '' );
						if ( ! $disc_url ) {
							$disc_page = get_page_by_path( 'affiliate-disclosure' );
							$disc_url  = $disc_page ? get_permalink( $disc_page ) : '';
						}
						if ( $disc_url ) :
							?>
							<a href="<?php echo esc_url( $disc_url ); ?>"><?php esc_html_e( 'Learn more', 'tfa-press' ); ?></a>
						<?php endif; ?>
					</p>
				<?php endif; ?>

				<div class="entry-content">
					<?php
					the_content();
					wp_link_pages(
						array(
							'before' => '<nav class="pagination"><div class="nav-links">',
							'after'  => '</div></nav>',
						)
					);
					?>
				</div>

				<?php if ( is_active_sidebar( 'ad-after-content' ) ) : ?>
					<div class="ad-slot"><?php dynamic_sidebar( 'ad-after-content' ); ?></div>
				<?php endif; ?>

				<?php
				$tags = get_the_tags();
				if ( $tags ) :
					?>
					<div class="tags">
						<?php foreach ( $tags as $t ) : ?>
							<a href="<?php echo esc_url( get_tag_link( $t ) ); ?>">#<?php echo esc_html( $t->name ); ?></a>
						<?php endforeach; ?>
					</div>
				<?php endif; ?>

				<?php
				$share_url   = rawurlencode( get_permalink() );
				$share_title = rawurlencode( wp_strip_all_tags( get_the_title() ) );
				?>
				<div class="share">
					<span class="share__label"><?php esc_html_e( 'Share', 'tfa-press' ); ?></span>
					<a href="https://twitter.com/intent/tweet?url=<?php echo $share_url; // phpcs:ignore ?>&text=<?php echo $share_title; // phpcs:ignore ?>" target="_blank" rel="noopener nofollow" aria-label="X"><?php echo tfa_icon( 'x' ); // phpcs:ignore ?></a>
					<a href="https://www.facebook.com/sharer/sharer.php?u=<?php echo $share_url; // phpcs:ignore ?>" target="_blank" rel="noopener nofollow" aria-label="Facebook"><?php echo tfa_icon( 'facebook' ); // phpcs:ignore ?></a>
					<a href="https://www.linkedin.com/sharing/share-offsite/?url=<?php echo $share_url; // phpcs:ignore ?>" target="_blank" rel="noopener nofollow" aria-label="LinkedIn"><?php echo tfa_icon( 'linkedin' ); // phpcs:ignore ?></a>
					<a href="https://pinterest.com/pin/create/button/?url=<?php echo $share_url; // phpcs:ignore ?>&description=<?php echo $share_title; // phpcs:ignore ?>" target="_blank" rel="noopener nofollow" aria-label="Pinterest"><?php echo tfa_icon( 'pinterest' ); // phpcs:ignore ?></a>
					<button type="button" data-copy="<?php echo esc_url( get_permalink() ); ?>" aria-label="<?php esc_attr_e( 'Copy link', 'tfa-press' ); ?>"><?php echo tfa_icon( 'link' ); // phpcs:ignore ?></button>
				</div>

				<?php if ( get_theme_mod( 'tfa_author_box', true ) ) : ?>
					<section class="author-box">
						<?php echo get_avatar( $post_obj->post_author, 144 ); ?>
						<div>
							<span class="kicker"><?php esc_html_e( 'About the author', 'tfa-press' ); ?></span>
							<h3><a href="<?php echo esc_url( get_author_posts_url( $post_obj->post_author ) ); ?>"><?php the_author(); ?></a></h3>
							<p>
								<?php
								$bio = get_the_author_meta( 'description' );
								echo esc_html( $bio ? $bio : __( 'Tests AI tools hands-on and writes about the ones worth paying for.', 'tfa-press' ) );
								?>
							</p>
						</div>
					</section>
				<?php endif; ?>

				<?php
				if ( get_theme_mod( 'tfa_related', true ) ) :
					$cat     = tfa_primary_category();
					$related = get_posts(
						array(
							'numberposts'         => 3,
							'post__not_in'        => array( get_the_ID() ),
							'cat'                 => $cat ? $cat->term_id : 0,
							'ignore_sticky_posts' => true,
							'no_found_rows'       => true,
						)
					);
					if ( $related ) :
						?>
						<section class="related section">
							<div class="section-head"><h2><?php esc_html_e( 'Keep reading', 'tfa-press' ); ?></h2></div>
							<div class="grid-3">
								<?php
								foreach ( $related as $p ) {
									tfa_card( $p, 'grid' );
								}
								?>
							</div>
						</section>
						<?php
					endif;
				endif;
				?>

				<?php
				if ( comments_open() || get_comments_number() ) {
					comments_template();
				}
				?>
			</article>
			<?php get_sidebar(); ?>
		</div>
	</div>
	<?php
endwhile;

get_footer();
