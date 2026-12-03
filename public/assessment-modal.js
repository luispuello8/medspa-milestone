/* Open the assessment over the landing page instead of leaving it. Links keep href="/assessment" as a fallback. */
(function () {
  'use strict';
  if (!window.HTMLDialogElement) return;
  var dialog = null, frame = null, loading = null, lastFocus = null, openingPlan = false, contentHeight = 0;
  // Size the sheet to the question it shows, never taller than the screen allows.
  function fit() {
    if (!dialog || !contentHeight || dialog.classList.contains('mm-full-plan')) return;
    var body = dialog.querySelector('.mm-modal-body'), bar = dialog.querySelector('.mm-modal-bar');
    var room = window.innerHeight - (window.innerWidth <= 640 ? 10 : 48) - (bar ? bar.offsetHeight : 0);
    body.style.height = Math.max(240, Math.min(contentHeight, room)) + 'px';
  }
  window.addEventListener('resize', fit);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'mm-modal';
    dialog.setAttribute('aria-label', 'Build your free medspa plan');
    dialog.innerHTML = '<div class="mm-modal-bar"><span class="mm-modal-brand"><img src="/favicon.svg" alt="">Medspa Milestone</span>' +
      '<button type="button" class="mm-modal-close" aria-label="Close and return to the page"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="mm-modal-body"><div class="mm-modal-loading" role="status"><img src="/favicon.svg" alt="">Preparing your questions…</div><iframe title="Your free medspa plan"></iframe></div>';
    document.body.appendChild(dialog);
    frame = dialog.querySelector('iframe');
    loading = dialog.querySelector('.mm-modal-loading');
    frame.addEventListener('load', function () { frame.classList.add('is-ready'); loading.classList.add('is-hidden'); });
    dialog.querySelector('.mm-modal-close').addEventListener('click', close);
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
  }
  function open(priority) {
    try {const p=JSON.parse(localStorage.getItem('mm-launch-preview-v2'));if(p && !p.sample && ['workspace','result'].includes(p.phase) && p.work && p.answers?.role){location.assign('/companion');return;}}catch{}
    if (!dialog) build();
    openingPlan = false;
    // If storage was unavailable, the existing live results frame must stay full-screen.
    var keepFullPlan = dialog.classList.contains('mm-full-plan');
    lastFocus = document.activeElement; var keepY = window.scrollY;
    // A newly chosen concern reloads the questions with it; saved answers live in browser storage and only a fresh consultation is prefilled.
    var want = '/assessment?embed=1' + (priority ? '&priority=' + encodeURIComponent(priority) : '');
    if (!frame.src || (priority && frame.getAttribute('src') !== want)) { frame.classList.remove('is-ready'); loading.classList.remove('is-hidden'); frame.src = want; }
    document.documentElement.classList.add('mm-modal-lock');
    dialog.showModal(); window.scrollTo(0, keepY);
    document.body.style.transformOrigin = '50% ' + Math.round(keepY + window.innerHeight / 2) + 'px';
    requestAnimationFrame(function () { requestAnimationFrame(function () { dialog.classList.add('is-open'); if (!keepFullPlan) document.documentElement.classList.add('mm-modal-depth'); }); });
  }
  function close() {
    if (!dialog || !dialog.open || openingPlan) return;
    dialog.classList.remove('is-open'); document.documentElement.classList.remove('mm-modal-depth');
    var y = window.scrollY; setTimeout(function () { dialog.close(); window.scrollTo(0, y); document.documentElement.classList.remove('mm-modal-lock'); document.body.style.transformOrigin = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }, reduce ? 0 : 400);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="/assessment"],a[data-bridge-cta]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var target = new URL(a.href, location.href);
    if (target.origin !== location.origin || target.pathname !== '/assessment') return;
    var priority = target.searchParams.get('priority') || '';
    if (!['location','suppliers','room','business'].includes(priority)) priority = '';
    e.preventDefault(); open(priority);
  });
  window.addEventListener('message', function (e) {
    if (!frame || !dialog || !dialog.open || e.origin !== location.origin || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.mm === 'close-assessment') { close(); return; }
    if (e.data.mm === 'assessment-height') { var hh = Number(e.data.h); if (hh > 0 && hh < 20000) { contentHeight = hh; fit(); } return; }
    if (e.data.mm !== 'open-completed-plan' || openingPlan) return;
    if (e.data.persisted === true) {
      // Both pages share the same storage; navigate to the real plan once, not a second assessment.
      openingPlan = true;
      window.location.assign(e.data.openingGuide === true ? '/companion?from=assessment' : '/assessment');
      return;
    }
    // Storage can be blocked. Expand the same live frame rather than losing unsaved answers.
    dialog.classList.add('mm-full-plan');
    dialog.querySelector('.mm-modal-body').style.height = '';
    document.documentElement.classList.remove('mm-modal-depth');
    document.body.style.transformOrigin = '';
    dialog.setAttribute('aria-label','Your medspa plan');
    frame.classList.add('is-ready');
    loading.classList.add('is-hidden');
  });
})();
