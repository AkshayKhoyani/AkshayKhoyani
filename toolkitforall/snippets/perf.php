/* ToolkitForAll performance: dedupe AdSense, defer non-critical JS, delay analytics, remove emoji, resource hints. */
add_action('init', function () {
  remove_action('wp_head', 'print_emoji_detection_script', 7); remove_action('wp_print_styles', 'print_emoji_styles');
  remove_action('admin_print_scripts', 'print_emoji_detection_script'); remove_action('admin_print_styles', 'print_emoji_styles');
  remove_filter('the_content_feed', 'wp_staticize_emoji'); remove_filter('comment_text_rss', 'wp_staticize_emoji'); remove_filter('wp_mail', 'wp_staticize_emoji_for_email');
  add_filter('emoji_svg_url', '__return_false');
  remove_action('wp_head', 'wp_generator'); remove_action('wp_head', 'wlwmanifest_link'); remove_action('wp_head', 'rsd_link'); remove_action('wp_head', 'wp_shortlink_wp_head');
});
add_filter('wp_resource_hints', function ($urls, $rel) {
  if ($rel === 'preconnect') { $urls[] = array('href' => 'https://cdn.jsdelivr.net', 'crossorigin' => 'anonymous'); }
  if ($rel === 'dns-prefetch') { $urls[] = 'https://pagead2.googlesyndication.com'; $urls[] = 'https://www.googletagmanager.com'; }
  return $urls; }, 10, 2);
add_filter('script_loader_tag', function ($tag, $handle, $src) {
  if (is_admin()) return $tag;
  if (strpos($src, '/themes/omnitools-theme/assets/js/main.js') !== false && strpos($tag, ' defer') === false) $tag = str_replace(' src=', ' defer src=', $tag);
  return $tag; }, 10, 3);
add_action('template_redirect', function () {
  if (is_admin() || is_feed() || wp_doing_ajax() || (defined('REST_REQUEST') && REST_REQUEST) || is_customize_preview()) return;
  ob_start(function ($html) {
    if (stripos($html, '<html') === false) return $html;
    $seen = false;
    $html = preg_replace_callback('#<script\b[^>]*src=["\'][^"\']*adsbygoogle\.js[^"\']*["\'][^>]*>\s*</script>#i', function ($m) use (&$seen) { if ($seen) return '<!-- tk: duplicate AdSense loader removed -->'; $seen = true; return $m[0]; }, $html);
    $html = preg_replace('#<script\b([^>]*?)\ssrc=(["\'])(https://www\.googletagmanager\.com/gtag/js[^"\']*)\2([^>]*)>#i', '<script$1 type="tk/delay" data-tk-src=$2$3$2$4>', $html);
    $html = preg_replace_callback('#<script\b([^>]*)\ssrc=(["\'])((?:data:text/javascript|https://cdn\.jsdelivr\.net/npm/)[^"\']*)\2([^>]*)>#i', function ($m) { if (preg_match('/\b(defer|async|type=)/i', $m[1] . $m[4])) return $m[0]; return '<script' . $m[1] . ' defer src=' . $m[2] . $m[3] . $m[2] . $m[4] . '>'; }, $html);
    $html = preg_replace('#<option value="ai">[^<]*</option>#', '', $html);
    $loader = '<script>(function(){var d=0;function go(){if(d)return;d=1;document.querySelectorAll(\'script[type="tk/delay"]\').forEach(function(o){var s=document.createElement("script");s.src=o.getAttribute("data-tk-src");s.async=true;o.parentNode.replaceChild(s,o)})}["pointerdown","keydown","touchstart","scroll","mousemove"].forEach(function(e){addEventListener(e,go,{once:true,passive:true})});addEventListener("load",function(){setTimeout(go,6000)})})();</script>';
    return str_replace('</body>', $loader . '</body>', $html);
  });
}, 1);

add_filter('style_loader_tag', function ($tag, $handle, $href) {
  if (is_admin()) return $tag;
  foreach (array('/themes/omnitools-theme/style.css' => get_template_directory() . '/style.css', '/themes/omnitools-theme/assets/css/main.css' => get_template_directory() . '/assets/css/main.css') as $needle => $path) {
    if (strpos($href, $needle) !== false && is_readable($path)) { $css = file_get_contents($path); $css = preg_replace('#/\*.*?\*/#s', '', $css); return '<style id="' . esc_attr($handle) . '-inline">' . trim($css) . '</style>' . "\n"; }
  }
  return $tag; }, 10, 3);
