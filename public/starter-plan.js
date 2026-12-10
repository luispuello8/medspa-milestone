/* The free Starter Opening Plan (Build 203): the data behind the 7-page PDF that comes with the Mini Plan email.
   Every figure comes from two places only:
     1. MMStartPlan (start-scenarios.js): the /start sample practice, her weekly visits and what she picked.
     2. MMGuideKnowledge (launch-guide-knowledge.js): the app's checked catalog prices, the 7 milestones,
        the space checks and the Service Safety list with sources.
   Nothing here is a quote. Prices are the lowest listed cash price in the app's checked list, marked est.
   The drawing lives in MMPdf.buildStarter (launch-pdf.js). Text is plain ASCII: the PDF fonts are ASCII only. */
(function (root) {
  'use strict';
  var WEEKS = 52 / 12;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function usd(n) { var r = Math.round(Math.abs(n)); return (n < 0 && r ? '-' : '') + '$' + r.toLocaleString('en-US'); }
  function day(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0] : ''; }
  function plain(s) { return String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/›/g, '>'); }

  /* The room every facial practice needs, then the machines her sample practice's menu uses. */
  var ROOM = [['Treatment bed', 'Treatment furniture'], ['Facial steamer', 'Facial steamers'], ['Magnifying lamp', 'Task lighting'],
    ['Towel warmer', 'Towel warmers'], ['Practitioner stool', 'Practitioner stools'], ['Treatment trolley', 'Storage trolleys']];
  var MACHINE = { hydro: ['Hydro facial machine', 'Hydro facial systems'], led: ['LED therapy', 'LED therapy'], microneedling: ['Microneedling device', 'Medical microneedling'] };
  /* Where each step she got points on the road. */
  var AREA_FOR = { landlord: 'space', cost: 'room', safety: 'suppliers', order: 'business', hydro: 'room', signature: 'business', menu: 'business', oversight: 'business', numbers: 'business' };
  var AREA_WHY = { landlord: 'you opened "Sign your lease with confidence"', cost: 'you opened "Know what opening will cost you"', safety: 'you opened "Choose suppliers and safety steps"', order: 'you opened "Always know your next move"', hydro: 'you picked the Hydro Facial', signature: 'you picked the Signature Facial' };
  /* Safety: the steps every facial room shares first, then the ones her menu adds. */
  var SAFETY_ORDER = ['safe:hand-hygiene', 'safe:intake', 'safe:gloves', 'safe:surfaces', 'safe:disinfectant-label', 'safe:blade', 'safe:new-cartridge', 'safe:sharps-in-reach', 'safe:stock-check'];
  var PHASE = { before: 0, during: 1, after: 2 };
  var GROUPS = { facial: 'skin', hydro: 'skin', led: 'skin', acne: 'skin', dermaplaning: 'skin', microneedling: 'micro' };

  function cheapest(K, category) {
    var best = null;
    (K.catalog && K.catalog.records || []).forEach(function (r) {
      if (r.category !== category || typeof r.upfront !== 'number' || r.onPage === false) return;
      if (!/cash price|listed/i.test(r.basis || '') || /lease|training|per user|month/i.test(r.basis || '')) return;
      if (!best || r.upfront < best.upfront) best = r;
    });
    return best;
  }

  /* id, visits, picks: as MMStartPlan.mini. opts: {K: MMGuideKnowledge, today: 'YYYY-MM-DD', startUrl: absolute https link}. */
  function model(id, visits, picks, opts) {
    var P = root.MMStartPlan, K = (opts && opts.K) || root.MMGuideKnowledge;
    var mini = P && P.mini(id, visits, picks);
    if (!mini || !K) return null;
    var sc = P.SCENARIOS[id], today = (opts && opts.today) || new Date().toISOString().slice(0, 10);
    var week = mini.rows.reduce(function (t, r) { return t + r.weekly; }, 0), wk = Math.round(week * 10) / 10;

    /* Page 2: what each visit leaves, and the one more visit that moves her month most. */
    var services = sc.services.map(function (s, i) { return { name: s.name, price: s.price, supplies: s.supplies, perVisit: s.price - s.supplies, weekly: mini.rows[i].weekly }; });
    var top = services.reduce(function (a, b) { return b.perVisit > a.perVisit ? b : a; });
    var lever = Math.round(top.perVisit * WEEKS);
    var leverNote = mini.net < 0
      ? (lever >= -mini.net ? 'One more ' + top.name + ' a week. That alone covers your bills.' : 'One more ' + top.name + ' a week closes ' + usd(lever) + ' of your ' + usd(-mini.net) + ' gap.')
      : 'One more ' + top.name + ' a week adds this to what you keep.';
    var rent = sc.bills[0][1];

    /* Page 3: the opening gear list, from the app's checked prices. */
    var monthlyMachine = sc.bills.some(function (b) { return /machine payment/i.test(b[0]); });
    var gear = ROOM.map(function (g) { return { label: g[0], category: g[1] }; });
    sc.services.forEach(function (s) { if (MACHINE[s.id]) gear.push({ label: MACHINE[s.id][0], category: MACHINE[s.id][1], machine: s.id }); });
    gear = gear.map(function (g) {
      var r = cheapest(K, g.category);
      var row = { label: g.label, price: r ? r.upfront : null, example: r ? plain(r.vendor + ' ' + r.product) : '', checkedOn: r ? r.checkedOn : '', counted: !!r };
      if (!r) row.note = 'Sold by quote. Ask the maker for a written price.';
      if (r && g.machine === 'hydro' && monthlyMachine) { row.counted = false; row.note = 'Your sample pays for it monthly ($' + sc.bills.filter(function (b) { return /machine payment/i.test(b[0]); })[0][1] + ' a month), so it is not in this total.'; }
      return row;
    });
    gear.push({ label: 'Professional skincare line', price: null, counted: false, example: '', note: 'Brands set their own opening order. Ask for it in writing.' });
    var gearTotal = gear.reduce(function (t, g) { return t + (g.counted ? g.price : 0); }, 0);
    var biggest = gear.filter(function (g) { return g.counted; }).reduce(function (a, b) { return !a || b.price > a.price ? b : a; }, null);
    var checked = gear.map(function (g) { return g.checkedOn; }).filter(Boolean).sort().pop() || '';

    /* Page 4: the 7 milestones, with "start here" from her first step after the numbers. */
    var first = mini.steps[1] ? mini.steps[1].key : 'numbers';
    var startArea = AREA_FOR[first] || 'business';
    var road = K.areas.map(function (a, i) { return { n: i + 1, id: a.id, name: a.name, headline: plain(a.headline), start: a.id === startArea }; });
    var startWhy = AREA_WHY[first] ? 'Start here, because ' + AREA_WHY[first] + '.' : 'Start here. Every other milestone builds on it.';

    /* Page 5: the suite tour sheet. The space checks are the app's own list. */
    var tour = ['Monthly rent', 'Deposit and move-in costs', 'Utilities included?', 'Lease length and notice']
      .concat(K.spaceChecks.map(function (c) { return plain(c[1]); }))
      .concat(['Date asked, and who answered']);

    /* Page 6: safety steps for her sample menu, each with its source. */
    var groups = {}, trts = {};
    sc.services.forEach(function (s) { groups[GROUPS[s.id] || 'skin'] = 1; trts['trt:' + s.id] = 1; });
    var safety = SAFETY_ORDER.map(function (sid) { return K.safety.filter(function (s) { return s.id === sid; })[0]; }).filter(function (s) {
      return s && (s.services.some(function (g) { return groups[g]; }) || (s.visitTriggers || []).some(function (t) { return trts[t]; }));
    }).slice(0, 6).sort(function (a, b) { return PHASE[a.phase] - PHASE[b.phase]; }).map(function (s) {
      return { phase: s.phase.charAt(0).toUpperCase() + s.phase.slice(1), title: plain(s.title), note: plain(s.note), source: plain(s.source.label), url: s.source.url, checked: day(s.source.checkedOn) };
    });
    var safetyAll = K.safety.filter(function (s) { return s.services.some(function (g) { return groups[g]; }); }).length;

    return {
      id: id, label: sc.label, today: day(today), startUrl: (opts && opts.startUrl) || 'https://medspamilestone.com/start?src=starter-pdf',
      chips: [sc.label].concat(mini.treatment ? [{ signature: 'Signature Facial', hydro: 'Hydro Facial' }[mini.treatment]] : [])
        .concat(mini.worries.map(function (w) { return { cost: 'Opening costs', landlord: 'Signing a lease', safety: 'Suppliers and safety', order: "Knowing what's next" }[w]; })),
      ember: plain(mini.ember),
      cover: { week: wk, cover: mini.coverPerWeek, bills: mini.bills, net: mini.net, gear: gearTotal },
      numbers: { services: services, top: top.name, lever: lever, leverNote: leverNote, bills: sc.bills.map(function (b) { return { label: b[0], amount: b[1] }; }) },
      budget: { items: gear, total: gearTotal, biggest: biggest && { label: biggest.label, share: Math.round(biggest.price / gearTotal * 100) }, checked: day(checked) },
      road: { areas: road, why: startWhy },
      tour: { rows: tour, rent: rent, rentShare: Math.round(rent / mini.bills * 100) },
      safety: { items: safety, total: safetyAll },
      usd: usd
    };
  }

  root.MMStarterPlan = { model: model, usd: usd };
  if (typeof module === 'object' && module.exports) module.exports = root.MMStarterPlan;
})(typeof window === 'object' ? window : globalThis);
