<?php
/**
 * Homepage: hero + search, new today, closing soon, org types, states, categories, big tenders, full browser.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();

$archive = get_post_type_archive_link( 'tender' ) ?: home_url( '/' );
$today   = td_today_ist();
$states  = td_state_counts();

/** Render a homepage section of tender cards (nothing when the query is empty). */
function td_home_section( $title, $sub, $q, $more_url, $more_label ) {
	if ( ! $q->have_posts() ) {
		return;
	}
	echo '<section class="td-hsec"><div class="td-hsec-head"><div><h2>' . esc_html( $title ) . '</h2><p>' . esc_html( $sub ) . '</p></div>';
	echo '<a class="td-more" href="' . esc_url( $more_url ) . '">' . esc_html( $more_label ) . ' &rarr;</a></div><div class="td-grid">';
	while ( $q->have_posts() ) {
		$q->the_post();
		get_template_part( 'template-parts/tender-card' );
	}
	echo '</div></section>';
	wp_reset_postdata();
}
?>

<section class="td-hero2">
	<div class="td-wrap">
		<span class="td-pill"><?php esc_html_e( 'India\'s free tender portal', 'tenderdirect' ); ?></span>
		<h1><?php esc_html_e( 'Every tender in India.', 'tenderdirect' ); ?> <span class="grad"><?php esc_html_e( 'Free. Verified. Daily.', 'tenderdirect' ); ?></span></h1>
		<p><?php esc_html_e( 'Central & State Govt, PSU, Bank, Municipal, Panchayat, Pvt Ltd and MNC tenders — value, EMD, last date and eligibility from the official notice, with the official link on every page.', 'tenderdirect' ); ?></p>
		<form class="td-bigsearch" method="get" action="<?php echo esc_url( $archive ); ?>">
			<?php echo td_icon( 'search', 20 ); // phpcs:ignore ?>
			<input type="search" name="q" placeholder="<?php esc_attr_e( 'Try: road work, transformer, NTPC, Ahmedabad…', 'tenderdirect' ); ?>" aria-label="<?php esc_attr_e( 'Search tenders', 'tenderdirect' ); ?>">
			<select name="state" aria-label="<?php esc_attr_e( 'State', 'tenderdirect' ); ?>">
				<option value=""><?php esc_html_e( 'All India', 'tenderdirect' ); ?></option>
				<?php foreach ( td_states() as $st ) : ?><option value="<?php echo esc_attr( $st ); ?>"><?php echo esc_html( $st ); ?></option><?php endforeach; ?>
			</select>
			<button class="td-btn td-btn-primary" type="submit"><?php esc_html_e( 'Search', 'tenderdirect' ); ?></button>
		</form>
		<div class="td-hero-stats">
			<div class="td-stat"><b><?php echo esc_html( number_format_i18n( td_open_count() ) ); ?></b><span><?php esc_html_e( 'Open tenders', 'tenderdirect' ); ?></span></div>
			<div class="td-stat"><b><?php echo esc_html( count( $states ) ); ?></b><span><?php esc_html_e( 'States covered', 'tenderdirect' ); ?></span></div>
			<div class="td-stat"><b><?php echo esc_html( count( td_org_types() ) ); ?></b><span><?php esc_html_e( 'Organisation types', 'tenderdirect' ); ?></span></div>
			<div class="td-stat"><b>&#8377;0</b><span><?php esc_html_e( 'Viewing fee', 'tenderdirect' ); ?></span></div>
		</div>
	</div>
</section>

<div class="td-wrap">
	<?php
	td_home_section(
		__( 'Aaj ke naye tenders', 'tenderdirect' ), __( 'Latest tenders added from official sources', 'tenderdirect' ),
		td_tender_query( array( 'posts_per_page' => 9, 'orderby' => 'date', 'order' => 'DESC',
			'meta_query' => array( array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' ) ) ) ),
		add_query_arg( 'sort', 'recently_posted', $archive ), __( 'All new tenders', 'tenderdirect' )
	);
	td_home_section(
		__( 'Closing soon', 'tenderdirect' ), __( 'Last date in the next 3 days — bid now', 'tenderdirect' ),
		td_tender_query( array( 'posts_per_page' => 6, 'meta_key' => '_td_submission_deadline', 'orderby' => 'meta_value', 'order' => 'ASC',
			'meta_query' => array( array( 'key' => '_td_submission_deadline', 'value' => array( $today, td_today_ist( 3 ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' ) ) ) ),
		add_query_arg( 'status', 'Closing Soon', $archive ), __( 'All closing soon', 'tenderdirect' )
	);
	?>

	<section class="td-hsec">
		<div class="td-hsec-head"><div><h2><?php esc_html_e( 'Tenders by organisation', 'tenderdirect' ); ?></h2><p><?php esc_html_e( 'From Central Government to your gram panchayat', 'tenderdirect' ); ?></p></div></div>
		<div class="td-tiles">
			<?php foreach ( td_org_types() as $name => $cfg ) :
				$term = get_term_by( 'slug', $cfg['slug'], 'org_type' );
				$url  = $term ? get_term_link( $term ) : $archive;
				if ( is_wp_error( $url ) ) { $url = $archive; } ?>
				<a class="td-tile" data-org="<?php echo esc_attr( $name ); ?>" href="<?php echo esc_url( $url ); ?>">
					<span class="ico"><?php echo td_icon( $cfg['icon'], 22 ); // phpcs:ignore ?></span>
					<b><?php echo esc_html( $cfg['label'] ); ?></b>
					<small><?php echo esc_html( $cfg['sub'] ); ?></small>
					<span class="cnt"><?php echo esc_html( sprintf( _n( '%s tender', '%s tenders', $term ? $term->count : 0, 'tenderdirect' ), number_format_i18n( $term ? $term->count : 0 ) ) ); ?></span>
				</a>
			<?php endforeach; ?>
		</div>
	</section>

	<section class="td-hsec">
		<div class="td-hsec-head"><div><h2><?php esc_html_e( 'Tenders by state', 'tenderdirect' ); ?></h2><p><?php esc_html_e( 'Open tenders in every state and union territory', 'tenderdirect' ); ?></p></div></div>
		<div class="td-states">
			<?php foreach ( td_states() as $st ) :
				$n = isset( $states[ $st ] ) ? $states[ $st ] : 0; ?>
				<a class="td-state<?php echo $n ? '' : ' is-empty'; ?>" href="<?php echo esc_url( td_state_url( $st ) ); ?>">
					<span><?php echo esc_html( $st ); ?></span><b><?php echo esc_html( $n ); ?></b>
				</a>
			<?php endforeach; ?>
		</div>
	</section>

	<section class="td-hsec">
		<div class="td-hsec-head"><div><h2><?php esc_html_e( 'Tenders by category', 'tenderdirect' ); ?></h2><p><?php esc_html_e( 'Works, goods and services', 'tenderdirect' ); ?></p></div></div>
		<div class="td-cats">
			<?php foreach ( td_categories() as $c ) :
				$term = get_term_by( 'name', $c, 'tender_category' );
				$url  = $term ? get_term_link( $term ) : $archive;
				if ( is_wp_error( $url ) ) { $url = $archive; } ?>
				<a class="td-catchip" href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $c ); ?><span><?php echo esc_html( $term ? $term->count : 0 ); ?></span></a>
			<?php endforeach; ?>
		</div>
	</section>

	<?php
	td_home_section(
		__( 'Big value tenders', 'tenderdirect' ), __( 'Tender value of ₹10 Crore and above', 'tenderdirect' ),
		td_tender_query( array( 'posts_per_page' => 6, 'meta_key' => '_td_estimated_value', 'orderby' => 'meta_value_num', 'order' => 'DESC',
			'meta_query' => array(
				array( 'key' => '_td_estimated_value', 'value' => 100000000, 'compare' => '>=', 'type' => 'NUMERIC' ),
				array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' ),
			) ) ),
		add_query_arg( array( 'minval' => 100000000, 'sort' => 'value_desc' ), $archive ), __( 'All big tenders', 'tenderdirect' )
	);
	?>

	<section class="td-hsec td-trust">
		<div><b><?php esc_html_e( 'Official sources only', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Every figure comes from the issuing organisation\'s notice or portal — never guessed.', 'tenderdirect' ); ?></p></div>
		<div><b><?php esc_html_e( 'Updated every few hours', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'New tenders, corrigenda and date extensions on the same page.', 'tenderdirect' ); ?></p></div>
		<div><b><?php esc_html_e( '100% free', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'No registration, no viewing fee. Bid only on the official portal.', 'tenderdirect' ); ?></p></div>
	</section>
</div>

<?php
// Full browser with filters, against all open tenders.
global $wp_query;
$paged    = max( 1, (int) get_query_var( 'paged' ), (int) get_query_var( 'page' ) );
$saved    = $wp_query;
$wp_query = new WP_Query( td_listing_query_args( array( 'paged' => $paged ) ) ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride
set_query_var( 'td_hide_hero', true );
get_template_part( 'template-parts/browser' );
$wp_query = $saved; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
wp_reset_postdata();

get_footer();
