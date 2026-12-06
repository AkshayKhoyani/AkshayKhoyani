<?php
/**
 * One-time: move WordPress's default widgets out of the theme sidebar so the theme's own
 * "Most read" and topic list show instead. Deletes itself afterwards.
 */
defined( 'ABSPATH' ) || exit;
add_action(
	'init',
	function () {
		$sidebars = get_option( 'sidebars_widgets', array() );
		if ( ! empty( $sidebars['sidebar-1'] ) ) {
			$sidebars['wp_inactive_widgets'] = array_merge( isset( $sidebars['wp_inactive_widgets'] ) ? (array) $sidebars['wp_inactive_widgets'] : array(), (array) $sidebars['sidebar-1'] );
			$sidebars['sidebar-1']           = array();
			update_option( 'sidebars_widgets', $sidebars );
		}
		@unlink( __FILE__ ); // phpcs:ignore
	},
	99
);
