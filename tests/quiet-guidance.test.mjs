// The founder's direction of November 30, 2026: the engine quietly evaluates her choices and never stands in her way.
// What the engine gives for it is in docs/contracts/guidance.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-11-30';
const A = (more = {}) => ({ blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin', 'micro'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...more });
const opened = (a, capital) => { let p = G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY); for (const s of a.services) p = G.setIntent(p, K, s, 'open', TODAY); p = G.saveVision(p, K, TODAY); return capital === undefined ? p : G.setCapital(p, capital); };
const input = (a, p) => ({ answers: a, progress: p, knowledge: K, asOf: TODAY });
const guide = (a, p) => G.build(input(a, p));
const offered = (g, kind) => { for (const n of g.shop.needs) for (const q of n.products) if (q.price.kind === kind && (kind !== 'cash' || q.price.upfront >= 300) && !q.price.stale && !(q.record && q.record.partial)) return { need: n.id, product: q.id, price: q.price }; return null; };

test('a product that fits what she can invest is green, one that goes past it is amber, and the amounts are the engine\'s own', () => {
  const a = A(), rich = opened(a, 50000), tight = opened(a, 100), one = offered(guide(a, rich), 'cash');
  const green = G.fit(input(a, rich), one.need, one.product);
  assert.deepEqual([green.state, green.reason, green.amount, green.over], ['fits', 'within', one.price.upfront, 0]);
  assert.equal(green.leftAfter, 50000 - one.price.upfront);
  const amber = G.fit(input(a, tight), one.need, one.product);
  assert.deepEqual([amber.state, amber.reason, amber.over], ['stretches', 'over', one.price.upfront - 100]);
  assert.equal(green.knownOnly, true, 'other costs are still unknown, so "fits" means "fits what is known"');
});

test('when the engine cannot say, the indicator is neutral and says why', () => {
  const a = A(), g = guide(a, opened(a, 50000)), cash = offered(g, 'cash');
  assert.deepEqual([G.fit(input(a, opened(a)), cash.need, cash.product).state, G.fit(input(a, opened(a)), cash.need, cash.product).reason], ['confirm', 'no-budget']);
  const quote = offered(g, 'quote');
  assert.deepEqual([G.fit(input(a, opened(a, 50000)), quote.need, quote.product).state, G.fit(input(a, opened(a, 50000)), quote.need, quote.product).reason, G.fit(input(a, opened(a, 50000)), quote.need, quote.product).amount], ['confirm', 'quote', null]);
  // A lease is never called a fit on its first payment: the payments that follow are named.
  const p = G.setTreatmentIntent(opened(a, 50000), K, 'trt:hydro', 'open', TODAY), lease = G.fit(input(a, p), 'hydro', 'MMV-014');
  assert.deepEqual([lease.state, lease.reason, lease.amount, lease.monthly, lease.committed], ['confirm', 'lease', 2999, 999, 23976]);
  // A price read too long ago is not a fit either.
  const later = G.addDays(TODAY, 120), old = G.fit({ answers: a, progress: opened(a, 50000), knowledge: K, asOf: later }, cash.need, cash.product);
  assert.deepEqual([old.state, old.reason], ['confirm', 'stale']);
  assert.equal(G.fit(input(a, opened(a, 50000)), 'no-such-need', 'MMV-001'), null);
  assert.equal(G.fit(input(a, opened(a, 50000)), cash.need, 'MMV-999'), null);
});

test('looking at an indicator changes nothing, and an amber product can still be chosen', () => {
  const a = A(), p = opened(a, 100), before = JSON.stringify(p), one = offered(guide(a, p), 'cash');
  const all = G.fitAll(input(a, p), one.need);
  assert.equal(JSON.stringify(p), before, 'her plan is as it was');
  assert.equal(all.length, guide(a, p).shop.needs.find(n => n.id === one.need).products.length, 'one indicator per product on the card row');
  assert.ok(all.some(x => x.state === 'stretches'));
  const chosen = G.setBuy(p, K, one.need, { product: one.product }, TODAY);
  assert.equal(chosen.buy[one.need].product, one.product, 'the engine does not refuse her');
  const now = G.fit(input(a, chosen), one.need, one.product);
  assert.deepEqual([now.chosen, now.state], [true, 'stretches'], 'and the indicator on her chosen product tells the same truth');
});

test('past her budget, the engine lays out what each of her own moves would do, and makes none of them', () => {
  // A bed both services use ($479) and facial equipment only facials use ($899), with $100 to invest.
  const a = A();
  const p = G.setBuy(G.setBuy(opened(a, 100), K, 'chair', { product: 'MMV-027' }, TODAY), K, 'facial-eq', { product: 'MMV-016' }, TODAY);
  const before = JSON.stringify(p), g = guide(a, p), r = G.relief(input(a, p));
  assert.equal(JSON.stringify(p), before, 'nothing is changed by asking');
  assert.deepEqual([g.money.known, g.money.left], [1378, -1278]);
  assert.deepEqual([r.over, r.toCoverKnown, r.knownOnly], [1278, 1378, true], 'how far past, and what she would need to invest to cover what is known');
  const skin = r.later.find(x => x.service === 'skin');
  assert.deepEqual([skin.frees, skin.leftAfter], [899, -379], 'facials for later frees what only facials need');
  assert.ok(!r.later.some(x => x.service === 'micro'), 'microneedling for later frees nothing: the bed is still needed for facials');
  assert.ok(r.later.every((x, i) => i === 0 || r.later[i - 1].frees >= x.frees), 'largest first');
  assert.ok(!('alternatives' in r), 'no cheaper product is put forward: suitability is not on record');
  // With both services for later, the shared bed is freed too: the preview shows it, the engine does not do it.
  const both = G.preview(input(a, p), q => G.setIntent(G.setIntent(q, K, 'skin', 'later', TODAY), K, 'micro', 'later', TODAY));
  assert.equal(both.change.known, -1378);
  // Within her budget there is nothing to relieve.
  const calm = G.relief(input(a, opened(a, 50000)));
  assert.deepEqual([calm.over, calm.overWithEstimates, calm.later.length], [0, 0, 0]);
});

test('money she already ordered is not counted as freed by moving a service to later', () => {
  const a = A(), ordered = G.setBuy(opened(a, 100), K, 'facial-eq', { product: 'MMV-016', status: 'ordered' }, TODAY);
  assert.equal(guide(a, ordered).money.spent + guide(a, ordered).money.planned + guide(a, ordered).money.quoted, 899);
  const r = G.relief(input(a, ordered));
  assert.ok(!r.later.some(x => x.service === 'skin' && x.frees > 0), 'an order stands whatever she does with the service');
});

test('a hypothetical replacement for a committed item does not inherit its budget fit', () => {
  const a=A(), p=G.setBuy(opened(a,30000),K,'chair',{product:'MMV-027',status:'ordered',quote:400},TODAY);
  const f=G.fit(input(a,p),'chair','MMV-028');
  assert.deepEqual([f.state,f.reason,f.leftAfter],['confirm','recorded-item',null]);
});


test('a listed amount without a confirmed source stays neutral even with investment left', () => {
  const answers = A();
  const progress = opened(answers, 50000);
  const knowledge = structuredClone(K);
  knowledge.catalog.records.find(record => record.id === 'MMV-027').onPage = false;
  const result = G.fit({answers, progress, knowledge, asOf: TODAY}, 'chair', 'MMV-027');
  assert.deepEqual([result.state, result.reason], ['confirm', 'unconfirmed']);
  const plan = G.setBuy(progress, knowledge, 'chair', {product:'MMV-027'}, TODAY);
  const unconfirmed = G.build({answers, progress:plan, knowledge, asOf:TODAY}).money;
  assert.equal(unconfirmed.verifiedListed, 0);
  assert.equal(unconfirmed.listedToCheck, 479);
  assert.equal(unconfirmed.planned, 479);
  assert.equal(G.build({answers, progress:plan, knowledge:K, asOf:TODAY}).money.verifiedListed, 479);
});
