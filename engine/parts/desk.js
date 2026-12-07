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

   PACE (guide.pace.status), always measured against her own commitments, never a count of tasks
     'none'      no date (planning mode), or a date that cannot work: the honest message is guide.feasibility
     'on-track'  nothing she committed to is overdue
     'tight'     nothing overdue, and her date is tight (see guide.feasibility)
     'behind'    something she put on a week or gave a date is past. `weeksBehind` counts whole weeks from the oldest
   The pill is sage or sand, never red: that is the screen's rule, and `status` is all it needs.

   To extend: the words are in guide.json `connect.desk.copy`. */
(function (root, install) {
  'use strict';
  // Under Node the engine installs this part (engine/parts/index.js). In a page or the server it installs itself.
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const COPY = ['onTrack', 'behind', 'tight', 'adjust'];

  function validate(k, check, t) {
    const copy = t.obj(t.obj(t.obj(k.connect).desk).copy);
    COPY.forEach(key => check.text(copy[key], 'desk copy ' + key, 60));
    if (/—/.test(JSON.stringify(copy))) check.errors.push('desk: no em dashes in customer copy');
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

    /* Pace. The oldest thing she committed to and has not done decides how far behind she is. */
    const f = t.obj(guide.feasibility), overdue = items.filter(i => i.overdue);
    const pace = { status: 'none', weeksBehind: null, overdue: overdue.map(i => i.id), text: '', action: '' };
    if (f.mode === 'dated' && f.status !== 'not-reachable') {
      if (overdue.length) {
        const oldest = overdue.map(i => t.monday(i.due || i.week)).sort()[0];
        pace.status = 'behind'; pace.weeksBehind = Math.max(1, Math.round(t.daysBetween(oldest, weekOf) / 7));
        pace.text = String(copy.behind || '').replace('{weeks}', pace.weeksBehind); pace.action = copy.adjust || '';
      } else if (f.status === 'tight') { pace.status = 'tight'; pace.text = copy.tight || ''; pace.action = copy.adjust || ''; }
      else { pace.status = 'on-track'; pace.text = copy.onTrack || ''; }
    }
    guide.pace = pace;
  }

  G.extend({ id: 'desk', needs: ['roadmap'], gives: ['desk', 'pace'], validate: validate, read: read });
});
