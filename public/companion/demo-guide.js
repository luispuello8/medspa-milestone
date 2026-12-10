/* Demo guide (Build 209). Only in the sales page demo (window.MMDemo, set by demo-mode.js); the app is unchanged
   without it. Lu, December 10: "once they are done it goes to money, our real money ... they're able to see fake
   numbers for ... rent ... and then the slider to break even on what they used in the demo", and "once it is done you
   can hit with this": the "You've started imagining your business" card.

   - Example bills. The made-up practice gets the same solo suite bills as /start's sample practice
     (public/start-scenarios.js): rent, insurance, license renewals and a website, entered through the engine
     (G.setCost, as her own estimates) so Money and Profits count them like any number she types. Utilities are
     marked "not for me" (a suite includes them). Once per demo (kept in the demo's own UI note).
   - Ember's words on Money speak about these example bills and her break-even (ember-tour.js asks ui.demo).
   - The closing card. When her Money candle lights (she taps Mark numbers reviewed), a card sums up what she built:
     her service, product, treatment and price, what each visit leaves and the visits a week that cover the bills, all
     read from the engine (G.profits), then what the full app adds, counted from the app's own catalog. It tells the
     sales page too (ev 'done'). */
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
  // For Ember's words on Money (ember-tour.js).
  ui.demo = {
    breakEven: function () { var n = numbers(); return n.pf.breakEvenPerWeek; },
    bills: function () { var n = numbers(); return n.pf.fixedMonthly; }
  };

  function summary() {
    var n = numbers(), t = n.t, picks = {};
    if (!t) return null;
    try { picks = JSON.parse(sessionStorage.getItem('mm-demo-picks')) || {}; } catch (e) { /* fine */ }
    return {
      treatment: t.name, price: t.price, minutes: t.minutes, leaves: t.leaves, est: t.suppliesStatus === 'estimate',
      perWeek: n.pf.breakEvenPerWeek, bills: n.pf.fixedMonthly, product: picks.product || '', brand: picks.brand || ''
    };
  }
  function card(s) {
    var d = D(), e = d.esc, k = window.MMGuideKnowledge || {};
    var row = function (label, value) { return value ? '<div><dt>' + e(label) + '</dt><dd>' + e(value) + '</dd></div>' : ''; };
    var treatment = [s.treatment, s.price != null ? usd(s.price) : '', s.minutes ? s.minutes + ' min' : ''].filter(Boolean).join(' · ');
    var unlock = [
      'All ' + arr(k.services).length + ' services and ' + arr(k.brands).length + ' product and device lines',
      'Your own bills, quotes and receipts',
      'Your road to opening: ' + arr(k.areas).length + ' areas, ' + arr(k.steps).length + ' steps',
      'Your Opening Plan PDF'
    ];
    return '<div class="dm-done">' +
      '<img class="dm-ember" src="/images/ember/thoughtful.webp" width="56" height="56" alt="">' +
      '<p class="dm-kick">Your example practice</p>' +
      '<h2 id="dm-done-title">You’ve started imagining your business.</h2>' +
      '<p class="dm-sub">Now let’s bring it to life.</p>' +
      '<dl class="dm-built">' +
        row('Service', 'Facials') +
        row('Product', [s.brand, s.product].filter(Boolean).join(' · ')) +
        row('Treatment', treatment) +
        row('Each visit leaves', s.leaves != null ? usd(s.leaves) + (s.est ? ' est.' : '') : '') +
        row('Your bills are covered at', s.perWeek != null ? s.perWeek + (s.perWeek === 1 ? ' visit' : ' visits') + ' a week' : '') +
      '</dl>' +
      (s.bills != null ? '<p class="dm-note">With example bills of ' + e(usd(Math.round(s.bills))) + ' a month. In the full app, you use your own.</p>' : '') +
      '<p class="dm-kick dm-kick-2"><span class="dm-lock" aria-hidden="true"></span>In the full app</p>' +
      '<ul class="dm-unlock">' + unlock.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="dm-buy" data-dm="buy">Continue building my medspa · $89</button>' +
      '<button type="button" class="dm-back" data-dm="close">Keep exploring</button>' +
    '</div>';
  }
  var shown = false;
  function finish() {
    if (shown || ui.host.recall('demoDone') || !lit('money')) return;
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
