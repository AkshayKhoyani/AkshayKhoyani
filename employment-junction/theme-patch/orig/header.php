<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<link rel="profile" href="https://gmpg.org/xfn/11">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip-link" href="#content">Skip to content</a>

<div class="site-topbar">
	<div class="wrap">
		<span class="today"><?php echo esc_html( date_i18n( 'l, j F Y' ) ); ?></span>
		<span>
			<?php if ( ejt_opt( 'ejt_telegram' ) ) : ?><a href="<?php echo esc_url( ejt_opt( 'ejt_telegram' ) ); ?>" rel="noopener">Join Telegram</a> · <?php endif; ?>
			<?php if ( ejt_opt( 'ejt_whatsapp' ) ) : ?><a href="<?php echo esc_url( ejt_opt( 'ejt_whatsapp' ) ); ?>" rel="noopener">WhatsApp</a><?php endif; ?>
		</span>
	</div>
</div>

<header class="site-header">
	<div class="wrap header-inner">
		<div class="site-logo">
			<?php
			if ( has_custom_logo() ) {
				the_custom_logo();
			} else {
				echo '<a href="' . esc_url( home_url( '/' ) ) . '" class="site-title">' . esc_html( get_bloginfo( 'name' ) ) . '</a>';
			}
			?>
		</div>

		<button class="menu-toggle" aria-label="Menu" aria-expanded="false" aria-controls="primary-nav">
			<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
		</button>

		<nav class="main-nav" id="primary-nav" aria-label="Primary">
			<?php
			$ejt_menu_id = 0;
			if ( has_nav_menu( 'primary' ) ) {
				$ejt_locs    = get_nav_menu_locations();
				$ejt_menu_id = isset( $ejt_locs['primary'] ) ? (int) $ejt_locs['primary'] : 0;
			}
			$ejt_items = $ejt_menu_id ? wp_get_nav_menu_items( $ejt_menu_id ) : array();
			if ( ! empty( $ejt_items ) ) {
				wp_nav_menu( array( 'theme_location' => 'primary', 'container' => false, 'depth' => 2 ) );
			} else {
				// No primary menu assigned, or it's empty → always show a working menu.
				ejt_fallback_menu();
			}
			?>
		</nav>

		<div class="header-search">
			<button class="search-toggle" aria-label="Search" aria-expanded="false">
				<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
			</button>
			<form role="search" method="get" class="search-form" action="<?php echo esc_url( home_url( '/' ) ); ?>">
				<input type="search" name="s" placeholder="Search jobs, results…" value="<?php echo esc_attr( get_search_query() ); ?>" aria-label="Search">
				<button type="submit" aria-label="Submit search">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
				</button>
			</form>
		</div>
	</div>
</header>

<main id="content">