/* Demo guide (Build 209, ends on her menu since Build 215). Only in the sales page demo (window.MMDemo, set by
   demo-mode.js); the app is unchanged without it. Lu, December 10: "once it is done you can hit with this": the
   "You've started imagining your business" card. And for Build 215: the demo is "not about money" but "how you can
   select a vision and make it come true with menu ... they see all the products but want to click into Circadia but
   can't because it is locked ... they are able to put in their prices ... something that leads them to the promised land".

   - Example bills. The made-up practice gets the same solo suite bills as /start's sample practice
     (public/start-scenarios.js): rent, insurance, license renewals and a website, entered through the engine
     (G.setCost, as her own estimates) so Money and Profits count them like any number she types, if she opens Money
     on her own. Utilities are marked "not for me" (a suite includes them). Once per demo (kept in the demo's own UI note).
   - The closing card. Once her Menu candle is lit and she has seen what she keeps on Money (Ember's last demo step, y5; or at
     once if she skipped the tour), a small card in the shape of Ember's prompt opens over frosted glass (Build 220): what
     she keeps stays sharp, the rest of her screen shows through, and one line says what the full app opens, counted from
     the app's own catalog (Circadia leading when it is there). What she built (her treatment, price and product, read
     from the engine, G.profits) goes to the sales page with ev 'done'. */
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
    // What she keeps, as Money shows it at this moment (Build 220: the demo ends on Money).
    var res = document.querySelector('#stage #pf-month-result'), keep = res ? (res.textContent.match(/-?\$[\d,]+(?:\.\d+)?/) || [])[0] : '';
    return { treatment: t.name, price: t.price, minutes: t.minutes, product: picks.product || '', brand: picks.brand || '', keep: keep || '', result: res };
  }
  /* The closing card (Build 220). Lu, December 11: "make this nice and small, like the prompt, so you can create this
     opaque background of blur ... sometimes people get the urge to buy out of curiosity". So it is Ember's own card:
     her face, four finished dots, Keep exploring where Skip tour sits, two lines, one lock line counted from the
     app's own catalog, one button. Everything she built stays on the screen behind it, behind frosted glass. */
  function card() {
    var d = D(), e = d.esc, k = window.MMGuideKnowledge || {};
    // The facial brands she saw locked: Circadia first (Lu named it), then how many more.
    var seenName = {}, facial = arr(k.brands).filter(function (b) { return arr(b.services).indexOf('skin') >= 0 && b.name && !/face reality/i.test(b.name); })
      .map(function (b) { return b.name; }).filter(function (n) { if (seenName[n]) return false; seenName[n] = 1; return true; });
    facial.sort(function (a, b) { return (b === 'Circadia') - (a === 'Circadia'); });
    var more = facial.length - 1, services = arr(k.services).length;
    var opens = [facial.length ? facial[0] + (more > 0 ? ' and ' + more + ' more brands' : '') : '', services ? 'every service' : ''].filter(Boolean).join(', ');
    return '<div class="dm-done dm-mini">' +
      '<header><img class="dm-ember" src="/images/ember/thoughtful.webp" width="44" height="44" alt="">' +
        '<span class="dm-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<button type="button" class="dm-skip" data-dm="close">Keep exploring</button></header>' +
      '<h2 id="dm-done-title">You’ve started imagining your business.</h2>' +
      '<p class="dm-sub">Now let’s bring it to life.</p>' +
      '<p class="dm-tease"><span class="dm-lock" aria-hidden="true"></span><span>This was an example. The full app opens ' + e(opens ? opens + ', and your own numbers.' : 'your own services and your own numbers.') + '</span></p>' +
      '<button type="button" class="dm-buy" data-dm="buy">Continue building my medspa · $89</button>' +
    '</div>';
  }
  /* The frosted glass. Four panes around what she keeps (Money's own result), so that one number stays sharp with
     Ember's gold ring on it, and the rest of her screen shows through as shapes. Four plain panes, not one pane with a
     hole cut in it: a plain blurred rectangle is the one case every phone browser draws the same. The panes follow the
     number when the page moves under them; when it is off screen or under the card, one pane covers everything.
     A tap on the glass or on the number does not close the card (Keep exploring does): the card answers with a small shake. */
  function glass(sheet) {
    var panel = sheet.querySelector('.dm-panel'), spot = document.createElement('i'), panes = [0, 1, 2, 3].map(function () { return document.createElement('i'); }), queued = 0;
    spot.className = 'dm-spot';
    panes.forEach(function (p) { p.className = 'dm-glass'; sheet.insertBefore(p, panel); });
    sheet.insertBefore(spot, panel);
    sheet.classList.add('is-glass');
    var box = function (el, x, y, w, h) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; };
    function place() {
      queued = 0;
      if (!sheet.isConnected) { removeEventListener('scroll', soon, true); removeEventListener('resize', soon); return; }
      var W = innerWidth, H = innerHeight, res = document.querySelector('#stage #pf-month-result'), r = res && res.getBoundingClientRect(), top = panel.getBoundingClientRect().top;
      var x1 = r ? Math.max(0, Math.round(r.left) - 6) : 0, y1 = r ? Math.round(r.top) - 6 : 0, x2 = r ? Math.min(W, Math.round(r.right) + 6) : 0, y2 = r ? Math.round(r.bottom) + 6 : 0;
      if (!r || !r.width || y1 < 0 || y2 > top - 10) {   // nothing to keep sharp
        box(panes[0], 0, 0, W, H); box(panes[1], 0, 0, 0, 0); box(panes[2], 0, 0, 0, 0); box(panes[3], 0, 0, 0, 0); spot.hidden = true; return;
      }
      box(panes[0], 0, 0, W, y1); box(panes[1], 0, y2, W, H - y2); box(panes[2], 0, y1, x1, y2 - y1); box(panes[3], x2, y1, W - x2, y2 - y1);
      spot.hidden = false; box(spot, x1, y1, x2 - x1, y2 - y1);
    }
    function soon() { if (!queued) queued = requestAnimationFrame(place); }
    addEventListener('scroll', soon, true); addEventListener('resize', soon);
    sheet.addEventListener('click', function (ev) { if (ev.target === spot || ev.target.classList.contains('dm-glass')) { panel.classList.remove('is-nudge'); void panel.offsetWidth; panel.classList.add('is-nudge'); } });
    place();
  }
  var shown = false;
  function finish() {
    if (shown || ui.host.recall('demoDone') || !lit('menu')) return;
    // With the tour on, after its last demo step (Build 220): she has seen what she keeps, on Money.
    if (ui.tour && ui.tour.on() && ui.tour.seen && !ui.tour.seen('y5')) return;
    // After the candle's own moment: wait while a ceremony or a layer is on screen.
    var busy = document.querySelector('[data-mmc-ceremony], .c-layer.is-open, .hs-stairs .is-finishing') || document.documentElement.classList.contains('has-layer');
    if (busy || !D()) { setTimeout(finish, 500); return; }
    var s = summary(); if (!s) return;
    shown = true; ui.host.keep('demoDone', '1');
    // What she keeps moves up, clear of the card (Lu: "something transparent where they see the money").
    if (s.result) { var top = Math.max(0, window.scrollY + s.result.getBoundingClientRect().top - 96), calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; try { window.scrollTo({ top: top, behavior: calm ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, top); } }
    var sheet = D().open(card(), 'dm-done-title');
    if (sheet) glass(sheet);
    delete s.result;
    D().tell({ ev: 'done', s: s });
  }
  document.addEventListener('click', function () { if (!shown) setTimeout(finish, 450); });
  // Build 221: Ember's last card can move on by itself (its count ran out), with no tap to hear.
  document.addEventListener('mm-tour-note', function () { if (!shown) setTimeout(finish, 450); });

  var start = function () { if (ui.host && ui.guide && ui.G && ui.K) { seed(); finish(); } else setTimeout(start, 300); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(window.MMConnected);
