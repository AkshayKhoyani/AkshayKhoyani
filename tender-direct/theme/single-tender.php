<?php
/**
 * Single tender detail page.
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
	$verified = td_meta( 'is_verified', $id );
	$featured = td_meta( 'is_featured', $id );
	$status   = td_lifecycle_status( $id );
	$deadline = td_meta( 'submission_deadline', $id );
	$cd       = td_countdown( $deadline );
	$elig     = td_lines_to_array( td_meta( 'eligibility', $id ) );
	$docs     = td_lines_to_array( td_meta( 'documents_required', $id ) );
	$email    = td_meta( 'contact_email', $id );
	$phone    = td_meta( 'contact_phone', $id );
	$city     = td_meta( 'location_city', $id );
	$state    = td_meta( 'location_state', $id );

	$archive = get_post_type_archive_link( 'tender' );
	?>
	<div class="td-single td-wrap" data-org="<?php echo esc_attr( $org ); ?>">

		<nav class="td-breadcrumb">
			<a href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php esc_html_e( 'Home', 'tenderdirect' ); ?></a>
			&rsaquo; <a href="<?php echo esc_url( $archive ?: '#' ); ?>"><?php esc_html_e( 'Tenders', 'tenderdirect' ); ?></a>
			<?php if ( $org ) : ?>&rsaquo; <span><?php echo esc_html( $org ); ?></span><?php endif; ?>
		</nav>

		<div class="td-single-head">
			<div class="td-card-top">
				<?php if ( $org ) : ?><span class="td-badge td-badge-org"><?php echo esc_html( $org ); ?></span><?php endif; ?>
				<?php if ( $cat ) : ?><span class="td-badge td-badge-cat"><?php echo esc_html( $cat ); ?></span><?php endif; ?>
				<?php if ( $status ) : ?><span class="td-status td-status-<?php echo esc_attr( str_replace( ' ', '-', $status ) ); ?>"><?php echo esc_html( $status ); ?></span><?php endif; ?>
				<?php if ( $featured ) : ?><span class="td-badge td-badge-featured"><?php esc_html_e( 'Featured', 'tenderdirect' ); ?></span><?php endif; ?>
			</div>
			<h1><?php the_title(); ?></h1>
			<div class="td-single-org">
				<strong><?php echo esc_html( td_meta( 'org_name', $id ) ); ?></strong>
				<?php if ( $verified ) : ?><span class="td-verified"><?php echo td_icon( 'shield', 14 ); // phpcs:ignore ?> <?php esc_html_e( 'Verified', 'tenderdirect' ); ?></span><?php endif; ?>
				<?php if ( td_meta( 'reference_no', $id ) ) : ?><span>&bull; <?php esc_html_e( 'Ref:', 'tenderdirect' ); ?> <?php echo esc_html( td_meta( 'reference_no', $id ) ); ?></span><?php endif; ?>
			</div>
		</div>

		<div class="td-layout">
			<div class="td-main">

				<div class="td-panel">
					<h2><?php echo td_icon( 'grid', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'Tender Specifications', 'tenderdirect' ); ?></h2>
					<div class="td-spec">
						<div class="cell"><span class="k"><?php esc_html_e( 'Estimated Value', 'tenderdirect' ); ?></span><span class="v"><?php echo wp_kses_post( td_format_inr( td_meta( 'estimated_value', $id ) ) ); ?></span></div>
						<div class="cell"><span class="k"><?php esc_html_e( 'EMD', 'tenderdirect' ); ?></span><span class="v"><?php echo wp_kses_post( td_format_inr( td_meta( 'emd_value', $id ) ) ); ?></span></div>
						<div class="cell"><span class="k"><?php esc_html_e( 'Document Fee', 'tenderdirect' ); ?></span><span class="v"><?php $df = td_meta( 'document_fee', $id ); echo ( '' === $df || 0 == $df ) ? esc_html__( 'Free', 'tenderdirect' ) : wp_kses_post( td_format_inr( $df ) ); ?></span></div>
						<div class="cell"><span class="k"><?php esc_html_e( 'Location', 'tenderdirect' ); ?></span><span class="v"><?php echo esc_html( trim( $city . ( $city && $state ? ', ' : '' ) . $state ) ?: '—' ); ?></span></div>
						<div class="cell"><span class="k"><?php esc_html_e( 'Published', 'tenderdirect' ); ?></span><span class="v"><?php $pd = td_meta( 'publish_date', $id ); echo esc_html( $pd ? date_i18n( 'd M Y', strtotime( $pd ) ) : '—' ); ?></span></div>
						<div class="cell"><span class="k"><?php esc_html_e( 'Pre-Bid Meeting', 'tenderdirect' ); ?></span><span class="v"><?php $pb = td_meta( 'prebid_date', $id ); echo esc_html( $pb ? date_i18n( 'd M Y', strtotime( $pb ) ) : '—' ); ?></span></div>
					</div>
				</div>

				<div class="td-panel td-content">
					<h2><?php echo td_icon( 'file', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'Scope & Description', 'tenderdirect' ); ?></h2>
					<?php the_content(); ?>
				</div>

				<?php if ( $elig ) : ?>
				<div class="td-panel">
					<h2><?php echo td_icon( 'check', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'Eligibility Criteria', 'tenderdirect' ); ?></h2>
					<ul class="td-list">
						<?php foreach ( $elig as $e ) : ?>
							<li><?php echo td_icon( 'check', 16 ); // phpcs:ignore ?> <span><?php echo esc_html( $e ); ?></span></li>
						<?php endforeach; ?>
					</ul>
				</div>
				<?php endif; ?>

				<?php if ( $docs ) : ?>
				<div class="td-panel">
					<h2><?php echo td_icon( 'file', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'Documents Required', 'tenderdirect' ); ?></h2>
					<ul class="td-list td-doclist">
						<?php foreach ( $docs as $d ) : ?>
							<li><?php echo td_icon( 'file', 16 ); // phpcs:ignore ?> <span><?php echo esc_html( $d ); ?></span></li>
						<?php endforeach; ?>
					</ul>
				</div>
				<?php endif; ?>

				<div class="td-panel td-ai-panel no-print"
					data-title="<?php echo esc_attr( get_the_title() ); ?>"
					data-org="<?php echo esc_attr( td_meta( 'org_name', $id ) ); ?>"
					data-orgtype="<?php echo esc_attr( $org ); ?>"
					data-category="<?php echo esc_attr( $cat ); ?>"
					data-value="<?php echo esc_attr( wp_strip_all_tags( td_format_inr( td_meta( 'estimated_value', $id ) ) ) ); ?>"
					data-description="<?php echo esc_attr( wp_strip_all_tags( get_the_content() ) ); ?>"
					data-eligibility="<?php echo esc_attr( implode( '; ', $elig ) ); ?>">
					<h2><?php echo td_icon( 'spark', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'AI Tender Analysis', 'tenderdirect' ); ?></h2>
					<p style="color:var(--td-muted);margin:0 0 12px"><?php esc_html_e( 'Get an instant expert breakdown: scope summary, key requirements, compliance risks and a winning tip.', 'tenderdirect' ); ?></p>
					<button class="td-btn td-btn-primary td-ai-btn" type="button"><?php echo td_icon( 'spark', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Analyse this tender', 'tenderdirect' ); ?></button>
					<div class="td-ai-out"></div>
				</div>

			</div>

			<aside class="td-side">
				<div class="td-side-card no-print">
					<?php if ( $cd['text'] ) : ?>
					<div class="td-deadline-box">
						<div class="big <?php echo esc_attr( $cd['class'] ); ?>"><?php echo esc_html( $cd['text'] ); ?></div>
						<div class="lbl"><?php esc_html_e( 'to submission deadline', 'tenderdirect' ); ?></div>
					</div>
					<?php endif; ?>

					<?php if ( $deadline ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'clock', 16 ); // phpcs:ignore ?> <span><?php echo esc_html( date_i18n( 'd M Y', strtotime( $deadline ) ) ); ?></span></div>
					<?php endif; ?>
					<?php if ( $email ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'mail', 16 ); // phpcs:ignore ?> <a href="mailto:<?php echo esc_attr( $email ); ?>"><?php echo esc_html( $email ); ?></a></div>
					<?php endif; ?>
					<?php if ( $phone ) : ?>
						<div class="td-contact-row"><?php echo td_icon( 'phone', 16 ); // phpcs:ignore ?> <a href="tel:<?php echo esc_attr( preg_replace( '/[^0-9+]/', '', $phone ) ); ?>"><?php echo esc_html( $phone ); ?></a></div>
					<?php endif; ?>

					<button class="td-btn td-btn-ghost td-btn-block" type="button" onclick="window.print()" style="margin-top:14px"><?php echo td_icon( 'print', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Print / Save PDF', 'tenderdirect' ); ?></button>
				</div>

				<div class="td-side-card no-print">
					<h4 style="margin:0 0 10px;font-size:.8rem;text-transform:uppercase;letter-spacing:.05em;color:var(--td-muted)"><?php esc_html_e( 'Activity', 'tenderdirect' ); ?></h4>
					<div class="td-contact-row"><?php echo td_icon( 'download', 15 ); // phpcs:ignore ?> <span><?php echo esc_html( (int) td_meta( 'downloads_count', $id ) ); ?> <?php esc_html_e( 'downloads', 'tenderdirect' ); ?></span></div>
					<div class="td-contact-row"><?php echo td_icon( 'search', 15 ); // phpcs:ignore ?> <span><?php echo esc_html( (int) td_meta( 'views_count', $id ) ); ?> <?php esc_html_e( 'views', 'tenderdirect' ); ?></span></div>
					<div class="td-contact-row"><?php echo td_icon( 'inbox', 15 ); // phpcs:ignore ?> <span><?php echo esc_html( (int) td_meta( 'bids_count', $id ) ); ?> <?php esc_html_e( 'bids so far', 'tenderdirect' ); ?></span></div>
				</div>
			</aside>
		</div>

	</div>
	<?php
endwhile;

get_footer();
