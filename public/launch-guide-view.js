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
    microsoft: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="10.5" height="10.5" fill="#F25022"/><rect x="12.5" y="1" width="10.5" height="10.5" fill="#7FBA00"/><rect x="1" y="12.5" width="10.5" height="10.5" fill="#00A4EF"/><rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900"/></svg>'
  };
  function logo(o) { return LOGOS[o.logo] ? '<span class="gd-logo">' + LOGOS[o.logo] + '</span>' : o.palette.length ? '' : '<span class="gd-logo gd-initial" aria-hidden="true">' + esc(o.label.charAt(0)) + '</span>'; }
  function swatches(p) { return p.length ? '<span class="gd-swatches" aria-hidden="true">' + p.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span>' : ''; }
  function area(g, id) { return g.areas.find(function (a) { return a.id === id; }); }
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
    return '<div class="gd-candles" role="list">' + g.areas.map(function (a) {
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
      : n.kind === 'decision'
        ? '<section class="gd-next"><p class="gd-eyebrow">One decision · ' + esc(dueText(n).toLowerCase()) + '</p><h2>' + esc(n.title) + '</h2><p>We’ll recommend a good choice. You decide.</p>' + act('Let’s decide →', 'g-decide', n.id) + '</section>'
        : '<section class="gd-next"><p class="gd-eyebrow">Next step · ' + n.minutes + ' min · ' + esc(dueText(n).toLowerCase()) + '</p><h2>' + esc(n.title) + '</h2><p>' + esc(n.why) + '</p>' + act('Open →', 'g-area', n.areaId) + '</section>';
    var blanks = g.homeBlanks.length ? '<section class="gd-card"><h2>Fill in the blanks</h2>' + g.homeBlanks.map(function (b) { return blankControl(b, g); }).join('') + '</section>' : '';
    var week = g.thisWeek.length ? '<section class="gd-card"><h2>This week</h2>' + g.thisWeek.map(function (e) { return '<button type="button" class="gd-row" data-action="' + (e.decision ? 'g-decide' : 'g-area') + '" data-value="' + esc(e.decision ? e.ref : e.areaId) + '"><span>' + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></button>'; }).join('') + act('See my plan →', 'nav', 'plan', 'linkbtn') + '</section>' : '';
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">' + (started ? 'Today' : 'From your assessment') + '</p><h1>' + esc(ctx.firstName && started ? 'One step closer, ' + ctx.firstName + '.' : title) + '</h1></div>' + chip + '</header>' +
      '<section class="gd-card gd-candle-card">' + candles(g) + '</section><div class="gd-split">' + nextCard + '<div class="gd-side">' + blanks + week + '</div></div></div>';
  }

  function stepRow(s, g) {
    var links = (s.link ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">' + esc(s.linkLabel) + ' ↗</a>' : '') + (s.goto ? act(esc(s.gotoLabel), 'nav', s.goto, 'linkbtn') : '') + (s.logo ? act('Download logo', 'g-logo', '', 'linkbtn') : '');
    var when = s.done ? (s.fromAssessment ? 'From your answers' : 'Done') : dueText(s);
    return '<div class="gd-step' + (s.done ? ' is-done' : '') + (s.overdue ? ' is-late' : '') + '"><button type="button" class="gd-check" role="checkbox" aria-checked="' + s.done + '" aria-label="' + esc(s.title) + '" data-action="g-step" data-value="' + esc(s.id) + '"><span aria-hidden="true">' + (s.done ? '✓' : '') + '</span></button><div class="gd-step-body"><strong>' + esc(s.title) + '</strong><p>' + esc(s.how) + '</p>' + (links && !s.done ? '<p class="gd-step-links">' + links + '</p>' : '') + '</div><div class="gd-step-when"><span>' + esc(when) + '</span>' + (s.done ? '' : '<small>' + s.minutes + ' min</small>' + (s.overdue ? act('Move a week', 'g-move', s.id, 'linkbtn') : '')) + '</div></div>';
  }

  function areaView(g, id) {
    var a = area(g, id); if (!a) return home(g);
    // Name only what this area alone still holds back.
    var unlocks = g.areas.filter(function (x) { return x.locked && x.after.indexOf(a.id) >= 0 && x.unlockedBy.length === 1; });
    var lock = a.locked ? '<section class="gd-note"><div>' + flame(false) + '<div><strong>Opens after ' + esc(a.unlockedBy.join(' and ')) + '.</strong><p>You can start early if you like.</p></div></div>' + act('Open it now', 'g-open-area', a.id, 'btn secondary') + '</section>' : '';
    var decisions = a.decisions.map(function (d) {
      if (d.status === 'open') return '<div class="gd-decision"><div><small>Decision · ' + esc(dueText(d).toLowerCase()) + '</small><strong>' + esc(d.title) + '</strong></div>' + act('Decide', 'g-decide', d.id) + '</div>';
      return '<div class="gd-decision is-made"><div><small>' + (d.status === 'made' ? 'You chose' : 'Already in place') + '</small><strong>' + esc(d.status === 'made' ? d.chosen.label : d.title) + '</strong>' + (d.chosen ? swatches(d.chosen.palette) : '') + '</div>' + act(d.status === 'made' ? 'Change' : 'Review', 'g-decide', d.id, 'linkbtn') + '</div>';
    }).join('');
    // Show a few steps at a time; the rest and the finished ones sit behind a tap.
    var todo = a.steps.filter(function (s) { return !s.done; }), finished = a.steps.filter(function (s) { return s.done; }), SHOW = 4;
    var row = function (s) { return stepRow(s, g); };
    var steps = todo.slice(0, SHOW).map(row).join('') +
      (todo.length > SHOW ? '<details class="gd-fold" data-disclosure="more:' + esc(a.id) + '"><summary>' + (todo.length - SHOW) + ' more step' + (todo.length - SHOW === 1 ? '' : 's') + ' after these</summary>' + todo.slice(SHOW).map(row).join('') + '</details>' : '') +
      (finished.length ? '<details class="gd-fold" data-disclosure="done:' + esc(a.id) + '"><summary>' + (a.lit ? 'In place from your answers' : 'Done') + ' (' + finished.length + ')</summary>' + finished.map(row).join('') + '</details>' : '') +
      (!a.steps.length && a.decisions.some(function (d) { return d.status === 'open'; }) ? '<p class="gd-muted">Your steps appear once you decide.</p>' : '');
    var side = '<section class="gd-card gd-progress"><p class="gd-eyebrow">' + esc(a.done ? 'Lit' : a.doneCount + ' of ' + a.total + ' done') + '</p><div class="gd-bar"><span style="width:' + (a.total ? Math.round(a.doneCount / a.total * 100) : 0) + '%"></span></div>' + (a.done ? '' : '<p class="gd-muted">Aim for ' + esc(fmt(a.target, true)) + '.</p>') + '</section>' +
      (unlocks.length && !a.done ? '<section class="gd-card gd-unlock">' + flame(false) + '<div><strong>Finish this to unlock ' + esc(unlocks.map(function (x) { return x.name; }).join(' and ')) + '</strong></div></section>' : '');
    return '<div class="gd">' + act('← Today', 'nav', 'today', 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">' + esc(a.name) + (a.done ? ' · lit' : '') + '</p><h1>' + esc(a.headline) + '</h1></div></header>' + lock +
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
      return '<article class="gd-option' + (o.pick ? ' is-pick' : '') + (chosen ? ' is-chosen' : '') + '"><div class="gd-option-top">' + logo(o) + '<h2>' + esc(o.label) + '</h2>' + (o.pick ? '<span class="gd-badge">Our pick for you</span>' : '') + '</div>' + preview + swatches(o.palette) + '<p class="gd-best">' + esc(o.bestIf) + '</p>' +
        (o.points.length ? '<ul>' + o.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
        (o.link ? '<p class="gd-step-links"><a href="' + esc(o.link) + '" target="_blank" rel="noopener noreferrer">' + esc(o.linkLabel) + ' ↗</a></p>' : '') +
        act(chosen ? 'Chosen ✓' : (o.logo || o.palette.length ? 'Choose ' + esc(o.label) : 'Choose this'), 'g-choose', d.id + '|' + o.id, chosen ? 'btn secondary' : 'btn') + '</article>';
    }).join('');
    var setup = d.options.some(function (o) { return o.weCanSetUp; }) ? '<section class="gd-setup">' + (d.setupRequested
      ? '<div><strong>Noted.</strong> <span>' + esc(ctx && ctx.setupNote ? ctx.setupNote : 'Setup help is opening soon. We saved your interest in this browser.') + '</span></div>'
      : '<div><strong>Rather not do it yourself?</strong> <span>We can set this up for you.</span></div>' + act('Ask us to set it up', 'g-setup', d.id, 'btn secondary')) + '</section>' : '';
    var other = '<details class="gd-other"' + (d.chosen && d.chosen.option === 'other' ? ' open' : '') + '><summary>' + esc(d.otherLabel) + '</summary><form data-form="g-other" data-id="' + esc(d.id) + '"><label>What will you use? (optional)<input type="text" name="other" maxlength="80" value="' + esc(d.chosen && d.chosen.option === 'other' && d.chosen.label !== d.otherLabel ? d.chosen.label : '') + '"></label><button class="btn secondary" type="submit">Use this</button></form></details>';
    var lead = d.pickWhy || d.why;
    return '<div class="gd">' + act('← ' + esc(a.name), 'g-area', a.id, 'linkbtn gd-back') + '<header class="gd-head"><div><p class="gd-eyebrow">' + esc(a.name) + ' · ' + esc(d.status === 'open' ? 'decide by ' + fmt(d.due) : 'your decision') + '</p><h1>' + esc(d.title) + '</h1><p class="gd-lead">' + esc(lead) + '</p></div></header>' +
      (blanks.length || nameBlank ? '<section class="gd-card gd-ask">' + (nameBlank ? blankControl({ id: 'practice_name', ask: 'What will you call your practice?', type: 'text' }, g) : '') + blanks.filter(function (b) { return b.id !== 'practice_name'; }).map(function (b) { return blankControl(b, g); }).join('') + '</section>' : '') +
      '<div class="gd-options">' + cards + '</div>' + setup + '<div class="gd-foot">' + other + act('Remind me later', 'g-area', a.id, 'linkbtn') + '</div></div>';
  }

  function momentView(g, id) {
    var a = area(g, id); if (!a) return home(g);
    var unlocked = g.areas.filter(function (x) { return x.after.indexOf(a.id) >= 0 && !x.locked && !x.done; });
    var nextArea = unlocked[0] || area(g, g.nextAreaId);
    return '<div class="gd"><section class="gd-moment"><div class="gd-moment-flames">' + g.areas.map(function (x) { return flame(x.done, x.id === a.id ? 'is-new' : ''); }).join('') + '</div><p class="gd-eyebrow gd-gold">' + esc(a.name) + ' is lit</p><h1>' + esc(a.done && g.litCount === g.areas.length ? 'Every candle is lit.' : 'That one is done.') + '</h1><p>' + esc(g.litCount + ' of ' + g.areas.length + ' on your road to opening.') + '</p>' +
      unlocked.map(function (x) { return '<div class="gd-unlocked"><span>Unlocked</span><strong>' + esc(x.name) + ' · aim for ' + esc(fmt(x.target, true)) + '</strong></div>'; }).join('') +
      (nextArea ? act('Start ' + esc(nextArea.name) + ' →', 'g-area', nextArea.id) : act('Back to today', 'nav', 'today')) + (nextArea ? act('Back to today', 'nav', 'today', 'linkbtn') : '') + '</section></div>';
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
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">Your plan</p><h1>' + esc(title) + '</h1></div><div class="gd-monthnav">' + act('←', 'g-month', prev, 'gd-chip') + act('Today', 'g-month', g.asOf.slice(0, 7), 'gd-chip') + act('→', 'g-month', next, 'gd-chip') + '</div></header>' +
      (late ? '<section class="gd-note"><div><div><strong>' + late + ' step' + (late === 1 ? ' has' : 's have') + ' slipped.</strong><p>That is normal. Move them to this week.</p></div></div>' + act('Move them', 'g-move-late', '', 'btn secondary') + '</section>' : '') +
      '<div class="gd-split gd-split-wide"><section class="gd-card gd-cal"><div class="gd-legend"><span><i class="is-step"></i>Your steps</span><span><i class="is-date"></i>Dates to keep</span><span><i class="is-routine"></i>Routine</span></div><div class="gd-grid gd-grid-head">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="gd-grid">' + cells + '</div>' +
      '<div class="gd-agenda">' + (agenda.length ? agenda.map(function (e) { return '<div class="gd-row"><span><i class="gd-dot is-' + e.kind + '"></i>' + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></div>'; }).join('') : '<p class="gd-muted">Nothing dated this month.</p>') + '</div></section>' +
      '<div class="gd-side"><section class="gd-card"><p class="gd-eyebrow">Routine</p><strong>Monday check-in · 15 min</strong><p class="gd-muted">See the week. Move what slipped.</p>' + (ctx.routineDone ? '<p class="gd-done-note">Done this week ✓</p>' : act('Done for this week', 'routine', 'weekly', 'btn secondary')) + '</section>' +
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
    return '<div class="gd"><header class="gd-head"><div><p class="gd-eyebrow">' + esc(ctx.who || 'Your paperwork') + '</p><h1>' + (s.scopeOpen ? s.scopeOpen + ' service' + (s.scopeOpen === 1 ? '' : 's') + ' to check first.' : s.onFile + ' of ' + s.total + ' on file.') + '</h1></div></header>' +
      '<div class="gd-split gd-split-wide"><section class="gd-card gd-list">' + rows + '</section><div class="gd-side">' +
      (soon.length ? '<section class="gd-card"><p class="gd-eyebrow">Coming up</p>' + soon.map(function (c) { return '<p><strong>' + esc(c.title) + '</strong><br><span class="gd-muted">' + (c.expired ? 'Renewal date passed ' : 'Renews ') + esc(fmt(c.renews)) + '</span></p>'; }).join('') + '</section>' : '') +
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
      '<div class="gd-tiles">' + tile('Room and purchases', 'What you own and what to buy', 'nav', 'purchases') + tile('Digital tools', 'Accounts and subscriptions', 'nav', 'digital') + tile('To-dos and team', 'Your own tasks and helpers', 'nav', 'work') + tile('Full written plan', 'Everything from your assessment', 'nav', 'results') + '</div>' +
      '<p class="gd-muted">' + act('Download the detailed written report (PDF)', 'download-detail', '', 'linkbtn') + '</p>' +
      '<div class="gd-split gd-split-even"><section class="gd-card"><h2>Decided</h2>' + (made.length ? made.map(function (d) { return '<button type="button" class="gd-row" data-action="g-decide" data-value="' + esc(d.id) + '"><span>' + esc(d.title.replace(/\?$/, '')) + '</span><small>' + esc(d.chosen.label) + '</small></button>'; }).join('') : '<p class="gd-muted">Your choices will collect here.</p>') + '</section>' +
      '<section class="gd-card"><h2>Your look</h2>' + (brand ? '<span class="gd-preview" style="background:' + esc(brand.chosen.palette[0]) + ';color:' + esc(brand.chosen.palette[3]) + '"><b>' + esc(g.practiceName || 'Your Practice') + '</b><i style="color:' + esc(brand.chosen.palette[2]) + '">AESTHETICS</i></span>' + swatches(brand.chosen.palette) + '<p class="gd-muted">' + brand.chosen.palette.map(esc).join(' · ') + '</p>' + act('Download logo', 'g-logo', '', 'linkbtn') : '<p class="gd-muted">Unlocks with Branding.</p>') + '</section>' +
      '<section class="gd-card"><h2>Dates to keep</h2>' + (dates.length ? dates.map(function (e) { return '<div class="gd-row"><span>' + esc(e.title) + '</span><small>' + esc(fmt(e.date)) + '</small></div>'; }).join('') : '<p class="gd-muted">No dates yet.</p>') + act('Open my plan →', 'nav', 'plan', 'linkbtn') + '</section></div></div>';
  }

  root.MMGuideView = { home: home, area: areaView, decide: decideView, moment: momentView, plan: planView, comply: complyView, practice: practiceView, fmt: fmt };
})(typeof globalThis === 'object' ? globalThis : this);
