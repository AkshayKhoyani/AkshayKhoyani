/* Tender alerts page: email subscribe / update, browser-push opt-in, unsubscribe confirm. */
(function () {
	if (!window.TDA) { return; }
	var api = TDA.api;

	function post(path, data) {
		return fetch(api + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
			.then(function (r) { return r.json().then(function (j) { if (!r.ok) { throw new Error(j.message || 'Something went wrong.'); } return j; }); });
	}
	function say(box, text, bad) {
		if (!box) { return; }
		box.textContent = text; box.className = 'ta-msg' + (bad ? ' is-bad' : ' is-ok');
	}
	function filters(form) {
		var sel = function (n) { return Array.prototype.map.call(form.querySelectorAll('select[name="' + n + '"] option:checked'), function (o) { return o.value; }); };
		var freq = form.querySelector('input[name="freq"]:checked');
		return { keywords: form.keywords.value, states: sel('states'), cats: sel('cats'), orgs: sel('orgs'), freq: freq ? freq.value : 'daily' };
	}

	var un = document.querySelector('.ta-unsub-btn');
	if (un) {
		un.addEventListener('click', function () {
			un.disabled = true;
			post('unsub', { t: un.getAttribute('data-t') }).then(function (j) { say(document.querySelector('.ta-msg'), j.message); un.hidden = true; },
				function (e) { un.disabled = false; say(document.querySelector('.ta-msg'), e.message, true); });
		});
	}

	var form = document.querySelector('.ta-form');
	if (!form) { return; }
	var msg = form.querySelector('.ta-msg');

	form.addEventListener('submit', function (ev) {
		ev.preventDefault();
		var data = filters(form), mode = form.getAttribute('data-mode');
		if (mode === 'subscribe') {
			data.email = form.email.value.trim();
			data.consent = form.consent.checked ? 1 : 0;
			data.website = form.website.value;
			if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) { return say(msg, 'Please enter a valid email address.', true); }
			if (!data.consent) { return say(msg, 'Please tick the consent box.', true); }
		} else {
			data.t = TDA.token;
		}
		var btn = form.querySelector('button[type="submit"]'); btn.disabled = true;
		post(mode === 'subscribe' ? 'subscribe' : 'update', data).then(function (j) { say(msg, j.message); if (mode === 'subscribe') { form.reset(); } },
			function (e) { say(msg, e.message, true); }).then(function () { btn.disabled = false; });
	});

	/* Browser push: only where supported (on iPhone it needs the site added to the home screen). */
	var pushBtn = form.querySelector('.ta-push');
	if (!pushBtn || !TDA.vapid || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { return; }
	pushBtn.hidden = false;
	function key(b64) {
		var p = '='.repeat((4 - b64.length % 4) % 4), raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(raw.length);
		for (var i = 0; i < raw.length; i++) { out[i] = raw.charCodeAt(i); }
		return out;
	}
	pushBtn.addEventListener('click', function () {
		pushBtn.disabled = true;
		Notification.requestPermission().then(function (perm) {
			if (perm !== 'granted') { throw new Error('Notifications are blocked in your browser settings.'); }
			return navigator.serviceWorker.register('/td-sw.js', { scope: '/' });
		}).then(function () { return navigator.serviceWorker.ready; })
			.then(function (reg) {
				return reg.pushManager.getSubscription().then(function (s) {
					return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(TDA.vapid) });
				});
			}).then(function (sub) {
				var d = filters(form); d.subscription = sub.toJSON();
				return post('push', d);
			}).then(function (j) { say(msg, j.message); pushBtn.textContent = '🔔 Browser notifications on'; },
				function (e) { pushBtn.disabled = false; say(msg, e.message, true); });
	});
})();
