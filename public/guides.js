/* The Decision Library page script (Build 207): the app demos, printing the checklist, the contents list and
   the guide events. Everything works without it except the demos. It reports only names: which guide, which
   demo, which button. Never a number she typed. Events (docs/marketing/analytics.md): guide_view, demo_start,
   demo_interaction, demo_complete, related_guide_click, guide_cta_click. */
(function (root) {
  'use strict';
  var Demos = {
    // Cash out the door for one suite after `months` months: deposit, setup and that many months of rent.
    cash: function (s, months) { return s.deposit + s.equipment + s.rent * months; },
    usd: function (n) { return '$' + Math.round(n).toLocaleString('en-US'); },
    verdict: function (a, b, months) {
      var span = months + (months === 1 ? ' month' : ' months');
      if (a === b) return 'Both suites take the same cash over ' + span + '.';
      return 'Suite ' + (a < b ? 'A' : 'B') + ' takes ' + Demos.usd(Math.abs(a - b)) + ' less cash over ' + span + '.';
    }
  };
  root.MMGuideDemos = Demos;
  if (typeof document === 'undefined') return;

  var article = document.querySelector('[data-guide]');
  var guide = article ? article.getAttribute('data-guide') : '';
  function track(name, data) {
    var d = { guide: guide };
    if (data) for (var k in data) d[k] = data[k];
    if (root.mmTrack) root.mmTrack(name, d);
  }
  if (guide) {
    if (root.mmTrack) track('guide_view');
    else root.addEventListener('load', function () { track('guide_view'); });
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var cta = t.closest && t.closest('[data-guide-cta]');
    if (cta) track('guide_cta_click', { place: cta.getAttribute('data-guide-cta') });
    var rel = t.closest && t.closest('[data-rel-guide]');
    if (rel && guide) track('related_guide_click', { to: rel.getAttribute('data-rel-guide') });
    var inner = t.closest && t.closest('[data-guide-link]');
    if (inner && guide) track('related_guide_click', { to: inner.getAttribute('data-guide-link'), place: 'text' });
    if (t.closest && t.closest('[data-print]')) {
      document.body.classList.add('print-checklist');
      track('demo_interaction', { demo: 'checklist', action: 'print' });
      root.print();
      setTimeout(function () { document.body.classList.remove('print-checklist'); }, 500);
    }
  });

  // A demo counts as started on the first tap or keystroke inside it.
  var started = {};
  function begin(id) { if (!started[id]) { started[id] = 1; track('demo_start', { demo: id }); } }

  // suite-tour: the app's tour questions, one open at a time.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="suite-tour"]'), function (box) {
    box.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-tour-answer]');
      if (!btn) return;
      begin('suite-tour');
      var q = btn.closest('.sim-q');
      q.classList.remove('open'); q.classList.add('done');
      q.querySelector('.sim-qa').textContent = btn.textContent + ' · Asked ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      var qs = box.querySelectorAll('.sim-q'), done = 0, next = null;
      Array.prototype.forEach.call(qs, function (x) { if (x.classList.contains('done')) done++; else if (!next) next = x; });
      if (next) { next.classList.add('open'); var first = next.querySelector('button'); if (first && ev.detail === 0) first.focus(); }
      box.querySelector('[data-tour-count]').textContent = done + ' of ' + qs.length + ' answered';
      track('demo_interaction', { demo: 'suite-tour', step: done });
      if (!next) {
        box.querySelector('[data-tour-msg]').textContent = 'Every answer is saved with its date. Your money plan changes only when you choose this suite.';
        track('demo_complete', { demo: 'suite-tour' });
      }
    });
  });

  // suite-compare: two suites, her numbers.
  Array.prototype.forEach.call(document.querySelectorAll('[data-demo="suite-compare"]'), function (box) {
    var months = Number((box.querySelector('[data-months][aria-pressed="true"]') || {}).getAttribute ? box.querySelector('[data-months][aria-pressed="true"]').getAttribute('data-months') : 6);
    var touched = 0;
    function num(el) { var n = Number(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(n) ? Math.min(n, 10000000) : 0; }
    function read(k) {
      var s = { rent: 0, deposit: 0, equipment: 0 };
      Array.prototype.forEach.call(box.querySelectorAll('input[data-suite="' + k + '"]'), function (el) { s[el.getAttribute('data-key')] = num(el); });
      return s;
    }
    function draw() {
      var A = read('A'), B = read('B'), a = Demos.cash(A, months), b = Demos.cash(B, months);
      box.querySelector('[data-movein="A"]').textContent = Demos.usd(Demos.cash(A, 1));
      box.querySelector('[data-movein="B"]').textContent = Demos.usd(Demos.cash(B, 1));
      box.querySelector('[data-out="A"]').textContent = Demos.usd(a);
      box.querySelector('[data-out="B"]').textContent = Demos.usd(b);
      box.querySelector('[data-verdict]').textContent = Demos.verdict(a, b, months);
    }
    box.addEventListener('input', function (ev) {
      if (!ev.target.matches('input')) return;
      begin('suite-compare'); draw();
    });
    box.addEventListener('change', function (ev) {
      if (!ev.target.matches('input')) return;
      var n = num(ev.target); ev.target.value = n.toLocaleString('en-US');
      touched++;
      track('demo_interaction', { demo: 'suite-compare', action: 'number' });
      if (touched === 3) track('demo_complete', { demo: 'suite-compare' });
    });
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-months]');
      if (!b) return;
      begin('suite-compare');
      months = Number(b.getAttribute('data-months'));
      Array.prototype.forEach.call(box.querySelectorAll('[data-months]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      track('demo_interaction', { demo: 'suite-compare', action: 'months', months: months });
      draw();
    });
  });

  // Contents: closed on a phone, and the current section is marked as she reads.
  var toc = document.querySelector('.g-toc details');
  if (toc && root.matchMedia && root.matchMedia('(max-width:1099px)').matches) toc.open = false;
  if (toc) toc.addEventListener('click', function (ev) { if (ev.target.closest('a') && root.matchMedia('(max-width:1099px)').matches) toc.open = false; });
  var links = document.querySelectorAll('.g-toc a');
  if (links.length && 'IntersectionObserver' in root) {
    var byId = {};
    Array.prototype.forEach.call(links, function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Array.prototype.forEach.call(links, function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
        var a = byId[e.target.id]; if (a) { a.classList.add('on'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    Object.keys(byId).forEach(function (id) { var h = document.getElementById(id); if (h) io.observe(h); });
  }
})(typeof window !== 'undefined' ? window : globalThis);
