// Build 286 (engine 1.8.62, plan format 19): Money remembers how far over her opening budget she was when she
// reviewed. It asks when she first goes over, stays quiet once she has reviewed, asks again only when she is over by
// at least another 5% of her opening budget, and starts fresh once she is back within her budget.
// Parts: engine/parts/visit.js (the review), profits.js (the budget check and G.settleReview).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, A, clone, lockedMenu } from './fixtures/connected-lib.mjs';

const answers = A({ role: 'esthetician', region: 'Rhode Island', services: ['skin'], location: 'suite' });
const input = p => ({ knowledge: K, asOf: D, progress: p, answers });
const build = p => G.build(input(p));
const look = p => build(p).money.review;
const today = p => { const a = build(p).homeJourney.attention; return a && a.chapter; };
const lit = p => build(p).candles.find(c => c.id === 'money').state;
const seen = p => { const r = look(p); return G.reviewMoney(p, K, r.rev, D, r.over); };
const save = p => G.settleReview(input(p));   // what the app does on every save
const FEE = 'cost:business-registration';
const spend = (p, amount) => save(G.setCost(p, K, FEE, { amount, kind: 'quote' }, D));
const total = p => build(p).money.board.setup.total;

/* Her plan with a $10,000 fee, so the fee alone moves the total, and a budget $100 above it. 5% is of that budget. */
const BASE = spend(lockedMenu(), 10000), BUDGET = Math.ceil(total(BASE)) + 100, STEP = BUDGET * 0.05;
const within = seen(G.setCapital(BASE, BUDGET, D));
const over = dollars => 10000 + (BUDGET - total(BASE)) + dollars;   // the fee that puts her this far over

test('going over her budget the first time brings Money to Today', () => {
  assert.deepEqual([look(within).over, today(within)], [0, null]);
  const p = spend(within, over(50)), r = look(p);
  assert.deepEqual([r.over, r.acknowledged, r.stale, today(p), lit(p)], [50, null, true, 'money', 'lit'], 'even $50 over counts the first time');
});

test('once she has reviewed, smaller changes stay quiet', () => {
  let p = save(seen(spend(within, over(500))));
  assert.deepEqual([look(p).acknowledged, look(p).stale, today(p), lit(p)], [500, false, null, 'lit']);
  for (const more of [1, STEP / 2, STEP - 1, -200]) {
    const q = spend(p, over(500 + more)), r = look(q);
    assert.deepEqual([r.changed, r.over > 0, r.stale, today(q), lit(q)], [true, true, false, null, 'lit'], more + ' more stays a quiet note');
  }
  // Small steps are measured from her review, so they cannot creep past it unseen.
  p = spend(spend(p, over(500 + STEP * 0.6)), over(500 + STEP * 1.2));
  assert.equal(look(p).stale, true);
});

test('another 5% of her opening budget asks once more, and that review becomes the new mark', () => {
  let p = save(seen(spend(within, over(500))));
  const cents = Math.round(STEP * 100) / 100;
  p = spend(p, over(500 + cents));
  assert.deepEqual([look(p).stale, today(p), lit(p)], [true, 'money', 'lit'], 'exactly 5% counts');
  p = save(seen(p));
  assert.deepEqual([look(p).acknowledged, look(p).stale, today(p)], [look(p).over, false, null]);
  assert.equal(today(spend(p, over(500 + cents + STEP / 2))), null);
  assert.equal(today(spend(p, over(500 + cents * 2 + 1))), 'money');
});

test('back within her budget it starts fresh', () => {
  let p = save(seen(spend(within, over(2000))));
  const back = G.setCost(p, K, FEE, { amount: 10000, kind: 'quote' }, D);
  assert.deepEqual([look(back).settled, look(back).stale, today(back)], [true, false, null]);
  p = save(back);
  assert.equal(p.ext.visit.review.over, undefined);
  assert.deepEqual([look(p).reviewed, look(p).reviewedOn, look(p).acknowledged, lit(p)], [true, D, null, 'lit'], 'her review stays, only the amount goes');
  // Less over than last time, and still the first time again.
  assert.equal(today(spend(p, over(60))), 'money');
  // A bigger budget, or no budget, brings her back within it too.
  const high = save(seen(spend(within, over(2000))));
  for (const capital of [BUDGET + 9000, null]) assert.equal(save(G.setCapital(high, capital, D)).ext.visit.review.over, undefined);
});

test('a budget she lowers counts like a cost that rises', () => {
  const p = save(seen(spend(within, over(500))));
  assert.equal(today(save(G.setCapital(p, BUDGET - 50, D))), null);
  assert.equal(today(save(G.setCapital(p, Math.floor(BUDGET * 0.9), D))), 'money');
});

test('saved plans are preserved: only a review made while over is format 19', () => {
  const before = within.v;
  assert.ok(before < 19);
  assert.deepEqual(Object.keys(within.ext.visit.review).sort(), ['on', 'rev'], 'within her budget nothing new is saved');
  const p = seen(spend(within, over(500)));
  assert.deepEqual([p.v, p.ext.visit.review.over], [19, 500]);
  assert.equal(save(G.setCapital(p, BUDGET + 9000, D)).v, before, 'and it is the older level again once she is back');
  assert.deepEqual(G.normalize(clone(p)), p, 'saving and reopening keeps it');
  // A review saved by Build 284 or 285 while she was over has no amount: her next change asks once, then it is kept.
  const old = clone(p); delete old.ext.visit.review.over;
  assert.deepEqual([look(old).acknowledged, look(old).stale, today(old)], [null, false, null]);
  const moved = spend(old, over(520));
  assert.equal(today(moved), 'money');
  assert.equal(today(spend(seen(moved), over(540))), null);
  // Settling never touches any other plan.
  for (const plan of [within, old, {}, null]) assert.equal(G.settleReview(input(plan)), plan);
  const future = { ...clone(p), v: G.FORMAT + 1 };
  assert.equal(G.settleReview(input(future)), future, 'a plan from a newer version is never changed');
  for (const bad of [-5, 0, 'lots', NaN, {}]) { const q = clone(p); q.ext.visit.review.over = bad; assert.deepEqual(Object.keys(G.normalize(q).ext.visit.review).sort(), ['on', 'rev']); }
});

test('every screen that marks her numbers reviewed passes the amount, and every save settles', () => {
  const read = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
  for (const f of ['companion/connected-milestone.js', 'companion/launch-guideposts.js', 'engine-preview.js'])
    for (const line of read(f).split('\n').filter(x => x.includes('G.reviewMoney('))) assert.match(line, /G\.reviewMoney\(.*\.over\)/, f);
  assert.match(read('companion.js').match(/function save\(quiet\) \{[\s\S]*?queueOnline/)[0], /G\.settleReview\(engineInput\(\)\)/);
});
