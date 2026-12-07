/* Part: today. The cards on Today: up to three real things to do now, and what she can swap one for.

   Gives
     guide.today  { queue, choices, deliveries, size }
       queue       every card Ember would show, in Ember's order (a card shape is below)
       choices     every ready milestone she could pick instead, Ember's order first (the swap sheet)
       deliveries  { expected, ordered, received }: purchases she ordered and is waiting on, the ones whose date
                   has come (expected today or late), and the ones she marked received
       size        how many cards Today shows (3)

   Functions
     G.todayCards(guide, saved) -> { cards, next, saved }
       `saved` is her device preference (never part of the plan): { on, picks: [ref, ref, ref], aside: [ref] }.
       picks    the card she chose for a slot. It stays until she finishes it, swaps it, or it stops being
                actionable; then Ember fills that slot again.
       aside    cards she swapped away today; Ember does not bring them straight back. Cleared the next day.
       Returns the three cards (each with `slot` and `pick`), the next card Ember would show, and `saved`
       cleaned of anything that no longer resolves.
     G.todayCard(guide, ref) -> the card for a ref from the queue or the choices, or null.

   A card
     { ref, kind, id, key, target, targetLabel, title, chapter, chapterLabel, status, date, need, service, art }
       ref     a stable name: 'risk:<id>', 'delivery:<need id>', 'callback:<follow-up key>', 'task:<id>' or
               'task:<id>@<suite id>' for a Space & Room task asked of one suite
       kind    'risk' | 'delivery' | 'callback' | 'task'
       status  what the screen labels the card: 'timing' | 'expected-today' | 'expected-late' | 'follow-up' |
               'overdue' | 'this-week' | 'waiting' | 'recommended'

   Swapping changes only which card she sees. The task, its follow-ups, the purchase and its date, Money and
   readiness are untouched: they live in the plan, and this part only reads them.

   To extend: add a source to `queueOf` (keep Ember's order: what is late or due first). */
(function (root, install) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = install;
  else install(root.MMGuide);
})(typeof globalThis === 'object' ? globalThis : this, function (G) {
  'use strict';

  const SIZE = 3;
  const SUITE_TASKS = ['step:space-included'];
  const live = i => i && (i.state === 'open' || i.state === 'waiting');

  function itemCard(i, status) {
    return { ref: 'task:' + i.id, kind: 'task', id: i.id, key: '', target: '', targetLabel: '', title: i.title, chapter: i.tile || '',
      chapterLabel: i.tileLabel || '', status: status, date: i.due || i.week || '', need: '', service: '', art: '' };
  }

  function queueOf(guide, t, k) {
    const asOf = guide.asOf, items = t.arr(t.obj(guide.roadmap).items), byId = Object.create(null);
    items.forEach(i => { byId[i.id] = i; });
    const out = [], seen = Object.create(null);
    const add = c => { if (c && !seen[c.ref]) { seen[c.ref] = true; out.push(c); } };

    // 1. A quoted wait that runs past her target.
    const blocker = t.obj(guide.feasibility).blocker;
    if (blocker && byId[blocker.id]) add(Object.assign(itemCard(byId[blocker.id], 'timing'), { ref: 'risk:' + blocker.id, kind: 'risk' }));

    // 2. Follow-ups that are due or overdue, one per party (and per question).
    t.arr(t.obj(guide.roadmap).callbacks).filter(r => r.date <= asOf).forEach(r => add({ ref: 'callback:' + r.key, kind: 'callback', id: r.id, key: r.key,
      target: r.target || '', targetLabel: r.targetLabel || '', title: r.subject || r.title, chapter: r.tile || (byId[r.id] || {}).tile || '',
      chapterLabel: r.tileLabel || '', status: r.overdue ? 'overdue' : 'follow-up', date: r.date, need: '', service: r.service || '', art: '' }));

    // 3. Purchases she ordered whose expected date has come (the Ember brief: risk, then a due callback, then the rest).
    deliveriesOf(guide, t, k).expected.forEach(add);

    // 4. What she put on this week, then 5. Ember's recommended order (ready ones: nothing they wait on).
    t.arr(t.obj(guide.desk).steps).filter(live).forEach(i => add(itemCard(i, i.state === 'waiting' ? 'waiting' : 'this-week')));
    t.arr(guide.recommended).filter(i => live(i) && !t.arr(i.waitsOn).length && i.state !== 'waiting').forEach(i => add(itemCard(i, 'recommended')));
    return out;
  }

  function deliveriesOf(guide, t, k) {
    const needServices = Object.create(null);
    t.arr(t.obj(k).needs).forEach(n => { needServices[n.id] = t.arr(n.services); });
    const asOf = guide.asOf, needs = t.arr(t.obj(guide.shop).needs);
    const ordered = needs.filter(n => n.buy && n.buy.status === 'ordered');
    const services = Object.create(null);
    t.arr(t.obj(guide.vision).services).forEach(s => { services[s.id] = s.name; });
    const card = n => {
      const rec = n.product && n.product.record, late = n.buy.eta < asOf;
      return { ref: 'delivery:' + n.id, kind: 'delivery', id: n.id, key: '', target: '', targetLabel: '', title: rec ? rec.vendor.split(' / ')[0] : n.name || n.title,
        chapter: 'vendors', chapterLabel: n.title, status: late ? 'expected-late' : 'expected-today', date: n.buy.eta, need: n.id,
        product: rec ? rec.product : n.name || '', service: ((needServices[n.id] || []).map(s => services[s]).find(Boolean)) || '', art: n.art || '', record: rec || null };
    };
    return {
      ordered: ordered.map(n => n.id),
      expected: ordered.filter(n => n.buy.eta && n.buy.eta <= asOf).sort((a, b) => (a.buy.eta < b.buy.eta ? -1 : 1)).map(card),
      received: needs.filter(n => n.buy && n.buy.status === 'received').map(n => n.id)
    };
  }

  /* The swap sheet: everything in Ember's queue, then every other ready milestone. A Space & Room task that asks
     a suite questions appears once per suite she is still comparing or chose. */
  function choicesOf(guide, queue, t) {
    const out = [], seen = Object.create(null), room = t.obj(t.obj(guide.room).tasks);
    const add = c => { if (c && !seen[c.ref]) { seen[c.ref] = true; out.push(c); } };
    const perSuite = c => {
      const task = room[c.id];
      if (c.kind !== 'task' || SUITE_TASKS.indexOf(c.id) < 0 || !task || !t.arr(task.suites).length) return [c];
      return t.arr(task.suites).filter(s => !s.passedOn).map(s => Object.assign({}, c, { ref: 'task:' + c.id + '@' + s.id, target: s.id, targetLabel: s.label || s.name || '' }));
    };
    const ready = t.arr(t.obj(guide.roadmap).items).filter(i => i.state === 'open' && !t.arr(i.waitsOn).length).sort((a, b) => a.rank - b.rank);
    // What is due first (a timing risk, a follow-up, a delivery), then a task she is asking of the suites she is
    // comparing (the work she is in the middle of), then Ember's order.
    queue.filter(c => c.kind !== 'task').forEach(add);
    ready.filter(i => SUITE_TASKS.indexOf(i.id) >= 0).forEach(i => perSuite(itemCard(i, 'recommended')).forEach(add));
    queue.forEach(c => perSuite(c).forEach(add));
    ready.forEach(i => perSuite(itemCard(i, 'recommended')).forEach(add));
    return out;
  }

  function read(c, guide, t) {
    const queue = queueOf(guide, t, c.k), deliveries = deliveriesOf(guide, t, c.k);
    guide.today = { queue: queue, choices: choicesOf(guide, queue, t), size: SIZE,
      deliveries: { expected: deliveries.expected.map(d => d.need), ordered: deliveries.ordered, received: deliveries.received } };
  }

  function todayCard(guide, ref) {
    const today = guide && guide.today;
    if (!today || typeof ref !== 'string') return null;
    const found = today.queue.find(c => c.ref === ref) || today.choices.find(c => c.ref === ref);
    if (found) return found;
    // A suite-scoped ref whose plain task is still on the queue (the suite list changed shape): keep the task.
    const plain = ref.replace(/@[^@]*$/, '');
    return plain !== ref ? (today.choices.find(c => c.ref.indexOf(plain + '@') === 0) || today.queue.find(c => c.ref === plain) || null) : null;
  }

  function todayCards(guide, saved) {
    const today = guide && guide.today;
    if (!today) return { cards: [], next: null, saved: { on: '', picks: [], aside: [] } };
    const s = saved && typeof saved === 'object' ? saved : {};
    const picks = Array.from({ length: SIZE }, (_, i) => (Array.isArray(s.picks) && typeof s.picks[i] === 'string' ? s.picks[i] : ''));
    const aside = s.on === guide.asOf && Array.isArray(s.aside) ? s.aside.filter(r => typeof r === 'string').slice(0, 12) : [];
    const resolved = picks.map(r => (r ? todayCard(guide, r) : null));
    const used = Object.create(null);
    resolved.forEach(c => { if (c) { used[c.ref] = true; used[c.ref.replace(/@[^@]*$/, '')] = true; } });
    const sameTask = c => used[c.ref] || (c.kind === 'task' && Object.keys(used).some(r => r.indexOf('task:' + c.id + '@') === 0));
    const pool = today.queue.filter(c => !sameTask(c) && aside.indexOf(c.ref) < 0);
    const cards = [];
    resolved.forEach((c, slot) => { cards[slot] = c ? Object.assign({}, c, { slot: slot, pick: true }) : null; });
    for (let slot = 0; slot < SIZE; slot++) if (!cards[slot] && pool.length) cards[slot] = Object.assign({}, pool.shift(), { slot: slot, pick: false });
    // Close any gap so the cards read 1, 2, 3 (a pick keeps its slot number when every slot before it is filled).
    const shown = cards.filter(Boolean).map((c, i) => Object.assign(c, { slot: i }));
    return {
      cards: shown,
      next: pool[0] || null,
      saved: { on: guide.asOf, picks: resolved.map((c, i) => (c ? picks[i] : '')), aside: aside }
    };
  }

  G.extend({ id: 'today', needs: ['roadmap', 'desk', 'room'], gives: ['today'], read: read, functions: { todayCards: todayCards, todayCard: todayCard } });
});
