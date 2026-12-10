/* Demo mode (Build 208). Lu, December 10: "use the app ... use locks to represent locked or shaded ... this is where
   we show off our work". The sales page (/start) opens the real app on the made-up example (Emma) with ?demo=1.

   WHAT IT DOES, ONLY WITH ?demo=1 (the app is unchanged without it)
   - Sets window.MMDemo, so companion.js keeps the demo in its own keys on this device ('mm-companion-demo-v1' and
     'mm-companion-demo-ui-v1'). A visitor who tries the demo and then buys still starts her own plan, and Ember's tour,
     from the beginning. Her real plan is never read or written: the demo always runs on the example.
   - ?fresh=1 clears those two demo keys first, so each visit starts from the beginning.
   - Ember's tour runs in the demo (ember-tour.js reads window.MMDemo).
   - A thin bar on top: "Example practice" and "Get the app · $89".
   - The Opening Plan PDF, the Decision Log PDF and My Practice show a lock. A tap explains what she gets in the full app.
   - Inside the sales page (an iframe), it tells the page what she does (tabs, the buy button), so the page can track it
     and open checkout. Opened on its own, the buy button goes to /start.
   This file must load before companion.js. */
(function () {
  'use strict';
  if (!/[?&]demo=1(?:&|$)/.test(location.search)) return;
  window.MMDemo = true;
  var KEYS = ['mm-companion-demo-v1', 'mm-companion-demo-ui-v1'];
  if (/[?&]fresh=1(?:&|$)/.test(location.search)) {
    try { KEYS.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { /* private mode: starts fresh anyway */ }
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])fresh=1(&|$)/, function (m, a, b) { return b ? a : ''; })); } catch (e) { /* fine */ }
  }
  var framed = window.parent !== window;
  function tell(msg) { if (framed) try { window.parent.postMessage(Object.assign({ mm: 'demo' }, msg), location.origin); } catch (e) { /* fine */ } }
  function buy(from) {
    tell({ ev: 'buy', from: from });
    if (!framed) location.href = '/start?src=app-demo#pay';
  }
  var LOCKED = {
    blueprint: ['Your Opening Plan PDF', 'In the full app, your Opening Plan writes itself from every choice you make: services, menu, money, road and safety. Print it or share it.'],
    decisionLog: ['Your Decision Log PDF', 'In the full app, every decision and every answer you get from a landlord or supplier is kept with its date, ready to print.'],
    practice: ['My Practice', 'In the full app, your practice page keeps your opening guide, brand kit, documents and an online copy of your plan.']
  };
  function lockKey(el) {
    if (!el || !el.closest) return '';
    var b = el.closest('[data-cx="blueprint"],[data-cx="decisionLog"],[data-cx="tab"][data-id="practice"]');
    if (!b) return '';
    return b.getAttribute('data-cx') === 'tab' ? 'practice' : b.getAttribute('data-cx');
  }
  var sheet = null, last = null;
  function close() { if (!sheet) return; sheet.remove(); sheet = null; if (last && last.focus) last.focus(); }
  function explain(key) {
    var t = LOCKED[key]; if (!t) return;
    close(); last = document.activeElement;
    sheet = document.createElement('div');
    sheet.className = 'dm-sheet';
    sheet.innerHTML = '<div class="dm-panel" role="dialog" aria-modal="true" aria-labelledby="dm-title">' +
      '<p class="dm-kick"><span class="dm-lock" aria-hidden="true"></span>In the full app</p>' +
      '<h2 id="dm-title">' + t[0] + '</h2><p>' + t[1] + '</p>' +
      '<button type="button" class="dm-buy" data-dm="buy">Get the app · $89</button>' +
      '<button type="button" class="dm-back" data-dm="close">Keep exploring</button></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.dm-buy').focus();
    tell({ ev: 'locked', what: key });
  }
  document.addEventListener('click', function (e) {
    var k = lockKey(e.target);
    if (k) { e.preventDefault(); e.stopImmediatePropagation(); explain(k); return; }
    var dm = e.target.closest && e.target.closest('[data-dm]');
    if (dm) { e.preventDefault(); var from = sheet && sheet.contains(dm) ? 'lock' : 'bar'; close(); if (dm.getAttribute('data-dm') === 'buy') buy(from); return; }
    if (sheet && e.target === sheet) { close(); return; }
    var brand = e.target.closest && e.target.closest('.c-brand');
    if (brand && framed) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    var tabBtn = e.target.closest && e.target.closest('.c-nav [data-v]');
    if (tabBtn) tell({ ev: 'tab', v: tabBtn.getAttribute('data-v') });
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet) close(); });
  function bar() {
    if (document.querySelector('.dm-bar')) return;
    var b = document.createElement('div');
    b.className = 'dm-bar';
    b.innerHTML = '<span><b>Example practice.</b> Try anything.</span><button type="button" data-dm="buy">Get the app · $89</button>';
    document.body.insertBefore(b, document.body.firstChild);
    document.documentElement.classList.add('is-demo');
    tell({ ev: 'ready' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
})();
