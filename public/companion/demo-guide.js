/* Demo guide (Build 209, ends on her menu since Build 215). Only in the sales page demo (window.MMDemo, set by
   demo-mode.js); the app is unchanged without it. Lu, December 10: "once it is done you can hit with this": the
   "You've started imagining your business" card. And for Build 215: the demo is "not about money" but "how you can
   select a vision and make it come true with menu ... they see all the products but want to click into Circadia but
   can't because it is locked ... they are able to put in their prices ... something that leads them to the promised land".

   - Example bills. The made-up practice gets the same solo suite bills as /start's sample practice
     (public/start-scenarios.js): rent, insurance, license renewals and a website, entered through the engine
     (G.setCost, as her own estimates) so Money and Profits count them like any number she types, if she opens Money
     on her own. Utilities are marked "not for me" (a suite includes them). Once per demo (kept in the demo's own UI note).
   - The closing card. Once her Menu candle is lit and she has seen her client menu (Ember's last demo step, y3; or at
     once if she skipped the tour), a card sums up what she built: her service, product, and her treatment at her own
     price, read from the engine (G.profits), then what the full app adds, named and counted from the app's own catalog
     (the lines she saw locked first, Circadia leading when it is there). It tells the sales page too (ev 'done'). */
(function (ui) {
  'use strict';
  if (!window.MMDemo || !ui) return;
  var D = function () { return window.MMDemoUI; };
  var BILLS = [['cost:rent', 1200], ['cost:insurance', 720], ['cost:licenses-renewals', 120], ['cost:website', 16]];
  var arr = function (x) { return Array.isArray(x) ? x : []; };
  var usd = function (n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: Number(n) % 1 ? 2 : 0, minimumFractionDigits: Number(n) % 1 ? 2 : 0 }); };

  function seed() {
    if (ui.host.recall('demoBills')) return;
    ui.host.change(function (p) {
      var q = p, day = ui.host.today();
      BILLS.forEach(function (b) { q = ui.G.setCost(q, ui.K, b[0], { amount: b[1], kind: 'allowance' }, day) || q; });
      return ui.G.skipCost(q, ui.K, 'cost:utilities', true) || q;
    }, true);
    ui.host.keep('demoBills', '1');
  }

  function numbers() {
    var pf = ui.G.profits(ui.guide(), {}) || {}, t = arr(pf.treatments)[0] || null;
    return { pf: pf, t: t };
  }
  function lit(id) { var g = ui.guide(); return !!(g && g.homeJourney && arr(g.homeJourney.chapters).some(function (c) { return c.id === id && c.state === 'lit'; })); }

  function summary() {
    var n = numbers(), t = n.t, picks = {};
    if (!t) return null;
    try { picks = JSON.parse(sessionStorage.getItem('mm-demo-picks')) || {}; } catch (e) { /* fine */ }
    return { treatment: t.name, price: t.price, minutes: t.minutes, product: picks.product || '', brand: picks.brand || '' };
  }
  function card(s) {
    var d = D(), e = d.esc, k = window.MMGuideKnowledge || {};
    var row = function (label, value) { return value ? '<div><dt>' + e(label) + '</dt><dd>' + e(value) + '</dd></div>' : ''; };
    var treatment = [s.treatment, s.price != null ? usd(s.price) : ''].filter(Boolean).join(' · ');
    // The facial lines she saw locked, by name: Circadia first (Lu named it), then how many more.
    var seenName = {}, facial = arr(k.brands).filter(function (b) { return arr(b.services).indexOf('skin') >= 0 && b.name && !/face reality/i.test(b.name); })
      .map(function (b) { return b.name; }).filter(function (n) { if (seenName[n]) return false; seenName[n] = 1; return true; });
    facial.sort(function (a, b) { return (b === 'Circadia') - (a === 'Circadia'); });
    var more = facial.length - 1;
    var unlock = [
      facial.length ? facial[0] + (more > 0 ? ' and ' + more + ' more facial lines and machines' : '') : '',
      'All ' + arr(k.services).length + ' services, from peels to injectables',
      'Your money: what opening costs, and what each visit leaves you',
      'Your road to opening: ' + arr(k.areas).length + ' areas, ' + arr(k.steps).length + ' steps',
      'Your Opening Plan PDF'
    ].filter(Boolean);
    return '<div class="dm-done">' +
      '<img class="dm-ember" src="/images/ember/thoughtful.webp" width="56" height="56" alt="">' +
      '<p class="dm-kick">Your example practice</p>' +
      '<h2 id="dm-done-title">You’ve started imagining your business.</h2>' +
      '<p class="dm-sub">Now let’s bring it to life.</p>' +
      '<dl class="dm-built">' +
        row('Service', 'Facials') +
        row('Product', [s.brand, s.product].filter(Boolean).join(' · ')) +
        row('On your menu', treatment) +
      '</dl>' +
      '<p class="dm-note">Your price, on your own client menu. In the full app, you build the whole menu this way.</p>' +
      '<p class="dm-kick dm-kick-2"><span class="dm-lock" aria-hidden="true"></span>In the full app</p>' +
      '<ul class="dm-unlock">' + unlock.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="dm-buy" data-dm="buy">Continue building my medspa · $89</button>' +
      '<button type="button" class="dm-back" data-dm="close">Keep exploring</button>' +
    '</div>';
  }
  var shown = false;
  function finish() {
    if (shown || ui.host.recall('demoDone') || !lit('menu')) return;
    // With the tour on, after its last demo step: she has seen her client menu (and closed it, below).
    if (ui.tour && ui.tour.on() && ui.tour.seen && !ui.tour.seen('y3')) return;
    // After the candle's own moment: wait while a ceremony or a layer is on screen.
    var busy = document.querySelector('[data-mmc-ceremony], .c-layer.is-open, .hs-stairs .is-finishing') || document.documentElement.classList.contains('has-layer');
    if (busy || !D()) { setTimeout(finish, 500); return; }
    var s = summary(); if (!s) return;
    shown = true; ui.host.keep('demoDone', '1');
    D().open(card(s), 'dm-done-title');
    D().tell({ ev: 'done', s: s });
  }
  document.addEventListener('click', function () { if (!shown) setTimeout(finish, 700); });

  var start = function () { if (ui.host && ui.guide && ui.G && ui.K) { seed(); finish(); } else setTimeout(start, 300); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window.MMConnected);
