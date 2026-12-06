<?php
/**
 * Built-in SEO: meta description, Open Graph / Twitter tags and JSON-LD schema.
 * Turns itself off when an SEO plugin is active, so tags are never duplicated.
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Whether a dedicated SEO plugin handles meta tags.
 *
 * @return bool
 */
function tfa_seo_plugin_active() {
	return defined( 'WPSEO_VERSION' ) || defined( 'RANK_MATH_VERSION' ) || defined( 'SEOPRESS_VERSION' ) || defined( 'AIOSEO_VERSION' ) || class_exists( 'The_SEO_Framework\Load' );
}

/**
 * Description for the current view.
 *
 * @return string
 */
function tfa_meta_description() {
	if ( is_singular() ) {
		$post = get_queried_object();
		$desc = has_excerpt( $post ) ? $post->post_excerpt : wp_strip_all_tags( strip_shortcodes( $post->post_content ) );
	} elseif ( is_category() || is_tag() || is_tax() ) {
		$desc = term_description();
		if ( ! $desc ) {
			$desc = sprintf( /* translators: 1 term, 2 site */ __( 'The latest %1$s reviews, comparisons and guides from %2$s.', 'tfa-press' ), single_term_title( '', false ), get_bloginfo( 'name' ) );
		}
	} elseif ( is_author() ) {
		$desc = get_the_author_meta( 'description', get_queried_object_id() );
	} else {
		$desc = get_theme_mod( 'tfa_home_description', '' );
		if ( ! $desc ) {
			$desc = get_bloginfo( 'description' );
		}
	}
	$desc = trim( preg_replace( '/\s+/', ' ', wp_strip_all_tags( (string) $desc ) ) );
	if ( mb_strlen( $desc ) > 158 ) {
		$desc = rtrim( mb_substr( $desc, 0, 155 ), " ,.;:-" ) . '…';
	}
	return $desc;
}

/**
 * Social image for the current view.
 *
 * @return string
 */
function tfa_social_image() {
	if ( is_singular() && has_post_thumbnail() ) {
		$img = wp_get_attachment_image_src( get_post_thumbnail_id(), 'full' );
		if ( $img ) {
			return $img[0];
		}
	}
	$default = get_theme_mod( 'tfa_og_image', '' );
	if ( $default ) {
		return $default;
	}
	if ( has_custom_logo() ) {
		$img = wp_get_attachment_image_src( get_theme_mod( 'custom_logo' ), 'full' );
		if ( $img ) {
			return $img[0];
		}
	}
	return '';
}

/**
 * Canonical URL for non-singular views (WordPress prints singular canonicals itself).
 *
 * @return string
 */
function tfa_current_url() {
	if ( is_singular() ) {
		return wp_get_canonical_url();
	}
	if ( is_front_page() ) {
		return home_url( '/' );
	}
	if ( is_category() || is_tag() || is_tax() ) {
		$link  = get_term_link( get_queried_object() );
		$paged = (int) get_query_var( 'paged' );
		return $paged > 1 ? trailingslashit( $link ) . 'page/' . $paged . '/' : $link;
	}
	if ( is_author() ) {
		return get_author_posts_url( get_queried_object_id() );
	}
	return '';
}

/**
 * Head tags.
 */
function tfa_seo_head() {
	if ( tfa_seo_plugin_active() ) {
		return;
	}

	$desc  = tfa_meta_description();
	$url   = tfa_current_url();
	$image = tfa_social_image();
	$title = wp_get_document_title();

	if ( is_search() || is_404() ) {
		echo '<meta name="robots" content="noindex, follow">' . "\n";
	}
	if ( $desc ) {
		echo '<meta name="description" content="' . esc_attr( $desc ) . '">' . "\n";
	}
	if ( $url && ! is_singular() ) {
		echo '<link rel="canonical" href="' . esc_url( $url ) . '">' . "\n";
	}

	$og = array(
		'og:locale'    => get_locale(),
		'og:type'      => is_singular( 'post' ) ? 'article' : 'website',
		'og:site_name' => get_bloginfo( 'name' ),
		'og:title'     => $title,
		'og:description' => $desc,
		'og:url'       => $url,
		'og:image'     => $image,
	);
	foreach ( $og as $prop => $val ) {
		if ( $val ) {
			echo '<meta property="' . esc_attr( $prop ) . '" content="' . esc_attr( $val ) . '">' . "\n";
		}
	}
	if ( is_singular( 'post' ) ) {
		echo '<meta property="article:published_time" content="' . esc_attr( get_the_date( 'c' ) ) . '">' . "\n";
		echo '<meta property="article:modified_time" content="' . esc_attr( get_the_modified_date( 'c' ) ) . '">' . "\n";
	}
	echo '<meta name="twitter:card" content="' . ( $image ? 'summary_large_image' : 'summary' ) . '">' . "\n";
	$handle = get_theme_mod( 'tfa_twitter_handle', '' );
	if ( $handle ) {
		echo '<meta name="twitter:site" content="@' . esc_attr( ltrim( $handle, '@' ) ) . '">' . "\n";
	}
}
add_action( 'wp_head', 'tfa_seo_head', 2 );

/**
 * Organization node.
 *
 * @return array
 */
function tfa_schema_org() {
	$org = array(
		'@type' => 'Organization',
		'@id'   => home_url( '/#organization' ),
		'name'  => get_bloginfo( 'name' ),
		'url'   => home_url( '/' ),
	);
	if ( has_custom_logo() ) {
		$img = wp_get_attachment_image_src( get_theme_mod( 'custom_logo' ), 'full' );
		if ( $img ) {
			$org['logo'] = array(
				'@type'  => 'ImageObject',
				'url'    => $img[0],
				'width'  => $img[1],
				'height' => $img[2],
			);
		}
	}
	$same = array_values( tfa_social_links() );
	if ( $same ) {
		$org['sameAs'] = $same;
	}
	return $org;
}

/**
 * JSON-LD graph in the head.
 */
function tfa_schema() {
	if ( tfa_seo_plugin_active() ) {
		return;
	}
	$graph = array( tfa_schema_org() );

	$graph[] = array(
		'@type'           => 'WebSite',
		'@id'             => home_url( '/#website' ),
		'url'             => home_url( '/' ),
		'name'            => get_bloginfo( 'name' ),
		'description'     => get_bloginfo( 'description' ),
		'publisher'       => array( '@id' => home_url( '/#organization' ) ),
		'inLanguage'      => get_bloginfo( 'language' ),
		'potentialAction' => array(
			'@type'       => 'SearchAction',
			'target'      => array(
				'@type'       => 'EntryPoint',
				'urlTemplate' => home_url( '/?s={search_term_string}' ),
			),
			'query-input' => 'required name=search_term_string',
		),
	);

	if ( is_singular( 'post' ) ) {
		$post    = get_queried_object();
		$article = array(
			'@type'            => 'BlogPosting',
			'@id'              => get_permalink( $post ) . '#article',
			'headline'         => wp_strip_all_tags( get_the_title( $post ) ),
			'description'      => tfa_meta_description(),
			'datePublished'    => get_the_date( 'c', $post ),
			'dateModified'     => get_the_modified_date( 'c', $post ),
			'mainEntityOfPage' => get_permalink( $post ),
			'wordCount'        => str_word_count( wp_strip_all_tags( strip_shortcodes( $post->post_content ) ) ),
			'author'           => array(
				'@type' => 'Person',
				'name'  => get_the_author_meta( 'display_name', $post->post_author ),
				'url'   => get_author_posts_url( $post->post_author ),
			),
			'publisher'        => array( '@id' => home_url( '/#organization' ) ),
			'inLanguage'       => get_bloginfo( 'language' ),
		);
		$cat = tfa_primary_category( $post );
		if ( $cat ) {
			$article['articleSection'] = $cat->name;
		}
		$image = tfa_social_image();
		if ( $image ) {
			$article['image'] = $image;
		}
		$graph[] = $article;
	}

	if ( ! is_front_page() ) {
		$items = array();
		foreach ( tfa_breadcrumb_trail() as $i => $crumb ) {
			$item = array(
				'@type'    => 'ListItem',
				'position' => $i + 1,
				'name'     => wp_strip_all_tags( $crumb[0] ),
			);
			if ( $crumb[1] ) {
				$item['item'] = $crumb[1];
			}
			$items[] = $item;
		}
		if ( count( $items ) > 1 ) {
			$graph[] = array(
				'@type'           => 'BreadcrumbList',
				'itemListElement' => $items,
			);
		}
	}

	echo '<script type="application/ld+json">' . wp_json_encode(
		array(
			'@context' => 'https://schema.org',
			'@graph'   => $graph,
		),
		JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
	) . "</script>\n";
}
add_action( 'wp_head', 'tfa_schema', 20 );

/**
 * Review schema collected from [tfa_verdict] shortcodes. Printed in the footer because the
 * shortcode runs after the head. Runs even with SEO plugins, which do not know about the box.
 */
function tfa_review_schema() {
	global $tfa_reviews;
	if ( empty( $tfa_reviews ) || ! is_singular( 'post' ) ) {
		return;
	}
	$post = get_queried_object();
	foreach ( $tfa_reviews as $r ) {
		$item = array(
			'@type'               => 'SoftwareApplication',
			'name'                => $r['product'],
			'applicationCategory' => $r['category'],
			'operatingSystem'     => 'Web',
		);
		if ( $r['price'] !== '' && preg_match( '/([0-9]+(?:\.[0-9]+)?)/', $r['price'], $pm ) ) {
			$item['offers'] = array(
				'@type'         => 'Offer',
				'price'         => $pm[1],
				'priceCurrency' => $r['currency'],
			);
		}
		$schema = array(
			'@context'      => 'https://schema.org',
			'@type'         => 'Review',
			'name'          => wp_strip_all_tags( get_the_title( $post ) ),
			'reviewBody'    => wp_strip_all_tags( $r['summary'] ),
			'datePublished' => get_the_date( 'c', $post ),
			'author'        => array(
				'@type' => 'Person',
				'name'  => get_the_author_meta( 'display_name', $post->post_author ),
			),
			'publisher'     => array(
				'@type' => 'Organization',
				'name'  => get_bloginfo( 'name' ),
			),
			'reviewRating'  => array(
				'@type'       => 'Rating',
				'ratingValue' => $r['rating'],
				'bestRating'  => 5,
				'worstRating' => 1,
			),
			'itemReviewed'  => $item,
		);
		echo '<script type="application/ld+json">' . wp_json_encode( $schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) . "</script>\n";
	}
}
add_action( 'wp_footer', 'tfa_review_schema', 5 );
