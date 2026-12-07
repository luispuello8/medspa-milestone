/* Part: safety. Service Safety: one card for each service she opens with, holding the readiness items that
   service brings, and one card for what every practice needs.
   Contract: docs/contracts/connected-engine.md, sections 2, 4 (item 10) and 6.

   WHAT IT GIVES
     guide.safety   { banner, count, open, total, done, services[], general,
                      state, pick, kicker, role, habitsLabel, habitStatus, credentials }
                    `count` is how many of her services have items (the number on the switch). Every service she
                    opens with has a card; one with nothing published says so in `note` and is never shown as clear

   THE TWO PARTS OF THE SCREEN (engine 1.8.2)
     1. Safety habits, by service: services[].habits = [{ id: 'before' | 'during' | 'after', label, items[] }].
        A habit is a researched item with a `phase`. Only phases with a published line are given; a card with
        none says so in `habitNote`.
     2. What she holds or confirms: credentials = { label, general, services }. `general` is the "every practice"
        card. `services` holds the items her services bring that are not habits, each listed ONCE however many
        of her services share it (`serviceNames` says which).
     `state` is 'none' until she opens with a service; `pick` is then the line that sends her to Services.
     Nothing is locked: what every practice needs is given either way.
     `role` is her license in words, or '' when she has not said one.

   WHERE ITS ITEMS COME FROM
     1. The requirements the engine already works out from her license, her state and her services (guide.comply).
        This part only groups them. Which rows apply is decided where it always was, so moving a service to
        Considering or For later takes its rows away here exactly as it does everywhere else.
     2. Researched readiness items (guide.json `safety`), each with the page it was read on and the day it was
        checked. That list is EMPTY until research is checked and published; nothing is ever shown without a source.

   THE RULES IT KEEPS
     - It is a guide that supports her, never a list of what she has to do (the founder, December 3). A habit is
       good practice with the page it was read on. What her practice must do is her state's law and her board's
       to say, and the banner sends her there. No line says "must", "required" or "the law says".
     - It never says she is compliant, approved, certified or cleared. An item is "to do", "on file" or "not for
       me", and those are her own statements. The banner says to confirm with her state board.
     - An item two of her services share is ONE record. It is listed under each service with `shared`, and
       ticking it anywhere ticks it everywhere. `open` and `total` count it once.
     - An item that is also work on her roadmap (waste pickup, insurance) is the same record there: `taskId` is the
       roadmap item, and its tile, its week on her desk and its state are that item's.

   WRITES
     A requirement is recorded with the write that already exists: G.setComply(plan, K, id, status, renews, note).
     A researched item is ticked with G.checkSafety(plan, K, id, done, asOf).

   WHAT IT SAVES (plan.ext.safety), only for researched items
     checks: { '<safe:id>': '<the day she ticked it>' }

   To extend: publish a record in guide.json `safety`:
     { id: 'safe:...', services: ['micro'], title, note, source: { label, url, checkedOn }, appliesWhen?, task?, phase? }
   `phase` ('before', 'during' or 'after') makes it a habit, shown in part one in the order of a visit.
   `task` names a roadmap item when the two are the same thing; the item then has no tick of its own. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const SAFE_ID = /^safe:[a-z][a-z0-9-]{1,40}$/;
  const CLAIM = /\bcomplian(t|ce)\b|\bapproved\b|\bcertified\b|\bcleared\b/i;

  const PHASES = ['before', 'during', 'after'];
  // A license she named. "Other background" and "Still deciding" are not shown as one.
  const LICENSED = ['np', 'rn', 'md', 'pa', 'esthetician'];

  function clean(raw, t) {
    const checks = {}, input = t.obj(t.obj(raw).checks);
    Object.keys(input).slice(0, 200).forEach(id => { if (SAFE_ID.test(id) && t.isDate(input[id])) checks[id] = input[id]; });
    return Object.keys(checks).length ? { checks: checks } : null;
  }

  function validate(k, check, t) {
    const errors = check.errors, cfg = t.obj(t.obj(k.connect).safety), seen = Object.create(null);
    check.text(cfg.banner, 'safety banner', 160); check.text(cfg.general, 'safety general label', 40); check.text(cfg.empty, 'safety empty note', 160);
    check.text(cfg.habits, 'safety habits heading', 60); check.text(cfg.credentials, 'safety credentials heading', 60); check.text(cfg.forServices, 'safety for-your-services label', 40);
    check.text(cfg.kicker, 'safety kicker', 40); check.text(cfg.pick, 'safety pick note', 160); check.text(cfg.noHabits, 'safety no-habits note', 160);
    PHASES.forEach(p => check.text(t.obj(cfg.phases)[p], 'safety phase ' + p, 20));
    ['todo', 'done'].forEach(s => check.text(t.obj(cfg.habitStatus)[s], 'safety habit status ' + s, 20));
    if (!Array.isArray(k.safety)) { errors.push('safety: knowledge needs a `safety` list (it may be empty)'); return; }
    const services = t.arr(k.services).map(s => s.id), tasks = Object.create(null);
    t.arr(k.steps).forEach(s => { tasks[s.id] = true; });
    t.arr(k.compliance).forEach(x => { tasks[x.id] = true; });
    k.safety.forEach(item => {
      const id = item && item.id;
      if (typeof id !== 'string' || !SAFE_ID.test(id) || seen[id]) { errors.push('safety: invalid or repeated id ' + id); return; }
      seen[id] = true;
      check.text(item.title, id + ' title', 60); check.text(item.note, id + ' note', 200);
      if ((!t.arr(item.services).length && !t.arr(item.visitTriggers).length) || t.arr(item.services).some(s => services.indexOf(s) < 0)) errors.push(id + ': needs the services it belongs to');
      check.cond(item.appliesWhen, id);
      // Nothing is published without the page it was read on and the day it was checked.
      const source = t.obj(item.source);
      check.text(source.label, id + ' source label', 80); check.url(source.url, id + ' source');
      if (!source.url) errors.push(id + ': needs the page it was read on');
      if (!t.isDate(source.checkedOn)) errors.push(id + ': needs the day it was checked');
      if (item.task !== undefined && !tasks[item.task]) errors.push(id + ': unknown task');
      if (item.phase !== undefined && PHASES.indexOf(item.phase) < 0) errors.push(id + ': phase must be before, during or after');
      if (CLAIM.test(item.title + ' ' + item.note)) errors.push(id + ': wording must not claim compliance or approval');
      if (/—/.test(JSON.stringify(item))) errors.push(id + ': no em dashes in customer copy');
    });
  }

  /* The services a requirement is about: every service its condition names, outside a "not". */
  function servicesIn(cond, t) {
    const c = t.obj(cond), found = [];
    if (Array.isArray(c.service)) c.service.forEach(s => found.push(s));
    t.arr(c.all).concat(t.arr(c.any)).forEach(x => servicesIn(x, t).forEach(s => found.push(s)));
    return found.filter((s, at) => found.indexOf(s) === at);
  }

  function read(c, guide, t) {
    const k = c.k, cfg = t.obj(t.obj(k.connect).safety), checks = t.obj(t.obj(c.ext.safety).checks);
    const opening = t.arr(c.facts.answers.services), roadmap = Object.create(null), compDef = Object.create(null);
    t.arr(t.obj(guide.roadmap).items).forEach(i => { roadmap[i.id] = i; });
    t.arr(k.compliance).forEach(x => { compDef[x.id] = x; });
    const nameOf = id => { const s = t.arr(k.services).find(x => x.id === id); return s ? s.name : id; };

    // The Today binder follows only approved offerings. Roadmap credentials keep their own applicability.
    const menu = guide.vision;
    // Build 126: a sealed menu she has reopened keeps its binder while she edits, read from her menu as it stands, and
    // it is read again when she seals. Only a menu that was never sealed has nothing to show yet (`locked`).
    const reopened = !menu.myMenu.locked && t.obj(t.obj(c.progress).blanks).menu_reopened === 'yes';
    const sealed = menu.myMenu.locked || reopened;
    const approved = sealed ? menu.offerings.filter(o => o.kind !== 'bundle' && o.status === 'ready' && !o.missing) : [];
    const serviceIds = new Set(approved.map(o => o.service)), visitIds = new Set(approved.map(o => o.visit));
    const rules = approved.length ? t.arr(k.safety).filter(rule =>
      t.evaluate(rule.appliesWhen, c.facts) && (rule.suite || t.arr(rule.services).some(s => serviceIds.has(s)) ||
      t.arr(rule.visitTriggers).some(v => visitIds.has(v)))).map(rule => ({
        id: rule.id, title: rule.title, note: rule.note, phase: rule.phase, source: rule.source,
        checked: checks[rule.id] === c.asOf
      })) : [];
    const binder = { locked: !sealed, editing: reopened, rules, checked: rules.filter(r => r.checked).length };
    const items = [];
    /* 1. Requirements the engine already applies to her. */
    t.arr(guide.comply).forEach(row => {
      const mine = servicesIn(t.obj(compDef[row.id]).appliesWhen, t).filter(s => opening.indexOf(s) >= 0), task = roadmap[row.id] || null;
      items.push({ id: row.id, from: 'requirement', title: row.title, note: row.note, kind: row.kind, status: row.status, done: row.status === 'onfile', skipped: row.status === 'na',
        // A scope item is hers to confirm with her board. The app records what she found; it never decides.
        confirm: !!row.scope, services: mine, link: row.link, linkLabel: row.linkLabel, renews: row.renews, expired: row.expired, dueSoon: row.dueSoon,
        taskId: task ? task.id : '', tile: task ? task.tile : '', week: task ? task.week : '', source: null, phase: '' });
    });
    /* 2. Researched readiness items, each with its source. */
    t.arr(k.safety).forEach(def => {
      if (!t.evaluate(def.appliesWhen, c.facts)) return;
      const mine = t.arr(def.services).filter(s => opening.indexOf(s) >= 0); const visits = t.arr(c.facts.answers.openingVisits);
      t.arr(def.visitTriggers).filter(id => visits.includes(id)).forEach(id => {
        const service = k.treatments.find(x => x.id === id)?.service;
        if (service && !mine.includes(service)) mine.push(service);
      });
      if (!mine.length && !def.suite) return;
      const task = def.task ? roadmap[def.task] || null : null, done = task ? task.done : !!checks[def.id];
      items.push({ id: def.id, from: 'research', suite: !!def.suite, title: def.title, note: def.note, kind: 'readiness', status: done ? 'onfile' : 'todo', done: done, skipped: false, confirm: false, services: mine, link: '', linkLabel: '',
        renews: '', expired: false, dueSoon: false, taskId: task ? task.id : '', tile: task ? task.tile : '', week: task ? task.week : '', checkedOffOn: task ? task.completedOn : checks[def.id] || '',
        source: { label: def.source.label, url: def.source.url, checkedOn: def.source.checkedOn }, phase: PHASES.indexOf(def.phase) >= 0 ? def.phase : '' });
    });
    items.forEach(i => { i.shared = i.services.length > 1; i.sharedWith = i.shared ? i.services.map(nameOf) : []; i.serviceNames = i.services.map(nameOf); });
    const phaseLabel = t.obj(cfg.phases);

    const tally = list => { const live = list.filter(i => !i.skipped); return { total: live.length, open: live.filter(i => !i.done).length, done: live.filter(i => i.done).length }; };
    const visionService = id => t.arr(t.obj(guide.vision).services).find(s => s.id === id) || {};
    const services = opening.filter((s, at) => opening.indexOf(s) === at).map(sid => {
      const list = items.filter(i => i.services.indexOf(sid) >= 0), v = visionService(sid);
      // A service with nothing published still has its card, and the card says so: an empty card must never read as "nothing needed".
      // Part one: her habits in the order of a visit. Only a phase with a published line is given.
      const habits = PHASES.map(p => ({ id: p, label: phaseLabel[p] || '', items: list.filter(i => i.phase === p) })).filter(group => group.items.length);
      return Object.assign({ id: sid, name: nameOf(sid), art: v.art || '', image: v.image || null, items: list, habits: habits, checks: list.filter(i => !i.phase),
        note: list.length ? '' : cfg.empty || '', habitNote: habits.length ? '' : cfg.noHabits || '' }, tally(list));
    });
    const general = items.filter(i => !i.services.length && !i.phase);
    /* Part two: what she holds or confirms. An item her services bring is listed once here, however many of her
       services share it. A habit is not a credential. */
    const forServices = items.filter(i => i.services.length && !i.phase);
    const all = tally(items), generalCard = Object.assign({ label: cfg.general || '', items: general }, tally(general));
    const role = c.facts.answers.role, status = t.obj(cfg.habitStatus);
    guide.safety = { binder, banner: cfg.banner || '', count: services.filter(card => card.items.length).length, total: all.total, open: all.open, done: all.done,
      // 'none' until she opens with a service. Nothing is locked: what every practice needs is given either way.
      state: opening.length ? 'ready' : 'none', pick: opening.length ? '' : cfg.pick || '',
      kicker: cfg.kicker || '', role: LICENSED.indexOf(role) >= 0 ? t.obj(t.obj(G.profileOptions).role)[role] || '' : '',
      habitsLabel: cfg.habits || '', habitStatus: { todo: status.todo || '', done: status.done || '' },
      suiteHabits: items.filter(i => i.suite), services: services, general: generalCard,
      credentials: { label: cfg.credentials || '', general: generalCard, services: Object.assign({ label: cfg.forServices || '', items: forServices }, tally(forServices)) } };
    guide.safety.expiringProducts=G.selectInventorySummary(guide)?.items.filter(i=>i.expiryAlert) || [];

  }

  const commands = {
    /* Tick a researched readiness item: G.checkSafety(plan, K, 'safe:...', true, asOf). False un-ticks it.
       An item that is the same as a roadmap task has no tick of its own: complete the task instead. */
    checkSafety(ctx, id, done, asOf) {
      const t = ctx.tools, def = t.arr(ctx.knowledge.safety).find(x => x.id === id);
      if (!def || def.task) return;
      const checks = ctx.slice.checks || (ctx.slice.checks = {});
      if (done === false) delete checks[id]; else if (t.isDate(asOf)) checks[id] = asOf;
    }
  };

  G.extend({ id: 'safety', needs: ['roadmap'], gives: ['safety'], clean: clean, validate: validate, read: read, commands: commands });
});
