<?php
/**
 * Header.
 *
 * @package TFA_Press
 */

?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0d0f14">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip-link screen-reader-text" href="#content"><?php esc_html_e( 'Skip to content', 'tfa-press' ); ?></a>
<?php if ( is_singular( 'post' ) ) : ?>
	<div class="progress" aria-hidden="true"></div>
<?php endif; ?>

<header class="site-header">
	<?php
	if ( get_theme_mod( 'tfa_topbar', true ) ) :
		$tag_slug    = get_theme_mod( 'tfa_ticker_tag', 'trending' );
		$ticker_args = array(
			'numberposts'         => 6,
			'ignore_sticky_posts' => true,
			'no_found_rows'       => true,
		);
		if ( $tag_slug && term_exists( $tag_slug, 'post_tag' ) ) {
			$ticker_args['tag'] = $tag_slug;
		}
		$ticker = get_posts( $ticker_args );
		?>
		<div class="topbar">
			<div class="wrap">
				<span class="topbar__date"><?php echo esc_html( wp_date( 'l, F j, Y' ) ); ?></span>
				<?php if ( $ticker ) : ?>
					<div class="ticker">
						<span class="ticker__label"><?php echo esc_html( get_theme_mod( 'tfa_ticker_label', 'Trending' ) ); ?></span>
						<div class="ticker__track">
							<?php foreach ( $ticker as $tp ) : ?>
								<a href="<?php echo esc_url( get_permalink( $tp ) ); ?>"><?php echo esc_html( get_the_title( $tp ) ); ?></a>
							<?php endforeach; ?>
						</div>
					</div>
				<?php else : ?>
					<div class="ticker"></div>
				<?php endif; ?>
				<div class="topbar__social"><?php tfa_social_icons(); ?></div>
			</div>
		</div>
	<?php endif; ?>

	<div class="masthead">
		<div class="wrap">
			<div class="brand">
				<?php tfa_brand( is_front_page() ? 'h1' : 'p' ); ?>
				<?php if ( get_bloginfo( 'description' ) ) : ?>
					<span class="brand__tag"><?php bloginfo( 'description' ); ?></span>
				<?php endif; ?>
			</div>
			<?php
			$tfa_head_ad = tfa_get_ad( 'ad-header', 'ad-slot--masthead' );
			if ( $tfa_head_ad ) :
				?>
				<div class="masthead__ad"><?php echo $tfa_head_ad; // phpcs:ignore ?></div>
			<?php endif; ?>
		</div>
	</div>

	<nav class="navbar" aria-label="<?php esc_attr_e( 'Primary', 'tfa-press' ); ?>">
		<div class="wrap">
			<a class="navbar__brand" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php echo tfa_wordmark( get_bloginfo( 'name' ) ); // phpcs:ignore ?></a>
			<div class="primary-menu-wrap" id="primary-menu-wrap">
				<button class="icon-btn drawer-close" type="button" data-close-nav aria-label="<?php esc_attr_e( 'Close menu', 'tfa-press' ); ?>"><?php echo tfa_icon( 'close' ); // phpcs:ignore ?></button>
				<?php
				if ( has_nav_menu( 'primary' ) ) {
					wp_nav_menu(
						array(
							'theme_location' => 'primary',
							'container'      => false,
							'menu_class'     => 'menu primary-menu',
							'depth'          => 2,
						)
					);
				} else {
					tfa_fallback_menu();
				}
				?>
			</div>
			<button class="icon-btn search-toggle" type="button" aria-expanded="false" aria-controls="searchbar" aria-label="<?php esc_attr_e( 'Search', 'tfa-press' ); ?>"><?php echo tfa_icon( 'search' ); // phpcs:ignore ?></button>
			<button class="icon-btn theme-toggle" type="button" aria-label="<?php esc_attr_e( 'Switch dark or light mode', 'tfa-press' ); ?>"><?php echo tfa_icon( 'moon' ) . tfa_icon( 'sun' ); // phpcs:ignore ?></button>
			<button class="icon-btn menu-toggle" type="button" aria-expanded="false" aria-controls="primary-menu-wrap" aria-label="<?php esc_attr_e( 'Open menu', 'tfa-press' ); ?>"><?php echo tfa_icon( 'menu' ); // phpcs:ignore ?></button>
		</div>
		<div class="searchbar" id="searchbar">
			<div class="wrap"><?php get_search_form(); ?></div>
		</div>
	</nav>
	<div class="nav-scrim" data-close-nav></div>
</header>

<?php
$tfa_nav_ad = tfa_get_ad( 'ad-below-nav', 'ad-slot--header' );
if ( $tfa_nav_ad ) :
	?>
	<div class="wrap"><?php echo $tfa_nav_ad; // phpcs:ignore ?></div>
<?php endif; ?>

<main id="content" class="site-main">
