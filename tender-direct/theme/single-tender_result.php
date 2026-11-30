<?php
/**
 * Single tender result: hero with L1 / value / participants, financial ranking table, technical evaluation
 * table, links to the official GeM result pages and to the tender page when we have it.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();

while ( have_posts() ) :
	the_post();
	$id  = get_the_ID();
	$r   = td_res_get( $id );
	if ( ! $r ) {
		echo '<div class="td-wrap td-content"><h1>' . esc_html( get_the_title() ) . '</h1>' . wp_kses_post( wpautop( get_the_content() ) ) . '</div>';
		continue;
	}
	$fmt    = function ( $d ) {
		return $d ? date_i18n( 'd M Y', strtotime( $d ) ) : '—';
	};
	$buyer  = td_res_buyer( $r );
	$tender = get_posts( array( 'post_type' => 'tender', 'fields' => 'ids', 'posts_per_page' => 1, 'meta_key' => '_td_tender_id', 'meta_value' => $r['bid_number'], 'no_found_rows' => true ) );
	$l1     = $r['l1_price'];
	$l2     = $r['l2_price'];
	$gap    = ( $l1 && $l2 ) ? round( ( $l2 - $l1 ) / $l2 * 100, 1 ) : null;
	$url    = get_permalink();
	$wa     = 'https://wa.me/?text=' . rawurlencode( get_the_title() . "\n" . $url );
	?>
	<article class="tp tr-page">
		<header class="tp-hero">
			<div class="td-wrap">
				<nav class="tp-crumbs" aria-label="<?php esc_attr_e( 'Breadcrumb', 'tenderdirect' ); ?>">
					<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Home', 'tenderdirect' ); ?></a> ›
					<a href="<?php echo esc_url( get_post_type_archive_link( 'tender_result' ) ); ?>"><?php esc_html_e( 'Tender Results', 'tenderdirect' ); ?></a> ›
					<span class="notranslate" translate="no"><?php echo esc_html( $r['bid_number'] ); ?></span>
				</nav>
				<div class="tp-badges">
					<span class="tp-b tp-b-org"><?php echo td_icon( 'award', 14 ); // phpcs:ignore ?> <?php esc_html_e( 'GeM Result', 'tenderdirect' ); ?></span>
					<?php if ( $r['ra_number'] ) : ?><span class="tp-b"><?php esc_html_e( 'Reverse Auction', 'tenderdirect' ); ?></span><?php endif; ?>
					<span class="tp-b tp-st tp-st-awarded"><?php esc_html_e( 'Awarded', 'tenderdirect' ); ?></span>
				</div>
				<h1><?php the_title(); ?></h1>
				<p class="tp-issuer"><?php echo td_icon( 'building', 16 ); // phpcs:ignore ?> <?php echo esc_html( implode( ' · ', array_filter( array( $buyer, $r['department'] !== $buyer ? $r['department'] : '', $r['ministry'] ) ) ) ); ?>
					<?php if ( $r['city'] ) : ?><span class="tp-dot">·</span> <?php echo td_icon( 'map', 16 ); // phpcs:ignore ?> <?php echo esc_html( ucwords( strtolower( $r['city'] ) ) ); ?><?php endif; ?></p>
				<div class="tp-facts">
					<div class="hot tr-l1"><small><?php esc_html_e( 'L1 (lowest) price', 'tenderdirect' ); ?></small><b><?php echo esc_html( null !== $l1 ? td_res_money( $l1 ) : '—' ); ?></b></div>
					<div><small><?php esc_html_e( 'L1 seller', 'tenderdirect' ); ?></small><b><?php echo esc_html( $r['l1_seller'] ?: '—' ); ?></b></div>
					<div><small><?php esc_html_e( 'Participated', 'tenderdirect' ); ?></small><b><?php echo (int) $r['participants']; ?></b></div>
					<div><small><?php esc_html_e( 'Qualified', 'tenderdirect' ); ?></small><b><?php echo (int) $r['qualified']; ?></b></div>
					<div><small><?php esc_html_e( 'Quantity', 'tenderdirect' ); ?></small><b><?php echo esc_html( $r['quantity'] ?: '—' ); ?></b></div>
					<div class="tp-idbox"><small><?php esc_html_e( 'Bid number', 'tenderdirect' ); ?></small>
						<b class="notranslate" translate="no"><?php echo esc_html( $r['bid_number'] ); ?></b>
						<button type="button" class="tp-copy" data-copy="<?php echo esc_attr( $r['bid_number'] ); ?>"><?php esc_html_e( 'Copy', 'tenderdirect' ); ?></button>
					</div>
				</div>
			</div>
		</header>

		<div class="td-wrap tp-layout">
			<div class="tp-main">
				<div class="tp-content td-content">
					<p class="tr-lead"><?php echo esc_html( get_the_content() ); ?></p>

					<?php if ( $r['financial'] ) : ?>
					<h2>🏆 <?php esc_html_e( 'Financial evaluation – price ranking', 'tenderdirect' ); ?></h2>
					<?php if ( null !== $gap ) : ?><p class="tr-gap"><?php echo esc_html( sprintf( __( 'L1 was %1$s%% below L2 (difference %2$s).', 'tenderdirect' ), $gap, td_res_money( $l2 - $l1 ) ) ); ?></p><?php endif; ?>
					<div class="tr-table-wrap"><table class="tr-table">
						<thead><tr><th><?php esc_html_e( 'Rank', 'tenderdirect' ); ?></th><th><?php esc_html_e( 'Seller', 'tenderdirect' ); ?></th><th><?php esc_html_e( 'Total price', 'tenderdirect' ); ?></th><th><?php esc_html_e( 'vs L1', 'tenderdirect' ); ?></th></tr></thead>
						<tbody>
						<?php foreach ( $r['financial'] as $row ) : ?>
							<tr class="<?php echo 'L1' === $row['rank'] ? 'is-l1' : ''; ?>">
								<td><b><?php echo esc_html( $row['rank'] ); ?></b></td>
								<td class="notranslate" translate="no"><?php echo esc_html( $row['seller'] ); ?><?php if ( $row['mse'] ) : ?> <span class="tr-mse">MSE</span><?php endif; ?><?php if ( ! empty( $row['mii'] ) ) : ?> <span class="tr-mse">MII</span><?php endif; ?></td>
								<td><?php echo esc_html( null !== $row['price'] ? '₹' . number_format( $row['price'], 2 ) : '—' ); ?></td>
								<td><?php echo esc_html( ( $l1 && null !== $row['price'] && $row['price'] > $l1 ) ? '+' . round( ( $row['price'] - $l1 ) / $l1 * 100, 1 ) . '%' : '—' ); ?></td>
							</tr>
						<?php endforeach; ?>
						</tbody>
					</table></div>
					<?php endif; ?>

					<?php if ( $r['technical'] ) : ?>
					<h2>📋 <?php esc_html_e( 'Technical evaluation – all participants', 'tenderdirect' ); ?></h2>
					<div class="tr-table-wrap"><table class="tr-table">
						<thead><tr><th>#</th><th><?php esc_html_e( 'Seller', 'tenderdirect' ); ?></th><th><?php esc_html_e( 'Offered item', 'tenderdirect' ); ?></th><th><?php esc_html_e( 'Status', 'tenderdirect' ); ?></th></tr></thead>
						<tbody>
						<?php foreach ( $r['technical'] as $i => $row ) : ?>
							<tr>
								<td><?php echo (int) $i + 1; ?></td>
								<td class="notranslate" translate="no"><?php echo esc_html( $row['seller'] ); ?><?php if ( $row['mse'] ) : ?> <span class="tr-mse">MSE</span><?php endif; ?><?php if ( ! empty( $row['mii'] ) ) : ?> <span class="tr-mse">MII</span><?php endif; ?></td>
								<td><?php echo esc_html( $row['item'] ); ?></td>
								<td><span class="tr-st tr-st-<?php echo esc_attr( sanitize_title( $row['status'] ) ); ?>"><?php echo esc_html( $row['status'] ?: '—' ); ?></span></td>
							</tr>
						<?php endforeach; ?>
						</tbody>
					</table></div>
					<?php endif; ?>

					<h2><?php esc_html_e( 'Bid details', 'tenderdirect' ); ?></h2>
					<table class="tr-table tr-kv"><tbody>
						<tr><th><?php esc_html_e( 'Items', 'tenderdirect' ); ?></th><td><?php echo esc_html( $r['items'] ); ?></td></tr>
						<tr><th><?php esc_html_e( 'Buyer', 'tenderdirect' ); ?></th><td><?php echo esc_html( $buyer ); ?></td></tr>
						<tr><th><?php esc_html_e( 'Department / Ministry', 'tenderdirect' ); ?></th><td><?php echo esc_html( trim( $r['department'] . ' / ' . $r['ministry'], ' /' ) ); ?></td></tr>
						<tr><th><?php esc_html_e( 'Bid start', 'tenderdirect' ); ?></th><td><?php echo esc_html( $fmt( $r['start'] ) ); ?></td></tr>
						<tr><th><?php esc_html_e( 'Bid end', 'tenderdirect' ); ?></th><td><?php echo esc_html( $fmt( $r['end'] ) ); ?></td></tr>
						<?php if ( $r['ra_number'] ) : ?><tr><th><?php esc_html_e( 'RA number', 'tenderdirect' ); ?></th><td class="notranslate" translate="no"><?php echo esc_html( $r['ra_number'] ); ?></td></tr><?php endif; ?>
					</tbody></table>
					<p class="tr-src"><?php esc_html_e( 'Source: public Bid/RA result published on GeM (Government e-Marketplace). Verify on the official result page before relying on it.', 'tenderdirect' ); ?></p>
				</div>
			</div>

			<aside class="tp-side no-print">
				<div class="tp-card tp-action">
					<h3><?php esc_html_e( 'Official result', 'tenderdirect' ); ?></h3>
					<?php foreach ( $r['urls'] as $i => $u ) : ?>
						<a class="tp-btn <?php echo 0 === $i ? 'tp-btn-main' : 'tp-btn-alt'; ?>" href="<?php echo esc_url( $u ); ?>" target="_blank" rel="noopener nofollow"><?php echo td_icon( 'file', 16 ); // phpcs:ignore ?> <?php echo esc_html( count( $r['urls'] ) > 1 ? ( 0 === $i ? __( 'GeM bid result (technical)', 'tenderdirect' ) : __( 'GeM RA result (price)', 'tenderdirect' ) ) : __( 'GeM bid result', 'tenderdirect' ) ); ?></a>
					<?php endforeach; ?>
					<?php if ( $tender ) : ?>
						<a class="tp-btn tp-btn-alt" href="<?php echo esc_url( get_permalink( $tender[0] ) ); ?>"><?php echo td_icon( 'search', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Tender details page', 'tenderdirect' ); ?></a>
					<?php endif; ?>
					<div class="tp-share">
						<a class="tp-s tp-s-wa" href="<?php echo esc_url( $wa ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'WhatsApp', 'tenderdirect' ); ?></a>
						<button type="button" class="tp-s tp-copy" data-copy="<?php echo esc_attr( $url ); ?>"><?php esc_html_e( 'Copy link', 'tenderdirect' ); ?></button>
					</div>
				</div>
				<div class="tp-card">
					<h3><?php esc_html_e( 'Price your next bid', 'tenderdirect' ); ?></h3>
					<p><?php esc_html_e( 'Use past L1 prices to set a winning but profitable rate.', 'tenderdirect' ); ?></p>
					<a class="tp-tool" href="<?php echo esc_url( td_tool_url( 'gem-bid-price-check' ) ); ?>"><span class="tt-ico"><?php echo td_icon( 'calculator', 18 ); // phpcs:ignore ?></span><span><b><?php esc_html_e( 'GeM bid price check', 'tenderdirect' ); ?></b></span></a>
					<a class="tp-tool" href="<?php echo esc_url( td_tool_url( 'l1-margin-check' ) ); ?>"><span class="tt-ico"><?php echo td_icon( 'calculator', 18 ); // phpcs:ignore ?></span><span><b><?php esc_html_e( 'L1 margin check', 'tenderdirect' ); ?></b></span></a>
				</div>
				<div class="tp-card">
					<h3><?php esc_html_e( 'Get free tender alerts', 'tenderdirect' ); ?></h3>
					<p><?php esc_html_e( 'New tenders for your items and states, on email or as a browser notification.', 'tenderdirect' ); ?></p>
					<a class="tp-btn tp-btn-main" href="<?php echo esc_url( home_url( '/tender-alerts/' ) ); ?>">🔔 <?php esc_html_e( 'Set up alerts', 'tenderdirect' ); ?></a>
				</div>
			</aside>
		</div>
	</article>
	<script>
	document.querySelectorAll('.tp-copy').forEach(function(b){ b.addEventListener('click',function(){
		var v=b.getAttribute('data-copy'), old=b.textContent;
		(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){ b.textContent='Copied ✓'; setTimeout(function(){ b.textContent=old; },1600); },function(){ window.prompt('Copy:',v); });
	}); });
	</script>
	<?php
endwhile;
get_footer();
