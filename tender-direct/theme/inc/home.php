<?php
/**
 * Homepage content shared by the template and the schema (FAQPage).
 *
 * @package TenderDirect
 */

if ( ! defined( 'ABSPATH' ) ) { exit; }

/** Homepage FAQ: array( question, answer ). */
function td_home_faq() {
	return array(
		array( 'What is Tender Direct?', 'Tender Direct is a free tender information portal for India. It lists tenders from Central and State Governments, PSUs, banks, municipal corporations, panchayats, universities, hospitals, Pvt Ltd companies and MNCs, with the value, EMD, last date, eligibility and the official link on every page.' ),
		array( 'Is Tender Direct free to use?', 'Yes. Every tender can be read without registration and without any viewing fee. Tender Direct never charges money for tender information.' ),
		array( 'Where do the tender details come from?', 'Only from what the issuing organisation itself published: its tender notice or document, its official portal page, its newspaper tender advertisement or its own official social media post. Figures that are not stated officially are shown as "see official tender document" instead of being guessed.' ),
		array( 'Can I submit my bid on Tender Direct?', 'No. Tender Direct is an information portal. Bids are submitted only on the official portal or address named on each tender page, such as GeM, CPPP, a state e-procurement portal or the company\'s own system.' ),
		array( 'How often are new tenders added?', 'New tenders, corrigenda and date extensions are added every hour, across all states and sectors. The LIVE strip at the top shows when the site was last updated.' ),
		array( 'Can I read tenders in Hindi, Gujarati, Tamil or another language?', 'Yes. Use the 🌐 language menu at the top, or the "Read in" button on any tender page, to read it in Hindi, Gujarati, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Punjabi, Odia, Assamese, Urdu and more.' ),
	);
}

/** FAQPage schema node for the homepage. */
function td_home_faq_schema() {
	$q = array();
	foreach ( td_home_faq() as $f ) {
		$q[] = array( '@type' => 'Question', 'name' => $f[0], 'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $f[1] ) );
	}
	return array( '@type' => 'FAQPage', '@id' => home_url( '/' ) . '#faq', 'mainEntity' => $q );
}

/** Popular searches shown under the hero search. */
function td_popular_searches() {
	return array( 'Road construction', 'Solar', 'Security services', 'Housekeeping', 'Medical equipment', 'IT hardware', 'Transport', 'Printing', 'Catering', 'Water supply' );
}
