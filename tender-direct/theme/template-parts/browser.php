<?php
/**
 * The tender browser: hero + org selector + filter bar + results grid.
 * Used by front-page.php, archive-tender.php, taxonomy templates, index.php.
 *
 * @package TenderDirect
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

$g_org    = isset( $_GET['org'] ) ? array_map( 'trim', explode( ',', wp_unslash( $_GET['org'] ) ) ) : array();
$g_q      = isset( $_GET['q'] ) ? sanitize_text_field( wp_unslash( $_GET['q'] ) ) : '';
$g_cat    = isset( $_GET['cat'] ) ? sanitize_text_field( wp_unslash( $_GET['cat'] ) ) : '';
$g_state  = isset( $_GET['state'] ) ? sanitize_text_field( wp_unslash( $_GET['state'] ) ) : '';
$g_status = isset( $_GET['status'] ) ? sanitize_text_field( wp_unslash( $_GET['status'] ) ) : '';
$g_sort   = isset( $_GET['sort'] ) ? sanitize_text_field( wp_unslash( $_GET['sort'] ) ) : 'deadline';
$g_minval = isset( $_GET['minval'] ) ? sanitize_text_field( wp_unslash( $_GET['minval'] ) ) : '';
$g_free   = ! empty( $_GET['free'] );

// Where the form posts. On a taxonomy page keep the term URL; otherwise the archive.
$action = is_tax() ? get_term_link( get_queried_object() ) : ( get_post_type_archive_link( 'tender' ) ?: home_url( '/' ) );
if ( is_wp_error( $action ) ) { $action = home_url( '/' ); }

$show_hero = is_post_type_archive( 'tender' ) && ! is_tax() && ! get_query_var( 'td_hide_hero' );
$g_area   = isset( $_GET['area'] ) ? sanitize_text_field( wp_unslash( $_GET['area'] ) ) : '';
?>

<?php if ( $show_hero ) : ?>
<section class="td-hero td-wrap">
	<h1><?php esc_html_e( 'All tenders', 'tenderdirect' ); ?> <span class="grad"><?php esc_html_e( 'across India', 'tenderdirect' ); ?></span></h1>
	<p><?php esc_html_e( 'Filter by organisation, state, category, area and value. Every listing links to the official notice.', 'tenderdirect' ); ?></p>
	<div class="td-hero-stats">
		<div class="td-stat"><b><?php echo esc_html( td_open_count() ); ?></b><span><?php esc_html_e( 'Open Tenders', 'tenderdirect' ); ?></span></div>
		<div class="td-stat"><b><?php echo esc_html( count( td_org_types() ) ); ?></b><span><?php esc_html_e( 'Org Types', 'tenderdirect' ); ?></span></div>
		<div class="td-stat"><b><?php echo esc_html( count( td_categories() ) ); ?></b><span><?php esc_html_e( 'Categories', 'tenderdirect' ); ?></span></div>
		<div class="td-stat"><b>&#8377;0</b><span><?php esc_html_e( 'Viewing Fee', 'tenderdirect' ); ?></span></div>
	</div>
</section>
<?php endif; ?>

<?php if ( is_tax() ) :
	$td_term = get_queried_object(); ?>
<section class="td-hero td-wrap">
	<h1><?php echo esc_html( td_tax_title( $td_term->name, $td_term->taxonomy ) ); ?></h1>
	<p><?php echo esc_html( td_tax_desc( $td_term->name, $td_term->taxonomy ) ); ?></p>
</section>
<?php endif; ?>

<div class="td-wrap">

	<h2 class="td-section-title" id="browse"><?php echo td_icon( 'shield', 18 ); // phpcs:ignore ?> <?php esc_html_e( 'Browse & filter all open tenders', 'tenderdirect' ); ?></h2>
	<div class="td-orgrow">
		<?php
		// "All" chip.
		$all_url = add_query_arg( array_filter( array( 'q' => $g_q, 'cat' => $g_cat, 'state' => $g_state, 'status' => $g_status, 'sort' => $g_sort ) ), $action );
		$is_all  = empty( $g_org );
		?>
		<a class="td-orgchip<?php echo $is_all ? ' is-active' : ''; ?>" data-org="ALL" href="<?php echo esc_url( $all_url ); ?>">
			<span class="ico"><?php echo td_icon( 'grid', 16 ); // phpcs:ignore ?></span>
			<span class="lbl"><?php esc_html_e( 'All Tenders', 'tenderdirect' ); ?></span>
			<span class="sub"><?php esc_html_e( 'Everything, everywhere', 'tenderdirect' ); ?></span>
			<span class="cnt"><?php echo esc_html( td_org_count( 'ALL' ) ); ?> <?php esc_html_e( 'listings', 'tenderdirect' ); ?></span>
		</a>
		<?php foreach ( td_org_types() as $slug => $cfg ) :
			$active   = in_array( $slug, $g_org, true );
			$org_url  = add_query_arg( array_filter( array( 'org' => $slug, 'q' => $g_q, 'cat' => $g_cat, 'state' => $g_state, 'status' => $g_status, 'sort' => $g_sort ) ), $action ); ?>
			<a class="td-orgchip<?php echo $active ? ' is-active' : ''; ?>" data-org="<?php echo esc_attr( $slug ); ?>" href="<?php echo esc_url( $org_url ); ?>">
				<span class="ico"><?php echo td_icon( $cfg['icon'], 16 ); // phpcs:ignore ?></span>
				<span class="lbl"><?php echo esc_html( $cfg['label'] ); ?></span>
				<span class="sub"><?php echo esc_html( $cfg['sub'] ); ?></span>
				<span class="cnt"><?php echo esc_html( td_org_count( $slug ) ); ?> <?php esc_html_e( 'listings', 'tenderdirect' ); ?></span>
			</a>
		<?php endforeach; ?>
	</div>

	<form class="td-filterbar" method="get" action="<?php echo esc_url( $action ); ?>">
		<?php if ( ! empty( $g_org ) ) : ?>
			<input type="hidden" name="org" value="<?php echo esc_attr( implode( ',', $g_org ) ); ?>">
		<?php endif; ?>
		<div class="td-filter-grid">
			<div class="td-field">
				<label for="td-q"><?php esc_html_e( 'Keyword', 'tenderdirect' ); ?></label>
				<input class="td-input" type="text" id="td-q" name="q" value="<?php echo esc_attr( $g_q ); ?>" placeholder="<?php esc_attr_e( 'Search title, org, reference…', 'tenderdirect' ); ?>">
			</div>
			<div class="td-field">
				<label for="td-cat"><?php esc_html_e( 'Category', 'tenderdirect' ); ?></label>
				<select class="td-select" id="td-cat" name="cat">
					<option value=""><?php esc_html_e( 'All categories', 'tenderdirect' ); ?></option>
					<?php foreach ( td_categories() as $c ) : ?>
						<option value="<?php echo esc_attr( $c ); ?>" <?php selected( $g_cat, $c ); ?>><?php echo esc_html( $c ); ?></option>
					<?php endforeach; ?>
				</select>
			</div>
			<div class="td-field">
				<label for="td-state"><?php esc_html_e( 'State', 'tenderdirect' ); ?></label>
				<select class="td-select" id="td-state" name="state">
					<option value=""><?php esc_html_e( 'All states', 'tenderdirect' ); ?></option>
					<?php foreach ( td_states() as $st ) : ?>
						<option value="<?php echo esc_attr( $st ); ?>" <?php selected( $g_state, $st ); ?>><?php echo esc_html( $st ); ?></option>
					<?php endforeach; ?>
				</select>
			</div>
			<div class="td-field">
				<label for="td-status"><?php esc_html_e( 'Status', 'tenderdirect' ); ?></label>
				<select class="td-select" id="td-status" name="status">
					<option value=""><?php esc_html_e( 'Any status', 'tenderdirect' ); ?></option>
					<?php foreach ( td_statuses() as $s ) : ?>
						<option value="<?php echo esc_attr( $s ); ?>" <?php selected( $g_status, $s ); ?>><?php echo esc_html( $s ); ?></option>
					<?php endforeach; ?>
				</select>
			</div>
			<div class="td-field">
				<label for="td-area"><?php esc_html_e( 'Area', 'tenderdirect' ); ?></label>
				<select class="td-select" id="td-area" name="area">
					<option value=""><?php esc_html_e( 'Urban & Rural', 'tenderdirect' ); ?></option>
					<option value="Urban" <?php selected( $g_area, 'Urban' ); ?>><?php esc_html_e( 'Urban', 'tenderdirect' ); ?></option>
					<option value="Rural" <?php selected( $g_area, 'Rural' ); ?>><?php esc_html_e( 'Rural', 'tenderdirect' ); ?></option>
				</select>
			</div>
			<div class="td-field">
				<label for="td-sort"><?php esc_html_e( 'Sort by', 'tenderdirect' ); ?></label>
				<select class="td-select" id="td-sort" name="sort">
					<option value="deadline" <?php selected( $g_sort, 'deadline' ); ?>><?php esc_html_e( 'Deadline (soonest)', 'tenderdirect' ); ?></option>
					<option value="value_desc" <?php selected( $g_sort, 'value_desc' ); ?>><?php esc_html_e( 'Value (highest)', 'tenderdirect' ); ?></option>
					<option value="emd_asc" <?php selected( $g_sort, 'emd_asc' ); ?>><?php esc_html_e( 'EMD (lowest)', 'tenderdirect' ); ?></option>
					<option value="recently_posted" <?php selected( $g_sort, 'recently_posted' ); ?>><?php esc_html_e( 'Recently posted', 'tenderdirect' ); ?></option>
				</select>
			</div>
		</div>
		<div class="td-filter-actions">
			<div class="td-field" style="min-width:150px">
				<label for="td-minval"><?php esc_html_e( 'Min value (₹)', 'tenderdirect' ); ?></label>
				<input class="td-input" type="number" id="td-minval" name="minval" value="<?php echo esc_attr( $g_minval ); ?>" placeholder="0" step="100000">
			</div>
			<label class="td-check"><input type="checkbox" name="free" value="1" <?php checked( $g_free ); ?>> <?php esc_html_e( 'No document fee', 'tenderdirect' ); ?></label>
			<button class="td-btn td-btn-primary" type="submit"><?php echo td_icon( 'search', 15 ); // phpcs:ignore ?> <?php esc_html_e( 'Apply', 'tenderdirect' ); ?></button>
			<a class="td-btn td-btn-ghost" href="<?php echo esc_url( $action ); ?>"><?php esc_html_e( 'Reset', 'tenderdirect' ); ?></a>
			<span class="td-result-count">
				<?php
				global $wp_query;
				printf( esc_html( _n( '%s tender', '%s tenders', (int) $wp_query->found_posts, 'tenderdirect' ) ), esc_html( number_format_i18n( $wp_query->found_posts ) ) );
				?>
			</span>
		</div>
	</form>

	<?php if ( have_posts() ) : ?>
		<div class="td-grid">
			<?php while ( have_posts() ) : the_post(); ?>
				<?php get_template_part( 'template-parts/tender-card' ); ?>
			<?php endwhile; ?>
		</div>

		<div class="td-pagination">
			<?php echo paginate_links( array( 'mid_size' => 1, 'prev_text' => '&larr;', 'next_text' => '&rarr;' ) ); // phpcs:ignore ?>
		</div>
	<?php else : ?>
		<div class="td-empty">
			<?php echo td_icon( 'inbox', 46 ); // phpcs:ignore ?>
			<h3><?php esc_html_e( 'No tenders match your filters', 'tenderdirect' ); ?></h3>
			<p><?php esc_html_e( 'Try widening your search or resetting the filters.', 'tenderdirect' ); ?></p>
			<a class="td-btn td-btn-primary" href="<?php echo esc_url( $action ); ?>"><?php esc_html_e( 'Reset filters', 'tenderdirect' ); ?></a>
		</div>
	<?php endif; ?>

</div>
