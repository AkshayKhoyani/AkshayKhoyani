<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

/**
 * Automatic structured data (JSON-LD).
 *
 * Google's rules, enforced here:
 *  - JobPosting goes on the INDIVIDUAL job page only. Never on the homepage,
 *    archives or category/list pages.
 *  - The five required properties (title, description, datePosted,
 *    hiringOrganization, jobLocation) must all be present, or we output NO
 *    JobPosting at all — invalid/partial schema hurts more than it helps.
 *  - Structured data must be a true representation of the visible page.
 */
class EJSS_Schema {

	public static function init() {
		add_action( 'wp_head', array( __CLASS__, 'output' ), 20 );
		add_filter( 'the_content', array( __CLASS__, 'render_faq' ), 15 );
	}

	/** Normalised FAQ pairs from meta — tolerates q/a, question/answer, name/text. */
	protected static function faq_pairs( $post_id ) {
		$raw = get_post_meta( $post_id, 'ej_faq', true );
		$arr = is_array( $raw ) ? $raw : json_decode( (string) $raw, true );
		if ( empty( $arr ) || ! is_array( $arr ) ) {
			return array();
		}
		$out = array();
		foreach ( $arr as $p ) {
			if ( ! is_array( $p ) ) {
				continue;
			}
			$q = $p['q'] ?? ( $p['question'] ?? ( $p['name'] ?? '' ) );
			$a = $p['a'] ?? ( $p['answer'] ?? ( $p['text'] ?? '' ) );
			$q = trim( wp_strip_all_tags( (string) $q ) );
			$a = trim( wp_strip_all_tags( (string) $a ) );
			if ( '' !== $q && '' !== $a ) {
				$out[] = array( 'q' => $q, 'a' => $a );
			}
		}
		return $out;
	}

	/**
	 * Show the FAQ on the page (from ej_faq meta) so it's VISIBLE — Google only
	 * honours FAQPage markup when the Q&A is actually on the page.
	 */
	public static function render_faq( $content ) {
		if ( is_admin() || ! is_singular() || ! in_the_loop() || ! is_main_query() ) {
			return $content;
		}
		$pairs = self::faq_pairs( get_the_ID() );
		if ( ! $pairs || false !== stripos( $content, 'frequently asked' ) ) {
			return $content;
		}
		$html  = '<style>.ej-faq{margin:26px 0}.ej-faq>h2{border-left:5px solid #1e6fd0;padding-left:10px;font-size:1.3rem}'
			. '.ej-faq details{border:1px solid #e6eaf0;border-radius:10px;margin:8px 0;background:#fff}'
			. '.ej-faq summary{cursor:pointer;padding:12px 14px;font-weight:700;list-style:none}'
			. '.ej-faq summary::-webkit-details-marker{display:none}.ej-faq summary::after{content:"+";float:right;color:#1e6fd0;font-weight:800}'
			. '.ej-faq details[open] summary::after{content:"\2013"}.ej-faq .ej-faq-a{padding:0 14px 14px;color:#33415a;line-height:1.6}</style>';
		$html .= '<div class="ej-faq"><h2>Frequently Asked Questions</h2>';
		foreach ( $pairs as $p ) {
			$html .= '<details><summary>' . esc_html( $p['q'] ) . '</summary><div class="ej-faq-a">' . esc_html( $p['a'] ) . '</div></details>';
		}
		$html .= '</div>';
		return $content . $html;
	}

	public static function output() {
		$graph = array();

		// Sitewide identity — helps Google understand the brand.
		$graph[] = self::organization();
		$graph[] = self::website();

		if ( is_singular() ) {
			global $post;
			$graph[] = self::breadcrumb( $post );

			$cpt_types = array_keys( EJSS_Post_Types::types() );
			if ( 'ej_job' === $post->post_type ) {
				$job = self::job_posting( $post );
				$graph[] = $job ? $job : self::article( $post );
			} elseif ( 'ej_schedule' === $post->post_type ) {
				$graph[] = self::exam_event( $post );
				$graph[] = self::article( $post );
			} elseif ( in_array( $post->post_type, $cpt_types, true ) || 'post' === $post->post_type ) {
				// Result / Admit Card / Answer Key are timely announcements → NewsArticle.
				$news = array( 'ej_result' => 'NewsArticle', 'ej_admit_card' => 'NewsArticle', 'ej_answer_key' => 'NewsArticle', 'post' => 'NewsArticle' );
				if ( isset( $news[ $post->post_type ] ) ) {
					$graph[] = self::announcement( $post, $news[ $post->post_type ] );
				} else {
					// Syllabus + generic posts → Article (with about when available).
					$graph[] = self::announcement( $post, 'Article' );
				}
			}
			// (Regular Pages get Organization + WebSite + Breadcrumb + optional FAQ, no Article.)

			// HowTo removed (indexing audit Dec 2026): Google retired HowTo rich results in 2023, so it was only noise.
			if ( false ) :
			if ( 'ej_job' === $post->post_type ) {
				$ht = self::how_to( $post, 'How to Apply for ' . get_the_title( $post ) );
				if ( $ht ) { $graph[] = $ht; }
			} elseif ( 'ej_result' === $post->post_type ) {
				$ht = self::how_to( $post, 'How to Check ' . get_the_title( $post ) );
				if ( $ht ) { $graph[] = $ht; }
			}
			endif;

			$faq = self::faq( $post );
			if ( $faq ) {
				$graph[] = $faq;
			}
		}

		$graph = array_values( array_filter( $graph ) );
		if ( empty( $graph ) ) {
			return;
		}

		$data = array(
			'@context' => 'https://schema.org',
			'@graph'   => $graph,
		);

		echo "\n<!-- EmploymentJunction SEO Suite: structured data -->\n";
		echo '<script type="application/ld+json">' . wp_json_encode( $data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) . "</script>\n";
	}

	protected static function organization() {
		$opts  = get_option( 'ejss_settings', array() );
		$logo  = get_theme_mod( 'custom_logo' ) ? wp_get_attachment_image_url( get_theme_mod( 'custom_logo' ), 'full' ) : ( $opts['org_logo'] ?? '' );

		$org = array(
			'@type' => 'Organization',
			'@id'   => home_url( '/#organization' ),
			'name'  => get_bloginfo( 'name' ),
			'url'   => home_url( '/' ),
		);
		if ( $logo ) {
			$org['logo'] = array( '@type' => 'ImageObject', 'url' => $logo );
			$org['image'] = $logo;
		}

		// Corporate contact details (for the homepage/About identity).
		$email = $opts['org_email'] ?? '';
		$phone = $opts['org_phone'] ?? '';
		if ( $email || $phone ) {
			$cp = array( '@type' => 'ContactPoint', 'contactType' => 'customer support' );
			if ( $email ) { $cp['email'] = $email; }
			if ( $phone ) { $cp['telephone'] = $phone; }
			$org['contactPoint'] = array( $cp );
		}

		// Social profiles → sameAs (strengthens brand entity).
		$same = array();
		foreach ( array( 'org_facebook', 'org_telegram', 'org_youtube', 'org_instagram', 'org_twitter' ) as $k ) {
			if ( ! empty( $opts[ $k ] ) ) {
				$same[] = $opts[ $k ];
			}
		}
		if ( $same ) {
			$org['sameAs'] = array_values( $same );
		}

		return $org;
	}

	protected static function website() {
		return array(
			'@type'           => 'WebSite',
			'@id'             => home_url( '/#website' ),
			'url'             => home_url( '/' ),
			'name'            => get_bloginfo( 'name' ),
			'publisher'       => array( '@id' => home_url( '/#organization' ) ),
			'potentialAction' => array(
				'@type'       => 'SearchAction',
				'target'      => home_url( '/?s={search_term_string}' ),
				'query-input' => 'required name=search_term_string',
			),
		);
	}

	protected static function breadcrumb( $post ) {
		$items = array(
			array( 'name' => 'Home', 'url' => home_url( '/' ) ),
		);
		$pt  = get_post_type_object( $post->post_type );
		if ( $pt && $pt->has_archive ) {
			$items[] = array( 'name' => $pt->labels->name, 'url' => get_post_type_archive_link( $post->post_type ) );
		}
		$items[] = array( 'name' => get_the_title( $post ), 'url' => get_permalink( $post ) );

		$list = array();
		foreach ( $items as $i => $it ) {
			$list[] = array(
				'@type'    => 'ListItem',
				'position' => $i + 1,
				'name'     => $it['name'],
				'item'     => $it['url'],
			);
		}
		return array( '@type' => 'BreadcrumbList', 'itemListElement' => $list );
	}

	/** Plain visible text of the post body (lower-case, single spaces). */
	protected static function visible_text( $post ) {
		$h = preg_replace( '#<(style|script)[^>]*>.*?</\\1>#si', ' ', (string) $post->post_content );
		$t = html_entity_decode( wp_strip_all_tags( $h ), ENT_QUOTES, 'UTF-8' );
		return strtolower( preg_replace( '/\s+/u', ' ', $t ) );
	}

	/** True if a Y-m-d date appears in the text in a common Indian format. */
	protected static function date_visible( $ymd, $text ) {
		$ts = strtotime( $ymd );
		if ( ! $ts ) {
			return false;
		}
		foreach ( array( 'j F Y', 'd F Y', 'd.m.Y', 'd/m/Y', 'd-m-Y', 'j M Y', 'd M Y', 'F j, Y' ) as $f ) {
			if ( false !== strpos( $text, strtolower( gmdate( $f, $ts ) ) ) ) {
				return true;
			}
		}
		return false;
	}

	/** True if a rupee amount appears in the text (plain, 1,23,456 or 123,456). */
	protected static function amount_visible( $n, $text ) {
		$n = (int) $n;
		if ( $n <= 0 ) {
			return false;
		}
		$plain = (string) $n;
		$intl  = number_format( $n );
		$last3 = substr( $plain, -3 );
		$rest  = substr( $plain, 0, -3 );
		$ind   = '' === $rest ? $last3 : preg_replace( '/\B(?=(\d{2})+(?!\d))/', ',', $rest ) . ',' . $last3;
		foreach ( array_unique( array( $plain, $intl, $ind ) ) as $v ) {
			if ( preg_match( '/(?<![\d,])' . preg_quote( $v, '/' ) . '(?![\d,]*\d)/', $text ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * JobPosting — only returned if the five required fields are present.
	 * Returns null otherwise so we never emit invalid markup.
	 */
	protected static function job_posting( $post ) {
		$title       = get_the_title( $post );
		$description = self::description( $post );
		$date_posted = get_post_meta( $post->ID, 'ej_date_posted', true );
		if ( ! $date_posted ) {
			$date_posted = get_the_date( 'Y-m-d', $post );
		}
		$org      = get_post_meta( $post->ID, 'ej_org_name', true );
		$location = get_post_meta( $post->ID, 'ej_location', true );
		$state    = get_post_meta( $post->ID, 'ej_state_name', true );

		// Guard: required fields.
		if ( ! $title || ! $description || ! $org || ! ( $location || $state ) ) {
			return null;
		}
		// Expired vacancy: Google says remove JobPosting once the application window closes.
		// The page falls back to Article; EJSS_Core_SEO noindexes it 12 days later unless updated.
		if ( class_exists( 'EJSS_Core_SEO' ) && ( EJSS_Core_SEO::job_expired( $post ) || EJSS_Core_SEO::should_noindex( $post ) ) ) {
			return null;
		}

		$schema = array(
			'@type'            => 'JobPosting',
			'title'            => $title,
			'description'      => wpautop( $description ),
			'datePosted'       => $date_posted,
			'hiringOrganization' => array(
				'@type' => 'Organization',
				'name'  => $org,
			),
			'jobLocation'      => array(
				'@type'   => 'Place',
				'address' => array(
					'@type'           => 'PostalAddress',
					'addressLocality' => $location ? $location : $state,
					'addressRegion'   => $state,
					'addressCountry'  => 'IN',
				),
			),
		);

		// Recommended fields (higher-quality result).
		$valid_through = get_post_meta( $post->ID, 'ej_valid_through', true );
		if ( ! $valid_through ) {
			$valid_through = get_post_meta( $post->ID, 'ej_last_date', true );
		}
		// Visible-match rule (Dec 2026, Search Central advice): markup must match what the
		// reader sees. Only emit validThrough / baseSalary when the page text states them.
		$visible = self::visible_text( $post );
		if ( $valid_through && self::date_visible( $valid_through, $visible ) ) {
			$schema['validThrough'] = $valid_through . 'T23:59:59+05:30';
		}

		$emp = get_post_meta( $post->ID, 'ej_employment_type', true );
		if ( $emp ) {
			$schema['employmentType'] = $emp;
		}

		$vac = get_post_meta( $post->ID, 'ej_vacancies', true );
		if ( $vac ) {
			$schema['totalJobOpenings'] = (int) $vac;
		}

		$smin = get_post_meta( $post->ID, 'ej_salary_min', true );
		$smax = get_post_meta( $post->ID, 'ej_salary_max', true );
		if ( ( $smin || $smax ) && self::amount_visible( $smin ? $smin : $smax, $visible ) && ( ! ( $smin && $smax ) || self::amount_visible( $smax, $visible ) ) ) {
			$value = array( '@type' => 'QuantitativeValue', 'unitText' => 'MONTH' );
			if ( $smin && $smax ) {
				$value['minValue'] = (int) $smin;
				$value['maxValue'] = (int) $smax;
			} else {
				$value['value'] = (int) ( $smin ? $smin : $smax );
			}
			$schema['baseSalary'] = array(
				'@type'    => 'MonetaryAmount',
				'currency' => 'INR',
				'value'    => $value,
			);
		}

		$edu = get_post_meta( $post->ID, 'ej_eligibility', true );
		if ( $edu ) {
			// Google accepts only fixed credentialCategory values; map the lowest qualification mentioned.
			$e   = strtolower( wp_strip_all_tags( $edu ) );
			$cat = '';
			if ( in_array( $e, array( 'high school', 'associate degree', 'bachelor degree', 'professional certificate', 'postgraduate degree', 'no requirements' ), true ) ) {
				$cat = $e;
			} elseif ( preg_match( '/\\b(8th|10th|12th|matric|metric|intermediate|inter\\b|high school|secondary|sslc|hsc|ssc|class\\s*(8|10|12)|literate)/', $e ) ) {
				$cat = 'high school';
			} elseif ( preg_match( '/\\b(iti|diploma|certificate|ncvt|scvt|polytechnic)\\b/', $e ) ) {
				$cat = 'professional certificate';
			} elseif ( preg_match( '/(post\\s*-?graduat|master|\\bm\\.?\\s?(sc|a|com|tech|e|ba|ca|phil)\\b|\\bmba\\b|\\bph\\.?d|\\bpg\\b)/', $e ) ) {
				$cat = 'postgraduate degree';
			} elseif ( preg_match( '/(graduat|bachelor|degree|\\bb\\.?\\s?(sc|a|com|tech|e|ed|ca|ba|pharm)\\b|\\bmbbs\\b|\\bllb\\b|engineering)/', $e ) ) {
				$cat = 'bachelor degree';
			}
			if ( $cat ) {
				$schema['educationRequirements'] = array(
					'@type'              => 'EducationalOccupationalCredential',
					'credentialCategory' => $cat,
				);
			}
		}
		$schema['applicantLocationRequirements'] = array( '@type' => 'Country', 'name' => 'India' );
		$schema['directApply'] = false;

		$schema['identifier'] = array(
			'@type' => 'PropertyValue',
			'name'  => $org,
			'value' => 'EJ-' . $post->ID,
		);

		return $schema;
	}

	/**
	 * HowTo built from the post's OWN steps (the first ordered list in the content),
	 * so the markup matches what the reader sees. Returns null if no real steps.
	 * Note: Google retired HowTo rich results in 2023, so this won't show special
	 * formatting in Google, but it remains valid structured data.
	 */
	protected static function how_to( $post, $name ) {
		$content = $post->post_content;
		if ( ! trim( (string) $content ) || ! class_exists( 'DOMDocument' ) ) {
			return null;
		}
		$dom = new DOMDocument();
		libxml_use_internal_errors( true );
		$dom->loadHTML( '<?xml encoding="UTF-8"><div>' . $content . '</div>' );
		libxml_clear_errors();

		// Prefer the list right after a "How to …" / "Apply Online" / "Check Result" heading.
		$list = null;
		$xp   = new DOMXPath( $dom );
		foreach ( $xp->query( '//h2|//h3|//h4' ) as $h ) {
			if ( preg_match( '/how to|apply online|check .*result|download/i', $h->textContent ) ) {
				$n = $h->nextSibling;
				while ( $n ) {
					if ( XML_ELEMENT_NODE === $n->nodeType ) {
						$tag = strtolower( $n->nodeName );
						if ( 'ol' === $tag || 'ul' === $tag ) { $list = $n; break; }
						if ( in_array( $tag, array( 'h2', 'h3', 'h4' ), true ) ) { break; }
					}
					$n = $n->nextSibling;
				}
			}
			if ( $list ) { break; }
		}
		// Fallback: first ordered list anywhere.
		if ( ! $list ) {
			$ols = $dom->getElementsByTagName( 'ol' );
			if ( $ols->length ) { $list = $ols->item( 0 ); }
		}
		if ( ! $list ) {
			return null;
		}
		$steps = array();
		$i     = 0;
		foreach ( $list->getElementsByTagName( 'li' ) as $li ) {
			$text = trim( preg_replace( '/\s+/', ' ', $li->textContent ) );
			if ( '' !== $text ) {
				$steps[] = array(
					'@type'    => 'HowToStep',
					'position' => ++$i,
					'name'     => wp_trim_words( $text, 8, '' ),
					'text'     => $text,
				);
			}
		}
		if ( count( $steps ) < 2 ) {
			return null;
		}
		return array( '@type' => 'HowTo', 'name' => $name, 'step' => $steps );
	}

	/**
	 * Government exam sitting → Event. Reasonable and truthful (it is a scheduled,
	 * dated occurrence). Only output when we actually have a start date.
	 */
	protected static function exam_event( $post ) {
		$start = get_post_meta( $post->ID, 'ej_exam_start', true );
		if ( ! $start ) {
			return null;
		}
		$end  = get_post_meta( $post->ID, 'ej_exam_end', true );
		$name = get_post_meta( $post->ID, 'ej_exam_name', true );
		$mode = get_post_meta( $post->ID, 'ej_exam_mode', true );

		$event = array(
			'@type'               => 'Event',
			'name'                => $name ? $name : get_the_title( $post ),
			'startDate'           => $start,
			'eventStatus'         => 'https://schema.org/EventScheduled',
			'eventAttendanceMode' => ( stripos( (string) $mode, 'online' ) !== false )
				? 'https://schema.org/OnlineEventAttendanceMode'
				: 'https://schema.org/OfflineEventAttendanceMode',
			'description'         => self::description( $post ),
			'organizer'           => array(
				'@type' => 'Organization',
				'name'  => get_post_meta( $post->ID, 'ej_org_name', true ),
			),
		);
		if ( $end ) {
			$event['endDate'] = $end;
		}
		return $event;
	}

	/**
	 * Announcement-style schema (NewsArticle/Article) for results, admit cards,
	 * answer keys and syllabus — enriched with an "about" node for the exam/org so
	 * search engines understand what the page concerns.
	 */
	protected static function announcement( $post, $schema_type ) {
		$a          = self::article( $post );
		$a['@type'] = $schema_type;
		$about      = self::about_node( $post );
		if ( $about ) {
			$a['about'] = $about;
		}
		return $a;
	}

	protected static function about_node( $post ) {
		$about = array();
		$exam  = get_post_meta( $post->ID, 'ej_exam_name', true );
		$org   = get_post_meta( $post->ID, 'ej_org_name', true );
		if ( $exam ) {
			$about[] = array( '@type' => 'Thing', 'name' => $exam );
		}
		if ( $org ) {
			$about[] = array( '@type' => 'EducationalOrganization', 'name' => $org );
		}
		return $about;
	}

	/** The post's author as a Person (byline for Google News / E-E-A-T). */
	protected static function author( $post ) {
		$uid  = (int) $post->post_author;
		$name = get_the_author_meta( 'display_name', $uid );
		if ( ! $name ) {
			return array( '@type' => 'Organization', 'name' => get_bloginfo( 'name' ) );
		}
		$p = array( '@type' => 'Person', 'name' => $name, 'url' => get_author_posts_url( $uid ), 'jobTitle' => 'Editor',
			'worksFor' => array( '@id' => home_url( '/#organization' ) ) );
		$bio = get_the_author_meta( 'description', $uid );
		if ( $bio ) {
			$p['description'] = wp_strip_all_tags( $bio );
		}
		return $p;
	}

	protected static function article( $post ) {
		$img = get_the_post_thumbnail_url( $post, 'full' );
		$a   = array(
			'@type'         => 'Article',
			'headline'      => get_the_title( $post ),
			'description'   => self::description( $post ),
			'datePublished' => get_the_date( 'c', $post ),
			'dateModified'  => get_the_modified_date( 'c', $post ),
			'author'        => self::author( $post ),
			'publisher'     => array( '@id' => home_url( '/#organization' ) ),
			'mainEntityOfPage' => get_permalink( $post ),
			'inLanguage'    => 'en-IN',
		);
		if ( $img ) {
			$a['image'] = $img;
		}
		return $a;
	}

	/**
	 * FAQ schema built from stored Q&A pairs (meta key `ej_faq`, JSON array of
	 * {q,a}). The AI generator can populate this. Only output when pairs exist and
	 * are genuinely on the page.
	 */
	protected static function faq( $post ) {
		$pairs = self::faq_pairs( $post->ID );
		if ( ! $pairs ) {
			return null;
		}
		$items = array();
		foreach ( $pairs as $p ) {
			$items[] = array(
				'@type'          => 'Question',
				'name'           => $p['q'],
				'acceptedAnswer' => array( '@type' => 'Answer', 'text' => $p['a'] ),
			);
		}
		return array( '@type' => 'FAQPage', 'mainEntity' => $items );
	}

	protected static function description( $post ) {
		$d = get_the_excerpt( $post );
		if ( ! $d ) {
			$d = wp_trim_words( wp_strip_all_tags( $post->post_content ), 40 );
		}
		return $d;
	}
}
