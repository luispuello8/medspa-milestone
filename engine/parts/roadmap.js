/* Part: roadmap. Everything she has to do to open, as one list in four tiles, in a recommended order, with the
   waits she does not control named and never predicted.
   Contract: docs/contracts/connected-engine.md, sections 2, 6, 9 and 11.

   WHAT IT GIVES
     guide.roadmap         { items, counts, phases, waiting, complete, empty }
     guide.tiles           the 2x2 grid: Business & Insurance, Space & Room, Digital & POS, Vendors & Supplies
     guide.recommended     her open items in recommended order; the first is "Recommended next"
     guide.completedSteps  the drawer: what is done, and how each was completed
     guide.feasibility     her date against the waits she does not control: planning or dated, and an honest status

   ONE ITEM, ONE ID, EVERYWHERE
     An item is a step ('step:...'), a decision ('dec:...') or a requirement that is also work ('comp:...', such as
     insurance). It keeps the id it always had, so her history is untouched, and it is the same record on Today,
     in its tile, in Service Safety and on her calendar. Completing it is done with the write that already exists:
     G.setStep for a step, G.choose for a decision, G.setComply for a requirement. This part adds no second way.

   WHAT AN ITEM SAYS
     state             'open', 'waiting' (she did her part; someone else has it now), 'done', or 'skipped' (not for her)
     completionSource  'you' (she ticked it), 'foundation' (credited from her questionnaire), 'purchase' (the
                       purchasing ledger shows it happened), 'choice' (a decision made), 'record' (on file)
     tile, group, phase   where it is shown. `phase: 'opening-week'` is a time, not a tile: the item still has one tile
     why               what it makes possible. whyFirst: why it stands where it does in the order
     waitsOn[]         open items that usually come first. With `headsUp`, a warning. NEVER a lock: she may pin anything
     wait              a wait she does not control: { kind, party, note, state, startedOn, toldDays, expectedBy }.
                       `note` tells her who to ask. `toldDays` exists only when SHE typed what they told her
     week              the Monday of the week she put it on her desk. due: a date she chose. Both are hers
     suggestedDue      the engine's suggestion, recalculated whenever her date moves. Never a deadline, never hers
     afterOpening      her date is after her opening day. Her date is kept and the conflict is said, never "fixed"
     costRefs[]        the expenses this item pays for, by id (see the ledger part). One bill can serve several items

   THE RECOMMENDED ORDER
     1. Items with a wait that has not started, and whatever has to happen before them: the clock on those is not hers
     2. Everything else she needs, by when it usually falls
     3. What can wait (optional)
     4. Opening week
     Within that, an item never comes before something it usually follows. In her words: "start it now, because the
     clock on this one is not yours".

   HER DATE (guide.feasibility)
     No date: mode 'planning'. No countdown, no pace, no dates suggested: the order, and what to start first.
     A date: mode 'dated', with status 'reachable', 'tight' or 'not-reachable'. The status comes from how many waits
     have not started against the days left (the two thresholds are knowledge: connect.roadmap.feasibility) or from
     numbers she entered herself. The engine never names an earliest date from a guess: `earliest` and `gapDays`
     exist only when every open wait has the days SHE was told.

   WHAT IT SAVES (plan.ext.roadmap), all optional
     desk:  { '<Monday>': ['<item id>', ...] }   the weeks she planned, in her order. An item is in one week only
     waits: { '<item id>': { startedOn, toldDays } }
     dates: { '<item id>': '<date>' }             a date she chose for a decision or a requirement (a step keeps its
                                                  date where it always has, in plan.steps)

   To extend: a new tile, group or phase is one line in guide.json `connect.roadmap`. A step's tile, why, usual
   order and wait are fields on the step in guide.json. A requirement joins the roadmap by getting a `tile`. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const ITEM_ID = /^(step|dec|comp):[a-z0-9][a-z0-9-]{0,40}$/;
  const WAIT_KINDS = ['approval', 'shipping', 'inspection'];
  const MAX_WEEKS = 26, MAX_PER_WEEK = 12, MAX_TOLD_DAYS = 730;
  const COPY = ['waitTag', 'whyWait', 'whyBefore', 'headsUp', 'waitingOn', 'planning', 'reachable', 'tightOne', 'tightMany', 'past', 'told', 'afterOpening'];
  const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

  const config = (k, t) => t.obj(t.obj(k.connect).roadmap);
  const fill = (text, values) => String(text || '').replace(/\{([a-z]+)\}/g, (_, key) => values[key] === undefined ? '' : String(values[key]));

  /* ---------- her slice ---------- */

  function clean(raw, t) {
    const r = t.obj(raw), out = {}, desk = {}, waits = {}, dates = {}, seen = Object.create(null);
    // The latest week an item appears in is where it is. The writes keep an item in one week; this makes it certain.
    Object.keys(t.obj(r.desk)).filter(week => t.isDate(week) && t.monday(week) === week).sort().reverse().slice(0, MAX_WEEKS).forEach(week => {
      const list = t.arr(r.desk[week]).filter(id => typeof id === 'string' && ITEM_ID.test(id) && !seen[id] && (seen[id] = true)).slice(0, MAX_PER_WEEK);
      if (list.length) desk[week] = list;
    });
    Object.keys(t.obj(r.waits)).slice(0, 80).forEach(id => {
      const w = t.obj(r.waits[id]), kept = {};
      if (!ITEM_ID.test(id)) return;
      if (t.isDate(w.startedOn)) kept.startedOn = w.startedOn;
      if (Number.isInteger(w.toldDays) && w.toldDays >= 1 && w.toldDays <= MAX_TOLD_DAYS) kept.toldDays = w.toldDays;
      if (Object.keys(kept).length) waits[id] = kept;
    });
    Object.keys(t.obj(r.dates)).slice(0, 80).forEach(id => { if (/^(dec|comp):/.test(id) && ITEM_ID.test(id) && t.isDate(r.dates[id])) dates[id] = r.dates[id]; });
    const callbacks = {};
    for (const [id,value] of Object.entries(t.obj(r.callbacks)).slice(0,200)) {
      if (!ITEM_ID.test(id) || !t.isDate(value?.date)) continue;
      callbacks[id]={date:value.date, subject:t.words(value.subject,120)};
      if (/^(trt:)?[a-z][a-z-]{0,40}$/.test(value.service || ''))callbacks[id].service=value.service;
      if (/^s[1-9]$/.test(value.suite || '')) callbacks[id].suite=value.suite;
      if (Number.isInteger(value.attempts) && value.attempts>0) callbacks[id].attempts=Math.min(value.attempts,99);
    }
    if (Object.keys(callbacks).length) out.callbacks=callbacks;
    const history=t.arr(r.replyLog).filter(e=>ITEM_ID.test(e?.id) && t.isDate(e.on) && t.words(e.answer,300))
      .slice(-250).map(e=>({id:e.id,on:e.on,answer:t.words(e.answer,300)}));
    if(history.length) out.replyLog=history;
    if (Object.keys(desk).length) out.desk = desk;
    if (Object.keys(waits).length) out.waits = waits;
    if (Object.keys(dates).length) out.dates = dates;
    return Object.keys(out).length ? out : null;
  }

  /* ---------- knowledge ---------- */

  /* Which area a step belongs to: listed in the area, or reached through one of the area's decisions. */
  function owners(k, t) {
    const area = Object.create(null), order = Object.create(null), decisions = Object.create(null);
    t.arr(k.decisions).forEach(d => { decisions[d.id] = d; });
    t.arr(k.areas).forEach((a, areaAt) => t.arr(a.items).forEach((ref, at) => {
      const place = (id, sub) => { if (area[id] === undefined) { area[id] = a.id; order[id] = areaAt * 10000 + at * 100 + sub; } };
      place(ref, 0);
      const d = decisions[ref]; if (!d) return;
      t.arr(d.options).forEach(o => t.arr(o.steps).forEach((sid, i) => place(sid, i + 1)));
      t.arr(d.otherSteps).forEach((sid, i) => place(sid, i + 1));
    }));
    return { area: area, order: order };
  }

  function validate(k, check, t) {
    const errors = check.errors, cfg = config(k, t), tiles = t.arr(cfg.tiles), tileIds = tiles.map(x => x && x.id);
    if (!tiles.length) { errors.push('roadmap: connect.roadmap.tiles is required'); return; }
    tiles.forEach(x => { if (!x || !t.safeKey(x.id)) errors.push('roadmap: a tile needs an id'); else check.text(x.label, 'tile ' + x.id + ' label', 40); });
    const groupIds = t.arr(cfg.groups).map(g => g && g.id), phaseIds = t.arr(cfg.phases).map(p => p && p.id);
    t.arr(cfg.groups).forEach(g => { if (!g || !t.safeKey(g.id) || tileIds.indexOf(g.tile) < 0) errors.push('roadmap: a group needs an id and a tile'); else check.text(g.label, 'group ' + g.id + ' label', 40); });
    t.arr(cfg.phases).forEach(p => { if (!p || !t.safeKey(p.id)) errors.push('roadmap: a phase needs an id'); else check.text(p.label, 'phase ' + p.id + ' label', 40); });
    const areaIds = t.arr(k.areas).map(a => a.id);
    Object.keys(t.obj(cfg.areaTile)).forEach(a => { if (areaIds.indexOf(a) < 0 || tileIds.indexOf(cfg.areaTile[a]) < 0) errors.push('roadmap: areaTile.' + a + ' is not an area and a tile'); });
    Object.keys(t.obj(cfg.areaGroup)).forEach(a => { if (areaIds.indexOf(a) < 0 || groupIds.indexOf(cfg.areaGroup[a]) < 0) errors.push('roadmap: areaGroup.' + a + ' is not an area and a group'); });
    if (!Number.isInteger(cfg.quickMinutes) || cfg.quickMinutes < 1) errors.push('roadmap: quickMinutes must be a whole number');
    if (!Number.isInteger(cfg.deskSize) || cfg.deskSize < 1) errors.push('roadmap: deskSize must be a whole number');
    const f = t.obj(cfg.feasibility);
    if (!Number.isInteger(f.tightDays) || !Number.isInteger(f.shortDays) || f.shortDays < 1 || f.shortDays >= f.tightDays) errors.push('roadmap: feasibility needs shortDays below tightDays');
    COPY.forEach(key => check.text(t.obj(cfg.copy)[key], 'roadmap copy ' + key, 220));
    if (/—/.test(JSON.stringify(cfg))) errors.push('roadmap: no em dashes in customer copy');

    const own = owners(k, t), known = Object.create(null);
    t.arr(k.steps).forEach(s => { known[s.id] = true; });
    t.arr(k.decisions).forEach(d => { known[d.id] = true; });
    t.arr(k.compliance).forEach(c => { known[c.id] = true; });
    const after = Object.create(null);
    const record = (r, where, needsTile) => {
      const tile = r.tile || t.obj(cfg.areaTile)[own.area[r.id]];
      if (needsTile && tileIds.indexOf(tile) < 0) errors.push(where + ': has no tile. Give it `tile`, or give its area one in connect.roadmap.areaTile');
      if (r.tile !== undefined && tileIds.indexOf(r.tile) < 0) errors.push(where + ': unknown tile');
      if (r.group !== undefined && !t.arr(cfg.groups).some(g => g.id === r.group && g.tile === tile)) errors.push(where + ': its group is not in its tile');
      if (r.phase !== undefined && phaseIds.indexOf(r.phase) < 0) errors.push(where + ': unknown phase');
      if (r.why !== undefined) check.text(r.why, where + ' why', 140);
      after[r.id] = t.arr(r.after);
      t.arr(r.after).forEach(id => { if (!known[id] || id === r.id) errors.push(where + ': `after` names an unknown item'); });
      if (r.wait !== undefined) {
        const w = t.obj(r.wait);
        if (WAIT_KINDS.indexOf(w.kind) < 0) errors.push(where + ': a wait is an approval, shipping or an inspection');
        check.text(w.party, where + ' wait party', 40); check.text(w.note, where + ' wait note', 140);
        // The founder's rule: we name a wait, we never predict it. A number in the note would be a prediction.
        if (/\d/.test(String(w.note))) errors.push(where + ': a wait note never gives a number of days');
      }
      if (/—/.test(JSON.stringify([r.why, r.wait]))) errors.push(where + ': no em dashes in customer copy');
    };
    t.arr(k.steps).forEach(s => { record(s, s.id, true); if (typeof s.why !== 'string') errors.push(s.id + ': a step needs a `why`'); });
    t.arr(k.compliance).forEach(c => { if (c.tile !== undefined || c.after !== undefined || c.wait !== undefined) record(c, c.id, c.tile !== undefined); });
    t.arr(k.decisions).forEach(d => { if (tileIds.indexOf(t.obj(cfg.areaTile)[own.area[d.id]]) < 0) errors.push(d.id + ': its area has no tile'); });
    // "Usually comes after" must not go round in a circle, or the order could never be drawn.
    const state = Object.create(null);
    const visit = id => { if (state[id] === 2) return false; if (state[id] === 1) return true; state[id] = 1; const loop = t.arr(after[id]).some(visit); state[id] = 2; return loop; };
    if (Object.keys(after).some(visit)) errors.push('roadmap: `after` goes round in a circle');
  }

  /* ---------- reading ---------- */

  function read(c, guide, t) {
    const k = c.k, cfg = config(k, t), copy = t.obj(cfg.copy), asOf = c.asOf, progress = c.progress;
    const slice = t.obj(c.ext.roadmap), waitsSaved = t.obj(slice.waits), datesSaved = t.obj(slice.dates);
    const opening = guide.openingDate || '', thisWeek = t.monday(asOf);
    const own = owners(k, t), stepDef = Object.create(null), compDef = Object.create(null), decDef = Object.create(null);
    t.arr(k.steps).forEach(s => { stepDef[s.id] = s; });
    t.arr(k.compliance).forEach(x => { compDef[x.id] = x; });
    t.arr(k.decisions).forEach(d => { decDef[d.id] = d; });
    const tileLabel = Object.create(null); t.arr(cfg.tiles).forEach(x => { tileLabel[x.id] = x.label; });
    const pinned = Object.create(null);
    Object.keys(t.obj(slice.desk)).forEach(week => slice.desk[week].forEach((id, at) => { pinned[id] = { week: week, at: at }; }));
    const areaAt = Object.create(null); t.arr(guide.areas).forEach((a, i) => { areaAt[a.id] = i; });
    const blockerArea = (t.arr(k.areas).find(a => a.blocker && a.blocker === c.answers.blocker) || {}).id || '';

    /* The fields every kind of item shares. `def` is its knowledge record; `base` is what differs by kind. */
    const items = [], byId = Object.create(null);
    const add = (def, base) => {
      const areaId = base.areaId || own.area[def.id] || '', tile = def.tile || t.obj(cfg.areaTile)[areaId] || '';
      const item = Object.assign({ id: def.id, kind: 'step', title: '', how: '', minutes: null, areaId: areaId, tile: tile, tileLabel: tileLabel[tile] || '', group: def.group || t.obj(cfg.areaGroup)[areaId] || '', phase: def.phase || '',
        required: true, state: 'open', done: false, completionSource: '', completedOn: '', why: def.why || '', whyFirst: '', waitsOn: [], headsUp: '', wait: null, quick: false,
        week: '', deskOrder: 0, carried: false, due: '', afterOpening: false, overdue: false, suggestedDue: '', rank: 0, costRefs: [], link: '', linkLabel: '', decisionId: '', who: '',
        // Where it usually falls among the others: days from the start of its track.
        usual: 14, place: own.order[def.id] === undefined ? 990000 : own.order[def.id] }, base);
      if (item.done) item.state = 'done';
      const pin = pinned[item.id];
      if (pin) { item.week = pin.week; item.deskOrder = pin.at; }
      if (def.wait) {
        const saved = t.obj(waitsSaved[item.id]);
        let startedOn = saved.startedOn || '';
        // A shipping wait on a purchase starts the day the order was placed: a fact the purchasing ledger already holds.
        const need = def.assist && def.assist.need;
        if (!startedOn && def.wait.kind === 'shipping' && need && progress.buy[need] && progress.buy[need].orderedOn) startedOn = progress.buy[need].orderedOn;
        const toldDays = saved.toldDays || null;
        item.wait = { kind: def.wait.kind, party: def.wait.party, note: def.wait.note, tag: copy.waitTag, state: item.done ? 'over' : startedOn ? 'waiting' : 'not-started', startedOn: startedOn, toldDays: toldDays,
          expectedBy: startedOn && toldDays ? t.addDays(startedOn, toldDays) : '', label: fill(copy.waitingOn, { party: lower(def.wait.party) }) };
        if (item.state === 'open' && item.wait.state === 'waiting') item.state = 'waiting';
      }
      item.canFollowUp=!!def.wait || item.kind==='paperwork' || ['step:adviser-call','step:biz-register','step:sup-apply','step:room-device','step:fr-cert','step:open-test','step:space-included','step:space-landlord','step:space-review','step:space-zoning','step:sup-terms'].includes(item.id);
      const callback=slice.callbacks?.[item.id];
      if(callback && (!callback.service || c.facts.answers.services?.includes(callback.service) || c.facts.answers.openingVisits?.includes(callback.service)) && item.canFollowUp && item.state!=='skipped') {
        item.followUp=callback;
        item.wait=Object.assign({},item.wait,{state:'waiting',label:'Waiting for a reply'});
        if (!item.done) item.state='waiting';
      }
      items.push(item); byId[item.id] = item;
    };
    t.arr(guide.areas).forEach(a => {
      a.decisions.filter(d => d.id !== 'dec:brand-feel').forEach(d => add(decDef[d.id] || { id: d.id }, { kind: 'decision', title: d.title, how: d.why, why: d.why, areaId: a.id, done: d.status !== 'open', completionSource: d.status === 'made' ? 'choice' : d.status === 'settled' ? 'foundation' : '', completedOn: d.chosen ? d.chosen.date : '', due: datesSaved[d.id] || '',
        // A choice comes before the work that follows from it.
        usual: 0 }));
      a.steps.forEach(s => {
        const def = stepDef[s.id] || { id: s.id }, staged = !!(s.assist && s.assist.stage);
        add(def, { kind: 'step', title: s.title, how: s.how, minutes: s.minutes, areaId: a.id, required: !s.canWait, done: s.done, completionSource: !s.done ? '' : staged ? 'purchase' : s.fromAssessment ? 'foundation' : 'you', completedOn: s.doneOn || '',
          // Her own date, exactly as she gave it. The earlier journey capped it at her opening day; here it is kept.
          due: t.obj(progress.steps[s.id]).due || '', link: s.link, linkLabel: s.linkLabel, decisionId: s.decisionId, who: s.who, usual: typeof def.offsetDays === 'number' ? def.offsetDays : 14 });
      });
    });
    /* Requirements that are also work (insurance, a business license, waste pickup): the same record Service Safety shows. */
    t.arr(guide.comply).forEach(row => {
      const def = compDef[row.id]; if (!def || !def.tile) return;
      add(def, { kind: 'paperwork', title: row.title, how: row.note, why: def.why || row.note, areaId: '', done: row.status === 'onfile', state: row.status === 'na' ? 'skipped' : 'open', completionSource: row.status === 'onfile' ? 'record' : '', due: datesSaved[row.id] || '', link: row.link, linkLabel: row.linkLabel });
    });

    /* What usually comes first, and what each open item is waiting on. */
    const live = i => i.state === 'open' || i.state === 'waiting';
    const afterOf = i => t.arr((stepDef[i.id] || compDef[i.id] || {}).after).map(id => byId[id]).filter(Boolean);
    items.forEach(i => {
      if (!live(i)) return;
      i.waitsOn = afterOf(i).filter(live).map(p => ({ id: p.id, title: p.title, state: p.state }));
      if (i.waitsOn.length) i.headsUp = fill(copy.headsUp, { title: i.waitsOn[0].title });
    });

    /* The order.
       First, every wait that has not started, the one she can start soonest first (fewest things to do before it),
       each behind whatever usually comes before it. `leads[id]` is the wait an item is there for: itself, or the
       wait it has to happen before. Then the rest of what she needs, what can wait, and opening week. */
    const open = items.filter(i => i.state === 'open');
    const usual = (a, b) => a.usual - b.usual || a.place - b.place;
    // What is still open before an item. The walk goes through a step she is waiting on and through a step she has
    // done, so doing things out of order never hides what usually comes first: a choice she has not made stays ahead
    // of the work that follows from it. It stops at a step that does not apply to her.
    const through = p => live(p) || p.state === 'done';
    const before = i => { const seen = Object.create(null), list = []; const walk = x => afterOf(x).filter(through).forEach(p => { if (!seen[p.id]) { seen[p.id] = true; if (p.state === 'open') list.push(p); walk(p); } }); walk(i); return list; };
    const leads = Object.create(null), first = [];
    open.filter(i => i.wait && i.wait.state === 'not-started' && i.required && !i.phase).map(i => ({ item: i, before: before(i) }))
      .sort((a, b) => a.before.length - b.before.length || usual(a.item, b.item))
      .forEach(x => x.before.sort(usual).concat([x.item]).forEach(i => { if (!leads[i.id]) { leads[i.id] = x.item; first.push(i); } }));
    const bucket = i => i.phase ? 3 : !i.required ? 2 : 1;
    const rest = open.filter(i => !leads[i.id]).sort((a, b) => bucket(a) - bucket(b) || (a.areaId === blockerArea ? 0 : 1) - (b.areaId === blockerArea ? 0 : 1) || usual(a, b));
    const sorted = first.concat(rest);
    // Nothing comes before something it usually follows, however many finished steps lie between the two.
    const ranked = [], placed = Object.create(null), left = sorted.slice(), ahead = Object.create(null);
    sorted.forEach(i => { ahead[i.id] = before(i); });
    while (left.length) {
      let at = left.findIndex(i => ahead[i.id].every(p => placed[p.id]));
      if (at < 0) at = 0;
      const next = left.splice(at, 1)[0]; placed[next.id] = true; ranked.push(next);
    }
    if (!opening) {
      const impact = i => ranked.filter(child => ahead[child.id].includes(i));
      const weights = new Map(ranked.map(i => {
        const downstream=impact(i);
        return [i, [Math.max(0,...[i,...downstream].map(x=>x.wait?.toldDays || 0)), downstream.length]];
      }));
      const priority = ranked.slice().sort((a,b) => weights.get(b)[0]-weights.get(a)[0] || weights.get(b)[1]-weights.get(a)[1]);
      const queue=new Set(ranked);
      ranked.length=0;
      while(queue.size) {
        const next=priority.find(i=>queue.has(i) && !ahead[i.id].some(p=>queue.has(p))) || queue.values().next().value;
        ranked.push(next);queue.delete(next);
      }
    }
    ranked.forEach((i, at) => {
      i.rank = at + 1;
      const target = leads[i.id];
      i.whyFirst = target === i ? fill(copy.whyWait, { party: i.wait.party }) : target ? fill(copy.whyBefore, { title: target.title }) : i.why;
      i.quick = i.minutes !== null && i.minutes <= cfg.quickMinutes && !i.wait && !i.waitsOn.length;
    });

    /* Her dates and the engine's suggestions. A suggestion spreads her open work, in order, between today and the week
       before she opens, and puts opening-week steps in her last week. With no date there are no suggestions. */
    const daysLeft = opening ? t.daysBetween(asOf, opening) : null;
    if (opening && daysLeft > 0) {
      const main = ranked.filter(i => i.required && !i.phase), last = ranked.filter(i => i.required && i.phase);
      const span = Math.max(0, daysLeft - 7);
      main.forEach((i, at) => { i.suggestedDue = t.addDays(asOf, Math.round((at + 1) * span / main.length)); });
      const lastSpan = Math.min(6, daysLeft - 1);
      last.forEach((i, at) => { i.suggestedDue = t.addDays(opening, -1 - Math.round((last.length - 1 - at) * lastSpan / Math.max(1, last.length))); });
    }
    items.forEach(i => {
      i.afterOpening = !!opening && !!i.due && i.due > opening;
      i.overdue = i.state === 'open' && ((!!i.due && i.due < asOf) || (!i.due && !!i.week && t.addDays(i.week, 6) < asOf));
      i.carried = live(i) && !!i.week && i.week < thisWeek;
      delete i.usual; delete i.place;
    });

    /* The expenses each item pays for, from the ledger: a line she already has, or a kind of cost she could add. */
    const money = t.obj(guide.money), kinds = t.arr(t.obj(money.setup).more).concat(t.arr(t.obj(money.monthly).more));
    Object.keys(t.obj(money.expenses)).forEach(id => { const l = money.expenses[id]; t.arr(l.tasks).forEach(task => { if (byId[task]) byId[task].costRefs.push({ id: l.id, label: l.label, cadence: l.cadence, amount: l.amount, evidence: l.evidence, state: l.state }); }); });
    kinds.forEach(m => t.arr(m.tasks).forEach(task => { if (byId[task]) byId[task].costRefs.push({ id: m.id, label: m.label, cadence: m.cadence === 'once' ? 'once' : 'monthly', amount: null, evidence: 'needed', state: 'not-added' }); }));

    /* The four tiles. Counts are of required items; what can wait is listed and never holds a tile back. */
    const count = list => { const need = list.filter(i => i.required && i.state !== 'skipped'), done = need.filter(i => i.done).length; return { total: need.length, done: done, open: need.length - done, waiting: need.filter(i => i.state === 'waiting').length, credited: need.filter(i => i.completionSource === 'foundation').length, optional: list.filter(i => !i.required).length }; };
    const show = list => list.slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.state === 'waiting' ? 1 : 0) - (b.state === 'waiting' ? 1 : 0) || a.rank - b.rank).map(i => i.id);
    const stateOf = (n, list) => !n.total ? 'empty' : n.open === 0 ? 'complete' : n.done > 0 || n.waiting > 0 || list.some(i => i.week) ? 'started' : 'open';
    guide.tiles = t.arr(cfg.tiles).map(tile => {
      const mine = items.filter(i => i.tile === tile.id), n = count(mine);
      return Object.assign({ id: tile.id, label: tile.label, state: stateOf(n, mine), percent: n.total ? Math.round((n.done + 0.5*n.waiting) / n.total * 100) : 0, items: show(mine),
        groups: t.arr(cfg.groups).filter(g => g.tile === tile.id).map(g => { const list = mine.filter(i => i.group === g.id); return Object.assign({ id: g.id, label: g.label, items: show(list) }, count(list)); }) }, n);
    });

    const all = count(items);
    guide.roadmap = { items: items, counts: all, complete: all.total > 0 && all.open === 0, empty: all.total === 0,
      phases: t.arr(cfg.phases).map(p => { const list = items.filter(i => i.phase === p.id); return Object.assign({ id: p.id, label: p.label, items: show(list) }, count(list)); }),
      waiting: items.filter(i => i.state === 'waiting').map(i => i.id) };
    guide.roadmap.callbacks=items.filter(i=>i.followUp).sort((a,b)=>a.followUp.date.localeCompare(b.followUp.date) || a.rank-b.rank || a.id.localeCompare(b.id));
    guide.roadmap.replyLog=t.arr(slice.replyLog).map(e=>({...e,title:byId[e.id]?.title || (stepDef[e.id]||compDef[e.id]||decDef[e.id])?.title || e.id}));
    guide.recommended = ranked;
    guide.completedSteps = items.filter(i => i.done).sort((a, b) => (a.completedOn < b.completedOn ? 1 : a.completedOn > b.completedOn ? -1 : 0));

    /* Her date. */
    const waiting = items.filter(i => i.wait && live(i) && i.required), notStarted = waiting.filter(i => i.wait.state === 'not-started');
    const limits = t.obj(cfg.feasibility);
    // An earliest date only from her own numbers: every open wait has the days she was told. Waits run side by side.
    const told = waiting.length > 0 && waiting.every(i => i.wait.toldDays);
    const earliest = told ? waiting.map(i => t.addDays(i.wait.startedOn || asOf, i.wait.toldDays)).sort().pop() : '';
    const f = { mode: opening ? 'dated' : 'planning', openingDate: opening, daysLeft: daysLeft, weeksLeft: daysLeft === null ? null : Math.max(0, Math.ceil(daysLeft / 7)), status: '', reason: '', message: '',
      waiting: waiting.map(i => ({ id: i.id, title: i.title, tile: i.tile, kind: i.wait.kind, party: i.wait.party, note: i.wait.note, state: i.wait.state, startedOn: i.wait.startedOn, toldDays: i.wait.toldDays, expectedBy: i.wait.expectedBy })),
      notStarted: notStarted.length, unknownWaits: waiting.filter(i => !i.wait.toldDays).map(i => i.id), earliest: earliest, gapDays: null };
    if (!opening) f.message = copy.planning;
    else {
      if (earliest) f.gapDays = Math.max(0, t.daysBetween(opening, earliest));
      const started = waiting.length - notStarted.length;
      const waitsMessage = waiting.length === 1 ? copy.tightOne : fill(copy.tightMany, { count: NUMBER_WORDS[waiting.length] || waiting.length, started: started === 0 ? 'none has' : started === 1 ? 'one has' : started + ' have' });
      if (daysLeft < 0) Object.assign(f, { status: 'not-reachable', reason: 'past', message: copy.past });
      else if (earliest && earliest > opening) Object.assign(f, { status: 'not-reachable', reason: 'told', message: fill(copy.told, { date: t.longDate(earliest) }) });
      else if (notStarted.length && daysLeft < limits.shortDays) Object.assign(f, { status: 'not-reachable', reason: 'waits', message: waitsMessage });
      else if (notStarted.length && daysLeft < limits.tightDays) Object.assign(f, { status: 'tight', reason: 'waits', message: waitsMessage });
      else Object.assign(f, { status: 'reachable', message: copy.reachable });
    }
    // Work back from opening through applicable dependencies. Only use the founder's quoted
    // lead times. The result is a latest possible start with known waits, not a promise.
    if (opening && daysLeft >= 0) {
      const remaining = items.filter(i => i.required && live(i));
      const remainingIds = new Set(remaining.map(i => i.id));
      const children = new Map(remaining.map(i => [i.id, []]));
      remaining.forEach(i => afterOf(i).filter(p => remainingIds.has(p.id)).forEach(p => children.get(p.id).push(i)));
      const latest = new Map();
      const latestStart = (i, path) => {
        if (latest.has(i.id)) return latest.get(i.id);
        if (path.has(i.id)) return null;
        const branch = new Set(path).add(i.id);
        const starts = children.get(i.id).map(child => latestStart(child, branch));
        if (starts.includes(null)) return null;
        const finish = [opening, i.due || opening, ...starts].sort()[0];
        const start = t.addDays(finish, -(i.wait?.toldDays || 0));
        latest.set(i.id, start);
        return start;
      };
      remaining.forEach(i => {
        const start = latestStart(i, new Set());
        if (start && start < opening) i.latestStart = start;
      });
      const urgent = remaining.filter(i => i.latestStart && i.state === 'open' && !i.waitsOn.length)
        .sort((a, b) => a.latestStart.localeCompare(b.latestStart) || a.rank - b.rank)[0];
      if (urgent) f.startBy = { id: urgent.id, title: urgent.title, date: urgent.latestStart };
      const slipping = remaining.filter(i => i.latestStart && (i.wait?.startedOn || asOf) > i.latestStart).sort((a,b)=>t.daysBetween(b.latestStart,b.wait?.startedOn || asOf)-t.daysBetween(a.latestStart,a.wait?.startedOn || asOf))[0];
      if (slipping) {
        f.blocker = {id:slipping.id, title:slipping.title, days:t.daysBetween(slipping.latestStart,slipping.wait?.startedOn || asOf)};
      }
      if (slipping && f.status !== 'not-reachable') {
        f.status = 'tight';
        f.reason = 'lead-time';
        f.message = 'The timing you entered for “' + slipping.title + '” puts your opening date at risk.';
      }
    }
    // A known wait must also fit a dependent rehearsal, even without a launch date.
    const rehearsal=byId['step:open-test'];
    if (rehearsal?.due && !rehearsal.done) {
      for (const i of items.filter(i=>i.required && i.wait?.toldDays && (live(i) || i.followUp))) {
        const delivery=t.addDays(i.wait.startedOn || asOf,i.wait.toldDays);
        const days=t.daysBetween(rehearsal.due,delivery);
        if (days>0 && (!f.blocker || days>f.blocker.days) && (i.wait.kind==='shipping' || afterOf(rehearsal).includes(i))) f.blocker={id:i.id,title:i.title,days};
      }
    }
    if (opening) for(const i of guide.roadmap.callbacks.filter(i=>i.done && i.wait?.expectedBy)) {
      const days=t.daysBetween(opening,i.wait.expectedBy);
      if(days>0 && days>(f.blocker?.days || 0))f.blocker={id:i.id,title:i.title,days};
    }
    if(f.blocker && f.status!=='not-reachable'){
      f.status='tight'; f.reason='lead-time';
      f.message='The quoted timing for “'+f.blocker.title+'” leaves a gap of '+f.blocker.days+' days.';
    }
    guide.feasibility = f;
  }
  function lower(text) { const s = String(text || ''); return s.charAt(0).toLowerCase() + s.slice(1); }

  /* ---------- writing ---------- */

  const known = (ctx, id) => typeof id === 'string' && ITEM_ID.test(id) && ['steps', 'decisions', 'compliance'].some(list => ctx.tools.arr(ctx.knowledge[list]).some(x => x.id === id));
  const unpin = (desk, ids) => Object.keys(desk).forEach(week => { desk[week] = desk[week].filter(id => ids.indexOf(id) < 0); if (!desk[week].length) delete desk[week]; });

  const commands = {
    /* Put one item on a week of her desk: G.pinStep(plan, K, itemId, weekOf). `weekOf` is any day of that week.
       An empty week takes it off her desk; the item stays on her roadmap. A pin is a plan, never a lock, and it does
       not start a wait. */
    scheduleCallback(ctx,id,date,subject,service) {
      if(!known(ctx,id) || !ctx.tools.isDate(date))return;
      const prior=ctx.slice.callbacks?.[id] || {};
      const suite=id.startsWith('step:space-') && ctx.plan.spaces.find(s=>s.picked);
      (ctx.slice.callbacks ||= {})[id]={...prior,date,subject:ctx.tools.words(subject,120)};
      if (suite) ctx.slice.callbacks[id].suite=suite.id;
      if(service!==undefined) {
        if(ctx.knowledge.services.concat(ctx.knowledge.treatments).some(s=>s.id===service))ctx.slice.callbacks[id].service=service;
        else delete ctx.slice.callbacks[id].service;
      }
    },
    deferOpeningService(ctx,id,on) {
      const treatment=ctx.knowledge.treatments.find(t=>t.id===id);
      const service=ctx.knowledge.services.find(s=>s.id===id);
      if ((!treatment && !service) || !ctx.tools.isDate(on)) return;
      const moved=treatment?G.setTreatmentIntent(ctx.plan,ctx.knowledge,id,'later',on):G.setIntent(ctx.plan,ctx.knowledge,id,'later',on);
      ctx.plan.menu=moved.menu;
      ctx.plan.log=moved.log;
      for(const [key,cb] of Object.entries(ctx.slice.callbacks || {})) {
        if(cb.service!==id && !(service && ctx.knowledge.treatments.some(t=>t.id===cb.service && t.service===id)))continue;
        delete ctx.slice.callbacks[key];
        if(ctx.slice.waits)delete ctx.slice.waits[key];
        (ctx.slice.replyLog ||= []).push({id:key,on,answer:'Moved '+(treatment || service).name+' after opening. Archived follow-up: '+(cb.subject || key)});
      }
    },
    nudgeCallback(ctx,id,on,date) {
      const saved=ctx.slice.callbacks?.[id];
      if (!saved || !ctx.tools.isDate(on) || !ctx.tools.isDate(date) || date<=on || saved.date>on) return;
      saved.date=date;
      saved.attempts=Math.min((saved.attempts || 0)+1,99);
      (ctx.slice.replyLog ||= []).push({id,on,answer:'Followed up. Check back '+date+'.'});
    },
    recordSuiteTerms(ctx,suiteId,values,on,summary) {
      if(!/^s[1-4]$/.test(suiteId) || !ctx.tools.isDate(on))return;
      const next=G.setSpace(ctx.plan,suiteId,values);
      if(!next.spaces.some(s=>s.id===suiteId))return;
      if(JSON.stringify(next.spaces)===JSON.stringify(ctx.plan.spaces))return;
      const old=ctx.plan.spaces.find(s=>s.picked && s.id!==suiteId);
      if (values.picked && old) {
        next.spaces.find(s=>s.id===old.id).passedOn=on;
        delete next.spaces.find(s=>s.id===suiteId).passedOn;
        for (const [id,cb] of Object.entries(ctx.slice.callbacks || {})) if (cb.suite===old.id) delete ctx.slice.callbacks[id];
        (ctx.slice.replyLog ||= []).push({id:'step:space-included',on,answer:'Passed on '+(old.name || old.id)+'. Prior terms kept for reference.'});
      }
      ctx.plan.spaces=next.spaces;
      (ctx.slice.replyLog ||= []).push({id:'step:space-included',on,answer:ctx.tools.words(summary,300)});
    },
    logCallbackReply(ctx,id,on,answer) {
      if(!known(ctx,id) || !ctx.slice.callbacks?.[id] || !ctx.tools.isDate(on))return;
      const text=ctx.tools.words(answer,300);
      if(!text)return;
      (ctx.slice.replyLog ||= []).push({id,on,answer:text});
      delete ctx.slice.callbacks[id];
    },
    pinStep(ctx, id, weekOf) {
      const t = ctx.tools, desk = ctx.slice.desk || (ctx.slice.desk = {});
      if (!known(ctx, id)) return;
      unpin(desk, [id]);
      if (!t.isDate(weekOf)) return;
      const week = t.monday(weekOf);
      (desk[week] = desk[week] || []).push(id);
    },
    /* "Save My Week": G.saveWeek(plan, K, weekOf, [itemIds]). The whole week is replaced at once, in the order given,
       so a swap, an addition and a removal are one save. An empty list clears the week. */
    saveWeek(ctx, weekOf, ids) {
      const t = ctx.tools, desk = ctx.slice.desk || (ctx.slice.desk = {});
      if (!t.isDate(weekOf)) return;
      const week = t.monday(weekOf), list = t.arr(ids).filter((id, at, all) => known(ctx, id) && all.indexOf(id) === at).slice(0, MAX_PER_WEEK);
      delete desk[week]; unpin(desk, list);
      if (list.length) desk[week] = list;
    },
    /* She did her part and now waits on someone else: G.startWait(plan, K, itemId, asOf). The item moves to
       "Waiting on ...". An empty date takes that back. */
    startWait(ctx, id, on) {
      const waits = ctx.slice.waits || (ctx.slice.waits = {});
      if (!known(ctx, id)) return;
      const w = waits[id] || (waits[id] = {});
      if (ctx.tools.isDate(on)) w.startedOn = on; else delete w.startedOn;
    },
    /* What they told her: G.setWaitDays(plan, K, itemId, 21). The only place a number of days ever comes from.
       An empty value takes it away. */
    setWaitDays(ctx, id, days) {
      const waits = ctx.slice.waits || (ctx.slice.waits = {});
      if (!known(ctx, id)) return;
      const w = waits[id] || (waits[id] = {}), n = typeof days === 'string' && days.trim() !== '' ? Number(days) : days;
      if (Number.isInteger(n) && n >= 1 && n <= MAX_TOLD_DAYS) w.toldDays = n; else delete w.toldDays;
    },
    /* A date she chose for an item: G.dateStep(plan, K, itemId, date). An empty date takes it away. Her date is kept
       as she gave it, also when it falls after her opening day. A step's date lives where it always has. */
    dateStep(ctx, id, date) {
      const t = ctx.tools, ok = t.isDate(date);
      if (!known(ctx, id)) return;
      if (id.indexOf('step:') === 0) {
        const s = ctx.plan.steps[id] || {};
        if (ok) s.due = date; else delete s.due;
        if (Object.keys(s).length) ctx.plan.steps[id] = s; else delete ctx.plan.steps[id];
        return;
      }
      const dates = ctx.slice.dates || (ctx.slice.dates = {});
      if (ok) dates[id] = date; else delete dates[id];
    }
  };

  G.extend({
    id: 'roadmap',
    needs: ['ledger'],
    gives: ['roadmap', 'tiles', 'recommended', 'completedSteps', 'feasibility'],
    share(slice) {
      const shared={...slice}; delete shared.replyLog;
      if(shared.callbacks) shared.callbacks=Object.fromEntries(Object.entries(shared.callbacks).map(([id,c])=>[id,{date:c.date}]));
      return shared;
    },
    clean: clean, validate: validate, read: read, commands: commands
  });
});
