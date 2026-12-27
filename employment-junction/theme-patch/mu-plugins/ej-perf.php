<?php
/**
 * Plugin Name: EJ Performance + A11y (PageSpeed fixes)
 * Description: Delays third-party tags (AdSense, gtag, GTM, Cuelinks) until the first user
 *              interaction, removes the duplicate GA4 snippet, drops unused preconnects,
 *              serves a right-sized WebP logo, fixes contrast + ARIA issues and adds WebMCP
 *              form annotations for agentic browsing. Front-end HTML only; no DB writes.
 * Version: 1.0.0
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'template_redirect', function () {
	if ( is_admin() || wp_doing_ajax() || is_feed() || is_robots() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) { return; }
	if ( isset( $_GET['ej_noperf'] ) ) { return; } // escape hatch for debugging
	ob_start( 'ej_perf_filter' );
}, 0 );

function ej_perf_filter( $html ) {
	if ( strlen( $html ) < 500 || stripos( substr( $html, 0, 200 ), '<!DOCTYPE html' ) === false ) { return $html; }
	if ( strpos( $html, 'id="ej-perf-loader"' ) !== false ) { return $html; }

	// 1) Duplicate GA4 tag: Site Kit's GT-5D4X6LR9 already routes to G-F7TTYZX49J.
	if ( strpos( $html, 'GT-5D4X6LR9' ) !== false ) {
		$html = preg_replace( '#<script async id="google_gtagjs" src="[^"]*G-F7TTYZX49J"></script>\s*<script id="google_gtagjs-inline">.*?</script>#s', '', $html );
	}

	// 2) External third-party scripts -> delayed until interaction.
	$hosts = 'pagead2\.googlesyndication\.com|www\.googletagmanager\.com|fundingchoicesmessages\.google\.com|cdn0\.cuelinks\.com';
	$html = preg_replace_callback(
		'#<script\b([^>]*)\bsrc=["\'](https://(?:' . $hosts . ')/[^"\']*)["\']([^>]*)>\s*</script>#i',
		function ( $m ) {
			$attrs = preg_replace( '#\s(async|defer)(=["\'][^"\']*["\'])?#i', '', ' ' . $m[1] . ' ' . $m[3] );
			$attrs = preg_replace( '#\stype=["\'][^"\']*["\']#i', '', $attrs );
			return '<script type="ej/delay" data-src="' . $m[2] . '"' . rtrim( $attrs ) . '></script>';
		},
		$html
	);

	// 3) Inline loaders that inject GTM / Cuelinks -> delayed.
	$html = preg_replace_callback(
		'#<script\b([^>]*)>(.*?)</script>#is',
		function ( $m ) {
			if ( stripos( $m[1], 'src=' ) !== false ) { return $m[0]; }
			if ( preg_match( '#type=["\'](?!text/javascript)#i', $m[1] ) ) { return $m[0]; }
			if ( strpos( $m[2], 'gtm.js?id=' ) === false && strpos( $m[2], 'cuelinksv2.js' ) === false ) { return $m[0]; }
			$attrs = preg_replace( '#\stype=["\'][^"\']*["\']#i', '', $m[1] );
			return '<script type="ej/delay"' . $attrs . '>' . $m[2] . '</script>';
		},
		$html
	);

	// 4) Preconnects to hosts that are now delayed (and an unused fonts host) only waste sockets.
	$html = preg_replace( '#<link rel="preconnect" href="https://(?:pagead2\.googlesyndication\.com|www\.googletagmanager\.com|fonts\.gstatic\.com)" crossorigin>\s*#', '', $html );

	// 5) Header logo: right-sized WebP (148x60 CSS px, 2x for HiDPI).
	$up = content_url( 'uploads/2026/11/' );
	$html = preg_replace(
		'#<img src="[^"]*employmentjunction-logo-optimized\.png" alt="Employment Junction" width="148" height="60" fetchpriority="high">#',
		'<img src="' . $up . 'ej-logo-148.webp" srcset="' . $up . 'ej-logo-148.webp 148w, ' . $up . 'ej-logo-226.webp 226w, ' . $up . 'ej-logo-296.webp 296w" sizes="(max-width:600px) 113px, 148px" alt="Employment Junction" width="148" height="60" fetchpriority="high" decoding="async">',
		$html,
		1
	);


	// 5b) Uploaded JPG/PNG <img> -> WebP (generated once on disk, 1x + half size for srcset).
	$html = preg_replace_callback(
		'#<img\b[^>]*\bsrc="(' . preg_quote( content_url( 'uploads/' ), '#' ) . '[^"]+\.(?:jpe?g|png))"[^>]*>#i',
		'ej_perf_img_webp',
		$html
	);

	// 5c) Above-the-fold cards (first row on desktop = 4) must not be lazy (LCP).
	$html = preg_replace_callback(
		'#<img\b[^>]*\battachment-ejt_card\b[^>]*>#',
		function ( $m ) {
			static $n = 0;
			if ( ++$n > 4 ) { return $m[0]; }
			return str_replace( array( 'loading="lazy"', 'sizes="auto, ', 'fetchpriority="auto"' ), array( 'loading="eager"', 'sizes="', 'fetchpriority="high"' ), $m[0] );
		},
		$html
	);

	// 5d) Home cards render ~36vw on phones, ~47vw on tablets and 280px on desktop (measured),
	//     so the old "40vw, 380px" hint made browsers pick the 640w file instead of 320w.
	$html = str_replace( '(max-width:600px) 40vw, 380px"', '(max-width:600px) 36vw, (max-width:1023px) 47vw, 280px"', $html );

	// 5e) Footer logo: shown at 133px, was a 300px file.
	$html = preg_replace(
		'#<img src="[^"]*employmentjunction-logo-optimized-300x122\.webp" alt="Employment Junction" loading="lazy" width="143" height="58">#',
		'<img src="' . $up . 'ej-logo-148.webp" srcset="' . $up . 'ej-logo-148.webp 148w, ' . $up . 'ej-logo-296.webp 296w" sizes="133px" alt="Employment Junction" loading="lazy" decoding="async" width="143" height="58">',
		$html
	);

	// 6b) Heading order: promo box h3 and quick-summary h4 sit right after the h1.
	$html = preg_replace( '#(<div class="ejm-in">(?:(?!</div>).){0,600}?)<h3(?![^>]*aria-level)#s', '$1<h3 aria-level="2"', $html );
	$html = preg_replace( '#(<div class="ejp-sum">(?:(?!</h4>).){0,400}?)<h4(?![^>]*aria-level)#s', '$1<h4 aria-level="2"', $html );

	// 6) ARIA: the type filter uses radio inputs + labels, not tabs.
	$html = str_replace( '<div class="ejh-tl" role="tablist">', '<div class="ejh-tl" role="group" aria-label="Filter by update type">', $html );

	// 7) WebMCP annotations for agentic browsing (search forms).
	$html = preg_replace_callback(
		'#<form([^>]*\brole="search"[^>]*)>(.*?)</form>#is',
		function ( $m ) {
			if ( stripos( $m[1], 'toolname=' ) !== false ) { return $m[0]; }
			static $n = 0; $n++;
			$form  = '<form' . $m[1] . ' toolname="' . ( 1 === $n ? 'search_site' : 'search_site_' . $n ) . '" tooldescription="Search Employment Junction for government jobs, results, admit cards, answer keys, syllabus and exam pages.">';
			$inner = preg_replace(
				'#<input type="search" name="s"#',
				'<input type="search" name="s" toolparamdescription="Keywords, e.g. SSC CGL, UP Police, railway result, admit card"',
				$m[2],
				1
			);
			return $form . $inner . '</form>';
		},
		$html
	);

	// 8) Contrast fixes (WCAG AA 4.5:1) + delayed-script loader.
	$css = '<style id="ej-perf-css">'
		// contrast (WCAG AA)
		. '.ejh-tick b{background:#c8102e!important}.ejh-meta span{color:#475569!important}.ejh-pn li small{color:#64748b!important}.ejh-dl .t span{color:#475569!important}html .ejm .ejm-go,html .ejp-btn.ap{background:#15803d!important;border-color:#15803d!important}'
		. '.ejs-b.wa,.share-row a.wa{background:#0b7a3e!important}.ejs-b.tg,.share-row a.tg{background:#1569a8!important}.ejs-b.fb,.share-row a.fb{background:#1259c3!important}'
		// composited (GPU) animations instead of box-shadow / background-position repaints
		. '@keyframes ejpz{50%{transform:scale(1.07)}}@keyframes ejpo{50%{opacity:.35}}'
		. '.ejh-new,.ejh-dl .d.u{animation:ejpz 1.6s ease-in-out infinite!important}.ejh-live i{animation:ejpo 1.6s ease-in-out infinite!important}.ejh-mock{animation:none!important}'
		// skip rendering work for off-screen blocks
		. '.ejh-sec~.ejh-sec,.ejx-unit,table.ejp-t~table.ejp-t,main .section{content-visibility:auto;contain-intrinsic-size:auto 480px}'
		. '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'
		. '</style>';
	$loader = '<script id="ej-perf-loader">(function(){var d=document,w=window,done=0,ev=["scroll","wheel","pointerdown","mousemove","touchstart","keydown"];'
		. 'function go(){if(done)return;done=1;ev.forEach(function(e){w.removeEventListener(e,go,{passive:true})});'
		. 'd.querySelectorAll(\'script[type="ej/delay"]\').forEach(function(o){var n=d.createElement("script");'
		. 'for(var i=0;i<o.attributes.length;i++){var a=o.attributes[i];if(a.name!=="type"&&a.name!=="data-src")n.setAttribute(a.name,a.value)}'
		. 'if(o.dataset.src){n.src=o.dataset.src;n.async=true}else{n.text=o.text}o.parentNode.replaceChild(n,o)})}'
		. 'ev.forEach(function(e){w.addEventListener(e,go,{passive:true})})})();</script>';
	$html = preg_replace( '#</head>#i', $css . "\n" . $loader . "\n</head>", $html, 1 );

	return $html;
}

/** Return [url, width] of a WebP copy (creating it if missing), or null. */
function ej_perf_make_webp( $src_url, $target_w = 0 ) {
	static $made = 0;
	$base = content_url( 'uploads/' );
	$rel  = substr( $src_url, strlen( $base ) );
	if ( strpos( $rel, '..' ) !== false ) { return null; }
	$up   = wp_get_upload_dir();
	$src  = trailingslashit( $up['basedir'] ) . $rel;
	$suffix = $target_w ? '-w' . (int) $target_w : '';
	$dst_rel = preg_replace( '#\.(jpe?g|png)$#i', $suffix . '.webp', $rel );
	$dst  = trailingslashit( $up['basedir'] ) . $dst_rel;
	if ( file_exists( $dst ) ) { return $base . $dst_rel; }
	if ( ! file_exists( $src ) || $made >= 12 ) { return null; }
	if ( ! wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ) ) { return null; }
	$made++;
	$ed = wp_get_image_editor( $src );
	if ( is_wp_error( $ed ) ) { return null; }
	if ( $target_w ) { $ed->resize( (int) $target_w, null, false ); }
	$ed->set_quality( 78 );
	$r = $ed->save( $dst, 'image/webp' );
	return is_wp_error( $r ) ? null : $base . $dst_rel;
}

function ej_perf_img_webp( $m ) {
	$tag = $m[0];
	if ( stripos( $tag, '.webp' ) !== false ) { return $tag; }
	// Existing srcset: convert every candidate or leave the tag untouched.
	if ( preg_match( '#\ssrcset="([^"]*)"#i', $tag, $ms ) ) {
		$parts = array();
		foreach ( array_map( 'trim', explode( ',', $ms[1] ) ) as $cand ) {
			$bits = preg_split( '#\s+#', $cand, 2 );
			$wu   = ej_perf_make_webp( $bits[0] );
			if ( ! $wu ) { return $tag; }
			$parts[] = $wu . ( isset( $bits[1] ) ? ' ' . $bits[1] : '' );
		}
		$full = ej_perf_make_webp( $m[1] );
		if ( ! $full ) { return $tag; }
		// Phones (~360-412px CSS at 1.75-3x) need ~600px; WP sizes jump 300 -> 768.
		if ( strpos( $ms[1], ' 600w' ) === false && preg_match( '#\bwidth="(\d+)"#', $tag, $mw ) && (int) $mw[1] >= 1000 ) {
			$six = ej_perf_make_webp( $m[1], 600 );
			if ( $six ) { $parts[] = $six . ' 600w'; }
		}
		$tag = str_replace( $ms[0], ' srcset="' . esc_attr( implode( ', ', $parts ) ) . '"', $tag );
		return str_replace( 'src="' . $m[1] . '"', 'src="' . $full . '"', $tag );
	}
	$full = ej_perf_make_webp( $m[1] );
	if ( ! $full ) { return $tag; }
	$tag = str_replace( 'src="' . $m[1] . '"', 'src="' . $full . '"', $tag );
	$w   = preg_match( '#\bwidth="(\d+)"#', $tag, $mw ) ? (int) $mw[1] : 0;
	if ( $w >= 560 ) {
		$hw   = (int) round( $w / 2 );
		$half = ej_perf_make_webp( $m[1], $hw );
		if ( $half ) {
			$tag = preg_replace( '#<img\b#i', '<img srcset="' . esc_attr( $half . ' ' . $hw . 'w, ' . $full . ' ' . $w . 'w' ) . '"', $tag, 1 );
			if ( stripos( $tag, ' sizes=' ) === false ) { $tag = preg_replace( '#<img\b#i', '<img sizes="(max-width:600px) 92vw, ' . $w . 'px"', $tag, 1 ); }
		}
	}
	return $tag;
}

// Admin-only: purge the whole LiteSpeed page cache (used after front-end changes).
add_action( 'rest_api_init', function () {
	register_rest_route( 'ej/v1', '/purge-all', array(
		'methods'             => 'POST',
		'permission_callback' => function () { return current_user_can( 'manage_options' ); },
		'callback'            => function () {
			do_action( 'litespeed_purge_all' );
			if ( ! headers_sent() ) { header( 'X-LiteSpeed-Purge: *' ); }
			return array( 'ok' => true );
		},
	) );
} );
