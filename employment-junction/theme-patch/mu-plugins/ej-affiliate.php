<?php
/**
 * Plugin Name: EJ Affiliate – Books & Courses
 * Description: "Best Books & Courses" block (book covers + Buy Now, best paid course per exam) on job / admit card / syllabus posts,
 * mock tests and exam hubs. Data: wp-content/uploads/ej-aff/aff.json (built by engine/affiliate/build_aff.py).
 * Links are plain Flipkart / Amazon / Adda247 / Testbook URLs; the Cuelinks script on the site turns them into affiliate links.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

function ej_aff_data() {
	static $d = null;
	if ( null === $d ) {
		$f = WP_CONTENT_DIR . '/uploads/ej-aff/aff.json';
		$d = is_readable( $f ) ? json_decode( (string) file_get_contents( $f ), true ) : array();
		if ( ! is_array( $d ) ) { $d = array(); }
	}
	return $d;
}

function ej_aff_logo( $n ) {
	return content_url( 'uploads/ej-aff/' . $n . '.png' );
}

function ej_aff_amz_tag() {
	$t = trim( (string) get_option( 'ej_amazon_tag', '' ) );
	if ( '' === $t ) { $d = ej_aff_data(); $t = (string) ( $d['amazon_tag'] ?? '' ); }
	return preg_match( '/^[A-Za-z0-9_-]{3,40}$/', $t ) ? $t : '';
}

function ej_aff_amz( $u ) {
	$t = ej_aff_amz_tag();
	return ( $t && false === strpos( $u, 'tag=' ) ) ? $u . ( false === strpos( $u, '?' ) ? '?' : '&' ) . 'tag=' . rawurlencode( $t ) : $u;
}

function ej_aff_card( $b, $rel ) {
	$e   = 'esc_html';
	$amz = ej_aff_amz( $b['amz'] );
	$o   = '<div class="ejaf-b"><span class="ejaf-best">⭐ ' . $e( $b['best'] ) . '</span>';
	if ( ! empty( $b['fk'] ) ) {
		$o .= '<a class="ejaf-bi" href="' . esc_url( $b['fk'] ) . '" ' . $rel . ' data-aff="book-flipkart"><img src="' . esc_url( $b['img'] ) . '" alt="' . esc_attr( $b['t'] . ' by ' . $b['a'] ) . '" loading="lazy" width="200" height="200"></a>'
			. '<h4>' . $e( $b['t'] ) . '</h4><small>' . $e( $b['a'] ) . '</small>'
			. '<a class="ejaf-buy" href="' . esc_url( $b['fk'] ) . '" ' . $rel . ' data-aff="book-flipkart"><img src="' . esc_url( ej_aff_logo( 'flipkart' ) ) . '" alt="" width="18" height="18">Buy Now</a>'
			. '<a class="ejaf-alt" href="' . esc_url( $amz ) . '" ' . $rel . ' data-aff="book-amazon"><img src="' . esc_url( ej_aff_logo( 'amazon' ) ) . '" alt="" width="14" height="14">Also on Amazon</a></div>';
		return $o;
	}
	$fk = 'https://www.flipkart.com/search?q=' . rawurlencode( $b['t'] . ' ' . preg_replace( '/\s*\(.*?\)/', '', $b['a'] ) );
	$o .= '<a class="ejaf-bi ejaf-ph c' . ( abs( crc32( $b['t'] ) ) % 6 ) . '" href="' . esc_url( $amz ) . '" ' . $rel . ' data-aff="book-amazon"><span><b>' . $e( $b['t'] ) . '</b><i>' . $e( $b['a'] ) . '</i></span></a>'
		. '<h4>' . $e( $b['t'] ) . '</h4><small>' . $e( $b['a'] ) . '</small>'
		. '<a class="ejaf-buy amz" href="' . esc_url( $amz ) . '" ' . $rel . ' data-aff="book-amazon"><img src="' . esc_url( ej_aff_logo( 'amazon' ) ) . '" alt="" width="18" height="18">Buy on Amazon</a>'
		. '<a class="ejaf-alt" href="' . esc_url( $fk ) . '" ' . $rel . ' data-aff="book-flipkart"><img src="' . esc_url( ej_aff_logo( 'flipkart' ) ) . '" alt="" width="14" height="14">Also on Flipkart</a></div>';
	return $o;
}

// Settings -> General: Amazon Associates tracking ID (appended to every Amazon link on the site)
add_action( 'admin_init', function () {
	register_setting( 'general', 'ej_amazon_tag', array( 'type' => 'string', 'sanitize_callback' => function ( $v ) { return preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $v ); } ) );
	add_settings_field( 'ej_amazon_tag', 'Amazon Associates tag', function () {
		echo '<input name="ej_amazon_tag" id="ej_amazon_tag" class="regular-text" value="' . esc_attr( get_option( 'ej_amazon_tag', '' ) ) . '" placeholder="e.g. employmentj-21"><p class="description">Added as &amp;tag=… to every Amazon link (book blocks and book lists).</p>';
	}, 'general' );
} );

// any other amazon.in link in content (exam book lists, old posts) gets the tag too
add_filter( 'the_content', function ( $c ) {
	if ( ! ej_aff_amz_tag() || false === strpos( $c, 'amazon.in' ) ) { return $c; }
	return preg_replace_callback( '~href="(https://www\.amazon\.in/[^"]*)"~', function ( $m ) { return 'href="' . esc_url( ej_aff_amz( html_entity_decode( $m[1] ) ) ) . '"'; }, $c );
}, 99 );

function ej_aff_block( $key, $where = 'post' ) {
	$d   = ej_aff_data();
	$set = $d['sets'][ $key ] ?? ( $d['sets']['general'] ?? null );
	if ( ! $set || ( empty( $set['books'] ) && empty( $set['adda'] ) ) ) { return ''; }
	$e     = 'esc_html';
	$label = $set['label'];
	$rel   = 'target="_blank" rel="sponsored nofollow noopener"';
	$h     = 'general' === $key ? 'Best Books &amp; Courses for Govt Exam Preparation' : 'Best Books &amp; Courses for ' . $e( $label ) . ' Preparation';
	$o     = '<section class="ejaf" id="best-books"><div class="ejaf-hd"><span class="ejaf-tag">📚 RECOMMENDED BY EMPLOYMENT JUNCTION</span><h2>' . $h . '</h2>'
		. '<p>The books toppers trust and the most complete course for ' . ( 'general' === $key ? 'govt exams' : $e( $label ) ) . ' – start preparing today.</p></div>';

	// courses: max 2 partners (Adda247 = highest commission, Testbook)
	$c = '';
	if ( ! empty( $set['adda'] ) ) {
		$a   = $set['adda'];
		$img = ! empty( $a['img'] ) ? '<img src="' . esc_url( $a['img'] ) . '" alt="' . esc_attr( $a['title'] ) . '" loading="lazy" width="120" height="120">' : '<img src="' . esc_url( ej_aff_logo( 'adda247' ) ) . '" alt="Adda247" loading="lazy" width="120" height="120">';
		$pr  = '';
		if ( ! empty( $a['price'] ) ) {
			$pr = '<div class="ejaf-pr"><b>₹' . number_format_i18n( $a['price'] ) . '</b>';
			if ( ! empty( $a['mrp'] ) && $a['mrp'] > $a['price'] ) {
				$pr .= '<s>₹' . number_format_i18n( $a['mrp'] ) . '</s><em>' . round( 100 - 100 * $a['price'] / $a['mrp'] ) . '% off</em>';
			}
			$pr .= '</div>';
		}
		$c .= '<div class="ejaf-c"><a class="ejaf-ci" href="' . esc_url( $a['url'] ) . '" ' . $rel . ' data-aff="course-adda247">' . $img . '</a><div class="ejaf-cb">'
			. '<span class="ejaf-best">🏆 Most complete course' . ( empty( $a['generic'] ) ? ' for ' . $e( $label ) : '' ) . '</span><h3>' . $e( $a['title'] ) . '</h3>'
			. '<small>Live classes · Video course · Mock tests · eBooks</small>' . $pr
			. '<a class="ejaf-buy" href="' . esc_url( $a['url'] ) . '" ' . $rel . ' data-aff="course-adda247"><img src="' . esc_url( ej_aff_logo( 'adda247' ) ) . '" alt="" width="18" height="18">Join Now on Adda247</a></div></div>';
	}
	if ( ! empty( $set['tb'] ) ) {
		$t  = $set['tb'];
		$c .= '<div class="ejaf-c"><a class="ejaf-ci tb" href="' . esc_url( $t['url'] ) . '" ' . $rel . ' data-aff="course-testbook"><img src="' . esc_url( ej_aff_logo( 'testbook' ) ) . '" alt="Testbook" loading="lazy" width="120" height="120"></a><div class="ejaf-cb">'
			. '<span class="ejaf-best">🎯 Exam-level mock tests</span><h3>Testbook Pass – ' . ( 'general' === $key ? 'All Govt Exams' : $e( $label ) ) . ' Test Series</h3>'
			. '<small>Latest-pattern mocks · All-India rank · Detailed solutions</small>'
			. '<a class="ejaf-buy tb" href="' . esc_url( $t['url'] ) . '" ' . $rel . ' data-aff="course-testbook"><img src="' . esc_url( ej_aff_logo( 'testbook' ) ) . '" alt="" width="18" height="18">Get Testbook Pass</a></div></div>';
	}
	if ( $c ) { $o .= '<div class="ejaf-cs">' . $c . '</div>'; }

	// books: EVERY recommended book for the exam. Flipkart cover + Buy Now when matched, else Amazon card. Books page: all, by subject.
	if ( ! empty( $set['books'] ) ) {
		$all = $set['books'];
		$n   = count( $all );
		$o  .= '<h3 class="ejaf-sub">📘 Best Books' . ( $n > 4 ? ' <small>(' . $n . ' books)</small>' : '' ) . '</h3>';
		if ( 'books' === $where ) {
			$g = null;
			foreach ( $all as $b ) {
				$bg = $b['g'] ?? '';
				if ( $bg !== $g ) {
					$o .= ( null === $g ? '' : '</div>' ) . ( $bg ? '<h4 class="ejaf-g">' . $e( $bg ) . '</h4>' : '' ) . '<div class="ejaf-bs">';
					$g  = $bg;
				}
				$o .= ej_aff_card( $b, $rel );
			}
			$o .= '</div>';
		} else {
			$lim = 'post' === $where ? 4 : 8;
			$o  .= '<div class="ejaf-bs">' . implode( '', array_map( function ( $b ) use ( $rel ) { return ej_aff_card( $b, $rel ); }, array_slice( $all, 0, $lim ) ) ) . '</div>';
			if ( $n > $lim ) {
				$o .= '<details class="ejaf-more"><summary>📚 Show all ' . $n . ' books' . ( 'general' === $key ? '' : ' for ' . $e( $label ) ) . ' ▾</summary><div class="ejaf-bs">'
					. implode( '', array_map( function ( $b ) use ( $rel ) { return ej_aff_card( $b, $rel ); }, array_slice( $all, $lim ) ) ) . '</div></details>';
			}
			if ( ! empty( $set['page'] ) ) {
				$o .= '<p class="ejaf-all"><a href="' . esc_url( home_url( $set['page'] ) ) . '">📖 Subject-wise book list for ' . $e( $label ) . ' →</a></p>';
			}
		}
	}
	$o .= '<p class="ejaf-disc">Check the latest price and edition on the store before buying. Some links are affiliate links – we may earn a small commission at no extra cost to you. '
		. '<a href="' . esc_url( home_url( '/affiliate-disclosure/' ) ) . '">Disclosure</a></p></section>';
	return $o;
}

add_filter( 'the_content', function ( $c ) {
	if ( is_admin() || ! is_singular() || ! in_the_loop() || ! is_main_query() ) { return $c; }
	$p = get_post();
	if ( ! $p ) { return $c; }
	$d  = ej_aff_data();
	$pt = $p->post_type;

	if ( 'ej_test' === $pt ) { // mock test page: replace the old text-only book list
		$k   = $d['tests'][ $p->post_name ] ?? 'general';
		$blk = ej_aff_block( $k, 'test' );
		if ( ! $blk ) { return $c; }
		$n = 0;
		$c = preg_replace( '~<h2 id="books">.*?</div>(\s*<p><small>[^<]*Amazon Associate[^<]*</small></p>)?~s', $blk, $c, 1, $n );
		return $n ? $c : $c . $blk;
	}
	if ( 'ej_exam' === $pt ) { // exam hub: block on the hub page and on its Books page
		$top = $p;
		while ( $top->post_parent ) { $top = get_post( $top->post_parent ); }
		if ( ! isset( $d['sets'][ $top->post_name ] ) ) { return $c; }
		if ( $p->ID !== $top->ID && 'books' !== $p->post_name ) { return $c; }
		$blk = ej_aff_block( $top->post_name, 'books' === $p->post_name ? 'books' : 'post' );
		if ( 'books' === $p->post_name ) {   // the full block replaces the plain text book list
			$n = 0;
			$c = preg_replace_callback( '~<h3>.*?(?=<h2|$)~s', function () use ( $blk ) { return $blk; }, $c, 1, $n );
			return $n ? $c : $c . $blk;
		}
		$pos = ej_aff_anchor( $c );
		return false === $pos ? $c . $blk : substr( $c, 0, $pos ) . $blk . substr( $c, $pos );
	}
	if ( in_array( $pt, array( 'ej_job', 'ej_admit_card', 'ej_syllabus', 'ej_answer_key', 'ej_result', 'ej_schedule', 'post' ), true ) ) {
		$blk = ej_aff_block( $d['posts'][ $p->post_name ] ?? 'general', 'post' );
		if ( ! $blk ) { return $c; }
		$pos = ej_aff_anchor( $c );
		return false === $pos ? $c . $blk : substr( $c, 0, $pos ) . $blk . substr( $c, $pos );
	}
	return $c;
}, 20 );

// insert before "How to Apply", else before "Important Links", else before the FAQ
function ej_aff_anchor( $c ) {
	foreach ( array( '~<h2[^>]*>[^<]*How to (Apply|Download|Check)~i', '~<h2[^>]*>[^<]*Important Links~i', '~<h2[^>]*>[^<]*(FAQ|Frequently Asked)~i' ) as $rx ) {
		if ( preg_match( $rx, $c, $m, PREG_OFFSET_CAPTURE ) ) { return $m[0][1]; }
	}
	return false;
}

add_action( 'wp_head', function () {
	if ( ! is_singular() ) { return; }
	echo '<style id="ej-aff">.ejaf{margin:26px 0;padding:18px 16px 14px;border:1px solid #e2e8f0;border-radius:16px;background:linear-gradient(180deg,#f8fbff,#fff 160px);contain:inline-size;max-width:100%}'
		. '.ejaf *{box-sizing:border-box}.ejaf-hd h2{margin:6px 0 4px!important;font-size:20px!important;line-height:1.3;color:#0b2a66!important}.ejaf-hd p{margin:0 0 12px!important;color:#475569;font-size:14px}'
		. '.ejaf-tag{display:inline-block;background:#0b3d91;color:#fff;font-size:11px;font-weight:800;letter-spacing:.5px;padding:4px 10px;border-radius:99px}'
		. '.ejaf-cs{display:grid;grid-template-columns:1fr;gap:12px;margin:4px 0 6px}@media(min-width:760px){.ejaf-cs{grid-template-columns:1fr 1fr}}'
		. '.ejaf-c{display:flex;gap:12px;align-items:stretch;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px;box-shadow:0 4px 14px rgba(15,23,42,.06)}'
		. '.ejaf-ci{flex:0 0 96px;display:flex;align-items:center;justify-content:center;background:#f1f5f9;border-radius:10px;overflow:hidden}.ejaf-ci img{width:96px;height:96px;object-fit:contain;margin:0!important}'
		. '.ejaf-ci.tb{background:#eef6ff}.ejaf-ci.tb img{width:64px;height:64px}'
		. '.ejaf-cb{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.ejaf-cb h3{margin:2px 0 0!important;font-size:15px!important;line-height:1.3;color:#0f172a!important;overflow-wrap:anywhere}'
		. '.ejaf small{color:#64748b;font-size:12px;line-height:1.35}.ejaf-pr{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}.ejaf-pr b{font-size:18px;color:#0f172a}.ejaf-pr s{color:#94a3b8;font-size:13px}.ejaf-pr em{color:#15803d;font-style:normal;font-weight:800;font-size:12.5px}'
		. '.ejaf-best{align-self:flex-start;background:#fff7e6;color:#9a3412;border:1px solid #fed7aa;font-size:11px;font-weight:800;padding:3px 8px;border-radius:99px;line-height:1.3}'
		. '.ejaf-buy{margin-top:auto;display:inline-flex!important;align-items:center;justify-content:center;gap:7px;background:linear-gradient(135deg,#ff9f00,#fb641b)!important;color:#fff!important;font-weight:800!important;font-size:14px!important;'
		. 'padding:9px 14px!important;border-radius:10px!important;text-decoration:none!important;box-shadow:0 4px 12px rgba(251,100,27,.3);border:0!important}.ejaf-buy:hover{filter:brightness(1.06)}'
		. '.ejaf-buy img{width:18px!important;height:18px!important;margin:0!important;border-radius:4px;background:#fff;padding:1px}.ejaf-buy.tb{background:linear-gradient(135deg,#0ea5e9,#2563eb)!important;box-shadow:0 4px 12px rgba(37,99,235,.28)}'
		. '.ejaf-sub{margin:16px 0 8px!important;font-size:16px!important;color:#0b2a66!important}'
		. '.ejaf-bs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(min-width:760px){.ejaf-bs{grid-template-columns:repeat(4,minmax(0,1fr))}}'
		. '.ejaf-b{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:10px;min-width:0;box-shadow:0 4px 14px rgba(15,23,42,.05)}'
		. '.ejaf-bi{display:flex;align-items:center;justify-content:center;aspect-ratio:3/4;background:#f8fafc;border-radius:10px;overflow:hidden;margin:2px 0}.ejaf-bi img{width:100%;height:100%;object-fit:contain;margin:0!important;transition:transform .2s}.ejaf-bi:hover img{transform:scale(1.04)}'
		. '.ejaf-b h4{margin:2px 0 0!important;font-size:13.5px!important;line-height:1.3;color:#0f172a!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:35px}'
		. '.ejaf-b small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ejaf-b .ejaf-best{font-size:10.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:31px}'
		. '.ejaf-b .ejaf-buy{width:100%;font-size:13.5px!important;padding:8px 10px!important}'
		. '.ejaf-alt{display:flex;align-items:center;justify-content:center;gap:5px;font-size:12px;font-weight:700;color:#334155!important;text-decoration:none!important;padding:5px;border:1px solid #e2e8f0;border-radius:8px}'
		. '.ejaf-alt img{width:14px!important;height:14px!important;margin:0!important}.ejaf-g{margin:16px 0 8px!important;font-size:15px!important;color:#0f172a!important;border-left:4px solid #fb641b;padding-left:8px}'
		. '.ejaf-more{margin:10px 0 0}.ejaf-more summary{cursor:pointer;font-weight:800;color:#0b3d91;padding:10px;border:1px dashed #93c5fd;border-radius:10px;text-align:center;list-style:none;background:#f8fbff}.ejaf-more[open] summary{margin-bottom:10px}'
		. '.ejaf-all{margin:10px 0 0!important;text-align:center;font-weight:700}'
		. '.ejaf-ph span{display:flex;flex-direction:column;justify-content:center;gap:8px;width:100%;height:100%;padding:14px 10px;color:#fff;text-align:center;line-height:1.25}.ejaf-ph b{font-size:14px}.ejaf-ph i{font-size:11.5px;opacity:.9;font-style:normal}'
		. '.ejaf-ph.c0{background:linear-gradient(160deg,#1e3a8a,#3b82f6)}.ejaf-ph.c1{background:linear-gradient(160deg,#7c2d12,#f97316)}.ejaf-ph.c2{background:linear-gradient(160deg,#14532d,#22c55e)}.ejaf-ph.c3{background:linear-gradient(160deg,#581c87,#a855f7)}.ejaf-ph.c4{background:linear-gradient(160deg,#7f1d1d,#ef4444)}.ejaf-ph.c5{background:linear-gradient(160deg,#134e4a,#14b8a6)}'
		. '.ejaf-buy.amz{background:linear-gradient(135deg,#ffd814,#f7ca00)!important;color:#0f1111!important;box-shadow:0 4px 12px rgba(247,202,0,.35)}.ejaf-disc{margin:12px 0 0!important;font-size:11.5px!important;color:#94a3b8!important;line-height:1.4}.ejaf-disc a{color:#64748b!important}</style>' . "\n";
}, 30 );

add_action( 'wp_footer', function () {
	if ( ! is_singular() ) { return; }
	echo "<script>document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-aff]');if(a&&window.gtag){gtag('event','affiliate_click',{partner:a.getAttribute('data-aff'),page:location.pathname,link_url:a.href});}},true);</script>\n";
}, 5 );
