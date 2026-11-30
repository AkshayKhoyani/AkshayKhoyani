<?php
/**
 * Single tender page. The main body (quick summary, details, dates, FAQ, Hindi summary) is the
 * engine-rendered content; the theme adds the header, deadline sidebar and related tenders.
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
	$cd       = td_countdown( $deadline, $dtime );
	$email    = td_meta( 'contact_email', $id );
	$phone    = td_meta( 'contact_phone', $id );
	$state    = td_meta( 'location_state', $id );
	$portal   = td_meta( 'portal_url', $id );
	$doc      = td_meta( 'tender_doc_url', $id );
	$tid      = td_meta( 'tender_id', $id );
	$archive  = get_post_type_archive_link( 'tender' );
	?>
	<div class="td-single td-wrap" data-org="<?php echo esc_attr( $org ); ?>">

		<nav class="td-breadcrumb">
			<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Home', 'tenderdirect' ); ?></a>
			&rsaquo; <a href="<?php echo esc_url( $archive ?: '#' ); ?>"><?php esc_html_e( 'Tenders', 'tenderdirect' ); ?></a>
			<?php if ( $state ) : ?>&rsaquo; <a href="<?php echo esc_url( td_state_url( $state ) ); ?>"><?php echo esc_html( $state ); ?></a><?php endif; ?>
		</nav>

		<div class="td-single-head">
			<div class="td-card-top">
				<?php if ( $org ) : ?><span class="td-badge td-badge-org"><?php echo esc_html( $org ); ?></span><?php endif; ?>
				<?php if ( $cat ) : ?><span class="td-badge td-badge-cat"><?php echo esc_html( $cat ); ?></span><?php endif; ?>
				<span class="td-status td-status-<?php echo esc_attr( str_replace( ' ', '-', $status ) ); ?>"><?php echo esc_html( $status ); ?></span>
			</div>
			<h1><?php the_title(); ?></h1>
			<div class="td-single-org">
				<strong><?php echo esc_html( td_meta( 'org_name', $id ) ); ?></strong>
				<?php if ( $tid ) : ?><span>&bull; <?php esc_html_e( 'Tender ID:', 'tenderdirect' ); ?> <span class="td-mono notranslate" translate="no"><?php echo esc_html( $tid ); ?></span></span><?php endif; ?>
				<span>&bull; <?php echo esc_html( sprintf( __( 'Updated %s', 'tenderdirect' ), get_the_modified_date( 'j M Y' ) ) ); ?></span>
			</div>
			<div class="td-readin no-print">
				<?php
				$langs = td_languages();
				$sl    = td_state_language( $state );
				$opts  = array_unique( array_filter( array( $sl, 'hi', 'en' ) ) );
				foreach ( $opts as $code ) :
					if ( ! isset( $langs[ $code ] ) ) { continue; } ?>
					<button type="button" class="td-readbtn<?php echo $code === $sl && 'hi' !== $code ? ' is-state' : ''; ?>" data-td-lang="<?php echo esc_attr( $code ); ?>"><?php echo esc_html( $langs[ $code ]['read'] ); ?></button>
				<?php endforeach; ?>
				<span class="td-readmore"><?php esc_html_e( 'More languages: use 🌐 at the top', 'tenderdirect' ); ?></span>
			</div>
		</div>

		<div class="td-layout">
			<div class="td-main">
				<div class="td-panel td-content">
					<?php the_content(); ?>
				</div>
			</div>

			<aside class="td-side">
				<div class="td-side-card td-sticky no-print">
					<?php if ( $cd['text'] ) : ?>
					<div class="td-deadline-box">
						<div class="big <?php echo esc_attr( $cd['class'] ); ?>"><?php echo esc_html( $cd['text'] ); ?></div>
						<div class="lbl"><?php echo 'Closed' === $cd['text'] ? esc_html__( 'bid submission is over', 'tenderdirect' ) : esc_html__( 'to the last date', 'tenderdirect' ); ?></div>
					</div>
					<?php endif; ?>
					<?php if ( $deadline ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'clock', 16 ); // phpcs:ignore ?> <span><?php echo esc_html( date_i18n( 'd M Y', strtotime( $deadline ) ) . ( $dtime ? ', ' . date_i18n( 'g:i A', strtotime( '2000-01-01 ' . $dtime ) ) : '' ) ); ?></span></div>
					<?php endif; ?>
					<?php if ( $doc ) : ?>
						<a class="td-btn td-btn-primary td-btn-block" href="<?php echo esc_url( $doc ); ?>" target="_blank" rel="noopener nofollow"><?php echo td_icon( 'download', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Official Tender Document', 'tenderdirect' ); ?></a>
					<?php endif; ?>
					<?php if ( $portal ) : ?>
						<a class="td-btn td-btn-ghost td-btn-block" href="<?php echo esc_url( $portal ); ?>" target="_blank" rel="noopener nofollow"><?php echo td_icon( 'file', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Official Portal', 'tenderdirect' ); ?></a>
					<?php endif; ?>
					<?php if ( $email ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'mail', 16 ); // phpcs:ignore ?> <a href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo esc_html( $email ); ?></a></div>
					<?php endif; ?>
					<?php if ( $phone ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'phone', 16 ); // phpcs:ignore ?> <a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $phone ) ); ?>"><?php echo esc_html( $phone ); ?></a></div>
					<?php endif; ?>
					<button class="td-btn td-btn-ghost td-btn-block" type="button" onclick="window.print()"><?php echo td_icon( 'print', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Print / Save PDF', 'tenderdirect' ); ?></button>
					<p class="td-side-note"><?php esc_html_e( 'Bids are accepted only on the official portal. Tender Direct never charges any fee.', 'tenderdirect' ); ?></p>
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
			$rq = td_tender_query( array( 'post__in' => $related_ids, 'orderby' => 'post__in', 'posts_per_page' => 6 ) );
			?>
			<section class="td-hsec no-print">
				<div class="td-hsec-head"><div><h2><?php esc_html_e( 'Related tenders', 'tenderdirect' ); ?></h2><p><?php echo esc_html( $state ? sprintf( __( 'More open tenders in %s and similar work', 'tenderdirect' ), $state ) : __( 'More open tenders', 'tenderdirect' ) ); ?></p></div></div>
				<div class="td-grid">
					<?php while ( $rq->have_posts() ) : $rq->the_post(); get_template_part( 'template-parts/tender-card' ); endwhile; wp_reset_postdata(); ?>
				</div>
			</section>
		<?php endif; ?>

	</div>
	<?php
endwhile;

get_footer();
