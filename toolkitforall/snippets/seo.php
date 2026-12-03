/* ToolkitForAll SEO enhancements: OG/Twitter tags, meta descriptions for non-tool pages, home title, sitemap + XML-RPC hardening. */
if (!defined('TK_OG_IMAGE')) define('TK_OG_IMAGE', 'https://toolkitforall.com/wp-content/uploads/2026/11/toolkitforall-og.png');
function tk_seo_desc() {
  if (is_front_page() || is_home()) return 'Free online tools for everyday work: PDF converter and editor, image resizer, background remover, QR code and invoice generator, grammar checker, calculators and developer tools. No sign-up.';
  if (is_singular('tool') || is_singular('ot_blog')) { $d = (string) get_post_meta(get_the_ID(), '_ot_meta_desc', true); return $d !== '' ? $d : wp_strip_all_tags(get_the_excerpt()); }
  if (is_post_type_archive('ot_blog')) return 'Free step-by-step guides from ToolkitForAll: compress PDFs, create GST invoices, make UPI QR codes, remove photo backgrounds, resize images, calculate EMI and more.';
  if (is_tax() || is_category() || is_tag()) { $t = get_queried_object(); $d = $t ? wp_strip_all_tags(term_description($t)) : ''; return $d; }
  if (is_post_type_archive('tool')) return 'Browse all free online tools on ToolkitForAll – PDF, image, audio and video, text, SEO, developer tools, unit converters and calculators. Fast, free and no sign-up.';
  if (is_singular()) { $p = get_post(); $d = has_excerpt($p) ? $p->post_excerpt : wp_strip_all_tags(strip_shortcodes($p->post_content)); return $d; }
  return get_bloginfo('description');
}
function tk_trim($s, $n = 158) { $s = trim(preg_replace('/\s+/', ' ', html_entity_decode((string) $s, ENT_QUOTES, 'UTF-8'))); if (mb_strlen($s) <= $n) return $s; $s = mb_substr($s, 0, $n - 1); return preg_replace('/\s+\S*$/', '', $s) . '…'; }
add_filter('pre_get_document_title', function ($t) {
  if (is_front_page()) return 'ToolkitForAll – 140+ Free Online PDF, Image & Text Tools';
  if (is_post_type_archive('tool')) return 'All Free Online Tools – ToolkitForAll';
  if (is_post_type_archive('ot_blog')) return 'Guides & How-To Articles – ToolkitForAll';
  if (is_singular('ot_blog')) { $m = (string) get_post_meta(get_the_ID(), '_ot_meta_title', true); if ($m !== '') return $m; }
  if (is_tax('tool_category')) { $o = get_queried_object(); return 'Free Online ' . wp_strip_all_tags($o->name) . ' – ToolkitForAll'; }
  return $t; }, 30);
add_action('wp_head', function () {
  if (is_admin() || is_feed()) return;
  $desc = tk_trim(tk_seo_desc());
  if (!is_singular('tool') && $desc !== '') echo '<meta name="description" content="' . esc_attr($desc) . "\">\n";
  if (is_search() || is_404() || (is_paged() && !is_tax())) echo "<meta name=\"robots\" content=\"noindex, follow\">\n";
  $title = wp_get_document_title();
  $url = is_singular() ? get_permalink() : (is_tax() || is_category() || is_tag() ? get_term_link(get_queried_object()) : (is_post_type_archive() ? get_post_type_archive_link(get_query_var('post_type') ?: 'tool') : home_url(add_query_arg(array(), $GLOBALS['wp']->request ? '/' . $GLOBALS['wp']->request . '/' : '/'))));
  if (is_wp_error($url)) $url = home_url('/');
  $img = TK_OG_IMAGE; $alt = 'ToolkitForAll – free online tools';
  if (is_singular()) { $og = (string) get_post_meta(get_the_ID(), '_ot_og_image', true); if ($og !== '') { $img = $og; $alt = wp_strip_all_tags(get_the_title()); } }
  if (is_singular() && has_post_thumbnail()) { $i = wp_get_attachment_image_src(get_post_thumbnail_id(), 'large'); if ($i) { $img = $i[0]; $a = get_post_meta(get_post_thumbnail_id(), '_wp_attachment_image_alt', true); if ($a) $alt = $a; } }
  $type = is_singular('post') || is_singular('ot_blog') ? 'article' : 'website';
  $tags = array('og:locale' => 'en_US', 'og:type' => $type, 'og:site_name' => 'ToolkitForAll', 'og:title' => $title, 'og:description' => $desc, 'og:url' => $url, 'og:image' => $img, 'og:image:alt' => $alt);
  foreach ($tags as $k => $v) if ($v !== '') echo '<meta property="' . $k . '" content="' . esc_attr($v) . "\">\n";
  echo '<meta name="twitter:card" content="summary_large_image">' . "\n" . '<meta name="twitter:title" content="' . esc_attr($title) . "\">\n" . '<meta name="twitter:description" content="' . esc_attr($desc) . "\">\n" . '<meta name="twitter:image" content="' . esc_url($img) . "\">\n";
  if (!is_singular() && !is_404() && !is_search()) echo '<link rel="canonical" href="' . esc_url($url) . "\">\n";
}, 2);
add_filter('wp_sitemaps_add_provider', function ($p, $n) { return $n === 'users' ? false : $p; }, 10, 2);
add_filter('wp_sitemaps_taxonomies', function ($t) { unset($t['tool_tag'], $t['post_tag'], $t['category']); return $t; });
add_filter('wp_sitemaps_post_types', function ($t) { unset($t['attachment']); return $t; });
add_filter('xmlrpc_enabled', '__return_false');
add_filter('xmlrpc_methods', function () { return array(); });
add_filter('wp_headers', function ($h) { unset($h['X-Pingback']); return $h; });
add_action('template_redirect', function () { if (is_author()) { wp_safe_redirect(home_url('/about-us/'), 301); exit; } });
add_filter('gettext', function ($t, $text, $domain) {
  if ($domain !== 'omnitools') return $t;
  static $map = array('AI Summarizer' => 'Text Summarizer', 'Code Converter' => 'Grammar Checker', 'AI Suite' => 'Smart AI', 'AI Generators' => 'Smart AI Tools', 'Summarize 10-page report with AI' => 'Summarize a 10-page report', 'PDF & Documents' => 'PDF Tools', 'Image Editing' => 'Image Tools', 'Developer Utilities' => 'Developer Tools', 'SEO & Content' => 'SEO Tools', 'Business & Invoicing' => 'Business Tools', '100% private client processing. Zero persistent data storage on public servers.' => 'Most tools run privately in your browser. Files sent to our server are used only to create your result.');
  return isset($map[$text]) ? $map[$text] : $t; }, 10, 3);
add_action('wp_head', function () { echo '<style id="tk-mobile-fix">@media (max-width:640px){header .flex.items-center.space-x-2>a.bg-blue-600{display:none!important}header .flex.items-center.space-x-2>*+*{margin-left:.35rem!important}}@media (max-width:480px){header .flex.items-center.space-x-2>button[aria-label="Recently used tools"]{display:none!important}}@media (max-width:360px){header .flex.items-center.space-x-2>button[aria-label="Favorite tools"]{display:none!important}header a[href="https://toolkitforall.com/"] span{font-size:1.05rem!important}}html,body{max-width:100%;overflow-x:clip}.tk .tk-btn{min-height:44px}</style>' . "\n"; }, 99);

add_action('wp_head', function () {
  if (!is_singular('ot_blog')) return; $p = get_post();
  $img = (string) get_post_meta($p->ID, '_ot_og_image', true); if ($img === '') $img = TK_OG_IMAGE;
  $d = array('@context' => 'https://schema.org', '@type' => 'Article', 'headline' => wp_strip_all_tags(get_the_title($p)), 'description' => tk_trim(tk_seo_desc()), 'image' => $img, 'datePublished' => get_the_date('c', $p), 'dateModified' => get_the_modified_date('c', $p), 'mainEntityOfPage' => get_permalink($p), 'author' => array('@type' => 'Organization', 'name' => 'ToolkitForAll', 'url' => home_url('/')), 'publisher' => array('@type' => 'Organization', 'name' => 'ToolkitForAll', 'logo' => array('@type' => 'ImageObject', 'url' => TK_OG_IMAGE)));
  echo '<script type="application/ld+json">' . wp_json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "</script>\n";
}, 22);
add_filter('get_the_archive_title', function ($t) { if (is_post_type_archive('ot_blog')) return 'Guides & How-To Articles'; if (is_post_type_archive('tool')) return 'All Free Online Tools'; if (is_tax('tool_category')) return single_term_title('', false); return $t; });
/* ---- Structured data upgrades ---- */
if (!defined('TK_LOGO')) define('TK_LOGO', 'https://toolkitforall.com/wp-content/uploads/2026/12/toolkitforall-logo.png');
add_filter('omnitools_core_schema_graph', function ($g) {
  $home = home_url('/');
  foreach ($g as $i => $n) {
    $t = isset($n['@type']) ? $n['@type'] : '';
    if ($t === 'Organization') {
      $g[$i]['logo'] = array('@type' => 'ImageObject', 'url' => TK_LOGO, 'width' => 512, 'height' => 512);
      $g[$i]['image'] = TK_LOGO;
      $g[$i]['description'] = 'ToolkitForAll offers free online PDF, image, text, SEO and developer tools that run privately in your browser.';
      $g[$i]['contactPoint'] = array('@type' => 'ContactPoint', 'contactType' => 'customer support', 'url' => home_url('/contact-us/'), 'availableLanguage' => array('English', 'Hindi'));
      $g[$i]['areaServed'] = 'Worldwide';
    }
    if ($t === 'WebSite') { $g[$i]['description'] = 'Free online tools: PDF, image, text, SEO, developer tools, converters and calculators.'; }
    if ($t === 'SoftwareApplication' && is_singular('tool')) {
      $id = get_the_ID();
      $g[$i]['@type'] = array('SoftwareApplication', 'WebApplication');
      $g[$i]['isAccessibleForFree'] = true;
      $g[$i]['browserRequirements'] = 'Requires JavaScript. Works in Chrome, Edge, Firefox and Safari.';
      $g[$i]['inLanguage'] = 'en';
      $og = (string) get_post_meta($id, '_ot_og_image', true); if ($og) { $g[$i]['image'] = $og; $g[$i]['screenshot'] = $og; }
      $kw = (string) get_post_meta($id, '_ot_focus_keyword', true); $kws = get_post_meta($id, '_ot_keywords', true); $all = array_filter(array_merge(array($kw), is_array($kws) ? $kws : array())); if ($all) $g[$i]['keywords'] = implode(', ', array_unique($all));
      $feat = get_post_meta($id, '_ot_features', true); if (is_array($feat) && $feat) $g[$i]['featureList'] = array_values(array_filter(array_map('wp_strip_all_tags', $feat)));
      $d = (string) get_post_meta($id, '_ot_meta_desc', true); if ($d) $g[$i]['description'] = $d;
      $g[$i]['dateModified'] = get_the_modified_date('c');
      $cats = get_the_terms($id, 'tool_category'); if ($cats && !is_wp_error($cats)) $g[$i]['applicationSubCategory'] = wp_strip_all_tags($cats[0]->name);
      $g[$i]['mainEntityOfPage'] = get_permalink($id);
    }
  }
  return $g; }, 50);
add_action('wp_head', function () {
  $out = array(); $home = home_url('/');
  $crumb = function ($items) { $l = array(); foreach ($items as $k => $it) $l[] = array('@type' => 'ListItem', 'position' => $k + 1, 'name' => $it[0], 'item' => $it[1]); return array('@type' => 'BreadcrumbList', 'itemListElement' => $l); };
  if (is_tax('tool_category')) {
    $term = get_queried_object(); $url = get_term_link($term);
    $q = new WP_Query(array('post_type' => 'tool', 'posts_per_page' => 100, 'no_found_rows' => true, 'tax_query' => array(array('taxonomy' => 'tool_category', 'terms' => $term->term_id)), 'orderby' => 'title', 'order' => 'ASC', 'fields' => 'ids'));
    $items = array(); foreach ($q->posts as $k => $pid) $items[] = array('@type' => 'ListItem', 'position' => $k + 1, 'url' => get_permalink($pid), 'name' => wp_strip_all_tags(get_the_title($pid)));
    $out[] = array('@type' => 'CollectionPage', '@id' => $url . '#webpage', 'url' => $url, 'name' => 'Free Online ' . wp_strip_all_tags($term->name), 'description' => tk_trim(wp_strip_all_tags(term_description($term))), 'isPartOf' => array('@id' => $home . '#website'), 'mainEntity' => array('@type' => 'ItemList', 'numberOfItems' => count($items), 'itemListElement' => $items));
    $out[] = $crumb(array(array('Home', $home), array('Tools', home_url('/tools/')), array(wp_strip_all_tags($term->name), $url)));
  } elseif (is_post_type_archive('ot_blog')) {
    $out[] = array('@type' => 'CollectionPage', 'url' => home_url('/guides/'), 'name' => 'Guides & How-To Articles', 'isPartOf' => array('@id' => $home . '#website'));
    $out[] = $crumb(array(array('Home', $home), array('Guides', home_url('/guides/'))));
  } elseif (is_singular('ot_blog')) {
    $out[] = $crumb(array(array('Home', $home), array('Guides', home_url('/guides/')), array(wp_strip_all_tags(get_the_title()), get_permalink())));
  } elseif (is_page()) {
    $slug = get_post_field('post_name', get_the_ID()); $type = $slug === 'about-us' ? 'AboutPage' : ($slug === 'contact-us' ? 'ContactPage' : 'WebPage');
    $out[] = array('@type' => $type, 'url' => get_permalink(), 'name' => wp_strip_all_tags(get_the_title()), 'isPartOf' => array('@id' => $home . '#website'), 'about' => array('@id' => $home . '#organization'), 'dateModified' => get_the_modified_date('c'));
    $out[] = $crumb(array(array('Home', $home), array(wp_strip_all_tags(get_the_title()), get_permalink())));
  } elseif (is_front_page()) {
    $cats = get_terms(array('taxonomy' => 'tool_category', 'hide_empty' => true)); $items = array();
    if (!is_wp_error($cats)) foreach (array_values($cats) as $k => $c) $items[] = array('@type' => 'SiteNavigationElement', 'position' => $k + 1, 'name' => wp_strip_all_tags($c->name), 'url' => get_term_link($c));
    $out[] = array('@type' => 'WebPage', 'url' => $home, 'name' => wp_get_document_title(), 'isPartOf' => array('@id' => $home . '#website'), 'about' => array('@id' => $home . '#organization'), 'primaryImageOfPage' => TK_OG_IMAGE);
    $out[] = array('@type' => 'ItemList', 'name' => 'Tool categories', 'itemListElement' => $items);
  }
  if ($out) echo '<script type="application/ld+json">' . wp_json_encode(array('@context' => 'https://schema.org', '@graph' => $out), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "</script>\n";
}, 23);
/* IndexNow key file */
add_action('init', function () { $k = 'ffeb0790ca1f70fd9dd4dc9b26808602'; $p = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH); if ($p === '/' . $k . '.txt') { header('Content-Type: text/plain; charset=utf-8'); echo $k; exit; } }, 0);
