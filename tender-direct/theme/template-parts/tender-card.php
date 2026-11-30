<?php
/**
 * Tender card (listing item) – premium layout: org accent, title, issuer, money chips, deadline bar.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

$org      = td_get_org_type();
$cat      = td_get_category();
$status   = td_lifecycle_status();
$deadline = td_meta( 'submission_deadline' );
$dtime    = td_meta( 'deadline_time' );
$cd       = td_countdown( $deadline, $dtime );
$na       = esc_html__( 'See notice', 'tenderdirect' );
$city     = td_meta( 'location_city' );
$state    = td_meta( 'location_state' );
$val      = td_meta( 'estimated_value' );
$emd      = td_meta( 'emd_value' );
$pub      = td_meta( 'publish_date' ) ?: get_the_date( 'Y-m-d' );
$pct      = td_deadline_progress( $pub, $deadline, $dtime, time() );
$tid      = td_meta( 'tender_id' ) ?: td_meta( 'reference_no' );
$ocfg     = td_org_types();
$icon     = isset( $ocfg[ $org ] ) ? $ocfg[ $org ]['icon'] : 'landmark';
?>
<article class="tc" data-org="<?php echo esc_attr( $org ); ?>">
	<div class="tc-top">
		<span class="tc-org"><span class="tc-ico"><?php echo td_icon( $icon, 14 ); // phpcs:ignore ?></span><?php echo esc_html( $org ); ?></span>
		<?php if ( $cd['text'] ) : ?><span class="tc-cd <?php echo esc_attr( $cd['class'] ); ?>"><?php echo td_icon( 'clock', 12 ); // phpcs:ignore ?> <?php echo esc_html( $cd['text'] ); ?></span><?php endif; ?>
	</div>

	<h3 class="tc-title"><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h3>
	<div class="tc-issuer"><?php echo esc_html( td_meta( 'org_name' ) ); ?></div>

	<div class="tc-chips">
		<span class="tc-chip"><small><?php esc_html_e( 'Value', 'tenderdirect' ); ?></small><b><?php echo '' === $val ? $na : wp_kses_post( td_format_inr( $val ) ); // phpcs:ignore ?></b></span>
		<span class="tc-chip"><small><?php esc_html_e( 'EMD', 'tenderdirect' ); ?></small><b><?php echo '' === $emd ? $na : ( '0' === $emd ? esc_html__( 'Nil', 'tenderdirect' ) : wp_kses_post( td_format_inr( $emd ) ) ); // phpcs:ignore ?></b></span>
		<span class="tc-chip tc-chip-wide"><small><?php esc_html_e( 'Location', 'tenderdirect' ); ?></small><b><?php echo esc_html( trim( $city . ( $city && $state ? ', ' : '' ) . $state ) ?: '—' ); ?></b></span>
	</div>

	<div class="tc-dead">
		<div class="tc-dead-row">
			<span><?php echo td_icon( 'clock', 13 ); // phpcs:ignore ?> <?php esc_html_e( 'Last date', 'tenderdirect' ); ?></span>
			<b><?php echo esc_html( $deadline ? date_i18n( 'd M Y', strtotime( $deadline ) ) . ( $dtime ? ', ' . date_i18n( 'g:i A', strtotime( '2000-01-01 ' . $dtime ) ) : '' ) : '—' ); ?></b>
		</div>
		<div class="tc-bar <?php echo esc_attr( $cd['class'] ); ?>"><i style="width:<?php echo (int) $pct; ?>%"></i></div>
	</div>

	<div class="tc-foot">
		<span class="tc-cat"><?php echo esc_html( $cat ); ?></span>
		<?php if ( $tid ) : ?><span class="tc-id notranslate" translate="no" title="<?php esc_attr_e( 'Tender ID', 'tenderdirect' ); ?>"><?php echo esc_html( $tid ); ?></span><?php endif; ?>
		<a class="tc-go" href="<?php the_permalink(); ?>" aria-label="<?php echo esc_attr( sprintf( __( 'View details: %s', 'tenderdirect' ), get_the_title() ) ); ?>"><?php esc_html_e( 'View details', 'tenderdirect' ); ?> &rarr;</a>
	</div>
	<?php if ( 'Closed' === $status || 'Awarded' === $status ) : ?><span class="tc-ribbon"><?php echo esc_html( $status ); ?></span><?php endif; ?>
</article>
