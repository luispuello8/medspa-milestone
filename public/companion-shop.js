/* Companion prototype: her opening list and her money, as pure functions.
   Inputs are her answers, her launch menu, her own plan, and the checked vendor
   records (MMCatalog). Nothing here invents a price: regular price is the baseline,
   promotions are shown apart, and anything without a checked price stays unknown. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MMShop = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  var ALL = ['skin', 'micro'];
  /* What each service needs, from knowledge/records/services.json and equipment.json.
     tier: essential | recommended | optional | later. cats: ledger categories with checked records. */
  var NEEDS = [
    { id: 'chair', group: 'room', title: 'Treatment bed', owned: 'chair', for: ALL, tier: 'essential', cats: ['Treatment furniture'], art: 'bed', decision: 'dec:bed', why: 'Every facial and microneedling treatment happens here. Height adjustment and a comfortable top matter most over a full day.' },
    { id: 'light', group: 'room', title: 'Task lighting', owned: 'light', for: ALL, tier: 'recommended', cats: [], art: 'lamp', why: 'Bright, adjustable light so you can see skin clearly.' },
    { id: 'stool', group: 'room', title: 'Practitioner stool', owned: 'stool', for: ALL, tier: 'recommended', cats: [], art: 'stool', why: 'Saves your back. Look for height adjustment and smooth wheels.' },
    { id: 'trolley', group: 'room', title: 'Storage trolley', owned: 'trolley', for: ALL, tier: 'recommended', cats: [], art: 'trolley', why: 'Keeps what you need within reach during a treatment.' },
    { id: 'storage', group: 'room', title: 'Closed storage', owned: 'storage', for: ALL, tier: 'recommended', cats: [], art: 'cabinet', why: 'Closed, wipeable storage for clean supplies.' },
    { id: 'linens', group: 'room', title: 'Linens and covers', owned: 'linens', for: ALL, tier: 'recommended', cats: [], art: 'linens', why: 'Enough sets for a full day plus laundry time.' },
    { id: 'skincare', group: 'skincare', title: 'Professional skincare line', for: ['skin'], tier: 'essential', cats: ['Professional skincare'], art: 'bottles', decision: 'dec:skincare', why: 'The products you treat with and sell. Professional lines need an approved account before you can order.' },
    { id: 'micro-device', group: 'devices', title: 'Microneedling device', for: ['micro'], tier: 'essential', cats: ['Medical microneedling'], art: 'pen', why: 'The device itself, plus a new tip or cartridge for every treatment. Ask for the manufacturer instructions and a current quote.' },
    { id: 'booking', group: 'software', title: 'Booking and payments', for: ALL, tier: 'recommended', cats: ['Booking / POS'], art: 'calendar', decision: 'dec:booking', why: 'Clients book themselves and pay you in one place.' },
    { id: 'records', group: 'software', title: 'Clinical records', for: ['micro'], tier: 'recommended', cats: ['Clinical practice platform'], art: 'chart', why: 'Consent forms and treatment notes for clinical services. Some of these also do booking.' },
    { id: 'email', group: 'software', title: 'Business email', for: ALL, tier: 'recommended', cats: ['Business email / productivity'], art: 'mail', decision: 'dec:email', why: 'An address on your own name looks established and keeps business mail apart.' },
    { id: 'books', group: 'software', title: 'Bookkeeping', for: ALL, tier: 'optional', cats: ['Bookkeeping'], art: 'ledger', why: 'Tracks income and expenses for taxes. A spreadsheet can do this at first.' },
    { id: 'hydro', group: 'devices', title: 'Hydro facial system', for: ['skin'], tier: 'later', cats: ['Hydro facial systems', 'Branded facial systems'], art: 'machine', why: 'Not needed to open. Many studios add one once facials book steadily.' },
    { id: 'facial-eq', group: 'devices', title: 'Facial machine', for: ['skin'], tier: 'later', cats: ['Facial equipment'], art: 'machine', why: 'Not needed to open. Multi-function units for extra services.' },
    { id: 'led', group: 'devices', title: 'LED therapy', for: ['skin'], tier: 'later', cats: ['LED therapy'], art: 'panel', why: 'Not needed to open. An add-on many clients ask about.' }
  ];
  var GROUPS = [['room', 'Treatment room'], ['skincare', 'Skincare'], ['devices', 'Devices'], ['software', 'Software']];
  var TIER = { essential: 'Essential', recommended: 'Recommended', optional: 'Optional', later: 'Can wait' };
  /* Supplies that only fit one machine: listed by the same vendor for that machine. */
  var SUPPLIES = { 'MMV-001': ['MMV-061', 'MMV-062'], 'MMV-002': ['MMV-061', 'MMV-062'], 'MMV-003': ['MMV-061', 'MMV-062'], 'MMV-004': ['MMV-061', 'MMV-062'], 'MMV-005': ['MMV-061', 'MMV-062'], 'MMV-006': ['MMV-061', 'MMV-062'], 'MMV-007': ['MMV-061', 'MMV-062'], 'MMV-016': ['MMV-063'] };
  /* Features recorded in knowledge/records/technology.json, plus what a booking tool is by definition. */
  var CAPS = { 'Booking / POS': ['booking', 'payments'] };
  var VENDOR_CAPS = { 'Aesthetic Record': ['booking', 'payments', 'clinical records'], GlossGenius: ['booking', 'payments', 'clinical records'], Square: ['booking', 'payments'] };

  function byId(catalog) { var o = Object.create(null); catalog.records.forEach(function (r) { o[r.id] = r; }); return o; }

  /* One record's price, read the way the research recorded it. */
  function price(r) {
    if (!r) return { kind: 'quote' };
    var basis = r.basis || '';
    if (/lease/i.test(basis)) return { kind: 'lease', upfront: r.upfront, monthly: r.monthly, months: 24, note: basis };
    if (r.upfront === null && r.monthly === null) return { kind: 'quote', note: basis };
    if (r.upfront === null) return { kind: 'monthly', monthly: r.monthly, note: basis };
    if (r.monthly !== null) return { kind: 'setup', upfront: r.upfront, monthly: r.monthly, note: basis };
    var promo = r.regular !== null && r.upfront < r.regular ? r.upfront : null;
    return { kind: 'cash', upfront: r.regular !== null ? r.regular : r.upfront, promo: promo, note: basis };
  }
  /* A booking tool books and takes payment. A clinical platform does what its vendor record says. */
  function caps(r) {
    if (r.category === 'Clinical practice platform') return VENDOR_CAPS[r.vendor] || ['clinical records'];
    return CAPS[r.category] || [];
  }

  /* Which services she opens with now, and which wait. Before the menu is set, her answers decide. */
  function services(answers, menu) {
    var now = menu && menu.done ? menu.now.map(function (m) { return m.id; }) : (answers.services || []).slice();
    var later = menu && menu.done ? menu.later.map(function (m) { return m.id; }) : [];
    return { now: now, later: later };
  }

  /* Her opening list: every need, what state it is in, and the checked options for it. */
  function openingList(answers, menu, plan, catalog, choices) {
    var ids = byId(catalog), sv = services(answers, menu), items = (plan && plan.items) || {}, owned = answers.owned || [];
    choices = choices || {};
    var needs = NEEDS.filter(function (n) { return n.for.some(function (s) { return sv.now.indexOf(s) >= 0 || sv.later.indexOf(s) >= 0; }); }).map(function (n) {
      var waits = !n.for.some(function (s) { return sv.now.indexOf(s) >= 0; });
      var hint = choices[n.decision] || '';
      var products = catalog.records.filter(function (r) { return n.cats.indexOf(r.category) >= 0; }).map(function (r) {
        var match = !!hint && (r.vendor + ' ' + r.product).toLowerCase().indexOf(hint.toLowerCase().replace(/^an? /, '').split(' ')[0]) >= 0;
        return { id: r.id, record: r, price: price(r), match: match, status: items[r.id] ? items[r.id].status : '' };
      }).sort(function (a, b) { return (b.match - a.match) || (rank(a.price) - rank(b.price)); });
      var mine = products.filter(function (p) { return p.status; });
      var state = waits ? 'waits' : n.owned && owned.indexOf(n.owned) >= 0 ? 'owned' : mine.some(function (p) { return p.status === 'bought'; }) ? 'bought' : mine.length ? 'planned' : 'open';
      return { id: n.id, group: n.group, title: n.title, tier: n.tier, tierLabel: TIER[n.tier], art: n.art, why: n.why, decision: n.decision || '', choice: hint, state: state, products: products, mine: mine, waitsFor: waits ? n.for.filter(function (s) { return sv.later.indexOf(s) >= 0; }) : [], priced: products.some(function (p) { return p.price.kind !== 'quote'; }) };
    });
    var groups = GROUPS.map(function (g) { return { id: g[0], name: g[1], needs: needs.filter(function (n) { return n.group === g[0]; }) }; }).filter(function (g) { return g.needs.length; });
    return { groups: groups, needs: needs, services: sv, supplies: function (id) { return (SUPPLIES[id] || []).map(function (x) { return ids[x]; }).filter(Boolean); } };
  }
  function rank(p) { return p.kind === 'quote' ? 1e9 : (p.upfront || 0) + (p.monthly || 0) * 12; }

  /* Her money: what is planned, spent, unknown and left, all from her own plan. */
  function budget(list, plan) {
    plan = plan || {};
    var items = plan.items || {}, bills = plan.bills || {};
    var out = { capital: typeof plan.capital === 'number' ? plan.capital : null, planned: 0, spent: 0, spentAtList: 0, promo: 0, monthlyPlan: 0, unpriced: [], unchosen: [], unchecked: [], subscriptions: [], waiting: [], lines: [] };
    list.needs.forEach(function (n) {
      if (n.state === 'waits') { if (n.mine.length) out.waiting.push(n); return; }
      if (n.state === 'open' && n.tier !== 'later' && n.tier !== 'optional') (n.priced ? out.unchosen : out.unchecked).push(n);
      n.mine.forEach(function (p) {
        var pr = p.price, it = items[p.id] || {}, up = pr.upfront || 0, mo = pr.monthly || 0;
        if (pr.kind === 'quote') { out.unpriced.push({ need: n, product: p }); return; }
        if (p.status === 'bought') {
          var paid = typeof it.paid === 'number' ? it.paid : up;
          out.spent += paid; if (typeof it.paid !== 'number' && up) out.spentAtList++;
        } else {
          out.planned += up; if (pr.promo !== null && pr.promo !== undefined) out.promo += up - pr.promo;
        }
        if (mo) { out.monthlyPlan += mo; out.subscriptions.push({ need: n, product: p, monthly: mo }); }
        out.lines.push({ need: n, product: p, upfront: p.status === 'bought' && typeof it.paid === 'number' ? it.paid : up, monthly: mo });
      });
    });
    var own = ['rent', 'insurance', 'other'].map(function (k) { return typeof bills[k] === 'number' ? bills[k] : null; });
    out.bills = { rent: own[0], insurance: own[1], other: own[2] };
    out.monthly = out.monthlyPlan + own.reduce(function (n, x) { return n + (x || 0); }, 0);
    out.billsBlank = own.filter(function (x) { return x === null; }).length;
    out.committed = out.spent + out.planned;
    out.left = out.capital === null ? null : out.capital - out.committed;
    out.complete = !out.unpriced.length && !out.unchosen.length && !out.unchecked.length && !out.billsBlank;
    out.overlaps = overlaps(list);
    return out;
  }

  /* Two tools in her plan that both list the same job. A question to check, never a verdict. */
  function overlaps(list) {
    var mine = []; list.needs.forEach(function (n) { if (n.state !== 'waits') n.mine.forEach(function (p) { mine.push(p); }); });
    var withBooking = mine.filter(function (p) { return caps(p.record).indexOf('booking') >= 0; });
    if (withBooking.length < 2) return [];
    var keep = withBooking.find(function (p) { return caps(p.record).indexOf('clinical records') >= 0; }) || withBooking[0];
    var drop = withBooking.filter(function (p) { return p !== keep; });
    return [{ job: 'booking and payments', keep: keep, drop: drop, monthly: drop.reduce(function (n, p) { return n + (p.price.monthly || 0); }, 0) }];
  }

  function find(list, recordId) { var hit = null; list.needs.some(function (n) { var p = n.products.find(function (x) { return x.id === recordId; }); if (p) hit = { need: n, product: p }; return !!p; }); return hit; }

  return { NEEDS: NEEDS, GROUPS: GROUPS, price: price, caps: caps, services: services, openingList: openingList, budget: budget, overlaps: overlaps, find: find };
});
