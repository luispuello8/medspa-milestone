/* Part: profits. Money as its three tabs show it: To open, Monthly, Profits (the founder, December 4, his mockups).
   Contract: docs/contracts/engine-parts.md. It reads the ledger, the visit projection and the roadmap; it saves
   nothing of its own. Prices and times reach My Menu only through G.saveProfits, which uses the menu's own writes.

   WHAT IT GIVES
     guide.money.board = { setup, monthly } each { groups[], total, estimated, mine, missing, owned }
       groups[]   { key, label, total, lines[], chapter, parts[] }: services ("From Services"), then the milestones in
                  order (business, space, digital, vendors), owned ("You already own", $0 needed), mine ("Added by you"), other
                  chapter: { number, label } of the candle or milestone it comes from ('01' Services, '04' Business ...), or null
       parts[]    (services only, Build 103) one per treatment on her menu that brings a purchase of its own (the machine it
                  uses), then one per service for what its treatments share: { key, label, kind: 'treatment'|'service',
                  total, estimated, lines[] (ids) }
       a line     { id, label, amount, billed, status, evidence, note, source, cadence, per, neededFor[], addable }
                  status: 'mine' (her quote, receipt or allowance), 'estimate' (sourced, show "est."), 'owned'
                  (amount 0, note "You already own", always in the owned group), 'missing' (no figure: ask for hers)
       need       the need a purchase line is for, so a screen can offer "I own this" (G.setBuy, status owned)
       item       (Build 103) { product, maker, kind, art, category, pick, promo, buy } what the line is: the product she
                  chose or the machine her menu uses (pick 'chosen' | 'menu' | ''), its maker, the kind of purchase (the
                  need's title), the picture kind (the need's art, the record's category), a listed promotional price
                  when there is one, and buy: 'first-order' (skincare and supplies), 'one-time' (equipment), '' (a fee, a
                  monthly bill or something owned)
                  addable: a kind of cost her milestones bring that she has not added yet; a figure adds it
       monthly.consumables[]  per visit, from Services: { id, name, amount, status, source }
     G.profits(input, { perWeek, perTreatment, edits })   the Profits sandbox. Pure: nothing is saved
     G.saveProfits(plan, K, changes, asOf)  writes the sandbox's prices and times to My Menu
     G.unownNeed(plan, K, needId, asOf)     takes back "I own this" (1.8.14)

   EVERY APPLICABLE MILESTONE (the founder, December 4: "never a generic From My Milestone")
     A line's group is the tile of the first milestone task it belongs to (its `tasks`, else the roadmap item whose
     `costRefs` name it), else its need's group (room: Space & Room, software: Digital & POS, supplies: Vendors).
     A kind of cost whose condition applies to her (`appliesWhen`) and whose task is in her roadmap is shown even
     before she adds it, so every milestone that costs money is in Money. Kinds with no milestone task (laundry,
     phone, ...) stay in "Add your own". One expense is one line: a figure saved in a milestone is the same line here.

   THE SANDBOX
     Each treatment in her menu (locked, or the draft while she edits): price per visit (hers, or her edit), time,
     supplies (hers, else a sourced estimate, else unknown), and what a visit leaves. The mix is her own expected mix
     when she gave one, else an even mix. Break-even is whole patients a week, rounded up, over 52/12 weeks a month.
     Patients per treatment (1.8.19, the founder, December 6: "mixed sliders ... for hydro facial, microneedling etc,
     then profits, cuz then you get a true sense"): every treatment has whole patients a week. With perTreatment
     ({ '<offering id>': n }) they are hers; else perWeek is shared out by the mix (largest remainder, so the parts add
     up to perWeek). Revenue, supplies, hours and profit are the sum of the treatments; each treatment says its own
     month (revenue, leaves) so a screen can show what each one brings.
     Profit is before her own pay and taxes: a screen says "est. profit", never take-home. */
(function (root, install) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const WEEKS_PER_MONTH = 52 / 12;
  // The pace a plan starts on when she has no expected mix: Profits' default and My Menu's payback line (Build 174).
  const DEFAULT_PER_WEEK = 5;
  const TILES = ['business', 'space', 'digital', 'vendors'];
  const NEED_TILE = { room: 'space', software: 'digital', supplies: 'vendors', skincare: 'vendors', devices: 'vendors' };

  function read(c, guide, t) {
    const money = guide.money;
    if (!money || !money.verified) { if (money) money.board = null; return; }
    const items = t.arr(guide.roadmap && guide.roadmap.items), tileOf = {}, byCost = {};
    items.forEach(i => { tileOf[i.id] = i.tile; t.arr(i.costRefs).forEach(ref => { if (!byCost[ref]) byCost[ref] = i.tile; }); });
    const chapters = {}, chapterOf = {};
    t.arr(t.obj(t.obj(t.obj(c.k).connect).roadmap).tiles).forEach(tile => { chapters[tile.id] = t.obj(tile.chapter).label || tile.label; if (t.obj(tile.chapter).number) chapterOf[tile.id] = tile.chapter; });
    const needs = new Map(t.arr(guide.shop && guide.shop.needs).map(n => [n.id, n]));
    const offeringName = new Map(t.arr(guide.vision && guide.vision.offerings).map(o => [o.id, o.label || o.name || '']));
    const serviceName = new Map(t.arr(c.k.services).map(s => [s.id, s.name]));
    const CHAPTER = { services: { number: '01', label: 'Services' }, skincare: { number: '01', label: 'Services' }, equipment: { number: '01', label: 'Services' } };
    // Build 250: her opening orders, one per skincare brand (the inventory part reads them).
    const orders = new Map(t.arr(guide.openingOrders).map(o => [o.id, o]));
    const estimates = t.obj(money.sourced), lineEstimates = t.obj(estimates.lines), neededFor = t.obj(money.neededFor);
    const kinds = new Map(t.arr(c.k.costs).map(d => [d.id, d]));
    // A compliance item that is not a roadmap step (Service Safety, such as supervision) belongs to Business.
    const compliance = new Set(t.arr(c.k.compliance).map(x => x.id));
    const tileOfTask = task => tileOf[task] || (compliance.has(task) ? 'business' : '');
    /* Engine 1.8.57: a step that can wait (one she may start early, before its decision) brings its cost to Money once
       she has done it. Until then the kind of cost stays in the list she can add from, so no bill is counted as
       missing, and no forecast changes, for a task she has not touched. */
    const roadItem = new Map(t.arr(t.obj(guide.roadmap).items).map(i => [i.id, i]));
    const brings = task => { const i = roadItem.get(task); return !!tileOfTask(task) && !(i && i.required === false && !i.done); };

    function groupOf(line) {
      if (line.from === 'you') return 'mine';
      /* Build 250: what Services brings is in two cards, as in the approved mockup: Professional skincare (each brand's
         opening order and the products bought apart from one) and Treatment equipment (machines and tools). Supplies and
         anything else stay "For your services". */
      if (line.from === 'services') {
        if (line.openingOrder) return 'skincare';
        const rec = line.sourceEntityId && t.obj(t.obj(guide.openingInventory).records)[line.sourceEntityId], need = line.need && needs.get(line.need);
        if ((need && need.group === 'skincare') || (!need && rec && rec.group === 'products')) return 'skincare';
        if ((need && need.group === 'devices') || (!need && rec && rec.group === 'gear')) return 'equipment';
        return 'services';
      }
      for (const task of t.arr(line.tasks)) if (tileOfTask(task)) return tileOfTask(task);
      if (byCost[line.id]) return byCost[line.id];
      const need = line.need && needs.get(line.need);
      return (need && NEED_TILE[need.group]) || 'other';
    }
    function row(line, pane) {
      const inventory=line.sourceEntityId && guide.openingInventory?.records[line.sourceEntityId];
      // Build 128: an estimate on her opening list can carry a note from the library (a bed listed with a matching stool).
      const est = inventory?.estPrice!=null?{amount:inventory.estPrice,label:inventory.source || 'Planning estimate',sourceUrl:inventory.sourceUrl || '',checkedOn:inventory.checkedOn || '',note:inventory.estNote || ''}:lineEstimates[line.id] || null;
      let status, amount = line.amount, evidence = line.evidence, billed = line.billed ?? null, source = null, note = '';
      const provided = line.evidence === 'owned' && line.note === 'provided-by-suite' && line.fromSpace;
      if (line.evidence === 'owned') { status = 'owned'; amount = 0; note = provided ? 'Provided by ' + line.fromSpace.label : 'You already own'; }
      else if (est?.mine && !(line.sourceEntityId && ['paid','quote','listed'].includes(line.evidence))) { status = 'mine'; evidence = 'allowance'; amount = est.amount; billed = est.billed; }
      else if (line.evidence === 'listed' && amount !== null) { status = 'estimate'; source = { label: line.source || '', url: line.sourceUrl || '', checkedOn: line.checkedOn || '', note: (inventory && est && est.note) || '' }; }
      else if (amount !== null) status = 'mine';
      else if (est) { status = 'estimate'; amount = est.amount; source = { label: est.label || '', url: est.sourceUrl || '', checkedOn: est.checkedOn || '', note: est.note || '' }; }
      else status = 'missing';
      if (pane === 'setup' && line.from === 'services' && status !== 'owned') note = 'First time purchase';
      // A number from the suite she chose says which suite, and when she saved its terms. Her own amount, when it
      // differs, is kept and the suite's is named beside it.
      const sp = line.fromSpace || (line.conflict && line.conflict.space) || null;
      if (sp && !provided) {
        const usd = a => '$' + (Number.isInteger(a) ? a.toLocaleString('en-US') : Number(a).toFixed(2));
        note = line.conflict ? 'Yours is kept. ' + sp.label + ' says ' + (line.conflict.spaceAmount === null ? 'an amount still to confirm' : line.conflict.spaceNote === 'included-in-rent' ? 'included in rent' : usd(line.conflict.spaceAmount))
          : line.note === 'included-in-rent' ? 'Included in rent at ' + sp.label
          : line.note === 'estimated-from-loads' ? sp.label + ': ' + usd(sp.rate) + ' a load × ' + sp.loads + ' loads'
          : line.note === 'loads-needed' ? sp.label + ' bills ' + usd(sp.rate) + ' a load. Add your loads a month'
          : line.note === 'laundry-rate-needed' ? 'Ask ' + sp.label + ' for the laundry rate'
          : line.note === 'offsite-laundry' ? 'No laundry at ' + sp.label + '. Add your linen cost'
          : line.note === 'sink-install-needed' ? 'You pay to install the sink at ' + sp.label + '. Add the quote when you have it'
          : 'From ' + sp.label + (sp.termsOn ? ', terms saved ' + sp.termsOn : '');
      }
      /* Build 250: an opening order's row is its whole figure (the quote, else her budget, else the listed prices of its
         products), with what she paid toward it beside it: a deposit never makes the order look smaller. */
      const order = line.openingOrder ? orders.get(line.openingOrder) : null;
      let orderRow = null;
      if (order) {
        const planned = t.obj(money.expenses)[line.id] || {};
        const paid = t.cents(t.arr(planned.payments).reduce((s, p) => s + p.amount, 0)) || (order.paidInFull || 0);
        if (line.partialPayment && planned.amount !== null && planned.amount > paid) { amount = planned.amount; status = 'mine'; evidence = planned.evidence; }
        /* Engine 1.8.55 (audit E-83a): a deposit on an order with no quote, budget or listed prices is not its price. The
           row still needs an amount (unknown is never her deposit); what she paid stays beside it. */
        else if (line.partialPayment && (planned.amount === null || planned.amount === undefined)) { amount = null; billed = null; status = 'missing'; evidence = 'needed'; }
        orderRow = { id: order.id, brand: order.brand, name: order.name, budget: order.budget, quote: order.quote, paid: paid, remaining: typeof planned.remaining === 'number' ? planned.remaining : null,
          listed: order.listed, manual: order.manual, inVision: order.inVision, status: order.status, receivedOn: order.receivedOn, terms: order.terms,
          products: order.products.map(p => ({ id: p.id, name: p.name, owned: p.owned, separate: p.separate, estPrice: p.estPrice })) };
      }
      const n = line.need ? needs.get(line.need) : null;
      // A machine one treatment on her menu brings is needed for that treatment, not for every treatment of its service.
      const forMenu = n && n.viaMenu ? offeringName.get(n.menuOffering) || '' : '';
      return { ...(line.sourceEntityId?{sourceEntityId:line.sourceEntityId,sourceKind:'inventory_item'}:{}), id: line.id, label: line.label, amount: amount, billed: billed, status: status, evidence: evidence, note: note, source: source, cadence: line.cadence, need: line.need || '', ownable: ownable(line, status), ownedFrom: ownedFrom(line, status),
        per: line.per || '', neededFor: forMenu ? [forMenu] : t.arr(neededFor[line.id]).slice(), addable: !!line.addable,
        remaining: orderRow ? null : line.partialPayment ? line.remaining : null, item: itemOf(line, n, status, pane), fromSpace: sp ? sp.id : '', conflict: !!line.conflict, ...(orderRow ? { openingOrder: orderRow } : {}) };
    }
    /* What a line is, for its picture and its words (Build 103). Read from the need; nothing is decided here. */
    function itemOf(line, n, status, pane) {
      const rec = n && n.product && n.product.record ? n.product.record : n && n.menuProduct ? n.menuProduct.record : null;
      const supplies = n && (n.group === 'skincare' || n.group === 'supplies');
      const promo = rec && n.cost && n.cost.kind === 'listed' && typeof n.cost.promo === 'number' && n.cost.promo < n.cost.value ? n.cost.promo : null;
      return { product: rec ? rec.product : '', maker: rec ? String(rec.vendor || '').split(' / ')[0] : '', kind: n ? n.title : '',
        art: n ? n.art || '' : '', category: rec ? rec.category || '' : '', pick: n && n.viaMenu ? 'menu' : rec ? 'chosen' : '', promo: promo,
        buy: !n || pane !== 'setup' || line.cadence !== 'once' || status === 'owned' ? '' : supplies ? 'first-order' : 'one-time' };
    }
    /* "For your services", in parts: each treatment that brings a machine of its own, then each service for what its
       treatments share (her skincare line). Totals are the engine's; a part with one line is still a part. */
    function partsOf(rows) {
      const parts = [], at = new Map();
      rows.forEach(r => {
        const n = r.need ? needs.get(r.need) : null, line = t.obj(r._line);
        let key, label, kind;
        if (n && n.viaMenu && offeringName.get(n.menuOffering)) { key = n.menuOffering; label = offeringName.get(n.menuOffering); kind = 'treatment'; }
        else { const sid = t.arr(line.services)[0] || ''; key = 'service:' + (sid || 'other'); label = serviceName.get(sid) || 'Your services'; kind = 'service'; }
        if (!at.has(key)) { const part = { key: key, label: label, kind: kind, total: 0, estimated: 0, lines: [] }; at.set(key, part); parts.push(part); }
        const part = at.get(key); part.lines.push(r.id); part.total += r.amount || 0; if (r.status === 'estimate') part.estimated++;
      });
      parts.forEach(p => { p.total = t.cents(p.total); });
      // Treatments first, in her menu's order; then what services share.
      return parts.filter(p => p.kind === 'treatment').concat(parts.filter(p => p.kind === 'service'));
    }
    /* Where "she owns it" was said, so the screen offers the right way back: 'answers' (her Foundation answers),
       'services' (she said she owns the device in Services), 'you' (she marked it here: G.unownNeed undoes it). */
    function ownedFrom(line, status) {
      if (status !== 'owned' || !line.need) return '';
      const need = needs.get(line.need);
      if (need && need.providedBy) return 'suite';
      if (need && need.fromAnswers) return 'answers';
      if (t.obj(t.obj(c.progress).prefer)[line.need] && c.progress.prefer[line.need].owned === true) return 'services';
      return t.obj(t.obj(c.progress).buy)[line.need] && c.progress.buy[line.need].status === 'owned' ? 'you' : 'answers';
    }
    // "I own this": a room or device purchase she has not ordered or paid for.
    function ownable(line, status) {
      if (status === 'owned' || line.cadence === 'monthly' || !line.need || line.evidence === 'paid' || line.evidence === 'ordered') return false;
      const need = needs.get(line.need);
      return !!need && (need.group === 'room' || need.group === 'devices');
    }
    function board(pane) {
      const verified = money.verified[pane];
      const lines = t.arr(verified.groups).reduce((all, g) => all.concat(g.lines), []).filter(l => l.evidence !== 'skipped');
      const known = new Set(lines.map(l => l.id));
      // Kinds of cost her milestones bring, not added yet.
      t.arr(verified.more || t.obj(money[pane]).more).forEach(m => {
        if (known.has(m.id) || !t.arr(m.tasks).some(brings)) return;
        const def = kinds.get(m.id) || {};
        lines.push({ id: m.id, label: m.label, from: def.from || 'milestone', cadence: pane === 'setup' ? 'once' : 'monthly', per: def.cadence === 'annual' ? 'year' : 'month', tasks: m.tasks, amount: null, evidence: 'needed', addable: true });
      });
      // What she owns is one group of its own, at $0 needed (the founder's brief, December 4).
      const rows = lines.map(l => { const r = row(l, pane); return Object.assign(r, { group: r.status === 'owned' ? 'owned' : groupOf(l), _line: l }); });
      // The milestone groups follow the chapter order in the guide (04 to 07), so a rename or a reorder there is the only edit.
      const inOrder = t.arr(t.obj(t.obj(c.k.connect).roadmap).tiles).map(x => x.id).filter(id => TILES.indexOf(id) >= 0);
      const order = ['skincare', 'equipment', 'services'].concat(inOrder.length === TILES.length ? inOrder : TILES, ['owned', 'mine', 'other']);
      const groups = order.map(key => {
        const inGroup = rows.filter(r => r.group === key);
        if (!inGroup.length) return null;
        const parts = (key === 'services' || key === 'equipment') && pane === 'setup' ? partsOf(inGroup) : null;
        inGroup.forEach(r => { delete r.group; delete r._line; });
        const label = TILES.indexOf(key) >= 0 ? 'From ' + (chapters[key] || key) + ' milestone' : key === 'services' ? 'From Services' : key === 'skincare' ? 'Professional skincare' : key === 'equipment' ? 'Treatment equipment' : key === 'owned' ? (inGroup.every(r => r.ownedFrom === 'suite') ? 'Your suite provides' : inGroup.some(r => r.ownedFrom === 'suite') ? 'You own or your suite provides' : 'You already own') : key === 'mine' ? 'Added by you' : pane === 'setup' ? 'Other opening costs' : 'Other monthly bills';
        const chapter = CHAPTER[key] || (chapterOf[key] ? { number: chapterOf[key].number, label: chapterOf[key].label } : null);
        return Object.assign({ key: key, label: label, chapter: chapter, total: t.cents(inGroup.reduce((s, r) => s + (r.amount || 0), 0)), estimated: inGroup.filter(r => r.status === 'estimate').length, missing: inGroup.filter(r => r.status === 'missing').length, lines: inGroup }, parts ? { parts: parts } : {});
      }).filter(Boolean);
      const count = s => rows.filter(r => r.status === s).length;
      return { groups: groups, total: t.cents(rows.reduce((s, r) => s + (r.amount || 0), 0)), estimated: count('estimate'), mine: count('mine'), missing: count('missing'), owned: count('owned') };
    }
    const out = { setup: board('setup'), monthly: board('monthly') };
    // Consumables per visit, from Services: hers, else a sourced estimate, else unknown.
    const shown = money.verified.visit, v = shown && (shown.draft || shown), perVisit = t.obj(estimates.perVisit);
    out.monthly.consumables = v && v.state === 'ready' ? v.treatments.map(r => {
      const est = r.supplies === null ? perVisit[r.id] : null;
      return { id: r.id, name: r.name, amount: r.supplies !== null ? r.supplies : est ? est.amount : null,
        status: r.supplies !== null ? 'mine' : est ? 'estimate' : 'missing',
        source: est ? { label: est.label || '', url: est.sourceUrl || '', checkedOn: est.checkedOn || '', note: est.note || '' } : null };
    }) : [];
    money.board = out;
  }

  const price = (t, n) => { const a = t.amount(n); return a !== null && a <= 100000 ? a : null; };
  const minutesOf = n => Number.isInteger(n) && n >= 5 && n <= 480 ? n : null;

  /* The Profits sandbox: G.profits(guide or input, { perWeek: 8, edits: { 'off:1': { amount: 185, minutes: 60 } } }).
     Only a treatment of one visit takes a new price here (a series is priced in My Menu); any treatment takes a time. */
  function profits(guide, options, t) {
    const money = t.obj(guide.money), board = t.obj(money.board), shown = t.obj(t.obj(money.verified).visit), v = shown.draft || shown;
    const edits = t.obj(options.edits), perVisitEst = t.obj(t.obj(money.sourced).perVisit);
    const monthly = t.obj(board.monthly), fixedKnown = t.arr(monthly.groups).some(g => g.lines.some(l => l.amount !== null && l.status !== 'owned'));
    const fixed = fixedKnown ? monthly.total : null;
    const out = { state: 'none', treatments: [], fixedMonthly: fixed, fixedEstimated: (monthly.estimated || 0) > 0, fixedMissing: monthly.missing || 0,
      perWeek: 0, hoursPerWeek: null, perMonth: 0, revenue: null, supplies: null, profit: null, breakEvenPerWeek: null,
      leavesPerVisit: null, suppliesEstimated: false, even: true, mixed: false, changes: [], defaultPerWeek: 0, split: [] };
    if (v.state !== 'ready' || !t.arr(v.treatments).length) return out;
    const mixVisits = {};
    if (v.mix) t.arr(v.mix.sales).forEach(s => { mixVisits[s.id] = s.visits; });
    out.even = !t.arr(v.treatments).some(r => mixVisits[r.id] > 0);
    out.treatments = v.treatments.map(r => {
      const e = t.obj(edits[r.id]), single = r.visits === 1;
      const amount = single && price(t, e.amount) !== null ? price(t, e.amount) : r.perVisit;
      const minutes = minutesOf(e.minutes) || r.minutes;
      const est = r.supplies === null ? perVisitEst[r.id] : null;
      const supplies = r.supplies !== null ? r.supplies : est ? est.amount : null;
      const changed = { };
      if (single && amount !== r.perVisit) changed.amount = amount;
      if (minutes !== r.minutes) changed.minutes = minutes;
      if (Object.keys(changed).length) out.changes.push(Object.assign({ id: r.id }, changed));
      return { id: r.id, name: r.name, serviceId: r.serviceId, visits: r.visits, price: amount, minutes: minutes, priceEditable: single,
        supplies: supplies, suppliesStatus: r.supplies !== null ? 'mine' : est ? 'estimate' : 'missing',
        source: est ? { label: est.label || '', url: est.sourceUrl || '', checkedOn: est.checkedOn || '', note: est.note || '' } : null,
        leaves: supplies === null ? null : t.cents(amount - supplies), changed: Object.keys(changed).length > 0,
        weight: out.even ? 1 : (mixVisits[r.id] || 0) };
    });
    // Her own patients per treatment (whole, 0 to 40 each), when she moved a treatment's slider.
    const own = t.obj(options.perTreatment), ownIds = Object.keys(own).filter(id => out.treatments.some(r => r.id === id));
    out.mixed = ownIds.length > 0;
    if (out.mixed) out.treatments.forEach(r => { const n = Number(own[r.id]); r.perWeek = Number.isInteger(n) && n >= 0 && n <= 40 ? n : 0; });
    const counted = out.mixed && out.treatments.some(r => r.perWeek > 0);
    // Break-even and the per-visit average follow her own split when she has one, else the mix.
    const active = out.treatments.filter(r => counted ? r.perWeek > 0 : r.weight > 0);
    const weightOf = r => counted ? r.perWeek : r.weight;
    const weight = active.reduce((sum, r) => sum + weightOf(r), 0);
    const average = key => active.reduce((sum, r) => sum + r[key] * weightOf(r), 0) / weight;
    const costed = active.every(r => r.supplies !== null);
    out.state = costed ? 'ready' : 'incomplete';
    out.suppliesEstimated = active.some(r => r.suppliesStatus === 'estimate');
    const avgPrice = average('price');
    const avgSupplies = costed ? average('supplies') : null;
    const avgLeaves = costed ? avgPrice - avgSupplies : null;
    if (fixed === 0) out.breakEvenPerWeek = 0;
    else if (fixed !== null && avgLeaves > 0) out.breakEvenPerWeek = Math.ceil(fixed / (avgLeaves * WEEKS_PER_MONTH) - 1e-9);
    const herMix = v.mix && !out.even ? Math.round(v.mix.visits / (v.mix.period === 'week' ? 1 : WEEKS_PER_MONTH)) : 0;
    // Within the weekly-patients slider, 0 to 40 (the founder's brief, Build 98). 1.8.47 (Build 174): her own expected
    // mix, else 5 a week, the same pace My Menu's payback line starts on. It was break-even + 2, which jumped to 10 the
    // moment a treatment had no supply cost (no break-even), and moved again with every bill she added.
    out.defaultPerWeek = Math.min(40, Math.max(1, herMix || DEFAULT_PER_WEEK));
    // No choice yet (null, undefined or empty) is the default, never zero patients.
    const pw = options.perWeek === null || options.perWeek === undefined || options.perWeek === '' ? NaN : Number(options.perWeek);
    if (out.mixed) out.perWeek = out.treatments.reduce((sum, r) => sum + r.perWeek, 0);
    else {
      out.perWeek = Number.isFinite(pw) && pw >= 0 && pw <= 200 ? Math.round(pw) : out.defaultPerWeek;
      // Shared out by the mix in whole patients; the largest remainders take what rounding leaves.
      const share = out.treatments.map(r => (r.weight > 0 ? out.perWeek * r.weight / weight : 0));
      out.treatments.forEach((r, i) => { r.perWeek = Math.floor(share[i] + 1e-9); });
      let left = out.perWeek - out.treatments.reduce((sum, r) => sum + r.perWeek, 0);
      share.map((s, i) => ({ i: i, rest: s - Math.floor(s + 1e-9) })).sort((a, b) => b.rest - a.rest || a.i - b.i)
        .forEach(x => { if (left > 0 && out.treatments[x.i].weight > 0) { out.treatments[x.i].perWeek++; left--; } });
    }
    const month = out.perWeek * WEEKS_PER_MONTH;
    out.perMonth = t.cents(month);
    out.treatments.forEach(r => {
      const visits = r.perWeek * WEEKS_PER_MONTH;
      r.revenueMonth = t.cents(visits * r.price);
      r.leavesMonth = r.leaves === null ? (r.perWeek ? null : 0) : t.cents(visits * r.leaves);
      r.hoursPerWeek = Math.round(r.perWeek * r.minutes / 60 * 10) / 10;
    });
    const sum = key => out.treatments.reduce((total, r) => total + r.perWeek * r[key], 0) * WEEKS_PER_MONTH;
    const booked = out.treatments.filter(r => r.perWeek > 0);
    out.hoursPerWeek = Math.round(out.treatments.reduce((total, r) => total + r.perWeek * r.minutes, 0) / 60 * 10) / 10;
    out.revenue = t.cents(sum('price'));
    if (costed) out.leavesPerVisit = t.cents(avgLeaves);
    if (!costed && month > 0) return out;
    const suppliesRaw = booked.reduce((total, r) => total + r.perWeek * r.supplies, 0) * WEEKS_PER_MONTH;
    out.supplies = month === 0 ? 0 : t.cents(suppliesRaw);
    out.profit = fixed === null ? null : t.cents(month === 0 ? -fixed : sum('price') - suppliesRaw - fixed);
    // The donut: where the month's revenue goes. Bills beyond the revenue are not drawn; the headline says so.
    const supplies = Math.min(out.supplies, out.revenue), bills = fixed === null ? 0 : Math.min(fixed, Math.max(0, out.revenue - supplies));
    out.split = [{ key: 'supplies', amount: t.cents(supplies) }, { key: 'bills', amount: t.cents(bills) }, { key: 'profit', amount: t.cents(Math.max(0, out.revenue - supplies - bills)) }];
    return out;
  }

  // A read-only pace preview using the same treatment allocation and ledger as Profits.
  function menuPayback(guide, options, t) {
    const perWeek = [3, 5, 8].includes(options.perWeek) ? options.perWeek : DEFAULT_PER_WEEK;
    const mix = profits(guide, { perWeek }, t);
    const setup = t.obj(t.obj(t.obj(guide.money).board).setup);
    const result = { perWeek, contribution: null, estimated: false, visits: null, status: 'visit-cost' };
    if (!mix.perMonth || mix.supplies === null) return result;
    // 1.8.46: divided by the exact visits a month (perMonth is rounded to cents, which read $99.98 beside Profits' $100),
    // and estimated when a supply cost in it is a sourced estimate, so My Menu can say "est." as Profits does.
    result.contribution = t.cents((mix.revenue - mix.supplies) / (mix.perWeek * WEEKS_PER_MONTH));
    result.estimated = !!mix.suppliesEstimated;
    if (mix.fixedMonthly === null || mix.fixedMissing) result.status = 'monthly-bills';
    else if (setup.missing || !setup.groups?.length) result.status = 'opening-costs';
    else if (!setup.total) result.status = 'recovered';
    else if (mix.profit <= 0) result.status = 'shortfall';
    else {
      result.status = 'ready';
      result.visits = Math.ceil(setup.total * mix.perMonth / mix.profit);
    }
    return result;
  }

  /* The sandbox's prices and times into My Menu: G.saveProfits(plan, K, profits(...).changes, asOf). Build 154: her
     menu is never locked, so the change is simply saved. */
  function saveProfits(raw, knowledge, changes, asOf) {
    const t = G.tools, list = t.arr(changes).filter(ch => ch && /^off:[1-9][0-9]{0,3}$/.test(ch.id));
    if (!t.isDate(asOf) || !list.length) return raw;
    let p = raw;
    list.forEach(ch => {
      const patch = { id: ch.id };
      if (t.own(ch, 'amount') && price(t, ch.amount) !== null) patch.amount = price(t, ch.amount);
      if (t.own(ch, 'minutes') && minutesOf(ch.minutes) !== null) patch.minutes = ch.minutes;
      if (Object.keys(patch).length > 1) p = G.setOffering(p, knowledge, patch, asOf);
    });
    return p;
  }

  /* "Need to buy": a purchase she marked owned goes back to her opening list as it was before, with her quote
     (quoted), her product or allowance (researching), or nothing (open). G.unownNeed(plan, K, needId, asOf). */
  function unownNeed(raw, knowledge, needId, asOf) {
    const t = G.tools, b = t.obj(t.obj(raw).buy)[needId];
    if (!b || b.status !== 'owned' || !t.isDate(asOf)) return raw;
    const status = typeof b.quote === 'number' ? 'quoted' : b.product || typeof b.estimate === 'number' ? 'researching' : 'open';
    return G.setBuy(raw, knowledge, needId, { status: status }, asOf);
  }

  // Project a planning rate onto the selected calendar. Viewing another period never rewrites the rate.
  function calendarProfits(guide, options, t) {
    const base = profits(guide, options, t);
    const month = options.month;
    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null;
    const days = new Set(t.arr(options.workdays).filter(d => Number.isInteger(d) && d >= 0 && d <= 6));
    const date = new Date(month + '-01T12:00:00Z');
    const monthIndex = date.getUTCMonth();
    let workingDays = 0;
    while (date.getUTCMonth() === monthIndex) {
      if (days.has(date.getUTCDay())) workingDays++;
      date.setUTCDate(date.getUTCDate() + 1);
    }
    let sales = 0, costs = 0, visits = 0, missing = false, variableEstimated = false;
    const rows = base.treatments.map(row => {
      const rate = t.obj(t.obj(options.rates)[row.id]);
      const period = ['day','week','month'].includes(rate.period) ? rate.period : 'week';
      const count = Number.isInteger(rate.count) && rate.count >= 0 ? rate.count : row.perWeek;
      const daily = !workingDays ? 0 : period === 'month' ? count / workingDays : period === 'week' ? count / days.size : count;
      const monthly = Math.round(daily * workingDays);
      sales += monthly * row.price;
      if (monthly && row.supplies === null) missing = true;
      if (monthly && row.suppliesStatus === 'estimate') variableEstimated = true;
      costs += monthly * (row.supplies || 0);
      visits += monthly;
      return { id:row.id, day:t.cents(daily), week:t.cents(daily * days.size), month:monthly };
    });
    // Insights follow the selected calendar scenario, not the default weekly mix.
    const fixed = base.fixedMonthly, contribution = missing ? null : sales - costs;
    const profit = contribution === null || fixed === null ? null : t.cents(contribution - fixed);
    const breakEvenVisits = fixed === null || missing ? null : fixed === 0 ? 0 :
      visits > 0 && contribution > 0 ? Math.ceil(fixed / (contribution / visits) - 1e-9) : null;
    const setup = t.obj(t.obj(guide.money.board).setup);
    const openingKnown = t.arr(setup.groups).some(g => t.arr(g.lines).some(l => l.amount !== null));
    const openingTotal = openingKnown ? setup.total : null;
    const openingMissing = setup.missing || 0;
    const paybackStatus = missing ? 'visit-cost' : fixed === null || base.fixedMissing ? 'monthly-bills' :
      openingTotal === null || openingMissing ? 'opening-costs' : openingTotal === 0 ? 'no-investment' :
      profit === null || profit <= 0 ? 'shortfall' : 'ready';
    const paybackMonths = paybackStatus === 'ready' ? t.cents(openingTotal / profit) : null;
    return { workingDays, visits, rows, sales:t.cents(sales), supplies:missing ? null : t.cents(costs),
      fixed, fixedMissing:base.fixedMissing, estimated:base.fixedEstimated || variableEstimated,
      left:contribution === null ? null : t.cents(contribution), profit,
      breakEvenVisits, openingTotal, openingMissing, openingEstimated:!!setup.estimated, paybackStatus, paybackMonths };
  }

  /* Build 284 (the founder, December 14): is her plan over her opening budget? The total is the one the To open tab
     shows her (her amounts and the sourced estimates), else the ledger's known costs. `over` is the dollars past her
     budget, 0 when she is within it or has not given one. `stale` is the one case where Money asks for her again:
     her numbers moved since her review AND the plan is over her budget. Reviewing again settles it.
     Build 286 (the founder, December 15): her review keeps how far over she was (`acknowledged`). After that Money
     asks again only when she is over by at least another 5% of her opening budget. Smaller changes are the quiet note.
     `settled` says she is within her budget again while that amount is still kept: G.settleReview forgets it, so the
     next time she goes over counts as the first. */
  const ASK_AGAIN = 0.05;
  function budgetCheck(guide, t) {
    const money = guide.money, review = money && money.review;
    if (!review) return;
    const board = t.obj(t.obj(money.board).setup), total = typeof board.total === 'number' ? board.total : t.obj(money.setup).total;
    review.over = typeof money.capital === 'number' && typeof total === 'number' && total > money.capital ? t.cents(total - money.capital) : 0;
    const seen = review.acknowledged, grew = seen === null ? review.over : t.cents(review.over - seen);
    review.stale = !!review.changed && review.over > 0 && grew > 0 && (seen === null || grew >= t.cents(money.capital * ASK_AGAIN));
    review.settled = seen !== null && review.over === 0;
  }
  /* Called by the app each time her plan is saved: G.settleReview(input) returns her plan, the same object unless she
     is back within her budget and the amount she acknowledged can be forgotten. */
  function settleReview(input) {
    const raw = input && input.progress, kept = raw && raw.ext && raw.ext.visit && raw.ext.visit.review;
    if (!kept || !kept.over || G.newer(raw)) return raw;
    const money = G.build(input).money;
    return money && money.review && money.review.settled ? G.forgetReviewOver(raw, input.knowledge) : raw;
  }

  G.extend({
    id: 'profits',
    needs: ['ledger', 'visit', 'roadmap'],
    gives: ['money.board'],   // and it finishes money.review (`over`, `stale`, `settled`), which the visit part gives
    read: (c, guide, t) => { read(c, guide, t); budgetCheck(guide, t); },
    questions: { menuPayback: menuPayback, profits: profits, calendarProfits: calendarProfits },
    functions: { saveProfits: saveProfits, unownNeed: unownNeed, settleReview: settleReview }
  });
});
