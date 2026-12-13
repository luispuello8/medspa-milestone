// Build 247: Claude's review of ChatGPT's PR #117 (Monthly and Profits). The engine cases ChatGPT's own test does not
// hold, the version policy, and the one screen change made in review. Nothing is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from './fixtures/connected-lib.mjs';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
// Two treatments: a facial with her own supply cost, and a peel whose supply cost is only a sourced estimate.
const guide = (o = {}) => ({ areas: [], parts: {}, money: {
  board: { monthly: { total: 1200, missing: o.billsMissing || 0, estimated: 0, groups: [{ lines: [{ amount: 1200, status: 'mine' }] }] },
    setup: { total: o.opening ?? 2400, missing: 0, estimated: o.openingEstimated || 0, groups: [{ lines: [{ amount: o.opening ?? 2400, status: o.openingEstimated ? 'estimate' : 'mine' }] }] } },
  verified: { visit: { state: 'ready', treatments: [
    { id: 'off:1', name: 'Facial', serviceId: 'skin', visits: 1, perVisit: 125, minutes: 60, supplies: 18 },
    { id: 'off:2', name: 'Peel', serviceId: 'skin', visits: 1, perVisit: 150, minutes: 45, supplies: null }] } },
  sourced: { perVisit: { 'off:2': { amount: 20, label: 'Planning estimate' } } } } });
const month = (g, facial, peel) => G.calendarProfits(g, { month: '2027-01', workdays: [1, 2, 3, 4, 5],
  rates: { 'off:1': { period: 'month', count: facial }, 'off:2': { period: 'month', count: peel } } });

test('"estimated" follows the treatments counted that month, not the weekly mix', () => {
  assert.equal(month(guide(), 40, 0).estimated, false, 'no peels this month: nothing estimated');
  assert.equal(month(guide(), 40, 5).estimated, true, 'peels this month: their estimated supply cost counts');
});

test('break-even, profit and recovery come from the same visits', () => {
  const p = month(guide(), 30, 10);
  // 30 x 125 + 10 x 150 = 5250; supplies 30 x 18 + 10 x 20 = 740; 1200 in bills.
  assert.deepEqual([p.visits, p.sales, p.supplies, p.fixed, p.profit], [40, 5250, 740, 1200, 3310]);
  assert.equal(p.breakEvenVisits, Math.ceil(1200 / ((5250 - 740) / 40)));
  assert.equal(p.paybackStatus, 'ready'); assert.equal(p.paybackMonths, Number((2400 / 3310).toFixed(2)));
  // Fewer visits: a lower profit and a longer recovery, never a different break-even rule.
  const q = month(guide(), 15, 0);
  assert.equal(q.profit, 15 * 125 - 15 * 18 - 1200); assert.ok(q.paybackMonths > p.paybackMonths);
});

test('a missing bill or an estimated opening total is said, not hidden', () => {
  const missing = month(guide({ billsMissing: 1 }), 30, 10);
  assert.equal(missing.paybackStatus, 'monthly-bills'); assert.equal(missing.paybackMonths, null);
  assert.equal(missing.fixedMissing, 1); assert.ok(missing.breakEvenVisits > 0, 'break-even still covers the known bills');
  assert.equal(month(guide({ openingEstimated: 1 }), 30, 10).openingEstimated, true);
});

test('version policy and the review change', () => {
  // Build 247 shipped with engine 1.8.53 (calendarProfits gave new fields); a later build may move the engine on.
  const semver = v => v.split('.').map(Number), atLeast = (v, w) => { const a = semver(v), b = semver(w); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return true; };
  assert.ok(atLeast(G.VERSION, '1.8.53'), 'the engine moved on: calendarProfits gives new fields');
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 247);
  assert.ok(b && b.engine === '1.8.53');
  const screen = read('../public/companion/money-ledger.js');
  assert.ok(screen.includes(`currency(c.profit)+(c.estimated?' est.':'')+(c.fixedMissing||omitted?' before missing costs':'')`), 'the recovery card says est. when the month includes estimates');
  assert.ok(Number((read('../public/companion.html').match(/\/launch-guide\.js\?v=(\d+)/) || [])[1]) >= 247, 'the page loads the new engine fresh');
  const ref = read('../docs/contracts/engine-parts.md');
  for (const f of ['breakEvenVisits', 'openingTotal', 'openingMissing', 'openingEstimated', 'paybackStatus', 'paybackMonths']) assert.ok(ref.includes('`' + f + '`'), 'the reference names ' + f);
});
