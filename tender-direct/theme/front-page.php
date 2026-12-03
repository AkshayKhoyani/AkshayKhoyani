<?php
/**
 * Homepage (premium): hero with search + live preview, ticker, new tenders, closing soon, organisations,
 * how it works, states, categories, big tenders, trust, FAQ, final CTA. The full filter browser lives on /tender/.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();

$archive = get_post_type_archive_link( 'tender' ) ?: home_url( '/' );
$today   = td_today_ist();
$states  = td_state_counts();
$open_n  = td_open_count();
$live    = td_live_totals();
$open_mq = array( array( 'key' => '_td_submission_deadline', 'value' => $today, 'compare' => '>=', 'type' => 'DATE' ) );

$latest = td_tender_query( array( 'posts_per_page' => 9, 'orderby' => 'date', 'order' => 'DESC', 'meta_query' => $open_mq ) );
$hero_p = $latest->posts ? $latest->posts[0] : null;

/** Section heading with optional "view all" link. */
function td_hhead( $kicker, $title, $sub, $url = '', $label = '' ) {
	echo '<div class="hx-head"><div><span class="hx-kicker">' . esc_html( $kicker ) . '</span><h2>' . esc_html( $title ) . '</h2>';
	if ( $sub ) {
		echo '<p>' . esc_html( $sub ) . '</p>';
	}
	echo '</div>';
	if ( $url ) {
		echo '<a class="hx-all" href="' . esc_url( $url ) . '">' . esc_html( $label ) . ' <span aria-hidden="true">&rarr;</span></a>';
	}
	echo '</div>';
}
?>

<section class="hx-hero">
	<div class="hx-glow" aria-hidden="true"></div>
	<div class="td-wrap hx-hero-grid">
		<div class="hx-hero-copy">
			<span class="hx-pill"><span class="td-live-dot"></span> <?php
				if ( $live['value'] > 0 ) {
					/* translators: 1: crore amount, 2: number of tenders */
					echo esc_html( sprintf( __( '%1$s worth of tenders live · %2$s open now', 'tenderdirect' ), td_crore_label( $live['value'] ) . '+', number_format_i18n( $open_n ) ) );
				} else {
					echo esc_html( sprintf( _n( '%s open tender right now', '%s open tenders right now', $open_n, 'tenderdirect' ), number_format_i18n( $open_n ) ) );
				}
			?></span>
			<h1><?php esc_html_e( 'Find the right tender,', 'tenderdirect' ); ?><br><span class="grad"><?php esc_html_e( 'before the last date.', 'tenderdirect' ); ?></span></h1>
			<p class="hx-lead"><?php esc_html_e( 'Every Government, PSU, Bank, Municipal, Panchayat, Pvt Ltd and MNC tender in India — value, EMD, last date, eligibility and the official link on one clean page. Free. No registration.', 'tenderdirect' ); ?></p>

			<form class="hx-search" method="get" action="<?php echo esc_url( $archive ); ?>" role="search">
				<span class="hx-search-ico"><?php echo td_icon( 'search', 20 ); // phpcs:ignore ?></span>
				<input type="search" name="q" placeholder="<?php esc_attr_e( 'Search work, item, organisation or Tender ID', 'tenderdirect' ); ?>" aria-label="<?php esc_attr_e( 'Search tenders', 'tenderdirect' ); ?>">
				<select name="state" aria-label="<?php esc_attr_e( 'State', 'tenderdirect' ); ?>">
					<option value=""><?php esc_html_e( 'All India', 'tenderdirect' ); ?></option>
					<?php foreach ( td_states() as $st ) : ?><option value="<?php echo esc_attr( $st ); ?>"><?php echo esc_html( $st ); ?></option><?php endforeach; ?>
				</select>
				<button type="submit"><?php esc_html_e( 'Search tenders', 'tenderdirect' ); ?></button>
			</form>
			<div class="hx-popular">
				<span><?php esc_html_e( 'Popular:', 'tenderdirect' ); ?></span>
				<?php foreach ( td_popular_searches() as $p ) : ?>
					<a href="<?php echo esc_url( add_query_arg( 'q', $p, $archive ) ); ?>"><?php echo esc_html( $p ); ?></a>
				<?php endforeach; ?>
			</div>
			<ul class="hx-ticks">
				<li><?php echo td_icon( 'check', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Official sources only', 'tenderdirect' ); ?></li>
				<li><?php echo td_icon( 'check', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Updated every hour', 'tenderdirect' ); ?></li>
				<li><?php echo td_icon( 'check', 16 ); // phpcs:ignore ?> <?php esc_html_e( '15 Indian languages', 'tenderdirect' ); ?></li>
			</ul>
		</div>

		<?php if ( $hero_p ) :
			$hid  = $hero_p->ID;
			$hcd  = td_countdown( td_meta( 'submission_deadline', $hid ), td_meta( 'deadline_time', $hid ) );
			$hv   = td_meta( 'estimated_value', $hid );
			$he   = td_meta( 'emd_value', $hid ); ?>
		<a class="hx-preview" href="<?php echo esc_url( get_permalink( $hid ) ); ?>">
			<span class="hx-prev-tag"><?php esc_html_e( 'Just added', 'tenderdirect' ); ?></span>
			<span class="hx-prev-org"><?php echo esc_html( td_get_org_type( $hid ) ); ?> · <?php echo esc_html( td_meta( 'location_state', $hid ) ); ?></span>
			<strong class="hx-prev-title"><?php echo esc_html( get_the_title( $hid ) ); ?></strong>
			<span class="hx-prev-issuer"><?php echo esc_html( td_meta( 'org_name', $hid ) ); ?></span>
			<span class="hx-prev-grid">
				<span><small><?php esc_html_e( 'Tender value', 'tenderdirect' ); ?></small><b><?php echo '' === $hv ? esc_html__( 'See notice', 'tenderdirect' ) : wp_kses_post( td_format_inr( $hv ) ); ?></b></span>
				<span><small><?php esc_html_e( 'EMD', 'tenderdirect' ); ?></small><b><?php echo '' === $he ? esc_html__( 'See notice', 'tenderdirect' ) : ( '0' === $he ? esc_html__( 'Nil', 'tenderdirect' ) : wp_kses_post( td_format_inr( $he ) ) ); ?></b></span>
				<span class="hot"><small><?php esc_html_e( 'Last date', 'tenderdirect' ); ?></small><b><?php echo esc_html( date_i18n( 'd M Y', strtotime( td_meta( 'submission_deadline', $hid ) ) ) ); ?></b></span>
				<span><small><?php esc_html_e( 'Time left', 'tenderdirect' ); ?></small><b><?php echo esc_html( $hcd['text'] ); ?></b></span>
			</span>
			<span class="hx-prev-cta"><?php esc_html_e( 'Open full details', 'tenderdirect' ); ?> &rarr;</span>
		</a>
		<?php endif; ?>
	</div>

	<div class="td-wrap">
		<div class="hx-stats">
			<div class="hx-stat-big"><b>&#8377;<span data-count="<?php echo esc_attr( td_crore_number( $live['value'] ) ); ?>"><?php echo esc_html( td_crore_number( $live['value'] ) ); ?></span> Cr+</b><span><?php echo esc_html( sprintf( __( 'Worth of tenders live now (stated value of %s tenders)', 'tenderdirect' ), number_format_i18n( $live['with_value'] ) ) ); ?></span></div>
			<div><b><span data-count="<?php echo (int) $open_n; ?>"><?php echo esc_html( number_format_i18n( $open_n ) ); ?></span></b><span><?php esc_html_e( 'Open tenders', 'tenderdirect' ); ?></span></div>
			<div><b><span data-count="<?php echo (int) $live['today']; ?>"><?php echo esc_html( $live['today'] ); ?></span></b><span><?php esc_html_e( 'Added today', 'tenderdirect' ); ?></span></div>
			<div><b><span data-count="<?php echo esc_attr( count( $states ) ); ?>"><?php echo esc_html( count( $states ) ); ?></span></b><span><?php esc_html_e( 'States & UTs covered', 'tenderdirect' ); ?></span></div>
			<div><b>&#8377;0</b><span><?php esc_html_e( 'Viewing fee, forever', 'tenderdirect' ); ?></span></div>
		</div>
		<script>
		(function(){ /* count-up once the stats scroll into view */
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
			var els = document.querySelectorAll('.hx-stats [data-count]');
			var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target);
				var el = e.target, raw = el.getAttribute('data-count').replace(/,/g, ''), end = parseFloat(raw), dec = (raw.split('.')[1] || '').length, t0 = performance.now();
				(function step(t) { var k = Math.min(1, (t - t0) / 1200), v = end * (1 - Math.pow(1 - k, 3));
					el.textContent = v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (k < 1) requestAnimationFrame(step); })(t0);
			}); }, { threshold: .4 });
			els.forEach(function (el) { io.observe(el); });
		})();
		</script>
	</div>
</section>

<?php if ( $latest->have_posts() ) : ?>
<div class="hx-ticker" aria-label="<?php esc_attr_e( 'Latest tenders', 'tenderdirect' ); ?>">
	<span class="hx-ticker-label"><span class="td-live-dot"></span> <?php esc_html_e( 'NEW', 'tenderdirect' ); ?></span>
	<div class="hx-ticker-track"><div class="hx-ticker-move">
		<?php for ( $rep = 0; $rep < 2; $rep++ ) : foreach ( $latest->posts as $p ) : ?>
			<a href="<?php echo esc_url( get_permalink( $p ) ); ?>"<?php echo $rep ? ' aria-hidden="true" tabindex="-1"' : ''; ?>><b><?php echo esc_html( td_meta( 'location_state', $p->ID ) ); ?></b> <?php echo esc_html( get_the_title( $p ) ); ?></a>
		<?php endforeach; endfor; ?>
	</div></div>
</div>
<?php endif; ?>

<div class="td-wrap">

	<?php if ( $latest->have_posts() ) : ?>
	<section class="hx-sec">
		<?php td_hhead( __( 'Fresh from official sources', 'tenderdirect' ), __( 'Latest tenders', 'tenderdirect' ), __( 'Added in the last few hours — open for bidding', 'tenderdirect' ), add_query_arg( 'sort', 'recently_posted', $archive ), __( 'All new tenders', 'tenderdirect' ) ); ?>
		<div class="hx-rail">
			<?php while ( $latest->have_posts() ) : $latest->the_post(); get_template_part( 'template-parts/tender-card' ); endwhile; wp_reset_postdata(); ?>
		</div>
	</section>
	<?php endif; ?>

	<?php
	$soon = td_tender_query( array( 'posts_per_page' => 6, 'meta_key' => '_td_submission_deadline', 'orderby' => 'meta_value', 'order' => 'ASC',
		'meta_query' => array( array( 'key' => '_td_submission_deadline', 'value' => array( $today, td_today_ist( 7 ) ), 'compare' => 'BETWEEN', 'type' => 'DATE' ) ) ) );
	if ( $soon->have_posts() ) : ?>
	<section class="hx-sec hx-soon">
		<?php td_hhead( __( 'Don\'t miss the deadline', 'tenderdirect' ), __( 'Closing this week', 'tenderdirect' ), __( 'Tenders whose last date falls in the next 7 days', 'tenderdirect' ), home_url( '/closing-soon-tenders/' ), __( 'All closing soon', 'tenderdirect' ) ); ?>
		<ol class="hx-soon-list">
			<?php while ( $soon->have_posts() ) : $soon->the_post();
				$sd = td_meta( 'submission_deadline' );
				$sc = td_countdown( $sd, td_meta( 'deadline_time' ) ); ?>
				<li>
					<a href="<?php the_permalink(); ?>">
						<span class="hx-date"><b><?php echo esc_html( date_i18n( 'd', strtotime( $sd ) ) ); ?></b><small><?php echo esc_html( date_i18n( 'M', strtotime( $sd ) ) ); ?></small></span>
						<span class="hx-soon-body"><strong><?php the_title(); ?></strong><small><?php echo esc_html( td_meta( 'org_name' ) ); ?> · <?php echo esc_html( td_meta( 'location_state' ) ); ?></small></span>
						<span class="tc-cd <?php echo esc_attr( $sc['class'] ); ?>"><?php echo esc_html( $sc['text'] ); ?></span>
					</a>
				</li>
			<?php endwhile; wp_reset_postdata(); ?>
		</ol>
	</section>
	<?php endif; ?>

	<section class="hx-sec">
		<?php td_hhead( __( 'Every kind of buyer', 'tenderdirect' ), __( 'Tenders by organisation', 'tenderdirect' ), __( 'From Central ministries to your gram panchayat — and private companies too', 'tenderdirect' ) ); ?>
		<div class="hx-orgs">
			<?php foreach ( td_org_types() as $name => $cfg ) :
				$term = get_term_by( 'slug', $cfg['slug'], 'org_type' );
				$url  = $term ? get_term_link( $term ) : $archive;
				if ( is_wp_error( $url ) ) { $url = $archive; } ?>
				<a class="hx-org" data-org="<?php echo esc_attr( $name ); ?>" href="<?php echo esc_url( $url ); ?>">
					<span class="ico"><?php echo td_icon( $cfg['icon'], 22 ); // phpcs:ignore ?></span>
					<span class="txt"><b><?php echo esc_html( $cfg['label'] ); ?></b><small><?php echo esc_html( $cfg['sub'] ); ?></small></span>
					<span class="cnt"><?php echo esc_html( number_format_i18n( $term ? $term->count : 0 ) ); ?></span>
				</a>
			<?php endforeach; ?>
		</div>
	</section>

	<section class="hx-sec">
		<?php td_hhead( __( 'Free for every bidder', 'tenderdirect' ), __( 'Free tender tools & calculators', 'tenderdirect' ), __( 'Price your bid right — tools others charge for, free on Tender Direct', 'tenderdirect' ), home_url( '/tools/' ), __( 'All tools', 'tenderdirect' ) ); ?>
		<?php echo td_tool_cards( array( 'manpower-rate-calculator', 'emd-calculator', 'supply-bid-calculator', 'road-work-cost-calculator', 'space-licence-fee-calculator', 'l1-margin-check', 'gem-bid-price-check', 'tender-eligibility-checker' ) ); // phpcs:ignore ?>
	</section>

	<section class="hx-sec hx-duo">
		<a class="hx-duo-card hx-duo-alert" href="<?php echo esc_url( home_url( '/tender-alerts/' ) ); ?>">
			<span class="hx-duo-ico"><?php echo td_icon( 'bell', 26 ); // phpcs:ignore ?></span>
			<b><?php esc_html_e( 'Free tender alerts', 'tenderdirect' ); ?></b>
			<p><?php esc_html_e( 'Pick keywords, states and categories. Get new matching tenders by email (daily or hourly) or as a browser notification — with closing-soon reminders.', 'tenderdirect' ); ?></p>
			<span class="hx-duo-go"><?php esc_html_e( 'Set up alerts', 'tenderdirect' ); ?> &rarr;</span>
		</a>
		<a class="hx-duo-card hx-duo-res" href="<?php echo esc_url( get_post_type_archive_link( 'tender_result' ) ); ?>">
			<span class="hx-duo-ico"><?php echo td_icon( 'award', 26 ); // phpcs:ignore ?></span>
			<b><?php esc_html_e( 'Tender results database', 'tenderdirect' ); ?></b>
			<p><?php $rs = function_exists( 'td_res_stats' ) ? td_res_stats() : array( 'count' => 0 ); echo esc_html( sprintf( __( 'Who won and at what price: %s GeM results with the L1 seller, every bidder and their technical status. Search by seller or item.', 'tenderdirect' ), number_format_i18n( $rs['count'] ) ) ); ?></p>
			<span class="hx-duo-go"><?php esc_html_e( 'Search results', 'tenderdirect' ); ?> &rarr;</span>
		</a>
	</section>

	<section class="hx-sec hx-how">
		<?php td_hhead( __( 'Simple & free', 'tenderdirect' ), __( 'How Tender Direct works', 'tenderdirect' ), '' ); ?>
		<div class="hx-steps">
			<div><span class="n">1</span><b><?php esc_html_e( 'We read the official notice', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Every hour we collect new tenders from GeM, department and PSU websites, district portals and newspaper notices across India.', 'tenderdirect' ); ?></p></div>
			<div><span class="n">2</span><b><?php esc_html_e( 'You get one clear page', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Value, EMD, fee, dates, eligibility, documents and how to bid — in plain words, with a Hindi summary and 15-language reading.', 'tenderdirect' ); ?></p></div>
			<div><span class="n">3</span><b><?php esc_html_e( 'Bid on the official portal', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Open the official document and portal with one tap and submit your bid there before the last date.', 'tenderdirect' ); ?></p></div>
		</div>
	</section>

	<section class="hx-sec">
		<?php td_hhead( __( 'All 36 states & UTs', 'tenderdirect' ), __( 'Tenders by state', 'tenderdirect' ), __( 'Open tenders near you', 'tenderdirect' ) ); ?>
		<?php
		$all_states = td_states();
		usort( $all_states, function ( $a, $b ) use ( $states ) {
			$na = isset( $states[ $a ] ) ? $states[ $a ] : 0;
			$nb = isset( $states[ $b ] ) ? $states[ $b ] : 0;
			return $nb === $na ? strcmp( $a, $b ) : $nb - $na;
		} );
		$render_state = function ( $st ) use ( $states ) {
			$n = isset( $states[ $st ] ) ? $states[ $st ] : 0;
			echo '<a class="hx-state' . ( $n ? '' : ' is-empty' ) . '" href="' . esc_url( td_state_url( $st ) ) . '"><span>' . esc_html( $st ) . '</span><b>' . esc_html( $n ) . '</b></a>';
		};
		?>
		<div class="hx-states">
			<?php foreach ( array_slice( $all_states, 0, 12 ) as $st ) { $render_state( $st ); } ?>
		</div>
		<details class="hx-more-states">
			<summary><?php esc_html_e( 'Show all states & union territories', 'tenderdirect' ); ?></summary>
			<div class="hx-states"><?php foreach ( array_slice( $all_states, 12 ) as $st ) { $render_state( $st ); } ?></div>
		</details>
	</section>

	<section class="hx-sec">
		<?php td_hhead( __( 'Works, goods & services', 'tenderdirect' ), __( 'Tenders by category', 'tenderdirect' ), '' ); ?>
		<div class="hx-cats">
			<?php foreach ( td_categories() as $c ) :
				$term = get_term_by( 'name', $c, 'tender_category' );
				$url  = $term ? get_term_link( $term ) : $archive;
				if ( is_wp_error( $url ) ) { $url = $archive; } ?>
				<a href="<?php echo esc_url( $url ); ?>"><?php echo esc_html( $c ); ?><span><?php echo esc_html( $term ? $term->count : 0 ); ?></span></a>
			<?php endforeach; ?>
		</div>
	</section>

	<?php
	$big = td_tender_query( array( 'posts_per_page' => 3, 'meta_key' => '_td_estimated_value', 'orderby' => 'meta_value_num', 'order' => 'DESC',
		'meta_query' => array( array( 'key' => '_td_estimated_value', 'value' => 10000000, 'compare' => '>=', 'type' => 'NUMERIC' ), $open_mq[0] ) ) );
	if ( $big->have_posts() ) : ?>
	<section class="hx-sec">
		<?php td_hhead( __( 'High value', 'tenderdirect' ), __( 'Big tenders', 'tenderdirect' ), __( 'Open tenders worth ₹1 crore and more', 'tenderdirect' ), add_query_arg( array( 'minval' => 10000000, 'sort' => 'value_desc' ), $archive ), __( 'All big tenders', 'tenderdirect' ) ); ?>
		<div class="hx-rail hx-rail-3">
			<?php while ( $big->have_posts() ) : $big->the_post(); get_template_part( 'template-parts/tender-card' ); endwhile; wp_reset_postdata(); ?>
		</div>
	</section>
	<?php endif; ?>

	<section class="hx-sec hx-why">
		<div class="hx-why-card">
			<span class="hx-kicker"><?php esc_html_e( 'Why bidders trust us', 'tenderdirect' ); ?></span>
			<h2><?php esc_html_e( 'Accurate. Official. Free.', 'tenderdirect' ); ?></h2>
			<div class="hx-why-grid">
				<div><?php echo td_icon( 'shield', 22 ); // phpcs:ignore ?><b><?php esc_html_e( 'Official sources only', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Every figure comes from the issuer\'s own notice. If it isn\'t stated, we say so — we never guess.', 'tenderdirect' ); ?></p></div>
				<div><?php echo td_icon( 'clock', 22 ); // phpcs:ignore ?><b><?php esc_html_e( 'Always up to date', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Corrigenda and date extensions are updated on the same page, with the change shown at the top.', 'tenderdirect' ); ?></p></div>
				<div><?php echo td_icon( 'file', 22 ); // phpcs:ignore ?><b><?php esc_html_e( 'One-tap official links', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'Download the official tender document and open the bidding portal directly from every page.', 'tenderdirect' ); ?></p></div>
				<div><?php echo td_icon( 'users', 22 ); // phpcs:ignore ?><b><?php esc_html_e( 'Made for every bidder', 'tenderdirect' ); ?></b><p><?php esc_html_e( 'From small contractors and MSMEs to large companies — local panchayat works to crore-value PSU projects.', 'tenderdirect' ); ?></p></div>
			</div>
		</div>
	</section>

	<section class="hx-sec hx-faq">
		<?php td_hhead( __( 'Questions', 'tenderdirect' ), __( 'Frequently asked questions', 'tenderdirect' ), '' ); ?>
		<div class="hx-faq-list">
			<?php foreach ( td_home_faq() as $i => $f ) : ?>
				<details<?php echo 0 === $i ? ' open' : ''; ?>><summary><?php echo esc_html( $f[0] ); ?></summary><p><?php echo esc_html( $f[1] ); ?></p></details>
			<?php endforeach; ?>
		</div>
	</section>

	<section class="hx-cta">
		<div>
			<h2><?php echo esc_html( sprintf( __( '%s open tenders are waiting.', 'tenderdirect' ), number_format_i18n( $open_n ) ) ); ?></h2>
			<p><?php esc_html_e( 'Filter by state, organisation, category, value and area — and never miss a last date again.', 'tenderdirect' ); ?></p>
		</div>
		<div class="hx-cta-btns">
			<a class="hx-btn hx-btn-main" href="<?php echo esc_url( $archive ); ?>"><?php esc_html_e( 'Browse all tenders', 'tenderdirect' ); ?></a>
			<a class="hx-btn hx-btn-ghost" href="<?php echo esc_url( home_url( '/closing-soon-tenders/' ) ); ?>"><?php esc_html_e( 'Closing soon', 'tenderdirect' ); ?></a>
		</div>
	</section>
</div>

<?php
get_footer();
