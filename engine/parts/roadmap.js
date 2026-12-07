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
     callbacks: { '<item id>' or '<item id>@<target>': { date, subject } }
                                                  an answer she is owed, and the day she will chase it. One per task and
                                                  party: Suite A and Suite B are two callbacks. Since FORMAT 9
     replyLog: [{ id, target, on, answer, kind }] what she heard back, in order, never rewritten. kind 'terms' is a
                                                  suite's terms she saved. Since FORMAT 9. Stays on her device (share)

   FOLLOW-UPS ON AN ITEM
     canFollowUp       the task waits on someone's answer: a wait in knowledge, or one of FOLLOW_UP
     targets[]         who she can ask, { id, label }: her suites, the insurers for that cover, the skincare brands she
                       picked, the devices on her menu she does not own yet
     credited[]        what she already has, so it is not asked about (a device she owns)
     followUps[]       { key, target, targetLabel, date, subject, overdue }, soonest first. followUp: the first
     Scheduling ("+ This week"), a follow-up, a reply and completion are four separate records. A reply closes its
     own follow-up only; the task is complete when she ticks it, as before.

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

  /* Follow-ups. One follow-up is one open question to one party: a task, and (when there is more than one party to
     ask) which one. Its key is the task id, or "<task id>@<target>": 'step:space-landlord@s1' and
     'step:space-landlord@s2' are two callbacks that never touch each other. A target is a suite ('s1'), an insurer
     ('ins:cmf'), a supplier ('brand:circadia') or a device ('need:hydro'); `targets` on an item lists hers. */
  const TARGET = /^[A-Za-z0-9:_-]{1,40}$/;
  const FOLLOW_UP = ['step:space-included', 'step:space-landlord', 'step:space-review', 'step:space-zoning', 'step:sup-terms', 'step:room-device'];
  const MAX_CALLBACKS = 200, MAX_REPLIES = 250;
  const keyOf = (id, target) => target ? id + '@' + target : id;
  const splitKey = key => { const at = String(key).indexOf('@'); return at < 0 ? { id: String(key), target: '' } : { id: key.slice(0, at), target: key.slice(at + 1) }; };
  const goodKey = key => { const k = splitKey(key); return ITEM_ID.test(k.id) && (!k.target || TARGET.test(k.target)); };
  const goodTarget = target => target === undefined || target === null || target === '' || (typeof target === 'string' && TARGET.test(target));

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
    // Follow-ups: { '<task id>' or '<task id>@<target>': { date, subject } }. The subject is her own words.
    const callbacks = {};
    Object.keys(t.obj(r.callbacks)).slice(0, MAX_CALLBACKS).forEach(key => {
      const value = t.obj(r.callbacks[key]);
      if (!goodKey(key) || !t.isDate(value.date)) return;
      const kept = { date: value.date }, subject = t.words(value.subject, 120);
      if (subject) kept.subject = subject;
      callbacks[key] = kept;
    });
    if (Object.keys(callbacks).length) out.callbacks = callbacks;
    // What she heard back, in the order she heard it. Never rewritten: a correction is a new, later entry.
    const history = t.arr(r.replyLog).filter(e => e && ITEM_ID.test(e.id) && t.isDate(e.on) && t.words(e.answer, 300) && goodTarget(e.target))
      .slice(-MAX_REPLIES).map(e => { const x = { id: e.id, on: e.on, answer: t.words(e.answer, 300) }; if (e.target) x.target = e.target; if (e.kind === 'terms') x.kind = 'terms'; return x; });
    if (history.length) out.replyLog = history;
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

    /* Who she can ask, for the tasks with more than one party: from her suites, her opening menu and her profile.
       Something she already owns is credited, not asked about. */
    const targetsFor = id => {
      if (/^step:space-/.test(id)) return t.arr(t.obj(guide.spaces).items).map((sp, i) => ({ id: sp.id, label: sp.name || 'Space ' + (i + 1), picked: !!sp.picked }));
      if (/^comp:.*-liability$/.test(id)) {
        // The insurers and brokers for her role (guide.insurers is already chosen by her profile), for this cover.
        const kinds = id === 'comp:pro-liability' ? ['professional_liability', 'membership_with_insurance', 'both', 'broker'] : ['both', 'broker'];
        const kindOf = Object.create(null); t.arr(k.insurers).forEach(x => { if (x) kindOf[x.id] = x.kind; });
        const hers = t.arr(guide.insurers).filter(x => x && TARGET.test(x.id)), fit = hers.filter(x => kinds.indexOf(kindOf[x.id]) >= 0);
        return (fit.length ? fit : hers).map(x => ({ id: x.id, label: x.name + (kindOf[x.id] === 'broker' ? ' (broker)' : '') }));
      }
      if (id === 'step:sup-apply' || id === 'step:sup-terms') {
        const picked = Object.create(null);
        Object.keys(t.obj(progress.prefer)).forEach(key => t.arr(progress.prefer[key].brands).forEach(b => { picked[b] = true; }));
        return t.arr(k.brands).filter(b => b && picked[b.id] && b.kind === 'skincare' && TARGET.test(b.id)).map(b => ({ id: b.id, label: b.name }));
      }
      if (id === 'step:room-device') return t.arr(t.obj(guide.shop).needs).filter(n => n.group === 'devices' && ['owned', 'received', 'dropped'].indexOf(n.state) < 0)
        .map(n => ({ id: 'need:' + n.id, label: n.title }));
      return [];
    };
    const credited = id => id !== 'step:room-device' ? [] : t.arr(t.obj(guide.shop).needs).filter(n => n.group === 'devices' && (n.state === 'owned' || n.state === 'received')).map(n => n.title);
    const savedCallbacks = Object.keys(t.obj(slice.callbacks)).map(key => Object.assign({ key: key }, splitKey(key), slice.callbacks[key]));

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
      /* Follow-ups on this task, one per party she is waiting on, earliest first. `followUp` is the earliest. A
         follow-up records an answer she is owed; it is not a week on her desk and it does not complete anything. */
      item.canFollowUp = !!def.wait || FOLLOW_UP.indexOf(item.id) >= 0;
      item.targets = item.canFollowUp ? targetsFor(item.id) : [];
      item.credited = item.canFollowUp ? credited(item.id) : [];
      item.followUps = []; item.followUp = null;
      if (item.canFollowUp && !item.done && item.state !== 'skipped') {
        item.followUps = savedCallbacks.filter(cb => cb.id === item.id).map(cb => {
          const to = item.targets.find(x => x.id === cb.target);
          return { key: cb.key, target: cb.target, targetLabel: to ? to.label : '', date: cb.date, subject: cb.subject || '', overdue: cb.date < asOf };
        }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1));
        if (item.followUps.length) {
          item.followUp = item.followUps[0];
          item.wait = Object.assign({}, item.wait, { state: 'waiting', label: item.followUps.length > 1 ? 'Waiting for ' + item.followUps.length + ' replies' : 'Waiting for a reply' });
          item.state = 'waiting';
        }
      }
      items.push(item); byId[item.id] = item;
    };
    t.arr(guide.areas).forEach(a => {
      a.decisions.forEach(d => add(decDef[d.id] || { id: d.id }, { kind: 'decision', title: d.title, how: d.why, why: d.why, areaId: a.id, done: d.status !== 'open', completionSource: d.status === 'made' ? 'choice' : d.status === 'settled' ? 'foundation' : '', completedOn: d.chosen ? d.chosen.date : '', due: datesSaved[d.id] || '',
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
      return Object.assign({ id: tile.id, label: tile.label, state: stateOf(n, mine), percent: n.total ? Math.round(n.done / n.total * 100) : 0, items: show(mine),
        groups: t.arr(cfg.groups).filter(g => g.tile === tile.id).map(g => { const list = mine.filter(i => i.group === g.id); return Object.assign({ id: g.id, label: g.label, items: show(list) }, count(list)); }) }, n);
    });

    const all = count(items);
    guide.roadmap = { items: items, counts: all, complete: all.total > 0 && all.open === 0, empty: all.total === 0,
      phases: t.arr(cfg.phases).map(p => { const list = items.filter(i => i.phase === p.id); return Object.assign({ id: p.id, label: p.label, items: show(list) }, count(list)); }),
      waiting: items.filter(i => i.state === 'waiting').map(i => i.id) };
    /* Every open follow-up, one row per party, soonest first: what Today brings back when it is due. A row carries
       the task's id and its own key, so a tap lands on the same record. */
    guide.roadmap.callbacks = [];
    items.forEach(i => i.followUps.forEach(f => guide.roadmap.callbacks.push(Object.assign({ id: i.id, title: i.title, tile: i.tile, tileLabel: i.tileLabel, due: i.due, week: i.week }, f))));
    guide.roadmap.callbacks.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1));
    /* What she heard back, newest first, with the task's title and the party's name. */
    const nameOf = (id, target) => { const it = byId[id]; const to = it && t.arr(it.targets).find(x => x.id === target); return to ? to.label : ''; };
    guide.roadmap.replyLog = t.arr(slice.replyLog).map((e, at) => Object.assign({ at: at, target: '', kind: 'reply' }, e, { title: (byId[e.id] || stepDef[e.id] || compDef[e.id] || decDef[e.id] || {}).title || e.id, targetLabel: nameOf(e.id, e.target) }))
      .sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : b.at - a.at));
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
    /* A follow-up: G.scheduleCallback(plan, K, taskId, date, subject, target). The same task and target again
       moves that one follow-up; another target is another follow-up. `target` is optional. */
    scheduleCallback(ctx, id, date, subject, target) {
      const t = ctx.tools;
      if (!known(ctx, id) || !t.isDate(date) || !goodTarget(target) || (FOLLOW_UP.indexOf(id) < 0 && !t.arr(ctx.knowledge.steps).concat(t.arr(ctx.knowledge.compliance)).some(x => x.id === id && x.wait))) return;
      const callbacks = ctx.slice.callbacks || (ctx.slice.callbacks = {}), key = keyOf(id, target);
      if (!callbacks[key] && Object.keys(callbacks).length >= MAX_CALLBACKS) return;
      const kept = { date: date }, words = t.words(subject, 120);
      if (words) kept.subject = words;
      callbacks[key] = kept;
    },
    /* Take one follow-up off without a reply (she no longer needs that answer). The others stay. */
    clearCallback(ctx, id, target) {
      if (!ctx.slice.callbacks || !goodTarget(target)) return;
      delete ctx.slice.callbacks[keyOf(id, target)];
      if (!Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks;
    },
    /* What the person said: G.logCallbackReply(plan, K, taskId, on, answer, target). It closes that one follow-up
       and keeps the answer in her log. It does not complete the task: that stays her tick. */
    logCallbackReply(ctx, id, on, answer, target) {
      const t = ctx.tools, key = keyOf(id, target);
      if (!known(ctx, id) || !goodTarget(target) || !t.isDate(on)) return;
      const text = t.words(answer, 300);
      if (!text) return;
      const entry = { id: id, on: on, answer: text };
      if (target) entry.target = target;
      const log = ctx.slice.replyLog || (ctx.slice.replyLog = []);
      // A second tap on Save is not a second reply.
      const last = log.filter(e => e.id === id && (e.target || '') === (target || '')).pop();
      if (!last || last.on !== on || last.answer !== text) { log.push(entry); if (log.length > MAX_REPLIES) log.splice(0, log.length - MAX_REPLIES); }
      if (ctx.slice.callbacks) { delete ctx.slice.callbacks[key]; if (!Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks; }
    },
    /* A suite's terms as the landlord gave them: G.recordSuiteTerms(plan, K, suiteId, values, on, summary). Saved on
       the suite (G.setSpace) and dated in her log. Saving the same terms twice changes nothing. */
    recordSuiteTerms(ctx, suiteId, values, on, summary) {
      const t = ctx.tools;
      if (!/^s[1-4]$/.test(suiteId) || !t.isDate(on)) return;
      const next = G.setSpace(ctx.plan, suiteId, values);
      if (!next.spaces.some(s => s.id === suiteId)) return;
      if (JSON.stringify(next.spaces) === JSON.stringify(ctx.plan.spaces)) return;
      ctx.plan.spaces = next.spaces;
      const text = t.words(summary, 300);
      if (!text) return;
      const log = ctx.slice.replyLog || (ctx.slice.replyLog = []);
      log.push({ id: 'step:space-included', on: on, answer: text, target: suiteId, kind: 'terms' }); if (log.length > MAX_REPLIES) log.splice(0, log.length - MAX_REPLIES);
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
      // What leaves her device: the dates of her follow-ups, never what she asked, who she asked or what they said.
      // The key stays: a target is an id ('s1', 'ins:cmf'), never a suite's name, so the same follow-ups come back.
      const shared = Object.assign({}, slice); delete shared.replyLog;
      if (shared.callbacks) {
        const dates = {};
        Object.keys(shared.callbacks).forEach(key => { dates[key] = { date: shared.callbacks[key].date }; });
        shared.callbacks = dates;
      }
      return shared;
    },
    clean: clean, validate: validate, read: read, commands: commands
  });
});
