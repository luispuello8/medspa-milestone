// Engine 1.7.14, library 12, guide 21: approaches and individual products for facials (V3 contract, section 4a and 4d).
// Hands-on shows skincare and no machine; device-assisted shows machines; both show both. A retail number is a
// reference price and never her cost. Nothing here collects, buys or changes her plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const fresh = () => G.setIntent(G.setCapital(G.begin({ openingDate: G.addDays(D, 98) }, D), 20000), K, 'skin', 'open', D);
const input = p => ({ knowledge: K, asOf: D, progress: p, answers: A });
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser';

test('the knowledge declares two approaches for facials, and says how much research stands behind each', () => {
  const skin = G.build(input(fresh())).vision.services.find(s => s.id === 'skin');
  assert.deepEqual(skin.approaches.available.map(a => a.id), ['hands-on', 'device-assisted']);
  assert.deepEqual(skin.approaches.available[0].shelves, ['skincare', 'essentials']);
  assert.deepEqual(skin.approaches.available[1].shelves, ['technology', 'essentials']);
  assert.equal(skin.approaches.hybrid, true, 'both can be chosen');
  const [hands, device] = skin.approaches.available;
  assert.ok(hands.coverage.brands >= 8 && hands.coverage.products >= 14 && hands.coverage.systems === 0, JSON.stringify(hands.coverage));
  assert.ok(device.coverage.systems >= 10 && device.coverage.brands >= 5, JSON.stringify(device.coverage));
  assert.deepEqual(skin.approaches.chosen, [], 'nothing is saved for her choice yet (no new field in this build)');
});

test('Face Reality: fifteen individual products with a category, a purpose and a published retail price, as a reference', () => {
  const fr = G.build(input(fresh())).vision.preferences.find(g => g.key === 'skincare').brands.find(b => b.id === 'brand:face-reality');
  const items = fr.offers.filter(o => o.kind === 'item');
  assert.equal(items.length, 15); // library 14 added the Brighten-C Mask: all three published masks
  assert.deepEqual(fr.approaches, ['hands-on']); assert.deepEqual(fr.focus, ['acne']);
  for (const it of items) {
    assert.ok(['cleanser', 'exfoliant', 'mask', 'serum', 'moisturiser', 'spf', 'treatment'].includes(it.category), it.id + ' category');
    assert.ok(it.purpose.length > 10 && !/best|cheapest|approved|guaranteed/i.test(it.purpose), it.id + ' purpose');
    assert.equal(it.priceKind, 'retail', it.id + ' is a retail reference price');
    assert.ok(it.amount > 0 && it.per === 'once' && /retail price/i.test(it.basis), it.id + ' price words');
    assert.ok((it.checkedOn === D || (it.id === 'prod:face-reality-brighten-c-mask' && it.checkedOn === '2026-12-02')) && it.source.startsWith('https://facerealityskincare.com/products/'), it.id + ' provenance');
    assert.deepEqual(it.approaches, ['hands-on']);
  }
  const cleanser = items.find(i => i.id === CLEANSER);
  assert.deepEqual([cleanser.amount, cleanser.quantity], [33, { amount: 6, unit: 'oz' }]);
});

test('a retail reference price never reaches her money: collecting products changes nothing she would pay', () => {
  const p = fresh(), before = G.build(input(p)).money;
  const q = G.setPreference(p, K, 'skincare', { brands: ['brand:face-reality'], offers: [CLEANSER, 'prod:face-reality-hydracalm-mask'] }, D);
  const after = G.build(input(q)).money;
  assert.deepEqual([after.known, after.estimated, after.committed, after.kinds.spent, after.kinds.listed], [before.known, before.estimated, before.committed, before.kinds.spent, before.kinds.listed]);
  assert.equal(G.build(input(q)).shop.needs.find(n => n.id === 'skincare').cost.kind, 'none', 'her opening order is still unpriced until she enters it on the need');
});

test('discovery: hands-on shows skincare and no machine; device-assisted shows machines; both show both', () => {
  const p = fresh();
  const hands = G.discover(input(p), { service: 'skin', approaches: ['hands-on'] });
  assert.deepEqual(hands.shelves, ['skincare', 'essentials']);
  assert.ok(hands.items.length >= 14 && hands.items.every(i => i.kind === 'product'), 'no machine on the hands-on shelf');
  assert.ok(hands.items.some(i => i.brand === 'brand:face-reality') && hands.items.some(i => i.brand === 'brand:circadia'));
  const device = G.discover(input(p), { service: 'skin', approaches: ['device-assisted'] });
  assert.deepEqual(device.shelves, ['technology', 'essentials']);
  assert.ok(device.items.length >= 10 && device.items.every(i => i.kind === 'system'), 'only machines on the technology shelf');
  assert.ok(device.items.some(i => /Zemits/.test(i.name)) && device.items.every(i => i.need && i.fit && Array.isArray(i.supplies)));
  const both = G.discover(input(p), { service: 'skin', approaches: ['hands-on', 'device-assisted'] });
  assert.deepEqual(both.shelves, ['skincare', 'essentials', 'technology']);
  assert.equal(both.items.length, hands.items.length + device.items.length, 'both shelves, nothing duplicated');
  assert.equal(new Set(both.items.map(i => i.id)).size, both.items.length);
  assert.deepEqual(G.discover(input(p), { service: 'skin' }).shelves, both.shelves, 'no approach chosen: everything is open');
});

test('discovery: filters by brand, category and words; a quote-only machine has no number; states come from her plan', () => {
  let p = fresh();
  const masks = G.discover(input(p), { service: 'skin', approaches: ['hands-on'], category: 'mask' });
  assert.ok(masks.items.length >= 2 && masks.items.every(i => i.category === 'mask'));
  const fr = G.discover(input(p), { service: 'skin', brand: 'brand:face-reality' });
  assert.ok(fr.items.length === 15 + 1 && fr.items.every(i => i.brand === 'brand:face-reality'), 'the fifteen items and the training');
  const spf = G.discover(input(p), { service: 'skin', query: 'spf' });
  assert.ok(spf.items.length >= 1 && spf.items.every(i => /spf/i.test(i.name + i.purpose)));
  const quote = G.discover(input(p), { service: 'skin', approaches: ['device-assisted'] }).items.find(i => i.price.kind === 'quote');
  assert.ok(quote && quote.price.amount === undefined, 'a quote-only machine carries no number');
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:face-reality'], offers: [CLEANSER] }, D);
  p = G.setCandidate(p, K, 'hydro', 'MMV-012', {}, D);
  const after = G.discover(input(p), { service: 'skin' });
  assert.equal(after.items.find(i => i.id === CLEANSER).collected, true);
  assert.equal(after.items.find(i => i.id === 'MMV-012').shortlisted, true);
  assert.equal(after.items.filter(i => i.collected || i.shortlisted).length, 2);
});

test('discovery and the approaches only read: her plan is the same afterwards, and an unknown service is empty', () => {
  const p = fresh(), before = JSON.stringify(p);
  G.discover(input(p), { service: 'skin', approaches: ['hands-on', 'device-assisted'], query: 'mask' });
  G.build(input(p));
  assert.equal(JSON.stringify(p), before);
  assert.deepEqual(G.discover(input(p), { service: 'nope' }), { items: [], shelves: [], coverage: {} });
});

test('every shelf product is published only with a price, or behind the maker’s professional login (founder, December 2)', () => {
  const items = K.brands.flatMap(b => b.offers.filter(o => o.kind === 'item'));
  assert.ok(items.length >= 54);
  assert.ok(items.every(i => ((typeof i.amount === 'number' && i.amount > 0) || (i.priceKind === 'account' && i.amount === undefined)) && i.category && i.for));
  assert.ok(items.filter(i => i.priceKind === 'account').length >= 40, 'Circadia and Skin Script items carry no number');
});
