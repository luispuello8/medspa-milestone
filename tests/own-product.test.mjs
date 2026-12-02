// Engine 1.7.24, plan format 6 (founder, December 2, 2026): her own product is as easy to add as a catalog product is to
// save. Only its name is needed. She may say which brand it belongs to (one of ours, or her words), its type, a
// description and what she pays; it then sits beside that brand's products with the picture of its type, marked as hers.
// It is never research, never reaches her money, and what she wrote about it leaves a plan she shares.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-02';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = p => ({ knowledge: K, asOf: D, progress: p, answers: A });
const g = p => G.build(input(p));
const reopen = p => G.normalize(JSON.parse(JSON.stringify(p)));
const budget = p => { const m = g(p).money; return { planned: m.planned, verifiedListed: m.verifiedListed, ordersAtList: m.ordersAtList, committed: m.committed, spent: m.spent, quoted: m.quoted, estimated: m.estimated, known: m.known }; };
const browse = (p, q) => G.discover(input(p), Object.assign({ service: 'skin', approaches: ['hands-on'], shelf: 'skincare' }, q)).items;
const mine = p => g(p).vision.collection.byService.skin.items.filter(i => i.custom);
function start() {
  let p = G.begin({ openingDate: G.addDays(D, 120) }, D);
  p = G.setIntent(p, K, 'skin', 'open', D);
  return G.setApproaches(p, K, 'skin', ['hands-on'], D);
}

test('acceptance: browsing Circadia masks she adds her own; it sits with Circadia under Masks and Enzymes, reaches her menu, and her budget does not move', () => {
  let p = start();
  const before = budget(p), catalog = browse(p, { brand: 'brand:circadia', category: 'mask' }).length;
  p = G.collect(p, K, 'my:', { name: 'Pumpkin Enzyme Mask', service: 'skin', state: 'planned', brand: 'brand:circadia', category: 'mask', tags: ['enzyme'], about: 'The one I learned on. Smells like fall.', amount: 38 }, D);
  assert.deepEqual(p.collect['my:1'], { on: D, state: 'planned', service: 'skin', name: 'Pumpkin Enzyme Mask', brand: 'brand:circadia', category: 'mask', tags: ['enzyme'], about: 'The one I learned on. Smells like fall.', amount: 38 });
  assert.equal(p.v, 6, 'what she says about her own product is format 6');
  const masks = browse(p, { brand: 'brand:circadia', category: 'mask' });
  assert.equal(masks.length, catalog + 1);
  const hers = masks[0];
  assert.deepEqual([hers.id, hers.name, hers.custom, hers.collected, hers.brand, hers.brandName, hers.category, hers.tags, hers.purpose, hers.image, hers.source],
    ['my:1', 'Pumpkin Enzyme Mask', true, true, 'brand:circadia', 'Circadia', 'mask', ['mask', 'enzyme'], 'The one I learned on. Smells like fall.', null, ''], 'first, marked as hers, with no picture of its own: the screens show the illustration of its type');
  assert.deepEqual(hers.price, { kind: 'own', amount: 38, per: 'once', label: 'Your price' });
  assert.equal(browse(p, { brand: 'brand:circadia', category: 'enzyme' })[0].id, 'my:1', 'under Enzymes too');
  assert.equal(browse(p, { brand: 'brand:circadia', category: 'cleanser' }).some(i => i.custom), false);
  assert.equal(browse(p, { brand: 'brand:face-reality' }).some(i => i.custom), false, 'only with the brand she gave it');
  assert.equal(browse(p, { query: 'pumpkin' })[0].id, 'my:1');
  const all = G.discover(input(p), { service: 'skin', approaches: ['hands-on'] }), none = G.discover(input(start()), { service: 'skin', approaches: ['hands-on'] });
  assert.deepEqual(all.coverage, none.coverage, 'her own product is not research and is not counted as coverage');
  assert.equal(G.discover(input(p), { service: 'skin', approaches: ['device-assisted'] }).items.some(i => i.custom), false, 'not among the machines');
  assert.deepEqual(budget(p), before, 'what she pays for it is a note on her product, never a purchase');
  // My Menu: the same identity.
  p = G.saveVision(p, K, D, 'know');
  p = G.setOffering(p, K, { name: 'Fall Facial', service: 'skin', kind: 'treatment', uses: ['my:1'], amount: 95, minutes: 60 }, D);
  p = reopen(p);
  const use = g(p).vision.offerings[0].uses[0], saved = mine(p)[0];
  assert.deepEqual([use.id, use.name, use.brandName, use.category, use.tags, use.missing], ['my:1', 'Pumpkin Enzyme Mask', 'Circadia', 'mask', ['mask', 'enzyme'], false]);
  assert.deepEqual([saved.name, saved.brandName, saved.category, saved.tags, saved.purpose, saved.price], [hers.name, hers.brandName, hers.category, hers.tags, hers.purpose, hers.price], 'Vision and Menu show one identity');
  assert.deepEqual(budget(p), before);
});

test('only a name is needed: nothing new is saved, the plan keeps its level and reads as it always did', () => {
  let p = G.collect(start(), K, 'my:', { name: 'My enzyme exfoliant', service: 'skin' }, D);
  assert.deepEqual(p.collect['my:1'], { on: D, state: 'interested', service: 'skin', name: 'My enzyme exfoliant' });
  assert.equal(p.v, 3);
  const it = mine(p)[0];
  assert.deepEqual([it.brand, it.brandName, it.category, it.tags, it.purpose, it.price], ['', '', '', [], '', { kind: 'unknown', label: 'Price to confirm' }]);
  assert.equal(browse(p, {})[0].id, 'my:1', 'with every brand');
  assert.equal(browse(p, { brand: 'brand:circadia' }).some(i => i.custom), false);
});

test('a brand is one of ours or her words, never both; a detail is changed or cleared one at a time; a brand we do not have is refused', () => {
  let p = G.collect(start(), K, 'my:', { name: 'Calming Gel', service: 'skin', brandName: '  Glow   Lab <b> ', category: 'moisturiser', amount: '24.50' }, D);
  assert.deepEqual([p.collect['my:1'].brandName, p.collect['my:1'].brand, p.collect['my:1'].amount], ['Glow Lab b', undefined, 24.5]);
  assert.deepEqual([mine(p)[0].brand, mine(p)[0].brandName, mine(p)[0].tags], ['', 'Glow Lab b', ['moisturiser']]);
  assert.equal(browse(p, {})[0].brandName, 'Glow Lab b');
  // She finds the brand in our list after all.
  p = G.collect(p, K, 'my:1', { brand: 'brand:face-reality' }, D);
  assert.deepEqual([p.collect['my:1'].brand, p.collect['my:1'].brandName, p.collect['my:1'].category, p.collect['my:1'].amount, p.collect['my:1'].name], ['brand:face-reality', undefined, 'moisturiser', 24.5, 'Calming Gel'], 'the rest is kept');
  assert.equal(mine(p)[0].brandName, 'Face Reality');
  // And back to her own words.
  p = G.collect(p, K, 'my:1', { brandName: 'Glow Lab' }, D);
  assert.deepEqual([p.collect['my:1'].brand, p.collect['my:1'].brandName], [undefined, 'Glow Lab']);
  const refused = G.collect(p, K, 'my:1', { brand: 'brand:not-a-brand', about: 'x' }, D);
  assert.deepEqual(refused, p, 'a brand we do not have changes nothing');
  // Clearing: an empty value removes one detail; a type that is not one of ours is not saved.
  p = G.collect(p, K, 'my:1', { about: 'Light, for after extractions.' }, D);
  p = G.collect(p, K, 'my:1', { brandName: '', amount: '', category: 'shampoo' }, D);
  assert.deepEqual(p.collect['my:1'], { on: D, state: 'interested', service: 'skin', name: 'Calming Gel', about: 'Light, for after extractions.' });
  p = G.collect(p, K, 'my:1', { about: '' }, D);
  assert.equal(p.v, 3, 'with every detail cleared the plan is back at its level');
  // Limits: 40 characters for a brand, 160 for a description, a price above zero.
  p = G.collect(p, K, 'my:1', { brandName: 'B'.repeat(60), about: 'd'.repeat(300), amount: 0, category: 'mask', tags: ['enzyme', 'enzyme', 'mask', 'nonsense'] }, D);
  assert.deepEqual([p.collect['my:1'].brandName.length, p.collect['my:1'].about.length, 'amount' in p.collect['my:1'], p.collect['my:1'].tags], [40, 160, false, ['enzyme']]);
  // A catalog product takes none of this.
  const cat = G.collect(start(), K, 'prod:circadia-cocoa-enzyme-mask', { state: 'planned', about: 'mine', amount: 5, brandName: 'x' }, D);
  assert.deepEqual(cat.collect['prod:circadia-cocoa-enzyme-mask'], { on: D, state: 'planned', service: 'skin' });
});

test('what she wrote about her product leaves a plan she shares; its type and a catalog brand stay', () => {
  let p = G.collect(start(), K, 'my:', { name: 'Pumpkin Enzyme Mask', service: 'skin', brand: 'brand:circadia', category: 'mask', about: 'Mine.', amount: 38 }, D);
  p = G.collect(p, K, 'my:', { name: 'House Serum', service: 'skin', brandName: 'My Studio', about: 'Private label.', amount: 12 }, D);
  const s = G.shareable(p);
  assert.deepEqual(s.collect, { 'my:1': { on: D, state: 'interested', service: 'skin', brand: 'brand:circadia', category: 'mask' }, 'my:2': { on: D, state: 'interested', service: 'skin' } });
  assert.equal(s.v, 6);
  assert.equal(/Pumpkin|Mine\.|My Studio|Private label|"amount":(38|12)/.test(JSON.stringify(s)), false);
  const only = G.shareable(G.collect(start(), K, 'my:', { name: 'House Serum', service: 'skin', brandName: 'My Studio', amount: 12 }, D));
  assert.equal(only.v, 3, 'a shared plan carries the lowest level that can read what is left in it');
  const shown = G.build(input(s)).vision.collection.byService.skin.items[0];
  assert.deepEqual([shown.name, shown.brandName, shown.category], ['Your own facial item', 'Circadia', 'mask']);
});

test('the format: an engine that does not know format 7 leaves such a plan alone; ideas are still met only by what the library knows', () => {
  let p = G.collect(start(), K, 'my:', { name: 'My Cleanser', service: 'skin', category: 'cleanser', state: 'planned' }, D);
  const future = Object.assign(JSON.parse(JSON.stringify(p)), { v: G.FORMAT + 1, shelfLife: {} });
  assert.deepEqual(G.collect(future, K, 'my:1', { about: 'x' }, D), future);
  // The Signature Facial idea needs a cleanser and a mask from the library. With only the mask, her own cleanser does not complete it.
  const ideas = q => G.suggestions(input(G.saveVision(q, K, D, 'know')), { service: 'skin' }).map(i => i.id);
  const withMask = G.collect(start(), K, 'prod:face-reality-hydracalm-mask', { state: 'planned' }, D);
  const withBoth = G.collect(withMask, K, 'prod:face-reality-ultra-gentle-cleanser', { state: 'planned' }, D);
  const withHers = G.collect(withMask, K, 'my:', { name: 'My Cleanser', service: 'skin', category: 'cleanser', state: 'planned' }, D);
  assert.ok(ideas(withBoth).includes('idea:signature-facial') && !ideas(withMask).includes('idea:signature-facial'));
  assert.deepEqual(ideas(withHers), ideas(withMask), 'her own cleanser does not stand in for a product an idea needs');
});
