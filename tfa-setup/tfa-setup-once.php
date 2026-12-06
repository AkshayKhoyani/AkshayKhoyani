<?php
/**
 * One-time site setup for toolkitforall.com. Runs on the first request, then deletes itself.
 * Activates TFA Press, sets permalinks/timezone/tagline, creates categories, menus and legal pages,
 * and turns the default "Hello world!" post into a theme test post (removed in the next step).
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'init',
	function () {
		if ( get_option( 'tfa_setup_done' ) ) {
			@unlink( __FILE__ ); // phpcs:ignore
			return;
		}
		update_option( 'tfa_setup_done', time() );

		// Theme.
		if ( wp_get_theme( 'tfa-press' )->exists() ) {
			switch_theme( 'tfa-press' );
		}

		// Settings.
		update_option( 'blogdescription', 'Honest, hands-on reviews of the best AI tools' );
		update_option( 'timezone_string', 'America/New_York' );
		update_option( 'date_format', 'F j, Y' );
		update_option( 'posts_per_page', 10 );
		update_option( 'blog_public', 1 );
		global $wp_rewrite;
		$wp_rewrite->set_permalink_structure( '/%postname%/' );

		// Categories. The default category becomes "AI News".
		$default_cat = (int) get_option( 'default_category' );
		if ( $default_cat ) {
			wp_update_term(
				$default_cat,
				'category',
				array(
					'name'        => 'AI News',
					'slug'        => 'ai-news',
					'description' => 'The AI tool launches, updates and price changes that matter, explained in plain English.',
				)
			);
		}
		$cats = array(
			'reviews'         => array( 'Reviews', 'Hands-on reviews of AI tools: what they do well, where they fall short and who should pay for them.' ),
			'comparisons'     => array( 'Comparisons', 'Head-to-head AI tool comparisons with real tests, pricing and a clear winner for each use case.' ),
			'guides'          => array( 'Guides', 'Step-by-step tutorials for getting real work done with AI tools.' ),
			'ai-tools'        => array( 'AI Tools', 'Every AI tool category we cover, from writing and video to voice and productivity.' ),
		);
		$ids  = array();
		foreach ( $cats as $slug => $c ) {
			$t = term_exists( $slug, 'category' );
			if ( ! $t ) {
				$t = wp_insert_term( $c[0], 'category', array( 'slug' => $slug, 'description' => $c[1] ) );
			}
			$ids[ $slug ] = is_array( $t ) ? (int) $t['term_id'] : (int) $t;
		}
		$subs = array(
			'ai-writing-tools'      => array( 'AI Writing Tools', 'The best AI writers, copywriting tools and grammar assistants, tested.' ),
			'ai-video-tools'        => array( 'AI Video Tools', 'AI video generators, editors and avatar tools for creators and marketers.' ),
			'ai-image-tools'        => array( 'AI Image Tools', 'AI image generators, photo editors and background removers compared.' ),
			'ai-voice-tools'        => array( 'AI Voice & Audio', 'Text-to-speech, voice cloning, podcast and music AI tools.' ),
			'ai-productivity-tools' => array( 'AI Productivity', 'AI assistants, note takers and automation tools that save real hours.' ),
		);
		foreach ( $subs as $slug => $c ) {
			$t = term_exists( $slug, 'category' );
			if ( ! $t ) {
				$t = wp_insert_term( $c[0], 'category', array( 'slug' => $slug, 'description' => $c[1], 'parent' => $ids['ai-tools'] ) );
			}
			$ids[ $slug ] = is_array( $t ) ? (int) $t['term_id'] : (int) $t;
		}

		// Remove the sample page and the default comment.
		$sample = get_page_by_path( 'sample-page' );
		if ( $sample ) {
			wp_delete_post( $sample->ID, true );
		}
		foreach ( get_comments( array( 'number' => 5 ) ) as $cm ) {
			if ( 'https://wordpress.org/' === $cm->comment_author_url || 'A WordPress Commenter' === $cm->comment_author ) {
				wp_delete_comment( $cm->comment_ID, true );
			}
		}

		// Pages.
		$site  = 'ToolkitForAll';
		$host  = 'toolkitforall.com';
		$pages = array(
			'about'                => array(
				'About Us',
				'publish',
				"<!-- wp:paragraph --><p>$site helps creators, marketers and small business owners pick the right AI tools without wasting money on the wrong ones.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>How we review</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>We sign up, use each tool on real tasks and compare it with the alternatives before we write a word. Every review covers what the tool does well, where it falls short, what it really costs and who should (and should not) pay for it.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>How we make money</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Some links on this site are affiliate links. If you buy through them we may earn a commission at no extra cost to you. Commissions never decide our ratings: tools we would not use ourselves do not get recommended. Read our <a href=\"/affiliate-disclosure/\">affiliate disclosure</a> for details.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Get in touch</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Spotted something out of date, or want us to test a tool? Head to our <a href=\"/contact/\">contact page</a>.</p><!-- /wp:paragraph -->",
			),
			'contact'              => array(
				'Contact',
				'draft',
				'<!-- wp:paragraph --><p>Questions, corrections or a tool you want us to review? Email us at <strong>[add your email here]</strong> and we will get back to you within two business days.</p><!-- /wp:paragraph -->',
			),
			'affiliate-disclosure' => array(
				'Affiliate Disclosure',
				'publish',
				"<!-- wp:paragraph --><p>$site is reader-supported. Some of the links on this website are affiliate links, which means we may earn a commission if you click a link and buy a product or subscription. This comes at no additional cost to you.</p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>We only recommend tools we have tested and believe are worth considering. Affiliate relationships never affect our ratings or the order of our recommendations, and we regularly recommend free tools and tools we earn nothing from.</p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>Affiliate links are marked in our pages with the <code>sponsored</code> attribute, in line with Google's guidelines, and every article with affiliate links shows a short notice at the top.</p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>This disclosure is provided in accordance with the U.S. Federal Trade Commission's guidelines on endorsements and testimonials (16 CFR Part 255).</p><!-- /wp:paragraph -->",
			),
			'privacy-policy'       => array(
				'Privacy Policy',
				'publish',
				"<!-- wp:paragraph --><p><em>Last updated: " . wp_date( 'F j, Y' ) . "</em></p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>This Privacy Policy explains how $site (\"we\", \"us\") collects and uses information when you visit https://$host.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Information we collect</h2><!-- /wp:heading -->
<!-- wp:list --><ul><li><strong>Information you give us</strong>, such as your name and email when you comment, contact us or subscribe to our newsletter.</li><li><strong>Usage data</strong> collected automatically, such as your IP address, browser type, pages visited and the time of your visit, through server logs and analytics tools.</li><li><strong>Cookies</strong> and similar technologies, described below.</li></ul><!-- /wp:list -->
<!-- wp:heading --><h2>Cookies and advertising</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>We use third-party vendors, including Google, to show ads. Google and its partners use cookies to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising at <a href=\"https://adssettings.google.com\">Google Ads Settings</a> or at <a href=\"https://www.aboutads.info/choices/\">aboutads.info</a>. Learn more in <a href=\"https://policies.google.com/technologies/partner-sites\">how Google uses information from sites that use its services</a>.</p><!-- /wp:paragraph -->
<!-- wp:paragraph --><p>We may also use analytics cookies (such as Google Analytics) to understand how visitors use the site. Affiliate partners may set cookies when you click an affiliate link so the purchase can be credited to us.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>How we use information</h2><!-- /wp:heading -->
<!-- wp:list --><ul><li>To operate, maintain and improve the website.</li><li>To respond to your messages and send newsletters you asked for (you can unsubscribe at any time).</li><li>To measure traffic and show relevant advertising.</li></ul><!-- /wp:list -->
<!-- wp:heading --><h2>Your rights</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Depending on where you live (for example in the EU, UK or California), you may have the right to access, correct or delete your personal data, and to opt out of the sale or sharing of personal information. To make a request, contact us through our contact page. We do not sell personal information.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Children</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>This website is not directed to children under 13, and we do not knowingly collect their personal information.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Changes</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>We may update this policy from time to time. The date at the top shows when it last changed.</p><!-- /wp:paragraph -->",
			),
			'terms'                => array(
				'Terms of Use',
				'publish',
				"<!-- wp:paragraph --><p>By using $host you agree to these terms.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Information only</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>Our reviews, comparisons and guides are for general information. Tool features and prices change often; always check the provider's website before you buy. We are not responsible for third-party products or websites we link to.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Content</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>All content on this site is owned by $site unless stated otherwise. You may share links and short quotes with attribution; please do not republish full articles without permission.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Comments</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>We may edit or remove comments that are spam, abusive or off-topic.</p><!-- /wp:paragraph -->
<!-- wp:heading --><h2>Limitation of liability</h2><!-- /wp:heading -->
<!-- wp:paragraph --><p>The site is provided \"as is\" without warranties of any kind. To the extent permitted by law, we are not liable for any loss arising from your use of the site.</p><!-- /wp:paragraph -->",
			),
		);
		$page_ids = array();
		foreach ( $pages as $slug => $p ) {
			$existing = get_page_by_path( $slug );
			$data     = array(
				'post_type'      => 'page',
				'post_title'     => $p[0],
				'post_name'      => $slug,
				'post_status'    => $p[1],
				'post_content'   => $p[2],
				'comment_status' => 'closed',
			);
			if ( $existing ) {
				$data['ID']         = $existing->ID;
				$page_ids[ $slug ] = wp_update_post( $data );
			} else {
				$page_ids[ $slug ] = wp_insert_post( $data );
			}
		}
		if ( ! empty( $page_ids['privacy-policy'] ) ) {
			update_option( 'wp_page_for_privacy_policy', (int) $page_ids['privacy-policy'] );
		}

		// Menus.
		$locations = get_theme_mod( 'nav_menu_locations', array() );
		$primary   = wp_get_nav_menu_object( 'Primary' );
		$primary   = $primary ? $primary->term_id : wp_create_nav_menu( 'Primary' );
		if ( ! is_wp_error( $primary ) && ! wp_get_nav_menu_items( $primary ) ) {
			$add_cat = function ( $slug, $parent = 0 ) use ( $primary, $ids ) {
				$id = 'ai-news' === $slug ? (int) get_option( 'default_category' ) : $ids[ $slug ];
				return wp_update_nav_menu_item(
					$primary,
					0,
					array(
						'menu-item-type'      => 'taxonomy',
						'menu-item-object'    => 'category',
						'menu-item-object-id' => $id,
						'menu-item-parent-id' => $parent,
						'menu-item-status'    => 'publish',
					)
				);
			};
			$add_cat( 'reviews' );
			$add_cat( 'comparisons' );
			$tools = $add_cat( 'ai-tools' );
			foreach ( array_keys( $subs ) as $s ) {
				$add_cat( $s, $tools );
			}
			$add_cat( 'guides' );
			$add_cat( 'ai-news' );
			$locations['primary'] = $primary;
		}
		$footer = wp_get_nav_menu_object( 'Footer' );
		$footer = $footer ? $footer->term_id : wp_create_nav_menu( 'Footer' );
		if ( ! is_wp_error( $footer ) && ! wp_get_nav_menu_items( $footer ) ) {
			foreach ( array( 'about', 'affiliate-disclosure', 'privacy-policy', 'terms' ) as $slug ) {
				if ( ! empty( $page_ids[ $slug ] ) ) {
					wp_update_nav_menu_item(
						$footer,
						0,
						array(
							'menu-item-type'      => 'post_type',
							'menu-item-object'    => 'page',
							'menu-item-object-id' => (int) $page_ids[ $slug ],
							'menu-item-status'    => 'publish',
						)
					);
				}
			}
			$locations['footer'] = $footer;
		}
		set_theme_mod( 'nav_menu_locations', $locations );
		set_theme_mod( 'tfa_disclosure_url', home_url( '/affiliate-disclosure/' ) );
		set_theme_mod( 'tfa_home_description', 'Honest, hands-on reviews and comparisons of the best AI tools for writing, video, images, voice and productivity. Tested by real people, updated often.' );

		// Theme test post: reuse "Hello world!" so templates can be checked, then deleted next step.
		$hello = get_page_by_path( 'hello-world', OBJECT, 'post' );
		if ( $hello ) {
			wp_update_post(
				array(
					'ID'            => $hello->ID,
					'post_title'    => 'Theme Test: Example AI Tool Review',
					'post_name'     => 'tfa-theme-test',
					'post_excerpt'  => 'A temporary post used to check the theme layout. It will be deleted.',
					'post_category' => array( $ids['reviews'], $ids['ai-writing-tools'] ),
					'post_content'  => "[tfa_verdict product=\"Example Writer\" rating=\"4.5\" price=\"\$29/mo\" best_for=\"Bloggers\" url=\"https://example.com/?ref=test\" button=\"Try Example Writer\"]A fast writer with strong templates. Great value for solo bloggers.[/tfa_verdict]\n\n<p>Intro paragraph one for testing the layout of a review article.</p>\n<p>Paragraph two.</p>\n<p>Paragraph three.</p>\n<h2>Features</h2>\n<p>Some text.</p>\n[tfa_proscons pros=\"Fast | Good templates | Free trial\" cons=\"No mobile app | Credits run out\"]\n<h2>Pricing</h2>\n<table><thead><tr><th>Plan</th><th>Price</th><th>Words</th></tr></thead><tbody><tr><td>Free</td><td>\$0</td><td>2,000</td></tr><tr><td>Pro</td><td>\$29/mo</td><td>Unlimited</td></tr></tbody></table>\n[tfa_note type=\"tip\"]Pay yearly to save 20%.[/tfa_note]\n<h2>Final verdict</h2>\n<p>Closing text.</p>\n[tfa_button url=\"https://example.com/?ref=test\" label=\"Get the deal\" note=\"Affiliate link\"]",
				)
			);
			tfa_setup_save_rating( $hello->ID );
		}

		flush_rewrite_rules( false );
		@unlink( __FILE__ ); // phpcs:ignore
	},
	99
);

/**
 * Rating meta for the test post (the theme's save hook may not be loaded during this request).
 *
 * @param int $id Post id.
 */
function tfa_setup_save_rating( $id ) {
	update_post_meta( $id, '_tfa_rating', 4.5 );
}
