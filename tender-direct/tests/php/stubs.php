<?php
// Minimal WordPress stubs so theme pure functions can run under the php CLI.
define( 'ABSPATH', __DIR__ . '/' );
define( 'DAY_IN_SECONDS', 86400 );
$GLOBALS['td_test_meta'] = array();
function add_action() {} function add_filter() {} function register_post_meta() {} function register_rest_field() {}
function get_post_meta( $id, $key, $single = false ) { return isset( $GLOBALS['td_test_meta'][ $id ][ $key ] ) ? $GLOBALS['td_test_meta'][ $id ][ $key ] : ''; }
function get_the_ID() { return 1; }
function wp_timezone() { return new DateTimeZone( 'Asia/Kolkata' ); }
function wp_date($f){return gmdate($f);}
define( 'HOUR_IN_SECONDS', 3600 );
