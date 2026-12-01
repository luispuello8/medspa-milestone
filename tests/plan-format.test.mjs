// The founder's safeguard of December 1, 2026: newer saved-plan information is never silently removed by an
// older version, and she is always free to choose above her budget. Rules: docs/contracts/architecture.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeResearch } from './fixtures/knowledge-before-research.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-12-01';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const build = (p, k = K) => G.build({ answers: A, progress: p, knowledge: k, asOf: TODAY });
const started = () => G.saveVision(G.setIntent(G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY), K, 'skin', 'open', TODAY), K, TODAY);
const cashProduct = () => { const g = build(started()); for (const n of g.shop.needs) for (const p of n.products) if (p.price.kind === 'cash' && p.price.upfront >= 300) return { need: n.id, product: p.id, price: p.price.upfront }; throw new Error('no cash product'); };

test('a plan carries the lowest level that can read all of it', () => {
  let p = started();
  assert.equal(p.v, 1, 'nothing new in it: an older engine reads it fully');
  assert.equal(G.FORMAT, 3);
  const one = cashProduct();
  const withEstimate = G.setBuy(p, K, one.need, { estimate: 900 }, TODAY);
  assert.equal(withEstimate.v, 2, 'her own estimate needs level 2');
  assert.equal(G.setBuy(withEstimate, K, one.need, { estimate: null }, TODAY).v, 1, 'and without it the plan is level 1 again');
  // A planning line exists only for a service with no purchasing research; since library 10 there is none, so the knowledge before it stands in.
  const KU = beforeResearch(K), body = G.setIntent(p, KU, 'body', 'open', TODAY), line = build(body, KU).shop.planning[0];
  assert.ok(line, 'an unresearched service has a planning line');
  assert.equal(G.setBuy(body, KU, line.id, { product: 'other', name: 'My own device' }, TODAY).v, 2, 'an entry on a planning line needs level 2');
  assert.equal(G.normalize(JSON.parse(JSON.stringify(withEstimate))).v, 2, 'saving and reopening keeps the level');
  // The memory of her open items (1.7.13) needs level 3; an empty memory does not.
  const remembered = G.remember({ knowledge: K, asOf: TODAY, progress: G.saveVision(G.setIntent(withEstimate, K, 'skin', 'open', TODAY), K, TODAY), answers: A });
  assert.ok(Object.keys(remembered.items).length > 0);
  assert.equal(remembered.v, 3, 'remembered open items need level 3');
  assert.equal(G.normalize(JSON.parse(JSON.stringify(remembered))).v, 3);
});

test('a plan from a newer version is never changed by this one', () => {
  // What a later engine might save: a level this engine does not know, with fields it has never heard of.
  const future = Object.assign(JSON.parse(JSON.stringify(started())), { v: G.FORMAT + 1, financing: { lender: 'A bank', amount: 20000 } });
  future.buy.bed = { status: 'researching', product: 'other', name: 'My bed', warranty: { years: 5 } };
  const same = p => assert.deepEqual(p, future);
  assert.equal(G.newer(future), true);
  same(G.normalize(future));
  const one = cashProduct();
  const tries = [
    G.setBuy(future, K, one.need, { product: one.product }, TODAY), G.setBuy(future, K, 'bed', { status: 'open' }, TODAY), G.setBuy(future, K, 'bed', { estimate: 100 }, TODAY),
    G.setIntent(future, K, 'skin', 'remove', TODAY), G.setIntent(future, K, 'micro', 'open', TODAY), G.setCapital(future, 5000), G.saveVision(future, K, TODAY),
    G.begin(future, TODAY), G.markLit(future, 'menu', TODAY), G.setTreatmentIntent(future, K, 'trt:hydro', 'open', TODAY), G.setBlank(future, K, 'practice_name', 'A name'),
    G.setPrice(future, K, 'skin', { amount: 150 }, TODAY), G.setComply(future, K, K.compliance[0].id, 'onfile', '', ''), G.choose(future, K, K.decisions[0].id, K.decisions[0].options[0].id, TODAY)
  ];
  tries.forEach(same);
  assert.notEqual(tries[0], future, 'a copy is returned: the caller\'s object is not handed back to be changed by accident');
  // It still reads what it understands, and says the plan is newer.
  const g = build(future);
  assert.equal(g.newerPlan, true);
  assert.ok(g.areas.length && g.shop.needs.length);
  assert.equal(build(started()).newerPlan, false);
  for (const not of [null, {}, { v: 1 }, { v: 2 }, { v: '9' }, { v: 2.5 }]) assert.equal(G.newer(not), false);
});

test('the companion writes nothing over a plan saved by a newer version, and says so', () => {
  const js = readFileSync(new URL('../public/companion.js', import.meta.url), 'utf8');
  assert.match(js, /function save\(quiet\) \{\s*if \(outdated\(\)\) return;/, 'the check comes before anything is written');
  assert.match(js, /G\.newer\(p\.work\.guide\)/, 'it looks at the plan on the device, not only the copy in memory');
  assert.match(js, /Reload to keep working/);
});

test('she is free to choose above her budget: nothing is refused, and the numbers stay honest', () => {
  const one = cashProduct();
  let p = G.setCapital(started(), 100);
  const before = build(p);
  p = G.setBuy(p, K, one.need, { product: one.product }, TODAY);
  const g = build(p), n = g.shop.needs.find(x => x.id === one.need);
  assert.equal(p.buy[one.need].product, one.product, 'her choice is saved');
  assert.equal(n.cost.value, one.price);
  assert.ok(g.money.left < 0, 'and her money says plainly that she is over');
  assert.equal(g.money.left, 100 - g.money.known);
  assert.equal(g.shop.needs.length, before.shop.needs.length, 'nothing is taken off her list because of it');
  // The same choice, looked at first: the preview saves nothing.
  const fresh = G.setCapital(started(), 100), look = G.preview({ answers: A, progress: fresh, knowledge: K, asOf: TODAY }, q => G.setBuy(q, K, one.need, { product: one.product }, TODAY));
  assert.ok(look && look.after && look.before, 'a preview comes back');
  assert.deepEqual(G.normalize(fresh), fresh, 'and her plan is as it was');
});

test('a product and its quote recorded in one step are both kept, even on an item that already had an entry', () => {
  // Found on December 1, 2026 while reviewing build 9: the quote was dropped when the item already held her estimate.
  let p = G.setBuy(started(), K, 'chair', { estimate: 3000 }, TODAY);
  p = G.setBuy(p, K, 'chair', { product: 'MMV-027', quote: 450 }, TODAY);
  assert.deepEqual([p.buy['chair'].product, p.buy['chair'].quote, p.buy['chair'].quotedOn, p.buy['chair'].status], ['MMV-027', 450, TODAY, 'quoted']);
  assert.equal(p.buy['chair'].estimate, 3000, 'her own estimate stays on record beside the quote');
  const m = build(p).money;
  assert.deepEqual([m.quoted, m.estimated], [450, 0], 'the quote is what counts; the estimate is not counted twice');
  // Changing the product without giving a quote still drops the old product's quote.
  const other = G.setBuy(p, K, 'chair', { product: 'MMV-028' }, TODAY);
  assert.equal(other.buy['chair'].quote, undefined, 'a quote belongs to the product it was given for');
  assert.equal(other.buy['chair'].validUntil, undefined);
  // A new product with a new quote takes the new day, not the old quote's day.
  const later = G.addDays(TODAY, 5), again = G.setBuy(p, K, 'chair', { product: 'MMV-028', quote: 700 }, later);
  assert.deepEqual([again.buy['chair'].quote, again.buy['chair'].quotedOn], [700, later]);
});
