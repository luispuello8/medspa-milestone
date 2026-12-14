// Build 279 (engine 1.8.57): she can pick and buy her web address before she chooses where her email lives.
// The workspace audit (December 14, 2026) found the two domain steps only existed after a Google or Microsoft choice.
// An area can now list steps she may start early. Until their decision brings them they can wait: they hold nothing
// back and are never late. Nothing new is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, begin, lockedMenu, clone } from './fixtures/connected-lib.mjs';

const PICK = 'step:domain-pick', BUY = 'step:domain-buy', COST = 'cost:domain';
// The same knowledge without the early list: what the engine did before this build.
const BEFORE = clone(K); delete BEFORE.areas.find(a => a.id === 'digital').early;
const build = (p, k = K, asOf = D) => G.build({ knowledge: k, asOf, progress: p, answers: A(), strict: true });
const digital = g => g.areas.find(a => a.id === 'digital');
const step = (g, id) => digital(g).steps.find(s => s.id === id);
const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const line = g => g.money.board.monthly.groups.flatMap(x => x.lines).find(l => l.id === COST);

test('the guide lists the two domain steps as early steps of Digital, and a wrong list is refused', () => {
  assert.deepEqual(digital({ areas: K.areas }).early, [PICK, BUY]);
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const unknown = clone(K); digital({ areas: unknown.areas }).early = ['step:not-a-step'];
  assert.match(G.validateKnowledge(unknown).errors.join(' '), /digital: early step missing step:not-a-step/);
  const notList = clone(K); digital({ areas: notList.areas }).early = PICK;
  assert.match(G.validateKnowledge(notList).errors.join(' '), /digital: early must be a list/);
});

test('before she chooses her email, both domain steps are on her plan, can wait and are never late', () => {
  for (const p of [begin(), lockedMenu(), G.choose(lockedMenu(), K, 'dec:email', 'other', D)]) {
    assert.equal(step(build(p, BEFORE), PICK), undefined, 'before this build they were not there');
    const g = build(p);
    for (const id of [PICK, BUY]) {
      const s = step(g, id);
      assert.equal(s.canWait, true); assert.equal(s.done, false); assert.equal(s.decisionId, '');
      assert.equal(item(g, id).required, false); assert.equal(g.sheet.tasks[id].state, 'open');
    }
    assert.equal(step(g, PICK).due, G.addDays(D, 1));
    // Three weeks on with nothing done, they are still not late: the date moves with today.
    const later = build(p, K, G.addDays(D, 21));
    assert.equal(step(later, PICK).overdue, false); assert.equal(item(later, BUY).overdue, false);
    assert.deepEqual(item(g, BUY).waitsOn.map(w => w.id), [PICK], 'buying still comes after picking');
  }
});

test('they hold nothing back: Digital, the tiles and the candles count exactly as before', () => {
  for (const p of [begin(), lockedMenu(), G.choose(lockedMenu(), K, 'dec:email', 'other', D)]) {
    const was = build(p, BEFORE), now = build(p);
    for (const key of ['total', 'doneCount', 'done', 'started']) assert.equal(digital(now)[key], digital(was)[key], key);
    assert.deepEqual(now.roadmap.tiles, was.roadmap.tiles);
    assert.deepEqual(now.candles, was.candles);
    assert.deepEqual(now.events, was.events, 'nothing new on her calendar');
  }
});

test('a founder who chose Google or Microsoft sees no change at all', () => {
  for (const option of ['google', 'microsoft']) {
    const p = G.choose(lockedMenu(), K, 'dec:email', option, D);
    assert.equal(JSON.stringify(build(p)), JSON.stringify(build(p, BEFORE)), option);
    assert.equal(step(build(p), PICK).canWait, false); assert.equal(step(build(p), PICK).decisionId, 'dec:email');
  }
});

test('what she did early stays when her email choice arrives, and when she switches provider', () => {
  let p = G.saveMilestoneAnswer(lockedMenu(), K, PICK, 'prompt-2', '', { label: 'Which available address matches your practice name?', state: 'answered', answer: 'studio.example' }, D);
  p = G.setStep(p, K, PICK, true, D);
  p = G.setCost(p, K, COST, { kind: 'quote', amount: 24 }, D);
  const check = (plan, where, required) => {
    const g = build(plan);
    assert.equal(step(g, PICK).done, true, where);
    assert.equal(item(g, PICK).required, required, where);
    assert.equal(G.milestoneAnswers(g, PICK).questions.find(q => q.id === 'prompt-2').answer, 'studio.example', where);
    assert.equal(line(g).billed, 24, where); assert.equal(line(g).amount, 2, where);
    assert.equal(g.roadmap.items.filter(i => i.id === PICK).length, 1, where + ': one row, never two');
    assert.equal(digital(g).steps.filter(s => s.id === BUY).length, 1, where);
  };
  check(p, 'early', false);
  p = G.choose(p, K, 'dec:email', 'google', D); check(p, 'Google', true);
  p = G.choose(p, K, 'dec:email', 'microsoft', D); check(p, 'Microsoft', true);
  p = G.choose(p, K, 'dec:email', 'other', D); check(p, 'something else', false);
});

test('Money is untouched until she does something about a domain', () => {
  for (const p of [begin(), lockedMenu(), G.choose(lockedMenu(), K, 'dec:email', 'other', D), G.setStep(lockedMenu(), K, PICK, true, D)]) {
    const was = build(p, BEFORE), now = build(p);
    assert.equal(line(now), undefined, 'no domain bill for a task she has not finished');
    assert.deepEqual(now.money.board, was.money.board);
    assert.deepEqual(G.profits(now, {}), G.profits(was, {}), 'the same profit and payback forecast');
    assert.ok(now.money.monthly.more.some(m => m.id === COST && m.cadence === 'annual'), 'it is still a cost she can add, and it is yearly');
  }
});

test('once she confirms a domain the yearly cost is in Money: unknown, never zero, until she gives a price', () => {
  const owned = build(G.setStep(G.setStep(lockedMenu(), K, PICK, true, D), K, BUY, true, D));
  assert.equal(line(owned).per, 'year'); assert.equal(line(owned).amount, null); assert.equal(line(owned).billed, null); assert.equal(line(owned).status, 'missing');
  // A price she gives shows at once, whether or not the step is done: $24 a year is $2 a month.
  const quoted = build(G.setCost(lockedMenu(), K, COST, { kind: 'quote', amount: 24 }, D));
  assert.equal(line(quoted).billed, 24); assert.equal(line(quoted).amount, 2);
  assert.equal(quoted.money.board.monthly.total, G.tools.cents(build(lockedMenu()).money.board.monthly.total + 2));
  assert.equal(quoted.money.verified.receipts.length, build(lockedMenu()).money.verified.receipts.length, 'a quote is not a payment');
  const changed = build(G.setCost(G.setCost(lockedMenu(), K, COST, { kind: 'quote', amount: 24 }, D), K, COST, { kind: 'quote', amount: 36 }, D));
  assert.equal(line(changed).billed, 36); assert.equal(line(changed).amount, 3);
  // No custom domain: she sets the cost aside in Money and the line is gone.
  assert.equal(line(build(G.skipCost(G.setStep(G.setStep(lockedMenu(), K, PICK, true, D), K, BUY, true, D), K, COST, D))), undefined);
});

test('she already owns a domain: both steps arrive done, from her first answers', () => {
  const g = G.build({ knowledge: K, asOf: D, progress: lockedMenu(), answers: A({ digital: ['domain'] }), strict: true });
  for (const id of [PICK, BUY]) { assert.equal(step(g, id).done, true); assert.equal(step(g, id).fromAssessment, true); }
});

test('nothing new is saved or shared: the plan she saves is the same shape as before', () => {
  const p = G.setStep(lockedMenu(), K, PICK, true, D);
  assert.deepEqual(G.shareable(p).steps[PICK], { done: true, date: D });
  assert.deepEqual(Object.keys(G.shareable(p)).sort(), Object.keys(G.shareable(G.setStep(lockedMenu(), BEFORE, PICK, true, D))).sort());
});
