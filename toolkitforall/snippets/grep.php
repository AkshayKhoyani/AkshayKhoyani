add_action('rest_api_init', function () {
  register_rest_route('tk/v1', '/grep', array('methods' => 'GET', 'permission_callback' => function () { return current_user_can('manage_options'); }, 'callback' => function ($r) {
    $q = $r->get_param('q'); $hits = array();
    foreach (array(get_template_directory(), WP_PLUGIN_DIR . '/omnitools-core', WP_PLUGIN_DIR . '/omnitools-tools') as $d) {
      $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS));
      foreach ($it as $f) { if (!in_array($f->getExtension(), array('php'))) continue;
        foreach (file($f->getPathname()) as $n => $l) if (stripos($l, $q) !== false) { $hits[] = str_replace(WP_CONTENT_DIR, '', $f->getPathname()) . ':' . ($n + 1) . ': ' . trim(mb_substr($l, 0, 200)); if (count($hits) > 60) break 3; } } }
    return $hits; }));
});
