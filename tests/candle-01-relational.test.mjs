import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';
import { validateLibrary, joinLibrary } from '../scripts/library.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const LIBRARY = JSON.parse(readFileSync(new URL('../knowledge/research/library.json', import.meta.url), 'utf8'));
const CONTEXT = { ledgerIds: new Set(K.catalog.records.map(r => r.id)), services: new Set(K.services.map(s => s.id)), treatments: new Map(K.treatments.map(t => [t.id, t.service])), needs: new Set(K.needs.map(n => n.id)) };
const TODAY = '2026-12-01';
const answers = (services = ['skin', 'micro'], more = {}) => ({ blocker: 'digital', stage: 'planning', services, region: 'Massachusetts', role: 'np', foundation: 'started', location: 'searching', owned: [], suppliers: 'new', digital: [], ...more });
const start = () => G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY);
const build = (p, a, k) => G.build({ answers: a || answers(), progress: p, knowledge: k || K, asOf: TODAY });
const svc = (g, id) => g.vision.services.find(s => s.id === id);
const trt = (g, id) => g.vision.services.flatMap(s => s.treatments).find(t => t.id === id);
const group = (g, key) => g.vision.preferences.find(x => x.key === key);
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const clone = v => JSON.parse(JSON.stringify(v));
const rejects = (change, pattern) => { const lib = clone(LIBRARY); change(lib); assert.match(validateLibrary(lib, CONTEXT).errors.join(' | '), pattern); };
const intent = (p, id, value) => G.setTreatmentIntent(p, K, id, value, TODAY);

/* ---- Each treatment has its own intent ---- */

test('she can open with one facial, consider another and keep a third for later', () => {
  let p = intent(intent(intent(start(), 'trt:signature', 'open'), 'trt:acne', 'considering'), 'trt:led', 'later');
  let g = build(p, answers([]));
  assert.deepEqual(svc(g, 'skin').treatments.filter(t => t.selected).map(t => [t.name, t.intent]), [['Signature facial', 'open'], ['Acne facial', 'considering'], ['LED-enhanced facial', 'later']]);
  assert.deepEqual([svc(g, 'skin').inVision, svc(g, 'skin').intent, svc(g, 'skin').fromAssessment], [true, 'open', false], 'ticking a treatment puts its service in her vision');
  assert.deepEqual(g.vision.pricing.items.map(x => x.name), ['Signature facial'], 'only what she opens with asks for a price');
  // When every facial she ticked is only being considered, so are facials: nothing reaches her opening list.
  p = intent(p, 'trt:signature', 'considering'); g = build(p, answers([]));
  assert.deepEqual([svc(g, 'skin').intent, g.vision.implications.equipment, g.vision.pricing.of], ['considering', [], 0]);
  p = intent(p, 'trt:acne', 'open'); g = build(p, answers([]));
  assert.deepEqual([svc(g, 'skin').intent, trt(g, 'trt:signature').intent, trt(g, 'trt:acne').intent], ['open', 'considering', 'open'], 'opening with one facial means opening with facials');
  p = intent(p, 'trt:acne', 'remove'); g = build(p, answers([]));
  assert.deepEqual([trt(g, 'trt:acne').selected, svc(g, 'skin').intent], [false, 'considering']);
  assert.deepEqual(G.setTreatmentIntent(p, K, 'trt:nope', 'open', TODAY), G.normalize(p));
  assert.deepEqual(G.setTreatmentIntent(p, K, 'trt:acne', 'soon', TODAY), G.normalize(p));
});

test('the category is a shared default, and a machine comes forward only for a treatment she opens with', () => {
  let p = intent(intent(start(), 'trt:signature', 'open'), 'trt:hydro', 'later'), g = build(p);
  assert.deepEqual([svc(g, 'skin').intent, need(g, 'hydro').tier, g.vision.implications.broughtForward], ['open', 'later', []], 'signature opens, hydrodermabrasion later: the machine stays off her opening list');
  p = intent(p, 'trt:hydro', 'considering');
  assert.deepEqual(build(p).vision.implications.broughtForward, [], 'considering it brings no machine either');
  p = intent(p, 'trt:hydro', 'open');
  assert.deepEqual(build(p).vision.implications.broughtForward, ['Hydro facial system']);
  // What she sets for the category moves the treatments that follow it, never one she set herself.
  p = G.setTreatments(p, K, 'skin', ['trt:signature', 'trt:hydro', 'trt:hydrating'], TODAY);
  p = G.setIntent(p, K, 'skin', 'later', TODAY); g = build(p);
  assert.deepEqual([trt(g, 'trt:hydrating').intent, trt(g, 'trt:hydrating').ownIntent], ['later', false], 'a facial that follows the category moves with it');
  assert.deepEqual([trt(g, 'trt:signature').intent, trt(g, 'trt:signature').ownIntent], ['open', true], 'one she set herself stays where she put it');
  assert.deepEqual([svc(g, 'skin').intent, svc(g, 'skin').defaultIntent], ['open', 'later'], 'and the service stands with its furthest ahead treatment');
  // Considering a treatment brings nothing forward. Injectables have purchasing research since library 10 (December 1, 2026).
  g = build(intent(start(), 'trt:neurotoxin', 'considering'), answers([]));
  assert.deepEqual([svc(g, 'inject').intent, svc(g, 'inject').confirmation, g.vision.implications.equipment, g.vision.implications.unresearched], ['considering', 'needed', [], []]);
  // Unticking the only treatment of a service she never chose takes the service out again.
  assert.equal(svc(build(intent(intent(start(), 'trt:neurotoxin', 'later'), 'trt:neurotoxin', 'remove'), answers([])), 'inject').inVision, false);
});

/* ---- What she is drawn to: by group, with a choice of its own for one treatment ---- */

test('a preference is never a purchase: her list and her money do not move', () => {
  const p0 = intent(intent(start(), 'trt:signature', 'open'), 'trt:hydro', 'open'), before = build(p0);
  let p = G.setPreference(p0, K, 'skincare', { brands: ['brand:face-reality', 'brand:circadia', 'brand:face-reality'], offers: ['prod:fr-training', 'prod:circadia-plus'], other: 'My school line' }, TODAY);
  p = G.setPreference(p, K, 'hydro', { systems: ['MMV-008', 'MMV-013'], later: true }, TODAY);
  const after = build(p);
  assert.deepEqual(group(after, 'skincare').chosen, ['Face Reality', 'Circadia', 'My school line'], 'in the order she picked them');
  assert.deepEqual(group(after, 'hydro').chosen, ['Zemits DermeLuxx Pro', 'Hydrafacial Syndeo / Elite']);
  assert.deepEqual(after.shop.needs.map(n => [n.id, n.state]), before.shop.needs.map(n => [n.id, n.state]), 'nothing joins or leaves her list');
  assert.deepEqual(after.money, before.money, 'a $4,590 machine, an $800 training and a $49 program she is drawn to are not counted');
  assert.deepEqual([p.buy.skincare, p.buy.hydro, p.decisions['dec:skincare']], [undefined, undefined, undefined], 'nothing is bought, and the supplier decision is still hers to make');
  assert.deepEqual(after.vision.implications.exploring, ['Face Reality', 'Circadia', 'My school line', 'Zemits DermeLuxx Pro', 'Hydrafacial Syndeo / Elite']);
});

test('a group covers the treatments it answers, and is shown when one of them is not for later', () => {
  let p = intent(intent(intent(intent(start(), 'trt:signature', 'open'), 'trt:hydro', 'considering'), 'trt:led', 'later'), 'trt:dermaplaning', 'open');
  p = G.setIntent(p, K, 'micro', 'considering', TODAY);
  const g = build(p, answers([]));
  assert.deepEqual(g.vision.preferences.map(x => [x.key, x.kind, x.relevant, x.appliesTo.map(a => a.name).join()]), [
    ['skincare', 'skincare', true, 'Signature facial'], ['trt:dermaplaning', 'supplies', true, 'Dermaplane facial'], ['hydro', 'device', true, 'Hydro facial'],
    ['led', 'device', false, 'LED-enhanced facial'], ['micro-device', 'device', true, 'Microneedling'],
    // Library 10: a group for each treatment that now has purchasing research. Not relevant until she picks one.
    ['microderm-device', 'device', false, ''], ['laser-hair', 'device', false, ''], ['ipl-device', 'device', false, ''], ['resurfacing-laser', 'device', false, ''],
    ['muscle-device', 'device', false, ''], ['neurotoxin-stock', 'supplies', false, ''], ['peel-stock', 'skincare', false, '']]);
  assert.deepEqual(group(g, 'skincare').brands.map(b => b.name), ['Circadia', 'Face Reality', 'Skin Script', 'GlyMed Plus', 'IMAGE Skincare', 'ID Skin', 'Christina', 'Simple Body', /* library 16: brands whose own site lists a retail price */ 'Dermalogica', 'PCA Skin', 'Cosmedix', 'iS Clinical', 'Jan Marini', 'Lira Clinical']);
  assert.deepEqual(group(g, 'skincare').brands.slice(5, 8).map(b => [b.offers.length, b.systems.length, /minimum/.test(b.account), b.source.startsWith('https://'), b.checkedOn]), /* ID Skin: a line to explore. Christina: twenty-five individual products since library 14. Simple Body: eighteen since library 16. */ [0, 25, 18].map(n => [n, 0, true, true, '2026-11-30']), 'a line to explore: how ordering works and its page, no price and nothing to buy');
  assert.deepEqual(group(g, 'skincare').brands.map(b => b.systems.length), new Array(14).fill(0), 'a skincare line is not a system');
  assert.deepEqual(group(g, 'hydro').brands.map(b => [b.name, b.systems.length]), [['Glownar', 7], ['Zemits', 4], ['Hydrafacial', 1], ['Glo2Facial', 2], ['SkinAct', 1]]);
  assert.deepEqual(group(g, 'led').brands.map(b => [b.name, b.systems.map(s => s.priceSeen)]), [['Celluma', [true, true, true, true]], ['LightStim', [false, false]]], 'a price we could not see on the page says so (library 15: PRO PLUS, NOVA and MYSTIQUE beside the PRO)');
  assert.deepEqual(group(g, 'hydro').brands[3].systems.map(s => s.price.kind), ['lease', 'lease'], 'a lease is shown as a lease, never as the price');
  const celluma = group(g, 'led').brands[0].systems[0];
  assert.deepEqual([celluma.name, celluma.supplies.map(x => [x.name, x.perVisit, x.priceKind, x.amount])], ['Celluma PRO Series 2', [['Replacement power supply, Series 2', false, 'regular', 49.95], ['Celluma Flex Goggles, 20 pack', false, 'regular', 49.95]]], 'the model the maker sells today, with a spare part that fits it and no other series, and the goggles the maker says fit any Celluma (library 15)');
  assert.match(celluma.verifyFirst, /older Celluma PRO is a Series 1/);
  assert.deepEqual(group(g, 'micro-device').brands.map(b => b.systems.map(s => s.name)), [['SkinPen Precision', 'SkinPen Precision Elite'], ['Candela Exceed'], ['Refine USA Rejuvapen NXT'], ['Dermalogica PRO Pen']]);
  // A facial studio that ticked no facial is covered as a whole.
  assert.deepEqual(group(build(G.setIntent(start(), K, 'skin', 'open', TODAY), answers([])), 'skincare').appliesTo.map(a => [a.name, a.treatment]), [['Facials', false]]);
});

test('one treatment can have a choice of its own, and until it does it follows the group', () => {
  let p = intent(intent(intent(start(), 'trt:signature', 'open'), 'trt:acne', 'open'), 'trt:hydrating', 'open');
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:circadia', 'brand:face-reality'] }, TODAY);
  let g = build(p, answers([]));
  assert.deepEqual([trt(g, 'trt:signature').prefers, trt(g, 'trt:acne').prefers, trt(g, 'trt:hydrating').prefers], [['Circadia'], ['Circadia', 'Face Reality'], ['Circadia']], 'a brand tied to particular facials is shown beside those');
  p = G.setPreference(p, K, 'trt:acne', { brands: ['brand:face-reality'], other: 'A spot serum I love' }, TODAY);
  g = build(p, answers([]));
  assert.deepEqual(trt(g, 'trt:acne').prefers, ['Face Reality', 'A spot serum I love']);
  assert.deepEqual(group(g, 'skincare').overrides.map(o => [o.name, o.chosen]), [['Acne facial', ['Face Reality', 'A spot serum I love']]]);
  assert.deepEqual(group(g, 'skincare').appliesTo.map(a => [a.name, a.hasOwn]), [['Signature facial', false], ['Acne facial', true], ['Hydrating facial', false]]);
  assert.equal(p.prefer['trt:acne'].own, true);
  assert.deepEqual(trt(g, 'trt:signature').prefers, ['Circadia'], 'the others still follow the group');
  // Reusing brands from another facial copies the brands and nothing else.
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:circadia', 'brand:face-reality'], offers: ['prod:circadia-dream', 'prod:fr-training'] }, TODAY);
  p = G.setPreference(p, K, 'trt:hydrating', { brands: p.prefer.skincare.brands }, TODAY);
  g = build(p, answers([]));
  assert.deepEqual([trt(g, 'trt:hydrating').picks.own, trt(g, 'trt:hydrating').picks.brands.map(b => b.name), trt(g, 'trt:hydrating').picks.offers], [true, ['Circadia', 'Face Reality'], []], 'her packages do not come along');
  assert.deepEqual(trt(g, 'trt:signature').picks.offers.map(o => o.name), ['Dream Signature Facial bundle'], 'under the shared choice a package is shown beside the facial it is for');
  assert.deepEqual(trt(g, 'trt:signature').picks.brands, [{ id: 'brand:circadia', name: 'Circadia', art: 'skincare', image: null }]);
  // An emptied choice is "nothing for this one". Only clearing it returns the treatment to the shared choice.
  p = G.setPreference(p, K, 'trt:acne', { brands: [], other: '' }, TODAY);
  assert.deepEqual([p.prefer['trt:acne'], trt(build(p, answers([])), 'trt:acne').prefers], [{ own: true }, []]);
  p = G.setPreference(p, K, 'trt:acne', null, TODAY);
  assert.deepEqual([p.prefer['trt:acne'], trt(build(p, answers([])), 'trt:acne').prefers], [undefined, ['Circadia', 'Face Reality']]);
  // If none of her brands is tied to a facial, she chose them for all her facials.
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:face-reality'] }, TODAY);
  assert.deepEqual(trt(build(p, answers([])), 'trt:signature').prefers, ['Face Reality']);
});

test('only what belongs to a group can be chosen in it', () => {
  const p = intent(start(), 'trt:signature', 'open'), same = x => assert.deepEqual(x, G.normalize(p));
  same(G.setPreference(p, K, 'skincare', { brands: ['brand:zemits', 'brand:nope'], offers: ['prod:nope'], systems: ['MMV-008', 'MMV-036'] }, TODAY));
  same(G.setPreference(p, K, 'hydro', { brands: ['brand:circadia'], systems: ['MMV-027'] }, TODAY));
  same(G.setPreference(p, K, 'nope', { other: 'x' }, TODAY));
  same(G.setPreference(p, K, 'trt:signature', { owned: true }, TODAY), 'owning is said of the group, not of one facial');
  let kept = G.setPreference(p, K, 'skincare', { brands: ['brand:circadia', 'brand:image'], offers: ['prod:circadia-dream', 'prod:fr-training'], other: 'Mine' }, TODAY);
  assert.deepEqual(kept.prefer.skincare.offers, ['prod:circadia-dream'], 'a package is only kept for a brand she picked');
  kept = G.setPreference(kept, K, 'skincare', { brands: ['brand:image'] }, TODAY);
  assert.deepEqual(kept.prefer.skincare, { brands: ['brand:image'], other: 'Mine' }, 'removing a brand drops its packages, and a field left out of the patch is kept');
  // A key is filed where it belongs, whichever way the screen names it.
  assert.deepEqual(G.setPreference(p, K, 'skin', { brands: ['brand:circadia'] }, TODAY).prefer, { skincare: { brands: ['brand:circadia'] } }, 'the service is the shared choice for its facials');
  assert.deepEqual(G.setPreference(p, K, 'trt:hydro', { systems: ['MMV-008'] }, TODAY).prefer, { hydro: { systems: ['MMV-008'] } }, 'a treatment about one machine is that machine\'s group');
  assert.deepEqual(G.setPreference(p, K, 'micro', { systems: ['MMV-078'] }, TODAY).prefer, { 'micro-device': { systems: ['MMV-078'] } });
  assert.deepEqual(G.setPreference(p, K, 'trt:signature', { brands: ['brand:circadia'] }, TODAY).prefer, { 'trt:signature': { brands: ['brand:circadia'], own: true } }, 'any other treatment gets a choice of its own');
  // A service we have not researched takes an idea in her own words and nothing else.
  const idea = G.setPreference(G.setIntent(p, K, 'inject', 'later', TODAY), K, 'inject', { brands: ['brand:circadia'], other: 'A line my mentor uses', later: true }, TODAY);
  assert.deepEqual(idea.prefer.inject, { other: 'A line my mentor uses', later: true });
  assert.deepEqual([svc(build(idea), 'inject').idea, svc(build(idea), 'inject').prefers], [{ other: 'A line my mentor uses', later: true }, ['A line my mentor uses']]);
});

test('a device she already owns is recognised, and money already committed is left alone', () => {
  let p = intent(start(), 'trt:hydro', 'open');
  p = G.setPreference(p, K, 'hydro', { owned: true, other: 'My Aquasure' }, TODAY);
  let g = build(p);
  assert.deepEqual([need(g, 'hydro').state, group(g, 'hydro').owned, g.vision.implications.alreadyHave.includes('Hydro facial system')], ['owned', true, true]);
  p = G.setPreference(p, K, 'hydro', { owned: false }, TODAY);
  assert.equal(need(build(p), 'hydro').state, 'open', 'changing her mind undoes it');
  p = G.setBuy(p, K, 'hydro', { status: 'ordered', product: 'MMV-008', paid: 3950 }, TODAY);
  p = G.setPreference(p, K, 'hydro', { owned: true }, TODAY);
  assert.deepEqual([p.buy.hydro.status, build(p).money.spent], ['ordered', 3950], 'an order she placed is never rewritten by a preference');
  // Owning is said of a model she named or described, never of an empty choice or a model she is only exploring.
  assert.equal(G.setPreference(intent(start(), 'trt:led', 'open'), K, 'led', { owned: true }, TODAY).prefer.led, undefined);
  const exploring = G.setPreference(intent(start(), 'trt:led', 'open'), K, 'led', { systems: ['MMV-020'] }, TODAY);
  assert.deepEqual([exploring.prefer.led, exploring.buy.led], [{ systems: ['MMV-020'] }, undefined], 'exploring a model is not owning it');
  assert.equal(G.setPreference(exploring, K, 'led', { owned: true }, TODAY).buy.led.status, 'owned');
  assert.equal(G.setPreference(G.setPreference(exploring, K, 'led', { owned: true }, TODAY), K, 'led', { systems: [] }, TODAY).buy.led, undefined, 'with no model left, it is no longer hers on the list');
  // Saying she has a skincare line is kept as her word. It does not make the supplier decision for her.
  p = G.setPreference(intent(start(), 'trt:signature', 'open'), K, 'skincare', { owned: true }, TODAY);
  assert.deepEqual([p.prefer.skincare, p.buy.skincare], [{ owned: true }, undefined]);
});

test('offers carry what the vendor says, and nothing is worked out from it', () => {
  const g = build(intent(start(), 'trt:signature', 'open')), by = name => group(g, 'skincare').brands.find(b => b.name === name);
  assert.deepEqual(by('Circadia').offers.slice(0, 6).map(o => [o.name, o.priceKind, o.amount, o.forTreatments.join()]), [
    ['Retail and Pro Treatment Sample Kit', 'account', null, ''], ['Dream Signature Facial bundle', 'account', null, 'Signature facial'], ['Luxe Lift Signature Facial bundle', 'account', null, 'Signature facial'],
    ['C2O2 Signature Facial bundle', 'account', null, 'Acne facial'], ['Glass Skin Professional Protocol', 'account', null, 'Hydrating facial'], ['Circadia Plus Business Accelerator', 'regular', 49, '']]);
  // Library 15: its individual masks, enzymes, activators and cleansers, every one behind the professional login, with no number.
  assert.deepEqual(by('Circadia').offers.slice(6).map(o => [o.kind, o.priceKind, o.amount]), Array(28).fill(['item', 'account', null]));
  const training = by('Face Reality').offers[0];
  assert.deepEqual([training.amount, training.per, training.basis, training.ledgerId], [800, 'once', 'Training fee, not products', 'MMV-040'], 'one price, kept once, in the ledger');
  assert.deepEqual(by('Skin Script').offers.slice(0, 5).map(o => [o.name, o.kind, o.vendorYield, o.pack && o.pack.count]), [['Discovery Kit', 'sample', null, 39], ['Pro Bundle: The Fundamentals', 'bundle', 64, null], ['Pro Bundle: The Power Pack', 'bundle', 96, null], ['Ageless Skin Hydrating Serum', 'line', null, null], ['Acai Berry Moisturizer', 'line', null, null]]);
  by('Skin Script').offers.forEach(o => assert.deepEqual([o.amount, o.priceKind], [null, 'account'], 'a yield with no price gives no cost per facial'));
  const kit = group(build(intent(start(), 'trt:dermaplaning', 'open')), 'trt:dermaplaning').brands[0].offers[0];
  assert.deepEqual([kit.name, kit.soldOut, kit.includes], ['Deluxe ProStart Kit', true, ['Classic #10R Butter Blade']], 'what a kit already holds is named, so it is not bought twice');
});

test('each microneedling system keeps its own supplies, and a case is not something extra', () => {
  const options = svc(build(G.setIntent(start(), K, 'micro', 'open', TODAY)), 'micro').system.options;
  assert.deepEqual(options.map(o => [o.name, o.price.kind, o.supplies.map(s => s.name)]), [
    ['SkinPen Precision', 'quote', ['SkinPen Precision treatment kit']], ['SkinPen Precision Elite', 'quote', ['Precision Elite single-use treatment kit']],
    ['Candela Exceed', 'quote', ['Exceed single-use cartridge']], ['Refine USA Rejuvapen NXT', 'quote', ['Rejuvapen ISO Tips']], ['Dermalogica PRO Pen', 'quote', ['PRO Pen 14-pin cartridge']]]);
  const kit = options[0].supplies[0];
  assert.deepEqual([kit.perVisit, kit.priceKind, kit.amount, kit.packs], [true, 'quote', null, [{ name: 'SkinPen Precision treatment kits, case of 24', count: 24 }]], 'the case is a way to buy the kit: one supply, not two');
  assert.equal(options.flatMap(o => o.supplies).some(s => /case of 24/.test(s.name)), false);
});

/* ---- What she plans to charge, and what practices publish ---- */

test('her price is hers: nothing is filled in for her, and clearing it removes it', () => {
  let p = intent(intent(start(), 'trt:signature', 'open'), 'trt:hydrating', 'open');
  let g = build(p, answers([]));
  assert.deepEqual(g.vision.pricing.items.map(x => [x.key, x.amount, x.minutes]), [['trt:signature', null, null], ['trt:hydrating', null, null]]);
  assert.equal(trt(g, 'trt:signature').price, null, 'examples exist for this facial, and still no number is put in for her');
  p = G.setPrice(p, K, 'trt:signature', { amount: '120', minutes: 60 }, TODAY);
  p = G.setPrice(p, K, 'trt:signature', { minutes: 75 }, TODAY);
  g = build(p, answers([]));
  assert.deepEqual(trt(g, 'trt:signature').price, { amount: 120, minutes: 75, setOn: TODAY });
  assert.deepEqual([g.vision.pricing.set, g.vision.pricing.of], [1, 2]);
  assert.deepEqual(g.money, build(G.setPrice(p, K, 'trt:signature', null, TODAY), answers([])).money, 'what she plans to charge is not revenue and not part of what she spends');
  assert.equal(G.setPrice(p, K, 'trt:signature', { amount: '' }, TODAY).prices['trt:signature'].amount, undefined, 'a cleared amount is unknown, not zero');
  assert.equal(G.setPrice(p, K, 'trt:signature', null, TODAY).prices['trt:signature'], undefined);
  g = build(G.setPrice(G.setIntent(start(), K, 'micro', 'open', TODAY), K, 'micro', { amount: 350 }, TODAY), answers(['micro']));
  assert.deepEqual(g.vision.pricing.items.map(x => [x.key, x.name, x.amount]), [['micro', 'Microneedling', 350]], 'a service with no treatments is priced as a whole');
});

test('public menu prices are examples: a range needs three practices with the same kind of visit', () => {
  const g = build(start()), of = id => trt(g, id).examples.map(e => [e.basis, e.count, e.items.length, e.low, e.high, e.evidence]);
  assert.deepEqual(of('trt:signature'), [['A 60-minute visit', 9, 9, 65, 150, 'enough'], ['A 45-minute visit', 1, 1, null, null, 'thin'], ['Length not stated', 1, 1, null, null, 'thin']]);
  assert.deepEqual(of('trt:acne'), [['A 60-minute visit', 4, 4, 100, 165, 'few'], ['A 50-minute visit', 1, 1, null, null, 'thin'], ['A 100-minute visit', 1, 1, null, null, 'thin']], 'a 50-minute visit is never compared with a 60-minute one');
  assert.deepEqual(of('trt:hydrating')[0], ['A 60-minute visit', 2, 2, null, null, 'thin'], 'two practices are not a range');
  assert.deepEqual(of('trt:hydro')[0], ['A 60-minute visit', 1, 2, null, null, 'thin'], 'two lines from one practice count as one practice');
  assert.deepEqual(svc(g, 'micro').examples.map(e => [e.basis, e.count, e.states, e.low, e.high]), [['Face only, one visit', 5, 2, 200, 400], ['Face and neck, one visit', 3, 2, 250, 550], ['One visit, area not stated', 1, 1, null, null]], 'different body areas are never mixed');
  assert.deepEqual([svc(g, 'peels').research.plan, svc(g, 'peels').examples.length, svc(g, 'peels').examples.some(e => e.low !== null || e.suggested !== null)], [true, 9, false], 'peels show what practices publish, one practice at a time, never as a range');
  g.vision.services.flatMap(sv => sv.examples.concat(...sv.treatments.map(t => t.examples))).forEach(e => {
    e.items.forEach(item => { assert.match(item.source, /^https:\/\//); assert.ok(['2026-11-30', '2026-12-01'].includes(item.checkedOn), 'read on November 30, or again on December 1'); assert.match(item.where, /^[A-Za-z .]+, [A-Z]{2}$/); assert.equal(item.practice, undefined); assert.equal(item.p, undefined); });
  });
});

test('a starting price is suggested only from eight practices in three states', () => {
  // Today one group reaches the bar: a 60-minute signature facial, nine practices in five states.
  const today = build(intent(start(), 'trt:signature', 'open')), all = today.vision.services.flatMap(sv => sv.examples.concat(...sv.treatments.map(t => t.examples)));
  assert.deepEqual(all.filter(e => e.suggested !== null).map(e => [e.basis, e.count, e.states, e.suggested]), [['A 60-minute visit', 9, 5, 120]], 'the middle practice of nine, and nothing else is suggested anywhere');
  assert.equal(trt(today, 'trt:signature').price, null, 'a suggestion is offered, never applied: her price is still empty');
  assert.deepEqual(today.vision.pricing.items[0].amount, null);
  // The rule itself, on the first five practices we read.
  const more = clone(K), make = (i, state, amount, p) => ({ id: 'price:test-' + i, service: 'skin', treatment: 'trt:signature', label: 'Signature Facial', basis: 'A 60-minute visit', city: 'Town', state, amount, minutes: 60, source: 'https://example.com/' + i, checkedOn: '2026-11-30', p: p });
  const first = () => build(start(), null, more).vision.services[0].treatments[0].examples[0];
  more.menuPrices = K.menuPrices.filter(e => ['price:seven-layer', 'price:revival', 'price:thalia', 'price:elite', 'price:emerald'].includes(e.id));
  assert.deepEqual([first().count, first().states, first().low, first().high, first().suggested, first().evidence], [5, 3, 65, 135, null, 'few'], 'five practices give a range and no suggestion');
  more.menuPrices = more.menuPrices.concat([make(1, 'RI', 100, 901), make(2, 'IL', 140, 902), make(3, 'AZ', 300, 902)]);
  assert.deepEqual([first().count, first().items.length, first().suggested, first().evidence], [7, 8, null, 'few'], 'eight lines from seven practices are not enough');
  more.menuPrices.push(make(4, 'AZ', 118, 903));
  assert.deepEqual([first().count, first().states, first().suggested, first().evidence], [8, 3, 115, 'enough'], 'the middle of eight practices (111 and 118), to the nearest $5, taking the lowest line from each');
  const oneState = clone(more); oneState.menuPrices.forEach(x => { x.state = 'TX'; });
  assert.equal(build(start(), null, oneState).vision.services[0].treatments[0].examples[0].suggested, null, 'eight practices in one state are not enough either');
});

test('what she uses up at every visit follows what she opens with, and never carries a cost', () => {
  const names = g => g.vision.implications.consumables.map(c => c.name);
  let p = G.setIntent(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'micro', 'later', TODAY);
  assert.deepEqual(names(build(p)), ['The professional products each facial uses'], 'a service kept for later brings nothing yet');
  p = G.setIntent(p, K, 'micro', 'open', TODAY);
  assert.deepEqual(names(build(p)), ['The professional products each facial uses', 'A new single-use cartridge for every treatment']);
  p = G.setPreference(p, K, 'micro-device', { owned: true, systems: ['MMV-026'] }, TODAY);
  assert.equal(names(build(p)).includes('A new single-use cartridge for every treatment'), true, 'a device she owns still needs a cartridge per visit');
  p = intent(p, 'trt:hydro', 'open');
  assert.equal(names(build(p)).includes('Tips and solutions for the hydro system'), true, 'a machine brought forward brings its supplies');
  rejects(lib => { lib.uses[0].note = 'About $12 per treatment.'; }, /no cost per treatment/);
});

test('every card has a drawing to fall back on, and a picture is only ever our own reviewed file', () => {
  const g = build(intent(start(), 'trt:hydro', 'open')), ART = ['skincare', 'kit', 'micro', 'hydro', 'led', 'supply', 'education', 'facial', 'device', 'consultation', 'body'];
  g.vision.services.forEach(sv => { assert.ok(ART.includes(sv.art), sv.id); assert.equal(sv.image.kind,'representative_service'); assert.equal(sv.image.rights,'own'); sv.treatments.forEach(t => { assert.ok(ART.includes(t.art), t.id); assert.equal(t.image?.rights, 'own', t.id); assert.equal(t.image?.kind, 'representative_service', t.id); }); });
  g.vision.preferences.forEach(x => x.brands.forEach(b => {
    assert.ok(ART.includes(b.art), b.id); assert.equal(b.image, null, 'no mark has been reviewed yet, so none is shown');
    assert.equal(b.mark, undefined, 'and no address on another site is handed to a screen');
    b.offers.forEach(o => assert.ok(ART.includes(o.art), o.id)); b.systems.forEach(sy => assert.equal(sy.art, 'device'));
  }));
  assert.deepEqual([trt(g, 'trt:hydro').art, trt(g, 'trt:led').art, svc(g, 'inject').art, group(g, 'skincare').brands[1].offers[0].art], ['hydro', 'led', 'consultation', 'education']);
  assert.equal(JSON.stringify(K.brands).includes('cdn'), false);
  // When a picture is approved and saved in the repository, it arrives beside the thing it shows.
  const lib = clone(LIBRARY);
  lib.assets = lib.assets.filter(a => a.subject !== 'trt:signature');
  lib.assets.push({ id: 'asset:circadia-mark', subject: 'brand:circadia', type: 'brand_mark', path: 'public/images/marks/circadia.svg', rights: 'reviewed', alt: 'Circadia', status: 'published' },
    { id: 'asset:elite', subject: 'prod:skinpen-elite', type: 'exact_model_thumbnail', path: 'public/images/products/skinpen-elite.webp', rights: 'reviewed', alt: 'SkinPen Precision Elite handpiece', status: 'published' },
    { id: 'asset:signature', subject: 'trt:signature', type: 'representative_service', path: 'public/images/treatments/signature.webp', rights: 'own', alt: 'A practitioner giving a facial', status: 'published' });
  assert.deepEqual(validateLibrary(lib, CONTEXT), { valid: true, errors: [] });
  const k2 = Object.assign(clone(K), joinLibrary(lib)), g2 = build(intent(G.setIntent(start(), K, 'micro', 'open', TODAY), 'trt:signature', 'open'), null, k2);
  assert.equal(G.validateKnowledge(k2).valid, true);
  assert.deepEqual(group(g2, 'skincare').brands[0].image, { src: '/images/marks/circadia.svg', alt: 'Circadia', kind: 'brand_mark', label: '', rights: 'reviewed' });
  assert.deepEqual(trt(g2, 'trt:signature').image, { src: '/images/treatments/signature.webp', alt: 'A practitioner giving a facial', kind: 'representative_service', label: 'Representative illustration', rights: 'own' });
  assert.equal(svc(g2, 'micro').system.options[1].image.kind, 'exact_model_thumbnail', 'a picture of a product is found by its ledger record too');
  assert.equal(svc(g2, 'micro').system.options[0].image, null, 'and never lent to the other model');
});

test('every service says outright what we have and have not researched', () => {
  const g = build(start());
  assert.deepEqual(svc(g, 'skin').research, { plan: true, brands: true, system: false, prices: true, treatments: true });
  assert.deepEqual(svc(g, 'micro').research, { plan: true, brands: true, system: true, prices: true, treatments: false });
  // Library 10 (December 1, 2026): purchasing research and brands for the other four. Injectables still have no menu prices.
  assert.deepEqual(svc(g, 'peels').research, { plan: true, brands: true, system: false, prices: true, treatments: false });
  assert.deepEqual(svc(g, 'inject').research, { plan: true, brands: true, system: false, prices: false, treatments: true });
  assert.deepEqual(svc(g, 'devices').research, { plan: true, brands: true, system: false, prices: true, treatments: true });
  assert.deepEqual(svc(g, 'body').research, { plan: true, brands: true, system: false, prices: true, treatments: true });
});

test('her choices and prices survive the server; her own words do not leave her device', () => {
  let p = intent(intent(start(), 'trt:signature', 'open'), 'trt:acne', 'considering');
  p = G.setPreference(p, K, 'skincare', { brands: ['brand:circadia'], offers: ['prod:circadia-glass'], other: 'The line Dr Okafor uses' }, TODAY);
  p = G.setPreference(p, K, 'trt:acne', { other: 'Okafor acne serum' }, TODAY);
  p = G.setPrice(p, K, 'trt:signature', { amount: 120, minutes: 60 }, TODAY);
  const kept = cleanSnapshot({ answers: { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: G.shareable(p) } }).work.guide;
  assert.deepEqual(kept.prefer, { skincare: { brands: ['brand:circadia'], offers: ['prod:circadia-glass'] }, 'trt:acne': { own: true } }, 'her acne facial keeps a choice of its own, without her words');
  assert.deepEqual([kept.menu.skin.treatments, kept.menu.skin.tIntent], [['trt:signature', 'trt:acne'], { 'trt:signature': 'open', 'trt:acne': 'considering' }]);
  assert.deepEqual(kept.prices, { 'trt:signature': { amount: 120, minutes: 60, setOn: TODAY } });
  assert.equal(JSON.stringify(kept).includes('Okafor'), false);
});

test('malformed saved data is dropped, and a plan saved before this change still reads', () => {
  const dirty = G.normalize({ menu: { skin: { intent: 'open', treatments: ['trt:signature'], tIntent: { 'trt:signature': 'considering', 'trt:acne': 'open', 'trt:led': 'soon' }, system: 'MMV-026', brands: ['brand:circadia'] } },
    prefer: { skincare: { brands: ['brand:circadia', 'BAD', 7], offers: ['prod:circadia-dream', {}], systems: ['MMV-008', 'bed'], other: '<b>x</b>', later: 'yes', owned: true, own: 1 }, 'trt:acne': { own: true }, 'BAD KEY': { other: 'x' } },
    prices: { 'trt:signature': { amount: 'abc' }, 'BAD': { amount: 5 }, micro: { amount: 300, minutes: 9999, setOn: 'soon' } } });
  assert.deepEqual(dirty.menu.skin, { intent: 'open', treatments: ['trt:signature'], tIntent: { 'trt:signature': 'considering' } });
  assert.deepEqual(dirty.prefer, { skincare: { brands: ['brand:circadia'], offers: ['prod:circadia-dream'], systems: ['MMV-008'], other: 'b x /b', owned: true }, 'trt:acne': { own: true } });
  assert.deepEqual(dirty.prices, { micro: { amount: 300 } });
  const old = build({ menu: { skin: { place: 'now', treatments: ['trt:signature'] } } });
  assert.deepEqual([trt(old, 'trt:signature').intent, old.vision.pricing.set, old.vision.implications.exploring], ['open', 0, []]);
});

/* ---- The library: one place, linked by id, published only when read ---- */

test('the library on disk is valid, and only published records reach the engine', () => {
  assert.deepEqual(validateLibrary(LIBRARY, CONTEXT), { valid: true, errors: [] });
  const joined = joinLibrary(LIBRARY);
  assert.deepEqual([joined.brands.length, joined.menuPrices.length, joined.consumables.length, Object.keys(joined.systemSupplies)], [40, 66, 3, ['MMV-026', 'MMV-078', 'MMV-079', 'MMV-080', 'MMV-081', 'MMV-020', 'MMV-102', 'MMV-103']]);
  assert.equal(joined.brands.some(b => /Mixi|Skinbetter/.test(b.name)), false, 'a draft brand is not shown');
  assert.equal(joined.brands.flatMap(b => b.offers).some(o => /Sponges|Gauzes|Post-Treatment|Souffle|Student|Madeleine|Mousse/.test(o.name)), false, 'a product whose page we could not read is held back');
  assert.equal(joined.brands.flatMap(b => b.offers).some(o => /^prod:image-(max|ormedic|vitalc|clearcell|spf30|mask|post)/.test(o.id)), false, 'the held IMAGE records stay held; library 16 reads the same products on their public pages under their own ids');
  ['price:castle', 'price:medbeauty-acne', 'price:allura-hydro', 'price:sway-winter-hydrating', 'price:lets-face-it-neck'].forEach(id => assert.equal(joined.menuPrices.some(e => e.id === id), false, id + ' is held back'));
  assert.equal(JSON.stringify(joined).includes('538'), false, 'a figure that was not on the page is nowhere in what customers get');
  ['brands', 'menuPrices', 'consumables', 'systemSupplies', 'art', 'images'].forEach(part => assert.deepEqual(K[part], joined[part], part + ' in the compiled knowledge is exactly the join'));
  assert.equal(K.libraryId, LIBRARY.id);
  assert.deepEqual(Object.keys(K.images).sort(), [...K.services, ...K.treatments].map(s=>s.id).sort(), 'each service and treatment has a reviewed scene');
  assert.equal(G.validateKnowledge(K).valid, true);
});

test('records are linked, not copied', () => {
  const lib = clone(LIBRARY);
  lib.links.push({ subject: 'brand:circadia', service: 'peels', need: 'skincare', treatments: [], relation: 'explore' });
  assert.equal(validateLibrary(lib, CONTEXT).valid, true);
  const circadia = joinLibrary(lib).brands.filter(b => b.id === 'brand:circadia');
  assert.deepEqual(circadia.map(b => [b.key, b.services]), [['skincare', ['skin', 'peels']]], 'one brand record answers the same need for two services');
  assert.equal(G.validateKnowledge(Object.assign(clone(K), joinLibrary(lib))).valid, true);
  assert.equal(LIBRARY.products.filter(p => p.brand === 'brand:crown' && p.kind === 'device').length, 2, 'SkinPen Precision and Precision Elite stay two records');
  rejects(l => { l.products.push({ id: 'prod:skinpen-again', brand: 'brand:crown', name: 'SkinPen Precision', kind: 'device', ledger: 'MMV-026', sources: ['src:skinpen-us'], status: 'published' }); }, /ledger record MMV-026 already belongs to prod:skinpen-precision/);
  rejects(l => { l.products[0].prices = [{ kind: 'account' }]; }, /A price belongs to an offer/);
  rejects(l => { l.offers.push({ id: 'offer:fr-training', product: 'prod:fr-training', seller: 'brand:face-reality', market: 'US', source: 'src:fr-training', prices: [{ kind: 'regular', amount: 800, per: 'once', basis: 'Training fee', readOn: '2026-11-30' }], status: 'published' }); }, /its price lives in the ledger record/);
  rejects(l => { l.brands[0].ledger = ['MMV-999']; }, /unknown ledger record MMV-999/);
  rejects(l => { l.links[0].treatments = ['trt:nope']; }, /is not in service skin/);
  rejects(l => { l.links.find(x => x.subject === 'brand:dermaplanepro').treatments = []; }, /names a need, or the treatments it is for/);
  rejects(l => { l.relations[0].to = 'prod:skinpen-elite'; }, /fits runs from a device to a consumable/);
  rejects(l => { delete l.relations[1].count; }, /pack-of needs how many units/);
  rejects(l => { l.relations[0].source = 'src:image-backbar'; }, /only recorded from a page that was read/);
});

test('what a number is can never be blurred', () => {
  const price = (lib, patch, more) => { Object.assign(lib.offers.find(o => o.id === 'offer:circadia-dream'), more || {}).prices = [Object.assign({ readOn: '2026-11-30' }, patch)]; };
  rejects(l => price(l, { kind: 'wholesale', amount: 0, per: 'once', basis: 'Bundle' }), /Unknown is left out, never written as zero/);
  rejects(l => price(l, { kind: 'account', amount: 538 }), /an account price has no number/);
  rejects(l => price(l, { kind: 'quote', amount: 4000 }), /an quote price has no number/);
  rejects(l => price(l, { kind: 'retail', amount: 43 }), /a number needs the words that say what it is/);
  rejects(l => price(l, { kind: 'promo', amount: 299, per: 'once', basis: 'Sale price' }), /a promotion needs an end date or its terms/);
  rejects(l => price(l, { kind: 'financing', amount: 99, per: 'month', basis: 'Monthly payment' }), /A deposit or a monthly payment is never the price/);
  rejects(l => price(l, { kind: 'estimate', amount: 300, per: 'once', basis: 'Our guess' }), /unknown price kind/);
  rejects(l => price(l, { kind: 'account' }, { market: 'usa' }), /market must be a two-letter country/);
  rejects(l => { delete l.offers[0].prices[0].readOn; }, /the day it was read is required/);
  rejects(l => { l.products.find(p => p.yield).yield.basis = 'our estimate'; }, /whether the vendor stated it or a founder observed it/);
  rejects(l => { l.products.find(p => p.pack).pack = { count: 0, unit: 'kits' }; }, /pack needs a count/);
  // A retail price, a sale and a regular price can sit side by side. A retail number is passed on as a reference
  // price (V3 contract, December 1, 2026: shown as retail, never counted in her money); a professional reading replaces it.
  const lib = clone(LIBRARY);
  lib.offers.find(o => o.id === 'offer:circadia-dream').prices = [{ kind: 'retail', amount: 43, per: 'once', basis: 'Public retail price', readOn: '2026-11-30' }, { kind: 'promo', amount: 30, per: 'once', basis: 'Sale price', endsOn: '2026-12-02', readOn: '2026-11-30' }];
  assert.equal(validateLibrary(lib, CONTEXT).valid, true);
  let offer = joinLibrary(lib).brands[0].offers.find(o => o.id === 'prod:circadia-dream');
  assert.deepEqual([offer.priceKind, offer.amount], ['retail', 43], 'the retail number is passed on as a reference, with its kind');
  lib.offers.find(o => o.id === 'offer:circadia-dream').prices.push({ kind: 'wholesale', amount: 28, per: 'once', basis: 'Professional price', readOn: '2026-12-15' });
  offer = joinLibrary(lib).brands[0].offers.find(o => o.id === 'prod:circadia-dream');
  assert.deepEqual([offer.priceKind, offer.amount, offer.priceReadOn, lib.offers.find(o => o.id === 'offer:circadia-dream').prices.length], ['wholesale', 28, '2026-12-15', 3], 'a newer reading is added, and the older ones stay as history');
});

test('nothing is published that was not read on its own page', () => {
  const circadia = l => l.sources.filter(x => l.brands.find(b => b.id === 'brand:circadia').sources.includes(x.id));
  rejects(l => { circadia(l).forEach(x => { delete x.readOn; }); }, /brand:circadia: published without a source that was read and quoted/);
  rejects(l => { circadia(l).forEach(x => { x.shows = []; }); }, /brand:circadia: published without a source that was read and quoted/);
  rejects(l => { l.brands.find(b => b.id === 'brand:mixi').status = 'published'; }, /brand:mixi: (a published brand says how ordering works|published without a source)/);
  rejects(l => { l.products.find(p => p.id === 'prod:image-mask').status = 'published'; }, /prod:image-mask: published without a source that was read and quoted/);
  rejects(l => { l.products[0].brand = 'brand:mixi'; }, /published under a brand that is not/);
  rejects(l => { delete l.menuPrices[0].readOn; }, /published without the day it was read/);
  rejects(l => { l.menuPrices[0].membership = true; }, /member, promotional, deposit or "from" price is not published/);
  rejects(l => { l.menuPrices.find(e => e.id === 'price:medbeauty-acne').status = 'published'; }, /"from" price is not published/);
  rejects(l => { l.menuPrices[0].amount = 0; }, /above zero/);
  rejects(l => { l.brands[0].account = 'The best certified line for approved studios.'; }, /makes a claim we do not make/);
  rejects(l => { l.products[0].note = 'Try it — it is great.'; }, /uses an em dash/);
  rejects(l => { l.sources.push(clone(l.sources[0])); }, /duplicate id/);
  rejects(l => { l.assets.find(a=>a.id==='asset:mark-circadia').status = 'published'; }, /a picture nobody has reviewed is not published/);
  rejects(l => { Object.assign(l.assets.find(a=>a.id==='asset:mark-circadia'), { status: 'published', rights: 'reviewed', alt: 'Circadia' }); }, /a published picture is a file in the repository, never an address on another site/);
  rejects(l => { Object.assign(l.assets.find(a=>a.id==='asset:mark-circadia'), { subject: 'prod:circadia-dream' }); }, /a mark belongs to a brand/);
  rejects(l => { l.assets.find(a=>a.id==='asset:mark-circadia').type = 'stock_photo'; }, /unknown type/);
  rejects(l => { l.assets.find(a=>a.id==='asset:mark-circadia').subject = 'brand:nope'; }, /its subject is not a brand, product, ledger record, service or treatment/);
  rejects(l => { l.art.treatments['trt:signature'] = 'sparkles'; }, /unknown treatment or drawing/);
  assert.equal(LIBRARY.products.filter(p => p.status === 'held').every(p => typeof p.withheld === 'string'), true, 'a held record says why it was held');
});

test('each inspiration kit names its own drawing, and one that names none still gets one', async () => {
  const { ART } = await import('../scripts/library.mjs');
  const kits = build(start()).vision.kits;
  assert.deepEqual(kits.map(k => [k.id, k.art]), [['kit:essential', 'facial'], ['kit:advanced', 'device'], ['kit:medical', 'consultation'], ['kit:boutique', 'body']]);
  kits.forEach(k => assert.ok(ART.includes(k.art), k.id + ' names a drawing we have'));
  const bare = JSON.parse(JSON.stringify(K)); bare.kits.forEach(k => { delete k.art; });
  assert.deepEqual(build(start(), null, bare).vision.kits.map(k => k.art), ['kit', 'kit', 'kit', 'kit']);
  const bad = JSON.parse(JSON.stringify(K)); bad.kits[0].art = 'Not A Drawing';
  assert.equal(G.validateKnowledge(bad).valid, false);
});

test('single observations are gathered by visit length for browsing, and never become a range', () => {
  let p = G.setIntent(intent(start(), 'trt:signature', 'open'), K, 'peels', 'open', TODAY);
  const g = build(p), peels = svc(g, 'peels'), sig = svc(g, 'skin').treatments.find(t => t.id === 'trt:signature');
  assert.deepEqual(peels.browse.buckets.map(b => [b.title, b.minutes, b.items.map(i => i.amount)]),
    [['30-minute visits', 30, [125, 130]], ['40-minute visits', 40, [95]], ['60-minute visits', 60, [160, 165, 250, 300, 350]], ['Visit length not listed', null, [300]]]);
  assert.equal(peels.browse.count, 9);
  const all = peels.browse.buckets.flatMap(b => b.items);
  all.forEach(i => { assert.ok(i.basis && i.label && i.where && i.checkedOn, 'each keeps its own kind of visit, label, place and date'); assert.ok(i.source.startsWith('https://')); });
  assert.deepEqual(Object.keys(peels.browse.buckets[0]).sort(), ['items', 'minutes', 'title'], 'a heading carries no range and no suggestion');
  assert.equal(new Set(peels.browse.buckets[2].items.map(i => i.basis)).size, 5, 'five different kinds of 60-minute visit stay five');
  assert.equal(all.find(i => i.amount === 250).note, '$50 booking deposit required.');
  assert.equal(all.some(i => /observation|suitability/i.test(i.note || '')), false, 'no research notes on a customer row');
  // A kind of visit with enough practices for a range stays a comparison and is not repeated in the list.
  assert.deepEqual([sig.examples[0].evidence, sig.browse.count, sig.browse.buckets.map(b => b.title)], ['enough', 2, ['45-minute visits', 'Visit length not listed']]);
  assert.deepEqual(peels.examples.map(e => [e.low, e.high, e.suggested]), peels.examples.map(() => [null, null, null]), 'the comparison groups themselves are unchanged');
});

/* ---- Quick add on her menu (Build 227, the founder's picture of the Edit service sheet) ---- */

test('Quick add offers six facials; LED and microdermabrasion stay in the library and leave the row', () => {
  const skin = svc(build(start()), 'skin');
  assert.deepEqual(skin.treatments.filter(t => t.quick).map(t => t.name), ['Signature facial', 'Hydrating facial', 'Acne facial', 'Hydro facial', 'Dermaplane facial', 'Anti-aging facial']);
  assert.deepEqual(skin.treatments.filter(t => !t.quick).map(t => t.id), ['trt:led', 'trt:microdermabrasion'], 'an add-on and an exploration: still treatments, no longer offered as a name');
  assert.equal(trt(build(start()), 'trt:anti-aging').image.rights, 'own', 'the new one shows a picture of ours');
  const bad = clone(K); bad.treatments.find(t => t.id === 'trt:led').quick = 'no';
  assert.match(G.validateKnowledge(bad).errors.join(' | '), /quick must be true or false/);
});
