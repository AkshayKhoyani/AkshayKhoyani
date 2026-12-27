<?php
/**
 * Plugin Name: EJ Web Push
 * Description: Self-hosted browser push notifications. Visitors tap the 🔔 bell (or the "Get alerts" card) to subscribe;
 * new jobs / results / admit cards / answer keys are pushed automatically (bundled, max a few per day, no night pushes).
 * Admin page "🔔 Push Alerts": subscribers, sent notifications, delivered, clicks, CTR, manual send.
 * Uses standard Web Push (VAPID) with an empty payload; the service worker fetches the message text from the site.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const EJ_PUSH_TYPES = array( 'ej_job' => 'jobs', 'ej_result' => 'results', 'ej_admit_card' => 'admit cards', 'ej_answer_key' => 'answer keys' );
const EJ_PUSH_DB    = 2;

/* ---------- storage ---------- */
function ej_push_t( $n ) { global $wpdb; return $wpdb->prefix . 'ej_push_' . $n; }

add_action( 'init', function () {
	if ( (int) get_option( 'ej_push_db' ) === EJ_PUSH_DB ) { return; }
	global $wpdb;
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	$c = $wpdb->get_charset_collate();
	dbDelta( 'CREATE TABLE ' . ej_push_t( 'subs' ) . " (
		id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
		ep_hash char(40) NOT NULL,
		endpoint text NOT NULL,
		browser varchar(40) NOT NULL DEFAULT '',
		device varchar(20) NOT NULL DEFAULT '',
		os varchar(30) NOT NULL DEFAULT '',
		lang varchar(20) NOT NULL DEFAULT '',
		country varchar(4) NOT NULL DEFAULT '',
		page varchar(255) NOT NULL DEFAULT '',
		created datetime NOT NULL,
		last_msg bigint(20) unsigned NOT NULL DEFAULT 0,
		last_sent datetime NULL,
		last_click datetime NULL,
		clicks int(11) NOT NULL DEFAULT 0,
		active tinyint(1) NOT NULL DEFAULT 1,
		ended datetime NULL,
		PRIMARY KEY  (id),
		UNIQUE KEY ep_hash (ep_hash),
		KEY active (active)
	) $c;" );
	dbDelta( 'CREATE TABLE ' . ej_push_t( 'msgs' ) . " (
		id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
		title varchar(200) NOT NULL,
		body varchar(400) NOT NULL DEFAULT '',
		url varchar(255) NOT NULL,
		image varchar(255) NOT NULL DEFAULT '',
		source varchar(20) NOT NULL DEFAULT 'auto',
		created datetime NOT NULL,
		targets int(11) NOT NULL DEFAULT 0,
		sent int(11) NOT NULL DEFAULT 0,
		failed int(11) NOT NULL DEFAULT 0,
		shown int(11) NOT NULL DEFAULT 0,
		clicks int(11) NOT NULL DEFAULT 0,
		done tinyint(1) NOT NULL DEFAULT 0,
		PRIMARY KEY  (id)
	) $c;" );
	update_option( 'ej_push_db', EJ_PUSH_DB );
} );

/* ---------- VAPID ---------- */
function ej_push_b64( $s ) { return rtrim( strtr( base64_encode( $s ), '+/', '-_' ), '=' ); }

function ej_push_keys() {
	$k = get_option( 'ej_push_vapid' );
	if ( is_array( $k ) && ! empty( $k['pem'] ) ) { return $k; }
	$res = openssl_pkey_new( array( 'curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC ) );
	if ( ! $res ) { return null; }
	openssl_pkey_export( $res, $pem );
	$d   = openssl_pkey_get_details( $res );
	$pub = "\x04" . str_pad( $d['ec']['x'], 32, "\0", STR_PAD_LEFT ) . str_pad( $d['ec']['y'], 32, "\0", STR_PAD_LEFT );
	$k   = array( 'pem' => $pem, 'pub' => ej_push_b64( $pub ) );
	update_option( 'ej_push_vapid', $k, false );
	return $k;
}

function ej_push_der2raw( $der ) { // ECDSA DER signature -> 64-byte r||s (JOSE)
	$o = ( ord( $der[1] ) & 0x80 ) ? 2 + ( ord( $der[1] ) & 0x7f ) : 2; // skip SEQUENCE header
	$rl = ord( $der[ $o + 1 ] ); $r = substr( $der, $o + 2, $rl ); $o += 2 + $rl;
	$sl = ord( $der[ $o + 1 ] ); $s = substr( $der, $o + 2, $sl );
	$fix = function ( $x ) { return str_pad( ltrim( $x, "\0" ), 32, "\0", STR_PAD_LEFT ); };
	return $fix( $r ) . $fix( $s );
}

function ej_push_vapid_header( $endpoint ) {
	static $cache = array();
	$p   = wp_parse_url( $endpoint );
	$aud = $p['scheme'] . '://' . $p['host'];
	if ( isset( $cache[ $aud ] ) ) { return $cache[ $aud ]; }
	$k   = ej_push_keys();
	$jwt = ej_push_b64( '{"typ":"JWT","alg":"ES256"}' ) . '.' . ej_push_b64( wp_json_encode( array(
		'aud' => $aud, 'exp' => time() + 12 * 3600, 'sub' => 'mailto:' . get_option( 'admin_email' ),
	) ) );
	openssl_sign( $jwt, $der, $k['pem'], OPENSSL_ALGO_SHA256 );
	return $cache[ $aud ] = 'vapid t=' . $jwt . '.' . ej_push_b64( ej_push_der2raw( $der ) ) . ', k=' . $k['pub'];
}

/* ---------- sending ---------- */
function ej_push_create( $title, $body, $url, $image = '', $source = 'auto' ) {
	global $wpdb;
	$wpdb->insert( ej_push_t( 'msgs' ), array(
		'title' => mb_substr( $title, 0, 200 ), 'body' => mb_substr( $body, 0, 400 ), 'url' => esc_url_raw( $url ), 'image' => esc_url_raw( $image ),
		'source' => $source, 'created' => current_time( 'mysql', true ),
		'targets' => (int) $wpdb->get_var( 'SELECT COUNT(*) FROM ' . ej_push_t( 'subs' ) . ' WHERE active=1' ),
	) );
	$id = (int) $wpdb->insert_id;
	ej_push_deliver( $id );
	return $id;
}

// sends message $id to up to 400 subscribers that have not received it yet; the rest go in the next cron run
function ej_push_deliver( $id ) {
	global $wpdb;
	$subs = $wpdb->get_results( $wpdb->prepare( 'SELECT id, endpoint FROM ' . ej_push_t( 'subs' ) . ' WHERE active=1 AND last_msg < %d ORDER BY id LIMIT 400', $id ) );
	if ( ! $subs ) { $wpdb->update( ej_push_t( 'msgs' ), array( 'done' => 1 ), array( 'id' => $id ) ); return; }
	$ok = $bad = 0;
	foreach ( array_chunk( $subs, 40 ) as $chunk ) {
		$mh = curl_multi_init(); $hs = array();
		foreach ( $chunk as $s ) {
			$h = curl_init( $s->endpoint );
			curl_setopt_array( $h, array( CURLOPT_POST => true, CURLOPT_POSTFIELDS => '', CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
				CURLOPT_HTTPHEADER => array( 'TTL: 86400', 'Urgency: normal', 'Content-Length: 0', 'Authorization: ' . ej_push_vapid_header( $s->endpoint ) ) ) );
			curl_multi_add_handle( $mh, $h ); $hs[ $s->id ] = $h;
		}
		do { $st = curl_multi_exec( $mh, $run ); if ( $run ) { curl_multi_select( $mh, 1 ); } } while ( $run && CURLM_OK === $st );
		foreach ( $hs as $sid => $h ) {
			$code = (int) curl_getinfo( $h, CURLINFO_HTTP_CODE );
			if ( $code >= 200 && $code < 300 ) {
				$ok++;
				$wpdb->update( ej_push_t( 'subs' ), array( 'last_msg' => $id, 'last_sent' => current_time( 'mysql', true ) ), array( 'id' => $sid ) );
			} else {
				$bad++;
				$upd = array( 'last_msg' => $id );
				if ( in_array( $code, array( 403, 404, 410 ), true ) ) { $upd += array( 'active' => 0, 'ended' => current_time( 'mysql', true ) ); } // subscription expired / blocked
				$wpdb->update( ej_push_t( 'subs' ), $upd, array( 'id' => $sid ) );
			}
			curl_multi_remove_handle( $mh, $h ); curl_close( $h );
		}
		curl_multi_close( $mh );
	}
	$wpdb->query( $wpdb->prepare( 'UPDATE ' . ej_push_t( 'msgs' ) . ' SET sent=sent+%d, failed=failed+%d WHERE id=%d', $ok, $bad, $id ) );
	if ( count( $subs ) < 400 ) { $wpdb->update( ej_push_t( 'msgs' ), array( 'done' => 1 ), array( 'id' => $id ) ); }
}

/* ---------- automatic alerts for new posts (queued, bundled, rate-limited) ---------- */
add_action( 'transition_post_status', function ( $new, $old, $post ) {
	if ( 'publish' !== $new || 'publish' === $old || ! isset( EJ_PUSH_TYPES[ $post->post_type ] ) ) { return; }
	if ( strtotime( $post->post_date_gmt . ' UTC' ) < time() - 2 * DAY_IN_SECONDS ) { return; } // old/back-dated posts are not news
	if ( ! get_option( 'ej_push_auto', 1 ) ) { return; }
	$q   = get_option( 'ej_push_queue', array() );
	$q[] = $post->ID;
	update_option( 'ej_push_queue', array_values( array_unique( $q ) ), false );
}, 10, 3 );

add_filter( 'cron_schedules', function ( $s ) { $s['ej_15min'] = array( 'interval' => 900, 'display' => 'Every 15 minutes' ); return $s; } );
add_action( 'init', function () { if ( ! wp_next_scheduled( 'ej_push_cron' ) ) { wp_schedule_event( time() + 60, 'ej_15min', 'ej_push_cron' ); } } );

add_action( 'ej_push_cron', function () {
	global $wpdb;
	// finish messages still being delivered (large lists)
	foreach ( $wpdb->get_col( 'SELECT id FROM ' . ej_push_t( 'msgs' ) . ' WHERE done=0 ORDER BY id LIMIT 3' ) as $id ) { ej_push_deliver( (int) $id ); }
	$q = array_values( array_filter( get_option( 'ej_push_queue', array() ), function ( $id ) { return 'publish' === get_post_status( $id ); } ) );
	if ( ! $q ) { update_option( 'ej_push_queue', array(), false ); return; }
	$h = (int) wp_date( 'G' );                                         // site time (IST)
	if ( $h < 7 || $h >= 22 ) { return; }                              // no pushes at night
	$last = (int) get_option( 'ej_push_last', 0 );
	if ( time() - $last < 90 * MINUTE_IN_SECONDS ) { return; }         // at most one push every 90 minutes
	$today = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM ' . ej_push_t( 'msgs' ) . " WHERE source='auto' AND created >= %s", gmdate( 'Y-m-d H:i:s', time() - DAY_IN_SECONDS ) ) );
	if ( $today >= 6 ) { return; }                                     // at most 6 auto pushes a day
	update_option( 'ej_push_queue', array(), false );
	update_option( 'ej_push_last', time(), false );
	if ( 1 === count( $q ) ) {
		$p = get_post( $q[0] );
		ej_push_create( '🔔 ' . wp_strip_all_tags( get_the_title( $p ) ), 'Tap to read eligibility, dates and how to apply – Employment Junction',
			get_permalink( $p ), get_the_post_thumbnail_url( $p, 'large' ) ?: '' );
		return;
	}
	$jobs  = array_values( array_filter( $q, function ( $id ) { return 'ej_job' === get_post_type( $id ); } ) );
	$first = get_post( $jobs ? $jobs[0] : $q[0] );
	$names = array();
	foreach ( array_slice( $jobs ? $jobs : $q, 0, 3 ) as $id ) { $names[] = preg_replace( '/\s+(Recruitment|Result|Admit Card|Answer Key).*$/i', '', wp_strip_all_tags( get_the_title( $id ) ) ); }
	$counts = array();
	foreach ( $q as $id ) { $t = EJ_PUSH_TYPES[ get_post_type( $id ) ] ?? 'updates'; $counts[ $t ] = ( $counts[ $t ] ?? 0 ) + 1; }
	$parts = array(); foreach ( $counts as $t => $n ) { $parts[] = $n . ' ' . ( 1 === $n ? rtrim( $t, 's' ) : $t ); }
	ej_push_create( '🆕 ' . count( $q ) . ' new updates: ' . implode( ', ', $parts ), implode( ' • ', $names ) . ' – tap to see all',
		$jobs ? home_url( '/jobs/' ) : get_permalink( $first ), get_the_post_thumbnail_url( $first, 'large' ) ?: '' );
} );

function ej_push_ep( $v ) { $v = trim( (string) $v ); return preg_match( '#^https://[^\s"<>\\]{10,900}$#', $v ) ? $v : ''; }

/* ---------- public endpoints (subscribe / message for the service worker / events) ---------- */
add_action( 'rest_api_init', function () {
	$pub = '__return_true';
	register_rest_route( 'ej/v1', '/push/subscribe', array( 'methods' => 'POST', 'permission_callback' => $pub, 'callback' => function ( $r ) {
		global $wpdb;
		$ep = ej_push_ep( $r->get_param( 'endpoint' ) );
		if ( ! preg_match( '#^https://[a-z0-9.-]+(\.googleapis\.com|\.mozilla\.(com|org)|\.push\.apple\.com|\.notify\.windows\.com)/#i', $ep ) ) { return new WP_Error( 'bad', 'bad endpoint', array( 'status' => 400 ) ); }
		$ua  = (string) ( $_SERVER['HTTP_USER_AGENT'] ?? '' );
		$br  = preg_match( '/Edg\//', $ua ) ? 'Edge' : ( preg_match( '/SamsungBrowser/', $ua ) ? 'Samsung Internet' : ( preg_match( '/OPR\/|Opera/', $ua ) ? 'Opera' : ( preg_match( '/Firefox/', $ua ) ? 'Firefox' : ( preg_match( '/Chrome/', $ua ) ? 'Chrome' : ( preg_match( '/Safari/', $ua ) ? 'Safari' : 'Other' ) ) ) ) );
		$os  = preg_match( '/Android/', $ua ) ? 'Android' : ( preg_match( '/iPhone|iPad/', $ua ) ? 'iOS' : ( preg_match( '/Windows/', $ua ) ? 'Windows' : ( preg_match( '/Mac OS/', $ua ) ? 'macOS' : ( preg_match( '/Linux/', $ua ) ? 'Linux' : 'Other' ) ) ) );
		$row = array( 'endpoint' => $ep, 'browser' => $br, 'os' => $os, 'device' => preg_match( '/Mobile|Android|iPhone/', $ua ) ? 'Mobile' : 'Desktop',
			'lang' => substr( sanitize_text_field( (string) $r->get_param( 'lang' ) ), 0, 20 ), 'country' => substr( sanitize_text_field( $_SERVER['HTTP_CF_IPCOUNTRY'] ?? '' ), 0, 4 ),
			'page' => substr( esc_url_raw( (string) $r->get_param( 'page' ) ), 0, 255 ), 'active' => 1, 'ended' => null );
		$hash = sha1( $ep );
		$id   = $wpdb->get_var( $wpdb->prepare( 'SELECT id FROM ' . ej_push_t( 'subs' ) . ' WHERE ep_hash=%s', $hash ) );
		if ( $id ) { $wpdb->update( ej_push_t( 'subs' ), $row, array( 'id' => $id ) ); }
		else {
			$last = (int) $wpdb->get_var( 'SELECT MAX(id) FROM ' . ej_push_t( 'msgs' ) ); // new subscribers start from now (no old messages)
			$wpdb->insert( ej_push_t( 'subs' ), $row + array( 'ep_hash' => $hash, 'created' => current_time( 'mysql', true ), 'last_msg' => $last ) );
		}
		return array( 'ok' => true );
	} ) );
	register_rest_route( 'ej/v1', '/push/unsubscribe', array( 'methods' => 'POST', 'permission_callback' => $pub, 'callback' => function ( $r ) {
		global $wpdb;
		$wpdb->update( ej_push_t( 'subs' ), array( 'active' => 0, 'ended' => current_time( 'mysql', true ) ), array( 'ep_hash' => sha1( ej_push_ep( $r->get_param( 'endpoint' ) ) ) ) );
		return array( 'ok' => true );
	} ) );
	register_rest_route( 'ej/v1', '/push/latest', array( 'methods' => 'GET', 'permission_callback' => $pub, 'callback' => function ( $r ) {
		global $wpdb;
		$sub = $wpdb->get_row( $wpdb->prepare( 'SELECT id, last_msg FROM ' . ej_push_t( 'subs' ) . ' WHERE ep_hash=%s', sha1( ej_push_ep( $r->get_param( 'ep' ) ) ) ) );
		$mid = $sub && $sub->last_msg ? (int) $sub->last_msg : (int) $wpdb->get_var( 'SELECT MAX(id) FROM ' . ej_push_t( 'msgs' ) );
		$m   = $wpdb->get_row( $wpdb->prepare( 'SELECT id,title,body,url,image FROM ' . ej_push_t( 'msgs' ) . ' WHERE id=%d', $mid ) );
		if ( ! $m ) { return array( 'title' => 'Employment Junction', 'body' => 'New Sarkari Naukri updates', 'url' => home_url( '/' ), 'id' => 0 ); }
		$wpdb->query( $wpdb->prepare( 'UPDATE ' . ej_push_t( 'msgs' ) . ' SET shown=shown+1 WHERE id=%d', $m->id ) );
		$m->url = add_query_arg( array( 'utm_source' => 'web_push', 'utm_medium' => 'push', 'utm_campaign' => 'msg' . $m->id ), $m->url );
		$m->sub = $sub ? (int) $sub->id : 0;
		$res = rest_ensure_response( $m ); $res->header( 'Cache-Control', 'no-store' ); return $res;
	} ) );
	register_rest_route( 'ej/v1', '/push/click', array( 'methods' => 'POST', 'permission_callback' => $pub, 'callback' => function ( $r ) {
		global $wpdb;
		$mid = (int) $r->get_param( 'id' ); $sid = (int) $r->get_param( 'sub' );
		if ( $mid ) { $wpdb->query( $wpdb->prepare( 'UPDATE ' . ej_push_t( 'msgs' ) . ' SET clicks=clicks+1 WHERE id=%d', $mid ) ); }
		if ( $sid ) { $wpdb->query( $wpdb->prepare( 'UPDATE ' . ej_push_t( 'subs' ) . ' SET clicks=clicks+1, last_click=%s WHERE id=%d', current_time( 'mysql', true ), $sid ) ); }
		return array( 'ok' => true );
	} ) );
} );

/* ---------- service worker at /ej-push-sw.js (root scope) ---------- */
add_action( 'parse_request', function () {
	if ( '/ej-push-sw.js' !== wp_parse_url( $_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH ) ) { return; }
	header( 'Content-Type: application/javascript; charset=utf-8' );
	header( 'Service-Worker-Allowed: /' );
	header( 'Cache-Control: no-cache' );
	$api  = esc_url_raw( rest_url( 'ej/v1/push/' ) );
	$icon = esc_url_raw( content_url( 'uploads/ej-brand/ej-news-logo-square.png' ) );
	echo "const API='$api',ICON='$icon';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{e.waitUntil((async()=>{let m={title:'Employment Junction',body:'New Sarkari Naukri update',url:'/'};
try{const s=await self.registration.pushManager.getSubscription();const r=await fetch(API+'latest?ep='+encodeURIComponent(s?s.endpoint:''),{cache:'no-store'});m=await r.json();}catch(x){}
const o={body:m.body||'',icon:ICON,badge:ICON,data:{url:m.url||'/',id:m.id||0,sub:m.sub||0},tag:'ej-'+(m.id||0),requireInteraction:false};if(m.image)o.image=m.image;
return self.registration.showNotification(m.title||'Employment Junction',o);})());});
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{};e.waitUntil(Promise.all([
fetch(API+'click',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:d.id,sub:d.sub})}).catch(()=>{}),
clients.openWindow(d.url||'/')]));});
self.addEventListener('pushsubscriptionchange',e=>{e.waitUntil(self.registration.pushManager.subscribe(e.oldSubscription.options).then(s=>fetch(API+'subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:s.endpoint,page:'renew'})})));});
";
	exit;
}, 0 );

/* ---------- front end: bell + soft prompt ---------- */
add_action( 'wp_footer', function () {
	if ( is_admin() ) { return; }
	$k = ej_push_keys();
	if ( ! $k ) { return; }
	?>
<style id="ej-push-css">
#ejp-bell{position:fixed;left:14px;bottom:76px;z-index:9990;width:46px;height:46px;border-radius:50%;border:0;background:linear-gradient(135deg,#ff7a18,#ff3d54);color:#fff;font-size:22px;line-height:46px;box-shadow:0 6px 18px rgba(255,61,84,.35);cursor:pointer;display:none;padding:0}
#ejp-bell::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #ff7a18;animation:ejp 2s infinite}
@keyframes ejp{0%{transform:scale(1);opacity:.8}100%{transform:scale(1.5);opacity:0}}
#ejp-card{position:fixed;left:12px;right:12px;bottom:14px;z-index:9991;max-width:380px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 12px 40px rgba(15,23,42,.25);padding:16px 16px 14px;display:none;font-family:inherit;box-sizing:border-box}
#ejp-card b{display:block;font-size:16px;color:#0f2b5b;margin:0 0 4px}
#ejp-card p{margin:0 0 12px;font-size:14px;color:#475569;line-height:1.45}
#ejp-card .r{display:flex;gap:10px}
#ejp-card button{flex:1;border:0;border-radius:10px;padding:11px 8px;font-size:15px;font-weight:700;cursor:pointer}
#ejp-yes{background:linear-gradient(135deg,#ff7a18,#ff3d54);color:#fff}
#ejp-no{background:#f1f5f9;color:#334155}
#ejp-toast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);z-index:9992;background:#0f2b5b;color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;display:none;max-width:calc(100% - 32px);text-align:center}
</style>
<button id="ejp-bell" aria-label="Get job alerts" title="नौकरी अलर्ट पाएं / Get job alerts">🔔</button>
<div id="ejp-card" role="dialog" aria-label="Job alerts"><b>🔔 Sarkari Naukri Alerts – Free</b><p>नई भर्ती, रिज़ल्ट और एडमिट कार्ड की सूचना सबसे पहले अपने फ़ोन पर पाएं। Get new job, result &amp; admit card alerts instantly.</p><div class="r"><button id="ejp-yes">✅ Allow / हाँ</button><button id="ejp-no">Later</button></div></div>
<div id="ejp-toast"></div>
<script>(function(){
var KEY="<?php echo esc_js( $k['pub'] ); ?>",API="<?php echo esc_js( rest_url( 'ej/v1/push/' ) ); ?>";
if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))return;
var bell=document.getElementById("ejp-bell"),card=document.getElementById("ejp-card"),toast=document.getElementById("ejp-toast");
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function say(t){toast.textContent=t;toast.style.display="block";setTimeout(function(){toast.style.display="none"},4000)}
function key(b){var p="=".repeat((4-b.length%4)%4),s=atob((b+p).replace(/-/g,"+").replace(/_/g,"/")),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
function ga(n){try{window.gtag&&gtag("event",n)}catch(e){}}
function send(s){return fetch(API+"subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({endpoint:s.endpoint,page:location.pathname,lang:navigator.language||""})})}
function subscribe(){card.style.display="none";
 Notification.requestPermission().then(function(p){
  if(p!=="granted"){bell.style.display="none";ls("ejp_no",Date.now());if(p==="denied")say("Notifications blocked – browser settings में allow करें");return}
  return navigator.serviceWorker.register("/ej-push-sw.js",{scope:"/"}).then(function(){return navigator.serviceWorker.ready}).then(function(r){
   return r.pushManager.getSubscription().then(function(s){return s||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(KEY)})})
  }).then(function(s){return send(s)}).then(function(){bell.style.display="none";ls("ejp_on","1");ga("push_subscribe");say("✅ Done! अब आपको नई सरकारी नौकरी की सूचना मिलेगी")})
 }).catch(function(){say("Sorry, could not turn on alerts in this browser")})}
bell.onclick=subscribe;document.getElementById("ejp-yes").onclick=subscribe;
document.getElementById("ejp-no").onclick=function(){card.style.display="none";ls("ejp_no",Date.now());ga("push_prompt_later")};
if(Notification.permission==="denied")return;
navigator.serviceWorker.getRegistration("/").then(function(r){return r&&r.pushManager.getSubscription()}).then(function(s){
 if(s&&Notification.permission==="granted"){send(s);return} // already subscribed: keep record fresh
 bell.style.display="block";
 var later=+ls("ejp_no")||0;if(Date.now()-later<3*864e5)return;
 var shown=false;function show(){if(shown)return;shown=true;card.style.display="block";bell.style.display="none";ga("push_prompt_shown")}
 setTimeout(show,25000);addEventListener("scroll",function(){if(scrollY>document.body.scrollHeight*.4)show()},{passive:true});
}).catch(function(){});
})();</script>
	<?php
}, 50 );

/* ---------- admin: 🔔 Push Alerts ---------- */
add_action( 'admin_menu', function () {
	add_menu_page( 'Push Alerts', 'Push Alerts', 'manage_options', 'ej-push', 'ej_push_admin', 'dashicons-bell', 3 );
} );

function ej_push_admin() {
	global $wpdb;
	if ( ! current_user_can( 'manage_options' ) ) { return; }
	$S = ej_push_t( 'subs' ); $M = ej_push_t( 'msgs' ); $note = '';
	if ( isset( $_POST['ejp_nonce'] ) && wp_verify_nonce( $_POST['ejp_nonce'], 'ejp' ) ) {
		if ( isset( $_POST['ejp_send'] ) && ! empty( $_POST['title'] ) && ! empty( $_POST['url'] ) ) {
			$id   = ej_push_create( sanitize_text_field( wp_unslash( $_POST['title'] ) ), sanitize_text_field( wp_unslash( $_POST['body'] ?? '' ) ), esc_url_raw( wp_unslash( $_POST['url'] ) ), esc_url_raw( wp_unslash( $_POST['image'] ?? '' ) ), 'manual' );
			$m    = $wpdb->get_row( $wpdb->prepare( "SELECT sent, failed FROM $M WHERE id=%d", $id ) );
			$note = "✅ Sent to {$m->sent} subscribers" . ( $m->failed ? " ({$m->failed} expired/failed)" : '' );
		}
		if ( isset( $_POST['ejp_auto'] ) ) { update_option( 'ej_push_auto', (int) $_POST['ejp_auto'] ); $note = 'Saved.'; }
	}
	$active  = (int) $wpdb->get_var( "SELECT COUNT(*) FROM $S WHERE active=1" );
	$ended   = (int) $wpdb->get_var( "SELECT COUNT(*) FROM $S WHERE active=0" );
	$today   = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM $S WHERE created >= %s", gmdate( 'Y-m-d H:i:s', time() - DAY_IN_SECONDS ) ) );
	$week    = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM $S WHERE created >= %s", gmdate( 'Y-m-d H:i:s', time() - 7 * DAY_IN_SECONDS ) ) );
	$tot     = $wpdb->get_row( "SELECT COUNT(*) n, COALESCE(SUM(sent),0) sent, COALESCE(SUM(shown),0) shown, COALESCE(SUM(clicks),0) clicks FROM $M" );
	$ctr     = $tot->shown ? round( 100 * $tot->clicks / $tot->shown, 1 ) : 0;
	$card    = function ( $n, $l, $c = '#0f2b5b' ) { return "<div style='background:#fff;border:1px solid #dcdcde;border-radius:10px;padding:14px 18px;min-width:140px'><div style='font-size:26px;font-weight:700;color:$c'>$n</div><div style='color:#50575e'>$l</div></div>"; };
	$q       = get_option( 'ej_push_queue', array() );
	echo '<div class="wrap"><h1>🔔 Push Alerts</h1>';
	if ( $note ) { echo '<div class="notice notice-success"><p><b>' . esc_html( $note ) . '</b></p></div>'; }
	echo "<div style='display:flex;gap:12px;flex-wrap:wrap;margin:14px 0'>" . $card( $active, 'Active subscribers', '#008a20' ) . $card( $today, 'New in last 24h' ) . $card( $week, 'New in last 7 days' )
		. $card( $ended, 'Unsubscribed / expired', '#b32d2e' ) . $card( (int) $tot->n, 'Notifications sent' ) . $card( (int) $tot->shown, 'Delivered (shown)' ) . $card( (int) $tot->clicks, 'Clicks', '#d63638' ) . $card( $ctr . '%', 'Click rate (CTR)' ) . '</div>';
	echo '<p>Automatic alerts: <b>' . ( get_option( 'ej_push_auto', 1 ) ? 'ON' : 'OFF' ) . '</b> – new jobs, results, admit cards and answer keys are bundled into one alert at most every 90 minutes, max 6 a day, never between 10 pm and 7 am. Waiting in queue: <b>' . count( $q ) . '</b></p>';
	echo '<form method="post" style="margin:0 0 18px">' . wp_nonce_field( 'ejp', 'ejp_nonce', true, false ) . '<input type="hidden" name="ejp_auto" value="' . ( get_option( 'ej_push_auto', 1 ) ? 0 : 1 ) . '"><button class="button">' . ( get_option( 'ej_push_auto', 1 ) ? 'Turn automatic alerts OFF' : 'Turn automatic alerts ON' ) . '</button></form>';
	echo '<h2>Send a notification now</h2><form method="post" style="background:#fff;border:1px solid #dcdcde;border-radius:10px;padding:14px;max-width:720px">' . wp_nonce_field( 'ejp', 'ejp_nonce', true, false )
		. '<p><label>Title<br><input name="title" class="regular-text" style="width:100%" maxlength="120" required placeholder="🔔 SSC GD 2027 Notification Out – 50,000+ Posts"></label></p>'
		. '<p><label>Message<br><input name="body" style="width:100%" maxlength="200" placeholder="Apply online from 10 Dec. Check eligibility & last date"></label></p>'
		. '<p><label>Link (page to open)<br><input name="url" type="url" style="width:100%" required placeholder="https://employmentjunction.in/jobs/..."></label></p>'
		. '<p><label>Image URL (optional)<br><input name="image" type="url" style="width:100%"></label></p>'
		. '<p><button class="button button-primary" name="ejp_send" value="1" onclick="return confirm(\'Send to all ' . $active . ' subscribers?\')">Send to all ' . $active . ' subscribers</button></p></form>';
	echo '<h2>Notifications</h2><table class="widefat striped"><thead><tr><th>Date (IST)</th><th>Title</th><th>Type</th><th>Sent</th><th>Delivered</th><th>Clicks</th><th>CTR</th><th>Failed</th></tr></thead><tbody>';
	foreach ( $wpdb->get_results( "SELECT * FROM $M ORDER BY id DESC LIMIT 50" ) as $m ) {
		$c = $m->shown ? round( 100 * $m->clicks / $m->shown, 1 ) . '%' : '–';
		echo '<tr><td>' . esc_html( get_date_from_gmt( $m->created, 'd M, h:i A' ) ) . '</td><td><a href="' . esc_url( $m->url ) . '" target="_blank">' . esc_html( $m->title ) . '</a><br><small>' . esc_html( $m->body ) . '</small></td><td>' . esc_html( $m->source ) . '</td><td>' . (int) $m->sent . '</td><td>' . (int) $m->shown . '</td><td><b>' . (int) $m->clicks . '</b></td><td>' . $c . '</td><td>' . (int) $m->failed . '</td></tr>';
	}
	echo '</tbody></table>';
	$pg  = max( 1, (int) ( $_GET['p'] ?? 1 ) );
	$all = $active + $ended;
	echo '<h2 style="margin-top:24px">Subscribers (' . $all . ')</h2><p>Subscribers are anonymous – the browser does not share name, phone or email. You see device, browser, country, the page where they subscribed and their clicks.</p>';
	$by = function ( $col ) use ( $wpdb, $S ) { $o = array(); foreach ( $wpdb->get_results( "SELECT $col k, COUNT(*) n FROM $S WHERE active=1 GROUP BY $col ORDER BY n DESC LIMIT 6" ) as $r ) { $o[] = esc_html( ( $r->k ?: '?' ) . ': ' . $r->n ); } return implode( ' · ', $o ); };
	echo '<p><b>Devices:</b> ' . $by( 'device' ) . ' &nbsp; <b>Browsers:</b> ' . $by( 'browser' ) . ' &nbsp; <b>Countries:</b> ' . $by( 'country' ) . '</p>';
	echo '<table class="widefat striped"><thead><tr><th>#</th><th>Subscribed (IST)</th><th>Status</th><th>Device</th><th>Browser / OS</th><th>Country</th><th>Language</th><th>Subscribed on page</th><th>Clicks</th><th>Last click</th></tr></thead><tbody>';
	foreach ( $wpdb->get_results( $wpdb->prepare( "SELECT * FROM $S ORDER BY id DESC LIMIT 50 OFFSET %d", ( $pg - 1 ) * 50 ) ) as $s ) {
		echo '<tr><td>' . (int) $s->id . '</td><td>' . esc_html( get_date_from_gmt( $s->created, 'd M Y, h:i A' ) ) . '</td><td>' . ( $s->active ? '<span style="color:#008a20">● Active</span>' : '<span style="color:#b32d2e">○ Ended</span>' ) . '</td><td>' . esc_html( $s->device ) . '</td><td>' . esc_html( $s->browser . ' / ' . $s->os ) . '</td><td>' . esc_html( $s->country ) . '</td><td>' . esc_html( $s->lang ) . '</td><td>' . esc_html( $s->page ) . '</td><td>' . (int) $s->clicks . '</td><td>' . ( $s->last_click ? esc_html( get_date_from_gmt( $s->last_click, 'd M, h:i A' ) ) : '–' ) . '</td></tr>';
	}
	echo '</tbody></table>';
	if ( $all > $pg * 50 ) { echo '<p><a class="button" href="' . esc_url( add_query_arg( 'p', $pg + 1 ) ) . '">Next 50 →</a></p>'; }
	echo '</div>';
}

// admin-only REST summary (used by the engine for reports)
add_action( 'rest_api_init', function () {
	register_rest_route( 'ej/v1', '/push/stats', array( 'methods' => 'GET', 'permission_callback' => function () { return current_user_can( 'manage_options' ); }, 'callback' => function () {
		global $wpdb; $S = ej_push_t( 'subs' ); $M = ej_push_t( 'msgs' );
		return array( 'active' => (int) $wpdb->get_var( "SELECT COUNT(*) FROM $S WHERE active=1" ), 'ended' => (int) $wpdb->get_var( "SELECT COUNT(*) FROM $S WHERE active=0" ),
			'queue' => get_option( 'ej_push_queue', array() ), 'vapid' => (bool) ej_push_keys(), 'msgs' => $wpdb->get_results( "SELECT id,title,source,created,targets,sent,failed,shown,clicks FROM $M ORDER BY id DESC LIMIT 10" ) );
	} ) );
} );
