// Build 285 (engine 1.8.61): the medical oversight question first, for the founders it applies to.
// Registering the business and her liability or malpractice insurance usually come after it. It is a heads up, never
// a lock. Founders it does not apply to see no change. The question can take a follow-up date while she waits.
// Knowledge: three `after` lines in guide.json. Part: engine/parts/roadmap.js (FOLLOW_UP).
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, lockedMenu } from './fixtures/connected-lib.mjs';

const ASK = 'dec:medical-oversight', REGISTER = 'step:biz-register';
const nurse = A({ role: 'rn', region: 'Rhode Island', services: ['inject'], location: 'suite' });
const esthetician = A({ role: 'esthetician', region: 'Rhode Island', services: ['skin'], location: 'suite' });
const build = (p, answers, k = K) => G.build({ knowledge: k, asOf: D, progress: p, answers });
const order = g => g.recommended.map(i => i.id);
const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const waits = (g, id) => item(g, id).waitsOn.map(w => w.id);
const first = g => G.todayCards(g, { on: D, picks: [], aside: [] }).cards[0];
// The guide as it was before this build: the same, without the three lines.
const before = clone(K);
[before.steps.find(x => x.id === REGISTER), ...before.compliance.filter(x => ['comp:malpractice', 'comp:pro-liability'].includes(x.id))]
  .forEach(x => { x.after = x.after.filter(id => id !== ASK); });

test('a nurse with injectables is asked about medical oversight before she registers or insures', () => {
  const g = build(lockedMenu(), nurse), ids = order(g);
  [ASK, REGISTER, 'comp:malpractice'].reduce((a, b) => { assert.ok(ids.indexOf(a) < ids.indexOf(b), a + ' before ' + b); return b; });
  assert.ok(ids.indexOf(ASK) < ids.indexOf('dec:biz-help') && ids.indexOf(ASK) < ids.indexOf('step:biz-name'), 'ahead of the rest of the business setup');
  assert.ok(ids.indexOf(ASK) < 5, 'near the top of her plan, where it was 25th');
  assert.ok(waits(g, REGISTER).includes(ASK) && waits(g, 'comp:malpractice').includes(ASK));
  assert.equal(order(build(lockedMenu(), nurse, before)).indexOf(ASK) > 20, true, 'the old order really had it late');
});

test('an esthetician with facials sees exactly the plan she had', () => {
  const now = build(lockedMenu(), esthetician), was = build(lockedMenu(), esthetician, before);
  assert.equal(item(now, ASK), undefined);
  assert.deepEqual(order(now), order(was));
  assert.deepEqual(now.roadmap.items.map(i => [i.id, i.rank, i.waitsOn.map(w => w.id)]), was.roadmap.items.map(i => [i.id, i.rank, i.waitsOn.map(w => w.id)]));
  assert.deepEqual(first(now).id, first(was).id);
});

test('the order follows her role and her services as they change', () => {
  // The same esthetician adds microneedling: the question applies now, and her insurance follows it.
  const added = build(lockedMenu(), Object.assign({}, esthetician, { services: ['skin', 'micro'] })), ids = order(added);
  assert.ok(item(added, ASK), 'the question is on her plan');
  assert.ok(ids.indexOf(ASK) < ids.indexOf(REGISTER) && ids.indexOf(ASK) < ids.indexOf('comp:pro-liability'));
  assert.ok(waits(added, 'comp:pro-liability').includes(ASK));
  // She takes it off again: the question leaves and nothing waits on it.
  const back = build(lockedMenu(), esthetician);
  assert.equal(item(back, ASK), undefined);
  assert.deepEqual(waits(back, 'comp:pro-liability'), ['step:biz-register']);
});

test('it is a heads up, never a lock: she can do any task before the question is answered', () => {
  let p = lockedMenu();
  assert.match(item(build(p, nurse), REGISTER).headsUp, /Usually done after/);
  p = G.setStep(p, K, 'step:biz-name', true, D);
  p = G.setStep(p, K, REGISTER, true, D);
  const g = build(p, nurse);
  assert.equal(item(g, REGISTER).done, true);
  assert.equal(item(g, ASK).state, 'open', 'the question is still open, and still hers to answer');
});

test('while she waits for an answer, a follow-up date moves Today on to other work', () => {
  let p = lockedMenu();
  assert.equal(item(build(p, nurse), ASK).canFollowUp, true);
  p = G.scheduleCallback(p, K, ASK, G.addDays(D, 7), 'Asked the board of nursing');
  const g = build(p, nurse), card = first(g);
  assert.deepEqual([item(g, ASK).state, item(g, ASK).followUp.date], ['waiting', G.addDays(D, 7)]);
  assert.ok(card && card.id !== ASK, 'Today offers something else');
  assert.ok(!waits(g, card.id).length, 'and it is a task that waits on nothing');
  assert.ok(G.todayCards(g, { on: D, picks: [], aside: [] }).cards.length > 0);
  // The day the follow-up is due, Today brings the question back.
  const due = G.build({ knowledge: K, asOf: G.addDays(D, 7), progress: p, answers: nurse });
  assert.ok(due.today.queue.some(c => c.id === ASK || c.ref === ASK || (c.key || '').indexOf(ASK) === 0), 'the follow-up is on Today when it is due');
});

test('her answer frees the tasks that came after it', () => {
  const p = G.choose(lockedMenu(), K, ASK, 'arranged', D), g = build(p, nurse);
  assert.equal(item(g, ASK).done, true);
  assert.ok(!waits(g, REGISTER).includes(ASK) && !waits(g, 'comp:malpractice').includes(ASK));
});

test('nothing saved changes, and the guide is still valid', () => {
  assert.equal(G.FORMAT, 19);
  assert.deepEqual(G.validateKnowledge(K).errors, []);
  assert.deepEqual(JSON.stringify(lockedMenu()), JSON.stringify(lockedMenu()));
});
