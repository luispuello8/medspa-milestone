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
                       purchasing ledger shows it happened), 'choice' (a decision made), 'record' (on file),
                       'inventory' (her opening list shows it happened), 'menu' (her menu already answers it;
                       `answeredBy` then says how, in words for a screen), 'records' (the step that checks her
                       records: every one is on file or set aside, so it completed itself), 'suppliers' (the first
                       supplier account step: a supplier she marked Yes on My Suite; `answeredBy` names them)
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
     callbacks may also be about ONE question of a task (Sprint 2, FORMAT 10): '<item id>#<question>@<target>', e.g.
                                                  'step:space-included#sink@s1'. Logging its reply closes only that one.
     replyLog: [{ id, target, question, on, answer, kind }] what she heard back, in order, never rewritten. kind 'terms' is a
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
  const COPY = ['waitTag', 'whyWait', 'whyBefore', 'headsUp', 'waitingOn', 'planning', 'reachable', 'tightOne', 'tightMany', 'past', 'told', 'afterOpening', 'expired'];
  const NUMBER_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

  /* Follow-ups. One follow-up is one open question to one party: a task, and (when there is more than one party to
     ask) which one. Its key is the task id, or "<task id>@<target>": 'step:space-landlord@s1' and
     'step:space-landlord@s2' are two callbacks that never touch each other. A target is a suite ('s1'), an insurer
     ('ins:cmf'), a supplier ('brand:circadia') or a device ('need:hydro'); `targets` on an item lists hers. */
  const TARGET = /^[A-Za-z0-9:_-]{1,40}$/;
  // ChatGPT (Sprint 2 branch): every paperwork record and these steps can wait on someone's answer too.
  const FOLLOW_UP = ['step:space-included', 'step:space-landlord', 'step:space-review', 'step:space-zoning', 'step:sup-terms', 'step:room-device',
    'step:adviser-call', 'step:biz-register', 'step:sup-apply', 'step:fr-cert', 'step:open-test',
    // Build 285: she may be waiting on a board, an insurer or an adviser for this answer. A follow-up date moves Today on.
    'dec:medical-oversight'];
  const MAX_CALLBACKS = 200, MAX_REPLIES = 250;
  /* Build 178: her account with each supplier (My Suite › Suppliers) is the answer to one question of the first supplier
     account step, per supplier: 'step:sup-apply#account@brand:circadia'. See G.setSupplierAccount. */
  const SUPPLY = 'step:sup-apply', ACCOUNT = 'account', ACCOUNT_LABEL = 'Account open?';
  const QUESTION = /^[a-z][a-z0-9-]{0,65}$/;
  const keyOf = (id, target, question) => id + (question ? '#' + question : '') + (target ? '@' + target : '');
  const splitKey = key => {
    const s = String(key), at = s.indexOf('@'), head = at < 0 ? s : s.slice(0, at), hash = head.indexOf('#');
    return { id: hash < 0 ? head : head.slice(0, hash), question: hash < 0 ? '' : head.slice(hash + 1), target: at < 0 ? '' : s.slice(at + 1) };
  };
  const goodKey = key => { const k = splitKey(key); return ITEM_ID.test(k.id) && (!k.question || QUESTION.test(k.question)) && (!k.target || TARGET.test(k.target)); };
  const goodQuestion = q => q === undefined || q === null || q === '' || (typeof q === 'string' && QUESTION.test(q));
  const goodTarget = target => target === undefined || target === null || target === '' || (typeof target === 'string' && TARGET.test(target));

  const specializedTasks = new Set(['step:space-included','step:biz-name','step:sup-list','step:room-own']);
  function hasMilestoneQuestions(id) {
    return typeof id === 'string' && ITEM_ID.test(id) && !id.startsWith('dec:') && !specializedTasks.has(id);
  }

  function milestoneItem(g,id) {
    return g.roadmap.items.find(i=>i.id===id) || g.roadmap.records?.find(i=>i.id===id);
  }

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
      // The service that depends on the answer (PR 76): moving that service after opening archives the follow-up.
      if (typeof value.service === 'string' && /^(trt:)?[a-z][a-z-]{0,40}$/.test(value.service)) kept.service = value.service;
      // A follow-up kept before parties existed remembers the suite it was set for (PR 76).
      if (typeof value.suite === 'string' && /^s[1-9]$/.test(value.suite)) kept.suite = value.suite;
      // How many times she followed up with no answer ("Followed up" moves the same follow-up; it earns nothing).
      if (Number.isInteger(value.attempts) && value.attempts > 0) kept.attempts = Math.min(value.attempts, 99);
      callbacks[key] = kept;
    });
    if (Object.keys(callbacks).length) out.callbacks = callbacks;
    // What she heard back, in the order she heard it. Never rewritten: a correction is a new, later entry.
    const history = t.arr(r.replyLog).filter(e => e && ITEM_ID.test(e.id) && t.isDate(e.on) && t.words(e.answer, 300) && goodTarget(e.target))
      .slice(-MAX_REPLIES).map(e => { const x = { id: e.id, on: e.on, answer: t.words(e.answer, 300) }; if (e.target) x.target = e.target; if (typeof e.question === 'string' && QUESTION.test(e.question)) x.question = e.question; if (e.kind === 'terms') x.kind = 'terms'; return x; });
    if (history.length) out.replyLog = history;
    const answers = {};
    for (const [key,value] of Object.entries(t.obj(r.questionAnswers))) {
      const {id,question} = splitKey(key), entry = t.obj(value);
      if (!goodKey(key) || !question || !hasMilestoneQuestions(id) || !t.isDate(entry.on)) continue;
      const label = t.words(entry.label,240), answer = t.words(entry.answer,300);
      if (!label || !['answered','confirm'].includes(entry.state) || (entry.state==='answered' && !answer)) continue;
      answers[key] = {label, state:entry.state, on:entry.on};
      if (answer) answers[key].answer = answer;
      if (entry.party) answers[key].party = t.words(entry.party,100);
    }
    if (Object.keys(answers).length) out.questionAnswers = answers;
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
    // The step that checks her records completes itself (Build 146). It is named here, so the rule is not tied to an id in code.
    if (cfg.recordsStep !== undefined && !t.arr(k.steps).some(s => s.id === cfg.recordsStep)) errors.push('roadmap: recordsStep is not a step');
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
    t.arr(k.decisions).forEach(d => {
      if (tileIds.indexOf(t.obj(cfg.areaTile)[own.area[d.id]]) < 0) errors.push(d.id + ': its area has no tile');
      // 1.8.59: a choice may name what usually comes first (`after`), like a step.
      if (d.after !== undefined) { after[d.id] = t.arr(d.after); t.arr(d.after).forEach(id => { if (!known[id] || id === d.id) errors.push(d.id + ': `after` names an unknown item'); }); }
    });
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
    const onMenu = service => !service || t.arr(t.obj(c.facts.answers).services).indexOf(service) >= 0 || t.arr(t.obj(c.facts.answers).openingVisits).indexOf(service) >= 0;
    const savedCallbacks = Object.keys(t.obj(slice.callbacks)).map(key => Object.assign({ key: key }, splitKey(key), slice.callbacks[key]));

    /* The fields every kind of item shares. `def` is its knowledge record; `base` is what differs by kind. */
    const items = [], records = [], byId = Object.create(null);
    const add = (def, base, destination = items) => {
      const areaId = base.areaId || own.area[def.id] || '', tile = def.tile || t.obj(cfg.areaTile)[areaId] || '';
      const item = Object.assign({ id: def.id, kind: 'step', title: '', how: '', minutes: null, areaId: areaId, tile: tile, tileLabel: tileLabel[tile] || '', group: def.group || t.obj(cfg.areaGroup)[areaId] || '', phase: def.phase || '',
        required: true, state: 'open', done: false, expired: false, completionSource: '', completedOn: '', why: def.why || '', whyFirst: '', waitsOn: [], headsUp: '', wait: null, quick: false,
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
        item.wait = { kind: def.wait.kind, party: def.wait.party, note: def.wait.note, tag: copy.waitTag, state: item.done || item.expired ? 'over' : startedOn ? 'waiting' : 'not-started', startedOn: startedOn, toldDays: toldDays,
          expectedBy: startedOn && toldDays ? t.addDays(startedOn, toldDays) : '', label: fill(copy.waitingOn, { party: lower(def.wait.party) }) };
        if (item.state === 'open' && item.wait.state === 'waiting') item.state = 'waiting';
      }
      /* Follow-ups on this task, one per party she is waiting on, earliest first. `followUp` is the earliest. A
         follow-up records an answer she is owed; it is not a week on her desk and it does not complete anything. */
      item.canFollowUp = !!def.wait || item.kind === 'paperwork' || FOLLOW_UP.indexOf(item.id) >= 0;
      item.targets = item.canFollowUp ? targetsFor(item.id) : [];
      item.credited = item.canFollowUp ? credited(item.id) : [];
      item.followUps = []; item.followUp = null;
      // A follow-up tied to a service shows only while that service is on her opening menu. A follow-up stays on a
      // finished task (an order placed, its delivery still owed) until she logs the reply; it never reopens the task.
      if ((item.canFollowUp || hasMilestoneQuestions(item.id)) && item.state !== 'skipped') {
        item.followUps = savedCallbacks.filter(cb => cb.id === item.id && onMenu(cb.service)).map(cb => {
          const to = item.targets.find(x => x.id === (cb.target || cb.suite));
          return { key: cb.key, target: cb.target, question: cb.question || '', targetLabel: to ? to.label : '', date: cb.date, subject: cb.subject || '', service: cb.service || '', attempts: cb.attempts || 0, overdue: cb.date < asOf };
        }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1));
        if (item.followUps.length) {
          item.followUp = item.followUps[0];
          if (!item.done) {
            item.wait = Object.assign({}, item.wait, { state: 'waiting', label: item.followUps.length > 1 ? 'Waiting for ' + item.followUps.length + ' replies' : 'Waiting for a reply' });
            item.state = 'waiting';
          }
        }
      }
      destination.push(item); byId[item.id] = item;
    };
    /* Build 128: her menu already names the skincare products she opens with, when a treatment on it uses them. The
       question that asks which line she will start with, and the step that asks her to list her first products, are
       answered by it: she is never asked twice. Read from her menu each time and never saved, so taking the products
       off her menu brings both back. She can still open the question and record a line; her own answer stands.
       Build 132: only a treatment she opens with counts. One she is Considering or keeping For later answers nothing. */
    const skinServices = new Set(t.arr(t.obj(guide.vision).services).filter(s => s.group === 'skincare').map(s => s.id)), menuSkincare = [];
    t.arr(t.obj(guide.vision).offerings).forEach(o => { if (o.opening && skinServices.has(o.service)) t.arr(o.uses).forEach(u => {
      if (u.kind === 'product' && !u.missing && !u.unavailable && !menuSkincare.some(x => x.id === u.id)) menuSkincare.push(u); }); });
    const menuLines = menuSkincare.map(u => u.brandName).filter((name, i, all) => name && all.indexOf(name) === i);
    const menuCount = menuSkincare.length + (menuSkincare.length === 1 ? ' product' : ' products');
    const menuAnswers = !menuSkincare.length ? {} : { 'dec:skincare': 'On your menu: ' + (menuLines.length ? menuLines.join(', ') : menuCount), 'step:sup-list': 'On your menu: ' + menuCount };
    /* Build 178: a supplier she marked Yes (account open) on My Suite › Suppliers means she has her first supplier
       account. Read from her answers each time and never saved: marking it No again opens the step again. Her own
       tick, if she made one, still stands. */
    const accountAnswers = t.obj(slice.questionAnswers), accountsOpen = Object.keys(accountAnswers)
      .filter(key => key.indexOf(SUPPLY + '#' + ACCOUNT + '@') === 0 && accountAnswers[key].state === 'answered' && accountAnswers[key].answer === 'Yes')
      .map(key => accountAnswers[key].party || splitKey(key).target);
    const recordRows = t.arr(guide.comply), recordsSettled = recordRows.length > 0 && recordRows.every(r => r.status === 'na' || (r.status === 'onfile' && !r.expired));
    t.arr(guide.areas).forEach(a => {
      // The look of her brand is chosen in Candle 01 Vision, not as a launch task (the founder, Ember brief).
      a.decisions.filter(d => d.id !== 'dec:brand-feel').forEach(d => {
        const byMenu = d.status === 'open' && menuAnswers[d.id] || '';
        add(decDef[d.id] || { id: d.id }, { kind: 'decision', title: d.title, how: d.why, why: d.why, areaId: a.id, done: d.status !== 'open' || !!byMenu, completionSource: byMenu ? 'menu' : d.status === 'made' ? 'choice' : d.status === 'settled' ? 'foundation' : '', completedOn: d.chosen ? d.chosen.date : '', due: datesSaved[d.id] || '',
          ...(byMenu ? { answeredBy: byMenu } : {}),
          // A choice comes before the work that follows from it.
          usual: 0 });
      });
      a.steps.forEach(s => {
        const def = stepDef[s.id] || { id: s.id }, staged = !!(s.assist && s.assist.stage);
        /* Build 250: an opening order whose products are all on her shelf, with no budget, quote or order of hers on it,
           has nothing left to buy: it does not hold "Place your first order" open. Every other order counts like a product. */
        const records=guide.openingInventory?.records || {}, orderOf=new Map((guide.openingOrders || []).map(o=>[o.id,o]));
        const needed=i=>{const o=orderOf.get(i.id);return !o || !o.products.length || o.budget!==null || o.quote!==null || o.manual || o.products.some(x=>!x.owned && !x.separate && records[x.id]?.whereStatus==='still_need');};
        const products=Object.values(records).filter(i=>i.group==='products' && needed(i));
        // Engine 1.8.55 (audit E-82): a product in an opening order she placed is ordered, whatever its own row says.
        const inPlaced=new Set((guide.openingOrders || []).filter(o=>o.placed).flatMap(o=>o.products.filter(x=>!x.owned && !x.separate).map(x=>x.id)));
        const inventoryDone=(s.id==='step:sup-order' && products.length>0 && products.every(i=>i.whereStatus!=='still_need' || inPlaced.has(i.id))) ||
          (s.id==='step:sup-receive' && products.some(i=>i.receivedOn)) ||
          // The terms are in once a brand order has the supplier's total (a quote, a payment in full or the order itself).
          (s.id==='step:sup-terms' && (guide.openingOrders || []).some(o=>!o.coveredBy && (o.quote!==null || o.paidInFull!==null || o.placed)));
        const byMenu = !s.done && !inventoryDone && menuAnswers[s.id] || '';
        /* Build 146: the step that checks her records has nothing of its own to do. It is done when every record
           she has is on file (and not expired) or set aside, and open again the moment one of them is not. Read
           from her records each time and never saved. Her own tick, if she made one, still stands. */
        const byRecords = !s.done && !inventoryDone && !byMenu && s.id === cfg.recordsStep && recordsSettled;
        const byAccount = !s.done && !inventoryDone && !byMenu && !byRecords && s.id === SUPPLY && accountsOpen.length > 0;
        add(def, { kind: 'step', title: s.title, how: s.how, minutes: s.minutes, areaId: a.id, required: !s.canWait, done: s.done || inventoryDone || !!byMenu || byRecords || byAccount, completionSource: inventoryDone?'inventory':byMenu ? 'menu' : byRecords ? 'records' : byAccount ? 'suppliers' : !s.done ? '' : staged ? 'purchase' : s.fromAssessment ? 'foundation' : 'you', completedOn: s.doneOn || '',
          ...(byMenu ? { answeredBy: byMenu } : byAccount ? { answeredBy: 'Account open: ' + accountsOpen.join(', ') } : {}),
          // Her own date, exactly as she gave it. The earlier journey capped it at her opening day; here it is kept.
          due: t.obj(progress.steps[s.id]).due || '', link: s.link, linkLabel: s.linkLabel, decisionId: s.decisionId, who: s.who, usual: typeof def.offsetDays === 'number' ? def.offsetDays : 14 });
      });
    });
    /* Requirements that are also work (insurance, a business license, waste pickup): the same record Service Safety shows.
       1.8.59: a record on file whose renewal date has passed is open again here, exactly as Service Safety and the
       records summary already read it. `expired` marks it; the wait of its first application is over. */
    const lapsed = row => row.status === 'onfile' && !!row.expired;
    t.arr(guide.comply).forEach(row => {
      const def = compDef[row.id]; if (!def) return;
      add(def, { kind: 'paperwork', tileLabel:tileLabel[def.tile] || 'Practice records', title: row.title, how: lapsed(row) ? copy.expired : row.note, why: def.why || row.note, areaId: '', done: row.status === 'onfile' && !row.expired, expired: lapsed(row), state: row.status === 'na' ? 'skipped' : 'open', completionSource: row.status === 'onfile' && !row.expired ? 'record' : '', due: datesSaved[row.id] || '', link: row.link, linkLabel: row.linkLabel }, def.tile ? items : records);
    });

    /* What usually comes first, and what each open item is waiting on. */
    const live = i => i.state === 'open' || i.state === 'waiting';
    // A lapsed record waits on nothing: what came before it happened long ago.
    const afterOf = i => i.expired ? [] : t.arr((stepDef[i.id] || compDef[i.id] || decDef[i.id] || {}).after).map(id => byId[id]).filter(Boolean);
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
    const renewFirst = open.filter(i => i.expired);
    const rest = open.filter(i => !leads[i.id] && !i.expired).sort((a, b) => bucket(a) - bucket(b) || (a.areaId === blockerArea ? 0 : 1) - (b.areaId === blockerArea ? 0 : 1) || usual(a, b));
    const sorted = renewFirst.concat(first.filter(i => !i.expired), rest);
    // Nothing comes before something it usually follows, however many finished steps lie between the two.
    const ranked = [], placed = Object.create(null), left = sorted.slice(), ahead = Object.create(null);
    sorted.forEach(i => { ahead[i.id] = before(i); });
    while (left.length) {
      let at = left.findIndex(i => ahead[i.id].every(p => placed[p.id]));
      if (at < 0) at = 0;
      const next = left.splice(at, 1)[0]; placed[next.id] = true; ranked.push(next);
    }
    // Without a date (PR 76): the longest wait she was told about, counting what waits behind it, goes first.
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
      i.whyFirst = i.expired ? copy.expired : target === i ? fill(copy.whyWait, { party: i.wait.party }) : target ? fill(copy.whyBefore, { title: target.title }) : i.why;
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
      return Object.assign({ id: tile.id, label: tile.label, state: stateOf(n, mine), percent: n.total ? Math.round((n.done + 0.5 * n.waiting) / n.total * 100) : 0, /* waiting on a reply counts half (ChatGPT, Build 116) */ items: show(mine),
        groups: t.arr(cfg.groups).filter(g => g.tile === tile.id).map(g => { const list = mine.filter(i => i.group === g.id); return Object.assign({ id: g.id, label: g.label, items: show(list) }, count(list)); }) }, n);
    });

    const all = count(items);
    guide.roadmap = { items: items, records, counts: all, complete: all.total > 0 && all.open === 0, empty: all.total === 0,
      phases: t.arr(cfg.phases).map(p => { const list = items.filter(i => i.phase === p.id); return Object.assign({ id: p.id, label: p.label, items: show(list) }, count(list)); }),
      waiting: items.filter(i => i.state === 'waiting').map(i => i.id) };
    /* Every open follow-up, one row per party, soonest first: what Today brings back when it is due. A row carries
       the task's id and its own key, so a tap lands on the same record. */
    guide.roadmap.questionAnswers = t.obj(slice.questionAnswers);
    guide.roadmap.callbacks = [];
    items.concat(records).forEach(i => i.followUps.forEach(f => guide.roadmap.callbacks.push(Object.assign({ id: i.id, title: i.title, tile: i.tile, tileLabel: i.tileLabel, due: i.due, week: i.week, done: i.done }, f))));
    guide.roadmap.callbacks.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : byId[a.id].rank - byId[b.id].rank || (a.key < b.key ? -1 : 1)));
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
    if (opening) for(const i of items.filter(i=>i.done && i.followUps.length && i.wait?.expectedBy)) {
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

  const addReply = (ctx, entry) => { const log = ctx.slice.replyLog || (ctx.slice.replyLog = []); log.push(entry); if (log.length > MAX_REPLIES) log.splice(0, log.length - MAX_REPLIES); };

  const commands = {
    /* Put one item on a week of her desk: G.pinStep(plan, K, itemId, weekOf). `weekOf` is any day of that week.
       An empty week takes it off her desk; the item stays on her roadmap. A pin is a plan, never a lock, and it does
       not start a wait. */
    /* A follow-up: G.scheduleCallback(plan, K, taskId, date, subject, target, service). The same task and target
       again moves that one follow-up (keeping its tries and service); another target is another follow-up. On a
       Space & Room task with no target, the suite she chose is the target. `service` (a service or treatment id)
       ties it to that service; '' clears it; undefined keeps it. */
    saveMilestoneAnswer(ctx, id, question, target, values, on) {
      const t = ctx.tools, v = t.obj(values);
      if (!known(ctx,id) || !hasMilestoneQuestions(id) || !QUESTION.test(question) || !goodTarget(target) || !t.isDate(on)) return;
      const key = keyOf(id,target,question), label = t.words(v.label,240), answer = t.words(v.answer,300);
      if (!label || !['answered','confirm'].includes(v.state) || (v.state==='answered' && !answer)) return;
      if (v.date && (v.state!=='confirm' || !t.isDate(v.date))) return;
      if (v.date && !ctx.slice.callbacks?.[key] && Object.keys(ctx.slice.callbacks || {}).length>=MAX_CALLBACKS) return;
      const all = ctx.slice.questionAnswers || (ctx.slice.questionAnswers = {});
      const previous = all[key];
      const entry = {label, state:v.state, on};
      if (answer) entry.answer = answer;
      const party = t.words(v.party,100);
      if (party) entry.party = party;
      if (!previous || previous.state!==entry.state || previous.answer!==entry.answer || previous.label!==label) {
        all[key] = entry;
        const summary = v.state==='answered' ? answer : 'Need to confirm';
        // Her note under "Need to confirm" changing is not something she heard back: the log would say the same line twice.
        const same = previous && previous.state==='confirm' && entry.state==='confirm' && previous.label===label;
        if (!same) addReply(ctx, Object.assign({id,question,on,answer:t.words(label+' '+summary,300)},target ? {target} : {}));
      }
      if (v.date) commands.scheduleCallback(ctx,id,v.date,label,target,undefined,question);
      else commands.clearCallback(ctx,id,target,question);
    },
    /* She erased an answer: G.clearMilestoneAnswer(plan, K, taskId, question, target). That one answer and its
       follow-up go. Her log keeps what it already said: it is history and is never rewritten. (1.8.37) */
    clearMilestoneAnswer(ctx, id, question, target) {
      if (!known(ctx,id) || !hasMilestoneQuestions(id) || !QUESTION.test(question) || !goodTarget(target)) return;
      const all = ctx.slice.questionAnswers, key = keyOf(id,target,question);
      if (!all || !Object.prototype.hasOwnProperty.call(all,key)) return;
      delete all[key];
      if (!Object.keys(all).length) delete ctx.slice.questionAnswers;
      commands.clearCallback(ctx,id,target,question);
    },
    scheduleCallback(ctx, id, date, subject, target, service, question) {
      const t = ctx.tools, K = ctx.knowledge;
      if (!known(ctx, id) || !t.isDate(date) || !goodTarget(target) || !goodQuestion(question) || (!(question && hasMilestoneQuestions(id)) && FOLLOW_UP.indexOf(id) < 0 && !t.arr(K.compliance).some(x => x.id === id) && !t.arr(K.steps).some(x => x.id === id && x.wait))) return;
      if (!target && !question && /^step:space-/.test(id)) { const picked = t.arr(ctx.plan.spaces).find(sp => sp.picked); if (picked) target = picked.id; }
      const callbacks = ctx.slice.callbacks || (ctx.slice.callbacks = {}), key = keyOf(id, target, question);
      if (!callbacks[key] && Object.keys(callbacks).length >= MAX_CALLBACKS) return;
      const kept = Object.assign({}, callbacks[key] || {}, { date: date }), words = t.words(subject, 120);
      if (words) kept.subject = words; else delete kept.subject;
      if (service !== undefined) {
        if (t.arr(K.services).concat(t.arr(K.treatments)).some(x => x.id === service)) kept.service = service; else delete kept.service;
      }
      callbacks[key] = kept;
    },
    /* Take one follow-up off without a reply (she no longer needs that answer). The others stay. */
    clearCallback(ctx, id, target, question) {
      if (!ctx.slice.callbacks || !goodTarget(target) || !goodQuestion(question)) return;
      delete ctx.slice.callbacks[keyOf(id, target, question)];
      if (!Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks;
    },
    /* "Followed up": G.nudgeCallback(plan, K, key, on, date). She chased a due follow-up with no answer; the same
       follow-up moves to `date` and counts the try. Only a due follow-up moves, so a second tap changes nothing. */
    nudgeCallback(ctx, key, on, date) {
      const t = ctx.tools, saved = t.obj(ctx.slice.callbacks)[key];
      if (!ctx.slice.callbacks || !ctx.slice.callbacks[key] || !t.isDate(on) || !t.isDate(date) || date <= on || saved.date > on) return;
      saved.date = date; saved.attempts = Math.min((saved.attempts || 0) + 1, 99);
      const k = splitKey(key), entry = { id: k.id, on: on, answer: 'Followed up. Check back ' + date + '.' };
      if (k.target) entry.target = k.target;
      if (k.question) entry.question = k.question;
      addReply(ctx, entry);
    },
    /* Move a service or treatment after opening (PR 76): G.deferOpeningService(plan, K, id, on). Its follow-ups are
       archived in her log, with what they asked; nothing else changes. */
    deferOpeningService(ctx, id, on) {
      const K = ctx.knowledge, t = ctx.tools;
      const treatment = t.arr(K.treatments).find(x => x.id === id), service = t.arr(K.services).find(x => x.id === id);
      if ((!treatment && !service) || !t.isDate(on)) return;
      const moved = treatment ? G.setTreatmentIntent(ctx.plan, K, id, 'later', on) : G.setIntent(ctx.plan, K, id, 'later', on);
      ctx.plan.menu = moved.menu; ctx.plan.log = moved.log;
      Object.keys(ctx.slice.callbacks || {}).forEach(key => {
        const cb = ctx.slice.callbacks[key];
        if (cb.service !== id && !(service && t.arr(K.treatments).some(x => x.id === cb.service && x.service === id))) return;
        delete ctx.slice.callbacks[key];
        const k = splitKey(key);
        if (ctx.slice.waits && !k.target) delete ctx.slice.waits[k.id];
        const entry = { id: k.id, on: on, answer: t.words('Moved ' + (treatment || service).name + ' after opening. Archived follow-up: ' + (cb.subject || k.id), 300) };
        if (k.target) entry.target = k.target;
        if (k.question) entry.question = k.question;
        addReply(ctx, entry);
      });
      if (ctx.slice.callbacks && !Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks;
    },
    /* Build 178: her account with one supplier, as she says on My Suite › Suppliers:
       G.setSupplierAccount(plan, K, target, state, on, name). `target` is the supplier: 'brand:circadia', or
       'vendor:<name>' for one that is not in the brand list. state 'yes' (the account is open), 'pending' (she applied
       and is waiting: a check-back on the day the Ask and wait sheet calls "In a week", shown on Today when due), 'no'
       (no account with them), or '' (Undo: no answer). Kept as the answer to the question 'account' of the first
       supplier account step for that supplier, the record every task's answers use, so it stays on her device like
       them. Nothing new is saved. */
    setSupplierAccount(ctx, target, state, on, name) {
      const t = ctx.tools, K = ctx.knowledge;
      if (typeof target !== 'string' || !TARGET.test(target) || !t.isDate(on)) return;
      if (!state) { commands.clearMilestoneAnswer(ctx, SUPPLY, ACCOUNT, target); return; }
      const answer = { yes: 'Yes', no: 'No' }[state], week = t.obj(t.obj(t.obj(K.connect).sheet).check).weekDays;
      if (!answer && (state !== 'pending' || !Number.isInteger(week))) return;
      const values = answer ? { label: ACCOUNT_LABEL, state: 'answered', answer: answer } : { label: ACCOUNT_LABEL, state: 'confirm', date: t.addDays(on, week) };
      if (typeof name === 'string' && name.trim()) values.party = name;
      commands.saveMilestoneAnswer(ctx, SUPPLY, ACCOUNT, target, values, on);
    },
    /* What the person said: G.logCallbackReply(plan, K, taskId, on, answer, target). It closes that one follow-up
       and keeps the answer in her log. It does not complete the task: that stays her tick. */
    logCallbackReply(ctx, id, on, answer, target, question) {
      const t = ctx.tools, key = keyOf(id, target, question);
      if (!known(ctx, id) || !goodTarget(target) || !goodQuestion(question) || !t.isDate(on)) return;
      const text = t.words(answer, 300);
      if (!text) return;
      const entry = { id: id, on: on, answer: text };
      if (target) entry.target = target;
      if (question) entry.question = question;
      // A second tap on Save is not a second reply.
      const log = t.arr(ctx.slice.replyLog), last = log.filter(e => e.id === id && (e.target || '') === (target || '') && (e.question || '') === (question || '')).pop();
      if (!last || last.on !== on || last.answer !== text) addReply(ctx, entry);
      if (ctx.slice.callbacks) { delete ctx.slice.callbacks[key]; if (!Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks; }
    },
    /* A suite's terms as the landlord gave them: G.recordSuiteTerms(plan, K, suiteId, values, on, summary). Saved on
       the suite (G.setSpace) and dated in her log. Saving the same terms twice changes nothing. Choosing a suite for
       opening when another was chosen marks the other Passed (its terms kept) and archives its follow-ups (PR 76). */
    // `question` (Sprint 2) dates the saved terms as the answer to one question of the rent task.
    recordSuiteTerms(ctx, suiteId, values, on, summary, question) {
      const t = ctx.tools;
      if (!/^s[1-4]$/.test(suiteId) || !t.isDate(on) || !goodQuestion(question)) return;
      const next = G.setSpace(ctx.plan, suiteId, values);
      if (!next.spaces.some(s => s.id === suiteId)) return;
      if (JSON.stringify(next.spaces) === JSON.stringify(ctx.plan.spaces)) return;
      const old = t.obj(values).picked ? ctx.plan.spaces.find(s => s.picked && s.id !== suiteId) : null;
      if (old) {
        next.spaces.find(s => s.id === old.id).passedOn = on;
        delete next.spaces.find(s => s.id === suiteId).passedOn;
        Object.keys(ctx.slice.callbacks || {}).forEach(key => {
          const k = splitKey(key), cb = ctx.slice.callbacks[key];
          if (k.target !== old.id && cb.suite !== old.id) return;
          delete ctx.slice.callbacks[key];
          const archived = { id: k.id, on: on, answer: t.words('Passed on this suite. Archived follow-up: ' + (cb.subject || k.id), 300), target: old.id };
          if (k.question) archived.question = k.question;
          addReply(ctx, archived);
        });
        if (ctx.slice.callbacks && !Object.keys(ctx.slice.callbacks).length) delete ctx.slice.callbacks;
        addReply(ctx, { id: 'step:space-included', on: on, answer: 'Passed on this suite. Its terms are kept for reference.', target: old.id, kind: 'terms' });
      }
      ctx.plan.spaces = next.spaces;
      const text = t.words(summary, 300);
      if (text) addReply(ctx, Object.assign({ id: 'step:space-included', on: on, answer: text, target: suiteId, kind: 'terms' }, question ? { question: question } : {}));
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
      delete shared.questionAnswers;
      if (shared.callbacks) {
        const dates = {};
        Object.keys(shared.callbacks).forEach(key => { dates[key] = { date: shared.callbacks[key].date }; });
        shared.callbacks = dates;
      }
      return shared;
    },
    clean: clean, validate: validate, read: read, commands: commands, functions: {hasMilestoneQuestions, milestoneItem}
  });
});
