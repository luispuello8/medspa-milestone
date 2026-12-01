/* On a phone, when an answer opens a follow-up question below the screen, bring that question into view.
   Presentation only: it reads the page and scrolls. It saves nothing and changes no answer. See launch-fit.css. */
(function (w, d) {
  'use strict';
  var app = d && d.getElementById('app');
  if (!app || !w.MutationObserver || !w.matchMedia) return;
  var screen = '', known = [], timer = 0;
  function titles(frame) { return Array.prototype.map.call(frame.querySelectorAll('.assessment-group'), function (g) { var h = g.querySelector('h2'); return h ? h.textContent : ''; }); }
  function check() {
    timer = 0;
    var frame = app.querySelector('.lean-assessment');
    if (!frame) { screen = ''; known = []; return; }
    var h1 = frame.querySelector('h1'), key = h1 ? h1.textContent : '', now = titles(frame);
    if (key === screen && w.matchMedia('(max-width: 640px)').matches) {
      /* Only a screen that gained a question. The first question takes its heading only once it has company,
         so headings alone mislead: of the unfamiliar ones, the new questions are the last to appear. */
      var groups = frame.querySelectorAll('.assessment-group'), added = null, grew = now.length - known.length, fresh = [];
      for (var i = 0; i < now.length; i++) if (known.indexOf(now[i]) < 0) fresh.push(groups[i]);
      if (grew > 0 && fresh.length) added = fresh[Math.max(0, fresh.length - grew)];
      if (added) {
        var box = added.getBoundingClientRect(), bar = frame.querySelector('.actions');
        var limit = (bar ? bar.getBoundingClientRect().top : w.innerHeight) - 6;
        if (box.bottom > limit) {
          var calm = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
          w.scrollBy({ top: Math.max(0, Math.min(box.top - 12, box.bottom - limit)), behavior: calm ? 'auto' : 'smooth' });
        }
      }
    }
    screen = key; known = now;
  }
  new MutationObserver(function () { if (!timer) timer = w.setTimeout(check, 80); }).observe(app, { childList: true, subtree: true });
  check();
})(window, document);
