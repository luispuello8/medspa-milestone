// Build 284 (engine 1.8.60): Money asks once.
// One review lights Candle 03 and it stays lit. Numbers that move afterwards are a quiet note in Money
// (`money.review.changed`). Money comes back to Today (`homeJourney.attention`) only when her numbers moved AND her
// plan is over her opening budget (`money.review.stale`, `.over`). Nothing new is saved: the record is { on, rev }.
// Parts: engine/parts/visit.js (the review), profits.js (the budget check), candles.js (the candle and Today).
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, lockedMenu } from './fixtures/connected-lib.mjs';

const answers = A({ role: 'esthetician', region: 'Rhode Island', services: ['skin'], location: 'suite' });
const build = p => G.build({ knowledge: K, asOf: D, progress: p, answers });
const money = g => g.candles.find(c => c.id === 'money');
const review = p => G.reviewMoney(p, K, build(p).money.review.rev, D);
const total = g => g.money.board.setup.total;
const RENT = { amount: 900, kind: 'quote' }, FEE = { amount: 4000, kind: 'quote' };
const WORDS = K.connect.candleFocus.next.money.over;

test('one review lights Money, and it stays lit when her numbers move', () => {
  let p = G.setCapital(lockedMenu(), 50000, D);
  assert.deepEqual([money(build(p)).state, build(p).money.review.reviewed], ['ember', false]);
  p = review(p);
  assert.deepEqual([money(build(p)).state, money(build(p)).note], ['lit', 'reviewed']);
  const lit = build(p).homeJourney.lit, next = build(p).homeJourney.next;
  p = G.setCost(p, K, 'cost:rent', RENT, D);
  const g = build(p), r = g.money.review;
  assert.deepEqual([money(g).state, money(g).note, money(g).action], ['lit', 'updated', '']);
  assert.deepEqual([r.current, r.reviewed, r.changed, r.over, r.stale, r.reviewedOn], [false, true, true, 0, false, D]);
  assert.deepEqual([g.homeJourney.lit, g.homeJourney.attention, g.homeJourney.planningComplete], [lit, null, true]);
  assert.deepEqual([g.homeJourney.next.kind, g.homeJourney.next.step], [next.kind, next.step], 'her next task is not pushed aside');
  assert.ok(r.canReview, 'she can still review again whenever she likes');
  assert.equal(build(review(p)).money.review.current, true);
});

test('with no opening budget Money never asks again, however much moves', () => {
  let p = review(G.setCost(lockedMenu(), K, 'cost:rent', RENT, D));
  assert.equal(build(p).money.capital, null);
  p = G.setCost(G.setCost(p, K, 'cost:rent', { amount: 2400, kind: 'quote' }, D), K, 'cost:business-registration', FEE, D);
  const g = build(p);
  assert.deepEqual([money(g).state, g.money.review.changed, g.money.review.over, g.money.review.stale, g.homeJourney.attention], ['lit', true, 0, false, null]);
});

test('missing costs stay visible and never bring Money back', () => {
  const p = review(G.setCapital(lockedMenu(), 50000, D)), g = build(p);
  assert.ok(g.money.setup.unknown > 0, 'amounts are still missing');
  assert.deepEqual([money(g).state, g.money.review.stale, g.homeJourney.attention], ['lit', false, null]);
});

test('Money comes back to Today when her plan goes over her opening budget, once, and one review settles it', () => {
  const start = lockedMenu(), budget = Math.ceil(total(build(start))) + 500;
  let p = review(G.setCapital(start, budget, D));
  assert.deepEqual([build(p).money.review.over, build(p).homeJourney.attention], [0, null]);
  // A cost of $4,000 takes the To open total past her budget.
  p = G.setCost(p, K, 'cost:business-registration', FEE, D);
  const g = build(p), r = g.money.review, card = g.homeJourney.attention;
  assert.ok(total(g) > budget);
  assert.equal(r.over, Math.round((total(g) - budget) * 100) / 100);
  assert.deepEqual([r.changed, r.stale], [true, true]);
  assert.deepEqual([money(g).state, money(g).note], ['lit', 'over'], 'the candle stays lit');
  assert.deepEqual([card.chapter, card.n, card.kind, card.title, card.text, card.cta], ['money', '03', 'plan', WORDS.title, WORDS.text, WORDS.cta]);
  assert.equal(g.homeJourney.lit, build(review(p)).homeJourney.lit, 'no candle goes out');
  assert.notEqual(g.homeJourney.next.chapter, 'money', 'the road keeps its own next step');
  // She looks and marks them reviewed: Today lets go, though she is still over.
  p = review(p);
  const after = build(p);
  assert.ok(after.money.review.over > 0);
  assert.deepEqual([after.money.review.current, after.money.review.stale, after.homeJourney.attention, money(after).note], [true, false, null, 'reviewed']);
  // This review was saved without the amount (as Builds 284 and 285 did), so her next change asks. Build 286 keeps the
  // amount and stays quiet: tests/money-over-286.test.mjs.
  assert.equal(build(G.setCost(p, K, 'cost:rent', RENT, D)).money.review.stale, true);
  // Back within her budget, later changes are notes again.
  p = G.setCapital(p, budget + 10000, D);
  const within = build(G.setCost(p, K, 'cost:rent', RENT, D));
  assert.deepEqual([within.money.review.changed, within.money.review.over, within.money.review.stale, within.homeJourney.attention], [true, 0, false, null]);
});

test('a budget she lowers below her plan counts as going over', () => {
  const start = lockedMenu(), cost = total(build(start));
  let p = review(G.setCapital(start, Math.ceil(cost) + 500, D));
  p = G.setCapital(p, Math.max(1, Math.floor(cost) - 100), D);
  const g = build(p);
  assert.deepEqual([g.money.review.stale, g.homeJourney.attention.chapter], [true, 'money']);
});

test('nothing new is saved, and a review saved by an older build still lights the candle', () => {
  const p = review(G.setCapital(lockedMenu(), 50000, D));
  assert.equal(G.FORMAT, 19);
  assert.deepEqual(Object.keys(p.ext.visit.review).sort(), ['on', 'rev']);
  // A review whose rev no longer names today's numbers (any plan reviewed before this build, then changed).
  const old = clone(p); old.ext.visit.review = { on: G.addDays(D, -20), rev: 'deadbeef' };
  const g = build(old);
  assert.deepEqual([money(g).state, money(g).note, g.money.review.reviewedOn, g.homeJourney.attention], ['lit', 'updated', G.addDays(D, -20), null]);
});

test('the words for the over-budget card are checked when the knowledge is published', () => {
  const bad = clone(K); delete bad.connect.candleFocus.next.money.over;
  assert.match(G.validateKnowledge(bad).errors.join(' | '), /candle money over title/);
  assert.equal(K.connect.candleFocus.next.money.changed, undefined, 'the old "Your numbers changed" card is gone');
  assert.doesNotMatch(JSON.stringify(WORDS), /—/);
});
