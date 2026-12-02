// Library 15 and engine 1.7.23 (founder, December 2, 2026): professional-only skincare a brand publicly identifies, with
// "Professional login for pricing" and no amount; tags so a mask can also be an enzyme; activators where the maker says so;
// Celluma's professional facial LED devices, with goggles kept under supplies. Ruby's acceptance path comes first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-02';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const g = p => G.build(input(p));
const reopen = p => G.normalize(JSON.parse(JSON.stringify(p)));
const COCOA = 'prod:circadia-cocoa-enzyme-mask', COCOA_ACT = 'prod:circadia-cocoa-enzyme-activator';
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask';
/* What her opening budget is made of. Every number that could move when something is bought or planned. */
const budget = p => { const m = g(p).money; return { planned: m.planned, verifiedListed: m.verifiedListed, ordersAtList: m.ordersAtList, committed: m.committed, spent: m.spent, quoted: m.quoted, estimated: m.estimated, known: m.known }; };
const browse = (p, q) => G.discover(input(p), Object.assign({ service: 'skin', approaches: ['hands-on'], shelf: 'skincare' }, q)).items;

function rubysFacials() {
  let p = G.begin({ openingDate: G.addDays(D, 120) }, D);
  p = G.setIntent(p, K, 'skin', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  p = G.collect(p, K, CLEANSER, { state: 'planned' }, D);
  p = G.collect(p, K, MASK, { state: 'planned' }, D);
  return p;
}

test('acceptance: Circadia, Enzymes, Cocoa Enzyme Mask saved, added to her Signature Facial as a $20 upgrade, the same after reopening, budget unchanged', () => {
  let p = rubysFacials();
  const before = budget(G.saveVision(p, K, D, 'know'));
  // My Vision, Facials, Skincare, Circadia, Enzymes.
  const enzymes = browse(p, { brand: 'brand:circadia', category: 'enzyme' });
  assert.deepEqual(enzymes.map(i => i.name), ['Cocoa Enzyme Mask', 'Raspberry Enzyme Mask', 'Zymase Enzyme Mask', 'Caviar Lime & Passionfruit Mask']);
  const seen = enzymes.find(i => i.id === COCOA);
  assert.deepEqual([seen.brandName, seen.category, seen.tags, seen.price], ['Circadia', 'mask', ['mask', 'enzyme'], { kind: 'account', label: 'Professional login for pricing' }], 'a mask and an enzyme; the price is behind their login and no amount is given');
  assert.equal('amount' in seen.price, false, 'the amount stays unknown, never zero');
  assert.deepEqual(seen.soldWith.map(x => x.name), ['Cocoa Enzyme Activator']);
  assert.deepEqual(seen.requires, [], 'Circadia does not say the activator is required, so it is not shown as required');
  // She saves it.
  p = G.collect(p, K, COCOA, { state: 'planned' }, D);
  p = G.saveVision(p, K, D, 'know');
  // My Menu: she takes the Signature Facial and adds the mask as an optional $20 upgrade.
  p = G.acceptSuggestion(p, K, 'idea:signature-facial', {}, D);
  const facial = g(p).vision.offerings.find(o => o.visit === 'trt:signature');
  p = G.useInOffering(p, K, facial.id, COCOA, { optional: true, amount: 20 }, D);
  // She closes the app and opens her menu again.
  p = reopen(p);
  const use = g(p).vision.offerings.find(o => o.id === facial.id).uses.find(u => u.id === COCOA);
  assert.deepEqual([use.id, use.name, use.brandName, use.tags, use.role, use.upgrade], [COCOA, 'Cocoa Enzyme Mask', 'Circadia', ['mask', 'enzyme'], 'optional', { amount: 20, name: '' }]);
  assert.deepEqual(use.image, seen.image, 'the same picture as in Vision');
  const saved = g(p).vision.collection.byService.skin.items.find(i => i.id === COCOA);
  assert.deepEqual([saved.name, saved.tags, saved.price, saved.image], [seen.name, seen.tags, seen.price, seen.image], 'Vision and Menu show one identity');
  assert.deepEqual(budget(p), before, 'her opening budget has not changed');
  const pv = G.menuPreview(input(p), { service: 'skin' }).groups[0].items.find(i => i.id === facial.id);
  assert.deepEqual(pv.upgrades.map(u => u.text), ['Optional Cocoa Enzyme Mask +$20']);
});

test('Circadia and Skin Script: found by brand, then masks, enzymes or cleansers; every price behind their login', () => {
  const p = rubysFacials();
  const names = q => browse(p, q).map(i => i.name);
  assert.equal(names({ brand: 'brand:circadia', category: 'mask' }).length, 16, 'sixteen masks, four of them enzyme masks, each listed once');
  assert.ok(names({ brand: 'brand:circadia', category: 'mask' }).includes('Cocoa Enzyme Mask'), 'an enzyme mask is also a mask');
  assert.deepEqual(names({ brand: 'brand:circadia', category: 'cleanser' }).length, 7);
  assert.deepEqual(names({ brand: 'brand:circadia', category: 'activator' }), ['Cocoa Enzyme Activator', 'Raspberry Enzyme Activator', 'Zymase Enzyme Activator', 'Firming Peptide Mask Activator', 'Charcoal Milk Clarifying Mask Activator']);
  assert.deepEqual(names({ brand: 'brand:skin-script', category: 'enzyme' }), ['Pineapple Enzyme', 'Lemon Zest Enzyme', 'Agave Enzyme', 'Aloe Enzyme', 'Arctic Cranberry Enzyme', 'Blueberry Enzyme']);
  assert.deepEqual(names({ brand: 'brand:skin-script', category: 'mask' }), ['Botanical Bloom Hydrating Mask', 'Charcoal Refining Mask']);
  assert.deepEqual(names({ brand: 'brand:skin-script', category: 'cleanser' }), ['Green Tea Citrus Cleanser', 'Glycolic Cleanser', 'Charcoal Clay Cleanser']);
  const items = browse(p, {}).filter(i => i.brand === 'brand:circadia' || i.brand === 'brand:skin-script').filter(i => i.productKind === 'item');
  assert.equal(items.length, 40);
  items.forEach(i => assert.deepEqual(i.price, { kind: 'account', label: 'Professional login for pricing' }, i.name));
  // A published retail number is labelled as retail, never as her cost.
  const retail = browse(p, { brand: 'brand:face-reality' }).find(i => i.id === MASK);
  assert.deepEqual([retail.price.kind, retail.price.amount, retail.price.label, retail.price.reference], ['retail', 42, 'Retail price', true]);
  // Christina's page calls the Glow Oxygen Peel an enzyme peel gel.
  assert.ok(browse(p, { category: 'enzyme' }).some(i => i.name === 'Line Repair Glow Oxygen Peel'));
});

test('activators: shown as required only where the directions name them, as sold with where the maker only sells them together', () => {
  const p = rubysFacials(), all = browse(p, { brand: 'brand:circadia' }), at = name => all.find(i => i.name === name);
  const firm = at('Firming Peptide Mask');
  assert.deepEqual(firm.requires.map(x => [x.name, x.note]), [['Firming Peptide Mask Activator', 'Their directions mix the mask one to one with this activator.']]);
  assert.deepEqual(at('Firming Peptide Mask Activator').requiredBy.map(x => x.name), ['Firming Peptide Mask']);
  assert.deepEqual(at('Charcoal Milk Clarifying Mask').requires.map(x => x.name), ['Charcoal Milk Clarifying Mask Activator']);
  ['Cocoa', 'Raspberry', 'Zymase'].forEach(n => {
    const mask = at(n + ' Enzyme Mask'), act = at(n + ' Enzyme Activator');
    assert.deepEqual([mask.requires, mask.soldWith.map(x => x.name), act.soldWith.map(x => x.name)], [[], [n + ' Enzyme Activator'], [n + ' Enzyme Mask']]);
    assert.match(mask.soldWith[0].note, /does not say whether the activator is required/);
  });
  // Saving a mask does not save its activator, and nothing about an activator is a cost.
  const q = G.collect(p, K, COCOA, { state: 'planned' }, D);
  assert.equal(g(q).vision.collection.byService.skin.items.some(i => i.id === COCOA_ACT), false);
  assert.deepEqual(g(q).vision.collection.byService.skin.items.find(i => i.id === COCOA).soldWith.map(x => x.id), [COCOA_ACT]);
});

test('Celluma: the professional facial LED devices to browse, shortlist or own without moving her budget; goggles stay a supply', () => {
  let p = G.begin({ openingDate: G.addDays(D, 120) }, D);
  p = G.setIntent(p, K, 'skin', 'open', D);
  p = G.setTreatmentIntent(p, K, 'trt:led', 'open', D);
  const devices = G.discover(input(p), { service: 'skin', approaches: ['device-assisted'], brand: 'brand:celluma' }).items;
  assert.deepEqual(devices.map(i => [i.id, i.name]), [['MMV-020', 'Celluma PRO Series 2'], ['MMV-102', 'Celluma PRO PLUS Series 2'], ['MMV-103', 'Celluma NOVA'], ['MMV-104', 'Celluma MYSTIQUE LED Mask']]);
  assert.equal(devices.some(i => /ELITE|CONTOUR|DELUX|POD|HOME|SPORT/.test(i.name)), false, 'models with configuration prices, and the home and spot devices, are held');
  assert.equal(devices.some(i => /Goggles/.test(i.name)), false, 'goggles are not a device to browse');
  const supplies = id => K.systemSupplies[id] ? K.systemSupplies[id].map(x => x.name) : [];
  assert.deepEqual([supplies('MMV-020'), supplies('MMV-102'), supplies('MMV-103'), supplies('MMV-104')], [['Replacement power supply, Series 2', 'Celluma Flex Goggles, 20 pack'], ['Celluma Flex Goggles, 20 pack'], ['Celluma Flex Goggles, 20 pack'], []], 'the MYSTIQUE page says goggles may interfere with the mask');
  const recs = id => K.catalog.records.find(r => r.id === id);
  assert.deepEqual(['MMV-102', 'MMV-103', 'MMV-104'].map(id => [recs(id).upfront, recs(id).basis, recs(id).onPage]), [[1995, 'Listed cash price', true], [1595, 'Listed cash price', true], [995, 'Listed cash price', true]], 'the regular price, not the sale price beside it');
  const before = budget(p);
  const weighing = G.setCandidate(p, K, 'led', 'MMV-102', {}, D);
  assert.ok(weighing.compare.led && weighing.compare.led['MMV-102'], 'on her comparison');
  assert.deepEqual(budget(weighing), before, 'saving it for consideration is not a purchase');
  const owning = G.setPreference(p, K, 'led', { systems: ['MMV-103'], owned: true }, D);
  assert.equal(owning.buy.led.status, 'owned');
  assert.deepEqual(budget(owning), before, 'a device she already owns costs her nothing new');
  const buying = G.setBuy(p, K, 'led', { product: 'MMV-104' }, D);
  assert.notDeepEqual(budget(buying), before, 'only her purchase decision moves the budget');
});
