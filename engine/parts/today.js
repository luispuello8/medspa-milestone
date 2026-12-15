/* Part: today. The cards on Today: up to three real things to do now, and what she can swap one for.

   Gives
     guide.today  { queue, choices, deliveries, size, shortcuts, rows, dated, flexible }
       rows        (1.8.33) { quiet, note }: quiet is true while none of the three rows has anything of hers to say;
                   the screen then shows `note` in their place
       queue       every card Ember would show, in Ember's order (a card shape is below)
       choices     every ready milestone she could pick instead, Ember's order first (the swap sheet)
       deliveries  { expected, ordered, received, coming }: purchases she ordered and is waiting on, the ones whose date
                   has come (expected today or late), and the ones she marked received
       size        how many cards Today shows (1 since 1.8.36: one thing at a time; it was 3)
       shortcuts   the three rows under the cards (Build 121), each with the facts for its one line and `text`,
                   the line itself ('' when the screen should use its own default):
                     inventory  { ordered, due, received, text }       purchases on their way
                     suppliers  { brands[], task, taskTitle, text }    brands in her plan; a brand is
                                { need, name, line, product, link, checkedOn, status, eta }. `link` is the
                                supplier's own page the record was read on; `task` is the Vendors & Backbar
                                milestone that is open now ('' when none is)
                     safety     { state, total, done, services[], text }   state: 'none' (no service yet),
                                'draft' (her menu does not count yet) or 'locked' (it counts:
                                a treatment is priced and timed; the word stays for older screens, Build 154)

   Functions
     G.todayCards(guide, saved) -> { cards, next, saved }
       `saved` is her device preference (never part of the plan): { on, picks: [ref], aside: [ref] }. One pick per
       card Today shows (`size`); picks an older build saved for a second and third card are ignored.
       picks    the card she chose for a slot. It stays until she finishes it, swaps it, or it stops being
                actionable; then Ember fills that slot again.
       aside    cards she swapped away today; Ember does not bring them straight back. Cleared the next day.
       Returns the cards Today shows (`size` of them, each with `slot` and `pick`), the next card Ember would show, and `saved`
       cleaned of anything that no longer resolves.
     G.todayCard(guide, ref) -> the card for a ref from the queue or the choices, or null.
     G.todayAgenda(guide, from, to) -> { from, to, days[], flexible[], count }: the calendar strip's day sheet.
       days       one entry per date from `from` to `to`: { date, today, items[] }. An item is a card (same shape,
                  same `ref`), so a row opens what the card opens: a follow-up logs its reply, an order she is
                  waiting on is marked received, a step with a date opens the step. What is late sits on today.
       flexible   steps on this week with no date of their own ("Flexible this week"); only given when the range
                  holds today
       It reads guide.today.dated and guide.today.flexible, which hold every dated card and every undated step
       on this week whether or not Today is showing them. Swapping a card off Today never takes it off its day.
     G.todayEmber(guide, card) -> { text, date }: Ember's one sentence for the card she is looking at. `text` may
       hold '{date}', which the screen writes out from `date` in its own words. { text: '' } when Ember has
       nothing to add.
     G.journeyChapter(guide, id) -> what a candle shows when she taps it on the Candle Journey, or null:
       { id, n, label, title, state, kind, done, total, decisions[], open[], next }
         kind       'plan' (01 to 03) or 'launch' (04 to 07)
         decisions  what she saved in this chapter, newest first: { on, label, text, id }
         open       what is unresolved and touches her opening: { kind, id, key, label, text, date }, kind
                    'timing' | 'callback' | 'waiting' | 'overdue' | 'todo'. `text` may hold '{date}'.
         next       the milestone to open next in this chapter: { id, title }, or null

   A card
     { ref, kind, id, key, target, targetLabel, who, title, chapter, chapterLabel, status, date, need, service, art }
       ref     a stable name: 'risk:<id>', 'delivery:<need id>', 'callback:<follow-up key>', 'task:<id>' or
               'task:<id>@<suite id>' for a Space & Room task asked of one suite
       kind    'risk' | 'delivery' | 'callback' | 'task' (and, on the calendar only, 'event': opening day and the like)
       who     the person she is waiting on, when the suite she asked has a contact name ('' otherwise)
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

  /* One card (1.8.36, Build 142). The founder, December 7: "power of one, we are still showing 3 things here".
     Today shows the one thing to do now: her pick, or Ember's first. Everything else is one tap away in Edit Today. */
  const SIZE = 1;
  const SUITE_TASKS = ['step:space-included'];
  const live = i => i && (i.state === 'open' || i.state === 'waiting');

  function itemCard(i, status) {
    return { ref: 'task:' + i.id, kind: 'task', id: i.id, key: '', target: '', targetLabel: '', who: '', title: i.title, chapter: i.tile || '',
      chapterLabel: i.tileLabel || '', status: status, date: i.due || i.week || '', need: '', service: '', art: '' };
  }

  function callbackCard(r, byId, contacts) {
    return { ref: 'callback:' + r.key, kind: 'callback', id: r.id, key: r.key, target: r.target || '', targetLabel: r.targetLabel || '', who: contacts[r.target] || '',
      title: r.subject || r.title, chapter: r.tile || (byId[r.id] || {}).tile || '', chapterLabel: r.tileLabel || '', status: r.overdue ? 'overdue' : 'follow-up', date: r.date,
      need: '', service: r.service || '', art: '' };
  }
  const contactsOf = (guide, t) => { const out = Object.create(null); t.arr(t.obj(guide.spaces).items).forEach(s => { if (s.contact) out[s.id] = s.contact; }); return out; };

  function queueOf(guide, t, k) {
    const asOf = guide.asOf, items = t.arr(t.obj(guide.roadmap).items), byId = Object.create(null);
    items.forEach(i => { byId[i.id] = i; });
    const out = [], seen = Object.create(null);
    const add = c => { if (c && !seen[c.ref]) { seen[c.ref] = true; out.push(c); } };

    // 1. A quoted wait that runs past her target.
    const blocker = t.obj(guide.feasibility).blocker;
    if (blocker && byId[blocker.id]) add(Object.assign(itemCard(byId[blocker.id], 'timing'), { ref: 'risk:' + blocker.id, kind: 'risk' }));

    // 2. Follow-ups that are due or overdue, one per party (and per question).
    const contacts = contactsOf(guide, t);
    t.arr(t.obj(guide.roadmap).callbacks).filter(r => r.date <= asOf).forEach(r => add(callbackCard(r, byId, contacts)));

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
      return { ref: 'delivery:' + n.id, kind: 'delivery', id: n.id, key: '', target: '', targetLabel: '', who: '', title: rec ? rec.vendor.split(' / ')[0] : n.name || n.title,
        chapter: 'vendors', chapterLabel: n.title, status: late ? 'expected-late' : 'expected-today', date: n.buy.eta, need: n.id,
        product: rec ? rec.product : n.name || '', service: ((needServices[n.id] || []).map(s => services[s]).find(Boolean)) || '', art: n.art || '', record: rec || null };
    };
    return {
      ordered: ordered.map(n => n.id),
      expected: ordered.filter(n => n.buy.eta && n.buy.eta <= asOf).sort((a, b) => (a.buy.eta < b.buy.eta ? -1 : 1)).map(card),
      dated: ordered.filter(n => n.buy.eta).map(card),
      // Build 123, for Inventory: every order on its way, soonest first, one with no arrival date last.
      coming: ordered.slice().sort((a, b) => ((a.buy.eta || '9') < (b.buy.eta || '9') ? -1 : 1)).map(n => Object.assign(card(n), { date: n.buy.eta || '', status: !n.buy.eta ? 'ordered' : n.buy.eta < asOf ? 'expected-late' : n.buy.eta === asOf ? 'expected-today' : 'expected' })),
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

  /* The three rows under the cards. Facts she already saved, said in one line; nothing here is a new record. */
  const SUPPLIER_GROUPS = ['skincare', 'supplies', 'devices'];
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  function shortcutsOf(guide, t, deliveries) {
    const needs = t.arr(t.obj(guide.shop).needs), items = t.arr(t.obj(guide.roadmap).items);
    const brands = needs.filter(n => SUPPLIER_GROUPS.indexOf(n.group) >= 0 && n.product && n.product.record && n.product.record.vendor).map(n => {
      const rec = n.product.record, buy = t.obj(n.buy);
      return { need: n.id, name: String(rec.vendor).split(' / ')[0], line: n.title || '', product: rec.product || '',
        link: /^https:\/\//.test(rec.source || '') ? rec.source : '', checkedOn: rec.checkedOn || '', status: buy.status || '', eta: buy.eta || '' };
    });
    const step = items.filter(i => i.tile === 'vendors' && live(i)).sort((a, b) => a.rank - b.rank)[0] || null;
    const names = brands.map(b => b.name).filter((x, i, a) => a.indexOf(x) === i);
    const safety = t.obj(guide.safety), services = t.arr(safety.services).map(s => s.name).filter(Boolean);
    const locked = !!t.obj(t.obj(guide.vision).myMenu).locked;
    const state = safety.state === 'none' || !services.length ? 'none' : locked ? 'locked' : 'draft';
    const menu = services.length === 1 ? services[0].toLowerCase().replace(/s$/, '') + ' menu' : 'menu';
    const total = safety.total || 0, done = safety.done || 0, ordered = deliveries.ordered.length;
    // With nothing on its way the row says where her treatment room stands (Build 123).
    const eq = t.obj(t.obj(guide.room).equipment), have = t.arr(eq.own).length + t.arr(eq.provided).length, lack = t.arr(eq.need).length;
    return {
      inventory: { ordered: ordered, due: deliveries.expected.length, received: deliveries.received.length,
        room: { own: t.arr(eq.own).length, provided: t.arr(eq.provided).length, need: lack },
        text: ordered ? plural(ordered, 'delivery', 'deliveries') + ' expected' : have ? 'Treatment room · ' + have + ' in place, ' + lack + ' to get' : '' },
      suppliers: { brands: brands, task: step ? step.id : '', taskTitle: step ? step.title : '',
        text: names.length ? names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) : '') + ' · Open supplier account' : step ? step.title : '' },
      safety: { state: state, total: total, done: done, services: services,
        text: state === 'none' ? 'Choose your services to start your guide' : state === 'draft' ? 'Opens once a treatment is priced'
          : 'For your ' + menu + (total ? ' · ' + done + ' of ' + total + ' in place' : '') }
    };
  }

  /* Everything with a date of its own, whether or not Today shows it, and the undated steps on this week. */
  function datedOf(guide, t, deliveries) {
    const items = t.arr(t.obj(guide.roadmap).items), byId = Object.create(null), contacts = contactsOf(guide, t), out = [];
    items.forEach(i => { byId[i.id] = i; });
    t.arr(t.obj(guide.roadmap).callbacks).forEach(r => out.push(callbackCard(r, byId, contacts)));
    deliveries.dated.forEach(d => out.push(d));
    items.filter(i => live(i) && i.due).forEach(i => out.push(Object.assign(itemCard(i, i.overdue ? 'overdue' : 'due'), { date: i.due })));
    t.arr(t.obj(guide.calendar).events).filter(e => ['week', 'task', 'callback', 'delivery'].indexOf(e.kind) < 0).forEach(e => out.push({ ref: 'event:' + e.uid, kind: 'event', id: e.ref || '', key: '',
      target: '', targetLabel: '', who: '', title: e.title, chapter: '', chapterLabel: e.note || '', status: e.kind, date: e.date, need: '', service: '', art: '' }));
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  function read(c, guide, t) {
    const queue = queueOf(guide, t, c.k), deliveries = deliveriesOf(guide, t, c.k);
    const inventory=G.selectInventorySummary(guide);
    const inventoryCards=[];
    if(inventory)for(const i of inventory.items){
      if(!i.timingRisk && !['arriving_today','ordered'].includes(i.status))continue;
      const legacy=deliveries.dated.some(d=>d.need===i.need);
      if(legacy && !i.timingRisk)continue;
      const incoming=!i.timingRisk;
      const card={ref:'inventory:'+i.id,kind:'openingInventory',id:i.id,key:i.id,title:incoming?i.name:'Check timing for '+i.name,
        // Build 153: content creation gear is for telling people you are open.
        chapter:i.group==='products'?'vendors':i.group==='content'?'digital':'space',chapterLabel:i.group==='products'?'Vendors & Backbar':i.group==='content'?'Booking & Opening':'Space & Room',
        status:i.timingRisk?'timing':i.eta<guide.asOf?'expected-late':'expected-today',date:i.timingRisk?inventory.rehearsalDate:i.eta || guide.asOf,need:'',service:'',art:''};
      inventoryCards.push(card);
      if(i.timingRisk || i.status==='arriving_today')queue.unshift(card);
    }
    guide.today = { portals: t.obj(t.obj(c.ext.today).portals), queue: queue, choices: choicesOf(guide, queue, t), size: SIZE,
      deliveries: { expected: deliveries.expected.map(d => d.need), ordered: deliveries.ordered, received: deliveries.received, coming: deliveries.coming },
      shortcuts: shortcutsOf(guide, t, deliveries), dated: datedOf(guide, t, deliveries).concat(inventoryCards.filter(c=>c.date)),
      flexible: t.arr(t.obj(guide.desk).steps).filter(i => live(i) && !i.due).map(i => itemCard(i, i.state === 'waiting' ? 'waiting' : 'this-week')) };
    /* 1.8.33: while none of the three rows has anything of hers to say, the screen shows one quiet line in their
       place (the founder's approved day-one Today, December 7). A row speaks once she has ordered, received, owns or
       is provided something, has a supplier brand in her plan, or has a menu that counts. */
    const sc = guide.today.shortcuts, room = sc.inventory.room;
    const held = !!(inventory && (inventory.inSuite || inventory.arriving));
    const quiet = !sc.inventory.ordered && !sc.inventory.received && !room.own && !room.provided && !held && !sc.suppliers.brands.length && sc.safety.state !== 'locked';
    guide.today.rows = { quiet: quiet, note: quiet ? String(t.obj(t.obj(c.k.connect).today).rowsNote || '') : '' };
    if(inventory && inventory.items.length){
      const count=inventory.items.length, prefix=inventory.arriving?inventory.arriving+' arriving today · ':'';
      guide.today.shortcuts.inventory.text=prefix+(inventory.inSuite===count?'All '+count+' items in '+inventory.suiteName+' ✓':inventory.inSuite+'/'+count+' in '+inventory.suiteName);
    }

  }

  /* The calendar strip: what sits on each day from `from` to `to`. What is late sits on today. */
  function todayAgenda(guide, from, to) {
    const today = guide && guide.today, asOf = guide && guide.asOf, days = [];
    if (!today || !G.isDate(from) || !G.isDate(to) || to < from) return { from: from || '', to: to || '', days: days, flexible: [], count: 0 };
    const day = c => (c.kind !== 'event' && c.date < asOf ? asOf : c.date);
    for (let d = from, n = 0; d <= to && n < 31; d = G.addDays(d, 1), n++) days.push({ date: d, today: d === asOf, items: today.dated.filter(c => day(c) === d) });
    const flexible = asOf >= from && asOf <= to ? today.flexible.slice() : [];
    return { from: from, to: to, days: days, flexible: flexible, count: days.reduce((sum, x) => sum + x.items.length, 0) + flexible.length };
  }

  /* Ember's one sentence for the card she is looking at. */
  function todayEmber(guide, card) {
    if (!guide || !card) return { text: '', date: '' };
    const date = card.date || '';
    if(card.kind==='openingInventory')return {text:card.status==='timing'?'Check when '+card.title.replace(/^Check timing for /,'')+' can reach your room before rehearsal.':'Open the box and mark where you put '+card.title+'.',date};
    if (card.kind === 'delivery') return card.status === 'expected-late'
      ? { text: 'Your ' + card.title + ' order was expected {date}. Ask for the tracking number, or move the date with Still waiting.', date: date }
      : { text: 'Check the lot dates when you unbox your ' + card.title + ' order.', date: date };
    if (card.kind === 'callback') return card.status === 'overdue'
      ? { text: 'You expected to hear back by {date}. Log the reply if it came, or send a follow-up.', date: date }
      : { text: 'Today is your follow-up day' + (card.targetLabel ? ' for ' + card.targetLabel : '') + '. Log the reply, or copy a follow-up to send.', date: date };
    if (card.kind === 'risk') return { text: 'The quoted wait on this step runs past your target date. Shift the date, or open with fewer services.', date: '' };
    const item = ((guide.roadmap && guide.roadmap.items) || []).find(i => i.id === card.id) || {};
    return { text: item.whyFirst || item.why || '', date: '' };
  }

  /* What a candle shows when she taps it on the Candle Journey: what she saved there, and what is still
     unresolved and touches her opening. It reads the same records My Milestone and My Decision Log read. */
  function journeyChapter(guide, id) {
    const journey = guide && guide.homeJourney, c = journey && (journey.chapters || []).find(x => x.id === id);
    if (!c) return null;
    const out = { id: c.id, n: c.n, label: c.label, title: c.label, state: c.state, kind: 'plan', done: 0, total: 0, decisions: [], open: [], next: null, now: c.now || null, steps: null };
    const tile = (guide.tiles || []).find(x => x.id === id), vision = guide.vision || {};
    if (!tile) {
      if (id === 'services') {
        const names = (vision.services || []).filter(s => s.inVision).map(s => s.name);
        if (names.length) out.decisions.push({ on: '', label: 'Opening with', text: names.join(', '), id: '' });
        if (c.state !== 'lit') out.open.push({ kind: 'todo', id: '', key: '', label: names.length ? 'Complete your service vision' : 'Choose the services you will open with', text: '', date: '' });
      } else if (id === 'menu') {
        const list = vision.offerings || [], mine = vision.myMenu || {};
        if (list.length) out.decisions.push({ on: mine.completedOn || '', label: plural(list.length, 'treatment', 'treatments') + ' on your menu',
          text: list.slice(0, 3).map(o => o.label || o.name).join(', ') + (list.length > 3 ? ' +' + (list.length - 3) : ''), id: '' });
        if (c.state !== 'lit') out.open.push({ kind: 'todo', id: '', key: '', label: list.length ? 'Give a treatment a price and visit time' : 'Price your first treatment', text: '', date: '' });
      } else {
        const review = (guide.money && guide.money.review) || {};
        if (review.reviewedOn) out.decisions.push({ on: review.reviewedOn, label: 'Numbers reviewed', text: review.current ? 'Still current' : 'Updated since your review', id: '' });
        // Build 284: after one review Money is open again only when her plan went over her budget.
        if (c.state !== 'lit' || review.stale) out.open.push({ kind: 'todo', id: '', key: '', label: review.stale ? 'Review your updated numbers' : 'Review what a visit leaves', text: '', date: '' });
      }
      return out;
    }
    const items = ((guide.roadmap && guide.roadmap.items) || []).filter(i => i.tile === id), mine = Object.create(null);
    items.forEach(i => { mine[i.id] = i; });
    out.kind = 'launch'; out.title = tile.label; out.total = tile.total || 0; out.done = tile.done || 0;
    const made = Object.create(null);
    (guide.areas || []).forEach(a => (a.decisions || []).forEach(d => { made[d.id] = d; }));
    const rows = [];
    items.filter(i => i.done && i.completionSource !== 'foundation').forEach(i => {
      const chosen = made[i.id] && made[i.id].chosen;
      // Build 128: a question her menu already answers says so, in place of a bare "Done".
      rows.push({ on: i.completedOn || '', label: i.title, text: chosen ? [chosen.label || chosen.other || '', chosen.detail || ''].filter(Boolean).join(' · ') : i.answeredBy || 'Done', id: i.id });
    });
    ((guide.roadmap && guide.roadmap.replyLog) || []).filter(e => mine[e.id]).forEach(e => rows.push({ on: e.on || '', label: e.title + (e.targetLabel ? ' · ' + e.targetLabel : ''),
      text: G.logText ? G.logText(e) : (e.kind === 'terms' ? 'Terms: ' : 'Reply: ') + e.answer, id: e.id }));
    if (id === 'space') ((guide.spaces && guide.spaces.items) || []).filter(s => s.picked).forEach(s => rows.push({ on: s.termsOn || '', label: (s.name || 'Your suite') + ' · Chosen for opening',
      text: typeof s.rent === 'number' ? '$' + s.rent.toLocaleString('en-US') + ' per month' : 'Rent still to confirm', id: '' }));
    out.decisions = rows.sort((a, b) => (a.on < b.on ? 1 : a.on > b.on ? -1 : 0));
    const blocker = guide.feasibility && guide.feasibility.blocker, asked = Object.create(null);
    if (blocker && mine[blocker.id]) out.open.push({ kind: 'timing', id: blocker.id, key: '', label: blocker.title,
      text: 'The quoted wait runs ' + plural(blocker.days || 0, 'day', 'days') + ' past your target', date: '' });
    ((guide.roadmap && guide.roadmap.callbacks) || []).filter(r => mine[r.id]).forEach(r => { asked[r.id] = true;
      out.open.push({ kind: 'callback', id: r.id, key: r.key, label: (r.subject || r.title) + (r.targetLabel ? ' · ' + r.targetLabel : ''), text: r.overdue ? 'Overdue since {date}' : 'Follow up {date}', date: r.date }); });
    items.filter(i => i.state === 'waiting' && !asked[i.id] && !(blocker && blocker.id === i.id)).forEach(i => out.open.push({ kind: 'waiting', id: i.id, key: '', label: i.title, text: (i.wait && i.wait.label) || 'Waiting to hear back', date: '' }));
    items.filter(i => i.state === 'open' && i.overdue).forEach(i => out.open.push({ kind: 'overdue', id: i.id, key: '', label: i.title, text: 'Past the date you set', date: i.due || '' }));
    const next = items.filter(live).sort((a, b) => a.rank - b.rank)[0];
    out.next = next ? { id: next.id, title: next.title } : null;
    // 1.8.33: her steps here in the four groups a screen shows one at a time. `after` names the step a later one waits for.
    const byRank = (a, b) => a.rank - b.rank;
    const stepRow = i => ({ id: i.id, title: i.title, why: i.whyFirst || i.why || '', minutes: i.minutes || 0, required: !!i.required,
      after: ((i.waitsOn || []).find(w => w && w.state !== 'done') || {}).title || '' });
    out.steps = { ready: items.filter(i => i.state === 'open' && !(i.waitsOn || []).length).sort(byRank).map(stepRow),
      waiting: items.filter(i => i.state === 'waiting').sort(byRank).map(stepRow),
      later: items.filter(i => i.state === 'open' && (i.waitsOn || []).length).sort(byRank).map(stepRow),
      done: items.filter(i => i.done).sort(byRank).map(stepRow) };
    return out;
  }

  function todayCard(guide, ref) {
    const today = guide && guide.today;
    if (!today || typeof ref !== 'string') return null;
    const found = today.queue.find(c => c.ref === ref) || today.choices.find(c => c.ref === ref);
    if (found) return found;
    // A founder may explicitly put a practice record on Today. It does not enter Ember's automatic queue.
    const record = (guide.roadmap?.records || []).find(i => 'task:'+i.id===ref && live(i));
    if (record) return itemCard(record,'this-week');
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

  function portalUrl(value) {
    if(typeof value!=='string' || value.length>350)return '';
    try {
      const url=new URL(value);
      return url.protocol==='https:' && !url.username && !url.password && !url.search && !url.hash ? url.href : '';
    } catch {return '';}
  }
  function clean(raw,t) {
    const portals={};
    for(const [id,value] of Object.entries(t.obj(raw.portals)).slice(0,50)){
      if(/^brand:[a-z0-9-]+$/.test(id) && portalUrl(value))portals[id]=portalUrl(value);
    }
    return Object.keys(portals).length?{portals}:null;
  }
  G.extend({ id: 'today', needs: ['roadmap', 'desk', 'room', 'safety', 'candles', 'calendar'], gives: ['today'], read: read, clean, share:()=>null,
    commands:{saveSupplierPortal(ctx,id,value){
      if(!ctx.knowledge.brands.some(b=>b.id===id) || (value && !portalUrl(value)))return;
      const portals=ctx.slice.portals || (ctx.slice.portals={});
      if(value)portals[id]=portalUrl(value);else delete portals[id];
    }}, functions: { todayCards: todayCards, todayCard: todayCard, todayEmber: todayEmber, todayAgenda: todayAgenda, journeyChapter: journeyChapter } });
});
