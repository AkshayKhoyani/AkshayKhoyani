<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();
?>
<div class="wrap layout">
	<div>
		<?php ejt_breadcrumbs(); ?>

		<?php while ( have_posts() ) : the_post(); ?>
			<article <?php post_class( 'article' ); ?>>
				<?php
				$cats = get_the_category();
				if ( ! empty( $cats ) ) {
					echo '<span class="post-card__cat" style="color:var(--accent);font-weight:800;text-transform:uppercase;font-size:.72rem;letter-spacing:.04em">' . esc_html( $cats[0]->name ) . '</span>';
				}
				?>
				<h1 class="entry-title"><?php the_title(); ?></h1>

				<?php $ej_aid = (int) get_post_field( 'post_author', get_the_ID() ); ?>
				<div class="entry-meta">
					<span class="ej-by">✍️ By <a href="<?php echo esc_url( get_author_posts_url( $ej_aid ) ); ?>" rel="author"><?php echo esc_html( get_the_author_meta( 'display_name', $ej_aid ) ); ?></a> – Editor</span>
					<span>📅 <?php echo esc_html( get_the_date( 'j F Y' ) ); ?></span>
					<span>🕒 <?php echo esc_html( ejt_reading_time() ); ?></span>
					<?php if ( get_the_modified_date( 'Ymd' ) !== get_the_date( 'Ymd' ) ) : ?>
						<span>Updated: <?php echo esc_html( get_the_modified_date( 'j M Y' ) ); ?></span>
					<?php endif; ?>
				</div>

				<?php if ( has_post_thumbnail() ) : ?>
					<div class="featured" style="margin-bottom:18px">
						<?php the_post_thumbnail( 'full', array( 'style' => 'border-radius:12px;width:100%;height:auto', 'fetchpriority' => 'high', 'loading' => 'eager', 'sizes' => '(max-width:800px) 100vw, 800px' ) ); ?>
					</div>
				<?php endif; ?>

				<div class="entry-content">
					<?php
					the_content();
					wp_link_pages( array( 'before' => '<div class="page-links">Pages: ', 'after' => '</div>' ) );
					?>
				</div>

				<?php $ej_bio = get_the_author_meta( 'description', $ej_aid ); if ( $ej_bio ) : ?>
				<div class="ej-author" style="display:flex;gap:14px;align-items:flex-start;background:#f6f9ff;border:1px solid #dbe4f3;border-radius:16px;padding:16px;margin:26px 0 18px">
					<div aria-hidden="true" style="flex:0 0 56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#0b3d91,#7c3aed);color:#fff;font-weight:900;font-size:22px;display:grid;place-items:center"><?php echo esc_html( strtoupper( mb_substr( get_the_author_meta( 'first_name', $ej_aid ) ?: get_the_author_meta( 'display_name', $ej_aid ), 0, 1 ) . mb_substr( get_the_author_meta( 'last_name', $ej_aid ), 0, 1 ) ) ); ?></div>
					<div style="min-width:0">
						<div style="font-weight:800;font-size:17px;color:#0f172a"><a href="<?php echo esc_url( get_author_posts_url( $ej_aid ) ); ?>" rel="author" style="color:#0f172a"><?php echo esc_html( get_the_author_meta( 'display_name', $ej_aid ) ); ?></a> <span style="font-weight:700;font-size:13px;color:#1d4ed8;background:#e0e7ff;border-radius:999px;padding:2px 9px;margin-left:4px">Editor</span></div>
						<p style="margin:6px 0 6px;font-size:14.5px;line-height:1.6;color:#334155"><?php echo esc_html( $ej_bio ); ?></p>
						<a href="<?php echo esc_url( home_url( '/editorial-policy/' ) ); ?>" style="font-size:13.5px;font-weight:700">📜 Our editorial policy</a>
					</div>
				</div>
				<?php endif; ?>
				<?php
				$url   = rawurlencode( get_permalink() );
				$title = rawurlencode( get_the_title() );
				?>
				<div class="share-row" aria-label="Share">
					<a class="wa" href="https://api.whatsapp.com/send?text=<?php echo $title . '%20' . $url; ?>" rel="noopener nofollow" target="_blank">WhatsApp</a>
					<a class="tg" href="https://t.me/share/url?url=<?php echo $url; ?>&text=<?php echo $title; ?>" rel="noopener nofollow" target="_blank">Telegram</a>
					<a class="fb" href="https://www.facebook.com/sharer/sharer.php?u=<?php echo $url; ?>" rel="noopener nofollow" target="_blank">Facebook</a>
					<a class="tw" href="https://twitter.com/intent/tweet?url=<?php echo $url; ?>&text=<?php echo $title; ?>" rel="noopener nofollow" target="_blank">X</a>
				</div>

				<?php if ( has_tag() ) : ?>
					<div style="margin-top:18px"><?php the_tags( '<strong>Tags:</strong> ', ', ' ); ?></div>
				<?php endif; ?>
			</article>

			<?php
			/* More updates from the SAME section (jobs → jobs, results → results). Never an unfiltered list of everything. */
			$ejt_args = array(
				'numberposts'  => 4,
				'post_status'  => 'publish',
				'post_type'    => get_post_type(),
				'post__not_in' => array( get_the_ID() ),
				'orderby'      => 'date',
			);
			if ( 'post' === get_post_type() ) {
				$ejt_ids = wp_list_pluck( $cats, 'term_id' );
				if ( $ejt_ids ) {
					$ejt_args['category__in'] = $ejt_ids;
				}
			}
			$related = get_posts( $ejt_args );
			if ( $related ) : ?>
				<section class="section" style="padding:26px 0 0">
					<div class="section-head"><h2>More Latest Updates</h2></div>
					<div class="card-grid">
						<?php foreach ( $related as $p ) : ?>
							<a class="post-card" href="<?php echo esc_url( get_permalink( $p ) ); ?>" style="color:inherit">
								<div class="thumb"><?php echo get_the_post_thumbnail( $p, 'ejt_card', array( 'loading' => 'lazy' ) ); ?></div>
								<div class="body">
									<h3><?php echo esc_html( get_the_title( $p ) ); ?></h3>
									<span class="meta"><?php echo esc_html( get_the_date( 'j M Y', $p ) ); ?></span>
								</div>
							</a>
						<?php endforeach; ?>
					</div>
				</section>
			<?php endif; ?>

			<?php
			if ( comments_open() || get_comments_number() ) {
				comments_template();
			}
			?>
		<?php endwhile; ?>
	</div>

	<?php get_sidebar(); ?>
</div>
<?php get_footer(); ?>
