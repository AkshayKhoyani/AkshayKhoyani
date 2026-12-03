<?php
/**
 * Single tender page (premium): dark hero with key facts, live countdown action card, content in cards,
 * related tenders, and a sticky mobile action bar. The engine-rendered body supplies the details;
 * its own quick-summary box is hidden here because the hero shows the same facts.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }
get_header();

while ( have_posts() ) :
	the_post();

	$id       = get_the_ID();
	$org      = td_get_org_type( $id );
	$cat      = td_get_category( $id );
	$status   = td_lifecycle_status( $id );
	$deadline = td_meta( 'submission_deadline', $id );
	$dtime    = td_meta( 'deadline_time', $id );
	$dl_ts    = td_deadline_ts( $deadline, $dtime );
	$cd       = td_countdown( $deadline, $dtime );
	$email    = td_meta( 'contact_email', $id );
	$phone    = td_meta( 'contact_phone', $id );
	$state    = td_meta( 'location_state', $id );
	$city     = td_meta( 'location_city', $id );
	$portal   = td_meta( 'portal_url', $id );
	$doc      = td_meta( 'tender_doc_url', $id );
	$tid      = td_meta( 'tender_id', $id ) ?: td_meta( 'reference_no', $id );
	$archive  = get_post_type_archive_link( 'tender' );
	$na       = __( 'See notice', 'tenderdirect' );
	$money    = function ( $k ) use ( $id, $na ) {
		$v = td_meta( $k, $id );
		return '' === $v ? esc_html( $na ) : ( '0' === $v ? esc_html__( 'Nil', 'tenderdirect' ) : wp_kses_post( td_format_inr( $v ) ) );
	};
	$fmt_date = function ( $d, $t = '' ) {
		return $d ? date_i18n( 'd M Y', strtotime( $d ) ) . ( $t ? ', ' . date_i18n( 'g:i A', strtotime( '2000-01-01 ' . $t ) ) : '' ) : '—';
	};
	$ocfg  = td_org_types();
	$icon  = isset( $ocfg[ $org ] ) ? $ocfg[ $org ]['icon'] : 'landmark';
	$url   = get_permalink();
	$wa    = 'https://wa.me/?text=' . rawurlencode( get_the_title() . "\n" . $url );
	$langs = td_languages();
	$sl    = td_state_language( $state );
	$pct   = td_deadline_progress( td_meta( 'publish_date', $id ) ?: get_the_date( 'Y-m-d' ), $deadline, $dtime, time() );
	?>
	<article class="tp" data-org="<?php echo esc_attr( $org ); ?>">

		<header class="tp-hero">
			<div class="td-wrap">
				<nav class="tp-crumbs" aria-label="<?php esc_attr_e( 'Breadcrumb', 'tenderdirect' ); ?>">
					<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Home', 'tenderdirect' ); ?></a> <span>/</span>
					<a href="<?php echo esc_url( $archive ?: '#' ); ?>"><?php esc_html_e( 'Tenders', 'tenderdirect' ); ?></a>
					<?php if ( $state ) : ?><span>/</span> <a href="<?php echo esc_url( td_state_url( $state ) ); ?>"><?php echo esc_html( $state ); ?></a><?php endif; ?>
				</nav>

				<div class="tp-badges">
					<span class="tp-b tp-b-org"><?php echo td_icon( $icon, 14 ); // phpcs:ignore ?> <?php echo esc_html( $org ); ?></span>
					<?php if ( $cat ) : ?><span class="tp-b"><?php echo esc_html( $cat ); ?></span><?php endif; ?>
					<?php if ( td_meta( 'tender_type', $id ) ) : ?><span class="tp-b"><?php echo esc_html( td_meta( 'tender_type', $id ) ); ?></span><?php endif; ?>
					<?php if ( td_meta( 'area', $id ) ) : ?><span class="tp-b"><?php echo esc_html( td_meta( 'area', $id ) ); ?></span><?php endif; ?>
					<span class="tp-b tp-st tp-st-<?php echo esc_attr( sanitize_title( $status ) ); ?>"><?php echo esc_html( $status ); ?></span>
				</div>

				<h1><?php the_title(); ?></h1>
				<p class="tp-issuer"><?php echo td_icon( 'building', 16 ); // phpcs:ignore ?> <?php echo esc_html( td_meta( 'org_name', $id ) ); ?>
					<?php if ( $city || $state ) : ?><span class="tp-dot">·</span> <?php echo td_icon( 'map', 16 ); // phpcs:ignore ?> <?php echo esc_html( trim( $city . ( $city && $state ? ', ' : '' ) . $state ) ); ?><?php endif; ?>
				</p>

				<?php if ( td_meta( 'updated_note', $id ) ) : ?>
					<p class="tp-update">🔔 <?php echo esc_html( td_meta( 'updated_note', $id ) ); ?></p>
				<?php endif; ?>

				<div class="tp-facts">
					<div><small><?php esc_html_e( 'Tender value', 'tenderdirect' ); ?></small><b><?php echo $money( 'estimated_value' ); // phpcs:ignore ?></b></div>
					<div><small><?php esc_html_e( 'EMD', 'tenderdirect' ); ?></small><b><?php echo $money( 'emd_value' ); // phpcs:ignore ?></b></div>
					<div><small><?php esc_html_e( 'Document fee', 'tenderdirect' ); ?></small><b><?php echo $money( 'document_fee' ); // phpcs:ignore ?></b></div>
					<div class="hot"><small><?php esc_html_e( 'Last date', 'tenderdirect' ); ?></small><b><?php echo esc_html( $fmt_date( $deadline, $dtime ) ); ?></b></div>
					<div><small><?php esc_html_e( 'Bid opening', 'tenderdirect' ); ?></small><b><?php echo esc_html( td_meta( 'bid_opening_date', $id ) ? $fmt_date( td_meta( 'bid_opening_date', $id ) ) : $na ); ?></b></div>
					<div class="tp-idbox"><small><?php esc_html_e( 'Tender ID', 'tenderdirect' ); ?></small>
						<b class="notranslate" translate="no"><?php echo esc_html( $tid ?: '—' ); ?></b>
						<?php if ( $tid ) : ?><button type="button" class="tp-copy" data-copy="<?php echo esc_attr( $tid ); ?>" aria-label="<?php esc_attr_e( 'Copy Tender ID', 'tenderdirect' ); ?>"><?php esc_html_e( 'Copy', 'tenderdirect' ); ?></button><?php endif; ?>
					</div>
				</div>

				<div class="tp-readin no-print">
					<span><?php esc_html_e( 'Read in:', 'tenderdirect' ); ?></span>
					<?php foreach ( array_unique( array_filter( array( $sl, 'hi', 'en' ) ) ) as $code ) :
						if ( ! isset( $langs[ $code ] ) ) { continue; } ?>
						<button type="button" class="tp-lang<?php echo $code === $sl && 'hi' !== $code ? ' is-state' : ''; ?>" data-td-lang="<?php echo esc_attr( $code ); ?>"><?php echo esc_html( $langs[ $code ]['native'] ); ?></button>
					<?php endforeach; ?>
					<span class="tp-readmore">🌐 <?php esc_html_e( '+12 more at the top', 'tenderdirect' ); ?></span>
				</div>
			</div>
		</header>

		<div class="td-wrap tp-layout">
			<div class="tp-main">
				<?php
				$award  = td_meta( 'award_info', $id );
				$res_id = (int) td_meta( 'result_id', $id );
				if ( ! $res_id && function_exists( 'td_res_for_bid_number' ) ) {
					$res_id = td_res_for_bid_number( td_meta( 'tender_id', $id ) );
				}
				if ( $award || $res_id ) : ?>
				<div class="tp-award">
					<span class="tp-award-ico"><?php echo td_icon( 'award', 22 ); // phpcs:ignore ?></span>
					<div><b><?php esc_html_e( 'Tender result', 'tenderdirect' ); ?></b>
						<p><?php echo esc_html( $award ?: __( 'The result of this tender is available.', 'tenderdirect' ) ); ?></p></div>
					<?php if ( $res_id ) : ?><a class="tp-btn tp-btn-main" href="<?php echo esc_url( get_permalink( $res_id ) ); ?>"><?php esc_html_e( 'See all bidders & prices', 'tenderdirect' ); ?></a><?php endif; ?>
				</div>
				<?php endif; ?>
				<div class="tp-content td-content">
					<?php the_content(); ?>
				</div>
			</div>

			<aside class="tp-side no-print">
				<div class="tp-card tp-action">
					<div class="tp-count" data-deadline="<?php echo (int) $dl_ts; ?>">
						<small><?php echo 'Closed' === $cd['text'] ? esc_html__( 'Bidding is closed', 'tenderdirect' ) : esc_html__( 'Time left to bid', 'tenderdirect' ); ?></small>
						<div class="tp-count-n <?php echo esc_attr( $cd['class'] ); ?>"><span data-cd-out><?php echo esc_html( $cd['text'] ); ?></span></div>
						<div class="tc-bar <?php echo esc_attr( $cd['class'] ); ?>"><i style="width:<?php echo (int) $pct; ?>%"></i></div>
						<div class="tp-count-date"><?php echo td_icon( 'clock', 14 ); // phpcs:ignore ?> <?php echo esc_html( $fmt_date( $deadline, $dtime ) ); ?> IST</div>
					</div>
					<?php if ( $doc ) : ?>
						<a class="tp-btn tp-btn-main" href="<?php echo esc_url( $doc ); ?>" target="_blank" rel="noopener nofollow"><?php echo td_icon( 'download', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Official tender document', 'tenderdirect' ); ?></a>
					<?php endif; ?>
					<?php if ( $portal ) : ?>
						<a class="tp-btn tp-btn-alt" href="<?php echo esc_url( $portal ); ?>" target="_blank" rel="noopener nofollow"><?php echo td_icon( 'file', 16 ); // phpcs:ignore ?> <?php esc_html_e( 'Official portal / page', 'tenderdirect' ); ?></a>
					<?php endif; ?>
					<div class="tp-share">
						<a class="tp-s tp-s-wa" href="<?php echo esc_url( $wa ); ?>" target="_blank" rel="noopener"><?php esc_html_e( 'WhatsApp', 'tenderdirect' ); ?></a>
						<button type="button" class="tp-s tp-copy" data-copy="<?php echo esc_attr( $url ); ?>"><?php esc_html_e( 'Copy link', 'tenderdirect' ); ?></button>
						<button type="button" class="tp-s" onclick="window.print()"><?php esc_html_e( 'Print', 'tenderdirect' ); ?></button>
					</div>
					<p class="tp-note"><?php echo td_icon( 'shield', 14 ); // phpcs:ignore ?> <?php esc_html_e( 'Bid only on the official portal. Tender Direct never charges any fee.', 'tenderdirect' ); ?></p>
				</div>

				<?php if ( $email || $phone ) : ?>
				<div class="tp-card">
					<h3><?php esc_html_e( 'Contact for queries', 'tenderdirect' ); ?></h3>
					<?php if ( $email ) : ?><a class="tp-contact" href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo td_icon( 'mail', 16 ); // phpcs:ignore ?> <?php echo esc_html( $email ); ?></a><?php endif; ?>
					<?php if ( $phone ) : ?><a class="tp-contact" href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $phone ) ); ?>"><?php echo td_icon( 'phone', 16 ); // phpcs:ignore ?> <?php echo esc_html( $phone ); ?></a><?php endif; ?>
				</div>
				<?php endif; ?>

				<div class="tp-card tp-tools">
					<h3><?php esc_html_e( 'Free tools for this tender', 'tenderdirect' ); ?></h3>
					<?php $tl = td_tools(); foreach ( td_tools_for( get_the_title(), $cat ) as $ts ) : ?>
						<a class="tp-tool" href="<?php echo esc_url( td_tool_url( $ts ) ); ?>"><span class="tt-ico"><?php echo td_icon( $tl[ $ts ][2], 18 ); // phpcs:ignore ?></span><span><b><?php echo esc_html( $tl[ $ts ][0] ); ?></b></span></a>
					<?php endforeach; ?>
					<a class="tp-tools-all" href="<?php echo esc_url( home_url( '/tools/' ) ); ?>"><?php esc_html_e( 'All free tools', 'tenderdirect' ); ?> &rarr;</a>
				</div>

				<div class="tp-card tp-meta">
					<h3><?php esc_html_e( 'At a glance', 'tenderdirect' ); ?></h3>
					<dl>
						<dt><?php esc_html_e( 'Organisation', 'tenderdirect' ); ?></dt><dd><?php echo esc_html( td_meta( 'org_name', $id ) ); ?></dd>
						<?php if ( td_meta( 'portal_name', $id ) ) : ?><dt><?php esc_html_e( 'Portal', 'tenderdirect' ); ?></dt><dd><?php echo esc_html( td_meta( 'portal_name', $id ) ); ?></dd><?php endif; ?>
						<?php if ( td_meta( 'reference_no', $id ) ) : ?><dt><?php esc_html_e( 'Reference / NIT', 'tenderdirect' ); ?></dt><dd class="notranslate" translate="no"><?php echo esc_html( td_meta( 'reference_no', $id ) ); ?></dd><?php endif; ?>
						<?php if ( td_meta( 'prebid_date', $id ) ) : ?><dt><?php esc_html_e( 'Pre-bid meeting', 'tenderdirect' ); ?></dt><dd><?php echo esc_html( $fmt_date( td_meta( 'prebid_date', $id ) ) ); ?></dd><?php endif; ?>
						<dt><?php esc_html_e( 'Updated', 'tenderdirect' ); ?></dt><dd><?php echo esc_html( get_the_modified_date( 'j M Y' ) ); ?></dd>
					</dl>
				</div>
			</aside>
		</div>

		<?php
		$related_ids = array();
		$rel_sets    = array();
		if ( $state ) {
			$rel_sets[] = array( 'meta_query' => array( array( 'key' => '_td_location_state', 'value' => $state ) ) );
		}
		if ( $cat ) {
			$rel_sets[] = array( 'tax_query' => array( array( 'taxonomy' => 'tender_category', 'field' => 'name', 'terms' => $cat ) ) );
		}
		$rel_sets[] = array();
		foreach ( $rel_sets as $extra ) {
			if ( count( $related_ids ) >= 6 ) { break; }
			$open = array( 'key' => '_td_submission_deadline', 'value' => td_today_ist(), 'compare' => '>=', 'type' => 'DATE' );
			$args = array_merge( array( 'posts_per_page' => 6, 'fields' => 'ids', 'post__not_in' => array_merge( array( $id ), $related_ids ), 'orderby' => 'date', 'order' => 'DESC' ), $extra );
			$args['meta_query'] = array_merge( isset( $extra['meta_query'] ) ? $extra['meta_query'] : array(), array( $open ) );
			$related_ids = array_merge( $related_ids, td_tender_query( $args )->posts );
		}
		$related_ids = array_slice( array_unique( $related_ids ), 0, 6 );
		if ( $related_ids ) :
			$rq = td_tender_query( array( 'post__in' => $related_ids, 'orderby' => 'post__in', 'posts_per_page' => 6 ) ); ?>
			<section class="td-wrap hx-sec no-print">
				<div class="hx-head"><div><span class="hx-kicker"><?php esc_html_e( 'Keep exploring', 'tenderdirect' ); ?></span><h2><?php esc_html_e( 'Related tenders', 'tenderdirect' ); ?></h2><p><?php echo esc_html( $state ? sprintf( __( 'More open tenders in %s and similar work', 'tenderdirect' ), $state ) : __( 'More open tenders', 'tenderdirect' ) ); ?></p></div></div>
				<div class="hx-rail">
					<?php while ( $rq->have_posts() ) : $rq->the_post(); get_template_part( 'template-parts/tender-card' ); endwhile; wp_reset_postdata(); ?>
				</div>
			</section>
		<?php endif; ?>

		<div class="tp-mbar no-print">
			<div><small><?php esc_html_e( 'Last date', 'tenderdirect' ); ?></small><b data-cd-mirror><?php echo esc_html( $cd['text'] ?: $fmt_date( $deadline ) ); ?></b></div>
			<?php if ( $doc || $portal ) : ?>
				<a class="tp-btn tp-btn-main" href="<?php echo esc_url( $doc ?: $portal ); ?>" target="_blank" rel="noopener nofollow"><?php echo $doc ? esc_html__( 'Official document', 'tenderdirect' ) : esc_html__( 'Official portal', 'tenderdirect' ); ?></a>
			<?php endif; ?>
			<a class="tp-btn tp-btn-wa" href="<?php echo esc_url( $wa ); ?>" target="_blank" rel="noopener" aria-label="WhatsApp">WA</a>
		</div>
	</article>

	<script>
	(function(){
		/* Live countdown from the deadline timestamp, so even a cached page shows the right time left. */
		var box=document.querySelector('.tp-count'); if(!box) return;
		var end=parseInt(box.getAttribute('data-deadline'),10)*1000; if(!end) return;
		var out=box.querySelector('[data-cd-out]'), mirror=document.querySelector('[data-cd-mirror]'), n=box.querySelector('.tp-count-n');
		function tick(){
			var d=end-Date.now(), t;
			if(d<=0){ t='Closed'; n.className='tp-count-n closed'; }
			else { var dd=Math.floor(d/864e5), hh=Math.floor(d%864e5/36e5), mm=Math.floor(d%36e5/6e4);
				t=dd>0?dd+'d '+hh+'h '+mm+'m':hh+'h '+mm+'m'; n.className='tp-count-n '+(dd<1?'urgent':dd<=3?'urgent':dd<=7?'soon':''); }
			out.textContent=t; if(mirror) mirror.textContent=t;
		}
		tick(); setInterval(tick,30000);
		document.querySelectorAll('.tp-copy').forEach(function(b){ b.addEventListener('click',function(){
			var v=b.getAttribute('data-copy'), old=b.textContent;
			(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){ b.textContent='Copied ✓'; setTimeout(function(){ b.textContent=old; },1600); },function(){ window.prompt('Copy:',v); });
		}); });
	})();
	</script>
	<?php
endwhile;

get_footer();
