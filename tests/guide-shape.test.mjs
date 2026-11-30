import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-11-30';
const answers = { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Ohio', role: 'esthetician', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const build = (p, a = answers) => G.build({ answers: a, progress: p, knowledge: K, asOf: TODAY });
const start = () => G.setMenu(G.begin({}, TODAY), K, 'skin', 'place', 'now');

test('readiness counts what she needs to open, and rises as she works', () => {
  const before = build(start());
  assert.equal(before.readiness.done, 0);
  assert.equal(before.readiness.percent, 0);
  assert.equal(before.readiness.total, before.areas.reduce((n, a) => n + a.total, 0));
  const after = build(G.choose(start(), K, 'dec:email', 'google', TODAY));
  assert.equal(after.readiness.done, 1);
  assert.ok(after.readiness.percent > 0 && after.readiness.percent < 100);
  const set = build(start(), { ...answers, foundation: 'reviewed', location: 'secured', suppliers: 'accounts' });
  assert.ok(set.readiness.percent > after.readiness.percent, 'what she already has counts on day one');
});

test('her date is called at risk only when there is a date and too much is open', () => {
  assert.equal(build(start()).timing.status, 'none');
  const tight = build(G.setBlank(start(), K, 'opening_date', '2026-12-20'));
  assert.equal(tight.timing.status, 'tight');
  assert.match(tight.timing.text, /may need to move/);
  assert.equal(build(G.setBlank(start(), K, 'opening_date', '2027-06-30')).timing.status, 'ok');
  for (const t of [tight.timing.text, build(start()).timing.text]) assert.doesNotMatch(t, /will open|guarantee/i);
});

test('the cost simulator uses only her numbers', () => {
  const s = G.simulate({ rent: '900', software: '150', insurance: '130', other: '200', price: '150', variable: '25' });
  assert.deepEqual([s.monthly, s.annual, s.treatments, s.complete], [1380, 16560, 12, true]);
  const partial = G.simulate({ rent: '900', price: '100' });
  assert.deepEqual([partial.monthly, partial.complete, partial.treatments], [900, false, 9]);
  assert.equal(partial.inputs.software, null, 'a blank stays unknown, not zero');
  assert.equal(G.simulate({}).treatments, null);
  assert.equal(G.simulate({ rent: '900', price: '20', variable: '25' }).losing, true);
  assert.equal(G.simulate({ rent: '900', price: '20', variable: '25' }).treatments, null);
  assert.deepEqual(G.simulate({ rent: '-5', software: 'abc', price: '1e12' }).inputs, { rent: 0, software: null, insurance: null, other: null, price: 1000000, variable: null });
});
