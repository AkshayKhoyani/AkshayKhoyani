<?php
/**
 * Plugin Name: EJ Share & Refer
 * Description: Turns readers into promoters. On every job / result / admit card / answer key / syllabus / exam page:
 * a "send this to a friend who needs it" strip near the top and a share box at the end (WhatsApp, Telegram,
 * Facebook, copy link, phone share sheet). On mock tests: "Challenge your friends" after the score. Every shared
 * link carries ?utm_source=<channel>&utm_medium=share so visits from shares are counted. Admin page "Shares".
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const EJ_SHARE_TYPES = array( 'ej_job', 'ej_result', 'ej_admit_card', 'ej_answer_key', 'ej_syllabus', 'ej_schedule', 'ej_exam', 'ej_test', 'post' );

function ej_share_kind( $pt ) {
	return array( 'ej_job' => 'job', 'ej_result' => 'result', 'ej_admit_card' => 'admit', 'ej_answer_key' => 'key', 'ej_syllabus' => 'syllabus', 'ej_schedule' => 'date', 'ej_exam' => 'exam', 'ej_test' => 'test' )[ $pt ] ?? 'post';
}

function ej_share_text( $kind, $title ) {
	$t = wp_strip_all_tags( html_entity_decode( $title ) );
	$m = array(
		'job'      => "🔔 *$t*\n\nयोग्यता, आयु सीमा, सैलरी, लास्ट डेट और Apply link – पूरी जानकारी यहाँ 👇",
		'result'   => "📢 *$t*\n\nरिज़ल्ट / मेरिट लिस्ट PDF और चेक करने का तरीका 👇",
		'admit'    => "🎫 *$t*\n\nएडमिट कार्ड डाउनलोड लिंक और एग्ज़ाम डेट 👇",
		'key'      => "🔑 *$t*\n\nआंसर की और objection लिंक 👇",
		'syllabus' => "📚 *$t*\n\nपूरा सिलेबस और एग्ज़ाम पैटर्न 👇",
		'date'     => "📅 *$t*\n\nएग्ज़ाम डेट और शेड्यूल 👇",
		'exam'     => "🎯 *$t*\n\nसिलेबस, पैटर्न, बेस्ट बुक्स और फ्री मॉक टेस्ट 👇",
		'test'     => "🎯 *$t*\n\nफ्री मॉक टेस्ट – असली एग्ज़ाम जैसा, तुरंत रिज़ल्ट 👇",
	);
	return ( $m[ $kind ] ?? "📌 *$t* 👇" );
}

add_filter( 'the_content', function ( $c ) {
	static $done = false;
	if ( $done || ! is_singular( EJ_SHARE_TYPES ) || is_feed() || get_the_ID() !== get_queried_object_id() ) { return $c; }
	$done = true;
	$kind = ej_share_kind( get_post_type() );
	$data = ' data-ejs-kind="' . esc_attr( $kind ) . '" data-ejs-text="' . esc_attr( ej_share_text( $kind, get_the_title() ) ) . '"';
	$who  = array( 'job' => 'जिन दोस्तों को नौकरी चाहिए', 'result' => 'जिन्होंने यह एग्ज़ाम दिया था', 'admit' => 'जिनका यह एग्ज़ाम है', 'key' => 'जिन्होंने यह एग्ज़ाम दिया था',
		'test' => 'जो इसी एग्ज़ाम की तैयारी कर रहे हैं', 'exam' => 'जो इसकी तैयारी कर रहे हैं' )[ $kind ] ?? 'जिन्हें इसकी ज़रूरत है';
	$btns = '<button class="ejs-b wa" data-ch="whatsapp">WhatsApp</button><button class="ejs-b tg" data-ch="telegram">Telegram</button>'
		. '<button class="ejs-b fb" data-ch="facebook">Facebook</button><button class="ejs-b cp" data-ch="copy">🔗 Copy link</button><button class="ejs-b mo" data-ch="native">📤 More</button>';
	$top = '<div class="ejs ejs-top"' . $data . '><span class="ejs-t">📲 <b>उन्हें भेजें ' . esc_html( $who ) . '</b> – एक शेयर किसी की नौकरी लगवा सकता है</span>'
		. '<div class="ejs-r"><button class="ejs-b wa" data-ch="whatsapp">WhatsApp पर भेजें</button><button class="ejs-b cp" data-ch="copy">🔗</button><button class="ejs-b mo" data-ch="native">📤</button></div></div>';
	$end = '<div class="ejs ejs-end"' . $data . '><b class="ejs-h">🤝 यह जानकारी काम की लगी?</b><p>अपने दोस्तों, परिवार और स्टडी ग्रुप में शेयर करें – हर दिन की सरकारी नौकरी, रिज़ल्ट और एडमिट कार्ड की सही जानकारी, बिल्कुल फ्री।</p><div class="ejs-r">' . $btns . '</div></div>';
	if ( 'ej_test' !== get_post_type() && preg_match( '~</p>~i', $c, $m, PREG_OFFSET_CAPTURE ) ) {
		$c = substr_replace( $c, $top, $m[0][1] + 4, 0 );
	}
	return $c . $end;
}, 30 );

add_action( 'wp_head', function () {
	if ( is_admin() ) { return; }
	echo '<style id="ej-share-css">.ejs{border-radius:14px;margin:18px 0;box-sizing:border-box;max-width:100%}.ejs-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;background:#ecfdf3;border:1px solid #b7ebc9;padding:10px 12px}'
		. '.ejs-t{flex:1 1 220px;font-size:14px;color:#14532d;line-height:1.4}.ejs-r{display:flex;flex-wrap:wrap;gap:8px}.ejs-b{border:0;border-radius:10px;padding:9px 13px;font-size:14px;font-weight:700;cursor:pointer;line-height:1.1;color:#fff}'
		. '.ejs-b.wa{background:#25d366}.ejs-b.tg{background:#229ed9}.ejs-b.fb{background:#1877f2}.ejs-b.cp,.ejs-b.mo{background:#e2e8f0;color:#1e293b}'
		. '.ejs-end{background:linear-gradient(135deg,#fff7ed,#fef2f2);border:1px solid #fed7aa;padding:16px}.ejs-h{display:block;font-size:17px;color:#9a3412;margin-bottom:4px}.ejs-end p{margin:0 0 12px;font-size:14px;color:#475569}'
		. '.ejs-ch{margin:14px 0;padding:14px;border-radius:14px;background:linear-gradient(135deg,#eef2ff,#fdf4ff);border:1px solid #c7d2fe}.ejs-ch b{display:block;color:#3730a3;font-size:16px;margin-bottom:4px}.ejs-ch p{margin:0 0 10px;font-size:14px;color:#475569}'
		. '#ejs-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#0f2b5b;color:#fff;padding:9px 16px;border-radius:10px;font-size:14px;z-index:9995;display:none}</style>' . "\n";
} );

add_action( 'wp_footer', function () {
	if ( is_admin() ) { return; }
	$api = esc_js( rest_url( 'ej/v1/share/' ) );
	?>
<div id="ejs-toast"></div>
<script id="ej-share-js">(function(){
var API="<?php echo $api; ?>",P=location.pathname;
function q(k){try{return new URLSearchParams(location.search).get(k)}catch(e){return null}}
function link(ch,extra){var u=new URL(location.origin+P);u.searchParams.set("utm_source",ch);u.searchParams.set("utm_medium","share");u.searchParams.set("utm_campaign",extra||"page");return u.toString()}
function hit(t,ch){try{navigator.sendBeacon(API+t,new Blob([JSON.stringify({p:P,ch:ch})],{type:"application/json"}))}catch(e){}}
function toast(m){var t=document.getElementById("ejs-toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},2500)}
function share(ch,text,camp){
 var u=link(ch==="native"?"native":ch,camp),T=text.replace(/\*/g,"");
 try{window.gtag&&gtag("event","share",{method:ch,content_type:camp||"page",item_id:P})}catch(e){}
 hit("hit",ch);
 if(ch==="whatsapp")return open("https://api.whatsapp.com/send?text="+encodeURIComponent(text+"\n"+u),"_blank","noopener");
 if(ch==="telegram")return open("https://t.me/share/url?url="+encodeURIComponent(u)+"&text="+encodeURIComponent(T),"_blank","noopener");
 if(ch==="facebook")return open("https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(u),"_blank","noopener");
 if(ch==="native"&&navigator.share)return navigator.share({title:document.title,text:T,url:u}).catch(function(){});
 var c=T+"\n"+link("copy",camp);
 (navigator.clipboard?navigator.clipboard.writeText(c):Promise.reject()).then(function(){toast("✅ Link copied – अब WhatsApp/Telegram में paste करें")},function(){prompt("Copy this:",c)});
}
document.addEventListener("click",function(e){var b=e.target.closest(".ejs-b");if(!b)return;var box=b.closest("[data-ejs-text]");if(!box)return;e.preventDefault();share(b.dataset.ch,box.dataset.ejsText,box.dataset.ejsCamp||box.dataset.ejsKind)});
// visits that came from a shared link
if(q("utm_medium")==="share"){try{if(!sessionStorage.getItem("ejs_v")){sessionStorage.setItem("ejs_v",1);hit("visit",q("utm_source")||"")}}catch(e){}}
// mock tests: "challenge your friends" under the score
var seen=new WeakSet();new MutationObserver(function(){var wa=document.querySelector(".ejq-wa");if(!wa||seen.has(wa))return;seen.add(wa);
 var ring=document.querySelector(".ejq-ring b"),tot=document.querySelector(".ejq-ring span"),s=ring?ring.textContent:"",t=tot?tot.textContent.replace("/","").trim():"";
 var h1=document.querySelector("h1"),name=h1?h1.textContent.trim():document.title;
 var pct=parseFloat(s)/parseFloat(t)*100,good=pct>=40;
 var text=good?"🏆 मैंने *"+name+"* में "+s+"/"+t+" स्कोर किया! 🎯\nक्या तुम मुझसे ज़्यादा ला सकते हो? फ्री में टेस्ट दो 👇":"🎯 मैंने अभी *"+name+"* दिया – असली एग्ज़ाम जैसा फ्री मॉक टेस्ट, तुरंत रिज़ल्ट और सॉल्यूशन।\nतुम भी दो और बताओ कितना स्कोर आया 👇";
 wa.href="https://api.whatsapp.com/send?text="+encodeURIComponent(text+"\n"+link("whatsapp","challenge"));
 wa.addEventListener("click",function(){hit("hit","whatsapp");try{window.gtag&&gtag("event","share",{method:"whatsapp",content_type:"challenge",item_id:P})}catch(e){}});
 var d=document.createElement("div");d.className="ejs-ch";d.dataset.ejsText=text;d.dataset.ejsCamp="challenge";
 d.innerHTML=(good?'<b>⚔️ दोस्तों को चैलेंज करो!</b>':'<b>👥 दोस्तों के साथ तैयारी करो!</b>')+'<p>अपना स्कोर भेजो और देखो कौन ज़्यादा नंबर लाता है – साथ में तैयारी करने से सिलेक्शन के चांस बढ़ते हैं।</p><div class="ejs-r"><button class="ejs-b wa" data-ch="whatsapp">WhatsApp</button><button class="ejs-b tg" data-ch="telegram">Telegram</button><button class="ejs-b cp" data-ch="copy">🔗 Copy</button><button class="ejs-b mo" data-ch="native">📤 More</button></div>';
 var act=wa.closest(".ejq-actions");(act||wa).insertAdjacentElement("afterend",d);
}).observe(document.body,{childList:true,subtree:true});
})();</script>
	<?php
}, 60 );

/* ---------- counting (per day, per channel, per page) ---------- */
add_action( 'rest_api_init', function () {
	foreach ( array( 'hit', 'visit' ) as $t ) {
		register_rest_route( 'ej/v1', '/share/' . $t, array( 'methods' => 'POST', 'permission_callback' => '__return_true', 'callback' => function ( $r ) use ( $t ) {
			$b  = json_decode( $r->get_body(), true ) ?: array();
			$ch = preg_replace( '/[^a-z]/', '', strtolower( (string) ( $b['ch'] ?? '' ) ) ) ?: 'other';
			$p  = substr( preg_replace( '#[^a-z0-9/_-]#i', '', (string) ( $b['p'] ?? '' ) ), 0, 150 );
			if ( ! in_array( $ch, array( 'whatsapp', 'telegram', 'facebook', 'copy', 'native', 'other' ), true ) ) { $ch = 'other'; }
			$s = get_option( 'ej_share_stats', array() );
			$d = wp_date( 'Y-m-d' );
			$s['day'][ $d ][ $t ][ $ch ] = ( $s['day'][ $d ][ $t ][ $ch ] ?? 0 ) + 1;
			$s['tot'][ $t ][ $ch ]       = ( $s['tot'][ $t ][ $ch ] ?? 0 ) + 1;
			if ( $p ) { $s['page'][ $p ][ $t ] = ( $s['page'][ $p ][ $t ] ?? 0 ) + 1; }
			if ( count( $s['day'] ?? array() ) > 120 ) { ksort( $s['day'] ); $s['day'] = array_slice( $s['day'], -120, null, true ); }
			if ( count( $s['page'] ?? array() ) > 600 ) { uasort( $s['page'], function ( $a, $b ) { return array_sum( $b ) <=> array_sum( $a ); } ); $s['page'] = array_slice( $s['page'], 0, 500, true ); }
			update_option( 'ej_share_stats', $s, false );
			return array( 'ok' => true );
		} ) );
	}
	register_rest_route( 'ej/v1', '/share/stats', array( 'methods' => 'GET', 'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback' => function () { return get_option( 'ej_share_stats', array() ); } ) );
	register_rest_route( 'ej/v1', '/share/stats', array( 'methods' => 'DELETE', 'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback' => function () { return delete_option( 'ej_share_stats' ); } ) );
} );

add_action( 'admin_menu', function () {
	add_menu_page( 'Shares', 'Shares', 'manage_options', 'ej-shares', function () {
		$s   = get_option( 'ej_share_stats', array() );
		$sum = function ( $a ) { return array_sum( (array) $a ); };
		$hits = $sum( $s['tot']['hit'] ?? array() ); $vis = $sum( $s['tot']['visit'] ?? array() );
		$card = function ( $n, $l, $c = '#0f2b5b' ) { return "<div style='background:#fff;border:1px solid #dcdcde;border-radius:10px;padding:14px 18px;min-width:150px'><div style='font-size:26px;font-weight:700;color:$c'>$n</div><div style='color:#50575e'>$l</div></div>"; };
		$d7 = array( 'hit' => 0, 'visit' => 0 );
		foreach ( $s['day'] ?? array() as $d => $v ) { if ( $d >= wp_date( 'Y-m-d', time() - 6 * DAY_IN_SECONDS ) ) { $d7['hit'] += $sum( $v['hit'] ?? array() ); $d7['visit'] += $sum( $v['visit'] ?? array() ); } }
		echo '<div class="wrap"><h1>📲 Shares</h1><p>How many times readers shared your pages, and how many people came to the site from those shared links.</p>';
		echo "<div style='display:flex;gap:12px;flex-wrap:wrap;margin:14px 0'>" . $card( $hits, 'Total shares', '#008a20' ) . $card( $vis, 'Visits from shared links', '#d63638' )
			. $card( $d7['hit'], 'Shares – last 7 days' ) . $card( $d7['visit'], 'Visits from shares – 7 days' ) . $card( $hits ? round( $vis / $hits, 1 ) : 0, 'Visitors per share' ) . '</div>';
		echo '<h2>By channel</h2><table class="widefat striped" style="max-width:600px"><tr><th>Channel</th><th>Shares</th><th>Visits from shares</th></tr>';
		foreach ( array( 'whatsapp' => 'WhatsApp', 'telegram' => 'Telegram', 'facebook' => 'Facebook', 'copy' => 'Copy link', 'native' => 'Phone share menu', 'other' => 'Other' ) as $k => $l ) {
			echo '<tr><td>' . $l . '</td><td>' . (int) ( $s['tot']['hit'][ $k ] ?? 0 ) . '</td><td>' . (int) ( $s['tot']['visit'][ $k ] ?? 0 ) . '</td></tr>';
		}
		echo '</table><h2>Last 14 days</h2><table class="widefat striped" style="max-width:600px"><tr><th>Date</th><th>Shares</th><th>Visits from shares</th></tr>';
		$days = $s['day'] ?? array(); krsort( $days );
		foreach ( array_slice( $days, 0, 14, true ) as $d => $v ) { echo '<tr><td>' . esc_html( $d ) . '</td><td>' . $sum( $v['hit'] ?? array() ) . '</td><td>' . $sum( $v['visit'] ?? array() ) . '</td></tr>'; }
		echo '</table><h2>Most shared pages</h2><table class="widefat striped"><tr><th>Page</th><th>Shares</th><th>Visits from shares</th></tr>';
		$pages = $s['page'] ?? array(); uasort( $pages, function ( $a, $b ) { return ( $b['hit'] ?? 0 ) + ( $b['visit'] ?? 0 ) <=> ( $a['hit'] ?? 0 ) + ( $a['visit'] ?? 0 ); } );
		foreach ( array_slice( $pages, 0, 30, true ) as $p => $v ) { echo '<tr><td><a href="' . esc_url( home_url( $p ) ) . '" target="_blank">' . esc_html( $p ) . '</a></td><td>' . (int) ( $v['hit'] ?? 0 ) . '</td><td>' . (int) ( $v['visit'] ?? 0 ) . '</td></tr>'; }
		echo '</table><p style="margin-top:14px">Google Analytics: shares are the event <b>share</b>; visits from shares have medium <b>share</b> (Reports → Acquisition → Traffic acquisition).</p></div>';
	}, 'dashicons-share', 4 );
} );
