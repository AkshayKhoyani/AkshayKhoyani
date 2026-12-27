<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<link rel="profile" href="https://gmpg.org/xfn/11">
	<?php wp_head(); ?>
	<style id="ejhd-css">
	.ejhd,.ejhd *{box-sizing:border-box}.ejhd{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
	.ejhd a{text-decoration:none!important}.ejhd-w{max-width:1200px;margin:0 auto;padding:0 16px}
	.ejhd-top{background:#061533;color:#cbd5e1;font-size:13px}.ejhd-top .ejhd-w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:34px}
	.ejhd-top a{color:#fde68a;font-weight:700}.ejhd-top .r{display:flex;gap:14px;align-items:center}.ejhd-top .r a{color:#e2e8f0;font-weight:600}.ejhd-top .r a:hover{color:#fff}
	.ejhd-top .ca{display:inline-flex;align-items:center;gap:6px}.ejhd-top .ca i{width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.25)}
	.ejhd-main{background:#fff;border-bottom:1px solid #e6ebf4}.ejhd-main .ejhd-w{display:flex;align-items:center;gap:22px;min-height:84px}
	.ejhd-logo{flex:0 0 auto;display:flex;align-items:center}.ejhd-logo img{height:60px;width:auto;display:block}
	.ejhd-logo .t{font-size:24px;font-weight:900;color:#0b2a66}
	.ejhd-s{flex:1;display:flex;max-width:620px;margin:0 auto;background:#f6f8fc;border:2px solid #dbe4f3;border-radius:14px;overflow:hidden;transition:border-color .2s,box-shadow .2s}
	.ejhd-s:focus-within{border-color:#2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.12);background:#fff}
	.ejhd-s svg{flex:0 0 auto;margin:0 0 0 14px;align-self:center;color:#64748b}
	.ejhd-s input{flex:1;min-width:0;border:0!important;outline:0;background:transparent!important;font-size:16px;padding:13px 12px!important;color:#0f172a;box-shadow:none!important;margin:0}
	.ejhd-s button{border:0;margin:0;background:linear-gradient(180deg,#ffb703,#fb8500);color:#0b2a66;font-weight:900;font-size:15px;padding:0 22px;cursor:pointer;border-radius:0}
	.ejhd-cta{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;background:linear-gradient(90deg,#ef233c,#7c3aed);color:#fff!important;font-weight:800;font-size:15px;padding:12px 18px;border-radius:12px;box-shadow:0 8px 18px rgba(124,58,237,.28)}
	.ejhd-cta:hover{filter:brightness(1.08)}
	.ejhd-nav{background:linear-gradient(90deg,#0b3d91,#1554c0);position:sticky;top:0;z-index:60;box-shadow:0 4px 14px rgba(11,61,145,.18)}
	.admin-bar .ejhd-nav{top:32px}
	.ejhd-nav ul{list-style:none;margin:0 auto;padding:0 10px;max-width:1200px;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
	.ejhd-nav ul::-webkit-scrollbar{display:none}.ejhd-nav li{flex:0 0 auto}
	.ejhd-nav a{display:block;white-space:nowrap;color:#e8efff;font-weight:700;font-size:15px;padding:13px 14px;border-bottom:3px solid transparent}
	.ejhd-nav a:hover{color:#fff;background:rgba(255,255,255,.08)}.ejhd-nav a.on{color:#fff;border-bottom-color:#ffb703;background:rgba(255,255,255,.1)}
	.ejhd-nav a.hot{color:#ffd166}
	@media(max-width:900px){
		.ejhd-main .ejhd-w{flex-wrap:wrap;gap:10px;min-height:0;padding-top:10px;padding-bottom:12px}
		.ejhd-logo img{height:46px}.ejhd-cta{margin-left:auto;font-size:13.5px;padding:9px 13px}
		.ejhd-s{order:3;flex:1 0 100%;max-width:none}.ejhd-s input{font-size:16px;padding:11px 10px!important}.ejhd-s button{padding:0 16px}
		.ejhd-top .r .hide-m{display:none}.ejhd-nav a{font-size:14px;padding:11px 12px}
	}
	@media(max-width:380px){.ejhd-cta span{display:none}}
	.ejlang{background:#eef4ff;border-bottom:1px solid #dbe4f3}.ejlang .ejhd-w{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;padding-top:7px;padding-bottom:7px;white-space:nowrap}
	.ejlang .ejhd-w::-webkit-scrollbar{display:none}.ejlang .l{flex:0 0 auto;font-size:13px;font-weight:800;color:#0b2a66}
	.ejlang button{flex:0 0 auto;border:1px solid #c7d6f2;background:#fff;color:#0b2a66;font:700 13.5px/1 inherit;font-family:inherit;padding:6px 11px;border-radius:999px;cursor:pointer}
	.ejlang button:hover{border-color:#2563eb;color:#1d4ed8}.ejlang button.on{background:#0b3d91;border-color:#0b3d91;color:#fff}
	.ejlang button.hi{background:#fff7ed;border-color:#fdba74;color:#9a3412}.ejlang button.hi.on{background:#ea580c;border-color:#ea580c;color:#fff}
	.goog-te-banner-frame,.goog-te-gadget,#goog-gt-tt,.goog-te-balloon-frame,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf{display:none!important}
	body{top:0!important}.goog-text-highlight{background:none!important;box-shadow:none!important}
	/* the old header pieces are not rendered any more */
	.site-header,.site-topbar{display:none!important}
	</style>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip-link" href="#content">Skip to content</a>
<?php
$ejhd_logo = '';
$ejhd_lid  = get_theme_mod( 'custom_logo' );
if ( $ejhd_lid ) {
	$ejhd_src = wp_get_attachment_image_src( $ejhd_lid, 'full' );
	if ( $ejhd_src ) {
		$ejhd_logo = $ejhd_src[0];
	}
}
$ejhd_insta = ( ejt_opt( 'ejt_instagram' ) ?: 'https://www.instagram.com/employmentjunction.in/' );
$ejhd_path  = '/' . trim( (string) ( $GLOBALS['wp']->request ?? '' ), '/' ) . '/';
$ejhd_nav   = array(
	array( '/', 'Home', '' ),
	array( '/jobs/', 'Latest Jobs', '' ),
	array( '/results/', 'Results', '' ),
	array( '/admit-card/', 'Admit Card', '' ),
	array( '/answer-key/', 'Answer Key', '' ),
	array( '/syllabus/', 'Syllabus', '' ),
	array( '/exam-dates/', 'Exam Dates', '' ),
	array( '/daily-current-affairs/', 'Current Affairs', '' ),
	array( '/competitive-exams/', 'Exam Prep', 'hot' ),
	array( '/free-mock-test/', 'Mock Tests', '' ),
	array( '/employment-news-this-week/', 'Employment News', '' ),
);
?>
<div class="ejhd">
	<div class="ejhd-top">
		<div class="ejhd-w">
			<span class="ca"><i></i><?php echo esc_html( date_i18n( 'l, j F Y' ) ); ?></span>
			<span class="r">
				<a class="hide-m" href="<?php echo esc_url( home_url( '/daily-current-affairs/' ) ); ?>">📰 Today's Current Affairs</a>
				<?php if ( ejt_opt( 'ejt_telegram' ) ) : ?><a href="<?php echo esc_url( ejt_opt( 'ejt_telegram' ) ); ?>" rel="noopener" target="_blank">Telegram</a><?php endif; ?>
				<?php if ( ejt_opt( 'ejt_whatsapp' ) ) : ?><a href="<?php echo esc_url( ejt_opt( 'ejt_whatsapp' ) ); ?>" rel="noopener" target="_blank">WhatsApp</a><?php endif; ?>
				<a href="<?php echo esc_url( $ejhd_insta ); ?>" rel="noopener" target="_blank">Instagram</a>
			</span>
		</div>
	</div>
	<header class="ejhd-main">
		<div class="ejhd-w">
			<a class="ejhd-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?> – Home">
				<?php if ( $ejhd_logo ) : ?>
					<img src="<?php echo esc_url( $ejhd_logo ); ?>" alt="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>" width="148" height="60" fetchpriority="high">
				<?php else : ?>
					<span class="t"><?php echo esc_html( get_bloginfo( 'name' ) ); ?></span>
				<?php endif; ?>
			</a>
			<form role="search" method="get" class="ejhd-s" action="<?php echo esc_url( home_url( '/' ) ); ?>">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
				<input type="search" name="s" placeholder="Search jobs, results, admit cards, exams…" value="<?php echo esc_attr( get_search_query() ); ?>" aria-label="Search">
				<button type="submit">Search</button>
			</form>
			<a class="ejhd-cta" href="<?php echo esc_url( home_url( '/free-mock-test/' ) ); ?>">🎯 <span>Free </span>Mock Test</a>
		</div>
	</header>
	<nav class="ejhd-nav" aria-label="Primary">
		<ul>
			<?php foreach ( $ejhd_nav as $ejhd_i ) :
				$ejhd_on = ( '/' === $ejhd_i[0] ) ? ( '//' === $ejhd_path || '/' === $ejhd_path ) : ( 0 === strpos( $ejhd_path, $ejhd_i[0] ) || ( '/free-mock-test/' === $ejhd_i[0] && 0 === strpos( $ejhd_path, '/mock-test/' ) ) || ( '/competitive-exams/' === $ejhd_i[0] && 0 === strpos( $ejhd_path, '/exam/' ) ) );
				?>
				<li><a class="<?php echo esc_attr( trim( $ejhd_i[2] . ( $ejhd_on ? ' on' : '' ) ) ); ?>" href="<?php echo esc_url( home_url( $ejhd_i[0] ) ); ?>"><?php echo esc_html( $ejhd_i[1] ); ?></a></li>
			<?php endforeach; ?>
		</ul>
	</nav>
	<div class="ejlang notranslate" translate="no" aria-label="Read in your language">
		<div class="ejhd-w">
			<span class="l">🌐 अपनी भाषा में पढ़ें:</span>
			<?php
			$ejl = array( 'hi' => 'हिंदी', 'gu' => 'ગુજરાતી', 'mr' => 'मराठी', 'bn' => 'বাংলা', 'ta' => 'தமிழ்', 'te' => 'తెలుగు', 'kn' => 'ಕನ್ನಡ',
				'ml' => 'മലയാളം', 'pa' => 'ਪੰਜਾਬੀ', 'or' => 'ଓଡ଼ିଆ', 'as' => 'অসমীয়া', 'ur' => 'اردو', 'en' => 'English' );
			foreach ( $ejl as $ejl_c => $ejl_n ) {
				echo '<button type="button" class="' . ( 'hi' === $ejl_c ? 'hi' : '' ) . '" data-l="' . esc_attr( $ejl_c ) . '" lang="' . esc_attr( $ejl_c ) . '">' . esc_html( $ejl_n ) . '</button>';
			}
			?>
		</div>
	</div>
	<div id="ej_gt" style="display:none"></div>
	<script>
	(function(){
		var cur=(document.cookie.match(/googtrans=\/en\/([a-zA-Z-]+)/)||[])[1]||'en';
		document.querySelectorAll('.ejlang button').forEach(function(b){
			if(b.getAttribute('data-l')===cur){b.className+=' on';}
			b.addEventListener('click',function(){
				var l=b.getAttribute('data-l'),h=location.hostname,v=(l==='en')?'':'/en/'+l,x=(l==='en')?';expires=Thu, 01 Jan 1970 00:00:00 GMT':'';
				document.cookie='googtrans='+v+';path=/'+x;document.cookie='googtrans='+v+';path=/;domain=.'+h.replace(/^www\./,'')+x;
				location.reload();
			});
		});
		if(cur!=='en'){
			window.ejGT=function(){new google.translate.TranslateElement({pageLanguage:'en',autoDisplay:false},'ej_gt');};
			var s=document.createElement('script');s.src='https://translate.google.com/translate_a/element.js?cb=ejGT';s.async=true;document.head.appendChild(s);
		}
	})();
	</script>
</div>

<main id="content">
