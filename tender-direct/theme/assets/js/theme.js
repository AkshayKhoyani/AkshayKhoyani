/* TenderDirect — front-end interactions */
(function () {
	'use strict';

	/* ---------- Dark mode toggle ---------- */
	var root = document.documentElement;
	function syncToggleIcon() {
		var isDark = root.classList.contains('dark');
		document.querySelectorAll('.td-sun').forEach(function (el) { el.style.display = isDark ? 'none' : 'grid'; });
		document.querySelectorAll('.td-moon').forEach(function (el) { el.style.display = isDark ? 'grid' : 'none'; });
	}
	var toggle = document.getElementById('td-theme-toggle');
	if (toggle) {
		toggle.addEventListener('click', function () {
			root.classList.toggle('dark');
			try { localStorage.setItem('td-theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (e) {}
			syncToggleIcon();
		});
	}
	syncToggleIcon();

	/* ---------- Mobile nav ---------- */
	var menuBtn = document.getElementById('td-menu-toggle');
	var nav = document.getElementById('td-nav');
	if (menuBtn && nav) {
		menuBtn.addEventListener('click', function () { nav.classList.toggle('open'); });
	}

	/* ---------- AI tender analysis ---------- */
	function esc(s) {
		var d = document.createElement('div');
		d.textContent = s == null ? '' : String(s);
		return d.innerHTML;
	}
	function listBlock(title, items) {
		if (!items || !items.length) return '';
		var lis = items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('');
		return '<div class="td-ai-block"><h4>' + esc(title) + '</h4><ul class="td-list" style="gap:6px">' + lis + '</ul></div>';
	}
	function render(out, data) {
		var html = '';
		if (data.summary) html += '<div class="td-ai-block"><h4>Executive Summary</h4><p style="margin:0">' + esc(data.summary) + '</p></div>';
		html += listBlock('Key Requirements', data.keyRequirements);
		html += listBlock('Risks & Compliance', data.risksAndCompliance);
		if (data.winningTip) html += '<div class="td-ai-block"><h4>Winning Tip</h4><div class="td-ai-tip">' + esc(data.winningTip) + '</div></div>';
		out.innerHTML = html || '<p>No analysis returned.</p>';
		out.classList.add('show');
	}

	document.querySelectorAll('.td-ai-panel').forEach(function (panel) {
		var btn = panel.querySelector('.td-ai-btn');
		var out = panel.querySelector('.td-ai-out');
		if (!btn || !out || typeof TD === 'undefined') return;

		btn.addEventListener('click', function () {
			btn.disabled = true;
			var original = btn.innerHTML;
			btn.innerHTML = '<span class="td-spinner"></span> Analysing…';
			out.classList.remove('show');

			fetch(TD.restUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': TD.nonce },
				body: JSON.stringify({
					tenderTitle: panel.dataset.title || '',
					orgName: panel.dataset.org || '',
					orgType: panel.dataset.orgtype || '',
					category: panel.dataset.category || '',
					value: panel.dataset.value || '',
					description: panel.dataset.description || '',
					eligibility: panel.dataset.eligibility || ''
				})
			})
			.then(function (r) { return r.json(); })
			.then(function (data) {
				if (data && data.error) {
					out.innerHTML = '<p style="color:var(--td-danger)">' + esc(data.error) + '</p>';
					out.classList.add('show');
				} else {
					render(out, data || {});
				}
			})
			.catch(function () {
				out.innerHTML = '<p style="color:var(--td-danger)">Could not reach the analysis service. Please try again.</p>';
				out.classList.add('show');
			})
			.finally(function () {
				btn.disabled = false;
				btn.innerHTML = original;
			});
		});
	});
})();
