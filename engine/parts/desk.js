/* Part: desk. Today's weekly card: what she put on her desk this week, or the one step to suggest when it is
   empty, and the pace pill beside her launch date.
   Contract: docs/contracts/connected-engine.md, sections 2 and 6. It saves nothing: her weeks are kept by the
   roadmap part (G.pinStep, G.saveWeek), and this part only shows the current one.

   WHAT IT GIVES
     guide.desk   { weekOf, weekEnd, state, steps, openCount, doneCount, suggested, later, size, workspaceFirst }
     guide.pace   { status, weeksBehind, overdue, text, action }

   THE WEEKLY CARD (guide.desk.state)
     'assigned'   she has open steps on her desk: show `steps` ("My desk this week")
     'cleared'    everything she put on her desk this week is done: show them ticked, with `suggested` below
     'suggested'  nothing assigned yet: show `suggested`, its `whyFirst`, and "Assign to My Desk"
     'complete'   nothing is left to do
     'empty'      her roadmap has no steps yet
     `steps` are roadmap items (same objects, same ids). An unfinished step from an earlier week is carried onto
     this week (`carried: true`), so her desk never silently empties. A step she is waiting on someone for stays
     on her desk as "Waiting on ...", so her desk does not look stalled while she is doing everything right.

   PACE (guide.pace), engine 1.8.44 (Build 156, the founder, December 8: "1 week to go and it says on track ... the
   engine needs to factor the weight of all the tasks ... better be more conservative than eager"):
     { status, text, weeksBehind, weeksShort, overdue, neededDays, daysLeft, slackDays, estimated, action }
     'none'      no date (planning mode): no pace at all
     'behind'    something she committed to is past (`weeksBehind`), her date has passed, or the work still open
                 does not fit the days left (`weeksShort`)
     'on-track'  the work still open fits the days left
     'ahead'     it fits with real room to spare: at least `connect.roadmap.pace.aheadDays` AND `aheadShare` of
                 the work itself. Said rarely, on purpose.
   THE WEIGHT OF THE WORK (`neededDays`), a cautious best guess, never a promise:
     Every required task still open counts. Its hands-on minutes become days at `minutesPerDay` (a task is at
     least one day). A wait outside her control counts the days she was told, less the days already gone;
     with nothing told, a cautious estimate for its kind (`waitDays`), and `estimated` is true. A task that
     waits on another starts after it (the longest chain decides), and she is one person, so all the hands-on
     days together must also fit. `neededDays` is the larger of the two, plus `bufferShare` for real life.
   The pill is sage, sand or green, never red: that is the screen's rule, and `status` is all it needs.

   To extend: the words are in guide.json `connect.desk.copy`, the numbers in `connect.roadmap.pace`. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const COPY = ['onTrack', 'behind', 'ahead', 'adjust'];
  const WAIT_KINDS = ['approval', 'shipping', 'inspection'];

  function validate(k, check, t) {
    const copy = t.obj(t.obj(t.obj(k.connect).desk).copy);
    COPY.forEach(key => check.text(copy[key], 'desk copy ' + key, 60));
    if (/—/.test(JSON.stringify(copy))) check.errors.push('desk: no em dashes in customer copy');
    const p = t.obj(t.obj(t.obj(k.connect).roadmap).pace), whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
    if (!whole(p.minutesPerDay, 15, 480) || !whole(p.paperworkMinutes, 5, 240) || !whole(p.aheadDays, 1, 120) ||
        !(typeof p.aheadShare === 'number' && p.aheadShare > 0 && p.aheadShare <= 2) ||
        !(typeof p.bufferShare === 'number' && p.bufferShare >= 0 && p.bufferShare <= 1) ||
        !WAIT_KINDS.every(kind => whole(t.obj(p.waitDays)[kind], 1, 180)))
      check.errors.push('desk: connect.roadmap.pace needs minutesPerDay, paperworkMinutes, aheadDays, aheadShare, bufferShare and waitDays for ' + WAIT_KINDS.join(', '));
  }

  /* The weight of the work still open, in days: the longest chain of tasks (with their waits), or all her
     hands-on days back to back, whichever is longer. Cautious on purpose. */
  function weigh(items, asOf, cfg, t) {
    const open = items.filter(i => i.required && (i.state === 'open' || i.state === 'waiting'));
    const byId = Object.create(null); open.forEach(i => { byId[i.id] = i; });
    let estimated = false, handsOn = 0;
    const own = Object.create(null);
    open.forEach(i => {
      const minutes = i.state === 'waiting' ? 0 : (Number(i.minutes) > 0 ? Number(i.minutes) : cfg.paperworkMinutes);
      handsOn += minutes;
      let wait = 0;
      const w = i.wait;
      if (w && w.state !== 'over') {
        const gone = w.startedOn ? Math.max(0, t.daysBetween(w.startedOn, asOf)) : 0;
        if (w.toldDays) wait = Math.max(0, w.toldDays - gone);
        else { estimated = true; const est = t.obj(cfg.waitDays)[w.kind] || cfg.waitDays.approval; wait = Math.max(Math.ceil(est / 3), est - gone); }
      }
      own[i.id] = Math.max(1, Math.ceil(minutes / cfg.minutesPerDay)) + wait;
    });
    const finish = Object.create(null);
    const chain = (i, seen) => {
      if (finish[i.id] !== undefined) return finish[i.id];
      if (seen.has(i.id)) return own[i.id];
      seen.add(i.id);
      const before = t.arr(i.waitsOn).map(p => byId[p.id]).filter(Boolean).map(p => chain(p, seen));
      seen.delete(i.id);
      return (finish[i.id] = Math.max(0, ...before) + own[i.id]);
    };
    const longest = open.reduce((m, i) => Math.max(m, chain(i, new Set())), 0);
    const allHands = Math.ceil(handsOn / cfg.minutesPerDay);
    return { neededDays: open.length ? Math.ceil(Math.max(longest, allHands) * (1 + cfg.bufferShare)) : 0, estimated: estimated, open: open.length };
  }

  function read(c, guide, t) {
    const copy = t.obj(t.obj(t.obj(c.k.connect).desk).copy), cfg = t.obj(t.obj(c.k.connect).roadmap);
    const asOf = c.asOf, weekOf = t.monday(asOf), items = t.arr(t.obj(guide.roadmap).items), recommended = t.arr(guide.recommended);
    const live = i => i.state === 'open' || i.state === 'waiting';
    const order = (a, b) => (a.week < b.week ? -1 : a.week > b.week ? 1 : a.deskOrder - b.deskOrder);

    // This week's desk: what she put on this week, done or not, and anything unfinished from an earlier week.
    const steps = items.filter(i => i.week && (i.week === weekOf || (i.week < weekOf && live(i)))).sort(order);
    const openCount = steps.filter(live).length;
    const suggested = recommended.find(i => !i.week && !i.waitsOn.length) || null;
    const weeks = Object.create(null);
    items.filter(i => i.week > weekOf).sort(order).forEach(i => { (weeks[i.week] = weeks[i.week] || []).push(i); });
    guide.desk = {
      weekOf: weekOf, weekEnd: t.addDays(weekOf, 6),
      state: openCount ? 'assigned' : steps.length ? 'cleared' : suggested ? 'suggested' : items.length ? 'complete' : 'empty',
      steps: steps, openCount: openCount, doneCount: steps.length - openCount,
      suggested: suggested,
      later: Object.keys(weeks).sort().map(week => ({ weekOf: week, steps: weeks[week] })),
      size: cfg.deskSize || 3,
      // Until she has built her vision, her roadmap is not yet hers: Services comes first.
      workspaceFirst: c.menuFirst || t.obj(guide.menu).needsServices ? 'services' : ''
    };

    /* Pace (1.8.44): her commitments first, then the weight of all the work still open against the days left. */
    const f = t.obj(guide.feasibility), overdue = items.filter(i => i.overdue);
    const pace = { status: 'none', weeksBehind: null, weeksShort: null, overdue: overdue.map(i => i.id), neededDays: null,
      daysLeft: null, slackDays: null, estimated: false, text: '', action: '' };
    if (f.mode === 'dated') {
      const pc = t.obj(cfg.pace), load = weigh(items, asOf, pc, t), daysLeft = Math.max(0, Number(f.daysLeft) || 0);
      Object.assign(pace, { neededDays: load.neededDays, daysLeft: daysLeft, slackDays: daysLeft - load.neededDays, estimated: load.estimated });
      const behind = () => { pace.status = 'behind'; pace.text = copy.behind || ''; pace.action = copy.adjust || ''; };
      if (overdue.length) {
        const oldest = overdue.map(i => t.monday(i.due || i.week)).sort()[0];
        pace.weeksBehind = Math.max(1, Math.round(t.daysBetween(oldest, weekOf) / 7));
      }
      if (load.neededDays > daysLeft) pace.weeksShort = Math.max(1, Math.ceil((load.neededDays - daysLeft) / 7));
      if (!load.open) { pace.status = daysLeft > 0 ? 'ahead' : 'on-track'; pace.text = (daysLeft > 0 ? copy.ahead : copy.onTrack) || ''; }
      else if (overdue.length || f.reason === 'past' || f.reason === 'told' || load.neededDays > daysLeft) behind();
      else if (pace.slackDays >= Math.max(pc.aheadDays, Math.ceil(load.neededDays * pc.aheadShare))) { pace.status = 'ahead'; pace.text = copy.ahead || ''; }
      else { pace.status = 'on-track'; pace.text = copy.onTrack || ''; }
    }
    guide.pace = pace;
  }

  G.extend({ id: 'desk', needs: ['roadmap'], gives: ['desk', 'pace'], validate: validate, read: read });
});
