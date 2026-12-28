// Engine 1.7.16, plan format 4 (V3 step 4): her offerings, named in her words and built from her collection. One example end
// to end: she collects a cleanser and a mask, creates a Signature Hydrating Facial that uses them, then includes that facial in
// a package. Names stay private in the shareable copy. Collecting and naming never reach her money. A package never holds a package.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01', LATER = G.addDays(D, 3);
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask';
const offerings = p => G.build(input(p)).vision.offerings;
const one = (p, id) => offerings(p).find(o => o.id === id);

/* Ruby collects a cleanser and a mask on the hands-on shelf. */
function collected() {
  let p = G.setIntent(G.setCapital(G.begin({ openingDate: G.addDays(D, 98) }, D), 20000), K, 'skin', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  p = G.collect(p, K, CLEANSER, { state: 'planned' }, D);
  return G.collect(p, K, MASK, { state: 'planned' }, D);
}
const facial = p => G.setOffering(p, K, { name: 'Signature Hydrating Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [CLEANSER, MASK], minutes: 60 }, D);

test('the format: an offering is level 4; a plan without one keeps its level; a newer plan is untouched', () => {
  assert.equal(G.FORMAT, 20, 'level 20 for her 90-day program (Build 304); level 19 for the amount over budget at her Money review; level 18 for her saved task answers and renewals; level 17 for her opening orders (a budget, an order she added, a payment toward one); level 16 for her everyday supplies ticks; level 15 for her brand colours; level 14 for her actual opening day; level 13 for where she keeps an opening item, in her words; level 12 for opening inventory and private milestone answers; level 11 for suite details; level 10 since 1.8.24: questions answered one at a time per suite; level 5 since 1.7.22: optional upgrades, bundles, Done with menu; level 6 since 1.7.24: what she says about her own product; level 8 since 1.8.0: what an engine part keeps (plan.ext); level 9 since 1.8.23: suite terms, follow-ups per party and her replies');
  const p = collected();
  assert.equal(p.v, 3);
  assert.deepEqual(p.offerings, []);
  assert.equal(facial(p).v, 4);
  const future = Object.assign(JSON.parse(JSON.stringify(p)), { v: G.FORMAT + 1, reminders: [] });
  assert.equal(JSON.stringify(G.setOffering(future, K, { name: 'X', service: 'skin', kind: 'treatment' }, D)), JSON.stringify(future));
});

test('she creates a Signature Hydrating Facial from her cleanser and mask: what the engine saves and what it reads back', () => {
  const p = facial(collected());
  assert.deepEqual(p.offerings, [{ id: 'off:1', service: 'skin', kind: 'treatment', on: D, status: 'draft', name: 'Signature Hydrating Facial', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [CLEANSER, MASK], minutes: 60 }]);
  assert.deepEqual(G.offeringState(p, 'off:1').uses, [CLEANSER, MASK]);
  const o = one(p, 'off:1');
  assert.deepEqual([o.label, o.named, o.kind, o.visitName, o.minutes, o.amount, o.status], ['Signature Hydrating Facial', true, 'treatment', 'Hydrating facial', 60, null, 'draft']);
  assert.deepEqual(o.uses.map(u => [u.id, u.name, u.kind, u.state, u.missing]), [[CLEANSER, 'Ultra Gentle Gel Cleanser', 'product', 'planned', false], [MASK, 'HydraCalm Mask', 'product', 'planned', false]]);
  assert.equal(o.costing, 'incomplete', 'her opening order for products is not entered yet');
  assert.equal(o.evidence.kind, 'examples', 'published prices for a hydrating facial of about an hour');
  assert.ok(o.evidence.groups.every(g => g.items.every(x => !x.minutes || Math.abs(x.minutes - 60) <= 15)));
  const counts = G.build(input(p)).vision.menuCounts;
  assert.deepEqual(counts, { offerings: 1, priced: 0, drafts: 1, packagesUnresolved: 0, bundlesUnresolved: 0 });
});

test('edits: her price and length, a second write with the same patch, ready as her word, and a cleared field', () => {
  let p = facial(collected());
  p = G.setOffering(p, K, { id: 'off:1', amount: 145, minutes: 75 }, LATER);
  assert.deepEqual([p.offerings[0].amount, p.offerings[0].minutes, p.offerings[0].on, p.offerings[0].name], [145, 75, D, 'Signature Hydrating Facial'], 'the day she created it does not move');
  assert.equal(JSON.stringify(G.setOffering(p, K, { id: 'off:1', amount: 145, minutes: 75 }, LATER)), JSON.stringify(p), 'the same write twice is the same plan');
  assert.equal(G.build(input(p)).vision.menuCounts.priced, 1);
  p = G.setOffering(p, K, { id: 'off:1', status: 'ready' }, LATER);
  assert.equal(one(p, 'off:1').status, 'ready');
  assert.ok(!JSON.stringify(one(p, 'off:1')).match(/clear|approv|certif/i), 'ready says nothing about clearance');
  p = G.setOffering(p, K, { id: 'off:1', amount: null }, LATER);
  assert.equal(one(p, 'off:1').amount, null, 'unset is not zero');
  assert.equal(JSON.stringify(G.setOffering(p, K, { id: 'off:1', kind: 'package' }, LATER)), JSON.stringify(p), 'the kind is fixed');
  assert.equal(JSON.stringify(G.setOffering(p, K, { id: 'off:9', amount: 1 }, LATER)), JSON.stringify(p), 'an unknown id writes nothing');
  assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(p))).offerings, p.offerings, 'saved and reopened, the same');
});

test('her prices by treatment are never rewritten by an offering', () => {
  // Her price by treatment lives on a treatment she ticked; the offering has its own price beside it.
  let p = G.setPrice(G.setTreatments(collected(), K, 'skin', ['trt:hydrating'], D), K, 'trt:hydrating', { amount: 120 }, D);
  p = G.setOffering(facial(p), K, { id: 'off:1', amount: 145 }, D);
  assert.equal(p.prices['trt:hydrating'].amount, 120);
  assert.equal(G.build(input(p)).vision.pricing.items.find(x => x.key === 'trt:hydrating').amount, 120);
});

test('zero added minutes means during the visit and survives reopening the plan', () => {
  let p = G.setOffering(collected(), K, {name:'Mask', service:'skin', kind:'enhancement', minutes:0}, D);
  const reopen = p => G.normalize(JSON.parse(JSON.stringify(p)));
  assert.equal(one(reopen(p), 'off:1').minutes, 0);
  p = G.setOffering(p, K, {id:'off:1', minutes:null}, D);
  assert.equal(one(reopen(p), 'off:1').minutes, null);
  p = G.setOffering(p, K, {name:'Facial', service:'skin', kind:'treatment', minutes:0}, D);
  assert.equal(one(reopen(p), 'off:2').minutes, null);
});

test('a package of her offerings: quantities, no package inside a package, no self-reference, unknown parts dropped', () => {
  let p = facial(collected());
  p = G.setOffering(p, K, { name: 'LED boost', service: 'skin', kind: 'enhancement', minutes: 15, amount: 35 }, D);
  p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'package', includes: [{ offering: 'off:1', qty: 3 }, { offering: 'off:2', qty: 3 }, { offering: 'off:9', qty: 1 }], amount: 540 }, D);
  assert.deepEqual(p.offerings[2].includes, [{ offering: 'off:1', qty: 3 }, { offering: 'off:2', qty: 3 }]);
  const pkg = one(p, 'off:3');
  assert.deepEqual(pkg.includes.map(i => [i.offering, i.qty, i.name, i.kind, i.missing]), [['off:1', 3, 'Signature Hydrating Facial', 'treatment', false], ['off:2', 3, 'LED boost', 'enhancement', false]]);
  p = G.setOffering(p, K, { name: 'Season pass', service: 'skin', kind: 'package', includes: [{ offering: 'off:3', qty: 2 }, { offering: 'off:1', qty: 1 }] }, D);
  assert.deepEqual(p.offerings[3].includes, [{ offering: 'off:1', qty: 1 }], 'a package is never included in a package');
  const self = G.setOffering(p, K, { id: 'off:3', includes: [{ offering: 'off:3', qty: 1 }, { offering: 'off:1', qty: 25 }, { offering: 'off:1', qty: 2 }] }, D);
  assert.deepEqual(self.offerings[2].includes, [{ offering: 'off:1', qty: 2 }], 'no self-reference, no quantity above 20, no duplicate');
  assert.equal(JSON.stringify(G.setOffering(p, K, { id: 'off:1', includes: [{ offering: 'off:2', qty: 1 }] }, D)), JSON.stringify(p), 'only a package includes');
});

test('what happens when she removes a referenced product, or a packaged offering: kept, flagged, never silently repaired', () => {
  let p = facial(collected());
  p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'package', includes: [{ offering: 'off:1', qty: 3 }], amount: 540 }, D);
  p = G.collect(p, K, MASK, null, LATER);
  let o = one(p, 'off:1');
  assert.deepEqual(o.uses.map(u => [u.id, u.missing, u.name]), [[CLEANSER, false, 'Ultra Gentle Gel Cleanser'], [MASK, true, 'HydraCalm Mask']], 'the reference is kept and marked missing, still named from the catalog (1.7.22) so she recognises it');
  assert.equal(o.missing, true);
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'offering-uses-missing:off:1' && x.facts.missing[0] === MASK));
  p = G.removeOffering(p, 'off:1', LATER);
  assert.equal(one(p, 'off:1'), undefined);
  const pkg = one(p, 'off:2');
  assert.deepEqual(pkg.includes, [{ offering: 'off:1', qty: 3, name: '', label: '', kind: '', with: [], missing: true }]);
  assert.equal(pkg.amount, 540, 'her package price is hers; it is not recalculated');
  assert.equal(G.build(input(p, LATER)).vision.menuCounts.packagesUnresolved, 1);
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'package-unresolved:off:2'));
  assert.equal(JSON.stringify(G.removeOffering(p, 'off:1', LATER)), JSON.stringify(G.normalize(p)), 'removing twice is harmless');
});

test('uses may name her equipment from its own planner, and the offering says what is still unpriced underneath', () => {
  let p = G.setPreference(collected(), K, 'hydro', { systems: ['MMV-012'] }, D);
  p = G.setOffering(p, K, { name: 'HydroGlow Facial', service: 'skin', kind: 'treatment', approaches: ['device-assisted'], visit: 'trt:hydro', uses: ['MMV-012', CLEANSER, 'MMV-999'] }, D);
  assert.deepEqual(p.offerings[0].uses, ['MMV-012', CLEANSER], 'a machine she never planned for is dropped');
  const o = one(p, 'off:1');
  assert.deepEqual(o.uses[0].kind, 'system');
  assert.deepEqual(o.dependsOn.map(d => d.need), ['hydro'], 'the hydro machine is not priced in her plan yet');
  assert.equal(o.costing, 'incomplete');
  const g = G.build(input(p));
  assert.deepEqual([g.money.known, g.money.estimated], [0, 0], 'naming a facial reaches no money');
});

test('her names are private: the shareable copy drops them and the engine supplies a plain label', () => {
  let p = facial(collected());
  p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'package', includes: [{ offering: 'off:1', qty: 3 }] }, D);
  const shared = G.shareable(p);
  assert.ok(shared.offerings.every(o => o.name === undefined));
  const out = G.build(input(shared)).vision.offerings;
  assert.deepEqual(out.map(o => [o.label, o.named]), [['Hydrating facial treatment', false], ['Facial package', false]]);
  assert.equal(out[1].includes[0].name, '', 'a private name is not leaked through the package either');
});

test('refused writes and damaged plans: nothing is guessed', () => {
  const p = collected();
  for (const patch of [{ service: 'skin', kind: 'treatment' }, { name: 'X', service: 'nope', kind: 'treatment' }, { name: 'X', service: 'skin', kind: 'bundle' }]) assert.equal(JSON.stringify(G.setOffering(p, K, patch, D)), JSON.stringify(G.normalize(p)), JSON.stringify(patch));
  const q = facial(p), bad = JSON.parse(JSON.stringify(q));
  bad.offerings.push({ id: 'off:1', service: 'skin', kind: 'treatment', on: D }, { id: 'x', service: 'skin', kind: 'treatment', on: D }, { id: 'off:2', service: 'skin', kind: 'package', on: D, includes: [{ offering: 'off:2', qty: 1 }, { offering: 'off:1', qty: 0 }], name: 'P' });
  const read = G.normalize(bad).offerings;
  assert.deepEqual(read.map(o => o.id), ['off:1', 'off:2'], 'a duplicate and a bad id are dropped');
  assert.equal(read[1].includes, undefined, 'a self-reference and a zero quantity are dropped');
});

/* Found by ChatGPT on Build 17: a new item could take a deleted item's number and silently fill a dangling reference. */
test('regression: a new treatment never takes a deleted treatment\'s place inside a package, even after save and reopen', () => {
  let p = facial(collected());
  p = G.setOffering(p, K, { name: 'LED boost', service: 'skin', kind: 'enhancement', amount: 35 }, D);
  p = G.setOffering(p, K, { name: 'Brightening Facial', service: 'skin', kind: 'treatment', uses: [CLEANSER], amount: 150 }, D);
  p = G.setOffering(p, K, { name: 'Glow Series', service: 'skin', kind: 'package', includes: [{ offering: 'off:3', qty: 3 }], amount: 400 }, D);
  const money = G.build(input(p)).money;
  p = G.removeOffering(p, 'off:3', LATER);
  assert.equal(one(p, 'off:4').includes[0].missing, true);
  p = G.normalize(JSON.parse(JSON.stringify(p)));
  p = G.setOffering(p, K, { name: 'Unrelated Peel', service: 'skin', kind: 'treatment', amount: 90 }, LATER);
  assert.equal(p.offerings[p.offerings.length - 1].id, 'off:5', 'the deleted number is not reused while the package still points at it');
  const pkg = one(p, 'off:4');
  assert.deepEqual([pkg.includes[0].offering, pkg.includes[0].missing, pkg.includes[0].name, pkg.amount], ['off:3', true, '', 400], 'still missing, her price intact');
  assert.equal(G.build(input(p, LATER)).vision.menuCounts.packagesUnresolved, 1);
  const after = G.build(input(p, LATER)).money;
  assert.deepEqual([after.known, after.estimated, after.committed], [money.known, money.estimated, money.committed]);
  // She chooses a replacement herself: only then is the package whole again.
  p = G.setOffering(p, K, { id: 'off:4', includes: [{ offering: 'off:5', qty: 3 }] }, LATER);
  assert.deepEqual(one(p, 'off:4').includes.map(i => [i.offering, i.missing]), [['off:5', false]]);
});

test('regression: a new custom product never takes a removed custom product\'s place inside a facial, even after save and reopen', () => {
  let p = G.collect(collected(), K, 'my:', { state: 'planned', name: 'Papaya enzyme', service: 'skin' }, D);
  p = G.setOffering(p, K, { name: 'Enzyme Facial', service: 'skin', kind: 'treatment', uses: ['my:1', CLEANSER], amount: 120 }, D);
  p = G.collect(p, K, 'my:1', null, LATER);
  assert.deepEqual(one(p, 'off:1').uses.map(u => [u.id, u.missing]), [['my:1', true], [CLEANSER, false]]);
  p = G.normalize(JSON.parse(JSON.stringify(p)));
  p = G.collect(p, K, 'my:', { state: 'planned', name: 'Pumpkin mask', service: 'skin' }, LATER);
  assert.deepEqual(Object.keys(p.collect).filter(k => k.startsWith('my:')), ['my:2'], 'the removed number stays taken while the facial still points at it');
  assert.deepEqual(one(p, 'off:1').uses.map(u => [u.id, u.missing, u.name]), [['my:1', true, ''], [CLEANSER, false, 'Ultra Gentle Gel Cleanser']], 'still missing, nothing silently filled');
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'offering-uses-missing:off:1'));
  // Once nothing points at my:1 any more, the number may be used again: no reference, no harm.
  p = G.setOffering(p, K, { id: 'off:1', uses: ['my:2', CLEANSER] }, LATER);
  assert.deepEqual(one(p, 'off:1').uses.map(u => [u.id, u.missing]), [['my:2', false], [CLEANSER, false]]);
});
