<?php
/**
 * Static page template (About, Contact, policies, etc.).
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();
?>
<div class="td-page td-narrow">
	<?php while ( have_posts() ) : the_post(); ?>
		<h1><?php the_title(); ?></h1>
		<div class="entry-content">
			<?php the_content(); ?>
			<?php wp_link_pages(); ?>
		</div>
	<?php endwhile; ?>
</div>
<?php
get_footer();
