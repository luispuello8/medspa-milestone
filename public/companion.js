/* Medspa Milestone companion (V2). It works on her real saved plan through the guide
   engine (MMGuide): one plan, shared with the assessment, the PDF and the rest of the app.
   With no plan it opens on Emma, a made-up example. See docs/companion-v2.md. */
(async function () {
  'use strict';
  var G = window.MMGuide, GK = window.MMGuideKnowledge, C = window.MMCompanion, INV = window.MMInventory;
  var PLAN_KEY = 'mm-launch-preview-v2', SAMPLE_KEY = 'mm-companion-sample-v2', UI_KEY = 'mm-companion-ui-v1';
  /* Build 208: the sales page demo (companion/demo-mode.js) keeps its own copy of the example and its own notes, so
     a visitor who tries it and then buys still starts her plan and Ember's tour from the beginning. */
  if (window.MMDemo) { SAMPLE_KEY = 'mm-companion-demo-v1'; UI_KEY = 'mm-companion-demo-ui-v1'; }
  var stage = document.getElementById('stage'), layers = document.getElementById('layers'), savedEl = document.getElementById('saved');
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tab = 'today', stack = [], lastLit = null, arrived = false, volatile = false, real = false;
  /* What she did since she opened the app, for the "that is enough for now" summary. */
  var session = { decisions: [], steps: [], records: [] };

  /* ---------- small helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  /* Build 251 (Lu, December 13: "nice + button nice gui saying start a service", "needs to feel on brand"): the card a tab
     shows before it has anything to show. One picture, one line on top, a title, one sentence, the three steps from a
     service to her profit (Service, Price & time, Profit) with hers marked, and one button. My Menu and Profits use it,
     so the path reads the same on both. o: {id, art, eyebrow, title, text, step (1 to 3), button (markup)}.
     Styles: companion/start-card.css. */
  function startCard(o) {
    var now = o.step || 1;
    var steps = ['Service', 'Price & time', 'Profit'].map(function (label, i) {
      var n = i + 1, state = n < now ? 'done' : n === now ? 'now' : 'next';
      return '<li class="is-' + state + '"' + (state === 'now' ? ' aria-current="step"' : '') + '><span aria-hidden="true">' + (state === 'done' ? '\u2713' : n) + '</span>' + esc(label) + '</li>';
    }).join('');
    return '<section class="mm-start" aria-labelledby="' + esc(o.id) + '"><div class="mm-start-in"><div class="mm-start-art"><img src="' + esc(o.art) + '" alt="" decoding="async"></div>' +
      '<div class="mm-start-body"><span class="mm-start-eyebrow">' + esc(o.eyebrow) + '</span><h2 id="' + esc(o.id) + '">' + esc(o.title) + '</h2><p>' + esc(o.text) + '</p>' +
      '<ol class="mm-start-steps" aria-label="Three steps to your profit">' + steps + '</ol>' + (o.button || '') + '</div></div></section>';
  }
  // The start card's + button: a gold plus, then the words.
  function startButton(words, attrs) { return '<button type="button" class="mm-start-btn" ' + attrs + '><span class="mm-start-plus" aria-hidden="true">+</span> ' + esc(words) + '</button>'; }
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

  /* Line drawings in the brand rose. No stock photos: we only show what we can stand behind. */
  var ART = {
    bed: '<path d="M12 40h50a4 4 0 0 1 4 4v2H12z"/><path d="M12 44 6 34"/><path d="M6 34l-2 2"/><path d="M34 46v10h14V46"/><path d="M28 60h26"/><path d="M22 46v6M60 46v6"/><path d="M8 64h64" class="a-soft"/>',
    lamp: '<path d="M40 66V34"/><path d="M30 66h20"/><path d="M40 34 54 22"/><ellipse cx="58" cy="19" rx="9" ry="6"/><ellipse cx="58" cy="19" rx="4.5" ry="3" class="a-soft"/><path d="M52 27l-3 6M64 27l3 6" class="a-soft"/>',
    stool: '<ellipse cx="40" cy="34" rx="16" ry="5"/><path d="M40 39v15"/><path d="M26 62l14-8 14 8"/><circle cx="25" cy="64" r="2"/><circle cx="55" cy="64" r="2"/><circle cx="40" cy="62" r="2"/>',
    trolley: '<rect x="24" y="22" width="32" height="38" rx="3"/><path d="M24 36h32M24 48h32"/><circle cx="28" cy="64" r="2.5"/><circle cx="52" cy="64" r="2.5"/><path d="M30 22v-6h4v6M38 22v-8h4v8M47 22v-5h3v5" class="a-soft"/>',
    cabinet: '<rect x="20" y="16" width="40" height="48" rx="3"/><path d="M40 16v48"/><path d="M36 38v4M44 38v4"/><path d="M24 64v3M56 64v3"/>',
    linens: '<rect x="18" y="48" width="44" height="10" rx="4"/><rect x="21" y="38" width="38" height="10" rx="4"/><rect x="24" y="28" width="32" height="10" rx="4"/><path d="M30 33h20" class="a-soft"/>',
    bottles: '<path d="M22 64V36a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v28z"/><path d="M26 32v-6h4v6M24 26h10"/><path d="M38 64V30a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v34z"/><path d="M42 25v-7h4v7M46 18h6"/><path d="M54 64V44h8v20z"/><path d="M56 44v-5h4v5"/><path d="M38 42h12" class="a-soft"/>',
    pen: '<path d="M22 58 50 30a5 5 0 0 1 7 0l1 1a5 5 0 0 1 0 7L30 66z"/><path d="M22 58l-6 6M18 60l2 2"/><path d="M44 36l8 8" class="a-soft"/><circle cx="60" cy="22" r="1.5"/><circle cx="64" cy="28" r="1"/>',
    calendar: '<rect x="16" y="20" width="48" height="42" rx="5"/><path d="M16 32h48M28 15v9M52 15v9"/><path d="M26 42h6M37 42h6M48 42h6M26 51h6M37 51h6" class="a-soft"/><path d="M47 50l3 3 6-6"/>',
    chart: '<rect x="20" y="18" width="40" height="48" rx="4"/><path d="M32 18v-4h16v4"/><path d="M28 32h24M28 41h24M28 50h14" class="a-soft"/><path d="M46 52l4 4 8-9"/>',
    mail: '<rect x="14" y="24" width="52" height="34" rx="4"/><path d="M15 27l25 18 25-18"/><path d="M15 56l18-14M65 56 47 42" class="a-soft"/>',
    ledger: '<path d="M40 26c-6-5-16-6-24-4v38c8-2 18-1 24 4 6-5 16-6 24-4V22c-8-2-18-1-24 4z"/><path d="M40 26v38"/><path d="M22 32h12M22 40h12M46 32h12M46 40h12" class="a-soft"/>',
    machine: '<rect x="28" y="16" width="26" height="16" rx="3"/><path d="M32 32h18v24H32z"/><path d="M30 56h22"/><circle cx="34" cy="62" r="2.5"/><circle cx="48" cy="62" r="2.5"/><path d="M50 40c10 0 12 8 12 14" class="a-soft"/><path d="M60 54l4 6"/>',
    panel: '<path d="M18 30c10-10 34-10 44 0"/><path d="M22 36c8-8 28-8 36 0"/><circle cx="30" cy="28" r="1.4"/><circle cx="40" cy="25" r="1.4"/><circle cx="50" cy="28" r="1.4"/><path d="M40 34v26M30 64h20"/>',
    room: '<rect x="14" y="16" width="22" height="26" rx="11"/><path d="M25 16v26M14 30h22" class="a-soft"/><path d="M34 52h32a3 3 0 0 1 3 3v1H34z"/><path d="M34 55l-5-6"/><path d="M42 56v8M62 56v8"/><path d="M14 64h56"/><path d="M60 46c0-8 4-12 8-14-1 6-3 10-8 14zM60 46c-2-6-6-8-10-8 2 4 5 7 10 8z" class="a-soft"/>',
    coins: '<ellipse cx="34" cy="56" rx="14" ry="5"/><path d="M20 56v-6c0 3 6 5 14 5s14-2 14-5v6"/><path d="M20 50v-6c0 3 6 5 14 5s14-2 14-5v6"/><ellipse cx="34" cy="44" rx="14" ry="5"/><path d="M56 18q1.5 7 8 9-6.5 2-8 9-1.5-7-8-9 6.5-2 8-9z" class="a-gold"/>',
    menu: '<rect x="20" y="14" width="40" height="52" rx="5"/><path d="M30 28h20" class="a-soft"/><circle cx="31" cy="40" r="3"/><path d="M38 40h12"/><circle cx="31" cy="52" r="3"/><path d="M38 52h12"/>',
    compass: '<circle cx="40" cy="40" r="22"/><path d="M48 32l-5 11-11 5 5-11z"/><circle cx="40" cy="40" r="1.5"/><path d="M40 14v4M40 62v4M14 40h4M62 40h4" class="a-soft"/>',
    step: '<path d="M12 62h14V50h14V38h14V26h14"/><path d="M62 10q1.5 7 8 9-6.5 2-8 9-1.5-7-8-9 6.5-2 8-9z" class="a-gold"/><rect x="44" y="30" width="5" height="8" rx="1"/><path d="M46.5 30v-3" class="a-soft"/>'
  };
  function art(name) { return '<svg class="c-art" viewBox="0 0 80 80" aria-hidden="true"><circle class="a-bg" cx="40" cy="42" r="30"/>' + (ART[name] || ART.room) + '</svg>'; }
  var STAR = '<svg class="t-starmark" viewBox="0 0 40 64" aria-hidden="true"><circle class="t-star-orb" cx="20" cy="30" r="16"/><path d="M20 16q2 10 12 14-10 2-12 14-2-12-12-14 10-4 12-14z"/></svg>';

  /* ---------- pictures of real things: a product photo or a company mark, always with a fallback ---------- */
  var LOCAL_MARK = { 'Aesthetic Record': LOGOS.ar, GlossGenius: LOGOS.gg, Square: LOGOS.square, 'Google Workspace': LOGOS.google, 'Microsoft 365': LOGOS.microsoft, Mangomint: '<img src="/images/brands/mangomint.png" alt="" width="40" height="40" decoding="async">', Vagaro: '<img src="/images/brands/vagaro.png" alt="" width="40" height="40" decoding="async">' };
  function initials(name) { return String(name || '').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase(); }
  /* A company's own mark. Initials sit underneath, so a blocked image never leaves a hole. */
  function vmark(rec, cls) {
    if (!rec) return '';
    var local = LOCAL_MARK[rec.vendor];
    return '<span class="a-mark ' + (cls || '') + '" title="' + esc(rec.vendor) + '">' + (local || '<b aria-hidden="true">' + esc(initials(rec.vendor)) + '</b>') + '</span>';
  }
  /* Our own pictures, one per kind of item (a manual bed, a stack of linens), never a maker's photo.
     To add one: put the file in public/images/items and list it here. The link beside it goes to the real product. */
  var PICTURES = {
    'bed-manual':'/images/items/bed.webp', 'bed-electric':'/images/items/bed.webp',
    'task-light':'/images/items/task-light.webp', stool:'/images/items/stool.webp',
    linens:'/images/items/linens.webp', trolley:'/images/items/trolley.webp', storage:'/images/items/storage.webp'
  };
  var CAT_PIC = { 'Task lighting': 'task-light', 'Practitioner stools': 'stool', 'Storage trolleys': 'trolley', 'Closed storage': 'storage', 'Linens and covers': 'linens', 'Medical microneedling': 'microneedling-device', 'Hydro facial systems': 'hydro-machine', 'Branded facial systems': 'hydro-machine', 'Facial equipment': 'facial-machine', 'LED therapy': 'led-panel' };
  var ART_PIC = { bed: 'bed-manual', lamp: 'task-light', stool: 'stool', trolley: 'trolley', cabinet: 'storage', linens: 'linens', bottles: 'skincare', pen: 'microneedling-device', machine: 'facial-machine', panel: 'led-panel' };
  /* Which picture stands for a record: equipment has one, software does not (it shows the company's mark). */
  function picKey(rec) { if (!rec) return ''; if (rec.category === 'Treatment furniture') return /electric/i.test(rec.product) ? 'bed-electric' : 'bed-manual'; return CAT_PIC[rec.category] || ''; }
  function pic(rec) { return PICTURES[picKey(rec)] || ''; }
  function picOf(rec, artName) { return pic(rec) || (!rec || picKey(rec) ? PICTURES[ART_PIC[artName]] || '' : ''); }
  /* The drawn silhouette is always there first: it is the loading state and the fallback,
     so there is never an empty box or a stuck spinner. */
  function photo(rec, artName, cls) {
    var src = picOf(rec, artName), has = !!src;
    return '<span class="a-photo ' + (has ? 'is-loading ' : 'is-art ') + (cls || '') + '">' + art(artName) + (has ? '<img src="' + esc(src) + '" alt="AI-generated example of this kind of item" loading="lazy" decoding="async" data-asset>' : '') + '</span>';
  }
  document.addEventListener('load', function (e) { var t = e.target; if (t && t.matches && t.matches('img[data-asset]')) { t.parentNode.classList.remove('is-loading'); t.parentNode.classList.add('is-loaded'); } }, true);
  document.addEventListener('error', function (e) { var t = e.target; if (t && t.matches && t.matches('img[data-asset]')) { var p = t.parentNode; t.remove(); p.classList.remove('is-loading'); } }, true);

  /* ---------- state: her real saved plan, or the sample ---------- */
  function readPlan() {
    try { var p = JSON.parse(localStorage.getItem(PLAN_KEY)); if (p && p.v === 1 && !p.sample && (p.phase === 'workspace' || p.phase === 'result') && p.answers && p.answers.role && p.work) return p; } catch (e) { volatile = true; }
    return null;
  }
  function begin(s) {
    s.guide = G.begin(s.guide, today());
    if (!s.guide.openingDate && G.isDate(s.answers.target) && s.answers.target >= today()) s.guide.openingDate = s.answers.target;
    s.sim = s.sim && typeof s.sim === 'object' ? s.sim : {};
    s.inventory = Array.isArray(s.inventory) ? s.inventory : [];
    s.team = Array.isArray(s.team) ? s.team.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 8) : [];
    return s;
  }
  function sample() { var s = C.sample(today(), G.addDays); return begin({ firstName: s.firstName, answers: s.answers, guide: s.guide, sim: {}, inventory: [] }); }
  function load() {
    var p = window.MMDemo || /[?&]sample=1(?:&|$)/.test(location.search) ? null : readPlan();
    if (p) { real = true; return begin({ firstName: typeof p.firstName === 'string' ? p.firstName.slice(0, 60) : '', answers: p.answers, guide: p.work.guide, sim: p.work.sim, inventory: p.work.inventory, team: p.work.team }); }
    try { var s = JSON.parse(localStorage.getItem(SAMPLE_KEY)); if (s && s.answers && s.guide) return begin(s); } catch (e) { volatile = true; }
    return sample();
  }
  // A session, never a local name or matching profile, selects the practice.
  var account = null;
  if (!window.MMDemo && new URLSearchParams(location.search).get('account') === '1') {
    try {
      var response = await planApi('GET');
      if (response.status !== 200 || !response.body.snapshot || response.body.snapshot.onboarding) {
        location.replace('/account'); return;
      }
      account = response.body;
      PLAN_KEY += ':' + account.planId;
      UI_KEY += ':' + account.planId;
      var cached = readPlan();
      if (!cached || (!cached.pending && cached.revision !== account.revision)) {
        localStorage.setItem(PLAN_KEY, JSON.stringify(Object.assign({}, account.snapshot,
          {v:1, phase:'workspace', revision:account.revision})));
      }
      window.addEventListener('pageshow', function (event) { if (event.persisted) location.reload(); });
    } catch (err) { stage.textContent='Your account could not open. Allow site storage, then reload to try again.'; return; }
  }
  var state = load();
  var guideEntry = /[?&]from=(assessment|guide)(?:&|$)/.test(location.search);
  if (!real && !new URLSearchParams(location.search).has('sample')) { location.replace('/assessment'); return; }
  if (guideEntry && !real) { location.replace('/assessment'); return; }
  if (guideEntry) tab = 'openingGuide';
  var ui = (function () { try { var u = JSON.parse(localStorage.getItem(UI_KEY)); if (u && typeof u === 'object') return { resume: u.resume && typeof u.resume === 'object' ? u.resume : {}, kept: u.kept && typeof u.kept === 'object' ? u.kept : {}, swiped: !!u.swiped, sky: u.sky === 'day' || u.sky === 'dusk' ? u.sky : '' }; } catch (e) { /* first visit */ } return { resume: {}, kept: {}, swiped: false, sky: '' }; })();
  function saveUi() { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* not essential */ } }
  if (account && !ui.kept.tour) { ui.kept.tour="off|"; saveUi(); }
  var savedTimer = 0;
  /* Her plan is one saved object shared with the rest of the app. Read the latest copy,
     change only what the companion owns, and write it back. */
  /* A newer version of the app saved this plan, in another tab or after an update. This copy does not know
     everything in it, so it writes nothing over it and asks her to reload. */
  var outdatedTold = false, changedInAnotherTab = false;
  function outdated() {
    if(online?.role==="advisor"){toast("This practice is read-only.");return true;}
    var newer = false;
    try { var p = real ? readPlan() : null; newer = !!(G.newer && ((p && p.work && G.newer(p.work.guide)) || G.newer(state.guide))); } catch (e) { newer = false; }
    if (newer && !outdatedTold) { outdatedTold = true; toast('Your plan was saved by a newer version. Reload to keep working.', 'Reload', function () { location.reload(); }); }
    if (changedInAnotherTab && !newer) toast('This plan changed in another tab. Reload before saving.', 'Reload', function () { location.reload(); });
    return newer || changedInAnotherTab;
  }
  /* Her first name, when she gives it in the companion (Candle 00, Build 175), is kept where the assessment keeps it:
     at the top of her plan on this device. Only a name she typed here is written. */
  var ownName = '';
  function named(p) { if (account && online.state === 'on') p.pending=true; if (ownName) p.firstName = ownName; return p; }
  function save(quiet) {
    if (outdated()) return;
    if(state.guide?.vision?.savedOn || state.guide?.ext?.inventory)state.guide=G.syncOpeningInventory(engineInput());
    try {
      if (real) { var p = readPlan(); if (p) { p.work.guide = state.guide; p.work.sim = state.sim; p.work.inventory = state.inventory; p.work.team = state.team; localStorage.setItem(PLAN_KEY, JSON.stringify(named(p))); } else volatile = true; }
      else localStorage.setItem(SAMPLE_KEY, JSON.stringify(state));
    } catch (e) { volatile = true; }
    queueOnline();
    if (quiet) return;
    savedEl.textContent = volatile ? 'Not saved on this device' : 'Saved';
    savedEl.classList.add('is-on');
    clearTimeout(savedTimer); savedTimer = setTimeout(function () { savedEl.classList.remove('is-on'); }, 1400);
  }
  /* `sim` is what she typed into the earlier simulator (rent, insurance, other costs, supplies per visit, expected sales). It is
     passed along so the connected engine's Money reads (guide.money.monthly, guide.money.visit) start from her own numbers and
     never ask twice. The engine only reads it. */
  function currentAnswers() { return G.foundationAnswers(state.answers,state.guide,GK); }
  function engineInput() { return { answers: state.answers, progress: state.guide, knowledge: GK, asOf: today(), sim: state.sim, legacyShelf:state.inventory }; }
  function guide() {
    if(state.guide?.vision?.savedOn && !state.guide.ext?.inventory && !G.newer(state.guide)){
      state.guide=G.syncOpeningInventory(engineInput());
    }
    return G.build(engineInput());
  }
  /* A small picture for a row: our own picture of the item, the company's mark for software, or the drawing. */
  function thumb(rec, artName, cls) { return picOf(rec, artName) ? photo(rec, artName, cls || 'is-thumb') : rec && !picKey(rec) ? vmark(rec, cls === 'is-fill' ? 'is-fill' : '') : cls === 'is-fill' ? art(artName) : '<span class="a-photo is-art is-thumb">' + art(artName) + '</span>'; }
  function areaOf(g, id) { return g.areas.find(function (a) { return a.id === id; }); }
  function decisionOf(g, id) { var found = null; g.areas.some(function (a) { found = a.decisions.find(function (d) { return d.id === id; }); return !!found; }); return found; }
  function needOf(g, id) { return g.shop.needs.find(function (n) { return n.id === id; }) || null; }
  function dueText(item) { return (item.overdue ? 'was due ' : 'due ') + fmt(item.due); }
  function money2(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function lower(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function bare(label) { return String(label || '').replace(/^(A|An|The) /i, ''); }

  /* ---------- words shared by every screen ---------- */
  var STATUS = { open: 'To choose', researching: 'In your plan', awaiting: 'Waiting on a quote', quoted: 'Quoted', ordered: 'Ordered', received: 'Received', owned: 'Already yours', deferred: 'For later', dropped: 'Not needed', waits: 'Waits on your menu' };
  function inHand(n) { return n.state === 'owned' || n.state === 'ordered' || n.state === 'received'; }
  function inPlan(n) { return n.state === 'researching' || n.state === 'awaiting' || n.state === 'quoted'; }
  function plannable(shop) { return shop.needs.filter(function (n) { return n.state !== 'waits' && n.state !== 'dropped' && n.tier !== 'later'; }); }
  function weeksText(g) { return g.weeksToOpening === 0 ? 'this week' : g.weeksToOpening + ' ' + C.plural(g.weeksToOpening, 'week') + ' away'; }
  function serviceWords(shop) {
    var names = { skin: 'facials', micro: 'microneedling' }, now = shop.services.now.map(function (s) { return names[s] || s; });
    return now.length ? now.join(' and ') : 'your services';
  }
  /* What she is about to do, said plainly, never a generic label. */
  function stepCta(s, need) {
    var a = s.assist || {};
    if (a.stage === 'quote' && need && need.state === 'awaiting') return 'Record my delivered quote';
    if (a.stage === 'quote') return a.message ? (a.to === 'The supplier' ? 'Prepare my supplier inquiry' : 'Prepare my quote request') : 'Record my quote';
    if (a.stage === 'order') return 'Record my order';
    if (a.stage === 'receive') return 'Record my delivery';
    if (a.stage === 'own') return 'Check what I already own';
    if (a.view === 'owned') return 'Mark what I already own';
    if (a.view === 'missing') return 'See what is still open';
    if (a.message) return 'Prepare my message to ' + lower(a.to);
    return s.title;
  }
  var DECIDE = { 'dec:biz-help': 'Choose who helps me set up', 'dec:space-type': 'Compare kinds of space', 'dec:email': 'Compare my email options', 'dec:booking': 'Compare my software options', 'dec:brand-feel': 'Choose how my practice feels', 'dec:logo': 'Decide on my logo', 'dec:skincare': 'Compare skincare lines', 'dec:room-buy': 'Decide how to furnish my room', 'dec:bed': 'Compare treatment beds' };
  function decideCta(d) { return DECIDE[d.id] || 'Decide: ' + d.title; }
  function nextCta(n) { if (!n) return ''; if (n.kind === 'menu') return 'Build my vision'; if (n.kind === 'decision') return decideCta(n); var s = null; guide().areas.some(function (a) { s = a.steps.find(function (x) { return x.id === n.id; }); return !!s; }); return s ? stepCta(s) : n.title; }

  /* Things worth her attention, each one computed from her own plan. Never filler. */
  function insights(g) {
    var out = [], b = g.money;
    if (g.timing.status === 'tight') {
      var open = g.areas.filter(function (a) { return !a.done && a.id !== 'opening'; }).map(function (a) { return a.name; });
      out.push({ tone: 'warn', title: 'Your opening date may need to move', text: 'Still open: ' + open.join(', ') + '. At about two weeks each, that runs past ' + fmt(g.openingDate, 'long') + '.', act: 'tab', v: 'journey' });
    }
    b.late.forEach(function (n) { out.push({ tone: 'warn', title: 'Your ' + lower(n.title) + ' arrives after your opening date', text: 'Expected ' + fmt(n.buy.eta, 'long') + '. Ask the supplier for an earlier date, or move your opening day.', act: 'need', v: n.id }); });
    b.overlaps.forEach(function (o) {
      out.push({ tone: 'warn', title: 'You may be paying twice for booking', text: o.keep.product.record.vendor + ' lists booking and payments, and so ' + (o.drop.length === 1 ? 'does ' : 'do ') + o.drop.map(function (n) { return n.name; }).join(' and ') + '. Check before you sign up for both. ' + money(o.monthly) + ' a month is at stake.', act: 'need', v: o.drop[0].id });
    });
    if (b.unpriced.length) out.push({ tone: 'info', title: b.unpriced.length + ' ' + C.plural(b.unpriced.length, 'item') + ' in your plan ' + (b.unpriced.length === 1 ? 'needs' : 'need') + ' a quote', text: b.unpriced.map(function (n) { return n.name || n.title; }).join(', ') + '. We wrote the request for you. Your budget stays incomplete until the price comes back.', act: 'need', v: b.unpriced[0].id });
    if (b.promo > 0) out.push({ tone: 'save', title: 'Promotions could save you ' + money(b.promo), text: 'We budget at the regular price. If a promotion is still on when you buy, the difference stays with you.', act: 'tab', v: 'money' });
    var cs = g.complySummary, todo = cs ? cs.total - cs.onFile : 0;
    if (todo > 0 && g.menu.done) out.push({ tone: 'info', title: todo + ' ' + C.plural(todo, 'requirement') + ' still to confirm', text: 'Licenses, insurance and agreements only your board, insurer or adviser can confirm. Preparing your plan is not permission to open.', act: 'requirements', v: '' });
    return out;
  }
  function insightRow(x) {
    return '<button type="button" class="t-insight is-' + x.tone + '" data-act="' + x.act + '" data-v="' + esc(x.v) + '"><span class="t-insight-mark" aria-hidden="true">' + (x.tone === 'save' ? '<svg viewBox="0 0 24 24"><path d="M12 3v18M16.5 7.5c-.7-1.4-2.3-2.2-4.3-2.2-2.5 0-4.2 1.3-4.2 3.1 0 4.4 8.8 2 8.8 6.6 0 1.9-1.9 3.3-4.6 3.3-2.1 0-3.8-.9-4.6-2.4"/></svg>' : x.tone === 'warn' ? '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/></svg>' : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>') + '</span><span class="c-row-main"><strong>' + esc(x.title) + '</strong><small>' + esc(x.text) + '</small></span>' + CHEV + '</button>';
  }

  /* ---------- Today: what she needs to know, and what we prepared ---------- */
  function todayView() {
    return window.MMConnected.today(guide(), C.greeting(new Date().getHours()));
  }
  /* One honest sentence about where she is. */
  function companionLine(g, r) {
    if (!g.next) return 'Every candle is lit. Your plan is prepared.';
    if (g.next.kind === 'menu') return 'Let’s decide what you’ll open with. Everything else follows from it.';
    if (g.money.late.length) return 'One delivery is due after your opening date. Let’s look at it.';
    if (g.money.overlaps.length) return 'You’re moving well. One thing in your plan may cost you twice.';
    var a = g.next.areaId ? areaOf(g, g.next.areaId) : null;
    var WHERE = { business: 'your business setup', space: 'your space', digital: 'your digital setup', branding: 'your brand', suppliers: 'your suppliers', room: 'your room', opening: 'opening day' }, left = r.total - r.lit;
    return a ? 'You’re working on ' + (WHERE[a.id] || a.name.toLowerCase()) + '. ' + C.word(left) + ' ' + C.plural(left, 'candle') + ' to go.' : C.headline(g, r);
  }
  function nextPrep(g, n) {
    if (n.kind === 'menu') return { art: 'menu', kicker: 'Your next move', title: 'Build your vision', text: 'Choose the services, brands and equipment you picture for opening day.', meta: nextCta(n), act: 'menu', v: '' };
    if (n.kind === 'decision') {
      var d = decisionOf(g, n.id), withPhoto = d && d.options.find(function (o) { return o.product && pic(o.product.record); });
      return { art: 'compass', photo: withPhoto ? photo(withPhoto.product.record, 'bed', 'is-thumb') : '', kicker: 'Your next decision', title: n.title, text: d && d.options.length ? 'We narrowed it to ' + C.word(d.options.length).toLowerCase() + ' good options' + (d.options.some(function (o) { return o.pick; }) ? ' and picked one for you, with the reason.' : ', with real prices where we have checked them.') : 'We’ll recommend one and show you why.', meta: nextCta(n), act: 'decide', v: n.id };
    }
    var s = areaOf(g, n.areaId).steps.find(function (x) { return x.id === n.id; }), a = s && s.assist;
    return { art: a && a.message ? 'mail' : 'step', kicker: 'Your next step · ' + n.minutes + ' min', title: n.title, text: a && a.message ? 'We wrote the message to ' + lower(a.to) + ' for you. Send it, then record what comes back.' : n.why || 'One small step, with exactly how to do it.', meta: nextCta(n), act: 'steps', v: n.areaId + '|' + n.id };
  }

  /* ---------- Journey: the road itself ---------- */
  function sceneBlock(g, r, page) {
    var dateLabel = g.openingAssumed ? 'Set your opening date' : 'Target: ' + fmt(g.openingDate, 'long');
    return window.MMCompanionRoad.render(r, g.next ? nextPrep(g, g.next) : null, { page: page || 'journey', dateLabel: dateLabel });
  }
  function journeyView() {
    var g = guide(), r = C.road(g);
    var miles = C.ahead(g, 5), t = g.timing;
    var path = '<section class="c-card c-path"><header class="c-card-head"><h2>Milestones ahead</h2>' + (t.status === 'none' ? '' : '<span class="c-tag ' + (t.status === 'tight' ? 'is-warn' : 'is-ok') + '">' + (t.status === 'tight' ? 'Date at risk' : 'On track') + '</span>') + '</header>' +
      (miles.length ? '<ol class="c-miles">' + miles.map(function (m, i) {
        var a = areaOf(g, m.id), sub = m.kind === 'opening' ? weeksText(g) : a && a.review ? 'Needs another look' : m.locked ? 'Opens after the stretch before it' : m.done + ' of ' + m.total + ' done';
        return '<li><button type="button" class="c-mile is-' + m.kind + (i === 0 ? ' is-first' : '') + (m.locked ? ' is-locked' : '') + '" data-act="stair" data-v="' + esc(m.id) + '"><span class="c-mile-node" aria-hidden="true"></span><span class="c-row-main"><strong>' + esc(m.name) + '</strong><small>' + esc(sub) + '</small></span><time datetime="' + esc(m.date) + '">' + esc(fmt(m.date, 'short')) + '</time>' + CHEV + '</button></li>';
      }).join('') + '</ol>' : '') + (t.status === 'tight' ? '<p class="c-path-note">' + esc(t.text) + '</p>' : '') + '</section>';
    var groups = C.shelfByArea(g), all = C.shelf(g);
    var label = { chosen: 'Chosen', have: 'In place', open: 'To decide', later: 'Later' };
    var choices = '<section class="c-card c-choices"><header class="c-card-head"><h2>Your decisions</h2><span>' + all.filter(function (s) { return s.state === 'chosen' || s.state === 'have'; }).length + ' of ' + all.length + ' settled</span></header>' + groups.map(function (gr) {
      return '<p class="c-choices-area">' + esc(gr.area) + '</p>' + gr.items.map(function (s) {
        var settled = s.state === 'chosen' || s.state === 'have';
        return '<button type="button" class="c-pick-row is-' + s.state + '" data-act="decide" data-v="' + esc(s.id) + '"><span class="c-row-main"><strong>' + esc(s.label || s.question + '?') + '</strong>' + (s.label ? '<small>' + esc(s.question) + '</small>' : '') + '</span><span class="c-tag ' + (settled ? 'is-ok' : s.state === 'open' ? 'is-rose' : '') + '">' + label[s.state] + '</span>' + CHEV + '</button>';
      }).join('');
    }).join('') + '</section>';
    return '<div class="c-today mm-shell-page mm-shell-journey">' + sceneBlock(g, r, 'journey') + window.MMWeekDesk.card(host,g) + '<div class="c-col">' + path + choices + '</div></div>';
  }
  function card(eyebrow, title, text, cta, action, value) {
    return '<section class="c-card c-next"><p class="c-eyebrow">' + esc(eyebrow) + '</p><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (cta ? '<button type="button" class="c-btn" data-act="' + action + '" data-v="' + esc(value || '') + '">' + esc(cta) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>' : '') + '</section>';
  }

  /* ---------- an area: one stretch of the road, as a sheet ---------- */
  function areaSheet(id) {
    var layer = openLayer('sheet', 'Area', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"></div>');
    layer._render = function () {
      var g = guide(), a = areaOf(g, id); if (!a) return;
      var rows = [], used = Object.create(null), firstOpen = '';
      function stepRow(s) {
        used[s.id] = true;
        if (!s.done && !firstOpen) firstOpen = s.id;
        var n = s.assist && s.assist.need ? needOf(g, s.assist.need) : null;
        var sub = s.done ? (s.fromAssessment ? 'From your answers' : s.assist && s.assist.stage && n ? STATUS[n.state] + (n.cost.value !== null && n.cost.kind !== 'listed' ? ' · ' + money2(n.cost.value) : '') : 'Done') : s.minutes + ' min · ' + dueText(s) + (s.who ? ' · ' + s.who : s.assist && s.assist.message ? ' · message ready' : '');
        return '<button type="button" class="c-line-row' + (s.done ? ' is-done' : '') + (s.id === firstOpen ? ' is-here' : '') + '" data-act="steps" data-v="' + esc(a.id + '|' + s.id) + '"><span class="c-node">' + (s.done ? TICK : '') + '</span><span class="c-row-main"><strong>' + esc(s.title) + '</strong><small>' + esc(sub) + '</small></span>' + CHEV + '</button>';
      }
      a.decisions.forEach(function (d) {
        var made = d.status !== 'open';
        rows.push('<button type="button" class="c-line-row is-decision' + (made ? ' is-done' : '') + '" data-act="decide" data-v="' + esc(d.id) + '"><span class="c-node">' + (made ? TICK : '') + '</span><span class="c-row-main"><strong>' + esc(made && d.chosen ? d.chosen.label : d.title) + '</strong><small>' + (d.status === 'made' ? 'You chose this · change' : d.status === 'settled' ? 'Already in place · review' : 'A decision · ' + esc(dueText(d))) + '</small></span>' + CHEV + '</button>');
        a.steps.filter(function (s) { return s.decisionId === d.id && !s.canWait; }).forEach(function (s) { rows.push(stepRow(s)); });
      });
      a.steps.filter(function (s) { return !used[s.id] && !s.canWait; }).forEach(function (s) { rows.push(stepRow(s)); });
      var wait = a.steps.filter(function (s) { return s.canWait && !s.done; }).map(function (s) { return s.title; }).concat(a.later);
      var left = C.minutesLeft(a), openDecision = a.decisions.find(function (d) { return d.status === 'open'; });
      var paused = ui.resume[a.id] ? a.steps.find(function (s) { return s.id === ui.resume[a.id] && !s.done && !s.canWait; }) : null, go = paused || (openDecision ? null : a.steps.find(function (s) { return s.id === firstOpen; }));
      var resume = !a.locked && !a.done ? (go ? '<p class="c-sheet-resume">' + (paused ? 'You stopped here' : 'Start here') + ': ' + esc(go.title) + '</p><button type="button" class="c-btn" data-act="steps" data-v="' + esc(a.id + '|' + go.id) + '">' + esc(stepCta(go, go.assist && go.assist.need ? needOf(g, go.assist.need) : null)) + '</button>' : openDecision ? '<button type="button" class="c-btn" data-act="decide" data-v="' + esc(openDecision.id) + '">' + esc(decideCta(openDecision)) + '</button>' : '') : '';
      layer.querySelector('.c-panel').setAttribute('aria-label', a.name);
      layer.querySelector('.c-sheet-body').innerHTML = '<header class="c-sheet-head">' + candle(a.done) + '<div><p class="c-eyebrow">' + esc(a.name) + ' · ' + (a.done ? 'lit' : a.review ? 'needs another look' : a.doneCount + ' of ' + a.total + ' done') + '</p><h2>' + esc(a.headline) + '</h2><p class="c-muted">' + (a.done ? esc(a.litNote || 'This candle is lit.') : (left ? 'About ' + C.duration(left) + ' of steps left' : openDecision ? 'Your steps appear once you decide' : 'Almost there') + ' · aim for ' + esc(fmt(a.target, 'long'))) + '</p></div></header>' +
        (a.review ? '<div class="c-note is-review"><p><strong>Something changed since you lit this candle.</strong> There is new work here. Finish it and the candle lights again.</p></div>' : '') +
        (a.locked ? '<div class="c-note"><p><strong>Opens after ' + esc(a.unlockedBy.join(' and ')) + '.</strong> You can start early if you like.</p><button type="button" class="c-btn is-quiet" data-act="open-area" data-v="' + esc(a.id) + '">Start early</button></div>' : '') +
        '<div class="c-line' + (a.locked ? ' is-locked' : '') + '">' + rows.join('') + '</div>' + (resume ? '<div class="c-sheet-cta">' + resume + '</div>' : '') +
        (wait.length ? '<details class="c-fold"><summary>Can wait until after you open <span>' + wait.length + '</span></summary><ul>' + wait.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' : '');
    };
    layer._render();
  }

  /* ---------- layers: flows and sheets, closed by the phone's back gesture too ---------- */
  function openLayer(kind, label, html, cls, reuseHistoryEntry) {
    var wrap = el('<div class="c-layer is-' + kind + ' ' + (cls || '') + '"><div class="c-scrim" data-act="close"></div><section class="c-panel" role="dialog" aria-modal="true" aria-label="' + esc(label) + '" tabindex="-1">' + html + '</section></div>');
    wrap._focus = document.activeElement;
    layers.appendChild(wrap); stack.push(wrap);
    doc.classList.add('has-layer');
    if (reuseHistoryEntry) history.replaceState({ layer: stack.length }, '');
    else history.pushState({ layer: stack.length }, '');
    void wrap.offsetWidth; wrap.classList.add('is-open');
    wrap.querySelector('.c-panel').focus({ preventScroll: true });
    if (kind === 'sheet') dragToDismiss(wrap);
    return wrap;
  }
  function close() {
    if (!stack.length) return;
    var top = stack[stack.length - 1];
    if (top._mmConfirm) {
      if (top._closeRequested) return;
      top._closeRequested = true;
    }
    if (top._historyClosing) return;
    top._historyClosing = true;
    history.back();
  }
  /* Reuse the same sheet, history, focus trap and dismissal path as the rest of the companion.
     A dismissal by Back, Escape, scrim or swipe is always a cancellation, never a plan write. */
  function confirmSheet(options, onResult) {
    var o = options || {}, accepted = false, resolved = false, opener = document.activeElement;
    var wrap = openLayer('sheet', o.title || 'Review change',
      '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body mmv-confirm-body">' +
      '<p class="mmv-confirm-kicker">' + esc(o.kicker || 'Your vision') + '</p><h2>' + esc(o.title || 'Review change') + '</h2>' +
      '<p class="mmv-confirm-message">' + esc(o.message || '') + '</p>' +
      '<div class="mmv-confirm-actions"><button type="button" class="c-btn" data-mm-confirm="yes">' + esc(o.acceptLabel || 'Continue') + '</button>' +
      '<button type="button" class="c-btn is-quiet" data-mm-confirm="no">' + esc(o.cancelLabel || 'Keep as is') + '</button></div></div>', 'mmv-confirm is-compact');
    wrap._mmConfirm = true;
    wrap._then = function () {
      if (resolved) return;
      resolved = true;
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      if (typeof onResult === 'function') onResult(accepted);
    };
    wrap.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-mm-confirm]');
      if (!b || stack[stack.length - 1] !== wrap || wrap._closeRequested) return;
      accepted = b.getAttribute('data-mm-confirm') === 'yes';
      close();
    });
    return wrap;
  }
  window.addEventListener('popstate', function (event) {
    if (event.state && event.state.layer === stack.length) return;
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
    var panel = wrap.querySelector('.c-panel'), pointer = null, x, y, started;
    panel.addEventListener('pointerdown', function (e) {
      if (pointer !== null || !e.isPrimary || e.button !== 0 || stack[stack.length - 1] !== wrap) return;
      if (!e.target.closest('.c-grab-zone,.cx-sheet-head,.c-sheet-head') ||
          e.target.closest('button,a,input,select,textarea,label,summary')) return;
      pointer = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      started = e.timeStamp;
      panel.setPointerCapture(pointer);
    });
    panel.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pointer) return;
      var distance = Math.max(0, e.clientY - y);
      panel.style.translate = distance > Math.abs(e.clientX - x) ? '0 ' + distance + 'px' : '';
    });
    function finish(e) {
      if (e.pointerId !== pointer) return;
      pointer = null;
      panel.style.translate = '';
      var distance = e.clientY - y;
      if (e.type !== 'pointerup' || stack[stack.length - 1] !== wrap || distance <= Math.abs(e.clientX - x)) return;
      if (distance >= 72 || (distance >= 32 && distance / Math.max(1, e.timeStamp - started) >= 0.55)) close();
    }
    panel.addEventListener('pointerup', finish);
    panel.addEventListener('pointercancel', finish);
    panel.addEventListener('lostpointercapture', finish);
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
      return '<g class="c-stair is-' + s.state + (lit && newly(s.id) ? ' is-new' : '') + '" role="button" tabindex="0" data-act="stair" data-v="' + esc(s.id) + '" aria-label="' + esc(s.name + ': ' + (lit ? 'lit' : s.state === 'review' ? 'needs another look' : s.state === 'next' ? 'you are here' : s.state === 'locked' ? 'opens later' : 'not started') + '. ' + s.note) + '" style="--i:' + i + '">' +
        (lit ? '<path class="c-tread-lit" d="M' + (t.x + 5) + ' ' + y + ' H' + (t.x + SC.tw - 5) + '"/>' : '') +
        (s.state === 'next' ? '<circle class="c-here" cx="' + t.cx + '" cy="' + (y - 12) + '" r="15"/>' : '') +
        '<circle class="c-halo" cx="' + t.cx + '" cy="' + (y - 23) + '" r="26"/>' +
        '<rect class="c-wax" x="' + (t.cx - 4.8) + '" y="' + (y - 16) + '" width="9.6" height="16" rx="2.2"/>' +
        '<rect class="c-wax-shade" x="' + (t.cx + 1.2) + '" y="' + (y - 15.4) + '" width="3" height="14.8" rx="1.4"/>' +
        '<ellipse class="c-wax-top" cx="' + t.cx + '" cy="' + (y - 15.6) + '" rx="3.6" ry="1.1"/>' +
        (s.state === 'review' ? '<circle class="c-review" cx="' + (t.cx + 7.5) + '" cy="' + (y - 20) + '" r="3.6"/><path class="c-review-mark" d="M' + (t.cx + 7.5) + ' ' + (y - 22) + 'v2.3M' + (t.cx + 7.5) + ' ' + (y - 18.3) + 'v.1"/>' : '') +
        '<path class="c-wick" d="M' + t.cx + ' ' + (y - 16) + 'v-3.2"/>' +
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
  /* ---------- a decision: compare real options, choose, see exactly what changed ---------- */
  var ICON_ART = { bed: 'bed', bottle: 'bottles', boxes: 'trolley', door: 'room', building: 'room', scale: 'ledger', calculator: 'ledger', type: 'menu', pen: 'pen', face: 'bottles', needle: 'pen' };
  function chooseLabel(o, chosen) {
    if (o.owns) return chosen ? 'Keep using what I own' : 'Use what I already own';
    if (/^(A|An) /.test(o.label)) return (chosen ? 'Keep the ' : 'Choose the ') + bare(o.label).toLowerCase();
    if (o.product || o.logo) return (chosen ? 'Keep ' : 'Choose ') + o.label;
    return o.label;
  }
  function chosenTitle(o, label, need) {
    if (o && o.owns) return 'Your own ' + (need ? lower(need.title) : 'equipment') + ' stays.';
    if (o && (/^(A|An) /.test(o.label) || o.product || o.logo || o.palette.length)) return cap(bare(o.label)) + ' selected.';
    return (o ? o.label : label) + (o ? '.' : ' selected.');
  }
  function priceBlock(p) {
    var pr = p.price, rec = p.record, main;
    if (pr.kind === 'cash') main = '<strong>' + money(pr.upfront) + '</strong>' + (pr.promo !== null && pr.promo !== undefined ? '<span>On promotion at ' + money(pr.promo) + ' today</span>' : '');
    else if (pr.kind === 'monthly') main = '<strong>' + money2(pr.monthly) + '<small> a month</small></strong>';
    else if (pr.kind === 'setup') main = '<strong>' + money2(pr.monthly) + '<small> a month</small></strong><span>plus ' + money(pr.upfront) + ' one-time setup</span>';
    else if (pr.kind === 'lease') main = '<strong>' + money2(pr.monthly) + '<small> a month, lease</small></strong><span>' + money(pr.upfront) + ' due upfront</span>';
    else main = '<strong class="is-quote">Price by quote</strong>';
    return '<div class="d-price">' + main + '<small>' + esc(rec.vendor.split(' / ')[0] + ' ' + rec.product) + '. ' + (pr.kind === 'quote' ? 'The company does not list a price.' : 'Regular listed price, checked ' + esc(fmt(rec.checkedOn, 'short')) + '.' + (pr.kind === 'cash' ? ' Delivery not included.' : '')) + '</small></div>';
  }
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
      var need = d.need ? needOf(g, d.need) : null, committed = !!need && (need.state === 'ordered' || need.state === 'received');
      var settled = d.status === 'settled', uses = settled ? d.options.find(function (o) { return o.id === currentAnswers().platform; }) || null : null;
      var startAt = Math.max(0, d.options.findIndex(function (o) { return d.chosen ? d.chosen.option === o.id : uses ? o.id === uses.id : o.pick; }));
      var cards = d.options.map(function (o, i) {
        var chosen = d.chosen && d.chosen.option === o.id, p = o.product, rec = p ? p.record : null;
        var badge = chosen ? '<span class="c-pick is-chosen">Your choice</span>' : uses && uses.id === o.id ? '<span class="c-pick is-chosen">You use this</span>' : o.pick && !settled ? '<span class="c-pick">Our pick for you</span>' : '';
        var top = o.palette.length
          ? '<div class="c-brandcard" style="background:' + esc(o.palette[0]) + ';color:' + esc(o.palette[3]) + '"><b data-name>' + esc(name) + '</b><i style="color:' + esc(o.palette[2]) + '">AESTHETICS</i><span>' + o.palette.map(function (c) { return '<u style="background:' + esc(c) + '"></u>'; }).join('') + '</span></div>'
          : '<div class="d-media' + (rec && pic(rec) ? ' has-photo' : '') + '">' + (rec && pic(rec) ? photo(rec, ICON_ART[o.icon] || 'bed') + '<span class="d-illus">Illustration</span>' : rec && !picKey(rec) ? vmark(rec, 'is-xl') : LOGOS[o.logo] ? mark(o, 'is-big') : '<span class="d-media-art">' + art(ICON_ART[o.icon] || 'room') + '</span>') + (rec && picKey(rec) ? vmark(rec, 'is-corner') : '') + '<span class="d-check" aria-hidden="true">' + TICK + '</span></div>';
        return '<article class="c-opt d-opt' + (o.pick ? ' is-pick' : '') + '" data-i="' + i + '" data-id="' + esc(o.id) + '" tabindex="0" role="radio" aria-checked="false" aria-label="' + esc(o.label) + '">' + top + badge +
          '<h2>' + esc(o.label) + '</h2><p class="c-opt-best">' + esc(o.bestIf) + '</p>' +
          (p ? priceBlock(p) : o.price ? '<div class="c-price"><strong>' + esc(o.price) + '</strong><small>Advertised price, checked ' + esc(fmt(o.priceCheckedOn, 'long')) + '. Confirm before you pay.</small></div>' : '') +
          (o.points.length ? '<ul class="c-points">' + o.points.filter(function (pt) { return !(p && /advertised at/i.test(pt)); }).map(function (pt) { return '<li>' + TICK + '<span>' + esc(pt) + '</span></li>'; }).join('') + '' + '</ul>' : '') +
          (rec ? '<a class="c-link" href="' + esc(rec.source) + '" target="_blank" rel="noopener noreferrer">See it on ' + esc(rec.vendor.split(' / ')[0]) + '’s site' + OUT + '</a>' : o.link ? '<a class="c-link" href="' + esc(o.link) + '" target="_blank" rel="noopener noreferrer">' + esc(o.linkLabel) + OUT + '</a>' : '') + '</article>';
      }).join('');
      var lead = settled ? '<p class="c-reason"><span>' + candle(true, 'is-mini') + '</span>Your answers say this is already in place' + (uses ? ', with ' + esc(uses.label) : '') + '. Keep what works. Compare only if you are thinking of changing.</p>' : d.pickWhy ? '<p class="c-reason' + (reasoned ? ' is-new' : '') + '"><span>' + candle(true, 'is-mini') + '</span>' + esc(d.pickWhy) + '</p>' : '<p class="c-lead">' + esc(d.why) + '</p>';
      var many = d.options.length > 1;
      var page = swap(body, '<div class="c-pad d-head"><p class="c-eyebrow">' + (d.status === 'open' ? 'One decision · decide by ' + esc(fmt(d.due)) : settled ? 'Already in place' : 'Your decision') + '</p><h1>' + esc(d.title) + '</h1>' + window.MMConnected.taskQuestions(g,id) + lead +
        (id==='dec:booking' ? '<details class="cx-card"><summary>Not sure yet? Match to my menu &amp; budget</summary><label class="c-field">Monthly software budget ($)<input type="number" min="0" step=".01" data-match-budget></label><p aria-live="polite" data-match-result>Enter your budget to compare your opening menu with the listed plans.</p></details>' : '')+
        (['dec:cancellation','dec:medical-oversight'].includes(id) ? '<label class="c-field">'+(id==='dec:cancellation'?'Your fee and where clients accept it':'Who confirmed the arrangement or exemption?')+'<input required maxlength="120" data-decision-detail value="'+esc(d.chosen?.detail || '')+'"></label>':'<label class="c-field">Decision note (optional)<input maxlength="120" data-decision-detail value="'+esc(d.chosen?.detail || '')+'"></label>')+
        (named ? '<label class="c-field"><span>What will you call your practice?</span><input type="text" name="practice" maxlength="60" autocomplete="off" placeholder="Your practice name" value="' + esc(g.practiceName) + '"></label>' : '') + '</div>' +
        (many ? '<div class="d-pager"><span class="d-count">' + C.word(d.options.length) + ' options</span><div class="d-dots">' + d.options.map(function (o, i) { return '<button type="button" class="d-dot" data-go="' + i + '" aria-label="Option ' + (i + 1) + ' of ' + d.options.length + ': ' + esc(o.label) + '"></button>'; }).join('') + '</div><span class="d-hint" aria-hidden="true">Swipe to compare</span></div>' : '') +
        '<div class="d-rail-wrap"><div class="c-opts d-rail" tabindex="-1" role="radiogroup" aria-label="' + esc(d.title) + '">' + cards + '</div>' +
        (many ? '<button type="button" class="d-arrow is-prev" aria-label="Previous option">' + CHEV + '</button><button type="button" class="d-arrow is-next" aria-label="Next option">' + CHEV + '</button>' : '') + '</div>' +
        '<footer class="c-foot"><button type="button" class="c-btn" data-choose></button><div class="c-foot-links"><button type="button" class="c-text" data-other>' + esc(d.otherLabel) + '</button><button type="button" class="c-text" data-act="close">Decide later</button></div>' +
        '<form class="c-other" hidden><label class="c-field"><span>What will you use? (optional)</span><input type="text" name="other" maxlength="80" autocomplete="off"></label><button type="submit" class="c-btn is-quiet">Use this</button></form></footer>', back);
      const picker=document.createElement('label');
      picker.className='ms-option-picker';
      picker.innerHTML='<span>Your choice</span><select>'+d.options.map((o,i)=>'<option value="'+i+'">'+esc(o.label)+'</option>').join('')+'</select>';
      const select=picker.querySelector('select');
      const head=page.querySelector('.d-head');
      const detailField=head.querySelector('[data-decision-detail]').closest('label');
      head.insertBefore(picker,detailField);
      const compare=document.createElement('details');
      compare.className='ms-compare';
      compare.innerHTML='<summary>Compare options</summary>';
      page.insertBefore(compare,page.querySelector('.d-rail-wrap'));
      for(const node of page.querySelectorAll('.d-pager,.d-rail-wrap'))compare.append(node);
      const reason=head.querySelector('.c-reason,.c-lead');
      if(reason)compare.insertBefore(reason,compare.children[1]);
      if(!detailField.querySelector('input').required){
        const notes=document.createElement('details');
        notes.innerHTML='<summary>Add a decision note</summary>';
        detailField.before(notes);notes.append(detailField);
      }
      compare.addEventListener('toggle',()=>{if(compare.open)go(active<0?startAt:active,false)});
      select.onchange=()=>go(Number(select.value),false);
      var rail = page.querySelector('.d-rail'), opts = Array.prototype.slice.call(rail.children), cta = page.querySelector('[data-choose]'), dots = page.querySelectorAll('.d-dot'), hint = page.querySelector('.d-hint'), active = -1;
      var prev = page.querySelector('.d-arrow.is-prev'), next = page.querySelector('.d-arrow.is-next');
      function setActive(i) {
        if (i === active) return; active = i; select.value=String(i);
        opts.forEach(function (o, n) { o.classList.toggle('is-active', n === i); o.setAttribute('aria-checked', String(n === i)); });
        dots.forEach(function (x, n) { x.classList.toggle('is-on', n === i); });
        if (prev) { prev.disabled = i === 0; next.disabled = i === opts.length - 1; }
        var o = d.options[i], chosen = !!d.chosen && d.chosen.option === o.id;
        cta.textContent = uses && uses.id === o.id && !d.chosen ? 'Keep ' + o.label : chooseLabel(o, chosen); cta.dataset.id = o.id;
      }
      function nearest() { var mid = rail.scrollLeft + rail.clientWidth / 2, best = 0, gap = Infinity; opts.forEach(function (o, n) { var c = o.offsetLeft + o.offsetWidth / 2, dist = Math.abs(c - mid); if (dist < gap) { gap = dist; best = n; } }); return best; }
      var ticking = false, wide = function () { return rail.scrollWidth <= rail.clientWidth + 4; }, peeking = false;
      function learned() { if (ui.swiped) return; ui.swiped = true; saveUi(); if (hint) hint.classList.add('is-gone'); }
      rail.addEventListener('scroll', function () { if (ticking || wide() || peeking) return; ticking = true; requestAnimationFrame(function () { ticking = false; var n = nearest(); if (n !== active) learned(); setActive(n); }); }, { passive: true });
      function go(i, smooth) { i = Math.max(0, Math.min(opts.length - 1, i)); var o = opts[i]; setActive(i); if (!wide()) rail.scrollTo({ left: o.offsetLeft - (rail.clientWidth - o.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' }); }
      opts.forEach(function (o, n) { o.addEventListener('click', function (e) { if (e.target.closest('a')) return; if (n !== active) learned(); go(n, true); }); o.addEventListener('focus', function () { go(n, true); }); });
      rail.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' && active < opts.length - 1) { go(active + 1, true); opts[active].focus(); } if (e.key === 'ArrowLeft' && active > 0) { go(active - 1, true); opts[active].focus(); } if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cta.click(); } });
      dots.forEach(function (x) { x.addEventListener('click', function () { learned(); go(Number(x.dataset.go), true); }); });
      if (prev) { prev.addEventListener('click', function () { learned(); go(active - 1, true); }); next.addEventListener('click', function () { learned(); go(active + 1, true); }); }
      requestAnimationFrame(function () {
        go(startAt, false);
        if (hint && (ui.swiped || wide())) hint.classList.add('is-gone');
        // First time only: nudge the cards sideways once so the next option shows it can be reached.
        if (compare.open && many && !ui.swiped && !wide() && !reduce) { peeking = true; var home = rail.scrollLeft, to = startAt < opts.length - 1 ? 54 : -54; after(700, function () { rail.scrollTo({ left: home + to, behavior: 'smooth' }); after(520, function () { rail.scrollTo({ left: home, behavior: 'smooth' }); after(420, function () { peeking = false; }); }); }); }
      });
      var budget=page.querySelector('[data-match-budget]');
      if(budget){
        var prior=g.money.expenses?.['need:booking:monthly'];
        if(prior?.evidence==='allowance')budget.value=prior.amount;
        budget.oninput=function(){
          var value=budget.valueAsNumber;
          var match=Number.isFinite(value) && value>=0 && d.options.filter(o=>o.product?.price?.monthly!=null && o.product.price.monthly<=value)
            .sort((a,b)=>Number(b.pick)-Number(a.pick) || a.product.price.monthly-b.product.price.monthly)[0];
          page.querySelector('[data-match-result]').textContent=match?match.label+' · '+match.bestIf+'. Check billing terms before choosing.':budget.value?'No verified fit at this budget. Compare plans or keep this decision open.':'Enter a monthly software budget.';
          if(match)go(d.options.indexOf(match),false);
        };
        if(budget.value)budget.oninput();
      }
      var nameInput = page.querySelector('[name=practice]');
      if (nameInput) nameInput.addEventListener('input', function () {
        var v = nameInput.value.trim();
        page.querySelectorAll('[data-name]').forEach(function (x) { x.textContent = v || 'Your Practice'; });
        state.guide = G.setBlank(state.guide, GK, 'practice_name', nameInput.value); save(true);
      });
      function guard(optionId) {
        if (committed && !(d.chosen && d.chosen.option === optionId)) { toast('You already recorded an order for your ' + lower(need.title) + '. It stays in your history. To replace it, open it in Build.'); return false; }
        return true;
      }
      cta.addEventListener('click', function () { var detail=page.querySelector('[data-decision-detail]');
        if(detail && ((detail.required && !detail.value.trim()) || !detail.reportValidity())){detail.focus();return;}
        if (guard(cta.dataset.id)) choose(cta.dataset.id,undefined,detail?.value); });
      page.querySelector('[data-other]').addEventListener('click', function () { var f = page.querySelector('.c-other'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); });
      page.querySelector('.c-other').addEventListener('submit', function (e) { e.preventDefault(); var detail=page.querySelector('[data-decision-detail]'); if(detail && ((detail.required && !detail.value.trim()) || !detail.reportValidity())){detail.focus();return;} if (guard('other')) choose('other', e.target.elements.other.value,detail?.value); });
    }
    function choose(optionId, other, detail) {
      var before = guide();
      state.guide = G.choose(state.guide, GK, id, optionId, today(), other,detail); save(); buzz(14);
      var now = guide(), x = C.diff(before, now), dd = decisionOf(now, id), area = areaOf(now, dd.areaId);
      var o = dd.options.find(function (q) { return q.id === optionId; }) || null, rec = o && o.product ? o.product.record : null;
      var nb = dd.need ? needOf(before, dd.need) : null, nn = dd.need ? needOf(now, dd.need) : null, mb = before.money, mn = now.money;
      session.decisions.push(dd.chosen.label);
      // Every line below is read from her plan before and after the choice. Nothing is a stock phrase.
      var items = [];
      if (nn && nn.state === 'owned') items.push(['Your ' + lower(nn.title) + ' is marked as already yours', 'Nothing to buy. It stays off your purchases and your budget.']);
      else if (nn && nn.state !== 'waits') items.push(['Your purchasing plan now includes ' + (rec ? (nn.group === 'software' || nn.group === 'skincare' ? (rec.product === 'Professional account' ? 'a ' + rec.vendor + ' professional account' : rec.vendor + ' ' + rec.product) : 'the ' + rec.vendor.split(' / ')[0] + ' ' + rec.product) : lower(dd.chosen.label)), nb && nb.product && rec && nb.product.id !== rec.id ? 'It replaces the ' + nb.product.record.product + ' you had before.' : 'It sits in Build with everything else your room needs.']);
      var dUp = Math.round((mn.known - mb.known) * 100) / 100, dMo = Math.round((mn.monthlyPlan - mb.monthlyPlan) * 100) / 100;
      if (dUp || dMo) items.push(['Your budget ' + [dUp ? (dUp > 0 ? 'went up by ' : 'came down by ') + money2(Math.abs(dUp)) : '', dMo ? (dMo > 0 ? 'gained ' : 'lost ') + money2(Math.abs(dMo)) + ' a month' : ''].filter(Boolean).join(' and '), (nn && nn.cost.kind === 'listed' ? 'Counted at the regular listed price' + (nn.cost.promo !== null && nn.cost.promo !== undefined ? ', though it is on promotion at ' + money(nn.cost.promo) + ' today' : '') + '. ' : '') + (mn.capital !== null ? (mn.left < 0 ? money(-mn.left) + ' over what you can invest.' : money(mn.left) + ' left of what you can invest.') : '')]);
      if (nn && nn.cost.kind === 'listed' && nn.group !== 'software') items.push(['The delivered price still needs confirming', 'Freight, taxes and assembly are not in the listed price. We wrote the questions to send the supplier.']);
      else if (nn && nn.cost.kind === 'unknown') items.push(['The price is not known yet', 'We wrote the quote request for you. Your budget shows it as unknown until the answer comes back, never as zero.']);
      else if (nn && nn.cost.kind === 'listed') items.push(['The exact plan still needs confirming', 'Prices differ by plan and by how you pay. We wrote the questions to ask before you sign up.']);
      if (o && o.palette.length) items.push(['Your brand kit now has your colours' + (now.practiceName ? ' and your name, ' + now.practiceName : ''), 'They are in Practice, with each colour code to copy' + (now.practiceName ? ' and a simple logo you can download today.' : '. Add your practice name there to get a simple logo.')]);
      if (x.added.length) items.push([C.word(x.added.length) + ' ' + C.plural(x.added.length, 'step') + ' added to ' + area.name, x.added.slice(0, 4).map(function (s) { return s.title; }).join(' · ') + (x.added.length > 4 ? ' and ' + (x.added.length - 4) + ' more' : '') + '. About ' + C.duration(x.minutes) + ' in all.']);
      if (x.removed.length) items.push([C.word(x.removed.length) + ' ' + C.plural(x.removed.length, 'step') + ' no longer needed', x.removed.slice(0, 4).map(function (s) { return s.title; }).join(' · ') + '.']);
      if (x.alreadyDone.length) items.push([C.word(x.alreadyDone.length) + ' already done from your answers', x.alreadyDone.map(function (s) { return s.title; }).join(' · ') + '.']);
      if (mn.overlaps.length > mb.overlaps.length) { var ov = mn.overlaps[0]; items.push(['Check for a double subscription', ov.keep.name + ' and ' + ov.drop.map(function (n) { return n.name; }).join(' and ') + ' both list booking. ' + money(ov.monthly) + ' a month is at stake.']); }
      if (x.unlocked.length) items.push([x.unlocked.map(function (u) { return u.name; }).join(' and ') + ' opened up', 'A new stretch of your road is ready when you are.']);
      if (!items.length) items.push(['Saved to your practice', 'Nothing else in your plan needed to change.']);
      var nextDecision = area.decisions.find(function (q) { return q.status === 'open'; });
      var lit = x.lit.find(function (q) { return q.id === area.id; });
      var primary = lit ? ['Light my ' + area.name.toLowerCase() + ' candle', 'lit', ''] : x.first ? [stepCta(x.first), 'first', x.first.title] : nextDecision ? [decideCta(nextDecision), 'decision', nextDecision.title] : C.openSteps(area).length ? [stepCta(C.openSteps(area)[0]), 'steps', C.openSteps(area)[0].title] : ['Back to my road', 'home', ''];
      var media = rec && pic(rec) ? photo(rec, 'bed', 'is-confirm') : rec && !picKey(rec) ? vmark(rec, 'is-xl') : o && LOGOS[o.logo] ? mark(o, 'is-big') : o && o.palette.length ? mark(o, 'is-big') : '<span class="d-media-art is-small">' + art(o ? ICON_ART[o.icon] || 'room' : 'room') + '</span>';
      var page = swap(body, '<div class="c-pad c-chosen d-done"><div class="d-done-media">' + media + '<span class="c-seal">' + TICK + '</span></div><p class="c-eyebrow">' + esc(area.name) + ' · decision saved</p><h1>' + esc(chosenTitle(o, dd.chosen.label, nn)) + '</h1><p class="c-lead">Here is what changed in your plan.</p>' +
        '<ul class="c-ripple">' + items.map(function (it, i) { return '<li style="--i:' + i + '"><span class="c-ripple-dot"></span><div><p><b>' + esc(it[0]) + '</b></p>' + (it[1] ? '<small>' + esc(it[1]) + '</small>' : '') + '</div></li>'; }).join('') + '</ul>' +
        (x.readiness.after !== x.readiness.before ? '<div class="d-progress"><div class="d-progress-bar"><i style="width:' + x.readiness.before + '%" data-to="' + x.readiness.after + '"></i></div><p>Your plan is ' + x.readiness.after + '% prepared, ' + (x.readiness.after > x.readiness.before ? 'up' : 'down') + ' from ' + x.readiness.before + '%.</p></div>' : '') +
        (o && o.weCanSetUp ? '<div class="c-setup"><div><strong>Rather not do it yourself?</strong><span>We can set this up for you.</span></div><button type="button" class="c-btn is-quiet" data-setup>Ask us</button></div>' : '') + '</div>' +
        '<footer class="c-foot">' + (primary[2] ? '<p class="d-next">Next: ' + esc(primary[2]) + '</p>' : '') + '<button type="button" class="c-btn" data-go="' + primary[1] + '">' + esc(primary[0]) + '</button><div class="c-foot-links"><button type="button" class="c-text" data-undo>Change my choice</button>' + (primary[1] === 'home' ? '' : '<button type="button" class="c-text" data-act="close">Back to my road</button>') + '</div></footer>', false);
      var bar = page.querySelector('.d-progress-bar i'); if (bar) after(500, function () { bar.style.width = bar.dataset.to + '%'; });
      page.addEventListener('click', function (e) {
        var go = e.target.closest('[data-go]');
        if (e.target.closest('[data-undo]')) { start(true); return; }
        var setup = e.target.closest('[data-setup]');
        if (setup) { setup.closest('.c-setup').innerHTML = '<div><strong>Not available yet.</strong><span>This will send us your request. Nothing was sent.</span></div>'; return; }
        if (!go) return;
        if (go.dataset.go === 'lit') return ceremony(layer, area.id);
        if (go.dataset.go === 'first') return stepFlow(area.id, x.first.id, layer);
        if (go.dataset.go === 'steps') return stepFlow(area.id, C.openSteps(area)[0].id, layer);
        if (go.dataset.go === 'decision') return decisionFlow(nextDecision.id, layer);
        close();
      });
    }
  }

  /* ---------- steps: one at a time, each with the work already prepared ---------- */
  function toInventory(n) {
    if (!INV) return;
    var id = 'buy-' + n.id; if (state.inventory.some(function (i) { return i.id === id; })) return;
    state.inventory = INV.add(state.inventory, { name: (n.name || n.title).slice(0, 60), kind: n.group === 'devices' ? 'machine' : n.group === 'skincare' ? 'product' : 'furniture', qty: 1 }, id, today());
  }
  function productStrip(n) {
    var rec = n.product ? n.product.record : null, c = n.cost;
    var line = c.kind === 'paid' ? 'Paid ' + money2(c.value) : c.kind === 'quote' ? 'Quoted ' + money2(c.value) + ' delivered' : c.kind === 'listed' || c.kind === 'listed-paid' ? 'Listed at ' + money2(c.value) + (c.monthly ? ' plus ' + money2(c.monthly) + ' a month' : '') : c.monthly ? money2(c.monthly) + ' a month' : n.state === 'owned' ? 'Already yours' : 'Price not known yet';
    return '<button type="button" class="s-product" data-act="need" data-v="' + esc(n.id) + '">' + thumb(rec, n.art) + '<span class="c-row-main"><small>' + esc(n.title) + ' · ' + esc(STATUS[n.state] || '') + '</small><strong>' + esc(n.name || 'Not chosen yet') + '</strong><em>' + esc(line) + (n.buy && n.buy.eta && n.state !== 'received' ? ' · arrives ' + esc(fmt(n.buy.eta, 'short')) : '') + '</em></span>' + CHEV + '</button>';
  }
  function field(label, name, type, value, extra) {
    if (type === 'money') return '<label class="s-field"><span>' + label + '</span><span class="s-money"><b>$</b><input type="text" inputmode="decimal" name="' + name + '" value="' + esc(value === null || value === undefined ? '' : value) + '" autocomplete="off" placeholder="0.00"></span></label>';
    if (type === 'area') return '<label class="s-field"><span>' + label + '</span><textarea name="' + name + '" rows="3" maxlength="300">' + esc(value || '') + '</textarea></label>';
    return '<label class="s-field"><span>' + label + '</span><input type="' + type + '" name="' + name + '" value="' + esc(value || '') + '" autocomplete="off" ' + (extra || '') + '></label>';
  }
  /* Spaces she is considering, side by side on her own needs. */
  function spaceName(x, i) { return x.name || 'Space ' + (i + 1); }
  function spacesBlock(g) {
    var sp = g.spaces, priced = sp.items.filter(function (x) { return x.rent !== null; }).sort(function (a, b) { return a.rent - b.rent; }), most = sp.items.slice().sort(function (a, b) { return b.met - a.met; })[0];
    var sum = sp.items.length > 1 ? '<p class="sp-sum">' + [priced.length ? 'Lowest monthly total: ' + esc(spaceName(priced[0], sp.items.indexOf(priced[0]))) + ', ' + money2(priced[0].rent) : '', most && most.met ? 'Meets most of your needs: ' + esc(spaceName(most, sp.items.indexOf(most))) + ', ' + most.met + ' of ' + sp.checks.length : ''].filter(Boolean).join('. ') + '.</p>' : '';
    return '<section class="s-box sp-box"><header><h2>Spaces you are considering</h2><span>' + sp.items.length + ' of 4</span></header>' + sum +
      sp.items.map(function (x, i) {
        return '<div class="sp-card' + (x.picked ? ' is-picked' : '') + '" data-space="' + x.id + '"><div class="sp-top"><b>' + (i + 1) + '</b><input type="text" data-sp="name" maxlength="60" placeholder="Name or address (stays on this device)" value="' + esc(x.name) + '" aria-label="Name or address of space ' + (i + 1) + '"></div>' +
          '<label class="s-field"><span>Monthly total, with utilities</span><span class="s-money"><b>$</b><input type="text" inputmode="decimal" data-sp="rent" value="' + (x.rent === null ? '' : x.rent) + '" placeholder="0.00" autocomplete="off"></span></label>' +
          '<div class="sp-checks">' + sp.checks.map(function (c) { return '<button type="button" class="sp-chip" data-has="' + c.id + '" aria-pressed="' + !!x.has[c.id] + '">' + esc(c.label) + '</button>'; }).join('') + '<button type="button" class="sp-chip is-use" data-use aria-pressed="' + (x.use === 'yes') + '">My services are allowed here, in writing</button></div>' +
          '<div class="sp-acts"><span>' + x.met + ' of ' + sp.checks.length + ' needs met</span>' + (x.picked ? '<span class="c-tag is-ok">Your choice</span>' : '<button type="button" class="c-text" data-pick>This is the one</button>') + '<button type="button" class="c-text" data-drop>Remove</button></div></div>';
      }).join('') +
      (sp.items.length < 4 ? '<button type="button" class="c-btn is-quiet" data-add-space>' + (sp.items.length ? 'Add another space' : 'Add the first space you saw') + '</button>' : '') + '</section>';
  }
  function stepFlow(areaId, startId, into, singleStep) {
    var g = guide(), a = areaOf(g, areaId); if (!a) return;
    var queue = singleStep ? a.steps.filter(s => s.id === startId && !s.done).map(s => s.id) : C.openSteps(a).map(function (s) { return s.id; });
    if (!queue.length) { if (into) close(); return; }
    var at = Math.max(0, queue.indexOf(startId));
    var layer = into || openLayer('flow', a.name, flowShell(a.name, 0, 0));
    layer.querySelector('.c-flow-tag').textContent = a.name; layer.classList.remove('is-ceremony');
    var body = layer.querySelector('.c-flow-body');
    show(false);

    /* The bar and the step number count every step of this milestone, done or not, so they
       always agree with her saved state however she arrived here. */
    function paintSegs(currentId) {
      var all = a.steps.filter(function (s) { return !s.canWait; });
      layer.querySelector('.c-segs').innerHTML = all.map(function (s) { return '<i class="' + (s.done ? 'is-done' : s.id === currentId ? 'is-on' : '') + '"></i>'; }).join('');
      return { pos: all.findIndex(function (s) { return s.id === currentId; }) + 1, total: all.length };
    }
    function show(back) {
      g = guide(); a = areaOf(g, areaId);
      var s = a.steps.find(function (x) { return x.id === queue[at]; });
      if (!s) return close();
      if (s.done) return advance();
      ui.resume[areaId] = s.id; saveUi();
      var where = paintSegs(s.id), as = s.assist || {}, n = as.need ? needOf(g, as.need) : null, stage = as.stage || '';
      var after2 = a.steps.filter(function (x) { return !x.done && !x.canWait && x.id !== s.id; });
      var msg = as.message ? '<section class="s-box"><header><h2>Prepared for you</h2><span>To: ' + esc(lower(as.to)) + '</span></header><textarea class="s-msg" rows="7" aria-label="Your message">' + esc(as.message) + '</textarea><div class="s-msg-acts"><button type="button" class="c-btn is-quiet" data-copy>Copy message</button><a class="c-text" data-mail href="#">Open in email' + OUT + '</a></div><p class="s-fine">Change any word. It is your message.</p></section>' : '';
      var asks = as.asks && as.asks.length ? '<section class="s-asks"><h2>' + (as.message ? 'Make sure the reply covers' : 'Before you call it done') + '</h2><ul>' + as.asks.map(function (x, i) { return '<li><label><input type="checkbox" data-ask="' + i + '"><span class="s-tick" aria-hidden="true">' + TICK + '</span><span>' + esc(x) + '</span></label></li>'; }).join('') + '</ul></section>' : '';
      var view = '';
      if (as.view === 'owned') view = '<section class="s-box"><header><h2>What do you already have?</h2></header><div class="s-own">' + g.shop.needs.filter(function (q) { return q.ownable && q.state !== 'waits'; }).map(function (q) { return '<button type="button" class="s-own-row" data-own="' + esc(q.id) + '" aria-pressed="' + (q.state === 'owned') + '"><span class="b-need-art">' + art(q.art) + '</span><span class="c-row-main"><strong>' + esc(q.title) + '</strong><small>' + (q.state === 'owned' ? 'Yours. Off your budget.' : inHand(q) || inPlan(q) ? esc(STATUS[q.state]) : 'Tap if you have one') + '</small></span><span class="s-switch" aria-hidden="true"></span></button>'; }).join('') + '</div></section>';
      if (as.view === 'missing') { var open = plannable(g.shop).filter(function (q) { return q.group !== 'software' && !inHand(q) && q.state !== 'deferred'; }); view = '<section class="s-box"><header><h2>Still open for your room</h2><span>' + open.length + ' ' + C.plural(open.length, 'item') + '</span></header>' + (open.length ? open.map(function (q) { return '<button type="button" class="s-miss" data-act="need" data-v="' + esc(q.id) + '"><span class="b-need-art">' + art(q.art) + '</span><span class="c-row-main"><strong>' + esc(q.title) + '</strong><small>' + esc(needSub(q)) + '</small></span>' + (q.tier === 'essential' ? '<span class="c-tag is-rose">Essential</span>' : '') + CHEV + '</button>'; }).join('') : '<p class="c-muted">Everything for your room is ordered, received or already yours.</p>') + '</section>'; }
      if (as.view === 'tiers') {
        var chosenRec = n && n.product ? n.product.record : null;
        var plans = chosenRec ? Object.keys(g.shop.index).map(function (k) { return g.shop.index[k]; }).filter(function (r) { return r.vendor === chosenRec.vendor && (r.category === 'Booking / POS' || r.category === 'Clinical practice platform'); }) : [];
        view = plans.length > 1 ? '<section class="s-box"><header><h2>Which ' + esc(chosenRec.vendor) + ' plan?</h2><span>Regular listed prices</span></header>' + plans.map(function (r) { var on = r.id === chosenRec.id; return '<button type="button" class="s-tier' + (on ? ' is-on' : '') + '" data-tier="' + esc(r.id) + '" aria-pressed="' + on + '"><span class="s-radio" aria-hidden="true"></span><span class="c-row-main"><strong>' + esc(r.product) + '</strong><small>' + (r.category === 'Clinical practice platform' ? 'Booking, payments and clinical records' : 'Booking and payments') + ' · ' + esc(r.basis || '') + '</small></span>' + priceLine({ price: G.price(r) }) + '</button>'; }).join('') + '<p class="s-fine">Plans change. Confirm the price and what is included before you sign up.</p></section>' : '';
      }
      if (as.view === 'spaces') view = spacesBlock(g);
      var region = currentAnswers().region === 'undecided' ? '' : currentAnswers().region || '';
      var src = as.sources ? '<section class="s-box s-src"><header><h2>Who can confirm this</h2>' + (g.official ? '<span>Links checked ' + esc(fmt(g.official.checkedOn, 'short')) + '</span>' : '') + '</header>' +
        (g.official ? g.official.links.map(function (l) { return '<a class="s-src-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.label) + OUT + '</a>'; }).join('')
          : '<p class="c-muted">We have not checked ' + esc(region ? region + '’s' : 'your state’s') + ' own pages yet, so we will not guess.' + (g.board ? ' Start with your licensing board.' : '') + '</p>' + (g.board ? '<a class="s-src-link" href="' + esc(g.board.url) + '" target="_blank" rel="noopener noreferrer">' + esc(g.board.label) + OUT + '</a>' : '')) +
        '<p class="s-fine">We point you to the source. Only they can confirm what applies to you.</p></section>' : '';
      var rec = '';
      if (stage === 'quote') rec = '<section class="s-box s-record"><header><h2>Record the reply</h2></header>' + (n && !n.product ? field('Supplier and model', 'name', 'text', n.buy ? n.buy.name : '', 'maxlength="80"') : '') + field('Total delivered price', 'quote', 'money', n && n.buy ? n.buy.quote : null) + field('Expected delivery date (if they gave one)', 'eta', 'date', n && n.buy ? n.buy.eta : '', 'min="' + g.asOf + '"') + '</section>';
      if (stage === 'order') rec = '<section class="s-box s-record"><header><h2>Record your order</h2></header>' + (n && n.late ? '<p class="s-warn">Delivery is expected ' + esc(fmt(n.buy.eta, 'long')) + ', after your opening date. Ask for an earlier date before you pay.</p>' : '') + field('What you actually paid', 'paid', 'money', n && n.buy && n.buy.paid !== null ? n.buy.paid : n && n.cost.value !== null ? n.cost.value : null) + field('Expected delivery date', 'eta', 'date', n && n.buy ? n.buy.eta : '', 'min="' + g.asOf + '"') + field('Order number or note (stays on this device)', 'ref', 'text', n && n.buy ? n.buy.ref : '', 'maxlength="40"') + '</section>';
      if (stage === 'receive') rec = '<section class="s-box s-record"><header><h2>Record the delivery</h2></header>' + field('The day it arrived', 'receivedOn', 'date', g.asOf, 'max="' + g.asOf + '"') + '<p class="s-fine">Once saved, it moves into your practice as equipment you own.</p></section>';
      if (!stage && as.records && as.records.indexOf('rent') >= 0) rec = '<section class="s-box s-record"><header><h2>Record what they confirmed</h2></header>' + field('Monthly total for the space', 'rent', 'money', typeof state.sim.rent === 'number' ? state.sim.rent : null) + '<p class="s-fine">This becomes the rent in your monthly costs.</p></section>';
      if ((stage === 'own' || !stage) && as.records && as.records.indexOf('note') >= 0) rec += '<section class="s-box s-record"><header><h2>Your notes</h2><span>Stay on this device</span></header>' + field(esc(as.noteLabel || 'What you found out'), 'note', 'area', s.note) + '</section>';
      var roadmapItem = singleStep && g.roadmap.items.find(item => item.id === s.id);
      var needsAnswer = singleStep && !stage && !as.view && !rec;
      if (needsAnswer && G.hasMilestoneQuestions(s.id)) rec = '<details class="s-box s-record"><summary>Task notes (optional)</summary>' + field('Task note', 'note', 'area', s.note) + '</details>';
      else if (needsAnswer) rec = '<section class="s-box s-record">' + field('What did you decide or confirm?', 'note', 'area', s.note) + '</section>';
      if (singleStep && !needsAnswer && !rec.includes('name="note"')) rec += '<section class="s-box s-record">' + field('Your answer or reference (optional)', 'note', 'area', s.note) + '</section>';
      var taskTools = roadmapItem ? '<div class="wd-links">' + window.MMConnected.callbackControl(roadmapItem) +
        '<button type="button" class="wd-button" data-step-week aria-pressed="' + (roadmapItem.week === g.desk.weekOf) + '">' + (roadmapItem.week === g.desk.weekOf ? 'On this week' : '+ This week') + '</button>' +
        (window.MMConnected.todayAddButton ? window.MMConnected.todayAddButton(s.id) : '') + /* Build 120: Add to Today */
        '<button type="button" class="wd-button" data-cx="taskDate" data-id="' + esc(s.id) + '">Set a due date</button>' +
        (g.calendar.events.some(event => event.ref === s.id && ['task','week'].includes(event.kind)) ? '<button type="button" class="wd-button" data-cx="taskCalendar" data-id="' + esc(s.id) + '">Add to calendar</button>' : '') +
        Object.values(g.money.expenses).filter(line => line.tasks?.includes(s.id)).map(line => '<button type="button" class="wd-button" data-cx="ledgerItem" data-id="' + esc(line.id) + '">' + esc(line.label) + '</button>').join('') + '</div>' : '';
      var finish = stage === 'quote' ? 'Save my quote' : stage === 'order' ? 'Record my order' : stage === 'receive' ? 'It arrived. Add it to my practice' : stage === 'own' ? 'It suits my services' : as.view === 'owned' ? 'That is everything I own' : as.view === 'missing' ? 'Everything essential is handled' : 'I’ve done this';
      var page = swap(body, '<div class="c-pad s-step"><p class="c-eyebrow">Step ' + where.pos + ' of ' + where.total + ' · ' + s.minutes + ' min · ' + esc(dueText(s)) + '</p><h1>' + esc(s.title) + '</h1>' + (singleStep ? window.MMConnected.taskQuestions(g,s.id) : '') + '<p class="c-lead">' + esc(s.how) + '</p>' +
        (state.team.length ? '<div class="s-who" role="group" aria-label="Who is doing this step"><span>Who is doing this?</span>' + ['Me'].concat(state.team).map(function (nm) { var on = nm === 'Me' ? !s.who : s.who === nm; return '<button type="button" class="sp-chip" data-who="' + esc(nm === 'Me' ? '' : nm) + '" aria-pressed="' + on + '">' + esc(nm) + '</button>'; }).join('') + '</div>' : '') +
        (n && n.state !== 'open' && n.state !== 'waits' ? productStrip(n) : '') + msg + src + asks + view + rec + taskTools +
        (s.link ? '<a class="c-btn is-quiet s-link" href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + esc(s.linkLabel) + OUT + '</a>' : '') +
        '<p class="s-then">' + (after2.length ? 'After this: ' + esc(after2[0].title) + (after2.length > 1 ? ', then ' + C.word(after2.length - 1).toLowerCase() + ' more' : '') + '.' : 'This is the last step before your ' + esc(a.name.toLowerCase()) + ' candle.') + '</p></div>' +
        '<footer class="c-foot s-foot"><p class="s-hint" data-hint aria-live="polite"></p><button type="button" class="c-btn" data-finish>' + esc(finish) + '</button><div class="c-foot-links">' + (stage === 'quote' && as.message ? '<button type="button" class="c-text" data-wait>I sent it. Waiting for a reply</button>' : '') + '<button type="button" class="c-text" data-pause>Save and stop for now</button>' + (!singleStep && after2.length ? '<button type="button" class="c-text" data-skip>Do another step first</button>' : '') + '</div></footer>', back);

      if(singleStep){
        page.classList.add('ms-step-page');
        const pad=page.querySelector('.s-step');
        const extras=document.createElement('details');
        extras.className='ms-step-details';
        extras.innerHTML=msg?'<summary>Prepared message and instructions</summary>':'<summary>Instructions and resources</summary>';
        for(const child of Array.from(pad.children)){
          if(!child.matches('.c-eyebrow,h1,.ms-questions,.s-record,.wd-links'))extras.append(child);
        }
        if(as.view && !stage){
          extras.querySelector('summary').textContent='Review '+(as.view==='spaces'?'your spaces':as.view==='owned'?'what you own':as.view==='tiers'?'available plans':'your items')+' and instructions';
        }
        if(['quote','order','receive'].includes(stage) && pad.querySelector('.s-record')){
          const optional=document.createElement('details');
          optional.className='ms-extra-fields';
          optional.innerHTML='<summary>Reference and delivery details</summary>';
          for(const field of pad.querySelectorAll('.s-record .s-field')){
            if(field.querySelector('[name=name],[name=eta],[name=ref],[name=note]'))optional.append(field);
          }
          if(optional.children.length>1)pad.querySelector('.s-record').after(optional);
          for(const record of pad.querySelectorAll('.s-record'))if(!record.querySelector('.s-field'))record.remove();
        }
        const tools=pad.querySelector('.wd-links');
        if(tools){
          const more=document.createElement('details');
          more.className='ms-step-dates';
          more.innerHTML='<summary>Dates and costs</summary>';
          for(const action of tools.querySelectorAll('[data-cx="taskDate"],[data-cx="taskCalendar"],[data-cx="ledgerItem"]'))more.append(action);
          if(more.children.length>1)extras.append(more);
        }
        const waiting=page.querySelector('[data-wait]');
        if(waiting){
          const sent=n && ['awaiting','quoted','ordered','received','owned'].includes(n.state);
          page.classList.add('ms-quote-page');
          const footer=page.querySelector('.s-foot'), links=footer.querySelector('.c-foot-links');
          const record=pad.querySelector('.s-record'), options=pad.querySelector('.ms-extra-fields');
          const preview=extras.querySelector('.s-box:has(.s-msg)');
          const message=document.createElement('details');
          message.className='ms-step-details';
          message.innerHTML='<summary>Message preview</summary>';
          const mail=preview.querySelector('[data-mail]'),copy=preview.querySelector('[data-copy]');
          message.append(preview.querySelector('.s-msg'));preview.remove();
          links.replaceChildren();
          if(sent){
            const supplier=n.product?.record?.vendor || n.buy?.name ||
              (as.need==='skincare' && G.lockedTaskContext(g).suppliers.length===1?G.lockedTaskContext(g).suppliers[0]:'your supplier');
            const status=document.createElement('p');
            status.className='ms-supplier';status.textContent='Message sent · Waiting on '+supplier;
            pad.querySelector('h1').after(status,record);
            record.querySelector('h2').textContent='Quote total';
          }else{
            record.hidden=true;if(options)options.hidden=true;
            footer.querySelector('[data-hint]').hidden=true;
            footer.querySelector('[data-finish]').hidden=true;
            mail.className='c-btn';footer.prepend(mail);links.append(copy);
            waiting.textContent='I sent it';
            const already=waiting.cloneNode(false);already.textContent='Already sent? Enter quote';
            pad.querySelector('h1').after(message);
            message.after(waiting,already);
          }
        }else page.querySelector('[data-pause]')?.remove();
        if(extras.children.length>1)pad.append(extras);
      }
      var btn = page.querySelector('[data-finish]'), hintEl = page.querySelector('[data-hint]'), ta = page.querySelector('.s-msg'), mail = page.querySelector('[data-mail]');
      function val(name) { var x = page.querySelector('[name="' + name + '"]'); return x ? x.value.trim() : ''; }
      function amt(name) { var v = val(name).replace(/[$,\s]/g, ''); return v !== '' && /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : null; }
      function problem() {
        if (needsAnswer && !val('note') && !G.milestoneAnswers(guide(),s.id,page.querySelector('[data-mq-task]')?.dataset.mqTarget)?.allAnswered) return 'Answer the questions or add a task note to complete this step.';
        if (stage === 'quote' && amt('quote') === null) return 'Add the total they quoted to finish this step.';
        if (stage === 'order' && amt('paid') === null) return 'Add what you paid. Leave this step open until you have really ordered.';
        if (stage === 'receive' && (!G.isDate(val('receivedOn')) || val('receivedOn') > g.asOf)) return 'Pick the day it arrived, today or earlier.';
        if (as.view === 'missing') { var left = guide().shop.needs.filter(function (q) { return q.tier === 'essential' && q.group !== 'software' && ['open', 'researching', 'awaiting', 'quoted'].indexOf(q.state) >= 0; }); if (left.length) return 'Still to order or set aside: ' + left.map(function (q) { return lower(q.title); }).join(', ') + '.'; }
        if (as.view === 'spaces' && !guide().spaces.items.length) return 'Add at least one space you have seen.';
        return '';
      }
      function check() { var p = problem(); btn.disabled = !!p; hintEl.textContent = p; }
      function mailto() { if (mail && ta) mail.href = 'mailto:?subject=' + encodeURIComponent('A question from ' + (g.practiceName || 'a new aesthetic practice')) + '&body=' + encodeURIComponent(ta.value); }
      page.addEventListener('milestone-answer-saved',check);
      check(); mailto();
      page.addEventListener('input', function (e) {
        var t = e.target;
        if (t === ta) return mailto();
        if (singleStep && t.name === 'note') saveDraft();
        // A space's name and monthly total save as she types, without redrawing under her fingers.
        if (t.dataset && t.dataset.sp) { var card = t.closest('[data-space]'), p2 = {}; p2[t.dataset.sp] = t.dataset.sp === 'rent' ? t.value.replace(/[$,\s]/g, '') : t.value; state.guide = G.setSpace(state.guide, card.dataset.space, p2); save(true); return; }
        check();
      });
      function redraw(sel, html) { var box = page.querySelector(sel); if (box) box.outerHTML = html; check(); }
      page.addEventListener('click', function (e) {
        var t = e.target;
        if (t.closest('[data-copy]')) {
          var done = function () { toast('Message copied. Paste it into an email or a contact form.'); };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); toast('Select all and copy.'); }); else { ta.select(); try { document.execCommand('copy'); done(); } catch (err) { toast('Select all and copy.'); } }
          return;
        }
        var weekButton = t.closest('[data-step-week]');
        if (weekButton && host.canWrite()) {
          var current = guide(), pinned = current.roadmap.items.find(i => i.id === s.id)?.week === current.desk.weekOf;
          host.change(p => G.pinStep(p,GK,s.id,pinned ? '' : current.desk.weekOf),true);
          weekButton.setAttribute('aria-pressed',String(!pinned));
          weekButton.textContent = pinned ? '+ This week' : 'On this week';
          return;
        }
        var whoBtn = t.closest('[data-who]');
        if (whoBtn) { state.guide = G.assignStep(state.guide, GK, s.id, whoBtn.dataset.who); save(true); page.querySelectorAll('[data-who]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === whoBtn)); }); toast(whoBtn.dataset.who ? 'Given to ' + whoBtn.dataset.who + '. Send their list from Practice.' : 'Back with you.'); return; }
        var tier = t.closest('[data-tier]');
        if (tier) {
          const need = needOf(guide(), as.need);
          if (hasRecordedItem(need)) { toast('Your recorded item stays in place.'); return; }
          window.MMVisionMoney.preview(host, need.title, p=>G.setBuy(p,GK,as.need,{product:tier.dataset.tier},today()),()=>show(true));
          return;
        }
        if (t.closest('[data-add-space]')) { var usedIds = guide().spaces.items.map(function (x) { return x.id; }), free = ['s1', 's2', 's3', 's4'].find(function (i2) { return usedIds.indexOf(i2) < 0; }); if (free) { state.guide = G.setSpace(state.guide, free, {}); save(true); redraw('.sp-box', spacesBlock(guide())); var fresh2 = page.querySelector('[data-space="' + free + '"] [data-sp=name]'); if (fresh2) fresh2.focus(); } return; }
        var spCard = t.closest('[data-space]');
        if (spCard && t.closest('button')) {
          var sid = spCard.dataset.space, cur = guide().spaces.items.find(function (x) { return x.id === sid; }), hasBtn = t.closest('[data-has]');
          if (hasBtn) { var hp = { has: {} }; hp.has[hasBtn.dataset.has] = !cur.has[hasBtn.dataset.has]; state.guide = G.setSpace(state.guide, sid, hp); }
          else if (t.closest('[data-use]')) state.guide = G.setSpace(state.guide, sid, { use: cur.use === 'yes' ? '' : 'yes' });
          else if (t.closest('[data-drop]')) state.guide = G.setSpace(state.guide, sid, null);
          else if (t.closest('[data-pick]')) { state.guide = G.setSpace(state.guide, sid, { picked: true }); if (cur.rent !== null) { state.sim.rent = cur.rent; toast('Chosen. ' + money2(cur.rent) + ' is now the rent in your monthly costs.'); session.records.push('Chose a space at ' + money2(cur.rent) + ' a month'); } else toast('Chosen. Add its monthly total when you have it.'); }
          save(true); buzz(8); redraw('.sp-box', spacesBlock(guide())); return;
        }
        var ownBtn = t.closest('[data-own]');
        if (ownBtn) {
          var q = needOf(guide(), ownBtn.dataset.own), on = q.state !== 'owned';
          state.guide = G.setBuy(state.guide, GK, q.id, { status: on ? 'owned' : (q.fromAnswers || (currentAnswers().owned || []).indexOf(q.id) >= 0 ? 'researching' : 'open') }, today()); save(true); buzz(8);
          var keep = body.scrollTop; show(true); body.scrollTop = keep; return;
        }
        if (t.closest('[data-wait]')) { state.guide = G.setBuy(state.guide, GK, as.need, { status: 'awaiting' }, today()); save(); session.records.push('Sent the request for your ' + lower(n ? n.title : 'item')); return singleStep ? show(true) : pausePage(s); }
        if (t.closest('[data-pause]')) { saveDraft(); return pausePage(s); }
        if (t.closest('[data-skip]')) { saveDraft(); return advance(true); }
        if (t.closest('[data-finish]') && !btn.disabled) complete();
      });
      function saveDraft() { if (page.querySelector('[name=note]')) { state.guide = G.noteStep(state.guide, GK, s.id, val('note')); save(true); } }
      function complete() {
        var said = '';
        if (stage === 'quote') { var patch = { quote: amt('quote') }; if (G.isDate(val('eta'))) patch.eta = val('eta'); if (page.querySelector('[name=name]')) { patch.product = 'other'; patch.name = val('name'); } state.guide = G.setBuy(state.guide, GK, as.need, patch, today()); said = 'Quote saved. Your budget now counts ' + money2(patch.quote) + ' for your ' + lower(n.title) + ' instead of the listed price.'; session.records.push('Recorded a quote of ' + money2(patch.quote) + ' for your ' + lower(n.title)); }
        else if (stage === 'order') { var po = { status: 'ordered', paid: amt('paid'), ref: val('ref') }; if (G.isDate(val('eta'))) po.eta = val('eta'); state.guide = G.setBuy(state.guide, GK, as.need, po, today()); said = 'Order recorded. ' + money2(po.paid) + ' moved from planned to spent.'; session.records.push('Ordered your ' + lower(n.title) + ' for ' + money2(po.paid)); }
        else if (stage === 'receive') { state.guide = G.setBuy(state.guide, GK, as.need, { status: 'received', receivedOn: val('receivedOn') }, today()); toInventory(needOf(guide(), as.need)); said = 'Your ' + lower(n.title) + ' is in your practice now.'; session.records.push('Received your ' + lower(n.title)); }
        else {
          if (page.querySelector('[name=note]')) state.guide = G.noteStep(state.guide, GK, s.id, val('note'));
          if (page.querySelector('[name=rent]') && amt('rent') !== null) { state.sim.rent = amt('rent'); said = 'Saved. ' + money2(amt('rent')) + ' is now the rent in your monthly costs.'; session.records.push('Recorded rent of ' + money2(amt('rent')) + ' a month'); }
          state.guide = G.setStep(state.guide, GK, s.id, true, today());
        }
        session.steps.push(s.title);
        save(); buzz(18);
        btn.disabled = true; btn.classList.add('is-saved'); btn.innerHTML = TICK + '<span>Saved</span>';
        after(620, function () {
          var fresh = areaOf(guide(), areaId);
          if (fresh.done) return ceremony(layer, areaId);
          toast(said || 'Done. ' + (C.openSteps(fresh).length ? C.word(C.openSteps(fresh).length) + ' to go in ' + fresh.name + '.' : ''));
          advance();
        });
      }
    }
    function advance(skipped) {
      if (singleStep) return closeThen(layer,refresh);
      g = guide(); a = areaOf(g, areaId);
      var open = C.openSteps(a).map(function (s) { return s.id; });
      var later = queue.slice(at + 1).filter(function (id) { return open.indexOf(id) >= 0; }), fresh = open.filter(function (id) { return queue.indexOf(id) < 0; });
      var nextId = later[0] || fresh[0] || (skipped ? open.find(function (id) { return id !== queue[at]; }) : '');
      if (nextId) { queue = open; at = queue.indexOf(nextId); return show(false); }
      pausePage(null);
    }
    /* Stopping for now: what she did, what is saved, and exactly where she picks up. */
    function pausePage(current) {
      g = guide(); a = areaOf(g, areaId);
      var open = C.openSteps(a), d = a.decisions.find(function (q) { return q.status === 'open'; }), resume = current && open.find(function (s) { return s.id === current.id; }) || open[0] || null;
      if (resume) { ui.resume[areaId] = resume.id; saveUi(); }
      paintSegs(resume ? resume.id : '');
      var didList = session.decisions.map(function (x) { return 'Chose ' + lower(x); }).concat(session.records).concat(session.steps.filter(function (t) { return !session.records.length || true; }).map(function (t) { return 'Finished: ' + t; }));
      var seen = Object.create(null); didList = didList.filter(function (x) { if (seen[x]) return false; seen[x] = true; return true; }).slice(-5);
      var soon = g.events.filter(function (e) { return e.kind === 'step' && e.date >= g.asOf; })[0], late = g.money.late[0];
      var watch = late ? 'Your ' + lower(late.title) + ' is expected ' + fmt(late.buy.eta, 'long') + ', after your opening date.' : open.some(function (s) { return s.overdue; }) ? 'One step here is past its date. It is fine to move it.' : soon ? 'Next date on your road: ' + soon.title + ', ' + fmt(soon.date) + '.' : '';
      var page = swap(body, '<div class="c-pad c-rest s-pause"><div class="s-row" aria-hidden="true">' + C.road(g).stairs.map(function (st) { return candle(st.state === 'lit', 'is-mini' + (st.id === areaId ? ' is-here' : '')); }).join('') + '</div>' + '<p class="c-eyebrow">' + esc(a.name) + ' · ' + a.doneCount + ' of ' + a.total + ' done</p><h1>That’s enough for now.</h1><p class="c-lead">Everything is saved. Nothing is lost.</p>' +
        (didList.length ? '<section class="s-sum"><h2>What you did</h2><ul>' + didList.map(function (x) { return '<li>' + TICK + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul></section>' : '') +
        '<section class="s-sum is-next"><h2>Where you pick up</h2><p>' + (resume ? '<strong>' + esc(resume.title) + '</strong>' + (resume.assist && resume.assist.need && needOf(g, resume.assist.need) && needOf(g, resume.assist.need).state === 'awaiting' ? ' You are waiting on the supplier’s reply.' : ' ' + resume.minutes + ' min, ' + esc(dueText(resume)) + '.') + (open.length > 1 ? ' Then ' + C.word(open.length - 1).toLowerCase() + ' more in ' + esc(a.name) + '.' : '') : d ? '<strong>' + esc(d.title) + '</strong> One choice, and this candle is close.' : 'Nothing left on this stretch.') + '</p></section>' +
        (watch ? '<p class="s-watch">' + esc(watch) + '</p>' : '') + '</div>' +
        '<footer class="c-foot"><button type="button" class="c-btn" data-act="close">Back to my road</button>' + (resume ? '<button type="button" class="c-text" data-more>Keep going: ' + esc(lower(stepCta(resume, resume.assist && resume.assist.need ? needOf(g, resume.assist.need) : null))) + '</button>' : d ? '<button type="button" class="c-text" data-next>' + esc(decideCta(d)) + '</button>' : '') + '</footer>', false);
      var more = page.querySelector('[data-more]'), nx = page.querySelector('[data-next]');
      if (more) more.addEventListener('click', function () { queue = C.openSteps(areaOf(guide(), areaId)).map(function (s) { return s.id; }); at = Math.max(0, queue.indexOf(resume.id)); show(true); });
      if (nx) nx.addEventListener('click', function () { decisionFlow(d.id, layer); });
    }
  }

  /* ---------- the moment a candle lights: only when a whole milestone is really complete ---------- */
  function ceremony(layer, areaId) {
    state.guide = G.markLit(state.guide, GK, areaId, today()); save(true);
    var g = guide(), a = areaOf(g, areaId), r = C.road(g);
    var unlocked = g.areas.filter(function (x) { return x.after.indexOf(a.id) >= 0 && !x.locked && !x.done; });
    var nextArea = unlocked.find(function (x) { return x.id !== 'opening'; }) || (g.nextAreaId ? areaOf(g, g.nextAreaId) : null);
    delete ui.resume[areaId]; saveUi();
    layer.classList.add('is-ceremony'); setSegs(layer, 0, 0); layer.querySelector('.c-flow-tag').textContent = '';
    var body = layer.querySelector('.c-flow-body'), all = r.lit === r.total;
    var made = a.decisions.filter(function (d) { return d.chosen; }).map(function (d) { return d.chosen.label; });
    var got = g.shop.needs.filter(function (n) { return inHand(n) && a.steps.some(function (s) { return s.assist && s.assist.need === n.id; }); }).map(function (n) { return n.title + ' ' + lower(STATUS[n.state]); });
    var inPlace = made.concat(got).slice(0, 4);
    swap(body, '<div class="c-moment"><div class="c-moment-candle">' + candle(true, 'is-hero') + '<i></i><i></i><i></i><i></i><i></i></div><p class="c-eyebrow">' + esc(a.name) + ' is complete</p><h1>Another candle lit.</h1><p class="c-lead">' + (all ? 'Every candle on your road is lit. Your plan is prepared.' : C.word(r.lit) + ' of ' + C.word(r.total).toLowerCase() + ' on your road to opening.') + '</p>' +
      window.MMCandleCeremony.roadArt(r,esc,areaId) +
      (inPlace.length ? '<p class="c-moment-list">' + inPlace.map(esc).join(' · ') + '</p>' : '') +
      unlocked.map(function (u) { return '<p class="c-unlocked"><span>Now open</span>' + esc(u.name) + ' · aim for ' + esc(fmt(u.target, 'long')) + '</p>'; }).join('') +
      (all ? '<p class="c-moment-fine">Lighting your candles means your plan is prepared. Only your board, insurer and adviser can confirm what you still need before you open.</p>' : '') + '</div>' +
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
      // What the menu changed: her plan with everything she was considering, against the plan she has now.
      var everything = copy(state.guide); everything.menu = everything.menu || {};
      g.menu.items.forEach(function (m) { everything.menu[m.id] = Object.assign({}, everything.menu[m.id], { place: 'now' }); });
      var full = G.build({ answers: state.answers, progress: everything, knowledge: GK, asOf: today() }), x = C.diff(full, g);
      var list = plannable(g.shop), ess = list.filter(function (n) { return n.tier === 'essential'; }), mine = list.filter(function (n) { return n.state === 'owned'; }), waits = g.shop.needs.filter(function (n) { return n.state === 'waits' && n.tier !== 'later'; });
      var nowNames = g.menu.now.map(function (m) { return m.name.toLowerCase(); }), laterNames = g.menu.later.map(function (m) { return m.name.toLowerCase(); });
      var lines = [];
      if (list.length) lines.push(['Your opening list has ' + list.length + ' things for ' + (nowNames.join(' and ') || 'your services'), 'Essentials: ' + ess.map(function (n) { return lower(n.title); }).join(', ') + '.' + (mine.length ? ' You already have ' + mine.map(function (n) { return lower(n.title); }).join(' and ') + '.' : '')]);
      if (laterNames.length) lines.push(['Off your list and your budget for now: ' + (waits.map(function (n) { return lower(n.title); }).join(', ') || laterNames.join(', ')), (x.removed.length ? x.removed.length + ' ' + C.plural(x.removed.length, 'step') + ' and ' : '') + (x.paperworkRemoved.length ? x.paperworkRemoved.length + ' ' + C.plural(x.paperworkRemoved.length, 'requirement') + ' ' : '') + 'come back the day you add ' + laterNames.join(' or ') + '.']);
      var cs = g.complySummary; if (cs && cs.total) lines.push([cs.total + ' ' + C.plural(cs.total, 'requirement') + ' to confirm for these services', 'They are listed in Practice with your board’s own link. Your board decides what your license covers.']);
      if (g.next && g.next.title) lines.push(['Next: ' + g.next.title, g.next.kind === 'decision' ? 'We narrowed the options and checked the prices.' : 'It is waiting on your road.']);
      session.decisions.push('your launch menu: ' + (nowNames.join(' and ') || 'nothing yet'));
      var n = g.next, primary = n && n.kind !== 'menu' ? nextCta(n) : '';
      var page = swap(body, '<div class="c-pad c-chosen"><div class="c-chosen-mark">' + candle(true, 'is-hero') + '</div><p class="c-eyebrow">Launch menu · saved</p><h1>' + (g.menu.now.length ? 'Opening with ' + esc(nowNames.join(' and ')) + '.' : 'Nothing to open with yet.') + '</h1><p class="c-lead">Here is what that decided.</p>' +
        '<div class="c-menu-chips">' + g.menu.items.map(function (m, i) { return '<button type="button" class="c-menu-chip' + (m.place === 'later' ? ' is-later' : '') + '" data-edit="' + i + '"><span>' + icon(m.icon) + '</span>' + esc(m.name) + '<small>' + (m.place === 'later' ? 'Later' : 'Opening') + '</small></button>'; }).join('') + '</div>' +
        '<ul class="c-ripple">' + lines.map(function (it, i) { return '<li style="--i:' + i + '"><span class="c-ripple-dot"></span><div><p><b>' + esc(it[0]) + '</b></p><small>' + esc(it[1]) + '</small></div></li>'; }).join('') + '</ul></div><footer class="c-foot">' + (primary ? '<button type="button" class="c-btn" data-go>' + esc(primary) + '</button><button type="button" class="c-text" data-act="close">Back to my road</button>' : '<button type="button" class="c-btn" data-act="close">See my road</button>') + '</footer>', back);
      page.addEventListener('click', function (e) {
        var edit = e.target.closest('[data-edit]'); if (edit) { at = Number(edit.dataset.edit); service(true); return; }
        if (e.target.closest('[data-go]')) { if (n.kind === 'decision') decisionFlow(n.id, layer); else stepFlow(n.areaId, n.id, layer); }
      });
    }
  }

  /* ---------- Build: her opening list, curated from her services ---------- */
  var ART_FOR_GROUP = { room: 'bed', skincare: 'bottles', devices: 'pen', software: 'calendar', supplies: 'trolley' };
  function priceLine(p) {
    var pr = p.price;
    if (pr.kind === 'quote') return '<span class="b-price is-quote">By quote</span>';
    if (pr.kind === 'monthly') return '<span class="b-price">' + money2(pr.monthly) + '<small>/mo</small></span>';
    if (pr.kind === 'lease') return '<span class="b-price">' + money2(pr.monthly) + '<small>/mo lease</small></span>';
    if (pr.kind === 'setup') return '<span class="b-price">' + money2(pr.monthly) + '<small>/mo + ' + money(pr.upfront) + '</small></span>';
    return '<span class="b-price">' + (pr.promo !== null && pr.promo !== undefined ? '<s>' + money(pr.upfront) + '</s> ' + money(pr.promo) : money(pr.upfront)) + '</span>';
  }
  function needSub(q) {
    var b = q.buy || {}, nm = q.name ? ' · ' + q.name : '';
    if (q.coveredBy) return 'Already covered by ' + q.coveredBy + '. Confirm it meets your needs.';
    if (q.quoteExpired) return 'Quote expired. Confirm the price again.';
    if (q.cost && q.cost.stale) return 'Listed price needs checking again' + nm;
    if (q.cost && q.cost.partial) return 'Only part of the cost is known' + nm;
    if (q.state === 'owned') return 'Already yours';
    if (q.state === 'received') return 'Received ' + fmt(b.receivedOn, 'short') + nm;
    if (q.state === 'ordered') return 'Ordered' + (b.eta ? ' · arrives ' + fmt(b.eta, 'short') : '') + nm;
    if (q.state === 'quoted') return 'Quoted ' + money2(b.quote) + nm;
    if (q.state === 'awaiting') return 'Waiting on a quote' + nm;
    if (q.state === 'researching') return q.name ? 'In your plan · ' + q.name : 'In your plan · not chosen yet';
    if (q.state === 'deferred') return 'Set aside for later';
    if (q.state === 'dropped') return 'Not needed';
    if (q.state === 'waits') return 'Waits until you add ' + q.waitsFor.map(function (s) { return { skin: 'facials', micro: 'microneedling' }[s] || s; }).join(' or ');
    var priced = q.products.filter(function (p) { return p.price.kind !== 'quote'; });
    if (!q.products.length) return 'We have not checked prices for this yet';
    if (!priced.length) return q.products.length + ' ' + C.plural(q.products.length, 'option') + ' · price by quote';
    var from = Math.min.apply(null, priced.map(function (p) { return p.price.kind === 'cash' ? p.price.upfront : p.price.monthly || 0; }));
    var monthly = priced.every(function (p) { return p.price.kind === 'monthly' || p.price.kind === 'setup'; });
    return q.products.length + ' checked ' + C.plural(q.products.length, 'option') + (from === 0 ? ' · a free plan is listed' : ' · from ' + money2(from) + (monthly ? '/mo' : ''));
  }
  function needThumb(q) {
    var rec = q.product ? q.product.record : null;
    return '<span class="b-need-art">' + thumb(rec, q.art, 'is-fill') + (inHand(q) ? '<span class="b-need-tick">' + TICK + '</span>' : '') + '</span>';
  }
  function needRow(q, i) {
    return '<button type="button" class="b-need is-' + q.state + '" data-act="need" data-v="' + esc(q.id) + '" style="--i:' + (i || 0) + '">' + needThumb(q) + '<span class="c-row-main"><strong>' + esc(q.title) + '</strong><small>' + esc(needSub(q)) + '</small></span>' + (q.tier === 'essential' && q.state === 'open' ? '<span class="c-tag is-rose">Essential</span>' : q.late ? '<span class="c-tag is-warn">Late</span>' : '') + CHEV + '</button>';
  }
  function budgetNotices(g){var b=g.money, rows=[];if(g.menu&&g.menu.cleared)rows.push(['No opening services selected','Your original assessment choices will not return automatically. Choose your services again when you are ready.']);if((b.notResearched||[]).length)rows.push(['Research still needed',b.notResearched.join(', ')+'. These costs are not in your known total.']);(b.partial||[]).forEach(function(n){rows.push([n.title,n.cost.partial==='lease'?'Only the first payment is counted. Confirm the full lease commitment.':'Only part of this cost is counted. Confirm what else you must pay.',n.id])});(b.expired||[]).forEach(function(n){rows.push([n.title,'Your quote has expired. Ask the supplier to confirm it.',n.id])});(b.stale||[]).forEach(function(n){rows.push([n.title,'Check the listed price again. Last checked '+fmt(n.cost.checkedOn,'long')+'.',n.id])});return rows.length?'<section class="c-card m-plan"><header class="c-card-head"><h2>Before you count on this budget</h2><span>'+ (b.toCheck?esc(String(b.toCheck))+' prices to recheck':'')+'</span></header>'+rows.map(function(r){return '<div class="c-note"><p><strong>'+esc(r[0])+'</strong> '+esc(r[1])+'</p>'+(r[2]?'<button type="button" class="c-text" data-act="need" data-v="'+esc(r[2])+'">Review item</button>':'<button type="button" class="c-text" data-act="vision">Review my vision</button>')+'</div>'}).join('')+'</section>':''}
  function purchaseQueue(shop){var groups=shop.queue&&shop.queue.groups||{}, names={review:'Review first',compare:'Compare before buying',planned:'In your plan',buyWhenConvenient:'Buy when convenient',alreadyHave:'Already covered or in hand',later:'For later'};return shop.queue&&shop.queue.count?'<section class="c-card m-plan"><header class="c-card-head"><h2>What to do next</h2></header>'+shop.queue.order.map(function(key){var rows=groups[key]||[];return rows.length?'<details class="b-later"'+(key==='review'?' open':'')+'><summary>'+esc(names[key]||key)+' · '+rows.length+'</summary><div class="b-list">'+rows.map(function(r){return '<button type="button" class="m-line" data-act="need" data-v="'+esc(r.id)+'"><span class="c-row-main"><strong>'+esc(r.title)+'</strong><small>'+esc(r.why)+'</small></span>'+CHEV+'</button>'}).join('')+'</div></details>':''}).join('')+'</section>':''}
  function visionItems(vision) {
    var items = new Map();
    Object.values(vision.collection.byService).forEach(function (group) {
      group.items.forEach(function (item) { items.set(item.id,item); });
    });
    return Array.from(items.values());
  }
  function openingOrderPicks(v) {
    var products = visionItems(v).filter(function (p) { return p.kind === 'product' && p.state === 'planned'; });
    if (!products.length) return '';
    var ui = window.MMCompanionUI.create(host);
    return '<section class="c-card m-plan"><h2>Planned skincare</h2>'+products.map(function (p) {
      var coverage = p.covered === 'uncosted' ? 'Cost still open' : p.covered ? 'Covered by your opening order estimate' : 'Cost to confirm';
      return '<button class="m-line fa-order-pick" data-act="vision-item" data-v="'+esc(p.id)+'">'+ui.pic(p)+'<span class="c-row-main"><strong>'+esc(p.name)+'</strong><small>'+coverage+(ui.visualLabel(p)==='Illustration only'?' · Category illustration':'')+'</small></span>'+CHEV+'</button>';
    }).join('')+'</section>';
  }
  function buildView() {
    var g = guide(), shop = g.shop, b = g.money, room = plannable(shop), hand = room.filter(inHand).length, planned = room.filter(inPlan).length;
    var later = shop.needs.filter(function (q) { return q.tier === 'later' && q.state !== 'waits'; });
    var waits = shop.needs.filter(function (q) { return q.state === 'waits'; });
    var aside = shop.needs.filter(function (q) { return q.state === 'dropped' || (q.state === 'deferred' && q.tier !== 'later'); });
    var meter = '<div class="b-meter" aria-hidden="true">' + room.map(function (q) { return '<i class="' + (inHand(q) ? 'is-on' : inPlan(q) ? 'is-plan' : '') + '"></i>'; }).join('') + '</div>';
    var live = function (q) { return q.tier !== 'later' && q.state !== 'waits' && q.state !== 'dropped' && q.state !== 'deferred'; };
    var groups = shop.groups.map(function (gr) {
      var rows = gr.needs.filter(live); if (!rows.length) return '';
      return '<section class="b-group" id="b-' + gr.id + '"><header class="b-group-head"><h2>' + esc(gr.name) + '</h2><span>' + rows.filter(inHand).length + ' of ' + rows.length + ' in hand</span></header><div class="b-list">' + rows.map(needRow).join('') + '</div></section>';
    }).join('');
    var chips = shop.groups.map(function (gr) { return gr.needs.some(live) ? '<button type="button" class="b-chip" data-act="jump" data-v="b-' + gr.id + '">' + art(ART_FOR_GROUP[gr.id]) + esc(gr.name) + '</button>' : ''; }).join('');
    return '<div class="b-build"><header class="c-head"><p class="c-eyebrow">Build your practice</p><h1>Your opening list, as it takes shape.</h1><p class="c-lead">Made for ' + esc(serviceWords(shop)) + '. Prices are each company’s regular listed price, checked ' + esc(fmt(shop.checkedOn, 'long')) + '.</p></header>' +
      '<section class="b-summary"><div><strong>' + hand + ' of ' + room.length + '</strong><span>in hand' + (planned ? ', ' + planned + ' more in your plan' : '') + '</span></div><div><strong>' + money(b.known) + '</strong><span>' + (!b.complete || b.toCheck ? 'known so far, more to confirm' : 'spent, quoted or planned') + '</span></div>' + meter + '<p class="b-legend"><span><i class="is-on"></i>In hand</span><span><i class="is-plan"></i>In your plan</span><span><i></i>To choose</span></p></section>' +
      budgetNotices(g) + openingOrderPicks(g.vision) + purchaseQueue(shop) + '<nav class="b-chips" aria-label="Categories">' + chips + '</nav>' + groups +
      (later.length ? '<section class="b-group"><header class="b-group-head"><h2>When you’re ready to grow</h2><span>Not needed to open</span></header><details class="b-later"><summary>' + later.length + ' add-ons we checked for later' + CHEV + '</summary><div class="b-list">' + later.map(needRow).join('') + '</div></details></section>' : '') +
      (waits.length ? '<section class="b-group"><header class="b-group-head"><h2>Waiting on your menu</h2><span>Off your budget</span></header><div class="b-list">' + waits.map(needRow).join('') + '</div></section>' : '') +
      (aside.length ? '<section class="b-group"><header class="b-group-head"><h2>Set aside</h2><span>Off your budget</span></header><div class="b-list">' + aside.map(needRow).join('') + '</div></section>' : '') + '</div>';
  }

  function hasRecordedItem(q) {
    return !!q && (q.fromAnswers || q.committed || q.buy?.status === 'owned' || q.buy?.quote != null || q.buy?.paid != null);
  }
  /* One need, as a sheet: where its purchase stands, what to do next, and the checked options. */
  var TRACK = [['researching', 'In plan'], ['quoted', 'Quoted'], ['ordered', 'Ordered'], ['received', 'Received']];
  function needSheet(id) {
    var layer = openLayer('sheet', 'Item', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"></div>'), form = '';
    function buy(patch, said) {
      const need = needOf(guide(), id);
      if (hasRecordedItem(need) && patch.product && (patch.product !== need.buy?.product || patch.name !== need.buy?.name)) {
        toast('Your recorded item stays in place. Compare the new option separately.'); return;
      }
      window.MMVisionMoney.preview(host,need.title,plan => G.setBuy(plan,GK,id,patch,today()),function () {
        if (patch.status === 'received') { toInventory(needOf(guide(), id)); save(true); }
        form = ''; refreshBelow(); if (said) toast(said);
      });
    }
    layer._render = function () {
      var g = guide(), q = needOf(g, id); if (!q) return;
      var b = q.buy || {}, committed = q.state === 'ordered' || q.state === 'received', step = Math.max(0, TRACK.findIndex(function (t) { return t[0] === (q.state === 'awaiting' ? 'researching' : q.state); }));
      var head = '<header class="b-sheet-head"><span class="b-sheet-art">' + art(q.art) + '</span><div><p class="c-eyebrow">' + esc(q.tierLabel) + (q.state === 'waits' ? ' · waits on your menu' : '') + '</p><h2>' + esc(q.title) + '</h2><p class="c-muted">' + esc(q.why) + '</p></div></header>';
      var status = '';
      if (inPlan(q) || committed) {
        var acts = q.state === 'received' ? '<p class="b-owned">' + TICK + '<span><strong>In your practice since ' + esc(fmt(b.receivedOn, 'long')) + '.</strong>' + (b.paid !== null ? ' You paid ' + money2(b.paid) + '.' : '') + '</span></p>'
          : form === 'quote' ? '<form class="b-form" data-form="quote">' + field('Total delivered price', 'quote', 'money', b.quote) + field('Expected delivery date (optional)', 'eta', 'date', b.eta, 'min="' + g.asOf + '"') + '<div class="b-form-acts"><button type="submit" class="c-btn">Save my quote</button><button type="button" class="c-text" data-cancel>Cancel</button></div></form>'
          : form === 'order' ? '<form class="b-form" data-form="order">' + field('What you actually paid', 'paid', 'money', b.paid !== null && b.paid !== undefined ? b.paid : q.cost.value) + field('Expected delivery date (optional)', 'eta', 'date', b.eta, 'min="' + g.asOf + '"') + '<div class="b-form-acts"><button type="submit" class="c-btn">Record my order</button><button type="button" class="c-text" data-cancel>Cancel</button></div></form>'
          : form === 'receive' ? '<form class="b-form" data-form="receive">' + field('The day it arrived', 'receivedOn', 'date', g.asOf, 'max="' + g.asOf + '"') + '<div class="b-form-acts"><button type="submit" class="c-btn">It arrived. Add it to my practice</button><button type="button" class="c-text" data-cancel>Cancel</button></div></form>'
          : '<div class="b-acts">' + (q.state === 'ordered' ? '<button type="button" class="c-btn" data-form-open="receive">Record my delivery</button><button type="button" class="c-text" data-back="quoted">I have not ordered it after all</button>' : (q.state === 'quoted' ? '<button type="button" class="c-btn" data-form-open="order">Record my order</button><button type="button" class="c-text" data-form-open="quote">Change the quote</button>' : '<button type="button" class="c-btn" data-form-open="quote">Record my delivered quote</button><button type="button" class="c-text" data-form-open="order">I already ordered it</button>' + (q.state === 'researching' ? '<button type="button" class="c-text" data-status="awaiting">I asked. Waiting on a reply</button>' : ''))) + '</div>';
        status = '<section class="b-status">' + productStrip(q).replace('data-act="need"', 'data-product-open="' + esc(q.product ? q.product.id : '') + '"') +
          '<ol class="b-track" aria-label="Where this purchase stands">' + TRACK.map(function (t, i) { return '<li class="' + (i < step ? 'is-done' : i === step ? 'is-on' : '') + '"><i></i><span>' + t[1] + '</span></li>'; }).join('') + '</ol>' +
          (q.late ? '<p class="s-warn">Expected ' + esc(fmt(b.eta, 'long')) + ', after your opening date.</p>' : '') + acts + '</section>';
      }
      var quoted = q.candidates.filter(function (c) { return c.quote !== null; }).sort(function (a, b) { return a.quote - b.quote; });
      var cmp = q.candidates.length && !committed ? '<section class="b-compare"><header><h3>Comparing ' + C.word(q.candidates.length).toLowerCase() + '</h3><span>Record what each one tells you</span></header>' +
        (quoted.length > 1 ? '<p class="sp-sum">Lowest quote so far: ' + esc(quoted[0].record.vendor.split(' / ')[0] + ' ' + quoted[0].record.product) + ', ' + money2(quoted[0].quote) + '.</p>' : '') +
        q.candidates.map(function (c) { var r = c.record; return '<div class="b-cmp" data-cand="' + esc(c.id) + '"><button type="button" class="b-cmp-top" data-product="' + esc(c.id) + '">' + thumb(r, q.art) + '<span class="c-row-main"><strong>' + esc(r.vendor.split(' / ')[0] + ' ' + r.product) + '</strong><small>' + esc(r.verifyFirst || r.basis || '') + '</small></span>' + priceLine(c) + '</button><div class="b-cmp-bot"><span class="s-money"><b>$</b><input type="text" inputmode="decimal" data-cq value="' + (c.quote === null ? '' : c.quote) + '" placeholder="Their quote" aria-label="What ' + esc(r.vendor) + ' quoted you" autocomplete="off"></span><button type="button" class="c-btn is-quiet" data-cpick>Choose this one</button><button type="button" class="c-text" data-cdrop>Remove</button></div></div>'; }).join('') + '</section>' : '';
      var hint = q.choice && q.state === 'open' && q.products.some(function (p) { return p.match; }) ? '<p class="b-hint">' + candle(true, 'is-mini') + '<span>You chose ' + esc(lower(q.choice)) + ' in your journey, so those come first.</span></p>' : '';
      var cards = q.products.map(function (p, i) {
        var r = p.record;
        return '<button type="button" class="b-opt' + (p.chosen ? ' is-chosen' : '') + (p.match ? ' is-match' : '') + '" data-product="' + esc(p.id) + '" style="--i:' + i + '">' + thumb(r, q.art) + '<span class="c-row-main"><small>' + esc(r.vendor) + '</small><strong>' + esc(r.product) + '</strong><em>' + esc(r.capability || r.fit || '') + '</em></span><span class="b-opt-side">' + priceLine(p) + (p.chosen ? '<span class="c-tag is-rose">In your plan</span>' : '') + '</span></button>';
      }).join('');
      var owned = q.state === 'owned';
      var more = owned ? '<button type="button" class="c-btn is-quiet b-own" data-status="' + (q.fromAnswers ? 'researching' : 'open') + '">I do not have this after all</button>'
        : q.state === 'waits' ? ''
          : '<div class="b-more">' + (q.ownable && !committed ? '<button type="button" class="c-text" data-status="owned">I already have one</button>' : '') + (!committed ? '<button type="button" class="c-text" data-other-open>I found another one</button>' : '') + (q.state !== 'deferred' && !committed ? '<button type="button" class="c-text" data-status="deferred">Set aside for later</button>' : '') + (q.state !== 'dropped' && q.tier !== 'essential' && !committed ? '<button type="button" class="c-text" data-status="dropped">I do not need this</button>' : '') + ((q.state === 'deferred' || q.state === 'dropped' || inPlan(q)) && !committed ? '<button type="button" class="c-text" data-status="open">' + (inPlan(q) ? 'Remove from my plan' : 'Put it back on my list') + '</button>' : '') + '</div>' +
          '<form class="b-form" data-form="other"' + (form === 'other' ? '' : ' hidden') + '>' + field('Supplier and model', 'name', 'text', b.product === 'other' ? b.name : '', 'maxlength="80" required') + '<div class="b-form-acts"><button type="submit" class="c-btn is-quiet">Add it to my plan</button></div></form>';
      layer.querySelector('.c-panel').setAttribute('aria-label', q.title);
      layer.querySelector('.c-sheet-body').innerHTML = head + (q.coveredBy ? '<p class="s-warn">' + esc(q.coveredBy) + ' already lists this function. Verify that it meets your needs before buying another tool.</p>' : '') + (q.quoteExpired ? '<p class="s-warn">Your quote expired. The old amount is not counted. Ask for a current quote.</p>' : '') + (q.cost.stale ? '<p class="s-warn">Check the listed price again. Last checked ' + esc(fmt(q.cost.checkedOn, 'long')) + '.</p>' : '') + (q.cost.partial ? '<p class="s-warn">Only part of this cost is counted. Confirm the full commercial terms.</p>' : '') + (owned ? '<div class="b-owned">' + TICK + '<span><strong>Already yours.</strong> It stays off your purchases and your budget.</span></div>' : '') + (q.cost.lease ? window.MMVisionMoney.lease(host,{...q.cost.lease,need:q}) : '') + '<button type="button" class="mmv-button" data-act="plan-cost" data-v="' + esc(q.id) + '">Plan an estimate or quote</button>' + status + hint + cmp +
        (q.products.length && !owned && !committed ? '<p class="b-opts-label">' + (inPlan(q) ? 'Compare with the other checked options' : q.products.length + ' checked ' + C.plural(q.products.length, 'option') + ', lowest regular price first') + '</p><div class="b-opts">' + cards + '</div>' : '') +
        (!q.products.length && q.state === 'open' ? '<div class="c-note"><p><strong>We have not checked prices for this yet.</strong> Add the one you find and record its price. Until then it counts as unknown, never as zero.</p></div>' : '') + more;
    };
    layer._render();
    layer.addEventListener('click', function (e) {
      var t = e.target, q = needOf(guide(), id);
      var p = t.closest('[data-product]') || t.closest('[data-product-open]'); if (p) { var pid = p.dataset.product || p.dataset.productOpen; if (pid) productSheet(pid, id); return; }
      var cand = t.closest('[data-cand]');
      if (cand && t.closest('[data-cpick]')) {
        if (hasRecordedItem(q)) { toast('Your recorded item stays in place. You can keep comparing these options.'); return; }
        const cid = cand.dataset.cand, candidate = q.candidates.find(c => c.id === cid);
        const decision = q.decision ? decisionOf(guide(),q.decision) : null;
        const option = decision?.options.find(o => o.product?.id === cid);
        const record = guide().shop.index[cid];
        window.MMVisionMoney.preview(host, 'Choose '+record.product, function (plan) {
          if (decision?.status === 'open') plan = G.choose(plan,GK,decision.id,option?.id || 'other',today(),option ? '' : record.vendor+' '+record.product);
          plan = G.setBuy(plan,GK,id,{product:cid},today());
          return candidate?.quote != null ? G.setBuy(plan,GK,id,{quote:candidate.quote,quotedOn:candidate.quotedOn,validUntil:candidate.validUntil},today()) : plan;
        }, refreshBelow);
        return;
      }
      if (cand && t.closest('[data-cdrop]')) { state.guide = G.setCandidate(state.guide, GK, id, cand.dataset.cand, null); save(true); layer._render(); return; }
      var fo = t.closest('[data-form-open]'); if (fo) { form = fo.dataset.formOpen; layer._render(); var first = layer.querySelector('.b-form input'); if (first) first.focus(); return; }
      if (t.closest('[data-cancel]')) { form = ''; layer._render(); return; }
      if (t.closest('[data-other-open]')) { form = form === 'other' ? '' : 'other'; layer._render(); var inp = layer.querySelector('[data-form=other] input'); if (inp && form) inp.focus(); return; }
      var back = t.closest('[data-back]'); if (back) { buy({ status: q.buy.quote !== null ? 'quoted' : 'researching', paid: null, orderedOn: '', ref: '' }, 'Order removed. Nothing counts as spent for it.'); return; }
      var st = t.closest('[data-status]'); if (!st) return;
      var to = st.dataset.status;
      buy({ status: to }, to === 'owned' ? 'Marked as yours. It is off your budget.' : to === 'deferred' ? 'Set aside. It is off your opening budget.' : to === 'dropped' ? 'Removed from your opening list.' : to === 'awaiting' ? 'Noted. We will keep it marked as waiting.' : '');
    });
    layer.addEventListener('change', function (e) {
      var inp = e.target; if (!inp.matches || !inp.matches('[data-cq]')) return;
      var v = inp.value.replace(/[$,\s]/g, '');
      state.guide = G.setCandidate(state.guide, GK, id, inp.closest('[data-cand]').dataset.cand, { quote: /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : '' }); save(true); layer._render();
    });
    layer.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, kind = f.dataset.form, get = function (n) { var x = f.elements[n]; return x ? x.value.trim() : ''; }, amt = function (n) { var v = get(n).replace(/[$,\s]/g, ''); return v !== '' && /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : null; }, q = needOf(guide(), id);
      if (kind === 'quote') { if (amt('quote') === null) return toast('Add the total they quoted.'); var pq = { quote: amt('quote') }; if (G.isDate(get('eta'))) pq.eta = get('eta'); buy(pq, 'Quote saved. Your budget counts ' + money2(pq.quote) + ' for your ' + lower(q.title) + '.'); }
      if (kind === 'order') { if (amt('paid') === null) return toast('Add what you paid.'); var po = { status: 'ordered', paid: amt('paid') }; if (G.isDate(get('eta'))) po.eta = get('eta'); buy(po, 'Order recorded. ' + money2(po.paid) + ' is now spent.'); }
      if (kind === 'receive') { var day = get('receivedOn'); if (!G.isDate(day) || day > today()) return toast('Pick the day it arrived, today or earlier.'); buy({ status: 'received', receivedOn: day }, 'Your ' + lower(q.title) + ' is in your practice now.'); }
      if (kind === 'other') { if (!get('name')) return; buy({ status: 'researching', product: 'other', name: get('name') }, 'Added. Record its price when you have it.'); }
    });
  }

  /* One product, the way a listing shows a place: what it is, what it costs, what to check. */
  function productSheet(recordId, needId, fromVision) {
    var layer = openLayer('sheet', 'Product', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body b-product"></div><footer class="b-bar"></footer>', 'is-tall');
    function find(g) { var hit = null; g.shop.needs.some(function (n) { if (needId && n.id !== needId) return false; var p = n.products.find(function (x) { return x.id === recordId; }); if (p) hit = { need: n, product: p }; return !!p; }); return hit; }
    layer._render = function () {
      var g = guide(), hit = find(g); if (!hit) return;
      var q = hit.need, p = hit.product, r = p.record, pr = p.price, supplies = (g.shop.supplies[r.id] || []).map(function (x) { return g.shop.index[x]; }).filter(Boolean), committed = q.state === 'ordered' || q.state === 'received';
      var fit = host.fit(q.id, r.id);
      var facts = [];
      if (pr.kind === 'cash') { facts.push(['Regular price', money(pr.upfront)]); if (pr.promo !== null && pr.promo !== undefined) facts.push(['On promotion', money(pr.promo)]); }
      if (pr.kind === 'monthly') facts.push(['Each month', money2(pr.monthly)]);
      if (pr.kind === 'setup') { facts.push(['Each month', money2(pr.monthly)]); facts.push(['One-time setup', money(pr.upfront)]); }
      if (pr.kind === 'lease') { facts.push(['Due upfront', money(pr.upfront)]); facts.push(['Each month', money2(pr.monthly)]); }
      if (pr.kind === 'lease' && pr.total != null) facts.push(['Total at listed terms',money2(pr.total)]);
      if (pr.kind === 'quote') facts.push(['Price', 'By quote']);
      facts.push(['Checked', fmt(r.checkedOn, 'short')]);
      var capList = G.caps(r);
      var sections = [['Why it is on your list', q.why], r.fit ? ['Good fit for', r.fit] : null, r.capability ? ['What it does', r.capability] : null,
        capList.length ? ['Also handles', cap(capList.join(', ')) + '. From the company’s own page.'] : null, ['How the price is listed', pr.note || r.basis || ''],
        r.otherCosts || r.verifyFirst ? ['Before you buy', [r.verifyFirst, r.otherCosts ? 'Also budget for: ' + lower(r.otherCosts) : ''].filter(Boolean).join('. ')] : null].filter(Boolean);
      var supplyHtml = supplies.length ? '<section class="b-sec"><h3>Supplies it uses</h3>' + supplies.map(function (s) { return '<p class="b-supply"><span>' + esc(s.product) + '</span><b>' + (s.upfront !== null ? money2(s.upfront) : 'Quote') + '</b></p>'; }).join('') + '<p class="c-muted">These come back every month you treat, so they belong in your monthly costs.</p></section>' : '';
      layer.querySelector('.c-panel').setAttribute('aria-label', r.vendor + ' ' + r.product);
      layer.querySelector('.b-product').innerHTML = '<div class="b-hero' + (pic(r) ? ' has-photo' : '') + '">' + photo(r, q.art, 'is-hero') + vmark(r, 'is-corner') + '</div>' +
        '<p class="c-eyebrow">' + esc(r.vendor) + ' · ' + esc(q.title) + '</p><h2 class="b-title">' + esc(r.product) + '</h2>' +
        (fromVision ? window.MMVisionMoney.fitDetail(fit) : window.MMVisionMoney.fitLabel(fit)) + '<dl class="b-facts">' + facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
        (pr.promo ? '<p class="b-promo">We budget at the regular price. Promotions end, and a lower price is a bonus, not a plan.</p>' : '') +
        sections.map(function (s) { return '<section class="b-sec"><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></section>'; }).join('') + supplyHtml +
        '<a class="c-link b-source" href="' + esc(r.source) + '" target="_blank" rel="noopener noreferrer">See it on ' + esc(r.vendor.split(' / ')[0]) + '’s site' + OUT + '</a>' +
        (pic(r) ? '<p class="s-fine">AI-generated example. See the exact model on ' + esc(r.vendor.split(' / ')[0]) + '’s site.</p>' : '');
      var foot = layer.querySelector('.b-bar'), priceHtml = '<div class="b-bar-price">' + priceLine(p) + '<small>' + (pr.kind === 'quote' ? 'Counted as unknown' : pr.promo ? 'Regular ' + money(pr.upfront) : 'Regular listed price') + '</small></div>';
      if (p.chosen) foot.innerHTML = '<div class="b-bar-price"><span class="b-price">' + esc(STATUS[q.state]) + '</span><small>' + esc(needSub(q).split(' · ')[0]) + '</small></div><div class="b-bar-acts">' + (hasRecordedItem(q) ? '' : '<button type="button" class="c-text" data-remove>Remove</button>') + '<span class="b-bought">' + TICK + 'In your plan</span></div>';
      else if (committed || q.state === 'waits') foot.innerHTML = priceHtml + '<span class="b-bar-note">' + (committed ? 'You already ordered a ' + esc(lower(q.title)) : 'Waits on your menu') + '</span>';
      else foot.innerHTML = priceHtml + '<div class="b-bar-acts">' + (q.candidates.some(function (c) { return c.id === r.id; }) ? '<span class="b-bar-note">In your comparison</span>' : q.candidates.length < 3 ? '<button type="button" class="c-text" data-compare>Compare</button>' : '') + '<button type="button" class="c-btn" data-plan>' + (q.product ? 'Swap this in' : 'Add to my plan') + '</button></div>';
    };
    layer._render();
    layer.addEventListener('click', function (e) {
      var g = guide(), hit = find(g); if (!hit) return;
      var q = hit.need, r = hit.product.record;
      if (e.target.closest('[data-plan]')) {
        if (hasRecordedItem(q)) {
          toast('Your recorded item stays in place. Save this model to your comparison instead.'); return;
        }
        var d = q.decision ? decisionOf(g,q.decision) : null;
        var opt = d && d.options.find(o=>o.product && o.product.id===r.id);
        window.MMVisionMoney.preview(host,'Plan for '+r.product,function (p) {
          if (d && d.status==='open' && !q.buy) p=G.choose(p,GK,d.id,opt?opt.id:'other',today(),opt?'':r.vendor+' '+r.product);
          return G.setBuy(p,GK,q.id,{product:r.id},today());
        },refreshBelow);
        return;
      }
      if (e.target.closest('[data-compare]')) { state.guide = G.setCandidate(state.guide, GK, q.id, r.id, {}); save(true); toast('Added to your comparison. Record what they quote you.'); close(); return; }
      if (e.target.closest('[data-remove]') && !hasRecordedItem(q)) {
        window.MMVisionMoney.preview(host,'Remove '+r.product,p=>G.setBuy(p,GK,q.id,{status:'open'},today()),refreshBelow);
      }
    });
  }
  /* Practice: copy a brand colour, download the simple logo. */
  stage.addEventListener('click', function (e) {
    var hex = e.target.closest('[data-hex]');
    if (hex) { var code = hex.dataset.hex.toUpperCase(), ok = function () { toast('Copied ' + code); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, function () { toast(code); }); else toast(code); return; }
    if (e.target.closest('[data-logo]')) {
      var g = guide(), b = C.shelf(g).find(function (s) { return s.state === 'chosen' && s.palette.length; });
      var url = URL.createObjectURL(new Blob([G.logoSvg(g.practiceName, b ? b.palette : null)], { type: 'image/svg+xml' })), a = document.createElement('a');
      a.href = url; a.download = 'my-practice-logo.svg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); toast('Logo saved to your downloads.');
    }
  });
  function refreshBelow() { stack.forEach(function (w) { if (w._render) w._render(); }); refresh(); }
  function pulse(node) { if (!node || reduce) return; node.classList.remove('is-pulse'); void node.offsetWidth; node.classList.add('is-pulse'); }

  /* ---------- Money: what she has, what is spoken for, what is still unknown ---------- */
  function moneyRow(n) {
    var c = n.cost, rec = n.product ? n.product.record : null;
    var sourced = c.kind === 'listed' && !c.stale && rec && rec.onPage === true && c.checkedOn && /^https:\/\//i.test(rec.source);
    var evidence = sourced ? '<p class="om-source"><a href="' + esc(rec.source) + '" target="_blank" rel="noopener noreferrer">' + esc(rec.vendor || 'Supplier') + '</a> &middot; Checked <time datetime="' + esc(c.checkedOn) + '">' + esc(c.checkedOn) + '</time></p>' : '';
    var amount = c.kind === 'unknown' || c.kind === 'expired' ? '<span class="m-amt is-unknown">Amount needed</span>' : '<span class="m-amt">' + (c.value != null ? money2(c.value) : '') + (c.monthly ? '<small>' + money2(c.monthly) + '/mo</small>' : '') + '</span>';
    return '<button type="button" class="m-line" data-act="need" data-v="' + esc(n.id) + '">' + thumb(rec, n.art) + '<span class="c-row-main"><strong>' + esc(n.name || n.title) + '</strong><small>' + esc(n.title) + ' · ' + esc(sourced ? (c.partial ? 'Estimate · partial listed cost' : 'Estimate') : c.kind === 'estimate' ? 'your estimate' : c.kind === 'paid' ? 'paid' : c.kind === 'listed-paid' ? 'ordered, counted at the listed price' : c.kind === 'quote' ? 'supplier quote' : c.kind === 'listed' ? (c.partial ? 'partial listed cost' : c.stale ? 'listed price, check again' : 'listed price') : c.kind === 'expired' ? 'quote expired' : 'needs a quote') + '</small></span>' + amount + '</button>' + evidence;
  }
  var menuVisits = state.sim.menuSales || {};
  function productForecast(v) { return G.refillForecast(v,menuVisits,state.sim.containerYields,state.sim.extraProductUses); }
  function refillLabel(row) {
    return row.uses+' uses · '+(row.units==null?'Enter yield for container count':row.units+' container'+(row.units===1?'':'s')+' needed');
  }
  function refillCard(v) {
    var rows=productForecast(v);
    if(!rows.length)return '';
    function field(id,key,label,value){
      return '<label>'+label+'<input type="number" min="'+(key==='yield'?'1':'0')+'" max="99999" step="1" inputmode="numeric" data-refill="'+key+'" data-product="'+esc(id)+'" value="'+(Number.isInteger(value)?value:'')+'"></label>';
    }
    return '<details class="c-card md-refills"><summary>Monthly product refills</summary><p>One use per treatment visit. Enter your uses per container to estimate monthly demand.</p>'+rows.map(function(r){
      return '<section><strong>'+esc(r.name)+'</strong>'+field(r.id,'yield','Uses per container',(state.sim.containerYields||{})[r.id])+(r.optional?field(r.id,'optional','Optional add-on uses this month',(state.sim.extraProductUses||{})[r.id]):'')+'<output data-refill-output="'+esc(r.id)+'">'+refillLabel(r)+'</output></section>';
    }).join('')+'</details>';
  }
  function updateRefills(root){
    var rows=new Map(productForecast(guide().vision).map(function(r){return [r.id,r];}));
    root.querySelectorAll('[data-refill-output]').forEach(function(el){var r=rows.get(el.dataset.refillOutput);if(r)el.textContent=refillLabel(r);});
  }
  function revenueCard(vision) {
    if (!vision.offerings.length) return '';
    var result = G.scenario(engineInput(), {visits: menuVisits});
    var fields = result.lines.map(function (line) {
      return '<label class="c-bill"><span>' + esc(line.label) + '<small> · ' + money2(line.amount) +
        '</small></span><span class="c-amount"><input type="number" min="0" max="99999" step="1" inputmode="numeric" placeholder="0" aria-label="Monthly sales for ' +
        esc(line.label) + '" data-menu-visits="' + esc(line.offering) + '" value="' + (menuVisits[line.offering] || '') + '"></span></label>';
    }).join('');
    var missing = vision.offerings.filter(function (offer) { return result.unpriced.includes(offer.id); });
    return '<section class="c-card m-month"><header class="c-card-head"><h2>Monthly menu revenue</h2></header>' +
      (fields ? '<p>Try a monthly sales count for each offer. A package counts as one sale.</p>' + fields +
        '<p class="m-big is-small"><output data-menu-revenue aria-live="polite">' + money2(result.monthly) + '</output><small>Projected revenue before expenses</small></p>' : '') +
      (missing.length ? '<p>Set a price in My Menu to include ' + missing.map(function (o) { return esc(o.label); }).join(', ') + '.</p>' : '') +
      (vision.saved ? '<button type="button" class="c-text" data-act="tab" data-v="myMenu">Open My Menu</button>' : '') + '</section>';
  }
  function moneyView() {
    var g = guide(), b = g.money, s = state.sim || {}, visit = b.visit;
    var by = function (kinds) { return b.lines.filter(function (n) { return kinds.indexOf(n.cost.kind) >= 0; }); };
    var block = function (title, note, rows) { return rows.length ? '<p class="m-group"><strong>' + title + '</strong><span>' + note + '</span></p>' + rows.map(moneyRow).join('') : ''; };
    var plan = block('Spent', 'Money that has left your account', by(['paid']).concat(b.history.filter(function (n) { return n.cost.kind === 'paid'; }))) + block('Orders at listed prices', 'Payment amount to confirm', by(['listed-paid']).concat(b.history.filter(function (n) { return n.cost.kind === 'listed-paid'; }))) + block('Quoted', 'Confirmed by the supplier, not yet paid', by(['quote'])) + block('Listed prices', 'Amounts recorded from suppliers', by(['listed'])) + block('Your estimates', 'Preliminary amounts you entered', by(['estimate'])) + block('Unknown', 'Not counted until you have a price', b.unpriced);
    var notes = insights(g).filter(function (x) { return x.act !== 'tab' || x.v === 'money'; }).filter(function (x) { return x.tone !== 'info' || /quote/.test(x.title); });
    var bill = function (key, label) { var v = s[key]; return '<label class="c-bill"><span>' + label + '</span><span class="c-amount"><b>$</b><input type="text" inputmode="decimal" name="bill-' + key + '" value="' + (typeof v === 'number' ? v : '') + '" placeholder="Not yet" aria-label="' + label + ' each month, in dollars" autocomplete="off"></span></label>'; };
    var slider = function (key, label, max, step) { var v = typeof s[key] === 'number' ? s[key] : null; return '<div class="c-slide"><div class="c-slide-top"><label for="m-' + key + '">' + label + '</label><span class="c-amount is-big"><b>$</b><input type="text" inputmode="decimal" name="sim-' + key + '" value="' + (v === null ? '' : v) + '" placeholder="0" aria-label="' + label + ', in dollars" autocomplete="off"></span></div><input id="m-' + key + '" type="range" min="0" max="' + max + '" step="' + step + '" value="' + (v ? Math.min(max, v) : 0) + '" data-for="sim-' + key + '" style="--f:' + (v ? Math.min(100, v / max * 100) : 0) + '%"></div>'; };
    return '<div class="m-money">' + (visit ? '<header class="c-head om-head"><h1>Money</h1><p>Your opening costs and the visits that cover them.</p></header>' : '<header class="c-head"><p class="c-eyebrow">Money</p><h1>Your startup money, honestly counted.</h1></header>') +
      (visit ? window.MMOpeningMoney.render(visit, esc, money2, g.vision.saved) + window.MMConnected.review(g.money.review) : '') +
      '<section class="m-hero"><button type="button" class="m-capital vm-invest" data-act="plan-capital"><span>What you can invest</span><strong>' + (b.capital == null ? 'Add amount' : money2(b.capital)) + ' · Edit</strong></button>' +
      '<p class="m-big"><span data-out="big" data-n="0"></span><small data-out="bigLabel"></small></p><div class="m-bar" data-out="bar" aria-hidden="true"></div><div class="m-legend" data-out="legend"></div><div class="m-gaps" data-out="gaps"></div></section>' +
      window.MMVisionMoney.overview(host,g) + (g.vision.saved ? '<button type="button" class="p-add" data-act="vision">Edit my vision</button>' : '') + budgetNotices(g) + (notes.length ? '<section class="t-block"><h2>Worth a look</h2><div class="t-list">' + notes.map(insightRow).join('') + '</div></section>' : '') +
      (!visit && g.vision.lockedRates.length ? '<section class="c-card m-month"><header class="c-card-head"><h2>Menu rates</h2></header>'+g.vision.lockedRates.map(function (r) { return '<p class="m-sub"><span>'+esc(r.name)+'<small>'+money2(r.amount)+' per visit · '+r.minutes+' min</small></span><b>'+money2(r.hourly)+'/hr</b></p>'; }).join('')+'<p class="c-fine">Gross treatment rates before supplies and overhead.</p></section>' : '') +
      (visit ? '' : revenueCard(g.vision) + refillCard(g.vision)) +
      '<section class="c-card m-plan"><header class="c-card-head"><h2>Your purchases</h2><button type="button" class="c-text" data-act="tab" data-v="build">Open my list</button></header>' + (plan || '<p class="c-muted m-empty">Nothing yet. Choose items from your opening list and they appear here: planned first, then quoted, then spent.</p>') + '</section>' +
      '<section class="c-card m-month"><header class="c-card-head"><h2>Each month</h2></header><p class="m-big is-small"><span data-out="monthly" data-n="0"></span><small data-out="monthlyLabel"></small></p>' +
      b.subscriptions.map(function (sub) { return '<p class="m-sub">' + vmark(sub.need.product.record) + '<span>' + esc(sub.need.product.record.vendor) + '<small>' + esc(sub.need.title) + ', from your plan</small></span><b>' + money2(sub.monthly) + '</b></p>'; }).join('') +
      bill('rent', 'Rent') + bill('insurance', 'Insurance') + bill('other', 'Everything else') + '</section>' +
      (visit ? '' : '<section class="c-card m-even"><p class="c-eyebrow">Keeping the lights on</p><div data-out="even"></div>' + slider('price', 'What you charge for one treatment', 600, 5) + slider('variable', 'Supplies one treatment uses', 200, 1) + '</section>') +
      '<p class="c-fine">Listed prices are what each company shows, checked on the date given. Quotes and what you paid are your own numbers. Anything unknown is shown as unknown, never as zero.</p></div>';
  }
  function paintMoney() {
    var root = stage.querySelector('.m-money'); if (!root) return;
    var b = guide().money, s = state.sim || {}, out = function (k) { return root.querySelector('[data-out="' + k + '"]'); };
    var capital = b.capital, over = capital !== null && b.left < 0;
    if (capital === null) { countTo(out('big'), Math.round(b.known), money); out('bigLabel').textContent = 'spent, quoted or planned so far'; }
    else { countTo(out('big'), Math.abs(Math.round(b.left)), money); out('bigLabel').textContent = over ? 'over what you can invest' : b.complete && !b.toCheck ? 'left after your plan' : 'left after known costs, not final'; }
    out('big').parentNode.classList.toggle('is-over', over);
    var base = Math.max(capital || 0, b.known, 1);
    var seg = function (cls, v) { return v > 0 ? '<i class="' + cls + '" style="flex-grow:' + (v / base * 100).toFixed(2) + '"></i>' : ''; };
    out('bar').innerHTML = seg('is-spent', b.actualPaid) + seg('is-planned', b.ordersAtList) + seg('is-quoted', b.quoted) + seg('is-planned', b.planned) + (capital !== null ? seg('is-left', Math.max(0, b.left)) : '') + (b.known === 0 && capital === null ? '<i class="is-left" style="flex-grow:1"></i>' : '');
    out('legend').innerHTML = '<span><i class="is-spent"></i>Paid <b>' + money(b.actualPaid) + '</b></span>' + (b.ordersAtList ? '<span><i class="is-planned"></i>Orders at list <b>'+money(b.ordersAtList)+'</b></span>' : '') + '<span><i class="is-quoted"></i>Quoted <b>' + money(b.quoted) + '</b></span><span><i class="is-planned"></i>Planned <b>' + money(b.planned) + '</b></span>' + (capital !== null ? '<span><i class="is-left"></i>' + (over ? 'Over' : 'Left') + ' <b>' + money(Math.abs(b.left)) + '</b></span>' : '');
    var gaps = [];
    if (b.unpriced.length) gaps.push(b.unpriced.map(function (n) { return lower(n.title); }).join(', ') + ' waiting on a quote');
    if (b.unchecked.length) gaps.push(b.unchecked.map(function (n) { return lower(n.title); }).join(', ') + ' not priced yet');
    if (b.unchosen.length) gaps.push(b.unchosen.map(function (n) { return lower(n.title); }).join(', ') + ' not chosen yet');
    if (b.spentAtList) gaps.push(b.spentAtList + ' order counted at its listed price');
    if ((b.notResearched || []).length) gaps.push('opening costs for ' + b.notResearched.join(', ') + ' not researched');
    if ((b.partial || []).length) gaps.push(b.partial.map(function(n){return lower(n.title)}).join(', ') + ' only partly priced');
    if (b.toCheck) gaps.push(b.toCheck + ' prices or quotes to recheck');
    if (!b.complete && !gaps.length) gaps.push('your opening list is not complete');
    out('gaps').innerHTML = !b.complete || gaps.length ? '<p><strong>Not a complete budget yet.</strong> ' + esc(gaps.join('; ')) + '.</p>' : '<p class="is-complete"><strong>Every item in your plan has a price.</strong>' + (b.planned ? ' ' + money(b.planned) + ' is still at listed prices, before delivery.' : '') + '</p>';
    var blank = ['rent', 'insurance', 'other'].filter(function (k) { return typeof s[k] !== 'number'; }).length, bills = ['rent', 'insurance', 'other'].reduce(function (t, k) { return t + (typeof s[k] === 'number' ? s[k] : 0); }, 0), monthly = b.monthlyPlan + bills;
    countTo(out('monthly'), Math.round(monthly), money);
    out('monthlyLabel').textContent = blank ? 'so far · ' + blank + ' ' + C.plural(blank, 'bill') + ' not added' : 'a month';
    var even = out('even');
    if (!even) return;
    var sim = G.simulate({ rent: typeof s.rent === 'number' ? s.rent : '', software: b.monthlyPlan || '', insurance: typeof s.insurance === 'number' ? s.insurance : '', other: typeof s.other === 'number' ? s.other : '', price: typeof s.price === 'number' ? s.price : '', variable: typeof s.variable === 'number' ? s.variable : '' });
    var p = C.pace(sim.treatments), key = sim.losing ? 'losing' : p && monthly > 0 ? 'pace' : 'empty';
    if (even.dataset.key !== key) {
      even.dataset.key = key;
      even.innerHTML = key === 'losing' ? '<h2>Each treatment costs more than it earns.</h2><p class="c-muted">Raise the price or lower what each one uses.</p>'
        : key === 'pace' ? '<p class="m-big is-sage"><span data-out="treat" data-n="0">0</span><small>treatments a month cover it</small></p><div class="c-dotgrid" data-out="dots" aria-hidden="true"></div><p class="c-muted" data-out="week"></p>'
          : '<h2>How many treatments keep the lights on?</h2><p class="c-muted">Add a monthly bill above and your price below.</p>';
    }
    if (key === 'pace') {
      countTo(out('treat'), p.month, String);
      var dots = out('dots'), want = Math.min(p.month, 120), have = dots.children.length;
      for (; have < want; have++) dots.appendChild(el('<i style="--d:' + Math.min(have, 30) * 12 + 'ms"></i>'));
      while (dots.children.length > want) dots.lastElementChild.remove();
      dots.classList.toggle('is-many', p.month > 120);
      out('week').textContent = 'About ' + p.week + ' a week' + (blank ? ', before the bills you have not added' : '') + '. That is before paying yourself, taxes and loan payments.';
    }
  }
  function onMoneyInput(e) {
    var t = e.target, root = stage.querySelector('.m-money'); if (!root || !root.contains(t)) return;
    if(t.hasAttribute('data-refill')){
      if(!t.validity.valid)return;
      var key=t.dataset.refill==='yield'?'containerYields':'extraProductUses';
      var values=state.sim[key]||(state.sim[key]={});
      if(t.value==='')delete values[t.dataset.product];else values[t.dataset.product]=t.valueAsNumber;
      save(true);updateRefills(root);return;
    }
    if (t.hasAttribute('data-menu-visits')) {
      var output = root.querySelector('[data-menu-revenue]');
      menuVisits[t.dataset.menuVisits] = t.validity.valid ? t.valueAsNumber || 0 : 0;
      state.sim.menuSales=menuVisits;save(true);updateRefills(root);
      output.textContent = root.querySelector('[data-menu-visits]:invalid') ? 'Enter a whole number from 0 to 99,999' : money2(G.scenario(engineInput(), {visits: menuVisits}).monthly);
      return;
    }
    if (t.type === 'range') {
      var input = root.querySelector('input[name="' + t.dataset.for + '"]'); input.value = t.value; t.style.setProperty('--f', (t.value / t.max * 100) + '%'); t = input;
    } else {
      var clean = t.value.replace(/[^0-9.]/g, ''); if (clean !== t.value) t.value = clean;
      var range = root.querySelector('input[data-for="' + t.name + '"]'); if (range) { range.value = Math.min(range.max, Number(clean) || 0); range.style.setProperty('--f', (range.value / range.max * 100) + '%'); }
    }
    var v = t.value === '' || isNaN(Number(t.value)) ? null : Number(t.value);
    if (t.name.indexOf('bill-') === 0) { if (v === null) delete state.sim[t.name.slice(5)]; else state.sim[t.name.slice(5)] = v; }
    else if (t.name.indexOf('sim-') === 0) { if (v === null) delete state.sim[t.name.slice(4)]; else state.sim[t.name.slice(4)] = v; }
    else return;
    save(true); paintMoney();
    var projection = root.querySelector('.om-projection');
    if (projection) {
      var g = guide();
      projection.outerHTML = window.MMOpeningMoney.render(g.money.visit, esc, money2, g.vision.saved);
      var review = root.querySelector('.cx-review');
      if (review) review.outerHTML = window.MMConnected.review(g.money.review);
    }
  }

  /* ---------- Practice: what she has built so far, in one place ---------- */
  function practiceView() {
    var g = guide(), shop = g.shop, shelf = C.shelf(g), brand = shelf.find(function (s) { return s.state === 'chosen' && s.palette.length; });
    var pal = brand ? brand.palette : ['#FFFDF9', '#F6E8EA', '#C9A05F', '#35332E'];
    var soft = shop.needs.filter(function (n) { return n.group === 'software' && n.state !== 'waits'; }), softOn = soft.filter(function (n) { return inPlan(n) || inHand(n); });
    var things = shop.needs.filter(function (n) { return n.group !== 'software' && (n.state === 'owned' || n.state === 'received' || n.state === 'ordered'); });
    var extra = state.inventory.filter(function (i) { return i.id.indexOf('buy-') !== 0; });
    var sup = shop.needs.filter(function (n) { return n.group === 'skincare' && n.product; });
    var cs = g.complySummary || { total: 0, onFile: 0 }, WORD = { decision: 'Changed a decision', buy: 'Updated a purchase', menu: 'Changed your menu' };
    var row = function (n, sub) { var rec = n.product ? n.product.record : null; return '<button type="button" class="p-row" data-act="need" data-v="' + esc(n.id) + '">' + thumb(rec, n.art) + '<span class="c-row-main"><strong>' + esc(n.name || n.title) + '</strong><small>' + esc(sub) + '</small></span>' + CHEV + '</button>'; };
    var history = g.log.slice(-4).reverse().map(function (e) { var d = e.kind === 'decision' ? decisionOf(g, e.id) : null, n = e.kind === 'buy' ? needOf(g, e.id) : null; return '<li><span>' + esc(fmt(e.on, 'short')) + '</span>' + esc(d ? d.title.replace(/\?$/, '') + ': ' + (e.from || 'open') + ' to ' + (e.to || 'open') : n ? n.title + ': ' + lower(STATUS[e.from] || e.from) + ' to ' + lower(STATUS[e.to] || e.to) : WORD[e.kind]) + '</li>'; }).join('');
    var cover = '<ul class="p-cover">' + g.stack.map(function (j) {
      var txt = j.status === 'covered' ? j.by[0].name : j.status === 'double' ? j.by.map(function (x) { return x.name; }).join(' and ') + '. Check you need both.' : j.status === 'today' ? 'The tool you use today' : 'Not covered yet';
      return '<li class="is-' + j.status + '"><button type="button" data-act="need" data-v="' + esc(j.by.length ? j.by[0].need : j.need) + '"><span class="p-cover-dot" aria-hidden="true">' + (j.status === 'covered' || j.status === 'today' ? TICK : j.status === 'double' ? '2' : '') + '</span><span class="c-row-main"><strong>' + esc(j.label) + '</strong><small>' + esc(txt) + '</small></span>' + CHEV + '</button></li>';
    }).join('') + '</ul>';
    var ba = areaOf(g, 'branding'), feel = decisionOf(g, 'dec:brand-feel');
    var kit = '<section class="c-card p-card p-kit"><header class="c-card-head"><h2>Brand kit</h2><span>' + (brand ? esc(brand.label) : 'Not chosen yet') + '</span></header>' +
      (brand ? '<div class="p-swatches">' + pal.map(function (c) { return '<button type="button" class="p-swatch" data-hex="' + esc(c) + '" aria-label="Copy colour ' + esc(c) + '"><i style="background:' + esc(c) + '"></i>' + esc(c.toUpperCase()) + '</button>'; }).join('') + '</div><p class="s-fine">Tap a colour to copy its code for a designer or your booking page.</p>' + (g.practiceName ? '<button type="button" class="p-add" data-logo>Download my simple logo' + CHEV + '</button>' : '<button type="button" class="p-add" data-act="decide" data-v="dec:brand-feel">Add my practice name to get a simple logo' + CHEV + '</button>')
        : '<p class="c-muted p-empty">' + (ba && ba.locked ? 'Your look comes after ' + esc(ba.unlockedBy.join(' and ')) + '. ' : '') + 'A name, a few colours and a simple logo are all you need to open.</p>' + (feel && ba && !ba.locked ? '<button type="button" class="p-add" data-act="decide" data-v="dec:brand-feel">' + esc(decideCta(feel)) + CHEV + '</button>' : '')) +
      (ba && ba.later.length ? '<p class="p-wait"><strong>Can wait until after you open:</strong> ' + esc(ba.later.join(', ').toLowerCase()) + '.</p>' : '') + '</section>';
    return '<div class="p-practice"><header class="c-head"><p class="c-eyebrow">My Practice</p><h1>Everything you are building.</h1></header>' +
      '<section class="c-sign" style="background:' + esc(pal[0]) + ';color:' + esc(pal[3]) + '"><p style="color:' + esc(pal[2]) + '">' + (brand ? esc(brand.label) : 'Your look arrives with Branding') + '</p><h2>' + esc(g.practiceName || 'Your Practice') + '</h2><i style="color:' + esc(pal[2]) + '">AESTHETICS</i><span>' + pal.map(function (c) { return '<u style="background:' + esc(c) + '"></u>'; }).join('') + '</span></section>' +
      (window.MMCompanionFlows && typeof window.MMCompanionFlows.candle01 === 'function' ? '<section class="c-card p-card"><header class="c-card-head"><h2>My Vision</h2></header><p class="c-muted p-empty">Your service collection, preferred products and proposed prices. Revisit and refine as your business grows.</p><button type="button" class="p-add" data-act="vision">' + (g.vision.saved ? 'View my vision' : 'Build my vision') + CHEV + '</button></section>' : '') +
      '<section class="c-card p-card"><header class="c-card-head"><h2>My stack</h2><span>' + (softOn.length ? money2(g.money.monthlyPlan) + ' a month' : 'Nothing chosen yet') + '</span></header>' + (softOn.length ? softOn.map(function (n) { return row(n, n.title + ' · ' + STATUS[n.state] + (n.cost.monthly ? ' · ' + money2(n.cost.monthly) + '/mo' : '')); }).join('') : '<p class="c-muted p-empty">Email, booking and records will collect here as you choose them, with what each one costs a month.</p>') +
      '<p class="p-sub">What your tools cover</p>' + cover + '</section>' + kit +
      '<section class="c-card p-card"><header class="c-card-head"><h2>Equipment and supplies</h2><span>' + (things.length + extra.length) + ' ' + C.plural(things.length + extra.length, 'item') + '</span></header>' + (things.length || extra.length ? things.map(function (n) { return row(n, n.state === 'owned' ? 'Already yours' : n.state === 'ordered' ? 'On the way' + (n.buy.eta ? ' · arrives ' + fmt(n.buy.eta, 'short') : '') : 'Received ' + fmt(n.buy.receivedOn, 'short') + (n.buy.paid !== null ? ' · paid ' + money2(n.buy.paid) : '')); }).join('') + extra.map(function (i) { return '<p class="p-row is-plain"><span class="a-photo is-art is-thumb">' + art('trolley') + '</span><span class="c-row-main"><strong>' + esc(i.name) + '</strong><small>' + i.qty + ' on hand' + (i.where ? ' · ' + esc(i.where) : '') + '</small></span></p>'; }).join('') : '<p class="c-muted p-empty">What you own, and what you receive, appears here. Nothing is added until it has really arrived.</p>') + '</section>' +
      (sup.length ? '<section class="c-card p-card"><header class="c-card-head"><h2>Suppliers</h2></header>' + sup.map(function (n) { return row(n, n.title + ' · ' + STATUS[n.state]); }).join('') + '</section>' : '') +
      practiceExtras(g) +
      (history ? '<section class="c-card p-card"><header class="c-card-head"><h2>Recent changes</h2></header><ul class="p-log">' + history + '</ul></section>' : '') +
      '<section class="c-card p-card"><header class="c-card-head"><h2>More</h2></header>' + (real ? '<a class="p-add" href="/assessment?classic=1">Change my assessment answers' + OUT + '</a>' : '<a class="p-add" href="/assessment">Take the assessment to make this yours' + OUT + '</a>') + '<button type="button" class="p-add" data-act="about">What is real in this preview' + CHEV + '</button>' + '</section></div>';
  }

  /* ---------- her online copy ----------
     When she has opened her plan from the emailed link on this browser, the companion keeps the
     online copy in step by itself. What leaves the browser is her saved snapshot with the guide
     progress replaced: choices, amounts and dates. Her own words stay on this device. */
  var online = { state: 'checking', planId: null, revision: null, snapshot: null, timer: 0, dirty: false, at: '' };
  function planApi(method, data, keep) {
    return fetch('/api/plan/current', { method: method, credentials: 'same-origin', cache: 'no-store', keepalive: !!keep, headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j || {} }; }, function () { return { status: r.status, body: {} }; }); });
  }
  function setOnline(next) { online.state = next; if (tab === 'practice' && !stack.length) refresh(); }
  function connectOnline() {
    if (account) {
      Object.assign(online, {role:account.role, planId:account.planId, revision:account.revision, snapshot:account.snapshot});
      var local = readPlan();
      if (account.access === 'free-saved') return setOnline('free');
      if (local.pending && local.revision !== account.revision) return setOnline('differs');
      setOnline('on');
      if (local.pending) queueOnline();
      return;
    }
    if (!real || !window.fetch) { online.state = 'off'; return; }
    planApi('GET').then(function (r) {
      if (r.status !== 200 || !r.body.snapshot) return buyerSave();
      online.role=r.body.role; online.planId = r.body.planId; online.revision = r.body.revision; online.snapshot = r.body.snapshot;
      if (r.body.snapshot.onboarding) return setOnline('other');
      if (r.body.snapshot.work?.guide && !account && r.body.snapshot.accountPlan) return setOnline('other');
      if (!C.sameFounder(r.body.snapshot.answers, state.answers)) return setOnline('other');
      if (r.body.access === 'free-saved') return setOnline('free');
      var theirs = JSON.stringify(G.shareable((r.body.snapshot.work || {}).guide)), mine = JSON.stringify(G.shareable(state.guide));
      if (theirs === mine) return setOnline('on');
      // A new device with nothing done yet simply takes the online copy.
      if (!C.hasProgress(state.guide) && C.hasProgress((r.body.snapshot.work || {}).guide)) return pullOnline();
      if (!C.hasProgress((r.body.snapshot.work || {}).guide)) { setOnline('on'); return pushOnline(); }
      setOnline('differs');
    }).catch(function () { setOnline('off'); });
  }
  /* Build 197: she paid on /start but is not signed in on this browser yet. Her purchase (buyer cookie from
     /welcome) saves this plan to her account once, then the usual online copy takes over. Answers get the same
     defaults the assessment sends (launch-personalization compatibleAnswers). */
  var buyerTried = false;
  function buyerSave() {
    if (buyerTried) return setOnline('off');
    buyerTried = true;
    var post = function (body) { return fetch('/api/buy/attach', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); };
    fetch('/api/buy/me', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.status === 200 ? r.json() : null; }).then(function (me) {
      if (!me || me.state !== 'paid') return setOnline('off');
      var a = state.answers || {};
      var snap = { answers: Object.assign({}, a, { team: a.team || 'unsure', email: a.email || 'unsure', budget: a.budget || 'unsure', target: a.target || '' }), work: { guide: G.shareable(state.guide) } };
      if (state.firstName) snap.firstName = state.firstName;
      return post(me.hasPlan ? {} : { snapshot: snap }).then(function (r) {
        if (r.status !== 200 && r.status !== 201) return setOnline('off');
        if (!me.hasPlan) { toast('Saved to your account. Your 12 months start today.'); if (window.mmTrack) window.mmTrack('plan-saved', {}); }
        connectOnline();
      });
    }).catch(function () { setOnline('off'); });
  }
  function pullOnline() {
    state.guide = G.begin((online.snapshot.work || {}).guide, today()); online.state = 'on'; online.dirty = false; save(true); render();
    toast('Opened your online copy on this device.');
  }
  function pushOnline(keep) {
    if (online.state !== 'on' || !online.snapshot) return;
    if (online.sending) return online.sending;
    clearTimeout(online.timer); online.dirty = false;
    var snap = C.mergeOnline(online.snapshot, G.shareable(state.guide));
    return online.sending = planApi('PUT', { planId: online.planId, revision: online.revision, snapshot: snap }, keep).then(function (r) {
      if (r.status === 200 && typeof r.body.revision === 'number') { online.revision = r.body.revision; online.snapshot = snap;
        if(account){
          var local=readPlan();
          if(local && local.revision <= online.revision){
            local.revision=online.revision;
            local.pending=JSON.stringify(G.shareable(local.work.guide))!==JSON.stringify(snap.work.guide);
            localStorage.setItem(PLAN_KEY,JSON.stringify(local));
          }
        }
         online.at = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); savedEl.textContent = 'Saved online'; savedEl.classList.add('is-on'); clearTimeout(savedTimer); savedTimer = setTimeout(function () { savedEl.classList.remove('is-on'); }, 1600); if (tab === 'practice' && !stack.length) refresh(); }
      else if (r.status === 409) return planApi('GET').then(function (x) { if (x.status === 200 && x.body.planId === online.planId) { online.revision = x.body.revision; online.snapshot = x.body.snapshot; } setOnline('differs'); });
      else if (r.status === 402) setOnline('free');
      else if (r.status === 401) setOnline('off');
      else online.dirty = true;
     }).catch(function () { online.dirty = true; }).finally(function () {
      online.sending=null;
      if (online.dirty && online.state==='on') {
        clearTimeout(online.timer);
        online.timer=setTimeout(pushOnline,3000);
        if(account) savedEl.textContent='Saving…';
      }
    });
  }
  function queueOnline() { if (online.state !== 'on') return; online.dirty = true; clearTimeout(online.timer); online.timer = setTimeout(pushOnline, account ? 350 : 2200); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && online.dirty) pushOnline(true); });
  function onlineCard() {
    var s = online.state, body;
    if (!real) body = '<p class="c-muted">This is the example. Your own plan is saved on your device, and online once you ask for the emailed link.</p>';
    else if (s === 'on') body = '<p class="o-line is-on">' + TICK + '<span><strong>Kept in step online.</strong> ' + (online.at ? 'Last saved at ' + esc(online.at) + '.' : 'Every change is saved as you go.') + '</span></p><p class="s-fine">Choices, amounts and dates are saved online. Your notes, names and order references stay on this device.</p>';
    else if (s === 'differs') body = '<p class="o-line is-warn"><span><strong>Your online copy and this device are different.</strong> This can happen after working on another device. Choose which one to keep.</span></p><div class="o-acts"><button type="button" class="c-btn is-quiet" data-online="mine">Keep what is on this device</button><button type="button" class="c-btn is-quiet" data-online="theirs">Use my online copy</button></div>';
    else if (s === 'free') body = '<p class="o-line"><span><strong>Your saved plan is online as you sent it.</strong> Keeping later changes in step online is not switched on for your plan. Everything you do here is saved on this device.</span></p><a class="p-add" href="/assessment?classic=1">Saved-plan options' + OUT + '</a>';
    else if (s === 'other') body = '<p class="o-line is-warn"><span><strong>The plan saved online has different answers from this one.</strong> We have not changed it. Open your saved-plan options to choose.</span></p><a class="p-add" href="/assessment?classic=1">Saved-plan options' + OUT + '</a>';
    else if (s === 'checking') body = '<p class="c-muted">Checking for your online copy.</p>';
    else body = '<p class="o-line"><span><strong>Saved on this device only.</strong> Send yourself a link to keep a copy online and open it on another device.</span></p><a class="p-add" href="/assessment?classic=1">Email me a link to my plan' + OUT + '</a>';
    return '<section class="c-card p-card p-online"><header class="c-card-head"><h2>Your saved plan</h2><span>' + (s === 'on' ? 'Online' : s === 'differs' || s === 'other' ? 'Needs a choice' : 'This device') + '</span></header>' + body + '</section>';
  }
  stage.addEventListener('click', function (e) {
    var b = e.target.closest('[data-online]'); if (!b) return;
    if (b.dataset.online === 'theirs') return pullOnline();
    online.state = 'on'; pushOnline(); toast('Saving this device’s version online.'); refresh();
  });

  /* ---------- calendar: her dates in one list ---------- */
  var KIND = { step: '', decision: 'Decision', milestone: 'Milestone', renewal: 'Renewal', opening: 'Opening day', delivery: 'Delivery' };
  function agendaAct(x) { return x.kind === 'opening' ? ['date', ''] : x.kind === 'milestone' ? ['stair', x.areaId] : x.kind === 'renewal' ? ['requirements', ''] : x.kind === 'delivery' ? ['need', x.ref] : x.kind === 'decision' ? ['decide', x.ref] : ['steps', x.areaId + '|' + x.ref]; }
  function agendaRow(x) { var a = agendaAct(x); return '<button type="button" class="k-row is-' + x.kind + '" data-act="' + a[0] + '" data-v="' + esc(a[1]) + '"><time datetime="' + esc(x.date) + '"><b>' + esc(fmt(x.date, 'short').split(' ')[1]) + '</b>' + esc(fmt(x.date, 'short').split(' ')[0]) + '</time><span class="c-row-main"><strong>' + esc(x.title) + '</strong>' + (KIND[x.kind] ? '<small>' + KIND[x.kind] + '</small>' : '') + '</span>' + CHEV + '</button>'; }
  function calendarSheet() {
    var layer = openLayer('sheet', 'Calendar', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"></div>', 'is-tall');
    layer._render = function () {
      var g = guide(), all = C.agenda(g), week = G.addDays(g.asOf, 7), month = G.addDays(g.asOf, 30);
      var groups = [['Past its date', all.filter(function (x) { return x.date < g.asOf && (x.kind === 'step' || x.kind === 'decision'); })], ['This week', all.filter(function (x) { return x.date >= g.asOf && x.date <= week; })], ['In the next month', all.filter(function (x) { return x.date > week && x.date <= month; })], ['Later', all.filter(function (x) { return x.date > month; })]];
      layer.querySelector('.c-sheet-body').innerHTML = '<header class="c-sheet-head is-plain"><div><p class="c-eyebrow">Calendar</p><h2>Your dates, worked back from opening day.</h2><p class="c-muted">' + (g.openingAssumed ? 'You have not set an opening date, so these are spaced over twelve weeks.' : 'Opening ' + esc(fmt(g.openingDate, 'long')) + '. Move that date and every date here moves with it.') + '</p></div></header>' +
        groups.filter(function (gr) { return gr[1].length; }).map(function (gr) { return '<section class="k-group' + (gr[0] === 'Past its date' ? ' is-late' : '') + '"><h3>' + gr[0] + '</h3>' + gr[1].map(agendaRow).join('') + '</section>'; }).join('') +
        (all.length ? '<button type="button" class="c-btn is-quiet k-ics" data-ics>Add these dates to my phone’s calendar</button><p class="s-fine">A snapshot of today’s dates. Add it again if your dates move.</p>' : '<p class="c-muted">No dates yet. Build your vision and they appear here.</p>');
    };
    layer._render();
    layer.addEventListener('click', function (e) {
      if (!e.target.closest('[data-ics]')) return;
      saveFile(G.ics(guide()), 'text/calendar', 'my-opening-plan.ics'); toast('Calendar file saved. Open it to add the dates.');
    });
  }
  function saveFile(data, type, name) { var url = URL.createObjectURL(new Blob([data], { type: type })), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); }

  /* ---------- requirements: the list and her dates. We never say she meets them. ---------- */
  function reqStatus(c) { return c.status === 'onfile' ? 'On file' + (c.renews ? ' · renews ' + new Date(c.renews + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '') + (c.expired ? ' · that date has passed' : c.dueSoon ? ' · coming up' : '') : c.status === 'na' ? 'Not for me' : c.scope ? 'Check your scope' : 'To confirm'; }
  function visionRequirements(serviceId) {
    if (tab !== 'practice') { show('practice', function () { visionRequirements(serviceId); }); return; }
    var g = guide(), snapshot = g.vision.reviewSnapshot;
    var flags = snapshot.flags.filter(function (f) { return !serviceId || f.id === serviceId; });
    var region = g.official?.state || currentAnswers().region || 'State to confirm';
    var links = [g.board].concat(g.official?.links || []).filter(function (link, i, all) {
      return link && link.url && all.findIndex(function (l) { return l && l.url === link.url; }) === i;
    });
    var body = '<header class="c-sheet-head is-plain"><div><p class="c-eyebrow">My Practice</p><h2>Requirements · '+esc(region)+'</h2><p>'+esc(snapshot.role)+'</p></div></header>'+
      '<div class="mm-req-recap"><strong>Flagged from your vision</strong>'+flags.map(function (f) { return '<p><b>'+esc(f.name)+'</b>'+f.devices.map(function (d) { return '<small>'+esc(d.name)+'</small>'; }).join('')+'</p>'; }).join('')+'</div>'+
      '<p class="c-muted">Service-specific state rules and medical-oversight guidance will appear here. Before buying equipment, check with your board.</p>'+
      links.map(function (l) { return '<p><a class="s-src-link" href="'+esc(l.url)+'" target="_blank" rel="noopener noreferrer">'+esc(l.label)+OUT+'</a></p>'; }).join('')+
      '<button type="button" class="c-btn is-quiet" data-back-review>← Back to Review My Vision</button>';
    var layer = host.openSheet('Requirements · '+region, body, true);
    layer.querySelector('[data-back-review]').onclick = function () { closeThen(layer, function () { openingServices('vision'); }); };
  }
  function requirementsSheet(openId) {
    var layer = openLayer('sheet', 'Requirements', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"></div>', 'is-tall'), open = openId || '';
    layer._render = function () {
      var g = guide(), cs = g.complySummary;
      var rows = g.comply.map(function (c) {
        var on = open === c.id, tone = c.status === 'onfile' ? (c.expired || c.dueSoon ? 'warn' : 'ok') : c.status === 'na' ? 'na' : 'todo';
        var body = !on ? '' : '<div class="r-body">' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') +
          (c.link ? '<a class="s-src-link" href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">' + esc(c.linkLabel || 'Open the source') + OUT + '</a>' : '') +
          (c.insurance && g.insurers.length ? '<div class="r-ins"><p class="r-sub">Places that say they cover your profession. Ask each for a quote.</p>' + g.insurers.map(function (i) { return '<a class="r-insurer" href="' + esc(i.url) + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(i.name) + '</strong><small>' + esc(i.statement) + '</small>' + OUT + '</a>'; }).join('') + '</div>' : '') +
          '<div class="r-set" role="group" aria-label="Where this stands">' + [['onfile', 'On file'], ['todo', c.scope ? 'Still checking' : 'To confirm'], ['na', 'Not for me']].map(function (o) { return '<button type="button" class="sp-chip" data-status="' + o[0] + '" aria-pressed="' + (c.status === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
          (c.status === 'onfile' && c.canRenew ? field('Renews on (optional)', 'renews', 'date', c.renews) : '') +
          field('Your note (stays on this device)', 'note', 'text', c.savedNote, 'maxlength="120" placeholder="Who confirmed it, policy number, where the document is"') + '</div>';
        return '<div class="r-item is-' + tone + (on ? ' is-open' : '') + '" data-req="' + esc(c.id) + '"><button type="button" class="r-head" data-toggle aria-expanded="' + on + '"><span class="r-dot" aria-hidden="true">' + (c.status === 'onfile' ? TICK : '') + '</span><span class="c-row-main"><strong>' + esc(c.title) + '</strong><small>' + esc(reqStatus(c)) + '</small></span>' + CHEV + '</button>' + body + '</div>';
      }).join('');
      layer.querySelector('.c-sheet-body').innerHTML = '<header class="c-sheet-head is-plain"><div><p class="c-eyebrow">Requirements · ' + cs.onFile + ' of ' + cs.total + ' on file</p><h2>What to have in place before your first client.</h2><p class="c-muted">This list follows your license and the services you open with. We keep it and your dates. Only your board, insurer or adviser can confirm what applies to you, and a prepared plan is not permission to open.</p></div></header>' +
        (g.board ? '<a class="s-src-link r-board" href="' + esc(g.board.url) + '" target="_blank" rel="noopener noreferrer">' + esc(g.board.label) + OUT + '</a>' : '') + '<div class="r-list">' + rows + '</div>';
    };
    layer._render();
    function setReq(id, patch) { var c = guide().comply.find(function (x) { return x.id === id; }); if (!c) return; var v = Object.assign({ status: c.status, renews: c.renews, note: c.savedNote }, patch); state.guide = G.setComply(state.guide, GK, id, v.status, v.renews, v.note); save(true); }
    layer.addEventListener('click', function (e) {
      var item = e.target.closest('[data-req]'); if (!item) return;
      if (e.target.closest('[data-toggle]')) { open = open === item.dataset.req ? '' : item.dataset.req; layer._render(); return; }
      var st = e.target.closest('[data-status]'); if (st) { setReq(item.dataset.req, { status: st.dataset.status }); buzz(8); layer._render(); refreshBelow(); }
    });
    layer.addEventListener('change', function (e) {
      var item = e.target.closest('[data-req]'); if (!item || !e.target.name) return;
      var p = {}; p[e.target.name] = e.target.value; setReq(item.dataset.req, p); if (e.target.name === 'renews') layer._render();
    });
  }

  /* ---------- team: people who help her. Their names stay on this device. ---------- */
  function teamSteps(g, name) { var out = []; g.areas.forEach(function (a) { a.steps.forEach(function (s) { if (s.who === name && !s.done) out.push(s); }); }); return out; }
  function teamList(g, name) {
    var steps = teamSteps(g, name);
    return 'Hi ' + name + ', here is what you are helping with' + (g.practiceName ? ' for ' + g.practiceName : '') + ':\n' + steps.map(function (s) { return '- ' + s.title + ' (by ' + fmt(s.due, 'long') + ')' + (s.how ? '\n  ' + s.how : ''); }).join('\n') + '\nThank you!';
  }
  function teamCard(g) {
    return '<section class="c-card p-card p-team"><header class="c-card-head"><h2>Team</h2><span>' + (state.team.length ? state.team.length + ' ' + C.plural(state.team.length, 'person', 'people') : 'Just you') + '</span></header>' +
      (state.team.length ? state.team.map(function (name) { var n = teamSteps(g, name).length; return '<div class="p-person" data-person="' + esc(name) + '"><span class="p-face" aria-hidden="true">' + esc(initials(name)) + '</span><span class="c-row-main"><strong>' + esc(name) + '</strong><small>' + (n ? n + ' ' + C.plural(n, 'step') + ' to do' : 'Nothing given yet. Open a step and choose who does it.') + '</small></span>' + (n ? '<button type="button" class="c-text" data-send>Send list</button>' : '') + '<button type="button" class="c-text" data-unperson aria-label="Remove ' + esc(name) + '">Remove</button></div>'; }).join('') : '<p class="c-muted p-empty">A partner, a friend or an office manager can take steps off your plate. Add them, then give them steps.</p>') +
      '<form class="p-addperson"><input type="text" name="person" maxlength="40" placeholder="First name" aria-label="Add a person by first name" autocomplete="off"><button type="submit" class="c-btn is-quiet">Add</button></form><p class="s-fine">Names stay on this device.</p></section>';
  }
  stage.addEventListener('submit', function (e) {
    if (!e.target.matches('.p-addperson')) return; e.preventDefault();
    var name = e.target.elements.person.value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 40);
    if (!name || name.toLowerCase() === 'me' || state.team.indexOf(name) >= 0 || state.team.length >= 8) return;
    state.team = state.team.concat([name]); save(); refresh();
  });
  stage.addEventListener('click', function (e) {
    var row = e.target.closest('[data-person]'); if (!row) return;
    var name = row.dataset.person, g = guide();
    if (e.target.closest('[data-unperson]')) { teamSteps(g, name).forEach(function (s) { state.guide = G.assignStep(state.guide, GK, s.id, ''); }); state.team = state.team.filter(function (n) { return n !== name; }); save(); refresh(); toast(name + ' removed. Their steps are yours again.'); return; }
    if (e.target.closest('[data-send]')) {
      var text = teamList(g, name), done = function () { toast('List copied. Paste it into a message to ' + name + '.'); };
      if (navigator.share) navigator.share({ text: text }).catch(function () { /* she closed the share sheet */ });
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { toast('Could not copy on this browser.'); });
      else toast('Could not copy on this browser.');
    }
  });

  /* ---------- her opening guide as a PDF, built by the same code the assessment uses ---------- */
  var pdfBusy = false;
  function loadScript(src) { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error('load')); }; document.head.appendChild(s); }); }
  async function guideThumbnail(src) {
    var image = new Image();
    image.src = src;
    await image.decode();
    var size = 88, side = Math.min(image.naturalWidth,image.naturalHeight);
    var canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fffaf5'; ctx.fillRect(0,0,size,size);
    ctx.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,size,size);
    var bytes = atob(canvas.toDataURL('image/jpeg',0.8).split(',')[1]);
    return Array.from(bytes,b=>b.charCodeAt(0).toString(16).padStart(2,'0')).join('');
  }
  async function addVisionPicksToGuide(model,vision) {
    var items = visionItems(vision).filter(p=>!p.custom && !p.id.startsWith('my:'));
    if (!items.length) return;
    var ui = window.MMCompanionUI.create(host), photos = new Map();
    var blocks = await Promise.all(items.map(async function (p) {
      var src = ui.pictureSource(p)?.src;
      if (src && !photos.has(src)) photos.set(src,guideThumbnail(src).catch(()=>null));
      return { type:'visionPick', title:p.name || 'Unavailable item', jpeg:src ? await photos.get(src) : null,
        text:[p.brandName,p.unavailable?'Unavailable':null,ui.visualLabel(p)==='Illustration only'?'Category illustration':null].filter(Boolean).join(' · ') };
    }));
    model.pages.push({id:'visionpicks',kicker:'My Vision',title:'My saved picks',blocks:blocks});
  }
  function downloadGuide(btn) {
    if (pdfBusy) return; pdfBusy = true;
    var label = btn ? btn.innerHTML : ''; if (btn) btn.firstChild.textContent = 'Preparing your guide';
    var ready = window.MMPdf && window.MMGuideReport ? Promise.resolve() : fetch('/assessment', { cache: 'force-cache' }).then(function (r) { return r.text(); }).then(function (html) {
      // The same files, at the same versions, that the assessment page uses.
      var list = (html.match(/\/launch-(?:model|personalization|knowledge|engine|vendors|engine-adapter|report|pdf|guide-report)\.js\?v=\d+/g) || []);
      return list.reduce(function (chain, src) { return chain.then(function () { return loadScript(src); }); }, Promise.resolve());
    });
    ready.then(async function () {
      var M = window.MMModel, A = window.MMEngineAdapter, P = window.MMPdf, R = window.MMGuideReport, plan = real ? readPlan() : null;
      var work = plan ? copy(plan.work) : { tasks: {}, vendors: {}, costs: {}, purchases: {}, digital: {}, docs: {}, routines: {}, team: [], custom: [], inbox: [], calendar: [], seq: 0 }, canonical = null;
      try { if (A) A.prepareWork(currentAnswers(), work); canonical = M.build(currentAnswers(), work).canonical || null; } catch (err) { canonical = null; }
      var currentGuide=guide();
      var model = R.model({ answers: currentAnswers(), guide: currentGuide, canonical: canonical, firstName: real ? state.firstName || '' : '', sample: !real, returnUrl: window.MMGuideReport.returnUrl(window.location.hostname, !real) });
      await addVisionPicksToGuide(model,currentGuide.vision);
      var data=P.buildGuide(model);
      saveFile(data, 'application/pdf', real ? 'medspa-milestone-opening-guide.pdf' : 'medspa-milestone-example-guide.pdf'); toast('Your opening guide is in your downloads.');
    }).catch(function () { toast('We could not build the PDF just now. Please try again.'); }).then(function () { pdfBusy = false; if (btn) btn.innerHTML = label; });
  }
  stage.addEventListener('click', function (e) { var b = e.target.closest('[data-pdf]'); if (b) downloadGuide(b); });

  /* ---------- the rest of Practice: dates, requirements, people, documents, saved plan ---------- */
  function practiceExtras(g) {
    var soon = C.agenda(g).filter(function (x) { return x.date >= g.asOf; }).slice(0, 3), cs = g.complySummary || { total: 0, onFile: 0, attention: 0 };
    return '<section class="c-card p-card"><header class="c-card-head"><h2>Calendar</h2><span>' + (g.openingAssumed ? 'No opening date yet' : 'Opening ' + esc(fmt(g.openingDate, 'short'))) + '</span></header>' + (soon.length ? soon.map(agendaRow).join('') : '<p class="c-muted p-empty">Your dates appear once your launch menu is set.</p>') + '<button type="button" class="p-add" data-act="calendar">Open my calendar' + CHEV + '</button></section>' +
      '<section class="c-card p-card p-req"><header class="c-card-head"><h2>Requirements</h2><span>' + cs.onFile + ' of ' + cs.total + ' on file</span></header><div class="p-reqbar" aria-hidden="true">' + g.comply.filter(function (c) { return c.status !== 'na'; }).map(function (c) { return '<i class="' + (c.status === 'onfile' ? (c.expired || c.dueSoon ? 'is-warn' : 'is-on') : '') + '"></i>'; }).join('') + '</div><p class="c-muted">Licenses, insurance and agreements for your services. We keep the list and your dates. Only your board, insurer or adviser can confirm them.</p>' + (cs.attention ? '<p class="s-warn">' + cs.attention + ' renewal ' + C.plural(cs.attention, 'date') + ' ' + (cs.attention === 1 ? 'needs' : 'need') + ' a look.</p>' : '') + (g.vision.reviewSnapshot.flags.length ? '<button type="button" class="p-add" data-act="vision-requirements">Rules for my selected services'+CHEV+'</button>' : '') + '<button type="button" class="p-add" data-act="requirements">Open my requirements' + CHEV + '</button></section>' +
      teamCard(g) +
      '<section class="c-card p-card"><header class="c-card-head"><h2>Documents</h2></header>' + (real ? '<button class="p-add" type="button" data-act="tab" data-v="openingGuide">View my opening guide ' + CHEV + '</button>' : '') + '<button type="button" class="p-add" data-pdf><span>Download my opening guide (PDF)</span>' + CHEV + '</button><p class="s-fine">Your plan as it stands today, to print or share with an adviser.</p></section>' +
      onlineCard();
  }

  /* ---------- small sheets ---------- */
  function dateSheet() {
    var g = guide();
    var layer = openLayer('sheet', 'Opening date', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"><header class="c-sheet-head is-plain"><div><p class="c-eyebrow">Opening day</p><h2>When do you want to open?</h2><p class="c-muted">A date to work toward, not a promise. Every step is dated back from it, deliveries are checked against it, and you can move it whenever life does.</p></div></header><form class="c-date"><label class="c-field"><span>Opening date</span><input type="date" name="value" min="' + g.asOf + '" value="' + esc(g.openingDate) + '" required></label><button type="submit" class="c-btn">Save my date</button></form></div>');
    layer.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      state.guide = G.setBlank(state.guide, GK, 'opening_date', e.target.elements.value.value); save(); close();
    });
  }
  function aboutSheet() {
    var works = ['Your decisions, steps, purchases, quotes and dates are saved in your real plan, the same one your assessment and PDF use.', 'Your opening list is built from your services and what you own.', 'Every product and price is a record from our vendor research, checked on the company’s own page on the date shown.', 'Prepared messages use your own details. You can change any word before you send them.', 'A quote, an order and a delivery are one purchase, so nothing is counted twice.'];
    var notYet = ['Equipment is shown as drawings for now. Our own pictures of each kind of item are being made, and every option links to the real product.', 'Company marks load from each company’s own site. Before release we keep our own copies.', 'Lighting, stool, trolley and storage have no checked prices yet.', 'Messages are copied or opened in your own email. The app does not send anything.', 'Uploading a document for a requirement is not built yet.', 'Your notes, names and monthly bills are saved on this device, not online.', 'Online saving needs the emailed link opened on this browser first.'];
    var layer = openLayer('sheet', 'About this preview', '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body"><header class="c-sheet-head is-plain"><div><p class="c-eyebrow">V2 preview</p><h2>What is real here, and what is not.</h2><p class="c-muted">' + (real ? 'You are working on your own saved plan.' : 'You are looking at Emma, a made-up nurse practitioner in Massachusetts.') + '</p></div></header>' +
      '<div class="c-about"><section><h3>Works for real</h3><ul>' + works.map(function (x) { return '<li>' + TICK + '<span>' + x + '</span></li>'; }).join('') + '</ul></section><section class="is-mock"><h3>Not finished</h3><ul>' + notYet.map(function (x) { return '<li><i></i><span>' + x + '</span></li>'; }).join('') + '</ul></section></div>' +
      '<div class="c-about-actions">' + (real ? '<a class="c-btn is-quiet" href="/companion?sample=1">See the example, Emma</a>' : '<button type="button" class="c-btn is-quiet" data-reset>Start Emma over</button><a class="c-btn is-quiet" href="/assessment">Take the assessment</a>') + '</div></div>');
    layer.addEventListener('click', function (e) {
      if (!e.target.closest('[data-reset]')) return;
      state = sample(); ui.resume = {}; ui.kept = {}; saveUi(); session = { decisions: [], steps: [], records: [] }; lastLit = null; arrived = false; save(); tab = 'today'; close();
    });
  }

  /* ---------- shell ---------- */
  function syncMenuTab() {
    var slot=document.querySelector('.c-nav [data-menu-slot]');
    if(slot.dataset.v==='myMenu')return;
    slot.dataset.v='myMenu';slot.querySelector('span').textContent='My Menu';
    slot.querySelector('svg').innerHTML='<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>';
  }
  var servicesEntry;
  function refreshIntroBudget() {
    refresh();
    var budget = stage.querySelector('.og-budget');
    if (budget) budget.open = true;
  }
  function changeIntroTiming(intent) {
    var item = G.assessmentPreview(engineInput());
    if (!item || item.intent === intent || !host.canWrite()) return;
    host.change(function (plan) { return G.setIntent(plan, GK, item.service, intent, today()); });
    refreshIntroBudget();
    stage.querySelector('.og-budget [aria-pressed="true"]')?.focus();
  }
  function openingGuideView() {
    var result=G.assessmentPreview(engineInput()), vision=guide().vision;
    var example=result && result.example, need=result && result.need;
    var image=result && result.image;
    var cover=image && image.src.startsWith('/images/') ? '<img class="og-photo" alt="'+esc(image.alt||'')+'" src="'+esc(image.src)+'">' : '';
    var details = '';
    if (result) {
      var badge = example ? '<span class="og-example"><img src="/images/ember/default.svg" width="23" height="25" alt=""></span>' : '';
      var title = example ? example.label : result.title;
      var info = '<h2>' + esc(title) + '</h2>';
      var source = '';
      if (example) {
        var location = [example.city, example.state].filter(Boolean).join(', ');
        var pin = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M19.5 10c0 5.4-7.5 11.5-7.5 11.5S4.5 15.4 4.5 10a7.5 7.5 0 1 1 15 0Z"/><circle cx="12" cy="10" r="2.4"/></svg>';
        if (location) info += '<span class="og-location">' + pin + esc(location) + '</span>';
        info += '<div class="og-rate"><strong>' + money2(example.amount) + '</strong><span>' + esc(example.basis) + '</span></div>';
        source = '<footer class="og-source"><a href="' + esc(example.source) + '" target="_blank" rel="noopener noreferrer">Published menu ↗</a><time datetime="' + esc(example.checkedOn) + '">Checked ' + fmt(example.checkedOn,'short') + ', ' + esc(example.checkedOn.slice(0,4)) + '</time></footer>';
      } else {
        info += '<p class="og-no-price">We don’t have a verified menu price in your state for this service yet. You can set yours in My Menu.</p>';
      }
      details = '<section class="og-service"><div class="og-card-top"><span class="c-eyebrow">' + esc(result.name) + '</span>' + badge + '</div>' +
        '<div class="og-card-body">' + cover + '<div class="og-card-copy">' + info + '</div></div>' + source + '</section>';
    }
    var budget=state.answers.budget && window.MMModel?.label('budget',state.answers.budget);
    return '<article class="og-intro"><header><p class="c-eyebrow">Your assessment '+(state.firstName?'· '+esc(state.firstName):'')+'</p><h1>Your opening guide is ready.</h1><p>Start with the services you want to offer. Your menu prices feed Money. On My Road, tap a candle and put a launch step on Today.</p></header>'+
      details+(result && !vision.saved?'<details class="og-budget"><summary>Plan the timing and budget</summary><p>'+(budget?'Your assessment budget: '+esc(budget)+'. ':'')+'Your timing applies to '+esc(result.name)+'.'+(need?.estimate!=null?' Your estimate for '+esc(need.title)+': '+money2(need.estimate)+'.':'')+'</p>'+
      '<button class="c-text" data-act="intro-keep" aria-pressed="'+(result.intent==='open')+'">Keep for opening</button><button class="c-text" data-act="intro-later" aria-pressed="'+(result.intent==='later')+'">Plan for later</button>'+
      (need?'<button class="c-text" data-act="intro-estimate">My estimate for '+esc(need.title)+'</button>':'')+'</details>':'')+
      '<div class="og-actions"><button class="c-btn" data-act="'+(vision.saved?'service-menu':'menu')+'">'+(vision.saved?'Open My Menu':'Build my service vision')+'</button><button class="c-btn is-quiet" data-pdf><span>Download my opening guide (PDF)</span></button></div></article>';
  }
  function render() {
    var current = guide();
    syncMenuTab(current.vision.saved || tab === 'today' || tab === 'myMenu');
    window.MMConnected.header(host,current);
    if (tab === 'openingGuide' && real) stage.innerHTML=openingGuideView();
    else if (tab === 'myMenu' && !current.vision.saved) stage.innerHTML = '<section class="cx-page mm-start-page"><h1>My Menu</h1>' + startCard({ id: 'menu-start-title', art: '/images/candle-01/treatment-menu.jpg',
      eyebrow: 'Your menu starts here', title: 'Start with your services', text: 'Pick the services you would love to offer. Each one comes here, ready for a price and a time.', step: 1,
      button: startButton('Start a service', 'data-act="tab" data-v="services"') }) + '</section>';
    else if (tab === 'services' || tab === 'myMenu') {
      var workspace = document.createElement('section');
      workspace.className = 'mm-services';
      workspace.setAttribute('aria-label', tab === 'myMenu' ? 'My Menu' : 'Services');
      workspace.innerHTML = flowShell('Services', 3, 0);
      workspace.querySelector('.c-x').remove();
      stage.replaceChildren(workspace);
      window.MMCompanionFlows.candle01(host, tab === 'myMenu' ? 'myMenu' : servicesEntry, workspace);
      servicesEntry = undefined;
    } else if (tab === 'suite') stage.innerHTML = window.MMConnected.screens.suite(current);
    else stage.innerHTML = tab === 'money' ? window.MMConnected.money(current) : tab === 'build' ? buildView() : tab === 'journey' ? journeyView() : tab === 'practice' ? practiceView() : todayView();
    doc.dataset.tab = tab;

    if (tab === 'journey' && !arrived) after(1700, function () { arrived = true; var s = stage.querySelector('.c-scene'); if (s) s.classList.add('is-settled'); });
    document.querySelectorAll('.c-nav button').forEach(function (b) { if (b.dataset.v === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    movePill();
  }
  function refresh() {
    if (tab === 'services' && stage.firstElementChild?._refreshServices) {
      stage.firstElementChild._refreshServices();
      return;
    }
    var y = window.scrollY, focus = document.activeElement && document.activeElement.name;  render(); window.scrollTo(0, y);
    // A screen that reopens her folds just after drawing (My Suite) is short at this moment, so the page cannot hold her
    // place yet; Safari has no scroll anchoring to make up for it. Once the folds are back, try again, unless something
    // else has moved the page since (audit, Build 170).
    var held = window.scrollY; if (held !== y) queueMicrotask(function () { if (window.scrollY === held) window.scrollTo(0, y); });
    if (focus) { var again = stage.querySelector('[name="' + focus + '"]'); if (again) again.focus(); } }
  function movePill() {
    var nav = document.querySelector('.c-nav'), on = nav.querySelector('[aria-current]'); if (!on) { nav.style.setProperty('--w', '0px'); return; }
    nav.style.setProperty('--x', on.offsetLeft + 'px'); nav.style.setProperty('--w', on.offsetWidth + 'px');
  }
  function show(next, afterRender) {
    // Build 165: My Milestone retired into My Road (the second view of Today). An old link still lands there.
    if (next === 'milestone') { window.MMConnected.todayTab('journey'); next = 'today'; if (tab === 'today') render(); }
    if (next === tab) { if (afterRender) afterRender(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    if (tab === 'openingGuide' && guideEntry) {
      var url = new URL(location.href);
      url.searchParams.delete('from');
      history.replaceState(history.state, '', url);
      guideEntry = false;
    }
    var run = function () { tab = next; render(); window.scrollTo(0, 0); if (afterRender) afterRender(); };
    // A transition the browser skips (the viewport changed mid-way) still shows the tab; it only loses the animation.
    // Its rejected promise is caught so the console stays clean (audit, Build 170).
    if (document.startViewTransition && !reduce) document.startViewTransition(run).ready.catch(function () {}); else run();
  }
  /* A flow started from a milestone's sheet replaces that sheet, so "Back to my road" really is the road. */
  function fromSheet(fn) { var top = stack[stack.length - 1]; if (top && top.classList.contains('is-sheet') && stack.length === 1) { closeThen(top, fn); return; } fn(); }
  /* ---------- the seam for screens that live in their own file ----------
     A candle's screens can be written in public/companion/candle-NN.js and registered on
     window.MMCompanionFlows. They receive this host. Everything they need to read comes from
     host.guide() (the engine), and everything they save goes through host.change(), which
     applies an engine call and saves. They never write storage or do money arithmetic themselves.
     See docs/contracts/candle-01.md. */
  var host = {
    signedIn: !!account,
    G: G, knowledge: GK, logic: C, syncMenuTab: syncMenuTab, reduceMotion: reduce,
    saveFile: saveFile, offerCloudSave: () => real && !online.planId,
    guide: guide, today: today, editProfile: editPlanningProfile,
    openWeekItem: function (id) {
      if (window.MMConnected.supportsTaskSheet(guide().sheet?.tasks[id])) return window.MMConnected.openTaskSheet(id);
      var item = guide().roadmap.items.find(x => x.id === id);
      if (!item) return;
      if (window.MMConnected.confirmKnownTask(id)) return;
      if (item.kind === 'decision') return decisionFlow(id);
      if (item.kind === 'paperwork') return requirementsSheet(id);
      stepFlow(item.areaId,id,null,true);
    },
    downloadWeekCalendar: function () { saveFile(G.calendarFile(engineInput()), 'text/calendar', 'my-launch-dates.ics'); },
    openingVisitEntries: function () {
      var saved = state.guide.ext?.visit || {};
      return {period:saved.period||'month',sales: copy(Object.keys(saved.mix || {}).length ? saved.mix : state.sim?.menuSales || {}), supplies: copy(saved.supplies || {})};
    },
    saveOpeningVisitEntries: function (updates,period) {
      if (outdated()) return;
      var current = guide();
      var visit = current.money.visit.draft || current.money.visit;
      if (visit.state !== 'ready') return;
      var excluded = new Set(visit.excluded.map(row => row.id));
      var allowed = new Set(current.vision.offerings.filter(row => !excluded.has(row.id)).map(row => row.id));
      var sales = host.openingVisitEntries().sales, changedSales = false;
      host.change(function (plan) {
        updates.filter(row => allowed.has(row.id)).forEach(function (row) {
          if ('cost' in row) plan = G.setSupplyCost(plan, GK, row.id, row.cost);
          if ('sales' in row) {
            if (row.sales > 0) sales[row.id] = row.sales; else delete sales[row.id];
            changedSales = true;
          }
        });
        if (!changedSales && period===host.openingVisitEntries().period) return plan;
        // The engine reads this older field when its current mix is empty.
        if (state.sim?.menuSales) state.sim.menuSales = copy(sales);
        return G.setVisitMix(plan, GK, sales,period);
      });
    },
    discover: query => G.discover(engineInput(),query),
    addOnOptions: query => G.addOnOptions(engineInput(),query),
    menuSuggestions: (service,all=false) => G.suggestions ? G.suggestions(engineInput(),{service,all}) : [],
    menuDependents: id => G.dependents(engineInput(),id),
    visionRequirements: visionRequirements, openServices: openingServices,
    showVisionPick: id => openingServices({pickId:id}),
    collectState: id => G.collectState(state.guide,id),
    offeringState: id => G.offeringState(state.guide,id),
    transition: area => G.transition(engineInput(), area),
    attention: () => G.attention(engineInput()),
    fit: (need,product) => G.fit(engineInput(),need,product),
    preview: change => G.preview(engineInput(),change),
    spacePickPreview: id => G.spacePickPreview ? G.spacePickPreview(engineInput(), id) : null,
    relief: () => G.relief(engineInput()),
    revision: () => JSON.stringify([state.guide, today(), real ? readPlan()?.work?.guide : null]),
    canWrite: () => !outdated(),
    openProduct: (need,product) => productSheet(product,need,true), isSample: function () { return !real; }, firstName: function () { return state.firstName || ''; }, answers: function () { return copy(currentAnswers()); },
    /* Her first name (Candle 00, Build 175). It is saved where the assessment keeps it, at the top of her plan on this
       device; the companion's online copy is her progress only (G.shareable), so this sends nothing anywhere. */
    setFirstName: function (name) {
      var v = String(name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 60);
      if (!v || outdated()) return false;
      state.firstName = v; if (real) ownName = v;
      save(true); return true;
    },
    /* change(fn): fn receives her current progress and returns the new progress from an engine call. */
    change: function (fn, quiet) { if (outdated()) return guide(); var next = fn(state.guide); if (next && typeof next === 'object') { state.guide = next; save(!!quiet); } return guide(); },
    remember: function (text) { session.decisions.push(String(text).slice(0, 80)); },
    /* A small memory for a flow on this device: where she paused, what she has already been shown.
       It is not part of her plan and is never sent anywhere. keep(key) with no value forgets it. */
    keep: function (key, value) {
      if (typeof key !== 'string' || !/^[a-z][a-z0-9:_-]{0,40}$/.test(key)) return;
      if (value === undefined || value === null || value === '') delete ui.kept[key];
      else if (Object.keys(ui.kept).length < 40 || key in ui.kept) ui.kept[key] = typeof value === 'number' || typeof value === 'boolean' ? value : String(value).slice(0, key === 'menu:order' ? 6000 : key === 'today:undo' ? 1600 : key === 'today:cards' ? 800 : 120); /* her menu order is a list of ids, longer than a note; Today's picks are three refs */
      saveUi();
    },
    recall: function (key) { return Object.prototype.hasOwnProperty.call(ui.kept, key) ? ui.kept[key] : ''; },
    /* Start over (Build 183; Lu, December 9: "I need button to restart everything from stage 0"). Her progress goes
       back to a new plan at Stage 0: Foundation, vision, menu, money, tasks, supplies, inventory and team. Her name and
       her assessment answers stay, so she begins at Foundation, not the questionnaire. This device's notes go too
       (what she was shown, where she paused), so Ember's tour starts again. Her online copy follows like any change.
       Her own plan only: the example plan has nothing to start over. */
    startOver: function () {
      if (outdated() || !real) return false;
      state.guide = {}; state.sim = {}; state.inventory = []; state.team = [];
      begin(state);
      ui.kept = {}; ui.resume = {}; saveUi();
      save(true);
      if (window.MMConnected && window.MMConnected.todayTab) window.MMConnected.todayTab('today');
      tab = 'today'; render(); window.scrollTo(0, 0);
      return true;
    },
    /* Today's "Mark received" (Build 120): the same record as the item sheet's "It arrived": the purchase is received
       today and joins her practice's equipment and supplies. Returns false when nothing changed. */
    markReceived: function (needId) {
      var need = needOf(guide(), needId);
      if (outdated() || !need || need.state !== 'ordered' || state.inventory.length >= 300) return false;
      var before = state.guide;
      state.guide = G.setBuy(state.guide, GK, needId, { status: 'received', receivedOn: today() }, today());
      if (state.guide === before) return false;
      toInventory(needOf(guide(), needId)); save(true); return true;
    },
    openInventory: function () { if(!outdated()){const updated=G.syncOpeningInventory(engineInput());if(JSON.stringify(updated.ext.inventory)!==JSON.stringify(state.guide.ext?.inventory)){state.guide=updated;save(true);}} return guide(); },
    editInventory: function (id,patch) {
      if(outdated())return;
      state.guide=G.updateOpeningInventory(engineInput(),id,patch);
      const g=guide(), item=G.selectInventorySummary(g)?.items.find(i=>i.id===id);
      if(item?.receivedOn && item.need){
        const need=needOf(g,item.need);
        if(need)toInventory(need);
        state.inventory=INV.update(state.inventory,'buy-'+item.need,{qty:item.quantity || 1,where:item.place,
          expiry:item.expiryYm?G.addDays(G.addDays(item.expiryYm+'-01',32).slice(0,7)+'-01',-1):''});
      }
      save(true);return guide();
    },
    shelf: function () { return INV.normalize(state.inventory); },
    saveShelfItem: function (id, qty, expiry) {
      if (outdated() || !Number.isInteger(qty) || qty < 0 || qty > 9999 || (expiry && !G.isDate(expiry))) return false;
      state.inventory = INV.update(state.inventory, id, {qty: qty, expiry: expiry}); save(true); return true;
    },
    inventory: function () { var stock = INV ? INV.summary(state.inventory) : { count: 0, low: [] }; return { count: stock.count || 0, low: (stock.low || []).length }; },
    openFlow: function (label, tag, reuseEntry) { return openLayer('flow', label, flowShell(tag || '', 0, 0), '', reuseEntry); },
    openSheet: function (label, html, tall) { return openLayer('sheet', label, '<div class="c-grab-zone"><span class="c-grab"></span></div><div class="c-sheet-body">' + (html || '') + '</div>', tall === 'compact' ? 'is-compact' : tall ? 'is-tall' : ''); },
    swap: swap, setSegs: setSegs, close: close, closeThen: closeThen, confirmSheet: confirmSheet, toast: toast, buzz: buzz, after: after, refresh: refresh,
    esc: esc, startCard: startCard, startButton: startButton, fmt: fmt, money: money, candle: candle, art: art, icon: icon, thumb: thumb, vmark: vmark,
    nextCta: nextCta, startDecision: function (id, layer) { decisionFlow(id, layer); }, startSteps: function (areaId, stepId, layer) { stepFlow(areaId, stepId, layer); }, openArea: function (id) { areaSheet(id); }, openNeed: function (id) { needSheet(id); }, showTab: function (t, afterRender) { show(t, afterRender); }
  };
  window.MMCompanionHost = host;
  function openingServices(entry) { var flows = window.MMCompanionFlows || {}; if (typeof flows.candle01 !== 'function') return menuFlow();
    function enter(nextEntry) {
      servicesEntry = nextEntry;
      if (tab === 'services') render(); else show('services');
    }
    if (entry || guide().vision.saved || host.recall('services:started')) return enter(entry);
    var welcome = host.openSheet('Let’s build your vision', '<div class="mm-service-welcome mmv-page"><div class="mm-welcome-scene"><img src="/images/ember/default.svg" width="112" height="120" alt="Ember"></div><p class="c-eyebrow">Candle 01 · Your vision</p><h2>Let’s build your vision.</h2><p>What would you love to offer on opening day?</p><button class="c-btn" data-v-action="know">Let’s get started</button><button class="c-btn is-quiet" data-v-action="discover">Explore sample menus</button></div>');
    welcome.addEventListener('click', function (event) {
      var action = event.target.closest('[data-v-action]');
      if (!action || welcome._closeRequested) return;
      closeThen(welcome, function () {
        host.keep('services:started', true);
        enter(action.dataset.vAction === 'discover' ? 'kits' : 'define');
      });
    }); }
  function editPlanningProfile() {
    var profile = guide().profile;
    function choices(field, title) {
      return '<fieldset><legend>' + title + '</legend>' + Object.entries(G.profileOptions[field]).map(function (pair) {
        return '<label><input type="radio" name="' + field + '" value="' + pair[0] + '"' +
          (profile[field] === pair[0] ? ' checked' : '') + '> ' + esc(pair[1]) + '</label>';
      }).join('') + '</fieldset>';
    }
    var sheet = host.openSheet('Your planning profile', '<form class="mm-profile-form"><h2>Your planning profile</h2>' +
      choices('role','Professional role') + choices('team','Practice setup') +
      '<button class="mmv-primary" type="submit">Save profile</button></form>');
    sheet.querySelector('form').onsubmit = function (event) {
      event.preventDefault();
      if (!host.canWrite()) return;
      var data = new FormData(event.currentTarget);
      host.change(function (p) { return G.setPlanningProfile(p, data.get('role'), data.get('team')); });
      host.closeThen(sheet, function () { render(); stage.querySelector('.mm-profile-edit')?.focus(); });
    };
  }
  var ACTIONS = {
    'week-plan': () => fromSheet(() => window.MMWeekDesk.plan(host)),
    'week-item': id => fromSheet(() => window.MMWeekDesk.detail(host,id)),
    'week-pin': id => window.MMWeekDesk.pin(host,id),
    'week-calendar': () => fromSheet(() => window.MMWeekDesk.calendar(host)),
    'planning-profile': editPlanningProfile,
    'intro-keep': function () { changeIntroTiming('open'); },
    'intro-later': function () { changeIntroTiming('later'); },
    'intro-estimate': function () {
      var item=G.assessmentPreview(engineInput());
      if(item?.need) window.MMVisionMoney.planning(host,item.need.id,refreshIntroBudget);
    },
    tab: function (v) { if (stack.length) { var top = stack[stack.length - 1]; closeThen(top, function () { if (stack.length) ACTIONS.tab(v); else show(v); }); return; } show(v); },
    close: function () { close(); },
    about: aboutSheet,
    date: dateSheet,
    menu: function () { fromSheet(openingServices); },
    'vision-item': function (id) { fromSheet(function () { openingServices({pickId:id}); }); },
    'service-menu': function () { fromSheet(function () { if (guide().vision.saved) show('myMenu'); else openingServices(); }); },
    vision: function () { fromSheet(function () { openingServices('vision'); }); },
    decide: function (v) { fromSheet(function () { decisionFlow(v); }); },
    steps: function (v) {
      var p = v.split('|'), a = areaOf(guide(), p[0]), s = a && a.steps.find(function (x) { return x.id === p[1]; });
      if (s && s.done) { if (s.assist && s.assist.need) needSheet(s.assist.need); else toast('That step is done' + (s.doneOn ? ', ' + fmt(s.doneOn, 'long') : '') + '.'); return; }
      fromSheet(function () { stepFlow(p[0], p[1]); });
    },
    need: function (v) { if (guide().shop.planning.some(n=>n.id===v)) window.MMVisionMoney.planning(host,v); else needSheet(v); },
    'plan-cost': v => window.MMVisionMoney.planning(host,v),
    'plan-capital': () => window.MMVisionMoney.investment(host),
    'opening-visits': () => window.MMOpeningMoney.edit(host),
    'plan-match': v => window.MMVisionMoney.match(host,v),
    'plan-later': function (id) {
      var service = guide().vision.services.find(s=>s.id===id);
      if (service) window.MMVisionMoney.preview(host,'Move '+service.name+' to later',p=>G.setIntent(p,GK,id,'later',today()));
    },
    calendar: function () { fromSheet(calendarSheet); },
    'vision-requirements': function () { visionRequirements(); },
    requirements: function () { requirementsSheet(); },
    product: function (v) { productSheet(v); },
    jump: function (v) { var t = document.getElementById(v); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 70, behavior: reduce ? 'auto' : 'smooth' }); },
    stair: function (v) { if (v === 'menu') openingServices(); else areaSheet(v); },
    'open-area': function (v) { state.guide = G.openArea(state.guide, GK, v, today()); save(); var top = stack[stack.length - 1]; if (top && top._render) top._render(); },
    sky: function () { var now = stage.querySelector('.c-scene').dataset.sky; ui.sky = now === 'dusk' ? 'day' : 'dusk'; saveUi(); var run = function () { arrived = true; render(); }; if (document.startViewTransition && !reduce) document.startViewTransition(run); else run(); }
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
  /* Another tab (the earlier workspace) may change the same plan. Pick it up rather than overwrite it. */
  window.addEventListener('storage', function (e) { if (real && e.key === PLAN_KEY) {
      if (account && !e.newValue) { location.replace('/account'); return; }
      if (account || stack.length) { changedInAnotherTab = true; }
      else { changedInAnotherTab = false; state = load(); render(); }
    } });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  var savedReturn = history.state && history.state.brandReturn;
  var nav = window.performance?.getEntriesByType?.('navigation')[0];
  if (savedReturn && nav?.type === 'back_forward' && savedReturn.sample === !real && [0, 1].includes(history.state.layer)) {
    document.addEventListener('DOMContentLoaded', function () { history.replaceState({layer: 0}, ''); openingServices({ brandReturn: savedReturn }); }, { once: true });
  } else history.replaceState({ layer: 0 }, '');
  if(/^app\./.test((window.location&&window.location.hostname)||'')&&document.querySelectorAll)document.querySelectorAll('a[href="/"]').forEach(function(a){a.setAttribute('href','https://medspamilestone.com/');});
  save(true);
  render();
  connectOnline();
  if (real) {
    const action = document.querySelector('.c-preview');
    action.removeAttribute('data-act');
    action.textContent=account?'Sign out':'Sign in';
    ACTIONS["account-access"]=()=>action.click();
    action.onclick=async function(){
      if (!account) return location.assign('/account');
      action.disabled=true;
      try {
        if(online.sending)await online.sending;
        if(online.dirty)await pushOnline();
        if(readPlan()?.pending || online.state==='differs'){
          toast('Changes are still on this device. Check your online copy before signing out.');
          show('practice');return;
        }
        const res=await fetch('/api/plan/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
        if (!res.ok)throw Error();
        if(account){localStorage.removeItem(PLAN_KEY);localStorage.removeItem(UI_KEY);}
        location.replace('/account');
      } catch { toast('Could not sign out. Please try again.'); }
      finally { action.disabled=false; }
    };
  }
})();
