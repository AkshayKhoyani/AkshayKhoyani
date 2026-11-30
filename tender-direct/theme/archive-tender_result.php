<?php
/**
 * Free tender results database hub: search by seller / item / bid number / buyer, sort by newest or value.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();
$stats = td_res_stats();
$rq    = isset( $_GET['rq'] ) ? sanitize_text_field( wp_unslash( $_GET['rq'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
$sort  = isset( $_GET['sort'] ) ? sanitize_key( $_GET['sort'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
$base  = get_post_type_archive_link( 'tender_result' );
global $wp_query;
?>
<section class="tp-hero tr-hub-hero">
	<div class="td-wrap">
		<nav class="tp-crumbs"><a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Home', 'tenderdirect' ); ?></a> › <span><?php esc_html_e( 'Tender Results', 'tenderdirect' ); ?></span></nav>
		<div class="tp-badges"><span class="tp-b tp-b-org"><?php echo td_icon( 'award', 14 ); // phpcs:ignore ?> <?php esc_html_e( '100% free results database', 'tenderdirect' ); ?></span></div>
		<h1><?php esc_html_e( 'Tender Results – who won, at what price', 'tenderdirect' ); ?></h1>
		<p class="tr-hub-sub"><?php esc_html_e( 'GeM bid and reverse-auction results with the L1 price, the winning seller, every bidder and their technical status. Added automatically, all day.', 'tenderdirect' ); ?></p>
		<form class="tr-search" method="get" action="<?php echo esc_url( $base ); ?>" role="search">
			<input type="search" name="rq" value="<?php echo esc_attr( $rq ); ?>" placeholder="<?php esc_attr_e( 'Seller name, item, bid number or buyer…', 'tenderdirect' ); ?>" aria-label="<?php esc_attr_e( 'Search results', 'tenderdirect' ); ?>">
			<select name="sort" aria-label="<?php esc_attr_e( 'Sort', 'tenderdirect' ); ?>">
				<option value=""><?php esc_html_e( 'Newest first', 'tenderdirect' ); ?></option>
				<option value="value" <?php selected( $sort, 'value' ); ?>><?php esc_html_e( 'Highest L1 value', 'tenderdirect' ); ?></option>
			</select>
			<button type="submit"><?php echo td_icon( 'search', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Search', 'tenderdirect' ); ?></button>
		</form>
		<div class="tp-facts tr-hub-facts">
			<div><small><?php esc_html_e( 'Results in database', 'tenderdirect' ); ?></small><b><?php echo esc_html( number_format_i18n( $stats['count'] ) ); ?></b></div>
			<div><small><?php esc_html_e( 'L1 value covered', 'tenderdirect' ); ?></small><b><?php echo esc_html( td_res_money( $stats['value'] ) ?: '₹0' ); ?></b></div>
			<div><small><?php esc_html_e( 'Source', 'tenderdirect' ); ?></small><b>GeM</b></div>
			<div><small><?php esc_html_e( 'Price', 'tenderdirect' ); ?></small><b><?php esc_html_e( 'Free', 'tenderdirect' ); ?></b></div>
		</div>
	</div>
</section>

<div class="td-wrap tr-hub">
	<?php if ( $rq ) : ?>
		<p class="tr-found"><?php echo esc_html( sprintf( _n( '%1$s result for “%2$s”', '%1$s results for “%2$s”', $wp_query->found_posts, 'tenderdirect' ), number_format_i18n( $wp_query->found_posts ), $rq ) ); ?> · <a href="<?php echo esc_url( $base ); ?>"><?php esc_html_e( 'Clear', 'tenderdirect' ); ?></a></p>
	<?php endif; ?>
	<?php if ( have_posts() ) : ?>
		<div class="tr-list">
		<?php while ( have_posts() ) : the_post(); $r = td_res_get( get_the_ID() ); if ( ! $r ) { continue; } ?>
			<a class="tr-card" href="<?php the_permalink(); ?>">
				<div class="tr-card-top">
					<span class="tr-bid notranslate" translate="no"><?php echo esc_html( $r['bid_number'] ); ?></span>
					<span class="tr-date"><?php echo esc_html( $r['end'] ? date_i18n( 'd M Y', strtotime( $r['end'] ) ) : '' ); ?></span>
				</div>
				<h2><?php echo esc_html( td_res_item_short( $r['items'], 90 ) ); ?></h2>
				<p class="tr-buyer"><?php echo td_icon( 'building', 14 ); // phpcs:ignore ?> <?php echo esc_html( td_res_buyer( $r ) ); ?><?php echo $r['city'] ? esc_html( ' · ' . ucwords( strtolower( $r['city'] ) ) ) : ''; ?></p>
				<div class="tr-card-foot">
					<span class="tr-win">🏆 <b class="notranslate" translate="no"><?php echo esc_html( $r['l1_seller'] ?: '—' ); ?></b></span>
					<span class="tr-val"><?php echo esc_html( null !== $r['l1_price'] ? td_res_money( $r['l1_price'] ) : '' ); ?></span>
					<span class="tr-n"><?php echo esc_html( sprintf( __( '%d bidders', 'tenderdirect' ), $r['participants'] ) ); ?></span>
				</div>
			</a>
		<?php endwhile; ?>
		</div>
		<nav class="td-pagination"><?php echo paginate_links( array( 'mid_size' => 1 ) ); // phpcs:ignore ?></nav>
	<?php else : ?>
		<p class="tr-empty"><?php esc_html_e( 'No results found yet. New GeM results are being added every few minutes – please check back soon.', 'tenderdirect' ); ?></p>
	<?php endif; ?>

	<section class="tr-cta">
		<div><h2><?php esc_html_e( 'Never miss the next tender', 'tenderdirect' ); ?></h2><p><?php esc_html_e( 'Free alerts for your items, states and categories – on email or as a browser notification.', 'tenderdirect' ); ?></p></div>
		<a class="tp-btn tp-btn-main" href="<?php echo esc_url( home_url( '/tender-alerts/' ) ); ?>">🔔 <?php esc_html_e( 'Get free alerts', 'tenderdirect' ); ?></a>
	</section>
</div>
<?php
get_footer();
