<?php
/**
 * Tender card (listing item).
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

$org      = td_get_org_type();
$cat      = td_get_category();
$verified = td_meta( 'is_verified' );
$featured = td_meta( 'is_featured' );
$status   = td_lifecycle_status();
$deadline = td_meta( 'submission_deadline' );
$cd       = td_countdown( $deadline, td_meta( 'deadline_time' ) );
$na       = esc_html__( 'See notice', 'tenderdirect' );
$city     = td_meta( 'location_city' );
$state    = td_meta( 'location_state' );
?>
<article class="td-card<?php echo $featured ? ' is-featured' : ''; ?>" data-org="<?php echo esc_attr( $org ); ?>">
	<div class="td-card-top">
		<?php if ( $org ) : ?><span class="td-badge td-badge-org"><?php echo esc_html( $org ); ?></span><?php endif; ?>
		<?php if ( $cat ) : ?><span class="td-badge td-badge-cat"><?php echo esc_html( $cat ); ?></span><?php endif; ?>
		<?php if ( $featured ) : ?><span class="td-badge td-badge-featured"><?php esc_html_e( 'Featured', 'tenderdirect' ); ?></span><?php endif; ?>
	</div>

	<h3><a href="<?php the_permalink(); ?>"><?php the_title(); ?></a></h3>

	<div class="td-org-line">
		<?php echo esc_html( td_meta( 'org_name' ) ); ?>
		<?php if ( $verified ) : ?><span class="td-verified"><?php echo td_icon( 'shield', 13 ); // phpcs:ignore ?> <?php esc_html_e( 'Verified', 'tenderdirect' ); ?></span><?php endif; ?>
	</div>

	<div class="td-card-meta">
		<div><span class="k"><?php esc_html_e( 'Value', 'tenderdirect' ); ?></span><span class="v"><?php $v = td_meta( 'estimated_value' ); echo '' === $v ? $na : wp_kses_post( td_format_inr( $v ) ); // phpcs:ignore ?></span></div>
		<div><span class="k"><?php esc_html_e( 'EMD', 'tenderdirect' ); ?></span><span class="v"><?php $v = td_meta( 'emd_value' ); echo '' === $v ? $na : ( '0' === $v ? esc_html__( 'Nil', 'tenderdirect' ) : wp_kses_post( td_format_inr( $v ) ) ); // phpcs:ignore ?></span></div>
		<div><span class="k"><?php esc_html_e( 'Location', 'tenderdirect' ); ?></span><span class="v"><?php echo esc_html( trim( $city . ( $city && $state ? ', ' : '' ) . $state ) ?: '—' ); ?></span></div>
		<div><span class="k"><?php esc_html_e( 'Deadline', 'tenderdirect' ); ?></span><span class="v"><?php echo esc_html( $deadline ? date_i18n( 'd M Y', strtotime( $deadline ) ) : '—' ); ?></span></div>
		<div><span class="k"><?php esc_html_e( 'Tender ID', 'tenderdirect' ); ?></span><span class="v td-mono notranslate" translate="no"><?php echo esc_html( td_meta( 'tender_id' ) ?: td_meta( 'reference_no' ) ?: '—' ); ?></span></div>
	</div>

	<div class="td-card-foot">
		<?php if ( $status ) : ?><span class="td-status td-status-<?php echo esc_attr( str_replace( ' ', '-', $status ) ); ?>"><?php echo esc_html( $status ); ?></span><?php endif; ?>
		<?php if ( $cd['text'] ) : ?><span class="td-countdown <?php echo esc_attr( $cd['class'] ); ?>"><?php echo td_icon( 'clock', 13 ); // phpcs:ignore ?> <?php echo esc_html( $cd['text'] ); ?></span><?php endif; ?>
	</div>
</article>
