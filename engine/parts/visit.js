/* Part: visit. What her finished menu means for her money: which treatments count in her opening numbers, what
   each visit leaves after its supplies, and how many visits cover her monthly costs.
   Contract: docs/contracts/connected-engine.md, section 13. It reads My Menu and never changes it.

   WHAT IT GIVES
     guide.money.visit    the projection: state, treatments, excluded, fixedMonthly, range, mix, sharpen
     guide.money.review   her one review of her numbers (what lights Candle 03), and what has happened since:
                          { rev, reviewedOn, current, reviewed, changed, over, acknowledged, stale, settled, canReview, paused, message }.
                          Build 284 (the founder, December 14): she reviews once and the candle stays lit.
                          `reviewed` she has reviewed, `current` nothing has moved since, `changed` something has
                          (a quiet note, never a task). `over` and `stale` are finished by the profits part, which
                          knows her To open total: `stale` is the one time Money asks for her again.
                          Build 286: `acknowledged` is how far over her budget she was when she reviewed (saved as
                          `over` on the review, plan format 19), or null. Smaller changes after that stay quiet.
     G.visitProjection(input, { perWeek })   her month at a chosen number of visits a week (the slider)
     G.visitPreview(input, { service, amount, minutes, offering })   while she types a price in My Menu: what one
                          visit would leave after its supplies, and per hour (1.8.16, Build 105). Nothing is saved.
     guide.money.supplyBasis   what that preview reads: { earlier, own, byService } (1.8.16)

   ONE RULE FOR WHAT COUNTS (eligibility)
     Her menu counts (a treatment is ready, priced and timed), AND the offer is ready, priced and has a length, AND its service is in her
     vision as "opening". A service she moved to Considering or For later leaves the projection, and `excluded`
     says why, so a screen never shows a total for something she set aside.
     While she is editing her menu `state` is 'editing' and `message` says what to do, and (1.8.11, the founder,
     December 4) `draft` is the same projection read as if her menu were locked now: live numbers she can watch
     while she edits. Her review still waits for the lock (`money.review.paused`), so a draft is never reviewed.

   ESTIMATES (1.8.11, the founder, December 4)
     `money.sourced` { lines: { <line id>: estimate }, perVisit: { <offering id>: estimate } }: what an unpriced
     line or a treatment's supplies probably cost, each with its label, source and date. See estimatesOf below.

   WHAT EACH PURCHASE IS FOR (1.8.11)
     `money.neededFor` maps a line of To open or Monthly that a service needs to the names of the treatments in her
     menu (locked, or the draft) that belong to that service, so a screen can say "Needed for Signature Facial".

   HER MENU IS NEVER LOCKED (engine 1.8.43, Build 154; the founder, December 8)
     She adds and removes treatments whenever she wants. Her menu counts (`vision.myMenu.counts`, with `locked`
     kept as the same value for older readers) once a treatment is ready, priced and timed. `paused` is always
     false, so a review is never held for a menu she reopened. Old plans may still carry `menuDoneOn` or
     `blanks.menu_reopened`; nothing reads them for the projection any more.

   WORDS
     visits      how many appointments one sale delivers: 1, or the count of a series
     perVisit    what one appointment brings in: the sale divided by its visits
     supplies    what one appointment uses up, in dollars. HER number: per treatment when she has said, else the one
                 per-visit figure she gave the earlier simulator. Never a library guess. Zero is a real answer;
                 unknown is `null`
     leaves      perVisit minus supplies: what one appointment leaves toward her monthly costs
     fixedMonthly  her monthly costs that do not change with volume, from the ledger part

   UNTIL SHE GIVES A MIX: A RANGE
     `range.low` is break-even if every visit were the treatment that leaves the least, `range.high` if every visit
     were the one that leaves the most. A higher-priced treatment can leave less than a cheaper one, so the range is
     over what is left, never over price. Nothing is assumed about what she will sell.
   ONCE SHE GIVES A MIX: ONE ESTIMATE
     The mix is how many of each offer she expects to sell in a month. A series sale is counted at its visits. An
     enhancement adds revenue and never adds a visit. `mix.perVisit` is revenue divided by visits delivered.

   BREAK-EVEN
     fixedMonthly / leaves, rounded up to a whole visit. Per week uses 52 weeks over 12 months.

   HOW LONG HER OPENING COSTS TAKE TO COME BACK (visitProjection(...).recovery)
     Her Day-1 startup budget as it stands (`basis`, "at least" while lines are unpriced), divided by the estimated
     operating profit of the month she is looking at. Only from her own mix and complete monthly costs: otherwise
     `state` is 'incomplete' and there is no number. A month that earns nothing over its costs is 'no-surplus', also
     with no number. `excludes` names what the profit does not cover (her own pay, taxes, loan payments), and
     `refundable` is the part of the basis that is a deposit she may get back. It is a planning figure, never a promise.
     Supplies are taken off each visit, so they are never also in the monthly costs: nothing is counted twice.
     A treatment that leaves nothing has no break-even, and `sharpen` says so.

   WHAT IT SAVES (plan.ext.visit), all optional
     mix:      { '<offering id>': sales a month }
     supplies: { '<offering id>': dollars per visit }
     review:   { on, rev }

   To extend: product-level costs and yields (so supplies can be worked out from her collection) would replace
   `suppliesOf` below and nothing else. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const OFFER_ID = /^off:[1-9][0-9]{0,3}$/;
  const WEEKS_PER_MONTH = 52 / 12;
  const MESSAGES = {
    editing: 'Give a treatment a price and visit time to see your numbers.',
    paused: 'Give a treatment a price and visit time to see your numbers.',
    none: 'Finish your menu to see what it takes to cover your costs.',
    incomplete: 'Give a treatment a price and a length to see your numbers.'
  };

  function clean(raw, t) {
    const r = t.obj(raw), out = {}, mix = {}, supplies = {};
    Object.keys(t.obj(r.mix)).slice(0, 40).forEach(id => { const n = r.mix[id]; if (OFFER_ID.test(id) && Number.isInteger(n) && n > 0 && n <= 9999) mix[id] = n; });
    // Zero is kept: "this treatment uses nothing I pay for" is an answer, and is not the same as no answer.
    Object.keys(t.obj(r.supplies)).slice(0, 40).forEach(id => { const a = t.amount(r.supplies[id]); if (OFFER_ID.test(id) && a !== null && a <= 100000) supplies[id] = a; });
    if (Object.keys(mix).length) {out.mix = mix; if(raw.period==='week')out.period='week';}
    if (Object.keys(supplies).length) out.supplies = supplies;
    const review = t.obj(r.review);
    if (t.isDate(review.on) && typeof review.rev === 'string' && /^[a-f0-9]{8}$/.test(review.rev)) {
      out.review = { on: review.on, rev: review.rev };
      // Build 286: dollars over her opening budget at this review. Kept only when she was over.
      const over = t.amount(review.over);
      if (over !== null && over > 0) out.review.over = over;
    }
    return Object.keys(out).length ? out : null;
  }

  /* A short fingerprint of the numbers she would be reviewing. It changes when any of them does. */
  function fingerprint(value) {
    const text = JSON.stringify(value);
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
    return ('0000000' + h.toString(16)).slice(-8);
  }

  /* Whole visits needed to cover `fixed` when each leaves `leaves`. Null when there is nothing to divide by. */
  function breakEven(fixed, leaves) {
    if (fixed === null || leaves === null || leaves <= 0) return null;
    const exact = fixed / leaves;
    return { perMonth: Math.ceil(exact - 1e-9), perWeek: Math.ceil(exact / WEEKS_PER_MONTH - 1e-9) };
  }

  /* `asLocked` reads her menu as if it were locked: what her numbers would be the moment she locks it again. */
  function projection(c, guide, t, monthly, asLocked) {
    const vision = guide.vision, money = guide.money, slice = t.obj(c.ext.visit), sim = t.obj(c.input.sim);
    const offers = t.arr(vision.offerings), byId = Object.create(null); offers.forEach(o => { byId[o.id] = o; });
    const serviceOf = id => t.arr(vision.services).find(s => s.id === id) || null;
    const locked = asLocked === true || !!(vision.myMenu && vision.myMenu.locked);
    const anyTreatment = offers.some(o => o.kind === 'treatment');

    /* Why an offer is not in her opening numbers, or '' when it is. The same test for every kind of offer. */
    const reasonOut = o => {
      const sv = serviceOf(o.service);
      if (!sv || !sv.inVision) return 'not-in-vision';
      if (sv.intent === 'later') return 'later';
      if (sv.intent !== 'open') return 'considering';
      if (o.status !== 'ready') return 'draft';
      if (o.missing) return 'missing-product';
      if (o.amount === null || (o.kind === 'treatment' && !(o.minutes > 0))) return 'unpriced';
      return '';
    };

    /* Her per-visit supply cost for an offer: her own number for it, else the one figure she gave the earlier
       simulator (for anything that is a visit), else unknown. */
    const perVisitEverywhere = t.amount(sim.variable);
    const ownSupplies = t.obj(slice.supplies);
    const suppliesOf = o => {
      if (t.own(ownSupplies, o.id)) return { value: ownSupplies[o.id], from: 'yours' };
      if (o.kind !== 'enhancement' && perVisitEverywhere !== null) return { value: perVisitEverywhere, from: 'earlier-entry' };
      return { value: null, from: '' };
    };
    /* How many appointments one sale delivers. */
    const visitsOf = o => o.kind === 'enhancement' ? 0 : o.kind === 'package' ? t.arr(o.includes).reduce((n, part) => n + part.qty * ((byId[part.offering] && byId[part.offering].seriesVisits) || 1), 0) : o.seriesVisits || 1;
    /* What the client pays for one sale. For a series the engine keeps the per-visit price and the whole. */
    const saleOf = o => o.seriesAmount !== undefined && o.seriesAmount !== null ? o.seriesAmount : o.amount;

    const fixedLines = t.arr(monthly.groups).reduce((all, g) => all.concat(g.lines), []);
    const fixedMonthly = fixedLines.some(l => l.amount !== null) ? monthly.fixed : null;

    const out = { state: 'ready', message: '', treatments: [], excluded: [], fixedMonthly: fixedMonthly, fixedComplete: fixedMonthly !== null && monthly.unknown === 0, range: null, mix: null, sharpen: [] };
    if (!locked) { out.state = anyTreatment ? 'editing' : 'none'; out.message = MESSAGES[out.state]; out.fixedMonthly = fixedMonthly; }
    else {
      offers.forEach(o => {
        const why = reasonOut(o);
        if (why) { out.excluded.push({ id: o.id, name: o.label, kind: o.kind, reason: why }); return; }
        if (o.kind !== 'treatment') return;
        const visits = visitsOf(o), sale = saleOf(o), perVisit = t.cents(sale / visits), s = suppliesOf(o);
        out.treatments.push({ id: o.id, name: o.label, serviceId: o.service, amount: sale, visits: visits, perVisit: perVisit, minutes: o.minutes,
          supplies: s.value, suppliesFrom: s.from, leaves: s.value === null ? null : t.cents(perVisit - s.value), missing: s.value === null ? ['supply-cost'] : [] });
      });
      if (!out.treatments.length) { out.state = 'incomplete'; out.message = MESSAGES.incomplete; }
    }

    if (out.state === 'ready') {
      /* The range: over what a visit leaves, among treatments where that is known and above zero. */
      const known = out.treatments.filter(x => x.leaves !== null), earning = known.filter(x => x.leaves > 0);
      if (earning.length && fixedMonthly !== null) {
        const end = pick => { const x = earning.reduce((a, b) => pick(a, b) ? a : b), be = breakEven(fixedMonthly, x.leaves); return { treatmentId: x.id, name: x.name, leaves: x.leaves, visitsPerMonth: be.perMonth, visitsPerWeek: be.perWeek }; };
        out.range = { low: end((a, b) => a.leaves <= b.leaves), high: end((a, b) => a.leaves >= b.leaves) };
      }
      /* The mix she expects: sales a month of each offer that counts. Her saved mix, else what she gave the earlier simulator. */
      const saved = Object.keys(t.obj(slice.mix)).length ? slice.mix : t.obj(sim.menuSales);
      const lines = offers.filter(o => !reasonOut(o)).map(o => ({ o: o, sales: Number.isInteger(saved[o.id]) && saved[o.id] > 0 ? saved[o.id] : 0 })).filter(x => x.sales > 0);
      if (lines.length) {
        let revenue = 0, visits = 0, supplies = 0, unknownSupplies = [];
        lines.forEach(x => {
          const v = visitsOf(x.o), s = suppliesOf(x.o);
          revenue += Math.round(saleOf(x.o) * 100) * x.sales; visits += v * x.sales;
          // An enhancement has no visit of its own: its supplies are per sale. Everything else is per visit.
          if (s.value === null) unknownSupplies.push(x.o); else supplies += Math.round(s.value * 100) * x.sales * (x.o.kind === 'enhancement' ? 1 : v);
        });
        revenue = revenue / 100; supplies = supplies / 100;
        const complete = !unknownSupplies.length && visits > 0, leaves = complete ? (revenue - supplies) / visits : null, be = breakEven(fixedMonthly, leaves);
        out.mix = { period:slice.period==='week'?'week':'month', from: Object.keys(t.obj(slice.mix)).length ? 'yours' : 'earlier-entry', sales: lines.map(x => ({ id: x.o.id, name: x.o.label, kind: x.o.kind, sales: x.sales, visits: visitsOf(x.o) * x.sales, revenue: t.cents(saleOf(x.o) * x.sales) })),
          revenue: t.cents(revenue), visits: visits, perVisit: visits > 0 ? t.cents(revenue / visits) : null, supplies: complete ? t.cents(supplies) : null, leaves: leaves === null ? null : t.cents(leaves),
          breakEvenPerMonth: be ? be.perMonth : null, breakEvenPerWeek: be ? be.perWeek : null, missing: unknownSupplies.map(o => o.id), exactLeaves: leaves };
      }
      /* What would make the answer sharper, most useful first. */
      fixedLines.filter(l => l.amount === null).forEach(l => out.sharpen.push({ kind: 'fixed-cost', ref: l.id, label: l.label }));
      if (fixedMonthly === null && !out.sharpen.length) out.sharpen.push({ kind: 'fixed-cost', ref: '', label: 'Your monthly costs' });
      out.treatments.filter(x => x.supplies === null).forEach(x => out.sharpen.push({ kind: 'supply-cost', ref: x.id, label: x.name }));
      if (out.mix) out.mix.missing.filter(id => !out.treatments.some(x => x.id === id)).forEach(id => out.sharpen.push({ kind: 'supply-cost', ref: id, label: byId[id].label }));
      known.filter(x => x.leaves <= 0).forEach(x => out.sharpen.push({ kind: 'no-margin', ref: x.id, label: x.name }));
      if (!out.mix) out.sharpen.push({ kind: 'mix', ref: '', label: 'The visits you expect in a month' });
    }
    return out;
  }

  /* Estimates (the founder, December 4, his mockups: "Sourced, then shown", and "these are all ESTIMATE").
     A line with no figure of hers can carry an estimate: her own planning allowance, a library price for one of her
     needs, or a researched example in guide.json `moneyExamples` (amount, source, date, and `region` when it is a
     local price such as rent: it applies only when her state is that region). An estimate goes INSIDE the totals and
     a screen always labels it "est."; her own quote or receipt replaces it. A line nobody has researched has none,
     and the screen asks for her amount. Nothing is made up to fill a gap. This replaces E-64's comparisons. */
  function referenceOf(c, t, id) {
    const r = t.obj(c.k.moneyExamples)[id];
    if (!r || !Number.isFinite(r.amount) || !t.isDate(r.checkedOn) || t.daysBetween(r.checkedOn, c.asOf) > t.freshDays) return null;
    if (r.region && r.region !== t.obj(c.answers).region) return null;
    const {region, ...rest} = r;
    return rest;
  }
  function estimatesOf(c, guide, t, visit) {
    const money = guide.money, needs = new Map(t.arr(guide.shop && guide.shop.needs).map(n => [n.id, n]));
    function estimate(line) {
      const personal = money.expenses[line.id];
      if (personal?.evidence === 'allowance' && personal.amount !== null && ['needed','listed'].includes(line.evidence))
        return {amount:personal.amount, billed:personal.billed ?? null, label:'Your planning allowance', checkedOn:personal.checkedOn, mine:true};
      if (line.amount !== null || line.evidence !== 'needed') return null;
      const example = referenceOf(c, t, line.id);
      if (example) return example;
      const need = needs.get(line.need);
      if (!need || need.product || !['chair','light','stool','trolley','storage','linens','booking','email','books'].includes(need.id)) return null;
      const monthly = line.cadence === 'monthly';
      const candidate = need.products.find(({record, price}) => record.source && record.onPage &&
        !price.stale && price.checkedOn && (monthly ? price.kind === 'monthly' : price.kind === 'cash'));
      if (!candidate) return null;
      const {price,record} = candidate;
      return {amount:monthly ? price.monthly : price.upfront, label:record.vendor + ' · ' + record.product,
        note:price.note, sourceUrl:record.source, checkedOn:price.checkedOn};
    }
    const lines = {};
    for (const pane of ['setup', 'monthly']) for (const group of money.verified[pane].groups) for (const line of group.lines) {
      const e = estimate(line);
      if (e) lines[line.id] = e;
    }
    // Per visit: what a treatment uses up, while she has not said. Today only facial skincare is researched.
    const perVisit = {}, facial = referenceOf(c, t, 'facial');
    if (visit.state === 'ready' && facial) for (const row of visit.treatments) if (row.serviceId === 'skin' && row.supplies === null) perVisit[row.id] = facial;
    return {lines, perVisit};
  }

  // Read-only planning figures. Neither the ledger nor review fingerprints consume this view.
  function planningView(c, guide, t, visit) {
    if (visit.state !== 'ready') return null;
    const estimates = guide.money.sourced;
    function section(verified) {
      const lines = {};
      let missing = 0, estimated = 0;
      const groups = verified.groups.map(group => {
        let total = group.total, count = 0, filled = 0;
        for (const line of group.lines) {
          const example = estimates.lines[line.id];
          if (example) {
            lines[line.id] = example;
            total += example.amount - (line.amount ?? 0);
            count++;
            if (line.evidence === 'needed') filled++;
          }
        }
        missing += group.unknown - filled;
        estimated += count;
        return {total:t.cents(total), estimated:count};
      });
      return {lines, groups, estimated, missing, total:t.cents(groups.reduce((sum, g) => sum + g.total, 0))};
    }
    const treatments = {};
    for (const row of visit.treatments) {
      const example = estimates.perVisit[row.id];
      if (example) treatments[row.id] = {...example, afterProducts:t.cents(row.perVisit - example.amount)};
    }
    const included = new Set(visit.treatments.map(row => row.id));
    const skincare = new Set();
    for (const offer of guide.vision.offerings) {
      if (!included.has(offer.id) || offer.service !== 'skin') continue;
      for (const item of offer.uses || []) {
        if (item.kind === 'product') skincare.add([item.brandName, item.name].filter(Boolean).join(' · '));
      }
    }
    return {setup:section(guide.money.verified.setup), monthly:section(guide.money.verified.monthly), treatments, skincare:[...skincare]};
  }

  function read(c,guide,t) {
    const money=guide.money, slice=t.obj(c.ext.visit), monthly=money.monthly;
    /* What a visit's supplies cost before a treatment is saved (G.visitPreview reads it): her own figure for a saved
       treatment, the one per-visit figure she gave the earlier simulator, and a researched example by service (today
       only facials). The same order as suppliesOf and estimatesOf, so the sheet and Money never disagree. */
    const facialExample = referenceOf(c, t, 'facial');
    money.supplyBasis = { earlier: t.amount(t.obj(c.input.sim).variable), own: Object.assign({}, t.obj(slice.supplies)), byService: facialExample ? { skin: facialExample } : {} };
    const fixedLines=monthly.groups.flatMap(g=>g.lines);
    const out=projection(c,guide,t,monthly);
    // While she edits, the draft is her menu read as if locked: live numbers, never reviewed.
    if (out.state === 'editing') out.draft = projection(c, guide, t, monthly, true);
    money.visit=out;
    if (money.verified) {
      const vmonthly = Object.assign({fixed:money.verified.monthly.total}, money.verified.monthly), vv = projection(c, guide, t, vmonthly);
      if (vv.state === 'editing') vv.draft = projection(c, guide, t, vmonthly, true);
      money.verified.visit = vv;
      money.sourced = estimatesOf(c, guide, t, vv.draft || vv);
      money.planning = planningView(c, guide, t, vv.draft || vv);
    }
    // Which treatments in her menu each service-driven purchase or bill is for.
    const menuRows = t.arr((out.draft || out).treatments), neededFor = {};
    Object.values(t.obj(money.expenses)).forEach(line => {
      const services = t.arr(line && line.services);
      if (!services.length) return;
      const names = menuRows.filter(row => services.indexOf(row.serviceId) >= 0).map(row => row.name);
      if (names.length) neededFor[line.id] = names;
    });
    money.neededFor = neededFor;
    /* Her review of her numbers. `rev` names the numbers as they stand; she reviews that rev. Opening a screen never
       reviews anything. Build 284: one review is enough. A later change is `changed`, a quiet note in Money; it is no
       longer a task. Money asks for her again (`stale`) only when her plan is also over her opening budget, which the
       profits part works out once the To open total is known. Build 286: the record also keeps how far over she was
       ({ on, rev, over }), so once she has seen it Money stays quiet until it grows enough to matter. */
    const setup = t.obj(money.setup), done = t.obj(slice.review);
    const revOf = v => fingerprint([setup.total, setup.unknown, monthly.total, monthly.unknown, money.capital, v.state, v.treatments.map(x => [x.id, x.amount, x.visits, x.supplies]), v.mix ? v.mix.sales.map(x => [x.id, x.sales]) : null]);
    // A finished menu she has reopened: the projection is paused and her review is read against the menu as locked.
    const asLocked = out.state === 'editing' ? out.draft : null;
    // Build 154: her menu is never locked, so a projection is never paused for a reopened menu.
    const paused = false;
    const reviewVisit = paused ? asLocked : out;
    const rev = revOf(reviewVisit);
    // A known contribution also qualifies. Use the same menu snapshot as the review fingerprint during edits.
    // A library default on a fee or bill can estimate the plan before she has entered a number of her own.
    const hasNumber = l => l.amount !== null && l.state !== 'credited' && !(l.cost && l.evidence === 'listed' && !l.paid);
    const knownContribution = reviewVisit.state === 'ready' && reviewVisit.treatments.some(row => Number.isFinite(row.leaves));
    const something = knownContribution || t.arr(setup.groups).some(g => g.lines.some(hasNumber)) || fixedLines.some(hasNumber) || typeof money.capital === 'number';
    const current = something && done.rev === rev;
    const reviewed = something && !!done.rev, changed = reviewed && done.rev !== rev;
    money.review = { rev: rev, reviewedOn: done.on || '', current: current, reviewed: reviewed, changed: changed, over: 0, acknowledged: reviewed && typeof done.over === 'number' ? done.over : null, stale: false, settled: false, canReview: something && !paused,
      paused: paused, message: paused && !current ? MESSAGES.paused : '' };
  }

  const commands = {
    /* The visits she expects: G.setVisitMix(plan, K, { 'off:1': 8, 'off:2': 2 }). The whole mix is replaced at once,
       so a screen saves it in one step. An empty object takes it away, and Money goes back to the range. */
    setVisitMix(ctx, mix, period) {ctx.slice.mix=ctx.tools.obj(mix);if(period==='week')ctx.slice.period='week';else delete ctx.slice.period;},
    /* What one visit of a treatment uses up, in dollars: G.setSupplyCost(plan, K, 'off:1', 15). Zero is an answer.
       An empty value takes it away. */
    setSupplyCost(ctx, offeringId, value) {
      const t = ctx.tools, supplies = ctx.slice.supplies || (ctx.slice.supplies = {}), a = t.amount(value);
      if (!OFFER_ID.test(String(offeringId))) return;
      if (a === null) delete supplies[offeringId]; else supplies[offeringId] = a;
    },
    /* She looked at her numbers: G.reviewMoney(plan, K, guide.money.review.rev, asOf, guide.money.review.over). The
       screen passes back the rev and the dollars over budget it showed her, so a review is always of the numbers she
       actually saw. `over` is kept only when she is over (Build 286). */
    reviewMoney(ctx, rev, asOf, over) { if (ctx.tools.isDate(asOf)) ctx.slice.review = { on: asOf, rev: rev, over: over }; },
    /* Her plan is within her budget again: what she had acknowledged is forgotten, her review is not (Build 286).
       Called through G.settleReview (the profits part). */
    forgetReviewOver(ctx) { if (ctx.slice.review) delete ctx.slice.review.over; }
  };

  /* Her month at a chosen number of visits a week: G.visitProjection(input, { perWeek: 5 }).
     With a mix: one estimate. Without one: the two ends of the range. `profit` is before her own pay and taxes, so a
     screen calls it estimated operating profit, never take-home. */
  function visitProjection(guide, options, t) {
    const v = t.obj(t.obj(guide.money).visit), perWeek = Number(options.perWeek);
    const none = { perWeek: 0, perMonth: 0, basis: 'none', estimate: null, low: null, high: null, partial: true, recovery: { state: 'incomplete', basis: null, atLeast: false, refundable: 0, months: null, excludes: ['owner-pay', 'taxes', 'loan-payments'] } };
    if (!Number.isFinite(perWeek) || perWeek < 0 || perWeek > 500 || v.state !== 'ready') return none;
    const exactMonth = perWeek * WEEKS_PER_MONTH, fixed = v.fixedMonthly;
    const at = leaves => {
      if (leaves === null || leaves === undefined) return null;
      const toward = exactMonth * leaves;
      return { toward: t.cents(toward), fixed: fixed, profit: fixed === null ? null : t.cents(toward - fixed), covers: fixed === null ? null : toward + 1e-9 >= fixed };
    };
    const out = { perWeek: perWeek, perMonth: t.cents(exactMonth), basis: v.mix && v.mix.leaves !== null ? 'mix' : v.range ? 'range' : 'none', estimate: null, low: null, high: null, partial: !v.fixedComplete };
    const setup = t.obj(t.obj(guide.money).setup);
    out.recovery = { state: 'incomplete', basis: setup.total > 0 ? setup.total : null, atLeast: setup.unknown > 0, refundable: setup.refundable || 0, months: null, excludes: ['owner-pay', 'taxes', 'loan-payments'] };
    if (out.basis === 'mix') {
      out.estimate = Object.assign(at(v.mix.exactLeaves), { revenue: t.cents(exactMonth * v.mix.revenue / v.mix.visits), supplies: t.cents(exactMonth * v.mix.supplies / v.mix.visits) });
      // Worked out before rounding, like the profit itself.
      const profit = fixed === null ? null : exactMonth * v.mix.exactLeaves - fixed;
      if (profit !== null && v.fixedComplete && out.recovery.basis !== null) {
        if (profit > 1e-9) Object.assign(out.recovery, { state: 'ready', months: Math.ceil(out.recovery.basis / profit - 1e-9) });
        else out.recovery.state = 'no-surplus';
      }
    } else if (out.basis === 'range') {
      out.low = Object.assign({ treatmentId: v.range.low.treatmentId }, at(v.range.low.leaves));
      out.high = Object.assign({ treatmentId: v.range.high.treatmentId }, at(v.range.high.leaves));
    }
    return out;
  }

  /* One visit of a treatment she is still typing: G.visitPreview(input, { service: 'skin', amount: 95, minutes: 60,
     offering: 'off:1' }). `amount` is her price for one visit; `offering` is given when she edits a saved treatment.
     Returns { state, perVisit, supplies, leaves, perHour }:
       state     'no-price' (nothing typed), 'no-supplies' (no figure of hers and no researched example) or 'ready'
       supplies  { amount, from: 'yours' | 'earlier-entry' | 'estimate', label?, sourceUrl?, checkedOn? } or null.
                 'estimate' is a researched example: a screen labels it est. and names its source
       leaves    perVisit minus supplies; perHour is leaves over her minutes (null without minutes)
     A price is never suggested here: the founder's rule is her local rate, typed by her. */
  function visitPreview(guide, options, t) {
    const basis = t.obj(t.obj(guide.money).supplyBasis), amount = t.amount(options.amount), minutes = Number(options.minutes);
    if (amount === null) return { state: 'no-price', perVisit: null, supplies: null, leaves: null, perHour: null };
    const own = t.obj(basis.own), id = String(options.offering || '');
    const example = t.obj(basis.byService)[options.service];
    const supplies = OFFER_ID.test(id) && t.own(own, id) ? { amount: own[id], from: 'yours' }
      : typeof basis.earlier === 'number' ? { amount: basis.earlier, from: 'earlier-entry' }
      : example ? Object.assign({ from: 'estimate' }, example) : null;
    const perVisit = t.cents(amount);
    if (!supplies) return { state: 'no-supplies', perVisit: perVisit, supplies: null, leaves: null, perHour: null };
    const leaves = t.cents(perVisit - supplies.amount);
    return { state: 'ready', perVisit: perVisit, supplies: supplies, leaves: leaves,
      perHour: Number.isFinite(minutes) && minutes > 0 ? t.cents(leaves * 60 / minutes) : null };
  }

  G.extend({
    id: 'visit',
    needs: ['ledger'],
    gives: ['money.visit', 'money.review', 'money.planning', 'money.neededFor', 'money.sourced', 'money.supplyBasis'],
    clean: clean, read: read, commands: commands,
    questions: { visitProjection: visitProjection, visitPreview: visitPreview }
  });
});
