// Engine 1.7.18, plan format 4, no format change: My Menu's "Suggested from your vision" (docs/contracts/my-menu.md, 3 and 4).
// The ideas live in the knowledge (menuIdeas). Reading suggests; accepting creates one ordinary draft offering, never a
// second one for the same idea; usedBy and dependents say what an item of her vision supports. The worked example of
// section 6, end to end: a cleanser, a hydrating mask and an LED device.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01', LATER = G.addDays(D, 3);
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask', LED = 'MMV-020';
test('monthly revenue uses saved prices and temporary sales counts without changing the plan or budget', () => {
  let p = G.acceptSuggestion(vision(), K, 'idea:hydrating-facial', null, D);
  p = G.acceptSuggestion(p, K, 'idea:led-enhancement', { amount: 25 }, D);
  const visits = { 'off:1': 20, 'off:2': 12, 'off:99': 30 };
  const snapshot = JSON.stringify(p), budget = G.build(input(p)).money;
  let result = G.scenario(input(p), { visits });
  assert.equal(result.monthly, 300);
  assert.deepEqual(result.unpriced, ['off:1']);
  assert.equal(result.lines.length, 1);
  assert.equal(result.lines[0].label, one(p, 'off:2').label);
  assert.equal(JSON.stringify(p), snapshot);
  assert.deepEqual(G.build(input(p)).money, budget);
  p = G.setOffering(p, K, { id: 'off:1', amount: 125 }, D);
  assert.equal(G.scenario(input(p), { visits }).monthly, 2800);
  p = G.setOffering(p, K, { id: 'off:1', amount: 9.95 }, D);
  result = G.scenario(input(p), { visits: { 'off:1': 3, 'off:2': -1 } });
  assert.equal(result.monthly, 29.85);
  assert.deepEqual(result.lines.map(l => l.visits), [3, 0]);
  for (const count of [1.5, 100000, Infinity]) assert.equal(G.scenario(input(p), { visits: { 'off:1': count } }).monthly, 0);
});
const EXFOLIANT = K.brands.find(b => b.id === 'brand:face-reality').offers.find(o => o.category === 'exfoliant').id;
test('an older chemical peel preference survives the professional peel shelf and stays private', () => {
  const older = G.setIntent({}, K, 'peels', 'open', D);
  older.prefer.peels = { other: 'My supplier', later: true };
  const read = p => G.build(input(p)).vision.services.find(s => s.id === 'peels');
  assert.equal(read(older).picks.other, 'My supplier');
  assert.equal(read(older).group, 'peel-stock');
  const updated = G.setPreference(older, K, 'peels', { brands: ['brand:vi-peel'] }, D);
  assert.equal(read(updated).picks.brands[0].id, 'brand:vi-peel');
  assert.equal(read(updated).picks.other, 'My supplier');
  assert.equal(read(updated).picks.later, true);
  assert.equal(updated.prefer.peels, undefined);
  assert.ok(!JSON.stringify(G.shareable(updated)).includes('My supplier'));
});
const ideas = (p, opts = { service: 'skin' }) => G.suggestions(input(p), opts);
const one = (p, id) => G.build(input(p)).vision.offerings.find(o => o.id === id);
const item = (p, id) => G.build(input(p)).vision.collection.byService.skin.items.find(i => i.id === id);

/* Her plan after Services: hands-on and device-assisted facials, the cleanser and the mask planned, the Celluma preferred. */
function vision() {
  let p = G.setIntent(G.setCapital(G.begin({ openingDate: G.addDays(D, 98) }, D), 20000), K, 'skin', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on', 'device-assisted'], D);
  p = G.collect(p, K, CLEANSER, { state: 'planned' }, D);
  p = G.collect(p, K, MASK, { state: 'planned' }, D);
  return G.setPreference(p, K, 'led', { systems: [LED] }, D);
}

test('the knowledge carries the ideas, validated: four for facials, no price, no clearance, and no two the saved plan could confuse', () => {
  assert.ok(Array.isArray(K.menuIdeas) && K.menuIdeas.length >= 4, 'public/launch-guide-knowledge.js is stale: run node scripts/compile-guide.mjs');
  assert.deepEqual(K.menuIdeas.map(i => i.id), ['idea:signature-facial', 'idea:hydrating-facial', 'idea:exfoliating-enhancement', 'idea:led-enhancement']);
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const copy = () => JSON.parse(JSON.stringify(K));
  let bad = copy(); bad.menuIdeas.push({ id: 'idea:x', name: 'X', kind: 'package', service: 'nope', visit: 'trt:hydro', approaches: ['nope'], needs: [{ category: 'nope' }, { need: 'nope' }, { other: 1 }], reason: 'Certified, $99.' });
  const errors = G.validateKnowledge(bad).errors.join('\n');
  for (const re of [/kind must be treatment or enhancement/, /unknown service/, /visit is not a treatment/, /unknown approach nope/, /unknown category nope/, /unknown need nope/, /\{ category \} or \{ need \}/, /no clearance and no price/]) assert.match(errors, re);
  bad = copy(); bad.menuIdeas.push({ id: 'idea:x', name: 'X', kind: 'treatment', service: 'skin', reason: 'Why.' });
  assert.match(G.validateKnowledge(bad).errors.join('\n'), /needs required/);
  // Two enhancements of the same service with nested needs: an offering made from one would be read as the other.
  bad = copy(); bad.menuIdeas.push({ id: 'idea:led-mask', name: 'LED and Mask', kind: 'enhancement', service: 'skin', needs: [{ need: 'led' }, { category: 'mask' }], reason: 'Why.' });
  assert.match(G.validateKnowledge(bad).errors.join('\n'), /idea:led-enhancement and idea:led-mask: .*cannot be told apart/);
  // The same needs on a different visit are fine: the visit tells them apart.
  bad = copy(); bad.menuIdeas.push({ id: 'idea:acne-facial', name: 'Acne Facial', kind: 'treatment', service: 'skin', visit: 'trt:acne', needs: [{ category: 'cleanser' }, { category: 'mask' }], reason: 'Why.' });
  assert.deepEqual(G.validateKnowledge(bad), { valid: true, errors: [] });
  assert.ok(!JSON.stringify(K.menuIdeas).match(/\$\s?\d|—/), 'no prices, no em dashes');
});

test('1. she opens My Menu: three ideas her vision supports, in the knowledge\'s order; no exfoliant, so no exfoliating enhancement; opening creates nothing', () => {
  const p = vision(), before = JSON.stringify(p);
  const list = ideas(p);
  assert.deepEqual(list.map(i => [i.id, i.kind, i.visit, i.accepted]), [['idea:signature-facial', 'treatment', 'trt:signature', null], ['idea:hydrating-facial', 'treatment', 'trt:hydrating', null], ['idea:led-enhancement', 'enhancement', '', null]]);
  assert.deepEqual(list[0].uses.map(u => [u.id, u.why]), [[CLEANSER, 'needs'], [MASK, 'needs']]);
  assert.deepEqual(list[1].uses.map(u => [u.id, u.name, u.kind, u.why]), [[MASK, 'HydraCalm Mask', 'product', 'needs'], [CLEANSER, 'Ultra Gentle Gel Cleanser', 'product', 'also']]);
  assert.deepEqual(list[2].uses, [{ id: LED, name: 'Celluma PRO Series 2', kind: 'system', why: 'needs' }]);
  assert.equal(list[1].reason, K.menuIdeas[1].reason, 'the idea\'s own words, as written');
  assert.equal(list.some(i => i.id === 'idea:exfoliating-enhancement'), false);
  assert.equal(JSON.stringify(p), before, 'a read changes nothing');
  assert.deepEqual(G.build(input(p)).vision.offerings, [], 'and saves nothing');
  // With all: every idea of the service, the unmet one saying what it needs.
  const all = ideas(p, { service: 'skin', all: true });
  assert.deepEqual(all.map(i => [i.id, i.missing]), [['idea:signature-facial', []], ['idea:hydrating-facial', []], ['idea:exfoliating-enhancement', [{ category: 'exfoliant' }]], ['idea:led-enhancement', []]]);
  assert.equal(ideas(p, {}).length, 3, 'no service: every service\'s ideas she can use');
  assert.deepEqual(ideas(p, { service: 'micro' }), []);
});

test('what counts as having it: a product kept for later does not; a shortlisted machine does not; an item that left the library does not', () => {
  let p = vision();
  p = G.collect(p, K, MASK, { state: 'later' }, D);
  assert.deepEqual(ideas(p).map(i => i.id), ['idea:led-enhancement'], 'both facials need the mask');
  p = G.collect(vision(), K, EXFOLIANT, { state: 'interested' }, D);
  assert.ok(ideas(p).some(i => i.id === 'idea:exfoliating-enhancement' && i.uses[0].id === EXFOLIANT), 'interested is enough');
  p = G.setPreference(vision(), K, 'led', { systems: [] }, D);
  p = G.setCandidate(p, K, 'led', LED, {}, D);
  assert.equal(item(p, LED).state, 'shortlisted');
  assert.equal(ideas(p).some(i => i.id === 'idea:led-enhancement'), false, 'weighing a machine is not choosing it');
  const K2 = JSON.parse(JSON.stringify(K)); const fr = K2.brands.find(b => b.id === 'brand:face-reality'); fr.offers = fr.offers.filter(o => o.id !== MASK);
  assert.deepEqual(G.suggestions({ knowledge: K2, asOf: D, progress: vision(), answers: A }, { service: 'skin' }).map(i => i.id), ['idea:led-enhancement'], 'an unavailable product meets nothing');
});

test('2. Add to menu: one draft offering from the idea, exactly as the contract says; adding again changes nothing; her money is untouched', () => {
  let p = vision(); const money = G.build(input(p)).money;
  p = G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, D);
  assert.deepEqual(p.offerings, [{ id: 'off:1', service: 'skin', kind: 'treatment', on: D, name: 'Hydrating Facial', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [MASK, CLEANSER], status: 'draft' }]);
  assert.deepEqual(G.offeringState(p, 'off:1').uses, [MASK, CLEANSER]);
  assert.equal(one(p, 'off:1').amount, null, 'no price is invented');
  assert.deepEqual(ideas(p).map(i => [i.id, i.accepted]), [['idea:signature-facial', null], ['idea:hydrating-facial', 'off:1'], ['idea:led-enhancement', null]], 'the signature facial uses the same two products and is not confused with it');
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, LATER)), JSON.stringify(p), 'tapping Add again creates nothing');
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:hydrating-facial', { name: 'Again', amount: 90 }, LATER)), JSON.stringify(p), 'customising an accepted idea creates nothing either');
  const after = G.build(input(p)).money;
  assert.deepEqual([after.known, after.estimated, after.committed, after.left], [money.known, money.estimated, money.committed, money.left], 'Rule M');
  // The signature facial is its own offering: same products, another visit.
  p = G.acceptSuggestion(p, K, 'idea:signature-facial', null, D);
  assert.deepEqual(p.offerings.map(o => [o.id, o.visit, o.uses]), [['off:1', 'trt:hydrating', [MASK, CLEANSER]], ['off:2', 'trt:signature', [CLEANSER, MASK]]]);
  assert.deepEqual(ideas(p).map(i => i.accepted), ['off:2', 'off:1', null]);
});

test('3. Customize before saving: her name, price and length in one write; her uses keep what the idea needs; unknown items are dropped', () => {
  let p = G.acceptSuggestion(vision(), K, 'idea:led-enhancement', { name: 'LED Glow Boost', amount: 25, minutes: 15 }, D);
  assert.deepEqual(p.offerings[0], { id: 'off:1', service: 'skin', kind: 'enhancement', on: D, name: 'LED Glow Boost', approaches: ['device-assisted'], uses: [LED], minutes: 15, amount: 25, status: 'draft' });
  assert.deepEqual([one(p, 'off:1').label, one(p, 'off:1').amount], ['LED Glow Boost', 25]);
  assert.deepEqual(ideas(p).find(i => i.id === 'idea:led-enhancement').accepted, 'off:1', 'recognised under her own name');
  // She trims the hydrating facial to the mask alone and adds a product she never collected: the mask stays, the stranger is dropped.
  p = G.acceptSuggestion(p, K, 'idea:hydrating-facial', { uses: ['prod:circadia-dream', 'MMV-012'], name: '  My Hydrating  Facial ' }, D);
  assert.deepEqual([p.offerings[1].name, p.offerings[1].uses], ['My Hydrating Facial', [MASK]]);
  assert.equal(ideas(p).find(i => i.id === 'idea:hydrating-facial').accepted, 'off:2');
  // Her uses may add the LED device to the facial: still the same idea, still one offering.
  let q = G.acceptSuggestion(vision(), K, 'idea:hydrating-facial', { uses: [LED] }, D);
  assert.deepEqual(q.offerings[0].uses, [MASK, LED]);
  assert.equal(ideas(q)[1].accepted, 'off:1');
});

test('refused writes: an unknown idea, a bad day, an idea her vision does not support, a newer plan', () => {
  const p = vision(), same = JSON.stringify(G.normalize(p));
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:nope', null, D)), same);
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, 'yesterday')), same);
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:exfoliating-enhancement', null, D)), same, 'no exfoliant, no enhancement');
  const future = Object.assign(JSON.parse(JSON.stringify(p)), { v: G.FORMAT + 1, reminders: [] });
  assert.equal(JSON.stringify(G.acceptSuggestion(future, K, 'idea:hydrating-facial', null, D)), JSON.stringify(future));
  assert.deepEqual(G.suggestions({ knowledge: K, asOf: D, progress: future, answers: A }, { service: 'skin' }).map(i => i.accepted), [null, null, null], 'read what it understands, change nothing');
});

test('4 and 5. before she removes the LED device: usedBy and dependents; after: her offer and price stand, flagged, and the idea is no longer offered', () => {
  let p = G.acceptSuggestion(vision(), K, 'idea:hydrating-facial', null, D);
  p = G.acceptSuggestion(p, K, 'idea:led-enhancement', { name: 'LED Glow Boost', amount: 25, minutes: 15 }, D);
  assert.deepEqual(G.dependents(input(p), LED), [{ id: 'off:2', label: 'LED Glow Boost', kind: 'enhancement' }]);
  assert.deepEqual(G.dependents(input(p), MASK), [{ id: 'off:1', label: 'Hydrating Facial', kind: 'treatment' }]);
  assert.deepEqual(G.dependents(input(p), 'prod:circadia-dream'), []);
  assert.deepEqual([item(p, LED).usedBy, item(p, MASK).usedBy, item(p, CLEANSER).usedBy], [['off:2'], ['off:1'], ['off:1']]);
  p = G.setPreference(p, K, 'led', { systems: [] }, LATER);
  const o = one(p, 'off:2');
  assert.deepEqual([o.label, o.amount, o.missing, o.uses.map(u => [u.id, u.missing])], ['LED Glow Boost', 25, true, [[LED, true]]]);
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'offering-uses-missing:off:2'));
  assert.deepEqual(ideas(p).map(i => [i.id, i.accepted]), [['idea:signature-facial', null], ['idea:hydrating-facial', 'off:1']], 'the LED idea has lost its need');
  assert.deepEqual(ideas(p, { service: 'skin', all: true }).find(i => i.id === 'idea:led-enhancement').accepted, 'off:2', 'and is still known to be hers when asked for everything');
  assert.deepEqual(G.dependents(input(p, LATER), LED), [{ id: 'off:2', label: 'LED Glow Boost', kind: 'enhancement' }], 'a missing use still depends on it');
  // She removes the mask instead: the facial is flagged; the hydrating idea is still recognised as accepted when listed with all.
  let q = G.collect(G.acceptSuggestion(vision(), K, 'idea:hydrating-facial', null, D), K, MASK, null, LATER);
  assert.equal(one(q, 'off:1').missing, true);
  assert.equal(ideas(q, { service: 'skin', all: true }).find(i => i.id === 'idea:hydrating-facial').accepted, 'off:1');
});

test('her words stay home: the shareable copy drops the name she gave, and the engine still knows which idea it came from', () => {
  let p = G.acceptSuggestion(vision(), K, 'idea:led-enhancement', { name: 'LED Glow Boost', amount: 25 }, D);
  const shared = G.shareable(p);
  assert.equal(shared.offerings[0].name, undefined);
  assert.equal(JSON.stringify(shared).indexOf('Glow Boost'), -1);
  assert.equal(G.suggestions(input(shared)).find(i => i.id === 'idea:led-enhancement').accepted, 'off:1');
  assert.deepEqual(G.dependents(input(shared), LED), [{ id: 'off:1', label: 'Facial enhancement', kind: 'enhancement' }]);
  assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(p))).offerings, p.offerings, 'saved and reopened, the same');
});

test('an offering she built by hand is recognised as an idea only when it is one: same service, kind and visit, and every need met', () => {
  let p = G.setOffering(vision(), K, { name: 'Dewy Facial', service: 'skin', kind: 'treatment', visit: 'trt:hydrating', uses: [MASK] }, D);
  assert.equal(ideas(p)[1].accepted, 'off:1', 'a hydrating facial built around a mask is the hydrating idea');
  p = G.setOffering(vision(), K, { name: 'Dewy Facial', service: 'skin', kind: 'treatment', uses: [MASK, CLEANSER] }, D);
  assert.deepEqual(ideas(p).map(i => i.accepted), [null, null, null], 'no visit: neither facial idea claims it');
  p = G.setOffering(vision(), K, { name: 'Light Finish', service: 'skin', kind: 'enhancement', uses: [CLEANSER] }, D);
  assert.equal(ideas(p)[2].accepted, null, 'an enhancement without the device is not the LED idea');
  p = G.collect(vision(), K, 'my:', { state: 'planned', name: 'My own mask', service: 'skin' }, D);
  p = G.setOffering(p, K, { name: 'Own Facial', service: 'skin', kind: 'treatment', visit: 'trt:hydrating', uses: ['my:1'] }, D);
  assert.equal(ideas(p)[1].accepted, null, 'her own entry has no category the knowledge can vouch for');
  assert.equal(G.acceptSuggestion(p, K, 'idea:hydrating-facial', null, D).offerings.length, 2, 'so accepting makes the idea\'s own draft beside it');
});
