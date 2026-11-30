/* Companion prototype: a design-led preview of the guided app. It reads the real guide
   content through MMGuide and keeps its own copy of progress in this browser, apart
   from the working app. See docs/companion-prototype.md. */
(function () {
  'use strict';
  var G = window.MMGuide, GK = window.MMGuideKnowledge, C = window.MMCompanion, M = window.MMModel;
  var KEY = 'mm-companion-preview-v1', PLAN_KEY = 'mm-launch-preview-v2';
  var stage = document.getElementById('stage'), layers = document.getElementById('layers'), savedEl = document.getElementById('saved');
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tab = 'today', stack = [], lastLit = null, arrived = false, volatile = false;

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function copy(v) { return JSON.parse(JSON.stringify(v)); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fmt(date, style) {
    if (!date) return '';
    var opts = style === 'long' ? { month: 'long', day: 'numeric' } : style === 'short' ? { month: 'short', day: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' };
    opts.timeZone = 'UTC';
    return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', opts);
  }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ } }
  function after(ms, fn) { return setTimeout(fn, reduce ? 0 : ms); }

  /* ---------- pictures ---------- */
  var ICONS = { bottle: 'M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3V3Z M8 13h8', face: 'M12 3a7 7 0 0 0-7 7c0 5 3 11 7 11s7-6 7-11a7 7 0 0 0-7-7Z M9 11h.01 M15 11h.01 M9.5 15c1.5 1.2 3.5 1.2 5 0', needle: 'M15 3l6 6-9 9H6v-6l9-9Z M12 6l6 6 M4 21h.01 M8 21h.01 M12 21h.01', syringe: 'M18 2l4 4 M20 4l-9.5 9.5 M14 6l4 4 M7.5 12.5l4 4L8 20H4v-4l3.5-3.5Z M2 22l2-2', bolt: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z', body: 'M12 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M6 10h12 M12 10v5 M9 21l3-6 3 6', scale: 'M12 3v18 M6 21h12 M5 7h14 M5 7l-3 7a3 3 0 0 0 6 0L5 7Z M19 7l-3 7a3 3 0 0 0 6 0l-3-7Z', calculator: 'M6 3h12v18H6z M9 7h6 M9 11h.01 M12 11h.01 M15 11h.01 M9 15h.01 M12 15h.01 M15 15h.01', door: 'M6 21V3h12v18 M3 21h18 M14.5 12h.01', building: 'M4 21V5l8-2v18 M12 9h8v12 M3 21h18 M7 9h2 M7 13h2 M7 17h2 M15 13h2 M15 17h2', type: 'M5 6h14 M12 6v13 M9 19h6', pen: 'M4 20l4-1L19 8l-3-3L5 16l-1 4Z M14 7l3 3', bed: 'M3 18v-6h18v6 M3 15h18 M6 12V9h5v3 M3 18v2 M21 18v2', boxes: 'M3 8l9-5 9 5-9 5-9-5Z M3 8v8l9 5 9-5V8 M12 13v8' };
  /* The same marks the landing page and the working app already show for these tools. */
  var LOGOS = {
    google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.2-8.8 2.2-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>',
    microsoft: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="10.5" height="10.5" fill="#F25022"/><rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00"/><rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900"/></svg>',
    square: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1a1a1a" d="M4.01 0A4.01 4.01 0 000 4.01v15.98c0 2.21 1.8 4 4.01 4.01h15.98C22.2 24 24 22.2 24 19.99V4A4.01 4.01 0 0019.99 0H4zm1.62 4.36h12.74c.7 0 1.26.57 1.26 1.27v12.74c0 .7-.56 1.27-1.26 1.27H5.63c-.7 0-1.26-.57-1.26-1.27V5.63a1.27 1.27 0 011.26-1.27zm3.83 4.35a.73.73 0 00-.73.73v5.09c0 .4.32.72.72.72h5.1a.73.73 0 00.73-.72V9.44a.73.73 0 00-.73-.73h-5.1Z"/></svg>',
    gg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#15120f"/><path d="M20.2 8.2H9.4Q8.4 8.2 8.4 9.2V15.1Q8.4 16.1 9.4 16.1H15.2Q16.2 16.1 16.2 15.1V12" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ar: '<img src="/images/brands/aesthetic-record.png" alt="" width="40" height="40" decoding="async">'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.boxes) + '"/></svg>'; }
  function mark(o, cls) {
    if (!o) return '<span class="c-mark ' + (cls || '') + '">' + icon('boxes') + '</span>';
    if (LOGOS[o.logo]) return '<span class="c-mark is-logo ' + (cls || '') + '">' + LOGOS[o.logo] + '</span>';
    if (o.palette && o.palette.length) return '<span class="c-mark is-palette ' + (cls || '') + '" style="background:' + esc(o.palette[0]) + '">' + o.palette.slice(1).map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span>';
    return '<span class="c-mark ' + (cls || '') + '">' + icon(o.icon) + '</span>';
  }
  var CHEV = '<svg class="c-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  var TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var OUT = '<svg class="c-out" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L16 8M10 8h6v6"/></svg>';
  function candle(lit, cls) {
    return '<svg class="c-candle ' + (lit ? 'is-lit ' : '') + (cls || '') + '" viewBox="0 0 40 64" aria-hidden="true"><circle class="c-candle-halo" cx="20" cy="22" r="20"/><path class="c-candle-wick" d="M20 31v-5"/><path class="c-candle-flame" d="M20 6C25 14 27 18 27 23A7 7 0 0 1 13 23C13 18 15.5 14 20 6Z"/><path class="c-candle-core" d="M20 15C22.5 19 23.5 21 23.5 23.5A3.5 3.5 0 0 1 16.5 23.5C16.5 21 18 19 20 15Z"/><rect class="c-candle-wax" x="12.5" y="31" width="15" height="29" rx="3"/></svg>';
  }

  /* ---------- state ---------- */
  var state = load();
  function ownPlan() {
    try { var p = JSON.parse(localStorage.getItem(PLAN_KEY)); if (p && p.v === 1 && p.phase === 'workspace' && p.answers && p.answers.role) return p; } catch (e) { volatile = true; }
    return null;
  }
  function fromPlan(p) { return { v: 1, source: 'plan', firstName: typeof p.firstName === 'string' ? p.firstName.slice(0, 60) : '', answers: copy(p.answers), guide: copy((p.work && p.work.guide) || {}), sim: copy((p.work && p.work.sim) || {}) }; }
  function fresh(kind) {
    var own = kind === 'sample' ? null : ownPlan();
    var s = own ? fromPlan(own) : C.sample(today(), G.addDays);
    s.guide = G.begin(s.guide, today());
    if (!s.guide.openingDate && G.isDate(s.answers.target) && s.answers.target >= today()) s.guide.openingDate = s.answers.target;
    return s;
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.answers && s.guide) return s; } catch (e) { volatile = true; }
    return fresh();
  }
  var savedTimer = 0;
  function save(quiet) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { volatile = true; }
    if (quiet) return;
    savedEl.textContent = volatile ? 'Not saved on this device' : 'Saved';
    savedEl.classList.add('is-on');
    clearTimeout(savedTimer); savedTimer = setTimeout(function () { savedEl.classList.remove('is-on'); }, 1400);
  }
  function guide() { return G.build({ answers: state.answers, progress: state.guide, knowledge: GK, asOf: today() }); }
  function areaOf(g, id) { return g.areas.find(function (a) { return a.id === id; }); }
  function decisionOf(g, id) { var found = null; g.areas.some(function (a) { found = a.decisions.find(function (d) { return d.id === id; }); return !!found; }); return found; }
  function dueText(item) { return (item.overdue ? 'was due ' : 'due ') + fmt(item.due); }

  /* ---------- layers: flows and sheets, closed by the phone's back gesture too ---------- */
  function openLayer(kind, label, html, cls) {
    var wrap = el('<div class="c-layer is-' + kind + ' ' + (cls || '') + '"><div class="c-scrim" data-act="close"></div><section class="c-panel" role="dialog" aria-modal="true" aria-label="' + esc(label) + '" tabindex="-1">' + html + '</section></div>');
    wrap._focus = document.activeElement;
    layers.appendChild(wrap); stack.push(wrap);
    doc.classList.add('has-layer');
    history.pushState({ layer: stack.length }, '');
    void wrap.offsetWidth; wrap.classList.add('is-open');
    wrap.querySelector('.c-panel').focus({ preventScroll: true });
    if (kind === 'sheet') dragToDismiss(wrap);
    return wrap;
  }
  function close() { if (stack.length) history.back(); }
  window.addEventListener('popstate', function () {
    var wrap = stack.pop(); if (!wrap) return;
    wrap.classList.remove('is-open'); wrap.classList.add('is-closing');
    after(340, function () { wrap.remove(); });
    if (!stack.length) doc.classList.remove('has-layer');
    var below = stack[stack.length - 1];
    if (below && below._render) below._render();
    if (wrap._then) { var then = wrap._then; wrap._then = null; after(60, then); }
    else if (wrap._focus && wrap._focus.isConnected) wrap._focus.focus({ preventScroll: true });
    refresh();
  });
  /* Close this layer, then run something once the history entry is gone. */
  function closeThen(wrap, fn) { wrap._then = fn; close(); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && stack.length) { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || !stack.length) return;
    var panel = stack[stack.length - 1].querySelector('.c-panel');
    var items = Array.prototype.filter.call(panel.querySelectorAll('button,a[href],input,select,summary,[tabindex="0"]'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  function dragToDismiss(wrap) {
    var panel = wrap.querySelector('.c-panel'), grab = wrap.querySelector('.c-grab-zone'), startY = 0, dy = 0, t0 = 0, active = false;
    if (!grab) return;
    grab.addEventListener('pointerdown', function (e) { active = true; startY = e.clientY; dy = 0; t0 = e.timeStamp; panel.style.transition = 'none'; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', function (e) { if (!active) return; dy = Math.max(0, e.clientY - startY); panel.style.transform = 'translateY(' + dy + 'px)'; });
    function end(e) {
      if (!active) return; active = false; panel.style.transition = '';
      var fast = dy / Math.max(1, e.timeStamp - t0) > 0.6;
      if (dy > 120 || (fast && dy > 30)) { panel.style.transform = ''; close(); } else panel.style.transform = '';
    }
    grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  }
  /* Slide one page of a flow out and the next one in. */
  function swap(body, html, back) {
    var next = el('<div class="c-page ' + (back ? 'from-back' : 'from-next') + '">' + html + '</div>'), old = body.firstElementChild;
    if (old && !reduce) { old.classList.add(back ? 'to-next' : 'to-back'); setTimeout(function () { old.remove(); }, 200); } else if (old) old.remove();
    body.appendChild(next); body.scrollTop = 0;
    void next.offsetWidth; next.classList.remove('from-back', 'from-next');
    var h = next.querySelector('h1,h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    return next;
  }
  function flowShell(tag, segs, at) {
    return '<header class="c-flow-top"><button type="button" class="c-x" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<div class="c-segs" aria-hidden="true">' + segments(segs, at) + '</div><span class="c-flow-tag">' + esc(tag) + '</span></header><div class="c-flow-body"></div>';
  }
  function segments(n, at) { var out = ''; for (var i = 0; i < n; i++) out += '<i class="' + (i < at ? 'is-done' : i === at ? 'is-on' : '') + '"></i>'; return out; }
  function setSegs(layer, n, at) { layer.querySelector('.c-segs').innerHTML = segments(n, at); }
  function toast(text, action, fn) {
    var old = document.querySelector('.c-toast'); if (old) old.remove();
    var t = el('<div class="c-toast" role="status"><span>' + esc(text) + '</span>' + (action ? '<button type="button">' + esc(action) + '</button>' : '') + '</div>');
    document.body.appendChild(t); void t.offsetWidth; t.classList.add('is-on');
    var timer = setTimeout(gone, 4200);
    function gone() { t.classList.remove('is-on'); setTimeout(function () { t.remove(); }, 300); }
    if (action) t.querySelector('button').addEventListener('click', function () { clearTimeout(timer); gone(); fn(); });
  }
  function countTo(node, to, format) {
    var from = Number(node.dataset.n || 0); node.dataset.n = to;
    if (reduce || from === to) { node.textContent = format(to); return; }
    var t0 = performance.now(), dur = 420;
    (function tick(now) { var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); node.textContent = format(Math.round(from + (to - from) * e)); if (p < 1 && Number(node.dataset.n) === to) requestAnimationFrame(tick); })(t0);
  }

  /* ---------- Today: the road ---------- */
  var SC = { w: 375, h: 356, x0: 20, tw: 43, rh: 27, base: 302 };
  function tread(i) { var x = SC.x0 + i * SC.tw, y = SC.base - i * SC.rh; return { x: x, y: y, cx: x + SC.tw / 2 }; }
  function sceneSvg(r, g) {
    var n = r.stairs.length, line = 'M2 ' + (SC.base + 5) + ' Q10 ' + SC.base + ' ' + SC.x0 + ' ' + SC.base, body = 'M0 ' + (SC.base + 6) + ' L' + SC.x0 + ' ' + SC.base;
    for (var i = 0; i < n; i++) {
      var t = tread(i), x2 = t.x + SC.tw, last = i === n - 1;
      line += ' H' + (last ? x2 + 60 : x2 - 4) + (last ? '' : ' Q' + x2 + ' ' + t.y + ' ' + x2 + ' ' + (t.y - 4) + ' V' + (t.y - SC.rh + 4) + ' Q' + x2 + ' ' + (t.y - SC.rh) + ' ' + (x2 + 4) + ' ' + (t.y - SC.rh));
      body += ' H' + x2 + (last ? '' : ' V' + (t.y - SC.rh));
    }
    body += ' H' + SC.w + ' V' + SC.h + ' H0 Z';
    var top = tread(n - 1), sx = top.x + SC.tw + 25, sy = top.y - 24;
    var newly = function (id) { return lastLit && lastLit.indexOf(id) < 0; };
    var stairs = r.stairs.map(function (s, i) {
      var t = tread(i), lit = s.state === 'lit', y = t.y;
      return '<g class="c-stair is-' + s.state + (lit && newly(s.id) ? ' is-new' : '') + '" role="button" tabindex="0" data-act="stair" data-v="' + esc(s.id) + '" aria-label="' + esc(s.name + ': ' + (lit ? 'lit' : s.state === 'next' ? 'next' : s.state === 'locked' ? 'opens later' : 'to do') + '. ' + s.note) + '" style="--i:' + i + '">' +
        (lit ? '<path class="c-tread-lit" d="M' + (t.x + 5) + ' ' + y + ' H' + (t.x + SC.tw - 5) + '"/>' : '') +
        (s.state === 'next' ? '<circle class="c-here" cx="' + t.cx + '" cy="' + (y - 12) + '" r="15"/>' : '') +
        '<circle class="c-halo" cx="' + t.cx + '" cy="' + (y - 23) + '" r="26"/>' +
        '<rect class="c-wax" x="' + (t.cx - 4.5) + '" y="' + (y - 15) + '" width="9" height="15" rx="2"/>' +
        '<path class="c-wick" d="M' + t.cx + ' ' + (y - 15) + 'v-3.5"/>' +
        '<g class="c-flame"><path d="M' + t.cx + ' ' + (y - 33) + 'c3.8 5.5 5.2 8.2 5.2 11a5.2 5.2 0 0 1-10.4 0c0-2.8 1.4-5.5 5.2-11Z"/><path class="c-flame-core" d="M' + t.cx + ' ' + (y - 26.5) + 'c1.8 2.6 2.5 3.9 2.5 5.3a2.5 2.5 0 0 1-5 0c0-1.4.700-2.7 2.5-5.3Z"/></g>' +
        '<text class="c-stair-name" x="' + t.cx + '" y="' + (y + 15) + '">' + esc(s.name) + '</text>' +
        '<rect class="c-hit" x="' + t.x + '" y="' + (y - 50) + '" width="' + SC.tw + '" height="72"/></g>';
    }).join('');
    var allLit = r.lit === r.total, star = r.star;
    return '<svg class="c-road" viewBox="0 0 ' + SC.w + ' ' + SC.h + '" role="group" aria-label="Your road to opening">' +
      '<defs><linearGradient id="c-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="c-body-a"/><stop offset="1" class="c-body-b"/></linearGradient>' +
      '<radialGradient id="c-halo"><stop offset="0" stop-color="#F6CF80" stop-opacity=".85"/><stop offset=".45" stop-color="#EDBE6C" stop-opacity=".32"/><stop offset="1" stop-color="#E7B25B" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="c-gold" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#C9A16A"/><stop offset=".5" stop-color="#B0803F"/><stop offset="1" stop-color="#D9B064"/></linearGradient>' +
      '<linearGradient id="c-fire" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#F7D98F"/><stop offset="1" stop-color="#D99C3F"/></linearGradient></defs>' +
      '<path class="c-stair-body" d="' + body + '"/><path class="c-stair-line" d="' + line + '" pathLength="1"/>' + stairs +
      (star ? '<g class="c-star' + (star.state === 'lit' ? ' is-lit' : star.state === 'locked' ? '' : ' is-open') + '" role="button" tabindex="0" data-act="stair" data-v="opening" aria-label="Opening day. ' + esc(star.note) + '" style="--lit:' + (r.lit / r.total).toFixed(2) + '">' +
        '<circle class="c-star-orb" cx="' + sx + '" cy="' + sy + '" r="24"/>' +
        '<path class="c-star-shape" d="M' + sx + ' ' + (sy - 15) + 'q2.2 10.8 13 15q-10.8 2.2-13 13q-2.2-10.8-13-13q10.8-4.2 13-15Z"/><circle class="c-star-dot" cx="' + sx + '" cy="' + sy + '" r="2"/>' +
        '<rect class="c-hit" x="' + (sx - 26) + '" y="' + (sy - 28) + '" width="52" height="56"/></g>' : '') +
      (allLit ? '' : '') + '</svg>';
  }
  function todayView() {
    var g = guide(), r = C.road(g), hour = new Date().getHours(), n = g.next;
    var skyMode = state.sky === 'day' || state.sky === 'dusk' ? state.sky : C.sky(hour);
    var name = state.firstName ? ',<br>' + esc(state.firstName) + '.' : '.';
    var opening = g.openingAssumed
      ? '<button type="button" class="c-when" data-act="date">Set your opening date' + CHEV + '</button>'
      : '<button type="button" class="c-when" data-act="date" aria-label="Opening ' + esc(fmt(g.openingDate, 'long')) + ', ' + g.weeksToOpening + ' weeks away. Change the date">Opening ' + esc(fmt(g.openingDate, 'short')) + '<i>·</i>' + (g.weeksToOpening === 0 ? 'this week' : g.weeksToOpening + ' ' + C.plural(g.weeksToOpening, 'week')) + CHEV + '</button>';
    var scene = '<section class="c-scene' + (arrived ? ' is-settled' : '') + '" data-sky="' + skyMode + '" style="--warm:' + (r.lit / r.total).toFixed(2) + '">' +
      '<div class="c-scene-copy">' + opening + '<h1>' + C.greeting(hour) + name + '</h1><p class="c-scene-sub">' + esc(C.headline(g, r)) + '</p></div>' + sceneSvg(r, g) +
      '<div class="c-ready"><strong>' + g.readiness.percent + '<small>%</small></strong><span>ready to open</span></div>' +
      '<button type="button" class="c-sky" data-act="sky" aria-label="' + (skyMode === 'dusk' ? 'Switch to daylight' : 'Switch to candlelight') + '">' + (skyMode === 'dusk' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>') + '</button></section>';
    lastLit = r.stairs.filter(function (s) { return s.state === 'lit'; }).map(function (s) { return s.id; });

    var next;
    if (!n) next = card('Every candle is lit', 'You are ready for opening day.', 'Your paperwork list and calendar live in the full app.', '', '');
    else if (n.kind === 'menu') next = card('Your first decision · 3 min', 'What will you open with?', 'What you open with decides everything after it. We’ll go one service at a time.', 'Build my launch menu', 'menu');
    else if (n.kind === 'decision') next = card('Next · one decision · ' + dueText(n), n.title, 'We’ll recommend a good choice for you. You decide.', 'Let’s decide', 'decide', n.id);
    else next = card('Next · ' + n.minutes + ' min · ' + dueText(n), n.title, n.why, 'Do this now', 'steps', n.areaId + '|' + n.id);

    var area = n && n.areaId ? areaOf(g, n.areaId) : null;
    var week = g.thisWeek.filter(function (e) { return !(n && e.ref === n.id); }).slice(0, 3);
    var weekCard = week.length ? '<section class="c-card"><header class="c-card-head"><h2>Also this week</h2><span>' + week.length + ' small ' + C.plural(week.length, 'thing') + '</span></header>' + week.map(function (e) {
      return '<button type="button" class="c-row" data-act="' + (e.decision ? 'decide' : 'steps') + '" data-v="' + esc(e.decision ? e.ref : e.areaId + '|' + e.ref) + '"><span class="c-dot ' + (e.decision ? 'is-decision' : '') + '"></span><span class="c-row-main"><strong>' + esc(e.title) + '</strong><small>' + (e.decision ? 'A decision' : 'A step') + ' · ' + esc(fmt(e.date)) + '</small></span>' + CHEV + '</button>';
    }).join('') + '</section>' : '';
    var t = g.timing;
    var pulse = '<section class="c-card c-pulse"><div class="c-ring" style="--p:' + g.readiness.percent + '"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle class="c-ring-on" cx="22" cy="22" r="18" pathLength="100"/></svg><b>' + g.readiness.percent + '%</b></div><div>' + (t.status === 'none' ? '' : '<span class="c-tag ' + (t.status === 'tight' ? 'is-warn' : 'is-ok') + '">' + (t.status === 'tight' ? 'At risk' : 'On track') + '</span>') + '<strong>' + (t.status === 'tight' ? 'Your date may need to move' : t.status === 'ok' ? 'Your date looks reachable' : 'No opening date yet') + '</strong><p>' + esc(t.status === 'none' ? 'Set one and we’ll tell you if it looks realistic.' : g.readiness.done + ' of ' + g.readiness.total + ' things you need to open are in place.') + '</p></div></section>';
    var done = []; g.areas.forEach(function (a) { a.steps.forEach(function (s) { if (s.fromAssessment) done.push(s); }); });
    var gift = done.length || g.areas.some(function (a) { return a.lit; }) ? '<section class="c-gift"><span class="c-gift-mark">' + TICK + '</span><p><strong>' + (done.length ? C.word(done.length) + ' ' + C.plural(done.length, 'step') + ' already done.' : 'Some of this is already done.') + '</strong> We ticked off what your answers told us you have, so you never do it twice.</p></section>' : '';
    var areaHint = area && n.kind !== 'menu' ? '<button type="button" class="c-next-area" data-act="stair" data-v="' + esc(area.id) + '"><i class="c-miniring" style="--p:' + (area.total ? Math.round(area.doneCount / area.total * 100) : 0) + '"></i><span>' + esc(area.name) + ' · ' + area.doneCount + ' of ' + area.total + ' done' + (C.minutesLeft(area) ? ' · about ' + C.duration(C.minutesLeft(area)) + ' of steps left' : '') + '</span>' + CHEV + '</button>' : '';
    return '<div class="c-today">' + scene + '<div class="c-col">' + next.replace('<!--hint-->', areaHint) + weekCard + pulse + gift + '</div></div>';
  }
  function card(eyebrow, title, text, cta, action, value) {
    return '<section class="c-card c-next"><p class="c-eyebrow">' + esc(eyebrow) + '</p><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (cta ? '<button type="button" class="c-btn" data-act="' + action + '" data-v="' + esc(value || '') + '">' + esc(cta) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' : '') + '<!--hint--></section>';
  }

  /* ---------- an area: one stretch of the road, as a sheet ---------- */
  function areaSheet(id) {
    var layer = openLayer('sheet', 'Area', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"></div>');
    layer._render = function () {
      var g = guide(), a = areaOf(g, id); if (!a) return;
      var rows = [], used = Object.create(null);
      function stepRow(s) {
        used[s.id] = true;
        return '<button type="button" class="c-line-row' + (s.done ? ' is-done' : '') + '" data-act="steps" data-v="' + esc(a.id + '|' + s.id) + '"' + (s.done ? ' disabled' : '') + '><span class="c-node">' + (s.done ? TICK : '') + '</span><span class="c-row-main"><strong>' + esc(s.title) + '</strong><small>' + (s.done ? (s.fromAssessment ? 'From your answers' : 'Done') : s.minutes + ' min · ' + esc(dueText(s))) + '</small></span>' + (s.done ? '' : CHEV) + '</button>';
      }
      a.decisions.forEach(function (d) {
        var made = d.status !== 'open';
        rows.push('<button type="button" class="c-line-row is-decision' + (made ? ' is-done' : '') + '" data-act="decide" data-v="' + esc(d.id) + '"><span class="c-node">' + (made ? TICK : '') + '</span><span class="c-row-main"><strong>' + esc(made && d.chosen ? d.chosen.label : d.title) + '</strong><small>' + (d.status === 'made' ? 'You chose this · change' : d.status === 'settled' ? 'Already in place · review' : 'A decision · ' + esc(dueText(d))) + '</small></span>' + CHEV + '</button>');
        a.steps.filter(function (s) { return s.decisionId === d.id && !s.canWait; }).forEach(function (s) { rows.push(stepRow(s)); });
      });
      a.steps.filter(function (s) { return !used[s.id] && !s.canWait; }).forEach(function (s) { rows.push(stepRow(s)); });
      var wait = a.steps.filter(function (s) { return s.canWait && !s.done; }).map(function (s) { return s.title; }).concat(a.later);
      var left = C.minutesLeft(a), hasOpenDecision = a.decisions.some(function (d) { return d.status === 'open'; });
      layer.querySelector('.c-panel').setAttribute('aria-label', a.name);
      layer.querySelector('.c-sheet-body').innerHTML = '<header class="c-sheet-head">' + candle(a.done) + '<div><p class="c-eyebrow">' + esc(a.name) + ' · ' + (a.done ? 'lit' : a.doneCount + ' of ' + a.total + ' done') + '</p><h2>' + esc(a.headline) + '</h2><p class="c-muted">' + (a.done ? esc(a.litNote || 'This candle is lit.') : (left ? 'About ' + C.duration(left) + ' of steps left' : hasOpenDecision ? 'Your steps appear once you decide' : 'Almost there') + ' · aim for ' + esc(fmt(a.target, 'long'))) + '</p></div></header>' +
        (a.locked ? '<div class="c-note"><p><strong>Opens after ' + esc(a.unlockedBy.join(' and ')) + '.</strong> You can start early if you like.</p><button type="button" class="c-btn is-quiet" data-act="open-area" data-v="' + esc(a.id) + '">Start early</button></div>' : '') +
        '<div class="c-line' + (a.locked ? ' is-locked' : '') + '">' + rows.join('') + '</div>' +
        (wait.length ? '<details class="c-fold"><summary>Can wait until after you open <span>' + wait.length + '</span></summary><ul>' + wait.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '');
    };
    layer._render();
  }

  /* ---------- a decision: ask what we need, recommend, show what it set in motion ---------- */
  function decisionFlow(id, into) {
    var g = guide(), d = decisionOf(g, id); if (!d) return;
    var a = areaOf(g, d.areaId);
    var layer = into || openLayer('flow', d.title, flowShell(a.name, 0, 0));
    layer.querySelector('.c-flow-tag').textContent = a.name;
    layer.classList.remove('is-ceremony'); setSegs(layer, 0, 0);
    var body = layer.querySelector('.c-flow-body');
    start(false);

    function start(back, reasoned) {
      g = guide(); d = decisionOf(g, id);
      var asks = d.status === 'open' ? g.blanks.filter(function (b) { return d.blanks.indexOf(b.id) >= 0 && b.type === 'choice'; }) : [];
      if (asks.length) return askPage(asks[0], back);
      choosePage(back, !!reasoned);
    }
    function askPage(b, back) {
      var page = swap(body, '<div class="c-pad"><p class="c-eyebrow">First, one quick thing</p><h1>' + esc(b.ask) + '</h1><p class="c-lead">It helps us recommend the right one for you.</p><div class="c-answers">' + b.options.map(function (o) { return '<button type="button" class="c-answer" data-v="' + esc(o[0]) + '">' + esc(o[1]) + CHEV + '</button>'; }).join('') + '</div></div>', back);
      page.addEventListener('click', function (e) {
        var btn = e.target.closest('.c-answer'); if (!btn) return;
        btn.classList.add('is-picked'); buzz(8);
        state.guide = G.setBlank(state.guide, GK, b.id, btn.dataset.v); save();
        after(260, function () { start(false, true); });
      });
    }
    function choosePage(back, reasoned) {
      g = guide(); d = decisionOf(g, id);
      var named = d.blanks.indexOf('practice_name') >= 0, name = g.practiceName || 'Your Practice';
      var startAt = Math.max(0, d.options.findIndex(function (o) { return d.chosen ? d.chosen.option === o.id : o.pick; }));
      var cards = d.options.map(function (o, i) {
        var chosen = d.chosen && d.chosen.option === o.id;
        var top = o.palette.length
          ? '<div class="c-brandcard" style="background:' + esc(o.palette[0]) + ';color:' + esc(o.palette[3]) + '"><b data-name>' + esc(name) + '</b><i style="color:' + esc(o.palette[2]) + '">AESTHETICS</i><span>' + o.palette.map(function (c) { return '<u style="background:' + esc(c) + '"></u>'; }).join('') + '</span></div>'
          : '<div class="c-opt-top">' + mark(o, 'is-big') + (o.pick ? '<span class="c-pick">Our pick for you</span>' : chosen ? '<span class="c-pick is-chosen">Your choice</span>' : '') + '</div>';
        return '<article class="c-opt' + (o.pick ? ' is-pick' : '') + '" data-i="' + i + '" data-id="' + esc(o.id) + '" tabindex="0" role="group" aria-label="' + esc(o.label) + '">' + top +
          '<h2>' + esc(o.label) + '</h2><p class="c-opt-best">' + esc(o.bestIf) + '</p>' +
          (o.palette.length && o.pick ? '<span class="c-pick">Our pick for you</span>' : '') +
          (o.price ? '<div class="c-price"><strong>' + esc(o.price) + '</strong><small>Advertised price, checked ' + esc(fmt(o.priceCheckedOn, 'long')) + '. Confirm before you pay.</small></div>' : '') +
          (o.points.length ? '<ul class="c-points">' + o.points.map(function (p) { return '<li>' + TICK + '<span>' + esc(p) + '</span></li>'; }).join('') + '</ul>' : '') +
          (o.link ? '<a class="c-link" href="' + esc(o.link) + '" target="_blank" rel="noopener noreferrer">' + esc(o.linkLabel) + OUT + '</a>' : '') + '</article>';
      }).join('');
      var lead = d.pickWhy ? '<p class="c-reason' + (reasoned ? ' is-new' : '') + '"><span>' + candle(true, 'is-mini') + '</span>' + esc(d.pickWhy) + '</p>' : '<p class="c-lead">' + esc(d.why) + '</p>';
      var page = swap(body, '<div class="c-pad"><p class="c-eyebrow">' + (d.status === 'open' ? 'Decide by ' + esc(fmt(d.due)) : 'Your decision') + '</p><h1>' + esc(d.title) + '</h1>' + lead +
        (named ? '<label class="c-field"><span>What will you call your practice?</span><input type="text" name="practice" maxlength="60" autocomplete="off" placeholder="Your practice name" value="' + esc(g.practiceName) + '"></label>' : '') + '</div>' +
        '<div class="c-opts" tabindex="-1">' + cards + '</div><div class="c-dots" aria-hidden="true">' + d.options.map(function () { return '<i></i>'; }).join('') + '</div>' +
        '<footer class="c-foot"><button type="button" class="c-btn" data-choose></button><div class="c-foot-links"><button type="button" class="c-text" data-other>' + esc(d.otherLabel) + '</button><button type="button" class="c-text" data-act="close">Decide later</button></div>' +
        '<form class="c-other" hidden><label class="c-field"><span>What will you use? (optional)</span><input type="text" name="other" maxlength="80" autocomplete="off"></label><button type="submit" class="c-btn is-quiet">Use this</button></form></footer>', back);
      var rail = page.querySelector('.c-opts'), opts = Array.prototype.slice.call(rail.children), cta = page.querySelector('[data-choose]'), dots = page.querySelectorAll('.c-dots i'), active = -1;
      function setActive(i) {
        if (i === active) return; active = i;
        opts.forEach(function (o, n) { o.classList.toggle('is-active', n === i); });
        dots.forEach(function (x, n) { x.classList.toggle('is-on', n === i); });
        var o = d.options[i], chosen = d.chosen && d.chosen.option === o.id;
        cta.innerHTML = chosen ? 'Keep ' + esc(o.label) : 'Choose ' + esc(o.label.replace(/^(A|An) /, function (m) { return m.toLowerCase(); }));
        cta.dataset.id = o.id;
      }
      function nearest() { var mid = rail.scrollLeft + rail.clientWidth / 2, best = 0, gap = Infinity; opts.forEach(function (o, n) { var c = o.offsetLeft + o.offsetWidth / 2, dist = Math.abs(c - mid); if (dist < gap) { gap = dist; best = n; } }); return best; }
      var ticking = false, wide = function () { return rail.scrollWidth <= rail.clientWidth + 4; };
      rail.addEventListener('scroll', function () { if (ticking || wide()) return; ticking = true; requestAnimationFrame(function () { ticking = false; setActive(nearest()); }); }, { passive: true });
      function go(i, smooth) { var o = opts[i]; setActive(i); if (!wide()) rail.scrollTo({ left: o.offsetLeft - (rail.clientWidth - o.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' }); }
      opts.forEach(function (o, n) { o.addEventListener('click', function (e) { if (e.target.closest('a')) return; go(n, true); }); o.addEventListener('focus', function () { go(n, true); }); });
      rail.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' && active < opts.length - 1) { go(active + 1, true); opts[active].focus(); } if (e.key === 'ArrowLeft' && active > 0) { go(active - 1, true); opts[active].focus(); } if (e.key === 'Enter') cta.click(); });
      requestAnimationFrame(function () { go(startAt, false); });
      var nameInput = page.querySelector('[name=practice]');
      if (nameInput) nameInput.addEventListener('input', function () {
        var v = nameInput.value.trim();
        page.querySelectorAll('[data-name]').forEach(function (x) { x.textContent = v || 'Your Practice'; });
        state.guide = G.setBlank(state.guide, GK, 'practice_name', nameInput.value); save(true);
      });
      cta.addEventListener('click', function () { choose(cta.dataset.id); });
      page.querySelector('[data-other]').addEventListener('click', function () { var f = page.querySelector('.c-other'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); });
      page.querySelector('.c-other').addEventListener('submit', function (e) { e.preventDefault(); choose('other', e.target.elements.other.value); });
    }
    function choose(optionId, other) {
      var before = guide();
      state.guide = G.choose(state.guide, GK, id, optionId, today(), other); save(); buzz(14);
      var now = guide(), x = C.diff(before, now), dd = decisionOf(now, id), area = areaOf(now, dd.areaId);
      var option = dd.options.find(function (o) { return o.id === optionId; });
      var items = [];
      if (x.added.length) items.push(['<b>' + C.word(x.added.length) + ' small ' + C.plural(x.added.length, 'step') + '</b> added to ' + esc(area.name), 'About ' + C.duration(x.minutes) + ' in all, each with its own date.']);
      if (x.alreadyDone.length) items.push(['<b>' + C.word(x.alreadyDone.length) + ' already done</b> from your answers', x.alreadyDone.map(function (s) { return s.title; }).join(', ') + '.']);
      if (x.first) items.push(['<b>First:</b> ' + esc(x.first.title), x.first.minutes + ' min · ' + dueText(x.first) + '.']);
      if (x.unlocked.length) items.push(['<b>Unlocked:</b> ' + esc(x.unlocked.map(function (u) { return u.name; }).join(' and ')), 'A new stretch of your road is open.']);
      if (!items.length) items.push(['<b>Nothing more to do</b> for this one', 'It is recorded on your Practice shelf.']);
      if (x.readiness.after > x.readiness.before) items.push(['<b>' + x.readiness.after + '% ready</b> to open', 'Up from ' + x.readiness.before + '%.']);
      var nextDecision = area.decisions.find(function (q) { return q.status === 'open'; });
      var lit = x.lit.find(function (q) { return q.id === area.id; });
      var primary = lit ? ['See it light', 'lit'] : x.first ? ['Start the first step', 'first'] : nextDecision ? ['Next decision', 'decision'] : ['Back to my road', 'home'];
      var page = swap(body, '<div class="c-pad c-chosen"><div class="c-chosen-mark">' + mark(option || null, 'is-big') + '<span class="c-seal">' + TICK + '</span></div><p class="c-eyebrow">Decided</p><h1>' + esc(dd.chosen.label) + ' it is.</h1><p class="c-lead">Here is what that set in motion.</p>' +
        '<ul class="c-ripple">' + items.map(function (it, i) { return '<li style="--i:' + i + '"><span class="c-ripple-dot"></span><div><p>' + it[0] + '</p><small>' + esc(it[1]) + '</small></div></li>'; }).join('') + '</ul>' +
        (option && option.weCanSetUp ? '<div class="c-setup"><div><strong>Rather not do it yourself?</strong><span>We can set this up for you.</span></div><button type="button" class="c-btn is-quiet" data-setup>Ask us</button></div>' : '') + '</div>' +
        '<footer class="c-foot"><button type="button" class="c-btn" data-go="' + primary[1] + '">' + primary[0] + '</button><div class="c-foot-links"><button type="button" class="c-text" data-undo>Change my choice</button>' + (primary[1] === 'home' ? '' : '<button type="button" class="c-text" data-act="close">Back to my road</button>') + '</div></footer>', false);
      page.addEventListener('click', function (e) {
        var go = e.target.closest('[data-go]');
        if (e.target.closest('[data-undo]')) { state.guide = G.reopenDecision(state.guide, id); save(); start(true); return; }
        var setup = e.target.closest('[data-setup]');
        if (setup) { setup.closest('.c-setup').innerHTML = '<div><strong>In the app, this sends us your request.</strong><span>Nothing is sent from this design preview.</span></div>'; return; }
        if (!go) return;
        if (go.dataset.go === 'lit') return ceremony(layer, area.id);
        if (go.dataset.go === 'first') return stepFlow(area.id, x.first.id, layer);
        if (go.dataset.go === 'decision') return decisionFlow(nextDecision.id, layer);
        close();
      });
    }
  }

  /* ---------- steps: one at a time ---------- */
  function stepFlow(areaId, startId, into) {
    var g = guide(), a = areaOf(g, areaId); if (!a) return;
    var queue = C.openSteps(a).map(function (s) { return s.id; });
    if (!queue.length) return into ? close() : null;
    var at = Math.max(0, queue.indexOf(startId));
    var layer = into || openLayer('flow', a.name, flowShell(a.name, queue.length, at));
    layer.querySelector('.c-flow-tag').textContent = a.name; layer.classList.remove('is-ceremony');
    var body = layer.querySelector('.c-flow-body');
    show(false);

    function show(back) {
      g = guide(); a = areaOf(g, areaId);
      var s = a.steps.find(function (x) { return x.id === queue[at]; });
      if (!s) return close();
      setSegs(layer, queue.length, at);
      var coming = queue.slice(at + 1, at + 3).map(function (qid) { return a.steps.find(function (x) { return x.id === qid; }); }).filter(Boolean);
      var then = coming.length ? '<div class="c-then"><p class="c-eyebrow">Then</p><ol>' + coming.map(function (x) { return '<li><span></span>' + esc(x.title) + '<small>' + x.minutes + ' min</small></li>'; }).join('') + '</ol>' + (queue.length - at - 1 > coming.length ? '<p class="c-muted">and ' + C.word(queue.length - at - 1 - coming.length).toLowerCase() + ' more after that</p>' : '') + '</div>' : '<div class="c-then"><p class="c-eyebrow">Then</p><p class="c-muted">That is the last step on this stretch.</p></div>';
      var link = s.link ? '<a class="c-btn is-quiet" href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + esc(s.linkLabel) + OUT + '</a>' : '';
      var page = swap(body, '<div class="c-pad c-step"><p class="c-eyebrow">Step ' + (at + 1) + ' of ' + queue.length + ' · ' + s.minutes + ' min · ' + esc(dueText(s)) + '</p><h1>' + esc(s.title) + '</h1><p class="c-lead">' + esc(s.how) + '</p>' + link + then + '</div>' +
        '<footer class="c-foot c-step-foot"><button type="button" class="c-done" data-done aria-label="Mark done: ' + esc(s.title) + '"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="c-done-track" cx="40" cy="40" r="35"/><circle class="c-done-ring" cx="40" cy="40" r="35" pathLength="100"/><path class="c-done-tick" d="M27 41.5l9 9L54 31.5" pathLength="100"/></svg></button><p class="c-done-label">Tap when it’s done</p>' +
        '<div class="c-foot-links"><button type="button" class="c-text" data-skip>' + (at < queue.length - 1 ? 'Skip for now' : 'Not now') + '</button><button type="button" class="c-text" data-move>Give me another week</button></div></footer>', back);
      page.querySelector('[data-done]').addEventListener('click', function (e) {
        var btn = e.currentTarget; if (btn.disabled) return; btn.disabled = true; btn.classList.add('is-done'); buzz(18);
        page.querySelector('.c-done-label').textContent = 'Done';
        state.guide = G.setStep(state.guide, GK, s.id, true, today()); save();
        after(720, function () {
          var fresh = areaOf(guide(), areaId);
          if (fresh.done) return ceremony(layer, areaId);
          toast('Marked done', 'Undo', function () { state.guide = G.setStep(state.guide, GK, s.id, false, today()); save(); if (stack.indexOf(layer) >= 0) { at = queue.indexOf(s.id); show(true); } else refresh(); });
          advance();
        });
      });
      page.querySelector('[data-skip]').addEventListener('click', advance);
      page.querySelector('[data-move]').addEventListener('click', function () {
        var base = s.due < g.asOf ? g.asOf : s.due, due = G.addDays(base, 7);
        state.guide = G.moveStep(state.guide, GK, s.id, due); save();
        toast('Moved to ' + fmt(due)); advance();
      });
    }
    function advance() {
      if (at < queue.length - 1) { at++; return show(false); }
      var now = guide(), area = areaOf(now, areaId), d = area.decisions.find(function (q) { return q.status === 'open'; }), left = C.openSteps(area).length;
      setSegs(layer, queue.length, queue.length);
      var page = swap(body, '<div class="c-pad c-rest">' + candle(false) + '<p class="c-eyebrow">' + esc(area.name) + ' · ' + area.doneCount + ' of ' + area.total + ' done</p><h1>' + (left ? 'That’s enough for now.' : 'One more choice to make.') + '</h1><p class="c-lead">' + (left ? C.word(left) + ' ' + C.plural(left, 'step') + ' will wait here for you. Nothing is lost.' : 'Then this candle is ready to light.') + '</p></div><footer class="c-foot">' + (d ? '<button type="button" class="c-btn" data-next>Decide: ' + esc(d.title) + '</button>' : '<button type="button" class="c-btn" data-act="close">Back to my road</button>') + '</footer>', false);
      var nextBtn = page.querySelector('[data-next]'); if (nextBtn) nextBtn.addEventListener('click', function () { decisionFlow(d.id, layer); });
    }
  }

  /* ---------- the moment a candle lights ---------- */
  function ceremony(layer, areaId) {
    var g = guide(), a = areaOf(g, areaId), r = C.road(g);
    var unlocked = g.areas.filter(function (x) { return x.after.indexOf(a.id) >= 0 && !x.locked && !x.done; });
    var nextArea = unlocked.find(function (x) { return x.id !== 'opening'; }) || (g.nextAreaId ? areaOf(g, g.nextAreaId) : null);
    layer.classList.add('is-ceremony'); setSegs(layer, 0, 0); layer.querySelector('.c-flow-tag').textContent = '';
    var body = layer.querySelector('.c-flow-body');
    var all = r.lit === r.total;
    swap(body, '<div class="c-moment"><div class="c-moment-candle">' + candle(true, 'is-hero') + '<i></i><i></i><i></i><i></i><i></i></div><p class="c-eyebrow">A moment worth keeping</p><h1>' + esc(a.name) + ' is lit.</h1><p class="c-lead">' + (all ? 'Every candle on your road is lit.' : C.word(r.lit) + ' of ' + C.word(r.total).toLowerCase() + ' on your road to opening.') + '</p>' +
      '<div class="c-moment-row" aria-hidden="true">' + r.stairs.map(function (s) { return candle(s.state === 'lit', 'is-mini' + (s.id === a.id ? ' is-new' : '')); }).join('') + '</div>' +
      unlocked.map(function (u) { return '<p class="c-unlocked"><span>Unlocked</span>' + esc(u.name) + ' · aim for ' + esc(fmt(u.target, 'long')) + '</p>'; }).join('') + '</div>' +
      '<footer class="c-foot">' + (nextArea && !nextArea.done ? '<button type="button" class="c-btn is-gold" data-next>Continue to ' + esc(nextArea.name) + '</button>' : '') + '<button type="button" class="c-text" data-act="close">Back to my road</button></footer>', false);
    buzz([20, 60, 30]);
    var btn = body.querySelector('[data-next]');
    if (btn) btn.addEventListener('click', function () { closeThen(layer, function () { areaSheet(nextArea.id); }); });
  }

  /* ---------- the launch menu: one service at a time ---------- */
  var CHECKS = [['scope', 'Does your license cover it in your state?', [['yes', 'Yes, I checked'], ['unsure', 'Not sure yet'], ['no', 'No']]], ['ready', 'Could you do it confidently on day one?', [['yes', 'Yes'], ['training', 'With more training'], ['no', 'Not yet']]], ['afford', 'Can you fund what it needs before opening?', [['yes', 'Yes'], ['tight', 'It would be tight'], ['no', 'Not yet']]]];
  function menuFlow() {
    var g = guide(), items = g.menu.items;
    if (!items.length) { toast('Choose your services in the assessment first.'); return; }
    var at = Math.max(0, items.findIndex(function (m) { return !m.place; }));
    if (g.menu.done) at = items.length;
    var layer = openLayer('flow', 'Your launch menu', flowShell('Launch menu', items.length, at));
    var body = layer.querySelector('.c-flow-body');
    if (at >= items.length) summary(false); else service(false);

    function service(back) {
      g = guide(); var m = g.menu.items[at]; setSegs(layer, items.length, at);
      var page = swap(body, '<div class="c-pad c-service"><div class="c-service-head"><span class="c-mark is-big">' + icon(m.icon) + '</span><div><p class="c-eyebrow">Service ' + (at + 1) + ' of ' + items.length + '</p><h1>' + esc(m.name) + '</h1></div></div><p class="c-lead">It needs: ' + esc(m.needs.charAt(0).toLowerCase() + m.needs.slice(1)) + '</p>' +
        CHECKS.map(function (c) { return '<fieldset class="c-check" data-field="' + c[0] + '"><legend>' + esc(c[1]) + '</legend><div class="c-chips">' + c[2].map(function (o) { return '<button type="button" class="c-chip" aria-pressed="' + (m[c[0]] === o[0]) + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></fieldset>'; }).join('') +
        '<div class="c-suggest" aria-live="polite"></div></div><footer class="c-foot c-place"></footer>', back);
      function paint(fresh) {
        g = guide(); m = g.menu.items[at];
        var box = page.querySelector('.c-suggest'), foot = page.querySelector('.c-place');
        var board = m.scope === 'unsure' && g.board ? '<a class="c-link" href="' + esc(g.board.url) + '" target="_blank" rel="noopener noreferrer">' + esc(g.board.label) + OUT + '</a>' : '';
        box.innerHTML = m.suggest ? '<div class="c-reason' + (fresh ? ' is-new' : '') + '"><span>' + candle(true, 'is-mini') + '</span><div><strong>' + (m.suggest === 'now' ? 'We’d open with it.' : 'We’d add it later.') + '</strong> ' + esc(m.reason) + board + '</div></div>' : '';
        var now = '<button type="button" class="c-btn' + (m.suggest === 'later' ? ' is-quiet' : '') + '" data-place="now">Open with this</button>', later = '<button type="button" class="c-btn' + (m.suggest === 'later' ? '' : ' is-quiet') + '" data-place="later">Add it later</button>';
        foot.innerHTML = '<div class="c-pair">' + (m.suggest === 'later' ? later + now : now + later) + '</div><p class="c-fine">Your board decides what your license covers. This is your plan, not permission.</p>';
      }
      paint(false);
      page.addEventListener('click', function (e) {
        var chip = e.target.closest('.c-chip'), place = e.target.closest('[data-place]');
        if (chip) {
          var field = chip.closest('.c-check').dataset.field, had = !!m.suggest;
          state.guide = G.setMenu(state.guide, GK, m.id, field, chip.dataset.v); save(true); buzz(6);
          chip.parentNode.querySelectorAll('.c-chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x === chip)); });
          paint(!had);
          if (!had && guide().menu.items[at].suggest) page.querySelector('.c-suggest').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        }
        if (place) {
          state.guide = G.setMenu(state.guide, GK, m.id, 'place', place.dataset.place); save(); buzz(12);
          at++; if (at >= items.length) summary(false); else service(false);
        }
      });
    }
    function summary(back) {
      g = guide(); setSegs(layer, items.length, items.length);
      // What the menu changed: her plan with everything she is considering, against the plan she has now.
      var everything = copy(state.guide); everything.menu = everything.menu || {};
      g.menu.items.forEach(function (m) { everything.menu[m.id] = Object.assign({}, everything.menu[m.id], { place: 'now' }); });
      var full = G.build({ answers: state.answers, progress: everything, knowledge: GK, asOf: today() }), x = C.diff(full, g);
      var lines = [];
      if (g.menu.later.length && (x.removed.length || x.paperworkRemoved.length)) lines.push(['<b>Off your list for now:</b> ' + [x.removed.length ? x.removed.length + ' ' + C.plural(x.removed.length, 'step') : '', x.paperworkRemoved.length ? x.paperworkRemoved.length + ' paperwork ' + C.plural(x.paperworkRemoved.length, 'item') : ''].filter(Boolean).join(' and '), 'They come back the day you add ' + g.menu.later.map(function (m) { return m.name.toLowerCase(); }).join(' or ') + '.']);
      else if (g.menu.later.length) lines.push(['<b>Later, not now:</b> ' + esc(g.menu.later.map(function (m) { return m.name; }).join(', ')), 'Nothing extra is on your list for it yet.']);
      lines.push(['<b>Your road is set</b> for ' + esc(g.menu.now.map(function (m) { return m.name.toLowerCase(); }).join(' and ') || 'what you choose next'), 'Steps, paperwork and picks now follow this menu.']);
      if (g.next && g.next.title) lines.push(['<b>Next:</b> ' + esc(g.next.title), 'Waiting for you on your road.']);
      var page = swap(body, '<div class="c-pad c-chosen"><div class="c-chosen-mark">' + candle(true, 'is-hero') + '</div><p class="c-eyebrow">Your launch menu</p><h1>' + (g.menu.now.length ? 'Opening with ' + esc(g.menu.now.map(function (m) { return m.name.toLowerCase(); }).join(' and ')) + '.' : 'Nothing to open with yet.') + '</h1>' +
        '<div class="c-menu-chips">' + g.menu.items.map(function (m, i) { return '<button type="button" class="c-menu-chip' + (m.place === 'later' ? ' is-later' : '') + '" data-edit="' + i + '"><span>' + icon(m.icon) + '</span>' + esc(m.name) + '<small>' + (m.place === 'later' ? 'Later' : 'Opening') + '</small></button>'; }).join('') + '</div>' +
        '<ul class="c-ripple">' + lines.map(function (it, i) { return '<li style="--i:' + i + '"><span class="c-ripple-dot"></span><div><p>' + it[0] + '</p><small>' + esc(it[1]) + '</small></div></li>'; }).join('') + '</ul></div><footer class="c-foot"><button type="button" class="c-btn" data-act="close">See my road</button></footer>', back);
      page.addEventListener('click', function (e) { var edit = e.target.closest('[data-edit]'); if (edit) { at = Number(edit.dataset.edit); service(true); } });
    }
  }

  /* ---------- Money ---------- */
  var BILLS = [['rent', 'Rent'], ['software', 'Software'], ['insurance', 'Insurance'], ['other', 'Everything else']];
  function moneyView() {
    var sim = G.simulate(state.sim), i = sim.inputs, g = guide();
    var picks = [];
    C.shelf(g).forEach(function (s) { if (s.state === 'chosen' && s.option && s.option.price) picks.push(s); });
    var field = function (key, label) { return '<label class="c-bill"><span><i class="c-swatch is-' + key + '"></i>' + label + '</span><span class="c-amount"><b>$</b><input type="text" inputmode="decimal" name="' + key + '" value="' + (i[key] === null ? '' : i[key]) + '" placeholder="—" aria-label="' + label + ' each month, in dollars" autocomplete="off"></span></label>'; };
    var slider = function (key, label, max, step) { return '<div class="c-slide"><div class="c-slide-top"><label for="c-' + key + '">' + label + '</label><span class="c-amount is-big"><b>$</b><input type="text" inputmode="decimal" name="' + key + '" value="' + (i[key] === null ? '' : i[key]) + '" placeholder="—" aria-label="' + label + ', in dollars" autocomplete="off"></span></div><input id="c-' + key + '" type="range" min="0" max="' + max + '" step="' + step + '" value="' + (i[key] === null ? 0 : Math.min(max, i[key])) + '" data-for="' + key + '" style="--f:' + (i[key] === null ? 0 : Math.min(100, i[key] / max * 100)) + '%"></div>'; };
    return '<div class="c-money"><header class="c-head"><p class="c-eyebrow">Money</p><h1>What it takes to stay open.</h1><p class="c-lead">Put in your own numbers. Move one and watch what it does.</p></header>' +
      '<div class="c-live" aria-hidden="true"><span data-out="live"></span></div><div class="c-money-grid"><section class="c-card c-total"><p class="c-eyebrow" data-out="label">Each month</p><p class="c-figure"><span data-out="monthly" data-n="0">$—</span></p><div class="c-stack" data-out="stack" aria-hidden="true"></div><p class="c-muted" data-out="note"></p></section>' +
      '<section class="c-card c-even" data-out="even"></section>' +
      '<section class="c-card"><header class="c-card-head"><h2>Your monthly bills</h2></header>' + BILLS.map(function (b) { return field(b[0], b[1]); }).join('') +
      (picks.length ? '<div class="c-hints"><p class="c-eyebrow">From your choices</p>' + picks.map(function (p) { return '<p><strong>' + esc(p.label) + '</strong> ' + esc(p.option.price) + ' <small>Advertised, checked ' + esc(fmt(p.option.priceCheckedOn, 'long')) + '.</small></p>'; }).join('') + '</div>' : '') + '</section>' +
      '<section class="c-card"><header class="c-card-head"><h2>One treatment</h2></header>' + slider('price', 'What you charge', 600, 5) + slider('variable', 'Supplies it uses', 200, 1) + '</section></div>' +
      '<p class="c-fine">Your numbers only. Nothing here is an estimate from us, and a blank is not counted as zero.</p></div>';
  }
  function paintMoney(first) {
    var root = stage.querySelector('.c-money'); if (!root) return;
    var sim = G.simulate(state.sim), i = sim.inputs, out = function (k) { return root.querySelector('[data-out="' + k + '"]'); };
    var blank = BILLS.filter(function (b) { return i[b[0]] === null; }).length;
    out('label').textContent = sim.complete ? 'Each month' : 'Each month, so far';
    if (blank === BILLS.length) { out('monthly').textContent = '$—'; out('monthly').dataset.n = 0; } else countTo(out('monthly'), Math.round(sim.monthly), money);
    out('stack').innerHTML = C.shares(i).map(function (s) { return '<i class="is-' + s.key + '" style="flex-grow:' + (s.share * 100).toFixed(1) + '"></i>'; }).join('');
    out('stack').classList.toggle('is-empty', sim.monthly <= 0);
    out('note').textContent = sim.monthly <= 0 ? 'Start with your rent. Blank is fine for anything you don’t know yet.' : (blank ? blank + ' ' + C.plural(blank, 'bill') + ' still blank. ' : '') + money(Math.round(sim.annual)) + ' a year.';
    var even = out('even'), p = C.pace(sim.treatments), key = sim.losing ? 'losing' : p ? 'pace' : 'empty';
    if (even.dataset.key !== key || key !== 'pace') {
      even.dataset.key = key;
      even.innerHTML = key === 'losing' ? '<p class="c-eyebrow">To cover it</p><h2>Each treatment costs more than it earns.</h2><p class="c-muted">Raise the price or lower what each one uses.</p>'
        : key === 'pace' ? '<p class="c-eyebrow">To cover it</p><p class="c-figure is-sage"><span data-out="treat" data-n="0">0</span><small>treatments a month</small></p><div class="c-dotgrid" data-out="dots" aria-hidden="true"></div><p class="c-muted" data-out="week"></p>'
          : '<p class="c-eyebrow">To cover it</p><h2>How many treatments keep the lights on?</h2><p class="c-muted">Add a bill and your price, and we’ll show you.</p>';
    }
    if (key === 'pace') {
      countTo(out('treat'), p.month, String);
      var dots = out('dots'), want = Math.min(p.month, 120), have = dots.children.length;
      for (; have < want; have++) dots.appendChild(el('<i style="--d:' + Math.min(have, 30) * 12 + 'ms"></i>'));
      while (dots.children.length > want) dots.lastElementChild.remove();
      dots.classList.toggle('is-many', p.month > 120);
      out('week').textContent = 'About ' + p.week + ' a week. That is before paying yourself, taxes and loan payments.';
    }
    out('live').textContent = sim.monthly > 0 ? money(Math.round(sim.monthly)) + ' a month' + (p ? ' · ' + p.month + ' ' + C.plural(p.month, 'treatment') + ' to cover it' : '') : '';
    if (!first) return;
    var live = root.querySelector('.c-live'), mark = root.querySelector('.c-even');
    if (window.IntersectionObserver) new IntersectionObserver(function (entries) { var e = entries[0]; live.classList.toggle('is-on', !e.isIntersecting && e.boundingClientRect.top < 0 && !!out('live').textContent); }).observe(mark);
  }
  function onMoneyInput(e) {
    var t = e.target, root = stage.querySelector('.c-money'); if (!root || !t.name && !t.dataset.for) return;
    if (t.type === 'range') {
      var input = root.querySelector('input[name="' + t.dataset.for + '"]'); input.value = t.value; t.style.setProperty('--f', (t.value / t.max * 100) + '%');
    } else {
      var clean = t.value.replace(/[^0-9.]/g, ''); if (clean !== t.value) t.value = clean;
      var range = root.querySelector('input[data-for="' + t.name + '"]'); if (range) { range.value = Math.min(range.max, Number(clean) || 0); range.style.setProperty('--f', (range.value / range.max * 100) + '%'); }
    }
    var raw = {}; root.querySelectorAll('input[name]').forEach(function (x) { raw[x.name] = x.value; });
    state.sim = G.simulate(raw).inputs; save(true); paintMoney(false);
  }

  /* ---------- Practice: everything she has decided, in one place ---------- */
  function practiceView() {
    var g = guide(), shelf = C.shelf(g), brand = shelf.find(function (s) { return s.state === 'chosen' && s.palette.length; });
    var p = brand ? brand.palette : ['#FFFDF9', '#E8EEE4', '#C9A05F', '#35332E'];
    var owned = (state.answers.owned || []).map(function (x) { return M ? M.label('owned', x) : x; });
    var chosen = shelf.filter(function (s) { return s.state === 'chosen' || s.state === 'have'; }).length;
    var tile = function (s) {
      var label = { chosen: 'Chosen', have: 'Already in place', open: 'To decide', later: 'Opens later' }[s.state];
      var top = s.state === 'chosen' ? mark(s.option || { palette: s.palette, icon: 'boxes' }) : s.state === 'have' ? '<span class="c-mark is-empty">' + TICK + '</span>' : '<span class="c-marks">' + s.options.slice(0, 3).map(function (o) { return mark(o); }).join('') + '</span>';
      return '<button type="button" class="c-tile is-' + s.state + '" data-act="decide" data-v="' + esc(s.id) + '">' + top + '<strong>' + esc(s.label || s.question + '?') + '</strong><small>' + esc(s.label ? s.question : s.area) + '</small><span class="c-tag ' + (s.state === 'chosen' || s.state === 'have' ? 'is-ok' : s.state === 'open' ? 'is-warn' : '') + '">' + label + '</span></button>';
    };
    var settled = shelf.filter(function (s) { return s.state === 'chosen' || s.state === 'have'; }), ahead = shelf.filter(function (s) { return s.state === 'open' || s.state === 'later'; });
    return '<div class="c-practice"><header class="c-head"><p class="c-eyebrow">Practice</p><h1>Everything in one place.</h1></header>' +
      '<section class="c-sign" style="background:' + esc(p[0]) + ';color:' + esc(p[3]) + '"><p style="color:' + esc(p[2]) + '">' + (brand ? esc(brand.label) : 'Your look arrives with Branding') + '</p><h2>' + esc(g.practiceName || 'Your Practice') + '</h2><i style="color:' + esc(p[2]) + '">AESTHETICS</i><span>' + p.map(function (c) { return '<u style="background:' + esc(c) + '"></u>'; }).join('') + '</span></section>' +
      (settled.length ? '<section class="c-shelf"><header class="c-card-head"><h2>Settled</h2><span>' + chosen + ' of ' + shelf.length + ' choices</span></header><div class="c-tiles">' + settled.map(tile).join('') + '</div></section>' : '') +
      (ahead.length ? '<section class="c-shelf"><header class="c-card-head"><h2>Still to choose</h2><span>We’ll recommend one for each</span></header><div class="c-tiles">' + ahead.map(tile).join('') + '</div></section>' : '') +
      (owned.length ? '<section class="c-card"><header class="c-card-head"><h2>Already yours</h2><span>From your answers</span></header><div class="c-owned">' + owned.map(function (x) { return '<span>' + TICK + esc(x) + '</span>'; }).join('') + '</div></section>' : '') +
      '<a class="c-card c-full" href="/assessment"><div><strong>Calendar, paperwork, inventory and your PDF</strong><span>These live in the working app today. This preview keeps its own copy of your progress.</span></div>' + OUT + '</a></div>';
  }

  /* ---------- small sheets ---------- */
  function dateSheet() {
    var g = guide();
    var layer = openLayer('sheet', 'Opening date', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"><header class="c-sheet-head is-plain"><div><p class="c-eyebrow">Opening day</p><h2>When do you want to open?</h2><p class="c-muted">A date to work toward. Every step is dated back from it, and you can move it whenever life does.</p></div></header><form class="c-date"><label class="c-field"><span>Opening date</span><input type="date" name="value" min="' + g.asOf + '" value="' + esc(g.openingDate) + '" required></label><button type="submit" class="c-btn">Save my date</button></form></div>');
    layer.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      state.guide = G.setBlank(state.guide, GK, 'opening_date', e.target.elements.value.value); save(); close();
    });
  }
  function aboutSheet() {
    var own = ownPlan();
    var real = ['Every word, option, price, step and date comes from the real guide content.', 'Recommendations follow your answers, with the reason shown.', 'Choices, steps, dates and your menu change the plan, and are saved in this browser.', 'The cost numbers are your own. Nothing is estimated.'];
    var mock = ['It keeps its own copy of progress. It does not change your plan in the working app.', '“Ask us to set it up” does not send anything.', 'No sign-in, no saving across devices, no email.', 'Calendar, paperwork, inventory, team and the PDF are not redesigned yet.'];
    var layer = openLayer('sheet', 'About this preview', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"><header class="c-sheet-head is-plain"><div><p class="c-eyebrow">Design preview</p><h2>What is real here, and what is not.</h2><p class="c-muted">' + (state.source === 'plan' ? 'You are looking at a copy of your own plan.' : 'You are looking at Emma, a made-up nurse practitioner in Massachusetts.') + '</p></div></header>' +
      '<div class="c-about"><section><h3>Works for real</h3><ul>' + real.map(function (x) { return '<li>' + TICK + '<span>' + x + '</span></li>'; }).join('') + '</ul></section><section class="is-mock"><h3>Not real yet</h3><ul>' + mock.map(function (x) { return '<li><i></i><span>' + x + '</span></li>'; }).join('') + '</ul></section></div>' +
      '<div class="c-about-actions"><button type="button" class="c-btn is-quiet" data-reset="sample">Start over with Emma</button>' + (own ? '<button type="button" class="c-btn is-quiet" data-reset="plan">Start over with my plan</button>' : '<a class="c-btn is-quiet" href="/assessment">Take the assessment</a>') + '</div></div>');
    layer.addEventListener('click', function (e) {
      var b = e.target.closest('[data-reset]'); if (!b) return;
      state = fresh(b.dataset.reset); lastLit = null; arrived = false; save(); tab = 'today'; close();
    });
  }

  /* ---------- shell ---------- */
  function render() {
    stage.innerHTML = tab === 'money' ? moneyView() : tab === 'practice' ? practiceView() : todayView();
    doc.dataset.tab = tab;
    if (tab === 'money') paintMoney(true);
    if (tab === 'today' && !arrived) after(1700, function () { arrived = true; var s = stage.querySelector('.c-scene'); if (s) s.classList.add('is-settled'); });
    document.querySelectorAll('.c-nav button').forEach(function (b) { if (b.dataset.v === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    movePill();
  }
  function refresh() { if (tab === 'money') return; var y = window.scrollY; render(); window.scrollTo(0, y); }
  function movePill() {
    var nav = document.querySelector('.c-nav'), on = nav.querySelector('[aria-current]'); if (!on) return;
    nav.style.setProperty('--x', on.offsetLeft + 'px'); nav.style.setProperty('--w', on.offsetWidth + 'px');
  }
  function show(next) {
    if (next === tab) { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    var run = function () { tab = next; render(); window.scrollTo(0, 0); };
    if (document.startViewTransition && !reduce) document.startViewTransition(run); else run();
  }
  var ACTIONS = {
    tab: function (v) { show(v); },
    close: function () { close(); },
    about: aboutSheet,
    date: dateSheet,
    menu: menuFlow,
    decide: function (v) { decisionFlow(v); },
    steps: function (v) { var p = v.split('|'); stepFlow(p[0], p[1]); },
    stair: function (v) { if (v === 'menu') menuFlow(); else areaSheet(v); },
    'open-area': function (v) { state.guide = G.openArea(state.guide, GK, v, today()); save(); var top = stack[stack.length - 1]; if (top && top._render) top._render(); },
    sky: function () { var now = stage.querySelector('.c-scene').dataset.sky; state.sky = now === 'dusk' ? 'day' : 'dusk'; save(true); var run = function () { arrived = true; render(); }; if (document.startViewTransition && !reduce) document.startViewTransition(run); else run(); }
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    var fn = ACTIONS[t.dataset.act]; if (fn) { e.preventDefault(); fn(t.dataset.v || ''); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-act]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  stage.addEventListener('input', onMoneyInput);
  window.addEventListener('resize', movePill);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  history.replaceState({ layer: 0 }, '');
  save(true);
  render();
})();
