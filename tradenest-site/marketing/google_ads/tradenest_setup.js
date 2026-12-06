/**
 * Tradenest Naturals - one-time Google Ads setup script (account 696-069-5126).
 * Syncs the account to script_data.json: MOQ 5 Kg wording; retail / under-5-Kg searches excluded.
 * Creates: 67 responsive search ads (re-enables matching paused ads, pauses other versions), 3 negative keyword lists (+ attaches them), sitelinks, callouts.
 * Safe to run more than once: anything that already exists is skipped.
 * Changes nothing else: no budgets, no bids, no campaign status, no billing.
 * Run with PREVIEW first: Preview shows every change and every error without applying anything.
 */
var DATA_URL = 'https://raw.githubusercontent.com/AkshayKhoyani/AkshayKhoyani/ea2f397d0aaf883000992fd70f624c8e0d0e09c8/tradenest-site/marketing/google_ads/script_data.json';

function safe(label, fn) { return function (x) { try { fn(x); } catch (e) { ERRS.push(label + ': ' + e); } }; }
var ERRS = [], paused = 0, reEnabled = 0;
// Callouts no longer in the plan are removed from the TN campaigns.
var OLD_CALLOUTS = ['B2B Bulk Orders Only', 'For Food Manufacturers', 'Free Samples'];

function main() {
  ERRS.length = 0; paused = 0; reEnabled = 0;
  var d = JSON.parse(UrlFetchApp.fetch(DATA_URL).getContentText());
  var camps = {}, ags = {}, okAds = 0, skipAds = 0, errs = ERRS;
  var ci = AdsApp.campaigns().get();
  while (ci.hasNext()) { var c = ci.next(); camps[c.getName()] = c; }
  var gi = AdsApp.adGroups().get();
  while (gi.hasNext()) { var g = gi.next(); ags[g.getCampaign().getName() + '\t' + g.getName()] = g; }
  Logger.log('Found ' + Object.keys(camps).length + ' campaigns, ' + Object.keys(ags).length + ' ad groups');

  // 1) Responsive search ads
  d.ads.forEach(safe('AD', function (a) {
    var g = ags[a.c + '\t' + a.ag];
    if (!g) { errs.push('AD GROUP NOT FOUND: ' + a.c + ' > ' + a.ag); return; }
    // Sync: the RSA whose headlines match the data must be ENABLED (re-enabled if paused); every other enabled RSA in the ad group is paused.
    var want = a.h.slice().sort().join('|'), ai = g.ads().get(), match = null, others = [];
    while (ai.hasNext()) {
      var ad = ai.next(); if (ad.getType() !== 'RESPONSIVE_SEARCH_AD') continue;
      var hs = ad.asType().responsiveSearchAd().getHeadlines().map(function (x) { return x.text; });
      if (!match && hs.slice().sort().join('|') === want) match = ad; else if (ad.isEnabled()) others.push(ad);
    }
    var old = others;
    if (match) { if (!match.isEnabled()) { match.enable(); reEnabled++; } old.forEach(function (o) { o.pause(); paused++; }); skipAds++; return; }
    var op = g.newAd().responsiveSearchAdBuilder()
      .withHeadlines(a.h.map(function (t) { return { text: t }; }))
      .withDescriptions(a.d.map(function (t) { return { text: t }; }))
      .withPath1(a.p1).withPath2(a.p2).withFinalUrl(a.url).build();
    if (op.isSuccessful()) { okAds++; old.forEach(function (o) { o.pause(); paused++; }); } else errs.push('AD ' + a.c + ' > ' + a.ag + ': ' + op.getErrors().join(' | '));
  }));
  Logger.log('RSAs created: ' + okAds + ', already correct: ' + skipAds + ', re-enabled: ' + reEnabled + ', other ads paused: ' + paused);

  // 2) Negative keyword lists (phrase match) + attach to campaigns
  var lists = {}, li = AdsApp.negativeKeywordLists().get();
  while (li.hasNext()) { var l = li.next(); lists[l.getName()] = l; }
  Object.keys(d.lists).forEach(safe('LIST', function (name) {
    if (!lists[name]) {
      var r = AdsApp.newNegativeKeywordListBuilder().withName(name).build();
      if (!r.isSuccessful()) { errs.push('LIST ' + name + ': ' + r.getErrors().join(' | ')); return; }
      lists[name] = r.getResult();
      lists[name].addNegativeKeywords(d.lists[name].map(function (k) { return '"' + k + '"'; }));
      Logger.log('Negative list created: ' + name + ' (' + d.lists[name].length + ' keywords)');
    } else {
      var have = {}, plan = {}, rm = 0, ki = lists[name].negativeKeywords().get();
      d.lists[name].forEach(function (k) { plan[k.toLowerCase()] = 1; });
      while (ki.hasNext()) { var nk = ki.next(), t = nk.getText().replace(/["\[\]]/g, '').toLowerCase(); have[t] = 1; if (!plan[t]) { nk.remove(); rm++; } }
      var add = d.lists[name].filter(function (k) { return !have[k.toLowerCase()]; });
      if (add.length) lists[name].addNegativeKeywords(add.map(function (k) { return '"' + k + '"'; }));
      Logger.log('Negative list exists: ' + name + ' - keywords added: ' + add.length + ', removed: ' + rm);
    }
  }));
  var preview = AdsApp.getExecutionInfo().isPreview();
  d.attach.forEach(safe('ATTACH', function (x) {
    var l = lists[x[0]], c = camps[x[1]];
    if (preview && l && !l.getId) { Logger.log('(preview) would attach ' + x[0] + ' -> ' + x[1]); return; }
    if (!l || !c) { errs.push('ATTACH ' + x[0] + ' -> ' + x[1] + ': list or campaign not found'); return; }
    var has = false, it = c.negativeKeywordLists().get();
    while (it.hasNext()) if (it.next().getName() === x[0]) has = true;
    if (!has) c.addNegativeKeywordList(l);
  }));
  Logger.log('Negative lists attached: ' + d.attach.length);

  // 3) Sitelinks and 4) callouts (campaign level)
  var nS = 0, nC = 0;
  d.sitelinks.forEach(safe('SITELINK', function (s) {
    var c = camps[s.c]; if (!c) { errs.push('SITELINK campaign not found: ' + s.c); return; }
    var have = {}, it = c.extensions().sitelinks().get();
    while (it.hasNext()) have[it.next().getLinkText()] = 1;
    if (have[s.t]) return;
    var b = AdsApp.extensions().newSitelinkBuilder().withLinkText(s.t).withFinalUrl(s.url);
    if (s.d1 && s.d2) b = b.withDescription1(s.d1).withDescription2(s.d2);
    var r = b.build();
    if (r.isSuccessful()) { c.addSitelink(r.getResult()); nS++; } else errs.push('SITELINK ' + s.t + ': ' + r.getErrors().join(' | '));
  }));
  var nR = 0;
  Object.keys(camps).forEach(safe('REMOVE OLD CALLOUT', function (cn) {
    var c = camps[cn], it = c.extensions().callouts().get(), del = [];
    while (it.hasNext()) { var x = it.next(); if (OLD_CALLOUTS.indexOf(x.getText()) >= 0) del.push(x); }
    del.forEach(function (x) { c.removeCallout(x); nR++; });
  }));
  d.callouts.forEach(safe('CALLOUT', function (o) {
    var c = camps[o.c]; if (!c) { errs.push('CALLOUT campaign not found: ' + o.c); return; }
    var have = {}, it = c.extensions().callouts().get();
    while (it.hasNext()) have[it.next().getText()] = 1;
    if (have[o.t]) return;
    var r = AdsApp.extensions().newCalloutBuilder().withText(o.t).build();
    if (r.isSuccessful()) { c.addCallout(r.getResult()); nC++; } else errs.push('CALLOUT ' + o.t + ': ' + r.getErrors().join(' | '));
  }));
  Logger.log('Sitelinks added: ' + nS + ', callouts added: ' + nC + ', old callouts removed: ' + nR);
  Logger.log(errs.length ? 'ERRORS (' + errs.length + '):\n' + errs.join('\n') : 'DONE - 0 errors');
}
