// Build 120: the cards on Today (engine/parts/today.js), from the founder's approved card-swap design (December 7).
// Ruby compares Suite A and Suite B, waits on a landlord answer for Suite A, and her Circadia order is expected today.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as f from './fixtures/connected-lib.mjs';

const { G, K, D } = f;
const LANDLORD = 'step:space-landlord', RENT = 'step:space-included';
const RENT_B = 'task:' + RENT + '@s2';

function ruby() {
  let p = f.vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, { name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, minutes: 60, amount, status: 'ready' }, D);
  p = G.setSpace(p, 's1', { name: 'Suite A', rent: 1450 });
  p = G.setSpace(p, 's2', { name: 'Suite B', rent: 1300 });
  p = G.choose(p, K, 'dec:space-type', K.decisions.find(d => d.id === 'dec:space-type').options[0].id, D);
  p = G.setStep(p, K, 'step:space-needs', true, D);
  p = G.setStep(p, K, 'step:space-tour', true, D);
  p = G.scheduleCallback(p, K, LANDLORD, D, 'Is laundry included in the rent?', 's1');
  p = G.setBuy(p, K, 'skincare', { status: 'ordered', product: 'MMV-036', orderedOn: '2026-11-30', eta: D }, D);
  return p;
}

// Build 142: Today shows one card (the founder, December 7: "power of one, we are still showing 3 things here").
test('Today shows one card, in Ember\'s order: a due follow-up, then the delivery expected today, then the best ready work', () => {
  const g = f.guide(ruby()), d = G.todayCards(g, null);
  assert.equal(g.today.size, 1);
  assert.equal(d.cards.length, 1);
  assert.deepEqual([d.cards[0].kind, d.cards[0].targetLabel, d.cards[0].slot, d.cards[0].pick], ['callback', 'Suite A', 0, false]);
  // What follows it is ready behind it, one at a time.
  assert.deepEqual(g.today.queue.slice(0, 3).map(c => c.kind), ['callback', 'delivery', 'task']);
  assert.equal(d.next.ref, 'delivery:skincare', 'the next card Ember would show');
  assert.deepEqual([d.next.title, d.next.status], ['Circadia', 'expected-today']);
  const second = G.todayCards(g, { on: D, picks: [''], aside: [d.cards[0].ref] });
  assert.deepEqual([second.cards.length, second.cards[0].ref], [1, 'delivery:skincare']);
  const third = G.todayCards(g, { on: D, picks: [''], aside: [d.cards[0].ref, 'delivery:skincare'] });
  assert.deepEqual([third.cards.length, third.cards[0].kind], [1, 'task']);
  assert.deepEqual(g.today.deliveries.expected, ['skincare']);
});

test('the swap sheet offers the rent task once per suite, and her pick becomes the one card', () => {
  const g = f.guide(ruby());
  assert.ok(g.today.choices.some(c => c.ref === RENT_B && c.targetLabel === 'Suite B'));
  assert.ok(g.today.choices.some(c => c.ref === 'task:' + RENT + '@s1'));
  const before = G.todayCards(g, null);
  const after = G.todayCards(g, { on: D, picks: [RENT_B], aside: [before.cards[0].ref] });
  assert.deepEqual([after.cards.length, after.cards[0].ref, after.cards[0].pick], [1, RENT_B, true]);
  assert.notEqual(after.next.ref, before.cards[0].ref, 'the card she swapped away does not come straight back');
  assert.deepEqual(after.saved.picks, [RENT_B]);
  // A pick an older build saved for a second or third card is not a pick for the one card.
  const old = G.todayCards(g, { on: D, picks: ['', RENT_B, ''], aside: [] });
  assert.deepEqual([old.cards.length, old.cards[0].ref, old.cards[0].pick], [1, before.cards[0].ref, false]);
  assert.deepEqual(old.saved.picks, ['']);
});

test('swapping changes only what Today shows: the order, its calendar date, the follow-up, Money and readiness stay', () => {
  const p = ruby(), g = f.guide(p), copy = JSON.stringify(g);
  G.todayCards(g, { on: D, picks: [RENT_B], aside: ['delivery:skincare'] });
  assert.equal(JSON.stringify(g), copy, 'todayCards reads the guide and changes nothing');
  const delivery = g.calendar.events.find(e => e.kind === 'delivery' && e.ref === 'skincare');
  assert.ok(delivery, 'the order is on the calendar');
  assert.equal(delivery.date, D);
  assert.equal(delivery.title, 'Delivery: Circadia');
  assert.ok(g.roadmap.callbacks.some(r => r.key === LANDLORD + '@s1'));
});

test('a set-aside card returns the next day; her pick stays until the task is finished', () => {
  const p = ruby(), next = f.guide(p, { asOf: G.addDays(D, 1) });
  const first = G.todayCards(f.guide(p), null).cards[0].ref;
  // Set aside today, Ember's first card is back tomorrow.
  const back = G.todayCards(next, { on: D, picks: [''], aside: [first] });
  assert.equal(back.cards[0].ref, first);
  assert.deepEqual(back.saved.aside, []);
  assert.equal(next.today.queue.find(c => c.ref === 'delivery:skincare').status, 'expected-late', 'the late delivery is still waiting its turn');
  // Her pick is still the card tomorrow, and leaves once she finishes it.
  const saved = { on: D, picks: [RENT_B], aside: ['delivery:skincare'] };
  const tomorrow = G.todayCards(next, saved);
  assert.deepEqual([tomorrow.cards.length, tomorrow.cards[0].ref, tomorrow.cards[0].pick], [1, RENT_B, true]);
  assert.deepEqual(tomorrow.saved.aside, []);
  const finished = f.guide(G.setStep(p, K, RENT, true, D));
  const after = G.todayCards(finished, saved);
  assert.ok(!after.cards.some(c => c.ref === RENT_B), 'a finished pick leaves Today');
  assert.deepEqual([after.cards.length, after.cards[0].pick], [1, false], 'Ember fills the card again');
  assert.equal(after.saved.picks[0], '');
});

test('marking the order received takes it off Today and off the calendar', () => {
  const p = G.setBuy(ruby(), K, 'skincare', { status: 'received' }, D), g = f.guide(p);
  assert.ok(!g.today.queue.some(c => c.kind === 'delivery'));
  assert.ok(!g.calendar.events.some(e => e.kind === 'delivery'));
  assert.deepEqual(g.today.deliveries.received, ['skincare']);
});

test('a founder with one task left sees one card and nothing to swap it for', () => {
  let p = f.finished();
  p = G.setStep(p, K, 'step:open-soft', false, D);
  const g = f.guide(p), d = G.todayCards(g, null);
  const live = g.roadmap.items.filter(i => i.state === 'open' || i.state === 'waiting');
  assert.equal(live.length, 1, 'one task left: ' + live.map(i => i.id).join(', '));
  assert.equal(d.cards.length, 1);
  assert.equal(d.cards[0].id, live[0].id);
  assert.equal(g.today.choices.filter(c => !d.cards.some(x => x.ref === c.ref)).length, 0);
  assert.equal(d.next, null);
});

test('a pick that no longer resolves is dropped and Ember fills the card', () => {
  const g = f.guide(ruby());
  for (const picks of [['task:step:nothing-here'], ['garbage', RENT_B], [7], 'x', null]) {
    const d = G.todayCards(g, { on: D, picks: picks, aside: 'x' });
    assert.deepEqual([d.cards.length, d.cards[0].pick], [1, false], JSON.stringify(picks));
    assert.deepEqual(d.saved.picks, ['']);
  }
});

// Build 121: the final Today layout (the founder's picture and calendar addendum, December 7).
test('the three rows say something real: a delivery on its way, the brand in her plan, and Service Safety for her menu', () => {
  const s = f.guide(ruby()).today.shortcuts;
  assert.deepEqual([s.inventory.ordered, s.inventory.due, s.inventory.text], [1, 1, '1 delivery expected']);
  assert.equal(s.suppliers.brands.length, 1);
  assert.equal(s.suppliers.brands[0].name, 'Circadia');
  assert.match(s.suppliers.brands[0].link, /^https:\/\//);
  assert.equal(s.suppliers.text, 'Circadia · Open supplier account');
  assert.ok(s.suppliers.task.startsWith('step:sup-') || s.suppliers.task === 'dec:skincare', 'the Vendors & Backbar milestone that is open now');
  // Build 154: her two priced facials count, so Service Safety is open for her menu.
  assert.equal(s.safety.state, 'locked');
  assert.match(s.safety.text, /^For your facial menu/);
  assert.deepEqual([f.guide(f.vision()).today.shortcuts.safety.state, f.guide(f.vision()).today.shortcuts.safety.text], ['draft', 'Opens once a treatment is priced']);
  const locked = f.guide(f.lockedMenu(f.menu(f.vision(), { single: 65 }))).today.shortcuts;
  assert.equal(locked.safety.state, 'locked');
  assert.match(locked.safety.text, /^For your facial menu/);
  assert.equal(locked.inventory.text, '', 'nothing on order: the screen says its own line');
  assert.ok(['none', 'draft', 'locked'].includes(f.guide(f.begin()).today.shortcuts.safety.state));
});

test('the calendar strip: every dated thing sits on its day, whether or not Today shows it', () => {
  const later = G.addDays(D, 2);
  let p = ruby();
  p = G.scheduleCallback(p, K, LANDLORD, later, 'Is the sink included?', 's2');
  const g = f.guide(p), week = G.todayAgenda(g, g.desk.weekOf, g.desk.weekEnd);
  assert.equal(week.days.length, 7);
  const on = date => week.days.find(d => d.date === date).items.map(c => c.ref);
  assert.ok(on(D).includes('delivery:skincare'));
  assert.ok(on(D).includes('callback:' + LANDLORD + '@s1'));
  if (later <= g.desk.weekEnd) assert.ok(on(later).includes('callback:' + LANDLORD + '@s2'));
  assert.ok(week.days.find(d => d.date === D).today);
  // Swapping a card off Today is a device preference: the agenda reads the plan and does not know about it.
  const day = G.todayAgenda(g, D, D);
  assert.equal(day.days.length, 1);
  assert.ok(day.days[0].items.some(c => c.kind === 'delivery'));
  // What is late sits on today, and a row is the same card: the same ref, so the same action.
  const late = f.guide(p, { asOf: G.addDays(later, 3) });
  const today = G.todayAgenda(late, late.asOf, late.asOf).days[0].items;
  assert.ok(today.some(c => c.ref === 'callback:' + LANDLORD + '@s2' && c.status === 'overdue'));
  assert.ok(today.some(c => c.ref === 'delivery:skincare'));
  // An empty day is empty; a range that does not hold today has no flexible steps.
  const empty = G.todayAgenda(g, G.addDays(g.desk.weekEnd, 30), G.addDays(g.desk.weekEnd, 30));
  assert.deepEqual([empty.days[0].items.length, empty.flexible.length], [0, 0]);
  assert.deepEqual(G.todayAgenda(g, 'x', D).days, []);
});

test('Flexible this week: a step she put on this week with no date of its own', () => {
  let p = ruby();
  p = G.pinStep(p, K, 'step:sup-list', D);
  const g = f.guide(p), week = G.todayAgenda(g, g.desk.weekOf, g.desk.weekEnd);
  assert.ok(week.flexible.some(c => c.ref === 'task:step:sup-list'), JSON.stringify(week.flexible.map(c => c.ref)));
  assert.ok(!week.days.some(d => d.items.some(c => c.ref === 'task:step:sup-list')), 'not on a day until it has a date');
});

test('Ember says one sentence about the card she is looking at, with no em dash', () => {
  // Ember's sentence is about whichever card is showing: here each of the first three in her order.
  const g = f.guide(ruby()), cards = g.today.queue;
  assert.equal(G.todayEmber(g, G.todayCards(g, null).cards[0]).text, G.todayEmber(g, cards.find(c => c.kind === 'callback')).text);
  const delivery = G.todayEmber(g, cards.find(c => c.kind === 'delivery'));
  assert.equal(delivery.text, 'Check the lot dates when you unbox your Circadia order.');
  const callback = G.todayEmber(g, cards.find(c => c.kind === 'callback'));
  assert.match(callback.text, /follow-up day for Suite A/);
  const task = G.todayEmber(g, cards.find(c => c.kind === 'task'));
  assert.ok(task.text.length > 0);
  for (const s of [delivery, callback, task]) assert.ok(!/—/.test(s.text));
  assert.deepEqual(G.todayEmber(g, null), { text: '', date: '' });
  const late = f.guide(ruby(), { asOf: G.addDays(D, 2) });
  const lateCard = late.today.queue.find(c => c.kind === 'delivery');
  assert.match(G.todayEmber(late, lateCard).text, /was expected \{date\}/);
  assert.equal(G.todayEmber(late, lateCard).date, D);
});

test('a candle on the Candle Journey: what she decided there, what is still open, and where to go next', () => {
  let p = ruby();
  const g = f.guide(p);
  assert.deepEqual(g.homeJourney.chapters.slice(3).map(c => c.n + ' ' + c.id), ['04 business', '05 space', '06 vendors', '07 digital']);
  const vendors = G.journeyChapter(g, 'vendors'), opening = G.journeyChapter(g, 'digital');
  assert.deepEqual([vendors.n, vendors.title, vendors.kind], ['06', 'Vendors & Backbar', 'launch']);
  assert.deepEqual([opening.n, opening.title], ['07', 'Booking & Opening']);
  assert.ok(opening.next && g.roadmap.items.find(i => i.id === opening.next.id).tile === 'digital');
  const space = G.journeyChapter(g, 'space');
  const choice = space.decisions.find(d => d.id === 'dec:space-type');
  assert.ok(choice && choice.text.length > 0 && choice.on === D, 'her choice, in her words, with its date');
  assert.ok(space.open.some(o => o.kind === 'callback' && o.key === LANDLORD + '@s1' && /Suite A/.test(o.label)));
  assert.equal(space.done, g.tiles.find(t => t.id === 'space').done);
  // She logs the landlord's reply: the follow-up closes, and her dated answer is among what she decided.
  p = G.logCallbackReply(p, K, LANDLORD, D, 'Laundry is included, two loads a day.', 's1');
  const after = G.journeyChapter(f.guide(p), 'space');
  assert.ok(!after.open.some(o => o.kind === 'callback'));
  assert.ok(after.decisions.some(d => /Laundry is included/.test(d.text) && /Suite A/.test(d.label) && d.on === D));
  // The planning candles say what she saved and what would light them.
  const menu = G.journeyChapter(g, 'menu');
  assert.equal(menu.kind, 'plan');
  assert.match(menu.decisions[0].label, /^2 treatments on your menu/);
  assert.equal(menu.open.length, 0, 'a menu that counts is lit: nothing open (Build 154)');
  assert.equal(G.journeyChapter(g, 'nope'), null);
});

test('renaming chapters 06 and 07 moves nothing she saved: steps, follow-ups and Money lines keep their tile ids', () => {
  const g = f.guide(ruby());
  const tileOf = id => g.roadmap.items.find(i => i.id === id).tile;
  assert.equal(tileOf('step:sup-list'), 'vendors');
  assert.equal(tileOf('dec:booking'), 'digital');
  assert.equal(tileOf('step:open-soft'), 'digital', 'opening week sits in Booking & Opening');
  assert.equal(g.roadmap.callbacks[0].tile, 'space');
  const keys = g.money.board.monthly.groups.map(x => x.key).filter(k => k === 'vendors' || k === 'digital');
  assert.deepEqual(keys, keys.slice().sort((a, b) => (a === 'vendors' ? -1 : 1)), 'Money lists Vendors & Backbar before Booking & Opening');
});
