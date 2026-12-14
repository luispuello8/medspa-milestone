/* Part: ledger. Her money in two pipes: what she pays once to open (Day-1 startup setup) and what she pays
   every month (monthly overhead). Contract: docs/contracts/connected-engine.md, sections 2, 6, 12 and 13.

   WHAT IT GIVES
     guide.money.setup     one-time costs, grouped by where each came from
     guide.money.monthly   recurring costs, grouped into the rings of the Money screen
     guide.money.expenses  every line of both, by id, so a task or a screen can find one

   WHERE A LINE COMES FROM (an expense has ONE id, wherever it is shown)
     need:<id>   something on her opening list. The purchasing ledger the engine already keeps (quote, order,
                 payment, listed price) is the only record: this part reads it and never copies an amount.
     cost:<id>   a kind of cost every practice meets (registration, deposit, rent, insurance...). The kinds are
                 knowledge (guide.json `costs`); the amounts are hers, kept in this part's slice.
     mine:<n>    a cost she added herself. Its label is her own words and never leaves her device.

   THE RULES IT KEEPS
     - Nothing is invented. A line with no number says "needed"; it is never zero and never guessed.
     - A sourced estimate is a library price for something SHE selected, shown with its source and the day it
       was checked. Her own quote or receipt always takes its place.
     - What she paid stays paid, whatever happens to her plan afterwards.
     - One expense is counted once, however many tasks or services point at it.
     - A receipt and an estimate for the same expense are one line, not two.

   EVIDENCE (how sure a number is), strongest first
     paid       a receipt: money that left her account
     quote      a number someone gave her (a supplier, a landlord), or an order placed at a price
     listed     a library price for the product she chose: a sourced estimate, with `source` and `checkedOn`
     allowance  her own estimate
     needed     no number yet
     owned      she already has it: nothing to pay
     skipped    she said it does not apply to her

   A DEPOSIT IS NOT AN EXPENSE
     A cost kind marked `refundable` in the knowledge (a suite deposit) is cash she needs on day one, so it is in her
     totals, and it may come back, so the line says `refundable: true` and `setup.refundable` is how much of her
     total that is. A screen can then say "includes a deposit of ..." instead of calling it spent.

   TWO THINGS THAT DO THE SAME JOB (guide.money.monthly.overlaps)
     The engine already knows which job each tool she chose does (guide.stack). This part says where two things
     overlap, so she can decide. It never removes a line and never stops a subscription she pays for.
       'two-tools'     two tools she chose do the same job
       'already-have'  her questionnaire says she already has it, and a tool she chose does it too
       'covered-cost'  she has a monthly cost for something a tool she chose already does (a website bill, when
                       her booking software gives her a booking page)
     A kind of cost she has not added, and that a chosen tool already covers, is still offered in `monthly.more`,
     with `coveredBy` naming the tool, so a screen can say so before she adds it.

   TOTALS
     known       paid + quote + listed
     allowances  her own estimates, kept apart because they are plans, not prices
     total       known + allowances: what she is planning for
     paid        receipts only
     remaining   total - paid: what she still has to fund
     unknown     how many lines have no number. The total is "at least" while this is above zero

   HER OWN MONTHLY NUMBER FOR SOFTWARE ON HER LIST
     A subscription on her opening list (booking, email) is a need, so its price normally comes from the product
     she chose. When she pays a price the library does not have, she gives it on the monthly line itself:
     G.setCost(plan, K, 'need:<id>:monthly', { amount, kind }). Hers takes the place of the listed price, like any
     quote of hers, and G.startCost marks the bill as started. Nothing else is kept for such a line.

   WHAT IT SAVES (plan.ext.ledger), all optional
     costs: { '<cost or mine id>': { amount, kind: 'quote'|'allowance', on, payments: [{ id, amount, on }],
              settled, na, activeOn, label, cadence, ring,
              renewals: [{ id, amount, on }] },
              'need:<id>:monthly': { amount, kind, on, activeOn } }

   RENEWALS (1.8.58, Build 281, plan format 18; the founder approved it for the test site on December 14, 2026)
     A recurring cost may keep what renews under it: `renewals: [{ id, amount, on }]`. `id` names the bill (the task
     that recorded it, or 'main'), `amount` is what one renewal costs and `on` is the next date; either may be unknown.
     One line can hold several (two insurance policies are one Insurance line).
     THE MONEY RULE: on a line billed by the year, the renewal amounts are what she plans for. Their sum is the line's
     yearly figure, and what she paid so far stays a receipt (`money.verified.receipts`). Before this a first payment
     took the place of the yearly price: $12 paid toward a $24 domain planned $1 a month. A line with no renewal
     amount reads exactly as before. A renewal with a date is one event in her calendar (the calendar part), keyed
     by the line and the renewal's id, so changing the date moves that one event.
       line.renewals     [{ id, amount (null when unknown), on ('' when unknown) }], soonest first
       line.renewalDue   the next renewal with a date, or null
     G.setRenewal(plan, K, costId, { amount, on }, id)   saves or changes one. Leave a field out to keep it; give
       '' or null to forget it. A renewal with neither is removed. Sending the same id again never adds a second.

   To extend: a new kind of cost is one record in guide.json `costs`. A new ring or a new origin is one line in
   guide.json `connect.ledger`. Neither needs a change in this file. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const COST_ID = /^cost:[a-z][a-z0-9-]{1,40}$/;
  const MINE_ID = /^mine:[1-9][0-9]{0,2}$/;
  const NEED_MONTHLY_ID = /^need:[a-z0-9][a-z0-9-]{0,40}:monthly$/;
  /* Build 250: the Money line of an opening order for one skincare brand (the inventory part keeps the order). Her
     budget and the supplier's quote live on the order; what she paid toward it lives here, as every payment does. */
  const ORDER_LINE_ID = /^inv:(vision:brand:brand:[a-z0-9][a-z0-9-]{0,50}|custom:line-[a-z0-9][a-z0-9-]{0,59})$/;
  const PAYMENT_ID = /^[a-z0-9][a-z0-9:_-]{0,60}$/;
  const CADENCES = ['once', 'monthly', 'annual'];
  const ORIGINS = ['milestone', 'services', 'foundation', 'you'];
  const MAX_MINE = 40, MAX_PAYMENTS = 12, MAX_RENEWALS = 6;
  const OVERLAPS = ['twoTools', 'alreadyHave', 'coveredCost'];

  /* ---------- her slice ---------- */

  function cleanPayments(list, t) {
    const out = [], seen = Object.create(null);
    t.arr(list).slice(0, MAX_PAYMENTS).forEach(raw => {
      const p = t.obj(raw), value = t.amount(p.amount);
      if (typeof p.id !== 'string' || !PAYMENT_ID.test(p.id) || seen[p.id] || value === null || value <= 0) return;
      seen[p.id] = true;
      const kept = { id: p.id, amount: value };
      if (t.isDate(p.on)) kept.on = p.on;
      out.push(kept);
    });
    return out;
  }

  /* What renews under a recurring cost: an id, and an amount, a date or both. */
  function cleanRenewals(list, t) {
    const out = [], seen = Object.create(null);
    t.arr(list).slice(0, MAX_RENEWALS).forEach(raw => {
      const r = t.obj(raw), value = t.amount(r.amount), kept = {};
      if (typeof r.id !== 'string' || !PAYMENT_ID.test(r.id) || seen[r.id]) return;
      if (value !== null && value > 0) kept.amount = value;
      if (t.isDate(r.on)) kept.on = r.on;
      if (!Object.keys(kept).length) return;
      seen[r.id] = true; out.push(Object.assign({ id: r.id }, kept));
    });
    return out;
  }

  function clean(raw, t) {
    const costs = {}, input = t.obj(t.obj(raw).costs);
    let mine = 0;
    Object.keys(input).slice(0, 120).forEach(id => {
      const isMine = MINE_ID.test(id), isNeed = NEED_MONTHLY_ID.test(id);
      // Build 250: an opening order's line keeps its payments and nothing else.
      if (ORDER_LINE_ID.test(id)) { const paid = cleanPayments(t.obj(input[id]).payments, t); if (paid.length) costs[id] = t.obj(input[id]).settled === true ? { payments: paid, settled: true } : { payments: paid }; return; }
      if (!isMine && !isNeed && !COST_ID.test(id)) return;
      if (isMine && ++mine > MAX_MINE) return;
      const e = t.obj(input[id]), out = {};
      const value = t.amount(e.amount);
      if (value !== null) { out.amount = value; out.kind = e.kind === 'quote' ? 'quote' : 'allowance'; if (t.isDate(e.on)) out.on = e.on; }
      // A monthly line from her list keeps her number and whether it has started, and nothing else.
      const payments = isNeed && !e.settled ? [] : cleanPayments(e.payments, t);
      if (payments.length) { out.payments = payments; if (e.settled === true) out.settled = true; }
      if (e.na === true && !payments.length && !isNeed) { delete out.amount; delete out.kind; delete out.on; out.na = true; }
      if (t.isDate(e.activeOn)) out.activeOn = e.activeOn;
      // 1.8.58: what renews under a recurring cost. A cost set aside, or a monthly line from her list, keeps none.
      const renewals = isNeed || out.na ? [] : cleanRenewals(e.renewals, t);
      if (renewals.length) out.renewals = renewals;
      if (isMine) {
        const label = t.words(e.label, 60);
        if (label) out.label = label;
        out.cadence = CADENCES.indexOf(e.cadence) >= 0 ? e.cadence : 'once';
        if (out.cadence !== 'once' && t.safeKey(e.ring)) out.ring = e.ring;
      }
      // A cost she added keeps its place even before it has a number. A knowledge cost with nothing said about it is not kept.
      if (isMine || Object.keys(out).length) costs[id] = out;
    });
    return Object.keys(costs).length ? { costs: costs } : null;
  }

  /* What may leave her device: amounts, dates and ids. The label of a cost she added is her own words. */
  function share(slice) {
    const out = JSON.parse(JSON.stringify(slice));
    Object.keys(out.costs || {}).forEach(id => { delete out.costs[id].label; });
    return out;
  }

  /* ---------- knowledge ---------- */

  function config(k, t) { return t.obj(t.obj(k.connect).ledger); }

  function validate(k, check, t) {
    const errors = check.errors, cfg = config(k, t), rings = t.arr(cfg.rings), ringIds = rings.map(r => r && r.id);
    if (!Array.isArray(k.costs)) { errors.push('ledger: knowledge needs a `costs` list'); return; }
    if (!rings.length) errors.push('ledger: connect.ledger.rings is required');
    rings.forEach(r => { if (!r || !t.safeKey(r.id)) errors.push('ledger: a ring needs an id'); else check.text(r.label, 'ring ' + r.id + ' label', 40); });
    if (ringIds.indexOf(cfg.otherRing) < 0) errors.push('ledger: connect.ledger.otherRing must name a ring');
    const groups = t.arr(k.needGroups).map(g => g[0]);
    t.arr(cfg.recurringGroups).forEach(group => { if (groups.indexOf(group) < 0) errors.push('ledger: connect.ledger.recurringGroups names an unknown group'); });
    ['from', 'ring'].forEach(map => Object.keys(t.obj(cfg[map])).forEach(group => {
      const value = cfg[map][group];
      if (map === 'from' ? ORIGINS.indexOf(value) < 0 : ringIds.indexOf(value) < 0) errors.push('ledger: connect.ledger.' + map + '.' + group + ' is not a known ' + map);
    }));
    t.arr(cfg.origins).forEach(o => { if (!o || ORIGINS.indexOf(o.id) < 0) errors.push('ledger: unknown origin'); else check.text(o.label, 'origin ' + o.id + ' label', 40); });
    Object.keys(t.obj(cfg.jobs)).forEach(job => { if (typeof cfg.jobs[job] !== 'string' || !t.safeKey(cfg.jobs[job])) errors.push('ledger: connect.ledger.jobs.' + job + ' must name the answer that says she already has it'); });
    OVERLAPS.forEach(key => check.text(t.obj(cfg.overlap)[key], 'ledger overlap ' + key, 160));
    const tasks = Object.create(null), seen = Object.create(null);
    t.arr(k.steps).forEach(s => { tasks[s.id] = true; });
    t.arr(k.decisions).forEach(d => { tasks[d.id] = true; });
    t.arr(k.compliance).forEach(c => { tasks[c.id] = true; });
    k.costs.forEach(c => {
      const id = c && c.id;
      if (typeof id !== 'string' || !COST_ID.test(id) || seen[id]) { errors.push('cost: invalid or repeated id ' + id); return; }
      seen[id] = true;
      check.text(c.title, id + ' title', 60);
      if (CADENCES.indexOf(c.cadence) < 0) errors.push(id + ': cadence must be once, monthly or annual');
      if (c.cadence !== 'once' && ringIds.indexOf(c.ring) < 0) errors.push(id + ': a recurring cost needs a ring');
      if (c.from !== undefined && ORIGINS.indexOf(c.from) < 0) errors.push(id + ': unknown origin');
      if (c.core !== undefined && typeof c.core !== 'boolean') errors.push(id + ': core must be true or false');
      if (c.refundable !== undefined && (typeof c.refundable !== 'boolean' || c.cadence !== 'once')) errors.push(id + ': refundable is true or false, on a one-time cost');
      if (c.job !== undefined && (c.cadence === 'once' || !t.own(t.obj(cfg.jobs), c.job))) errors.push(id + ': job must be a job in connect.ledger.jobs, on a recurring cost');
      check.cond(c.appliesWhen, id);
      t.arr(c.tasks).forEach(task => { if (!tasks[task]) errors.push(id + ': unknown task ' + task); });
      if (c.estimate !== undefined) {
        // A default amount is only ever a sourced one: an amount, where it was read, and the day it was read.
        const e = t.obj(c.estimate);
        if (t.amount(e.amount) === null || e.amount <= 0) errors.push(id + ': estimate needs an amount');
        check.text(e.source, id + ' estimate source', 80);
        check.url(e.url, id + ' estimate');
        if (!e.url) errors.push(id + ': estimate needs the page it was read from');
        if (!t.isDate(e.checkedOn)) errors.push(id + ': estimate needs the day it was checked');
      }
      if (/—/.test(JSON.stringify(c))) errors.push(id + ': no em dashes in customer copy');
    });
  }

  /* ---------- reading ---------- */

  /* One line from her own entry for a cost (a knowledge kind or one she added). `fallback` is what stands in when
     she has said nothing: a sourced estimate, a number from another part of her plan, or nothing. */
  /* Engine 1.8.55 (audit E-83b): `invoiceOnly` is for an opening order. Her budget and the listed prices of her picks
     are plans, not the supplier's bill, so part payments that add up to one of them do not make the order paid: it stays
     part paid, with what is left unknown, until she has a quote or says a payment was the whole order. */
  function entryLine(base, entry, fallback, t, asOf, invoiceOnly) {
    const e = entry || {}, payments = t.arr(e.payments), paid = t.cents(payments.reduce((sum, p) => sum + p.amount, 0));
    const line = Object.assign({ amount: null, evidence: 'needed', state: 'needed', paid: 0, remaining: null, source: '', sourceUrl: '', checkedOn: '', stale: false, payments: payments.map(p => ({ id: p.id, amount: p.amount, on: p.on || '' })), note: '' }, base);
    if (e.na) return Object.assign(line, { amount: 0, evidence: 'skipped', state: 'credited', remaining: 0, note: 'not-for-her' });
    if (payments.length && e.settled) return Object.assign(line, { amount: paid, evidence: 'paid', state: 'paid', paid: paid, remaining: 0 });
    if (typeof e.amount === 'number') Object.assign(line, { amount: e.amount, evidence: e.kind === 'quote' ? 'quote' : 'allowance', checkedOn: e.on || '' });
    else if (fallback) Object.assign(line, fallback);
    if (payments.length) {
      // Part paid: what she has paid so far, and what is still outstanding when the whole amount is known.
      line.paid = paid;
      if (line.amount === null) Object.assign(line, { state: 'part-paid', remaining: null, note: 'whole-amount-needed' });
      else if (invoiceOnly && paid >= line.amount && line.evidence !== 'quote') Object.assign(line, { state: 'part-paid', remaining: null, note: 'whole-amount-needed' });
      else Object.assign(line, { state: paid >= line.amount ? 'paid' : 'part-paid', remaining: t.cents(Math.max(0, line.amount - paid)) });
      if (line.state === 'paid') line.evidence = 'paid';
    } else if (line.amount !== null) { line.state = 'planned'; line.remaining = line.amount; }
    if (line.evidence === 'listed' && t.isDate(line.checkedOn) && t.isDate(asOf)) line.stale = t.daysBetween(line.checkedOn, asOf) > t.freshDays;
    return line;
  }

  /* One line from something on her opening list. The purchasing ledger decides everything here; this only says it
     in the words the Money screen uses. */
  function needLine(n, base, t) {
    const c = n.cost || {}, line = Object.assign({ amount: null, evidence: 'needed', state: 'needed', paid: 0, remaining: null, source: '', sourceUrl: '', checkedOn: '', stale: false, payments: [], note: '' }, base);
    // The product she chose, else the machine a treatment on her menu uses (Build 103): either way its source shows.
    const product = n.product && n.product.record ? n.product.record : n.menuProduct && n.menuProduct.record ? n.menuProduct.record : null;
    // Provided by the suite she chose (Build 123): nothing to buy, and the line says which suite.
    if (n.state === 'owned' && n.providedBy) return Object.assign(line, { amount: 0, evidence: 'owned', state: 'credited', remaining: 0, from: 'foundation', note: 'provided-by-suite', fromSpace: { id: n.providedBy.id, label: n.providedBy.label, termsOn: '' } });
    if (n.state === 'owned' && c.kind !== 'paid' && c.kind !== 'listed-paid') return Object.assign(line, { amount: 0, evidence: 'owned', state: 'credited', remaining: 0, from: 'foundation' });
    if (c.kind === 'paid') return Object.assign(line, { amount: c.value, evidence: 'paid', state: 'paid', paid: c.value, remaining: 0 });
    // An order placed at the listed price is committed, and is not yet a receipt.
    if (c.kind === 'listed-paid') return Object.assign(line, { amount: c.value, evidence: 'quote', state: 'ordered', remaining: c.value, note: 'ordered-at-listed-price' });
    if (c.kind === 'quote') return Object.assign(line, { amount: c.value, evidence: 'quote', state: 'planned', remaining: c.value, checkedOn: (n.buy && n.buy.quotedOn) || '' });
    if (c.kind === 'listed') return Object.assign(line, { amount: c.value, evidence: 'listed', state: 'planned', remaining: c.value, source: product ? product.vendor : '', sourceUrl: product && typeof product.source === 'string' ? product.source : '', checkedOn: c.checkedOn || (product && product.checkedOn) || '', stale: !!c.stale, note: c.partial ? 'part-of-the-cost' : '' });
    if (c.kind === 'estimate') return Object.assign(line, { amount: c.value, evidence: 'allowance', state: 'planned', remaining: c.value, checkedOn: (n.buy && n.buy.estimatedOn) || '' });
    if (c.kind === 'expired') return Object.assign(line, { note: 'quote-expired' });
    return Object.assign(line, { note: n.plan ? 'not-researched' : n.state === 'open' ? 'not-chosen' : 'needs-a-price' });
  }

  /* 1.8.58: what renews under a line, soonest first, and the Money rule for a line billed by the year (see RENEWALS
     at the top). `line.amount` is still the yearly figure here; the caller turns it into a month. */
  function withRenewals(line, entry, yearly, t, asOf) {
    const list = t.arr(t.obj(entry).renewals).map(r => ({ id: r.id, amount: typeof r.amount === 'number' ? r.amount : null, on: r.on || '' }))
      .sort((a, b) => (a.on || '9999') < (b.on || '9999') ? -1 : (a.on || '9999') > (b.on || '9999') ? 1 : a.id < b.id ? -1 : 1);
    line.renewals = list;
    line.renewalDue = list.find(r => r.on && (!t.isDate(asOf) || r.on >= asOf)) || list.find(r => r.on) || null;
    const priced = list.filter(r => r.amount !== null);
    if (!yearly || !priced.length || line.evidence === 'skipped') return line;
    const sum = t.cents(priced.reduce((n, r) => n + r.amount, 0));
    return Object.assign(line, { amount: sum, evidence: 'quote', state: 'planned', remaining: sum, note: 'renewal-price', byRenewal: true });
  }

  function totals(lines, t) {
    const sum = pick => t.cents(lines.reduce((n, l) => n + pick(l), 0));
    const known = sum(l => l.amount !== null && ['paid', 'quote', 'listed'].indexOf(l.evidence) >= 0 ? l.amount : 0);
    const allowances = sum(l => l.evidence === 'allowance' ? l.amount : 0), paid = sum(l => l.paid || 0);
    const total = t.cents(known + allowances);
    return { total: total, known: known, allowances: allowances, paid: paid, remaining: t.cents(Math.max(0, total - paid)), unknown: lines.filter(l => l.amount === null).length, credited: lines.filter(l => l.state === 'credited').length,
      refundable: sum(l => l.refundable && l.amount !== null && l.state !== 'credited' ? l.amount : 0) };
  }

  function read(c, guide, t) {
    const k = c.k, cfg = config(k, t), slice = t.obj(t.obj(c.ext.ledger).costs), money = guide.money, asOf = c.asOf;
    const opening = t.arr(t.obj(c.listed).now);
    const knowledgeNeed = Object.create(null); t.arr(k.needs).forEach(n => { knowledgeNeed[n.id] = n; });
    // Which tasks belong to a purchase: the steps that walk her through it, and the decision that chose it.
    const tasksOfNeed = Object.create(null);
    t.arr(k.steps).forEach(s => { const need = s.assist && s.assist.need; if (need) (tasksOfNeed[need] = tasksOfNeed[need] || []).push(s.id); });
    const fromOf = n => t.obj(cfg.from)[n.group] || 'services';
    const ringOf = n => t.obj(cfg.ring)[n.group] || cfg.otherRing;
    const needBase = (n, cadence) => {
      const kn = knowledgeNeed[n.id] || {};
      return { id: 'need:' + n.id, need: n.id, cost: '', label: n.title, from: fromOf(n), cadence: cadence, refundable: false, job: '',
        tasks: (n.decision ? [n.decision] : []).concat(tasksOfNeed[n.id] || []),
        services: t.arr(kn.services).filter(s => opening.indexOf(s) >= 0) };
    };

    /* One-time lines. The engine's money already says which needs count (lines), which were paid and then set
       aside (history) and which have no number (unchosen, unchecked, unplanned); owned needs are credited.
       A purchase paid by the month (software) is a monthly line: with no number yet it is a monthly cost that needs
       an amount, and with a subscription and nothing to pay up front it has no one-time line at all. */
    const setupLines = [], monthlyLines = [], seen = Object.create(null);
    /* Her own monthly number for something on her list takes the place of the listed price, like any quote of hers. */
    const withHers = line => {
      const e = slice[line.id]; if (!e) return line;
      if (typeof e.amount === 'number') Object.assign(line, { amount: e.amount, billed: e.amount, evidence: e.kind === 'quote' ? 'quote' : 'allowance', state: 'planned', source: '', sourceUrl: '', checkedOn: e.on || '', stale: false, note: 'your-number' });
      if (e.activeOn && line.amount !== null) Object.assign(line, { active: true, activeOn: e.activeOn, state: 'active' });
      return line;
    };
    const recurring = n => t.arr(cfg.recurringGroups).indexOf(n.group) >= 0;
    const addNeed = n => {
      if (seen[n.id]) return; seen[n.id] = true;
      const cost = n.cost || {}, unpriced = ['paid', 'listed-paid', 'quote', 'listed', 'estimate'].indexOf(cost.kind) < 0;
      if (recurring(n) && n.state !== 'owned' && unpriced) {
        monthlyLines.push(withHers(Object.assign(needLine(n, needBase(n, 'monthly'), t), { id: 'need:' + n.id + ':monthly', ring: ringOf(n), per: 'month', billed: null, active: false, activeOn: '' })));
        return;
      }
      if (cost.monthly > 0 && !(cost.value > 0) && (cost.kind === 'listed' || cost.kind === 'listed-paid')) return;
      setupLines.push(needLine(n, needBase(n, 'once'), t));
    };
    t.arr(money.lines).forEach(addNeed);
    t.arr(money.history).forEach(addNeed);
    t.arr(money.unchosen).concat(t.arr(money.unchecked), t.arr(money.unplanned)).forEach(addNeed);
    t.arr(guide.shop.needs).forEach(n => { if (n.state === 'owned') addNeed(n); });

    /* Recurring lines from her list: a subscription or a lease payment, as the engine already counts them. */
    t.arr(money.subscriptions).forEach(s => {
      const n = s.need, base = needBase(n, 'monthly'), kind = n.cost ? n.cost.kind : '';
      monthlyLines.push(withHers(Object.assign({ amount: s.monthly, evidence: kind === 'quote' || kind === 'paid' ? 'quote' : kind === 'estimate' ? 'allowance' : 'listed', state: 'planned', paid: 0, remaining: null,
        source: n.product && n.product.record ? n.product.record.vendor : '', sourceUrl: n.product && n.product.record && typeof n.product.record.source === 'string' ? n.product.record.source : '',
        checkedOn: (n.cost && n.cost.checkedOn) || '', stale: !!(n.cost && n.cost.stale), payments: [], note: n.cost && n.cost.lease ? 'lease-payment' : '', ring: ringOf(n), per: 'month', billed: s.monthly, active: false, activeOn: '' }, base, { id: 'need:' + n.id + ':monthly' })));
    });

    /* The kinds of cost every practice meets. Hers when she has said, a sourced estimate when the library has one,
       otherwise "needed" for the few that are core and nothing at all for the rest (she can add those). */
    const spaceItems = t.arr(t.obj(guide.spaces).items), picked = spaceItems.find(sp => sp.picked) || null, sim = t.obj(c.input.sim);
    /* Only the suite she chose for opening reaches Money. A suite she is comparing changes nothing here; the preview
       (G.spacePickPreview) shows what choosing it would change. Every number a suite supplies says which suite it
       came from (`fromSpace`), so a Money row can be traced back to her terms and the day she saved them. */
    const spaceTag = sp => ({ id: sp.id, label: sp.name || 'Space ' + (spaceItems.indexOf(sp) + 1), termsOn: sp.termsOn || '' });
    const fromSpace = (sp, id) => {
      if (!sp) return null;
      const tag = spaceTag(sp);
      if (id === 'cost:rent' && typeof sp.rent === 'number') return { amount: sp.rent, evidence: 'quote', note: 'from-chosen-space', perMonth: true, fromSpace: tag };
      // Her one-time deposit (PR 76), kept apart from monthly rent and laundry.
      if (id === 'cost:location-deposit' && typeof sp.deposit === 'number') return { amount: sp.deposit, evidence: 'quote', note: 'from-chosen-space', fromSpace: tag };
      // A sink she pays to install (Build 123): a one-time cost with no number until she has the quote. Never zero.
      if (id === 'cost:buildout') return sp.sinkCost === 'founder' ? { amount: null, evidence: 'needed', note: 'sink-install-needed', fromSpace: tag } : null;
      // Utilities (Sprint 2): included is $0 quoted; extra is her monthly rate, or unknown (never zero) until she has it.
      // "Need to confirm" changes nothing in Money.
      if (id === 'cost:utilities') {
        if (sp.utilities === 'included') return { amount: 0, evidence: 'quote', note: 'included-in-rent', perMonth: true, fromSpace: tag };
        if (sp.utilities === 'extra') return sp.utilitiesRate != null ? { amount: sp.utilitiesRate, evidence: 'quote', note: 'from-chosen-space', perMonth: true, fromSpace: tag }
          : { amount: null, evidence: 'needed', note: 'utilities-rate-needed', fromSpace: tag };
        return null;
      }
      if (id !== 'cost:laundry') return null;
      if (sp.laundry === 'included') return { amount: 0, evidence: 'quote', note: 'included-in-rent', perMonth: true, fromSpace: tag };
      if (sp.laundry === 'monthly') return sp.laundryRate != null ? { amount: sp.laundryRate, evidence: 'quote', note: 'from-chosen-space', perMonth: true, fromSpace: tag }
        : { amount: null, evidence: 'needed', note: 'laundry-rate-needed', fromSpace: tag };
      // Per load: the rate is the landlord's, the number of loads is hers. Without both it is unknown, never zero.
      if (sp.laundry === 'load') return sp.laundryRate != null && sp.loadsPerMonth != null
        ? { amount: t.cents(sp.laundryRate * sp.loadsPerMonth), evidence: 'allowance', note: 'estimated-from-loads', perMonth: true, fromSpace: Object.assign(tag, { rate: sp.laundryRate, loads: sp.loadsPerMonth }) }
        : { amount: null, evidence: 'needed', note: sp.laundryRate != null ? 'loads-needed' : 'laundry-rate-needed', fromSpace: Object.assign(tag, { rate: sp.laundryRate }) };
      // No laundry at the suite: towels go out to a linen service or home with her. Its cost is hers to add.
      if (sp.laundry === 'offsite') return { amount: null, evidence: 'needed', note: 'offsite-laundry', fromSpace: tag };
      return null;
    };
    const bridged = id => {
      // Numbers she already gave elsewhere in the app stand until she writes one here, so she is never asked twice.
      // Each of these is an amount a month, whatever the bill's own rhythm is: `perMonth` says so.
      const fromSuite = fromSpace(picked, id);
      if (fromSuite) return fromSuite;
      const key = id === 'cost:rent' ? 'rent' : id === 'cost:insurance' ? 'insurance' : id === 'cost:other-monthly' ? 'other' : '';
      const value = key ? t.amount(sim[key]) : null;
      return value !== null && value > 0 ? { amount: value, evidence: 'allowance', note: 'from-earlier-entry', perMonth: true } : null;
    };
    /* The tools she chose, by the job each does (the engine's own list). */
    const jobs = Object.create(null);
    t.arr(guide.stack).forEach(job => { jobs[job.id] = { id: job.id, label: job.label, by: t.arr(job.by).map(b => b.name), has: t.arr(c.answers.digital).indexOf(t.obj(cfg.jobs)[job.id]) >= 0 }; });
    const coveredBy = def => def.job && jobs[def.job] ? jobs[def.job].by.slice() : [];
    const more = { once: [], monthly: [] };
    t.arr(k.costs).forEach(def => {
      if (!t.evaluate(def.appliesWhen, c.facts)) return;
      const entry = slice[def.id] || null, once = def.cadence === 'once';
      let fallback = bridged(def.id);
      if (!fallback && def.estimate) fallback = { amount: def.estimate.amount, evidence: 'listed', source: def.estimate.source, sourceUrl: def.estimate.url, checkedOn: def.estimate.checkedOn };
      if (!entry && !fallback && def.core !== true) { more[once ? 'once' : 'monthly'].push({ id: def.id, label: def.title, cadence: def.cadence, ring: def.ring || '', tasks: t.arr(def.tasks).slice(), coveredBy: coveredBy(def) }); return; }
      const base = { id: def.id, need: '', cost: def.id, label: def.title, from: def.from || 'milestone', cadence: once ? 'once' : 'monthly', tasks: t.arr(def.tasks).slice(), services: [], refundable: def.refundable === true, job: def.job || '' };
      const line = entryLine(base, entry, fallback, t, asOf);
      if (!once) withRenewals(line, entry, def.cadence === 'annual', t, asOf);
      const perMonth = line.perMonth === true && !line.byRenewal;
      delete line.perMonth;
      /* Her own quote, payment or "not for me" wins over the suite's number, and is kept. When the two differ, the row
         says so (`conflict`) instead of choosing quietly. */
      const suite = fallback && fallback.fromSpace ? fallback : null;
      if (suite && entry && line.fromSpace === undefined) {
        const yours = line.evidence;
        if (line.amount !== suite.amount || yours === 'paid' || yours === 'skipped') line.conflict = { space: suite.fromSpace, spaceAmount: suite.amount, spaceNote: suite.note, yours: line.amount, yourEvidence: yours, paid: line.paid };
      }
      if (once) { setupLines.push(line); return; }
      // An annual bill is shown per month, and keeps what it is billed at. A number she gave per month is already one.
      line.ring = def.ring; line.per = def.cadence === 'annual' ? 'year' : 'month'; line.billed = line.amount;
      if (def.cadence === 'annual' && line.amount !== null) { if (perMonth) line.billed = t.cents(line.amount * 12); else line.amount = t.cents(line.amount / 12); }
      line.active = !!(entry && entry.activeOn); line.activeOn = entry && entry.activeOn || '';
      if (line.state !== 'credited' && line.state !== 'needed') line.state = line.active ? 'active' : 'planned';
      line.paid = 0; line.remaining = null;
      monthlyLines.push(line);
    });

    /* What she added herself. */
    Object.keys(slice).filter(id => MINE_ID.test(id)).sort((a, b) => Number(a.slice(5)) - Number(b.slice(5))).forEach(id => {
      const e = slice[id], once = e.cadence === 'once';
      const line = entryLine({ id: id, need: '', cost: '', label: e.label || 'Your own cost', from: 'you', cadence: once ? 'once' : 'monthly', tasks: [], services: [], refundable: false, job: '' }, e, null, t, asOf);
      if (once) { setupLines.push(line); return; }
      withRenewals(line, e, e.cadence === 'annual', t, asOf);
      line.ring = t.arr(cfg.rings).some(r => r.id === e.ring) ? e.ring : cfg.otherRing; line.per = e.cadence === 'annual' ? 'year' : 'month'; line.billed = line.amount;
      if (e.cadence === 'annual' && line.amount !== null) line.amount = t.cents(line.amount / 12);
      line.active = !!e.activeOn; line.activeOn = e.activeOn || '';
      if (line.state !== 'credited' && line.state !== 'needed') line.state = line.active ? 'active' : 'planned';
      line.paid = 0; line.remaining = null;
      monthlyLines.push(line);
    });

    const originLabel = id => { const o = t.arr(cfg.origins).find(x => x.id === id); return o ? o.label : id; };
    if(guide.openingInventory){
      const records=Object.values(guide.openingInventory.records);
      const previous=new Map(setupLines.filter(l=>l.need).map(l=>[l.need,l]));
      const represented=new Set(records.map(r=>r.need).filter(Boolean));
      // Replace the old uncommitted room allowances and skincare placeholder with the selected inventory. A machine she
      // picked, or one her menu uses, is never a placeholder: it keeps its row until the inventory holds it (Build 158).
      for(let i=setupLines.length-1;i>=0;i--){
        const l=setupLines[i], n=knowledgeNeed[l.need];
        const placeholder=n && ['room','skincare'].includes(n.group) && !['paid','quote','ordered'].includes(l.evidence);
        if(represented.has(l.need) || placeholder)setupLines.splice(i,1);
      }
      const used=new Set();
      // Build 126: an order placed for her whole skincare line already pays for its products. A product keeps a row of
      // its own only when she gave it a price herself, so the same bottles are never counted twice.
      const lineOrder=records.some(r=>r.id==='delivery:skincare');
      /* Build 250: so does the opening order of its own brand. A product in an order has no row of its own; one she
         owns, quoted or paid for apart from the order keeps its row. Each order is one line, below. */
      const orders=t.arr(guide.openingOrders), inOrder=new Set(orders.flatMap(o=>o.products.filter(p=>!p.separate && !p.owned).map(p=>p.id)));
      for(const item of records){
        if(lineOrder && item.group==='products' && item.id.startsWith('vision:') && item.confirmedPrice===null && !item.paid)continue;
        if(ORDER_LINE_ID.test('inv:'+item.id) || (inOrder.has(item.id) && item.confirmedPrice===null && !item.paid && !item.owned))continue;
        const existing=!used.has(item.need) && previous.get(item.need);
        if(existing)used.add(item.need);
        const line=existing?{...existing}:{id:'inv:'+item.id,need:'',cost:'',cadence:'once',from:item.group==='products'?'services':'milestone',
          source:'',sourceUrl:'',checkedOn:'',paid:0,payments:[],remaining:null,refundable:false,services:[],tasks:[],job:'',note:'',state:'needed',amount:null,evidence:'needed'};
        Object.assign(line,{sourceKind:'inventory_item',sourceEntityId:item.id,label:item.name});
        // Build 126: what the suite she chose provides is nothing to buy, whatever estimate or bed type she had picked
        // before she chose it. A need says so on its own line already; gear with no need says so on its record.
        if(item.providedBy && line.evidence!=='paid')Object.assign(line,{amount:0,evidence:'owned',state:'credited',remaining:0,from:'foundation',note:'provided-by-suite',fromSpace:{id:item.providedBy.id,label:item.providedBy.label,termsOn:''}});
        const provided=line.note==='provided-by-suite';
        if(line.evidence!=='paid' && !provided){
          if(item.owned && !line.partialPayment)Object.assign(line,{amount:0,evidence:'owned',state:'credited',remaining:0});
          else if(item.confirmedPrice!==null)Object.assign(line,{amount:item.confirmedPrice,evidence:item.paid?'paid':'quote',paid:item.paid?item.confirmedPrice:0,state:item.paid?'paid':'quoted'});
          else if(item.estPrice!==null && line.evidence!=='quote')Object.assign(line,{amount:item.estPrice,evidence:'listed',state:'planned',source:item.source||'Planning estimate',sourceUrl:item.sourceUrl||'',checkedOn:item.checkedOn||''});
          else if(line.evidence==='owned' && item.variant)Object.assign(line,{amount:item.estPrice,evidence:'listed',state:'planned'});
        }
        // Build 153: content creation gear belongs with telling people you are open (Booking & Opening).
        if(!line.tasks.length)line.tasks=[item.group==='products'?'step:sup-order':item.group==='content'?'step:open-announce':'step:room-own'];
        setupLines.push(line);
      }
      /* Build 250: one line per opening order. The supplier's quote counts when there is one, else her budget, else the
         listed prices of the products in it when every one has a price that can be checked; otherwise it needs an amount
         (unknown is never zero). What she paid toward it is kept with the line, and an order she said was paid in full
         (before payments were kept) reads paid. An order the whole-line order already counts has no line of its own. */
      for(const o of orders){
        if(o.coveredBy)continue;
        const id=o.line, entry=t.obj(slice[id]);
        const base={id,need:'',cost:'',label:o.label,from:'services',cadence:'once',refundable:false,job:'',tasks:['step:sup-order'],services:[o.service].filter(Boolean),
          sourceKind:'inventory_item',sourceEntityId:o.id,openingOrder:o.id};
        const figure=o.paidInFull!==null?null:o.quote!==null?{amount:o.quote,kind:'quote'}:o.budget!==null?{amount:o.budget,kind:'allowance'}:null;
        const listed=o.listed?{amount:o.listed.amount,evidence:'listed',source:o.listed.source,sourceUrl:o.listed.sourceUrl,checkedOn:o.listed.checkedOn}:null;
        const line=o.paidInFull!==null && !t.arr(entry.payments).length?Object.assign(entryLine(base,{},null,t,asOf),{amount:o.paidInFull,evidence:'paid',state:'paid',paid:o.paidInFull,remaining:0})
          :entryLine(base,Object.assign({},figure||{},{payments:entry.payments,settled:entry.settled}),listed,t,asOf,true);
        if(!figure && !listed && line.amount===null && !line.paid)line.note='needs-a-price';
        setupLines.push(line);
      }
    }
    const setup = totals(setupLines, t);
    setup.groups = ORIGINS.map(from => { const lines = setupLines.filter(l => l.from === from); return Object.assign({ from: from, label: originLabel(from), lines: lines }, totals(lines, t)); }).filter(g => g.lines.length);
    setup.more = more.once;

    const monthly = totals(monthlyLines, t);
    delete monthly.paid; delete monthly.remaining; delete monthly.credited; delete monthly.refundable;
    monthly.groups = t.arr(cfg.rings).map(r => { const lines = monthlyLines.filter(l => l.ring === r.id), sums = totals(lines, t); return { ring: r.id, label: r.label, lines: lines, total: sums.total, known: sums.known, allowances: sums.allowances, unknown: sums.unknown }; })
      // The "other" ring is drawn only when something is in it. The named rings are always there, so the picture is stable.
      .filter(g => g.ring !== cfg.otherRing || g.lines.length);
    monthly.more = more.monthly;
    /* Where two things do the same job. She decides: nothing is removed, and a bill she pays is never stopped for her. */
    const says = t.obj(cfg.overlap);
    monthly.overlaps = [];
    Object.keys(jobs).forEach(id => {
      const job = jobs[id];
      if (job.by.length > 1) monthly.overlaps.push({ kind: 'two-tools', job: id, label: job.label, by: job.by.slice(), line: '', message: says.twoTools || '' });
      else if (job.by.length === 1 && job.has) monthly.overlaps.push({ kind: 'already-have', job: id, label: job.label, by: job.by.slice(), line: '', message: says.alreadyHave || '' });
    });
    monthlyLines.forEach(l => { const job = l.job && jobs[l.job]; if (job && job.by.length && l.amount !== null && l.state !== 'credited') monthly.overlaps.push({ kind: 'covered-cost', job: job.id, label: l.label, by: job.by.slice(), line: l.id, message: says.coveredCost || '' }); });
    /* Fixed costs are these lines. What changes with her volume (supplies used per visit) is never in this total: the
       visit part gives it for a chosen number of visits, so one bottle is never counted twice. */
    monthly.fixed = monthly.total;

    const expenses = Object.create(null);
    setupLines.concat(monthlyLines).forEach(l => { expenses[l.id] = l; });
    // The founder's evidence-only view. Personal allowances remain in the planning ledger.
    const receiptRows = [];
    // Retain previously paid subscriptions after a service or product is removed.
    for (const id of Object.keys(slice)) {
      if (!NEED_MONTHLY_ID.test(id) || !slice[id].payments?.length || monthlyLines.some(l=>l.id===id)) continue;
      const needId=id.slice(5,-8), def=knowledgeNeed[needId];
      if (!def) continue;
      const ring=ringOf(def);
      const archive={id,need:needId,label:def.title||needId,cadence:'monthly',per:'month',ring,payments:slice[id].payments,amount:null,evidence:'needed',archived:true,tasks:[]};
      expenses[id]=archive;
      // A discontinued subscription contributes receipts but no current recurring bill.
      slice[id].payments.forEach(p=>receiptRows.push({id:p.id,expense:id,label:archive.label,amount:p.amount,on:p.on||'',ref:''}));
    }
    function verifiedLine(original) {
      const line = Object.assign({}, original);
      const entry = t.obj(slice[line.id]);
      const payments = t.arr(entry.payments);
      const need = line.need && guide.shop.needs.find(n => n.id === line.need);
      const rec = need && need.product && need.product.record;
      const buy = need && need.buy || {};
      const rows = payments.map(p => ({id:p.id, amount:p.amount, on:p.on || '', ref:''}));
      if (!rows.length && original.evidence === 'paid' && line.cadence === 'once' && line.paid > 0)
        rows.push({id:line.id, amount:line.paid, on:buy.orderedOn || buy.receivedOn || '', ref:buy.ref || ''});
      rows.forEach(r => receiptRows.push(Object.assign({expense:line.id,label:line.label},r)));
      // 1.8.58: a line planned from its renewal amounts keeps that figure; what she paid is in the receipts above.
      if (rows.length && !original.byRenewal) {
        const recent = rows.slice().sort((a,b)=>a.on.localeCompare(b.on)).pop();
        const billed = line.cadence === 'once' ? t.cents(rows.reduce((sum,r)=>sum+r.amount,0)) : recent.amount;
        line.amount = line.per === 'year' ? t.cents(billed/12) : billed;
        line.billed = billed; line.evidence = 'paid';
        line.partialPayment = line.cadence === 'once' && original.state === 'part-paid';
      } else if (line.evidence === 'allowance') {
        const catalog = k.costs.find(d=>d.id===line.id)?.estimate;
        const price = catalog || (rec && rec.onPage && {amount:line.cadence==='once'?rec.upfront:rec.monthly,source:rec.vendor,url:rec.source,checkedOn:rec.checkedOn});
        if (price && typeof price.amount==='number' && price.source && price.url && price.checkedOn) {
          line.billed=price.amount; line.amount=line.per==='year'?t.cents(price.amount/12):price.amount;
          Object.assign(line,{evidence:'listed',source:price.source,sourceUrl:price.url,checkedOn:price.checkedOn});
        }
      }
      if (line.evidence==='owned'||line.evidence==='skipped') line.amount=null;
      // The landlord's per-load rate times the loads she expects: a quoted rate and her own number, so it counts, as hers.
      else if (line.note==='estimated-from-loads' && line.fromSpace) {}
      else if (line.evidence==='allowance'||(line.evidence==='listed'&&(!line.source||!line.sourceUrl||!line.checkedOn||line.stale))) {
        line.amount=null;line.evidence='needed';
      }
      return line;
    }
    function evidenceGroup(group) {
      const lines=group.lines.map(verifiedLine);
      return Object.assign({},group,{lines,total:t.cents(lines.reduce((n,l)=>n+(l.amount||0),0)),unknown:lines.filter(l=>l.evidence==='needed'||(l.partialPayment && l.remaining===null)).length});
    }
    function evidenceSection(section) {
      const groups=section.groups.map(evidenceGroup);
      return {groups,total:t.cents(groups.reduce((n,g)=>n+g.total,0)),unknown:groups.reduce((n,g)=>n+g.unknown,0)};
    }
    money.verified={setup:evidenceSection(setup),monthly:evidenceSection(monthly),receipts:receiptRows};

    const vSetup=money.verified.setup;
    vSetup.paid=t.cents(receiptRows.filter(r=>expenses[r.expense]?.cadence==='once').reduce((sum,r)=>sum+r.amount,0));
    vSetup.remaining=t.cents(Math.max(0,vSetup.total-vSetup.paid));
    money.setup = setup; money.monthly = monthly; money.expenses = expenses;
  }

  /* ---------- writing ---------- */

  const isNeedMonthly = (ctx, id) => typeof id === 'string' && NEED_MONTHLY_ID.test(id) && ctx.tools.arr(ctx.knowledge.needs).some(n => 'need:' + n.id + ':monthly' === id);
  const isCost = (ctx, id) => typeof id === 'string' && ((COST_ID.test(id) && ctx.tools.arr(ctx.knowledge.costs).some(c => c.id === id)) || isNeedMonthly(ctx, id));
  // Build 250: an opening order's line takes payments (G.payCost, G.unpayCost) and nothing else: its budget and quote are on the order.
  const isOrderLine = (ctx, id) => typeof id === 'string' && ORDER_LINE_ID.test(id) && !!ctx.tools.obj(ctx.tools.obj(ctx.plan.ext).inventory).records && !!ctx.plan.ext.inventory.records[id.slice(4)];
  const entryOf = (ctx, id, order) => { const costs = ctx.slice.costs || (ctx.slice.costs = {}); if (ORDER_LINE_ID.test(String(id)) && !(order && isOrderLine(ctx, id))) return null; return costs[id] || (isCost(ctx, id) || (order && isOrderLine(ctx, id)) ? (costs[id] = {}) : null); };

  const commands = {
    /* Her number for a cost: G.setCost(plan, K, id, { amount, kind: 'quote' | 'allowance' }, asOf).
       An empty amount takes her number away, and the line goes back to a sourced estimate or to "needed". */
    setCost(ctx, id, patch, asOf) {
      const t = ctx.tools, e = entryOf(ctx, id); if (!e) return;
      const value = t.amount(t.obj(patch).amount);
      delete e.na;
      if (value === null) { delete e.amount; delete e.kind; delete e.on; return; }
      e.amount = value; e.kind = patch.kind === 'quote' ? 'quote' : 'allowance';
      if (t.isDate(asOf)) e.on = asOf;
    },
    /* A cost that does not apply to her: G.skipCost(plan, K, id, true). It leaves her totals and is shown as skipped.
       A cost she has paid toward is never skipped. */
    skipCost(ctx, id, skip) {
      // Something on her list leaves it through the list itself, not here.
      if (NEED_MONTHLY_ID.test(String(id))) return;
      const e = entryOf(ctx, id); if (!e || ctx.tools.arr(e.payments).length) return;
      if (skip === false) delete e.na; else { e.na = true; delete e.amount; delete e.kind; delete e.on; }
    },
    /* A payment: G.payCost(plan, K, id, { id, amount, on, settles }).
       `id` names this payment, so sending it twice (a retry, a second tap) is one payment, and sending it again with
       another amount corrects it. `settles: true` says this payment is the whole bill: the receipt replaces the
       planned amount. Without it the cost is part paid, and what is outstanding is kept. */
    payCost(ctx, id, payment) {
      if (isNeedMonthly(ctx,id) && (!payment || payment.settles !== true)) return;
      const t = ctx.tools, e = entryOf(ctx, id, true), p = t.obj(payment), value = t.amount(p.amount); if (!e || value === null || value <= 0) return;
      const list = t.arr(e.payments), key = typeof p.id === 'string' && PAYMENT_ID.test(p.id) ? p.id : 'p' + (list.length + 1);
      const kept = { id: key, amount: value }; if (t.isDate(p.on)) kept.on = p.on;
      const at = list.findIndex(x => x.id === key);
      if (at >= 0) list[at] = kept; else if (list.length < MAX_PAYMENTS) list.push(kept); else return;
      e.payments = list; delete e.na;
      if (p.settles === true) e.settled = true; else if (p.settles === false) delete e.settled;
    },
    /* Take one payment back: G.unpayCost(plan, K, id, paymentId). Her planned amount stays as it was. */
    unpayCost(ctx, id, paymentId) {
      const e = ctx.tools.obj(ctx.slice.costs)[id]; if (!e) return;
      e.payments = ctx.tools.arr(e.payments).filter(p => p.id !== paymentId);
      if (!e.payments.length) { delete e.payments; delete e.settled; }
    },
    /* A recurring bill that has started: G.startCost(plan, K, id, asOf). An empty date says it has not started. */
    startCost(ctx, id, on) {
      const e = entryOf(ctx, id); if (!e) return;
      if (ctx.tools.isDate(on)) e.activeOn = on; else delete e.activeOn;
    },
    /* What renews under a recurring cost: G.setRenewal(plan, K, id, { amount, on }, renewalId). `renewalId` names the
       bill ('main' when left out), so saving it again changes that one and never adds a second. A field left out is
       kept; '' or null forgets it; a renewal left with neither is removed. A cost paid once has no renewal. */
    setRenewal(ctx, id, patch, renewalId) {
      const t = ctx.tools, p = t.obj(patch), key = renewalId === undefined || renewalId === '' ? 'main' : renewalId;
      if (typeof key !== 'string' || !PAYMENT_ID.test(key) || NEED_MONTHLY_ID.test(String(id)) || ORDER_LINE_ID.test(String(id))) return;
      const def = t.arr(ctx.knowledge.costs).find(c => c.id === id), mine = MINE_ID.test(String(id)) ? t.obj(ctx.slice.costs)[id] : null;
      if (!(def ? def.cadence !== 'once' : mine && mine.cadence !== 'once')) return;
      if (t.own(p, 'amount') && p.amount !== '' && p.amount !== null && !(t.amount(p.amount) > 0)) return;
      if (t.own(p, 'on') && p.on !== '' && p.on !== null && !t.isDate(p.on)) return;
      const e = entryOf(ctx, id); if (!e || e.na) return;
      const list = t.arr(e.renewals).slice(), at = list.findIndex(r => r.id === key), next = Object.assign({ id: key }, at >= 0 ? list[at] : {});
      if (t.own(p, 'amount')) { if (p.amount === '' || p.amount === null) delete next.amount; else next.amount = t.amount(p.amount); }
      if (t.own(p, 'on')) { if (p.on === '' || p.on === null) delete next.on; else next.on = p.on; }
      const keep = Object.keys(next).length > 1;
      if (at >= 0) { if (keep) list[at] = next; else list.splice(at, 1); } else if (keep && list.length < MAX_RENEWALS) list.push(next); else return;
      if (list.length) e.renewals = list; else { delete e.renewals; if (!Object.keys(e).length && !MINE_ID.test(String(id))) delete ctx.slice.costs[id]; }
    },
    /* A cost of her own: G.addCost(plan, K, { label, cadence, ring, amount, kind }, asOf). It takes the next free number. */
    addCost(ctx, input, asOf) {
      const t = ctx.tools, costs = ctx.slice.costs || (ctx.slice.costs = {}), i = t.obj(input);
      const numbers = Object.keys(costs).filter(id => MINE_ID.test(id)).map(id => Number(id.slice(5)));
      if (numbers.length >= MAX_MINE) return;
      const e = { cadence: CADENCES.indexOf(i.cadence) >= 0 ? i.cadence : 'once' }, label = t.words(i.label, 60), value = t.amount(i.amount);
      if (label) e.label = label;
      if (e.cadence !== 'once' && t.safeKey(i.ring)) e.ring = i.ring;
      if (value !== null) { e.amount = value; e.kind = i.kind === 'quote' ? 'quote' : 'allowance'; if (t.isDate(asOf)) e.on = asOf; }
      costs['mine:' + (numbers.reduce((m, n) => Math.max(m, n), 0) + 1)] = e;
    },
    /* Remove a cost she added: G.removeCost(plan, K, 'mine:1'). One she has paid toward stays: money spent stays spent. */
    removeCost(ctx, id) {
      const costs = ctx.tools.obj(ctx.slice.costs), e = costs[id];
      if (!e || !MINE_ID.test(id) || ctx.tools.arr(e.payments).length) return;
      delete costs[id];
    }
  };

  /* The one write behind "Confirm actual setup cost" (picture 15):
       G.confirmStepCost(plan, K, expenseId, { stepId, action, amount, asOf })
     action  'keep'    she keeps the estimate: nothing is written, nothing is marked paid
             'quote'   she was given a number
             'paid'    she paid the whole of it: for a purchase this is the purchase's own receipt
             'part'    she paid part of it (a deposit on a deposit)
             'active'  a recurring bill has started
     The payment is named after the step, so tapping twice, retrying, or un-ticking and ticking the step again is one
     payment. An expense on her opening list is written through G.setBuy, the purchasing ledger's own door: a purchase
     has one paid amount, so 'part' is for cost kinds only. Without a valid amount nothing is written.
     A monthly line from her list ('need:<id>:monthly') is a bill, not a purchase: 'quote' is her monthly number,
     'paid' is her monthly number and the bill has started, 'active' is that it has started. */
  function confirmStepCost(raw, knowledge, expenseId, patch) {
    const p = patch && typeof patch === 'object' ? patch : {}, action = p.action, asOf = p.asOf, id = String(expenseId || '');
    if (action === 'keep' || !G.isDate(asOf)) return G.normalize(raw);
    if (G.tools.amount(p.amount) === null && action !== 'active') return G.normalize(raw);
    if (NEED_MONTHLY_ID.test(id)) {
      if (action === 'active') return G.startCost(raw, knowledge, id, asOf);
      if (action !== 'quote' && action !== 'paid') return G.normalize(raw);
      const priced = G.setCost(raw, knowledge, id, { amount: p.amount, kind: 'quote' }, asOf);
      return action === 'paid' ? G.startCost(priced, knowledge, id, asOf) : priced;
    }
    if (id.indexOf('need:') === 0) {
      const needId = id.slice(5);
      if (action === 'quote') return G.setBuy(raw, knowledge, needId, { quote: p.amount }, asOf);
      if (action !== 'paid') return G.normalize(raw);
      /* The purchasing ledger counts a payment once an order exists, so paying for something is also placing its
         order. An order already placed, or received, keeps its status and its date. */
      const now = G.normalize(raw).buy[needId] || {}, placed = now.status === 'ordered' || now.status === 'received';
      return G.setBuy(raw, knowledge, needId, placed ? { paid: p.amount } : { paid: p.amount, status: 'ordered' }, asOf);
    }
    if (action === 'quote') return G.setCost(raw, knowledge, id, { amount: p.amount, kind: 'quote' }, asOf);
    if (action === 'active') return G.startCost(raw, knowledge, id, asOf);
    if (action === 'paid' || action === 'part') return G.payCost(raw, knowledge, id, { id: typeof p.stepId === 'string' && PAYMENT_ID.test(p.stepId) ? p.stepId : 'receipt', amount: p.amount, on: asOf, settles: action === 'paid' });
    return G.normalize(raw);
  }

  /* What choosing a suite for opening would change in Money, before she chooses it:
     G.spacePickPreview(input, spaceId) -> { space, rows[{ id, label, cadence, before, after, conflict }], monthlyBefore,
     monthlyAfter, changes, list }. `list` (Build 123) is what changes on her opening list:
     { provided[{ id, title }] the suite provides these, so they leave what she buys; back[{ id, title }] the suite she
     is leaving provided these, so they return to her list; kept[{ id, title }] what she owns or ordered, untouched }. `before` and `after` are { amount, evidence, note }; an unknown amount stays null. It
     builds the plan twice (as it is, and with that suite chosen) and saves nothing. */
  const PREVIEW_COSTS = ['cost:location-deposit', 'cost:buildout', 'cost:rent', 'cost:utilities', 'cost:laundry'];
  function spacePickPreview(input, spaceId) {
    const inp = input || {}, progress = inp.progress || G.begin({}, inp.asOf);
    const now = G.build(inp), sp = ((now.spaces && now.spaces.items) || []).find(x => x.id === spaceId);
    if (!sp) return null;
    const next = G.build(Object.assign({}, inp, { progress: G.setSpace(progress, spaceId, { picked: true }) }));
    const pick = (g, id) => { const l = g.money.expenses[id]; return l ? { amount: l.amount, evidence: l.evidence, note: l.note || '' } : { amount: null, evidence: 'none', note: '' }; };
    const rows = PREVIEW_COSTS.map(id => {
      const after = next.money.expenses[id] || null;
      return { id: id, label: after ? after.label : id, cadence: after ? after.cadence : (now.money.expenses[id] || {}).cadence || '', before: pick(now, id), after: pick(next, id), conflict: after && after.conflict ? after.conflict : null };
    }).filter(r => r.before.amount !== r.after.amount || r.before.evidence !== r.after.evidence || r.before.note !== r.after.note || r.conflict);
    // Her opening list: what the suite takes off it, what comes back, and what a suite never touches.
    const room = g => ((g.shop && g.shop.needs) || []).filter(n => n.group === 'room'), was = Object.create(null);
    room(now).forEach(n => { was[n.id] = n; });
    const named = n => ({ id: n.id, title: n.title });
    const list = { provided: room(next).filter(n => n.providedBy && !(was[n.id] && was[n.id].providedBy)).map(named),
      back: room(next).filter(n => !n.providedBy && was[n.id] && was[n.id].providedBy).map(named),
      kept: room(next).filter(n => !n.providedBy && (n.state === 'owned' || n.committed)).map(named) };
    // Build 126: gear with no need of its own (towel warmer, steamer, speaker, trash can) follows the suite too.
    const extra = g => ((G.selectInventorySummary && G.selectInventorySummary(g)) || { items: [] }).items.filter(i => !i.need && i.providedBy).map(i => ({ id: i.id.slice(7), title: i.name }));
    const extraNow = extra(now), extraNext = extra(next);
    list.provided = list.provided.concat(extraNext.filter(x => !extraNow.some(y => y.id === x.id)));
    list.back = list.back.concat(extraNow.filter(x => !extraNext.some(y => y.id === x.id)));
    return { space: { id: sp.id, label: sp.name || 'Space ' + (now.spaces.items.indexOf(sp) + 1), picked: sp.picked }, rows: rows,
      monthlyBefore: now.money.monthly.total, monthlyAfter: next.money.monthly.total, changes: rows.length > 0 || list.provided.length > 0 || list.back.length > 0, list: list };
  }

  G.extend({
    id: 'ledger',
    gives: ['money.setup', 'money.monthly', 'money.expenses','money.verified'],
    clean: clean, share: share, validate: validate, read: read,
    commands: commands,
    functions: { confirmStepCost: confirmStepCost, spacePickPreview: spacePickPreview }
  });
});
