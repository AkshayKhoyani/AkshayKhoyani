<?php
/**
 * Read-in-your-language: Google Translate website widget (free, client-side), loaded only after a
 * visitor picks a language, so pages stay fast. Codes are Google Translate language codes.
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** code => [native label, read-in label]. */
function td_languages() {
	return array(
		'en'       => array( 'native' => 'English',  'read' => 'Read in English' ),
		'hi'       => array( 'native' => 'हिंदी',     'read' => 'हिंदी में पढ़ें' ),
		'gu'       => array( 'native' => 'ગુજરાતી',   'read' => 'ગુજરાતીમાં વાંચો' ),
		'mr'       => array( 'native' => 'मराठी',     'read' => 'मराठीत वाचा' ),
		'ta'       => array( 'native' => 'தமிழ்',     'read' => 'தமிழில் படிக்க' ),
		'te'       => array( 'native' => 'తెలుగు',    'read' => 'తెలుగులో చదవండి' ),
		'kn'       => array( 'native' => 'ಕನ್ನಡ',     'read' => 'ಕನ್ನಡದಲ್ಲಿ ಓದಿ' ),
		'ml'       => array( 'native' => 'മലയാളം',   'read' => 'മലയാളത്തിൽ വായിക്കുക' ),
		'bn'       => array( 'native' => 'বাংলা',     'read' => 'বাংলায় পড়ুন' ),
		'pa'       => array( 'native' => 'ਪੰਜਾਬੀ',    'read' => 'ਪੰਜਾਬੀ ਵਿੱਚ ਪੜ੍ਹੋ' ),
		'or'       => array( 'native' => 'ଓଡ଼ିଆ',     'read' => 'ଓଡ଼ିଆରେ ପଢ଼ନ୍ତୁ' ),
		'as'       => array( 'native' => 'অসমীয়া',   'read' => 'অসমীয়াত পঢ়ক' ),
		'ur'       => array( 'native' => 'اردو',      'read' => 'اردو میں پڑھیں' ),
		'gom'      => array( 'native' => 'कोंकणी',    'read' => 'कोंकणींत वाचात' ),
		'mni-Mtei' => array( 'native' => 'ꯃꯩꯇꯩꯂꯣꯟ',  'read' => 'Read in Manipuri' ),
	);
}

/** Main regional language for a state ('' when unknown). Hindi-belt states map to hi. */
function td_state_language( $state ) {
	$map = array(
		'Gujarat' => 'gu', 'Dadra & Nagar Haveli and Daman & Diu' => 'gu',
		'Maharashtra' => 'mr', 'Goa' => 'gom',
		'Tamil Nadu' => 'ta', 'Puducherry' => 'ta',
		'Andhra Pradesh' => 'te', 'Telangana' => 'te',
		'Karnataka' => 'kn', 'Kerala' => 'ml', 'Lakshadweep' => 'ml',
		'West Bengal' => 'bn', 'Tripura' => 'bn', 'Andaman & Nicobar' => 'bn',
		'Punjab' => 'pa', 'Chandigarh' => 'pa',
		'Odisha' => 'or', 'Assam' => 'as', 'Manipur' => 'mni-Mtei',
		'Jammu & Kashmir' => 'ur', 'Ladakh' => 'hi',
		'Uttar Pradesh' => 'hi', 'Bihar' => 'hi', 'Madhya Pradesh' => 'hi', 'Rajasthan' => 'hi',
		'Haryana' => 'hi', 'Delhi' => 'hi', 'Jharkhand' => 'hi', 'Chhattisgarh' => 'hi',
		'Uttarakhand' => 'hi', 'Himachal Pradesh' => 'hi',
		'Arunachal Pradesh' => 'hi', 'Meghalaya' => 'hi', 'Mizoram' => 'hi', 'Nagaland' => 'hi', 'Sikkim' => 'hi',
	);
	return isset( $map[ $state ] ) ? $map[ $state ] : '';
}

/** Header language picker. */
function td_language_picker() {
	echo '<label class="td-lang" title="Read in your language"><span aria-hidden="true">🌐</span><select id="td-lang" aria-label="Language">';
	foreach ( td_languages() as $code => $l ) {
		echo '<option value="' . esc_attr( $code ) . '">' . esc_html( $l['native'] ) . '</option>';
	}
	echo '</select></label>';
}

/** Hidden widget mount + loader (only fetches Google's script once a language is chosen). */
function td_translate_footer() {
	$codes = implode( ',', array_diff( array_keys( td_languages() ), array( 'en' ) ) );
	?>
	<div id="google_translate_element" style="display:none"></div>
	<script>
	(function(){
		function cur(){ var m=document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/); return m?decodeURIComponent(m[1]):'en'; }
		function setLang(code){
			var host=location.hostname, exp=code==='en'?'expires=Thu, 01 Jan 1970 00:00:00 GMT;':'';
			var v=code==='en'?'':'/en/'+code;
			document.cookie='googtrans='+v+';path=/;'+exp;
			document.cookie='googtrans='+v+';path=/;domain=.'+host.replace(/^www\./,'')+';'+exp;
			location.reload();
		}
		window.tdSetLang=setLang;
		var sel=document.getElementById('td-lang'); var c=cur();
		if(sel){ sel.value=c; sel.addEventListener('change',function(){ setLang(sel.value); }); }
		document.querySelectorAll('[data-td-lang]').forEach(function(b){ b.addEventListener('click',function(){ setLang(b.getAttribute('data-td-lang')); }); });
		if(c!=='en'){
			window.googleTranslateElementInit=function(){ new google.translate.TranslateElement({pageLanguage:'en',includedLanguages:<?php echo wp_json_encode( $codes ); ?>,autoDisplay:false},'google_translate_element'); };
			var s=document.createElement('script'); s.src='https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'; s.async=true; document.body.appendChild(s);
		}
	})();
	</script>
	<?php
}
add_action( 'wp_footer', 'td_translate_footer', 50 );
