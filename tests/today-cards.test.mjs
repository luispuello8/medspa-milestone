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

test('Ember fills three cards: a due follow-up, then the delivery expected today, then the best ready work', () => {
  const g = f.guide(ruby()), d = G.todayCards(g, null);
  assert.equal(d.cards.length, 3);
  assert.deepEqual(d.cards.map(c => c.kind), ['callback', 'delivery', 'task']);
  assert.equal(d.cards[0].targetLabel, 'Suite A');
  assert.equal(d.cards[1].ref, 'delivery:skincare');
  assert.equal(d.cards[1].title, 'Circadia');
  assert.equal(d.cards[1].status, 'expected-today');
  assert.deepEqual(d.cards.map(c => c.slot), [0, 1, 2]);
  assert.ok(d.next, 'the next card Ember would show');
  assert.deepEqual(g.today.deliveries.expected, ['skincare']);
});

test('the swap sheet offers the rent task once per suite, and a swap keeps her pick in the same slot', () => {
  const g = f.guide(ruby());
  assert.ok(g.today.choices.some(c => c.ref === RENT_B && c.targetLabel === 'Suite B'));
  assert.ok(g.today.choices.some(c => c.ref === 'task:' + RENT + '@s1'));
  const before = G.todayCards(g, null);
  const after = G.todayCards(g, { on: D, picks: ['', RENT_B, ''], aside: ['delivery:skincare'] });
  assert.equal(after.cards[1].ref, RENT_B);
  assert.equal(after.cards[1].pick, true);
  assert.equal(after.cards[0].ref, before.cards[0].ref, 'the card before it stays');
  assert.equal(after.cards[2].ref, before.cards[2].ref, 'the card after it stays');
  assert.ok(!after.cards.some(c => c.ref === 'delivery:skincare'), 'the swapped card does not come straight back');
  assert.deepEqual(after.saved.picks, ['', RENT_B, '']);
});

test('swapping changes only what Today shows: the order, its calendar date, the follow-up, Money and readiness stay', () => {
  const p = ruby(), g = f.guide(p), copy = JSON.stringify(g);
  G.todayCards(g, { on: D, picks: ['', RENT_B, ''], aside: ['delivery:skincare'] });
  assert.equal(JSON.stringify(g), copy, 'todayCards reads the guide and changes nothing');
  const delivery = g.calendar.events.find(e => e.kind === 'delivery' && e.ref === 'skincare');
  assert.ok(delivery, 'the order is on the calendar');
  assert.equal(delivery.date, D);
  assert.equal(delivery.title, 'Delivery: Circadia');
  assert.ok(g.roadmap.callbacks.some(r => r.key === LANDLORD + '@s1'));
});

test('a set-aside card returns the next day; her pick stays until the task is finished', () => {
  const p = ruby(), next = f.guide(p, { asOf: G.addDays(D, 1) });
  const saved = { on: D, picks: ['', RENT_B, ''], aside: ['delivery:skincare'] };
  const tomorrow = G.todayCards(next, saved);
  assert.equal(tomorrow.cards[1].ref, RENT_B, 'her pick is still in slot 2');
  assert.ok(tomorrow.cards.some(c => c.ref === 'delivery:skincare'), 'the late delivery is back');
  assert.equal(tomorrow.cards.find(c => c.ref === 'delivery:skincare').status, 'expected-late');
  assert.deepEqual(tomorrow.saved.aside, []);
  const finished = f.guide(G.setStep(p, K, RENT, true, D));
  const after = G.todayCards(finished, saved);
  assert.ok(!after.cards.some(c => c.ref === RENT_B), 'a finished pick leaves Today');
  assert.equal(after.cards.length, 3, 'Ember fills the empty slot');
  assert.equal(after.saved.picks[1], '');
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

test('a pick that no longer resolves is dropped and Ember fills the slot', () => {
  const g = f.guide(ruby()), d = G.todayCards(g, { on: D, picks: ['task:step:nothing-here', 'garbage', 7], aside: 'x' });
  assert.equal(d.cards.length, 3);
  assert.ok(d.cards.every(c => !c.pick));
  assert.deepEqual(d.saved.picks, ['', '', '']);
});
