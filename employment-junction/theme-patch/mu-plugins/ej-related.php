<?php
/**
 * Plugin Name: EJ Related Content (internal linking)
 * Description: Adds contextual internal links to every page (7 Dec 2026):
 *   - job / admit card / result / answer key / syllabus / exam date / mock test / blog post:
 *     "Related updates" scored by same official website + shared organisation/exam words (journey job → admit card →
 *     answer key → result), related mock tests, and Previous / Next in the same section (so no page is an orphan).
 *   - exam guide pages: latest updates of that exam + other guides of the same group.
 *   - private-jobs company pages: companies of the same industry + previous / next company.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

const EJ_REL_TYPES = array( 'ej_job', 'ej_admit_card', 'ej_result', 'ej_answer_key', 'ej_syllabus', 'ej_schedule', 'ej_test', 'post' );
const EJ_REL_VER   = 'v3';

function ej_rel_label( $type ) {
	$l = array(
		'ej_job' => array( '💼', 'Job' ), 'ej_admit_card' => array( '🎫', 'Admit Card' ), 'ej_result' => array( '🏆', 'Result' ),
		'ej_answer_key' => array( '🔑', 'Answer Key' ), 'ej_syllabus' => array( '📚', 'Syllabus' ), 'ej_schedule' => array( '📅', 'Exam Date' ),
		'ej_test' => array( '🎯', 'Mock Test' ), 'post' => array( '📰', 'Update' ), 'ej_exam' => array( '🏛️', 'Exam Guide' ), 'page' => array( '🏢', 'Careers' ),
	);
	return isset( $l[ $type ] ) ? $l[ $type ] : array( '🔗', 'Page' );
}

/** Words that say nothing about WHICH organisation / exam a page is about. */
function ej_rel_stop() {
	static $s = null;
	if ( null === $s ) {
		$s = array_flip( explode( ' ', 'recruitment apply online offline posts post vacancy vacancies notification notice out download admit card cards result results answer key keys syllabus exam exams examination pattern date dates schedule for the and of in to by on with at from till last check pdf link links release released list merit cut off cutoff mock test tests as per official questions question new final provisional hall ticket call letter score scorecard marks tier paper papers prelims prelim mains main phase stage round i ii iii iv v vi out now live open closed application form forms extended extension 2024 2025 2026 2027 2028 jobs job free online cbt cbe written interview dv document verification city slip intimation details detail total full latest update updates direct candidates candidate selected selection shortlist shortlisted qualified a an or is are be will this that its your all any see more how what when who which why where about pdfs objection objections response sheet sheets level grade group posts year years based wise state central govt government various other trainee trainees junior senior assistant officer officers apprentice apprentices exam-pattern day days week weeks month months' ) );
	}
	return $s;
}

function ej_rel_tokens( $title ) {
	$title = html_entity_decode( wp_strip_all_tags( $title ), ENT_QUOTES, 'UTF-8' );
	$title = preg_replace( '/\s*\([a-z0-9.-]+\.[a-z]{2,}\)\s*$/i', '', $title );     // trailing "(host)"
	$title = preg_replace( '/\s[–—-]\s.*$/u', '', $title );                          // keep the part before " – "
	$stop  = ej_rel_stop();
	$out   = array();
	foreach ( preg_split( '/[^\p{L}\p{N}]+/u', $title ) as $w ) {
		if ( '' === $w || ctype_digit( $w ) ) { continue; }
		$lw = mb_strtolower( $w );
		if ( isset( $stop[ $lw ] ) || mb_strlen( $lw ) < 2 ) { continue; }
		// acronyms (SSC, BPSC, CHSL, ISRO, VSSC …) identify the organisation/exam: weight 3; other words 1
		// post / level acronyms (UG, SI, MTS, JE …) are shared by many organisations: weight 1
		$weak = array( 'ug' => 1, 'pg' => 1, 'si' => 1, 'asi' => 1, 'mts' => 1, 'je' => 1, 'jr' => 1, 'sr' => 1, 'gd' => 1, 'ldc' => 1, 'udc' => 1, 'tgt' => 1, 'pgt' => 1, 'prt' => 1, 'mt' => 1, 'po' => 1, 'hc' => 1, 'ae' => 1, 'aee' => 1, 'jen' => 1, 'lt' => 1, 'it' => 1, 'gk' => 1, 'cet' => 1, 'ssa' => 1, 'dv' => 1, 'pet' => 1, 'pst' => 1, 'ii' => 1, 'cen' => 1, 'advt' => 1, 'no' => 1 );
		$out[ $lw ] = ( preg_match( '/^[A-Z][A-Z0-9&]{1,9}$/', $w ) && ! isset( $weak[ $lw ] ) ) ? 3 : max( isset( $out[ $lw ] ) ? $out[ $lw ] : 0, 1 );
	}
	return $out;
}

function ej_rel_host( $title ) {
	return preg_match( '/\(([a-z0-9.-]+\.[a-z]{2,})\)\s*$/i', html_entity_decode( $title ), $m ) ? strtolower( preg_replace( '/^www\./', '', $m[1] ) ) : '';
}

/** State hub of an update page, from words / commission names in its title and the official host. */
function ej_rel_state( $title ) {
	$t = ' ' . strtolower( html_entity_decode( $title, ENT_QUOTES, 'UTF-8' ) ) . ' ';
	$map = array(
		'andhra-pradesh' => 'andhra pradesh|appsc|\\bap |\\.ap\\.gov|apssb|ap dsc|aphc', 'assam' => 'assam|apsc|slprb|\\.assam\\.', 'bihar' => 'bihar|bpsc|bssc|csbc|bpssc|patna|\\.bihar\\.',
		'chhattisgarh' => 'chhattisgarh|cgpsc|cg vyapam|cgssb|vyapamcg|cspdcl|\\.cg\\.', 'delhi' => 'delhi|dsssb|mcd ', 'gujarat' => 'gujarat|gpsc|gsssb|gpssb|ojas|\\.gujarat\\.',
		'haryana' => 'haryana|hpsc|hssc|\\.hry\\.|\\.haryana\\.', 'himachal-pradesh' => 'himachal|hppsc|hprca|hpseb|\\.hp\\.gov', 'jammu-and-kashmir' => 'jammu|kashmir|j&k|jkssb|jkpsc|\\.jk\\.',
		'jharkhand' => 'jharkhand|jpsc|jssc|\\.jharkhand\\.', 'karnataka' => 'karnataka|kpsc|kea |\\.karnataka\\.|bengaluru', 'kerala' => 'kerala|keralapsc|kpsc kerala|\\.kerala\\.',
		'madhya-pradesh' => 'madhya pradesh|mppsc|mpesb|\\bmp |\\.mp\\.gov|mppgcl', 'maharashtra' => 'maharashtra|mpsc rajya|mahagenco|mumbai|bombay|pune|\\.maharashtra\\.|mahatransco',
		'manipur' => 'manipur', 'meghalaya' => 'meghalaya|shillong|merb', 'nagaland' => 'nagaland', 'odisha' => 'odisha|opsc|ossc|osssc|optcl|\\.odisha\\.|bhadrak|oavs|oav\\.', 'punjab' => 'punjab|ppsc|psssb|kapurthala|sbs nagar',
		'rajasthan' => 'rajasthan|rpsc|rssb|rsmssb|\\.rajasthan\\.', 'tamil-nadu' => 'tamil nadu|tnpsc|tnusrb|trb tn|\\.tn\\.gov|chennai', 'telangana' => 'telangana|tspsc|tgpsc|tslprb|\\.telangana\\.|hyderabad',
		'uttar-pradesh' => 'uttar pradesh|uppsc|upsssc|uppbpb|upprpb|\\bup police|allahabad|mahoba|ballia|\\.up\\.(nic|gov)|upanganwadi', 'uttarakhand' => 'uttarakhand|ukpsc|uksssc|\\.uk\\.gov',
		'west-bengal' => 'west bengal|wbssc|wbpsc|wbhealth|kolkata|westbengalssc|\\.wb\\.gov|purulia',
	);
	if ( preg_match( '/^ (ssc|upsc|rrb|rrc|ibps|sbi|nta|cbse|ctet|nda|cds|afcat|ugc|iit|aiims|esic|epfo|isro|drdo|bsf|crpf|cisf|itbp|ssb|indian army|indian navy|indian air force)\b/', $t ) ) { return ''; }   // central exams
	if ( preg_match( '/assam rifles|punjab (&|and) sind bank|punjab national bank/', $t ) ) { return ''; }
	foreach ( $map as $slug => $re ) {
		// short commission names (apsc, ppsc, kpsc …) only as whole words, so keralapsc ≠ apsc and uppsc ≠ ppsc
		$alts = array_map( function ( $x ) { return preg_match( '/^[a-z]{2,6}$/', $x ) ? '(?<![a-z])' . $x . '(?![a-z])' : $x; }, explode( '|', $re ) );
		if ( preg_match( '/(' . implode( '|', $alts ) . ')/', $t ) ) { return $slug; }
	}
	return '';
}

/** Light index of every published update / test / post (rebuilt when any of them is saved). */
function ej_rel_index() {
	$idx = get_transient( 'ej_rel_idx_' . EJ_REL_VER );
	if ( is_array( $idx ) ) { return $idx; }
	global $wpdb;
	$in   = "'" . implode( "','", array_map( 'esc_sql', EJ_REL_TYPES ) ) . "'";
	$rows = $wpdb->get_results( "SELECT ID, post_type, post_title, post_date FROM {$wpdb->posts} WHERE post_status='publish' AND post_type IN ($in) ORDER BY post_date DESC" );
	$idx  = array();
	foreach ( $rows as $r ) {
		$idx[ (int) $r->ID ] = array( $r->post_type, $r->post_title, strtotime( $r->post_date ), ej_rel_host( $r->post_title ), ej_rel_tokens( $r->post_title ) );
	}
	set_transient( 'ej_rel_idx_' . EJ_REL_VER, $idx, 6 * HOUR_IN_SECONDS );
	return $idx;
}

add_action( 'save_post', function ( $id, $post ) {
	if ( in_array( $post->post_type, EJ_REL_TYPES, true ) ) {
		delete_transient( 'ej_rel_idx_' . EJ_REL_VER );
		update_option( 'ej_rel_gen', (int) get_option( 'ej_rel_gen', 0 ) + 1, false );   // invalidates per-page caches
	}
}, 10, 2 );

/** Related items for one indexed post: [ [id, score], … ] */
function ej_rel_compute( $id, $idx ) {
	if ( ! isset( $idx[ $id ] ) ) { return array( array(), array(), array() ); }
	list( $type, , $date, $host, $tok ) = $idx[ $id ];
	// how many posts share a host: a host used by many posts (ssc.gov.in) needs a shared exam word as well
	static $hostn = null;
	if ( null === $hostn ) {
		$hostn = array();
		foreach ( $idx as $x ) { if ( $x[3] ) { $hostn[ $x[3] ] = isset( $hostn[ $x[3] ] ) ? $hostn[ $x[3] ] + 1 : 1; } }
	}
	$upd = array(); $tests = array(); $weak = array();
	foreach ( $idx as $oid => $o ) {
		if ( $oid === $id ) { continue; }
		$s = 0;
		foreach ( $tok as $w => $wt ) { if ( isset( $o[4][ $w ] ) ) { $s += min( $wt, $o[4][ $w ] ); } }
		if ( $host && $host === $o[3] ) { $s += ( $hostn[ $host ] > 12 ? 1 : 4 ); }
		if ( $s < ( 'ej_test' === $type && 'ej_test' === $o[0] ? 1 : 3 ) ) {   // topic tests: any shared subject word
			if ( $s >= 1 && 'ej_test' !== $o[0] ) { $weak[] = array( $oid, $s + max( 0, 1 - abs( $date - $o[2] ) / ( 60 * DAY_IN_SECONDS ) ) ); }   // same kind of post
			continue;
		}
		if ( $o[0] !== $type ) { $s += 1; }                                   // journey: job → admit card → result
		$s += max( 0, 1 - abs( $date - $o[2] ) / ( 120 * DAY_IN_SECONDS ) );  // same cycle (closer dates) first
		if ( 'ej_test' === $o[0] ) { $tests[] = array( $oid, $s ); } else { $upd[] = array( $oid, $s ); }
	}
	$by = function ( $a, $b ) { return $b[1] <=> $a[1]; };
	usort( $upd, $by ); usort( $tests, $by );
	if ( count( $upd ) < 4 && 'ej_test' !== $type ) {   // unique organisation: similar posts, then the latest of this section
		usort( $weak, $by );
		$have = array_column( $upd, 0 );
		foreach ( $weak as $w ) { if ( count( $upd ) >= 4 ) { break; } if ( ! in_array( $w[0], $have, true ) ) { $upd[] = $w; $have[] = $w[0]; } }
		foreach ( $idx as $oid => $o ) {
			if ( count( $upd ) >= 4 ) { break; }
			if ( $oid !== $id && $o[0] === $type && ! in_array( $oid, $have, true ) ) { $upd[] = array( $oid, 0 ); $have[] = $oid; }
		}
	}
	// previous / next in the same section (by date) – every page gets at least two inbound links
	$same = array();
	foreach ( $idx as $oid => $o ) { if ( $o[0] === $type ) { $same[] = $oid; } }   // already newest first
	$pos  = array_search( $id, $same, true );
	$nav  = array(
		'newer' => ( false !== $pos && $pos > 0 ) ? $same[ $pos - 1 ] : 0,
		'older' => ( false !== $pos && $pos < count( $same ) - 1 ) ? $same[ $pos + 1 ] : 0,
	);
	return array( array_slice( $upd, 0, 8 ), array_slice( $tests, 0, 3 ), $nav );
}

function ej_rel_css() {
	return '<style>.ej-rel{margin:26px 0 10px;padding:16px;border:1px solid #e2e8f0;border-radius:14px;background:#f8fafc}'
		. '.ej-rel h3{margin:0 0 10px!important;font-size:18px!important;color:#0f172a}'
		. '.ej-rel ul{list-style:none;margin:0!important;padding:0!important;display:grid;gap:8px}'
		. '.ej-rel li{margin:0!important;padding:0!important}'
		. '.ej-rel li a{display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:#fff;border:1px solid #e5e7eb;color:#1e293b;text-decoration:none;font-size:15px;line-height:1.4}'
		. '.ej-rel li a:hover{border-color:#6366f1}.ej-rel small{display:inline-block;flex:none;padding:1px 7px;border-radius:999px;background:#eef2ff;color:#4338ca;font-size:12px;font-weight:700;margin-top:2px}'
		. '.ej-rel-nav{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.ej-rel-nav a{flex:1 1 240px;padding:9px 11px;border-radius:10px;background:#fff;border:1px dashed #cbd5e1;color:#334155;text-decoration:none;font-size:14px}'
		. '@media(min-width:760px){.ej-rel ul{grid-template-columns:1fr 1fr}}</style>';
}

function ej_rel_item( $id, $type = null ) {
	$type = $type ? $type : get_post_type( $id );
	$l    = ej_rel_label( $type );
	$t    = html_entity_decode( get_the_title( $id ), ENT_QUOTES, 'UTF-8' );
	return '<li><a href="' . esc_url( get_permalink( $id ) ) . '"><small>' . $l[0] . ' ' . esc_html( $l[1] ) . '</small><span>' . esc_html( $t ) . '</span></a></li>';
}

/** Block for job / admit card / result / answer key / syllabus / exam date / mock test / post. */
function ej_rel_block_updates( $id ) {
	$idx = ej_rel_index();
	list( $upd, $tests, $nav ) = ej_rel_compute( $id, $idx );
	$type = get_post_type( $id );
	$html = '';
	if ( 'ej_test' === $type ) {   // mock test page: other tests of the same exam first, then updates
		$list = array_merge( $tests, $upd );
		$list = array_slice( $list, 0, 8 );
		if ( $list ) {
			$html .= '<h3>🔗 Related Mock Tests &amp; Updates</h3><ul>' . implode( '', array_map( function ( $x ) { return ej_rel_item( $x[0] ); }, $list ) ) . '</ul>';
		}
	} else {
		$list = array_slice( $upd, 0, 6 );
		if ( $list ) {
			$html .= '<h3>🔗 Related Updates</h3><ul>' . implode( '', array_map( function ( $x ) { return ej_rel_item( $x[0] ); }, $list ) ) . '</ul>';
		}
		if ( $tests ) {
			$html .= '<h3 style="margin-top:16px!important">🎯 Practice for this exam</h3><ul>' . implode( '', array_map( function ( $x ) { return ej_rel_item( $x[0] ); }, array_slice( $tests, 0, 2 ) ) ) . '</ul>';
		}
	}
	$l  = ej_rel_label( $type );
	$nv = '';
	if ( $nav['older'] ) { $nv .= '<a href="' . esc_url( get_permalink( $nav['older'] ) ) . '">← Previous ' . esc_html( $l[1] ) . ': ' . esc_html( html_entity_decode( get_the_title( $nav['older'] ), ENT_QUOTES, 'UTF-8' ) ) . '</a>'; }
	if ( $nav['newer'] ) { $nv .= '<a href="' . esc_url( get_permalink( $nav['newer'] ) ) . '" style="text-align:right">Next ' . esc_html( $l[1] ) . ' →: ' . esc_html( html_entity_decode( get_the_title( $nav['newer'] ), ENT_QUOTES, 'UTF-8' ) ) . '</a>'; }
	$st = ( 'ej_test' === $type ) ? '' : ej_rel_state( get_the_title( $id ) );
	if ( $st ) {
		$nv .= '<a href="' . esc_url( home_url( '/' . $st . '-govt-jobs-2026/' ) ) . '">📍 All ' . esc_html( ucwords( str_replace( array( '-and-', '-' ), array( ' & ', ' ' ), $st ) ) ) . ' Govt Jobs 2026</a>';
	}
	if ( 'ej_test' === $type ) { $nv .= '<a href="' . esc_url( home_url( '/mock-test/' ) ) . '">🎯 All Free Mock Tests</a>'; }
	if ( $nv ) { $html .= '<div class="ej-rel-nav">' . $nv . '</div>'; }
	return $html;
}

/** Exam guide pages: latest updates of this exam (same patterns as the "exam guide" box) + sibling guides. */
function ej_rel_block_exam( $id ) {
	$root = $id;
	foreach ( get_post_ancestors( $id ) as $a ) { $root = $a; }
	$key = get_post_field( 'post_name', $root );
	$pat = null; $name = '';
	if ( function_exists( 'ej_exam_link_map' ) ) {
		foreach ( ej_exam_link_map() as $m ) { if ( $m[0] === $key ) { $pat = $m[2]; $name = $m[1]; } }
	}
	$html = '';
	if ( $pat ) {
		$hits = array();
		foreach ( ej_rel_index() as $oid => $o ) {
			if ( 'ej_test' === $o[0] || 'post' === $o[0] ) { continue; }
			$t = preg_replace( '/\s*\([a-z0-9.-]+\.[a-z]{2,}\)\s*$/i', '', html_entity_decode( $o[1], ENT_QUOTES, 'UTF-8' ) );
			if ( preg_match( $pat, $t ) ) { $hits[] = $oid; }
			if ( count( $hits ) >= 6 ) { break; }   // index is newest first
		}
		if ( $hits ) {
			$html .= '<h3>📢 Latest ' . esc_html( $name ) . ' Updates</h3><ul>' . implode( '', array_map( 'ej_rel_item', $hits ) ) . '</ul>';
		}
	}
	// other exam guides of the same family: neighbours in the exam map (grouped SSC, police, bank, railway, entrance, defence, PSC)
	if ( function_exists( 'ej_exam_link_map' ) ) {
		$keys = array_column( ej_exam_link_map(), 1, 0 );
		$fam  = function ( $k ) { return preg_match( '/^(ssc|delhi-police|up-police|bihar-police)/', $k ) ? 'ssc-police' : ( preg_match( '/^(ibps|sbi)/', $k ) ? 'bank' : ( preg_match( '/^rrb/', $k ) ? 'rail' : ( preg_match( '/^(jee|neet|cuet|ctet)/', $k ) ? 'entrance' : ( preg_match( '/^(afcat|upsc-cds|upsc-nda)/', $k ) ? 'defence' : 'psc' ) ) ) ); };
		$mine = $fam( $key );
		$pick = array();
		foreach ( $keys as $k => $nm ) { if ( $k !== $key && $fam( $k ) === $mine ) { $pick[] = $k; } }
		if ( count( $pick ) < 4 ) { foreach ( array( 'ssc-cgl', 'upsc-cse', 'ibps-po', 'rrb-ntpc' ) as $k ) { if ( $k !== $key && ! in_array( $k, $pick, true ) ) { $pick[] = $k; } } }
		$pick = array_slice( $pick, 0, 6 );
		$html .= '<h3 style="margin-top:16px!important">🏛️ Other Free Exam Guides</h3><ul>';
		foreach ( $pick as $k ) {
			$html .= '<li><a href="' . esc_url( home_url( '/exam/' . $k . '/' ) ) . '"><small>🏛️ Exam Guide</small><span>' . esc_html( $keys[ $k ] ) . ' – Syllabus, Pattern, Books &amp; Free Mock Tests</span></a></li>';
		}
		$html .= '</ul>';
	}
	return $html;
}

/** Private-jobs company pages: same-industry companies + previous / next company. */
function ej_rel_block_private( $id ) {
	static $map = null;
	if ( null === $map ) {
		$f   = __DIR__ . '/ej-related-private.json';
		$map = file_exists( $f ) ? json_decode( file_get_contents( $f ), true ) : array();
	}
	$slug = get_post_field( 'post_name', $id );
	if ( empty( $map[ $slug ] ) ) { return ''; }
	$ind  = $map[ $slug ][0];
	$same = array_keys( array_filter( $map, function ( $v ) use ( $ind ) { return $v[0] === $ind; } ) );
	usort( $same, function ( $a, $b ) use ( $map ) { return $map[ $b ][1] <=> $map[ $a ][1] ?: strcmp( $a, $b ); } );
	$pos  = array_search( $slug, $same, true );
	$pick = array();
	$n    = count( $same );
	for ( $k = 1; $k < $n && count( $pick ) < 8; $k++ ) { $pick[] = $same[ ( $pos + $k ) % $n ]; }   // rotate: every company gets links
	$base = trailingslashit( get_permalink( wp_get_post_parent_id( $id ) ) );
	$html = '';
	if ( $pick ) {
		$html .= '<h3>🏢 More ' . esc_html( $ind ) . ' Companies Hiring in India</h3><ul>';
		foreach ( $pick as $p ) {
			$html .= '<li><a href="' . esc_url( $base . $p . '/' ) . '"><small>🏢 Careers</small><span>' . esc_html( $map[ $p ][2] ) . ' Careers – Latest Jobs in India</span></a></li>';
		}
		$html .= '</ul>';
	}
	$all = array_keys( $map ); sort( $all );
	$i   = array_search( $slug, $all, true );
	$nv  = '';
	if ( $i > 0 ) { $nv .= '<a href="' . esc_url( $base . $all[ $i - 1 ] . '/' ) . '">← ' . esc_html( $map[ $all[ $i - 1 ] ][2] ) . ' Careers</a>'; }
	if ( $i < count( $all ) - 1 ) { $nv .= '<a href="' . esc_url( $base . $all[ $i + 1 ] . '/' ) . '" style="text-align:right">' . esc_html( $map[ $all[ $i + 1 ] ][2] ) . ' Careers →</a>'; }
	$nv .= '<a href="' . esc_url( $base ) . '">🏢 All Private Jobs</a>';
	return $html . '<div class="ej-rel-nav">' . $nv . '</div>';
}

add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || is_feed() || ! is_singular() || ! in_the_loop() || ! is_main_query() ) { return $content; }
	$id   = get_the_ID();
	$type = get_post_type( $id );
	$key  = 'ej_rel_' . EJ_REL_VER . '_' . $id . '_' . (int) get_option( 'ej_rel_gen', 0 );
	$html = get_transient( $key );
	if ( false === $html ) {
		$html = '';
		if ( in_array( $type, EJ_REL_TYPES, true ) ) {
			$html = ej_rel_block_updates( $id );
		} elseif ( 'ej_exam' === $type ) {
			$html = ej_rel_block_exam( $id );
		} elseif ( 'page' === $type ) {
			$parent = wp_get_post_parent_id( $id );
			if ( $parent && 'private-jobs' === get_post_field( 'post_name', $parent ) ) { $html = ej_rel_block_private( $id ); }
		}
		set_transient( $key, $html, 12 * HOUR_IN_SECONDS );
	}
	return $html ? $content . ej_rel_css() . '<nav class="ej-rel" aria-label="Related pages">' . $html . '</nav>' : $content;
}, 40 );
