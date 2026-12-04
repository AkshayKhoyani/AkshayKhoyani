/**
 * Tradenest Naturals - one-time Google Ads setup script (account 696-069-5126).
 * B2B bulk only: ad text targets importers / food manufacturers, retail and small-pack searches are excluded.
 * Creates: 67 responsive search ads (pauses older 5 Kg-wording ads), 3 negative keyword lists (+ attaches them), sitelinks, callouts.
 * Safe to run more than once: anything that already exists is skipped.
 * Changes nothing else: no budgets, no bids, no campaign status, no billing.
 * Run with PREVIEW first: Preview shows every change and every error without applying anything.
 */
var DATA_URL = 'https://raw.githubusercontent.com/AkshayKhoyani/AkshayKhoyani/3b30ab5d1a691b64a0b9522c735a6ce6c07687a4/tradenest-site/marketing/google_ads/script_data.json';

function safe(label, fn) { return function (x) { try { fn(x); } catch (e) { ERRS.push(label + ': ' + e); } }; }
var ERRS = [], paused = 0;
// Old wording that invited small/retail orders. Ads and callouts with it are replaced (B2B bulk only).
var OLD_TEXT = /5 ?Kg|Free Samples|Ordine Minimo|Mindestmenge|Ab 5/i, OLD_CALLOUTS = ['MOQ 5 Kg', 'Free Samples', 'Samples on Request'];

function main() {
  ERRS.length = 0; paused = 0;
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
    // An RSA with exactly the new headlines already exists -> skip. Old RSAs (5 Kg / free samples wording) get paused after the new one is created.
    var want = a.h.slice().sort().join('|'), ai = g.ads().get(), has = false, old = [];
    while (ai.hasNext()) {
      var ad = ai.next(); if (ad.getType() !== 'RESPONSIVE_SEARCH_AD' || !ad.isEnabled()) continue;
      var r = ad.asType().responsiveSearchAd(), hs = r.getHeadlines().map(function (x) { return x.text; });
      if (hs.slice().sort().join('|') === want) has = true;
      else if (OLD_TEXT.test(hs.concat(r.getDescriptions().map(function (x) { return x.text; })).join(' '))) old.push(ad);
    }
    if (has) { old.forEach(function (o) { o.pause(); paused++; }); skipAds++; return; }
    var op = g.newAd().responsiveSearchAdBuilder()
      .withHeadlines(a.h.map(function (t) { return { text: t }; }))
      .withDescriptions(a.d.map(function (t) { return { text: t }; }))
      .withPath1(a.p1).withPath2(a.p2).withFinalUrl(a.url).build();
    if (op.isSuccessful()) { okAds++; old.forEach(function (o) { o.pause(); paused++; }); } else errs.push('AD ' + a.c + ' > ' + a.ag + ': ' + op.getErrors().join(' | '));
  }));
  Logger.log('RSAs created: ' + okAds + ', already there (skipped): ' + skipAds + ', old 5 Kg ads paused: ' + paused);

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
      var have = {}, ki = lists[name].negativeKeywords().get();
      while (ki.hasNext()) have[ki.next().getText().replace(/["\[\]]/g, '').toLowerCase()] = 1;
      var add = d.lists[name].filter(function (k) { return !have[k.toLowerCase()]; });
      if (add.length) lists[name].addNegativeKeywords(add.map(function (k) { return '"' + k + '"'; }));
      Logger.log('Negative list exists: ' + name + ' - new keywords added: ' + add.length);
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
