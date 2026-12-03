add_action('rest_api_init', function () {
  register_rest_route('tk/v1', '/optsearch', array('methods' => 'GET', 'permission_callback' => function () { return current_user_can('manage_options'); }, 'callback' => function ($r) {
    global $wpdb; $q = '%' . $wpdb->esc_like($r->get_param('q')) . '%';
    $rows = $wpdb->get_results($wpdb->prepare("SELECT option_name, LENGTH(option_value) len, autoload FROM {$wpdb->options} WHERE option_value LIKE %s LIMIT 30", $q));
    $pm = $wpdb->get_results($wpdb->prepare("SELECT post_id, meta_key FROM {$wpdb->postmeta} WHERE meta_value LIKE %s LIMIT 10", $q));
    return array('options' => $rows, 'postmeta' => $pm); }));
});
add_action('rest_api_init', function () {
  register_rest_route('tk/v1', '/aihdr', array('methods' => 'GET', 'permission_callback' => function () { return current_user_can('manage_options'); }, 'callback' => function () {
    $raw = get_option('ad_inserter'); $s = is_string($raw) ? $raw : serialize($raw);
    $d = @unserialize(base64_decode($s)); if (!$d) $d = @unserialize($s); if (!$d) $d = is_array($raw) ? $raw : null;
    $out = array('type' => gettype($raw), 'decoded' => is_array($d));
    if (is_array($d)) { foreach ($d as $k => $v) { if (is_array($v)) { $code = isset($v['code']) ? $v['code'] : ''; $name = isset($v['name']) ? $v['name'] : ''; if ($code !== '' || strpos((string)$k, 'h') === 0) $out['blocks'][$k] = array('name' => $name, 'code' => mb_substr(is_string($code) ? $code : json_encode($code), 0, 300), 'disabled' => isset($v['disable']) ? $v['disable'] : null); } } }
    return $out; }));
});
