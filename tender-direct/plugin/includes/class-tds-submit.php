<?php
/**
 * Front-end tender submission — lets any issuer (private company, MNC, bank,
 * municipal/social body…) post a tender straight to the site, moderated.
 *
 * Shortcode: [tenderdirect_submit]
 *
 * @package TenderDirectSync
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TDS_Submit {

	public static function init() {
		add_shortcode( 'tenderdirect_submit', array( __CLASS__, 'shortcode' ) );
		add_action( 'admin_post_nopriv_tds_submit_tender', array( __CLASS__, 'handle' ) );
		add_action( 'admin_post_tds_submit_tender', array( __CLASS__, 'handle' ) );
	}

	/** Settings helpers. */
	public static function opts() {
		return wp_parse_args(
			get_option( 'tds_submit_opts', array() ),
			array(
				'enabled'       => 1,
				'require_login' => 0,
				'default_status' => 'pending', // pending | draft
				'notify_email'  => get_option( 'admin_email' ),
				'success_msg'   => 'Thank you — your tender has been submitted and will appear after review.',
			)
		);
	}

	/**
	 * Render the submission form.
	 *
	 * @param array $atts Shortcode atts.
	 * @return string
	 */
	public static function shortcode( $atts ) {
		$o = self::opts();
		if ( empty( $o['enabled'] ) ) {
			return '<p>' . esc_html__( 'Tender submissions are currently closed.', 'tenderdirect-sync' ) . '</p>';
		}
		if ( ! empty( $o['require_login'] ) && ! is_user_logged_in() ) {
			return '<p>' . esc_html__( 'Please log in to submit a tender.', 'tenderdirect-sync' ) . ' <a href="' . esc_url( wp_login_url( get_permalink() ) ) . '">' . esc_html__( 'Log in', 'tenderdirect-sync' ) . '</a></p>';
		}

		$done = isset( $_GET['tds_submitted'] ) ? sanitize_key( $_GET['tds_submitted'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		ob_start();
		self::styles();

		if ( 'ok' === $done ) {
			echo '<div class="tds-submit-note tds-ok">' . esc_html( $o['success_msg'] ) . '</div>';
		} elseif ( 'err' === $done ) {
			$msg = isset( $_GET['tds_reason'] ) ? sanitize_text_field( wp_unslash( $_GET['tds_reason'] ) ) : 'Something went wrong.'; // phpcs:ignore WordPress.Security.NonceVerification
			echo '<div class="tds-submit-note tds-bad">' . esc_html( $msg ) . '</div>';
		}

		$state_opts = '<option value="">— State —</option>';
		foreach ( tds_states_list() as $st ) {
			$state_opts .= '<option value="' . esc_attr( $st ) . '">' . esc_html( $st ) . '</option>';
		}
		?>
		<form class="tds-submit-form" method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<?php wp_nonce_field( 'tds_submit_tender', 'tds_submit_nonce' ); ?>
			<input type="hidden" name="action" value="tds_submit_tender">
			<input type="hidden" name="tds_page" value="<?php echo esc_url( get_permalink() ); ?>">
			<input type="hidden" name="tds_ts" value="<?php echo esc_attr( time() ); ?>">
			<!-- honeypot -->
			<div class="tds-hp" aria-hidden="true"><label>Website<input type="text" name="tds_website" tabindex="-1" autocomplete="off"></label></div>

			<div class="tds-grid">
				<p class="full"><label>Tender title *<input type="text" name="title" required maxlength="200"></label></p>
				<p><label>Issuing organisation *<input type="text" name="org_name" required></label></p>
				<p><label>Organisation type *
					<select name="org_type" required>
						<?php foreach ( tds_org_types() as $ot ) : ?>
							<option value="<?php echo esc_attr( $ot ); ?>"><?php echo esc_html( $ot ); ?></option>
						<?php endforeach; ?>
					</select></label></p>
				<p><label>Category *
					<select name="category" required>
						<?php foreach ( tds_categories() as $c ) : ?>
							<option value="<?php echo esc_attr( $c ); ?>"><?php echo esc_html( $c ); ?></option>
						<?php endforeach; ?>
					</select></label></p>
				<p><label>Reference no.<input type="text" name="reference_no"></label></p>
				<p><label>Estimated value (₹)<input type="number" name="estimated_value" min="0" step="1"></label></p>
				<p><label>EMD (₹)<input type="number" name="emd_value" min="0" step="1"></label></p>
				<p><label>State<select name="location_state"><?php echo $state_opts; // phpcs:ignore WordPress.Security.EscapeOutput ?></select></label></p>
				<p><label>City<input type="text" name="location_city"></label></p>
				<p><label>Submission deadline *<input type="date" name="submission_deadline" required></label></p>
				<p class="full"><label>Description *<textarea name="description" rows="5" required></textarea></label></p>
				<p class="full"><label>Eligibility (one per line)<textarea name="eligibility" rows="3"></textarea></label></p>
				<p class="full"><label>Documents required (one per line)<textarea name="documents_required" rows="3"></textarea></label></p>
				<p><label>Contact email *<input type="email" name="contact_email" required></label></p>
				<p><label>Contact phone<input type="text" name="contact_phone"></label></p>
				<p class="full"><label>Official tender URL (link back)<input type="url" name="source_url" placeholder="https://"></label></p>
			</div>
			<p class="tds-consent"><label><input type="checkbox" name="tds_consent" required> I confirm this is a genuine tender and the details are accurate.</label></p>
			<p><button type="submit" class="tds-submit-btn">Submit tender</button></p>
		</form>
		<?php
		return ob_get_clean();
	}

	/** Handle a submission. */
	public static function handle() {
		$o        = self::opts();
		$page_url = isset( $_POST['tds_page'] ) ? esc_url_raw( wp_unslash( $_POST['tds_page'] ) ) : home_url( '/' );

		$fail = static function ( $reason ) use ( $page_url ) {
			wp_safe_redirect( add_query_arg( array( 'tds_submitted' => 'err', 'tds_reason' => rawurlencode( $reason ) ), $page_url ) );
			exit;
		};

		if ( empty( $o['enabled'] ) ) {
			$fail( 'Submissions are closed.' );
		}
		if ( ! isset( $_POST['tds_submit_nonce'] ) || ! wp_verify_nonce( wp_unslash( $_POST['tds_submit_nonce'] ), 'tds_submit_tender' ) ) {
			$fail( 'Security check failed. Please try again.' );
		}
		if ( ! empty( $o['require_login'] ) && ! is_user_logged_in() ) {
			$fail( 'Please log in to submit.' );
		}
		// Honeypot + timing.
		if ( ! empty( $_POST['tds_website'] ) ) {
			$fail( 'Spam detected.' );
		}
		$ts = isset( $_POST['tds_ts'] ) ? (int) $_POST['tds_ts'] : 0;
		if ( $ts && ( time() - $ts ) < 3 ) {
			$fail( 'Form submitted too fast — please try again.' );
		}
		// Simple per-IP rate limit.
		$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '0';
		$key = 'tds_sub_' . md5( $ip );
		$n   = (int) get_transient( $key );
		if ( $n >= 5 ) {
			$fail( 'Too many submissions from your network. Try again later.' );
		}

		// Required fields.
		$title = isset( $_POST['title'] ) ? sanitize_text_field( wp_unslash( $_POST['title'] ) ) : '';
		$desc  = isset( $_POST['description'] ) ? wp_kses_post( wp_unslash( $_POST['description'] ) ) : '';
		if ( '' === $title || '' === trim( wp_strip_all_tags( $desc ) ) ) {
			$fail( 'Please fill in the required fields.' );
		}

		$status = ( 'draft' === $o['default_status'] ) ? 'draft' : 'pending';
		$post_id = wp_insert_post(
			array(
				'post_type'    => 'tender',
				'post_status'  => $status,
				'post_title'   => $title,
				'post_content' => $desc,
			),
			true
		);
		if ( is_wp_error( $post_id ) || ! $post_id ) {
			$fail( 'Could not save the tender. Please try again.' );
		}

		// Taxonomies.
		$org = isset( $_POST['org_type'] ) ? sanitize_text_field( wp_unslash( $_POST['org_type'] ) ) : '';
		if ( in_array( $org, tds_org_types(), true ) ) {
			wp_set_object_terms( $post_id, $org, 'org_type' );
		}
		$cat = isset( $_POST['category'] ) ? sanitize_text_field( wp_unslash( $_POST['category'] ) ) : '';
		if ( in_array( $cat, tds_categories(), true ) ) {
			wp_set_object_terms( $post_id, $cat, 'tender_category' );
		}

		// Meta.
		$text_fields = array( 'reference_no', 'org_name', 'location_state', 'location_city', 'contact_phone' );
		foreach ( $text_fields as $f ) {
			if ( ! empty( $_POST[ $f ] ) ) {
				update_post_meta( $post_id, '_td_' . $f, sanitize_text_field( wp_unslash( $_POST[ $f ] ) ) );
			}
		}
		foreach ( array( 'estimated_value', 'emd_value' ) as $f ) {
			if ( isset( $_POST[ $f ] ) && '' !== $_POST[ $f ] ) {
				update_post_meta( $post_id, '_td_' . $f, (string) (int) $_POST[ $f ] );
			}
		}
		if ( ! empty( $_POST['submission_deadline'] ) ) {
			update_post_meta( $post_id, '_td_submission_deadline', tds_parse_date( wp_unslash( $_POST['submission_deadline'] ) ) );
		}
		update_post_meta( $post_id, '_td_publish_date', gmdate( 'Y-m-d' ) );
		update_post_meta( $post_id, '_td_status', 'Open' );
		if ( ! empty( $_POST['contact_email'] ) ) {
			update_post_meta( $post_id, '_td_contact_email', sanitize_email( wp_unslash( $_POST['contact_email'] ) ) );
		}
		foreach ( array( 'eligibility', 'documents_required' ) as $f ) {
			if ( ! empty( $_POST[ $f ] ) ) {
				update_post_meta( $post_id, '_td_' . $f, sanitize_textarea_field( wp_unslash( $_POST[ $f ] ) ) );
			}
		}
		if ( ! empty( $_POST['source_url'] ) ) {
			update_post_meta( $post_id, '_tds_source_url', esc_url_raw( wp_unslash( $_POST['source_url'] ) ) );
		}

		// Provenance.
		update_post_meta( $post_id, '_tds_submitted', 1 );
		update_post_meta( $post_id, '_tds_submitted_ip', $ip );
		if ( is_user_logged_in() ) {
			update_post_meta( $post_id, '_tds_submitted_by', get_current_user_id() );
		}
		update_post_meta( $post_id, '_tds_imported_at', current_time( 'mysql' ) );

		set_transient( $key, $n + 1, HOUR_IN_SECONDS );

		// Notify admin.
		if ( ! empty( $o['notify_email'] ) ) {
			$edit = admin_url( 'post.php?post=' . $post_id . '&action=edit' );
			wp_mail(
				$o['notify_email'],
				'[TenderDirect] New tender submitted: ' . wp_specialchars_decode( $title ),
				"A new tender was submitted for review.\n\nTitle: {$title}\nOrganisation: " . sanitize_text_field( wp_unslash( $_POST['org_name'] ?? '' ) ) . "\n\nReview & publish: {$edit}\n"
			);
		}

		TDS_Logger::add(
			array(
				'source_id'   => 'submit',
				'source_name' => 'Front-end submission',
				'level'       => 'info',
				'message'     => 'New tender submitted for review: ' . $title,
				'created'     => 1,
			)
		);

		wp_safe_redirect( add_query_arg( 'tds_submitted', 'ok', $page_url ) );
		exit;
	}

	/** Minimal front-end styles (self-contained; complements the theme). */
	protected static function styles() {
		static $done = false;
		if ( $done ) {
			return;
		}
		$done = true;
		echo '<style>
		.tds-submit-form{max-width:820px}
		.tds-submit-form .tds-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px 20px}
		.tds-submit-form .full{grid-column:1/-1}
		.tds-submit-form label{display:block;font-weight:600;font-size:14px}
		.tds-submit-form input,.tds-submit-form select,.tds-submit-form textarea{width:100%;padding:9px 11px;margin-top:5px;border:1px solid #cbd5e1;border-radius:8px;font:inherit;font-weight:400}
		.tds-submit-form .tds-hp{position:absolute;left:-9999px;height:0;overflow:hidden}
		.tds-consent{margin:16px 0}
		.tds-consent label{font-weight:400}
		.tds-consent input{width:auto;margin-right:8px}
		.tds-submit-btn{background:#6366f1;color:#fff;border:0;border-radius:10px;padding:12px 26px;font-size:16px;font-weight:600;cursor:pointer}
		.tds-submit-btn:hover{background:#4f46e5}
		.tds-submit-note{padding:14px 18px;border-radius:10px;margin-bottom:18px;font-weight:500}
		.tds-submit-note.tds-ok{background:#dcfce7;color:#166534}
		.tds-submit-note.tds-bad{background:#fee2e2;color:#991b1b}
		@media(max-width:640px){.tds-submit-form .tds-grid{grid-template-columns:1fr}}
		</style>';
	}
}
