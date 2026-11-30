<?php
/**
 * Header.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<header class="td-header">
	<div class="td-wrap td-header-inner">
		<?php if ( has_custom_logo() ) : ?>
			<?php the_custom_logo(); ?>
		<?php else : ?>
			<a class="td-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>">
				<span class="dot"><?php echo td_icon( 'grid', 16 ); // phpcs:ignore ?></span>
				<span>Tender<span class="in">Direct</span></span>
			</a>
		<?php endif; ?>

		<button class="td-iconbtn td-menu-toggle" id="td-menu-toggle" aria-label="<?php esc_attr_e( 'Menu', 'tenderdirect' ); ?>">
			<?php echo td_icon( 'menu' ); // phpcs:ignore ?>
		</button>

		<nav class="td-nav" id="td-nav">
			<?php
			if ( has_nav_menu( 'primary' ) ) {
				wp_nav_menu( array(
					'theme_location' => 'primary',
					'container'      => false,
					'items_wrap'     => '%3$s',
					'depth'          => 1,
					'fallback_cb'    => false,
				) );
			} else {
				echo '<a href="' . esc_url( home_url( '/' ) ) . '">' . esc_html__( 'Browse Tenders', 'tenderdirect' ) . '</a>';
				$org_link = get_post_type_archive_link( 'tender' );
				if ( $org_link ) {
					echo '<a href="' . esc_url( $org_link ) . '">' . esc_html__( 'All Tenders', 'tenderdirect' ) . '</a>';
				}
			}
			?>
			<button class="td-iconbtn" id="td-theme-toggle" aria-label="<?php esc_attr_e( 'Toggle dark mode', 'tenderdirect' ); ?>" style="margin-left:6px">
				<span class="td-sun"><?php echo td_icon( 'sun' ); // phpcs:ignore ?></span>
				<span class="td-moon" style="display:none"><?php echo td_icon( 'moon' ); // phpcs:ignore ?></span>
			</button>
		</nav>
	</div>
</header>

<main id="content">
