/* The engine test bench (engine-preview.html). Claude's file.

   What it is for: checking the connected engine on a phone before any screen exists. It shows what each engine part
   gives (docs/contracts/engine-parts.md) for a sample plan, and wires every write to a plain button.

   What it is not: a design, or a place where anything is worked out. Every number, date and sentence below is a
   field read from G.build. The only things this file does with a value are format it and print it.

   Nothing is saved. A plan lives in memory until the page is closed. "My plan on this device" is a copy: her real
   plan is read once and never written. */
(function () {
  'use strict';
  var G = window.MMGuide, K = window.MMGuideKnowledge, out = document.getElementById('out');
  if (!G || !K || !G.parts) { out.textContent = 'The engine did not load.'; return; }

  /* ---------- a small way to make elements ---------- */
  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'on') Object.keys(attrs.on).forEach(function (name) { node.addEventListener(name, attrs.on[name]); });
      else if (key === 'text') node.textContent = attrs.text;
      else if (attrs[key] !== false && attrs[key] !== null && attrs[key] !== undefined) node.setAttribute(key, attrs[key] === true ? '' : attrs[key]);
    });
    [].concat(kids || []).forEach(function (kid) { if (kid !== null && kid !== undefined && kid !== false) node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid); });
    return node;
  }
  var div = function (cls, kids) { return el('div', { class: cls }, kids); };
  var text = function (cls, value) { return el('div', { class: cls, text: value }); };
  var tag = function (value, tone) { return el('span', { class: 'tag' + (tone ? ' ' + tone : ''), text: value }); };
  var btn = function (label, fn, cls) { return el('button', { type: 'button', class: cls || 'small', on: { click: fn } }, label); };
  /* Formatting only. `null` is "unknown" and is never shown as zero. */
  var usd = function (n) { return n === null || n === undefined ? 'Amount needed' : (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  /* A total the engine gives with how many of its lines have no number: "at least" while some are unknown, and
     "Amount needed" (never $0) while none is known. */
  var sum = function (x) { return x.unknown && !x.total ? 'Amount needed' : (x.unknown ? 'at least ' : '') + usd(x.total); };

  /* ---------- the plan in memory ---------- */
  var now = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var TODAY = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  var ANSWERS = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
  var CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask', ENZYME = 'prod:christina-line-repair-glow-oxygen-peel';
  var state = { sample: 'dated', answers: ANSWERS, plan: null, sim: {}, asOf: TODAY, perWeek: 5, tile: '', raw: 'desk', open: { today: true } };

  /* The sample plans: made with the engine's own writes, the way a customer's plan is made. The amounts are sample
     data for testing and are never defaults on a real screen. */
  var SAMPLES = {
    dated: { label: 'New plan, with a date', make: function () { return G.begin({ openingDate: G.addDays(state.asOf, 98) }, state.asOf); } },
    planning: { label: 'New plan, no date', make: function () { return G.begin({}, state.asOf); } },
    /* A date that cannot work: six weeks out and no wait started. With the two above, the three founders: a workable
       date, no date, and a date she has to be told about honestly on day one. */
    close: { label: 'New plan, date too close', make: function () { return G.begin({ openingDate: G.addDays(state.asOf, 42) }, state.asOf); } },
    menu: { label: 'Finished menu', make: function () {
      var d = state.asOf, p = SAMPLES.dated.make();
      p = G.setIntent(p, K, 'skin', 'open', d); p = G.setApproaches(p, K, 'skin', ['hands-on'], d);
      [CLEANSER, MASK, ENZYME].forEach(function (id) { p = G.collect(p, K, id, { state: 'planned' }, d); });
      p = G.saveVision(p, K, d, 'know');
      p = G.setOffering(p, K, { name: 'Classic Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [CLEANSER, MASK], minutes: 60, amount: 80, status: 'ready' }, d);
      p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', uses: [CLEANSER, MASK], minutes: 60, amount: 90, seriesVisits: 3, status: 'ready' }, d);
      p = G.setOffering(p, K, { name: 'Enzyme Boost', service: 'skin', kind: 'enhancement', approaches: ['hands-on'], uses: [ENZYME], amount: 20, status: 'ready' }, d);
      return G.completeMenu(p, K, d);
    } },
    numbers: { label: 'Menu, costs and a visit mix', make: function () {
      var d = state.asOf, p = SAMPLES.menu.make();
      p = G.setCapital(p, 5000);
      p = G.payCost(p, K, 'cost:business-registration', { id: 'filing', amount: 125, on: d, settles: true });
      p = G.setCost(p, K, 'cost:location-deposit', { amount: 1200 }, d);
      p = G.setCost(p, K, 'cost:rent', { amount: 1300, kind: 'quote' }, d);
      p = G.setVisitMix(p, K, { 'off:1': 2, 'off:2': 1, 'off:3': 1 });
      ['off:1', 'off:2'].forEach(function (id) { p = G.setSupplyCost(p, K, id, 15); });
      return G.setSupplyCost(p, K, 'off:3', 0);
    } },
    /* A different questionnaire: a nurse opening with injectables and microneedling. Both Service Safety cards have
       items, sharps disposal is in Money, and waste pickup is on her roadmap. */
    nurse: { label: 'Nurse: injectables and microneedling', answers: { role: 'rn', services: ['inject', 'micro'] }, make: function () { return SAMPLES.dated.make(); } },
    /* She said in the questionnaire that her business exists and that she has a bed and a booking tool. Foundation
       credits the steps that covers. What she owns is never given a dollar value. */
    headstart: { label: 'Head start: business, bed and booking', answers: { foundation: 'started', owned: ['chair'], digital: ['booking', 'website'] }, make: function () { return SAMPLES.dated.make(); } },
    /* Part of the way there: two choices made, two steps done, one wait started with the days she was told, and
       two steps on her desk, one with her own date. */
    moving: { label: 'In motion: desk, steps done, a wait', make: function () {
      var d = state.asOf, p = SAMPLES.numbers.make();
      var first = function (id) { return K.decisions.filter(function (x) { return x.id === id; })[0].options[0].id; };
      ['dec:biz-help', 'dec:skincare'].forEach(function (id) { p = G.choose(p, K, id, first(id), d); });
      ['step:biz-name', 'step:sup-list'].forEach(function (id) { p = G.setStep(p, K, id, true, d); });
      p = G.startWait(p, K, 'step:biz-register', d); p = G.setWaitDays(p, K, 'step:biz-register', 21);
      p = G.pinStep(p, K, 'step:sup-apply', d); p = G.dateStep(p, K, 'step:sup-apply', G.addDays(d, 1));
      return G.pinStep(p, K, 'step:space-needs', d);
    } }
  };
  /* A sample may answer the questionnaire differently. Whatever it does not name is the first founder's answer. */
  function answersFor(more) { var a = {}, k; for (k in ANSWERS) a[k] = ANSWERS[k]; for (k in more || {}) a[k] = more[k]; return a; }
  /* Her real plan on this device, as a copy. Read once; never written. */
  function mine() {
    try {
      var saved = JSON.parse(window.localStorage.getItem('mm-launch-preview-v2') || 'null');
      if (saved && saved.answers && saved.work && saved.work.guide) return { answers: saved.answers, plan: G.normalize(saved.work.guide), sim: saved.work.sim || {} };
    } catch (error) { /* no plan on this device */ }
    return null;
  }
  function load(sample) {
    state.sample = sample; state.tile = '';
    var own = sample === 'mine' ? mine() : null;
    state.answers = own ? own.answers : answersFor(SAMPLES[sample].answers); state.sim = own ? own.sim : {};
    state.plan = own ? own.plan : SAMPLES[sample].make();
    render();
  }
  /* One write: the engine returns a new plan, and everything is read again. */
  function change(write) { state.plan = write(state.plan); render(); }
  var input = function () { return { answers: state.answers, progress: state.plan, knowledge: K, asOf: state.asOf, sim: state.sim }; };
  function ask(question, current) { var v = window.prompt(question, current === null || current === undefined ? '' : String(current)); return v === null ? undefined : v.trim(); }

  /* ---------- what is shown ---------- */
  function section(id, title, summary, kids) {
    var d = el('details', { open: !!state.open[id], on: { toggle: function () { state.open[id] = d.open; } } }, [el('summary', {}, [el('span', { text: title }), el('small', { text: summary || '' })]), div('body', kids)]);
    return d;
  }
  var row = function (left, acts) { return div('row', [div('', left), acts && acts.length ? div('acts', acts) : null]); };

  /* A roadmap item, with every write that applies to it. The same row is used on the desk and in a tile. */
  function itemRow(i, g) {
    var d = state.asOf, tags = [];
    if (i.state === 'done') tags.push(tag('Done · ' + (i.completionSource || ''), 'sage'));
    if (i.state === 'skipped') tags.push(tag('Not for her'));
    if (i.state === 'waiting') tags.push(tag(i.wait.label, 'sand'));
    if (i.wait && i.wait.state === 'not-started') tags.push(tag(i.wait.tag, 'sand'));
    if (i.quick) tags.push(tag('Quick win', 'sage'));
    if (!i.required) tags.push(tag('Can wait'));
    if (i.phase) tags.push(tag(i.phase));
    if (i.week) tags.push(tag('Week of ' + i.week + (i.carried ? ' · carried' : '')));
    if (i.due) tags.push(tag('Her date ' + i.due + (i.afterOpening ? ' · after opening' : ''), i.afterOpening || i.overdue ? 'ember' : ''));
    if (i.suggestedDue) tags.push(tag('Suggested ' + i.suggestedDue));
    if (i.wait && i.wait.toldDays) tags.push(tag('Told ' + i.wait.toldDays + ' days' + (i.wait.expectedBy ? ': by ' + i.wait.expectedBy : ''), 'sand'));
    i.costRefs.forEach(function (c) { tags.push(tag(c.label + ' · ' + (c.state === 'not-added' ? 'not added' : usd(c.amount)))); });
    var left = [text('t', (i.rank ? i.rank + '. ' : '') + i.title), text('s', i.tileLabel + (i.minutes ? ' · ' + i.minutes + ' min' : '') + ' · ' + i.id)];
    if (i.rank && i.whyFirst) left.push(text('s', 'Why here: ' + i.whyFirst));
    if (i.headsUp) left.push(text('s', 'Heads up: ' + i.headsUp));
    if (i.wait && i.state !== 'done') left.push(text('s', i.wait.party + ': ' + i.wait.note));
    left.push(div('', tags));
    var live = i.state === 'open' || i.state === 'waiting', acts = [];
    var complete = function (done) {
      change(function (p) {
        if (i.kind === 'step') return G.setStep(p, K, i.id, done, d);
        if (i.kind === 'paperwork') return G.setComply(p, K, i.id, done ? 'onfile' : 'todo');
        var def = K.decisions.filter(function (x) { return x.id === i.id; })[0];
        return done && def ? G.choose(p, K, i.id, def.options[0].id, d) : G.reopenDecision ? G.reopenDecision(p, K, i.id, d) : p;
      });
    };
    if (live) acts.push(btn(i.kind === 'decision' ? 'Choose first option' : 'Done', function () { complete(true); }, 'small go'));
    if (i.state === 'done' && ['foundation', 'purchase', 'inventory', 'menu', 'records'].indexOf(i.completionSource) < 0) acts.push(btn('Undo', function () { complete(false); }));
    if (live) acts.push(i.week ? btn('Off my desk', function () { change(function (p) { return G.pinStep(p, K, i.id, ''); }); }) : btn('This week', function () { change(function (p) { return G.pinStep(p, K, i.id, d); }); }));
    if (live) acts.push(btn('Date', function () { var v = ask('A date she chooses (YYYY-MM-DD). Empty takes it away.', i.due); if (v !== undefined) change(function (p) { return G.dateStep(p, K, i.id, v); }); }));
    if (i.wait && live) {
      acts.push(i.wait.state === 'waiting' ? btn('Not waiting', function () { change(function (p) { return G.startWait(p, K, i.id, ''); }); }) : btn('I did my part', function () { change(function (p) { return G.startWait(p, K, i.id, d); }); }));
      acts.push(btn('Days told', function () { var v = ask('How many days did they tell her? Empty takes it away.', i.wait.toldDays); if (v !== undefined) change(function (p) { return G.setWaitDays(p, K, i.id, v); }); }));
    }
    return row(left, acts);
  }

  function today(g) {
    var f = g.foundation, fe = g.feasibility, kids = [];
    kids.push(row([text('t', 'Foundation ' + f.answered + '/' + f.total), text('s', f.creditedCount + ' steps credited · ' + f.ownedCount + ' things she already owns · owned value: ' + (f.ownedValue === null ? 'never shown' : f.ownedValue))],
      [btn('State', function () { var v = ask('Her state. Empty goes back to the questionnaire.', f.answers.region); if (v !== undefined) change(function (p) { return G.setFoundation(p, K, 'region', v); }); }),
       btn('Business started', function () { change(function (p) { return G.setFoundation(p, K, 'foundation', 'started'); }); }),
       btn('Owns her bed', function () { change(function (p) { return G.setFoundation(p, K, 'owned', ['chair']); }); })]));
    kids.push(row([div('', g.candles.map(function (c) { return tag(c.n + ' ' + c.label + ': ' + c.state + (c.note ? ' (' + c.note + ')' : ''), c.state === 'lit' ? 'sage' : c.state === 'ember' ? 'ember' : ''); }))]));
    kids.push(row([text('t', fe.mode === 'planning' ? 'Planning mode' : fe.weeksLeft + ' weeks to opening · ' + fe.status), text('s', fe.message),
      text('s', 'Waits not started: ' + fe.notStarted + ' of ' + fe.waiting.length + (fe.earliest ? ' · earliest from what she was told: ' + fe.earliest + ' (gap ' + fe.gapDays + ' days)' : ''))],
      [tag('Pace: ' + g.pace.status + (g.pace.text ? ' · ' + g.pace.text : ''), g.pace.status === 'behind' || g.pace.status === 'tight' ? 'sand' : 'sage')]));
    kids.push(el('h3', { text: 'My desk · week of ' + g.desk.weekOf + ' · ' + g.desk.state }));
    if (g.desk.workspaceFirst) kids.push(text('note', 'The engine says: send her to ' + g.desk.workspaceFirst + ' first.'));
    g.desk.steps.forEach(function (i) { kids.push(itemRow(i, g)); });
    if (g.desk.suggested) { kids.push(el('h3', { text: 'Recommended next' })); kids.push(itemRow(g.desk.suggested, g)); }
    g.desk.later.forEach(function (w) { kids.push(el('h3', { text: 'Planned for the week of ' + w.weekOf })); w.steps.forEach(function (i) { kids.push(itemRow(i, g)); }); });
    return section('today', 'Today', g.desk.state + ' · ' + g.pace.status, kids);
  }

  function milestone(g) {
    var byId = {}; g.roadmap.items.forEach(function (i) { byId[i.id] = i; });
    var kids = [div('grid', g.tiles.map(function (t) {
      return el('button', { type: 'button', class: 'tile' + (state.tile === t.id ? ' on' : ''), on: { click: function () { state.tile = state.tile === t.id ? '' : t.id; state.open.milestone = true; render(); } } },
        [text('t', t.label), text('s', t.state + ' · ' + t.percent + '% · ' + t.done + ' of ' + t.total + (t.waiting ? ' · ' + t.waiting + ' waiting' : '') + (t.credited ? ' · ' + t.credited + ' credited' : '') + (t.optional ? ' · ' + t.optional + ' can wait' : ''))]);
    }))];
    var tile = g.tiles.filter(function (t) { return t.id === state.tile; })[0];
    if (tile) {
      var grouped = {};
      tile.groups.forEach(function (group) { kids.push(el('h3', { text: group.label + ' · ' + group.done + ' of ' + group.total })); group.items.forEach(function (id) { grouped[id] = true; kids.push(itemRow(byId[id], g)); }); });
      var rest = tile.items.filter(function (id) { return !grouped[id]; });
      if (tile.groups.length && rest.length) kids.push(el('h3', { text: 'Also in this tile' }));
      rest.forEach(function (id) { kids.push(itemRow(byId[id], g)); });
    } else {
      kids.push(el('h3', { text: 'The recommended order (first eight)' }));
      g.recommended.slice(0, 8).forEach(function (i) { kids.push(itemRow(i, g)); });
      // What she has started and is waiting on is no longer something to start: it has a list of its own.
      if (g.roadmap.waiting.length) kids.push(el('h3', { text: 'Waiting on someone else' }));
      g.roadmap.waiting.forEach(function (id) { kids.push(itemRow(byId[id], g)); });
      g.roadmap.phases.forEach(function (ph) { kids.push(text('s', ph.label + ': ' + ph.done + ' of ' + ph.total + ' done')); });
      kids.push(text('s', 'Completed drawer: ' + g.completedSteps.length + ' · tap a tile to open it'));
    }
    return section('milestone', 'My Milestone', g.roadmap.counts.done + ' of ' + g.roadmap.counts.total + ' done', kids);
  }

  function safety(g) {
    var s = g.safety, kids = [text('note', s.banner)];
    var item = function (i) {
      return row([text('t', i.title), text('s', i.note), div('', [tag(i.status, i.done ? 'sage' : ''), i.confirm ? tag('Hers to confirm with her board', 'sand') : null, i.shared ? tag('Shared: ' + i.sharedWith.join(', ')) : null, i.taskId ? tag('Also on her roadmap: ' + i.tile) : null, i.phase ? tag('Habit: ' + i.phase, 'sand') : null, i.source ? tag('Source: ' + i.source.label + ', checked ' + i.source.checkedOn) : null])],
        [i.from === 'research' && !i.taskId ? btn(i.done ? 'Untick' : 'Tick', function () { change(function (p) { return G.checkSafety(p, K, i.id, !i.done, state.asOf); }); })
          : btn(i.done ? 'To do' : 'On file', function () { change(function (p) { return G.setComply(p, K, i.id, i.done ? 'todo' : 'onfile'); }); }),
         i.from === 'requirement' ? btn(i.skipped ? 'Applies' : 'Not for me', function () { change(function (p) { return G.setComply(p, K, i.id, i.skipped ? 'todo' : 'na'); }); }) : null]);
    };
    s.services.forEach(function (c) { kids.push(el('h3', { text: c.name + ' · ' + c.done + ' of ' + c.total })); if (c.note) kids.push(text('s', c.note)); c.items.forEach(function (i) { kids.push(item(i)); }); });
    kids.push(el('h3', { text: s.general.label + ' · ' + s.general.done + ' of ' + s.general.total })); s.general.items.forEach(function (i) { kids.push(item(i)); });
    // The two parts the screen draws: habits by service, and what she holds or confirms with each shared item once.
    kids.push(el('h3', { text: s.credentials.label + ' · ' + s.credentials.services.label }));
    kids.push(text('s', 'Listed once: ' + (s.credentials.services.items.map(function (i) { return i.title; }).join(', ') || 'nothing') + ' · license: ' + (s.role || 'not named') + (s.state === 'none' ? ' · ' + s.pick : '')));
    return section('safety', 'Service Safety', s.count + ' services with items · ' + s.open + ' open', kids);
  }

  function money(g) {
    var m = g.money, d = state.asOf, kids = [];
    var line = function (l) {
      var acts = [btn('Amount', function () { var v = ask(l.label + ': her number' + (l.cadence === 'monthly' && l.per === 'year' ? ' (a year)' : l.cadence === 'monthly' ? ' (a month)' : '') + '. Empty takes it away.', l.amount); if (v !== undefined) change(function (p) { return G.setCost(p, K, l.id, { amount: v, kind: 'quote' }, d); }); })];
      if (l.cadence === 'once' && !l.need) acts.push(btn('Paid', function () { var v = ask('What did she pay?', l.amount); if (v) change(function (p) { return G.confirmStepCost(p, K, l.id, { stepId: 'bench', action: 'paid', amount: v, asOf: d }); }); }));
      if (l.cadence === 'monthly') acts.push(btn(l.active ? 'Not started' : 'Started', function () { change(function (p) { return G.startCost(p, K, l.id, l.active ? '' : d); }); }));
      if (l.need && l.cadence === 'once') acts = [tag('Priced in her opening list')];
      return row([text('t', l.label), text('s', l.id + ' · ' + l.evidence + ' · ' + l.state + (l.note ? ' · ' + l.note : '') + (l.source ? ' · Estimate from ' + l.source + ', checked ' + l.checkedOn : '')),
        div('', [l.refundable ? tag('Deposit: may come back', 'sand') : null, l.paid ? tag('Paid ' + usd(l.paid), 'sage') : null, l.tasks.length ? tag('For: ' + l.tasks.join(', ')) : null])],
        [el('span', { class: 'num', text: usd(l.amount) + (l.cadence === 'monthly' ? ' /mo' : '') })].concat(acts));
    };
    kids.push(el('h3', { text: 'Day-1 startup setup' }));
    kids.push(row([text('t', 'To open: ' + sum(m.setup)), text('s', 'Paid ' + usd(m.setup.paid) + ' · still to fund ' + usd(m.setup.remaining) + ' · ' + m.setup.unknown + ' need an amount' + (m.setup.refundable ? ' · includes a deposit of ' + usd(m.setup.refundable) : '')),
      text('s', 'She can invest: ' + (typeof m.capital === 'number' ? usd(m.capital) : 'not said'))],
      [btn('Capital', function () { var v = ask('What she can invest', m.capital); if (v !== undefined) change(function (p) { return G.setCapital(p, v); }); })]));
    m.setup.groups.forEach(function (group) { kids.push(text('s', group.label + ' · ' + sum(group))); group.lines.forEach(function (l) { kids.push(line(l)); }); });
    if (m.setup.more.length) kids.push(text('s', 'She could add: ' + m.setup.more.map(function (x) { return x.label; }).join(', ')));
    kids.push(el('h3', { text: 'Monthly costs' }));
    kids.push(row([text('t', 'Every month: ' + sum(m.monthly)), text('s', m.monthly.unknown + ' need an amount')]));
    m.monthly.groups.forEach(function (group) { kids.push(text('s', group.label + ' · ' + sum(group))); group.lines.forEach(function (l) { kids.push(line(l)); }); });
    m.monthly.overlaps.forEach(function (o) { kids.push(text('note', o.label + ' (' + o.by.join(', ') + '): ' + o.message)); });
    if (m.monthly.more.length) kids.push(text('s', 'She could add: ' + m.monthly.more.map(function (x) { return x.label + (x.coveredBy.length ? ' (already covered by ' + x.coveredBy.join(', ') + ')' : ''); }).join(', ')));

    var v = m.visit;
    kids.push(el('h3', { text: 'What her menu means · ' + v.state }));
    if (v.message) kids.push(text('note', v.message));
    v.treatments.forEach(function (t) {
      kids.push(row([text('t', t.name), text('s', usd(t.amount) + ' · ' + t.visits + ' visit' + (t.visits === 1 ? '' : 's') + ' · ' + usd(t.perVisit) + ' a visit · uses ' + (t.supplies === null ? 'unknown' : usd(t.supplies)) + ' · leaves ' + (t.leaves === null ? 'unknown' : usd(t.leaves)))],
        [btn('Supplies', function () { var x = ask('What one visit of ' + t.name + ' uses up, in dollars', t.supplies); if (x !== undefined) change(function (p) { return G.setSupplyCost(p, K, t.id, x); }); })]));
    });
    v.excluded.forEach(function (x) { kids.push(text('s', 'Not counted: ' + x.name + ' (' + x.reason + ')')); });
    if (v.range) kids.push(text('s', 'Break-even range: ' + v.range.high.visitsPerMonth + ' to ' + v.range.low.visitsPerMonth + ' visits a month'));
    if (v.mix) kids.push(text('s', 'Her mix: ' + usd(v.mix.revenue) + ' from ' + v.mix.visits + ' visits, ' + usd(v.mix.perVisit) + ' a visit' + (v.mix.breakEvenPerMonth !== null ? ' · break-even ' + v.mix.breakEvenPerMonth + ' a month (' + v.mix.breakEvenPerWeek + ' a week)' : '')));
    v.sharpen.forEach(function (x) { kids.push(text('s', 'Would sharpen it: ' + x.kind + ' · ' + x.label)); });
    if (v.state === 'ready') {
      var pr = G.visitProjection(input(), { perWeek: state.perWeek }), rec = pr.recovery;
      kids.push(row([text('t', 'At ' + pr.perWeek + ' visits a week (' + pr.perMonth + ' a month)'),
        text('s', pr.basis === 'mix' ? 'Estimated operating profit ' + usd(pr.estimate.profit) + (pr.partial ? ' (partial: a monthly cost is unknown)' : '') : pr.basis === 'range' ? 'Between ' + usd(pr.low.profit) + ' and ' + usd(pr.high.profit) : 'No estimate yet'),
        text('s', 'Opening costs back: ' + (rec.state === 'ready' ? 'about ' + rec.months + ' months on ' + (rec.atLeast ? 'at least ' : '') + usd(rec.basis) : rec.state))],
        [btn('-', function () { state.perWeek = Math.max(0, state.perWeek - 1); render(); }), btn('+', function () { state.perWeek += 1; render(); }),
         btn('Mix', function () { var x = ask('Sales a month, as off:1=2, off:2=1, off:3=1. Empty goes back to the range.', v.mix ? v.mix.sales.map(function (s) { return s.id + '=' + s.sales; }).join(', ') : ''); if (x === undefined) return; var mix = {}; x.split(',').forEach(function (part) { var kv = part.split('='); if (kv.length === 2) mix[kv[0].trim()] = Number(kv[1]); }); change(function (p) { return G.setVisitMix(p, K, mix); }); })]));
    }
    var r = m.review;
    kids.push(row([text('t', r.current ? 'Reviewed on ' + r.reviewedOn : r.stale ? 'Over her budget since her review' : r.changed ? 'Updated since her review on ' + r.reviewedOn : 'Not reviewed'), text('s', 'rev ' + r.rev)], [r.canReview && !r.current ? btn('I reviewed my numbers', function () { change(function (p) { return G.reviewMoney(p, K, r.rev, d, r.over); }); }, 'small go') : null]));
    return section('money', 'Money', sum(m.setup) + ' to open', kids);
  }

  function blueprint(g) {
    var b = g.blueprint;
    return section('blueprint', 'Launch Blueprint', b.ready ? 'ready · rev ' + b.rev : 'needs ' + b.missing.join(', '), [el('pre', { text: G.blueprintText(input()) })]);
  }

  function calendar(g) {
    var kids = g.calendar.events.map(function (e) { return row([text('t', e.title), text('s', e.kind + ' · ' + e.date + (e.end !== e.date ? ' to ' + e.end : '') + ' · ' + e.uid)]); });
    if (!kids.length) kids.push(text('s', 'Nothing she has committed to yet.'));
    kids.push(div('bar', [btn('Download the calendar file', function () {
      var a = el('a', { href: URL.createObjectURL(new Blob([G.calendarFile(input())], { type: 'text/calendar' })), download: 'my-launch-plan.ics' });
      document.body.appendChild(a); a.click(); a.remove();
    }, '')]));
    return section('calendar', 'Calendar', g.calendar.count + ' events', kids);
  }

  function raw(g) {
    var fields = ['desk', 'pace', 'feasibility', 'tiles', 'recommended', 'roadmap', 'completedSteps', 'safety', 'foundation', 'candles', 'blueprint', 'calendar', 'money.setup', 'money.monthly', 'money.visit', 'money.review', 'parts', 'plan (what is saved)'];
    var value = state.raw === 'plan (what is saved)' ? state.plan : state.raw.split('.').reduce(function (o, key) { return o && o[key]; }, g);
    var pick = el('select', { on: { change: function () { state.raw = pick.value; render(); } } }, fields.map(function (f) { return el('option', { value: f, selected: f === state.raw, text: f }); }));
    return section('raw', 'The fields themselves', 'what a screen reads', [div('bar', [pick]), el('pre', { text: JSON.stringify(value, null, 1) })]);
  }

  function render() {
    var y = window.scrollY, g;
    out.textContent = '';
    try { g = G.build(input()); } catch (error) { out.appendChild(text('note err', 'The engine could not build this plan: ' + error.message)); return; }
    document.getElementById('about').textContent = 'Internal. Not the app\'s design. Nothing here is saved. Engine ' + G.VERSION + ' · format ' + G.FORMAT + ' · ' + K.id + ' · parts: ' + g.parts.installed.join(', ');
    var samples = Object.keys(SAMPLES).map(function (id) { return btn(SAMPLES[id].label, function () { load(id); }, state.sample === id ? 'on' : ''); });
    if (mine()) samples.push(btn('My plan on this device (a copy)', function () { load('mine'); }, state.sample === 'mine' ? 'on' : ''));
    out.appendChild(div('bar', samples));
    var asOf = el('input', { type: 'date', value: state.asOf, 'aria-label': 'Today is', on: { change: function () { if (G.isDate(asOf.value)) { state.asOf = asOf.value; render(); } } } });
    var opening = el('input', { type: 'date', value: g.openingDate || '', 'aria-label': 'Opening day', on: { change: function () { change(function (p) { return G.setBlank(p, K, 'opening_date', opening.value); }); } } });
    out.appendChild(div('bar', [el('span', { class: 's', text: 'Today is' }), asOf, el('span', { class: 's', text: 'Opening day' }), opening, btn('No date', function () { change(function (p) { return G.setBlank(p, K, 'opening_date', ''); }); })]));
    if (g.parts.errors.length) out.appendChild(text('note err', 'A part failed and was left out: ' + JSON.stringify(g.parts.errors)));
    [today, milestone, safety, money, blueprint, calendar, raw].forEach(function (make) { out.appendChild(make(g)); });
    window.scrollTo(0, y);
  }

  load('dated');
})();
