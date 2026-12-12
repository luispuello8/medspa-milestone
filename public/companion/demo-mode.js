/* Demo mode (Builds 208-209). Lu, December 10: "use the app ... use locks to represent locked or shaded ... this is
   where we show off our work", and "greyscale with a little lock is perfect ... what else they have, peek the
   curiosity here and then when they get to the aha they're like wow I need this". The sales page (/start) opens the
   real app on the made-up example (Emma) with ?demo=1.

   WHAT IT DOES, ONLY WITH ?demo=1 (the app is unchanged without it)
   - Sets window.MMDemo, so companion.js keeps the demo in its own keys on this device ('mm-companion-demo-v1' and
     'mm-companion-demo-ui-v1'). A visitor who tries the demo and then buys still starts her own plan, and Ember's tour,
     from the beginning. Her real plan is never read or written: the demo always runs on the example.
   - ?fresh=1 clears those two demo keys first, so each visit starts from the beginning.
   - Ember's tour runs in the demo and walks one path (ember-tour.js reads window.MMDemo): Facials, Hands-on,
     Face Reality, Ultra Gentle Gel Cleanser, the Acne-focused facial with her own price, then her menu and her client
     menu (Build 215; it ended on Money before).
   - Everything off that path stays on screen in greyscale with a small lock (PATH below). A tap says what it holds
     in the full app, with numbers read from the app's own catalog, and offers "Get the app · $89".
   - A thin bar on top: "Example practice" and "Get the app · $89" (not with ?bar=0, where the page draws its own).
   - The Opening Binder PDF (its export and its share, Build 242), the Decision Log PDF and My Practice are locked
     the same way. The Binder itself stays open to read.
   - Inside the sales page (an iframe), it tells the page what she does (ready, tab, locked, buy, done), so the page
     can track it and open checkout. Opened on its own, the buy button goes to /start.
   demo-guide.js (after the app) adds the example bills and the closing card (after her client menu). This file must load before companion.js. */
(function () {
  'use strict';
  if (!/[?&]demo=1(?:&|$)/.test(location.search)) return;
  window.MMDemo = true;
  var KEYS = ['mm-companion-demo-v1', 'mm-companion-demo-ui-v1'];
  if (/[?&]fresh=1(?:&|$)/.test(location.search)) {
    try { KEYS.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* private mode: starts fresh anyway */ }
    try { sessionStorage.removeItem('mm-demo-picks'); } catch (e) { /* fine */ }
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])fresh=1(&|$)/, function (m, a, b) { return b ? a : ''; })); } catch (e) { /* fine */ }
  }
  var framed = window.parent !== window;
  function tell(msg) { if (framed) try { window.parent.postMessage(Object.assign({ mm: 'demo' }, msg), location.origin); } catch (e) { /* fine */ } }
  function buy(from) {
    tell({ ev: 'buy', from: from });
    if (!framed) location.href = '/start?src=app-demo#pay';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- the one path, and what is locked ----------
  // Lu: Facials open; the other services, the machines, the other brands and products, Dermaplaning and the hydro
  // facial stay in view, grey, with a lock.
  var PATH = { service: 'skin', path: 'hands-on', brand: 'brand:face-reality', item: 'prod:face-reality-ultra-gentle-cleanser', visits: ['trt:signature'] };
  var K = function () { return window.MMGuideKnowledge || {}; };
  var arr = function (x) { return Array.isArray(x) ? x : []; };
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function serviceName(id) { var s = arr(K().services).filter(function (x) { return x.id === id; })[0]; return s ? s.name : 'This service'; }
  // Real line names read better than a count (the catalog is deepest in facials): up to four, then how many more.
  function names(list) {
    var seen = {}, out = list.map(function (x) { return x.name; }).filter(function (n) { if (!n || seen[n]) return false; seen[n] = 1; return true; });
    if (!out.length) return '';
    var shown = out.slice(0, 4), more = out.length - shown.length;
    return (shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : shown[0]) + (more > 0 ? ' and ' + more + ' more' : '');
  }
  function serviceText(id) {
    var k = K(), lines = names(arr(k.brands).filter(function (x) { return arr(x.services).indexOf(id) >= 0; })),
      s = arr(k.safety).filter(function (x) { return arr(x.services).indexOf(id) >= 0; }).length;
    var parts = [];
    if (lines) parts.push(lines);
    if (s) parts.push(plural(s, 'safety step', 'safety steps'));
    return 'In the full app: ' + (parts.length ? parts.join(', ') : 'everything it needs') + ', and what each visit leaves you. In this example, start with Facials.';
  }
  function lines(el) { return String(el.innerText || '').split('\n').map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 2; }); }
  // A locked control: what it is, where its card is, and what to say. Empty when it is on her path.
  function lockOf(el) {
    if (!el || !el.closest) return null;
    var b, id;
    if ((b = el.closest('[data-cx="binderPdf"],[data-cx="binderShare"]'))) return { key: 'binder', btn: b, card: b, title: 'Your Opening Binder PDF', text: 'In the full app, your Opening Binder writes itself from every choice you make: services, menu, money, road and safety. Print it or share it.' };
    if ((b = el.closest('[data-cx="decisionLog"]'))) return { key: 'decisionLog', btn: b, card: b, title: 'Your Decision Log PDF', text: 'In the full app, every decision and every answer you get from a landlord or supplier is kept with its date, ready to print.' };
    if ((b = el.closest('[data-cx="tab"][data-id="practice"]'))) return { key: 'practice', btn: b, card: b, title: 'My Practice', text: 'In the full app, your practice page keeps your opening guide, brand kit, documents and an online copy of your plan.' };
    if ((b = el.closest('[data-v-action="service"],[data-v-action="status-add"]')) && (id = b.getAttribute('data-v-id')) && id !== PATH.service)
      return { key: 'service:' + id, btn: b, card: b.closest('.mmv-status-card') || b, title: serviceName(id), text: serviceText(id) };
    if ((b = el.closest('[data-v-action="kits"]'))) return { key: 'kits', btn: b, card: b, title: 'Sample menus', text: 'In the full app, start from a sample menu and make it yours. In this example, build one facial first.' };
    if ((b = el.closest('[data-v-action="facial-path"]')) && (id = b.getAttribute('data-v-id')) && id !== PATH.path) {
      var dev = names(arr(K().brands).filter(function (x) { return x.kind === 'device' && arr(x.services).indexOf('skin') >= 0; }));
      return { key: 'path:' + id, btn: b, card: b, title: id === 'hybrid' ? 'Skincare and machines together' : 'Facial machines', text: 'In the full app: ' + (dev ? dev + ', ' : '') + 'what each one costs to open, and what each visit leaves you. In this example, try Hands-on.' };
    }
    if ((b = el.closest('[data-v-action="facial-shelf"][data-v-id="equipment"]'))) return { key: 'equipment', btn: b, card: b, title: 'Equipment', text: 'In the full app: the machines and tools for every facial, with what each one costs to open. In this example, stay on Skincare.' };
    if ((b = el.closest('[data-v-action="facial-brand"]')) && (id = b.getAttribute('data-v-id')) && id !== PATH.brand) {
      var l = lines(b); return { key: 'brand:' + id.replace(/^brand:/, ''), btn: b, card: b, title: l[0] || 'This brand', text: 'In the full app' + (l[1] ? ': ' + l[1] + '.' : '.') + ' Add any of them to your services. In this example, open Face Reality.' };
    }
    if ((b = el.closest('[data-v-action="facial-item"],[data-v-action="offer-detail"]')) && (id = b.getAttribute('data-v-id')) && /^prod:/.test(id) && id !== PATH.item) {
      var card = b.parentElement && b.parentElement.querySelector('.fd-plus') && b.parentElement.querySelector('.fd-inspect') ? b.parentElement : (b.closest('li,article') || b);
      var named = card.querySelector('[data-name]');
      return { key: 'product', btn: b, card: card, title: (named && named.getAttribute('data-name')) || 'This product', text: 'In the full app, add any product to your services. It goes into your prices and costs for you. In this example, add Ultra Gentle Gel Cleanser.' };
    }
    if ((b = el.closest('.md-names [data-visit]')) && PATH.visits.indexOf(b.getAttribute('data-visit')) < 0)
      return { key: 'treatment:' + b.getAttribute('data-visit').replace(/^trt:/, ''), btn: b, card: b, title: b.getAttribute('data-name') || 'This treatment', text: 'In the full app, with the tools it needs and what each visit leaves you. In this example, price the Signature facial.' };
    if ((b = el.closest('.md-add [data-more], .md-add [data-custom]'))) return { key: 'treatments', btn: b, card: b, title: b.hasAttribute('data-custom') ? 'Your own treatment' : 'Every treatment', text: 'In the full app, price any treatment, or name your own. In this example, price the Signature facial.' };
    return null;
  }
  var LOCKABLE = '[data-v-action="service"],[data-v-action="status-add"],[data-v-action="kits"],[data-v-action="facial-path"],[data-v-action="facial-shelf"],[data-v-action="facial-brand"],[data-v-action="facial-item"],[data-v-action="offer-detail"],.md-names [data-visit],.md-add [data-more],.md-add [data-custom]';
  // Grey and a lock on every card off her path, each time the app draws.
  function mark() {
    var els = document.querySelectorAll(LOCKABLE);
    for (var i = 0; i < els.length; i++) {
      var lk = lockOf(els[i]); if (!lk) continue;
      var c = lk.card;
      if (!c.classList.contains('dm-locked')) c.classList.add('dm-locked');
      if (!c.querySelector(':scope > .dm-badge')) { var s = document.createElement('span'); s.className = 'dm-badge'; s.setAttribute('aria-hidden', 'true'); c.appendChild(s); }
      if (!els[i].hasAttribute('data-dm-lock')) {
        els[i].setAttribute('data-dm-lock', '');
        var al = els[i].getAttribute('aria-label'); if (al && !/full app/.test(al)) els[i].setAttribute('aria-label', al + ', in the full app');
      }
    }
  }
  /* Build 220. Lu, December 11: "it should just be signature facial ... and everything auto populated". The Add a
     service sheet opens with the Signature facial chosen, her product in it, and the suggested price and time, so one
     tap puts it on her menu. Only until her menu is lit: after that the sheet is hers to use. */
  function menuLit() {
    try { return window.MMConnected.guide().homeJourney.chapters.some(function (c) { return c.id === 'menu' && c.state === 'lit'; }); } catch (e) { return false; }
  }
  function prefill() {
    var form = document.querySelector('.md-form.md-add');
    if (!form || form.hasAttribute('data-dm-filled')) return;
    var visit = form.querySelector('.md-names [data-visit="' + PATH.visits[0] + '"]');
    if (!visit || menuLit()) return;
    form.setAttribute('data-dm-filled', '');
    if (visit.getAttribute('aria-pressed') !== 'true') visit.click();
    setTimeout(function () {   // once the sheet has drawn the treatment's own part
      if (!form.isConnected) return;
      var use = form.querySelector('.mq-tile[data-use="' + PATH.item + '"]');
      if (use && use.getAttribute('aria-pressed') !== 'true') use.click();
      var hint = (form.querySelector('[data-evidence] summary') || {}).textContent || '';
      var price = (hint.match(/\$(\d+)/) || [])[1], mins = (hint.match(/(\d+)-minute/) || [])[1];
      var prices = form.querySelectorAll('[data-prices] [data-price]'), times = form.querySelectorAll('[data-times] [data-min]');
      var pc = form.querySelector('[data-prices] [data-price="' + price + '"]') || prices[Math.floor(prices.length / 2)];
      var tc = form.querySelector('[data-times] [data-min="' + mins + '"]') || times[1] || times[0];
      if (pc && form.elements.amount && !form.elements.amount.value) pc.click();
      if (tc && form.elements.minutes && !form.elements.minutes.value) tc.click();
      var tip = form.querySelector('.mm-control-hint span');
      if (tip) tip.textContent = 'I filled this in for you. Change the price if you like, then add it to My Menu.';
    }, 0);
  }
  var queued = false;
  function soon() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; mark(); prefill(); }); }

  // ---------- the sheet ----------
  var sheet = null, last = null;
  function close() { if (!sheet) return; sheet.remove(); sheet = null; if (last && last.focus) last.focus(); }
  function open(html, label) {
    close(); last = document.activeElement;
    sheet = document.createElement('div');
    sheet.className = 'dm-sheet';
    sheet.innerHTML = '<div class="dm-panel" role="dialog" aria-modal="true" aria-labelledby="' + label + '">' + html + '</div>';
    document.body.appendChild(sheet);
    var first = sheet.querySelector('.dm-buy'); if (first) first.focus();
    return sheet;
  }
  function explain(lk) {
    open('<p class="dm-kick"><span class="dm-lock" aria-hidden="true"></span>In the full app</p>' +
      '<h2 id="dm-title">' + esc(lk.title) + '</h2><p>' + esc(lk.text) + '</p>' +
      '<button type="button" class="dm-buy" data-dm="buy">Get the app · $89</button>' +
      '<button type="button" class="dm-back" data-dm="close">Keep exploring</button>', 'dm-title');
    tell({ ev: 'locked', what: lk.key });
  }
  // What she picked on the path, for the closing card (demo-guide.js).
  function remember(el) {
    var b = el.closest && el.closest('[data-v-action="facial-item"]');
    if (!b || b.getAttribute('data-v-id') !== PATH.item) return;
    try { sessionStorage.setItem('mm-demo-picks', JSON.stringify({ product: b.getAttribute('data-name') || '', brand: 'Face Reality' })); } catch (e) { /* fine */ }
  }
  // Capture, before the app and before Ember's tour: a lock always answers, even while Ember points elsewhere.
  document.addEventListener('click', function (e) {
    var lk = lockOf(e.target);
    if (lk) { e.preventDefault(); e.stopImmediatePropagation(); explain(lk); return; }
    var dm = e.target.closest && e.target.closest('[data-dm]');
    if (dm) {
      e.preventDefault(); e.stopImmediatePropagation();
      var what = dm.getAttribute('data-dm'), from = sheet && sheet.contains(dm) ? (sheet.querySelector('.dm-done') ? 'done' : 'lock') : 'bar';
      if (what === 'buy') { close(); buy(from); } else if (what === 'close') close();
      return;
    }
    if (sheet && e.target === sheet) { e.stopImmediatePropagation(); close(); return; }
    var brand = e.target.closest && e.target.closest('.c-brand');
    if (brand && framed) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    remember(e.target);
    var tabBtn = e.target.closest && e.target.closest('.c-nav [data-v]');
    if (tabBtn) tell({ ev: 'tab', v: tabBtn.getAttribute('data-v') });
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet) close(); });
  // For demo-guide.js: the same sheet and the same line to the page.
  window.MMDemoUI = { open: open, close: close, tell: tell, esc: esc, isOpen: function () { return !!sheet; } };

  // ?bar=0: the page draws its own bar (phones: Back, Example practice, Get the app), so the app shows none.
  var ownBar = !/[?&]bar=0(?:&|$)/.test(location.search);
  function bar() {
    document.documentElement.classList.add('is-demo');
    new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
    mark();
    if (!ownBar || document.querySelector('.dm-bar')) { tell({ ev: 'ready' }); return; }
    var b = document.createElement('div');
    b.className = 'dm-bar';
    b.innerHTML = '<span><b>Example practice.</b><i> Try anything.</i></span><button type="button" data-dm="buy">Get the app · $89</button>';
    document.body.insertBefore(b, document.body.firstChild);
    tell({ ev: 'ready' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
})();
