/* TFA Press – small, dependency-free UI script. */
(function () {
	'use strict';
	var doc = document.documentElement;
	var body = document.body;

	// Dark / light toggle.
	document.querySelectorAll('.theme-toggle').forEach(function (btn) {
		btn.addEventListener('click', function () {
			var dark = doc.classList.toggle('dark');
			try { localStorage.setItem('tfa_mode', dark ? 'dark' : 'light'); } catch (e) {}
		});
	});

	// Search bar.
	var searchBtn = document.querySelector('.search-toggle');
	var searchBar = document.getElementById('searchbar');
	if (searchBtn && searchBar) {
		searchBtn.addEventListener('click', function () {
			var open = searchBar.classList.toggle('is-open');
			searchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
			if (open) {
				var input = searchBar.querySelector('input[type="search"]');
				if (input) { input.focus(); }
			}
		});
	}

	// Mobile drawer.
	var menuBtn = document.querySelector('.menu-toggle');
	function setNav(open) {
		body.classList.toggle('nav-open', open);
		if (menuBtn) { menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
	}
	if (menuBtn) {
		menuBtn.addEventListener('click', function () { setNav(!body.classList.contains('nav-open')); });
	}
	document.querySelectorAll('[data-close-nav]').forEach(function (el) {
		el.addEventListener('click', function () { setNav(false); });
	});
	document.addEventListener('keydown', function (e) {
		if (e.key === 'Escape') {
			setNav(false);
			if (searchBar) { searchBar.classList.remove('is-open'); }
		}
	});

	// Copy link.
	document.querySelectorAll('[data-copy]').forEach(function (btn) {
		btn.addEventListener('click', function () {
			var url = btn.getAttribute('data-copy');
			if (navigator.clipboard) {
				navigator.clipboard.writeText(url).then(function () {
					btn.setAttribute('aria-label', 'Link copied');
					btn.style.borderColor = 'var(--tfa-accent)';
				});
			}
		});
	});

	// Reading progress + back to top (one passive, rAF-throttled listener).
	var bar = document.querySelector('.progress');
	var toTop = document.querySelector('.to-top');
	var article = document.querySelector('.entry-content');
	var ticking = false;
	function onScroll() {
		ticking = false;
		var y = window.scrollY;
		if (toTop) { toTop.classList.toggle('is-visible', y > 900); }
		if (bar && article) {
			var rect = article.getBoundingClientRect();
			var total = rect.height - window.innerHeight * 0.6;
			var pct = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
			bar.style.width = (pct * 100) + '%';
		}
	}
	window.addEventListener('scroll', function () {
		if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
	}, { passive: true });
	if (toTop) {
		toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
	}

	// Sticky top-pick bar: shows after the reader scrolls past the first screen, hides near the footer.
	var cta = document.querySelector('.sticky-cta');
	var footer = document.querySelector('.site-footer');
	var ctaClosed = false;
	try { ctaClosed = sessionStorage.getItem('tfa_cta_closed') === '1'; } catch (e) {}
	if (cta && !ctaClosed) {
		cta.hidden = false;
		body.classList.add('has-sticky-cta');
		var ctaTick = false;
		var updateCta = function () {
			ctaTick = false;
			var nearFooter = footer && footer.getBoundingClientRect().top < window.innerHeight;
			cta.classList.toggle('is-visible', window.scrollY > 700 && !nearFooter);
		};
		window.addEventListener('scroll', function () {
			if (!ctaTick) { ctaTick = true; requestAnimationFrame(updateCta); }
		}, { passive: true });
		cta.querySelector('.sticky-cta__close').addEventListener('click', function () {
			cta.classList.remove('is-visible');
			cta.remove();
			body.classList.remove('has-sticky-cta');
			try { sessionStorage.setItem('tfa_cta_closed', '1'); } catch (e) {}
		});
	}

	// Coupon codes: click to copy.
	document.querySelectorAll('[data-coupon]').forEach(function (btn) {
		btn.addEventListener('click', function () {
			if (!navigator.clipboard) { return; }
			navigator.clipboard.writeText(btn.getAttribute('data-coupon')).then(function () {
				var strong = btn.querySelector('strong');
				if (strong) { var old = strong.textContent; strong.textContent = 'Copied!'; setTimeout(function () { strong.textContent = old; }, 1500); }
			});
		});
	});

	// Ticker: gentle auto-scroll when the headlines overflow.
	var track = document.querySelector('.ticker__track');
	if (track && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		var paused = false;
		track.addEventListener('mouseenter', function () { paused = true; });
		track.addEventListener('mouseleave', function () { paused = false; });
		setInterval(function () {
			if (paused || track.scrollWidth <= track.clientWidth) { return; }
			if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) {
				track.scrollTo({ left: 0, behavior: 'smooth' });
			} else {
				track.scrollBy({ left: 260, behavior: 'smooth' });
			}
		}, 4000);
	}
})();
