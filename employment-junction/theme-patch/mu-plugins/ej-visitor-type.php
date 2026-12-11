<?php
/**
 * Plugin Name: EJ Visitor Type
 * Description: Labels every GA4 visit as "human" or "automated" (headless browsers, bots, site checks) so automated
 * traffic is still counted but can be viewed separately: user property visitor_type + event automated_visit.
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'wp_head', function () {
	if ( is_admin() ) { return; }
	?>
<script id="ej-visitor-type">(function(){try{
var n=navigator,u=n.userAgent||"",t="";
if(n.webdriver)t="webdriver";
else if(/HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium/i.test(u))t="headless";
else if(/Lighthouse|PageSpeed|GTmetrix|Pingdom|UptimeRobot|StatusCake/i.test(u))t="speed-or-uptime-test";
else if(/bot|crawl|spider|slurp|preview|fetch|scrap|python|curl|wget|java\//i.test(u))t="bot";
else if(!n.languages||n.languages.length===0)t="no-languages";
window.dataLayer=window.dataLayer||[];function g(){dataLayer.push(arguments);}
var v=t?"automated":"human";
g("set","user_properties",{visitor_type:v});
g("set",{visitor_type:v});
if(t){addEventListener("load",function(){g("event","automated_visit",{bot_type:t,page_path:location.pathname});});}
window.ejVisitorType=v;
}catch(e){}})();</script>
	<?php
}, 1 );
