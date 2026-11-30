<?php
/**
 * Footer: dark premium footer – brand + trust, four link columns (collapsible on mobile), legal bar.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
$archive = get_post_type_archive_link( 'tender' ) ?: home_url( '/' );

/** One footer column; <details> so it collapses on phones and stays open on desktop (CSS). */
function td_fcol( $title, $links ) {
	echo '<details class="fx-col" open><summary>' . esc_html( $title ) . '</summary><ul>';
	foreach ( $links as $l ) {
		echo '<li><a href="' . esc_url( $l[1] ) . '">' . esc_html( $l[0] ) . '</a></li>';
	}
	echo '</ul></details>';
}

$orgs = array();
foreach ( td_org_types() as $name => $cfg ) {
	$t = get_term_by( 'slug', $cfg['slug'], 'org_type' );
	$u = $t ? get_term_link( $t ) : $archive;
	$orgs[] = array( $cfg['label'], is_wp_error( $u ) ? $archive : $u );
}
$counts = td_state_counts();
arsort( $counts );
$top_states = array_slice( array_keys( $counts ), 0, 6 );
foreach ( array( 'Gujarat', 'Maharashtra', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan', 'Bihar', 'Tamil Nadu', 'West Bengal' ) as $st ) {
	if ( count( $top_states ) >= 8 ) { break; }
	if ( ! in_array( $st, $top_states, true ) ) { $top_states[] = $st; }
}
$states = array();
foreach ( $top_states as $st ) {
	$states[] = array( $st . ' Tenders', td_state_url( $st ) );
}
$cats = array();
foreach ( array_slice( td_categories(), 0, 8 ) as $c ) {
	$t = get_term_by( 'name', $c, 'tender_category' );
	$u = $t ? get_term_link( $t ) : $archive;
	$cats[] = array( $c, is_wp_error( $u ) ? $archive : $u );
}
$quick = array(
	array( __( 'All Tenders', 'tenderdirect' ), $archive ),
	array( __( 'New Tenders Today', 'tenderdirect' ), home_url( '/new-tenders-today/' ) ),
	array( __( 'Closing Soon', 'tenderdirect' ), home_url( '/closing-soon-tenders/' ) ),
	array( __( 'Big Value Tenders', 'tenderdirect' ), home_url( '/big-value-tenders/' ) ),
	array( __( 'Free Tender Tools', 'tenderdirect' ), home_url( '/tools/' ) ),
	array( __( 'About Us', 'tenderdirect' ), home_url( '/about/' ) ),
	array( __( 'Privacy Policy', 'tenderdirect' ), home_url( '/privacy-policy/' ) ),
	array( __( 'Disclaimer', 'tenderdirect' ), home_url( '/disclaimer/' ) ),
	array( __( 'Terms & Conditions', 'tenderdirect' ), home_url( '/terms-and-conditions/' ) ),
);
?>
</main>

<footer class="fx">
	<div class="td-wrap">
		<div class="fx-top">
			<div class="fx-brand">
				<a class="td-logo fx-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>">
					<span class="dot">T</span>
					<span>Tender<span class="in">Direct</span></span>
				</a>
				<p><?php esc_html_e( 'India\'s free tender information portal. Central & State Government, PSU, Bank, Municipal, Panchayat, Pvt Ltd and MNC tenders — from official sources, updated every hour.', 'tenderdirect' ); ?></p>
				<ul class="fx-badges">
					<li><?php echo td_icon( 'shield', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Official sources', 'tenderdirect' ); ?></li>
					<li><?php echo td_icon( 'clock', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Hourly updates', 'tenderdirect' ); ?></li>
					<li><?php echo td_icon( 'check', 15 ); // phpcs:ignore ?> <?php esc_html_e( '100% free', 'tenderdirect' ); ?></li>
				</ul>
				<a class="fx-browse" href="<?php echo esc_url( $archive ); ?>"><?php echo td_icon( 'search', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Browse all tenders', 'tenderdirect' ); ?></a>
			</div>
			<div class="fx-cols">
				<?php
				td_fcol( __( 'By organisation', 'tenderdirect' ), $orgs );
				td_fcol( __( 'Popular states', 'tenderdirect' ), $states );
				td_fcol( __( 'Categories', 'tenderdirect' ), $cats );
				td_fcol( __( 'Quick links', 'tenderdirect' ), $quick );
				?>
			</div>
		</div>
		<div class="fx-note">
			<?php esc_html_e( 'Tender Direct is an independent information portal and is not affiliated with any government body or company. Always verify details in the official tender document and submit bids only on the official portal. We never charge money for tender information.', 'tenderdirect' ); ?>
		</div>
		<div class="fx-bar">
			<span>&copy; <?php echo esc_html( wp_date( 'Y' ) ); ?> Tender Direct · tenderdirect.in</span>
			<span><?php esc_html_e( 'Made in India 🇮🇳 for Indian bidders', 'tenderdirect' ); ?></span>
		</div>
	</div>
</footer>
<script>
/* Footer columns: open on desktop, collapsed on phones. */
(function(){var m=window.matchMedia('(max-width:820px)');function s(){document.querySelectorAll('.fx-col').forEach(function(d){d.open=!m.matches;});}s();m.addEventListener&&m.addEventListener('change',s);})();
</script>
<?php wp_footer(); ?>
</body>
</html>
