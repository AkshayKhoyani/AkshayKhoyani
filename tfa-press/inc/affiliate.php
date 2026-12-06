<?php
/**
 * Affiliate tools: short /go/ links, product cards, "at a glance" comparison table,
 * and a sticky call-to-action bar on reviews.
 *
 *   Customizer > TFA Press > Affiliate links, one per line:   jasper = https://jasper.ai/?fpr=you
 *   Then link to /go/jasper/ anywhere (buttons, text, menus). Change the URL once, it updates everywhere.
 *
 *   [tfa_product rank="1" badge="Best overall" name="Jasper" rating="4.6" price="From $39/mo"
 *       image="https://.../jasper.png" url="/go/jasper/" button="Try Jasper free"
 *       pros="Great templates | Brand voice" cons="No free plan"]Short summary.[/tfa_product]
 *
 *   [tfa_compare]
 *   Jasper | Best for marketing teams | 4.6 | $39/mo | /go/jasper/
 *   Writesonic | Best budget pick | 4.3 | $16/mo | /go/writesonic/
 *   [/tfa_compare]
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Parsed /go/ links: slug => url.
 *
 * @return array
 */
function tfa_go_links() {
	static $links = null;
	if ( null !== $links ) {
		return $links;
	}
	$links = array();
	foreach ( preg_split( '/\r\n|\r|\n/', (string) get_theme_mod( 'tfa_go_links', '' ) ) as $line ) {
		if ( ! preg_match( '/^\s*([a-z0-9_-]+)\s*[=|]\s*(https?:\/\/\S+)\s*$/i', $line, $m ) ) {
			continue;
		}
		$links[ strtolower( $m[1] ) ] = $m[2];
	}
	return $links;
}

/**
 * Redirect /go/{slug}/ to the affiliate URL.
 */
function tfa_go_redirect() {
	$uri = isset( $_SERVER['REQUEST_URI'] ) ? strtok( wp_unslash( $_SERVER['REQUEST_URI'] ), '?' ) : ''; // phpcs:ignore
	$home_path = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
	if ( ! preg_match( '#^' . preg_quote( rtrim( $home_path, '/' ), '#' ) . '/go/([a-z0-9_-]+)/?$#i', $uri, $m ) ) {
		return;
	}
	$links = tfa_go_links();
	$slug  = strtolower( $m[1] );
	if ( empty( $links[ $slug ] ) ) {
		return; // Unknown slug: let WordPress show the 404 page.
	}
	if ( ! is_user_logged_in() ) {
		$counts          = get_option( 'tfa_go_clicks', array() );
		$counts[ $slug ] = ( isset( $counts[ $slug ] ) ? (int) $counts[ $slug ] : 0 ) + 1;
		update_option( 'tfa_go_clicks', $counts, false );
	}
	nocache_headers();
	header( 'X-Robots-Tag: noindex, nofollow', true );
	wp_redirect( $links[ $slug ], 302, 'ToolkitForAll' ); // phpcs:ignore WordPress.Security.SafeRedirect -- admin-defined destinations.
	exit;
}
add_action( 'init', 'tfa_go_redirect', 1 );

/**
 * Keep crawlers away from /go/ links.
 *
 * @param string $output Robots.txt.
 * @return string
 */
function tfa_robots_go( $output ) {
	return $output . "Disallow: /go/\n";
}
add_filter( 'robots_txt', 'tfa_robots_go', 20 );

/**
 * Add the /go/ links to the content filter that marks affiliate links.
 *
 * @param string $content Content.
 * @return string
 */
function tfa_mark_go_links( $content ) {
	if ( ! is_singular() || false === stripos( $content, '/go/' ) ) {
		return $content;
	}
	return preg_replace_callback(
		'#<a\s([^>]*href=["\']([^"\']*/go/[a-z0-9_-]+/?)["\'][^>]*)>#i',
		function ( $m ) {
			if ( stripos( $m[1], 'rel=' ) !== false ) {
				return $m[0];
			}
			return '<a ' . $m[1] . ' rel="sponsored nofollow noopener" target="_blank">';
		},
		$content
	);
}
add_filter( 'the_content', 'tfa_mark_go_links', 29 );

/**
 * Remember the main product of a review for the sticky bar.
 *
 * @param string $name   Product.
 * @param string $url    URL.
 * @param string $label  Button label.
 * @param mixed  $rating Rating or ''.
 */
function tfa_set_sticky_product( $name, $url, $label, $rating ) {
	global $tfa_sticky;
	if ( empty( $tfa_sticky ) && $url ) {
		$tfa_sticky = compact( 'name', 'url', 'label', 'rating' );
	}
}

/**
 * [tfa_product] numbered product card for "Best X" lists.
 *
 * @param array  $atts    Attributes.
 * @param string $content Summary.
 * @return string
 */
function tfa_sc_product( $atts, $content = '' ) {
	$a = shortcode_atts(
		array(
			'rank'   => '',
			'badge'  => '',
			'name'   => '',
			'rating' => '',
			'price'  => '',
			'image'  => '',
			'url'    => '',
			'button' => '',
			'pros'   => '',
			'cons'   => '',
			'coupon' => '',
		),
		$atts,
		'tfa_product'
	);
	if ( '1' === (string) $a['rank'] ) {
		tfa_set_sticky_product( $a['name'], $a['url'], $a['button'], $a['rating'] );
	}
	$id     = $a['name'] ? 'product-' . sanitize_title( $a['name'] ) : '';
	$button = $a['button'] ? $a['button'] : sprintf( /* translators: %s product */ __( 'Try %s', 'tfa-press' ), $a['name'] );
	$pros   = tfa_split_list( $a['pros'] );
	$cons   = tfa_split_list( $a['cons'] );

	ob_start();
	?>
	<div class="product"<?php echo $id ? ' id="' . esc_attr( $id ) . '"' : ''; ?>>
		<div class="product__media">
			<?php if ( '' !== $a['rank'] ) : ?>
				<span class="product__rank">#<?php echo esc_html( $a['rank'] ); ?></span>
			<?php endif; ?>
			<?php if ( $a['image'] ) : ?>
				<img src="<?php echo esc_url( $a['image'] ); ?>" alt="<?php echo esc_attr( $a['name'] ); ?>" loading="lazy" decoding="async" width="160" height="160">
			<?php else : ?>
				<span class="product__initial" aria-hidden="true"><?php echo esc_html( mb_substr( $a['name'], 0, 1 ) ); ?></span>
			<?php endif; ?>
		</div>
		<div class="product__body">
			<?php if ( $a['badge'] ) : ?>
				<span class="product__badge"><?php echo esc_html( $a['badge'] ); ?></span>
			<?php endif; ?>
			<h3 class="product__name"><?php echo esc_html( $a['name'] ); ?></h3>
			<div class="product__facts">
				<?php if ( '' !== $a['rating'] ) : ?>
					<span><?php echo tfa_stars( $a['rating'] ); // phpcs:ignore ?> <strong><?php echo esc_html( number_format_i18n( (float) $a['rating'], 1 ) ); ?></strong></span>
				<?php endif; ?>
				<?php if ( $a['price'] ) : ?>
					<span><?php echo esc_html( $a['price'] ); ?></span>
				<?php endif; ?>
			</div>
			<?php if ( trim( (string) $content ) ) : ?>
				<div class="product__summary"><?php echo wp_kses_post( wpautop( do_shortcode( trim( $content ) ) ) ); ?></div>
			<?php endif; ?>
			<?php if ( $pros || $cons ) : ?>
				<div class="product__lists">
					<?php if ( $pros ) : ?>
						<ul class="product__pros"><?php foreach ( $pros as $p ) : ?><li><?php echo esc_html( $p ); ?></li><?php endforeach; ?></ul>
					<?php endif; ?>
					<?php if ( $cons ) : ?>
						<ul class="product__cons"><?php foreach ( $cons as $c ) : ?><li><?php echo esc_html( $c ); ?></li><?php endforeach; ?></ul>
					<?php endif; ?>
				</div>
			<?php endif; ?>
		</div>
		<div class="product__cta">
			<?php if ( $a['url'] ) : ?>
				<a class="btn" href="<?php echo esc_url( $a['url'] ); ?>" <?php echo tfa_aff_rel(); // phpcs:ignore ?>><?php echo esc_html( $button ); ?> →</a>
			<?php endif; ?>
			<?php if ( $a['coupon'] ) : ?>
				<button type="button" class="product__coupon" data-coupon="<?php echo esc_attr( $a['coupon'] ); ?>"><?php esc_html_e( 'Code:', 'tfa-press' ); ?> <strong><?php echo esc_html( $a['coupon'] ); ?></strong></button>
			<?php endif; ?>
		</div>
	</div>
	<?php
	return ob_get_clean();
}
add_shortcode( 'tfa_product', 'tfa_sc_product' );

/**
 * [tfa_compare] "At a glance" table. One product per line: Name | Best for | Rating | Price | URL.
 *
 * @param array  $atts    Attributes.
 * @param string $content Rows.
 * @return string
 */
function tfa_sc_compare( $atts, $content = '' ) {
	$a    = shortcode_atts(
		array(
			'title'  => __( 'Our top picks at a glance', 'tfa-press' ),
			'button' => __( 'Visit site', 'tfa-press' ),
		),
		$atts,
		'tfa_compare'
	);
	$text = str_replace( array( '<br />', '<br>', '<br/>', '</p>' ), "\n", (string) $content );
	$rows = array();
	foreach ( preg_split( '/\n+/', wp_strip_all_tags( $text ) ) as $line ) {
		$cells = array_map( 'trim', explode( '|', html_entity_decode( $line ) ) );
		if ( count( $cells ) < 2 || '' === $cells[0] ) {
			continue;
		}
		$rows[] = array_pad( $cells, 5, '' );
	}
	if ( ! $rows ) {
		return '';
	}
	$out  = '<div class="glance"><div class="glance__title">' . esc_html( $a['title'] ) . '</div><ol class="glance__list">';
	foreach ( $rows as $i => $r ) {
		list( $name, $best, $rating, $price, $url ) = $r;
		$anchor = '#product-' . sanitize_title( $name );
		$out   .= '<li class="glance__row">';
		$out   .= '<span class="glance__num">' . ( $i + 1 ) . '</span>';
		$out   .= '<div class="glance__main"><a class="glance__name" href="' . esc_attr( $anchor ) . '">' . esc_html( $name ) . '</a>';
		$out   .= $best ? '<span class="glance__best">' . esc_html( $best ) . '</span>' : '';
		$out   .= '</div>';
		$out   .= '<div class="glance__meta">';
		$out   .= '' !== $rating ? '<span class="glance__rating">' . tfa_icon( 'star' ) . esc_html( $rating ) . '</span>' : '';
		$out   .= $price ? '<span class="glance__price">' . esc_html( $price ) . '</span>' : '';
		$out   .= '</div>';
		$out   .= $url ? '<a class="btn glance__btn" href="' . esc_url( $url ) . '" ' . tfa_aff_rel() . '>' . esc_html( $a['button'] ) . ' →</a>' : '';
		$out   .= '</li>';
		if ( 0 === $i && $url ) {
			tfa_set_sticky_product( $name, $url, '', $rating );
		}
	}
	return $out . '</ol></div>';
}
add_shortcode( 'tfa_compare', 'tfa_sc_compare' );

/**
 * Sticky CTA bar for the main product on a post (from [tfa_verdict], [tfa_product rank="1"] or [tfa_compare]).
 */
function tfa_sticky_cta() {
	global $tfa_sticky;
	if ( ! is_singular( 'post' ) || empty( $tfa_sticky ) || ! get_theme_mod( 'tfa_sticky_cta', true ) ) {
		return;
	}
	$s     = $tfa_sticky;
	$label = $s['label'] ? $s['label'] : sprintf( /* translators: %s product */ __( 'Try %s', 'tfa-press' ), $s['name'] );
	?>
	<div class="sticky-cta" hidden>
		<div class="sticky-cta__info">
			<span class="sticky-cta__kicker"><?php esc_html_e( 'Our top pick', 'tfa-press' ); ?></span>
			<strong><?php echo esc_html( $s['name'] ); ?></strong>
			<?php if ( '' !== (string) $s['rating'] ) : ?>
				<span class="sticky-cta__rating"><?php echo tfa_icon( 'star' ); // phpcs:ignore ?><?php echo esc_html( number_format_i18n( (float) $s['rating'], 1 ) ); ?></span>
			<?php endif; ?>
		</div>
		<a class="btn" href="<?php echo esc_url( $s['url'] ); ?>" <?php echo tfa_aff_rel(); // phpcs:ignore ?>><?php echo esc_html( $label ); ?> →</a>
		<button type="button" class="sticky-cta__close" aria-label="<?php esc_attr_e( 'Close', 'tfa-press' ); ?>"><?php echo tfa_icon( 'close' ); // phpcs:ignore ?></button>
	</div>
	<?php
}
add_action( 'wp_footer', 'tfa_sticky_cta', 4 );
