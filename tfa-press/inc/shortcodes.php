<?php
/**
 * Review shortcodes for affiliate content.
 *
 *   [tfa_verdict product="Jasper" rating="4.6" price="$39/mo" best_for="Marketing teams" url="https://..." button="Try Jasper free"]
 *       One-paragraph verdict.
 *   [/tfa_verdict]
 *
 *   [tfa_proscons pros="Fast | Great templates" cons="Pricey | No free plan"]
 *   [tfa_button url="https://..." label="Get 20% off" note="Affiliate link"]
 *   [tfa_note type="tip|warning|info" title="Pro tip"]Text[/tfa_note]
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Split "a | b | c" into a clean list.
 *
 * @param string $value Value.
 * @return array
 */
function tfa_split_list( $value ) {
	return array_values( array_filter( array_map( 'trim', explode( '|', (string) $value ) ) ) );
}

/**
 * Outbound affiliate link attributes.
 *
 * @return string
 */
function tfa_aff_rel() {
	return 'rel="sponsored nofollow noopener" target="_blank"';
}

/**
 * [tfa_verdict].
 *
 * @param array  $atts    Attributes.
 * @param string $content Summary.
 * @return string
 */
function tfa_sc_verdict( $atts, $content = '' ) {
	global $tfa_reviews;
	$a = shortcode_atts(
		array(
			'product'  => '',
			'rating'   => '',
			'price'    => '',
			'currency' => 'USD',
			'best_for' => '',
			'url'      => '',
			'button'   => '',
			'category' => 'BusinessApplication',
			'label'    => __( 'Our verdict', 'tfa-press' ),
		),
		$atts,
		'tfa_verdict'
	);

	$rating  = '' === $a['rating'] ? null : max( 0, min( 5, (float) $a['rating'] ) );
	$summary = wpautop( do_shortcode( trim( (string) $content ) ) );

	if ( null !== $rating && $a['product'] ) {
		$tfa_reviews   = is_array( $tfa_reviews ) ? $tfa_reviews : array();
		$tfa_reviews[] = array(
			'product'  => $a['product'],
			'rating'   => $rating,
			'price'    => $a['price'],
			'currency' => $a['currency'],
			'category' => $a['category'],
			'summary'  => $content,
		);
	}

	tfa_set_sticky_product( $a['product'], $a['url'], $a['button'], null === $rating ? '' : $rating );

	ob_start();
	?>
	<div class="verdict">
		<div class="verdict__head">
			<div>
				<div class="verdict__label"><?php echo esc_html( $a['label'] ); ?></div>
				<?php if ( $a['product'] ) : ?>
					<p class="verdict__product"><?php echo esc_html( $a['product'] ); ?></p>
				<?php endif; ?>
			</div>
			<?php if ( null !== $rating ) : ?>
				<div class="verdict__score">
					<?php echo tfa_stars( $rating ); // phpcs:ignore ?>
					<span class="verdict__num"><?php echo esc_html( number_format_i18n( $rating, 1 ) ); ?><small>/5</small></span>
				</div>
			<?php endif; ?>
		</div>
		<div class="verdict__body">
			<?php echo wp_kses_post( $summary ); ?>
			<?php if ( $a['price'] || $a['best_for'] ) : ?>
				<div class="verdict__facts">
					<?php if ( $a['price'] ) : ?>
						<span><?php esc_html_e( 'Price:', 'tfa-press' ); ?> <strong><?php echo esc_html( $a['price'] ); ?></strong></span>
					<?php endif; ?>
					<?php if ( $a['best_for'] ) : ?>
						<span><?php esc_html_e( 'Best for:', 'tfa-press' ); ?> <strong><?php echo esc_html( $a['best_for'] ); ?></strong></span>
					<?php endif; ?>
				</div>
			<?php endif; ?>
			<?php if ( $a['url'] ) : ?>
				<a class="btn" href="<?php echo esc_url( $a['url'] ); ?>" <?php echo tfa_aff_rel(); // phpcs:ignore ?>>
					<?php echo esc_html( $a['button'] ? $a['button'] : sprintf( /* translators: %s product */ __( 'Try %s', 'tfa-press' ), $a['product'] ) ); ?> →
				</a>
			<?php endif; ?>
		</div>
	</div>
	<?php
	return ob_get_clean();
}
add_shortcode( 'tfa_verdict', 'tfa_sc_verdict' );

/**
 * [tfa_proscons].
 *
 * @param array $atts Attributes.
 * @return string
 */
function tfa_sc_proscons( $atts ) {
	$a    = shortcode_atts(
		array(
			'pros'       => '',
			'cons'       => '',
			'pros_title' => __( 'What we like', 'tfa-press' ),
			'cons_title' => __( 'What could be better', 'tfa-press' ),
		),
		$atts,
		'tfa_proscons'
	);
	$cols = array(
		'pros' => array( $a['pros_title'], tfa_split_list( $a['pros'] ) ),
		'cons' => array( $a['cons_title'], tfa_split_list( $a['cons'] ) ),
	);
	$out  = '<div class="proscons">';
	foreach ( $cols as $key => $col ) {
		if ( empty( $col[1] ) ) {
			continue;
		}
		$out .= '<div class="proscons__col proscons__col--' . $key . '"><h4>' . esc_html( $col[0] ) . '</h4><ul>';
		foreach ( $col[1] as $item ) {
			$out .= '<li>' . esc_html( $item ) . '</li>';
		}
		$out .= '</ul></div>';
	}
	return $out . '</div>';
}
add_shortcode( 'tfa_proscons', 'tfa_sc_proscons' );

/**
 * [tfa_button].
 *
 * @param array $atts Attributes.
 * @return string
 */
function tfa_sc_button( $atts ) {
	$a = shortcode_atts(
		array(
			'url'   => '',
			'label' => __( 'Check price', 'tfa-press' ),
			'note'  => '',
		),
		$atts,
		'tfa_button'
	);
	if ( ! $a['url'] ) {
		return '';
	}
	$note = $a['note'] ? '<small>' . esc_html( $a['note'] ) . '</small>' : '';
	return '<div class="cta-btn"><a class="btn" href="' . esc_url( $a['url'] ) . '" ' . tfa_aff_rel() . '>' . esc_html( $a['label'] ) . ' →</a>' . $note . '</div>';
}
add_shortcode( 'tfa_button', 'tfa_sc_button' );

/**
 * [tfa_note].
 *
 * @param array  $atts    Attributes.
 * @param string $content Text.
 * @return string
 */
function tfa_sc_note( $atts, $content = '' ) {
	$a      = shortcode_atts(
		array(
			'type'  => 'info',
			'title' => '',
		),
		$atts,
		'tfa_note'
	);
	$type   = in_array( $a['type'], array( 'tip', 'warning', 'info' ), true ) ? $a['type'] : 'info';
	$titles = array(
		'tip'     => __( 'Pro tip', 'tfa-press' ),
		'warning' => __( 'Heads up', 'tfa-press' ),
		'info'    => __( 'Good to know', 'tfa-press' ),
	);
	$title  = $a['title'] ? $a['title'] : $titles[ $type ];
	return '<div class="note note--' . $type . '"><span class="note__title">' . esc_html( $title ) . '</span>' . wp_kses_post( wpautop( do_shortcode( trim( (string) $content ) ) ) ) . '</div>';
}
add_shortcode( 'tfa_note', 'tfa_sc_note' );

/**
 * Stop wpautop from wrapping our block-level shortcodes in stray <p> tags.
 *
 * @param string $content Content.
 * @return string
 */
function tfa_unautop_shortcodes( $content ) {
	return preg_replace( '#<p>\s*(\[/?tfa_[^\]]*\])\s*</p>#', '$1', $content );
}
add_filter( 'the_content', 'tfa_unautop_shortcodes', 10 );
