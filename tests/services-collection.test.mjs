// Engine 1.7.15, plan format 3 (V3 step 3, approved by the founder on December 1, 2026): her approach is saved on the
// service, and a product has one saved home, her collection. Collecting changes no money (Rule M). An earlier pick made
// through a preference is seen exactly once. An item that left the library is kept and flagged; a price read too long
// ago is flagged apart. Equipment keeps its existing planner and is only mirrored here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01', LATER = G.addDays(D, 3);
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const fresh = () => G.setIntent(G.setCapital(G.begin({ openingDate: G.addDays(D, 98) }, D), 20000), K, 'skin', 'open', D);
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask', BUNDLE = 'prod:circadia-dream';
const collection = p => G.build(input(p)).vision.collection;
const item = (p, id) => (collection(p).byService.skin || { items: [] }).items.find(i => i.id === id);

test('the format: her approach and her collection are level 3 (offerings, level 4, came after); an empty plan stays level 1; a newer plan is untouched', () => {
  assert.equal(G.FORMAT, 15);
  const p = fresh();
  assert.equal(p.v, 1);
  assert.deepEqual([p.collect, p.menu.skin.approaches], [{}, undefined]);
  assert.equal(G.setApproaches(p, K, 'skin', ['hands-on'], D).v, 3);
  assert.equal(G.collect(p, K, CLEANSER, { state: 'interested' }, D).v, 3);
  const future = Object.assign(JSON.parse(JSON.stringify(p)), { v: G.FORMAT + 1, offerings: [] });
  assert.equal(JSON.stringify(G.collect(future, K, CLEANSER, {}, D)), JSON.stringify(future));
  assert.equal(JSON.stringify(G.setApproaches(future, K, 'skin', ['hands-on'], D)), JSON.stringify(future));
});

test('her approach is saved on the service: hands-on, device-assisted, or both; unknown ids are dropped; it filters and never deletes', () => {
  let p = G.setApproaches(fresh(), K, 'skin', ['hands-on'], D);
  assert.deepEqual(p.menu.skin.approaches, ['hands-on']);
  let skin = G.build(input(p)).vision.services.find(s => s.id === 'skin');
  assert.deepEqual(skin.approaches.chosen, ['hands-on']);
  assert.deepEqual(G.discover(input(p), { service: 'skin' }).shelves, ['skincare', 'essentials'], 'discovery follows the saved approach when none is passed');
  p = G.setApproaches(p, K, 'skin', ['hands-on', 'device-assisted', 'nope'], D);
  assert.deepEqual(p.menu.skin.approaches, ['hands-on', 'device-assisted'], 'hybrid is both; an unknown id is dropped');
  assert.deepEqual(G.discover(input(p), { service: 'skin' }).shelves, ['skincare', 'essentials', 'technology']);
  // She collects on the hands-on shelf, then switches to device-assisted: nothing collected is lost.
  p = G.collect(p, K, CLEANSER, { state: 'interested' }, D);
  p = G.setApproaches(p, K, 'skin', ['device-assisted'], D);
  assert.ok(item(p, CLEANSER), 'still in her collection');
  assert.equal(item(p, CLEANSER).outOfView, true, 'and marked as outside the current view');
  assert.equal(G.setApproaches(p, K, 'skin', [], D).menu.skin.approaches, undefined, 'an empty list clears it');
  assert.equal(JSON.stringify(G.setApproaches(p, K, 'nope', ['hands-on'], D)), JSON.stringify(G.normalize(p)), 'an unknown service writes nothing');
});

test('one saved home: collect, reopen, change state, remove; success is cheap to check before the checkmark', () => {
  let p = fresh();
  assert.equal(G.collectState(p, CLEANSER), null);
  p = G.collect(p, K, CLEANSER, { state: 'interested' }, D);
  assert.deepEqual(G.collectState(p, CLEANSER), { id: CLEANSER, state: 'interested', on: D });
  assert.deepEqual(p.collect[CLEANSER], { on: D, state: 'interested', service: 'skin' });
  const it = item(p, CLEANSER);
  assert.deepEqual([it.name, it.brand, it.category, it.state, it.price.kind, it.price.amount, it.price.reference, it.unavailable, it.priceStale], ['Ultra Gentle Gel Cleanser', 'brand:face-reality', 'cleanser', 'interested', 'retail', 33, true, false, false]);
  assert.equal(G.discover(input(p), { service: 'skin', brand: 'brand:face-reality' }).items.find(i => i.id === CLEANSER).collected, true);
  // Reopened a week later: still there, same day.
  assert.deepEqual(G.collectState(G.normalize(JSON.parse(JSON.stringify(p))), CLEANSER).on, D);
  p = G.collect(p, K, CLEANSER, { state: 'planned' }, LATER);
  assert.deepEqual(p.collect[CLEANSER], { on: D, state: 'planned', service: 'skin' }, 'the state changes; the day she collected it does not');
  assert.equal(JSON.stringify(G.collect(p, K, CLEANSER, { state: 'planned' }, LATER)), JSON.stringify(p), 'the same write twice is the same plan');
  p = G.collect(p, K, CLEANSER, null, LATER);
  assert.equal(G.collectState(p, CLEANSER), null); assert.equal(item(p, CLEANSER), undefined);
  // Refused writes change nothing: an unknown product, equipment (which has its own planner), a bad state.
  for (const [id, patch] of [['prod:nope', {}], ['MMV-012', {}], [CLEANSER, { state: 'bought' }]]) assert.equal(JSON.stringify(G.collect(p, K, id, patch, D)), JSON.stringify(p), id);
});

test('Rule M: collecting or removing changes no money; a planned product says whether her opening order covers it', () => {
  let p = fresh(); const before = G.build(input(p)).money;
  p = G.collect(G.collect(p, K, CLEANSER, { state: 'planned' }, D), K, MASK, { state: 'planned' }, D);
  const after = G.build(input(p)).money;
  assert.deepEqual([after.known, after.estimated, after.committed, after.left, after.kinds.unknown], [before.known, before.estimated, before.committed, before.left, before.kinds.unknown]);
  let c = collection(p).byService.skin;
  assert.deepEqual(c.counts, { interested: 0, planned: 2, later: 0, total: 2 });
  assert.deepEqual(c.opening, { need: 'skincare', covered: 'uncosted', amount: null, planned: 2 }, 'nothing on the need yet: uncosted');
  assert.ok(c.items.every(i => i.covered === 'uncosted'));
  p = G.setBuy(p, K, 'skincare', { estimate: 1200 }, D);
  c = collection(p).byService.skin;
  assert.deepEqual(c.opening, { need: 'skincare', covered: 'estimate', amount: 1200, planned: 2 });
  assert.ok(c.items.every(i => i.covered === 'estimate'));
  assert.equal(G.build(input(p)).money.estimated, 1200, 'her opening order is what counts, not the retail prices');
  p = G.collect(p, K, MASK, null, D);
  assert.equal(G.build(input(p)).money.estimated, 1200, 'removing a product leaves her money alone');
});

test('an earlier pick made through a preference is seen exactly once, and moves to the one home when she touches it', () => {
  // Build 14 screens collected through setPreference on the facials group.
  let p = G.setPreference(fresh(), K, 'skin', { brands: ['brand:face-reality', 'brand:circadia'], offers: [CLEANSER, BUNDLE] }, D);
  assert.deepEqual(p.prefer.skincare.offers, [CLEANSER, BUNDLE]);
  let c = collection(p).byService.skin;
  assert.deepEqual(c.items.filter(i => i.id === CLEANSER).length, 1);
  assert.deepEqual([item(p, CLEANSER).state, item(p, CLEANSER).legacy, item(p, CLEANSER).on], ['interested', true, '']);
  assert.ok(G.discover(input(p), { service: 'skin', brand: 'brand:face-reality' }).items.find(i => i.id === CLEANSER).collected);
  // She collects it again from the new screen: one entry, now with a day, and the old pick is released.
  p = G.collect(p, K, CLEANSER, { state: 'interested' }, D);
  assert.deepEqual(p.prefer.skincare.offers, [BUNDLE], 'the preference no longer holds it');
  assert.deepEqual(G.collectState(p, CLEANSER), { id: CLEANSER, state: 'interested', on: D });
  assert.equal(collection(p).byService.skin.items.filter(i => i.id === CLEANSER).length, 1);
  assert.deepEqual(collection(p).byService.skin.items.map(i => i.id).sort(), [CLEANSER, BUNDLE].sort(), 'the untouched pick stays, once');
  // Removing a legacy pick through collect releases it too.
  p = G.collect(p, K, BUNDLE, null, D);
  assert.equal(p.prefer.skincare.offers, undefined, 'no product left in the old home; her brand choices stay');
  assert.equal(item(p, BUNDLE), undefined);
});

test('unavailable and stale are two signals: a product that left the library is kept and flagged; an old price is flagged apart', () => {
  let p = G.collect(fresh(), K, CLEANSER, { state: 'interested' }, D);
  const K2 = JSON.parse(JSON.stringify(K)); const fr = K2.brands.find(b => b.id === 'brand:face-reality'); fr.offers = fr.offers.filter(o => o.id !== CLEANSER);
  const gone = G.build({ knowledge: K2, asOf: D, progress: p, answers: A }).vision.collection.byService.skin.items.find(i => i.id === CLEANSER);
  assert.deepEqual([gone.unavailable, gone.name, gone.state], [true, '', 'interested'], 'kept, with no words we can no longer stand behind');
  assert.equal(G.normalize(p).collect[CLEANSER].on, D, 'the saved entry is not dropped on read');
  const old = G.build(input(p, G.addDays(D, 60))).vision.collection.byService.skin.items.find(i => i.id === CLEANSER);
  assert.deepEqual([old.unavailable, old.priceStale], [false, true], 'still here, price to recheck');
  assert.ok(G.attention(input(p, G.addDays(D, 60))).some(x => x.id === 'collection-price-stale:' + CLEANSER));
});

test('equipment keeps its planner and is mirrored once: preferred, shortlisted and owned machines appear beside her products', () => {
  let p = G.setPreference(fresh(), K, 'hydro', { systems: ['MMV-012'] }, D);
  p = G.setCandidate(p, K, 'hydro', 'MMV-016', {}, D);
  const c = collection(p).byService.skin;
  const machines = c.items.filter(i => i.kind === 'system');
  assert.deepEqual(machines.map(i => [i.id, i.state]).sort(), [['MMV-012', 'preferred'], ['MMV-016', 'shortlisted']]);
  assert.equal(JSON.stringify(G.collect(p, K, 'MMV-012', { state: 'interested' }, D)), JSON.stringify(p), 'a machine is never written to collect');
  assert.equal(c.counts.total, 2);
});

test('custom entries: her own product, in her words, private in the shareable copy, with a fallback label', () => {
  let p = G.collect(fresh(), K, 'my:', { state: 'later', name: 'Dermalogica pro kit', service: 'skin' }, D);
  const id = Object.keys(p.collect)[0];
  assert.equal(id, 'my:1');
  assert.deepEqual(p.collect[id], { on: D, state: 'later', name: 'Dermalogica pro kit', service: 'skin' });
  const it = item(p, id);
  assert.deepEqual([it.name, it.custom, it.unavailable], ['Dermalogica pro kit', true, false]);
  const shared = G.shareable(p);
  assert.deepEqual(shared.collect[id], { on: D, state: 'later', service: 'skin' }, 'her words stay home');
  assert.equal(G.build(input(shared)).vision.collection.byService.skin.items.find(i => i.id === id).name, 'Your own facial item');
  assert.equal(Object.keys(G.collect(p, K, 'my:', { state: 'later', name: 'Second', service: 'skin' }, D).collect).sort().join(), 'my:1,my:2');
});

test('golden rule of the saved plan: a damaged collection is dropped, never trusted, and writes are deterministic', () => {
  const p = G.collect(fresh(), K, CLEANSER, { state: 'interested' }, D);
  const bad = JSON.parse(JSON.stringify(p));
  bad.collect['not a key'] = { on: D, state: 'interested' }; bad.collect['MMV-012'] = { on: D, state: 'interested' }; bad.collect['prod:x'] = { state: 'interested', service: 'skin' }; bad.collect[CLEANSER].note = 'x';
  assert.deepEqual(G.normalize(bad).collect, { [CLEANSER]: { on: D, state: 'interested', service: 'skin' } });
  bad.menu.skin.approaches = ['hands-on', 7, 'hands-on'];
  assert.deepEqual(G.normalize(bad).menu.skin.approaches, ['hands-on']);
});
