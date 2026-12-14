// Build 282 (engine 1.8.59): the order of a few tasks, and one reading of an expired record.
// The room follows the space, payments follow the booking tool, and a record on file whose renewal date has passed
// is open again on My Road and on Today, as Service Safety and the records summary already read it.
// Part: engine/parts/roadmap.js. Knowledge: `after` on a choice or a step, `connect.roadmap.copy.expired`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, lockedMenu } from './fixtures/connected-lib.mjs';

const answers = A({ role: 'esthetician', region: 'Rhode Island', services: ['skin'], location: 'suite' });
const build = p => G.build({ knowledge: K, asOf: D, progress: p, answers });
const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const rank = (g, id) => g.recommended.find(i => i.id === id).rank;
const waits = (g, id) => item(g, id).waitsOn.map(w => w.id);
const PAST = G.addDays(D, -30), NEXT_YEAR = G.addDays(D, 365);

test('the room follows the space: she is asked about a room after she has seen one', () => {
  const g = build(lockedMenu());
  ['dec:space-type', 'step:space-tour', 'step:room-measure'].reduce((a, b) => { assert.ok(rank(g, a) < rank(g, b), a + ' before ' + b); return b; });
  ['step:space-tour', 'step:space-included', 'dec:room-buy', 'step:room-order'].reduce((a, b) => { assert.ok(rank(g, a) < rank(g, b), a + ' before ' + b); return b; });
  assert.deepEqual(waits(g, 'dec:room-buy'), ['step:space-included']);
  assert.deepEqual(waits(g, 'step:room-measure'), ['step:space-tour']);
  assert.equal(item(g, 'dec:room-buy').headsUp, 'Usually done after "Ask what the rent includes".');
  // Today does not offer the furnishing choice while the space questions are open.
  assert.ok(!g.today.queue.some(q => q.id === 'dec:room-buy'));
});

test('a choice that usually comes later is a heads up, never a lock', () => {
  const p = G.choose(lockedMenu(), K, 'dec:room-buy', 'essentials', D), g = build(p);
  assert.equal(item(g, 'dec:room-buy').done, true, 'she may choose out of order');
  // Once what comes first is done, nothing is waited on.
  const q = G.setStep(lockedMenu(), K, 'step:space-included', true, D);
  assert.deepEqual(waits(build(q), 'dec:room-buy'), []);
});

test('payments follow the booking tool', () => {
  const p = G.choose(lockedMenu(), K, 'dec:booking', 'gg', D), g = build(p);
  assert.ok(rank(g, 'step:booking-start') < rank(g, 'step:booking-pay'));
  assert.deepEqual(waits(g, 'step:booking-pay').sort(), ['step:bank', 'step:booking-start']);
  // A founder with her own tool has no trial step, and payments wait only on the bank.
  const own = build(G.choose(lockedMenu(), K, 'dec:booking', 'other', D));
  if (item(own, 'step:booking-pay') && !item(own, 'step:booking-start')) assert.deepEqual(waits(own, 'step:booking-pay'), ['step:bank']);
});

test('an expired record reads the same everywhere: open on My Road, first on Today, counted once', () => {
  const p = G.setComply(lockedMenu(), K, 'comp:pro-liability', 'onfile', PAST), g = build(p), row = item(g, 'comp:pro-liability');
  assert.deepEqual([row.state, row.done, row.expired, row.completionSource], ['open', false, true, '']);
  assert.equal(row.how, K.connect.roadmap.copy.expired);
  assert.equal(row.whyFirst, K.connect.roadmap.copy.expired);
  assert.equal(row.wait.state, 'over', 'the wait of her first application is not asked again');
  assert.deepEqual(row.waitsOn, [], 'it waits on nothing, even with the business not registered');
  assert.equal(row.rank, 1);
  assert.equal(g.today.queue[0].id, 'comp:pro-liability');
  assert.equal(g.complySummary.attention, 1);
  assert.equal(g.complySummary.onFile, 0);
  assert.equal(g.comply.find(c => c.id === 'comp:pro-liability').expired, true);
  assert.ok(g.calendar.events.some(e => e.kind === 'renewal' && e.ref === 'comp:pro-liability'), 'the calendar keeps the date');
});

test('renewing it closes it again, and a record in date was never opened', () => {
  const lapsed = G.setComply(lockedMenu(), K, 'comp:pro-liability', 'onfile', PAST);
  const renewed = G.setComply(lapsed, K, 'comp:pro-liability', 'onfile', NEXT_YEAR), g = build(renewed), row = item(g, 'comp:pro-liability');
  assert.deepEqual([row.state, row.done, row.expired, row.completionSource], ['done', true, false, 'record']);
  assert.ok(!g.today.queue.some(q => q.id === 'comp:pro-liability'));
  assert.equal(g.complySummary.attention, 0);
  // No date at all is still on file: only a date that has passed opens it.
  const undated = item(build(G.setComply(lockedMenu(), K, 'comp:pro-liability', 'onfile', '')), 'comp:pro-liability');
  assert.deepEqual([undated.done, undated.expired], [true, false]);
});

test('nothing saved changes: the same plan, read a new way', () => {
  const p = G.setComply(lockedMenu(), K, 'comp:pro-liability', 'onfile', PAST), before = JSON.stringify(p);
  build(p);
  assert.equal(JSON.stringify(p), before);
  assert.equal(G.FORMAT, 18);
});

test('the guide is checked: a choice may only name a task that exists, and the order never goes round', () => {
  const bad = clone(K); bad.decisions.find(d => d.id === 'dec:room-buy').after = ['step:no-such-step'];
  assert.match(G.validateKnowledge(bad).errors.join('\n'), /dec:room-buy: `after` names an unknown item/);
  const loop = clone(K); loop.decisions.find(d => d.id === 'dec:space-type').after = ['step:room-order'];
  assert.match(G.validateKnowledge(loop).errors.join('\n'), /goes round in a circle/);
  const quiet = clone(K); delete quiet.connect.roadmap.copy.expired;
  assert.notDeepEqual(G.validateKnowledge(quiet).errors, []);
  assert.deepEqual(G.validateKnowledge(K).errors, []);
  assert.doesNotMatch(K.connect.roadmap.copy.expired, /\b(must|required)\b|—/i);
});
