<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
</main><!-- #content -->
<?php
$ejft_logo = '';
$ejft_lid  = get_theme_mod( 'custom_logo' );
if ( $ejft_lid ) {
	$ejft_src = wp_get_attachment_image_src( $ejft_lid, 'medium' );
	if ( $ejft_src ) {
		$ejft_logo = $ejft_src[0];
	}
}
$ejft_cols = array(
	'Govt Jobs'        => array(
		'/jobs/'                      => 'Latest Jobs',
		'/results/'                   => 'Results',
		'/admit-card/'                => 'Admit Card',
		'/answer-key/'                => 'Answer Key',
		'/syllabus/'                  => 'Syllabus',
		'/exam-dates/'                => 'Exam Dates',
		'/employment-news-this-week/' => 'Employment News',
	),
	'By Qualification' => array(
		'/10th-pass-govt-jobs/'       => '10th Pass Jobs',
		'/12th-pass-govt-jobs/'       => '12th Pass Jobs',
		'/iti-govt-jobs/'             => 'ITI Jobs',
		'/diploma-govt-jobs/'         => 'Diploma Jobs',
		'/graduate-govt-jobs/'        => 'Graduate Jobs',
		'/post-graduate-govt-jobs/'   => 'Post Graduate Jobs',
		'/central-govt-jobs/'         => 'Central Govt Jobs',
	),
	'By State'         => array(
		'/uttar-pradesh-govt-jobs-2026/' => 'Uttar Pradesh',
		'/bihar-govt-jobs-2026/'         => 'Bihar',
		'/rajasthan-govt-jobs-2026/'     => 'Rajasthan',
		'/madhya-pradesh-govt-jobs-2026/' => 'Madhya Pradesh',
		'/gujarat-govt-jobs-2026/'       => 'Gujarat',
		'/maharashtra-govt-jobs-2026/'   => 'Maharashtra',
		'/delhi-govt-jobs-2026/'         => 'Delhi',
	),
	'Exam Preparation' => array(
		'/competitive-exams/'         => 'Competitive Exam Prep',
		'/exam/upsc-cse/'             => 'UPSC (IAS) Preparation',
		'/free-mock-test/'            => 'Free Mock Tests',
		'/daily-current-affairs/'     => 'Daily Current Affairs',
		'/syllabus/'                  => 'Syllabus & Exam Pattern',
		'/answer-key/'                => 'Answer Keys',
	),
);
$ejft_social = array(
	'Instagram' => ( ejt_opt( 'ejt_instagram' ) ?: 'https://www.instagram.com/employmentjunction.in/' ),
	'Telegram'  => ejt_opt( 'ejt_telegram' ),
	'WhatsApp'  => ejt_opt( 'ejt_whatsapp' ),
	'YouTube'   => ejt_opt( 'ejt_youtube' ),
	'Facebook'  => ejt_opt( 'ejt_facebook' ),
);
$ejft_ico = array(
	'Instagram' => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
	'Telegram'  => '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M21.5 3.6 2.9 10.8c-1.3.5-1.3 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.4-2.3 4.9 3.6c.9.5 1.5.2 1.8-.8l3.3-15.4c.3-1.3-.5-1.9-1.4-1.5z"/></svg>',
	'WhatsApp'  => '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 .9-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>',
	'YouTube'   => '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9L15.5 12z"/></svg>',
	'Facebook'  => '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M14 8V6c0-.9.6-1.1 1-1.1h2.6V1h-3.6C10 1 9.2 3.9 9.2 5.8V8H7v4h2.2v11H14V12h3.3l.4-4z"/></svg>',
);
?>
<style id="ejft-css">
.ejft,.ejft *{box-sizing:border-box}.ejft{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#061533;color:#a9b8d4;margin-top:40px;font-size:15px;line-height:1.6}
.ejft a{color:#cdd8ec;text-decoration:none!important}.ejft a:hover{color:#ffd166}
.ejft-w{max-width:1200px;margin:0 auto;padding:0 16px}
.ejft-band{background:linear-gradient(90deg,#0b3d91,#7c3aed);color:#fff}.ejft-band .ejft-w{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding-top:20px;padding-bottom:20px}
.ejft-band b{font-size:19px;display:block;color:#fff}.ejft-band span{color:#e0e7ff;font-size:14.5px}
.ejft-band a{background:#ffb703;color:#0b2a66!important;font-weight:900;padding:11px 20px;border-radius:12px;white-space:nowrap}
.ejft-grid{display:grid;grid-template-columns:1.5fr repeat(4,1fr);gap:30px;padding:42px 0 30px}
.ejft-brand img{height:58px;width:auto;background:#fff;border-radius:12px;padding:6px 10px;display:block}
.ejft-brand p{margin:14px 0 16px;font-size:14.5px;color:#a9b8d4}
.ejft h4{color:#fff;font-size:15px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;margin:4px 0 14px;padding-bottom:10px;border-bottom:2px solid rgba(255,183,3,.5);display:inline-block}
.ejft ul{list-style:none;margin:0;padding:0}.ejft li{padding:4px 0}.ejft li a{font-size:14.5px}
.ejft-soc{display:flex;flex-wrap:wrap;gap:10px}.ejft-soc a{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#fff}
.ejft-soc a:hover{background:#ffb703;color:#0b2a66}
.ejft-note{border-top:1px solid rgba(255,255,255,.1);padding:18px 0;font-size:13px;color:#8ea0c1}
.ejft-note b{color:#cdd8ec}
.ejft-bot{background:#040e24;font-size:13.5px}.ejft-bot .ejft-w{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;padding-top:14px;padding-bottom:14px}
.ejft-bot nav{display:flex;flex-wrap:wrap;gap:16px}
@media(max-width:1000px){.ejft-grid{grid-template-columns:1fr 1fr 1fr}.ejft-brand{grid-column:1/-1}}
@media(max-width:620px){.ejft-grid{grid-template-columns:1fr 1fr;gap:22px;padding-top:32px}.ejft-band b{font-size:17px}.ejft-bot .ejft-w{justify-content:center;text-align:center}}
.site-footer{display:none!important}
</style>
<footer class="ejft">
	<div class="ejft-band">
		<div class="ejft-w">
			<div><b>🎯 Free Mock Tests for every Govt Exam</b><span>Real exam pattern · Timer · Instant score · Solutions – 100% free, no login</span></div>
			<a href="<?php echo esc_url( home_url( '/free-mock-test/' ) ); ?>">Start Practising →</a>
		</div>
	</div>
	<div class="ejft-w">
		<div class="ejft-grid">
			<div class="ejft-brand">
				<?php if ( $ejft_logo ) : ?><a href="<?php echo esc_url( home_url( '/' ) ); ?>"><img src="<?php echo esc_url( $ejft_logo ); ?>" alt="<?php echo esc_attr( get_bloginfo( 'name' ) ); ?>" loading="lazy" width="143" height="58"></a><?php endif; ?>
				<p><?php echo esc_html( get_bloginfo( 'name' ) ); ?> brings you fast and verified government job updates – latest jobs, results, admit cards, answer keys, syllabus, exam dates, daily current affairs and free mock tests, with the official link for every update.</p>
				<div class="ejft-soc">
					<?php foreach ( $ejft_social as $ejft_n => $ejft_u ) : if ( $ejft_u ) : ?>
						<a href="<?php echo esc_url( $ejft_u ); ?>" target="_blank" rel="noopener" aria-label="<?php echo esc_attr( $ejft_n ); ?>"><?php echo $ejft_ico[ $ejft_n ]; // phpcs:ignore WordPress.Security.EscapeOutput -- static SVG ?></a>
					<?php endif; endforeach; ?>
				</div>
			</div>
			<?php foreach ( $ejft_cols as $ejft_h => $ejft_links ) : ?>
				<div>
					<h4><?php echo esc_html( $ejft_h ); ?></h4>
					<ul>
						<?php foreach ( $ejft_links as $ejft_p => $ejft_t ) : ?>
							<li><a href="<?php echo esc_url( home_url( $ejft_p ) ); ?>"><?php echo esc_html( $ejft_t ); ?></a></li>
						<?php endforeach; ?>
					</ul>
				</div>
			<?php endforeach; ?>
		</div>
		<div class="ejft-note"><b>Disclaimer:</b> <?php echo esc_html( get_bloginfo( 'name' ) ); ?> is not a government website and is not linked to any government body. We collect information from official notifications and websites; please verify every detail on the official website before applying.</div>
	</div>
	<div class="ejft-bot">
		<div class="ejft-w">
			<span>© <?php echo esc_html( date_i18n( 'Y' ) ); ?> <?php echo esc_html( get_bloginfo( 'name' ) ); ?>. All rights reserved.</span>
			<nav aria-label="Legal">
				<a href="<?php echo esc_url( home_url( '/about-us/' ) ); ?>">About Us</a>
				<a href="<?php echo esc_url( home_url( '/contact-us/' ) ); ?>">Contact</a>
				<a href="<?php echo esc_url( home_url( '/privacy-policy/' ) ); ?>">Privacy Policy</a>
				<a href="<?php echo esc_url( home_url( '/disclaimer/' ) ); ?>">Disclaimer</a>
				<a href="<?php echo esc_url( home_url( '/editorial-policy/' ) ); ?>">Editorial Policy</a>
				<a href="<?php echo esc_url( home_url( '/affiliate-disclosure/' ) ); ?>">Affiliate Disclosure</a>
				<a href="<?php echo esc_url( home_url( '/terms-and-conditions/' ) ); ?>">Terms</a>
				<a href="<?php echo esc_url( home_url( '/site-map/' ) ); ?>">Site Map</a>
			</nav>
		</div>
	</div>
</footer>

<?php wp_footer(); ?>
</body>
</html>
