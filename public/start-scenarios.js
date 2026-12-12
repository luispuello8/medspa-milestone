/* The /start calculator's sample practices and the free Mini Opening Plan (Build 199).
   One file for the page and the server, so the emailed Mini Plan shows exactly the page's numbers.
   Sample figures, not quotes. Month = 52/12 weeks, the app's Money > Profits month. */
(function (root) {
  'use strict';
  var SCENARIOS = {
   "solo": {
    "label": "Solo suite",
    "blurb": "One rented room. Facials only.",
    "services": [
     {
      "id": "facial",
      "name": "Signature Facial",
      "price": 115,
      "supplies": 15,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-facial.webp"
     },
     {
      "id": "dermaplaning",
      "name": "Dermaplaning",
      "price": 95,
      "supplies": 10,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-dermaplaning.webp"
     },
     {
      "id": "acne",
      "name": "Acne Facial",
      "price": 125,
      "supplies": 18,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-acne.webp"
     }
    ],
    "bills": [
     [
      "Suite rent",
      1200
     ],
     [
      "Savings for slow months",
      200
     ],
     [
      "Business insurance",
      60
     ],
     [
      "Booking and payments",
      20
     ],
     [
      "Website",
      16
     ],
     [
      "License renewals",
      10
     ],
     [
      "Business email",
      7
     ]
    ]
   },
   "boutique": {
    "label": "Boutique",
    "blurb": "A small studio. Facials, hydro and LED.",
    "services": [
     {
      "id": "facial",
      "name": "Signature Facial",
      "price": 115,
      "supplies": 15,
      "weeklyVisits": 2,
      "img": "/images/start/thumb-facial.webp"
     },
     {
      "id": "hydro",
      "name": "Hydro Facial",
      "price": 165,
      "supplies": 25,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-hydro.webp"
     },
     {
      "id": "led",
      "name": "LED Facial",
      "price": 140,
      "supplies": 20,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-led.webp"
     }
    ],
    "bills": [
     [
      "Studio rent",
      1800
     ],
     [
      "Savings for slow months",
      400
     ],
     [
      "Utilities",
      120
     ],
     [
      "Business insurance",
      90
     ],
     [
      "Website",
      30
     ],
     [
      "Booking and payments",
      20
     ],
     [
      "License renewals",
      15
     ],
     [
      "Business email",
      7
     ]
    ]
   },
   "advanced": {
    "label": "Advanced",
    "blurb": "A bigger space. Hydro, microneedling and a machine payment.",
    "services": [
     {
      "id": "hydro",
      "name": "Hydro Facial",
      "price": 185,
      "supplies": 25,
      "weeklyVisits": 2,
      "img": "/images/start/thumb-hydro.webp"
     },
     {
      "id": "microneedling",
      "name": "Microneedling",
      "price": 300,
      "supplies": 35,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-microneedling.webp"
     },
     {
      "id": "facial",
      "name": "Signature Facial",
      "price": 125,
      "supplies": 15,
      "weeklyVisits": 1,
      "img": "/images/start/thumb-facial.webp"
     }
    ],
    "bills": [
     [
      "Space rent",
      2600
     ],
     [
      "Medical oversight (if your state asks)",
      500
     ],
     [
      "Savings for slow months",
      500
     ],
     [
      "Hydro machine payment",
      250
     ],
     [
      "Utilities",
      180
     ],
     [
      "Business insurance",
      180
     ],
     [
      "Website",
      40
     ],
     [
      "Booking and payments",
      20
     ],
     [
      "License renewals",
      20
     ],
     [
      "Business email",
      7
     ]
    ]
   }
  };
  var WEEKS_PER_MONTH = 52 / 12;
  /* Build 202: her three steps come from what she picked on /start. Each says why she gets it and where the app does it.
     "app" lines repeat only what /start already promises; no new claims. */
  var WORRIES = ['cost', 'landlord', 'safety', 'order'];
  var TREATMENTS = ['signature', 'hydro'];
  var LIB = {
    cost: { why: 'Because you opened "Know what opening will cost you"', do: 'Mark the gear you already own, so your opening total shows only what you still need.', app: 'Money › To open: gear you already own counts as $0, and every price says est. until you put in your own.' },
    landlord: { why: 'Because you opened "Sign your lease with confidence"', do: 'Before you sign, ask each suite about rent, deposit, utilities, laundry and the sink.', app: 'Tour questions for each suite. Write the landlord’s answers, with the date.' },
    safety: { why: 'Because you opened "Choose suppliers and safety steps"', do: 'List the safety steps for your services and the suppliers you will need.', app: 'My Suite: safety steps for your services, each with its source, and every supplier in one list.' },
    order: { why: 'Because you opened "Always know your next move"', do: 'Work on one thing at a time, in order.', app: 'Today shows the one thing to do next, across 7 milestones.' },
    hydro: { why: 'Because you picked the Hydro Facial', do: 'Compare hydro machines before you commit to a monthly payment.', app: 'The machine’s price goes into your opening total, marked est. until you put in your own.' },
    signature: { why: 'Because you picked the Signature Facial', do: 'Price your Signature Facial and see what each visit leaves you after supplies.', app: 'My Menu shows what each visit leaves you after supplies.' },
    menu: { do: 'Compare what each treatment leaves you per visit, then build your menu around the strongest ones.', app: 'My Menu shows what each visit leaves you after supplies.' },
    oversight: { do: 'Check what your state asks for medical oversight before you count on microneedling.', app: 'Service Safety points you to your state’s rules and board for each service.' }
  };
  /* When she picked fewer than two things, the sample practice fills the rest. */
  var DEFAULTS = { solo: ['menu', 'landlord', 'cost'], boutique: ['menu', 'safety', 'landlord'], advanced: ['oversight', 'hydro', 'order'] };
  var RENT = { solo: 'suite rent', boutique: 'studio rent', advanced: 'rent' };
  var WORRY_LABEL = { cost: 'Opening costs', landlord: 'Signing a lease', safety: 'Suppliers and safety', order: 'Knowing what’s next' };
  var TREATMENT_LABEL = { signature: 'Signature Facial', hydro: 'Hydro Facial' };

  /* visits: weekly visits per service, in the scenario's order (missing ones use the sample).
     picks: {worries: ids she opened, in order; treatment: the one she tapped, or ''}. Unknown values are ignored. */
  function mini(id, visits, picks) {
    var sc = SCENARIOS[id];
    if (!sc) return null;
    picks = picks || {};
    var bills = sc.bills.reduce(function (t, b) { return t + b[1]; }, 0), week = 0, left = 0;
    var rows = sc.services.map(function (s, i) {
      var v = Array.isArray(visits) && typeof visits[i] === 'number' && isFinite(visits[i]) ? Math.max(0, Math.min(12, visits[i])) : s.weeklyVisits;
      week += v; left += v * (s.price - s.supplies);
      return { name: s.name, perVisit: s.price - s.supplies, weekly: v };
    });
    var perVisit = week > 0 ? left / week : rows.reduce(function (t, r) { return t + r.perVisit; }, 0) / rows.length;
    var net = Math.round(left * WEEKS_PER_MONTH - bills);
    var cover = Math.ceil(bills / (perVisit * WEEKS_PER_MONTH));
    var wk = Math.round(week * 10) / 10;
    var ember = net < 0
      ? 'At ' + wk + ' visits a week you are $' + Math.abs(net).toLocaleString('en-US') + ' short each month. About ' + cover + ' visits a week covers your bills. That is a number you can plan around.'
      : 'At ' + wk + ' visits a week your bills are covered, with about $' + net.toLocaleString('en-US') + ' left each month before taxes. Next, make it real with your own rent and prices.';

    var worries = [], treatment = TREATMENTS.indexOf(picks.treatment) >= 0 ? picks.treatment : '';
    (Array.isArray(picks.worries) ? picks.worries : []).forEach(function (w) { if (WORRIES.indexOf(w) >= 0 && worries.indexOf(w) < 0) worries.push(w); });
    var short = Math.max(1, Math.ceil(cover - week));
    var steps = [{
      key: 'numbers',
      why: net < 0 ? 'Because you’re ' + short + ' visit' + (short === 1 ? '' : 's') + ' a week short' : 'Because ' + wk + ' visits a week covers your bills',
      do: net < 0 ? 'Put in your real ' + RENT[id] + ' and your prices, and see if ' + cover + ' visits a week is right.' : 'Put in your real ' + RENT[id] + ' and your prices, and see what you would really keep.',
      app: 'Money › Profits shows what you keep each month from your own prices and visits.'
    }];
    var keys = worries.slice().reverse().concat(treatment ? [treatment] : []);   // the latest question she opened comes first
    if (treatment && keys.length > 1) keys = [keys[0], treatment].concat(keys.slice(1, -1));  // her treatment pick always makes the cut
    var mine = keys.length;
    DEFAULTS[id].forEach(function (k) { keys.push(k); });
    keys.forEach(function (k, i) {
      if (steps.length >= 3 || steps.some(function (x) { return x.key === k; })) return;
      var l = LIB[k], why = i < mine ? l.why : 'A good first step for ' + (id === 'advanced' ? 'an advanced practice' : 'a ' + sc.label.toLowerCase());
      steps.push({ key: k, why: why, do: l.do, app: l.app });
    });
    var chips = [sc.label, wk + ' visits a week'].concat(treatment ? [TREATMENT_LABEL[treatment]] : [], worries.map(function (w) { return WORRY_LABEL[w]; }));
    return { id: id, label: sc.label, article: id === 'advanced' ? 'an' : 'a', bills: bills, visitsPerWeek: wk, net: net, perVisit: Math.round(perVisit), coverPerWeek: cover, rows: rows, steps: steps, chips: chips, worries: worries, treatment: treatment, ember: ember };
  }
  /* Build 230: where the page's sliders start. Lu: "the slider starts at 4 ... 4 cover every bill". The sample's own visits
     are raised one at a time until its bills are covered, so the page opens on the answer: this many visits a week cover
     every bill. Each added visit goes to the first treatment that gets her there, so the total is never more than it has
     to be; while no single visit does, the visits are spread in order. The sample's own numbers are not changed. */
  function start(id) {
    var sc = SCENARIOS[id];
    if (!sc) return null;
    var v = sc.services.map(function (s) { return s.weeklyVisits; }), n = v.length;
    for (var i = 0; i < 60 && mini(id, v).net < 0; i++) {
      var pick = i % n;
      for (var j = 0; j < n; j++) {
        var k = (i + j) % n, t = v.slice();
        t[k] += 1;
        if (t[k] <= 12 && mini(id, t).net >= 0) { pick = k; break; }
      }
      v[pick] = Math.min(12, v[pick] + 1);
    }
    return v;
  }

  root.MMStartPlan = { SCENARIOS: SCENARIOS, WEEKS_PER_MONTH: WEEKS_PER_MONTH, WORRIES: WORRIES, TREATMENTS: TREATMENTS, mini: mini, start: start };
})(typeof globalThis !== 'undefined' ? globalThis : this);
