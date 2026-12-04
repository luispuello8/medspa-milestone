/* Part: profits. Money as its three tabs show it: To open, Monthly, Profits (the founder, December 4, his mockups).
   Contract: docs/contracts/engine-parts.md. It reads the ledger, the visit projection and the roadmap; it saves
   nothing of its own. Prices and times reach My Menu only through G.saveProfits, which uses the menu's own writes.

   WHAT IT GIVES
     guide.money.board = { setup, monthly } each { groups[], total, estimated, mine, missing, owned }
       groups[]   { key, label, total, lines[] }, in milestone order: business, space, digital, vendors, then
                  services ("From Services"), mine ("Added by you"), other
       a line     { id, label, amount, billed, status, evidence, note, source, cadence, per, neededFor[], addable }
                  status: 'mine' (her quote, receipt or allowance), 'estimate' (sourced, show "est."), 'owned'
                  (amount 0, note "You already own"), 'missing' (no figure: ask for hers)
                  addable: a kind of cost her milestones bring that she has not added yet; a figure adds it
       monthly.consumables[]  per visit, from Services: { id, name, amount, status, source }
     G.profits(input, { perWeek, edits })   the Profits sandbox. Pure: nothing is saved
     G.saveProfits(plan, K, changes, asOf)  writes the sandbox's prices and times to My Menu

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
     Profit is before her own pay and taxes: a screen says "est. profit", never take-home. */
(function (root, install) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const WEEKS_PER_MONTH = 52 / 12;
  const TILES = ['business', 'space', 'digital', 'vendors'];
  const NEED_TILE = { room: 'space', software: 'digital', supplies: 'vendors', skincare: 'vendors', devices: 'vendors' };

  function read(c, guide, t) {
    const money = guide.money;
    if (!money || !money.verified) { if (money) money.board = null; return; }
    const items = t.arr(guide.roadmap && guide.roadmap.items), tileOf = {}, byCost = {};
    items.forEach(i => { tileOf[i.id] = i.tile; t.arr(i.costRefs).forEach(ref => { if (!byCost[ref]) byCost[ref] = i.tile; }); });
    const chapters = {};
    t.arr(t.obj(t.obj(t.obj(c.k).connect).roadmap).tiles).forEach(tile => { chapters[tile.id] = t.obj(tile.chapter).label || tile.label; });
    const needs = new Map(t.arr(guide.shop && guide.shop.needs).map(n => [n.id, n]));
    const estimates = t.obj(money.sourced), lineEstimates = t.obj(estimates.lines), neededFor = t.obj(money.neededFor);
    const kinds = new Map(t.arr(c.k.costs).map(d => [d.id, d]));
    // A compliance item that is not a roadmap step (Service Safety, such as supervision) belongs to Business.
    const compliance = new Set(t.arr(c.k.compliance).map(x => x.id));
    const tileOfTask = task => tileOf[task] || (compliance.has(task) ? 'business' : '');

    function groupOf(line) {
      if (line.from === 'you') return 'mine';
      if (line.from === 'services') return 'services';
      for (const task of t.arr(line.tasks)) if (tileOfTask(task)) return tileOfTask(task);
      if (byCost[line.id]) return byCost[line.id];
      const need = line.need && needs.get(line.need);
      return (need && NEED_TILE[need.group]) || 'other';
    }
    function row(line, pane) {
      const est = lineEstimates[line.id] || null;
      let status, amount = line.amount, evidence = line.evidence, billed = line.billed ?? null, source = null, note = '';
      if (line.evidence === 'owned') { status = 'owned'; amount = 0; note = 'You already own'; }
      else if (est?.mine) { status = 'mine'; evidence = 'allowance'; amount = est.amount; billed = est.billed; }
      else if (line.evidence === 'listed' && amount !== null) { status = 'estimate'; source = { label: line.source || '', url: line.sourceUrl || '', checkedOn: line.checkedOn || '', note: '' }; }
      else if (amount !== null) status = 'mine';
      else if (est) { status = 'estimate'; amount = est.amount; source = { label: est.label || '', url: est.sourceUrl || '', checkedOn: est.checkedOn || '', note: est.note || '' }; }
      else status = 'missing';
      if (pane === 'setup' && line.from === 'services' && status !== 'owned') note = 'First time purchase';
      return { id: line.id, label: line.label, amount: amount, status: status, evidence: evidence, note: note, source: source, cadence: line.cadence,
        per: line.per || '', billed: billed,
        neededFor: t.arr(neededFor[line.id]).slice(), addable: !!line.addable,
        remaining: line.partialPayment ? line.remaining : null };
    }
    function board(pane) {
      const verified = money.verified[pane];
      const lines = t.arr(verified.groups).reduce((all, g) => all.concat(g.lines), []).filter(l => l.evidence !== 'skipped');
      const known = new Set(lines.map(l => l.id));
      // Kinds of cost her milestones bring, not added yet.
      t.arr(verified.more || t.obj(money[pane]).more).forEach(m => {
        if (known.has(m.id) || !t.arr(m.tasks).some(tileOfTask)) return;
        const def = kinds.get(m.id) || {};
        lines.push({ id: m.id, label: m.label, from: def.from || 'milestone', cadence: pane === 'setup' ? 'once' : 'monthly', per: def.cadence === 'annual' ? 'year' : 'month', tasks: m.tasks, amount: null, evidence: 'needed', addable: true });
      });
      const rows = lines.map(l => Object.assign(row(l, pane), { group: groupOf(l) }));
      const order = TILES.concat(['services', 'mine', 'other']);
      const groups = order.map(key => {
        const inGroup = rows.filter(r => r.group === key);
        if (!inGroup.length) return null;
        inGroup.forEach(r => { delete r.group; });
        const label = TILES.indexOf(key) >= 0 ? 'From ' + (chapters[key] || key) + ' milestone' : key === 'services' ? 'From Services' : key === 'mine' ? 'Added by you' : pane === 'setup' ? 'Other opening costs' : 'Other monthly bills';
        return { key: key, label: label, total: t.cents(inGroup.reduce((s, r) => s + (r.amount || 0), 0)), estimated: inGroup.filter(r => r.status === 'estimate').length, missing: inGroup.filter(r => r.status === 'missing').length, lines: inGroup };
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
      leavesPerVisit: null, suppliesEstimated: false, even: true, changes: [], defaultPerWeek: 0, split: [] };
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
    const active = out.treatments.filter(r => r.weight > 0);
    const weight = active.reduce((sum, r) => sum + r.weight, 0);
    const average = key => active.reduce((sum, r) => sum + r[key] * r.weight, 0) / weight;
    const costed = active.every(r => r.supplies !== null);
    out.state = costed ? 'ready' : 'incomplete';
    out.suppliesEstimated = active.some(r => r.suppliesStatus === 'estimate');
    const avgPrice = average('price');
    const avgSupplies = costed ? average('supplies') : null;
    const avgLeaves = costed ? avgPrice - avgSupplies : null;
    if (fixed === 0) out.breakEvenPerWeek = 0;
    else if (fixed !== null && avgLeaves > 0) out.breakEvenPerWeek = Math.ceil(fixed / (avgLeaves * WEEKS_PER_MONTH) - 1e-9);
    const herMix = v.mix && !out.even ? Math.round(v.mix.visits / (v.mix.period === 'week' ? 1 : WEEKS_PER_MONTH)) : 0;
    out.defaultPerWeek = Math.min(60, Math.max(1, herMix || (out.breakEvenPerWeek ? out.breakEvenPerWeek + 2 : 10)));
    // No choice yet (null, undefined or empty) is the default, never zero patients.
    const pw = options.perWeek === null || options.perWeek === undefined || options.perWeek === '' ? NaN : Number(options.perWeek);
    out.perWeek = Number.isFinite(pw) && pw >= 0 && pw <= 200 ? Math.round(pw) : out.defaultPerWeek;
    const month = out.perWeek * WEEKS_PER_MONTH;
    out.perMonth = t.cents(month);
    out.hoursPerWeek = Math.round(out.perWeek * average('minutes') / 60 * 10) / 10;
    out.revenue = t.cents(month * avgPrice);
    if (costed) out.leavesPerVisit = t.cents(avgLeaves);
    if (!costed && month > 0) return out;
    out.supplies = month === 0 ? 0 : t.cents(month * avgSupplies);
    out.profit = fixed === null ? null : t.cents(month === 0 ? -fixed : month * avgLeaves - fixed);
    // The donut: where the month's revenue goes. Bills beyond the revenue are not drawn; the headline says so.
    const supplies = Math.min(out.supplies, out.revenue), bills = fixed === null ? 0 : Math.min(fixed, Math.max(0, out.revenue - supplies));
    out.split = [{ key: 'supplies', amount: t.cents(supplies) }, { key: 'bills', amount: t.cents(bills) }, { key: 'profit', amount: t.cents(Math.max(0, out.revenue - supplies - bills)) }];
    return out;
  }

  /* The sandbox's prices and times into My Menu: G.saveProfits(plan, K, profits(...).changes, asOf). A menu she
     had finished is reopened, changed and finished again in one step, so her menu is never left open by Money. */
  function saveProfits(raw, knowledge, changes, asOf) {
    const t = G.tools, list = t.arr(changes).filter(ch => ch && /^off:[1-9][0-9]{0,3}$/.test(ch.id));
    if (!t.isDate(asOf) || !list.length) return raw;
    const locked = !!t.obj(t.obj(raw).vision).menuDoneOn;
    let p = locked ? G.unlockMenu(raw, asOf) : raw;
    list.forEach(ch => {
      const patch = { id: ch.id };
      if (t.own(ch, 'amount') && price(t, ch.amount) !== null) patch.amount = price(t, ch.amount);
      if (t.own(ch, 'minutes') && minutesOf(ch.minutes) !== null) patch.minutes = ch.minutes;
      if (Object.keys(patch).length > 1) p = G.setOffering(p, knowledge, patch, asOf);
    });
    return locked ? G.completeMenu(p, knowledge, asOf) : p;
  }

  G.extend({
    id: 'profits',
    needs: ['ledger', 'visit', 'roadmap'],
    gives: ['money.board'],
    read: read,
    questions: { profits: profits },
    functions: { saveProfits: saveProfits }
  });
});
