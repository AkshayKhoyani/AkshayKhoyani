<?php
/**
 * Fallback for single posts / attachments.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();
?>
<div class="td-page td-narrow">
	<?php while ( have_posts() ) : the_post(); ?>
		<h1><?php the_title(); ?></h1>
		<div class="entry-content"><?php the_content(); ?></div>
	<?php endwhile; ?>
</div>
<?php
get_footer();
