<?php
/**
 * Header: brand bar (logo, search, theme toggle), LIVE strip, scrollable section menu.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
$td_archive = get_post_type_archive_link( 'tender' ) ?: home_url( '/' );
$td_last    = td_last_update_ts();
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
			<a class="td-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="Tender Direct home">
				<span class="dot">T</span>
				<span>Tender<span class="in">Direct</span></span>
			</a>
		<?php endif; ?>

		<form class="td-hsearch" role="search" method="get" action="<?php echo esc_url( $td_archive ); ?>">
			<?php echo td_icon( 'search', 16 ); // phpcs:ignore ?>
			<input type="search" name="q" placeholder="<?php esc_attr_e( 'Search tenders: org, work, Tender ID…', 'tenderdirect' ); ?>" aria-label="<?php esc_attr_e( 'Search tenders', 'tenderdirect' ); ?>">
		</form>

		<?php td_language_picker(); ?>

		<a class="td-iconbtn td-bell" href="<?php echo esc_url( home_url( '/tender-alerts/' ) ); ?>" aria-label="<?php esc_attr_e( 'Free tender alerts', 'tenderdirect' ); ?>" title="<?php esc_attr_e( 'Free tender alerts', 'tenderdirect' ); ?>"><?php echo td_icon( 'bell' ); // phpcs:ignore ?></a>

		<button class="td-iconbtn" id="td-theme-toggle" aria-label="<?php esc_attr_e( 'Toggle dark mode', 'tenderdirect' ); ?>">
			<span class="td-sun"><?php echo td_icon( 'sun' ); // phpcs:ignore ?></span>
			<span class="td-moon" style="display:none"><?php echo td_icon( 'moon' ); // phpcs:ignore ?></span>
		</button>
	</div>

	<div class="td-live">
		<div class="td-wrap td-live-inner">
			<span class="td-live-dot"></span><strong>LIVE</strong>
			<span><?php echo $td_last ? esc_html( sprintf( __( 'Last update: %s', 'tenderdirect' ), td_rel_time( $td_last ) ) ) : esc_html__( 'Updated every few hours', 'tenderdirect' ); ?></span>
			<span class="td-live-sep">·</span>
			<span><?php echo esc_html( sprintf( _n( '%s open tender', '%s open tenders', td_open_count(), 'tenderdirect' ), number_format_i18n( td_open_count() ) ) ); ?></span>
			<?php $td_lt = td_live_totals(); if ( $td_lt['value'] > 0 ) : ?>
			<span class="td-live-sep">·</span>
			<span class="td-live-val"><?php echo esc_html( sprintf( __( '%s worth live', 'tenderdirect' ), td_crore_label( $td_lt['value'] ) . '+' ) ); ?></span>
			<?php endif; ?>
			<span class="td-live-sep">·</span>
			<span><?php esc_html_e( '100% free · Official sources only', 'tenderdirect' ); ?></span>
		</div>
	</div>

	<nav class="td-menu" aria-label="<?php esc_attr_e( 'Sections', 'tenderdirect' ); ?>">
		<div class="td-wrap">
			<?php
			if ( has_nav_menu( 'primary' ) ) {
				wp_nav_menu( array(
					'theme_location' => 'primary',
					'container'      => false,
					'menu_class'     => 'td-menu-list',
					'depth'          => 1,
					'fallback_cb'    => false,
				) );
			}
			?>
		</div>
	</nav>
</header>

<main id="content">
