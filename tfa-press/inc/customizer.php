<?php
/**
 * Customizer: Appearance > Customize > TFA Press.
 *
 * @package TFA_Press
 */

defined( 'ABSPATH' ) || exit;

/**
 * Register settings.
 *
 * @param WP_Customize_Manager $wp_customize Manager.
 */
function tfa_customize_register( $wp_customize ) {
	$wp_customize->add_panel(
		'tfa_panel',
		array(
			'title'    => __( 'TFA Press', 'tfa-press' ),
			'priority' => 30,
		)
	);

	$sections = array(
		'tfa_look'     => __( 'Colors & mode', 'tfa-press' ),
		'tfa_header'   => __( 'Header & ticker', 'tfa-press' ),
		'tfa_home'     => __( 'Homepage', 'tfa-press' ),
		'tfa_article'  => __( 'Articles', 'tfa-press' ),
		'tfa_ads'      => __( 'Ads', 'tfa-press' ),
		'tfa_aff'      => __( 'Affiliate links', 'tfa-press' ),
		'tfa_social'   => __( 'Social & SEO', 'tfa-press' ),
		'tfa_footer'   => __( 'Footer', 'tfa-press' ),
	);
	foreach ( $sections as $id => $title ) {
		$wp_customize->add_section(
			$id,
			array(
				'title' => $title,
				'panel' => 'tfa_panel',
			)
		);
	}

	$add = function ( $id, $section, $label, $type = 'text', $default = '', $extra = array() ) use ( $wp_customize ) {
		$sanitize = array(
			'text'     => 'sanitize_text_field',
			'textarea' => 'sanitize_textarea_field',
			'url'      => 'esc_url_raw',
			'checkbox' => 'rest_sanitize_boolean',
			'number'   => 'absint',
			'select'   => 'sanitize_key',
			'color'    => 'sanitize_hex_color',
			'code'     => 'tfa_sanitize_code',
		);
		$wp_customize->add_setting(
			$id,
			array(
				'default'           => $default,
				'sanitize_callback' => $sanitize[ $type ],
			)
		);
		if ( 'color' === $type ) {
			$wp_customize->add_control(
				new WP_Customize_Color_Control(
					$wp_customize,
					$id,
					array(
						'label'   => $label,
						'section' => $section,
					)
				)
			);
			return;
		}
		$wp_customize->add_control(
			$id,
			array_merge(
				array(
					'label'   => $label,
					'section' => $section,
					'type'    => 'code' === $type ? 'textarea' : $type,
				),
				$extra
			)
		);
	};

	// Look.
	$add( 'tfa_accent', 'tfa_look', __( 'Accent color', 'tfa-press' ), 'color', '#4b3bff' );
	$add(
		'tfa_default_mode',
		'tfa_look',
		__( 'Default color mode (visitors can switch)', 'tfa-press' ),
		'select',
		'light',
		array(
			'choices' => array(
				'light' => __( 'Light', 'tfa-press' ),
				'dark'  => __( 'Dark', 'tfa-press' ),
				'auto'  => __( 'Follow the visitor\'s device', 'tfa-press' ),
			),
		)
	);

	// Header.
	$add( 'tfa_topbar', 'tfa_header', __( 'Show top bar (date + trending)', 'tfa-press' ), 'checkbox', true );
	$add( 'tfa_ticker_label', 'tfa_header', __( 'Ticker label', 'tfa-press' ), 'text', 'Trending' );
	$add( 'tfa_ticker_tag', 'tfa_header', __( 'Ticker: tag slug (empty = latest posts)', 'tfa-press' ), 'text', 'trending' );

	// Home.
	$add( 'tfa_home_description', 'tfa_home', __( 'Homepage meta description', 'tfa-press' ), 'textarea', '' );
	$add( 'tfa_picks_title', 'tfa_home', __( 'Top picks title', 'tfa-press' ), 'text', 'Editor\'s Top Picks' );
	$add( 'tfa_picks_tag', 'tfa_home', __( 'Top picks: tag slug (empty = highest rated)', 'tfa-press' ), 'text', 'top-pick' );
	$add( 'tfa_home_cats', 'tfa_home', __( 'Category sections: slugs, comma separated (empty = biggest categories)', 'tfa-press' ), 'text', '' );
	$add( 'tfa_newsletter_title', 'tfa_home', __( 'Newsletter title', 'tfa-press' ), 'text', 'The best new AI tools, every week.' );
	$add( 'tfa_newsletter_text', 'tfa_home', __( 'Newsletter text', 'tfa-press' ), 'textarea', 'One short email with the tools worth your time, honest verdicts and the deals we find. No spam.' );
	$add( 'tfa_newsletter_action', 'tfa_home', __( 'Newsletter form action URL (Mailchimp, Beehiiv, ConvertKit…). Empty hides the box.', 'tfa-press' ), 'url', '' );
	$add( 'tfa_newsletter_field', 'tfa_home', __( 'Newsletter email field name', 'tfa-press' ), 'text', 'EMAIL' );

	// Articles.
	$add( 'tfa_toc', 'tfa_article', __( 'Automatic table of contents (3+ headings)', 'tfa-press' ), 'checkbox', true );
	$add( 'tfa_disclosure', 'tfa_article', __( 'Show affiliate disclosure on posts', 'tfa-press' ), 'checkbox', true );
	$add( 'tfa_disclosure_text', 'tfa_article', __( 'Disclosure text', 'tfa-press' ), 'textarea', 'We test every tool we write about. If you buy through our links we may earn a commission, at no extra cost to you.' );
	$add( 'tfa_disclosure_url', 'tfa_article', __( 'Disclosure page URL', 'tfa-press' ), 'url', '' );
	$add( 'tfa_author_box', 'tfa_article', __( 'Show author box', 'tfa-press' ), 'checkbox', true );
	$add( 'tfa_related', 'tfa_article', __( 'Show related posts', 'tfa-press' ), 'checkbox', true );

	// Ads.
	$add( 'tfa_head_code', 'tfa_ads', __( 'Code in <head> (AdSense code / Auto ads, Google Analytics, site verification)', 'tfa-press' ), 'code', '' );
	$add( 'tfa_body_code', 'tfa_ads', __( 'Code right after <body> (e.g. Google Tag Manager noscript)', 'tfa-press' ), 'code', '' );
	$add( 'tfa_ads_txt', 'tfa_ads', __( 'ads.txt contents (served at /ads.txt). AdSense: google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0', 'tfa-press' ), 'textarea', '' );
	$add( 'tfa_ad_paragraph', 'tfa_ads', __( 'Inside-article ad: first one after paragraph number', 'tfa-press' ), 'number', 3 );
	$add( 'tfa_ad_every', 'tfa_ads', __( 'Inside-article ad: then repeat every N paragraphs (0 = only once)', 'tfa-press' ), 'number', 6 );
	$add( 'tfa_ad_max', 'tfa_ads', __( 'Inside-article ad: most per article', 'tfa-press' ), 'number', 3 );
	$add( 'tfa_ad_feed_after', 'tfa_ads', __( 'Ad between articles in lists: after article number (0 = off)', 'tfa-press' ), 'number', 3 );

	// Affiliate.
	$add( 'tfa_go_links', 'tfa_aff', __( 'Short links, one per line:  jasper = https://jasper.ai/?fpr=you  → use /go/jasper/ in posts', 'tfa-press' ), 'textarea', '' );
	$add( 'tfa_sticky_cta', 'tfa_aff', __( 'Show sticky "top pick" bar on reviews', 'tfa-press' ), 'checkbox', true );

	// Social & SEO.
	foreach ( array( 'x', 'facebook', 'instagram', 'youtube', 'pinterest', 'linkedin' ) as $net ) {
		$add( 'tfa_social_' . $net, 'tfa_social', ucfirst( $net ) . ' URL', 'url', '' );
	}
	$add( 'tfa_twitter_handle', 'tfa_social', __( 'X / Twitter handle (for cards)', 'tfa-press' ), 'text', '' );
	$add( 'tfa_og_image', 'tfa_social', __( 'Default share image URL (1200x630)', 'tfa-press' ), 'url', '' );

	// Footer.
	$add( 'tfa_footer_about', 'tfa_footer', __( 'Footer about text', 'tfa-press' ), 'textarea', 'Independent, hands-on reviews of AI tools for creators, marketers and small businesses. We test the tools so you can pick the right one faster.' );
	$add( 'tfa_copyright', 'tfa_footer', __( 'Copyright line', 'tfa-press' ), 'text', '' );
}
add_action( 'customize_register', 'tfa_customize_register' );
