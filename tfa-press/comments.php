<?php
/**
 * Comments.
 *
 * @package TFA_Press
 */

if ( post_password_required() ) {
	return;
}
?>
<section id="comments" class="comments-area">
	<?php if ( have_comments() ) : ?>
		<div class="section-head">
			<h2>
				<?php
				printf(
					/* translators: %s count */
					esc_html( _n( '%s comment', '%s comments', get_comments_number(), 'tfa-press' ) ),
					esc_html( number_format_i18n( get_comments_number() ) )
				);
				?>
			</h2>
		</div>
		<ol class="comment-list">
			<?php
			wp_list_comments(
				array(
					'style'       => 'ol',
					'short_ping'  => true,
					'avatar_size' => 40,
				)
			);
			?>
		</ol>
		<?php the_comments_navigation(); ?>
	<?php endif; ?>
	<?php
	comment_form(
		array(
			'title_reply_before' => '<div class="section-head"><h2 id="reply-title" class="comment-reply-title">',
			'title_reply_after'  => '</h2></div>',
		)
	);
	?>
</section>
