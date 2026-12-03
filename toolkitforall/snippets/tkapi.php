add_action('rest_api_init', function () {
  $admin = function () { return current_user_can('manage_options'); };
  $ok = '/^(_ot_[a-z_]+|_thumbnail_id)$/';
  register_rest_route('tk/v1', '/meta/(?P<id>\d+)', array(
    array('methods' => 'GET', 'permission_callback' => $admin, 'callback' => function ($r) {
      $m = array(); foreach (get_post_meta((int)$r['id']) as $k => $v) { $m[$k] = maybe_unserialize($v[0]); } return $m; }),
    array('methods' => 'POST', 'permission_callback' => $admin, 'callback' => function ($r) use ($ok) {
      $id = (int)$r['id']; $done = array();
      foreach ((array)$r->get_json_params() as $k => $v) {
        if (!preg_match($ok, $k)) continue;
        if ($v === null) { delete_post_meta($id, $k); } else { update_post_meta($id, $k, $v); }
        $done[] = $k; }
      clean_post_cache($id); if (function_exists('do_action')) do_action('litespeed_purge_post', $id);
      return array('updated' => $done); }),
  ));
  register_rest_route('tk/v1', '/src', array('methods' => 'GET', 'permission_callback' => $admin, 'callback' => function ($r) {
    $f = realpath(get_template_directory() . '/' . $r->get_param('f'));
    if (!$f || strpos($f, get_template_directory()) !== 0) { $f = realpath(WP_PLUGIN_DIR . '/' . $r->get_param('f')); if (!$f || strpos($f, WP_PLUGIN_DIR . '/omnitools') !== 0) return new WP_Error('no', 'bad path'); }
    $l = file($f); $a = max(1, (int)$r->get_param('a')); $b = min(count($l), (int)$r->get_param('b') ?: count($l));
    $o = ''; for ($i = $a; $i <= $b; $i++) $o .= $i . ': ' . $l[$i - 1]; return $o; }));
  register_rest_route('tk/v1', '/option/(?P<name>omnitools_seo)', array(
    array('methods' => 'GET', 'permission_callback' => $admin, 'callback' => function ($r) { return get_option($r['name']); }),
    array('methods' => 'POST', 'permission_callback' => $admin, 'callback' => function ($r) { $cur = (array)get_option($r['name'], array()); $new = array_merge($cur, (array)$r->get_json_params()); update_option($r['name'], $new); return $new; }),
  ));
});
