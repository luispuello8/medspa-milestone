/* Turns her guide (MMGuide.build) into the page model for the personal opening
   guide PDF. Presentation only: every choice, date and status comes from the guide. */
(function (root) {
  'use strict';
  var VERSION = 'guide-1';
  var ROLES = { np: 'nurse practitioner', rn: 'registered nurse', md: 'physician', pa: 'physician assistant', esthetician: 'esthetician' };
  var SERVICES = { skin: 'facials', micro: 'microneedling', inject: 'injectables', devices: 'laser treatments', body: 'body treatments' };
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  function fmt(date, year) { return date ? new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', year ? { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' } : { timeZone: 'UTC', month: 'short', day: 'numeric' }) : ''; }
  function addDays(date, n) { var d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function days(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000); }
  function join(list) { return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function httpsLink(label, url) { try { var u = new URL(url); return u.protocol === 'https:' && !u.username ? { label: label, url: u.href } : null; } catch (e) { return null; } }

  function boardName(role, state) {
    var where = state ? 'the ' + state + ' ' : 'your state ';
    if (role === 'np' || role === 'rn') return where + 'nursing board';
    if (role === 'md' || role === 'pa') return where + 'medical board';
    if (role === 'esthetician') return where + 'cosmetology board';
    return state ? 'the ' + state + ' licensing office' : 'your state licensing office';
  }

  function model(input) {
    input = input || {};
    var g = input.guide, a = input.answers || {};
    if (!g || !Array.isArray(g.areas)) throw new Error('A guide is required for this report.');
    var name = typeof input.firstName === 'string' ? input.firstName.trim().slice(0, 40) : '';
    var state = a.region && a.region !== 'undecided' ? a.region : '';
    var launchIds = g.menu && g.menu.items.length ? g.menu.now.map(function (m) { return m.id; }) : arr(a.services);
    if (!launchIds.length) launchIds = arr(a.services);
    var services = launchIds.filter(function (s) { return SERVICES[s]; }).map(function (s) { return SERVICES[s]; });
    var laterNames = g.menu ? g.menu.later.map(function (m) { return m.name; }) : [];
    var role = ROLES[a.role] || '';
    var returnUrl = input.returnUrl || api.returnUrl('', input.sample);
    var owner = (name || 'Your practice') + (state ? ' / ' + state : '');
    var done = g.areas.filter(function (x) { return x.done; });
    var open = g.areas.filter(function (x) { return !x.done; });
    var nextArea = g.areas.find(function (x) { return x.id === g.nextAreaId; }) || null;
    var n = g.next;
    var today = n ? (n.kind === 'menu' ? 'Build your launch menu in your plan: decide what you open with and what waits.' : n.kind === 'decision' ? 'Decide: ' + n.title.replace(/\?$/, '') + '. Page {{decisions}} shows your options.' : n.title + '. ' + n.why) : 'Check your paperwork list on page {{paperwork}}, then pick your first day.';
    var pages = [];

    /* 1. Cover */
    pages.push({
      type: 'cover', kicker: input.sample ? 'An example opening guide' : 'A personal opening guide',
      title: (name ? name + '’s' : 'Your') + ' road to opening day',
      subtitle: (services.length ? cap(services[0]) + ' first' : 'Your practice') + (state ? ' in ' + state : ''),
      candles: g.areas.map(function (x) { return { lit: x.done }; }),
      facts: [{ label: 'Your opening day', value: g.openingDate ? fmt(g.openingDate, true) : 'Not set yet' }, { label: 'Areas on your road', value: done.length + ' of ' + g.areas.length + ' in place' }],
      prepared: 'Prepared ' + fmt(g.asOf, true)
    });

    /* 2. Welcome and contents */
    var have = done.map(function (x) { return x.name.toLowerCase(); });
    pages.push({
      kicker: 'A note from Medspa Milestone', title: name ? 'Welcome, ' + name + '.' : 'Welcome.',
      blocks: [
        { type: 'para', text: (have.length ? 'You already have your ' + join(have) + ' in place. ' : 'You are at the start, and that is a fine place to be. ') + (nextArea ? 'Your next area is ' + nextArea.name + '.' : 'Every area on your road is in place.') },
        { type: 'para', text: 'This guide gives you one thing to do today, a plan for the next four weeks, and wording you can send. Your choices and dates live in your plan online; this is a snapshot to print and keep.' },
        { type: 'para', text: 'One milestone at a time.' },
        { type: 'contents', title: 'Inside your guide', rows: [['{{stand}}', 'Where you stand today'], ['{{weeks}}', 'Your next four weeks'], ['{{decisions}}', 'Your decisions'], ['{{steps}}', 'Your steps right now'], ['{{paperwork}}', 'Your paperwork'], ['{{money}}', 'Your opening money'], ['{{messages}}', 'Two messages you can use'], ['{{check}}', 'Your opening day check']] }
      ]
    });

    /* 3. Where you stand */
    var left = g.openingDate ? days(g.asOf, g.openingDate) : null, tight = left !== null && left < open.length * 14;
    var timing = !g.openingDate ? { tone: 'blush', label: 'No opening date yet', text: 'Pick a date you can keep. You can change it at any time in your plan, and every due date will follow.' }
      : tight ? { tone: 'blush', label: 'Plan for a later opening', text: 'Opening by ' + fmt(g.openingDate) + ' looks tight: ' + open.length + ' area' + (open.length === 1 ? ' is' : 's are') + ' still open. Use the next weeks to get dates in writing, then set a day you can keep.' }
        : { tone: 'sage', label: 'You have time', text: g.weeksToOpening + ' weeks to ' + fmt(g.openingDate, true) + '. Work one area at a time, in the order below.' };
    var locked = g.areas.filter(function (x) { return x.locked; });
    var openNow = open.filter(function (x) { return !x.locked; });
    pages.push({
      id: 'stand', kicker: 'Your starting point', title: 'Where you stand today',
      blocks: [
        { type: 'box', tone: timing.tone, label: timing.label, text: timing.text },
        { type: 'candles', items: g.areas.map(function (x) { return { name: x.name, lit: x.done, now: x.status === 'next', note: x.done ? 'In place' : x.status === 'next' ? 'Next' : x.locked ? 'Opens later' : 'To do' }; }) },
        { type: 'check', done: done.length > 0, title: 'You already have', text: done.length ? join(done.map(function (x) { return x.name + (x.litNote ? ' (' + x.litNote.toLowerCase() + ')' : ''); })) + '.' : 'Nothing is marked in place yet. Your first candle is close.' },
        { type: 'check', title: 'You are working on', text: nextArea ? nextArea.name + ': ' + nextArea.headline : 'Your paperwork and your opening day.' },
        { type: 'check', title: 'Still ahead', text: openNow.filter(function (x) { return !nextArea || x.id !== nextArea.id; }).map(function (x) { return x.name; }).join(', ') || 'Nothing else is waiting.' },
        { type: 'check', title: 'You can save this for later', text: (laterNames.length ? join(laterNames) + (laterNames.length === 1 ? ' is a later goal' : ' are later goals') + '. Leave what ' + (laterNames.length === 1 ? 'it needs' : 'they need') + ' out of your first orders. ' : '') + (locked.length ? join(locked.map(function (x) { return x.name; })) + (locked.length === 1 ? ' opens' : ' open') + ' once the areas before ' + (locked.length === 1 ? 'it are' : 'them are') + ' done.' : laterNames.length ? '' : 'Nothing is locked.') },
        { type: 'box', tone: 'solid', label: 'Start today', text: today }
      ]
    });

    /* 4. Next four weeks */
    var cards = [0, 1, 2, 3].map(function (i) {
      var from = addDays(g.asOf, i * 7), to = addDays(g.asOf, i * 7 + 6);
      var inWeek = g.events.filter(function (e) { return e.date >= from && e.date <= to && (e.kind === 'step' || e.kind === 'target' || e.kind === 'date' || e.kind === 'opening'); });
      if (i === 0) inWeek = g.events.filter(function (e) { return e.kind === 'step' && e.date < from; }).concat(inWeek);
      var firstStep = inWeek.find(function (e) { return e.kind === 'step'; });
      var area = firstStep && g.areas.find(function (x) { return x.id === firstStep.areaId; });
      if (area) inWeek = inWeek.filter(function (e) { return e.kind !== 'target' || e.areaId === area.id; });
      inWeek.sort(function (x, y) { return Number(x.kind === 'target') - Number(y.kind === 'target'); });
      var items = inWeek.slice(0, 4).map(function (e) { return e.kind === 'target' ? 'Aim to finish ' + e.title.replace(/ done$/, '') + '.' : e.kind === 'opening' ? 'Opening day.' : e.decision ? 'Decide: ' + e.title : e.title + '.'; });
      return { range: fmt(from) + ' – ' + fmt(to), now: i === 0, title: area ? area.name : items.length ? 'Dates to keep' : 'Catch-up week', items: items.length ? items : ['Move anything that slipped.', 'Do your Monday check-in.'] };
    });
    pages.push({
      id: 'weeks', kicker: 'Print and keep this page', title: 'Your next four weeks',
      intro: 'Dates come from your plan. Move a step if you are still waiting on the one before it.',
      blocks: [{ type: 'weeks', cards: cards }, { type: 'box', tone: 'blush', label: 'Every Monday', text: 'Take 15 minutes. Tick what is done, move what slipped, and pick the one thing that matters most this week.' }]
    });

    /* 5. Decisions */
    var decisions = []; g.areas.forEach(function (x) { x.decisions.forEach(function (d) { if (d.status !== 'settled') decisions.push({ area: x, d: d }); }); });
    pages.push({
      id: 'decisions', kicker: 'Your decisions', title: 'What you decide, and our pick',
      intro: 'We recommend a good choice where your answers point to one. You decide.',
      blocks: decisions.length ? decisions.map(function (row, i) {
        var d = row.d, labels = d.options.map(function (o) { return o.label; });
        var text = d.status === 'made' ? 'You chose ' + d.chosen.label + '.' : labels.join('  /  ') + '  /  something else. ' + (d.pickId ? 'Our pick for you: ' + d.options.find(function (o) { return o.id === d.pickId; }).label + '. ' + d.pickWhy : 'Each is a good place to start.');
        var links = (d.status === 'made' ? [httpsLink(d.chosen.linkLabel, d.chosen.link)] : d.options.map(function (o) { return httpsLink(o.linkLabel, o.link); })).filter(Boolean);
        return { type: 'num', num: String(i + 1).padStart(2, '0'), title: row.area.name + ' · ' + d.title, text: text, links: links };
      }) : [{ type: 'para', text: 'Your decisions are all in place.' }]
    });

    /* 6. Steps right now */
    var focus = nextArea || g.areas.find(function (x) { return x.started && !x.done; });
    var steps = focus ? focus.steps.filter(function (s) { return !s.done && !s.canWait; }) : [];
    pages.push({
      id: 'steps', kicker: focus ? focus.name : 'Your steps', title: focus ? focus.headline : 'Your steps are done.',
      intro: focus && !steps.length && focus.decisions.some(function (d) { return d.status === 'open'; }) ? 'Your steps appear once you make the decision on page {{decisions}}.' : '',
      blocks: steps.length ? steps.map(function (s) { return { type: 'check', title: s.title, text: s.how, meta: (s.overdue ? 'Was due ' : 'Due ') + fmt(s.due) + '  /  ' + s.minutes + ' min', links: [httpsLink(s.linkLabel, s.link)].filter(Boolean) }; })
        : [{ type: 'box', tone: 'sage', label: focus ? 'One decision first' : 'All done', text: focus ? 'Open your plan and decide. Your dated steps will appear here the next time you download this guide.' : 'Every step in your plan is ticked.' }]
    });

    /* 7. Paperwork */
    pages.push({
      id: 'paperwork', kicker: (role ? cap(role) : 'Your paperwork') + (services.length ? ' · ' + join(services) : ''), title: 'Your paperwork',
      intro: 'What usually exists for a practice like yours. Tick each one when it is on file.',
      blocks: g.comply.filter(function (c) { return c.status !== 'na'; }).map(function (c) {
        return { type: 'check', done: c.status === 'onfile' && !c.expired, title: c.title, text: c.note, meta: c.scope && c.status !== 'onfile' ? 'Check your scope first' : c.status === 'onfile' ? (c.renews ? 'On file  /  renews ' + fmt(c.renews, true) : 'On file') : '' };
      }).concat([
        { type: 'links', links: [g.board ? httpsLink(g.board.label, g.board.url) : null].filter(Boolean) },
        { type: 'para', small: true, text: 'We show what exists. Your board, attorney and insurer confirm what applies to you.' }
      ])
    });

    /* 8. Money */
    var costLines = input.canonical && input.canonical.costs ? arr(input.canonical.costs.lines).filter(function (l) { return l.included; }) : [];
    var MAX_ROWS = 7;
    function short(label) { var t = String(label || 'Cost').replace(/\s+/g, ' ').trim(); if (t.length <= 42) return t; t = t.slice(0, 42); return t.slice(0, Math.max(t.lastIndexOf(' '), 24)).replace(/[\s\-,/]+$/, ''); }
    var rows = costLines.slice(0, MAX_ROWS).map(function (l) { var opening = l.kind === 'opening'; var value = Number.isFinite(l.total) ? money(l.total) : ''; return [short(l.label), opening ? value : '', opening ? '' : value]; });
    var moreCosts = Math.max(0, costLines.length - MAX_ROWS);
    /* Her purchases, from the same place the app counts them. An amount is filled in only when she has it
       in writing: paid, or a quote that still stands. A listed price she has not confirmed stays blank. */
    var bought = g && g.money ? arr(g.money.lines).concat(arr(g.money.history)) : [];
    if (bought.length) {
      var written = function (n) { var c = n.cost || {}; return c.kind === 'paid' || c.kind === 'listed-paid' || c.kind === 'quote' ? money(c.value) : ''; };
      rows = bought.slice(0, MAX_ROWS).map(function (n) { return [short(n.name ? n.title + ': ' + n.name : n.title), written(n), n.cost && n.cost.monthly ? money(n.cost.monthly) : '']; });
      moreCosts = Math.max(0, bought.length - MAX_ROWS);
    }
    if (!rows.length) rows = [['Room deposit', '', ''], ['Room rent and shared bills', '', ''], ['Insurance', '', ''], ['Business filing and local fees', '', ''], ['First products and supplies', '', ''], ['Web address, email and booking', '', '']];
    pages.push({
      id: 'money', kicker: 'Bring your quotes here', title: 'What will opening cost?',
      blocks: [
        { type: 'box', tone: 'blush', label: 'Write each price once', text: 'Amounts you have saved in your plan are filled in. Leave a line blank until you have the price in writing. A blank is not zero.' },
        { type: 'table', head: ['What to price', 'Before opening', 'Each month'], rows: rows },
        { type: 'para', small: true, text: (moreCosts ? moreCosts + ' more cost' + (moreCosts === 1 ? ' is' : 's are') + ' listed under Money in your plan. ' : '') + 'If the first month of rent is part of the move-in price, count it only once. For a yearly bill, write when the payment is due.' },
        { type: 'blank', label: 'Cash I want to keep for a slow first month' }
      ]
    });

    /* 9. Messages */
    var offer = services.length ? join(services) : 'these services';
    var board = boardName(a.role, state);
    var second = a.location === 'secured'
      ? { label: 'To an insurance broker', text: '“I’m opening a practice' + (state ? ' in ' + state : '') + ' offering ' + offer + ' at ____. Can you quote professional and business liability cover for these treatments at this address, and confirm the first day of cover in writing?”' }
      : { label: 'To the room owner', text: '“I’m interested in the room for ' + offer + ': ____. Can you confirm in writing which treatments the lease allows, how much I would pay to move in, what rent includes and when I could move in? May I visit to check the water and measure the room?”' };
    pages.push({
      id: 'messages', kicker: 'Print for calls and room visits', title: 'Two messages you can use',
      blocks: [
        { type: 'message', label: 'To ' + board, text: '“I’m ' + (role ? (/^[aeiou]/.test(role) ? 'an ' : 'a ') + role : 'a practitioner') + ' planning to offer ' + offer + (state ? ' in ' + state : '') + ': ____. The products and tools I’ll use are ____. What should I check under my license? Who should I contact about the room at ____ before I sign a lease?”' },
        { type: 'message', label: second.label, text: second.text },
        { type: 'blank', label: 'Who replied and when' }, { type: 'blank', label: 'What they confirmed in writing' }, { type: 'blank', label: 'What I still need to ask' }
      ]
    });

    /* 10. Opening day check */
    pages.push({
      id: 'check', kicker: 'Your opening day check', title: 'When can I see my first client?',
      intro: 'Your opening day is real once these three have dates in writing.',
      blocks: [
        { type: 'check', title: 'Can I offer my services in this room?', text: 'Check the replies from ' + board + ' and the room owner. Keep them with your papers.' },
        { type: 'check', title: 'What date does my insurance start?', text: 'Ask your insurer to confirm the treatments, the address and the first day of cover in writing.' },
        { type: 'check', title: 'Are my business papers and opening money in order?', text: 'Finish the filings that apply to your practice. On page {{money}}, add up the bills due before opening and check you can still keep cash for the first month.' },
        { type: 'box', tone: 'blush', label: 'Choosing your first appointment', text: 'Check when the room, insurance and supplies will all be ready. Then leave time to set up the room and test booking and payment.' },
        { type: 'qr', url: returnUrl, title: 'Open your plan', text: 'Open this link in the browser where you saved your plan to revisit your guide and services.' },
        { type: 'para', small: true, text: 'Planning guidance, not professional approval. Prepared ' + fmt(g.asOf, true) + ' from the answers and progress in your plan.' }
      ]
    });

    return { title: (name ? name + '’s' : 'Your') + ' opening guide', owner: owner, templateVersion: VERSION, asOf: g.asOf, pages: pages };
  }

  function returnUrl(hostname, sample) {
    var origin = hostname === 'test.medspamilestone.com' ? 'https://test.medspamilestone.com' : 'https://app.medspamilestone.com';
    return origin + (sample ? '/companion?sample=1' : '/companion?from=guide');
  }
  var api = { VERSION: VERSION, model: model, returnUrl: returnUrl };
  root.MMGuideReport = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis === 'object' ? globalThis : this);
