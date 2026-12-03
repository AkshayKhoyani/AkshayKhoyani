/* global jQuery, TDSAdmin */
(function ($) {
	'use strict';

	var adapterDesc = {
		ogd: 'Needs a data.gov.in Resource ID and an API key (source-level or the global key in Settings).',
		json: 'Needs an endpoint URL that returns JSON. Set the Records path to the key holding the array (records, results, data, releases).'
	};

	function syncAdapter() {
		var val = $('#tds-adapter').val();
		$('.tds-when-ogd').toggle(val === 'ogd');
		$('.tds-when-json').toggle(val === 'json');
		$('.tds-adapter-desc').text(adapterDesc[val] || '');
	}

	$(document).on('change', '#tds-adapter', syncAdapter);

	// Add filter row.
	$(document).on('click', '#tds-add-filter', function () {
		var row = '<div class="tds-filter-row"><input type="text" name="filters_k[]" placeholder="field" class="code"> = <input type="text" name="filters_v[]" placeholder="value" class="code"></div>';
		$('#tds-filters').append(row);
	});

	function serializeForm() {
		return $('#tds-source-form').serialize();
	}

	// Test fetch.
	$(document).on('click', '#tds-test-fetch', function () {
		var $btn = $(this);
		var $spin = $btn.siblings('.tds-spinner');
		var $out = $('#tds-test-out');
		$btn.prop('disabled', true);
		$spin.addClass('is-active');
		$out.html('');

		$.post(TDSAdmin.ajax, serializeForm() + '&action=tds_test_fetch&nonce=' + TDSAdmin.nonce)
			.done(function (res) {
				if (!res || !res.success) {
					$out.html('<div class="notice notice-error inline"><p>' + escapeHtml(res && res.data ? res.data.message : 'Test failed.') + '</p></div>');
					return;
				}
				renderSample(res.data, $out);
			})
			.fail(function () {
				$out.html('<div class="notice notice-error inline"><p>Request failed. Check your endpoint / key and try again.</p></div>');
			})
			.always(function () {
				$btn.prop('disabled', false);
				$spin.removeClass('is-active');
			});
	});

	function renderSample(data, $out) {
		var cols = data.columns || [];
		var records = data.records || [];

		// Populate the datalist so map inputs autocomplete the column names.
		var dl = $('#tds-columns').empty();
		cols.forEach(function (c) { dl.append('<option value="' + escapeAttr(c) + '">'); });

		if (!records.length) {
			$out.html('<div class="notice notice-warning inline"><p>Connected, but 0 records came back. Check filters or the resource id.</p></div>');
			return;
		}

		var html = '<div class="notice notice-success inline"><p><strong>' + records.length + '</strong> sample record(s), <strong>' + cols.length + '</strong> columns. Column names are now suggested in the mapping inputs below.</p></div>';
		html += '<div class="tds-sample-wrap"><table class="widefat striped tds-sample"><thead><tr>';
		cols.forEach(function (c) { html += '<th>' + escapeHtml(c) + '</th>'; });
		html += '</tr></thead><tbody>';
		records.forEach(function (r) {
			html += '<tr>';
			cols.forEach(function (c) {
				var v = r[c];
				if (v && typeof v === 'object') { v = JSON.stringify(v); }
				html += '<td>' + escapeHtml(String(v == null ? '' : v)).slice(0, 160) + '</td>';
			});
			html += '</tr>';
		});
		html += '</tbody></table></div>';
		$out.html(html);
	}

	// Run now.
	$(document).on('click', '.tds-run-now', function () {
		var $btn = $(this);
		var id = $btn.data('id');
		var $res = $('#tds-run-result');
		$btn.prop('disabled', true).text('Running…');
		$res.html('');

		$.post(TDSAdmin.ajax, { action: 'tds_run_now', nonce: TDSAdmin.nonce, id: id })
			.done(function (res) {
				if (res && res.success) {
					var d = res.data;
					$res.html('<div class="notice notice-success inline"><p><strong>Done:</strong> ' + escapeHtml(d.message || '') + '</p></div>');
				} else {
					$res.html('<div class="notice notice-error inline"><p>' + escapeHtml(res && res.data ? res.data.message : 'Run failed.') + '</p></div>');
				}
			})
			.fail(function () {
				$res.html('<div class="notice notice-error inline"><p>Run failed (request error).</p></div>');
			})
			.always(function () {
				$btn.prop('disabled', false).text('Run now');
			});
	});

	function escapeHtml(s) {
		return String(s).replace(/[&<>"']/g, function (c) {
			return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
		});
	}
	function escapeAttr(s) { return escapeHtml(s); }

	$(function () { syncAdapter(); });
})(jQuery);
