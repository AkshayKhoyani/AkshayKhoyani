<?php
/**
 * Template helpers.
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Inline SVG icons.
 *
 * @param string $name Icon name.
 * @return string
 */
function tfa_icon( $name ) {
	$icons = array(
		'search'   => '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
		'menu'     => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
		'close'    => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
		'moon'     => '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
		'sun'      => '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
		'up'       => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
		'star'     => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
		'x'        => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 3h3.3l-7.2 8.2L22.4 21h-6.6l-5.2-6.8L4.6 21H1.3l7.7-8.8L.9 3h6.8l4.7 6.2zm-1.2 16.1h1.8L6.6 4.8H4.6z"/></svg>',
		'facebook' => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2H14c-3.3 0-4 2.4-4 4v2.5H7.5V12H10v10h4V12h3l.5-3.5z"/></svg>',
		'linkedin' => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4z"/></svg>',
		'youtube'  => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.7 3.1z"/></svg>',
		'pinterest' => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1a11 11 0 0 0-4 21.2c-.1-.9-.2-2.3 0-3.3l1.4-5.8s-.4-.7-.4-1.8c0-1.7 1-2.9 2.2-2.9 1 0 1.5.8 1.5 1.7 0 1-.7 2.6-1 4-.3 1.2.6 2.2 1.8 2.2 2.2 0 3.8-2.3 3.8-5.6 0-2.9-2.1-5-5.1-5-3.5 0-5.5 2.6-5.5 5.3 0 1.1.4 2.2.9 2.8.1.1.1.2.1.4l-.3 1.4c-.1.2-.2.3-.4.2-1.5-.7-2.4-2.9-2.4-4.7 0-3.8 2.8-7.3 8-7.3 4.2 0 7.4 3 7.4 7 0 4.1-2.6 7.5-6.2 7.5-1.2 0-2.4-.6-2.8-1.4l-.8 2.9c-.3 1.1-1 2.4-1.5 3.2A11 11 0 1 0 12 1z"/></svg>',
		'instagram' => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.3 5.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zM12 2.2c2.7 0 3 0 4 .1 2.7.1 4 1.4 4.1 4.1.1 1 .1 1.3.1 4s0 3-.1 4c-.1 2.7-1.4 4-4.1 4.1-1 .1-1.3.1-4 .1s-3 0-4-.1c-2.7-.1-4-1.4-4.1-4.1-.1-1-.1-1.3-.1-4s0-3 .1-4C4 3.7 5.3 2.4 8 2.3c1-.1 1.3-.1 4-.1z"/></svg>',
		'link'     => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.4-3.4a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM8.5 19.6a4.1 4.1 0 0 1-2.9-7l2.5-2.5a1 1 0 1 1 1.4 1.4L7 14a2.1 2.1 0 0 0 3 3l2.5-2.5a1 1 0 1 1 1.4 1.4l-2.5 2.5a4.1 4.1 0 0 1-2.9 1.2zm7.3-5.7a1 1 0 0 1-.7-1.7l2.5-2.5a2.1 2.1 0 0 0-3-3l-2.5 2.5a1 1 0 1 1-1.4-1.4L13.2 5a4.1 4.1 0 0 1 5.8 5.8l-2.5 2.5a1 1 0 0 1-.7.6z"/></svg>',
	);
	return isset( $icons[ $name ] ) ? $icons[ $name ] : '';
}

/**
 * Site brand: custom logo, or a two-tone wordmark.
 *
 * @param string $tag Wrapping tag for the name.
 */
function tfa_brand( $tag = 'div' ) {
	if ( has_custom_logo() ) {
		the_custom_logo();
		return;
	}
	$name = get_bloginfo( 'name' );
	printf(
		'<%1$s class="brand__name"><a href="%2$s" rel="home">%3$s</a></%1$s>',
		tag_escape( $tag ),
		esc_url( home_url( '/' ) ),
		tfa_wordmark( $name ) // phpcs:ignore WordPress.Security.EscapeOutput -- escaped inside.
	);
}

/**
 * Split a CamelCase site name so the last word is accented: "ToolkitForAll" -> Toolkit<b>ForAll</b>.
 *
 * @param string $name Site name.
 * @return string
 */
function tfa_wordmark( $name ) {
	$name  = (string) $name;
	$parts = preg_split( '/(?=[A-Z])/', $name, -1, PREG_SPLIT_NO_EMPTY );
	if ( count( $parts ) >= 3 ) {
		$first = array_shift( $parts );
		return esc_html( $first ) . '<b>' . esc_html( implode( '', $parts ) ) . '</b>';
	}
	$words = explode( ' ', $name );
	if ( count( $words ) >= 2 ) {
		$last = array_pop( $words );
		return esc_html( implode( ' ', $words ) ) . ' <b>' . esc_html( $last ) . '</b>';
	}
	return esc_html( $name );
}

/**
 * Estimated reading time in minutes.
 *
 * @param int|WP_Post|null $post Post.
 * @return int
 */
function tfa_reading_time( $post = null ) {
	$content = get_post_field( 'post_content', $post );
	$words   = str_word_count( wp_strip_all_tags( strip_shortcodes( $content ) ) );
	return max( 1, (int) ceil( $words / 230 ) );
}

/**
 * Main category of a post (Yoast/Rank Math primary category if set, else the first).
 *
 * @param int|WP_Post|null $post Post.
 * @return WP_Term|null
 */
function tfa_primary_category( $post = null ) {
	$post = get_post( $post );
	if ( ! $post ) {
		return null;
	}
	foreach ( array( '_yoast_wpseo_primary_category', 'rank_math_primary_category' ) as $key ) {
		$id = (int) get_post_meta( $post->ID, $key, true );
		if ( $id ) {
			$term = get_term( $id, 'category' );
			if ( $term && ! is_wp_error( $term ) ) {
				return $term;
			}
		}
	}
	$cats = get_the_category( $post->ID );
	if ( empty( $cats ) ) {
		return null;
	}
	foreach ( $cats as $cat ) {
		if ( 'uncategorized' !== $cat->slug ) {
			return $cat;
		}
	}
	return $cats[0];
}

/**
 * Category kicker link.
 *
 * @param int|WP_Post|null $post Post.
 */
function tfa_kicker( $post = null ) {
	$cat = tfa_primary_category( $post );
	if ( $cat && 'uncategorized' !== $cat->slug ) {
		printf( '<a class="kicker" href="%s">%s</a>', esc_url( get_category_link( $cat ) ), esc_html( $cat->name ) );
	}
}

/**
 * Star rating markup.
 *
 * @param float $rating 0-5.
 * @return string
 */
function tfa_stars( $rating ) {
	$rating = max( 0, min( 5, (float) $rating ) );
	$out    = '<span class="stars" role="img" aria-label="' . esc_attr( sprintf( /* translators: %s rating */ __( 'Rated %s out of 5', 'tfa-press' ), $rating ) ) . '">';
	for ( $i = 1; $i <= 5; $i++ ) {
		$class = $rating >= $i - 0.25 ? 'on' : 'off';
		$out  .= str_replace( '<svg ', '<svg class="' . $class . '" ', tfa_icon( 'star' ) );
	}
	return $out . '</span>';
}

/**
 * Thumbnail with link, rating badge and a branded placeholder when there is no image.
 *
 * @param WP_Post $post  Post.
 * @param string  $size  Image size.
 * @param bool    $lcp   Whether this is the largest above-the-fold image.
 */
function tfa_thumb( $post, $size = 'tfa-card', $lcp = false ) {
	$rating = get_post_meta( $post->ID, '_tfa_rating', true );
	$badge  = '';
	if ( '' !== $rating && 'tfa-thumb' !== $size ) {
		$badge = '<span class="badge-rating">' . tfa_icon( 'star' ) . esc_html( number_format_i18n( (float) $rating, 1 ) ) . '</span>';
	}
	if ( has_post_thumbnail( $post ) ) {
		$GLOBALS['tfa_lcp'] = $lcp;
		$img                = get_the_post_thumbnail(
			$post,
			$size,
			array(
				'alt'     => esc_attr( get_the_title( $post ) ),
				'loading' => $lcp ? 'eager' : 'lazy',
				'sizes'   => 'tfa-hero' === $size ? '(max-width: 900px) 100vw, 760px' : ( 'tfa-thumb' === $size ? '120px' : '(max-width: 560px) 100vw, 400px' ),
			)
		);
		$GLOBALS['tfa_lcp'] = false;
		printf( '<a class="thumb" href="%s" tabindex="-1" aria-hidden="true">%s%s</a>', esc_url( get_permalink( $post ) ), $img, $badge ); // phpcs:ignore
		return;
	}
	$cat   = tfa_primary_category( $post );
	$text  = ( $cat && 'uncategorized' !== $cat->slug ) ? $cat->name : get_bloginfo( 'name' );
	$label = 'tfa-thumb' === $size ? '' : '<span class="thumb__label">' . esc_html( $text ) . '</span>';
	printf( '<a class="thumb thumb--placeholder" href="%s" tabindex="-1" aria-hidden="true">%s%s</a>', esc_url( get_permalink( $post ) ), $label, $badge ); // phpcs:ignore
}

/**
 * Post meta line: author, date (shows "Updated" when modified later), reading time.
 *
 * @param WP_Post $post    Post.
 * @param bool    $author  Show author.
 */
function tfa_meta( $post, $author = true ) {
	$published = get_the_date( 'U', $post );
	$modified  = get_the_modified_date( 'U', $post );
	$is_upd    = $modified - $published > DAY_IN_SECONDS;
	$stamp     = $is_upd ? $modified : $published;
	echo '<div class="meta">';
	if ( $author ) {
		printf(
			'<span>%s <a href="%s">%s</a></span><span class="sep">•</span>',
			esc_html__( 'By', 'tfa-press' ),
			esc_url( get_author_posts_url( $post->post_author ) ),
			esc_html( get_the_author_meta( 'display_name', $post->post_author ) )
		);
	}
	printf(
		'<time datetime="%s">%s%s</time><span class="sep">•</span><span>%s</span>',
		esc_attr( gmdate( 'c', $stamp ) ),
		$is_upd ? esc_html__( 'Updated ', 'tfa-press' ) : '',
		esc_html( date_i18n( get_option( 'date_format' ), $stamp ) ),
		esc_html( sprintf( /* translators: %d minutes */ __( '%d min read', 'tfa-press' ), tfa_reading_time( $post ) ) )
	);
	echo '</div>';
}

/**
 * Render a post card.
 *
 * @param WP_Post $post    Post.
 * @param string  $variant hero | grid | row | list.
 * @param array   $opts    Options: lcp (bool), excerpt (bool), heading (h2/h3).
 */
function tfa_card( $post, $variant = 'grid', $opts = array() ) {
	$opts    = wp_parse_args(
		$opts,
		array(
			'lcp'     => false,
			'excerpt' => in_array( $variant, array( 'hero', 'list' ), true ),
			'heading' => 'h3',
		)
	);
	$size    = array(
		'hero' => 'tfa-hero',
		'grid' => 'tfa-card',
		'list' => 'tfa-card',
		'row'  => 'tfa-thumb',
	)[ $variant ] ?? 'tfa-card';
	$heading = tag_escape( $opts['heading'] );
	?>
	<article class="card card--<?php echo esc_attr( $variant ); ?>">
		<?php tfa_thumb( $post, $size, $opts['lcp'] ); ?>
		<div class="card__body">
			<?php if ( 'row' !== $variant ) : ?>
				<?php tfa_kicker( $post ); ?>
			<?php endif; ?>
			<<?php echo $heading; // phpcs:ignore ?> class="card__title"><a href="<?php echo esc_url( get_permalink( $post ) ); ?>"><?php echo esc_html( get_the_title( $post ) ); ?></a></<?php echo $heading; // phpcs:ignore ?>>
			<?php if ( $opts['excerpt'] ) : ?>
				<p class="card__excerpt"><?php echo esc_html( wp_trim_words( get_the_excerpt( $post ), 'hero' === $variant ? 34 : 24, '…' ) ); ?></p>
			<?php endif; ?>
			<?php tfa_meta( $post, 'row' !== $variant && 'grid' !== $variant ); ?>
		</div>
	</article>
	<?php
}

/**
 * Breadcrumb trail as [ [label, url], ... ].
 *
 * @return array
 */
function tfa_breadcrumb_trail() {
	$trail = array( array( __( 'Home', 'tfa-press' ), home_url( '/' ) ) );
	if ( is_singular( 'post' ) ) {
		$cat = tfa_primary_category();
		if ( $cat ) {
			foreach ( array_reverse( get_ancestors( $cat->term_id, 'category' ) ) as $anc ) {
				$t       = get_term( $anc, 'category' );
				$trail[] = array( $t->name, get_category_link( $t ) );
			}
			$trail[] = array( $cat->name, get_category_link( $cat ) );
		}
		$trail[] = array( get_the_title(), get_permalink() );
	} elseif ( is_page() ) {
		foreach ( array_reverse( get_post_ancestors( get_the_ID() ) ) as $anc ) {
			$trail[] = array( get_the_title( $anc ), get_permalink( $anc ) );
		}
		$trail[] = array( get_the_title(), get_permalink() );
	} elseif ( is_category() || is_tag() || is_tax() ) {
		$term = get_queried_object();
		if ( is_category() ) {
			foreach ( array_reverse( get_ancestors( $term->term_id, 'category' ) ) as $anc ) {
				$t       = get_term( $anc, 'category' );
				$trail[] = array( $t->name, get_category_link( $t ) );
			}
		}
		$trail[] = array( $term->name, get_term_link( $term ) );
	} elseif ( is_author() ) {
		$trail[] = array( get_the_author_meta( 'display_name', get_queried_object_id() ), get_author_posts_url( get_queried_object_id() ) );
	} elseif ( is_search() ) {
		$trail[] = array( sprintf( /* translators: %s query */ __( 'Search: %s', 'tfa-press' ), get_search_query() ), '' );
	}
	return $trail;
}

/**
 * Print breadcrumbs.
 */
function tfa_breadcrumbs() {
	if ( is_front_page() ) {
		return;
	}
	if ( function_exists( 'rank_math_the_breadcrumbs' ) && get_option( 'rank-math-options-general' ) ) {
		echo '<nav class="breadcrumbs" aria-label="' . esc_attr__( 'Breadcrumb', 'tfa-press' ) . '">';
		rank_math_the_breadcrumbs();
		echo '</nav>';
		return;
	}
	$trail = tfa_breadcrumb_trail();
	$last  = count( $trail ) - 1;
	echo '<nav class="breadcrumbs" aria-label="' . esc_attr__( 'Breadcrumb', 'tfa-press' ) . '"><ol>';
	foreach ( $trail as $i => $crumb ) {
		if ( $i === $last || '' === $crumb[1] ) {
			echo '<li aria-current="page">' . esc_html( wp_trim_words( $crumb[0], 8, '…' ) ) . '</li>';
		} else {
			echo '<li><a href="' . esc_url( $crumb[1] ) . '">' . esc_html( $crumb[0] ) . '</a></li>';
		}
	}
	echo '</ol></nav>';
}

/**
 * When no primary menu is assigned, list the main categories.
 */
function tfa_fallback_menu() {
	$cats = get_categories(
		array(
			'orderby'    => 'count',
			'order'      => 'DESC',
			'number'     => 7,
			'hide_empty' => false,
			'exclude'    => array( (int) get_option( 'default_category' ) ),
			'parent'     => 0,
		)
	);
	echo '<ul class="menu primary-menu">';
	echo '<li><a href="' . esc_url( home_url( '/' ) ) . '">' . esc_html__( 'Home', 'tfa-press' ) . '</a></li>';
	foreach ( $cats as $cat ) {
		echo '<li><a href="' . esc_url( get_category_link( $cat ) ) . '">' . esc_html( $cat->name ) . '</a></li>';
	}
	echo '</ul>';
}

/**
 * Social profile links from the Customizer.
 *
 * @return array
 */
function tfa_social_links() {
	$out = array();
	foreach ( array( 'x', 'facebook', 'instagram', 'youtube', 'pinterest', 'linkedin' ) as $net ) {
		$url = get_theme_mod( 'tfa_social_' . $net, '' );
		if ( $url ) {
			$out[ $net ] = $url;
		}
	}
	return $out;
}

/**
 * Print social links.
 */
function tfa_social_icons() {
	foreach ( tfa_social_links() as $net => $url ) {
		printf( '<a href="%s" rel="noopener me" target="_blank" aria-label="%s">%s</a>', esc_url( $url ), esc_attr( ucfirst( $net ) ), tfa_icon( $net ) ); // phpcs:ignore
	}
}

/**
 * Posts for a home section, excluding ones already shown.
 *
 * @param array $args WP_Query args.
 * @return WP_Post[]
 */
function tfa_section_posts( $args ) {
	global $tfa_shown;
	$tfa_shown = is_array( $tfa_shown ) ? $tfa_shown : array();
	$args      = wp_parse_args(
		$args,
		array(
			'post_type'           => 'post',
			'post_status'         => 'publish',
			'ignore_sticky_posts' => true,
			'no_found_rows'       => true,
			'post__not_in'        => $tfa_shown,
		)
	);
	$posts     = get_posts( $args );
	foreach ( $posts as $p ) {
		$tfa_shown[] = $p->ID;
	}
	return $posts;
}

/**
 * Pagination.
 */
function tfa_pagination() {
	the_posts_pagination(
		array(
			'mid_size'  => 1,
			'prev_text' => '←<span class="screen-reader-text">' . esc_html__( 'Previous', 'tfa-press' ) . '</span>',
			'next_text' => '<span class="screen-reader-text">' . esc_html__( 'Next', 'tfa-press' ) . '</span>→',
		)
	);
}
