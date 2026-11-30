/* Screens for the guide layer. Every function returns an HTML string built from a
   guide produced by MMGuide.build. Actions use the workspace's delegated handlers. */
(function (root) {
  'use strict';
  var G = root.MMGuide;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(date, long) { return date ? new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', long ? { timeZone: 'UTC', month: 'long', day: 'numeric' } : { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }) : ''; }
  function act(label, action, value, cls) { return '<button type="button" class="' + (cls || 'btn') + '" data-action="' + esc(action) + '" data-value="' + esc(value || '') + '">' + label + '</button>'; }
  function flame(lit, cls) {
    return '<svg class="gd-flame ' + (lit ? 'is-lit ' : '') + (cls || '') + '" viewBox="0 0 20 26" aria-hidden="true">' + (lit
      ? '<path d="M10 1C14 7 16 10 16 14A6 6 0 0 1 4 14C4 10 7 8 10 1Z" fill="#C9A05F"/><path d="M10 9C12 12 13 13.5 13 15.5A3 3 0 0 1 7 15.5C7 13.5 8.5 12 10 9Z" fill="#F3DDB0"/>'
      : '<path d="M10 1C14 7 16 10 16 14A6 6 0 0 1 4 14C4 10 7 8 10 1Z" fill="none" stroke="#B9B2A2" stroke-width="1.4" stroke-dasharray="2.5 2.5"/>') + '</svg>';
  }
  var LOGOS = {
    google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-17z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.2-8.8 2.2-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>',
    microsoft: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="10.5" height="10.5" fill="#F25022"/><rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00"/><rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900"/></svg>',
    // The same marks the landing page already shows for these tools.
    square: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1a1a1a" d="M4.01 0A4.01 4.01 0 000 4.01v15.98c0 2.21 1.8 4 4.01 4.01h15.98C22.2 24 24 22.2 24 19.99V4A4.01 4.01 0 0019.99 0H4zm1.62 4.36h12.74c.7 0 1.26.57 1.26 1.27v12.74c0 .7-.56 1.27-1.26 1.27H5.63c-.7 0-1.26-.57-1.26-1.27V5.63a1.27 1.27 0 011.26-1.27zm3.83 4.35a.73.73 0 00-.73.73v5.09c0 .4.32.72.72.72h5.1a.73.73 0 00.73-.72V9.44a.73.73 0 00-.73-.73h-5.1Z"/></svg>',
    gg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#15120f"/><path d="M20.2 8.2H9.4Q8.4 8.2 8.4 9.2V15.1Q8.4 16.1 9.4 16.1H15.2Q16.2 16.1 16.2 15.1V12" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ar: '<img src="/images/brands/aesthetic-record.png" alt="" width="30" height="30" loading="lazy" decoding="async">'
  };
  var ICONS = {'bottle':'M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3V3Z M8 13h8','face':'M12 3a7 7 0 0 0-7 7c0 5 3 11 7 11s7-6 7-11a7 7 0 0 0-7-7Z M9 11h.01 M15 11h.01 M9.5 15c1.5 1.2 3.5 1.2 5 0','needle':'M15 3l6 6-9 9H6v-6l9-9Z M12 6l6 6 M4 21h.01 M8 21h.01 M12 21h.01','syringe':'M18 2l4 4 M20 4l-9.5 9.5 M14 6l4 4 M7.5 12.5l4 4L8 20H4v-4l3.5-3.5Z M2 22l2-2','bolt':'M13 2 4 14h7l-1 8 9-12h-7l1-8Z','body':'M12 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M6 10h12 M12 10v5 M9 21l3-6 3 6','scale':'M12 3v18 M6 21h12 M5 7h14 M5 7l-3 7a3 3 0 0 0 6 0L5 7Z M19 7l-3 7a3 3 0 0 0 6 0l-3-7Z','calculator':'M6 3h12v18H6z M9 7h6 M9 11h.01 M12 11h.01 M15 11h.01 M9 15h.01 M12 15h.01 M15 15h.01','door':'M6 21V3h12v18 M3 21h18 M14.5 12h.01','building':'M4 21V5l8-2v18 M12 9h8v12 M3 21h18 M7 9h2 M7 13h2 M7 17h2 M15 13h2 M15 17h2','type':'M5 6h14 M12 6v13 M9 19h6','pen':'M4 20l4-1L19 8l-3-3L5 16l-1 4Z M14 7l3 3','bed':'M3 18v-6h18v6 M3 15h18 M6 12V9h5v3 M3 18v2 M21 18v2','boxes':'M3 8l9-5 9 5-9 5-9-5Z M3 8v8l9 5 9-5V8 M12 13v8'};
  function picture(name, big) { return ICONS[name] ? '<span class="gd-pic' + (big ? ' is-big' : '') + '" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + ICONS[name] + '"/></svg></span>' : ''; }
  function logo(o) { return LOGOS[o.logo] ? '<span class="gd-logo">' + LOGOS[o.logo] + '</span>' : picture(o.icon) || (o.palette.length ? '' : '<span class="gd-logo gd-initial" aria-hidden="true">' + esc(o.label.charAt(0)) + '</span>'); }
  function swatches(p) { return p.length ? '<span class="gd-swatches" aria-hidden="true">' + p.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span>' : ''; }
  function area(g, id) { return g.areas.find(function (a) { return a.id === id; }); }
  /* People are always shown as a face tile: an initial on a colour that stays the same for that name. */
  var TEAM = [], TONES = ['#64795D', '#B5874A', '#8A6F9E', '#4F7F8C', '#B06A5B', '#6D7A3A'];
  function avatar(name, cls) { var n = String(name || 'Me'), sum = 0; for (var i = 0; i < n.length; i++) sum += n.charCodeAt(i); return '<span class="gd-av ' + (cls || '') + '" style="background:' + (name ? TONES[sum % TONES.length] : '#35332E') + '" aria-hidden="true">' + esc(n.charAt(0).toUpperCase()) + '</span>'; }
  function whoTiles(s) { return '<div class="gd-who" role="group" aria-label="Who is doing this?"><span>Who is doing this?</span><span class="gd-who-tiles">' + [''].concat(TEAM).map(function (name) { return '<button type="button" class="gd-who-tile" aria-pressed="' + ((s.who || '') === name) + '" data-action="g-step-who" data-value="' + esc(s.id + '|' + name) + '">' + avatar(name) + '<small>' + esc(name || 'Me') + '</small></button>'; }).join('') + '</span>' + (TEAM.length ? '' : '<small class="gd-muted">Add a partner or friend under Plan to share the work.</small>') + '</div>'; }
  function decision(g, id) { var found = null; g.areas.some(function (a) { found = a.decisions.find(function (d) { return d.id === id; }); return !!found; }); return found; }
  function dueText(item) { return item.overdue ? 'Was due ' + fmt(item.due) : 'Due ' + fmt(item.due); }
  var NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

  function blankControl(b, g) {
    if (b.type === 'date') return '<form class="gd-blank" data-form="g-blank" data-id="' + esc(b.id) + '"><label>' + esc(b.ask) + '<input type="date" name="value" min="' + esc(g.asOf) + '" required></label><button class="btn secondary" type="submit">Save</button></form>';
    if (b.type === 'text') return '<form class="gd-blank" data-form="g-blank" data-id="' + esc(b.id) + '"><label>' + esc(b.ask) + '<input type="text" name="value" maxlength="60" value="' + esc(g.practiceName) + '" required></label><button class="btn secondary" type="submit">Save</button></form>';
    return '<div class="gd-blank" role="group" aria-label="' + esc(b.ask) + '"><span>' + esc(b.ask) + '</span><span class="gd-chips">' + b.options.map(function (o) { return act(esc(o[1]), 'g-blank', b.id + '|' + o[0], 'gd-chip'); }).join('') + '</span></div>';
  }

  function candles(g) {
    var c = g.complySummary;
    var m = g.menu, menuCandle = '<button type="button" role="listitem" class="gd-candle is-' + (m.done ? 'done' : g.next && g.next.kind === 'menu' ? 'next' : 'open') + '" data-action="' + (m.needsServices ? 'edit' : 'g-menu') + '" data-value="">' + flame(m.done) + '<strong>Menu</strong><small>' + (m.done ? m.now.length + ' to open with' : m.needsServices ? 'Pick services' : g.next && g.next.kind === 'menu' ? 'Next' : 'To do') + '</small></button>';
    return '<div class="gd-candles" role="list">' + menuCandle + g.areas.map(function (a) {
      var sub = a.status === 'done' ? (a.litNote || 'Done') : a.status === 'next' ? 'Next' : a.status === 'locked' ? 'Opens later' : a.started ? a.doneCount + ' of ' + a.total : 'To do';
      return '<button type="button" role="listitem" class="gd-candle is-' + a.status + '" data-action="g-area" data-value="' + esc(a.id) + '">' + flame(a.done) + '<strong>' + esc(a.name) + '</strong><small>' + esc(sub) + '</small></button>';
    }).join('') + '<button type="button" role="listitem" class="gd-candle is-open" data-action="nav" data-value="comply">' + flame(c.total > 0 && c.onFile === c.total) + '<strong>Compliance</strong><small>' + c.onFile + ' of ' + c.total + ' on file</small></button></div>';
  }

  function home(g, ctx) {
    ctx = ctx || {};
    var started = g.areas.some(function (a) { return a.started; }), n = g.next;
    var title = started ? 'One step closer.' : g.litCount ? (NUMBER[g.litCount] || g.litCount) + ' candle' + (g.litCount === 1 ? '' : 's') + ' already lit.' : 'Let’s light the first candle.';
    var chip = g.weeksToOpening === null ? '' : '<span class="gd-pill">' + (g.weeksToOpening === 0 ? 'Opening this week' : g.weeksToOpening + ' week' + (g.weeksToOpening === 1 ? '' : 's') + ' to opening') + '</span>';
    var nextCard = !n ? '<section class="gd-next"><p class="gd-eyebrow">Every candle is lit</p><h2>You are ready for opening day.</h2>' + act('Open Stay compliant', 'nav', 'comply') + '</section>'
      : n.kind === 'menu'
        ? '<section class="gd-next"><p class="gd-eyebrow">Your first decision</p><h2>What will you open with?</h2><p>' + esc(n.why) + '</p>' + act('Build my launch menu →', 'g-menu', '') + '</section>'
      : n.kind === 'decision'
        ? '<section class="gd-next"><p class="gd-eyebrow">One decision · ' + esc(dueText(n).toLowerCase()) + '</p><h2>' + esc(n.title) + '</h2><p>We’ll recommend a good choice. You decide.</p>' + act('Let’s decide →', 'g-decide', n.id) + '</section>'
        : '<section class="gd-next"><p class="gd-eyebrow">Next step · ' + n.minutes + ' min · ' + esc(dueText(n).toLowerCase()) + '</p><h2>' + esc(n.title) + '</h2><p>' + esc(n.why) + '</p>' + act('Open →', 'g-area', n.areaId) + '</section>';
    var blanks = g.homeBlanks.length ? '<section class="gd-card"><h2>Fill in the blanks</h2>' + g.homeBlanks.map(function (b) { return blankControl(b, g); }).join('') + '</section>' : '';
    var later = g.menu.later.length ? '<section class="gd-card"><h2>Later, not now</h2><p class="gd-muted">' + esc(g.menu.later.map(function (x) { return x.name; }).join(', ')) + '. Nothing for ' + (g.menu.later.length === 1 ? 'it' : 'them') + ' is on your list yet.</p>' + act('Change my menu', 'g-menu', '', 'linkbtn') + '</section>' : '';
    var week = g.thisWeek.length ? '<section class="gd-card"><h2>This week</h2>' + g.thisWeek.map(function (e) { return '<button type="button" class="gd-row" data-action="' + (e.decision ? 'g-decide' : 'g-area') + '" data-value="' + esc(e.decision ? e.ref : e.areaId) + '"><span>' + (e.who ? avatar(e.who, 'is-small') : '') + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></button>'; }).join('') + act('See my plan →', 'nav', 'plan', 'linkbtn') + '</section>' : '';
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">' + (started ? 'Today' : 'From your assessment') + '</p><h1>' + esc(ctx.firstName && started ? 'One step closer, ' + ctx.firstName + '.' : title) + '</h1></div>' + chip + '</header>' +
      readyCard(g, ctx) + '<section class="gd-card gd-candle-card">' + candles(g) + '</section><div class="gd-split">' + nextCard + '<div class="gd-side">' + blanks + week + later + '</div></div></div>';
  }

  var CHECKS = [
    ['scope', 'Does your license cover it in your state?', [['yes', 'Yes, I checked'], ['unsure', 'Not sure yet'], ['no', 'No']]],
    ['ready', 'Could you do it confidently on day one?', [['yes', 'Yes'], ['training', 'With more training'], ['no', 'Not yet']]],
    ['afford', 'Can you fund what it needs before opening?', [['yes', 'Yes'], ['tight', 'It would be tight'], ['no', 'Not yet']]]
  ];
  function menuView(g) {
    var m = g.menu;
    function pick(item, field, value, label, cls) { return '<button type="button" class="' + (cls || 'gd-chip') + '" aria-pressed="' + (item[field] === value) + '" data-action="g-menu-set" data-value="' + esc(item.id + '|' + field + '|' + value) + '">' + esc(label) + '</button>'; }
    var cards = m.items.map(function (item) {
      var checks = CHECKS.map(function (c) { return '<div class="gd-check-row" role="group" aria-label="' + esc(c[1]) + '"><span>' + esc(c[1]) + '</span><span class="gd-chips">' + c[2].map(function (o) { return pick(item, c[0], o[0], o[1]); }).join('') + '</span></div>'; }).join('');
      var scopeHelp = item.scope === 'unsure' && g.board ? '<p class="gd-step-links"><a href="' + esc(g.board.url) + '" target="_blank" rel="noopener noreferrer">' + esc(g.board.label) + ' ↗</a></p>' : '';
      var suggestion = item.suggest ? '<p class="gd-suggest"><span class="gd-badge">Our suggestion</span> <strong>' + (item.suggest === 'now' ? 'Open with it.' : 'Add it later.') + '</strong> ' + esc(item.reason) + '</p>' : '';
      return '<article class="gd-card gd-menu-item' + (item.place ? ' is-placed' : '') + '"><div class="gd-menu-head">' + picture(item.icon, true) + '<h2>' + esc(item.name) + '</h2>' + (item.place ? '<span class="gd-tag ' + (item.place === 'now' ? 'is-ok' : '') + '">' + (item.place === 'now' ? 'Opening with' : 'Later') + '</span>' : '') + '</div><p class="gd-muted">It needs: ' + esc(item.needs) + '</p>' + checks + scopeHelp + suggestion + '<div class="gd-place">' + pick(item, 'place', 'now', 'Open with this', 'btn' + (item.place === 'now' ? '' : ' secondary')) + pick(item, 'place', 'later', 'Add it later', 'btn' + (item.place === 'later' ? '' : ' secondary')) + '</div></article>';
    }).join('');
    var summary = m.done ? '<section class="gd-note"><div><div><strong>Opening with ' + esc(m.now.map(function (x) { return x.name; }).join(', ') || 'nothing yet') + '.</strong><p>' + (m.later.length ? 'Later: ' + esc(m.later.map(function (x) { return x.name; }).join(', ')) + '. ' : '') + 'Your steps, paperwork and costs now follow this menu.</p></div></div>' + act('Done', 'nav', 'today', 'btn') + '</section>' : '';
    return '<div class="gd">' + act('← My plan', 'nav', 'myplan', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">Your launch menu</p><h1>What will you open with?</h1><p class="gd-lead">Open with what you can do well and can afford. Add the rest later.</p></div></header>' +
      (m.needsServices ? '<section class="gd-card"><strong>Choose the services you are thinking about first.</strong>' + act('Choose my services', 'edit', '', 'btn') + '</section>' : cards + summary) +
      '<p class="gd-fine">Your board decides what your license covers. This list is your plan, not permission.</p></div>';
  }

  function stepRow(s, g) {
    var links = (s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + esc(s.linkLabel) + ' ↗</a>' : '') + (s.goto ? act(esc(s.gotoLabel), 'nav', s.goto, 'linkbtn') : '') + (s.logo ? act('Download logo', 'g-logo', '', 'linkbtn') : '');
    var when = s.done ? (s.fromAssessment ? 'From your answers' : 'Done') : dueText(s);
    return '<div class="gd-step' + (s.done ? ' is-done' : '') + (s.overdue ? ' is-late' : '') + '"><button type="button" class="gd-check" role="checkbox" aria-checked="' + s.done + '" aria-label="' + esc(s.title) + '" data-action="g-step" data-value="' + esc(s.id) + '"><span aria-hidden="true">' + (s.done ? '✓' : '') + '</span></button><div class="gd-step-body"><strong>' + esc(s.title) + '</strong><p>' + esc(s.how) + '</p>' + (links && !s.done ? '<p class="gd-step-links">' + links + '</p>' : '') + '</div><div class="gd-step-when"><span>' + (s.who && !s.done ? avatar(s.who, 'is-small') : '') + esc(when) + '</span>' + (s.done ? '' : '<small>' + s.minutes + ' min</small>' + (s.overdue ? act('Move a week', 'g-move', s.id, 'linkbtn') : '') + '<details class="gd-date" data-disclosure="date:' + esc(s.id) + '"><summary>Date and who</summary><form data-form="g-step-date" data-id="' + esc(s.id) + '"><input type="date" name="due" aria-label="New date for ' + esc(s.title) + '" min="' + esc(g.asOf) + '" value="' + esc(s.due) + '" required><button class="btn secondary" type="submit">Save</button></form>' + whoTiles(s) + '</details>') + '</div></div>';
  }

  function areaView(g, id, ctx) {
    TEAM = (ctx && ctx.team) || [];
    var a = area(g, id); if (!a) return home(g);
    // Name only what this area alone still holds back.
    var unlocks = g.areas.filter(function (x) { return x.locked && x.after.indexOf(a.id) >= 0 && x.unlockedBy.length === 1; });
    var lock = a.locked ? '<section class="gd-note"><div>' + flame(false) + '<div><strong>Opens after ' + esc(a.unlockedBy.join(' and ')) + '.</strong><p>You can start early if you like.</p></div></div>' + act('Open it now', 'g-open-area', a.id, 'btn secondary') + '</section>' : '';
    var decisions = a.decisions.map(function (d) {
      if (d.status === 'open') return '<div class="gd-decision"><div><small>Decision · ' + esc(dueText(d).toLowerCase()) + '</small><strong>' + esc(d.title) + '</strong></div>' + act('Decide', 'g-decide', d.id) + '</div>';
      return '<div class="gd-decision is-made"><div><small>' + (d.status === 'made' ? 'You chose' : 'Already in place') + '</small><strong>' + esc(d.status === 'made' ? d.chosen.label : d.title) + '</strong>' + (d.chosen ? swatches(d.chosen.palette) : '') + '</div>' + act(d.status === 'made' ? 'Change' : 'Review', 'g-decide', d.id, 'linkbtn') + '</div>';
    }).join('');
    // Show a few steps at a time; the rest and the finished ones sit behind a tap.
    var optional = a.steps.filter(function (s) { return !s.done && s.canWait; });
    var todo = a.steps.filter(function (s) { return !s.done && !s.canWait; }), finished = a.steps.filter(function (s) { return s.done; }), SHOW = 4;
    var row = function (s) { return stepRow(s, g); };
    var steps = todo.slice(0, SHOW).map(row).join('') +
      (todo.length > SHOW ? '<details class="gd-fold" data-disclosure="more:' + esc(a.id) + '"><summary>' + (todo.length - SHOW) + ' more step' + (todo.length - SHOW === 1 ? '' : 's') + ' after these</summary>' + todo.slice(SHOW).map(row).join('') + '</details>' : '') +
      (optional.length || a.later.length ? '<details class="gd-fold" data-disclosure="later:' + esc(a.id) + '"><summary>Can wait until after you open (' + (optional.length + a.later.length) + ')</summary>' + optional.map(row).join('') + (a.later.length ? '<ul class="gd-later">' + a.later.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') + '</details>' : '') +
      (finished.length ? '<details class="gd-fold" data-disclosure="done:' + esc(a.id) + '"><summary>' + (a.lit ? 'In place from your answers' : 'Done') + ' (' + finished.length + ')</summary>' + finished.map(row).join('') + '</details>' : '') +
      (!a.steps.length && a.decisions.some(function (d) { return d.status === 'open'; }) ? '<p class="gd-muted">Your steps appear once you decide.</p>' : '');
    var side = '<section class="gd-card gd-progress"><p class="gd-eyebrow">' + esc(a.done ? 'Lit' : a.doneCount + ' of ' + a.total + ' done') + '</p><div class="gd-bar"><span style="width:' + (a.total ? Math.round(a.doneCount / a.total * 100) : 0) + '%"></span></div>' + (a.done ? '' : '<p class="gd-muted">Aim for ' + esc(fmt(a.target, true)) + '.</p>') + '</section>' +
      (unlocks.length && !a.done ? '<section class="gd-card gd-unlock">' + flame(false) + '<div><strong>Finish this to unlock ' + esc(unlocks.map(function (x) { return x.name; }).join(' and ')) + '</strong></div></section>' : '');
    return '<div class="gd">' + act('← My plan', 'nav', 'myplan', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">' + esc(a.name) + (a.done ? ' · lit' : '') + '</p><h1>' + esc(a.headline) + '</h1></div></header>' + lock +
      '<div class="gd-split"><section class="gd-card gd-list">' + decisions + steps + '</section><div class="gd-side">' + side + '</div></div></div>';
  }

  function decideView(g, id, ctx) {
    var d = decision(g, id); if (!d) return home(g);
    var a = area(g, d.areaId);
    var blanks = g.blanks.filter(function (b) { return d.blanks.indexOf(b.id) >= 0; });
    var nameBlank = d.blanks.indexOf('practice_name') >= 0;
    var name = g.practiceName || 'Your Practice';
    var cards = d.options.map(function (o) {
      var chosen = d.chosen && d.chosen.option === o.id;
      var preview = o.palette.length ? '<span class="gd-preview" style="background:' + esc(o.palette[0]) + ';color:' + esc(o.palette[3]) + '"><b>' + esc(name) + '</b><i style="color:' + esc(o.palette[2]) + '">AESTHETICS</i></span>' : '';
      return '<article class="gd-option' + (o.pick ? ' is-pick' : '') + (chosen ? ' is-chosen' : '') + '"><div class="gd-option-top">' + logo(o) + '<h2>' + esc(o.label) + '</h2>' + (o.pick ? '<span class="gd-badge">Our pick for you</span>' : '') + '</div>' + preview + swatches(o.palette) + '<p class="gd-best">' + esc(o.bestIf) + '</p>' + (o.price ? '<p class="gd-price">' + esc(o.price) + '</p>' : '') +
        (o.points.length ? '<ul>' + o.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
        (o.link ? '<p class="gd-step-links"><a href="' + esc(o.link) + '" target="_blank" rel="noopener noreferrer">' + esc(o.linkLabel) + ' ↗</a></p>' : '') +
        act(chosen ? 'Chosen ✓' : (o.logo || o.palette.length ? 'Choose ' + esc(o.label) : 'Choose this'), 'g-choose', d.id + '|' + o.id, chosen ? 'btn secondary' : 'btn') + '</article>';
    }).join('');
    var setup = d.options.some(function (o) { return o.weCanSetUp; }) ? '<section class="gd-setup">' + (d.setupRequested
      ? '<div><strong>Noted.</strong> <span>' + esc(ctx && ctx.setupNote ? ctx.setupNote : 'Setup help is opening soon. We saved your interest in this browser.') + '</span></div>'
      : '<div><strong>Rather not do it yourself?</strong> <span>We can set this up for you.</span></div>' + act('Ask us to set it up', 'g-setup', d.id, 'btn secondary')) + '</section>' : '';
    var other = '<details class="gd-other"' + (d.chosen && d.chosen.option === 'other' ? ' open' : '') + '><summary>' + esc(d.otherLabel) + '</summary><form data-form="g-other" data-id="' + esc(d.id) + '"><label>What will you use? (optional)<input type="text" name="other" maxlength="80" value="' + esc(d.chosen && d.chosen.option === 'other' && d.chosen.label !== d.otherLabel ? d.chosen.label : '') + '"></label><button class="btn secondary" type="submit">Use this</button></form></details>';
    var lead = d.pickWhy || d.why;
    var priced = (d.options.find(function (o) { return o.priceCheckedOn; }) || {}).priceCheckedOn || '';
    return '<div class="gd">' + act('← ' + esc(a.name), 'g-area', a.id, 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">' + esc(a.name) + ' · ' + esc(d.status === 'open' ? 'decide by ' + fmt(d.due) : 'your decision') + '</p><h1>' + esc(d.title) + '</h1><p class="gd-lead">' + esc(lead) + '</p></div></header>' +
      (blanks.length || nameBlank ? '<section class="gd-card gd-ask">' + (nameBlank ? blankControl({ id: 'practice_name', ask: 'What will you call your practice?', type: 'text' }, g) : '') + blanks.filter(function (b) { return b.id !== 'practice_name'; }).map(function (b) { return blankControl(b, g); }).join('') + '</section>' : '') +
      '<div class="gd-options">' + cards + '</div>' + (priced ? '<p class="gd-fine">Advertised prices, checked ' + esc(fmt(priced, true)) + ' on each company’s own site. They change. Confirm before you pay.</p>' : '') + setup + '<div class="gd-foot">' + other + act('Remind me later', 'g-area', a.id, 'linkbtn') + '</div></div>';
  }

  function momentView(g, id) {
    var a = area(g, id); if (!a) return home(g);
    var unlocked = g.areas.filter(function (x) { return x.after.indexOf(a.id) >= 0 && !x.locked && !x.done; });
    var nextArea = unlocked[0] || area(g, g.nextAreaId);
    return '<div class="gd"><section class="gd-moment"><div class="gd-moment-flames">' + g.areas.map(function (x) { return flame(x.done, x.id === a.id ? 'is-new' : ''); }).join('') + '</div><p class="gd-eyebrow gd-gold">' + esc(a.name) + ' is lit</p><h1>' + esc(a.done && g.litCount === g.areas.length ? 'Every candle is lit.' : 'That one is done.') + '</h1><p>' + esc(g.litCount + ' of ' + g.areas.length + ' on your road to opening.') + '</p>' +
      unlocked.map(function (x) { return '<div class="gd-unlocked"><span>Unlocked</span><strong>' + esc(x.name) + ' · aim for ' + esc(fmt(x.target, true)) + '</strong></div>'; }).join('') +
      (nextArea ? act('Start ' + esc(nextArea.name) + ' →', 'g-area', nextArea.id) : act('Back to today', 'nav', 'today')) + (nextArea ? act('Back to today', 'nav', 'today', 'linkbtn') : '') + '</section></div>';
  }

  function teamCard(g, team) {
    var open = function (name) { var n = 0; g.areas.forEach(function (a) { a.steps.forEach(function (s) { if (!s.done && s.who === name) n++; }); }); return n; };
    return '<section class="gd-card"><p class="gd-eyebrow">Your team</p><strong>Share the work.</strong>' +
      team.map(function (name) { var n = open(name); return '<div class="gd-person">' + avatar(name) + '<span><b>' + esc(name) + '</b><small>' + (n ? n + ' step' + (n === 1 ? '' : 's') + ' to do' : 'Nothing assigned yet') + '</small></span>' + (n ? act('Send their list', 'g-team-share', name, 'linkbtn') : '') + act('Remove', 'g-team-remove', name, 'linkbtn gd-quiet') + '</div>'; }).join('') +
      '<form class="gd-blank" data-form="team" data-id=""><label>Add a partner, friend or helper<input type="text" name="name" maxlength="50" placeholder="First name" required></label><button class="btn secondary" type="submit">Add</button></form>' +
      '<p class="gd-fine">Give someone a step from its "Date and who" link. They cannot open your plan yet, so send them their list by message.</p></section>';
  }
  function planView(g, ctx) {
    ctx = ctx || {};
    var month = /^\d{4}-\d{2}$/.test(ctx.month || '') ? ctx.month : g.asOf.slice(0, 7);
    var first = month + '-01', y = Number(month.slice(0, 4)), m = Number(month.slice(5, 7));
    var days = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = (G.weekday(first) + 6) % 7;
    var events = g.events.concat((ctx.extra || []).filter(function (e) { return G.isDate(e.date); }).map(function (e) { return { date: e.date, title: e.title, kind: 'date' }; }));
    for (var d = 1; d <= days; d++) { var day = month + '-' + String(d).padStart(2, '0'); if (G.weekday(day) === 1 && day >= g.asOf) events.push({ date: day, title: 'Weekly check-in', kind: 'routine' }); }
    events.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var inMonth = events.filter(function (e) { return e.date.slice(0, 7) === month; });
    var cells = '';
    for (var i = 0; i < Math.ceil((lead + days) / 7) * 7; i++) {
      var n = i - lead + 1, date = n >= 1 && n <= days ? month + '-' + String(n).padStart(2, '0') : '';
      var list = date ? inMonth.filter(function (e) { return e.date === date; }) : [];
      cells += '<div class="gd-cell' + (date ? '' : ' is-out') + (date === g.asOf ? ' is-today' : '') + '">' + (date ? '<span class="gd-daynum">' + n + '</span>' : '') + list.slice(0, 2).map(function (e) { return '<span class="gd-ev is-' + e.kind + '">' + esc(e.title) + '</span>'; }).join('') + (list.length > 2 ? '<span class="gd-more">+' + (list.length - 2) + ' more</span>' : '') + '</div>';
    }
    var agenda = inMonth.filter(function (e) { return e.kind !== 'routine'; });
    var prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7), next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
    var title = new Date(first + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
    var late = g.events.filter(function (e) { return e.kind === 'step' && !e.decision && e.date < g.asOf; }).length;
    return '<div class="gd">' + act('← My plan', 'nav', 'myplan', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">Calendar</p><h1>' + esc(title) + '</h1></div><div class="gd-monthnav">' + act('←', 'g-month', prev, 'gd-chip') + act('Today', 'g-month', g.asOf.slice(0, 7), 'gd-chip') + act('→', 'g-month', next, 'gd-chip') + '</div></header>' +
      (late ? '<section class="gd-note"><div><div><strong>' + late + ' step' + (late === 1 ? ' has' : 's have') + ' slipped.</strong><p>That is normal. Move them to this week.</p></div></div>' + act('Move them', 'g-move-late', '', 'btn secondary') + '</section>' : '') +
      '<div class="gd-split gd-split-wide"><section class="gd-card gd-cal"><div class="gd-legend"><span><i class="is-step"></i>Your steps</span><span><i class="is-date"></i>Dates to keep</span><span><i class="is-routine"></i>Routine</span></div><div class="gd-grid gd-grid-head">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="gd-grid">' + cells + '</div>' +
      '<div class="gd-agenda">' + (agenda.length ? agenda.map(function (e) { return '<div class="gd-row"><span><i class="gd-dot is-' + e.kind + '"></i>' + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></div>'; }).join('') : '<p class="gd-muted">Nothing dated this month.</p>') + '</div></section>' +
      '<div class="gd-side">' + teamCard(g, ctx.team || []) + '<section class="gd-card"><p class="gd-eyebrow">Routine</p><strong>Monday check-in · 15 min</strong><p class="gd-muted">See the week. Move what slipped.</p>' + (ctx.routineDone ? '<p class="gd-done-note">Done this week ✓</p>' : act('Done for this week', 'routine', 'weekly', 'btn secondary')) + '</section>' +
      '<section class="gd-card"><p class="gd-eyebrow">Working back from</p><p class="gd-bigdate">' + esc(g.openingDate ? fmt(g.openingDate, true) : 'No date yet') + '</p><form class="gd-blank" data-form="g-blank" data-id="opening_date"><label>' + (g.openingDate ? 'Change opening date' : 'Set your opening date') + '<input type="date" name="value" min="' + esc(g.asOf) + '" value="' + esc(g.openingDate) + '" required></label><button class="btn secondary" type="submit">Save</button></form></section>' +
      '<section class="gd-card"><p class="gd-eyebrow">Reminders</p><strong>Put these dates in your own calendar.</strong><p class="gd-muted">Works with Google, Apple and Outlook. Add it again when dates move.</p>' + act('Add to my calendar', 'g-ics', '', 'btn secondary') + '</section>' +
      '<section class="gd-card"><form class="gd-blank" data-form="calendar" data-id=""><label>Add a date to keep<input type="text" name="title" maxlength="120" placeholder="Insurance quote ends" required></label><label>Date<input type="date" name="due" required></label><button class="btn secondary" type="submit">Add</button></form></section></div></div></div>';
  }

  var STATUS = { todo: 'Not yet', onfile: 'On file', na: 'Not needed' };
  function complyView(g, ctx) {
    ctx = ctx || {};
    var s = g.complySummary;
    var rows = g.comply.map(function (c) {
      var badge = c.status === 'na' ? '<span class="gd-tag">Not needed</span>' : c.expired ? '<span class="gd-tag is-warn">Renewal passed</span>' : c.status === 'onfile' ? '<span class="gd-tag is-ok">' + (c.scope ? 'Checked' : 'On file') + '</span>' : c.scope ? '<span class="gd-tag is-warn">Check your scope</span>' : '<span class="gd-tag">Not yet</span>';
      var renew = c.status === 'onfile' && c.renews ? '<small>Renews ' + esc(fmt(c.renews, true)) + ', ' + esc(c.renews.slice(0, 4)) + '</small>' : '';
      return '<details class="gd-comply' + (c.status === 'onfile' && !c.expired ? ' is-done' : '') + '" data-disclosure="comply:' + esc(c.id) + '"><summary><span class="gd-check-dot" aria-hidden="true">' + (c.status === 'onfile' && !c.expired ? '✓' : '') + '</span><span class="gd-comply-main"><strong>' + esc(c.title) + '</strong><small>' + esc(c.savedNote || c.note) + '</small></span><span class="gd-comply-state">' + renew + badge + '</span></summary>' +
        '<form data-form="g-comply" data-id="' + esc(c.id) + '"><label>Where are you with this?<select name="status">' + [['todo', 'Not yet'], ['onfile', c.scope ? 'I checked with my board' : 'On file'], ['na', 'Not needed for me']].map(function (o) { return '<option value="' + o[0] + '"' + (c.status === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        (c.canRenew ? '<label>Renews on (optional)<input type="date" name="renews" value="' + esc(c.renews) + '"></label>' : '') +
        '<label>Where you keep it (optional)<input type="text" name="note" maxlength="120" value="' + esc(c.savedNote) + '" placeholder="Blue folder, or Google Drive"></label>' +
        (c.link ? '<p class="gd-step-links"><a href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">' + esc(c.linkLabel) + ' ↗</a></p>' : '') + '<button class="btn secondary" type="submit">Save</button></form></details>';
    }).join('');
    var soon = g.comply.filter(function (c) { return c.dueSoon || c.expired; });
    return '<div class="gd">' + act('← My plan', 'nav', 'myplan', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">' + esc(ctx.who || 'Your paperwork') + '</p><h1>' + (s.scopeOpen ? s.scopeOpen + ' service' + (s.scopeOpen === 1 ? '' : 's') + ' to check first.' : s.onFile + ' of ' + s.total + ' on file.') + '</h1></div></header>' +
      '<div class="gd-split gd-split-wide"><section class="gd-card gd-list">' + rows + '</section><div class="gd-side">' +
      (soon.length ? '<section class="gd-card"><p class="gd-eyebrow">Coming up</p>' + soon.map(function (c) { return '<p><strong>' + esc(c.title) + '</strong><br><span class="gd-muted">' + (c.expired ? 'Renewal date passed ' : 'Renews ') + esc(fmt(c.renews)) + '</span></p>'; }).join('') + '</section>' : '') +
      (g.official && g.official.links.length ? '<section class="gd-card"><p class="gd-eyebrow">From the source · ' + esc(g.official.state) + '</p>' + g.official.links.map(function (l) { return '<a class="gd-row gd-insurer" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer"><span><b>' + esc(l.label) + ' ↗</b></span></a>'; }).join('') + '<p class="gd-fine">Official pages, checked ' + esc(fmt(g.official.checkedOn, true)) + '.</p></section>' : '') +
      (g.board ? '<section class="gd-card"><p class="gd-eyebrow">Who decides</p><strong>Your board, not this app.</strong><p class="gd-step-links"><a href="' + esc(g.board.url) + '" target="_blank" rel="noopener noreferrer">' + esc(g.board.label) + ' ↗</a></p></section>' : '') +
      (g.comply.some(function (c) { return c.insurance && c.status === 'todo'; }) ? '<section class="gd-card"><p class="gd-eyebrow">Need insurance?</p><strong>Ask two of these for a quote.</strong>' + g.insurers.map(function (i) { return '<a class="gd-row gd-insurer" href="' + esc(i.url) + '" target="_blank" rel="noopener noreferrer"><span><b>' + esc(i.name) + ' ↗</b><small>' + esc(i.statement) + '</small></span></a>'; }).join('') + '<p class="gd-fine">From each company’s own site, checked ' + esc(fmt(g.insurers.length ? g.insurers[0].checkedOn : g.asOf)) + '. We are not paid by any of them.</p>' + act('Questions to ask them', 'nav', 'documents', 'linkbtn') + '</section>' : '') +
      '</div></div><p class="gd-fine">We show what exists. Your board, attorney and insurer confirm what applies to you. Keep the documents themselves somewhere safe; uploading them here is coming later.</p></div>';
  }

  function practiceView(g, ctx) {
    ctx = ctx || {};
    function tile(label, sub, action, value) { return '<button type="button" class="gd-tile" data-action="' + action + '" data-value="' + esc(value) + '"><strong>' + esc(label) + '</strong><small>' + esc(sub) + '</small></button>'; }
    var made = []; g.areas.forEach(function (a) { a.decisions.forEach(function (d) { if (d.status === 'made') made.push(d); }); });
    var brand = made.find(function (d) { return d.chosen.palette.length; });
    var dates = g.events.filter(function (e) { return e.kind === 'date' || e.kind === 'opening'; }).slice(0, 4);
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">My practice</p><h1>' + esc(g.practiceName || 'Everything in one place.') + '</h1></div>' + act('Download my guide', 'download', '', 'btn secondary') + '</header>' +
      '<div class="gd-tiles">' + tile('My inventory', ctx.inventoryCount ? ctx.inventoryCount + ' item' + (ctx.inventoryCount === 1 ? '' : 's') + (ctx.inventoryLow ? ', ' + ctx.inventoryLow + ' running low' : '') : 'What you have and where it is', 'nav', 'inventory') + tile('Room and purchases', 'What you own and what to buy', 'nav', 'purchases') + tile('Digital tools', 'Accounts and subscriptions', 'nav', 'digital') + tile('To-dos and team', 'Your own tasks and helpers', 'nav', 'work') + tile('Meetings', 'Questions for your landlord, broker and board', 'nav', 'documents') + tile('Full written plan', 'Everything from your assessment', 'nav', 'results') + '</div>' +
      '<p class="gd-muted">' + act('Download the detailed written report (PDF)', 'download-detail', '', 'linkbtn') + '</p>' +
      '<div class="gd-split gd-split-even"><section class="gd-card"><h2>Decided</h2>' + (made.length ? made.map(function (d) { return '<button type="button" class="gd-row" data-action="g-decide" data-value="' + esc(d.id) + '"><span>' + esc(d.title.replace(/\?$/, '')) + '</span><small>' + esc(d.chosen.label) + '</small></button>'; }).join('') : '<p class="gd-muted">Your choices will collect here.</p>') + '</section>' +
      '<section class="gd-card"><h2>Your look</h2>' + (brand ? '<span class="gd-preview" style="background:' + esc(brand.chosen.palette[0]) + ';color:' + esc(brand.chosen.palette[3]) + '"><b>' + esc(g.practiceName || 'Your Practice') + '</b><i style="color:' + esc(brand.chosen.palette[2]) + '">AESTHETICS</i></span>' + swatches(brand.chosen.palette) + '<p class="gd-muted">' + brand.chosen.palette.map(esc).join(' · ') + '</p>' + act('Download logo', 'g-logo', '', 'linkbtn') : '<p class="gd-muted">Unlocks with Branding.</p>') + '</section>' +
      '<section class="gd-card"><h2>Dates to keep</h2>' + (dates.length ? dates.map(function (e) { return '<div class="gd-row"><span>' + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></div>'; }).join('') : '<p class="gd-muted">No dates yet.</p>') + act('Open my plan →', 'nav', 'plan', 'linkbtn') + '</section></div></div>';
  }


  /* The slim inventory: what she has, how many, where it is, with a photo. */
  function inventoryView(inv, kinds) {
    var options = function (selected) { return kinds.map(function (k) { return '<option value="' + esc(k[0]) + '"' + (k[0] === selected ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join(''); };
    var camera = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
    var card = function (i) {
      var low = i.low && i.qty <= i.low;
      return '<article class="gd-inv' + (low ? ' is-low' : '') + '"><span class="gd-thumb">' + camera + (i.photo ? '<img data-photo="' + esc(i.id) + '" alt="Photo of ' + esc(i.name) + '" hidden>' : '') + '</span>' +
        '<div class="gd-inv-main"><strong>' + esc(i.name) + '</strong><small>' + esc(i.where || 'No place set') + '</small>' + (low ? '<span class="gd-tag is-warn">Running low</span>' : '') + '</div>' +
        '<div class="gd-qty" role="group" aria-label="How many ' + esc(i.name) + '">' + act('−', 'g-inv-adjust', i.id + '|-1', 'gd-qty-btn') + '<output aria-live="polite">' + i.qty + '</output>' + act('+', 'g-inv-adjust', i.id + '|1', 'gd-qty-btn') + '</div>' +
        '<details class="gd-inv-edit" data-disclosure="inv:' + esc(i.id) + '"><summary>Edit</summary><form data-form="g-inv-edit" data-id="' + esc(i.id) + '"><label>Name<input type="text" name="name" maxlength="60" value="' + esc(i.name) + '" required></label><label>Where is it?<input type="text" name="where" maxlength="60" value="' + esc(i.where) + '"></label><label>Tell me when I have this many or fewer<input type="number" name="low" min="0" max="9999" inputmode="numeric" value="' + (i.low || '') + '"></label><label>' + (i.photo ? 'Replace the photo' : 'Add a photo') + '<input type="file" name="photo" accept="image/*" capture="environment"></label><div class="gd-inv-actions"><button class="btn secondary" type="submit">Save</button>' + act('Remove', 'g-inv-remove', i.id, 'linkbtn') + '</div></form></details></article>';
    };
    var list = inv.groups.map(function (g) { return '<section class="gd-card gd-inv-group"><h2>' + esc(g.label) + (g.items.length > 1 ? 's' : '') + ' <small>' + g.items.length + '</small></h2>' + g.items.map(card).join('') + '</section>'; }).join('');
    var head = '<div class="gd">' + act('← My practice', 'nav', 'practice', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">My inventory</p><h1>' + (inv.count ? 'What you have.' : 'Start your list.') + '</h1><p class="gd-lead">Machines, products and supplies in one place. Add a photo so you know which one it is and where it lives.</p></div>' + (inv.count ? '<span class="gd-pill">' + inv.count + ' item' + (inv.count === 1 ? '' : 's') + (inv.low.length ? ' · ' + inv.low.length + ' running low' : '') + '</span>' : '') + '</header>';
    var addPanel = '<details class="gd-card gd-inv-add" ' + (inv.count ? '' : ' open') + '><summary>Add something</summary><form data-form="g-inv-add" data-id=""><label>What is it?<input type="text" name="name" maxlength="60" placeholder="Hydro machine, cleanser, cotton rounds" required></label><label>Type<select name="kind">' + options('product') + '</select></label><label>How many?<input type="number" name="qty" min="0" max="9999" inputmode="numeric" value="1" required></label><label>Where is it?<input type="text" name="where" maxlength="60" placeholder="Back room, top shelf"></label><label>Tell me when I have this many or fewer (optional)<input type="number" name="low" min="0" max="9999" inputmode="numeric"></label><label>Photo (optional)<input type="file" name="photo" accept="image/*" capture="environment"></label><button class="btn" type="submit">Add to my inventory</button></form></details>';
    return head + (inv.count ? list + addPanel : addPanel) + '<p class="gd-fine">A simple count for your own use, saved in this browser. Photos stay on this device. Keep lot numbers, expiry dates and client records in your clinical system.</p></div>';
  }


  function money(n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  /* Today's first card: how ready she is, whether her date is at risk, and her numbers so far. */
  function readyCard(g, ctx) {
    var t = g.timing, m = ctx && ctx.money;
    var tiles = m ? '<div class="gd-money"><button type="button" class="gd-tile" data-action="nav" data-value="costs"><small>Priced so far to open</small><strong>' + money(m.toOpen) + '</strong><small>' + (m.toOpenUnknown ? m.toOpenUnknown + ' still to price' : 'All priced') + '</small></button><button type="button" class="gd-tile" data-action="nav" data-value="costs"><small>Each month so far</small><strong>' + money(m.monthly) + '</strong><small>' + (m.monthlyUnknown ? m.monthlyUnknown + ' still to price' : 'All priced') + '</small></button></div>' : '';
    return '<section class="gd-card gd-ready"><div class="gd-ready-top"><strong>Your opening readiness</strong>' + (t.status === 'tight' ? '<span class="gd-tag is-warn">At risk</span>' : t.status === 'ok' ? '<span class="gd-tag is-ok">On track</span>' : '') + '</div><p class="gd-ready-num">' + g.readiness.percent + '%</p><div class="gd-bar" role="progressbar" aria-label="Opening readiness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + g.readiness.percent + '"><span style="width:' + g.readiness.percent + '%"></span></div><p class="gd-muted">' + esc(t.text) + '</p>' + tiles + '</section>';
  }
  /* My plan: the whole road in one list. */
  function myPlanView(g) {
    var row = function (n, title, sub, pct, action, value, state) { return '<button type="button" class="gd-phase is-' + state + '" data-action="' + action + '" data-value="' + esc(value) + '"><span class="gd-phase-n">' + (state === 'done' ? '✓' : n) + '</span><span class="gd-phase-main"><strong>' + esc(title) + '</strong><small>' + esc(sub) + '</small><span class="gd-bar"><span style="width:' + pct + '%"></span></span></span><span class="gd-phase-pct">' + (state === 'locked' ? 'Later' : pct + '%') + '</span></button>'; };
    var m = g.menu, rows = [row(1, 'Define your practice', m.done ? 'Opening with ' + (m.now.map(function (x) { return x.name; }).join(', ') || 'nothing yet') : 'Choose what you open with', m.done ? 100 : 0, m.needsServices ? 'edit' : 'g-menu', '', m.done ? 'done' : g.next && g.next.kind === 'menu' ? 'next' : 'open')];
    g.areas.forEach(function (a, i) { rows.push(row(i + 2, a.name, a.headline, a.total ? Math.round(a.doneCount / a.total * 100) : 0, 'g-area', a.id, a.status)); });
    var c = g.complySummary;
    rows.push(row(g.areas.length + 2, 'Paperwork', c.onFile + ' of ' + c.total + ' on file', c.total ? Math.round(c.onFile / c.total * 100) : 0, 'nav', 'comply', c.total && c.onFile === c.total ? 'done' : 'open'));
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">My plan</p><h1>Your road to opening.</h1></div><div class="gd-monthnav">' + act('Calendar', 'nav', 'plan', 'gd-chip') + act('Paperwork', 'nav', 'comply', 'gd-chip') + '</div></header><section class="gd-card gd-phases">' + rows.join('') + '</section></div>';
  }
  /* My stack: everything she uses, owns or still has to choose, in one list. */
  function stackView(g, ctx) {
    ctx = ctx || {};
    var rows = [];
    g.areas.forEach(function (a) { a.decisions.forEach(function (d) {
      var o = d.chosen && d.chosen.option !== 'other' ? d.options.find(function (x) { return x.id === d.chosen.option; }) : null;
      var status = d.status === 'made' ? ['Chosen', 'is-ok'] : d.status === 'settled' ? ['Already have', 'is-ok'] : a.locked ? ['Later', ''] : ['Decision needed', 'is-warn'];
      rows.push('<button type="button" class="gd-stack" data-action="g-decide" data-value="' + esc(d.id) + '">' + (o ? logo(o) : picture('boxes')) + '<span class="gd-stack-main"><strong>' + esc(d.chosen ? d.chosen.label : d.title.replace(/\?$/, '')) + '</strong><small>' + esc(a.name) + (d.chosen ? ' · ' + d.title.replace(/\?$/, '') : '') + '</small></span><span class="gd-tag ' + status[1] + '">' + status[0] + '</span></button>');
    }); });
    var owned = (ctx.owned || []).map(function (label) { return '<div class="gd-stack">' + picture('boxes') + '<span class="gd-stack-main"><strong>' + esc(label) + '</strong><small>From your answers</small></span><span class="gd-tag is-ok">Already have</span></div>'; }).join('');
    var insight = ctx.hasBooking ? '<section class="gd-note"><div><div><strong>You already have a booking tool.</strong><p>Check what its plan includes before you pay for another subscription.</p></div></div></section>' : '';
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">My stack</p><h1>What you use and what you still choose.</h1></div></header>' + insight + '<section class="gd-card gd-stack-list">' + rows.join('') + owned + '</section>' +
      '<section class="gd-card"><div class="gd-ready-top"><strong>Machines, products and supplies</strong>' + act(ctx.inventoryCount ? 'Open my inventory (' + ctx.inventoryCount + ')' : 'Start my inventory', 'nav', 'inventory', 'btn secondary') + '</div></section></div>';
  }
  /* Costs: her own numbers in, monthly overhead and break-even out. */
  function simulatorView(sim) {
    var i = sim.inputs, field = function (name, label) { return '<label>' + label + '<span class="gd-dollar"><input type="number" name="' + name + '" min="0" max="1000000" step="1" inputmode="decimal" value="' + (i[name] === null ? '' : i[name]) + '"></span></label>'; };
    var out = sim.monthly > 0 ? '<div class="gd-money"><div class="gd-tile"><small>Monthly overhead' + (sim.complete ? '' : ' so far') + '</small><strong>' + money(sim.monthly) + '</strong></div><div class="gd-tile"><small>Yearly overhead' + (sim.complete ? '' : ' so far') + '</small><strong>' + money(sim.annual) + '</strong></div></div>' : '';
    var even = sim.losing ? '<p class="gd-suggest"><strong>Each treatment costs more than it earns.</strong> Raise the price or lower the cost per treatment.</p>' : sim.treatments !== null ? '<p class="gd-suggest"><strong>' + sim.treatments + ' treatment' + (sim.treatments === 1 ? '' : 's') + ' a month</strong> covers your overhead. That is before paying yourself, taxes and loan payments.</p>' : '';
    return '<div class="gd gd-sim"><header class="gd-head"><div><p class="gd-eyebrow">Costs</p><h1>What will it take to stay open?</h1><p class="gd-lead">Put in your own numbers. Change one and see what it does.</p></div></header><section class="gd-card"><form class="gd-sim-form" data-form="g-sim" data-id="">' + field('rent', 'Rent each month') + field('software', 'Software each month') + field('insurance', 'Insurance each month') + field('other', 'Other monthly bills') + field('price', 'Price of one treatment') + field('variable', 'Supplies used per treatment') + '<button class="btn" type="submit">Work it out</button></form>' + out + even + '<p class="gd-fine">Your numbers only. Nothing here is an estimate from us, and a blank is not counted as zero.</p></section></div>';
  }

  root.MMGuideView = { home: home, myPlan: myPlanView, stack: stackView, simulator: simulatorView, inventory: inventoryView, menu: menuView, area: areaView, decide: decideView, moment: momentView, plan: planView, comply: complyView, practice: practiceView, fmt: fmt };
})(typeof globalThis === 'object' ? globalThis : this);
