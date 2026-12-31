/* Before You're Ready: the 90-day program inside the companion (Build 303, test site only).

   WHAT IT IS. A second way through the same app: Today, My Path and My Business. Today shows her next module.
   My Path is the curriculum: six phases, 47 modules, each with its confidence challenge. My Business is the door
   to the screens she already has (Services, My Menu, Money, My Suite, My Road). Nothing in those screens changes.

   HOW IT IS SWITCHED ON. Only by address: /companion?program=1 (or /ready). ?program=0 switches it off. It is
   remembered on that device. It never runs on the live app, the website or the sales page demo.

   THE PARTS
     program-data.js   the curriculum and every word (no screens)
     program-math.js   the sums of Lesson 23 (no screens, tested)
     program.js        this file: what she sees and taps
     program.css       the look, every class starts with bp-

   HOW IT TALKS TO THE APP. Through the companion's host (window.MMCompanionHost), like every other screen file:
     - reads come from host.guide(), host.answers() and host.discover()
     - it writes to her plan in four ways, all through host.change(): a product she keeps in Lesson 23, with the
       engine's own G.collect() (her existing collection); the kind of space she leans toward in Lesson 06, the
       look she leans toward in Lessons 10 and 14, where her business email lives in Lesson 13 and who helps her
       set up the business in Lesson 31, each with the
       engine's own G.choose() on the plan's own decision (the ones My Foundation, the Branding screen and her
       road ask, so she is asked once); the email she uses today in Lesson 13 and her working name in Lesson 11,
       each with the engine's own G.setBlank() on the plan's own question; and her
       program itself, with G.setProgram(). Lesson 12 writes nothing: it opens the app's own web address
       sheet (MMConnected.openTaskSheet) with an idea typed in, as that sheet's own unsent draft
       (host.domainDraft). The sheet saves her address, once.
     - the companion calls MMProgram.view() from render() for the three tabs 'ready', 'path' and 'business'.

   WHAT IT KEEPS, AND WHERE (Build 304, the founder's yes of December 28). Her program is in her plan, kept by the
   engine's program part (engine/parts/program.js, plan.ext.program) and written with G.setProgram() through
   host.change(). An answer she tapped is saved as its position in its list. Her online copy carries taps, days
   and marks; what she typed (a post's words, a detail, an email, a price) stays on her device, like every other
   word of hers in the app. Build 303 kept all of it on the device: those notes move into her plan once.

   WHAT IT DOES NOT DO. It does not record. A confidence challenge gives her the words and a place to practice;
   she records with her own phone and keeps the file. Where a recording would live is the founder's decision. */
(function (w) {
  'use strict';
  var D = w.MMProgramData, M = w.MMProgramMath, d = w.document;
  if (!D || !M || !d) return;

  /* ---------- on or off ---------- */
  var LIVE = /^(app\.|www\.)?medspamilestone\.com$/, ON_KEY = 'mm-program-on';
  var on = false;
  (function () {
    if (w.MMDemo || LIVE.test((w.location && w.location.hostname) || '')) return;
    var asked = '';
    try { asked = new URLSearchParams(w.location.search).get('program') || ''; } catch (e) { /* old browser */ }
    try {
      if (asked === '1') w.localStorage.setItem(ON_KEY, '1');
      if (asked === '0') w.localStorage.removeItem(ON_KEY);
      on = w.localStorage.getItem(ON_KEY) === '1';
    } catch (e) { on = asked === '1'; }
  })();

  /* ---------- small helpers ---------- */
  function H() { return w.MMCompanionHost; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function $(sel, root) { return (root || d).querySelector(sel); }
  function btn(text, attrs, disabled) { return '<button type="button" class="bp-btn fl-primary" ' + attrs + (disabled ? ' disabled' : '') + '>' + text + '</button>'; }
  function link(text, attrs) { return '<button type="button" class="bp-link" ' + attrs + '>' + text + '</button>'; }
  var CHECK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var MIC = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  function niceDate(iso) { try { return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch (e) { return iso; } }
  /* A row of a list in program-data.js, found by the words she tapped. */
  function row(list, tap) { return list.find(function (x) { return x[0] === tap; }) || null; }
  /* An answer of up to three taps is kept as key1, key2 and key3, in the order she tapped. */
  function many(key) { var a = S().ans; return [a[key + '1'], a[key + '2'], a[key + '3']].filter(Boolean); }
  function setMany(key, list) { var a = S().ans; [1, 2, 3].forEach(function (n) { if (list[n - 1]) a[key + n] = list[n - 1]; else delete a[key + n]; }); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* A place on her path, as one row: the module's number and its own words (what it teaches, or its challenge). */
  function pathRow(r) { return '<div class="bp-ln"><span>' + pad(r[0]) + '</span><p><b>' + D.moduleAt(r[0])[r[1] === 'c' ? 1 : 0] + '</b><small>' + D.PHASES[D.phaseOf(r[0])].d + (r[1] === 'c' ? ' · a confidence challenge' : '') + '</small></p></div>'; }

  /* ---------- what she has done: kept in her plan (engine part `program`) ----------
     `st` is the working copy while she taps. It is read from her plan (host.guide().program) and written back
     with G.setProgram() through host.change(), so it is saved, and follows her online copy, like the rest of her
     plan. toPlan() and fromPlan() are the only two places that know both shapes. */
  var st = null, dirty = false, saveTimer = 0, listOpen = false, openMod = null, wonNow = 0, noPost = false, tCustom = false;
  var TONES = ['Warm', 'Bold'], AUDS = ['Future clients', 'People building too'], OLD_KEYS = ['mm-program-v1', 'mm-program-sample-v1'];
  function fresh() { return { A: {}, startedOn: '', done: [], chal: {}, ans: {}, content: {}, mode: {}, ml: {}, vals: {}, checkins: [] }; }
  function question(k) { return D.QUESTIONS.find(function (x) { return x.k === k; }); }
  function at(list, value) { var n = list ? list.indexOf(value) : -1; return n >= 0 ? n : undefined; }
  function typed(v) { return typeof v !== 'string' ? undefined : parseFloat(v) > 0 ? parseFloat(v) : 0; }   // '' is a number she cleared: 0
  function picksOf(A) { var out = {}; Object.keys(A || {}).forEach(function (k) { var x = question(k), n = x ? at(x.o, A[k]) : undefined; if (n !== undefined) out['q.' + k] = n; }); return out; }
  function answersOf(picks) { var out = {}; Object.keys(picks || {}).forEach(function (k) { var x = k.indexOf('q.') === 0 ? question(k.slice(2)) : null; if (x && x.o[picks[k]] !== undefined) out[x.k] = x.o[picks[k]]; }); return out; }
  /* The working copy, as the engine keeps it. */
  function toPlan(s) {
    var picks = picksOf(s.A), words = {}, chal = {}, use = {}, posts = {}, vals = {};
    Object.keys(s.ans).forEach(function (k) { var list = D.PICKS[k]; if (list) { var n = at(list, s.ans[k]); if (n !== undefined) picks[k] = n; } else if (typeof s.ans[k] === 'string' && s.ans[k]) words[k] = s.ans[k]; });
    Object.keys(s.chal).forEach(function (id) { var c = s.chal[id]; chal[id] = c === 'later' ? { state: 'later' } : { state: 'done', mode: c.m, on: c.on }; });
    Object.keys(s.mode).concat(Object.keys(s.ml)).forEach(function (c) { use[c] = { mode: s.mode[c], ml: s.ml[c] }; });
    Object.keys(s.content).forEach(function (id) { var c = s.content[id]; posts[id] = { tone: at(TONES, c.tone), aud: at(AUDS, c.aud), lines: c.lines || [], cap: c.cap || '' }; });
    Object.keys(s.vals).forEach(function (id) { var v = s.vals[id]; vals[id] = { p: typed(v.p), z: typed(v.z), u: v.u }; });
    return { startedOn: s.startedOn, picks: picks, done: s.done, chal: chal, use: use, posts: posts, words: words, vals: vals,
      checkins: s.checkins.map(function (c) { return { day: c.day, on: c.on, picks: picksOf(c.A) }; }) };
  }
  /* Her plan's copy, as the working copy. A saved post comes back as its words; postOf() draws the rest again. */
  function fromPlan(p) {
    var s = fresh();
    s.startedOn = p.startedOn || ''; s.done = (p.done || []).slice(); s.A = answersOf(p.picks);
    Object.keys(p.picks || {}).forEach(function (k) { var list = D.PICKS[k]; if (list && list[p.picks[k]] !== undefined) s.ans[k] = list[p.picks[k]]; });
    Object.keys(p.words || {}).forEach(function (k) { s.ans[k] = p.words[k]; });
    Object.keys(p.chal || {}).forEach(function (id) { var c = p.chal[id]; s.chal[id] = c.state === 'done' ? { m: c.mode, on: c.on } : 'later'; });
    Object.keys(p.use || {}).forEach(function (c) { if (p.use[c].mode) s.mode[c] = p.use[c].mode; if (p.use[c].ml) s.ml[c] = p.use[c].ml; });
    Object.keys(p.posts || {}).forEach(function (id) { var x = p.posts[id]; s.content[id] = { tone: TONES[x.tone] || TONES[0], aud: AUDS[x.aud] || AUDS[0], lines: x.lines || null, cap: x.cap || '' }; });
    Object.keys(p.vals || {}).forEach(function (id) { var v = p.vals[id], o = {}; if (v.p !== undefined) o.p = v.p ? String(v.p) : ''; if (v.z !== undefined) { o.z = v.z ? String(v.z) : ''; o.u = v.u || 'oz'; } s.vals[id] = o; });
    s.checkins = (p.checkins || []).map(function (c) { return { day: c.day, on: c.on, A: answersOf(c.picks) }; });
    return s;
  }
  function S() {
    if (st) return st;
    var p = null;
    try { p = H().guide().program; } catch (e) { p = null; }
    st = p ? fromPlan(p) : fresh();
    if (!st.startedOn && !st.done.length) moveOldNotes();
    return st;
  }
  /* Build 303 kept her program on the device. The first visit after it moves those notes into her plan, once. */
  function moveOldNotes() {
    var raw = null, base = fresh();
    try { raw = JSON.parse(w.localStorage.getItem(OLD_KEYS[H() && H().isSample() ? 1 : 0])); } catch (e) { raw = null; }
    if (!raw || raw.v !== 1) return;
    Object.keys(base).forEach(function (k) { if (raw[k] !== undefined && typeof raw[k] === typeof base[k] && Array.isArray(raw[k]) === Array.isArray(base[k])) st[k] = raw[k]; });
    keep(true);   // a moment later: never write her plan while a screen is being drawn
  }
  /* Save the working copy into her plan. A tap saves at once. Typing (keep(true)) saves when she pauses. */
  function keep(soon) {
    dirty = true; w.clearTimeout(saveTimer);
    if (soon) saveTimer = w.setTimeout(flush, 400); else flush();
  }
  function flush() {
    w.clearTimeout(saveTimer);
    var h = H();
    if (!dirty || !st || !h || !h.G.setProgram) return;
    dirty = false;
    var next = toPlan(st);
    h.change(function (plan) { return h.G.setProgram(plan, h.knowledge, next); }, true);
    forgetOldNotes();
  }
  function forgetOldNotes() { OLD_KEYS.forEach(function (k) { try { w.localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }); }
  /* Start over: the app clears her plan, and her program with it. This lets go of the working copy. */
  function reset() { st = null; dirty = false; listOpen = false; openMod = null; wonNow = 0; w.clearTimeout(saveTimer); forgetOldNotes(); }
  /* A post she saved, whole. After a reload her plan holds its words only, so the picture and the layout are made
     again from her answers and her words are laid over them. */
  function postOf(id) {
    var c = S().content[id];
    if (!c || c.slides) return c || null;
    var was = [cur, tone, aud], made;
    cur = id; tone = c.tone || TONES[0]; aud = c.aud || AUDS[0];
    try { made = make(); } finally { cur = was[0]; tone = was[1]; aud = was[2]; }
    if (c.lines && c.lines.length === made.lines.length) { made.lines = c.lines.slice(); made.slides.forEach(function (x, k) { x.x = made.lines[k]; }); made.t = made.lines[0]; }
    if (c.cap) made.cap = c.cap;
    made.tone = c.tone || TONES[0]; made.aud = c.aud || AUDS[0];
    return (S().content[id] = made);
  }

  /* ---------- her starting point: her plan answers first, so she is never asked twice ---------- */
  var ROLE = { esthetician: 'Esthetician', rn: 'Registered nurse', np: 'Nurse practitioner', md: 'Physician', pa: 'Physician assistant' };
  var LICENSED = ['Esthetician', 'Registered nurse', 'Nurse practitioner', 'Physician', 'Physician assistant'];
  function known() {
    var h = H(), out = {}, g, a;
    try { g = h.guide(); a = h.answers() || {}; } catch (e) { return out; }
    if (g.profile && ROLE[g.profile.role]) out.pro = ROLE[g.profile.role];
    if (a.budget && a.budget !== 'unsure') out.money = 'In my plan';
    if (g.openingDate) out.when = 'In my plan';
    return out;
  }
  function toAsk() { var k = known(); return D.QUESTIONS.filter(function (q) { return !k[q.k]; }); }
  function A(k) { return known()[k] || S().A[k] || ''; }
  function licensed() { return LICENSED.indexOf(A('pro')) >= 0; }
  function nextLesson() { return D.ORDER.find(function (id) { return S().done.indexOf(id) < 0; }) || ''; }
  function chalDone(id) { var c = S().chal[id]; return !!c && c !== 'later'; }
  function dayNumber() {
    var s = S().startedOn; if (!s) return 0;
    var a = new Date(s + 'T12:00:00'), b = new Date(H().today() + 'T12:00:00');
    return Math.max(1, Math.round((b - a) / 86400000) + 1);
  }

  /* =====================================================================================
     THE THREE TABS (drawn into the app's stage by companion.js render())
     ===================================================================================== */

  /* =====================================================================================
     THE 12 MODULES (Build 347; the founder's approved Companion design, December 29, 2026)
     The 47 lessons keep their numbers and everything she saved. Each belongs to one of 12 modules (D.MODULES).
     A module has one candle.
       - A module whose own milestone screen is built (made) lights its candle when she saves that milestone.
         Module 2 is the first: "Where could you start?".
       - Until a module has its milestone screen, its candle lights when every lesson in it that plays is done.
     A candle is never counted. It is read from her saved work each time (modDone), so saving twice, changing a
     result or reloading cannot light a second one. Nothing new is kept in her plan: her tap is a pick (start,
     or startd while she has set it aside) and her own question is a word (ownerq, on her device).
     ===================================================================================== */
  function mod(n) { return D.MODULES[n - 1]; }
  function modOf(num) { return D.MODULES.find(function (m) { return m.lessons.indexOf(num) >= 0; }) || null; }   // the module a lesson number is in
  function modPlays(m) { return m.lessons.map(function (x) { return D.PLAY[x]; }).filter(Boolean); }
  function modLeft(m) { var done = S().done; return modPlays(m).filter(function (id) { return done.indexOf(id) < 0; }); }
  function msSaved(m) { return m.n === 2 && D.PICKS.start.indexOf(S().ans.start) >= 0; }
  function msDraft(m) { return m.n === 2 && !msSaved(m) && D.PICKS.startd.indexOf(S().ans.startd) >= 0; }
  function modDone(m) { return m.made ? msSaved(m) : modPlays(m).length > 0 && !modLeft(m).length; }
  function modCan(m) { return !!m.made || modPlays(m).length > 0; }
  function modBegun(m) { return m.made ? msDraft(m) : modLeft(m).length < modPlays(m).length; }
  function lit() { return D.MODULES.filter(function (m) { return m.n <= 12 && modDone(m); }); }
  function upNext() { return D.MODULES.find(function (m) { return m.n <= 12 && modCan(m) && !modDone(m); }) || mod(13); }
  function modOpen() { return openMod === null ? upNext().n : openMod; }
  function modLabel(m) { return m.n === 13 ? 'Days 85 to 90' : 'Module ' + m.n + ' of 12'; }
  function modTitle(m) { return m.made ? m.keep : m.name; }
  function rail(here) { return '<div class="bp-rail" role="img" aria-label="' + lit().length + ' of 12 modules done">' + D.MODULES.slice(0, 12).map(function (m) { return '<i class="' + (modDone(m) ? 'is-done' : m.n === here ? 'is-on' : '') + '"></i>'; }).join('') + '</div>'; }
  function flame(on, n) {
    return '<svg viewBox="0 0 22 36" role="img" aria-label="Module ' + n + (on ? ', done' : ', open') + '"><path d="M11 1C10 6 6 8 6 12a5 5 0 0 0 10 0c0-4-4-7-5-11z" fill="' + (on ? '#D39940' : 'none') + '" stroke="' + (on ? '#C68838' : '#D6C5BD') + '" stroke-width="1.35"/>' +
      '<rect x="4.1" y="20" width="13.8" height="14" rx="2.5" stroke="' + (on ? '#5C1430' : '#D6C5BD') + '" fill="' + (on ? '#5C1430' : 'none') + '" stroke-width="1.35"/>' + (on ? '<path d="M7.2 27l2.5 2.5 5-5" fill="none" stroke="#FFF7EE" stroke-width="1.7"/>' : '') + '</svg>';
  }
  /* Module 2: the option that is lit when she opens it. Her own tap first; then what her plan already leans
     toward; then "still deciding", which decides nothing. */
  function roomIdea() {
    var a = S().ans, o = D.PICKS.start, at = o.indexOf(a.startd);
    if (at < 0) at = o.indexOf(a.start);
    if (at >= 0) return at;
    var l = leaning();
    return !l ? 2 : l.id === 'sublease' ? 0 : l.id === 'suite' || l.id === 'lease' ? 1 : 2;
  }
  function ownerQ(at) { var mine = (S().ans.ownerq || '').trim(); return mine || D.START.opts[at][2]; }
  /* What a finished module saved, as the two lines of its card. */
  function result(m) {
    if (m.n === 2) {
      var at = D.PICKS.start.indexOf(S().ans.start);
      return [D.START.opts[at][3], at === 2 ? 'You can decide later. Ask each owner, “' + ownerQ(at) + '”' : 'Your question for the owner is “' + ownerQ(at) + '”'];
    }
    var ids = modPlays(m);
    return [ids.length + (ids.length > 1 ? ' lessons done' : ' lesson done'), ids.map(function (id) { return D.MADE[id]; }).filter(Boolean).slice(0, 3).join(' · ')];
  }
  /* Build 348. What a finished module saved, in her own answers: [label, her answer]. Module 1 for now;
     a module with no rows keeps its two-line card. */
  function savedRows(m) {
    var a = S().ans, out = [], fear = row(D.AFRAID, a.afraid), plan = weeklyPlan();
    if (m.n !== 1) return out;
    if (a.pull) out.push(['My reason', a.pull + '.']);
    if (fear) out.push(['My next step', fear[1]]);
    if (plan) out.push(['My weekly plan', plan]);
    return out;
  }
  /* A finished module can still have challenges she set aside. The candle screen says so, and never counts
     them as done. A module with its own milestone screen is left as it is. */
  function chalRow(m) {
    var ids = m.made ? [] : modPlays(m).filter(function (id) { return (D.FLOW[id] || []).some(function (x) { return x === 'chal' || x === 'd1rec'; }); });   // Lesson 01 ends in d1rec (Build 366)
    if (!ids.length) return '';
    var did = ids.filter(chalDone).length, open = ids.length - did, later = ids.filter(function (id) { return S().chal[id] === 'later'; }).length;
    var words = later === open ? (open === 1 ? 'See the one saved for later' : open === ids.length ? 'See all ' + open + ' saved for later' : 'See the ' + open + ' saved for later')
      : open === 1 ? 'See the one still open' : 'See the ' + open + ' still open';
    return '<div class="bp-won-chal"><p><span>Optional challenges</span><span>' + did + ' of ' + ids.length + ' done</span></p>' +
      (open ? '<button type="button" data-bp="mod-open" data-id="' + m.n + '">' + words + ' ›</button>' : '<small>Every challenge in this module is done.</small>') + '</div>';
  }
  function headline(m) { return m.n !== 2 ? 'You finished <em>' + esc(lower(m.name)) + '.</em>' : D.PICKS.start.indexOf(S().ans.start) === 2 ? 'Two options <em>saved.</em>' : 'You picked a <em>starting point.</em>'; }
  function savedRow(m) { return '<button type="button" class="bp-savedrow" data-bp="saved" data-id="' + m.n + '"><span class="bp-tick" aria-hidden="true">✓</span><span><b>' + esc(modTitle(m)) + '</b><small>' + esc(result(m)[0]) + '</small></span><span aria-hidden="true">›</span></button>'; }
  function rowBtn(act, n, title, sub) { return '<button type="button" class="bp-row fl-card" data-bp="' + act + '" data-id="' + n + '"><span><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span><span aria-hidden="true">›</span></button>'; }
  function owns(tab) { return on && (tab === 'ready' || tab === 'path' || tab === 'business'); }
  /* Which dock button is lit: one of ours, or My Business for every screen that lives behind it. */
  function dock(tab) { return tab === 'ready' || tab === 'path' ? tab : 'business'; }
  function view(host, tab) { if (!dirty) st = null; shelfCache = null; return '<section class="bp-page" data-bp-view="' + tab + '">' + (tab === 'path' ? pathView() : tab === 'business' ? businessView() : readyView()) + '</section>'; }

  function readyView() {
    var h = H(), s = S(), name = h.firstName(), greet = h.logic.greeting(new Date().getHours()) + (name ? ', ' + esc(name) : '');
    if (!s.startedOn) {
      var n = toAsk().length;
      return '<img class="bp-cover" src="/images/vision-candle.webp" alt="" width="640" height="480">' +
        '<h1>Before you’re ready.</h1><p class="bp-lead">90 days. 12 modules. ' + D.TOTAL + ' small lessons. You don’t need a suite, a plan or an opening date.</p>' +
        btn('Start', 'data-bp="start"') + '<p class="bp-m bp-center">' + n + ' quick taps, then your first small step</p>';
    }
    var id = nextLesson();
    if (!id) {
      return '<p class="bp-k">Day ' + dayNumber() + '</p><h1>' + greet + '</h1>' +
        '<div class="bp-card fl-card"><h2>You’ve done every lesson that’s open.</h2><p>More lessons are on the way. Everything you made is in My Business.</p>' +
        btn('See My Business', 'data-act="tab" data-v="business"') + link('See My Path', 'data-act="tab" data-v="path"') + '</div>';
    }
    var l = D.LESSONS[id], m = modOf(l.n), t = D.moduleAt(l.n);
    var camLine = (D.PLAN.cam[A('cam')] || D.PLAN.cam.Fine).join('. ');
    var line = id === 'intro' ? 'Start with a hello.' : s.done.length > 1 ? 'Here’s your next one.' : camLine;
    return '<p class="bp-k">Day ' + dayNumber() + ' · ' + modLabel(m) + ' · ' + m.name + '</p><h1>' + greet + '</h1><p class="bp-m">' + line + '</p>' +
      '<div class="bp-hero" style="background-image:url(' + l.img + ')"><p class="bp-k">Lesson ' + pad(l.n) + ' of ' + D.TOTAL + ' · ' + l.m + ' min</p><h2>' + l.t + '</h2>' +
      '<p class="bp-get">' + CHECK + '<span>You leave with: ' + lower(l.get) + '</span></p><p class="bp-get">' + MIC + '<span>Your challenge: ' + lower(t[1]) + '</span></p>' +
      '<button type="button" class="bp-btn bp-on-dark" data-bp="lesson" data-id="' + id + '">Start</button></div>' + modCard(m);
  }
  /* Under today's lesson: the module it is in, and what lights that module's candle. */
  function modCard(m) {
    var plays = modPlays(m), left = modLeft(m), body;
    if (m.n === 13) body = '<p class="bp-m">The last six days are a review of your plan. It has no candle.</p>';
    else if (!m.made) body = '<p class="bp-m">' + (plays.length - left.length) + ' of ' + plays.length + ' lessons done. ' + (modDone(m) ? 'Its candle is lit.' : 'Finish them to light its candle.') + '</p>';
    else if (msSaved(m)) body = '<p class="bp-m">Its candle is lit.</p>' + rowBtn('saved', m.n, m.keep, result(m)[0]);
    else body = '<p class="bp-m">Save this to light its candle.</p>' + rowBtn('ms', m.n, m.task, msDraft(m) ? 'Saved for later. Pick up where you stopped.' : m.cue);
    return '<div class="bp-card fl-card bp-modcard"><p class="bp-k">' + modLabel(m) + ' · ' + esc(m.name) + '</p>' + rail(m.n) + body + '</div>';
  }

  var CHECKPOINT = { 2: 0, 4: 1, 5: 2, 7: 3, 10: 4, 13: 5 }, CHECKIN = { 4: 30, 8: 60, 13: 90 };
  function lessonRow(num) {
    var id = D.PLAY[num], t = D.moduleAt(num), state = !id ? '' : S().done.indexOf(id) < 0 ? 'Open ›' : chalDone(id) ? 'Done' : 'Challenge waiting';
    return '<button type="button" ' + (id ? 'data-bp="lesson" data-id="' + id + '"' : 'disabled') + '><span><b>' + pad(num) + ' · ' + t[0] + '</b><small>Challenge: ' + lower(t[1]) + '</small></span>' + (id ? '<i>' + state + '</i>' : '') + '</button>';
  }
  function pathView() {
    var s = S(), nx = upNext(), done = lit(), count = done.length, begun = modBegun(nx), left = modLeft(nx);
    var challenges = Object.keys(s.chal).filter(chalDone).length;
    var cue = nx.made || nx.n === 13 || !left.length ? esc(nx.cue) : 'Next lesson: ' + D.LESSONS[left[0]].t;
    var out = '<h1>My <em>path.</em></h1>' +
      '<div class="bp-card fl-card bp-lit"><p class="bp-lit-top"><b>' + count + ' of 12 done</b><span>' + (count === 12 ? 'All candles lit' : count === 1 ? '1 candle lit' : count + ' candles lit') + '</span></p>' +
      '<div class="bp-flames">' + D.MODULES.slice(0, 12).map(function (m) { return flame(modDone(m), m.n); }).join('') + '</div></div>' +
      '<div class="bp-next"><p class="bp-k">' + (nx.n === 13 ? 'Days 85 to 90' : (begun ? 'Pick up here' : 'Up next') + ' / Module ' + pad(nx.n)) + '</p><h2>' + esc(nx.made || nx.n === 13 ? nx.task : nx.name) + '</h2><p>' + cue + '</p>' +
      '<button type="button" class="bp-btn bp-on-dark" data-bp="mod-go" data-id="' + nx.n + '">' + (nx.n === 13 ? 'Review my plan' : begun ? 'Keep going' : 'Start module ' + nx.n) + ' →</button></div>' +
      D.MODULES.filter(function (m) { return msDraft(m) && m.n !== nx.n; }).map(function (m) { return rowBtn('ms', m.n, m.task, 'Saved for later. Pick up where you stopped.'); }).join('') +
      '<div class="bp-saved-top"><p class="bp-k">What you’ve saved</p>' + (count ? '<button type="button" class="bp-link" data-act="tab" data-v="business">View all ›</button>' : '') + '</div>' +
      '<div class="bp-card fl-card bp-saved">' + (count ? done.slice().reverse().slice(0, 2).map(savedRow).join('') : '<p class="bp-empty">Your first saved plan will show up here.</p>') + '</div>' +
      '<button type="button" class="bp-all" data-bp="mods" aria-expanded="' + listOpen + '">' + (listOpen ? 'Hide the 12 modules' : 'See all 12 modules') + '<span aria-hidden="true">' + (listOpen ? '⌃' : '⌄') + '</span></button>';
    if (!listOpen) return out;
    out += '<p class="bp-m bp-center">Nothing is locked. Open any lesson, in any order.</p>';
    D.MODULES.forEach(function (m) {
      var openNow = modOpen() === m.n, isDone = m.n <= 12 && modDone(m), cp = CHECKPOINT[m.n];
      var state = isDone ? 'Candle lit' : msDraft(m) ? 'Saved for later' : m.n === nx.n ? 'Continue here' : !modCan(m) ? 'On the way' : '';
      out += '<div class="bp-phase fl-card' + (m.n === nx.n ? ' is-here' : '') + '"><button type="button" class="bp-phase-top" data-bp="mod" data-id="' + m.n + '" aria-expanded="' + openNow + '">' +
        '<span class="bp-num' + (isDone ? ' is-lit' : '') + '">' + (m.n === 13 ? '★' : m.n) + '</span><span><b>' + esc(m.name) + '</b><small>' + (state ? state + ' · ' : '') + (m.n === 13 ? 'Days 85 to 90' : m.lessons.length + ' lessons') + '</small></span></button>';
      if (openNow) {
        out += '<div class="bp-mods">' +
          (m.made ? '<button type="button" class="bp-msrow" data-bp="' + (msSaved(m) ? 'saved' : 'ms') + '" data-id="' + m.n + '"><span><b>Milestone · ' + esc(m.task) + '</b><small>' + esc(m.cue) + '</small></span><i>' + (msSaved(m) ? 'Saved' : msDraft(m) ? 'Keep going ›' : 'Open ›') + '</i></button>' : '') +
          m.lessons.map(lessonRow).join('') +
          (cp === undefined ? '' : '<button type="button" data-bp="coach" data-id="' + cp + '"><span><b>Coaching checkpoint</b><small>' + D.PHASES[cp].cp + '</small></span><i>›</i></button><p class="bp-m bp-tools">Tools you’ll meet: ' + D.PHASES[cp].tools + '</p>') + '</div>';
      }
      out += '</div>';
      if (CHECKIN[m.n]) {
        var day = CHECKIN[m.n], did = s.checkins.filter(function (c) { return c.day === day; }).pop();
        out += '<button type="button" class="bp-checkin" data-bp="checkin" data-id="' + day + '"><b>Day ' + day + ' check-in</b><small>' + (did ? 'Done on ' + niceDate(did.on) + '. Tap to do it again.' : 'We ask your starting questions again' + (day === 90 ? ', and you watch your Day 1 video.' : '.')) + '</small></button>';
      }
    });
    out += '<div class="bp-card fl-card"><p class="bp-k">My confidence</p><div class="bp-bar"><i style="width:' + Math.max(2, Math.round(challenges / D.TOTAL * 100)) + '%"></i></div>' +
      '<p class="bp-m">' + challenges + ' of ' + D.TOTAL + ' challenges done. Private first. Public only when you’re ready.</p></div>' +
      '<h2 class="bp-h2">How your confidence grows</h2><div class="bp-ladder">' + D.LADDER.map(function (x) {
        return '<div class="' + (chalDone(D.PLAY[x[0]]) ? 'is-on' : '') + '"><b>Lesson ' + pad(x[0]) + ' · ' + x[1] + '</b><small>' + x[2] + '</small></div>';
      }).join('') + '</div>';
    return out;
  }
  /* My Business: every finished module's saved work, and what she set aside. */
  function savedShelf() {
    var done = lit().reverse(), later = D.MODULES.filter(msDraft);
    if (!done.length && !later.length) return '';
    return '<h2 class="bp-h2">What you’ve saved</h2>' + (done.length ? '<p class="bp-m">Tap one to see it or change it.</p><div class="bp-card fl-card bp-saved">' + done.map(savedRow).join('') + '</div>' : '') +
      later.map(function (m) { return rowBtn('ms', m.n, m.task, 'Saved for later'); }).join('');
  }

  function businessView() {
    var h = H(), s = S(), g = h.guide(), posts = Object.keys(s.content).filter(function (id) { return D.POST[id] && D.LESSONS[id]; }), done = Object.keys(s.chal).filter(chalDone);
    var kept = keptAll(), services = (g.vision.services || []).filter(function (x) { return x.inVision; }).length, offers = (g.vision.offerings || []).length;
    var doors = [
      ['services', '/images/candle-01/scene-skin.webp', 'Services', kept.length ? kept.length + (kept.length > 1 ? ' products kept' : ' product kept') : services ? services + ' chosen' : 'What you’d love to offer'],
      ['myMenu', '/images/candle-01/treatment-menu.jpg', 'My Menu', offers ? offers + (offers > 1 ? ' treatments' : ' treatment') : 'Your prices and times'],
      ['money', '/images/money/business.webp', 'Money', 'What it costs to open'],
      ['suite', '/images/location.jpg', 'My Suite', 'Your space, safety and binder']
    ];
    var shelf = done.map(function (id) {
      var c = s.chal[id];
      return '<div class="bp-tile"><div class="bp-thumb is-me"><span>' + D.moduleAt(D.LESSONS[id].n)[1] + '</span></div><b>' + (D.DOING[id] ? D.DOING[id][0] : isMake(id) ? 'Design' : c.m === 'photo' ? 'Photo' : c.m === 'voice' ? 'Voice' : 'Video') + ' · Lesson ' + pad(D.LESSONS[id].n) + '</b><small>Done ' + niceDate(c.on) + (D.DOING[id] ? '.' : '. It’s on your phone.') + '</small></div>';
    }).join('') + posts.map(function (id) {
      var c = postOf(id);
      return '<button type="button" class="bp-tile" data-bp="open-post" data-id="' + id + '"><div class="bp-thumb" style="background-image:url(' + c.img + ')"><span>' + esc(c.t) + '</span></div><b>' + D.POST[id][1] + '</b><small>' + (id === 'why' ? (s.done.indexOf('teach') < 0 ? 'Saved for Lesson 18' : 'Ready when you are') : D.phaseOf(D.LESSONS[id].n) < 2 ? 'Saved for later on your path' : 'Ready when you are') + '</small></button>';
    }).join('');
    return '<h1>My Business</h1><p class="bp-m">' + (g.practiceName ? esc(g.practiceName) : s.done.length ? 'Look what your lessons already filled in.' : 'Your lessons fill this in for you.') + '</p>' +
      savedShelf() + '<h2 class="bp-h2">My Content</h2>' + (shelf ? '<div class="bp-shelf">' + shelf + '</div>' : '<p class="bp-empty">Your challenges and your posts land here.</p>') +
      '<div class="bp-doors">' + doors.map(function (x) { return '<button type="button" data-act="tab" data-v="' + x[0] + '"><img src="' + x[1] + '" alt="" loading="lazy"><b>' + x[2] + '</b><small>' + x[3] + '</small></button>'; }).join('') + '</div>' +
      '<button type="button" class="bp-row fl-card" data-act="tab" data-v="today"><span><b>My week and My Road</b><small>Your opening plan, step by step</small></span><span aria-hidden="true">›</span></button>';
  }

  /* =====================================================================================
     THE MODULE PLAYER (one full-screen layer, opened with the app's own openFlow)
     ===================================================================================== */
  var layer = null, cur = '', idx = 0, qAt = 0, qList = [], checkinDay = 0;
  var draft = null, viewAs = 'car', tone = 'Warm', aud = 'Future clients', tick = 0, timer = 0, playing = false, lines = [], chalMode = 'video', reopened = false;
  var cat = 'cleanser', term = '', picks = {}, keepSel = [], own = null, shelfCache = null, madeFile = false, nameAt = -1, sheetTimer = 0, skipAsk = false, kitLooks = false, designAt = 0, ideaAt = -1, eyes = {};

  function open(label) {
    var h = H();
    layer = h.openFlow(label, '');
    layer.classList.add('bp-flow');
    return layer;
  }
  function alive() { return !!layer && layer.isConnected && !layer.classList.contains('is-closing'); }
  function stopTimer() { w.clearInterval(timer); timer = 0; playing = false; }
  /* The page she is looking at. While one page slides out and the next slides in, both are in the layer:
     always read and write the newest one. */
  function now() { var pages = layer ? layer.querySelectorAll('.c-flow-body > .c-page') : []; return pages.length ? pages[pages.length - 1] : null; }
  function q(sel) { var p = now(); return p ? p.querySelector(sel) : null; }
  /* One page of the player. foot: the buttons pinned to the bottom. dark: the plum pages.
     back: slide in from the left. same: redraw this page where it stands (a filter, a tab), with no slide. */
  function page(html, foot, dark, back, same) {
    if (!alive()) return;
    stopTimer();
    layer.classList.toggle('is-dark', !!dark); layer.classList.remove('is-note', 'is-end');
    var inner = '<div class="bp-main">' + html + '</div><div class="bp-foot"' + (foot ? '' : ' hidden') + '>' + (foot || '') + '</div>', p = same ? now() : null;
    if (p) { var y = p.querySelector('.bp-main') ? p.querySelector('.bp-main').scrollTop : 0; p.innerHTML = inner; p.querySelector('.bp-main').scrollTop = y; }
    else H().swap($('.c-flow-body', layer), inner, back);
  }
  /* A cream page with Luis's voice (Lesson 01): our mark at the top, back on the left, close on the right, no
     progress bar, no scrollbar. The back button sits in the player's own top bar. */
  function luisPage(html, buttons, back, same) {
    page('<div class="bp-note">' + html + '</div>', buttons, false, back, same);
    if (!alive()) return;
    layer.classList.add('is-note');
    var top = $('.c-flow-top', layer);
    if (top && !$('.bp-note-back', top)) top.insertAdjacentHTML('afterbegin', '<button type="button" class="bp-note-back" data-bp="prev" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><img class="bp-note-logo" src="/images/medspa-milestone-logo-clear.png" alt="Medspa Milestone">');
  }
  function foot(html) { var f = q('.bp-foot'); if (f) { f.hidden = !html; f.innerHTML = html || ''; } }
  function segs(n, at) { if (alive()) H().setSegs(layer, n, at); }
  function closeTo(tab) { var h = H(); if (!alive()) return; h.closeThen(layer, function () { if (tab) h.showTab(tab); else h.refresh(); }); }
  function backBar() { return '<button type="button" class="bp-back" data-bp="prev" aria-label="Back">‹</button>'; }

  /* ---------- Lesson 01, part one: her starting point ---------- */
  function startQuestions(day) {
    checkinDay = day || 0; qList = toAsk(); qAt = 0; cur = 'ask';
    open(day ? 'Day ' + day + ' check-in' : 'Lesson 01');
    if (!qList.length) return afterQuestions();
    ask();
  }
  function ask(back) {
    var q = qList[qAt];
    segs(qList.length, qAt);
    page(backBar() + '<p class="bp-k">' + (checkinDay ? 'Day ' + checkinDay + ' check-in' : 'Lesson 01') + ' · ' + q.area + '</p><h1>' + q.q + '</h1>' +
      q.o.map(function (x, j) { return '<button type="button" class="bp-opt" data-bp="answer" data-id="' + j + '" aria-pressed="' + (S().A[q.k] === x) + '">' + x + '</button>'; }).join(''), '', false, back);
  }
  function afterQuestions() {
    var s = S();
    if (checkinDay) {
      s.checkins.push({ day: checkinDay, on: H().today(), A: Object.assign({}, s.A) }); if (s.checkins.length > 12) s.checkins.shift(); keep();
      segs(1, 1);
      return page('<div class="bp-finish"><img src="/images/ember/default.svg" alt="" width="120" height="120"><p class="bp-k">Day ' + checkinDay + ' check-in</p><h1>Your plan is up to date.</h1><p>Your challenges follow your new answers.</p></div>', btn('Done', 'data-bp="leave"'), true);
    }
    if (!s.startedOn) { s.startedOn = H().today(); keep(); }
    lesson('intro', true);
  }

  /* ---------- a module, step by step ---------- */
  function flow() { return D.FLOW[cur].filter(function (name) { return !(name === 'l1' && licensed() && A('pro') !== 'Student') && !(noPost && cur === 'self' && (name === 'post' || name === 'when')) && !(name === 'd1luis' && !D.DAY1.clip.src); }); }
  function lesson(id, sameLayer) {
    cur = id; idx = 0; noPost = false; tCustom = false; draft = S().content[id] ? JSON.parse(JSON.stringify(postOf(id))) : null; if (draft) { tone = draft.tone || tone; aud = draft.aud || aud; } viewAs = D.VOICE.indexOf(id) >= 0 || D.BROLL[id] ? 'reel' : 'car'; tick = 0; term = ''; reopened = false; madeFile = false; shelfCache = null; nameAt = -1; skipAsk = false; kitLooks = false; designAt = 0; ideaAt = -1; eyes = {};
    if (id === 'use') { cat = keptAll().length && nextCat() ? nextCat() : 'cleanser'; picks = {}; }
    if (!sameLayer || !alive()) open('Lesson ' + pad(D.LESSONS[id].n));
    step();
  }
  function step(back) { var list = flow(); segs(list.length, idx); STEP[list[idx]](back); }
  function go(name, back) { idx = Math.max(0, flow().indexOf(name)); step(back); }
  function next() { if (idx >= flow().length - 1) return finish(); idx++; step(); }
  function prev() {
    if (cur === 'ms' || cur === 'won') return H().close();
    if (cur === 'ask') { if (qAt > 0) { qAt--; return ask(true); } return H().close(); }
    if (reopened) return H().close();
    if (cur === 'use' && flow()[idx] === 'find' && keptAll().length) return go('added', true);
    if (cur === 'use' && flow()[idx] === 'added') return go('hook', true);
    if (cur === 'intro' && flow()[idx] === 'd1try' && d1At > 0) { d1At--; return STEP.d1try(true); }
    if (idx > 0) { idx--; return step(true); }
    H().close();
  }
  function choose(key, title, sub, list, back) {
    page(backBar() + '<h1>' + title + '</h1><p class="bp-m">' + sub + '</p>' + list.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-answer" data-key="' + key + '" data-val="' + esc(x) + '" aria-pressed="' + (S().ans[key] === x) + '">' + x + '</button>';
    }).join(''), '', true, back);
  }

  /* Up to three: the taps are handled by 'pick-many'. Next waits for the first one. */
  function pickMany(key, title, sub, list, back) {
    var mine = many(key);
    page(backBar() + '<h1>' + title + '</h1><p class="bp-m">' + sub + '</p>' + list.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="' + key + '" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('Next', 'data-bp="next" id="bp-many"', !mine.length), true, back);
  }

  var STEP = {
    hook: function (back) {
      var l = D.LESSONS[cur], m = D.moduleAt(l.n);
      page(backBar() + (l.video ? '<video class="bp-video" src="' + esc(l.video) + '" controls playsinline preload="metadata"></video>' : '<div class="bp-hook" style="background-image:url(' + l.img + ')"></div>') +
        '<p class="bp-k">Lesson ' + pad(l.n) + ' · ' + m[0] + '</p><h1>' + l.hook + '</h1><p class="bp-lead">' + l.sub + '</p>' +
        '<p class="bp-get">' + CHECK + '<span>You leave with: ' + lower(l.get) + '</span></p><p class="bp-get">' + MIC + '<span>Then your challenge: ' + lower(m[1]) + '</span></p>', btn('Let’s go', 'data-bp="next"'), true, back);
    },
    /* Lesson 01: what her answers change, then her first challenge. */
    plan: function (back) {
      var rows = ['time', 'cam', 'learn', 'fear'].map(function (k) { return D.PLAN[k][A(k)] || D.PLAN[k][Object.keys(D.PLAN[k])[0]]; }), k = known();
      var from = [k.pro, k.when ? 'an opening date' : '', k.money ? 'a budget' : ''].filter(Boolean);
      page('<p class="bp-k">Lesson 01 · Built from your answers</p><h1>Here’s how we’ll do your 90 days.</h1>' +
        rows.map(function (r) { return '<div class="bp-rc"><i>✓</i><span><b>' + r[0] + '</b><small>' + r[1] + '</small></span></div>'; }).join('') +
        (from.length ? '<p class="bp-m">Already in your plan: ' + esc(from.join(', ')) + '. We didn’t ask again.</p>' : '') +
        '<p class="bp-m">' + (k.when ? '' : 'No opening date needed. ') + 'We ask these again on Day 30, Day 60 and Day 90, so your plan changes as you do.</p>', btn('Do my first challenge', 'data-bp="next"'), false, back);
    },
    d1note: d1note, d1luis: d1luis, d1how: d1how, d1try: d1try, d1rec: d1rec,
    /* Lesson 02: her why. */
    w1: function (back) { choose('pull', 'What pulled you into this?', 'Pick the truest one.', Object.keys(D.WHY), back); },
    w2: function (back) { choose('who', 'Who do you picture in your chair?', 'You can change this later.', D.WHO, back); },
    w3: function (back) {
      var why = D.WHY[S().ans.pull] || D.WHY[Object.keys(D.WHY)[0]];
      page(backBar() + '<h1>Add one thing only you could say.</h1><p class="bp-m">One real detail keeps it from sounding like everyone else.</p>' +
        '<input class="bp-input" id="bp-det" maxlength="140" aria-label="One real detail" placeholder="' + esc(why.ph) + '" value="' + esc(S().ans.det || '') + '">' +
        '<div class="bp-rc is-block"><b>Good details</b><small>How old you were. What someone said to you. What you did next.</small></div>', btn('Put it into words', 'data-bp="next"') + link('Skip this', 'data-bp="no-detail"'), true, back);
    },
    /* Lesson 03: what she brings, what is hard, and the doubt. */
    g1: function (back) { pickMany('good', 'What are you already good at?', 'Pick up to three. Nobody is watching.', D.PICKS.good1, back); },
    g2: function (back) { choose('hard', 'What do you put off because it feels hard?', 'Pick the biggest one.', D.PICKS.hard, back); },
    g3: function (back) { choose('belief', 'What does the doubt in your head say?', 'Pick the loudest one.', D.PICKS.belief, back); },
    mine: function (back) {
      var a = S().ans, good = many('good').map(function (t) { return row(D.GOOD, t); }).filter(Boolean), hard = row(D.HARD, a.hard) || D.HARD[0], belief = row(D.BELIEF, a.belief) || D.BELIEF[0];
      page(backBar() + '<h1>Here’s what you bring.</h1><p class="bp-m">And what we do with the hard parts.</p><p class="bp-private">Private reflection</p>' +
        '<div class="bp-card fl-card"><h3>Your strengths</h3>' + good.map(function (x) { return '<div class="bp-ln"><span>✓</span><p>' + x[1] + '</p></div>'; }).join('') + '</div>' +
        '<div class="bp-card fl-card"><h3>The hard part: ' + lower(hard[0]) + '</h3><p>' + hard[2] + '</p><p class="bp-k bp-gap">Your path works on it here</p>' + hard[1].map(pathRow).join('') + '</div>' +
        '<div class="bp-card fl-card"><h3>When you hear “' + belief[0] + '”</h3><p>' + belief[1] + '</p></div>' +
        '<p class="bp-m bp-gap">Saved in your plan. You decide what to share.</p>', btn('Keep it in my plan', 'data-bp="self-keep"') + link('Create an optional post', 'data-bp="self-post"'), false, back);
    },
    f1: function (back) { choose('afraid', 'What are you afraid to do?', 'Pick one. Naming it is the challenge.', D.PICKS.afraid, back); },
    /* Lesson 04: a weekly time. */
    t1: function (back) { choose('day', 'Which day is quietest?', 'Just one.', D.DAYS, back); },
    t2: function (back) { choose('hr', 'What time?', 'Think of a hard week. Could you still do it?', D.HOURS.map(function (x) { return x[0]; }), back); },
    held: function (back, same) {
      var a = S().ans, n = lenOf(), on = D.DAYS.indexOf(a.day), own = tCustom || QUICK.indexOf(n) < 0;
      if (!/^\d\d:\d\d$/.test(a.clock || '')) a.clock = clockOf();
      if (!a.len) a.len = n + ' min';   // her length is kept with her plan from the first look, so it never falls back to the old 20
      page(backBar() + '<h1>Make time <em>your way.</em></h1><p class="bp-m">Pick a weekly time to work on your business. You can change it anytime.</p>' +
        '<p class="bp-k bp-gap">Choose a day</p><div class="bp-days" role="group" aria-label="Choose a day">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) {
          return '<button type="button" data-bp="t-day" data-id="' + d + '" aria-label="' + D.DAYS[d] + '" aria-pressed="' + (on === d) + '">' + D.DAYS[d].slice(0, 3) + '</button>';
        }).join('') + '</div>' +
        '<div class="bp-pair"><label class="bp-label">Start time<input class="bp-input" type="time" id="bp-clock" value="' + esc(a.clock) + '"></label>' +
        '<div class="bp-label"><span id="bp-len-l">Length in minutes</span><div class="bp-lenbox" role="group" aria-labelledby="bp-len-l">' +
        '<button type="button" data-bp="t-len" data-id="-5" aria-label="5 minutes less"' + (n <= 5 ? ' disabled' : '') + '>−</button><output id="bp-len" aria-live="polite">' + n + '</output>' +
        '<button type="button" data-bp="t-len" data-id="5" aria-label="5 minutes more"' + (n >= 180 ? ' disabled' : '') + '>+</button></div></div></div>' +
        '<div class="bp-chips is-wrap bp-lens" role="group" aria-label="Quick lengths">' + QUICK.map(function (x) { return '<button type="button" data-bp="t-set" data-id="' + x + '" aria-pressed="' + (!own && n === x) + '">' + x + ' min</button>'; }).join('') +
        '<button type="button" data-bp="t-set" data-id="0" aria-pressed="' + own + '">Custom</button></div>' +
        '<div class="bp-plan">' + planCard() + '</div>' +
        '<label class="bp-label">Time I’m protecting<input class="bp-input" type="text" id="bp-protect" maxlength="80" autocomplete="off" placeholder="Sunday breakfast with my kids." value="' + esc(a.protect || '') + '"></label>' +
        '<p class="bp-m">A family time you keep. Only you see it.</p>', heldFoot(), false, back, same);
    },
    /* Lesson 05: the question for her board. */
    l1: function (back) { choose('lic', 'What’s your license?', 'Or the one you’re working on.', D.LICENSES, back); },
    l2: function (back) { choose('svc', 'Which service are you wondering about?', 'Pick one. You can ask about more later.', D.ASK_ABOUT, back); },
    mail: function (back) {
      var h = H(), a = S().ans, g = h.guide(), student = A('pro') === 'Student';
      if (licensed()) a.lic = A('pro');
      var lic = (a.lic || 'professional').toLowerCase(), svc = (a.svc || D.ASK_ABOUT[0]).replace(/^[A-Z](?![A-Z])/, function (c) { return c.toLowerCase(); }), art = /^[aeiou]/.test(lic) ? 'an' : 'a';
      if (!a.mail) a.mail = 'Hello,\n\nI am ' + (student ? 'studying to be ' : '') + art + ' ' + lic + ' and I am planning my own practice.\n\n1. ' + (student ? 'Once I have my license, can I' : 'Can I') + ' offer ' + svc + '?\n2. Are there limits on the device, the strength or the depth?\n3. Would I need training, or someone to oversee me?\n4. Where can I read this rule?\n\nThank you,\n' + (h.firstName() || '');
      a.subject = 'Question about ' + svc;
      page(backBar() + '<h1>Your email is ready.</h1><p class="bp-m">Change anything you like. Subject: ' + esc(a.subject) + '</p>' +
        '<textarea class="bp-input" id="bp-mail" rows="13" aria-label="Email to your state board">' + esc(a.mail) + '</textarea>' +
        '<div class="bp-two"><button type="button" class="bp-ghost" data-bp="copy-mail">Copy it</button><a class="bp-ghost" id="bp-mailto" href="' + mailto() + '">Open my email</a></div>' +
        (g.board && g.board.url ? '<a class="bp-row fl-card" href="' + esc(g.board.url) + '" target="_blank" rel="noopener"><span><b>Where to send it</b><small>' + esc(g.board.label || 'Your board') + '</small></span><span aria-hidden="true">›</span></a>' : '') +
        '<div class="bp-card fl-card"><b>When they answer</b><p class="bp-m">Keep their reply. Your insurer may ask about it too.</p></div>', btn('Next', 'data-bp="next"'), false, back);
    },
    /* Lesson 06: where she will work. */
    side: function (back) { sideStep(back); },
    r1: function (back) { choose('room', 'What matters most in your room?', 'Pick the one you’d miss most.', D.PICKS.room, back); },
    /* Lesson 07: what is already near her. */
    look: function (back) { lookStep(back); },
    best: function (back) { choose('best', 'What did the best one do well?', 'Pick the one you’d borrow.', D.PICKS.best, back); },
    gap: function (back) { pickMany('gap', 'What didn’t you see anywhere?', 'Pick up to three. This is where you could fit.', D.PICKS.gap1, back); },
    card: function (back) { cardStep(back); },
    /* Lesson 08: the one person she is for. The group is the one from Lesson 02: asked once, changed here if she likes. */
    c1: function (back) {
      var was = S().ans.who;
      choose('who', 'Who do you most want to help?', !was ? 'Pick one group. You can change it later.' : (S().done.indexOf('why') >= 0 ? 'In Lesson 02 you pictured ' : 'You picked ') + lower(was) + '. Keep them, or pick another.', D.WHO, back);
    },
    c2: function (back) { choose('want', 'What do they want most?', 'Pick the biggest one.', D.PICKS.want, back); },
    c3: function (back) { choose('stop', 'What stops them from booking?', 'Your best guess is fine.', D.PICKS.stop, back); },
    c4: function (back) { choose('where', 'Where do they spend their time?', 'Your best guess is fine.', D.PICKS.where, back); },
    meet: function (back) { meetStep(back); },
    /* Lesson 09: her one line, then her founder story. */
    p1: function (back) { var gap = row(D.GAP, many('gap')[0]); choose('diff', 'What will feel different with you?', gap ? 'Near you, you didn’t see ' + lower(gap[0]) + '. Pick what’s true for you.' : 'Pick the truest one.', D.PICKS.diff, back); },
    p2: function (back) { choose('leave', 'How should people feel when they leave?', 'Pick one.', D.PICKS.leave, back); },
    line: function (back) { lineStep(back); },
    /* Lesson 10: her look, her words and her pictures on one board. */
    b1: function (back) { feelStep(back); },
    b2: function (back) { pickMany('word', 'Pick three words for your brand.', 'Up to three. How should it feel to walk in?', D.PICKS.word1, back); },
    b3: function (back) { picsStep(back); },
    vis: function (back) { boardStep(back); },
    /* Lesson 11: her name. */
    k1: function (back) { choose('nstyle', 'What kind of name feels like you?', 'Pick one. It shapes the ideas we show.', D.PICKS.nstyle, back); },
    names: function (back) { namesStep(back); },
    tryon: function (back) { tryStep(back); },
    /* Lesson 12: her name online. */
    ideas: function (back) { ideasStep(back); },
    own: function (back) { ownStep(back); },
    /* Lesson 13: her business email, and the steps that lock it up. */
    home: function (back) { mailStep(back); },
    addr: function (back) { addrStep(back); },
    s1: function (back) { choose('safe', 'Where will your passwords live?', 'Pick one. This app never asks for a password.', D.PICKS.safe, back); },
    lock: function (back) { lockStep(back); },
    /* Lesson 14: her brand kit and her first design. */
    kit: function (back) { kitStep(back); },
    ty: function (back) { typeStep(back); },
    design: function (back) { designStep(back); },
    /* Lesson 15: her profile. */
    app: function (back) { appStep(back); },
    bio: function (back) { bioStep(back); },
    prof: function (back) { profStep(back); },
    /* Lesson 16: her pillars and her 20 ideas. */
    four: function (back) { fourStep(back); },
    twenty: function (back) { twentyStep(back); },
    three: function (back) { threeStep(back); },
    eye: function (back) { eyeStep(back); },
    clips: function (back) { clipsStep(back); },
    topic: function (back) { topicStep(back); },
    points: function (back) { pointsStep(back); },
    deck: function (back) { deckStep(back); },
    trim: function (back) { trimStep(back); },
    say: function (back) { sayStep(back); },
    cut: function (back) { cutStep(back); },
    opener: function (back) { openerStep(back); },
    short: function (back) { shortStep(back); },
    caption: function (back) { captionStep(back); },
    toone: function (back) { tooneStep(back); },
    say20: function (back) { say20Step(back); },
    warm: function (back) { warmStep(back); },
    pace: function (back) { paceStep(back); },
    myweek: function (back) { myweekStep(back); },
    stick: function (back) { stickStep(back); },
    vendor: function (back) { vendorStep(back); },
    repqs: function (back) { repqsStep(back); },
    repnote: function (back) { repnoteStep(back); },
    canwait: function (back) { canwaitStep(back); },
    gearwhy: function (back) { gearwhyStep(back); },
    gearsay: function (back) { gearsayStep(back); },
    reghelp: function (back) { reghelpStep(back); },
    regqs: function (back) { regqsStep(back); },
    regsay: function (back) { regsayStep(back); },
    bankopen: function (back) { bankopenStep(back); },
    bankqs: function (back) { bankqsStep(back); },
    bankask: function (back) { bankaskStep(back); },
    nums: function (back) { choose('nums', 'Where will your numbers live?', 'Pick one. You can change it later.', D.PICKS.nums, back); },
    routine: function (back) { routineStep(back); },
    inswhat: function (back) { inswhatStep(back); },
    inswho: function (back) { inswhoStep(back); },
    insqs: function (back) { insqsStep(back); },
    insask: function (back) { insaskStep(back); },
    tourwant: function (back) { tourwantStep(back); },
    tourlook: function (back) { tourlookStep(back); },
    tourback: function (back) { tourbackStep(back); },
    tourroad: function (back) { tourroadStep(back); },
    landask: function (back) { landaskStep(back); },
    landrent: function (back) { landrentStep(back); },
    landsign: function (back) { landsignStep(back); },
    landsay: function (back) { landsayStep(back); },
    drawfeel: function (back) { drawfeelStep(back); },
    drawlist: function (back) { drawlistStep(back); },
    drawbuy: function (back) { drawbuyStep(back); },
    drawroad: function (back) { drawroadStep(back); },
    filewhat: function (back) { filewhatStep(back); },
    filestand: function (back) { filestandStep(back); },
    fileroad: function (back) { fileroadStep(back); },
    bookjobs: function (back) { bookjobsStep(back); },
    bookpick: function (back) { bookpickStep(back); },
    bookask: function (back) { bookaskStep(back); },
    bookroad: function (back) { bookroadStep(back); },
    payfirst: function (back) { payfirstStep(back); },
    paycost: function (back) { paycostStep(back); },
    payroad: function (back) { payroadStep(back); },
    sitewhy: function (back) { sitewhyStep(back); },
    sitesay: function (back) { sitesayStep(back); },
    siteroad: function (back) { siteroadStep(back); },
    replyrule: function (back) { replyruleStep(back); },
    replyform: function (back) { replyformStep(back); },
    replysay: function (back) { replysayStep(back); },
    replyroad: function (back) { replyroadStep(back); },
    localwho: function (back) { localwhoStep(back); },
    localsay: function (back) { localsayStep(back); },
    localway: function (back) { localwayStep(back); },
    visitmap: function (back) { visitmapStep(back); },
    visitback: function (back) { visitbackStep(back); },
    visitroad: function (back) { visitroadStep(back); },
    soonwho: function (back) { soonwhoStep(back); },
    soonsay: function (back) { soonsayStep(back); },
    soonroad: function (back) { soonroadStep(back); },
    binderwhere: function (back) { binderwhereStep(back); },
    binderplan: function (back) { binderplanStep(back); },
    bindernext: function (back) { bindernextStep(back); },
    bindersay: function (back) { bindersayStep(back); },
    gradsay: function (back) { gradsayStep(back); },
    gradnext: function (back) { gradnextStep(back); },
    gradthen: function (back) { gradthenStep(back); },
    /* Lesson 32: the EIN. */
    e1: function (back) { choose('biz', 'Have you set up your business with your state?', 'For example, as an LLC.', D.PICKS.biz, back); },
    sheet: function (back) {
      var yes = S().ans.biz === 'Yes';
      page(backBar() + '<h1>Your EIN sheet</h1><div class="bp-card fl-card"><h3>What it is</h3><p>An EIN is a tax ID for a business. Think of a Social Security number, but for your business.</p></div>' +
        '<div class="bp-card fl-card"><h3>' + (yes ? 'You can apply now' : 'Not today') + '</h3><p>' + (yes ? 'Your business is set up, so this can be your next step.' : 'If you’re starting an LLC, set it up with your state first. Then get your EIN.') + '</p></div>' +
        '<div class="bp-card fl-card"><h3>Have these ready</h3>' + D.EIN.ready.map(function (x, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p>' + x + '</p></div>'; }).join('') + '</div>' +
        '<div class="bp-card fl-card"><h3>Don’t pay for it</h3><p>It’s free on IRS.gov. If a website asks for money, you’re in the wrong place.</p><a class="bp-src" href="' + D.EIN.link + '" target="_blank" rel="noopener">Read it at IRS.gov</a></div>', btn('Now make it a voiceover', 'data-bp="next"'), false, back);
    },
    /* Lesson 23: her facial. */
    find: function (back) { findStep(back); },
    cmp: function (back) { compareStep(back); },
    added: function (back) { addedStep(back); },
    /* The finished thing, as a post. */
    post: function (back) { if (!draft) draft = make(); postStep(back); },
    chal: function (back) { challengeStep(back); },
    when: function (back) {
      var early = D.phaseOf(D.LESSONS[cur].n) < 2, rows = D.WHEN[cur] || [], wait = D.WAIT[cur] || ['Want to post it sooner?', 'Go for it. You can share your story before you open. Just don’t offer services yet.'];
      page(backBar() + '<h1>' + (early ? 'Don’t post this one yet.' : 'Post it when you’re ready.') + '</h1><p>' + (early ? 'It’s finished, and it’s safe. Your path brings it back at the right time.' : 'By this phase you’ve made your first post. This one can go out this week, or it can wait.') + '</p>' +
        '<div class="bp-ladder"><div class="is-on"><b>Today</b><small>Saved in My Content</small></div>' + rows.map(function (r) { return '<div><b>' + r[0] + '</b><small>' + r[1] + '</small></div>'; }).join('') + '</div>' +
        (early ? '<div class="bp-card fl-card"><b>' + wait[0] + '</b><p class="bp-m">' + wait[1] + '</p></div>' : ''), btn('Save to My Content', 'data-bp="next"'), false, back);
    }
  };

  /* ---------- Lesson 04: the calendar file ---------- */
  var QUICK = [15, 30, 60];
  function lenOf() { var n = parseInt(S().ans.len, 10); return n >= 5 && n <= 180 ? n : S().done.indexOf('time') >= 0 ? 20 : 30; }
  function clockOf() { var a = S().ans, hr = D.HOURS.find(function (x) { return x[0] === a.hr; }); return /^\d\d:\d\d$/.test(a.clock || '') ? a.clock : hr ? hr[1] : '19:30'; }
  function clock12(mins) { var h = Math.floor(mins / 60) % 24, m = mins % 60; return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); }
  /* "7:30 PM to 8:45 PM". short: "7:30 to 8:45 PM" when both are in the same half of the day. */
  function timeSpan(clock, n, short) {
    var t = /^(\d\d):(\d\d)$/.exec(clock || '') || [0, '19', '30'], at = +t[1] * 60 + +t[2], from = clock12(at), to = clock12(at + n);
    return (short && from.slice(-2) === to.slice(-2) ? from.slice(0, -3) : from) + ' to ' + to;
  }
  function lenWords(n) { var h = Math.floor(n / 60), m = n % 60; return (h ? h + (h > 1 ? ' hours' : ' hour') : '') + (h && m ? ' ' : '') + (m ? m + (m > 1 ? ' minutes' : ' minute') : ''); }
  function planCard() {
    var a = S().ans, n = lenOf();
    if (D.DAYS.indexOf(a.day) < 0) return '<p class="bp-k">My weekly plan</p><b>Tap a day to start.</b>';
    return '<p class="bp-k">Every ' + esc(a.day) + '</p><b>' + timeSpan(clockOf(), n) + '</b><small>' + lenWords(n) + ' · Business planning</small>';
  }
  /* Her weekly time in one line, for the candle screen: "Sunday, 7:30 to 8:45 PM". Empty until she has a day. */
  function weeklyPlan() { var a = S().ans; return D.DAYS.indexOf(a.day) < 0 ? '' : a.day + ', ' + timeSpan(clockOf(), lenOf(), true); }
  /* Draw the time page again where it stands, and give the tapped button its focus back. */
  function timeAgain(sel) { STEP.held(false, true); var el = q(sel); if (el && !el.disabled) el.focus(); }
  function heldFoot() {
    return madeFile ? btn('Next', 'data-bp="next"') + link('Make the file again', 'data-bp="calendar"')
      : btn('Save my weekly plan', 'data-bp="next"', D.DAYS.indexOf(S().ans.day) < 0) + link('Save and add to calendar', 'data-bp="calendar"');
  }
  function calendarFile() {
    var a = S().ans, want = D.DAYS.indexOf(a.day), t = /^(\d\d):(\d\d)$/.exec(a.clock || '') || [0, '19', '30'], day = new Date(H().today() + 'T12:00:00');
    for (var i = 0; i < 7 && want >= 0 && day.getDay() !== want; i++) day.setDate(day.getDate() + 1);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var start = day.getFullYear() + p2(day.getMonth() + 1) + p2(day.getDate()) + 'T' + t[1] + t[2] + '00';
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medspa Milestone//Before You Are Ready//EN', 'BEGIN:VEVENT', 'UID:mm-my-business-time-' + stamp + '@medspamilestone.com', 'DTSTAMP:' + stamp,
      'DTSTART:' + start, 'DURATION:PT' + lenOf() + 'M', 'RRULE:FREQ=WEEKLY', 'SUMMARY:My business time', 'DESCRIPTION:One small step for my business.', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }
  function mailto() { var a = S().ans; return 'mailto:?subject=' + encodeURIComponent(a.subject || '') + '&body=' + encodeURIComponent(a.mail || ''); }

  /* ---------- Lesson 23: search the real library, count the facials, keep one or several ---------- */
  var CAT = {}; D.FACIAL.forEach(function (c) { CAT[c.id] = c; });
  var CATS = D.FACIAL.map(function (c) { return c.id; });
  /* The skincare shelf from the engine, with her own products first. Read again after every write. */
  function shelf() {
    if (!shelfCache) shelfCache = H().discover({ service: 'skin', approaches: ['hands-on'] }).items.filter(function (i) { return i.kind === 'product' && CAT[i.category]; });
    return shelfCache;
  }
  function item(id) { return shelf().find(function (i) { return i.id === id; }) || null; }
  function keptIn(c) { return shelf().filter(function (i) { return i.category === c && i.collected; }); }
  function keptAll() { try { return shelf().filter(function (i) { return i.collected; }); } catch (e) { return []; } }
  function nextCat() { var at = CATS.indexOf(cat); return CATS.find(function (c, j) { return j > at && !keptIn(c).length; }) || CATS.find(function (c) { return !keptIn(c).length; }) || ''; }
  function bottle(it) { return w.MMBottles ? w.MMBottles.svg({ brand: it.brand || 'own:' + (it.brandName || ''), name: it.name, category: it.category, tags: it.tags || [], quantity: sizeOf(it) }) : ''; }
  /* Her own number wins: a price or a size she typed over ours stays in this lesson, on this device. */
  function priceOf(it) { var v = S().vals[it.id]; if (v && typeof v.p === 'string') return parseFloat(v.p) > 0 ? parseFloat(v.p) : null; return it.price && typeof it.price.amount === 'number' ? it.price.amount : null; }
  function sizeOf(it) { var v = S().vals[it.id]; if (v && typeof v.z === 'string') return parseFloat(v.z) > 0 ? { amount: parseFloat(v.z), unit: v.u || 'oz' } : null; return it.quantity && (it.quantity.unit === 'oz' || it.quantity.unit === 'ml') ? it.quantity : null; }
  function sizeText(z) { return z.amount + ' ' + z.unit; }
  function mlFor(c) { return S().ml[c] || CAT[c].ml; }
  function usesOf(it) { return M.uses(sizeOf(it), mlFor(it.category)); }
  function costOf(it) { return M.costPerUse(priceOf(it), sizeOf(it), mlFor(it.category)); }
  function spanOf(c) { return M.span(keptIn(c).map(costOf), S().mode[c]); }
  function eachText(c) { var sp = spanOf(c); return sp ? M.range(sp) + ' a facial' : 'Add a price or size'; }
  function totals() {
    var all = keptAll(), sum = M.total(CATS.map(spanOf)), priced = all.map(priceOf).filter(function (p) { return p !== null; });
    return { each: sum ? M.range(sum) : '?', buy: priced.length ? M.usd(+priced.reduce(function (a, b) { return a + b; }, 0).toFixed(2)) : '?', miss: all.filter(function (i) { return costOf(i) === null; }).length };
  }
  function pk() { return picks[cat] || (picks[cat] = []); }
  function priceLine(it) {
    var p = priceOf(it), z = sizeOf(it);
    if (p !== null) return '<em>' + M.usd(p) + (z ? ' · ' + sizeText(z) : ' · size not listed') + '</em>';
    return '<em class="is-ask">' + (it.custom ? (z ? sizeText(z) + ' · ' : '') + 'add your price' : it.price && it.price.kind === 'account' ? 'Ask for the price' : 'Price to confirm') + '</em>';
  }
  function findStep(back, same) {
    var c = CAT[cat], brands = {};
    shelf().forEach(function (i) { if (i.category === cat && i.brandName && !i.custom) brands[i.brandName] = (brands[i.brandName] || 0) + 1; });
    var chips = Object.keys(brands).sort(function (a, b) { return brands[b] - brands[a]; }).slice(0, 6);
    page(backBar() + '<h1>Pick your ' + c.p + '</h1><p class="bp-m">One or more. You can keep them all.</p>' +
      '<div class="bp-search"><input id="bp-s" type="search" aria-label="Search ' + c.p + '" placeholder="Search a brand or a name" value="' + esc(term) + '">' +
      '<div class="bp-chips">' + chips.map(function (x) { return '<button type="button" data-bp="chip" data-id="' + esc(x) + '" aria-pressed="' + (term === x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div><div class="bp-grid" id="bp-grid"></div>', ' ', false, back, same);
    listProducts();
  }
  function listProducts() {
    var grid = q('#bp-grid'); if (!grid) return;
    var words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var rows = shelf().filter(function (i) { return i.category === cat && words.every(function (x) { return ((i.brandName || '') + ' ' + i.name).toLowerCase().indexOf(x) >= 0; }); });
    grid.innerHTML = '<button type="button" class="bp-add" data-bp="add-own"><i><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2v14M2 9h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></i><span><b>' +
      (!rows.length && words.length ? 'Add “' + esc(term.trim()) + '”' : 'Can’t find yours? Add it') + '</b><small>' + (rows.length ? 'Any brand. It takes a few seconds.' : 'We don’t have that one yet. Add it and keep going.') + '</small></span></button>' +
      rows.slice(0, 60).map(function (i) {
        return '<button type="button" class="bp-prod" data-bp="pick" data-id="' + esc(i.id) + '" aria-pressed="' + (pk().indexOf(i.id) >= 0) + '"><span class="bp-bottle">' + bottle(i) + '</span><small>' + (i.custom ? 'Yours' + (i.brandName ? ' · ' + esc(i.brandName) : '') : esc(i.brandName)) + '</small><b>' + esc(i.name) + '</b>' + priceLine(i) + (i.collected ? '<u>In your collection</u>' : '') + '</button>';
      }).join('');
    findFoot();
  }
  function findFoot() {
    var P = pk().map(item).filter(Boolean), any = keptAll().length, c = CAT[cat];
    foot((P.length ? '<div class="bp-slots">' + P.map(function (i) { return '<div>' + bottle(i) + (P.length < 3 ? '<span>' + esc(i.brandName || 'Yours') + '</span>' : '') + '</div>'; }).join('') + '</div>' : '') +
      btn(P.length ? 'Count the facials' : 'Tap one to start', 'data-bp="next"', !P.length) +
      (any && !P.length ? link('I don’t use ' + (/^[aeiou]/.test(c.s) ? 'an ' : 'a ') + c.s, 'data-bp="skip-cat"') : ''));
  }
  function compareStep(back) {
    var P = pk().map(item).filter(Boolean);
    if (!P.length) return go('find', true);
    keepSel = P.filter(function (i) { return i.collected; }).map(function (i) { return i.id; });
    if (!keepSel.length && P.length === 1) keepSel = [P[0].id];
    var checked = P.map(function (i) { return i.checkedOn || ''; }).sort().pop();
    page(backBar() + '<div id="bp-win" aria-live="polite"></div><div class="bp-vs' + (P.length === 1 ? ' is-one' : '') + '">' + P.map(function (i, k) {
      var z = sizeOf(i), unit = z ? z.unit : (S().vals[i.id] || {}).u || 'oz', p = priceOf(i);
      return '<div id="bp-c' + k + '"><span class="bp-bottle">' + bottle(i) + '</span><small>' + esc(i.brandName || 'Yours') + '</small><b>' + esc(i.name) + '</b><div class="bp-big" id="bp-r' + k + '"></div><small id="bp-u' + k + '"></small>' +
        '<button type="button" class="bp-keep" data-bp="keep-one" data-id="' + esc(i.id) + '" aria-pressed="false"></button><div class="bp-dots" id="bp-d' + k + '" aria-hidden="true"></div>' +
        '<div class="bp-pr"><label>Price $<input data-bp-f="p" data-id="' + esc(i.id) + '" inputmode="decimal" value="' + (p === null ? '' : p) + '" placeholder="?"></label><label>Size, ' + unit + '<input data-bp-f="z" data-id="' + esc(i.id) + '" data-unit="' + unit + '" inputmode="decimal" value="' + (z ? z.amount : '') + '" placeholder="?"></label></div></div>';
    }).join('') + '</div><div class="bp-card fl-card"><label for="bp-ml"><b>You use <span id="bp-mlv"></span> each facial</b></label><input id="bp-ml" type="range" min="1" max="15" value="' + mlFor(cat) + '"><small class="bp-m">5 ml is about a teaspoon. It’s only our example. Measure yours once.</small></div>' +
      '<p class="bp-m">A retail price is what the brand shows shoppers' + (checked ? ', checked ' + niceDate(checked) : '') + '. Got your pro price? Type over it.</p>', ' ', false, back);
    calc(); keepFoot();
  }
  function calc() {
    var P = pk().map(item).filter(Boolean), costs = P.map(costOf), mlv = q('#bp-mlv');
    if (!mlv) return;
    mlv.textContent = mlFor(cat) + ' ml';
    P.forEach(function (i, k) {
      var n = usesOf(i);
      q('#bp-r' + k).textContent = n || '?';
      q('#bp-u' + k).innerHTML = (n ? 'facials in one bottle' : 'We need the size') + '<br><strong>' + (costs[k] === null ? (n ? 'Add the price' : 'Check the label or quote') : M.cents(costs[k]) + ' each') + '</strong>';
      q('#bp-d' + k).innerHTML = new Array(Math.min(n || 0, 100) + 1).join('<i></i>');
    });
    var ok = costs.map(function (c, k) { return [c, k]; }).filter(function (x) { return x[0] !== null; }).sort(function (a, b) { return a[0] - b[0]; });
    var lo = ok[0], hi = ok[ok.length - 1], full = ok.length > 1 && ok.length === P.length, same = full && hi[0] - lo[0] < 0.005;
    P.forEach(function (i, k) { q('#bp-c' + k).classList.toggle('is-win', full && !same && lo[1] === k); });
    q('#bp-win').innerHTML = !full ? '<h1>' + (P.length === 1 ? 'What’s in this bottle' : 'What’s in each bottle') + '</h1>' :
      same ? '<div class="bp-win"><strong>They cost the same to use.</strong>Keep the one you like, or keep them all.</div>' :
      '<div class="bp-win"><strong>' + (priceOf(P[lo[1]]) > priceOf(P[hi[1]]) ? 'The bigger price is the better deal.' : esc(P[lo[1]].brandName || 'Yours') + ' costs less to use.') + '</strong>About ' + M.usd(Math.round((hi[0] - lo[0]) * 100)) + ' less over 100 facials. You can still keep ' + (P.length === 2 ? 'both' : 'them all') + '.</div>';
  }
  function keepFoot() {
    var P = pk(), n = keepSel.length;
    foot(btn(!n ? 'Tap Keep on the ones you want' : n === 1 ? (P.length === 1 ? 'Keep it' : 'Keep this one') : n === 2 ? 'Keep both' : 'Keep all ' + n, 'data-bp="kept"', !n));
    now().querySelectorAll('.bp-keep').forEach(function (b) { var is = keepSel.indexOf(b.dataset.id) >= 0; b.setAttribute('aria-pressed', is); b.textContent = is ? 'Keeping it' : 'Keep it'; });
  }
  function howUse() {
    var P = keepSel.map(item).filter(Boolean), prices = P.map(priceOf), all = prices.every(function (p) { return p !== null; });
    page('<button type="button" class="bp-back" data-bp="un-how" aria-label="Back">‹</button><div class="bp-lineup">' + P.slice(0, 3).map(bottle).join('') + '</div><h1>How will you use them?</h1><p class="bp-m">This keeps your numbers right.' +
      (all ? ' Buying ' + (P.length === 2 ? 'both' : 'all ' + P.length) + ' is ' + M.usd(+prices.reduce(function (a, b) { return a + b; }, 0).toFixed(2)) + '.' : '') + '</p>' +
      '<button type="button" class="bp-opt" data-bp="how" data-id="one">One or the other. It depends on the skin.</button><button type="button" class="bp-opt" data-bp="how" data-id="both">' + (P.length === 2 ? 'Both' : 'All of them') + ' in the same facial.</button>', '', true);
  }
  /* Keeping is the one write to her plan: each bottle joins her collection as "interested", which counts nothing. */
  function keepIt(mode) {
    var h = H(), today = h.today(), ids = keepSel.filter(function (id) { var it = item(id); return it && !it.collected; });
    if (ids.length && !h.canWrite()) return;
    if (ids.length) h.change(function (plan) { ids.forEach(function (id) { plan = h.G.collect(plan, h.knowledge, id, { service: 'skin', state: 'interested' }, today); }); return plan; }, true);
    shelfCache = null;
    S().mode[cat] = mode; keep(); draft = null;
    go('added');
  }
  function addedStep(back) {
    var t = totals(), n = nextCat(), any = keptAll().length;
    page(backBar() + '<h1>Your facial so far</h1><p class="bp-m">You haven’t bought anything. These are in your collection now.</p>' +
      '<div class="bp-sum"><div><small>Products, each facial</small><div class="bp-big">' + t.each + '</div></div><div><small>To buy every bottle once</small><div class="bp-big">' + t.buy + '</div></div></div>' +
      (t.miss ? '<p class="bp-m">' + t.miss + ' still ' + (t.miss > 1 ? 'need' : 'needs') + ' a price or a size, so it isn’t counted yet. Add it when you get your quote.</p>' : '') +
      CATS.map(function (c, j) {
        var K = keptIn(c);
        return '<button type="button" class="bp-fc' + (c === n ? ' is-next' : '') + '" data-bp="cat" data-id="' + c + '"><span class="bp-fb">' + (K.length ? K.slice(0, 3).map(bottle).join('') : '<i>' + (j + 1) + '</i>') + '</span><span class="bp-grow"><b>' + CAT[c].t + '</b><small>' +
          (K.length ? eachText(c) + (K.length > 1 ? ' · ' + (S().mode[c] === 'both' ? 'used together' : 'depends on the skin') : '') : c === n ? 'Up next' : 'When you’re ready') + '</small></span><span aria-hidden="true">' + (K.length ? '✓' : '›') + '</span></button>';
      }).join('') + '<p class="bp-m">Skip any you don’t use. To take one out, open Services.</p>',
      !any ? btn('Pick a product', 'data-bp="cat" data-id="cleanser"') : btn(n ? 'Next: ' + CAT[n].s : 'Turn it into a post', n ? 'data-bp="cat" data-id="' + n + '"' : 'data-bp="next"') + (n ? link('Enough for today. Make my post.', 'data-bp="next"') : ''), true, back);
  }
  /* Her own product: a name is enough. It joins her collection through the engine, like the one in Services. */
  function addOwn() {
    var c = CAT[cat], typed = term.trim(), isBrand = shelf().some(function (i) { return i.brandName === typed; });
    own = own || { name: isBrand ? '' : typed, brandName: isBrand ? typed : '', price: '', size: '', unit: 'oz' };
    page('<button type="button" class="bp-back" data-bp="un-add" aria-label="Back to search">‹</button><p class="bp-k">Add your own</p><h1>What’s on the bottle?</h1><p class="bp-m">The name is enough. Add the rest when you have it.</p>' +
      '<label class="bp-label">Name<input class="bp-input" id="bp-on" data-bp-own="name" maxlength="60" autocomplete="off" placeholder="Like: Gentle ' + c.s + '" value="' + esc(own.name) + '"></label>' +
      '<label class="bp-label">Brand<input class="bp-input" data-bp-own="brandName" maxlength="40" autocomplete="off" placeholder="If you know it" value="' + esc(own.brandName) + '"></label>' +
      '<div class="bp-cols"><label class="bp-label">Price $<input class="bp-input" data-bp-own="price" inputmode="decimal" placeholder="?" value="' + esc(own.price) + '"></label>' +
      '<div class="bp-label"><label for="bp-osz">Size</label><div class="bp-unit"><input class="bp-input" id="bp-osz" data-bp-own="size" inputmode="decimal" placeholder="?" value="' + esc(own.size) + '">' +
      ['oz', 'ml'].map(function (u) { return '<button type="button" data-bp="unit" data-id="' + u + '" aria-pressed="' + (own.unit === u) + '">' + u + '</button>'; }).join('') + '</div></div></div>' +
      '<p class="bp-m">The size is usually near the bottom of the label.</p>', btn('Add it', 'data-bp="add-ok" id="bp-oad"', !own.name.trim()), false);
  }
  function saveOwn() {
    var h = H(), name = own.name.trim(); if (!name || !h.canWrite()) return;
    var before = keptAll().map(function (i) { return i.id; }), price = parseFloat(own.price), patch = { name: name, service: 'skin', category: cat, state: 'interested' };
    if (own.brandName.trim()) patch.brandName = own.brandName.trim();
    if (price > 0) patch.amount = price;
    h.change(function (plan) { return h.G.collect(plan, h.knowledge, 'my:', patch, h.today()); }, true);
    shelfCache = null;
    var made = keptAll().find(function (i) { return i.custom && before.indexOf(i.id) < 0; });
    if (!made) { h.toast('That one could not be added. Try a shorter name.'); return; }
    if (parseFloat(own.size) > 0) { S().vals[made.id] = { z: String(parseFloat(own.size)), u: own.unit }; keep(); }
    if (pk().length > 3) pk().pop();
    pk().push(made.id); own = null; term = '';
    go('find', true);
  }

  /* ---------- Lesson 06: the kinds of space, from her plan's own decision ----------
     The decision (D.SPACE.id), its options and their words are the guide's. My Foundation asks the same one, so a
     pick here shows there and a pick made there shows here: she is never asked twice. The drawings are My
     Foundation's own. A room at home is kept as the decision's "Something else". "Still exploring" writes nothing. */
  var HOME_ROOM = '<svg class="f00-room" viewBox="0 0 80 56" aria-hidden="true"><path d="M16 27 L40 9 L64 27 V48 H16 Z" fill="#FFFCF9" stroke="#4A2C3A" stroke-width="1.5" stroke-linejoin="round"/><rect x="34" y="33" width="12" height="15" rx="2" fill="#E89566" opacity=".4" stroke="#4A2C3A" stroke-width="1.3"/><rect x="21" y="31" width="8" height="8" rx="1.5" fill="#DCEAE2" stroke="#24553A" stroke-width="1.2"/></svg>';
  function decisionOf(id) {
    var found = null;
    try { (H().guide().areas || []).forEach(function (a) { (a.decisions || []).forEach(function (x) { if (x.id === id) found = x; }); }); } catch (e) { found = null; }
    return found;
  }
  function spaceDec() { return decisionOf(D.SPACE.id); }
  function spaceKinds() {
    var dec = spaceDec(), list = dec ? dec.options.map(function (o) { return { id: o.id, label: o.label, bestIf: o.bestIf || '', points: o.points || [] }; }) : [];
    return list.concat([{ id: 'home', label: D.SPACE.home.label, bestIf: D.SPACE.home.bestIf, points: [] }]);
  }
  /* What her plan says today: one of the kinds, something else in her own words, or nothing yet. */
  function leaning() {
    var dec = spaceDec(), c = dec && dec.chosen;
    if (!c) return null;
    return c.option !== 'other' ? { id: c.option, label: c.label } : { id: c.label === D.SPACE.home.label ? 'home' : 'other', label: c.label };
  }
  function sayKind(l) { return D.SPACE.say[l.id] || lower(l.label); }
  function laterStep(kind) { var id = D.SPACE.later[kind], st = (H().knowledge.steps || []).find(function (x) { return x.id === id; }); return st ? st.title : ''; }
  function drawing(kind) { var f = w.MMConnected && w.MMConnected.foundation00; return kind === 'home' ? HOME_ROOM : f && f.room ? f.room(kind) : ''; }
  function sideStep(back, same) {
    var lean = leaning(), dec = spaceDec(), kinds = spaceKinds(), has = !!dec && dec.status === 'settled' && !lean;
    var count = ['', 'One way', 'Two ways', 'Three ways', 'Four ways', 'Five ways'][kinds.length] || 'Ways';
    page(backBar() + '<h1>' + count + ' to have your own room</h1><p class="bp-m">' + (lean ? 'Your plan says: ' + esc(lower(lean.label)) + '. Keep it, or tap another.' : has ? 'Your plan says you already have a space. Tap the kind it is, or keep exploring.' : 'Tap the one you lean toward. You can change it any time.') + '</p>' +
      kinds.map(function (k) {
        var on = !!lean && lean.id === k.id, later = laterStep(k.id);
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '" data-kind="' + k.id + '"><div class="bp-kind-top">' + drawing(k.id) + '<span><b>' + esc(k.label) + '</b><small>' + esc(k.bestIf) + '</small></span></div>' +
          k.points.map(function (x) { return '<div class="bp-ln"><span>✓</span><p>' + esc(x) + '</p></div>'; }).join('') +
          (later ? '<p class="bp-m">A step for later: ' + esc(lower(later)) + '.</p>' : '') +
          '<button type="button" class="bp-ghost" data-bp="lean" data-id="' + k.id + '" aria-pressed="' + on + '">' + (on ? '✓ In your plan' : 'I lean this way') + '</button></div>';
      }).join('') +
      '<p class="bp-m bp-gap">Where you may work changes by state and by city. Your board and your city have the answer for you.</p>',
      lean ? btn('Next', 'data-bp="next"') : link('I’m still exploring', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 07: what is already near her ----------
     Every number on her market card is one she typed after looking. The app holds no prices for other businesses
     and names none; what she types stays on her device (her program's `words`). Her own price is read from her
     menu (guide.vision.offerings), never asked again. The card places her price. It never says what to charge. */
  function myTreatment() {
    var list = [];
    try { list = H().guide().vision.offerings || []; } catch (e) { list = []; }
    return list.find(function (o) { return o.kind === 'treatment' && o.amount > 0 && o.name; }) || null;
  }
  function skinFirst() { var s = []; try { s = H().answers().services || []; } catch (e) { s = []; } return !s.length || s.indexOf('skin') >= 0; }
  function nearby() { var a = S().ans, mine = myTreatment(); return M.market([a.m1, a.m2, a.m3], mine ? mine.amount : null); }
  function lookStep(back) {
    var a = S().ans, mine = myTreatment(), find = (skinFirst() ? 'facial' : 'med spa') + ' near me';
    var like = mine ? 'something like your ' + esc(mine.name) : skinFirst() ? 'a basic facial' : 'the first treatment you’d offer';
    page(backBar() + '<h1>Look at three places near you.</h1><p class="bp-m">Ten minutes. You’re looking, not judging.</p>' +
      '<a class="bp-row fl-card" href="' + D.MARKET.maps + encodeURIComponent(find) + '" target="_blank" rel="noopener"><span><b>Open Maps</b><small>Search “' + find + '”</small></span><span aria-hidden="true">›</span></a>' +
      '<div class="bp-card fl-card"><h3>In each place, look at</h3>' + D.LOOK.map(function (x, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p>' + x + '</p></div>'; }).join('') + '</div>' +
      '<div class="bp-card fl-card"><h3>What do they charge?</h3><p class="bp-m">For ' + like + '. Leave a box empty if you can’t find it.</p><div class="bp-cols is-three">' +
      [1, 2, 3].map(function (n) { return '<label class="bp-label">Place ' + n + ' $<input class="bp-input" data-bp-m="m' + n + '" inputmode="decimal" maxlength="7" placeholder="?" value="' + esc(a['m' + n] || '') + '"></label>'; }).join('') +
      '</div><p class="bp-m">Only you see these. They stay on your phone.</p></div>', btn('Next', 'data-bp="next"'), false, back);
  }
  function cardStep(back) {
    var a = S().ans, mine = myTreatment(), mk = nearby(), best = row(D.BEST, a.best), gaps = many('gap').map(function (t) { return row(D.GAP, t); }).filter(Boolean);
    var prices = !mk.n ? '<p>No prices yet. Open this lesson again when you’ve looked, and add them.</p>' :
      '<div class="bp-big">' + (mk.n === 1 ? M.usd(mk.lo) : M.usd(mk.lo) + ' to ' + M.usd(mk.hi)) + '</div><p class="bp-m">' + (mk.n === 1 ? 'One price so far.' : mk.mid !== null ? 'The middle one is ' + M.usd(mk.mid) + '.' : 'Two prices so far.') + ' These are the prices you saw, not a rule.</p>';
    var you = !mine || !mk.n ? '' : '<p>Your ' + esc(mine.name) + ' is ' + M.usd(mine.amount) + ' on your menu. That’s ' +
      (mk.n === 1 ? (mk.at === 'inside' ? 'the same as' : mk.at) + ' the one you saw' : mk.at + ' what you saw') + '.</p>';
    page(backBar() + '<h1>Your market card</h1><p class="bp-m">Built from what you saw. Nobody else’s numbers.</p>' +
      '<div class="bp-card fl-card"><h3>Prices near you</h3>' + prices + you + '<p class="bp-k bp-gap">Your path sets your price here</p>' + pathRow([D.MARKET.price, 'm']) + '</div>' +
      (best ? '<div class="bp-card fl-card"><h3>Worth borrowing</h3><p>' + best[1] + '</p>' + pathRow(best[2]) + '</div>' : '') +
      (gaps.length ? '<div class="bp-card fl-card"><h3>The gap you could fill</h3>' + gaps.map(function (x) {
        return '<div class="bp-ln"><span>✓</span><p><b>' + x[0] + '</b><small>' + x[1] + ' Lesson ' + pad(x[2][0]) + ' · ' + D.moduleAt(x[2][0])[x[2][1] === 'c' ? 1 : 0] + '</small></p></div>';
      }).join('') + '</div>' : ''), btn('Make it a post', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 08: the one person she is for ----------
     Four taps become one card. The sentences are in program-data.js; voice() turns "they" into "she" when the
     person on the card is one. Nothing is written to her plan but the taps themselves. */
  function voice(text, she) {
    var as = she ? { They: 'She', they: 'she', their: 'her', theirs: 'hers', them: 'her', want: 'wants', wish: 'wishes' } : {};
    return text.replace(/\{(\w+)\}/g, function (_, k) { return as[k] || k; });
  }
  function clientOf() {
    var a = S().ans, who = a.who || D.WHO[0], whom = row(D.WHOM, who), she = !!whom && whom[2];
    return { one: whom ? whom[1] : lower(who), she: she, want: voice((row(D.WANT, a.want) || D.WANT[0])[1], she), stop: row(D.STOP, a.stop) || D.STOP[0], where: row(D.WHERE, a.where) || D.WHERE[0] };
  }
  function meetStep(back) {
    var c = clientOf();
    page(backBar() + '<h1>Meet your client.</h1><p class="bp-m">One person. You can change your mind any time.</p>' +
      '<div class="bp-card fl-card"><h3>' + cap(c.one) + '.</h3><div class="bp-ln"><span>✓</span><p>' + c.want + '</p></div>' +
      '<div class="bp-ln"><span>✓</span><p>What gets in the way: ' + lower(c.stop[1]) + '.</p></div><div class="bp-ln"><span>✓</span><p>' + c.where[1] + '</p></div></div>' +
      '<div class="bp-card fl-card"><h3>What you could say</h3><p>“' + c.stop[2] + '”</p></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses this card here</p>' + pathRow([9, 'm']) + pathRow([16, 'm']) + pathRow(c.where[2]) + '</div>', btn('Make it a post', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 09: her one line, then her founder story ----------
     Two taps, plus what she already told us: who she is for (Lesson 02 or 08), her why and her own detail
     (Lesson 02) and what she brings (Lesson 03). Nothing is asked twice and nothing new is typed. She is not
     open yet, so her line says what she is building, never what she already does. */
  function stageLine() { return A('pro') === 'Student' ? 'I’m still in school. I’m starting now anyway.' : licensed() ? 'I have my license. Now I’m building the rest.' : 'I’m not open yet. I’m building it one step at a time.'; }
  function messageOf() {
    var a = S().ans, diff = row(D.DIFF, a.diff) || D.DIFF[0], leave = (row(D.LEAVE, a.leave) || D.LEAVE[0])[1], who = a.who ? lower(a.who) : 'people';
    return { who: who, diff: diff, line: 'I’m building a place where ' + who + ' feel ' + leave + '.', bio: 'For ' + who + ' who want to feel ' + leave + '.' };
  }
  function lineStep(back) {
    var m = messageOf();
    page(backBar() + '<h1>Your one line</h1><p class="bp-m">Built from your answers. Say it when someone asks what you do.</p>' +
      '<div class="bp-card fl-card"><p class="bp-say">“' + m.line + '”</p><p>' + m.diff[1] + '</p></div>' +
      '<div class="bp-card fl-card"><h3>For your bio</h3><p>' + m.bio + '</p>' + pathRow([15, 'c']) + '</div>' +
      '<div class="bp-card fl-card"><h3>Don’t only say it. Show it.</h3><p>' + m.diff[2] + '</p>' + pathRow(m.diff[3]) + '</div>',
      btn('Now your story', 'data-bp="next"') + link('Copy my line', 'data-bp="copy-line"'), false, back);
  }

  /* ---------- Lesson 10: her look, her words and her pictures on one board ----------
     The looks are her plan's own ("How should your practice feel?", the decision the Branding screen and her
     Treatment Menu already use), so her pick is saved once, with the engine's own G.choose(). "Still exploring"
     writes nothing. The pictures are our own. Her board is drawn on her device and saved as a picture there. */
  function isPhoto(id) { return id === 'time' || id === 'board' || isMake(id); }
  function looks() {
    var b = null, dec = decisionOf(D.LOOKS.id);
    try { b = H().guide().brand; } catch (e) { b = null; }
    return { own: (b && b.colors) || [], list: ((b && b.palettes) || []).map(function (p) {
      var o = dec ? dec.options.find(function (x) { return x.id === p.id; }) : null;
      return { id: p.id, label: p.label, colors: p.colors, bestIf: (o && o.bestIf) || '', on: !!p.chosen };
    }) };
  }
  function boardOf() {
    var L = looks(), on = L.list.find(function (x) { return x.on; }) || null;
    return { look: on, colors: on ? on.colors : L.own.slice(0, 4), words: many('word'), pics: many('pic').map(function (t) { return row(D.PICS, t); }).filter(Boolean), name: H().guide().practiceName || '' };
  }
  function swatches(colors) { return '<div class="bp-sw">' + colors.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</div>'; }
  function feelStep(back, same) {
    var L = looks(), lean = L.list.find(function (x) { return x.on; });
    page(backBar() + '<h1>How should your business feel?</h1><p class="bp-m">' + (lean ? 'Your plan says: ' + esc(lower(lean.label)) + '. Keep it, or tap another.' : L.own.length ? 'Your plan has your own colors. Keep them, or tap a look.' : 'Tap the one you lean toward. You can change it any time.') + '</p>' +
      L.list.map(function (k) {
        return '<div class="bp-kind fl-card' + (k.on ? ' is-on' : '') + '" data-kind="' + esc(k.id) + '">' + swatches(k.colors) + '<span><b>' + esc(k.label) + '</b><small>' + esc(k.bestIf) + '</small></span>' +
          '<button type="button" class="bp-ghost" data-bp="feel" data-id="' + esc(k.id) + '" aria-pressed="' + k.on + '">' + (k.on ? '✓ In your plan' : 'I lean this way') + '</button></div>';
      }).join('') +
      (L.own.length && !lean ? '<div class="bp-kind fl-card is-on" data-kind="own">' + swatches(L.own) + '<span><b>Your own colors</b><small>From your Branding screen</small></span></div>' : ''),
      lean || L.own.length ? btn('Next', 'data-bp="next"') : link('I’m still exploring', 'data-bp="next"'), false, back, same);
  }
  function picsStep(back) {
    var mine = many('pic');
    page(backBar() + '<h1>Pick three pictures that feel right.</h1><p class="bp-m">Up to three. These are ours. Your own photos come in Lesson 17.</p><div class="bp-pics">' +
      D.PICS.map(function (x) { return '<button type="button" class="bp-pic" data-bp="pick-many" data-key="pic" data-val="' + esc(x[0]) + '" aria-pressed="' + (mine.indexOf(x[0]) >= 0) + '" style="background-image:url(' + x[1] + ')"><span>' + x[0] + '</span></button>'; }).join('') +
      '</div>', btn('Next', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  /* Her board on the screen. A look from her plan colors the board; her own colors are shown as they are. */
  function boardHtml(b) {
    var under = [b.name, b.look ? b.look.label : ''].filter(Boolean).join(' · ');
    return '<div class="bp-board" id="bp-board"' + (b.look ? ' style="background:' + esc(b.colors[0]) + ';color:' + esc(b.colors[b.colors.length - 1]) + '"' : '') + '>' +
      (b.pics.length ? '<div class="bp-board-pics is-' + b.pics.length + '">' + b.pics.map(function (p) { return '<i style="background-image:url(' + p[1] + ')"></i>'; }).join('') + '</div>' : '') +
      (b.colors.length ? swatches(b.colors) : '') +
      '<p class="bp-board-w">' + (b.words.length ? b.words.join(' · ') : 'My vision board') + '</p>' + (under ? '<small>' + esc(under) + '</small>' : '') + '</div>';
  }
  function boardStep(back) {
    var b = boardOf(), find = b.words.concat(['treatment room']).join(' ').toLowerCase();
    page(backBar() + '<h1>Your vision board</h1><p class="bp-m">Your look, your words and your pictures in one place.</p>' + boardHtml(b) +
      (b.colors.length ? '' : '<p class="bp-m bp-gap">No colors yet. Go back and tap a look when one feels right.</p>') +
      '<a class="bp-row fl-card" href="' + D.LOOKS.pins + encodeURIComponent(find) + '" target="_blank" rel="noopener"><span><b>Want more ideas?</b><small>Search Pinterest for “' + find + '”</small></span><span aria-hidden="true">›</span></a>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses this board here</p>' + pathRow([14, 'm']) + pathRow([37, 'c']) + '</div>', boardFoot(), false, back);
  }
  function boardFoot() { return madeFile ? btn('Make it a post', 'data-bp="next"') + link('Save it again', 'data-bp="board-save"') : btn('Save it as a picture', 'data-bp="board-save"') + link('Skip this', 'data-bp="next"'); }
  /* Her board as one picture, 1080 by 1350 (a portrait post). Drawn here, on her device: nothing is uploaded. */
  function boardPicture(done) {
    var b = boardOf(), W = 1080, T = 1350, c = d.createElement('canvas'), x = c.getContext('2d'), left = b.pics.length, imgs = [];
    var head = q('h1'), serif = head ? w.getComputedStyle(head).fontFamily : 'serif', sans = w.getComputedStyle(d.body).fontFamily;
    var css = w.getComputedStyle(d.documentElement), paper = css.getPropertyValue('--surface-card').trim() || 'white', plum = css.getPropertyValue('--plum-primary').trim() || 'black';
    c.width = W; c.height = T;
    var box = function (r, fill) { x.beginPath(); if (x.roundRect) x.roundRect(r[0], r[1], r[2], r[3], 28); else x.rect(r[0], r[1], r[2], r[3]); if (fill) { x.fillStyle = fill; x.fill(); } };
    var draw = function () {
      var ink = b.look ? b.colors[b.colors.length - 1] : plum, y = 60, n = b.colors.length, sw = n ? (960 - (n - 1) * 20) / n : 0;
      x.fillStyle = b.look ? b.colors[0] : paper; x.fillRect(0, 0, W, T);
      var boxes = imgs.length === 1 ? [[60, 60, 960, 820]] : imgs.length === 2 ? [[60, 60, 470, 820], [550, 60, 470, 820]] : [[60, 60, 590, 820], [670, 60, 350, 400], [670, 480, 350, 400]];
      imgs.forEach(function (im, k) {
        var r = boxes[k], s = Math.max(r[2] / im.naturalWidth, r[3] / im.naturalHeight), cw = r[2] / s, ch = r[3] / s;
        x.save(); box(r); x.clip(); x.drawImage(im, (im.naturalWidth - cw) / 2, (im.naturalHeight - ch) / 2, cw, ch, r[0], r[1], r[2], r[3]); x.restore();
      });
      if (imgs.length) y = 920;
      b.colors.forEach(function (col, k) { var r = [60 + k * (sw + 20), y, sw, 130]; box(r, col); x.strokeStyle = 'rgba(0, 0, 0, .1)'; x.lineWidth = 2; x.stroke(); });
      if (n) y += 170;
      var text = b.words.length ? b.words.join(' · ') : 'My vision board', size = 84, under = [b.name, b.look ? b.look.label : ''].filter(Boolean).join(' · ');
      x.fillStyle = ink; x.textBaseline = 'top';
      do { x.font = '600 ' + size + 'px ' + serif; size -= 4; } while (x.measureText(text).width > 960 && size > 36);
      x.fillText(text, 60, y); y += size + 40;
      if (under) { x.globalAlpha = .75; x.font = '600 32px ' + sans; x.fillText(under, 60, y); x.globalAlpha = 1; }
      if (c.toBlob) c.toBlob(done, 'image/png'); else done(null);
    };
    if (!left) return draw();
    b.pics.forEach(function (p, k) {
      var im = new w.Image();
      im.onload = im.onerror = function () { if (--left) return; imgs = imgs.filter(function (i) { return i.naturalWidth > 0; }); draw(); };
      imgs[k] = im; im.src = p[1];
    });
  }

  /* ---------- Lesson 11: her name ----------
     She types up to three names (her program's `words`: they stay on her device). She sees each one on her menu,
     on a profile and on a sign. The one she taps as her working name goes in her plan's own practice name, with
     the engine's own G.setBlank(): My Menu, her Field Kit and her posts already read it, so she types it once.
     The app cannot check a name. The checks are the ones on her road's own step, read from the guide. */
  var NAME_KEYS = ['nm1', 'nm2', 'nm3'];
  function tidy(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); }   // as the engine keeps a practice name
  function planName() { try { return tidy(H().guide().practiceName); } catch (e) { return ''; } }
  function myNames() { var a = S().ans; return NAME_KEYS.map(function (k) { return tidy(a[k]); }).filter(function (x, i, all) { return x && all.indexOf(x) === i; }); }
  function stepOf(id) { return (H().knowledge.steps || []).find(function (x) { return x.id === id; }) || null; }
  function asks(id) { var st = stepOf(id); return (st && st.assist && st.assist.asks) || []; }
  function ticks(list) { return list.map(function (x) { return '<div class="bp-ln"><span>✓</span><p>' + esc(x) + '</p></div>'; }).join(''); }
  /* A check that is hers to make: an open circle, never a tick, so nothing on the screen looks confirmed. */
  function todo(list) { return list.map(function (x) { return '<div class="bp-ln is-todo"><span aria-hidden="true"></span><p>' + esc(x) + '</p></div>'; }).join(''); }
  /* Starts for a name, made only from her own first name and the words she picked in Lesson 10. */
  function starts() {
    var kind = row(D.KIND, S().ans.nstyle) || D.KIND[0], me = tidy(H().firstName()), words = many('word'), what = skinFirst() ? 'Skin' : 'Aesthetics';
    return kind[2].map(function (t, k) {
      var word = words.length ? words[k % words.length] : '';
      if ((t.indexOf('{me}') >= 0 && !me) || (t.indexOf('{word}') >= 0 && !word)) return '';
      return t.replace('{me}', me).replace('{word}', word).replace('{do}', what);
    }).filter(Boolean);
  }
  function namesStep(back) {
    var a = S().ans, plan = planName(), kind = row(D.KIND, a.nstyle) || D.KIND[0], ideas = starts();
    if (plan && !myNames().length) a.nm1 = plan;   // her plan already has a name: she starts from it, and is not asked again
    page(backBar() + '<h1>Type the names you’re thinking about.</h1><p class="bp-m">' + (plan ? 'Your plan says: ' + esc(plan) + '. Keep it, or try others.' : 'Up to three. A bad idea is fine. It gets you to the good one.') + '</p>' +
      NAME_KEYS.map(function (k, n) { return '<label class="bp-label">' + ['Name one', 'Name two', 'Name three'][n] + '<input class="bp-input" data-bp-n="' + k + '" maxlength="60" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="' + ['A name you like', 'Another one', 'One more'][n] + '" value="' + esc(a[k] || '') + '"></label>'; }).join('') +
      '<div class="bp-card fl-card"><h3>' + kind[0] + '</h3><p>' + kind[1] + '</p>' +
      (ideas.length ? '<p class="bp-k bp-gap">Starts, made from your own words</p><div class="bp-chips is-wrap">' + ideas.map(function (x) { return '<button type="button" data-bp="name-start" data-val="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div><p class="bp-m">Tap one to try it. Nobody has checked these.</p>' : '') + '</div>' +
      '<p class="bp-m">Only you see these. They stay on your phone.</p>',
      btn('See them on your things', 'data-bp="next" id="bp-named"', !myNames().length) + link('I don’t have a name yet', 'data-bp="next"'), false, back);
  }
  function tryStep(back, same) {
    var names = myNames(), plan = planName(), b = boardOf();
    var tests = '<div class="bp-card fl-card"><h3>Three quick tests</h3>' + D.TESTS.map(function (x, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p>' + x + '</p></div>'; }).join('') + '</div>';
    var checks = '<div class="bp-card fl-card"><h3>Before you print it</h3><p class="bp-m">This app can’t check a name. These are yours to check.</p>' + todo(asks(D.NAME.step)) +
      '<p class="bp-m">Check the name with your filing office. Ask about trade names and possible conflicts.</p><p class="bp-k bp-gap">Your path comes back to it here</p>' + D.NAME.later.map(pathRow).join('') + '</div>';
    if (!names.length) return page(backBar() + '<h1>No name yet. That’s fine.</h1><p class="bp-m">Names show up in the car and in the shower. When one does, open this lesson again.</p>' + tests + checks, btn('Next', 'data-bp="next"'), false, back, same);
    if (nameAt < 0 || nameAt >= names.length) nameAt = Math.max(0, names.indexOf(plan));
    var name = names[nameAt], on = name === plan, bio = S().ans.leave ? messageOf().bio : 'Your one line goes here.';
    var paint = b.look ? ' style="background:' + esc(b.colors[0]) + ';color:' + esc(b.colors[b.colors.length - 1]) + '"' : '';
    var initials = name.split(' ').filter(function (x) { var c = x.charAt(0); return c.toLowerCase() !== c.toUpperCase() || /\d/.test(c); }).slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join('');
    page(backBar() + '<h1>See it on your things.</h1><p class="bp-m">' + (names.length > 1 ? 'Tap a name to try it on.' : 'Here’s how it looks.') + '</p>' +
      (names.length > 1 ? '<div class="bp-chips is-wrap" role="group" aria-label="Your names">' + names.map(function (x, k) { return '<button type="button" data-bp="name-at" data-id="' + k + '" aria-pressed="' + (k === nameAt) + '">' + esc(x) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="bp-try is-menu" id="bp-try"' + paint + '><small>Treatment menu</small><b>' + esc(name) + '</b></div>' +
      '<div class="bp-try is-profile"><i>' + esc(initials) + '</i><span><b>' + esc(name) + '</b><small>' + bio + '</small></span></div>' +
      '<div class="bp-try is-sign"><b>' + esc(name) + '</b>' + (b.words.length ? '<small>' + b.words.join(' · ') + '</small>' : '') + '</div>' +
      '<p class="bp-m bp-center" id="bp-named-on">' + (on ? '✓ It’s your working name. It’s in your plan now.' : 'A working name only goes in your plan. You can change it any time.') + '</p>' + tests + checks,
      on ? btn('Make it a post', 'data-bp="next"') : btn('Use it as my working name', 'data-bp="name-use"') + link('I’m still deciding', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 12: her name online ----------
     Ideas for a web address and a handle, made from her own name by spelling it in small letters. The app looks
     nothing up and never says one is free: the lookup link and the checks are her road's own (the guide's). An
     address idea opens the app's own web address sheet (My Workspace) with it typed in, so her address is
     asked once and saved there, by that sheet. This module writes nothing to her plan. */
  function spell(name) { var s = String(name || '').toLowerCase(); if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return s.replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, '').split(/\s+/).filter(Boolean); }
  function onlineOf(name) {
    var words = spell(name), one = words.join(''), what = skinFirst() ? 'skin' : 'studio', uniq = function (x, i, all) { return x && all.indexOf(x) === i; };
    if (!one) return { web: [], at: [] };
    return { web: [one, one.indexOf(what) < 0 ? one + what : '', one.indexOf('the') ? 'the' + one : ''].filter(uniq).filter(function (x) { return x.length < 60; }).map(function (x) { return x + D.WEB.end; }),
      at: [one, words.length > 1 ? words.join('.') : one + '.' + what, words.length > 1 ? words.join('_') : ''].filter(uniq).filter(function (x) { return x.length <= 30; }).map(function (x) { return '@' + x; }) };
  }
  function webName() { return planName() || myNames()[0] || ''; }
  function task(id) { try { return (H().guide().sheet.tasks || {})[id] || null; } catch (e) { return null; } }
  function isDone(id) { var t = task(id); return !!t && t.state === 'done'; }
  function webCan() { var ui = w.MMConnected, h = H(); try { return !!ui && !!ui.openTaskSheet && !!ui.domainAvailable && ui.domainAvailable(D.WEB.pick, h.guide()) && h.canWrite(); } catch (e) { return false; } }
  function idea(x, act, say) { return '<button type="button" class="bp-idea" data-bp="' + act + '" data-val="' + esc(x) + '"><b>' + esc(x) + '</b><span>' + say + '</span></button>'; }
  function onlineHtml(name) {
    var o = onlineOf(name), pick = stepOf(D.WEB.pick), buy = stepOf(D.WEB.buy), picked = isDone(D.WEB.pick), bought = isDone(D.WEB.buy), open = webCan() && !picked;
    if (!o.web.length) return '<p class="bp-empty">Type a name, and your ideas show up here.</p>';
    return (picked && webCan() ? '<button type="button" class="bp-row fl-card" data-bp="web-open"><span><b>✓ ' + (bought ? 'Your web address is yours' : 'You picked your web address') + '</b><small>' + (bought || !buy ? 'It’s in your plan. Tap to see it.' : 'Next in your plan: ' + esc(lower(buy.title)) + '.') + '</small></span><span aria-hidden="true">›</span></button>' : '') +
      '<div class="bp-card fl-card"><h3>Web address ideas</h3>' + o.web.map(function (x) { return open ? idea(x, 'web-try', 'Try it ›') : idea(x, 'copy-idea', 'Copy'); }).join('') +
      (open ? '<p class="bp-m">Tap one. The step in your plan opens with it typed in.</p>' : '') + '<p class="bp-k bp-gap">What to look for</p>' + todo(asks(D.WEB.pick)) + '</div>' +
      '<div class="bp-card fl-card"><h3>Handle ideas</h3>' + o.at.map(function (x) { return idea(x, 'copy-idea', 'Copy'); }).join('') + '<p class="bp-m">A handle is your name on social media. The same one on every app makes you easy to find.</p></div>' +
      '<div class="bp-card fl-card"><h3>You look them up</h3><p>This app doesn’t look anything up. A lookup can’t promise a name is free. The company you buy it from tells you for sure.</p>' +
      (pick && pick.link ? '<a class="bp-src" href="' + esc(pick.link) + '" target="_blank" rel="noopener">' + esc(pick.linkLabel || 'Look up a web address') + '</a>' : '') +
      '<p class="bp-m">For a handle, search it in the app. You know for sure when you make the account.</p></div>';
  }
  function ideasStep(back, same) {
    var plan = planName(), name = webName();
    page(backBar() + '<h1>Your name, online.</h1><p class="bp-m">' + (plan ? 'Made from “' + esc(plan) + '”, the name in your plan.' : 'Made from your name. Type one to try.') + ' Nobody has looked these up.</p>' +
      (plan ? '' : '<label class="bp-label">A name to try<input class="bp-input" data-bp-n="nm1" maxlength="60" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Your business name" value="' + esc(name) + '"></label>') +
      '<div id="bp-online">' + onlineHtml(name) + '</div>', btn('Next', 'data-bp="next"'), false, back, same);
  }
  function ownStep(back) {
    var buy = stepOf(D.WEB.buy), rule = asks(D.WEB.buy)[0];
    page(backBar() + '<h1>Make every account yours.</h1><p class="bp-m">Your web address, your email, your profiles. Online, they are your business.</p>' +
      (rule ? '<div class="bp-card fl-card"><h3>The rule</h3><p class="bp-say">' + esc(rule) + '.</p>' + (buy && buy.why ? '<p>' + esc(buy.why) + '</p>' : '') + '</div>' : '') +
      '<div class="bp-card fl-card"><h3>When someone helps you</h3>' + ticks(D.HELP) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path sets up each account here</p>' + D.WEB.later.map(pathRow).join('') + '</div>', btn('Now your first voiceover', 'data-bp="next"'), false, back);
  }
  /* One of her plan's own sheets, opened over the module. When it closes, the step is drawn again from her plan. */
  function openPlanSheet(id) {
    var sheet = w.MMConnected.openTaskSheet(id);
    w.clearInterval(sheetTimer);
    sheetTimer = w.setInterval(function () {
      if (sheet && sheet.isConnected) return;
      w.clearInterval(sheetTimer);
      var again = alive() ? { ideas: ideasStep, addr: addrStep, lock: lockStep, regsay: regsayStep, bankask: bankaskStep, insask: insaskStep, tourroad: tourroadStep, landsign: landsignStep, drawroad: drawroadStep, fileroad: fileroadStep, bookask: bookaskStep, bookroad: bookroadStep, payfirst: payfirstStep, payroad: payroadStep, sitesay: sitesayStep, siteroad: siteroadStep, replyroad: replyroadStep, visitroad: visitroadStep, soonroad: soonroadStep, bindernext: bindernextStep, gradnext: gradnextStep }[flow()[idx]] : null;
      if (again) again(false, true);
    }, 300);
  }

  /* ---------- Lesson 13: her business email, and the steps that lock it up ----------
     Where her email lives is her plan's own decision ("Where will your business email live?"). Its options, their
     points, their advertised prices and the day each was checked are read from her plan, and her tap is saved with
     the engine's own G.choose(): the same write the app's decision sheet makes, so her road gets its steps and
     Money counts the monthly price, once. The email she uses today is the plan's own question, asked the way the
     decision sheet asks it (G.setBlank). Address ideas are made from the web address in her plan. The app never
     asks for a password and keeps none. */
  function mailDec() { return decisionOf(D.MAIL.id); }
  function mailDef() { return (H().knowledge.decisions || []).find(function (x) { return x.id === D.MAIL.id; }) || null; }
  /* The plan's own question about the email she uses today, while her plan still has it open. */
  function mailAsk() {
    var dec = mailDec(), list = [];
    try { list = H().guide().blanks || []; } catch (e) { list = []; }
    return dec && dec.status === 'open' && !skipAsk ? list.find(function (b) { return b.id === D.MAIL.blank && (dec.blanks || []).indexOf(b.id) >= 0 && (b.options || []).length; }) || null : null;
  }
  /* What Money counts a month for her email, once she has picked. Read from her plan, never typed here. */
  function mailCost() { var n = null; try { n = (H().guide().shop.needs || []).find(function (x) { return x.id === D.MAIL.need; }); } catch (e) { n = null; } return n && n.cost && n.cost.monthly > 0 ? n.cost.monthly : 0; }
  /* The steps her choice put on her road, in the guide's own order, without the two web address steps. */
  function mailSteps() {
    var dec = mailDec(), def = mailDef(), c = dec && dec.chosen, opt = c && def ? (def.options || []).find(function (o) { return o.id === c.option; }) : null;
    var list = !c || !def ? [] : opt ? opt.steps || [] : def.otherSteps || [];
    return list.filter(function (id) { return id !== D.WEB.pick && id !== D.WEB.buy && !!task(id); });
  }
  function planCan(id) { var ui = w.MMConnected, t = task(id); try { return !!ui && !!ui.openTaskSheet && !!ui.supportsTaskSheet && !!t && ui.supportsTaskSheet(t) && H().canWrite(); } catch (e) { return false; } }
  function mailStep(back, same) {
    var h = H(), dec = mailDec(), def = mailDef(), ask = mailAsk(), c = dec && dec.chosen, cost = mailCost(), other = stepOf(D.MAIL.own);
    if (!dec) return page(backBar() + '<h1>Your plan already has your business email.</h1><p class="bp-m">Nothing to pick here. Next, your address.</p>', btn('Next', 'data-bp="next"'), false, back, same);
    if (ask) return page(backBar() + '<p class="bp-k">First, one quick thing</p><h1>' + esc(ask.ask) + '</h1><p class="bp-m">It helps us lean toward the right one for you.</p>' +
      ask.options.map(function (o) { return '<button type="button" class="bp-opt" data-bp="mail-today" data-val="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join(''), link('Skip this', 'data-bp="mail-skip"'), true, back, same);
    page(backBar() + '<h1>' + esc(dec.title) + '</h1><p class="bp-m">' + (c ? 'Your plan says: ' + esc(c.label) + '. Keep it, or tap another.' : dec.status === 'settled' ? 'Your plan says you already have a business email. Tap the one it is, or keep going.' : esc((def && def.why) || 'Tap the one you’ll use. You can change it any time.')) + '</p>' +
      dec.options.map(function (o) {
        var on = !!c && c.option === o.id;
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '" data-kind="' + esc(o.id) + '"><span><b>' + esc(o.label) + '</b><small>' + esc(o.bestIf || '') + '</small></span>' +
          (o.pick && dec.pickWhy ? '<p class="bp-k">' + esc(dec.pickWhy) + '</p>' : '') + ticks(o.points || []) +
          (o.price ? '<p class="bp-price"><b>' + esc(o.price) + '</b><small>Advertised price, checked ' + esc(h.fmt(o.priceCheckedOn, 'long')) + '. ' + (o.priceStale ? 'It needs checking again. ' : '') + 'Confirm before you pay.</small></p>' : '<p class="bp-m">Check today’s price on their site.</p>') +
          (o.link ? '<a class="bp-src" href="' + esc(o.link) + '" target="_blank" rel="noopener">' + esc(o.linkLabel || 'See it') + '</a>' : '') +
          '<button type="button" class="bp-ghost" data-bp="mail-pick" data-id="' + esc(o.id) + '" aria-pressed="' + on + '">' + (on ? '✓ In your plan' : 'I’ll use this one') + '</button></div>';
      }).join('') +
      (def && def.otherLabel ? '<div class="bp-kind fl-card' + (c && c.option === 'other' ? ' is-on' : '') + '" data-kind="other"><span><b>' + esc(def.otherLabel) + '</b><small>' + esc((other && other.how) || '') + '</small></span>' +
        '<button type="button" class="bp-ghost" data-bp="mail-pick" data-id="other" aria-pressed="' + (!!c && c.option === 'other') + '">' + (c && c.option === 'other' ? '✓ In your plan' : 'I’ll use this one') + '</button></div>' : '') +
      (c ? '<p class="bp-m bp-gap" id="bp-mail-said">✓ It’s in your plan. Its steps are on your road.' + (cost ? ' Money counts ' + esc(h.money(cost)) + ' a month for it, at the advertised price.' : '') + '</p>' : ''),
      c || dec.status === 'settled' ? btn('Next', 'data-bp="next"') : link('I’m still deciding', 'data-bp="next"'), false, back, same);
  }
  /* The web address she picked in her plan (the plan's own step holds it). '' until she has picked one. */
  function myWeb() {
    try {
      var h = H(), qs = h.G.milestoneAnswers(h.guide(), D.WEB.pick).questions || [], a = qs.find(function (x) { return x.id === D.WEB.ask; });
      var v = isDone(D.WEB.pick) && a && a.answer ? String(a.answer).trim().toLowerCase() : '';
      return /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(v) ? v : '';
    } catch (e) { return ''; }
  }
  function addresses() {
    var web = myWeb(), nm = webName(), idea = !web && nm ? onlineOf(nm).web[0] || '' : '', at = web || idea, me = spell(H().firstName()).join('');
    var leads = [D.MAIL.lead[0]].concat(me ? [me] : [], D.MAIL.lead.slice(1));
    return { web: web, idea: idea, list: at ? leads.map(function (x) { return x + '@' + at; }) : [] };
  }
  /* Her signature: only what her plan knows. Her phone and her booking link are hers to add. */
  function signature() { var a = addresses(); return [H().firstName(), planName(), a.web ? a.list[0] : ''].filter(Boolean); }
  function addrStep(back, same) {
    var a = addresses(), sign = signature(), steps = mailSteps(), first = steps.length ? asks(steps[0]) : [];
    page(backBar() + '<h1>Your address, at your own name.</h1><p class="bp-m">' + (a.web ? 'Made from ' + esc(a.web) + ', the web address in your plan.' : a.idea ? 'Made from ' + esc(a.idea) + ', an idea from Lesson 12. Your plan has no web address yet.' : 'Your plan has no web address yet. Pick one, and your addresses show up here.') + '</p>' +
      (a.list.length ? '<div class="bp-card fl-card"><h3>Address ideas</h3>' + a.list.map(function (x) { return idea(x, 'copy-idea', 'Copy'); }).join('') +
        '<p class="bp-m">One inbox is plenty to start. Pick the one you’d say out loud.</p><p class="bp-m">Nobody has set these up. You make the address when you open your account.</p></div>' : '') +
      (!a.web && webCan() ? '<button type="button" class="bp-row fl-card" data-bp="web-open"><span><b>' + esc((stepOf(D.WEB.pick) || {}).title || 'Pick your web address') + '</b><small>The step in your plan</small></span><span aria-hidden="true">›</span></button>' : '') +
      (sign.length > 1 ? '<div class="bp-card fl-card"><h3>Your signature</h3><p class="bp-sign" id="bp-sign">' + sign.map(esc).join('<br>') + '</p><button type="button" class="bp-ghost" data-bp="copy-sign">Copy my signature</button>' +
        '<p class="bp-m">Add your phone and your booking link when you have them.</p></div>' : '') +
      (first.length ? '<div class="bp-card fl-card"><h3>When you open the account</h3><p class="bp-m">These are yours to check.</p>' + todo(first) + '</div>' : ''),
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function lockStep(back, same) {
    var safe = row(D.SAFE, S().ans.safe), mine = mailSteps(), dec = mailDec(), webAt = isDone(D.WEB.pick) ? D.WEB.buy : D.WEB.pick, steps = (task(webAt) ? [webAt] : []).concat(mine);
    page(backBar() + '<h1>Lock the door behind you.</h1><p class="bp-m">Three habits keep every account yours.</p>' +
      '<div class="bp-card fl-card"><h3>Three habits</h3>' + D.LOCK.map(function (x, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p>' + x + '</p></div>'; }).join('') + '</div>' +
      (safe ? '<div class="bp-card fl-card"><p class="bp-k">Where your passwords live</p><h3>' + safe[0] + '</h3><p>' + safe[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><h3>On your road</h3>' + (steps.length ? '<p class="bp-m">Your plan holds these steps. Tap one to open it.</p>' + steps.map(function (id) {
        var st = stepOf(id), done = isDone(id), can = planCan(id), inner = '<b>' + esc(st ? st.title : '') + '</b><span>' + (done ? '✓ Done' : can ? 'Open ›' : 'On your road') + '</span>';
        return can ? '<button type="button" class="bp-idea" data-bp="plan-step" data-id="' + esc(id) + '">' + inner + '</button>' : '<div class="bp-idea">' + inner + '</div>';
      }).join('') : '') + (dec && dec.status === 'open' ? '<p class="bp-m">Pick where your email lives, and its steps land here too.</p>' : '') + '</div>' +
      '<p class="bp-m bp-center">This app never asks for a password. It keeps none.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path comes back to it here</p>' + D.MAIL.later.map(pathRow).join('') + '</div>', btn('Now your milestone', 'data-bp="next"'), false, back, same);
  }
  /* The milestone her post explains: the newest one that is true in her plan. */
  function milestone() { var dec = mailDec(); return dec && dec.chosen ? 'mail' : isDone(D.WEB.pick) ? 'web' : planName() ? 'name' : boardOf().look ? 'look' : 'start'; }

  /* ---------- Lesson 14: her brand kit, and her first design ----------
     Her colors are the ones in her plan (the look she tapped in Lesson 10 or on the Branding screen, or her own
     colors): the module keeps none. How her name is written is one tap. Her first design is drawn on her device
     from her name, her line and her words, and saved as a picture there: nothing is uploaded, no copy is kept. */
  function isMake(id) { return D.MAKES.indexOf(id) >= 0; }
  function typeOf() { return row(D.TYPE, S().ans.letters) || D.TYPE[0]; }
  function initials(name, fallback) {
    var parts = String(name || '').split(/\s+/).filter(function (x) { return /^[A-Za-z0-9\u00C0-\u024F]/.test(x); });
    return (parts.slice(0, 2).map(function (x) { return x.charAt(0).toUpperCase(); }).join('') || String(fallback || '').charAt(0).toUpperCase());
  }
  function kitOf() {
    var b = boardOf(), four = !!b.look && b.colors.length === 4, name = planName(), line = S().ans.leave ? messageOf().line : '', words = b.words;
    return { look: b.look, colors: b.colors, four: four, bg: four ? b.colors[0] : '', accent: four ? b.colors[2] : '', ink: four ? b.colors[3] : '', name: name, words: words, line: line, type: typeOf(),
      hero: name || words.join(' · ') || 'Something new', under: name && words.length ? words.join(' · ') : '', mark: initials(name, H().firstName()) };
  }
  function lookCards(L) {
    return L.list.map(function (k) {
      return '<div class="bp-kind fl-card' + (k.on ? ' is-on' : '') + '" data-kind="' + esc(k.id) + '">' + swatches(k.colors) + '<span><b>' + esc(k.label) + '</b><small>' + esc(k.bestIf) + '</small></span>' +
        '<button type="button" class="bp-ghost" data-bp="feel" data-id="' + esc(k.id) + '" aria-pressed="' + k.on + '">' + (k.on ? '✓ In your plan' : 'I lean this way') + '</button></div>';
    }).join('');
  }
  function kitStep(back, same) {
    var k = kitOf(), L = looks(), has = k.colors.length > 0;
    page(backBar() + '<h1>Your brand kit</h1><p class="bp-m">' + (k.look ? 'From your plan: ' + esc(lower(k.look.label)) + '. Tap a color to copy its code.' : has ? 'Your own colors, from your plan. Tap one to copy its code.' : 'Your plan has no look yet. Tap the one you lean toward.') + '</p>' +
      (has ? '<div class="bp-codes">' + k.colors.map(function (c, n) { return '<button type="button" class="bp-code" data-bp="copy-code" data-val="' + esc(c) + '"><i style="background:' + esc(c) + '"></i><b>' + esc(c) + '</b><small>' + (k.four ? D.KIT.roles[n] : 'Color ' + (n + 1)) + '</small></button>'; }).join('') + '</div>' +
        (k.four ? '<div class="bp-card fl-card"><h3>How to use them</h3><p>Mostly your background color. A little of your accent. Your words in the darkest one.</p></div>' : '') : '') +
      (!has || kitLooks ? lookCards(L) : L.list.length ? '<button type="button" class="bp-link bp-gap" data-bp="kit-looks">Try another look</button>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses this kit here</p>' + D.KIT.later.map(pathRow).join('') + '</div>',
      has ? btn('Next', 'data-bp="next"') : link('I’m still exploring', 'data-bp="next"'), false, back, same);
  }
  function typeStep(back) {
    var name = planName() || 'Your Name';
    page(backBar() + '<h1>How should your name be written?</h1><p class="bp-m">Pick one. One or two fonts are plenty.</p>' + D.TYPE.map(function (t) {
      return '<button type="button" class="bp-opt bp-type is-' + t[1] + '" data-bp="pick-answer" data-key="letters" data-val="' + esc(t[0]) + '" aria-pressed="' + (S().ans.letters === t[0]) + '"><b>' + esc(name) + '</b><span>' + t[0] + '</span><small>' + t[2] + '</small></button>';
    }).join(''), '', true, back);
  }
  /* Her design on the screen. A look from her plan colors it; with her own colors, or none, it stays on our paper. */
  function designHtml(k, which) {
    var paint = k.four ? ' style="background:' + esc(which ? k.ink : k.bg) + ';color:' + esc(which ? k.bg : k.ink) + '"' : '';
    if (which) return '<div class="bp-design is-mark is-' + k.type[1] + '" id="bp-design"' + paint + '><b>' + esc(k.mark) + '</b></div>';
    return '<div class="bp-design is-post is-' + k.type[1] + '" id="bp-design"' + paint + '><i' + (k.four ? ' style="background:' + esc(k.accent) + '"' : '') + '></i><b>' + esc(k.hero) + '</b>' +
      (k.line ? '<p>' + esc(k.line) + '</p>' : '') + (k.under ? '<small' + (k.four ? ' style="color:' + esc(k.accent) + '"' : '') + '>' + esc(k.under) + '</small>' : '') +
      (!k.four && k.colors.length ? swatches(k.colors) : '') + '</div>';
  }
  function designFoot() { return madeFile ? btn('Make it a post', 'data-bp="next"') + link('Save it again', 'data-bp="design-save"') : btn('Save it as a picture', 'data-bp="design-save"') + link('Skip this', 'data-bp="next"'); }
  function designStep(back, same) {
    var k = kitOf(), caps = k.type[1] === 'caps';
    page(backBar() + '<h1>Your first design</h1><p class="bp-m">' + (k.name ? (k.colors.length ? 'Your name, your colors and your lettering.' : 'Your name and your lettering. Your plan has no colors yet.') : k.words.length ? 'Your plan has no name yet, so it uses your words. Lesson 11 gives it a name.' : 'Your plan has no name yet. Lesson 11 gives it one.') + '</p>' +
      '<div class="bp-chips">' + ['A post', 'A profile picture'].map(function (x, n) { return '<button type="button" data-bp="design-at" data-id="' + n + '" aria-pressed="' + (designAt === n) + '">' + x + '</button>'; }).join('') + '</div>' +
      designHtml(k, designAt) +
      '<div class="bp-card fl-card"><h3>Your kit, for Canva</h3><div class="bp-ln"><span>A</span><p><b>' + (caps ? D.FONTS.sans : D.FONTS.serif) + '</b><small>Your name. ' + k.type[0] + '.</small></p></div>' +
      '<div class="bp-ln"><span>a</span><p><b>' + D.FONTS.sans + '</b><small>Everything else.</small></p></div>' +
      (k.colors.length ? '<div class="bp-ln"><span>#</span><p><b>' + k.colors.map(esc).join(' · ') + '</b><small>Your colors.</small></p></div>' : '') +
      '<p class="bp-m">Both fonts are free Google Fonts. Search the name in Canva or any design tool. Not there? Pick the closest one.</p></div>',
      designFoot(), false, back, same);
  }
  /* Her design as one picture: a portrait post (1080 by 1350) or a square profile picture (1080 by 1080).
     Drawn here, on her device: nothing is uploaded. */
  function designPicture(done) {
    var k = kitOf(), mark = designAt === 1, W = 1080, T = mark ? 1080 : 1350, c = d.createElement('canvas'), x = c.getContext('2d');
    var head = q('h1'), serif = head ? w.getComputedStyle(head).fontFamily : 'serif';
    var css = w.getComputedStyle(q('#bp-design') || d.documentElement), root = w.getComputedStyle(d.documentElement), sans = css.fontFamily || 'sans-serif';
    var paper = root.getPropertyValue('--surface-card').trim() || 'white', plum = root.getPropertyValue('--plum-primary').trim() || 'black';
    var bg = k.four ? k.bg : paper, ink = k.four ? k.ink : plum, accent = k.four ? k.accent : css.getPropertyValue('--bp-rose').trim() || plum, kind = k.type[1];
    /* The italic asks for the real italic first (the app already loads it). Without it, the phone slants the upright one. */
    var face = function (size) { return kind === 'caps' ? '700 ' + size + 'px ' + sans : kind === 'italic' ? 'italic 500 ' + size + 'px "' + D.FONTS.serif + '", ' + serif : '600 ' + size + 'px ' + serif; };
    /* Capitals are spaced by hand: canvas letter spacing is not on every phone. */
    var wide = function (text, gap) { return text.split('').reduce(function (sum, ch) { return sum + x.measureText(ch).width + gap; }, -gap); };
    var spaced = function (text, cx, y, gap) { var at = cx - wide(text, gap) / 2; x.textAlign = 'left'; text.split('').forEach(function (ch) { x.fillText(ch, at, y); at += x.measureText(ch).width + gap; }); x.textAlign = 'center'; };
    var wrap = function (text, max, gap) { var out = [], line = '', fits = function (t) { return (gap ? wide(t, gap) : x.measureText(t).width) <= max; }; text.split(/\s+/).forEach(function (word) { var next = line ? line + ' ' + word : word; if (line && !fits(next)) { out.push(line); line = word; } else line = next; }); if (line) out.push(line); return out; };
    var draw = function () {
      c.width = W; c.height = T; x.fillStyle = mark ? ink : bg; x.fillRect(0, 0, W, T); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (mark) {
        var m = k.mark, ms = 430;
        x.fillStyle = bg;
        do { x.font = face(ms); ms -= 10; } while ((kind === 'caps' ? wide(m, 24) : x.measureText(m).width) > 620 && ms > 120);
        if (kind === 'caps') spaced(m, W / 2, T / 2 + 10, 24); else x.fillText(m, W / 2, T / 2 + 10);
        return c.toBlob ? c.toBlob(done, 'image/png') : done(null);
      }
      /* Her name on one line when it fits there at a good size. A longer name goes on as many lines as it needs:
         it is never cut short. */
      var hero = kind === 'caps' ? k.hero.toUpperCase() : k.hero, gap = kind === 'caps' ? 14 : 0, size = kind === 'caps' ? 84 : 132, least = kind === 'caps' ? 68 : 100;
      var fit = function (t) { return (gap ? wide(t, gap) : x.measureText(t).width) <= 900; }, names = [hero];
      x.font = face(size); while (!fit(hero) && size > least) { size -= 4; x.font = face(size); }
      if (!fit(hero)) {
        size = kind === 'caps' ? 60 : 96; x.font = face(size); names = wrap(hero, 900, gap);
        while (names.some(function (ln) { return !fit(ln); }) && size > 36) { size -= 4; x.font = face(size); names = wrap(hero, 900, gap); }
      }
      var step = Math.round(size * 1.14);
      x.font = '500 44px ' + sans; var said = k.line ? wrap(k.line, 800) : [];
      var block = 8 + 76 + names.length * step + (said.length ? 44 + said.length * 64 : 0), y = Math.round((T - (k.under ? 110 : 0) - block) / 2);
      x.fillStyle = accent; x.fillRect(W / 2 - 60, y, 120, 8); y += 8 + 76 + step / 2;
      x.fillStyle = ink; x.font = face(size);
      names.forEach(function (ln) { if (gap) spaced(ln, W / 2, y, gap); else x.fillText(ln, W / 2, y); y += step; });
      y += 44 + 32 - step / 2;
      if (said.length) { x.globalAlpha = .86; x.font = '500 44px ' + sans; said.forEach(function (ln) { x.fillText(ln, W / 2, y); y += 64; }); x.globalAlpha = 1; }
      if (k.under) { x.fillStyle = accent; x.font = '700 30px ' + sans; spaced(k.under.toUpperCase(), W / 2, T - 150, 6); }
      if (!k.four && k.colors.length) { var n = k.colors.length, sw = Math.min(150, (900 - (n - 1) * 18) / n), left = (W - (n * sw + (n - 1) * 18)) / 2; k.colors.forEach(function (col, j) { x.fillStyle = col; x.fillRect(left + j * (sw + 18), T - 110, sw, 46); }); }
      return c.toBlob ? c.toBlob(done, 'image/png') : done(null);
    };
    if (d.fonts && d.fonts.load) Promise.all([d.fonts.load(face(100)), d.fonts.load('500 44px ' + sans)]).then(draw, draw); else draw();
  }

  /* A post of plain lines: a photo first, then plum and cream in turn. One thing to film for each line. */
  function asPost(ls, img, shots, cap) {
    return { t: ls[0], img: img, two: [], slides: ls.map(function (x, k) { return { x: x, c: k === 0 ? 'ph' : k % 2 ? '' : 'p' }; }), lines: ls, shots: shots.slice(0, ls.length), cap: cap };
  }

  /* ---------- the post: built from her answers, in her words to change ---------- */
  function make() {
    var bold = tone === 'Bold', a = S().ans, ls, img;
    if (cur === 'why') {
      var why = D.WHY[a.pull] || D.WHY[Object.keys(D.WHY)[0]], who = lower(a.who || D.WHO[0]), det = (a.det || '').trim().replace(/([^.!?])$/, '$1.');
      var stage = stageLine();
      var place = 'I’m building a place for ' + who + '.', end = bold ? 'Watch me build it.' : 'Come with me. I’ll show you as I go.';
      ls = [why.h[bold ? 1 : 0], det || why.b, place, stage, end]; img = D.LESSONS.why.img;
      return { t: ls[0], img: img, two: [], slides: ls.map(function (x, k) { return { x: x, c: k === 0 ? 'ph' : k % 2 ? '' : 'p' }; }), lines: ls, shots: ['Look right at the camera', 'Sit by a window', 'Show your hands or your tools', 'Show a notebook or your books', 'Smile, then stop talking'],
        cap: ls[0] + '\n\n' + (det || why.b) + ' ' + place + '\n\n' + stage + '\n\nTell me one thing you wish someone had told you about your skin.' };
    }
    if (cur === 'use') {
      var k0 = CATS.find(function (c) { return keptIn(c).length; }) || 'cleanser', N = CAT[k0], K = keptIn(k0), O = (picks[k0] || []).map(item).filter(function (i) { return i && !i.collected; });
      var W = ['', 'One', 'Two', 'Three', 'Four'], first = K[0], other = K.length > 1 ? K[1] : O[0], ca = first ? costOf(first) : null, cb = other ? costOf(other) : null, pa = first ? priceOf(first) : null, pb = other ? priceOf(other) : null;
      var n = first ? usesOf(first) : null, both = ca !== null && cb !== null, clients = aud === 'Future clients', end = bold ? 'Do the math before you buy the bottle.' : 'Before you buy, ask how many facials are in the bottle.';
      ls = clients ? (K.length > 1 ? [(W[K.length] || 'Several') + ' ' + N.p + '. ' + (K.length === 2 ? 'Both' : 'All') + ' made it into my room.', S().mode[k0] === 'both' ? 'I use them together, one after the other.' : 'Because not everybody’s skin needs the same thing.', 'I look at how it feels, how long it lasts, and who it’s for.', 'Which one would you try first?']
        : other ? ['Two ' + N.p + '. ' + (bold ? 'Only one gets into' : 'One spot in') + ' my room.', 'I don’t pick by the prettiest bottle.', 'I look at how it feels, how long it lasts, and who it’s for.', 'I have a favorite. Which would you pick, left or right?']
        : ['I picked the ' + N.s + ' for my room.', 'I’m choosing everything one bottle at a time.', 'I look at how it feels, how long it lasts, and who it’s for.', 'What should I pick next?'])
        : K.length > 1 ? ['I kept ' + (W[K.length] || 'several').toLowerCase() + ' ' + N.p + '. Here’s the math.', both ? 'One is ' + M.cents(ca) + ' a facial. Another is ' + M.cents(cb) + '.' : 'I counted how many facials are in each bottle.', 'The price on the bottle doesn’t tell you that.', end]
        : both ? [ca < cb && pa > pb ? 'The ' + M.usd(pa) + ' bottle costs less than the ' + M.usd(pb) + ' one.' : ca > cb + 0.005 ? 'The cheaper one didn’t win.' : 'I did the math on two ' + N.p + '.', 'I figured out what each facial really uses.', M.cents(ca) + ' a facial, or ' + M.cents(cb) + ' a facial.', end]
        : [n ? 'One bottle. About ' + n + ' facials.' : 'I’m pricing my first ' + N.s + '.', ca !== null ? 'That’s ' + M.cents(ca) + ' each time.' : 'I’m asking for the price and the size.', 'The price on the bottle doesn’t tell you that.', end];
      img = k0 === 'cleanser' ? D.LESSONS.use.img : D.LESSONS.why.img;
      return { t: ls[0], img: img, two: K.concat(O).slice(0, 3).map(function (i) { return { brand: i.brand || '', brandName: i.brandName || '', name: i.name, category: i.category, tags: i.tags || [], quantity: sizeOf(i) }; }),
        slides: ls.map(function (x, k) { return { x: x, c: k % 2 ? '' : 'p', b: k === 0 || k === 3 }; }), lines: ls, shots: ['Hold up what you picked', 'Put it where it will live', 'Squeeze some into your hand', 'Point to your favorite'],
        cap: clients ? ls[0] + '\n\nI’m choosing what goes in my treatment room, one bottle at a time.\n\n' + (k0 === 'cleanser' ? 'What does your skin like best: gel, cream or oil?' : 'What would you want to know before a facial?')
          : ls[0] + '\n\nI look at the price, the size, and how much one facial uses (I counted ' + mlFor(k0) + ' ml). That’s how I’m choosing.\n\nWhat’s the last thing you did the math on?' };
    }
    if (cur === 'self') {
      var gifts = many('good').map(function (t) { return row(D.GOOD, t); }).filter(Boolean), hardRow = row(D.HARD, a.hard);
      ls = [bold ? 'I’m not waiting until I’m perfect. Here’s what I already bring.' : (['What', 'One thing', 'Two things', 'Three things'][gifts.length] || 'What') + ' I’m bringing to my treatment room.']
        .concat(gifts.map(function (x) { return x[1]; }), hardRow ? ['One thing I’m still working on: ' + lower(hardRow[0]) + '.'] : [], [bold ? 'I’m doing it anyway.' : 'I’m learning as I go. Come with me.']);
      return asPost(ls, D.LESSONS.self.img, ['Look right at the camera', 'Show your hands at work', 'Show your tools, clean and in order', 'Show your books or your notes', 'Sit somewhere quiet', 'Smile, then stop talking'],
        ls.join('\n\n') + '\n\nWhat’s one thing you’re good at that you never say out loud?');
    }
    if (cur === 'model') {
      var leanNow = leaning(), want = row(D.ROOM, a.room), atHome = !!leanNow && leanNow.id === 'home';
      ls = [bold ? 'I’m not waiting for the perfect space to start planning.' : 'I’m picturing where my business will live.',
        leanNow ? 'Right now I’m leaning toward ' + sayKind(leanNow) + '.' : 'I haven’t picked yet. I’m looking at every option.']
        .concat(want ? [want[1]] : [], [atHome ? 'Before I set it up, I’m asking my state board and my city what’s allowed.' : 'Before I sign anything, I’m asking what’s included and what my license allows there.',
          bold ? 'Tell me: spa, suite or home studio?' : 'Where do you like to get a facial: a spa, a suite or a home studio?']);
      return asPost(ls, D.LESSONS.model.img, ['Film a door or a hallway', 'Show a room you love', 'Film light coming through a window', 'Show your notebook', 'Look at the camera and ask'], ls.join('\n\n'));
    }
    if (cur === 'market') {
      var gapRow = many('gap').map(function (t) { return row(D.GAP, t); }).filter(Boolean)[0];
      ls = [bold ? 'I’m studying before I spend.' : 'Research day.', 'I looked at what’s already near me.']
        .concat(gapRow ? ['One thing I didn’t see: ' + lower(gapRow[0]) + '.', bold ? 'So that’s what I’m building.' : 'So that’s what I want to build.'] : ['I want to know what’s here before I add to it.'], ['What do you wish your spa did better?']);
      return asPost(ls, D.LESSONS.market.img, D.BROLL.market.map(function (x) { return x.replace(/\.$/, ''); }).concat(['You, walking down your street', 'You, looking up at the camera']), ls.join('\n\n'));
    }
    if (cur === 'client') {
      var person = clientOf();
      ls = [bold ? 'I’m not for everyone. Here’s who I’m for.' : 'This is who I’m building it for.', cap(person.one) + '.', person.want, person.stop[2], bold ? 'If that’s you, stay close.' : 'If that’s you, I’m building this for you.'];
      return asPost(ls, D.LESSONS.client.img, ['Look right at the camera', 'Show your table, made and ready', 'Show your hands getting ready', 'Sit close and speak softly', 'Smile, then stop talking'], ls.join('\n\n') + '\n\nIs this you, or someone you love?');
    }
    if (cur === 'story') {
      var msg = messageOf(), whyRow = a.pull ? D.WHY[a.pull] : null, mine = (a.det || '').trim().replace(/([^.!?])$/, '$1.'), gift = many('good').map(function (t) { return row(D.GOOD, t); }).filter(Boolean)[0];
      ls = [bold ? 'Here’s my story. The short one.' : 'Here’s why I’m building this.'].concat(whyRow ? [mine || whyRow.b] : [], gift ? [gift[1]] : [], [msg.line, msg.diff[1], stageLine(), bold ? 'Watch me build it.' : 'Come with me. I’ll show you as I go.']);
      return asPost(ls, D.LESSONS.story.img, ['Look right at the camera', 'Sit by a window', 'Show your hands at work', 'Show the room, or a corner of it', 'Show one small thing you do with care', 'Show your notebook or your books', 'Smile, then stop talking'],
        [ls[0], ls.slice(1, -4).join(' '), msg.line + ' ' + msg.diff[1], ls.slice(-2).join(' ')].filter(Boolean).join('\n\n') + '\n\nWhat would you want me to know before your first visit?');
    }
    if (cur === 'board') {
      var bd = boardOf(), three = bd.words.map(lower), said = three.length > 1 ? three.slice(0, -1).join(', ') + ' and ' + three[three.length - 1] : three[0] || '';
      ls = [bold ? 'This is the look I’m going for.' : 'I’m finding the look of my business.'].concat(said ? [['', 'One word', 'Two words', 'Three words'][three.length] + ': ' + said + '.'] : [], bd.look ? ['The feel I keep coming back to: ' + lower(bd.look.label) + '.'] : [],
        ['I made a board, so every choice after this is easier.', bold ? 'Would you walk in?' : 'Does this feel like a place you’d walk into?']);
      return asPost(ls, bd.pics.length ? bd.pics[0][1] : D.LESSONS.board.img, ['Film your board on your screen', 'Show one real thing in your colors', 'Show a towel, a candle or a plant', 'Show your hands putting something in place', 'Look at the camera and ask'], ls.join('\n\n'));
    }
    if (cur === 'name') {
      var mine = myNames(), kept = planName(), fav = mine.indexOf(kept) >= 0 ? kept : '', dot = function (x) { return x + (/[.!?]$/.test(x) ? '' : '.'); };
      var test = 'My test: easy to say, easy to spell.', face = 'Look right at the camera', ask = 'Look at the camera and ask', paper = 'Write it on paper and hold it up';
      if (!mine.length) return asPost(ls = ['I’m naming my business.', 'I don’t have the name yet.', test, bold ? 'What would you call it?' : 'What would you call a place like mine?'], D.LESSONS.name.img, [face, 'Show a blank page', 'Show your pen on the page', ask], ls.join('\n\n'));
      if (mine.length === 1) return asPost(ls = [bold ? 'My business has a name.' : 'I’m naming my business.', dot('Right now I’m calling it ' + mine[0]), test, bold ? 'Would you remember it?' : 'Say it out loud. Would you remember it?'], D.LESSONS.name.img, [face, paper, 'Say it out loud', ask], ls.join('\n\n'));
      ls = [bold ? 'I’m naming my business. Help me pick.' : 'I’m naming my business.'].concat(mine.map(function (x, k) { return dot(['One', 'Two', 'Three'][k] + ': ' + x); }), fav ? [dot('The one I keep coming back to: ' + fav)] : [], [test, bold ? 'Which one would you book?' : 'Which one would you pick?']);
      return asPost(ls, D.LESSONS.name.img, [face].concat(mine.map(function () { return paper; }), fav ? ['Circle your favorite'] : [], ['Say each one out loud', ask]), ls.join('\n\n'));
    }
    if (cur === 'web') {
      ls = [bold ? 'Before I print one card, I’m looking up my name online.' : 'Today I’m looking up my business name online.', 'A web address is what people type to find you.', 'A handle is your name on social media.', 'I want the same name in both places.', 'And every account in my own name, with my own login.', bold ? 'I keep the keys.' : 'One small thing at a time. That’s how I’m building this.'];
      return asPost(ls, D.LESSONS.web.img, ['Your hands, typing', 'Your screen, from the side', 'Your phone in your hand', 'Your notebook, with names on it', 'Your hand, closing the laptop', 'Your coffee, and a deep breath'], ls.join('\n\n'));
    }
    if (cur === 'inbox') {
      var mk = milestone(), ms = D.MILE[mk];
      ls = [bold ? 'A milestone this week.' : 'A small milestone this week.', ms[0], ms[1]].concat(mk === 'mail' || mk === 'web' ? ['I’m keeping every account in my own name, with my own login.'] : [], [stageLine(), bold ? 'What’s your next small win?' : 'What small thing did you finish this week?']);
      return asPost(ls, D.LESSONS.inbox.img, ['Look right at the camera', 'Show your screen or your notebook', 'Talk like you’re telling a friend', 'Show your hands at work', 'Look at the camera', 'Look at the camera and ask'], ls.join('\n\n'));
    }
    if (cur === 'kit') {
      var kt = kitOf();
      ls = [bold ? 'I made my first design.' : 'I made my first design today.'].concat(kt.colors.length ? ['These are my colors.'] : [], [kt.name ? 'This is how I write my name.' : 'This is my lettering.', 'A few colors and one or two fonts. That’s all a brand needs to start.', bold ? 'It finally looks like mine.' : 'It’s small. But it finally looks like mine.', bold ? 'What does it make you feel?' : 'What does it make you feel when you see it?']);
      return asPost(ls, D.LESSONS.kit.img, ['Show your design on your screen', 'Show something real in your colors', 'Write your name on paper', 'Show your screen and your notebook', 'Look at the camera', 'Look at the camera and ask'], ls.join('\n\n'));
    }
    ls = D.EIN.lines.concat(bold ? 'If a site wants money for it, leave.' : 'One small thing at a time. That’s how I’m building this.');
    return asPost(ls, D.LESSONS.ein.img, ['Sit at your desk', 'Talk like you’re telling a friend', 'Show IRS.gov on your screen', 'Close your notebook'], ls.join('\n\n'));
  }
  function seconds() { return Math.max(6, Math.round(draft.lines.join(' ').split(/\s+/).length / 2.4)); }
  function beat(text) { return Math.max(8, Math.round(String(text).split(/\s+/).length / 2.4 * 4)); }
  function postStep(back, same) {
    var x = draft, name = H().guide().practiceName || '', clients = cur === 'use' && aud === 'Future clients';
    var top = (cur === 'use' ? '<div class="bp-chips" role="group" aria-label="Who it’s for">' + ['Future clients', 'People building too'].map(function (v) { return '<button type="button" data-bp="aud" data-id="' + v + '" aria-pressed="' + (aud === v) + '">For ' + v.toLowerCase() + '</button>'; }).join('') + '</div>' : '') +
      '<div class="bp-tabs fl-segments">' + [['car', 'Carousel'], ['reel', 'Reel'], ['cap', 'Caption']].map(function (v) { return '<button type="button" data-bp="as" data-id="' + v[0] + '" aria-pressed="' + (viewAs === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div>';
    var body = viewAs === 'car' ? '<div class="bp-car">' + x.slides.map(function (s, k) {
      return '<div class="bp-slide ' + (s.c === 'p' ? 'is-plum' : s.c === 'ph' ? 'is-photo' : '') + '"' + (s.c === 'ph' ? ' style="background-image:url(' + x.img + ')"' : '') + '><div class="bp-tx" contenteditable="true" role="textbox" aria-label="Words on slide ' + (k + 1) + '" data-bp-slide="' + k + '">' + esc(s.x) + '</div>' +
        (s.b && x.two.length ? '<div class="bp-bb">' + x.two.map(bottle).join('') + '</div>' : '') + '<div class="bp-ft"><span>' + esc(name) + '</span><span>' + (k + 1) + ' of ' + x.slides.length + '</span></div></div>';
    }).join('') + '</div>' : viewAs === 'reel' ? reel() + link('Play it · about ' + seconds() + ' seconds', 'data-bp="play" id="bp-pb"') +
      '<div class="bp-card fl-card"><h3>What to film</h3>' + x.shots.map(function (s, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p><b>' + s + '</b><small>“' + esc(x.lines[k] || '') + '”</small></p></div>'; }).join('') + '</div>'
      : '<textarea class="bp-input" id="bp-cap" rows="11" aria-label="Caption">' + esc(x.cap) + '</textarea>';
    page((reopened ? '<button type="button" class="bp-back" data-bp="leave" aria-label="Close">‹</button>' : backBar()) + '<h1>' + D.POST[cur][0] + '</h1><p class="bp-m">' +
      (clients ? 'Your costs and the brand names stay private.' : cur === 'why' ? 'Change any words. It becomes your first post in Lesson 18.' : 'Built from your answers. Change any words.') + '</p>' + top + body +
      '<p class="bp-k bp-gap">How should it sound?</p><div class="bp-chips">' + ['Warm', 'Bold'].map(function (v) { return '<button type="button" data-bp="tone" data-id="' + v + '" aria-pressed="' + (tone === v) + '">' + v + '</button>'; }).join('') + '</div>',
      btn(reopened ? 'Done' : 'I like it', reopened ? 'data-bp="leave"' : 'data-bp="next"') + link('Copy the words', 'data-bp="copy-post"'), false, back, same);
  }
  function reel() {
    return '<div class="bp-phone" style="background-image:url(' + draft.img + ')"><div class="bp-ticks">' + draft.lines.map(function (_, k) { return '<i class="' + (k <= tick ? 'is-on' : '') + '"></i>'; }).join('') + '</div><div class="bp-cp" id="bp-cp" aria-live="polite">' + esc(draft.lines[tick]) + '</div></div>';
  }
  /* Read lines on a clock, one at a time: the Reel preview and the challenge's practice run share it.
     beats: how long each line stays up, in quarter seconds, when the caller knows (Lesson 19's cut). */
  function run(list, done, beats) {
    stopTimer(); playing = true; tick = 0;
    var show = function () { var cp = q('#bp-cp'); if (cp) cp.textContent = list[tick]; now().querySelectorAll('.bp-ticks i').forEach(function (x, k) { x.classList.toggle('is-on', k <= tick); }); };
    show();
    var hold = function () { return beats ? beats[tick] : beat(list[tick]); }, left = hold();
    timer = w.setInterval(function () {
      if (!alive()) return stopTimer();
      if (--left > 0) return;
      if (++tick >= list.length) { tick = list.length - 1; stopTimer(); return done(); }
      show(); left = hold();
    }, 250);
  }
  function savePost(soon) { if (draft) { draft.tone = tone; draft.aud = aud; S().content[cur] = draft; keep(soon); } }

  /* ---------- Lesson 15: her profile, put together from what she already made ----------
     Her name and her colors are her plan's. Her handle ideas are Lesson 12's, her bio is built from her answers
     in Lessons 02, 08 and 09, and her picture is her mark from Lesson 14. She pastes each part into the app she
     picked: this app opens no account, looks nothing up and posts nothing. The module keeps one tap (the app)
     and her own bio when she rewrites it. It writes nothing else. */
  function appOf() { return row(D.APPS, S().ans.app); }
  /* Her bio, from what she told us. Her title is there only when she holds a license. */
  function bioMade() {
    var name = planName(), out = [];
    if (licensed()) out.push(A('pro') + '.');
    if (S().ans.leave) out.push(messageOf().bio);
    out.push(name ? D.BIO.open.replace('{name}', name) : D.BIO.none);
    return out.join('\n');
  }
  function bioOf() { return S().ans.bio || bioMade(); }
  function bioHtml() { return esc(bioOf()).replace(/\n/g, '<br>'); }
  function appStep(back) {
    var where = S().ans.where, seen = !!where && D.APPS.some(function (x) { return where.indexOf(x[0]) === 0; });
    choose('app', 'Where will you start?', (seen ? 'From your client card: ' + esc(where) + '. ' : '') + 'One profile done well beats three half done.', D.PICKS.app, back);
  }
  function bioStep(back, same) {
    var app = appOf(), bio = bioOf(), told = !!S().ans.leave;
    page(backBar() + '<h1>Your bio</h1><p class="bp-m">' + (told ? 'Built from your answers. Change any word.' : 'A start. Lesson 09 adds the line about who you help.') + '</p>' +
      '<label class="bp-label">Your bio<textarea class="bp-input" id="bp-bio" rows="5" maxlength="' + D.BIO.max + '" autocomplete="off">' + esc(bio) + '</textarea></label>' +
      '<p class="bp-m"><span id="bp-bio-n">' + bio.length + '</span> characters. Every app has its own limit. If it says too long, cut the last line.</p>' +
      '<button type="button" class="bp-link" data-bp="bio-fresh" id="bp-bio-fresh"' + (S().ans.bio ? '' : ' hidden') + '>Start again from my answers</button>' +
      '<div class="bp-card fl-card"><h3>What a good bio says</h3>' + ticks(D.BIO.says) + '</div>' +
      '<div class="bp-card fl-card"><h3>Before you paste it</h3>' + (licensed() ? '<div class="bp-ln"><span>1</span><p>Use the title your license gives you. Your board has the exact words.</p></div>' : '') +
      '<div class="bp-ln"><span>' + (licensed() ? 2 : 1) + '</span><p>Not open yet? Say you’re building. Don’t offer services yet.</p></div>' +
      (app ? '<div class="bp-ln"><span>' + (licensed() ? 3 : 2) + '</span><p>' + app[1] + '</p></div>' : '') + '</div>',
      btn('See my profile', 'data-bp="next"'), false, back, same);
  }
  function profStep(back) {
    var k = kitOf(), app = appOf(), sure = !!app && !!app[2], me = tidy(H().firstName()), name = k.name || me, at = onlineOf(webName() || me).at, web = myWeb();
    page(backBar() + '<h1>Your profile, ready to paste.</h1><p class="bp-m">' + (sure ? 'For ' + app[0] + '. It works on any app.' : 'It works on any app.') + ' Tap a part to copy it.</p>' +
      '<div class="bp-prof fl-card" id="bp-prof"><div class="bp-prof-top">' + designHtml(k, 1) + '<span><b>' + esc(name || 'Your name') + '</b><small>' + esc(at[0] || '@yourname') + '</small></span></div>' +
      '<p class="bp-prof-bio">' + bioHtml() + '</p><small class="bp-prof-link">Your link goes here later</small></div>' +
      '<div class="bp-card fl-card"><h3>Your name</h3>' + (name ? idea(name, 'copy-idea', 'Copy') : '') +
      (k.name ? '' : '<p class="bp-m">' + (name ? 'Your plan has no business name yet, so this is your own name. That works too.' : 'Your plan has no name yet. Lesson 11 gives it one.') + '</p>') + '</div>' +
      (at.length ? '<div class="bp-card fl-card"><h3>Your handle</h3>' + at.map(function (x) { return idea(x, 'copy-idea', 'Copy'); }).join('') +
        '<p class="bp-m">Nobody has looked these up. You know for sure when you make the account.</p></div>' : '') +
      '<div class="bp-card fl-card"><h3>Your bio</h3><p class="bp-sign" id="bp-bio-out">' + bioHtml() + '</p><button type="button" class="bp-ghost" data-bp="copy-bio">Copy my bio</button></div>' +
      '<div class="bp-card fl-card"><h3>Your picture</h3><p>' + (k.mark ? 'Your mark, in your colors. Or use a clear photo of your face. Both work.' : 'A clear photo of your face works well. Lesson 11 gives your business a name, and a mark with it.') + '</p>' +
      (k.mark ? '<button type="button" class="bp-ghost" data-bp="face-save" id="bp-face">Save my picture</button>' : '') + '</div>' +
      '<div class="bp-card fl-card"><h3>Your link</h3><p>' + (web ? 'Your web address is ' + esc(web) + '. Add it when your page is up.' : 'Leave it empty for now. Your booking page or your landing page goes here.') + '</p>' + pathRow([39, 'c']) + pathRow([41, 'c']) + '</div>' +
      '<div class="bp-card fl-card"><h3>When you make the account</h3><p class="bp-m">These are yours to check.</p>' + todo(['Sign up with your business email.', D.LOCK[0], D.LOCK[1]]) +
      '<p class="bp-m">This app never asks for a password. It keeps none.</p></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path comes back to it here</p>' + D.BIO.later.map(pathRow).join('') + '</div>',
      btn('Now set it up', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 16: her content pillars, and 20 ideas written from her own answers ----------
     Every idea is a sentence built from something she already told us in Lessons 01 to 15. When she skipped that
     answer the idea is its plain line (IDEAS in program-data.js), so nothing is made up for her. Her ideas are
     built again each time, so they follow her answers: the module keeps only the three she taps to make first.
     Her newest small win is the last idea, unless "My name" or "My look" already says it: no idea is said twice.
     It writes nothing else, links nowhere and gives no advice about skin: "What I know" is hers to fill. */
  function ideasOf() {
    var a = S().ans, c = clientOf(), why = a.pull ? D.WHY[a.pull] : null, gift = many('good').map(function (t) { return row(D.GOOD, t); }).filter(Boolean)[0];
    var fear = row(D.AFRAID, a.afraid), belief = row(D.BELIEF, a.belief), diff = row(D.DIFF, a.diff), leave = row(D.LEAVE, a.leave), gap = many('gap').map(function (t) { return row(D.GAP, t); }).filter(Boolean)[0];
    var lean = leaning(), name = planName(), words = boardOf().words.map(lower), mine = myTreatment(), voiceOnly = A('cam') === 'I’d rather not', win = milestone();
    var said = words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0] || '';
    var made = [
      why ? why.h[0] : '',
      gift ? gift[1] + ' Here’s how that shows up in my work.' : '',
      fear ? 'I’m afraid to ' + lower(fear[0]) + '. Here’s my first small step.' : '',
      belief ? 'I used to think: “' + belief[0] + (/[.?!]$/.test(belief[0]) ? '' : '.') + '” Here’s what I tell myself now.' : '',
      stageLine(),
      a.who ? 'I’m building this for ' + c.one + '.' : '',
      a.want ? c.want : '',
      a.stop ? '“' + c.stop[2] + '”' : '',
      leave ? 'I want you to leave feeling ' + leave[1] + '.' : '',
      '',
      mine ? 'What I wish people knew before their first ' + mine.name + '.' : '',
      '',
      '',
      diff ? diff[1] + ' Here’s why.' : '',
      S().done.indexOf('use') >= 0 && keptAll().length ? 'I counted the facials in a bottle before I picked it. Here’s the math.' : '',
      name ? 'My business has a working name: ' + name + '.' : '',
      said ? ['', 'My look in one word', 'My look in two words', 'My look in three words'][words.length] + ': ' + said + '.' : '',
      gap ? 'One thing I didn’t see near me: ' + lower(gap[0]) + '.' : '',
      lean ? 'Right now I’m leaning toward ' + sayKind(lean) + '.' : '',
      (win === 'name' && name) || (win === 'look' && said) ? '' : 'A small win: ' + D.MILE[win][0]
    ];
    return D.IDEAS.map(function (x, k) { return { id: x[0], pillar: x[1], format: D.FORMATS[x[2] === 4 && voiceOnly ? 3 : x[2]], line: made[k] || x[3], mine: !!made[k], clip: x[4] }; });
  }
  function ideasText() {
    var all = ideasOf(), n = 0;
    return D.PILLARS.map(function (p, k) { return p[0].toUpperCase() + '\n' + all.filter(function (x) { return x.pillar === k; }).map(function (x) { return (++n) + '. ' + x.line + ' (' + x.format[0] + ')'; }).join('\n'); }).join('\n\n');
  }
  function fourStep(back) {
    var all = ideasOf();
    page(backBar() + '<h1>Your four pillars</h1><p class="bp-m">A pillar is one thing you post about. Everything you share fits in one of these four.</p>' +
      D.PILLARS.map(function (p, k) {
        var five = all.filter(function (x) { return x.pillar === k; }), lead = five.find(function (x) { return x.mine; }) || five[0];
        return '<div class="bp-card fl-card"><p class="bp-k">' + p[1] + '</p><h3>' + p[0] + '</h3><p>' + p[2] + '</p><p class="bp-sign">' + esc(lead.line) + '</p></div>';
      }).join(''), btn('See my 20 ideas', 'data-bp="next"'), false, back);
  }
  function twentyStep(back, same) {
    var all = ideasOf(), mine = many('top'), from = all.filter(function (x) { return x.mine; }).length;
    var rows = function (k) {
      return all.filter(function (x) { return x.pillar === k; }).map(function (x) {
        return '<button type="button" class="bp-opt is-idea" data-bp="pick-many" data-key="top" data-val="' + esc(x.id) + '" aria-pressed="' + (mine.indexOf(x.id) >= 0) + '"><b>' + esc(x.line) + '</b><small>' + x.format[0] + ' · Lesson ' + pad(x.format[2][0]) + '</small></button>';
      }).join('');
    };
    page(backBar() + '<h1>Your 20 ideas</h1><p class="bp-m">' + (from >= 10 ? 'Written from your own answers.' : 'Starters for now. They fill in as you do your lessons.') + ' Tap up to three to make first.</p>' +
      '<div class="bp-chips" role="group" aria-label="Pillars">' + ['All'].concat(D.PILLARS.map(function (p) { return p[0]; })).map(function (x, n) { return '<button type="button" data-bp="idea-at" data-id="' + (n - 1) + '" aria-pressed="' + (ideaAt === n - 1) + '">' + x + '</button>'; }).join('') + '</div>' +
      (ideaAt < 0 ? D.PILLARS.map(function (p, k) { return '<p class="bp-k bp-gap">' + p[0] + '</p>' + rows(k); }).join('') : rows(ideaAt)),
      btn('Next', 'data-bp="next" id="bp-many"', !mine.length), false, back, same);
  }
  function threeStep(back) {
    var all = ideasOf(), mine = many('top').map(function (id) { return all.find(function (x) { return x.id === id; }); }).filter(Boolean);
    page(backBar() + '<h1>' + (['Your ideas are ready.', 'Start with this one.', 'Start with these two.', 'Start with these three.'][mine.length]) + '</h1><p class="bp-m">You don’t make them today. You know where to start.</p>' +
      mine.map(function (x) { return '<div class="bp-card fl-card"><p class="bp-k">' + D.PILLARS[x.pillar][0] + ' · ' + x.format[0] + '</p><p class="bp-say">' + esc(x.line) + '</p><p>' + x.format[1] + '</p>' + pathRow(x.format[2]) + '</div>'; }).join('') +
      '<div class="bp-card fl-card"><h3>All 20, to keep</h3><p>They stay here. Open this lesson again any time from My Path.</p><button type="button" class="bp-ghost" data-bp="copy-ideas">Copy my 20 ideas</button></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses your ideas here</p>' + D.IDEA.later.map(pathRow).join('') + '</div>',
      btn('Now make them yours', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 17: light and framing, and her first three clips ----------
     She trains her eye on four pairs of small drawings. A tap on either one shows the rule, so she is never stuck,
     and nothing is scored or kept. Her three clips go with the ideas she tapped in Lesson 16 (filled from her
     other ideas when she tapped fewer), so the module asks nothing and saves nothing new. The app does not film. */
  function eyeArt(n, good) {
    var bottle = function (cx, base, s, dark) {
      var w = 22 * s, h = 38 * s, nw = 9 * s, nh = 7 * s, cw = 13 * s, ch = 8 * s, x = cx - w / 2, y = base - h;
      return '<ellipse cx="' + (cx + 5 * s) + '" cy="' + (base + 1) + '" rx="' + 15 * s + '" ry="' + 3 * s + '" fill="#541E32" opacity="' + (dark ? '.3' : '.13') + '"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + 4 * s + '" fill="' + (dark ? '#2E1A22' : '#B9788A') + '"/>' +
        '<rect x="' + (cx - nw / 2) + '" y="' + (y - nh) + '" width="' + nw + '" height="' + (nh + 1) + '" fill="' + (dark ? '#2E1A22' : '#A5687A') + '"/>' +
        '<rect x="' + (cx - cw / 2) + '" y="' + (y - nh - ch) + '" width="' + cw + '" height="' + ch + '" rx="' + 2 * s + '" fill="' + (dark ? '#2E1A22' : '#C9A05F') + '"/>' +
        (dark ? '' : '<rect x="' + (x + 4 * s) + '" y="' + (y + 13 * s) + '" width="' + (w - 8 * s) + '" height="' + 13 * s + '" rx="' + 1.5 * s + '" fill="#FCF8F3"/><rect x="' + (x + 2.5 * s) + '" y="' + (y + 4 * s) + '" width="' + 2.4 * s + '" height="' + (h - 8 * s) + '" rx="' + 1.2 * s + '" fill="#fff" opacity=".4"/>');
    };
    var wall = '<rect width="90" height="150" fill="#F4E9DF"/><path d="M0 0h50L14 112H0z" fill="#fff" opacity=".5"/>', table = '<rect y="112" width="90" height="38" fill="#E3CFBB"/>';
    var words = '<rect x="13" y="15" width="64" height="10" rx="5" fill="#541E32"/><rect x="22" y="29" width="46" height="10" rx="5" fill="#541E32"/>';
    var mess = '<rect x="56" y="20" width="26" height="34" fill="#D2BBAA" transform="rotate(7 69 37)"/><path d="M30 0q-8 34 6 52t-4 60" fill="none" stroke="#6E5F58" stroke-width="2.2"/><rect x="3" y="82" width="27" height="30" fill="#B5A294"/><rect x="6" y="73" width="22" height="9" fill="#DCCFC3" transform="rotate(-9 17 77)"/><rect x="63" y="91" width="17" height="21" rx="3" fill="#8FA39A"/><path d="M80 96q7 0 7 6t-7 6" fill="none" stroke="#8FA39A" stroke-width="3"/>';
    var art =
      n === 0 ? (good ? wall + table + bottle(45, 116, 1.3) : '<rect width="90" height="150" fill="#B9A99F"/><rect x="13" y="9" width="64" height="90" fill="#FFFDF7"/><path d="M45 9v90M13 54h64" stroke="#B9A99F" stroke-width="3"/><rect y="112" width="90" height="38" fill="#85736A"/>' + bottle(45, 116, 1.3, true)) :
      n === 1 ? wall + table + (good ? bottle(45, 124, 1.8) : bottle(45, 114, .5)) :
      n === 2 ? '<rect width="90" height="150" fill="#F4E9DF"/>' + (good ? '<path d="M0 0h50L14 112H0z" fill="#fff" opacity=".5"/>' : mess) + table + bottle(45, 116, 1.3) :
      wall + table + (good ? bottle(45, 124, 1.25) + words : bottle(45, 128, 1.9) + words);
    return '<svg viewBox="0 0 90 150" aria-hidden="true" focusable="false">' + art + '</svg>';
  }
  function eyeStep(back, same) {
    var seen = D.EYE.filter(function (_, k) { return eyes[k] != null; }).length;
    page(backBar() + '<h1>Train your eye</h1><p class="bp-m">Two pictures of the same bottle. Tap the one you’d post.</p>' +
      D.EYE.map(function (e, k) {
        var tapped = eyes[k], open = tapped != null;
        return '<div class="bp-card fl-card bp-eye"><p class="bp-k">' + (k + 1) + ' of ' + D.EYE.length + ' · ' + e[0] + '</p><div class="bp-eye-two">' + [0, 1].map(function (side) {
          return '<button type="button" data-bp="eye" data-id="' + k + '" data-val="' + side + '" aria-pressed="' + (tapped === side) + '" aria-label="' + e[0] + ', picture ' + (side ? 'two' : 'one') + (open && side === e[3] ? ', the better one' : '') + '"' + (open ? ' class="' + (side === e[3] ? 'is-good' : 'is-off') + '"' : '') + '>' + eyeArt(k, side === e[3]) + '</button>';
        }).join('') + '</div>' + (open ? '<p class="bp-eye-rule" role="status"><b>' + e[1] + '</b>' + (tapped === e[3] ? 'Yes. ' : 'Look at the other one. ') + e[2] + '</p>' : '') + '</div>';
      }).join(''), btn('Next', 'data-bp="next"', seen < D.EYE.length), false, back, same);
  }
  function myClips() {
    var all = ideasOf(), mine = many('top').map(function (id) { return all.find(function (x) { return x.id === id; }); }).filter(Boolean);
    all.forEach(function (x) { if (mine.length < 3 && x.mine && mine.indexOf(x) < 0) mine.push(x); });
    all.forEach(function (x) { if (mine.length < 3 && mine.indexOf(x) < 0) mine.push(x); });
    return mine.slice(0, 3);
  }
  function clipsOf(id) { return id === 'light' ? myClips().map(function (x) { return x.clip; }) : D.BROLL[id] || null; }
  function clipsStep(back) {
    var mine = myClips(), picked = many('top').length;
    page(backBar() + '<h1>Your first three clips</h1><p class="bp-m">B-roll is a short clip with no talking. ' + (picked >= 3 ? 'These go with the three ideas you picked.' : 'These go with your ideas.') + '</p>' +
      mine.map(function (x, k) { return '<div class="bp-card fl-card"><p class="bp-k">Clip ' + (k + 1) + ' · 5 seconds</p><p class="bp-say">' + x.clip + '</p><p class="bp-m">For your idea: ' + esc(x.line) + '</p></div>'; }).join('') +
      '<div class="bp-card fl-card"><p class="bp-k">Before you film</p>' + todo(D.FILM.rules) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses your clips here</p>' + D.FILM.later.map(pathRow).join('') + '</div>',
      btn('Now film them', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 18: her first carousel that teaches one small thing ----------
     The app gives the frame: a cover, her points and a closing slide, in the colors and lettering of her kit. What
     she teaches is hers. The app writes no fact about skin, a product or a treatment: it asks three short questions
     and she answers in her own words. Her points stay on her device (words). Only her topic is a pick. */
  function teachAt() { var n = D.PICKS.teach.indexOf(S().ans.teach); return n < 0 ? 0 : n; }
  function topicOf() { return ideasOf()[10 + teachAt()]; }
  function pointsOf() { return [1, 2, 3].map(function (n) { return String(S().ans['pt' + n] || '').trim(); }).filter(Boolean); }
  function careOf() { return [D.TEACH.care[licensed() ? 0 : 1]].concat(D.TEACH.care.slice(2)); }
  function deckOf() {
    var name = planName();
    return [topicOf().line].concat(pointsOf().map(function (p, k) { return (k + 1) + '. ' + p; }), [D.TEACH.save + '\n' + (name ? D.TEACH.close[0].replace('{name}', name) : D.TEACH.close[1])]);
  }
  function deckText() { return deckOf().map(function (x, n) { return 'SLIDE ' + (n + 1) + '\n' + x; }).join('\n\n'); }
  function topicStep(back) {
    var top = many('top');
    page(backBar() + '<h1>What will you teach?</h1><p class="bp-m">One small thing. Tap the one you could talk about all day.</p>' + ideasOf().slice(10, 15).map(function (x) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="teach" data-val="' + esc(x.id) + '" aria-pressed="' + (S().ans.teach === x.id) + '"><b>' + esc(x.line) + '</b>' + (top.indexOf(x.id) >= 0 ? '<small>You picked this one in Lesson 16</small>' : '') + '</button>';
    }).join(''), '', false, back);
  }
  function pointsStep(back) {
    var a = S().ans;
    page(backBar() + '<h1>Three small points</h1><p class="bp-m">One line each, in your own words. Short is better.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your topic</p><p class="bp-sign">' + esc(topicOf().line) + '</p></div>' +
      D.TEACH.asks[teachAt()].map(function (ask, n) { return '<label class="bp-label">' + (n + 1) + '. ' + ask + '<textarea class="bp-input" rows="2" maxlength="' + D.TEACH.max + '" autocomplete="off" data-bp-pt="' + (n + 1) + '">' + esc(a['pt' + (n + 1)] || '') + '</textarea></label>'; }).join('') +
      '<div class="bp-card fl-card"><p class="bp-k">Before you write</p>' + todo(careOf().slice(0, 2)) + '</div>',
      btn('See my slides', 'data-bp="next" id="bp-pts"', !pointsOf().length), false, back);
  }
  function deckStep(back) {
    var k = kitOf(), d = deckOf(), paint = k.four ? ' style="background:' + esc(k.bg) + ';color:' + esc(k.ink) + '"' : '';
    page(backBar() + '<h1>Your slides</h1><p class="bp-m">' + (k.four ? 'In your colors and your lettering.' : 'In a plain look for now. Lesson 10 gives you your colors.') + ' Swipe to see all ' + d.length + '.</p>' +
      '<div class="bp-deck" id="bp-deck" tabindex="0" role="group" aria-label="Your slides">' + d.map(function (x, n) {
        var two = x.split('\n');
        return '<div class="bp-tslide is-' + k.type[1] + '"' + paint + '><i' + (k.four ? ' style="background:' + esc(k.accent) + '"' : '') + '></i><b>' + esc(two[0]) + '</b>' + (two[1] ? '<p>' + esc(two[1]) + '</p>' : '') + '<small>' + (n + 1) + ' of ' + d.length + '</small></div>';
      }).join('') + '</div>' +
      '<button type="button" class="bp-ghost" data-bp="copy-deck">Copy my slides</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">Make it in a design tool</p>' + todo(D.TEACH.make) +
      (k.colors.length ? '<div class="bp-codes">' + k.colors.map(function (c, n) { return '<button type="button" class="bp-code" data-bp="copy-code" data-val="' + esc(c) + '"><i style="background:' + esc(c) + '"></i><b>' + esc(c) + '</b><small>' + (k.four ? D.KIT.roles[n] : 'Color ' + (n + 1)) + '</small></button>'; }).join('') + '</div><p class="bp-m">Tap a color to copy its code.</p>' : '') +
      '<p class="bp-m">' + k.type[2] + '</p></div>' +
      (S().content.why ? '<div class="bp-card fl-card"><p class="bp-k">' + D.TEACH.why[0] + '</p><p class="bp-m">' + D.TEACH.why[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Before you post</p>' + todo(careOf()) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.TEACH.later.map(pathRow).join('') + '</div>',
      btn('Now make it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 19: her first Reel, cut from her three clips ----------
     The app edits nothing. She plans the cut here: each clip comes off her camera at five seconds (Lesson 17), and
     she trims the three to ten. Then one line for the top. Her seconds and her line are picks (positions). The
     preview plays her cut on the same clock the challenge's practice run uses. She makes it in her own editor. */
  function cutsOf() { return [1, 2, 3].map(function (n) { var v = S().ans['cut' + n]; return D.REEL.secs.indexOf(v) >= 0 ? +v : D.REEL.from; }); }
  function cutTotal() { return cutsOf().reduce(function (a, b) { return a + b; }, 0); }
  function secWord(n) { return n + (n === 1 ? ' second' : ' seconds'); }
  function sayAt() { var n = D.PICKS.say.indexOf(S().ans.say); return n < 0 ? 0 : n; }
  function sayLines() { var name = planName(); return [name ? D.REEL.build[0].replace('{name}', function () { return name; }) : D.REEL.build[1]].concat(myClips().map(function (x) { return x.line; })); }
  function sayOf() { return sayLines()[sayAt()]; }
  function cutLines() { return myClips().map(function (x, k) { return 'Clip ' + (k + 1) + '. ' + x.clip; }); }
  function cutText() {
    var cuts = cutsOf();
    return 'MY ' + cutTotal() + '-SECOND REEL\nWords on top: ' + sayOf() + '\n\n' + myClips().map(function (x, k) { return 'CLIP ' + (k + 1) + ' · ' + secWord(cuts[k]) + '\n' + x.clip; }).join('\n\n');
  }
  /* Her three clips as one bar, against the mark where ten seconds ends. */
  function cutBar(cuts, total) {
    var most = 3 * D.REEL.from, goal = D.REEL.goal;
    return '<div class="bp-cutbar' + (total === goal ? ' is-right' : '') + '" role="img" aria-label="Your Reel is ' + secWord(total) + ' long. The goal is ' + goal + '."><div class="bp-cuttrack">' +
      cuts.map(function (v, k) { return '<i style="width:' + (v / most * 100).toFixed(2) + '%">' + (k + 1) + '</i>'; }).join('') + '</div><em style="left:' + (goal / most * 100).toFixed(2) + '%">' + secWord(goal) + '</em></div>';
  }
  function trimStep(back, same) {
    var mine = myClips(), cuts = cutsOf(), total = cutTotal(), goal = D.REEL.goal, min = +D.REEL.secs[0], max = +D.REEL.secs[D.REEL.secs.length - 1];
    page(backBar() + '<h1>Trim to ten</h1><p class="bp-m">Your three clips are five seconds each. A first Reel wants ten. Tap − to trim.</p>' +
      cutBar(cuts, total) + '<p class="bp-cutsay" role="status"><b>' + secWord(total) + '.</b> ' + (total > goal ? 'Trim ' + (total - goal) + ' more.' : total < goal ? 'Add ' + (goal - total) + ' back.' : 'Just right.') + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your three clips</p>' + mine.map(function (x, k) {
        return '<div class="bp-cut"><span>' + (k + 1) + '</span><p>' + x.clip + '</p><div class="bp-stepper">' +
          '<button type="button" data-bp="trim" data-id="' + k + '" data-val="-1" aria-label="Clip ' + (k + 1) + ', one second shorter"' + (cuts[k] <= min ? ' disabled' : '') + '>−</button><b>' + secWord(cuts[k]) + '</b>' +
          '<button type="button" data-bp="trim" data-id="' + k + '" data-val="1" aria-label="Clip ' + (k + 1) + ', one second longer"' + (cuts[k] >= max ? ' disabled' : '') + '>+</button></div></div>';
      }).join('') + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">What to cut</p>' + todo(D.REEL.trim) + '</div>',
      btn('Next', 'data-bp="next"', total !== goal), false, back, same);
  }
  function sayStep(back) {
    var at = S().ans.say ? sayAt() : -1;
    page(backBar() + '<h1>Your words on top</h1><p class="bp-m">One short line. It stays up the whole time. Tap the one that fits.</p>' + sayLines().map(function (x, k) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="say" data-val="' + D.PICKS.say[k] + '" aria-pressed="' + (at === k) + '"><b>' + esc(x) + '</b><small>' + (k ? 'Goes with clip ' + k : 'Goes with all three') + '</small></button>';
    }).join('') + '<div class="bp-card fl-card"><p class="bp-k">Where your words go</p>' + todo(D.REEL.words) + '</div>', '', false, back);
  }
  function cutStep(back) {
    var mine = myClips(), cuts = cutsOf(), total = cutTotal(), say = sayOf();
    tick = 0;
    page(backBar() + '<h1>Your cut</h1><p class="bp-m">Three clips, ' + secWord(total) + ', one line. Tap Play to feel how long that is.</p>' +
      '<div class="bp-phone is-me is-reel" id="bp-frame"><div class="bp-ticks">' + cuts.map(function (v, k) { return '<i style="flex-grow:' + v + '"' + (k ? '' : ' class="is-on"') + '></i>'; }).join('') + '</div><p class="bp-top">' + esc(say) + '</p><div class="bp-cp" id="bp-cp" aria-live="polite">' + esc(cutLines()[0]) + '</div></div>' +
      '<button type="button" class="bp-ghost bp-playbtn" data-bp="play-cut" id="bp-play">Play my ' + secWord(total) + '</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your cut list</p>' + mine.map(function (x, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p><b>' + x.clip + '</b><small>' + secWord(cuts[k]) + '</small></p></div>'; }).join('') +
      '<p class="bp-k bp-gap">Words on top</p><p class="bp-sign">' + esc(say) + '</p></div>' +
      '<button type="button" class="bp-ghost bp-gap" data-bp="copy-cut">Copy my cut list</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">Edit it on your phone</p>' + todo(D.REEL.make) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.REEL.later.map(pathRow).join('') + '</div>',
      btn('Now edit it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 20: a hook, a short script and a caption for her first educational voiceover ----------
     The app gives the frame: how she opens, then her own points from Lesson 18, then how she closes. It writes no
     fact about skin, a product or a treatment. Her opener and her close are picks (positions). Her points are the
     words she typed in Lesson 18, read from her device and saved nowhere new. If she typed none, the three
     questions of her topic stand in, to answer out loud. */
  function openerAt() { var n = D.PICKS.opener.indexOf(S().ans.opener); return n < 0 ? 0 : n; }
  function closerAt() { var n = D.PICKS.closer.indexOf(S().ans.closer); return n < 0 ? 0 : n; }
  function openers() { var t = teachAt(); return [topicOf().line, D.HOOKS.asks[t], D.HOOKS.one[t]]; }
  function voLines() { var pts = pointsOf(); return [openers()[openerAt()]].concat(pts.length ? pts : D.TEACH.asks[teachAt()], [D.HOOKS.close[closerAt()][1]]); }
  function voSeconds() { return Math.max(5, Math.round(voLines().join(' ').split(/\s+/).length / 2.4)); }
  function voText() { return voLines().join('\n'); }
  /* Her caption: her hook, her points as a short list, her close, and her business when her plan has its name. */
  function capText() {
    var name = planName(), pts = pointsOf(), l = voLines();
    return [l[0]].concat(pts.length ? [pts.map(function (p, k) { return (k + 1) + '. ' + p; }).join('\n')] : [], [l[l.length - 1] + (name ? ' ' + D.REEL.build[0].replace('{name}', function () { return name; }) : '')]).join('\n\n');
  }
  /* One line of a script, under the name of its part. Lessons 20 and 21 share it. */
  function scriptRow(label, text) { return '<div class="bp-vo"><small>' + label + '</small><p>' + esc(text) + '</p></div>'; }
  function openerStep(back) {
    var at = S().ans.opener ? openerAt() : -1;
    page(backBar() + '<h1>How will you open?</h1><p class="bp-m">' + (S().ans.teach ? 'Your topic from Lesson 18, three ways in.' : 'One topic, three ways in.') + ' Tap the one that sounds like you.</p>' + openers().map(function (x, k) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="opener" data-val="' + D.PICKS.opener[k] + '" aria-pressed="' + (at === k) + '"><b>' + esc(x) + '</b><small>' + D.HOOKS.kinds[k][0] + '. ' + D.HOOKS.kinds[k][1] + '</small></button>';
    }).join(''), '', false, back);
  }
  function shortStep(back, same) {
    var l = voLines(), pts = pointsOf(), n = l.length, at = closerAt(), story = S().done.indexOf('story') >= 0 || !!S().ans.leave;
    page(backBar() + '<h1>Keep it short</h1><p class="bp-m">' + (pts.length ? 'A hook, your own points, a close. About ' + voSeconds() + ' seconds out loud.' : 'A hook, three answers out loud, a close.') + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your script</p>' + l.map(function (x, k) {
        return scriptRow(k === 0 ? 'Hook' : k === n - 1 ? 'Close' : pts.length ? 'Point ' + k : 'Answer out loud', x);
      }).join('') + '<p class="bp-k bp-gap">How you close</p><div class="bp-chips is-wrap" role="group" aria-label="How you close">' + D.HOOKS.close.map(function (c, k) {
        return '<button type="button" data-bp="closer" data-val="' + c[0] + '" aria-pressed="' + (at === k) + '">' + c[1] + '</button>';
      }).join('') + '</div></div>' +
      '<button type="button" class="bp-ghost bp-gap" data-bp="copy-vo">Copy my script</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">Make it shorter</p>' + todo(D.HOOKS.cut) + '</div>' +
      (story ? '<div class="bp-card fl-card"><p class="bp-k">Your story, shorter</p><p class="bp-m">' + D.HOOKS.story + '</p><p class="bp-sign">' + esc(messageOf().line) + '</p></div>' : ''),
      btn('Now my caption', 'data-bp="next"'), false, back, same);
  }
  function captionStep(back) {
    page(backBar() + '<h1>Your caption</h1><p class="bp-m">The words under your post. Built from your hook, your points and your close.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your caption</p><p class="bp-sign" id="bp-capt">' + esc(capText()).replace(/\n/g, '<br>') + '</p></div>' +
      '<button type="button" class="bp-ghost bp-gap" data-bp="copy-capt">Copy my caption</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">What a caption does</p>' + todo(D.HOOKS.cap) + '</div>' +
      (S().done.indexOf('teach') >= 0 ? '<div class="bp-card fl-card"><p class="bp-k">It fits your carousel too</p><p class="bp-m">' + D.HOOKS.too + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Before you post</p>' + todo(careOf()) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.HOOKS.later.map(pathRow).join('') + '</div>',
      btn('Now record it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 21: her first 20 seconds, to one person ----------
     Every line of her script is built from an answer she already gave. She taps who she talks to and which of her
     strengths she says: both are picks (positions). Nothing is typed, recorded or kept. A line she has no answer
     for yet is left out, not made up. A founder who said she would rather not be on camera keeps her way through:
     the challenge starts on her voice, as it always has. */
  function talktoAt() { var n = D.PICKS.talkto.indexOf(S().ans.talkto); return n < 0 ? 0 : n; }
  function gifts() { return many('good').map(function (t) { return row(D.GOOD, t); }).filter(Boolean); }
  function bringAt() { var n = D.TALK.bring.indexOf(S().ans.bring); return n < 0 || n >= gifts().length ? 0 : n; }
  function talkTo() { var one = S().ans.who ? clientOf().one : ''; return D.TALK.to.map(function (t, k) { return k ? t[1] : one ? t[1].replace('{one}', function () { return one; }) : t[3]; }); }
  /* Her script, as [what the line is, the line]. */
  function talkRows() {
    var name = H().firstName(), g = gifts(), biz = planName(), told = S().done.indexOf('story') >= 0 || !!S().ans.leave;
    return [['Hello', name ? D.TALK.hi[0].replace('{name}', function () { return name; }) : D.TALK.hi[1]], ['Who it’s for', talkTo()[talktoAt()]],
      ['What you’re building', told ? messageOf().line : biz ? D.REEL.build[0].replace('{name}', function () { return biz; }) : D.REEL.build[1]]]
      .concat(g.length ? [['What you bring', g[bringAt()][1]]] : [], [['Goodbye', D.TALK.bye]]);
  }
  function talkLines() { return talkRows().map(function (r) { return r[1]; }); }
  function talkSeconds() { return Math.max(5, Math.round(talkLines().join(' ').split(/\s+/).length / 2.4)); }
  function tooneStep(back) {
    var at = S().ans.talkto ? talktoAt() : -1, met = !!S().ans.who, says = talkTo();
    page(backBar() + '<h1>Who are you talking to?</h1><p class="bp-m">Not a camera. One person. Tap who.</p>' + D.TALK.to.map(function (t, k) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="talkto" data-val="' + t[0] + '" aria-pressed="' + (at === k) + '"><b>' + esc(says[k]) + '</b><small>' + t[0] + '. ' + (k || met ? t[2] : t[4]) + '</small></button>';
    }).join(''), '', false, back);
  }
  function say20Step(back, same) {
    var g = gifts(), at = bringAt(), mine = !!S().ans.who || g.length > 0 || !!planName();
    page(backBar() + '<h1>Your 20 seconds</h1><p class="bp-m">' + (mine ? 'Built from what you already told us.' : 'A few short lines to start from.') + ' About ' + talkSeconds() + ' seconds out loud, so there’s room to breathe.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your script</p>' + talkRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') +
      (g.length > 1 ? '<p class="bp-k bp-gap">Pick the one you’ll say</p><div class="bp-chips is-wrap" role="group" aria-label="Pick the one you’ll say">' + g.map(function (x, k) {
        return '<button type="button" data-bp="bring" data-val="' + D.TALK.bring[k] + '" aria-pressed="' + (at === k) + '">' + x[0] + '</button>';
      }).join('') + '</div>' : g.length ? '' : '<p class="bp-m bp-gap">' + D.TALK.nogift + '</p>') + '</div>' +
      '<button type="button" class="bp-ghost bp-gap" data-bp="copy-talk">Copy my script</button>' +
      '<div class="bp-card fl-card"><p class="bp-k">Say it like you talk</p>' + todo(D.TALK.nat) + '</div>',
      btn('Now warm up', 'data-bp="next"'), false, back, same);
  }
  function warmStep(back) {
    var voiceOnly = A('cam') === 'I’d rather not', warm = D.TALK.warm, note = voiceOnly ? D.TALK.not : S().ans.afraid === D.AFRAID[0][0] ? D.TALK.fear : null;
    tick = 0;
    page(backBar() + '<h1>Set up, then warm up</h1><p class="bp-m">A short warm-up, to shake off the nerves. Tap Play and follow along.</p>' +
      '<div class="bp-phone is-me is-reel" id="bp-frame"><div class="bp-ticks">' + warm.map(function (x, k) { return '<i style="flex-grow:' + x[1] + '"' + (k ? '' : ' class="is-on"') + '></i>'; }).join('') + '</div><div id="bp-mid">' + midArt(voiceOnly ? 'voice' : 'video') + '</div><div class="bp-cp" id="bp-cp" aria-live="polite">' + warm[0][0] + '</div></div>' +
      '<button type="button" class="bp-ghost bp-playbtn" data-bp="play-warm" id="bp-play">Play my warm-up</button>' +
      (note ? '<div class="bp-card fl-card"><p class="bp-k">' + note[0] + '</p><p class="bp-m">' + note[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Set up</p>' + todo(voiceOnly ? D.TALK.setv : D.TALK.set) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Three takes</p>' + todo(D.TALK.takes) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.TALK.later.map(pathRow).join('') + '</div>',
      btn('Now record it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 22: her first week of posts ----------
     She taps how many posts a week she can keep, and the day she starts: both are picks (positions). The app lays
     what she already made on those days first (her slides, her Reel, her why, her voiceover), then the ideas she
     tapped in Lesson 16, then her other ideas. Her talking head of Lesson 21 was promised private, so it is never
     put in her week. Nothing is typed, posted or scheduled. The reminder is a calendar file made on her device,
     the way Lesson 04 makes one. */
  function paceAt() { var n = D.PICKS.pace.indexOf(S().ans.pace); return n < 0 ? 0 : n; }
  /* The day she starts: the one she tapped, or the day after her weekly time of Lesson 04, or Monday. */
  function startAt() { var a = S().ans, n = D.DAYS.indexOf(a.wstart), prep = D.DAYS.indexOf(a.day); return n >= 0 ? n : prep >= 0 ? (prep + 1) % 7 : 1; }
  function postDays() { var s = startAt(); return D.WEEK.pace[paceAt()][2].map(function (off) { return (s + off) % 7; }); }
  /* Everything she could post, in order. */
  function weekQueue() {
    var s = S(), all = ideasOf(), out = [], used = {};
    var made = function (id, line) { var m = D.WEEK.made[id]; out.push({ kind: m[0], line: line, from: m[1], ready: id === 'why' || chalDone(id) }); };
    var idea = function (x) { if (!x || used[x.id]) return; used[x.id] = 1; out.push({ kind: x.format[0], line: x.line, from: D.WEEK.idea + ' · ' + D.PILLARS[x.pillar][0], ready: false }); };
    if (s.done.indexOf('teach') >= 0) { made('teach', topicOf().line); used[D.PICKS.teach[teachAt()]] = 1; }
    if (s.done.indexOf('reel') >= 0) made('reel', sayOf());
    if (s.content.why) { made('why', all[0].line); used[all[0].id] = 1; }
    if (s.done.indexOf('hooks') >= 0) made('hooks', openers()[openerAt()]);
    many('top').forEach(function (id) { idea(all.find(function (x) { return x.id === id; })); });
    all.filter(function (x) { return x.mine; }).forEach(idea);
    all.forEach(idea);
    return out;
  }
  function weekRows() { var list = weekQueue(); return postDays().map(function (d, k) { var p = list[k]; return { day: D.DAYS[d], kind: p.kind, line: p.line, from: p.from, ready: p.ready }; }); }
  function weekText() {
    return 'MY FIRST WEEK\n\n' + weekRows().map(function (r) { return r.day.toUpperCase() + ' · ' + r.kind + '\n' + r.line + '\n' + r.from + ' · ' + D.WEEK.state[r.ready ? 0 : 1]; }).join('\n\n');
  }
  /* A reminder on each of her post days, every week, as an all-day event. */
  function weekFile() {
    var days = postDays(), codes = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], day = new Date(H().today() + 'T12:00:00');
    for (var i = 0; i < 7 && days.indexOf(day.getDay()) < 0; i++) day.setDate(day.getDate() + 1);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Medspa Milestone//Before You Are Ready//EN', 'BEGIN:VEVENT', 'UID:mm-my-post-days-' + stamp + '@medspamilestone.com', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + day.getFullYear() + p2(day.getMonth() + 1) + p2(day.getDate()), 'RRULE:FREQ=WEEKLY;BYDAY=' + days.slice().sort(function (x, y) { return x - y; }).map(function (d) { return codes[d]; }).join(','),
      'SUMMARY:Post day', 'DESCRIPTION:One post from my week. Small and steady.', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }
  function paceStep(back) {
    var at = S().ans.pace ? paceAt() : -1;
    page(backBar() + '<h1>How many can you keep?</h1><p class="bp-m">Think of a hard week. Could you still do it? Tap one.</p>' + D.WEEK.pace.map(function (p, k) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="pace" data-val="' + p[0] + '" aria-pressed="' + (at === k) + '"><b>' + p[0] + '</b><small>' + p[1] + '</small></button>';
    }).join(''), '', false, back);
  }
  function myweekStep(back, same) {
    var rows = weekRows(), n = rows.length, start = startAt(), after = weekQueue().slice(n, n + n);
    page(backBar() + '<h1>Your first week</h1><p class="bp-m">' + D.WEEK.pace[paceAt()][0] + '. What you already made goes first. Then your own ideas.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">The day you start</p><div class="bp-chips is-wrap" role="group" aria-label="The day you start">' + D.DAYS.map(function (d, k) {
        return '<button type="button" data-bp="wstart" data-val="' + d + '" aria-pressed="' + (start === k) + '" aria-label="' + d + '">' + D.WEEK.short[k] + '</button>';
      }).join('') + '</div></div>' +
      rows.map(function (r) { return '<div class="bp-card fl-card"><p class="bp-k">' + r.day + ' · ' + r.kind + '</p><p class="bp-say">' + esc(r.line) + '</p><p class="bp-m">' + r.from + ' <span class="bp-wkst' + (r.ready ? ' is-ready' : '') + '">' + D.WEEK.state[r.ready ? 0 : 1] + '</span></p></div>'; }).join('') +
      '<button type="button" class="bp-ghost bp-gap" data-bp="copy-week">Copy my week</button>' +
      (S().done.indexOf('talk') >= 0 ? '<div class="bp-card fl-card"><p class="bp-k">' + D.WEEK.priv[0] + '</p><p class="bp-m">' + D.WEEK.priv[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">The week after</p><p class="bp-m">Same days. Your next ideas are waiting.</p>' + after.map(function (p, k) { return '<div class="bp-ln"><span>' + (k + 1) + '</span><p>' + esc(p.line) + '</p></div>'; }).join('') + '</div>',
      btn('Make it stick', 'data-bp="next"'), false, back, same);
  }
  function stickStep(back) {
    var a = S().ans, days = postDays().map(function (d) { return D.DAYS[d]; }), list = days.slice(0, -1).join(', ') + ' and ' + days[days.length - 1];
    page(backBar() + '<h1>Make it stick</h1><p class="bp-m">Your post days are ' + list + '.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your sitting</p><p>' + (D.DAYS.indexOf(a.day) >= 0 ? D.WEEK.prep[0].replace('{day}', a.day) : D.WEEK.prep[1]) + '</p></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + D.WEEK.file[0] + '</p><p class="bp-m">' + D.WEEK.file[1] + '</p><button type="button" class="bp-ghost" data-bp="week-file">Add my post days to my calendar</button></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Keep it small</p>' + todo(D.WEEK.small) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.WEEK.later.map(pathRow).join('') + '</div>',
      btn('Now get it ready', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 24: what her brands ask before a first order, and one short message ----------
     Her brands are those of the products she kept in Lesson 23, read from her own collection. What each brand asks
     is the research library's sentence, word for word, with the page it was read on and the day. A brand the
     library has not read says so. She taps the brand she will message first and up to three questions: all picks
     (positions). The message is built from answers she already gave. Nothing is typed, and the app sends nothing:
     she copies it, or opens it in her own email. */
  function myBrands() {
    var known = H().knowledge.brands || [], seen = {}, out = [];
    keptAll().forEach(function (i) {
      var name = tidy(i.brandName), key = i.custom ? 'own:' + name.toLowerCase() : i.brand;
      if (!name || !key) return;
      if (seen[key]) { seen[key].n++; return; }
      var b = i.custom ? null : known.find(function (x) { return x.id === i.brand; });
      out.push(seen[key] = { name: name, n: 1, says: b && b.account ? b.account : '', page: b && /^https:\/\//.test(b.source || '') ? b.source : '', on: b && b.checkedOn ? b.checkedOn : '' });
    });
    return out.slice(0, D.REPS.which.length);
  }
  function repAt() { var n = D.REPS.which.indexOf(S().ans.rep); return n >= 0 && n < myBrands().length ? n : 0; }
  function repBrand() { return myBrands()[repAt()] || null; }
  function repAsks() { var list = many('rq').filter(function (x) { return D.REPS.asks.indexOf(x) >= 0; }); return list.length ? list : D.REPS.asks.slice(0, 2); }
  /* Who she is, in her own answers. A license is only said if she said she has one. */
  function repHello() {
    var name = H().firstName(), biz = planName(), pro = A('pro');
    var who = pro === 'Student' ? 'I’m studying for my license.' : licensed() ? 'I’m a licensed ' + lower(pro) + '.' : '';
    return (name ? 'I’m ' + name + '. ' : '') + (who ? who + ' ' : '') + 'I’m planning my own practice' + (biz ? ', ' + biz : '') + '.';
  }
  function repWhy() { var b = repBrand(); return b ? 'I’d like to learn about carrying ' + b.name + '.' : D.REPS.any; }
  function repRows() {
    var name = H().firstName();
    return [['Who you are', repHello()], ['Why you’re writing', repWhy()]].concat(repAsks().map(function (x, k) { return ['Question ' + (k + 1), x]; }), [['Thank you', 'Thank you' + (name ? ', ' + name : '') + '.']]);
  }
  function repText() {
    var name = H().firstName();
    return 'Hello,\n\n' + repHello() + ' ' + repWhy() + '\n\n' + repAsks().map(function (x, k) { return (k + 1) + '. ' + x; }).join('\n') + '\n\nThank you' + (name ? ',\n' + name : '.');
  }
  function repWords() { return '<div class="bp-card fl-card"><p class="bp-k">' + D.REPS.words[0] + '</p>' + D.REPS.words[1].map(function (x) { return scriptRow(x[0], x[1]); }).join('') + '</div>'; }
  function vendorStep(back) {
    var list = myBrands(), at = S().ans.rep ? repAt() : -1;
    if (!list.length) return page(backBar() + '<h1>' + D.REPS.none[0] + '</h1><p class="bp-m">' + D.REPS.none[1] + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Where you pick them</p>' + pathRow([23, 'm']) + '</div>' + repWords(), btn('Pick my questions', 'data-bp="next"'), false, back);
    page(backBar() + '<h1>What your brands ask</h1><p class="bp-m">From each brand’s own page, in plain words. Tap the one you’ll message first.</p>' + list.map(function (b, k) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="rep" data-val="' + D.REPS.which[k] + '" aria-pressed="' + (at === k) + '"><b>' + esc(b.name) + '</b><small>' + esc(b.says || D.REPS.unread) + (b.says && b.on ? ' Checked ' + niceDate(b.on) + '.' : '') + '</small></button>';
    }).join('') + repWords(), '', false, back);
  }
  function repqsStep(back) {
    var mine = many('rq');
    page(backBar() + '<h1>What do you want to know?</h1><p class="bp-m">Pick up to three. One is enough.</p>' + D.REPS.asks.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="rq" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('Write my message', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  function repnoteStep(back) {
    var b = repBrand(), fear = D.AFRAID.find(function (r) { return r[2] === 24; });
    page(backBar() + '<h1>Your message is ready.</h1><p class="bp-m">' + (b ? 'For ' + esc(b.name) + '. ' : '') + 'Short on purpose.</p>' +
      '<div class="bp-card fl-card">' + repRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<div class="bp-two"><button type="button" class="bp-ghost" data-bp="copy-rep">Copy it</button><a class="bp-ghost" href="mailto:?subject=' + encodeURIComponent(D.REPS.subject) + '&amp;body=' + encodeURIComponent(repText()) + '">Open my email</a></div>' +
      (b && b.says ? '<div class="bp-card fl-card"><p class="bp-k">What their page says</p><p>' + esc(b.says) + '</p><p class="bp-m">' + (b.on ? 'Checked ' + niceDate(b.on) + '. ' : '') + D.REPS.theirs + '</p>' +
        (b.page ? '<a class="bp-src" href="' + esc(b.page) + '" target="_blank" rel="noopener">Read it on their page</a>' : '') + '</div>' : '') +
      (fear && S().ans.afraid === fear[0] ? '<div class="bp-card fl-card"><p class="bp-k">' + D.REPS.fear[0] + '</p><p class="bp-m">' + D.REPS.fear[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Where to send it</p>' + todo(D.REPS.send) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">When they answer</p>' + todo(D.REPS.after) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.REPS.later.map(pathRow).join('') + '</div>',
      btn('Now send it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 25: what can wait, and her own reason for waiting ----------
     If her plan has an opening list (guide.shop), the lesson shows it: what can wait is the group her plan's own
     purchase queue sets for later, in its order, each with the plan's reason and the research library's sentence.
     If she has not picked her services yet, it shows the library's list for a facial room, by the library's own
     tiers. She taps the one she waits on, up to three reasons, and when she will look again: all picks
     (positions). No price is shown and nothing is typed. The lesson reads her plan and changes nothing in it. */
  var GEAR_TIERS = ['essential', 'recommended', 'optional', 'later'];
  function gearShop() { return H().guide().shop || {}; }
  function gearMine() { return (gearShop().needs || []).length > 0; }
  function gearDemo() { var d = D.GEAR.demo; return (H().knowledge.needs || []).filter(function (n) { return (n.services || []).indexOf(d.service) >= 0 && D.GEAR.ids.indexOf(n.id) >= 0 && GEAR_TIERS.indexOf(n.tier) >= 0; }); }
  function gearLater() { return ((gearShop().queue || {}).groups || {}).later || []; }
  function gearTotal() { return gearMine() ? (gearShop().queue || {}).count || 0 : gearDemo().length; }
  function gearList() {
    if (!gearMine()) return gearDemo().filter(function (n) { return n.tier === 'later'; }).map(function (n) { return { id: n.id, title: n.title, label: D.GEAR.tiers[n.tier], says: n.why || '', off: false }; });
    var needs = gearShop().needs;
    return gearLater().map(function (r) {
      var n = needs.find(function (x) { return x.id === r.id; });
      if (!n || D.GEAR.ids.indexOf(n.id) < 0) return null;
      var why = n.why || '', plan = r.why || '';
      return { id: n.id, title: n.title, label: n.tierLabel || '', says: why.indexOf(plan) === 0 ? why : plan + (why ? ' ' + why : ''),
        off: n.state === 'waits' || n.state === 'deferred' || (n.tier === 'later' && n.state === 'open') };
    }).filter(Boolean);
  }
  /* The rest of the list, under the tier names: her plan's own, or the library's for a facial room. */
  function gearRest() {
    var mine = gearMine(), needs = mine ? gearShop().needs : gearDemo(), out = [];
    var later = mine ? gearLater().map(function (r) { return r.id; }) : needs.filter(function (n) { return n.tier === 'later'; }).map(function (n) { return n.id; });
    needs.forEach(function (n) {
      var label = mine ? n.tierLabel : D.GEAR.tiers[n.tier];
      if (n.state === 'dropped' || later.indexOf(n.id) >= 0 || !label) return;
      var g = out.find(function (x) { return x.tier === n.tier; }); if (!g) out.push(g = { tier: n.tier, label: label, names: [] });
      g.names.push(n.title);
    });
    return out.sort(function (a, b) { return GEAR_TIERS.indexOf(a.tier) - GEAR_TIERS.indexOf(b.tier); });
  }
  function gearAt() { var id = S().ans.gear; return gearList().find(function (x) { return x.id === id; }) || null; }
  function gearWhys() { var list = many('gw').filter(function (x) { return D.GEAR.whys.indexOf(x) >= 0; }); return list.length ? list : D.GEAR.whys.slice(0, 1); }
  function gearRows() {
    var g = gearAt(), again = row(D.GEAR.again, S().ans.again);
    return [['What can wait', g ? g.title + '. Not yet.' : D.GEAR.any]].concat(gearWhys().map(function (x, k) { return [k ? 'And' : 'Why', x]; }), again ? [['When you’ll look again', again[1]]] : [], [['Your last line', D.GEAR.close]]);
  }
  function gearLines() { return gearRows().map(function (r) { return r[1]; }); }
  function gearRestCard() {
    var rest = gearRest(), mine = gearMine();
    return rest.length ? '<div class="bp-card fl-card"><p class="bp-k">' + (mine ? D.GEAR.rest : D.GEAR.demo.rest) + '</p>' + rest.map(function (g) { return scriptRow(esc(g.label) + ' · ' + g.names.length, g.names.join(', ')); }).join('') + (mine ? '' : '<p class="bp-m">' + D.GEAR.demo.own + '</p>') + '</div>' : '';
  }
  function canwaitStep(back) {
    var list = gearList(), total = gearTotal(), mine = gearMine(), at = S().ans.gear;
    if (!list.length) return page(backBar() + '<h1>' + D.GEAR.none[0] + '</h1><p class="bp-m">' + D.GEAR.none[1] + '</p>' + gearRestCard(), btn('Pick my reasons', 'data-bp="next"'), false, back);
    var lead = total > list.length ? (mine ? 'Of the ' + total + ' things on your opening list, ' + list.length + ' can wait.' : D.GEAR.demo.lead.replace('{n}', total).replace('{k}', list.length)) + ' ' : '';
    page(backBar() + '<h1>What can wait</h1><p class="bp-m">' + lead + 'Tap the one you’ll wait on.</p>' + list.map(function (x) {
      return '<button type="button" class="bp-opt is-idea" data-bp="pick-answer" data-key="gear" data-val="' + esc(x.id) + '" aria-pressed="' + (at === x.id) + '"><b>' + esc(x.title) + '</b><small>' + esc(x.says) + '</small></button>';
    }).join('') + gearRestCard(), '', false, back);
  }
  function gearwhyStep(back) {
    var mine = many('gw'), g = gearAt();
    page(backBar() + '<h1>Why are you waiting?</h1><p class="bp-m">' + (g ? esc(g.title) + '. ' : '') + 'Pick up to three. One is enough.</p>' + D.GEAR.whys.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="gw" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('Write my reason', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  function gearsayStep(back, same) {
    var g = gearAt(), mine = gearMine(), again = S().ans.again, fear = D.AFRAID.find(function (r) { return r[2] === 25; }), first = gearRest().find(function (x) { return x.tier === 'essential'; });
    page(backBar() + '<h1>Your reason, ready to say.</h1><p class="bp-m">Short on purpose. You’ll say it in your challenge.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">When will you look again?</p><div class="bp-chips is-wrap" role="group" aria-label="When you’ll look again">' + D.GEAR.again.map(function (x) {
        return '<button type="button" data-bp="again" data-val="' + esc(x[0]) + '" aria-pressed="' + (again === x[0]) + '">' + x[0] + '</button>';
      }).join('') + '</div></div>' +
      '<div class="bp-card fl-card">' + gearRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      (g ? '<div class="bp-card fl-card"><p class="bp-k">' + (mine ? 'What your plan says' : D.GEAR.demo.says) + '</p><p>' + esc(g.title) + (g.label ? ' · ' + esc(g.label) : '') + '</p><p class="bp-m">' + esc(g.says) + '</p>' + (g.off ? '<p class="bp-m">' + D.GEAR.off + '</p>' : '') + '</div>' : '') +
      (fear && S().ans.afraid === fear[0] ? '<div class="bp-card fl-card"><p class="bp-k">' + D.GEAR.fear[0] + '</p><p class="bp-m">' + D.GEAR.fear[1] + (first && g ? ' ' + D.GEAR.fear[mine ? 2 : 3] : '') + '</p>' + (first ? scriptRow('First to buy', first.names.join(', ')) : '') + (g ? scriptRow('Can wait', g.title) : '') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">' + D.GEAR.ask[0] + '</p>' + todo(D.GEAR.ask[1]) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.GEAR.later.map(pathRow).join('') + '</div>',
      btn('Now say it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 31: who helps her set up the business, her questions, and where her state files it ----------
     Who helps is her plan's own decision ("Who will help you set up the business?"): its options, what each is best
     for, the one her plan leans to and why are read from her plan, and her tap is saved with the engine's own
     G.choose(), the same write the app's decision sheet makes, so "Book a first call" lands on her road once.
     Every sentence about registering is the plan's own step "Register the business", and the link is the one her
     plan gives that step (her state's own page when her plan knows her state). Her questions are picks
     (positions). Nothing here says which structure is right: her adviser and her state do. Nothing is typed. */
  function curl(s) { return String(s || '').replace(/'/g, '’'); }
  function regDec() { return decisionOf(D.REG.id); }
  function regDef() { return (H().knowledge.decisions || []).find(function (x) { return x.id === D.REG.id; }) || null; }
  /* Who her plan says helps her: { id, label, adviser }, or null while the question is open. */
  function regWho() {
    var dec = regDec(), def = regDef(), c = dec && dec.chosen, o = c ? dec.options.find(function (x) { return x.id === c.option; }) : null;
    return !c ? null : o ? { id: o.id, label: o.label, adviser: true } : { id: 'other', label: curl((def && def.otherLabel) || ''), adviser: false };
  }
  /* The registration step as her plan gives it: its words, its wait and its link. */
  function regFile() {
    var st = stepOf(D.REG.file) || {}, r = null;
    try { r = (H().guide().roadmap.items || []).find(function (x) { return x.id === D.REG.file; }) || null; } catch (e) { r = null; }
    var href = (r && r.link) || st.link || '';
    return { how: curl((r && r.how) || st.how), why: curl((r && r.why) || st.why), wait: curl(((r && r.wait) || st.wait || {}).note), href: /^https:\/\//.test(href) ? href : '', label: curl((r && r.linkLabel) || st.linkLabel) };
  }
  /* The questions that fit: one about a fee is not asked of nobody. */
  function regAsks() { var who = regWho(), self = !!who && !who.adviser; return D.REG.asks.filter(function (x) { return !(self && x[1]); }).map(function (x) { return x[0]; }); }
  function regMine() { var ok = regAsks(), list = many('aq').filter(function (x) { return ok.indexOf(x) >= 0; }); return list.length ? list : ok.slice(0, 1); }
  function regRows() {
    var who = regWho(), name = planName();
    return [['What you’re doing', name ? D.REG.doing[0] + name + (/[.!?]$/.test(name) ? '' : '.') : D.REG.doing[1]],
      ['Who helps you', !who ? D.REG.who.open : who.adviser ? D.REG.who.adviser.replace('{who}', function () { return who.label; }) : who.label + '.'],
      ['What you learned', D.REG.learned]].concat(regMine().map(function (x, k) { return [k ? 'And' : 'Your first question', x]; }), [['Your last line', D.REG.close]]);
  }
  function regLines() { return regRows().map(function (r) { return r[1]; }); }
  /* One of her plan's own steps, as a row: done, open to tap, or simply on her road. */
  function roadRow(id) {
    var st = stepOf(id), done = isDone(id), can = planCan(id), inner = '<b>' + esc(st ? st.title : '') + '</b><span>' + (done ? '✓ Done' : can ? 'Open ›' : 'On your road') + '</span>';
    return can ? '<button type="button" class="bp-idea" data-bp="plan-step" data-id="' + esc(id) + '">' + inner + '</button>' : '<div class="bp-idea">' + inner + '</div>';
  }
  function reghelpStep(back, same) {
    var dec = regDec(), def = regDef(), c = dec && dec.chosen, who = regWho(), call = stepOf(D.REG.call), other = !!c && c.option === 'other';
    if (!dec) return page(backBar() + '<h1>Your plan has this one covered.</h1><p class="bp-m">Nothing to pick here. Next, your questions.</p>', btn('Next', 'data-bp="next"'), false, back, same);
    page(backBar() + '<h1>' + esc(dec.title) + '</h1><p class="bp-m">' + (who ? 'Your plan says: ' + esc(who.adviser ? lower(who.label) : who.label) + '. Keep it, or tap another.' : esc(curl((def && def.why) || 'Tap the one you lean toward. You can change it any time.'))) + '</p>' +
      dec.options.map(function (o) {
        var on = !!c && c.option === o.id;
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '" data-kind="' + esc(o.id) + '"><span><b>' + esc(o.label) + '</b><small>' + esc(o.bestIf || '') + '</small></span>' +
          (o.pick && dec.pickWhy ? '<p class="bp-k">' + esc(curl(dec.pickWhy)) + '</p>' : '') + ticks(o.points || []) +
          '<button type="button" class="bp-ghost" data-bp="reg-pick" data-id="' + esc(o.id) + '" aria-pressed="' + on + '">' + (on ? '✓ In your plan' : 'I’ll ask one') + '</button></div>';
      }).join('') +
      (def && def.otherLabel ? '<div class="bp-kind fl-card' + (other ? ' is-on' : '') + '" data-kind="other"><span><b>' + esc(curl(def.otherLabel)) + '</b></span>' +
        '<button type="button" class="bp-ghost" data-bp="reg-pick" data-id="other" aria-pressed="' + other + '">' + (other ? '✓ In your plan' : 'That’s me') + '</button></div>' : '') +
      (who ? '<p class="bp-m bp-gap" id="bp-reg-said">' + D.REG.said + (who.adviser && call && task(D.REG.call) ? D.REG.road.replace('{step}', esc(call.title)) : '') + '</p>' : ''),
      who || dec.status === 'settled' ? btn('Next', 'data-bp="next"') : link('I’m still deciding', 'data-bp="next"'), false, back, same);
  }
  function regqsStep(back) {
    var who = regWho(), ok = regAsks(), mine = many('aq').filter(function (x) { return ok.indexOf(x) >= 0; });
    page(backBar() + '<h1>What will you ask?</h1><p class="bp-m">' + (who && who.adviser ? esc(who.label) + '. ' : who ? D.REG.self + ' ' : '') + 'Pick up to three. One is enough.</p>' + ok.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="aq" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('Write my lines', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  function regsayStep(back, same) {
    var f = regFile(), name = planName(), nameWhy = curl((stepOf(D.NAME.step) || {}).why), who = regWho();
    var steps = (who && who.adviser && task(D.REG.call) ? [D.REG.call] : []).concat(task(D.REG.file) ? [D.REG.file] : []);
    page(backBar() + '<h1>What you’ve researched, ready to say.</h1><p class="bp-m">Short on purpose. You’ll say it in your challenge.</p>' +
      '<div class="bp-card fl-card">' + regRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      (f.how || f.why ? '<div class="bp-card fl-card"><p class="bp-k">Where it gets filed</p>' + (f.how ? '<p>' + esc(f.how) + '</p>' : '') + (f.why ? '<p class="bp-m">' + esc(f.why) + '</p>' : '') + (f.wait ? '<p class="bp-m">' + esc(f.wait) + '</p>' : '') +
        (f.href && f.label ? '<a class="bp-src" href="' + esc(f.href) + '" target="_blank" rel="noopener">' + esc(f.label) + '</a>' : '') + '</div>' : '') +
      (name ? '<div class="bp-card fl-card"><p class="bp-k">The name you’d register</p><p>' + esc(name) + '</p>' + (nameWhy ? '<p class="bp-m">' + esc(nameWhy) + '</p>' : '') + '</div>' : '') +
      (steps.length ? '<div class="bp-card fl-card"><h3>On your road</h3><p class="bp-m">Your plan keeps ' + (steps.length > 1 ? 'these steps' : 'this step') + ' for you.</p>' + steps.map(roadRow).join('') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + D.REG.later.map(pathRow).join('') + '</div>',
      btn('Now say it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 33: her business bank account, and a small weekly money routine ----------
     Why a business account, what to bring and what comes first are her plan's own steps ("Register the
     business", "Get your tax ID (EIN)", "Open a business bank account"), read on the screen with their own
     sentences. Her questions for the bank and where her numbers live are picks (positions). What the bank tells
     her goes in the plan's own step sheet, opened from her road: the lesson keeps no copy. Her routine sits in
     the weekly time she picked in Lesson 04, so she is asked once. What bookkeeping is for is the research
     library's own sentence. No bank and no tool is named, nothing is priced, nothing is typed, and the lesson
     writes nothing to her plan but her picks. */
  function bankRoad(id) { try { return (H().guide().roadmap.items || []).find(function (x) { return x.id === id; }) || null; } catch (e) { return null; } }
  /* One of the plan's steps as the lesson shows it: its title, and the plan's own sentence about it (key). */
  function bankFact(id, key) { var st = stepOf(id) || {}, r = bankRoad(id) || {}; return { title: curl(r.title || st.title), say: curl(r[key] || st[key]), done: isDone(id) }; }
  function bankAsks() { var list = many('bq').filter(function (x) { return D.BANK.asks.indexOf(x) >= 0; }); return list.length ? list : D.BANK.asks.slice(0, 1); }
  function bankText() { return bankAsks().join('\n'); }
  function numsOf() { return row(D.BANK.keep, S().ans.nums) || D.BANK.keep[D.BANK.keep.length - 1]; }
  function bankRows() {
    var b = D.BANK, day = D.DAYS.indexOf(S().ans.day) >= 0 ? S().ans.day : '';
    return [['When', day ? b.when[0].replace('{day}', day) : b.when[1]], ['Where', numsOf()[2]]].concat(b.does.map(function (x, k) { return [['One', 'Two', 'Three'][k], x]; }));
  }
  function bankopenStep(back) {
    var b = D.BANK, me = bankFact(b.step, 'why'), how = bankFact(b.step, 'how').say, pay = stepOf(b.pay);
    var order = b.first.map(function (id) { return bankFact(id, 'why'); }).filter(function (x) { return x.title; }).concat([{ title: me.title, say: how, done: me.done }]);
    page(backBar() + '<h1>' + esc(me.title) + '</h1><p class="bp-m">' + esc(me.say) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">What comes first</p>' + order.map(function (x, k) {
        return '<div class="bp-ln"><span>' + (x.done ? '✓' : k + 1) + '</span><p><b>' + esc(x.title) + '</b><small>' + esc(x.say) + '</small></p></div>';
      }).join('') + '</div>' +
      (pay ? '<div class="bp-card fl-card"><p class="bp-k">Where card payments land</p><p>' + esc(curl(pay.title)) + '</p><p class="bp-m">' + esc(curl([pay.how, pay.why].filter(Boolean).join(' '))) + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function bankqsStep(back) {
    var mine = many('bq').filter(function (x) { return D.BANK.asks.indexOf(x) >= 0; });
    page(backBar() + '<h1>What will you ask the bank?</h1><p class="bp-m">Pick up to three. One is enough.</p>' + D.BANK.asks.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="bq" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('See my questions', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  function bankaskStep(back, same) {
    var b = D.BANK, steps = b.first.concat([b.step]).filter(function (id) { return !!task(id); }), mine = stepOf(b.step);
    page(backBar() + '<h1>Your questions, ready for the bank.</h1><p class="bp-m">Take them with you, or send them first.</p>' +
      '<div class="bp-card fl-card">' + todo(bankAsks()) + '<button type="button" class="bp-ghost bp-gap" data-bp="copy-bank">Copy my questions</button></div>' +
      (steps.length ? '<div class="bp-card fl-card"><h3>On your road</h3><p class="bp-m">Your plan keeps ' + (steps.length > 1 ? 'these steps' : 'this step') + ' for you.</p>' + steps.map(roadRow).join('') +
        '<p class="bp-m bp-gap">' + b.theirs[0] + (mine && planCan(b.step) ? b.theirs[1].replace('{step}', function () { return esc(curl(mine.title)); }) : '') + '</p></div>' : '<p class="bp-m bp-center">' + b.theirs[0] + '</p>'),
      btn('Now your routine', 'data-bp="next"'), false, back, same);
  }
  function routineStep(back) {
    var b = D.BANK, a = S().ans, day = D.DAYS.indexOf(a.day) >= 0, need = (H().knowledge.needs || []).find(function (n) { return n.id === b.need; }) || null, who = regWho();
    page(backBar() + '<h1>Your money routine.</h1><p class="bp-m">Small on purpose. Once a week.</p>' +
      '<div class="bp-card fl-card">' + bankRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + (day ? '' : '<p class="bp-m bp-gap">' + b.find + '</p>') + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Keep it small</p>' + todo([numsOf()[1]].concat(b.small)) + '</div>' +
      (need ? '<div class="bp-card fl-card"><p class="bp-k">' + b.says + '</p><p>' + esc(curl(need.title)) + '</p><p class="bp-m">' + esc(curl(need.why)) + '</p></div>' : '') +
      '<p class="bp-m bp-center">' + b.acct[who && who.id === b.acctId ? 0 : 1] + '</p>' +
      (a.belief === b.belief[0] ? '<div class="bp-card fl-card"><p class="bp-k">' + b.belief[1] + '</p><p class="bp-m">' + b.belief[2] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + b.later.map(pathRow).join('') + '</div>',
      btn('Now start it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 34: her first insurance quotes ----------
     What to put in place is her plan's own list for her license: its records marked as insurance, with their
     own notes. The wait, what comes first and the Money line are the plan's own words. Who she can ask is the
     plan's own list for her profession, each with its own words, its own page and the day it was checked. Her
     questions are picks (positions), and her request is made from her license and her plan's records. The day
     she asked, what the insurer wants and what a policy costs a year are kept by the plan's own record sheet,
     opened from her road: the lesson keeps no copy. Nothing is priced, nothing is typed, nothing is sent, and
     the lesson writes nothing to her plan but her picks. */
  /* Her plan's insurance records, without any she set aside: [{ id, title, note, done }]. */
  function insList() {
    var g; try { g = H().guide(); } catch (e) { return []; }
    return (g.comply || []).filter(function (c) { var t = task(c.id); return !!c.insurance && !(t && t.skipped); }).map(function (c) { return { id: c.id, title: curl(c.title), note: curl(c.note), done: isDone(c.id) }; });
  }
  /* Who her plan says she can ask: the insurers for her profession, in the plan's order, with their own pages. */
  function insWho() {
    var g; try { g = H().guide(); } catch (e) { return []; }
    return (g.insurers || []).filter(function (i) { return !!i && !!i.name && /^https:\/\//.test(i.url || ''); });
  }
  /* The plan's own words around those records: the wait, what it puts before them, and its Money line. */
  function insPlan() {
    var list = insList(), all = H().knowledge.compliance || [], seen = {}, before = [], money = '';
    var def = all.find(function (c) { return list.length && c.id === list[0].id && c.wait; }) || all.find(function (c) { return c.insurance && c.wait; });
    list.forEach(function (x) {
      var t = task(x.id) || {};
      (t.before || []).forEach(function (b) { if (b && b.title && !seen[b.id]) { seen[b.id] = 1; before.push(b); } });
      if (!money && t.money && t.money[0]) money = curl(t.money[0].label);
    });
    return { wait: curl(def && def.wait ? def.wait.note : ''), before: before, money: money };
  }
  function insAsks() { var list = many('iq').filter(function (x) { return D.INS.asks.indexOf(x) >= 0; }); return list.length ? list : D.INS.asks.slice(0, 1); }
  /* Her first line: her license as her plan has it, and the records her plan lists, in her plan's words. */
  function insHello() {
    var n = D.INS, pro = licensed() ? A('pro').toLowerCase() : '', what = insList().map(function (x) { return lower(x.title); });
    var all = what.length > 2 ? what.slice(0, -1).join(', ') + ' and ' + what[what.length - 1] : what.join(' and ');
    return (pro ? n.hello[0].replace('{a}', /^[aeiou]/.test(pro) ? 'an' : 'a').replace('{role}', pro) : n.hello[1]) + ' ' + n.want[0].replace('{what}', function () { return all || n.want[1]; });
  }
  function insRows() { return [['Your request', insHello()]].concat(insAsks().map(function (x, k) { return [k ? 'And' : 'You ask', x]; }), [['Your last line', D.INS.bye + '.']]); }
  function insText() { var name = H().firstName(); return insHello() + '\n\n' + insAsks().join('\n') + '\n\n' + D.INS.bye + (name ? ',\n' + name : '.'); }
  /* One of her plan's records, as a row: where it stands in the plan's own words, and open to tap. named: before she
     has asked, the row shows the plan's own first label, not the word Open (Lesson 38). */
  function insRow(id, named) {
    var t = task(id), can = planCan(id), lab = function (k) { var s = ((t && t.stand) || []).find(function (x) { return x.id === k; }); return s ? curl(s.label) : ''; };
    var at = !t ? '' : t.state === 'done' ? '✓ ' + (lab('done') || 'Done') : t.state === 'waiting' && lab('wait') ? lab('wait') + (can ? ' ›' : '') : named && lab('none') ? lab('none') + (can ? ' ›' : '') : can ? 'Open ›' : 'On your road';
    var inner = '<b>' + esc(curl(t ? t.title : '')) + '</b><span>' + esc(at) + '</span>';
    return can ? '<button type="button" class="bp-idea" data-bp="plan-step" data-id="' + esc(id) + '">' + inner + '</button>' : '<div class="bp-idea">' + inner + '</div>';
  }
  function inswhatStep(back) {
    var n = D.INS, list = insList(), p = insPlan();
    page(backBar() + '<h1>The insurance in your plan.</h1><p class="bp-m">' + esc(p.wait) + '</p>' +
      (list.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.keep + '</p>' + list.map(function (x, k) {
        return '<div class="bp-ln"><span>' + (x.done ? '✓' : k + 1) + '</span><p><b>' + esc(x.title) + '</b><small>' + esc(x.note) + '</small></p></div>';
      }).join('') + '</div>' : '<div class="bp-card fl-card"><p class="bp-m">' + n.none + '</p></div>') +
      (p.before.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.first + '</p>' + p.before.map(function (x) { return (x.done ? ticks : todo)([curl(x.title)]); }).join('') + '</div>' : '') +
      (p.money ? '<div class="bp-card fl-card"><p class="bp-k">' + n.goes[0] + '</p><p>' + esc(p.money) + '</p><p class="bp-m">' + n.goes[1] + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function inswhoStep(back) {
    var n = D.INS, who = insWho();
    page(backBar() + '<h1>Who you can ask.</h1><p class="bp-m">' + (who.length ? n.lead + ' ' + n.two[who.length > 1 ? 0 : 1] : n.nolist) + '</p>' + who.map(function (i) {
      return '<a class="bp-row fl-card" href="' + esc(i.url) + '" target="_blank" rel="noopener noreferrer"><span><b>' + esc(curl(i.name)) + '</b><small>' + esc(curl(i.statement)) + (i.checkedOn ? ' Checked ' + niceDate(i.checkedOn) + '.' : '') + '</small></span><span aria-hidden="true">›</span></a>';
    }).join('') + '<p class="bp-m bp-center">' + n.theirs + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function insqsStep(back) {
    var mine = many('iq').filter(function (x) { return D.INS.asks.indexOf(x) >= 0; });
    page(backBar() + '<h1>What will you ask?</h1><p class="bp-m">Pick up to three. One is enough.</p>' + D.INS.asks.map(function (x) {
      return '<button type="button" class="bp-opt" data-bp="pick-many" data-key="iq" data-val="' + esc(x) + '" aria-pressed="' + (mine.indexOf(x) >= 0) + '">' + x + '</button>';
    }).join(''), btn('See my request', 'data-bp="next" id="bp-many"', !mine.length), false, back);
  }
  function insaskStep(back, same) {
    var n = D.INS, a = S().ans, list = insList().filter(function (x) { return !!task(x.id); }), open = list.filter(function (x) { return planCan(x.id); })[0], t = open ? task(open.id) : null;
    var lab = function (k) { var s = ((t && t.stand) || []).find(function (x) { return x.id === k; }); return s ? esc(curl(s.label)) : ''; };
    var svc = S().done.indexOf('lic') >= 0 && D.ASK_ABOUT.indexOf(a.svc) >= 0 ? a.svc.replace(/^[A-Z](?![A-Z])/, function (c) { return c.toLowerCase(); }) : '';
    page(backBar() + '<h1>Your request, ready to send.</h1><p class="bp-m">Send the same words to each one. Then you can compare.</p>' +
      '<div class="bp-card fl-card">' + insRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '<button type="button" class="bp-ghost bp-gap" data-bp="copy-ins">Copy my request</button></div>' +
      (svc ? '<div class="bp-card fl-card"><p class="bp-k">' + n.board[0] + '</p><p class="bp-m">' + n.board[1].replace('{svc}', function () { return esc(svc); }) + '</p></div>' : '') +
      (list.length ? '<div class="bp-card fl-card"><h3>On your road</h3><p class="bp-m">' + n.road[list.length > 1 ? 1 : 0] + '</p>' + list.map(function (x) { return insRow(x.id); }).join('') +
        (lab('wait') && lab('done') ? '<p class="bp-m bp-gap">' + n.road[2].replace('{wait}', function () { return lab('wait'); }) + ' ' + n.road[3].replace('{done}', function () { return lab('done'); }) + '</p>' : '') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now send it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 35: her first real room ----------
     The kinds of space are her plan's own decision (the one Lesson 06 saved her pick into), each with the plan's
     own line. What to look for is her plan's own room list: its rows, its count and its sentence. What to bring
     back is what her plan's visit step asks for. The room itself is recorded in the plan's own visit sheet,
     opened from her road: what it has and who shares it. The lesson reads her rooms back from her plan and keeps
     no copy. Nothing is asked twice, nothing is typed here, and the lesson writes nothing to her plan. */
  /* Her plan's room list: { count, rows, said, why }. Without that step on her road, the plan's own checks. */
  function tourList() {
    var t = task(D.TOUR.needs), v = t && t.views ? t.views[''] : null, st = stepOf(D.TOUR.needs), g = null;
    if (v && (v.rows || []).length) return { count: curl(v.count || ''), rows: v.rows.map(function (r) { return curl(r.name); }), said: curl((t.said && t.said.next) || ''), why: curl(t.ember || (st && st.why) || '') };
    try { g = H().guide(); } catch (e) { g = null; }
    return { count: '', rows: g && g.spaces ? (g.spaces.checks || []).map(function (c) { return curl(c.label); }) : [], said: '', why: curl((st && st.why) || '') };
  }
  /* The rooms her plan has on record, each in the plan's own line. The blank place for one more is not a room. */
  function tourRooms() {
    var t = task(D.TOUR.visit);
    return !t ? [] : (t.suites || []).filter(function (s) { return !s.blank; }).map(function (s) { var v = (t.views || {})[s.id]; return curl((v && v.line) || s.label); });
  }
  /* Her plan's visit step, as a row: how many rooms it holds, and open to tap. */
  function tourRow() {
    var id = D.TOUR.visit, t = task(id), can = planCan(id), n = tourRooms().length;
    var at = n ? n + ' on record' + (can ? ' ›' : '') : can ? 'Open ›' : t && t.state === 'done' ? '✓ Done' : 'On your road';
    var inner = '<b>' + esc(curl(t ? t.title : '')) + '</b><span>' + at + '</span>';
    return can ? '<button type="button" class="bp-idea" data-bp="plan-step" data-id="' + esc(id) + '">' + inner + '</button>' : '<div class="bp-idea">' + inner + '</div>';
  }
  function tourwantStep(back) {
    var n = D.TOUR, dec = spaceDec(), lean = leaning(), has = !!dec && dec.status === 'settled' && !lean, kinds = dec ? spaceKinds() : [], want = row(D.ROOM, S().ans.room), see = want ? n.see[D.ROOM.indexOf(want)] : '';
    page(backBar() + '<h1>What you’re looking for.</h1><p class="bp-m">' + (lean ? n.kind[0].replace('{kind}', function () { return esc(lower(lean.label)); }) : has ? n.kind[1] : n.kind[2]) + '</p>' +
      (kinds.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.kinds + '</p>' + kinds.map(function (k, i) {
        return '<div class="bp-ln"><span>' + (lean && lean.id === k.id ? '✓' : i + 1) + '</span><p><b>' + esc(k.label) + '</b><small>' + esc(k.bestIf) + '</small></p></div>';
      }).join('') + '</div>' : '') +
      (want && see ? '<div class="bp-card fl-card"><p class="bp-k">' + n.want[0] + '</p><p class="bp-say">' + esc(want[0]) + '</p><p class="bp-m">' + n.want[1] + ': ' + lower(see) + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function tourlookStep(back) {
    var n = D.TOUR, l = tourList();
    page(backBar() + '<h1>What to look for.</h1><p class="bp-m">' + esc(l.why) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(l.count || n.list) + '</p>' + todo(l.rows) + (l.said ? '<p class="bp-m bp-gap">' + esc(l.said) + '</p>' : '') + '</div>' +
      '<p class="bp-m bp-center">' + n.yes + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function tourbackStep(back) {
    var n = D.TOUR, t = task(n.visit), st = stepOf(n.visit), list = asks(n.visit).map(curl), why = curl((t && t.ember) || (st && st.why) || '');
    page(backBar() + '<h1>What to bring back.</h1><p class="bp-m">' + esc(why) + '</p>' +
      (list.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.from + '</p>' + todo(list) + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.keep[0] + '</p>' + ticks(n.keep.slice(1)) + '</div>', btn('Next', 'data-bp="next"'), false, back);
  }
  function tourroadStep(back, same) {
    var n = D.TOUR, t = task(n.visit), rooms = tourRooms(), pill = (t && t.pill) || null;
    page(backBar() + '<h1>Your first room, on record.</h1><p class="bp-m">' + n.road[0] + '</p>' +
      (t ? '<div class="bp-card fl-card"><h3>On your road</h3>' + tourRow() +
        (pill && pill.off && pill.on ? '<p class="bp-m bp-gap">' + n.road[1].replace('{off}', function () { return esc(curl(pill.off)); }).replace('{on}', function () { return esc(curl(pill.on)); }) + '</p>' : '') + '</div>' +
        '<div class="bp-card fl-card"><p class="bp-k">' + n.now + '</p>' + (rooms.length ? ticks(rooms) + (t.ember ? '<p class="bp-m bp-gap">' + esc(curl(t.ember)) + '</p>' : '') : '<p class="bp-m">' + n.none + '</p>') + '</div>' :
        '<div class="bp-card fl-card"><p class="bp-m">' + n.road[2] + '</p></div>') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now visit one', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 36: her questions for a landlord, said out loud ----------
     What to bring to the conversation is her plan's own list on its landlord step. What to ask about the rent is
     what her plan's rent step asks for, and where the answer goes is that step's own Money lines, by name. What
     comes before she signs is her plan's own steps and records, each opening the plan's own sheet from her road.
     Her lines are the plan's asks in her own voice, with her first name. Nothing is picked, nothing is typed,
     no amount is read, and the lesson writes nothing to her plan. */
  /* What her plan says to bring to the landlord: the list on the plan's own sheet, or the step's own asks. */
  function landList() {
    var t = task(D.LAND.ask), p = (t && t.plan) || {}, st = stepOf(D.LAND.ask) || {}, list = (p.list || []).length ? p.list : asks(D.LAND.ask);
    return { label: curl(p.listLabel || D.LAND.bring[0]), list: list.map(curl), why: curl((t && t.ember) || st.why || ''), how: curl(st.how || '') };
  }
  /* Her lines: hello, the plan's asks in her own voice, and what her plan asks for in writing. */
  function landRows() {
    var n = D.LAND, name = H().firstName(), qs = asks(n.ask).map(function (_, k) { return n.say[k]; }).filter(Boolean);
    return [['You say hello', name ? n.hello[0].replace('{name}', function () { return name; }) : n.hello[1]]].concat((qs.length ? qs : n.say).map(function (x, k) { return [k ? 'And' : 'You ask', x]; }), [['Your last line', n.close]]);
  }
  function landLines() { return landRows().map(function (r) { return r[1]; }); }
  /* A record of her plan as a row, with the plan's own note under it. Nothing when her plan does not hold it or she set it aside. */
  function landRec(id) {
    var c = null, t = task(id);
    try { c = (H().guide().comply || []).find(function (x) { return x.id === id; }) || null; } catch (e) { c = null; }
    return !c || !t || t.skipped ? '' : insRow(id) + (c.note ? '<p class="bp-m" style="margin:6px 2px 14px">' + esc(curl(c.note)) + '</p>' : '');
  }
  function landaskStep(back) {
    var l = landList();
    page(backBar() + '<h1>What your plan asks a landlord.</h1><p class="bp-m">' + esc(l.why) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(l.label) + '</p>' + todo(l.list) + '</div>' +
      (l.how ? '<p class="bp-m bp-center">' + esc(l.how) + '</p>' : ''), btn('Next', 'data-bp="next"'), false, back);
  }
  function landrentStep(back) {
    var n = D.LAND, t = task(n.incl), st = stepOf(n.incl) || {}, p = (t && t.plan) || {}, list = asks(n.incl).map(curl), lines = ((t && t.money) || []).map(function (m) { return curl(m.label); }).filter(Boolean);
    page(backBar() + '<h1>The rent, in writing.</h1><p class="bp-m">' + esc(curl((t && t.ember) || st.why || '')) + '</p>' +
      (list.length ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(p.listLabel || n.bring[1])) + '</p>' + todo(list) + '</div>' : '') +
      (lines.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.goes[0] + '</p>' + ticks(lines) + '<p class="bp-m bp-gap">' + n.goes[1] + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function landsignStep(back, same) {
    var n = D.LAND, t = task(n.review), st = stepOf(n.review) || {}, steps = [n.incl, n.ask, n.zone, n.review].filter(function (id) { return !!task(id); }), recs = landRec(n.proof) + landRec(n.room);
    page(backBar() + '<h1>Before you sign.</h1><p class="bp-m">' + esc(curl((t && t.ember) || st.why || '')) + '</p>' +
      (steps.length ? '<div class="bp-card fl-card"><h3>On your road</h3><p class="bp-m">' + n.road + '</p>' + steps.map(function (id) { return insRow(id); }).join('') + '</div>' : '') +
      (recs ? '<div class="bp-card fl-card"><p class="bp-k">' + n.may + '</p>' + recs + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function landsayStep(back) {
    page(backBar() + '<h1>Your questions, ready to say.</h1><p class="bp-m">Short on purpose. You’ll say them in your challenge.</p>' +
      '<div class="bp-card fl-card">' + landRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<p class="bp-m bp-center">' + D.LAND.calm + '</p>', btn('Now say it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 37: her room on one page ----------
     How it should feel is what she already said: what matters most in her room (Lesson 06), what will feel
     different with her (Lesson 09), her three words and her colors (Lesson 10). What goes in it is her plan's own
     list of room essentials, read from the plan's own sheet. How she will furnish it is the plan's own decision,
     and her tap is saved there, once. Measuring and marking what she owns are the plan's own steps, opened from
     her road. Nothing is typed, and no amount is read. */
  function drawDec() { return decisionOf(D.DRAW.id); }
  function drawDef() { return (H().knowledge.decisions || []).find(function (x) { return x.id === D.DRAW.id; }) || null; }
  /* Her plan's own list of what goes in the room: its rows, which she has, its count and its line. */
  function drawList() {
    var t = task(D.DRAW.own), v = t && t.views ? (t.views[t.target] || t.views['']) : null, st = stepOf(D.DRAW.own) || {};
    return { rows: ((v && v.rows) || []).map(function (r) { return { name: curl(r.name), on: !!r.on }; }), count: curl((v && v.count) || D.DRAW.list), line: curl((v && v.line) || ''), why: curl((t && t.ember) || st.why || '') };
  }
  function drawfeelStep(back) {
    var n = D.DRAW, b = boardOf(), want = row(D.ROOM, S().ans.room), diff = row(D.DIFF, S().ans.diff), mine = diff && diff[3] && diff[3][0] === 37 ? diff[1] : '';
    var has = !!want || !!mine || b.words.length > 0 || !!b.look;
    page(backBar() + '<h1>How your room should feel.</h1><p class="bp-m">' + (has ? n.lead[0] : n.lead[1]) + '</p>' +
      (want ? '<div class="bp-card fl-card"><p class="bp-k">' + n.from[0] + '</p><h3>' + esc(want[0]) + '</h3></div>' : '') +
      (mine ? '<div class="bp-card fl-card"><p class="bp-k">' + n.from[1] + '</p><h3>' + esc(mine) + '</h3></div>' : '') +
      (b.words.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.from[2] + '</p><h3>' + esc(b.words.join(' · ')) + '</h3></div>' : '') +
      (b.look ? '<div class="bp-card fl-card"><p class="bp-k">' + n.from[3] + '</p>' + swatches(b.colors) + '<p class="bp-m bp-gap">' + esc(curl(b.look.label)) + '</p></div>' : '') +
      (has ? '<p class="bp-m bp-center">' + n.use + '</p>' : ''), btn('Next', 'data-bp="next"'), false, back);
  }
  function drawlistStep(back) {
    var n = D.DRAW, l = drawList(), m = stepOf(n.measure) || {}, ask = asks(n.measure).map(curl);
    page(backBar() + '<h1>What goes in the room.</h1><p class="bp-m">' + esc(l.why) + '</p>' +
      (l.rows.length ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(l.count) + '</p>' + l.rows.map(function (r) { return r.on ? ticks([r.name]) : todo([r.name]); }).join('') + '</div>' : '') +
      (ask.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.size + '</p>' + todo(ask) + (m.why ? '<p class="bp-m bp-gap">' + esc(curl(m.why)) + '</p>' : '') + '</div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function drawbuyStep(back, same) {
    var n = D.DRAW, dec = drawDec(), def = drawDef(), c = dec && dec.chosen, other = !!c && c.option === 'other';
    if (!dec) return page(backBar() + '<h1>Your plan has your room covered.</h1><p class="bp-m">Nothing to pick here. Next, your road.</p>', btn('Next', 'data-bp="next"'), false, back, same);
    page(backBar() + '<h1>' + esc(curl(dec.title)) + '</h1><p class="bp-m">' + esc(curl((def && def.why) || n.still)) + '</p>' +
      dec.options.map(function (o) {
        var on = !!c && c.option === o.id;
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '" data-kind="' + esc(o.id) + '"><span><b>' + esc(curl(o.label)) + '</b><small>' + esc(curl(o.bestIf || '')) + '</small></span>' + ticks((o.points || []).map(curl)) +
          '<button type="button" class="bp-ghost" data-bp="room-pick" data-id="' + esc(o.id) + '" aria-pressed="' + on + '">' + (on ? n.pick[2] : n.pick[0]) + '</button></div>';
      }).join('') +
      (def && def.otherLabel ? '<div class="bp-kind fl-card' + (other ? ' is-on' : '') + '" data-kind="other"><span><b>' + esc(curl(def.otherLabel)) + '</b></span>' +
        '<button type="button" class="bp-ghost" data-bp="room-pick" data-id="other" aria-pressed="' + other + '">' + (other ? n.pick[2] : n.pick[1]) + '</button></div>' : '') +
      '<p class="bp-m bp-gap bp-center">' + (c ? n.said : n.still) + '</p>',
      c ? btn('Next', 'data-bp="next"') : link('I’m still deciding', 'data-bp="next"'), false, back, same);
  }
  function drawroadStep(back, same) {
    var n = D.DRAW, l = drawList(), ids = [n.measure, n.own].filter(function (id) { return !!task(id); }), ord = task(n.order), dec = drawDec(), c = dec && dec.chosen;
    /* When she says the room is already furnished, the plan's count of what is left to buy is not shown beside it. */
    var line = c && c.option === 'other' ? '' : l.line;
    page(backBar() + '<h1>Your room, on your road.</h1><p class="bp-m">' + n.road + '</p>' +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return roadRow(id); }).join('') +
        (ord ? '<p class="bp-m bp-gap">' + n.then.replace('{step}', function () { return esc(curl(ord.title)); }) + '</p>' : '') + '</div>' : '') +
      (c || line ? '<div class="bp-card fl-card"><p class="bp-k">' + n.now + '</p>' + ticks((c ? [curl(c.label)] : []).concat(line ? [line] : [])) + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now draw it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 38: what is still open ----------
     Her plan's own practice records, read as they are: the plan's name and note for each, where each one stands, and
     the plan's own count. She says where a record stands in the plan's own sheet, opened from her road, and the
     screen is drawn again from her plan when it closes. The lesson asks nothing twice, saves nothing of its own,
     links nowhere and reads no amount. Who confirms a record is her board, her insurer or her adviser: never us. */
  /* Her plan's records that are hers to keep, in the plan's order: [{ id, title, note, at }]. at is the plan's own stand id. */
  function fileList() {
    var g; try { g = H().guide(); } catch (e) { return []; }
    return (g.comply || []).filter(function (c) { var t = task(c.id); return !!t && !t.skipped && c.status !== 'na'; }).map(function (c) {
      var t = task(c.id); return { id: c.id, title: curl(c.title), note: curl(c.note), at: t.state === 'done' ? 'done' : t.state === 'waiting' ? 'wait' : 'none' };
    });
  }
  /* The plan's own count, in the app's own words: how many are on file, of how many. */
  function fileCount() {
    var s; try { s = H().guide().complySummary || {}; } catch (e) { s = {}; }
    return D.FILE.count.replace('{n}', s.onFile || 0).replace('{total}', s.total || 0);
  }
  /* How many records she set aside in her plan as not part of her setup. */
  function fileAside() { try { return (H().guide().comply || []).filter(function (c) { return c.status === 'na'; }).length; } catch (e) { return 0; } }
  /* The plan's own stands, under the plan's own labels, from the first record on her list: [{ id, label }]. */
  function fileStands() {
    var t = task((fileList()[0] || {}).id);
    return ((t && t.stand) || []).filter(function (s) { return !!s && !!s.label && !!D.FILE.means[s.id]; }).map(function (s) { return { id: s.id, label: curl(s.label) }; });
  }
  function filewhatStep(back) {
    var n = D.FILE, list = fileList(), done = S().done;
    page(backBar() + '<h1>What your plan keeps on file.</h1><p class="bp-m">' + n.lead + '</p>' +
      (list.length ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(fileCount()) + '</p>' + list.map(function (x) {
        var f = n.from[x.id], was = f && done.indexOf(f[0]) >= 0 ? f[1] : '', on = x.at === 'done';
        return '<div class="bp-ln' + (on ? '' : ' is-todo') + '"><span' + (on ? '>✓' : ' aria-hidden="true">') + '</span><p><b>' + esc(x.title) + '</b><small>' + esc(x.note) + '</small>' + (was ? '<small>' + was + '</small>' : '') + '</p></div>';
      }).join('') + '</div>' : '<div class="bp-card fl-card"><p class="bp-m">' + n.none + '</p></div>') +
      '<p class="bp-m bp-center">' + n.ready + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function filestandStep(back) {
    var n = D.FILE, st = fileStands();
    page(backBar() + '<h1>' + (st.length === 3 ? 'Three places a record can stand.' : 'Where a record can stand.') + '</h1><p class="bp-m">' + (st.length ? n.three : n.none) + '</p>' +
      st.map(function (s) { return '<div class="bp-card fl-card"><p class="bp-k">' + esc(s.label) + '</p><p>' + n.means[s.id] + '</p></div>'; }).join('') +
      '<p class="bp-m bp-center">' + n.aside + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function fileroadStep(back, same) {
    var n = D.FILE, list = fileList(), rank = { none: 0, wait: 1, done: 2 }, aside = fileAside();
    var rows = list.map(function (x, k) { return [x, k]; }).sort(function (a, b) { return rank[a[0].at] - rank[b[0].at] || a[1] - b[1]; }).map(function (r) { return r[0]; });
    var all = list.length > 0 && list.every(function (x) { return x.at === 'done'; });
    page(backBar() + '<h1>Where yours stand today.</h1><p class="bp-m">' + (list.length ? n.road : n.none) + '</p>' +
      (list.length ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(fileCount()) + '</p>' + rows.map(function (x) { return insRow(x.id, true); }).join('') +
        (all ? '<p class="bp-m bp-gap">' + n.all + '</p>' : '') + '</div>' : '') +
      (aside ? '<p class="bp-m bp-center">' + n.set[aside > 1 ? 1 : 0].replace('{n}', aside) + '</p>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now go through them', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 39: her booking tool ----------
     Which booking tool she will use is her plan's own decision. Its options, their points, their advertised prices
     and the day each was checked are read from her plan, in the same words as Lesson 13 and the app's own decision
     sheet, and her tap is saved with the engine's own G.choose(): the same write the app's decision sheet makes, so
     her road gets its steps and Money counts the price, once. What a booking tool does for her is her plan's own
     stack; what to ask before she pays is the plan's own first step. The lesson writes no price and names no tool
     of its own. The app opens no account and signs her up for nothing. */
  function bookDec() { return decisionOf(D.BOOK.id); }
  function bookDef() { return (H().knowledge.decisions || []).find(function (x) { return x.id === D.BOOK.id; }) || null; }
  /* What her plan's stack looks for from a booking tool: [{ label, by, today }]. by is the product that covers it, '' while it is open;
     today is the plan saying the tool she uses today already does it. */
  function bookJobs() {
    var g; try { g = H().guide(); } catch (e) { return []; }
    return (g.stack || []).filter(function (s) { return s.need === D.BOOK.need; }).map(function (s) { return { label: curl(s.label), by: (s.by || []).map(function (b) { return curl(b.name); }).join(' and '), today: s.status === 'today' }; });
  }
  /* What she noticed near her in Lesson 07 that this lesson answers: that row's own line, or ''. */
  function bookSaw() {
    var here = function (r) { return !!r && !!r[2] && r[2][0] === D.LESSONS.book.n; }, best = row(D.BEST, S().ans.best);
    var gap = many('gap').map(function (t) { return row(D.GAP, t); }).filter(here)[0];
    return gap ? gap[1] : here(best) ? best[1] : '';
  }
  /* What Money counts for her booking tool, once she has picked: the product's name, a month, and to start. Read from her plan, never typed here. */
  function bookCost() {
    var n = null; try { n = (H().guide().shop.needs || []).find(function (x) { return x.id === D.BOOK.need; }); } catch (e) { n = null; }
    var c = (n && n.cost) || {};
    return { name: n ? curl(n.name || '') : '', month: c.monthly > 0 ? c.monthly : 0, once: c.value > 0 ? c.value : 0 };
  }
  /* The steps her choice put on her road, in the guide's own order. Payments and forms are left to Lessons 40 and 42. */
  function bookSteps() {
    var dec = bookDec(), def = bookDef(), c = dec && dec.chosen, opt = c && def ? (def.options || []).find(function (o) { return o.id === c.option; }) : null;
    var list = !c || !def ? [] : opt ? opt.steps || [] : def.otherSteps || [];
    return list.filter(function (id) { return D.BOOK.skip.indexOf(id) < 0 && !!task(id); });
  }
  function bookjobsStep(back) {
    var n = D.BOOK, def = bookDef(), jobs = bookJobs(), saw = bookSaw();
    page(backBar() + '<h1>What a booking tool does for you.</h1><p class="bp-m">' + esc(curl((def && def.why) || '')) + '</p>' +
      (saw ? '<div class="bp-card fl-card"><p class="bp-k">' + n.saw + '</p><p>' + esc(saw) + '</p></div>' : '') +
      (jobs.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.jobs + '</p>' + jobs.map(function (j) {
        var has = !!j.by || j.today;
        return '<div class="bp-ln' + (has ? '' : ' is-todo') + '"><span' + (has ? '>✓' : ' aria-hidden="true">') + '</span><p><b>' + esc(j.label) + '</b><small>' + (j.by ? n.covered.replace('{name}', function () { return esc(j.by); }) : j.today ? n.today : n.open) + '</small></p></div>';
      }).join('') + '</div>' : '') +
      '<p class="bp-m bp-center">' + n.does + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function bookpickStep(back, same) {
    var h = H(), n = D.BOOK, dec = bookDec(), def = bookDef(), c = dec && dec.chosen, cost = bookCost(), other = !!c && c.option === 'other';
    if (!dec) return page(backBar() + '<h1>Your plan already has your booking tool.</h1><p class="bp-m">Nothing to pick here. Next, what to ask.</p>', btn('Next', 'data-bp="next"'), false, back, same);
    var counts = !c || !cost.month || !cost.name ? '' : n.counts[cost.once ? 1 : 0].replace('{month}', function () { return esc(h.money(cost.month)); }).replace('{once}', function () { return esc(h.money(cost.once)); }).replace('{name}', function () { return esc(cost.name); });
    page(backBar() + '<h1>' + esc(curl(dec.title)) + '</h1><p class="bp-m">' + (c ? 'Your plan says: ' + esc(curl(c.label)) + '. Keep it, or tap another.' : dec.status === 'settled' ? n.have : n.still) + '</p>' +
      dec.options.map(function (o) {
        var on = !!c && c.option === o.id;
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '" data-kind="' + esc(o.id) + '"><span><b>' + esc(curl(o.label)) + '</b><small>' + esc(curl(o.bestIf || '')) + '</small></span>' +
          (o.pick && dec.pickWhy ? '<p class="bp-k">' + esc(curl(dec.pickWhy)) + '</p>' : '') + ticks((o.points || []).map(curl)) +
          (o.price ? '<p class="bp-price"><b>' + esc(o.price) + '</b><small>Advertised price, checked ' + esc(h.fmt(o.priceCheckedOn, 'long')) + '. ' + (o.priceStale ? 'It needs checking again. ' : '') + 'Confirm before you pay.</small></p>' : '<p class="bp-m">Check today’s price on their site.</p>') +
          (o.link ? '<a class="bp-src" href="' + esc(o.link) + '" target="_blank" rel="noopener">' + esc(curl(o.linkLabel || 'See it')) + '</a>' : '') +
          '<button type="button" class="bp-ghost" data-bp="book-pick" data-id="' + esc(o.id) + '" aria-pressed="' + on + '">' + (on ? n.pick[1] : n.pick[0]) + '</button></div>';
      }).join('') +
      (def && def.otherLabel ? '<div class="bp-kind fl-card' + (other ? ' is-on' : '') + '" data-kind="other"><span><b>' + esc(curl(def.otherLabel)) + '</b></span>' +
        '<button type="button" class="bp-ghost" data-bp="book-pick" data-id="other" aria-pressed="' + other + '">' + (other ? n.pick[1] : n.pick[0]) + '</button></div>' : '') +
      (c ? '<p class="bp-m bp-gap" id="bp-book-said">' + n.said + counts + '</p>' : ''),
      c || dec.status === 'settled' ? btn('Next', 'data-bp="next"') : link('I’m still deciding', 'data-bp="next"'), false, back, same);
  }
  function bookaskStep(back, same) {
    var n = D.BOOK, st = stepOf(n.start) || {}, ask = asks(n.start).map(curl), rec = landRec(n.rec);
    page(backBar() + '<h1>Before you sign up.</h1><p class="bp-m">' + esc(curl(st.why || '')) + '</p>' +
      (ask.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.ask + '</p>' + todo(ask) + (st.how ? '<p class="bp-m bp-gap">' + esc(curl(st.how)) + '</p>' : '') + '</div>' : '') +
      (rec ? '<div class="bp-card fl-card"><p class="bp-k">' + n.keeps + '</p>' + rec + '</div>' : '') +
      '<p class="bp-m bp-center">' + n.mail + '</p>',
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function bookroadStep(back, same) {
    var n = D.BOOK, dec = bookDec(), c = dec && dec.chosen, mine = bookSteps(), ids = mine.concat([n.page, n.sign].filter(function (id) { return mine.indexOf(id) < 0 && !!task(id); }));
    var got = bookJobs().filter(function (j) { return !!j.by; }).map(function (j) { return j.label; }), line = c ? n.rest : dec && dec.status !== 'settled' ? n.none : '';
    page(backBar() + '<h1>Your booking page, on your road.</h1><p class="bp-m">' + n.road + '</p>' +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return roadRow(id); }).join('') +
        (line ? '<p class="bp-m bp-gap">' + line + '</p>' : '') + '</div>' : '') +
      (c ? '<div class="bp-card fl-card"><p class="bp-k">' + n.now + '</p>' + ticks([curl(c.label)].concat(got)) + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now try it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 40: getting ready to take a card ----------
     Her plan already has the step for payments. Its name, its reason, its how-to, its asks, the steps that come first
     and its note about waiting are read from the guide. Where it stands is said in the plan's own sheet, opened
     from her road, under the plan's own labels. What her tool lists about fees is the library's own record for the
     product her plan counts, in the app's own words, with the day it was checked. The lesson types no rate and no
     fee, names no tool, saves nothing of its own and writes nothing to her plan. */
  /* The product her plan counts for her booking tool: { name, text, on, stale }, or null while there is none.
     text is the library's other costs for it, led in as the app's own product sheet leads them in. */
  function payTool() {
    var n = null; try { n = (H().guide().shop.needs || []).find(function (x) { return x.id === D.PAY.need; }); } catch (e) { n = null; }
    var p = n && n.product, r = p && p.record;
    if (!r) return null;
    var other = r.otherCosts ? curl(D.PAY.also + lower(r.otherCosts)) : '';
    return { name: curl(n.name || ''), text: other && !/[.!?]$/.test(other) ? other + '.' : other, on: r.checkedOn || '', stale: !!(p.price && p.price.stale) };
  }
  /* The steps her plan asks for before payments, as far as they are on her road. */
  function payAfter() { var st = stepOf(D.PAY.step); return ((st && st.after) || []).filter(function (id) { return !!task(id); }); }
  function payfirstStep(back, same) {
    var n = D.PAY, st = stepOf(n.step) || {}, first = payAfter(), dec = bookDec(), open = !!dec && !dec.chosen && dec.status !== 'settled', w = st.wait || {};
    page(backBar() + '<h1>Before you can take a card.</h1><p class="bp-m">' + n.lead[task(n.step) ? 0 : 1] + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(st.title || '')) + '</p><p>' + esc(curl(st.why || '')) + '</p>' + (st.how ? '<p class="bp-m">' + esc(curl(st.how)) + '</p>' : '') + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.first + '</p>' + first.map(function (id) { return roadRow(id); }).join('') +
        (open ? '<p class="bp-m bp-gap">' + n.tool + '</p>' : '') + (S().done.indexOf(n.from) >= 0 ? '<p class="bp-m bp-gap">' + n.bank + '</p>' : '') + '</div>' +
      (w.note ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(w.party || '')) + '</p><p>' + esc(curl(w.note)) + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function paycostStep(back) {
    var h = H(), n = D.PAY, t = payTool(), dec = bookDec(), open = !!dec && !dec.chosen && dec.status !== 'settled', ask = asks(n.step).map(curl);
    var named = function (s) { return s.replace('{name}', function () { return esc(t.name); }); };
    var says = t && t.text ? '<p class="bp-k">' + named(n.lists) + '</p><p>' + esc(t.text) + '</p>' +
        (t.on ? '<p class="bp-m">' + n.checked[t.stale ? 1 : 0].replace('{date}', function () { return esc(h.fmt(t.on, 'long')); }) + '</p>' : '')
      : '<p class="bp-m">' + (t ? named(n.nolist) : open ? n.pick : n.own) + '</p>';
    page(backBar() + '<h1>What a card payment costs you.</h1><p class="bp-m">' + n.know + '</p>' +
      '<div class="bp-card fl-card" id="bp-pay-tool">' + says + '</div>' +
      (ask.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.check + '</p>' + todo(ask) + '</div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function payroadStep(back, same) {
    var n = D.PAY, dec = bookDec(), ids = [n.step, n.test].filter(function (id) { return !!task(id); });
    page(backBar() + '<h1>Your first payment, on your road.</h1><p class="bp-m">' + (ids.length ? n.road : n.none[dec && dec.status === 'settled' ? 1 : 0]) + '</p>' +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return id === n.step ? insRow(id, true) : roadRow(id); }).join('') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now try it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 41: her one page ----------
     Her plan already has the step for her page. Its name, its reason, its how-to and its asks are read from the
     guide, and whether a tool covers the job is read from the plan's stack, in the words Lesson 39 uses. What her
     page says is what she already made in earlier lessons, read where each lesson keeps it: her plan's name, her
     one line, her bio, the web address in her plan, her colors. The preview is the profile card of Lesson 15. The
     lesson publishes nothing, looks nothing up, saves nothing of its own and writes nothing to her plan. */
  /* The stack job her page answers, as her plan has it: { label, by, today }, or null. */
  function siteJob() {
    var s = null; try { s = (H().guide().stack || []).find(function (x) { return x.id === D.SITE.job; }); } catch (e) { s = null; }
    return s ? { label: curl(s.label), by: (s.by || []).map(function (b) { return curl(b.name); }).join(' and '), today: s.status === 'today' } : null;
  }
  function sitewhyStep(back) {
    var n = D.SITE, st = stepOf(n.step) || {}, j = siteJob(), has = !!j && (!!j.by || j.today), ask = asks(n.step).map(curl);
    page(backBar() + '<h1>What your page is for.</h1><p class="bp-m">' + esc(curl(st.why || '')) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(st.title || '')) + '</p><p>' + esc(curl(st.how || '')) + '</p>' +
        (j ? '<div class="bp-ln' + (has ? '' : ' is-todo') + '"><span' + (has ? '>✓' : ' aria-hidden="true">') + '</span><p><b>' + esc(j.label) + '</b><small>' +
          (j.by ? D.BOOK.covered.replace('{name}', function () { return esc(j.by); }) : j.today ? D.BOOK.today : D.BOOK.open) + '</small></p></div>' : '') + '</div>' +
      (ask.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.checks + '</p>' + todo(ask) + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.near + '</p>' + todo(n.find) + '</div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  function sitesayStep(back, same) {
    var n = D.SITE, k = kitOf(), me = tidy(H().firstName()), name = k.name || me, web = myWeb(), line = k.line;
    page(backBar() + '<h1>Your page, in your words.</h1><p class="bp-m">' + n.words[k.name && line ? 0 : 1] + '</p>' +
      '<div class="bp-prof fl-card" id="bp-site"><div class="bp-prof-top">' + designHtml(k, 1) + '<span><b>' + esc(name || n.parts.name) + '</b><small>' + esc(web || n.noweb) + '</small></span></div>' +
        '<p class="bp-prof-bio">' + (line ? esc(line) : bioHtml()) + '</p><small class="bp-prof-link">' + n.link + '</small></div>' +
      '<div class="bp-card fl-card"><h3>' + n.parts.name + '</h3>' + (name ? idea(name, 'copy-idea', 'Copy') : '') + (k.name ? '' : '<p class="bp-m">' + n.none.name[name ? 0 : 1] + '</p>') + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.parts.line + '</h3>' + (line ? idea(line, 'copy-idea', 'Copy') : '<p class="bp-m">' + n.none.line + '</p>') + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.parts.bio + '</h3><p class="bp-sign" id="bp-bio-out">' + bioHtml() + '</p><button type="button" class="bp-ghost" data-bp="copy-bio">Copy my bio</button></div>' +
      '<div class="bp-card fl-card"><h3>' + n.parts.web + '</h3>' + (web ? idea(web, 'copy-idea', 'Copy') + '<p class="bp-m">' + n.from + '</p>' : '<p class="bp-m">' + n.none.web + '</p>' + (task(D.WEB.pick) ? roadRow(D.WEB.pick) : '')) + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.parts.colors + '</h3>' + (k.four ? swatches(k.colors) + '<p class="bp-m">' + n.from + '</p>' : '<p class="bp-m">' + n.none.colors + '</p>') + '</div>',
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function siteroadStep(back, same) {
    var n = D.SITE, ids = [D.WEB.pick, D.WEB.buy, n.step, n.look].filter(function (id) { return !!task(id); });
    page(backBar() + '<h1>Your page, on your road.</h1>' + (ids.length ? '<p class="bp-m">' + n.road + '</p>' : '') +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return roadRow(id); }).join('') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now try it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 42: her first inquiry ----------
     Her plan already holds the policy question, the forms step, the privacy step for her email and her signature
     step. Their words are read from the guide. Where the policy stands is read from her plan, and so is where her
     business email lives. Her reply is made from her plan's name and her own name. The lesson sends nothing, picks
     nothing for her, saves nothing of its own and writes nothing to her plan: the plan's own sheets do the saving. */
  function replyDef() { return (H().knowledge.decisions || []).find(function (x) { return x.id === D.REPLY.rule; }) || null; }
  /* Her reply as rows, [label, line]. Her plan's name goes in the first line when it has one. */
  function replyRows() {
    var n = D.REPLY, name = planName();
    return [[n.first, name ? n.hi[0] + name + (/[.!?]$/.test(name) ? '' : '.') : n.hi[1]]].concat(n.rows);
  }
  function replyLines() { return replyRows().map(function (r) { return r[1]; }); }
  /* The same reply to send in writing, signed with only what her plan knows: her own name and her plan's name. */
  function replyText() { var sign = [tidy(H().firstName()), planName()].filter(Boolean); return replyLines().join('\n') + (sign.length ? '\n\n' + sign.join('\n') : ''); }
  function replyruleStep(back) {
    var n = D.REPLY, def = replyDef() || {}, dec = decisionOf(n.rule), c = dec && dec.chosen, other = !!c && c.option === 'other';
    page(backBar() + '<h1>' + esc(curl(def.title || n.title)) + '</h1><p class="bp-m">' + esc(curl(def.why || '')) + '</p>' +
      ((def.options || []).length ? '<p class="bp-k">' + n.opts + '</p>' : '') +
      (def.options || []).map(function (o) {
        var on = !!c && c.option === o.id;
        return '<div class="bp-kind fl-card' + (on ? ' is-on' : '') + '"><span><b>' + esc(curl(o.label)) + '</b><small>' + esc(curl(o.bestIf || '')) + '</small></span>' + (on ? '<p class="bp-k">' + n.mine + '</p>' : '') + '</div>';
      }).join('') +
      (def.otherLabel ? '<div class="bp-kind fl-card' + (other ? ' is-on' : '') + '"><span><b>' + esc(curl(def.otherLabel)) + '</b></span>' + (other ? '<p class="bp-k">' + n.mine + '</p>' : '') + '</div>' : '') +
      (c ? '' : '<p class="bp-m bp-center" id="bp-rule">' + n.state[dec ? 0 : 1] + '</p>'),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function replyformStep(back) {
    var n = D.REPLY, f = stepOf(n.forms) || {}, p = stepOf(n.privacy) || {};
    page(backBar() + '<h1>Forms come before the visit.</h1><p class="bp-m">' + esc(curl(f.why || '')) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(f.title || '')) + '</p><p>' + esc(curl(f.how || '')) + '</p>' + todo(asks(n.forms).map(curl)) + '</div>' +
      (p.title && task(n.privacy) ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(p.title)) + '</p><p>' + esc(curl(p.how || '')) + '</p>' + todo(asks(n.privacy).map(curl)) + '</div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function replysayStep(back) {
    var n = D.REPLY, dec = mailDec(), c = dec && dec.chosen, text = replyText();
    page(backBar() + '<h1>Your first reply, in your words.</h1><p class="bp-m">Short and warm. You’ll say it in your challenge.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.writes + '</p><p class="bp-say">' + n.ask + '</p><p class="bp-m">' +
        (!c ? n.inbox[1] : c.option === 'other' ? n.inbox[2] : n.inbox[0].replace('{label}', function () { return esc(curl(c.label || '')); })) + '</p></div>' +
      '<div class="bp-card fl-card">' + replyRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.send + '</h3><p class="bp-sign" id="bp-reply">' + text.split('\n').map(esc).join('<br>') + '</p>' +
        '<button type="button" class="bp-ghost" data-bp="copy-idea" data-val="' + esc(text) + '">Copy my reply</button><p class="bp-m">' + n.add + '</p></div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  function replyroadStep(back, same) {
    var n = D.REPLY, ids = [n.rule, n.forms, n.privacy, n.sign].filter(function (id) { return !!task(id); });
    page(backBar() + '<h1>Policies and forms, on your road.</h1><p class="bp-m">' + n.road[ids.length ? 0 : 1] + '</p>' +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return id === n.rule ? insRow(id) : roadRow(id); }).join('') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now say it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 43: her hello to a local business ----------
     Her plan has no step for meeting a local business, so these screens are the program's own. Her hello is made
     from answers she already gave: who she is (Lesson 24's first line), her one line (Lesson 09) or the person she
     is for (Lesson 08), her own name and her plan's name. The web address is the one in her plan. The plan's step
     for the day she opens is read from the guide and shown as reading. The lesson sends nothing, picks nothing,
     saves nothing of its own and writes nothing to her plan. */
  /* Her hello as rows, [label, line]. */
  function localRows() {
    var n = D.LOCAL, line = kitOf().line;
    return [[n.labels[0], repHello()], [n.labels[1], line || (S().ans.who ? n.help[0].replace('{one}', function () { return clientOf().one; }) : n.help[1])]].concat(n.rows);
  }
  /* The same hello to send in writing, signed with only what her plan knows: her own name and her plan's name. */
  function localText() {
    var r = localRows().map(function (x) { return x[1]; }), sign = [tidy(H().firstName()), planName()].filter(Boolean);
    return D.LOCAL.hi + '\n\n' + r[0] + ' ' + r[1] + '\n\n' + r.slice(2, -1).join(' ') + '\n\n' + r[r.length - 1] + (sign.length ? '\n\n' + sign.join('\n') : '');
  }
  function localwhoStep(back) {
    var n = D.LOCAL, a = S().ans, at = a.where ? D.PICKS.where.indexOf(a.where) : -1;
    page(backBar() + '<h1>Who already sees your client?</h1><p class="bp-m">' + (a.who ? n.who[0].replace('{one}', function () { return esc(clientOf().one); }) : n.who[1]) + (n.where[at] ? ' ' + n.where[at] : '') + '</p>' +
      '<p class="bp-k">' + n.kinds + '</p>' +
      n.places.map(function (x) { return '<div class="bp-kind fl-card"><span><b>' + x[0] + '</b><small>' + x[1] + '</small></span></div>'; }).join('') +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.tip[0] + '</p>' + todo(n.tip.slice(1)) + '</div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  function localsayStep(back) {
    var n = D.LOCAL, text = localText(), web = myWeb(), hard = D.HARD.find(function (r) { return r[1].some(function (p) { return p[0] === 43; }); });
    page(backBar() + '<h1>Your hello, in your words.</h1><p class="bp-m">Short on purpose. Send it, or say it out loud.</p>' +
      '<div class="bp-card fl-card">' + localRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.send + '</h3><p class="bp-sign" id="bp-hello">' + text.split('\n').map(esc).join('<br>') + '</p>' +
        '<button type="button" class="bp-ghost" data-bp="copy-idea" data-val="' + esc(text) + '">Copy my hello</button><p class="bp-m">' + n.add + '</p></div>' +
      '<div class="bp-card fl-card"><h3>' + n.web[0] + '</h3>' + (web ? idea(web, 'copy-idea', 'Copy') + '<p class="bp-m">' + n.web[1] + '</p>' : '<p class="bp-m">' + n.web[2] + '</p>') + '</div>' +
      (hard && S().ans.hard === hard[0] ? '<div class="bp-card fl-card"><p class="bp-k">' + n.fear[0] + '</p><p class="bp-m">' + n.fear[1] + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function localwayStep(back) {
    var n = D.LOCAL, st = stepOf(n.tell);
    page(backBar() + '<h1>Say it your way.</h1><p class="bp-m">A message or a visit. Both count.</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.walk[0] + '</p>' + todo(n.walk[1]) + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.after[0] + '</p>' + todo(n.after[1]) + '</div>' +
      (st && task(n.tell) ? '<div class="bp-card fl-card"><p class="bp-k">' + n.open[0] + '</p><h3>' + esc(curl(st.title || '')) + '</h3><p>' + esc(curl(st.why || '')) + '</p><p class="bp-m">' + n.open[1] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now say hello', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 44: one visit, start to finish ----------
     Her plan already holds the rehearsal step, the test booking step and the step for her first day. Their words
     are read from the guide. The stops of the visit are challenges she met in earlier lessons, named as her path
     names them, each with whether she did it. What brings people back is what she said in Lessons 07 and 09, in
     the words those lessons keep. The lesson picks nothing, saves nothing of its own and writes nothing to her
     plan: the plan's own sheets do the saving. */
  /* One line for a challenge of an earlier lesson: a label, the challenge as her path names it, its module, and
     whether she did it. A tick only when she did. Lessons 44 and 45 show it. */
  function metRow(label, id, words) {
    var l = D.LESSONS[id], did = chalDone(id);
    return '<div class="bp-ln' + (did ? '' : ' is-todo') + '"><span' + (did ? '>✓' : ' aria-hidden="true">') + '</span><p><b>' + label + '</b><small>' + D.moduleAt(l.n)[1] + '&nbsp;· Lesson&nbsp;' + pad(l.n) + '&nbsp;· ' + words[did ? 0 : 1] + '</small></p></div>';
  }
  function visitmapStep(back) {
    var n = D.VISIT, st = stepOf(n.test) || {}, ask = asks(n.test).map(curl);
    page(backBar() + '<h1>One visit, start to finish.</h1><p class="bp-m">' + esc(curl(st.why || '')) + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(st.title || '')) + '</p><p>' + esc(curl(st.how || '')) + '</p></div>' +
      '<div class="bp-card fl-card"><h3>' + n.stopsAt + '</h3>' + n.stops.map(function (x) { return metRow(x[0], x[1], n.did); }).join('') + '</div>' +
      (ask.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.checks + '</p>' + todo(ask) + '</div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function visitbackStep(back) {
    var n = D.VISIT, a = S().ans, best = row(D.BEST, a.best), gaps = many('gap').map(function (t) { return row(D.GAP, t); }).filter(Boolean), diff = row(D.DIFF, a.diff);
    page(backBar() + '<h1>What brings them back.</h1><p class="bp-m">' + n.lead[best || gaps.length || diff ? 0 : 1] + '</p>' +
      (best ? '<div class="bp-card fl-card"><p class="bp-k">' + n.back[0] + '</p><p>' + best[1] + '</p></div>' : '') +
      (gaps.length ? '<div class="bp-card fl-card"><p class="bp-k">' + n.back[1] + '</p>' + gaps.map(function (g) { return '<p>' + g[1] + '</p>'; }).join('') + '</div>' : '') +
      (diff ? '<div class="bp-card fl-card"><p class="bp-k">' + n.back[2] + '</p><p class="bp-say">“' + diff[1] + '”</p><p class="bp-k">' + n.back[3] + '</p><p>' + diff[2] + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.keep[0] + '</p>' + todo(n.keep[1]) + '</div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  function visitroadStep(back, same) {
    var n = D.VISIT, ids = [n.book, n.test, n.soft].filter(function (id) { return !!task(id); });
    page(backBar() + '<h1>Your rehearsal, on your road.</h1><p class="bp-m">' + n.road[ids.length ? 0 : 1] + '</p>' +
      (ids.length ? '<div class="bp-card fl-card"><h3>On your road</h3>' + ids.map(function (id) { return roadRow(id); }).join('') + '</div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now walk it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 45: tell people before she opens ----------
     Her plan holds the step for the day she opens and the step for a quiet first day. Their words are read from
     the guide. The plan has no waitlist step, so the list is hers to keep: the app keeps none. Her introduction is
     the first two rows of her hello from Lesson 43 (who she is, who she helps) and three short lines of ours. The
     places she can say it are challenges she met in earlier lessons, each with whether she did it. The lesson
     picks nothing, posts nothing, saves nothing of its own and writes nothing to her plan. */
  /* Her "opening soon" as rows, [label, line]. */
  function soonRows() { return localRows().slice(0, 2).concat(D.SOON.rows); }
  function soonLines() { return soonRows().map(function (r) { return r[1]; }); }
  /* The same words to post in writing. No goodbye and no signature: a post already carries her name. */
  function soonText() { var r = soonLines(); return r[0] + ' ' + r[1] + '\n\n' + r.slice(2, -1).join(' '); }
  function soonwhoStep(back) {
    var n = D.SOON;
    page(backBar() + '<h1>You already have places to say it.</h1><p class="bp-m">' + n.lead + '</p>' +
      '<div class="bp-card fl-card"><h3>' + n.firstAt + '</h3>' + n.first.map(function (x) { return metRow(x[0], x[1], n.did); }).join('') + '</div>' +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.list[0] + '</p>' + todo(n.list[1]) + '<p class="bp-m">' + n.mine + '</p></div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  function soonsayStep(back) {
    var n = D.SOON, text = soonText(), web = myWeb();
    page(backBar() + '<h1>Opening soon, in your words.</h1><p class="bp-m">Short on purpose. Post it, or say it out loud.</p>' +
      '<div class="bp-card fl-card">' + soonRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<div class="bp-card fl-card"><h3>' + n.post[0] + '</h3><p class="bp-sign" id="bp-soon">' + text.split('\n').map(esc).join('<br>') + '</p>' +
        '<button type="button" class="bp-ghost" data-bp="copy-idea" data-val="' + esc(text) + '">' + n.post[1] + '</button><p class="bp-m">' + n.post[2] + '</p></div>' +
      '<div class="bp-card fl-card"><h3>' + n.yes[0] + '</h3>' + idea(n.yes[1], 'copy-idea', 'Copy') + '<p class="bp-m">' + n.yes[2] + '</p></div>' +
      (web ? '<div class="bp-card fl-card"><h3>' + D.LOCAL.web[0] + '</h3>' + idea(web, 'copy-idea', 'Copy') + '<p class="bp-m">' + D.LOCAL.web[1] + '</p></div>' : ''),
      btn('Next', 'data-bp="next"'), false, back);
  }
  function soonroadStep(back, same) {
    var n = D.SOON, a = S().ans, st = stepOf(n.tell), ask = asks(n.tell).map(curl), on = !!task(n.soft);
    page(backBar() + '<h1>Your opening, on your road.</h1><p class="bp-m">' + n.road[on ? 0 : 1] + '</p>' +
      (on ? '<div class="bp-card fl-card"><h3>On your road</h3>' + roadRow(n.soft) + '</div>' : '') +
      (st && task(n.tell) ? '<div class="bp-card fl-card"><p class="bp-k">' + n.open[0] + '</p><h3>' + esc(curl(st.title || '')) + '</h3><p>' + esc(curl(st.why || '')) + '</p>' + todo(ask) + '<p class="bp-m">' + n.open[1] + '</p></div>' : '') +
      (a.pace && a.wstart ? '<div class="bp-card fl-card"><p class="bp-k">' + n.week[0] + '</p><p>' + n.week[1].replace('{pace}', function () { return lower(a.pace); }).replace('{day}', function () { return a.wstart; }) + '</p></div>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Now say it', 'data-bp="next"'), false, back, same);
  }

  /* ---------- Lesson 46: her whole plan in one place ----------
     The plan she presents is My Opening Binder, the one document the app already puts together from her plan. Its
     chapters, their lines, what is still to add, where each one stands and its closing note are the Binder's own,
     read word for word: the lesson counts nothing, totals nothing and calls nothing ready. What comes next is her
     plan's own next step and the plan's own steps before a first client, each opening the plan's own sheet. Her
     spoken plan is the first two rows of her hello (Lesson 43), what her Binder says she opens with, and two short
     lines of ours. The lesson picks nothing, types nothing, saves nothing of its own and writes nothing to her plan. */
  /* Her Opening Binder, drawn the way My Suite draws it (MMConnected.binder, suite-binder.js). As on My Suite and
     Today, that call first lets the engine bring her inventory record up to date, so a chapter says here what it
     says there. */
  function binderOf() { var ui = w.MMConnected; try { return ui && ui.binder ? ui.binder(H().guide()) : null; } catch (e) { return null; } }
  function binderPart(m, id) { return m ? (m.parts || []).find(function (x) { return x.id === id; }) || null : null; }
  /* What her Binder says she opens with, one name each. Nothing when her plan has not said. */
  function binderWith() {
    var p = binderPart(binderOf(), 'business'), l = p ? (p.lines || []).find(function (x) { return x.label === 'Opening with'; }) : null;
    return l ? String(l.value).split('; ').map(function (x) { return curl(x.trim()).replace(/^[A-Z](?![A-Z])/, function (c) { return c.toLowerCase(); }); }).filter(Boolean) : [];
  }
  /* Her plan out loud, as rows, [label, line]. */
  function binderRows() {
    var n = D.BINDER, svc = binderWith(), said = svc.length > 1 ? svc.slice(0, -1).join(', ') + ' and ' + svc[svc.length - 1] : svc[0];
    return localRows().slice(0, 2).concat(svc.length ? [[n.rows[0][0], n.rows[0][1].replace('{svc}', function () { return said; })]] : [], n.rows.slice(1));
  }
  function binderLines() { return binderRows().map(function (r) { return r[1]; }); }
  function binderwhereStep(back) {
    var n = D.BINDER, m = binderOf();
    page(backBar() + '<h1>Where your plan stands today.</h1><p class="bp-m">' + (m ? n.lead : n.none) + '</p>' +
      (m ? '<div class="bp-card fl-card"><p class="bp-k">' + esc(curl(m.title)) + '</p>' + (m.parts || []).map(function (p) {
        return '<div class="bp-ln"><span>' + esc(p.no) + '</span><p><b>' + esc(curl(p.title)) + '</b><small>' + esc(curl(p.state || p.about)) + '</small></p></div>';
      }).join('') + '</div>' : '') +
      '<p class="bp-m bp-center">' + n.not + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function binderplanStep(back) {
    var n = D.BINDER, m = binderOf(), parts = n.show.map(function (id) { return binderPart(m, id); }).filter(Boolean);
    page(backBar() + '<h1>Your plan, in a few lines.</h1><p class="bp-m">' + (parts.length ? n.plan[0] : n.none) + '</p>' +
      parts.map(function (p) {
        var open = (p.open || []).map(curl);
        return '<div class="bp-card fl-card"><h3>' + esc(curl(p.title)) + '</h3>' + (p.lines || []).map(function (l) { return scriptRow(esc(curl(l.label)), curl(l.value)); }).join('') +
          (open.length ? '<p class="bp-k bp-gap">' + n.plan[1] + '</p>' + todo(open) : '') + '</div>';
      }).join('') +
      (m && m.disclaimer ? '<p class="bp-m bp-center">' + esc(curl(m.disclaimer)) + '</p>' : '') +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.where[0] + '</p><p class="bp-m">' + n.where[1] + '</p></div>',
      btn('Next', 'data-bp="next"'), false, back);
  }
  /* Her plan's own next step, and the card that shows it: the plan's own row when the step has a sheet, its title
     when it has none. Lesson 47 shows the same card. */
  function planNext() { var nx = null; try { nx = H().guide().next || null; } catch (e) { nx = null; } return nx; }
  function nextCard(nx) {
    var n = D.BINDER;
    return nx && nx.title ? '<div class="bp-card fl-card"><h3>' + n.next[0] + '</h3>' + (task(nx.id) ? insRow(nx.id) : '<p><b>' + esc(curl(nx.title)) + '</b></p>') +
      '<p class="bp-m bp-gap">' + (nx.why ? esc(curl(nx.why)) + ' ' : '') + n.next[1] + '</p></div>' : '';
  }
  function bindernextStep(back, same) {
    var n = D.BINDER, nx = planNext(), tell = stepOf(n.tell);
    var ids = [n.ready, n.test, n.soft].filter(function (id) { return !!task(id) && !(nx && nx.id === id); });
    page(backBar() + '<h1>What comes next.</h1><p class="bp-m">' + n.road + '</p>' +
      nextCard(nx) +
      (ids.length ? '<div class="bp-card fl-card"><h3>' + n.week[0] + '</h3><p class="bp-m">' + n.week[1] + '</p>' + ids.map(function (id) { return roadRow(id); }).join('') +
        (tell && task(n.tell) ? '<p class="bp-m bp-gap">' + n.week[2].replace('{step}', function () { return esc(curl(tell.title || '')); }) + '</p>' : '') + '</div>' : '') +
      '<p class="bp-m bp-center">' + D.FILE.ready + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Your path uses it here</p>' + n.later.map(pathRow).join('') + '</div>',
      btn('Next', 'data-bp="next"'), false, back, same);
  }
  function bindersayStep(back) {
    page(backBar() + '<h1>Your plan, out loud.</h1><p class="bp-m">' + D.BINDER.say + '</p>' +
      '<div class="bp-card fl-card">' + binderRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>', btn('Now present it', 'data-bp="next"'), false, back);
  }

  /* ---------- Lesson 47: graduation ----------
     What the 90 days were for is the founder's own six sentences, each beside the module that teaches it. A row is
     ticked only when her path shows that module finished: the lesson counts nothing and scores nothing, and
     nothing has to be open, bought or signed. What comes next is her plan's own next step, in the card Lesson 46
     shows. Her Day 1 lines are Lesson 01's, read back. Today's are her plan out loud (Lesson 46) down to what she
     opens with, then two short lines of ours. The lesson picks nothing, types nothing, saves nothing of its own
     and writes nothing to her plan. */
  /* One sentence and the module that teaches it. The tick is her path's own: that module is in her finished list. */
  function gradRow(r) {
    var n = D.GRAD, id = D.PLAY[r[1]], did = !!id && S().done.indexOf(id) >= 0;
    return '<div class="bp-ln' + (did ? '' : ' is-todo') + '"><span' + (did ? '>✓' : ' aria-hidden="true">') + '</span><p><b>' + r[0] + '</b><small>' +
      n.from[did ? 0 : id ? 1 : 2].replace('{n}', pad(r[1])).replace('{t}', function () { return id ? D.LESSONS[id].t : ''; }) + '</small></p></div>';
  }
  /* Today's hello, as rows, [label, line]: her plan out loud without its two closing rows, then ours. */
  function gradRows() { return binderRows().slice(0, 1 - D.BINDER.rows.length).concat(D.GRAD.rows); }
  function gradLines() { return gradRows().map(function (r) { return r[1]; }); }
  function gradsayStep(back) {
    var n = D.GRAD;
    page(backBar() + '<h1>What the 90 days were for.</h1><p class="bp-m">' + n.lead + '</p>' +
      '<div class="bp-card fl-card">' + n.say.map(gradRow).join('') + '</div>' +
      '<p class="bp-m bp-center">' + n.free + '</p>', btn('Next', 'data-bp="next"'), false, back);
  }
  function gradnextStep(back, same) {
    var n = D.GRAD;
    page(backBar() + '<h1>After Day 90.</h1><p class="bp-m">' + n.next + '</p>' + nextCard(planNext()) +
      '<div class="bp-card fl-card"><p class="bp-k">' + n.keepAt + '</p>' + n.keep.map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>' +
      '<p class="bp-m bp-center">' + D.BINDER.not + '</p>', btn('Next', 'data-bp="next"'), false, back, same);
  }
  function gradthenStep(back) {
    var n = D.GRAD, s = S(), did = chalDone('intro'), day = dayNumber();
    page(backBar() + '<h1>Then and now.</h1><p class="bp-m">' + n.then + '</p>' +
      '<div class="bp-card fl-card"><p class="bp-k">Day 1' + (s.startedOn ? ' · ' + niceDate(s.startedOn) : '') + '</p><p>' + esc(introLines().join(' ')) + '</p>' +
      '<p class="bp-m">' + (did ? n.first[0].replace('{date}', function () { return niceDate(s.chal.intro.on); }) : n.first[1]) + '</p></div>' +
      '<div class="bp-card fl-card"><p class="bp-k">Today' + (day ? ' · Day ' + day : '') + '</p>' + gradRows().map(function (r) { return scriptRow(r[0], r[1]); }).join('') + '</div>',
      btn('Now record today’s', 'data-bp="next"'), false, back);
  }

  /* ---------- the confidence challenge: her words, a place to practice, and her own camera ---------- */
  /* ---------- Lesson 01's challenge, with Luis (Build 366) ----------
     The words are program-data.js DAY1. Which example she used is one tap (picks.d1say), so Lesson 47 reads back the
     lines she said. Nothing here records: she uses her phone's own recorder and keeps the file. */
  var d1At = 0;
  function d1Which() { var n = D.PICKS.d1say.indexOf(S().ans.d1say); return n < 0 ? 0 : n; }
  /* Her Day 1 lines (Lesson 01). Lesson 47 reads them back beside today's. */
  function introLines() {
    var name = H().firstName();
    return D.DAY1.tries[d1Which()].map(function (x) { return name ? x.replace('{name}', function () { return name; }) : x.replace('Hi, I’m {name}, and ', 'Hi. ').replace('Hi, I’m {name}', 'Hi'); });
  }
  function luisSign() { return '<p class="bp-note-sign">Luis</p>'; }
  function d1note(back) {
    luisPage('<p class="bp-note-from"><img src="/luis-files/luis-profile.webp" alt="" width="52" height="52"><span class="bp-k">A note from Luis</span></p><h1>' + D.DAY1.note[0] + '</h1>' +
      D.DAY1.note[1].map(function (x) { return '<p class="bp-note-p">' + x + '</p>'; }).join('') + luisSign(),
      btn('Let’s try it together →', 'data-bp="next"') + link('I’ll come back to this', 'data-bp="chal-later"'), back);
  }
  function d1luis(back) {
    var c = D.DAY1.clip;
    luisPage('<p class="bp-k">Luis goes first</p><h1>Let me go first.</h1><video class="bp-note-clip" src="' + esc(c.src) + '"' + (c.poster ? ' poster="' + esc(c.poster) + '"' : '') + ' controls playsinline preload="metadata" aria-label="Luis records his own first try"></video>' +
      (c.line ? '<p class="bp-note-p">' + esc(c.line) + '</p>' : ''), btn('Practice with me →', 'data-bp="next"') + link('Maybe later', 'data-bp="chal-later"'), back);
  }
  function d1how(back) {
    var shy = A('cam') === 'I’d rather not', ways = D.DAY1.ways;
    luisPage('<p class="bp-k">You choose</p><h1>Voice or camera?</h1><p class="bp-note-p">' + (shy ? 'You told us you’d rather not be on camera. Your voice is plenty.' : 'Both count. Pick the one that feels easier today.') + '</p>' +
      ways.map(function (x) { return '<button type="button" class="bp-note-way" data-bp="d1-way" data-id="' + x[0] + '">' + (x[0] === 'voice' ? MIC : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="M15.5 11l5.5-3v8l-5.5-3"/></svg>') + '<span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join(''),
      link('I’ll come back to this', 'data-bp="chal-later"'), back);
  }
  function d1try(back, same) {
    var ls = introLines(), lastOne = d1At >= ls.length - 1;
    luisPage('<p class="bp-k">Your turn</p><h1>' + (d1At ? 'And one more.' : 'Just one sentence.') + '</h1><p class="bp-note-p">Try saying this out loud. Nothing is recording.</p>' +
      '<blockquote class="bp-note-say" aria-live="polite">' + esc(ls[d1At]) + '</blockquote><svg class="bp-note-line" width="190" height="12" viewBox="0 0 190 12" fill="none" aria-hidden="true"><path d="M3 9C48 3 118 2 187 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '<p class="bp-note-dots" role="img" aria-label="Line ' + (d1At + 1) + ' of ' + ls.length + '">' + ls.map(function (_, k) { return '<i' + (k === d1At ? ' class="is-on"' : '') + '></i>'; }).join('') + '</p>',
      btn(lastOne ? 'I’m ready to record →' : 'Next line →', 'data-bp="' + (lastOne ? 'next' : 'd1-line') + '"') + (lastOne ? link('Start over', 'data-bp="d1-over"') : link('Try another example', 'data-bp="d1-other"')), back, same);
  }
  function d1rec(back) {
    var did = chalDone('intro'), way = did ? S().chal.intro.m : chalMode; if (way !== 'voice') way = 'video';
    luisPage('<p class="bp-k">Just for you</p><h1>Now say it for real.</h1><p class="bp-note-p">' + D.DAY1.rec[way] + '</p>' +
      '<div class="bp-note-card">' + introLines().map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>' +
      '<p class="bp-note-p">' + D.DAY1.oops + '</p><p class="bp-m">' + (did ? 'You did this on ' + niceDate(S().chal.intro.on) + '. ' : '') + 'It stays on your phone. This app doesn’t record or keep it.</p>',
      btn(did ? 'Keep going' : 'I recorded it ✓', 'data-bp="' + (did ? 'next' : 'd1-done') + '"') + (did ? '' : link('I’ll come back to this', 'data-bp="chal-later"')), back);
  }
  function d1finish(to) {
    var did = chalDone('intro'), way = did && S().chal.intro.m === 'voice' ? 'voice' : 'video';
    luisPage('<div class="bp-note-end' + (did ? ' is-lit' : '') + '">' + (did ? '<div class="bp-note-candle" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : '') +
      '<p class="bp-k">' + (did ? (dayNumber() === 1 ? 'Day 1' : 'Your first challenge') + ' · Complete' : 'Whenever you’re ready') + '</p><h1>' + (did ? 'You did it.' : 'No rush.') + '</h1><p class="bp-note-p">' + (did ? D.DAY1.keep[way] : D.DAY1.later) + '</p>' + luisSign() + '</div>',
      btn('Back to my plan' + (did ? ' ✓' : ''), to));
    layer.classList.add('is-end');
  }
  /* A spoken challenge with steps of its own: [step one, step two, the line about privacy, the line once it is done].
     Lesson 47 asks her to play her first recording only when her path shows she made one. */
  function ownHow() { return cur === 'grad' ? D.GRAD[chalDone('intro') ? 'how' : 'solo'] : null; }
  function challengeStep(back) {
    var l = D.LESSONS[cur], title = D.moduleAt(l.n)[1], photo = isPhoto(cur), clips = clipsOf(cur), done = chalDone(cur);
    var doing = D.DOING[cur] || null, own = ownHow(), fear = row(D.AFRAID, S().ans.afraid) || D.AFRAID[0], leanNow = cur === 'model' ? leaning() : null, want = row(D.ROOM, S().ans.room), person = cur === 'client' ? clientOf() : null;
    lines = cur === 'lic' ? ['Today I learned something about my license.', 'What I can offer depends on my state.', 'So I’m asking my board, in writing.'] :
      cur === 'self' ? ['Something I’m afraid to do: ' + lower(fear[0]) + '.', 'Saying it out loud makes it smaller.', 'My first small step: ' + lower(fear[1])] :
      cur === 'model' ? [leanNow ? 'My ideal place to work is ' + sayKind(leanNow) + '.' : 'I’m still choosing where I’ll work.'].concat(want ? [want[1]] : [], ['I’m not there yet. I’m learning what it takes.']) :
      cur === 'client' ? ['I want to help ' + person.one + '.', person.want, voice('What I’d tell {them}: ', person.she) + lower(person.stop[2])] :
      cur === 'talk' ? talkLines() :
      cur === 'gear' ? gearLines() :
      cur === 'reg' ? regLines() :
      cur === 'land' ? landLines() :
      cur === 'reply' ? replyLines() :
      cur === 'soon' ? soonLines() :
      cur === 'binder' ? binderLines() :
      cur === 'grad' ? gradLines() :
      cur === 'hooks' ? voLines() :
      clips ? clips.map(function (x, k) { return 'Clip ' + (k + 1) + '. ' + x; }) :
      photo ? [] : (draft || (draft = make())).lines;
    chalMode = done ? S().chal[cur].m : photo ? 'photo' : clips ? 'video' : cur === 'hooks' ? 'voice' : D.VOICE.indexOf(cur) >= 0 || A('cam') === 'I’d rather not' ? 'voice' : 'video';
    tick = 0;
    page(backBar() + '<p class="bp-k">Confidence challenge ' + l.n + ' of ' + D.TOTAL + '</p><h1>' + title + '</h1><p class="bp-m">' + D.HOW[cur] + (cur === 'self' ? ' Your path comes back to it in Lesson ' + pad(fear[2]) + '.' : '') + '</p>' +
      (photo || clips || cur === 'hooks' ? '' : '<div class="bp-tabs fl-segments" id="bp-modes">' + [['video', 'On camera'], ['voice', 'Voice only']].map(function (v) { return '<button type="button" data-bp="chal-mode" data-id="' + v[0] + '" aria-pressed="' + (chalMode === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div>') +
      '<div class="bp-phone is-me" id="bp-frame"><div class="bp-ticks">' + lines.map(function (_, k) { return '<i class="' + (k ? '' : 'is-on') + '"></i>'; }).join('') + '</div><div id="bp-mid">' + midArt(doing ? doing[5] : isMake(cur) ? 'design' : clips ? 'photo' : chalMode) + '</div><div class="bp-cp" id="bp-cp" aria-live="polite">' + esc(lines[0] || '') + '</div></div>' +
      '<ol class="bp-how"><li>' + (doing ? doing[1] : isMake(cur) ? 'Open Canva, or any design tool.' : photo ? 'Open your phone’s camera.' : clips ? 'See your three clips here.' : own ? own[0] : 'Practice your lines here, once.') + '</li><li>' + (doing ? doing[2] : isMake(cur) ? 'Make one square with your colors and your lettering. Save it to your phone.' : photo ? 'Take the photo. Keep it.' : clips ? 'Film each one with your phone’s own camera. Keep them.' : own ? own[1].replace('{tool}', function () { return '<span id="bp-tool">' + toolWord(chalMode) + '</span>'; }) : 'Record it with your phone’s own ' + '<span id="bp-tool">' + toolWord(chalMode) + '</span>. Keep it.') + '</li><li>Come back and tap I did it.</li></ol>' +
      '<p class="bp-m bp-center" id="bp-priv">' + (doing ? doing[3] : own ? own[2] : 'Private. It stays on your phone. This app doesn’t record or keep it.') + '</p>', ' ', true, back);
    chalFoot();
  }
  function toolWord(m) { return m === 'voice' ? 'voice recorder' : 'camera'; }
  function midArt(m) {
    return m === 'voice' ? '<div class="bp-wave">' + new Array(10).join('<i></i>') + '</div>' :
      m === 'mail' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="12" y="24" width="72" height="50" rx="8"/><path d="M14 31l34 24 34-24"/></svg>' :
      m === 'week' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="12" y="18" width="72" height="64" rx="8"/><path d="M12 36h72M30 10v14M66 10v14"/><circle cx="32" cy="52" r="3"/><circle cx="56" cy="52" r="3"/><circle cx="44" cy="68" r="3"/></svg>' :
      m === 'reel' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="26" y="8" width="44" height="80" rx="8"/><path d="M35 20h5M45.5 20h5M56 20h5"/><path d="M42 40v18l15-9z"/></svg>' :
      m === 'slides' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="12" y="14" width="50" height="66" rx="7"/><path d="M72 24h6a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H42"/><path d="M24 36h26M24 50h18"/></svg>' :
      m === 'list' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M32 26h44M32 48h44M32 70h44"/><circle cx="17" cy="26" r="3"/><circle cx="17" cy="48" r="3"/><circle cx="17" cy="70" r="3"/></svg>' :
      m === 'profile' ? '<svg class="bp-sil is-photo" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><circle cx="48" cy="28" r="18"/><path d="M20 66h56M32 82h32"/></svg>' :
      m === 'design' ? '<svg class="bp-sil is-photo" width="88" height="88" viewBox="0 0 88 88" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><rect x="8" y="8" width="72" height="72" rx="8"/><path d="M26 34h36M34 48h20"/><circle cx="44" cy="62" r="3"/></svg>' :
      m === 'photo' ? '<svg class="bp-sil is-photo" width="96" height="80" viewBox="0 0 96 80" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" aria-hidden="true"><path d="M8 22h18l6-10h32l6 10h18v50H8z"/><circle cx="48" cy="45" r="15"/></svg>' :
      '<svg class="bp-sil" width="120" height="130" viewBox="0 0 120 130" aria-hidden="true"><circle cx="60" cy="42" r="26" fill="currentColor"/><path d="M12 130c0-30 22-46 48-46s48 16 48 46z" fill="currentColor"/></svg>';
  }
  function chalFoot() {
    var done = chalDone(cur), photo = isPhoto(cur), clips = !!clipsOf(cur), last = idx === flow().length - 1;
    if (done) {
      var priv = q('#bp-priv'); if (priv) priv.textContent = 'Done on ' + niceDate(S().chal[cur].on) + '. ' + (D.DOING[cur] ? D.DOING[cur][4] : ownHow() ? ownHow()[3] : 'Keep the file. You’ll want it on Day 90.');
      return foot(btn(last ? 'Finish' : 'Keep going', 'data-bp="next"') + (photo ? '' : link(clips ? 'See the clips again' : 'Practice again', 'data-bp="practice"')));
    }
    foot(btn('I did it', 'data-bp="chal-done"') + '<div class="bp-two">' + (cur === 'pillars' ? link('Copy my 20 ideas', 'data-bp="copy-ideas"') : cur === 'teach' ? link('Copy my slides', 'data-bp="copy-deck"') : cur === 'reel' ? link('Copy my cut list', 'data-bp="copy-cut"') : cur === 'week' ? link('Copy my week', 'data-bp="copy-week"') : cur === 'reps' ? link('Copy my message', 'data-bp="copy-rep"') : photo ? '' : link(clips ? 'Show me the clips' : 'Practice my lines', 'data-bp="practice"')) + link('I’ll do it later', 'data-bp="chal-later"') + '</div>');
  }
  function practice() {
    if (!lines.length) return;
    var frame = q('#bp-frame'); frame.classList.add('is-on');
    foot(btn('Stop', 'data-bp="practice-stop"'));
    run(lines, function () { frame.classList.remove('is-on'); chalFoot(); });
  }

  /* ---------- a module is finished ---------- */
  function finish() {
    var s = S(), l = D.LESSONS[cur], first = cur === 'intro', m = modOf(l.n), had = !!m && modDone(m);
    savePost();
    if (s.done.indexOf(cur) < 0) s.done.push(cur);
    var nx = nextLesson(); openMod = null; keep();
    wonNow = m && m.n <= 12 && !had && modDone(m) ? m.n : 0;   // this lesson finished its module: its candle comes next
    segs(1, 1);
    if (first) return d1finish(wonNow ? 'data-bp="won"' : 'data-bp="leave" data-id="ready"');
    page('<div class="bp-finish"><img src="/images/ember/default.svg" alt="" width="130" height="130"><p class="bp-k">Lesson ' + pad(l.n) + ' of ' + D.TOTAL + '</p><h1>' + D.DONE[cur] + '</h1><p>' + (chalDone(cur) ? 'Your challenge is done.' + (D.DOING[cur] ? '' : ' Keep that file safe.') : 'Your challenge waits for you. No rush.') + '</p></div>',
      btn(nx ? 'What’s next' : 'See My Path', wonNow ? 'data-bp="won"' : 'data-bp="leave" data-id="' + (nx ? 'ready' : 'path') + '"') + link('See My Business', 'data-bp="leave" data-id="business"'), true);
  }

  /* ---------- a module's milestone, and its candle (Build 347) ---------- */
  var msAt = 2, msAsk = false, msWas = false;
  /* The layer's name for a screen reader, when one layer moves from a lesson to a module's screen. */
  function retag(text) { var p = layer && layer.querySelector('.c-panel'); if (p) p.setAttribute('aria-label', text); }
  /* Module 2: where could she start? Three ideas, one question for the owner. Nothing here touches her plan's
     own room decision. same: redraw where it stands (a tap on an option). */
  function modMile(n, same) {
    var m = mod(n);
    if (!alive()) open('Module ' + pad(n)); else retag('Module ' + pad(n));
    if (!same) { msAt = roomIdea(); msAsk = false; msWas = msSaved(m); }
    cur = 'ms'; segs(0, 0);
    page(backBar() + rail(n) + '<p class="bp-k bp-ms-k"><span>Module ' + n + ' of 12</span><span>' + lit().length + ' done</span></p>' +
      '<h1>Where could <em>you start?</em></h1><p class="bp-m">Pick an idea to explore. You can change it later.</p>' +
      D.START.opts.map(function (o, j) { return '<button type="button" class="bp-opt is-idea" data-bp="ms-pick" data-id="' + j + '" aria-pressed="' + (j === msAt) + '"><b>' + o[0] + '</b><small>' + o[1] + '</small></button>'; }).join('') +
      '<div class="bp-card fl-card bp-ask"><p class="bp-k">Your question for the owner</p>' +
      (msAsk ? '<input class="bp-input" id="bp-ownerq" type="text" maxlength="' + D.START.max + '" value="' + esc(ownerQ(msAt)) + '" aria-label="Your question for the owner"><p class="bp-m">Your own words stay on this device.</p>'
        : '<p class="bp-ask-q">“' + esc(ownerQ(msAt)) + '”</p><button type="button" class="bp-link" data-bp="ms-ask">Change my question</button>') + '</div>',
      btn(msWas ? 'Save my changes' : msAt === 2 ? 'Save both to compare →' : 'Save my starting point →', 'data-bp="ms-save"') +
      link(msWas ? 'Keep it as it was' : 'Save for later', 'data-bp="' + (msWas ? 'ms-keep' : 'ms-later') + '"'), false, false, same);
  }
  /* The candle screen. how: 'new' the module was just finished, 'edit' she changed a saved result, 'view' she
     opened saved work. Only 'new' glows; the candle itself is read from her saved work, never counted here. */
  function won(n, how) {
    var m = mod(n), r = result(m), nx = upNext(), count = lit().length, rows = savedRows(m), plays = modPlays(m), did = plays.filter(function (id) { return S().done.indexOf(id) >= 0; }).length;
    if (!alive()) open('Module ' + pad(n)); else retag('Module ' + pad(n));
    cur = 'won'; segs(0, 0);
    page('<div class="bp-won' + (how === 'new' ? ' is-new' : '') + '">' + rail(0) +
      '<p class="bp-k">' + (how === 'view' ? 'Saved work' : how === 'edit' ? 'Changes saved' : 'Module ' + pad(n) + ' complete') + '</p>' +
      '<div class="bp-won-art"><i aria-hidden="true"></i><img src="/images/vision-candle.webp" alt="" width="640" height="480"></div>' +
      '<h1>' + (how === 'new' && count === 1 && !m.made ? 'Your first <em>candle is lit.</em>' : headline(m)) + '</h1>' + (rows.length ? '<p class="bp-won-sub">' + did + ' of ' + plays.length + (plays.length > 1 ? ' lessons done' : ' lesson done') + '</p>' : '') +
      '<div class="bp-won-card"><p class="bp-k"><span>My Business / ' + esc(modTitle(m)) + '</span><span aria-hidden="true">✓</span></p>' + (rows.length ? rows.map(function (x) { return '<div class="bp-won-row"><i aria-hidden="true">✓</i><span><b>' + x[0] + '</b><small>' + esc(x[1]) + '</small></span></div>'; }).join('') : '<h3>' + esc(r[0]) + '</h3><p>' + esc(r[1]) + '</p>') +
      '<button type="button" class="bp-won-edit" data-bp="' + (m.made ? 'ms' : 'mod-open') + '" data-id="' + n + '">' + (m.made ? 'Review or edit' : 'See its lessons') + ' ›</button></div>' +
      chalRow(m) + '<p class="bp-won-after"><b>' + count + ' of 12 modules done</b>' + (nx.n === 13 ? 'Next, check what’s left before opening.' : 'Up next · ' + esc(nx.made ? nx.task : nx.name)) + '</p></div>',
      btn((nx.n === 13 ? 'Review my opening plan' : (modBegun(nx) ? 'Resume module ' : 'Start module ') + nx.n) + ' →', 'data-bp="mod-go" data-id="' + nx.n + '"') +
      link(how === 'view' ? 'Back to My Path' : 'Pause here · See My Path', 'data-bp="leave" data-id="path"'), true);
  }
  /* Start a module, or pick it up: its milestone when that screen is built, else its next lesson. */
  function modGo(n) {
    var m = mod(n), left = modLeft(m);
    if (m.made && !msSaved(m)) return modMile(n);
    if (left.length) {
      if (left[0] === 'intro' && !S().startedOn) { if (alive()) return H().closeThen(layer, function () { startQuestions(0); }); return startQuestions(0); }
      if (alive()) retag('Lesson ' + pad(D.LESSONS[left[0]].n));
      return lesson(left[0], alive());
    }
    if (m.made) return won(n, 'view');
    listOpen = true; openMod = n;
    if (alive()) closeTo('path'); else H().refresh();
  }
  function coach(k) {
    var p = D.PHASES[k], made = S().done.filter(function (id) { return D.phaseOf(D.LESSONS[id].n) === k; });
    H().openSheet('Coaching checkpoint', '<div class="bp-sheet"><p class="bp-k">With coaching</p><h2>Your coaching checkpoint</h2><p>' + p.cp + '</p>' +
      '<div class="bp-card fl-card"><h3>What you could bring</h3>' + (made.length ? made.map(function (id) { return '<div class="bp-ln"><span>✓</span><p>' + D.MADE[id] + '</p></div>'; }).join('') : '<p class="bp-m">Finish a lesson and what you made shows up here.</p>') + '</div>' +
      '<div class="bp-card fl-card"><b>Always private</b><p class="bp-m">Nothing in this app is sent to Luis. You choose what to show on the call.</p></div>' +
      '<a class="bp-btn fl-primary" href="/pricing">See coaching with Luis</a></div>');
  }
  function copy(text, said) {
    var h = H(), ok = function () { h.toast(said || 'Copied'); };
    if (w.navigator.clipboard && w.navigator.clipboard.writeText) w.navigator.clipboard.writeText(text).then(ok, function () { h.toast('Select the words and copy them.'); });
    else h.toast('Select the words and copy them.');
  }

  /* =====================================================================================
     HER TAPS AND TYPING
     ===================================================================================== */
  var TAP = {
    start: function () { startQuestions(0); },
    checkin: function (b) { startQuestions(+b.dataset.id); },
    lesson: function (b) { var id = b.dataset.id; if (id === 'intro' && !S().startedOn) return startQuestions(0); lesson(id, false); },
    mods: function () { listOpen = !listOpen; H().refresh(); },
    mod: function (b) { var n = +b.dataset.id; openMod = modOpen() === n ? 0 : n; H().refresh(); },
    /* Build 348. Lesson 03: keep the card private, or make a post from it. Lesson 04: her day and her own length. */
    'self-keep': function () { noPost = true; next(); },
    'self-post': function () { noPost = false; next(); },
    't-day': function (b) { S().ans.day = D.DAYS[+b.dataset.id]; keep(); timeAgain('[data-bp="t-day"][data-id="' + b.dataset.id + '"]'); },
    't-len': function (b) { var n = Math.max(5, Math.min(180, lenOf() + +b.dataset.id)); S().ans.len = n + ' min'; if (QUICK.indexOf(n) < 0) tCustom = true; keep(); timeAgain('[data-bp="t-len"][data-id="' + b.dataset.id + '"]'); },
    't-set': function (b) { var n = +b.dataset.id; if (n) { S().ans.len = n + ' min'; tCustom = false; keep(); } else tCustom = true; timeAgain('[data-bp="t-set"][data-id="' + n + '"]'); },
    'mod-go': function (b) { modGo(+b.dataset.id); },
    'mod-open': function (b) { listOpen = true; openMod = +b.dataset.id; if (alive()) closeTo('path'); else H().refresh(); },
    ms: function (b) { modMile(+b.dataset.id); },
    saved: function (b) { won(+b.dataset.id, 'view'); },
    won: function () { var n = wonNow; wonNow = 0; if (n) won(n, 'new'); else closeTo('ready'); },
    'ms-pick': function (b) { msAt = +b.dataset.id; modMile(2, true); },
    'ms-ask': function () { msAsk = true; modMile(2, true); var i = q('#bp-ownerq'); if (i) i.focus(); },
    'ms-later': function () { S().ans.startd = D.PICKS.startd[msAt]; keep(); closeTo('path'); },
    'ms-keep': function () { won(2, 'view'); },
    'ms-save': function () { var s = S(), was = msWas; s.ans.start = D.PICKS.start[msAt]; delete s.ans.startd; keep(); won(2, was ? 'edit' : 'new'); },
    coach: function (b) { coach(+b.dataset.id); },
    'open-post': function (b) { cur = b.dataset.id; draft = JSON.parse(JSON.stringify(postOf(cur))); tone = draft.tone || tone; aud = draft.aud || aud; viewAs = 'car'; tick = 0; reopened = true; shelfCache = null; open('My Content'); segs(1, 1); postStep(); },
    answer: function (b) {
      var q = qList[qAt]; S().A[q.k] = q.o[+b.dataset.id]; keep();
      b.parentNode.querySelectorAll('.bp-opt').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      w.setTimeout(function () { if (!alive() || cur !== 'ask') return; if (qAt < qList.length - 1) { qAt++; ask(); } else afterQuestions(); }, 180);
    },
    'pick-answer': function (b) {
      var s = S(), at = idx, was = cur; s.ans[b.dataset.key] = b.dataset.val; if (b.dataset.key === 'hr') delete s.ans.clock; if (b.dataset.key === 'svc' || b.dataset.key === 'lic') delete s.ans.mail; keep(); draft = null;
      b.parentNode.querySelectorAll('.bp-opt').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      w.setTimeout(function () { if (alive() && cur === was && idx === at) next(); }, 180);
    },
    /* Up to three: a tap adds one, a second tap takes it off. */
    'pick-many': function (b) {
      var key = b.dataset.key, list = many(key), at = list.indexOf(b.dataset.val);
      if (at >= 0) list.splice(at, 1); else { if (list.length > 2) return H().toast('Three is plenty. Tap one to take it off.'); list.push(b.dataset.val); }
      setMany(key, list); keep(); draft = null;
      b.setAttribute('aria-pressed', at < 0);
      var go = q('#bp-many'); if (go) go.disabled = !list.length;
    },
    /* Lesson 06: the kind of space she leans toward goes into her plan's own decision. */
    lean: function (b) {
      var h = H(), id = b.dataset.id, home = id === 'home';
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.SPACE.id, home ? 'other' : id, h.today(), home ? D.SPACE.home.label : ''); }, true);
      draft = null; sideStep(false, true);
    },
    /* Lesson 10: the look she leans toward goes into her plan's own decision, the one the Branding screen asks. */
    feel: function (b) {
      var h = H(), id = b.dataset.id;
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.LOOKS.id, id, h.today()); }, true);
      draft = null; kitLooks = false; if (cur === 'kit') kitStep(false, true); else feelStep(false, true);
    },
    'board-save': function () {
      boardPicture(function (blob) {
        if (!alive()) return;
        if (!blob) return H().toast('Take a screenshot to keep your board.');
        H().saveFile(blob, 'image/png', 'my-vision-board.png'); madeFile = true; foot(boardFoot()); H().toast('Your board is saved as a picture.');
      });
    },
    'copy-line': function () { var m = messageOf(); copy(m.line + ' ' + m.diff[1], 'Line copied'); },
    /* Lesson 11: a start she taps goes in the first empty box. */
    'name-start': function (b) {
      var a = S().ans, k = NAME_KEYS.find(function (x) { return !tidy(a[x]); });
      if (!k) return H().toast('Three is plenty. Clear one to try another.');
      a[k] = b.dataset.val; keep(); draft = null; nameAt = -1;
      var box = q('[data-bp-n="' + k + '"]'), named = q('#bp-named'); if (box) box.value = a[k]; if (named) named.disabled = false;
    },
    'name-at': function (b) { nameAt = +b.dataset.id; tryStep(false, true); },
    /* Lesson 11: her working name goes in her plan's own practice name, the one My Menu shows. */
    'name-use': function () {
      var h = H(), name = myNames()[nameAt];
      if (!name || !h.canWrite()) return;
      flush();
      h.change(function (plan) { return h.G.setBlank(plan, h.knowledge, D.NAME.blank, name); }, true);
      draft = null; tryStep(false, true);
    },
    /* Lesson 12: an address idea opens the app's own web address sheet with it typed in. That sheet saves it. */
    'web-try': function (b) {
      var h = H(), was = webCan() ? h.domainDraft() : null;
      if (!webCan()) return;
      flush();   // a name she just typed is saved before the sheet opens
      if (!was || was.stage === 'name') h.domainDraft({ stage: 'name', name: b.dataset.val });
      openPlanSheet(D.WEB.pick);
    },
    'web-open': function () { flush(); if (webCan()) openPlanSheet(isDone(D.WEB.pick) && !isDone(D.WEB.buy) ? D.WEB.buy : D.WEB.pick); },
    'copy-idea': function (b) { copy(b.dataset.val, 'Copied'); },
    /* Lesson 13: the email she uses today is her plan's own question; where her business email lives is her plan's own decision. */
    'mail-today': function (b) { var h = H(); if (!h.canWrite()) return; h.change(function (plan) { return h.G.setBlank(plan, h.knowledge, D.MAIL.blank, b.dataset.val); }, true); mailStep(false, true); },
    'mail-skip': function () { skipAsk = true; mailStep(false, true); },
    'mail-pick': function (b) {
      var h = H(), id = b.dataset.id;
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.MAIL.id, id, h.today()); }, true);
      draft = null; mailStep(false, true);
    },
    'plan-step': function (b) { flush(); if (planCan(b.dataset.id)) openPlanSheet(b.dataset.id); },
    'copy-sign': function () { copy(signature().join('\n'), 'Signature copied'); },
    /* Lesson 14: her kit and her first design. */
    'copy-code': function (b) { copy(b.dataset.val, 'Copied ' + b.dataset.val); },
    'kit-looks': function () { kitLooks = true; kitStep(false, true); },
    'design-at': function (b) { designAt = Number(b.dataset.id) ? 1 : 0; designStep(false, true); },
    'design-save': function () {
      var mark = designAt === 1;
      designPicture(function (blob) {
        if (!alive()) return;
        if (!blob) return H().toast('Take a screenshot to keep your design.');
        H().saveFile(blob, 'image/png', mark ? 'my-profile-picture.png' : 'my-first-design.png'); madeFile = true; foot(designFoot()); H().toast(mark ? 'Your profile picture is saved.' : 'Your design is saved as a picture.');
      });
    },
    /* Lesson 16: her ideas, one pillar at a time, and all 20 as words to keep. */
    'idea-at': function (b) { ideaAt = +b.dataset.id; twentyStep(false, true); },
    'copy-ideas': function () { copy(ideasText(), 'Your 20 ideas are copied'); },
    eye: function (b) { eyes[+b.dataset.id] = +b.dataset.val; eyeStep(false, true); },
    'copy-deck': function () { copy(deckText(), 'Your slides are copied'); },
    /* Lesson 19: one second off a clip, or back on. Her seconds are picks. */
    trim: function (b) {
      var k = +b.dataset.id, d = +b.dataset.val, v = String(cutsOf()[k] + d);
      if (D.REEL.secs.indexOf(v) < 0) return;
      S().ans['cut' + (k + 1)] = v; keep(); trimStep(false, true);
      var again = q('[data-bp="trim"][data-id="' + k + '"][data-val="' + d + '"]'); if (again && again.disabled) again = q('[data-bp="trim"][data-id="' + k + '"]:not([disabled])');
      if (again) again.focus({ preventScroll: true });
    },
    /* Her cut plays in the phone frame: each clip stays up for its own seconds. */
    'play-cut': function () {
      var frame = q('#bp-frame'), go = q('#bp-play'); if (!frame || !go) return;
      var end = function () { frame.classList.remove('is-on'); go.textContent = 'Play it again'; };
      if (playing) { stopTimer(); return end(); }
      frame.classList.add('is-on'); go.textContent = 'Stop';
      run(cutLines(), end, cutsOf().map(function (v) { return v * 4; }));
    },
    'copy-cut': function () { copy(cutText(), 'Your cut list is copied'); },
    /* Lesson 20: how she closes. A pick, drawn again where she stands. */
    closer: function (b) {
      var v = b.dataset.val; if (D.PICKS.closer.indexOf(v) < 0) return;
      S().ans.closer = v; keep(); shortStep(false, true);
      var again = q('[data-bp="closer"][data-val="' + v + '"]'); if (again) again.focus({ preventScroll: true });
    },
    'copy-vo': function () { copy(voText(), 'Your script is copied'); },
    'copy-capt': function () { copy(capText(), 'Your caption is copied'); },
    /* Lesson 21: which of her strengths she says. A pick, drawn again where she stands. */
    bring: function (b) {
      var v = b.dataset.val; if (D.TALK.bring.indexOf(v) < 0) return;
      S().ans.bring = v; keep(); say20Step(false, true);
      var again = q('[data-bp="bring"][data-val="' + v + '"]'); if (again) again.focus({ preventScroll: true });
    },
    /* Her warm-up plays on the clock the practice run has: each thing to do stays up for its own seconds. */
    'play-warm': function () {
      var frame = q('#bp-frame'), go = q('#bp-play'); if (!frame || !go) return;
      var end = function () { frame.classList.remove('is-on'); go.textContent = 'Play it again'; };
      if (playing) { stopTimer(); return end(); }
      frame.classList.add('is-on'); go.textContent = 'Stop';
      run(D.TALK.warm.map(function (x) { return x[0]; }), end, D.TALK.warm.map(function (x) { return x[1] * 4; }));
    },
    'copy-talk': function () { copy(talkLines().join('\n'), 'Your script is copied'); },
    /* Lesson 22: the day she starts. A pick, drawn again where she stands. */
    wstart: function (b) {
      var v = b.dataset.val; if (D.DAYS.indexOf(v) < 0) return;
      S().ans.wstart = v; keep(); myweekStep(false, true);
      var again = q('[data-bp="wstart"][data-val="' + v + '"]'); if (again) again.focus({ preventScroll: true });
    },
    'copy-week': function () { copy(weekText(), 'Your week is copied'); },
    'week-file': function () { H().saveFile(weekFile(), 'text/calendar', 'my-post-days.ics'); H().toast('Open the file to add it to your calendar.'); },
    /* Lesson 24: her message, on her own phone. */
    'copy-rep': function () { copy(repText(), 'Your message is copied'); },
    /* Lesson 25: when she will look again. A pick, drawn again where she stands. */
    again: function (b) {
      var v = b.dataset.val; if (!row(D.GEAR.again, v)) return;
      S().ans.again = v; keep(); gearsayStep(false, true);
      var same = q('[data-bp="again"][data-val="' + v + '"]'); if (same) same.focus({ preventScroll: true });
    },
    /* Lesson 31: who helps her set up the business goes into her plan's own decision. A question that no longer fits is let go. */
    'reg-pick': function (b) {
      var h = H(), id = b.dataset.id;
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.REG.id, id, h.today()); }, true);
      var ok = regAsks(); setMany('aq', many('aq').filter(function (x) { return ok.indexOf(x) >= 0; })); keep();
      draft = null; reghelpStep(false, true);
    },
    /* Lesson 37: how she will furnish the room, kept in her plan's own decision. */
    'room-pick': function (b) {
      var h = H(), id = b.dataset.id;
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.DRAW.id, id, h.today()); }, true);
      drawbuyStep(false, true);
    },
    /* Lesson 39: her booking tool, kept in her plan's own decision. */
    'book-pick': function (b) {
      var h = H(), id = b.dataset.id;
      if (!h.canWrite()) return;
      h.change(function (plan) { return h.G.choose(plan, h.knowledge, D.BOOK.id, id, h.today()); }, true);
      bookpickStep(false, true);
    },
    /* Lesson 33: her questions for the bank, on her own phone. */
    'copy-bank': function () { copy(bankText(), 'Your questions are copied'); },
    /* Lesson 34: her quote request, on her own phone. */
    'copy-ins': function () { copy(insText(), 'Your request is copied'); },
    /* Lesson 15: her profile. Her own bio is kept only when she rewrites it. Her picture is drawn here, on her device. */
    'bio-fresh': function () { delete S().ans.bio; keep(); bioStep(false, true); },
    'copy-bio': function () { copy(bioOf(), 'Bio copied'); },
    'face-save': function () {
      designAt = 1;
      designPicture(function (blob) {
        if (!alive()) return;
        if (!blob) return H().toast('Take a screenshot to keep your picture.');
        H().saveFile(blob, 'image/png', 'my-profile-picture.png'); H().toast('Your profile picture is saved.');
        var face = q('#bp-face'); if (face) face.textContent = 'Save it again';
      });
    },
    next: function () { if (flow()[idx] === 'post') savePost(); next(); },
    prev: prev,
    leave: function (b) { closeTo(b.dataset.id || ''); },
    'no-detail': function () { S().ans.det = ''; keep(); draft = null; next(); },
    calendar: function () { if (D.DAYS.indexOf(S().ans.day) < 0) return H().toast('Tap a day first.'); H().saveFile(calendarFile(), 'text/calendar', 'my-business-time.ics'); madeFile = true; foot(heldFoot()); H().toast('Open the file to add it to your calendar.'); },
    'copy-mail': function () { copy(S().ans.mail, 'Email copied'); },
    chip: function (b) { term = term === b.dataset.id ? '' : b.dataset.id; findStep(false, true); },
    pick: function (b) {
      var id = b.dataset.id, P = pk(), at = P.indexOf(id);
      if (at >= 0) P.splice(at, 1); else { if (P.length > 3) P.pop(); P.push(id); }
      var main = q('.bp-main'), y = main ? main.scrollTop : 0; listProducts(); if (main) main.scrollTop = y;
    },
    'skip-cat': function () { var n = CATS[CATS.indexOf(cat) + 1]; if (n && !keptIn(n).length) { cat = n; term = ''; findStep(); } else go('added'); },
    cat: function (b) { cat = b.dataset.id; term = ''; go('find'); },
    'keep-one': function (b) { var id = b.dataset.id, at = keepSel.indexOf(id); if (at >= 0) keepSel.splice(at, 1); else keepSel.push(id); keepFoot(); },
    kept: function () { if (keepSel.length > 1) howUse(); else keepIt('one'); },
    'un-how': function () { compareStep(true); },
    how: function (b) { keepIt(b.dataset.id); },
    'add-own': addOwn,
    'un-add': function () { own = null; findStep(true); },
    'add-ok': saveOwn,
    unit: function (b) { own.unit = b.dataset.id; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); },
    as: function (b) { tick = 0; viewAs = b.dataset.id; postStep(false, true); },
    tone: function (b) { tick = 0; tone = b.dataset.id; draft = make(); if (reopened) savePost(); postStep(false, true); },
    aud: function (b) { tick = 0; aud = b.dataset.id; draft = make(); if (reopened) savePost(); postStep(false, true); },
    play: function () {
      var pb = q('#bp-pb');
      if (playing) { stopTimer(); pb.textContent = 'Play again'; return; }
      pb.textContent = 'Stop'; run(draft.lines, function () { pb.textContent = 'Play again'; });
    },
    'copy-post': function () { copy(viewAs === 'cap' ? draft.cap : draft.lines.join('\n\n'), 'Words copied'); },
    'chal-mode': function (b) { chalMode = b.dataset.id; b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); q('#bp-mid').innerHTML = midArt(chalMode); q('#bp-tool').textContent = toolWord(chalMode); },
    /* Lesson 01, with Luis: voice or camera, one line at a time, another example, start over, and her own word that she recorded it. */
    'd1-way': function (b) { chalMode = b.dataset.id; d1At = 0; next(); },
    'd1-line': function () { d1At++; d1try(); },
    'd1-over': function () { d1At = 0; d1try(true); },
    'd1-other': function () { S().ans.d1say = D.PICKS.d1say[(d1Which() + 1) % D.PICKS.d1say.length]; keep(); d1try(false, true); },
    'd1-done': function () { S().chal.intro = { m: chalMode, on: H().today() }; keep(); next(); },
    practice: practice,
    'practice-stop': function () { stopTimer(); q('#bp-frame').classList.remove('is-on'); chalFoot(); },
    'chal-done': function () { S().chal[cur] = { m: chalMode, on: H().today() }; keep(); var m = q('#bp-modes'); if (m) m.hidden = true; chalFoot(); },
    'chal-later': function () { if (!S().chal[cur]) { S().chal[cur] = 'later'; keep(); } if (cur === 'intro') finish(); else next(); }
  };
  if (on) {
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-bp]');
      if (!b || b.disabled || !TAP[b.dataset.bp]) return;
      if (b.closest('.bp-flow') && b.closest('.bp-flow') !== layer) return;
      TAP[b.dataset.bp](b);
    });
    d.addEventListener('input', function (e) {
      var t = e.target, s = S();
      if (!t.closest || !t.closest('.bp-flow')) return;
      if (t.dataset.bpOwn) {
        own[t.dataset.bpOwn] = /price|size/.test(t.dataset.bpOwn) ? t.value.replace(/[^0-9.]/g, '') : t.value;
        if (t.dataset.bpOwn === 'name') q('#bp-oad').disabled = !own.name.trim();
      } else if (t.id === 'bp-s') { term = t.value; listProducts(); now().querySelectorAll('[data-bp="chip"]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === term); }); }
      else if (t.id === 'bp-ml') { s.ml[cat] = +t.value; keep(true); calc(); }
      else if (t.dataset.bpF) {
        var v = s.vals[t.dataset.id] || (s.vals[t.dataset.id] = {}), clean = t.value.replace(/[^0-9.]/g, '');
        v[t.dataset.bpF] = clean; if (t.dataset.bpF === 'z') v.u = t.dataset.unit || 'oz';
        keep(true); calc();
      } else if (t.dataset.bpM) {
        var price = t.value.replace(/[^0-9.]/g, '');
        if (price) s.ans[t.dataset.bpM] = price; else delete s.ans[t.dataset.bpM];
        keep(true); draft = null;
      } else if (t.dataset.bpN) {
        if (t.value.trim()) s.ans[t.dataset.bpN] = t.value.slice(0, 60); else delete s.ans[t.dataset.bpN];
        keep(true); draft = null; nameAt = -1;
        var named = q('#bp-named'), online = q('#bp-online');
        if (named) named.disabled = !myNames().length;
        if (online) online.innerHTML = onlineHtml(webName());
      } else if (t.id === 'bp-bio') {
        var mine = t.value.slice(0, D.BIO.max), count = q('#bp-bio-n'), again = q('#bp-bio-fresh');
        if (mine.trim() && mine !== bioMade()) s.ans.bio = mine; else delete s.ans.bio;
        keep(true);
        if (count) count.textContent = t.value.length;
        if (again) again.hidden = !s.ans.bio;
      } else if (t.dataset.bpPt) {
        var pt = t.value.slice(0, D.TEACH.max), go = q('#bp-pts');
        if (pt.trim()) s.ans['pt' + t.dataset.bpPt] = pt; else delete s.ans['pt' + t.dataset.bpPt];
        keep(true); if (go) go.disabled = !pointsOf().length;
      } else if (t.id === 'bp-ownerq') { var asked = t.value.slice(0, D.START.max); if (asked.trim() && asked.trim() !== D.START.opts[msAt][2]) s.ans.ownerq = asked; else delete s.ans.ownerq; keep(true); }
      else if (t.id === 'bp-det') { s.ans.det = t.value; keep(true); }
      else if (t.id === 'bp-clock') { s.ans.clock = t.value; keep(true); var planBox = q('.bp-plan'); if (planBox) planBox.innerHTML = planCard(); }
      else if (t.id === 'bp-protect') { var guard = t.value.slice(0, 80); if (guard.trim()) s.ans.protect = guard; else delete s.ans.protect; keep(true); }
      else if (t.id === 'bp-mail') { s.ans.mail = t.value; keep(true); var m = q('#bp-mailto'); if (m) m.href = mailto(); }
      else if (t.id === 'bp-cap' && draft) { draft.cap = t.value; if (reopened) savePost(true); }
      else if (t.dataset.bpSlide !== undefined && draft) {
        var text = t.textContent, k = +t.dataset.bpSlide;
        draft.slides[k].x = draft.lines[k] = text; if (k === 0) draft.t = text;
        if (reopened) savePost(true);
      }
    });
    /* The dock: Today, My Path, My Business. The hidden fourth button keeps the app's own menu-tab code happy. */
    var nav = $('.c-nav');
    if (nav) {
      nav.classList.add('bp-dock');
      nav.innerHTML = '<span class="c-nav-pill" aria-hidden="true"></span>' +
        '<button type="button" data-act="tab" data-v="ready" aria-current="page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c3 4 4.5 6.5 4.5 9a4.5 4.5 0 0 1-9 0c0-2.5 1.5-5 4.5-9Z"/><path d="M8 21h8"/></svg><span>Today</span></button>' +
        '<button type="button" data-act="tab" data-v="path"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20c0-4 12-4 12-8s-12-4-12-8"/><circle cx="6" cy="20" r="1.6"/><circle cx="6" cy="4" r="1.6"/></svg><span>My Path</span></button>' +
        '<button type="button" data-act="tab" data-v="business"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17"/></svg><span>My Business</span></button>' +
        '<button type="button" hidden data-act="tab" data-menu-slot data-v="myMenu"><svg viewBox="0 0 24 24" aria-hidden="true"></svg><span></span></button>';
      d.documentElement.classList.add('bp-on');
    }
  }

  w.addEventListener('pagehide', flush);
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'hidden') flush(); });

  w.MMProgram = { active: function () { return on; }, owns: owns, dock: dock, view: view, reset: reset, state: function () { return JSON.parse(JSON.stringify(S())); } };
})(window);
