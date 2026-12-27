<?php
/**
 * Plugin Name: EJ Free Tools + Jobs Widget
 * Description: [ej_age_calc], [ej_salary_calc] shortcodes and an embeddable "Latest Govt Jobs" widget
 *              served at /?ej_widget=js (for other sites to embed — earns natural backlinks).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

/* ------------------------------------------------------------------ *
 * 1. Embeddable widget:  <div id="ej-jobs-widget"></div>
 *                        <script src="https://employmentjunction.in/?ej_widget=js" async></script>
 * ------------------------------------------------------------------ */
add_action( 'wp_loaded', function () {
	if ( ! isset( $_GET['ej_widget'] ) || 'js' !== $_GET['ej_widget'] ) { return; }

	$items = get_transient( 'ej_widget_items_v2' );
	if ( false === $items ) {
		$q = new WP_Query( array(
			'post_type'      => 'ej_job',
			'post_status'    => 'publish',
			'posts_per_page' => 10,
			'no_found_rows'  => true,
			'orderby'        => 'date',
			'order'          => 'DESC',
		) );
		$items = array();
		foreach ( $q->posts as $p ) {
			$last  = (string) get_post_meta( $p->ID, 'ej_last_date', true );
			$items[] = array(
				't' => html_entity_decode( get_the_title( $p ), ENT_QUOTES, 'UTF-8' ),
				'u' => add_query_arg( array( 'utm_source' => 'ej_widget', 'utm_medium' => 'embed' ), get_permalink( $p ) ),
				'd' => $last ? date_i18n( 'd M Y', strtotime( $last ) ) : '',
			);
		}
		set_transient( 'ej_widget_items_v2', $items, 30 * MINUTE_IN_SECONDS );
	}

	nocache_headers(); // reset, then set our own public cache
	header_remove( 'Pragma' );
	header( 'Content-Type: application/javascript; charset=utf-8' );
	header( 'Cache-Control: public, max-age=1800' );
	header( 'Access-Control-Allow-Origin: *' );
	header( 'X-Robots-Tag: noindex' );

	$data = wp_json_encode( $items );
	$home = wp_json_encode( home_url( '/' ) );
	$jobs = wp_json_encode( home_url( '/jobs/' ) );
	echo <<<JS
(function(){var I={$data},H={$home},J={$jobs};
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function r(el){var n=parseInt(el.getAttribute('data-count')||'6',10);if(!(n>0))n=6;n=Math.min(n,10);
var c=el.getAttribute('data-color')||'#c8102e';if(!/^#[0-9a-fA-F]{3,6}$/.test(c))c='#c8102e';
var h='<div style="font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff;color:#0f172a;max-width:100%">'
+'<div style="background:'+c+';color:#fff;padding:10px 14px;font-weight:700">Latest Govt Jobs</div><ul style="list-style:none;margin:0;padding:0">';
I.slice(0,n).forEach(function(i){h+='<li style="border-top:1px solid #f1f5f9;padding:9px 14px"><a href="'+e(i.u)+'" target="_blank" rel="noopener" style="color:#0f172a;text-decoration:none;font-weight:600">'+e(i.t)+'</a>'
+(i.d?'<div style="font-size:12px;color:#475569;margin-top:2px">Last date: '+e(i.d)+'</div>':'')+'</li>'});
h+='</ul><div style="border-top:1px solid #f1f5f9;padding:8px 14px;font-size:12px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><a href="'+e(J)+'" target="_blank" rel="noopener" style="color:'+c+';font-weight:600">View all jobs &rarr;</a>'
+'<span style="color:#64748b">Powered by <a href="'+e(H)+'" target="_blank" style="color:#0f172a;font-weight:600">Employment Junction</a></span></div></div>';
el.innerHTML=h}
function go(){var l=document.querySelectorAll('#ej-jobs-widget,.ej-jobs-widget');for(var k=0;k<l.length;k++)r(l[k])}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();
JS;
	exit;
}, 1 );

/* ------------------------------------------------------------------ *
 * Shared CSS for tools (printed once)
 * ------------------------------------------------------------------ */
function ej_tools_css() {
	static $done = false;
	if ( $done ) { return ''; }
	$done = true;
	return '<style id="ej-tools-css">
.ejt-box{border:1px solid #e2e8f0;border-radius:12px;padding:18px;background:#f8fafc;margin:18px 0}
.ejt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.ejt-box label{display:block;font-weight:600;font-size:14px;margin-bottom:4px;color:#0f172a}
.ejt-box input,.ejt-box select{width:100%;padding:10px;border:1px solid #94a3b8;border-radius:8px;font-size:15px;background:#fff;color:#0f172a;box-sizing:border-box;min-height:44px}
.ejt-btn{margin-top:14px;background:#c8102e;color:#fff;border:0;border-radius:8px;padding:12px 22px;font-size:16px;font-weight:700;cursor:pointer;min-height:44px}
.ejt-btn:hover{background:#a50d26}
.ejt-out{margin-top:16px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px;display:none}
.ejt-out.on{display:block}
.ejt-out table{width:100%;border-collapse:collapse;font-size:15px}
.ejt-out td{padding:7px 6px;border-bottom:1px solid #f1f5f9}
.ejt-out td:last-child{text-align:right;font-weight:600}
.ejt-ok{color:#15803d;font-weight:700}.ejt-no{color:#b91c1c;font-weight:700}
.ejt-big{font-size:22px;font-weight:800;color:#0f172a}
.ejt-note{font-size:13px;color:#475569;margin-top:10px}
</style>';
}

/* ------------------------------------------------------------------ *
 * 2. [ej_age_calc] — Govt exam age calculator with category relaxation
 * ------------------------------------------------------------------ */
add_shortcode( 'ej_age_calc', function () {
	$year   = (int) gmdate( 'Y' );
	$cutoff = $year . '-01-01';
	ob_start();
	echo ej_tools_css(); ?>
<div class="ejt-box" id="ejt-age">
 <div class="ejt-grid">
  <div><label for="ejt-dob">Date of birth</label><input type="date" id="ejt-dob" max="<?php echo esc_attr( gmdate( 'Y-m-d' ) ); ?>"></div>
  <div><label for="ejt-cut">Age as on (cut-off date)</label><input type="date" id="ejt-cut" value="<?php echo esc_attr( $cutoff ); ?>"></div>
  <div><label for="ejt-min">Minimum age (years)</label><input type="number" id="ejt-min" value="18" min="0" max="60"></div>
  <div><label for="ejt-max">Maximum age (years, General)</label><input type="number" id="ejt-max" value="27" min="0" max="70"></div>
  <div><label for="ejt-cat">Category</label>
   <select id="ejt-cat">
    <option value="0">General / UR</option>
    <option value="0">EWS</option>
    <option value="3">OBC (Non-Creamy Layer)</option>
    <option value="5">SC / ST</option>
    <option value="10">PwBD (General / EWS)</option>
    <option value="13">PwBD (OBC)</option>
    <option value="15">PwBD (SC / ST)</option>
   </select></div>
 </div>
 <button type="button" class="ejt-btn" id="ejt-age-go">Calculate age</button>
 <div class="ejt-out" id="ejt-age-out" aria-live="polite"></div>
</div>
<script>
(function(){
function ymd(a,b){var y=b.getFullYear()-a.getFullYear(),m=b.getMonth()-a.getMonth(),d=b.getDate()-a.getDate();
if(d<0){m--;d+=new Date(b.getFullYear(),b.getMonth(),0).getDate();}if(m<0){y--;m+=12;}return[y,m,d];}
function add(dt,y){var x=new Date(dt);x.setFullYear(x.getFullYear()+y);return x;}
function f(d){return d.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});}
document.getElementById('ejt-age-go').addEventListener('click',function(){
 var o=document.getElementById('ejt-age-out'),dv=document.getElementById('ejt-dob').value,cv=document.getElementById('ejt-cut').value;
 o.classList.add('on');
 if(!dv||!cv){o.innerHTML='<span class="ejt-no">Please enter both dates.</span>';return;}
 var dob=new Date(dv+'T00:00:00'),cut=new Date(cv+'T00:00:00');
 if(dob>=cut){o.innerHTML='<span class="ejt-no">Date of birth must be before the cut-off date.</span>';return;}
 var a=ymd(dob,cut),mn=parseInt(document.getElementById('ejt-min').value||'0',10),mx=parseInt(document.getElementById('ejt-max').value||'0',10),
 rl=parseInt(document.getElementById('ejt-cat').value,10),mxr=mx+rl;
 // eligible if age >= min and has not completed (max+relax+1) years on cut-off
 var okMin=a[0]>=mn, okMax=a[0]<=mxr;
 var bornAfter=add(cut,-(mxr+1)),bornBefore=add(cut,-mn);bornAfter.setDate(bornAfter.getDate()+1);
 var h='<div class="ejt-big">'+a[0]+' years, '+a[1]+' months, '+a[2]+' days</div><table>'
 +'<tr><td>Age limit (General)</td><td>'+mn+' – '+mx+' years</td></tr>'
 +'<tr><td>Category relaxation</td><td>+'+rl+' years</td></tr>'
 +'<tr><td>Your upper age limit</td><td>'+mxr+' years</td></tr>'
 +'<tr><td>Eligible birth dates</td><td>'+f(bornAfter)+' to '+f(bornBefore)+'</td></tr>'
 +'<tr><td>Result</td><td>'+(okMin&&okMax?'<span class="ejt-ok">Eligible by age</span>':'<span class="ejt-no">'+(okMin?'Over age limit':'Below minimum age')+'</span>')+'</td></tr></table>'
 +'<p class="ejt-note">This is an estimate. Relaxation rules (ex-servicemen, J&amp;K domicile, govt employees, women in some states) differ by notification — always confirm with the official notification.</p>';
 o.innerHTML=h;
});})();
</script>
	<?php
	return ob_get_clean();
} );

/* ------------------------------------------------------------------ *
 * 3. [ej_salary_calc] — 7th CPC in-hand salary calculator
 * ------------------------------------------------------------------ */
add_shortcode( 'ej_salary_calc', function () {
	$levels = array(
		'1' => 18000, '2' => 19900, '3' => 21700, '4' => 25500, '5' => 29200, '6' => 35400,
		'7' => 44900, '8' => 47600, '9' => 53100, '10' => 56100, '11' => 67700, '12' => 78800,
		'13' => 123100, '13A' => 131100, '14' => 144200, '15' => 182200, '16' => 205400,
		'17' => 225000, '18' => 250000,
	);
	ob_start();
	echo ej_tools_css(); ?>
<div class="ejt-box" id="ejt-sal">
 <div class="ejt-grid">
  <div><label for="ejt-lvl">Pay level</label><select id="ejt-lvl">
  <?php foreach ( $levels as $l => $b ) {
	printf( '<option value="%s">Level %s (₹%s)</option>', esc_attr( $b ), esc_html( $l ), esc_html( number_format_i18n( $b ) ) );
  } ?>
  </select></div>
  <div><label for="ejt-inc">Years of service (annual increments)</label><input type="number" id="ejt-inc" value="0" min="0" max="40"></div>
  <div><label for="ejt-da">DA rate (%)</label><input type="number" id="ejt-da" value="58" min="0" max="200" step="1"></div>
  <div><label for="ejt-city">City class (HRA)</label><select id="ejt-city">
   <option value="X">X city (Delhi, Mumbai, etc.) – 30%</option>
   <option value="Y" selected>Y city – 20%</option>
   <option value="Z">Z city / rural – 10%</option></select></div>
  <div><label for="ejt-nps">Pension scheme deduction</label><select id="ejt-nps">
   <option value="10">NPS / UPS – 10% of Basic + DA</option>
   <option value="0">None / not applicable</option></select></div>
 </div>
 <button type="button" class="ejt-btn" id="ejt-sal-go">Calculate salary</button>
 <div class="ejt-out" id="ejt-sal-out" aria-live="polite"></div>
</div>
<script>
(function(){
function r(n){return '₹'+Math.round(n).toLocaleString('en-IN');}
document.getElementById('ejt-sal-go').addEventListener('click',function(){
 var sel=document.getElementById('ejt-lvl'),b0=parseInt(sel.value,10),li=sel.selectedIndex,
 n=Math.max(0,parseInt(document.getElementById('ejt-inc').value||'0',10)),
 da=Math.max(0,parseFloat(document.getElementById('ejt-da').value||'0'))/100,
 city=document.getElementById('ejt-city').value,nps=parseInt(document.getElementById('ejt-nps').value,10)/100;
 var b=b0;for(var i=0;i<n;i++){b=Math.round(b*1.03/100)*100;}
 var hraR=city==='X'?0.30:(city==='Y'?0.20:0.10),hra=b*hraR;
 // Transport allowance (7th CPC): index 0..1 = L1-2, 2..7 = L3-8, 8+ = L9+
 var big=city==='X',ta=li>=8?(big?7200:3600):(li>=2?(big?3600:1800):(big?1350:900));
 var daAmt=b*da,taDa=ta*da,gross=b+daAmt+hra+ta+taDa,ded=(b+daAmt)*nps;
 document.getElementById('ejt-sal-out').classList.add('on');
 document.getElementById('ejt-sal-out').innerHTML='<div class="ejt-big">In-hand ≈ '+r(gross-ded)+' / month</div><table>'
 +'<tr><td>Basic pay</td><td>'+r(b)+'</td></tr>'
 +'<tr><td>Dearness Allowance ('+Math.round(da*100)+'%)</td><td>'+r(daAmt)+'</td></tr>'
 +'<tr><td>HRA ('+Math.round(hraR*100)+'%)</td><td>'+r(hra)+'</td></tr>'
 +'<tr><td>Transport Allowance + DA on TA</td><td>'+r(ta+taDa)+'</td></tr>'
 +'<tr><td><b>Gross salary</b></td><td>'+r(gross)+'</td></tr>'
 +'<tr><td>NPS deduction</td><td>− '+r(ded)+'</td></tr></table>'
 +'<p class="ejt-note">Estimate only. Income tax, CGHS, CGEGIS and professional tax are not deducted. HRA/TA for X-city uses the higher TPTA rates. Check the latest DA order — DA is revised every January and July.</p>';
});})();
</script>
	<?php
	return ob_get_clean();
} );

/* ------------------------------------------------------------------ *
 * 4. [ej_widget_demo] — live preview + copy-able embed code
 * ------------------------------------------------------------------ */
add_shortcode( 'ej_widget_demo', function () {
	$src  = home_url( '/?ej_widget=js' );
	$code = '<div id="ej-jobs-widget" data-count="6"></div>' . "\n" . '<script src="' . $src . '" async></script>';
	ob_start();
	echo ej_tools_css(); ?>
<div class="ejt-box">
 <label for="ejt-code">Copy this code and paste it into your website, blog sidebar or HTML widget:</label>
 <textarea id="ejt-code" readonly rows="3" style="width:100%;font:13px/1.5 monospace;padding:10px;border:1px solid #94a3b8;border-radius:8px;box-sizing:border-box"><?php echo esc_textarea( $code ); ?></textarea>
 <button type="button" class="ejt-btn" id="ejt-copy">Copy code</button>
 <p class="ejt-note">Options: <code>data-count="4"</code> to <code>"10"</code> sets the number of jobs; <code>data-color="#1d4ed8"</code> changes the header colour.</p>
</div>
<h2>Live preview</h2>
<div id="ej-jobs-widget" data-count="6"></div>
<script src="<?php echo esc_url( $src ); ?>" async></script>
<script>document.getElementById('ejt-copy').addEventListener('click',function(){var t=document.getElementById('ejt-code');t.select();
(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.resolve(document.execCommand('copy'))).then(function(){document.getElementById('ejt-copy').textContent='Copied ✓';});});</script>
	<?php
	return ob_get_clean();
} );

/* ------------------------------------------------------------------ *
 * 5. Agentic Resource Discovery (ARD) manifest at /.well-known/ard.json
 *    (Lighthouse "Agentic Browsing" → ARD manifest audit)
 * ------------------------------------------------------------------ */
add_action( 'wp_loaded', function () {
	$path = strtok( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), '?' );
	if ( '/.well-known/ard.json' !== $path ) { return; }
	$h   = home_url( '/' );
	$pub = 'employmentjunction.in';
	$upd = gmdate( 'Y-m-d\TH:i:s\Z', (int) get_lastpostmodified( 'GMT' ) ? strtotime( get_lastpostmodified( 'GMT' ) . ' UTC' ) : time() );
	$manifest = array(
		'entries' => array(
			array(
				'identifier'            => "urn:air:$pub:latest-govt-jobs:feed",
				'displayName'           => 'Latest Government Jobs (RSS feed)',
				'type'                  => 'application/rss+xml',
				'url'                   => $h . 'jobs/feed/',
				'description'           => 'Newest Indian government job notifications with organisation, post, vacancies, last date and the official notification link.',
				'representativeQueries' => array( 'latest government jobs in India', 'sarkari naukri notifications today', 'govt job last date this week' ),
				'tags'                  => array( 'government-jobs', 'india', 'recruitment' ),
				'updatedAt'             => $upd,
			),
			array(
				'identifier'            => "urn:air:$pub:jobs-api:json",
				'displayName'           => 'Government Jobs JSON API',
				'type'                  => 'application/json',
				'url'                   => $h . 'wp-json/wp/v2/ej_job',
				'description'           => 'Read-only JSON list of job posts with structured fields (ej_org_name, ej_post_name, ej_vacancies, ej_last_date, ej_state_name, ej_apply_url).',
				'representativeQueries' => array( 'government job vacancies by state', 'recruitment last date and apply link', 'number of vacancies in govt recruitment' ),
				'tags'                  => array( 'api', 'government-jobs' ),
				'updatedAt'             => $upd,
			),
			array(
				'identifier'            => "urn:air:$pub:jobs-widget:script",
				'displayName'           => 'Embeddable Latest Govt Jobs Widget',
				'type'                  => 'application/javascript',
				'url'                   => $h . '?ej_widget=js',
				'description'           => 'Free script that renders an auto-updating list of the latest government jobs on any website.',
				'representativeQueries' => array( 'free government jobs widget for website', 'embed latest sarkari jobs on blog' ),
				'tags'                  => array( 'widget', 'embed' ),
				'updatedAt'             => $upd,
			),
		),
	);
	status_header( 200 );
	header( 'Content-Type: application/json; charset=utf-8' );
	header( 'Cache-Control: public, max-age=86400' );
	header( 'Access-Control-Allow-Origin: *' );
	header( 'X-Robots-Tag: noindex' );
	echo wp_json_encode( $manifest, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT );
	exit;
}, 0 );
