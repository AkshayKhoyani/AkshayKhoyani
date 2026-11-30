<?php
/**
 * Static page template (About, Contact, policies, etc.).
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();
?>
<?php $td_wide = has_shortcode( (string) get_post_field( 'post_content', get_the_ID() ), 'td_tool' ) || has_shortcode( (string) get_post_field( 'post_content', get_the_ID() ), 'td_tools_hub' ); ?>
<div class="td-page <?php echo $td_wide ? 'td-wrap td-page-tool' : 'td-narrow'; ?>">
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
