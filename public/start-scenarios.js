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
  var STEPS = {
    solo: ['Price your three facials and see what each visit leaves you after supplies.', 'Before you sign, ask the suite about rent, deposit, laundry and the sink.', 'Mark the gear you already own, so your opening budget shows only what you still need.'],
    boutique: ['Compare what each treatment leaves you per visit, then build your menu around the strongest ones.', 'Put in your real studio rent and utilities and see how many visits cover them.', 'List your suppliers and the safety steps each service needs, with their sources.'],
    advanced: ['Check what your state asks for medical oversight before you count on microneedling.', 'Compare hydro machine prices before you commit to a monthly payment.', 'Put in your real rent and see how many visits a week cover your bills.']
  };
  /* visits: weekly visits per service, in the scenario's order (missing ones use the sample). */
  function mini(id, visits) {
    var sc = SCENARIOS[id];
    if (!sc) return null;
    var bills = sc.bills.reduce(function (t, b) { return t + b[1]; }, 0), week = 0, left = 0;
    var rows = sc.services.map(function (s, i) {
      var v = Array.isArray(visits) && typeof visits[i] === 'number' && isFinite(visits[i]) ? Math.max(0, Math.min(12, visits[i])) : s.weeklyVisits;
      week += v; left += v * (s.price - s.supplies);
      return { name: s.name, perVisit: s.price - s.supplies, weekly: v };
    });
    var perVisit = week > 0 ? left / week : rows.reduce(function (t, r) { return t + r.perVisit; }, 0) / rows.length;
    var net = Math.round(left * WEEKS_PER_MONTH - bills);
    var cover = Math.ceil(bills / (perVisit * WEEKS_PER_MONTH));
    var ember = net < 0
      ? 'At ' + Math.round(week) + ' visits a week you are $' + Math.abs(net).toLocaleString('en-US') + ' short each month. About ' + cover + ' visits a week covers your bills. That is a number you can plan around.'
      : 'At ' + Math.round(week) + ' visits a week your bills are covered, with about $' + net.toLocaleString('en-US') + ' left each month before taxes. Next, make it real with your own rent and prices.';
    return { id: id, label: sc.label, article: id === 'advanced' ? 'an' : 'a', bills: bills, visitsPerWeek: Math.round(week * 10) / 10, net: net, perVisit: Math.round(perVisit), coverPerWeek: cover, rows: rows, steps: STEPS[id].slice(), ember: ember };
  }
  root.MMStartPlan = { SCENARIOS: SCENARIOS, WEEKS_PER_MONTH: WEEKS_PER_MONTH, mini: mini };
})(typeof globalThis !== 'undefined' ? globalThis : this);
