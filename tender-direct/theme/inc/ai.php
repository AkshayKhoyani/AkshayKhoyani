<?php
/**
 * AI tender analysis — Gemini-backed REST endpoint with graceful fallback.
 *
 * Endpoint: POST /wp-json/tenderdirect/v1/ai-summarize
 * Key: Tenders → AI Settings, or define('TD_GEMINI_KEY', '...') in wp-config.php.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Resolve the Gemini API key. */
function td_gemini_key() {
	if ( defined( 'TD_GEMINI_KEY' ) && TD_GEMINI_KEY ) {
		return TD_GEMINI_KEY;
	}
	return trim( (string) get_option( 'td_gemini_key', '' ) );
}

/** Model is filterable. */
function td_gemini_model() {
	return apply_filters( 'td_gemini_model', 'gemini-2.5-flash' );
}

/** Register the REST route. */
add_action( 'rest_api_init', function () {
	register_rest_route( 'tenderdirect/v1', '/ai-summarize', array(
		'methods'             => 'POST',
		'callback'            => 'td_ai_summarize',
		'permission_callback' => '__return_true',
	) );
} );

/** Simple per-IP rate limit: 20 requests / hour. */
function td_ai_rate_ok() {
	$ip  = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '0';
	$key = 'td_ai_rl_' . md5( $ip );
	$n   = (int) get_transient( $key );
	if ( $n >= 20 ) {
		return false;
	}
	set_transient( $key, $n + 1, HOUR_IN_SECONDS );
	return true;
}

/** REST handler. */
function td_ai_summarize( WP_REST_Request $req ) {
	if ( ! td_ai_rate_ok() ) {
		return new WP_REST_Response( array( 'error' => 'Rate limit reached. Try again later.' ), 429 );
	}

	$b = $req->get_json_params();
	$title       = isset( $b['tenderTitle'] ) ? sanitize_text_field( $b['tenderTitle'] ) : '';
	$org         = isset( $b['orgName'] ) ? sanitize_text_field( $b['orgName'] ) : '';
	$orgType     = isset( $b['orgType'] ) ? sanitize_text_field( $b['orgType'] ) : '';
	$category    = isset( $b['category'] ) ? sanitize_text_field( $b['category'] ) : '';
	$value       = isset( $b['value'] ) ? sanitize_text_field( $b['value'] ) : '';
	$description = isset( $b['description'] ) ? sanitize_textarea_field( $b['description'] ) : '';
	$eligibility = isset( $b['eligibility'] ) ? sanitize_textarea_field( $b['eligibility'] ) : '';

	$key = td_gemini_key();

	// No key → structured fallback (same shape as the app).
	if ( ! $key ) {
		return new WP_REST_Response( td_ai_fallback( $title, $org, $orgType, $value ), 200 );
	}

	$prompt = "You are a Senior Bidding & Procurement Consultant for Tenderdirect.in.\n"
		. "Analyze the following Tender details and provide a structured JSON response:\n\n"
		. "Tender Title: {$title}\nOrganization: {$org} ({$orgType})\nCategory: {$category}\n"
		. "Estimated Value: {$value}\nDescription: " . ( $description ?: 'N/A' ) . "\n"
		. "Eligibility Criteria: " . ( $eligibility ?: 'N/A' ) . "\n\n"
		. "Provide your analysis in JSON with exactly these fields:\n"
		. '{"summary":"2-3 sentence executive summary","keyRequirements":["r1","r2","r3","r4"],'
		. '"risksAndCompliance":["risk1","risk2","risk3"],"winningTip":"1-2 sentence tip"}' . "\n"
		. 'Return ONLY valid JSON.';

	$endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode( td_gemini_model() ) . ':generateContent?key=' . rawurlencode( $key );

	$resp = wp_remote_post( $endpoint, array(
		'timeout' => 30,
		'headers' => array( 'Content-Type' => 'application/json' ),
		'body'    => wp_json_encode( array(
			'contents'         => array( array( 'parts' => array( array( 'text' => $prompt ) ) ) ),
			'generationConfig' => array( 'responseMimeType' => 'application/json' ),
		) ),
	) );

	if ( is_wp_error( $resp ) ) {
		return new WP_REST_Response( td_ai_fallback( $title, $org, $orgType, $value ), 200 );
	}

	$code = wp_remote_retrieve_response_code( $resp );
	$data = json_decode( wp_remote_retrieve_body( $resp ), true );
	if ( 200 !== (int) $code || empty( $data['candidates'][0]['content']['parts'][0]['text'] ) ) {
		return new WP_REST_Response( td_ai_fallback( $title, $org, $orgType, $value ), 200 );
	}

	$text   = $data['candidates'][0]['content']['parts'][0]['text'];
	$parsed = json_decode( $text, true );
	if ( is_array( $parsed ) && isset( $parsed['summary'] ) ) {
		return new WP_REST_Response( td_ai_shape( $parsed ), 200 );
	}

	// Model returned prose; wrap it.
	$fb            = td_ai_fallback( $title, $org, $orgType, $value );
	$fb['summary'] = $text ? wp_strip_all_tags( $text ) : $fb['summary'];
	return new WP_REST_Response( $fb, 200 );
}

/** Normalise arbitrary parsed output to the expected shape. */
function td_ai_shape( $p ) {
	return array(
		'summary'           => isset( $p['summary'] ) ? (string) $p['summary'] : '',
		'keyRequirements'   => isset( $p['keyRequirements'] ) && is_array( $p['keyRequirements'] ) ? array_map( 'strval', $p['keyRequirements'] ) : array(),
		'risksAndCompliance'=> isset( $p['risksAndCompliance'] ) && is_array( $p['risksAndCompliance'] ) ? array_map( 'strval', $p['risksAndCompliance'] ) : array(),
		'winningTip'        => isset( $p['winningTip'] ) ? (string) $p['winningTip'] : '',
	);
}

/** Deterministic fallback checklist when no key / API fails. */
function td_ai_fallback( $title, $org, $orgType, $value ) {
	return array(
		'summary' => sprintf(
			'This tender by %s (%s) is for %s. Estimated value: %s.',
			$org ?: 'the organisation',
			$orgType ?: 'Entity',
			$title ?: 'the project',
			$value ?: 'N/A'
		),
		'keyRequirements' => array(
			'Valid company registration (GST / CIN / registration certificate)',
			'Prior experience in similar projects in the past 3-5 years',
			'Minimum annual turnover compliance',
			'Earnest Money Deposit (EMD) or a valid exemption certificate',
		),
		'risksAndCompliance' => array(
			'Strict adherence to the submission deadline',
			'Technical specification verification before the pre-bid meeting',
			'Penalty clauses for execution delays',
		),
		'winningTip' => 'Ensure all technical credentials and audited financial statements are uploaded before the pre-bid deadline.',
	);
}

/* --------------------------------------------------------------------
 * AI Settings admin page (Tenders → AI Settings)
 * ------------------------------------------------------------------ */
add_action( 'admin_menu', function () {
	add_submenu_page( 'edit.php?post_type=tender', __( 'AI Settings', 'tenderdirect' ), __( 'AI Settings', 'tenderdirect' ), 'manage_options', 'td-ai-settings', 'td_ai_settings_page' );
} );

add_action( 'admin_init', function () {
	register_setting( 'td_ai_group', 'td_gemini_key', array( 'sanitize_callback' => 'sanitize_text_field' ) );
} );

function td_ai_settings_page() {
	$defined = defined( 'TD_GEMINI_KEY' ) && TD_GEMINI_KEY;
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'TenderDirect — AI Settings', 'tenderdirect' ); ?></h1>
		<p><?php esc_html_e( 'Add a Google Gemini API key to power on-page AI tender analysis. Without a key, a structured checklist fallback is shown instead — the site still works.', 'tenderdirect' ); ?></p>
		<?php if ( $defined ) : ?>
			<div class="notice notice-info"><p><?php esc_html_e( 'A key is defined via TD_GEMINI_KEY in wp-config.php and takes priority over the field below.', 'tenderdirect' ); ?></p></div>
		<?php endif; ?>
		<form method="post" action="options.php">
			<?php settings_fields( 'td_ai_group' ); ?>
			<table class="form-table">
				<tr>
					<th scope="row"><label for="td_gemini_key"><?php esc_html_e( 'Gemini API Key', 'tenderdirect' ); ?></label></th>
					<td>
						<input type="text" id="td_gemini_key" name="td_gemini_key" class="regular-text" value="<?php echo esc_attr( get_option( 'td_gemini_key', '' ) ); ?>" autocomplete="off" />
						<p class="description"><?php esc_html_e( 'Get a key at aistudio.google.com. Model: gemini-2.5-flash (filter with td_gemini_model).', 'tenderdirect' ); ?></p>
					</td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}
