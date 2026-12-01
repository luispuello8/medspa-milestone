// Engine 1.7.13: a memory for her open items (register E-44; the founder's decision of December 1, 2026).
// The engine works out what is open. This records its life: when it appeared, the day she chose for it, when she
// said she had asked, and when it closed. Dates only. Nothing is decided for her, and nothing else in her plan moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01', LATER = G.addDays(D, 7);
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const QUOTE = 'quote-needed:laser-hair:MMV-086';

/* Ruby: a signature facial and laser hair removal on $20,000, the Candela preferred, her own $18,000 estimate, saved. */
function ruby() {
  let p = G.begin({ openingDate: G.addDays(D, 98) }, D);
  p = G.setCapital(p, 20000);
  p = G.setTreatmentIntent(G.setIntent(p, K, 'skin', 'open', D), K, 'trt:signature', 'open', D);
  p = G.setTreatmentIntent(G.setIntent(p, K, 'devices', 'open', D), K, 'trt:laser-hair-removal', 'open', D);
  p = G.setPreference(p, K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  p = G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D);
  return G.saveVision(p, K, D);
}
const without = (p, field) => { const c = JSON.parse(JSON.stringify(p)); delete c[field]; delete c.v; return JSON.stringify(c); };

test('the format: a plan with no memory stays as it was; the memory raises it to level 3', () => {
  assert.equal(G.FORMAT, 3);
  const p = ruby();
  assert.equal(p.v, 2, 'her estimate is level 2; nothing remembered yet');
  assert.deepEqual(p.items, {});
  const r = G.remember(input(p));
  assert.equal(r.v, 3);
  assert.ok(Object.keys(r.items).length > 0);
  // A plan saved by a newer version is still never touched.
  const future = Object.assign(JSON.parse(JSON.stringify(r)), { v: G.FORMAT + 1, reminders: { email: true } });
  assert.equal(JSON.stringify(G.remember(input(future))), JSON.stringify(future));
  assert.equal(JSON.stringify(G.scheduleItem(future, QUOTE, LATER)), JSON.stringify(future));
});

test('remember: each open item gets the day it appeared, and nothing else in her plan changes', () => {
  const p = ruby(), before = without(p, 'items');
  const r = G.remember(input(p));
  const ids = G.attention(input(p)).map(x => x.id);
  assert.deepEqual(Object.keys(r.items).sort(), ids.slice().sort(), 'one memory per open item');
  for (const id of ids) assert.deepEqual(r.items[id], { since: D });
  assert.equal(without(r, 'items'), before, 'her choices, money and vision are untouched');
  // Remembering again on a later day adds nothing and moves nothing.
  const again = G.remember(input(r, LATER));
  assert.equal(JSON.stringify(again.items), JSON.stringify(r.items));
});

test('attention reads the memory: the real day it appeared, the day she chose, waiting, overdue', () => {
  let p = G.remember(input(ruby()));
  let q = G.attention(input(p, LATER)).find(x => x.id === QUOTE);
  assert.deepEqual([q.since, q.due, q.asked, q.status, q.overdue, q.waiting], [D, '', '', 'open', false, false]);
  p = G.scheduleItem(p, QUOTE, G.addDays(D, 3));
  q = G.attention(input(p)).find(x => x.id === QUOTE);
  assert.deepEqual([q.due, q.status], [G.addDays(D, 3), 'scheduled']);
  q = G.attention(input(p, LATER)).find(x => x.id === QUOTE);
  assert.deepEqual([q.status, q.overdue], ['overdue', true], 'the day she chose has passed');
  p = G.askedItem(p, QUOTE, G.addDays(D, 3));
  q = G.attention(input(p, G.addDays(D, 4))).find(x => x.id === QUOTE);
  assert.deepEqual([q.asked, q.waiting, q.status], [G.addDays(D, 3), true, 'waiting'], 'waiting on Candela');
  assert.equal(G.attention(input(p, LATER)).find(x => x.id === QUOTE).status, 'waiting', 'she did her part on time: waiting, not late, after the day has passed');
  // Taking it back.
  p = G.askedItem(G.scheduleItem(p, QUOTE, null), QUOTE, null);
  assert.deepEqual(p.items[QUOTE], { since: D });
  // Nothing is written for an item that was never remembered, or for one already closed.
  assert.equal(JSON.stringify(G.scheduleItem(p, 'quote-needed:laser-hair:MMV-999', LATER)), JSON.stringify(p));
});

test('the item finishes itself: recording the quote closes "request a quote" on that day, and it moves to what she finished', () => {
  let p = G.scheduleItem(G.remember(input(ruby())), QUOTE, G.addDays(D, 3));
  p = G.setBuy(p, K, 'laser-hair', { product: 'MMV-086', quote: 17500, validUntil: G.addDays(D, 30) }, LATER);
  p = G.remember(input(p, LATER));
  assert.deepEqual(p.items[QUOTE], { since: D, due: G.addDays(D, 3), done: LATER });
  const a = G.actions(input(p, LATER));
  assert.ok(!a.open.some(x => x.id === QUOTE));
  assert.deepEqual(a.done[0], { id: QUOTE, reason: 'quote-needed', subject: 'laser-hair', since: D, due: G.addDays(D, 3), asked: '', done: LATER });
  // She takes the quote back out: the item is open again, as a new occurrence, with its own start.
  p = G.remember(input(G.setBuy(p, K, 'laser-hair', { quote: null, product: null, estimate: 18000 }, G.addDays(D, 9)), G.addDays(D, 9)));
  assert.deepEqual(p.items[QUOTE], { since: G.addDays(D, 9) });
});

test('her chosen day is on her calendar and in the file for her phone, and leaves both when the item closes', () => {
  let p = G.scheduleItem(G.remember(input(ruby())), QUOTE, G.addDays(D, 3));
  const g = G.build(input(p));
  const ev = g.events.find(e => e.kind === 'action');
  assert.deepEqual([ev.date, ev.title, ev.ref, ev.waiting], [G.addDays(D, 3), 'Request a quote: Candela GentleMax Pro Plus', QUOTE, false]);
  assert.ok(g.thisWeek.some(e => e.ref === QUOTE), 'it is in her week');
  assert.match(G.ics(g), /SUMMARY:Request a quote: Candela GentleMax Pro Plus/);
  p = G.remember(input(G.setBuy(p, K, 'laser-hair', { product: 'MMV-086', quote: 17500, validUntil: G.addDays(D, 30) }, LATER), LATER));
  const g2 = G.build(input(p, LATER));
  assert.ok(!g2.events.some(e => e.kind === 'action'));
  assert.doesNotMatch(G.ics(g2), /Request a quote/);
  // Every kind of item has a plain label.
  const labels = G.build(input(G.remember(input(ruby())))).events;
  assert.ok(labels.every(e => e.title));
});

test('the memory is dates only and travels in the shareable copy; a damaged memory is dropped, never trusted', () => {
  const p = G.scheduleItem(G.remember(input(ruby())), QUOTE, LATER);
  const shared = G.shareable(p);
  assert.deepEqual(shared.items[QUOTE], { since: D, due: LATER });
  assert.equal(shared.v, 3);
  const bad = JSON.parse(JSON.stringify(p));
  bad.items['not valid key!'] = { since: D }; bad.items[QUOTE].note = 'she said'; bad.items['quote-needed:x:y'] = { due: LATER };
  const c = G.normalize(bad);
  assert.deepEqual(c.items[QUOTE], { since: D, due: LATER });
  assert.deepEqual(Object.keys(c.items).sort(), Object.keys(p.items).sort());
});

test('the memory keeps room: the oldest closed items make way after 80', () => {
  let p = G.remember(input(ruby()));
  for (let i = 0; i < 85; i++) p.items['quote-expired:laser-hair:2026-01-' + String((i % 28) + 1).padStart(2, '0') + ':' + i] = { since: '2026-01-01', done: G.addDays('2026-01-02', i) };
  p = G.remember(input(G.normalize(p)));
  assert.ok(Object.keys(p.items).length <= 80);
  assert.ok(p.items[QUOTE], 'open items are never dropped');
});
