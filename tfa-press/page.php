<?php
/**
 * Page.
 *
 * @package TFA_Press
 */

get_header();

while ( have_posts() ) :
	the_post();
	?>
	<div class="wrap">
		<?php tfa_breadcrumbs(); ?>
		<article id="post-<?php the_ID(); ?>" <?php post_class( 'page-content' ); ?>>
			<header class="archive-head">
				<h1><?php the_title(); ?></h1>
			</header>
			<div class="entry-content">
				<?php the_content(); ?>
			</div>
			<?php
			if ( comments_open() || get_comments_number() ) {
				comments_template();
			}
			?>
		</article>
	</div>
	<?php
endwhile;

get_footer();
