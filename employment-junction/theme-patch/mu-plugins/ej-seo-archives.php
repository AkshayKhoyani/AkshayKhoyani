<?php
/* Plugin Name: EJ SEO – archive titles & descriptions
 * Description: Proper search titles (50–60 chars) and meta descriptions (130–160 chars) for the home page and every listing page. */
function ej_seo_archive_meta() {
	$m = array(
		'ej_job'        => array( 'Latest Govt Jobs 2026 – Today\'s Sarkari Naukri Notifications', 'All new government job notifications of 2026 in one place – vacancies, eligibility, age limit, fee, last date and the official apply link. Updated every day.' ),
		'ej_result'     => array( 'Sarkari Result 2026 – Latest Govt Exam Results & Merit Lists', 'Latest Sarkari Result 2026: final results, merit lists, cut-off marks and score cards of SSC, Railway, Bank, Police, UPSC and State PSC exams with direct links.' ),
		'ej_admit_card' => array( 'Admit Card 2026 – Download Latest Govt Exam Hall Tickets', 'Download admit cards and hall tickets 2026 for SSC, Railway, Bank, Police, UPSC and State exams – release date, exam date, steps and the official download link.' ),
		'ej_answer_key' => array( 'Answer Key 2026 – Latest Govt Exam Answer Keys & Objections', 'Provisional and final answer keys 2026 of government exams with objection dates, how to calculate your score and the official answer key download link.' ),
		'ej_syllabus'   => array( 'Syllabus 2026 – Govt Exam Syllabus & Exam Pattern PDF', 'Latest syllabus and exam pattern 2026 for SSC, Railway, Bank, Police, Teaching, UPSC and State PSC exams – subjects, marks, time and official PDF links.' ),
		'ej_schedule'   => array( 'Exam Date 2026 – Govt Exam Calendar & Schedule', 'Upcoming government exam dates 2026: exam calendar and schedule of SSC, Railway, Bank, Police, UPSC and State PSC exams with admit card and result dates.' ),
		'ej_test'       => array( 'Free Mock Test 2026 – Online Test Series for All Govt Exams', 'Free online mock tests for SSC, Railway, Bank, Police, CTET, UPSC and State exams – official pattern, timer, instant score and solutions. No login needed.' ),
	);
	$paged = max( 1, (int) get_query_var( 'paged' ) );
	foreach ( $m as $pt => $v ) {
		if ( is_post_type_archive( $pt ) ) {
			return array( $v[0] . ( $paged > 1 ? ' – Page ' . $paged : '' ), $v[1] );
		}
	}
	if ( is_front_page() ) {
		return array( 'Employment Junction – Sarkari Naukri 2026, Result, Admit Card', 'Latest Sarkari Naukri 2026: govt job notifications, results, admit cards, answer keys, syllabus, daily current affairs and free mock tests – updated every day.' );
	}
	return null;
}
add_filter( 'rank_math/frontend/title', function ( $t ) { $x = ej_seo_archive_meta(); return $x ? $x[0] : $t; }, 99 );
add_filter( 'rank_math/frontend/description', function ( $d ) { $x = ej_seo_archive_meta(); return $x ? $x[1] : $d; }, 99 );
add_filter( 'rank_math/opengraph/facebook/og_title', function ( $t ) { $x = ej_seo_archive_meta(); return $x ? $x[0] : $t; }, 99 );
add_filter( 'rank_math/opengraph/facebook/og_description', function ( $d ) { $x = ej_seo_archive_meta(); return $x ? $x[1] : $d; }, 99 );
