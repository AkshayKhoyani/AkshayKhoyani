<?php
/**
 * Pure alert logic (no WordPress state): filter cleaning, tender matching, email HTML, Web Push VAPID.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

const TD_ALERT_MAX_KEYWORDS = 10;

/** Clean a subscriber's filters: keywords (lower-case, unique, max 10), known states / categories / org types. */
function td_alert_norm( $in ) {
	$in  = is_array( $in ) ? $in : array();
	$kw  = $in['keywords'] ?? '';
	$kw  = is_array( $kw ) ? implode( ',', $kw ) : (string) $kw;
	$out = array();
	foreach ( explode( ',', $kw ) as $k ) {
		$k = mb_strtolower( trim( preg_replace( '/[^\p{L}\p{N} &\/.\-]/u', '', $k ) ) );
		$k = mb_substr( preg_replace( '/\s+/u', ' ', $k ), 0, 40 );
		if ( '' !== $k && ! in_array( $k, $out, true ) ) {
			$out[] = $k;
		}
	}
	$pick = function ( $vals, $allowed ) {
		$vals = is_array( $vals ) ? $vals : ( '' === (string) $vals ? array() : array( (string) $vals ) );
		return array_values( array_unique( array_intersect( array_map( 'strval', $vals ), $allowed ) ) );
	};
	return array(
		'keywords' => array_slice( $out, 0, TD_ALERT_MAX_KEYWORDS ),
		'states'   => $pick( $in['states'] ?? array(), td_states() ),
		'cats'     => $pick( $in['cats'] ?? array(), td_categories() ),
		'orgs'     => $pick( $in['orgs'] ?? array(), array_keys( td_org_types() ) ),
		'freq'     => 'instant' === ( $in['freq'] ?? '' ) ? 'instant' : 'daily',
	);
}

/**
 * Does a tender match the filters? $t: title, org_name, state, category, org_type, text.
 * Each filled filter group must match; within a group any value matches. Keywords are whole words/phrases.
 */
function td_alert_match( $f, $t ) {
	if ( $f['states'] && ! in_array( $t['state'] ?? '', $f['states'], true ) && 'All India' !== ( $t['state'] ?? '' ) ) {
		return false;
	}
	if ( $f['cats'] && ! in_array( $t['category'] ?? '', $f['cats'], true ) ) {
		return false;
	}
	if ( $f['orgs'] && ! in_array( $t['org_type'] ?? '', $f['orgs'], true ) ) {
		return false;
	}
	if ( $f['keywords'] ) {
		$hay = mb_strtolower( implode( ' ', array( $t['title'] ?? '', $t['org_name'] ?? '', $t['text'] ?? '' ) ) );
		foreach ( $f['keywords'] as $k ) {
			if ( preg_match( '/(?<![\p{L}\p{N}])' . preg_quote( $k, '/' ) . '(?![\p{L}\p{N}])/u', $hay ) ) {
				return true;
			}
		}
		return false;
	}
	return true;
}

/** Human summary of filters ("road, cctv · Gujarat · Daily"). */
function td_alert_describe( $f ) {
	$parts = array();
	foreach ( array( 'keywords', 'states', 'cats', 'orgs' ) as $k ) {
		if ( $f[ $k ] ) {
			$parts[] = implode( ', ', $f[ $k ] );
		}
	}
	$parts[] = 'instant' === $f['freq'] ? 'Hourly' : 'Daily';
	return implode( ' · ', $parts ) ?: 'All tenders';
}

/**
 * Alert email HTML. $items / $closing: list of [title, url, meta]. Table layout + inline styles for mail clients.
 */
function td_alert_email_html( $heading, $items, $closing, $manage_url, $unsub_url ) {
	$row = function ( $it ) {
		return '<tr><td style="padding:12px 0;border-bottom:1px solid #e5e9f2">'
			. '<a href="' . esc_url( $it['url'] ) . '" style="color:#0b2259;font-weight:700;font-size:15px;text-decoration:none">' . esc_html( $it['title'] ) . '</a>'
			. '<div style="color:#5b6478;font-size:13px;margin-top:3px">' . esc_html( $it['meta'] ) . '</div></td></tr>';
	};
	$h  = '<!doctype html><html><body style="margin:0;background:#f3f5fa;font-family:Arial,Helvetica,sans-serif">';
	$h .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5fa;padding:20px 0"><tr><td align="center">';
	$h .= '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:12px;overflow:hidden">';
	$h .= '<tr><td style="background:#0b2259;color:#fff;padding:18px 24px;font-size:20px;font-weight:800">Tender<span style="color:#ff7a00">Direct</span></td></tr>';
	$h .= '<tr><td style="padding:20px 24px 6px"><h1 style="margin:0;font-size:19px;color:#0b2259">' . esc_html( $heading ) . '</h1></td></tr>';
	$h .= '<tr><td style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">';
	foreach ( $items as $it ) {
		$h .= $row( $it );
	}
	$h .= '</table></td></tr>';
	if ( $closing ) {
		$h .= '<tr><td style="padding:18px 24px 0"><h2 style="margin:0;font-size:16px;color:#b91c1c">⏰ Closing in the next 3 days</h2></td></tr>';
		$h .= '<tr><td style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">';
		foreach ( $closing as $it ) {
			$h .= $row( $it );
		}
		$h .= '</table></td></tr>';
	}
	$h .= '<tr><td style="padding:20px 24px;color:#5b6478;font-size:12px;line-height:1.6">Always verify details in the official tender document. Tender Direct is free and never charges for tender information.<br>'
		. '<a href="' . esc_url( $manage_url ) . '" style="color:#0b2259">Change my alerts</a> · <a href="' . esc_url( $unsub_url ) . '" style="color:#0b2259">Unsubscribe</a></td></tr>';
	$h .= '</table></td></tr></table></body></html>';
	return $h;
}

/* ---------- Web Push (VAPID, payload-less: the service worker fetches the message) ---------- */

function td_push_b64u( $bin ) {
	return rtrim( strtr( base64_encode( $bin ), '+/', '-_' ), '=' );
}

/** New P-256 key pair: ['private' => PEM, 'public' => base64url uncompressed point]. */
function td_push_keygen() {
	$k = openssl_pkey_new( array( 'curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC ) );
	openssl_pkey_export( $k, $pem );
	$d = openssl_pkey_get_details( $k );
	$x = str_pad( $d['ec']['x'], 32, "\0", STR_PAD_LEFT );
	$y = str_pad( $d['ec']['y'], 32, "\0", STR_PAD_LEFT );
	return array( 'private' => $pem, 'public' => td_push_b64u( "\x04" . $x . $y ) );
}

/** DER ECDSA signature -> raw 64-byte r||s. */
function td_push_der2raw( $der ) {
	$pos  = 2 + ( ord( $der[1] ) & 0x80 ? ( ord( $der[1] ) & 0x7f ) : 0 );
	$read = function () use ( $der, &$pos ) {
		$len  = ord( $der[ $pos + 1 ] );
		$v    = substr( $der, $pos + 2, $len );
		$pos += 2 + $len;
		return str_pad( ltrim( $v, "\0" ), 32, "\0", STR_PAD_LEFT );
	};
	$r = $read();
	$s = $read();
	return $r . $s;
}

/** ES256 VAPID JWT for a push service origin. */
function td_push_jwt( $aud, $sub, $private_pem, $exp ) {
	$h = td_push_b64u( json_encode( array( 'typ' => 'JWT', 'alg' => 'ES256' ) ) );
	$c = td_push_b64u( json_encode( array( 'aud' => $aud, 'exp' => (int) $exp, 'sub' => $sub ), JSON_UNESCAPED_SLASHES ) );
	openssl_sign( $h . '.' . $c, $der, $private_pem, OPENSSL_ALGO_SHA256 );
	return $h . '.' . $c . '.' . td_push_b64u( td_push_der2raw( $der ) );
}

/** Origin of a push endpoint (the JWT audience). */
function td_push_aud( $endpoint ) {
	$p = parse_url( $endpoint );
	return $p['scheme'] . '://' . $p['host'];
}

/** Only real browser push services (prevents the server being used to call arbitrary URLs). */
function td_push_endpoint_ok( $endpoint ) {
	$p = parse_url( (string) $endpoint );
	if ( ! $p || ( $p['scheme'] ?? '' ) !== 'https' || empty( $p['host'] ) || isset( $p['port'] ) || isset( $p['user'] ) ) {
		return false;
	}
	$host = strtolower( $p['host'] );
	foreach ( array( 'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'push.services.mozilla.com', 'notify.windows.com', 'push.apple.com' ) as $ok ) {
		if ( $host === $ok || substr( $host, -strlen( '.' . $ok ) ) === '.' . $ok ) {
			return true;
		}
	}
	return false;
}
