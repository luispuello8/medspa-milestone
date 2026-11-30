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
const clone = v => JSON.parse(JSON.stringify(v));
const rejects = (change, pattern) => { const lib = clone(LIBRARY); change(lib); assert.match(validateLibrary(lib, CONTEXT).errors.join(' | '), pattern); };

/* ---- The engine: what she prefers and what she plans to charge ---- */

test('a brand she wants to explore is a preference: her list and her money do not move', () => {
  const p0 = G.setIntent(start(), K, 'skin', 'open', TODAY), before = build(p0);
  const p = G.setPreferences(p0, K, 'skin', { brands: ['brand:face-reality', 'brand:circadia', 'brand:face-reality'], offers: ['prod:fr-training', 'prod:circadia-plus'], other: 'My school line' }, TODAY), after = build(p);
  assert.deepEqual(svc(after, 'skin').brands.filter(b => b.selected).map(b => b.name), ['Circadia', 'Face Reality']);
  assert.equal(svc(after, 'skin').brandOther, 'My school line');
  assert.deepEqual(after.vision.implications.exploring, ['Face Reality', 'Circadia', 'My school line'], 'in the order she picked them');
  assert.deepEqual(after.shop.needs.map(n => [n.id, n.state]), before.shop.needs.map(n => [n.id, n.state]), 'nothing joins or leaves her list');
  assert.deepEqual(after.money, before.money, 'an $800 training fee and a $49 program she is interested in are not counted');
  assert.equal(p.buy.skincare, undefined, 'and nothing is recorded as a purchase');
  assert.equal(p.decisions['dec:skincare'], undefined, 'the supplier decision is still hers to make later');
});

test('brands and their offers are shown for the service they belong to, with the facials they suit', () => {
  let p = G.setTreatments(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'skin', ['trt:acne'], TODAY);
  const skin = svc(build(p), 'skin'), by = name => skin.brands.find(b => b.name === name);
  assert.deepEqual([by('Face Reality').fits, by('Circadia').fits, by('Skin Script').fits], [true, false, false]);
  assert.deepEqual(by('Celluma').forTreatments, ['LED-enhanced facial']);
  assert.deepEqual(by('Circadia').offers.map(o => [o.name, o.priceKind, o.amount, o.forTreatments.join()]), [
    ['Retail and Pro Treatment Sample Kit', 'account', null, ''], ['Dream Signature Facial bundle', 'account', null, 'Signature facial'], ['Luxe Lift Signature Facial bundle', 'account', null, 'Signature facial'],
    ['C2O2 Signature Facial bundle', 'account', null, 'Signature facial'], ['Glass Skin Professional Protocol', 'account', null, 'Hydrating facial'], ['Circadia Plus Business Accelerator', 'regular', 49, '']]);
  const training = by('Face Reality').offers[0];
  assert.deepEqual([training.amount, training.per, training.basis, training.ledgerId], [800, 'once', 'Training fee, not products', 'MMV-040'], 'one price, kept once, in the ledger');
  assert.equal(svc(build(p), 'micro').brands.length, 0, 'microneedling uses the preferred system instead');
  p = G.setPreferences(p, K, 'micro', { brands: ['brand:circadia'], offers: ['prod:circadia-dream'] }, TODAY);
  assert.equal(p.menu.micro, undefined, 'a brand or offer from another service is not saved');
  const kept = G.setPreferences(G.setPreferences(p, K, 'skin', { brands: ['brand:image'], offers: ['prod:circadia-dream'], other: 'Mine' }, TODAY), K, 'skin', { brands: ['brand:glymed'] }, TODAY);
  assert.deepEqual([kept.menu.skin.brands, kept.menu.skin.offers, kept.menu.skin.brandOther], [['brand:glymed'], ['prod:circadia-dream'], 'Mine'], 'a field left out of the patch is kept');
  assert.equal(svc(build(kept), 'skin').brands[0].offers[1].selected, true);
  assert.equal(G.setPreferences(kept, K, 'skin', { other: '' }, TODAY).menu.skin.brandOther, undefined, 'an empty string clears her words');
});

test('her price is hers: nothing is filled in for her, and clearing it removes it', () => {
  let p = G.setTreatments(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'skin', ['trt:signature', 'trt:hydrating'], TODAY);
  let g = build(p, answers(['skin']));
  assert.deepEqual(g.vision.pricing, { items: [{ key: 'trt:signature', service: 'skin', name: 'Signature facial', amount: null, minutes: null }, { key: 'trt:hydrating', service: 'skin', name: 'Hydrating facial', amount: null, minutes: null }], set: 0, of: 2 });
  assert.equal(svc(g, 'skin').treatments[0].price, null, 'examples exist for this facial, and still no number is put in for her');
  p = G.setPrice(p, K, 'trt:signature', { amount: '120', minutes: 60 }, TODAY);
  p = G.setPrice(p, K, 'trt:signature', { minutes: 75 }, TODAY);
  g = build(p, answers(['skin']));
  assert.deepEqual(svc(g, 'skin').treatments[0].price, { amount: 120, minutes: 75, setOn: TODAY });
  assert.deepEqual([g.vision.pricing.set, g.vision.pricing.of], [1, 2]);
  assert.deepEqual(g.money, build(G.setPrice(p, K, 'trt:signature', null, TODAY), answers(['skin'])).money, 'what she plans to charge is not revenue and not part of what she spends');
  assert.equal(G.setPrice(p, K, 'trt:signature', { amount: '' }, TODAY).prices['trt:signature'].amount, undefined, 'a cleared amount is unknown, not zero');
  assert.equal(G.setPrice(p, K, 'trt:signature', null, TODAY).prices['trt:signature'], undefined);
  g = build(G.setPrice(G.setIntent(start(), K, 'micro', 'open', TODAY), K, 'micro', { amount: 350 }, TODAY), answers(['micro']));
  assert.deepEqual(g.vision.pricing.items, [{ key: 'micro', service: 'micro', name: 'Microneedling', amount: 350, minutes: null }], 'a service with no treatments ticked is priced as a whole');
});

test('public menu prices are examples: a range needs three menus of the same kind of visit', () => {
  const g = build(start()), signature = svc(g, 'skin').treatments.find(t => t.id === 'trt:signature').examples, micro = svc(g, 'micro').examples;
  assert.deepEqual(signature.map(e => [e.basis, e.count, e.states, e.low, e.high, e.suggested, e.evidence]), [['A 60-minute visit', 5, 3, 65, 135, null, 'few']]);
  assert.deepEqual(micro.map(e => [e.basis, e.count, e.low, e.high, e.evidence]), [['Face only, one visit', 3, 299, 400, 'few'], ['Face and neck, one visit', 1, null, null, 'thin'], ['One visit, area not stated', 1, null, null, 'thin']], 'different body areas are never mixed into one range');
  signature[0].items.concat(micro[0].items).forEach(item => {
    assert.match(item.source, /^https:\/\//); assert.equal(item.checkedOn, '2026-11-30'); assert.match(item.where, /^[A-Za-z .]+, [A-Z]{2}$/);
    assert.equal(item.practice, undefined, 'the place is shown, the business is reached through its own page');
  });
  assert.deepEqual(svc(g, 'skin').treatments.find(t => t.id === 'trt:dermaplaning').examples, [], 'no examples, so nothing is shown');
});

test('a starting price is suggested only when the evidence is enough, and never today', () => {
  const today = build(start());
  today.vision.services.forEach(s => s.examples.concat(...s.treatments.map(t => t.examples)).forEach(e => assert.equal(e.suggested, null)));
  const more = clone(K), make = (i, state, amount) => ({ id: 'price:test-' + i, service: 'skin', treatment: 'trt:signature', label: 'Signature Facial', basis: 'A 60-minute visit', city: 'Town', state, amount, minutes: 60, source: 'https://example.com/' + i, checkedOn: '2026-11-30' });
  more.menuPrices = more.menuPrices.concat([make(1, 'RI', 100), make(2, 'IL', 140)]);
  let e = build(start(), null, more).vision.services[0].treatments[0].examples[0];
  assert.deepEqual([e.count, e.suggested, e.evidence], [7, null, 'few'], 'seven menus are not enough');
  more.menuPrices.push(make(3, 'AZ', 118));
  e = build(start(), null, more).vision.services[0].treatments[0].examples[0];
  assert.deepEqual([e.count, e.states, e.suggested, e.evidence], [8, 3, 115, 'enough'], 'the middle of eight menus (111 and 118), to the nearest $5');
  const oneState = clone(more); oneState.menuPrices.forEach(x => { x.state = 'TX'; });
  assert.equal(build(start(), null, oneState).vision.services[0].treatments[0].examples[0].suggested, null, 'eight menus from one state are not enough either');
  const p = G.setIntent(start(), K, 'skin', 'open', TODAY);
  assert.equal(svc(build(G.setTreatments(p, K, 'skin', ['trt:signature'], TODAY), null, more), 'skin').treatments[0].price, null, 'a suggestion is never her price until she takes it');
});

test('what she uses up at every visit follows what she opens with, and never carries a cost', () => {
  const names = g => g.vision.implications.consumables.map(c => c.name);
  let p = G.setIntent(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'micro', 'later', TODAY);
  assert.deepEqual(names(build(p)), ['The professional products each facial uses'], 'a service kept for later brings nothing yet');
  p = G.setIntent(p, K, 'micro', 'open', TODAY);
  assert.deepEqual(names(build(p)), ['The professional products each facial uses', 'A new single-use cartridge for every treatment']);
  p = G.setSystem(p, K, 'micro', 'own', 'My pen', TODAY);
  assert.equal(names(build(p)).includes('A new single-use cartridge for every treatment'), true, 'a device she owns still needs a cartridge per visit');
  p = G.setTreatments(p, K, 'skin', ['trt:hydro'], TODAY);
  assert.equal(names(build(p)).includes('Tips and solutions for the hydro system'), true, 'a machine brought forward brings its supplies');
  rejects(lib => { lib.uses[0].note = 'About $12 per treatment.'; }, /no cost per treatment/);
});

test('each microneedling system keeps its own supplies: nothing is assumed to fit another model', () => {
  const system = svc(build(G.setIntent(start(), K, 'micro', 'open', TODAY)), 'micro').system;
  assert.deepEqual(system.options.map(o => [o.product, o.price.kind, o.supplies.map(s => s.name)]), [['SkinPen Precision', 'quote', []], ['SkinPen Precision Elite', 'quote', ['Precision Elite single-use treatment kit']]]);
  const kit = system.options[1].supplies[0];
  assert.deepEqual([kit.perVisit, kit.priceKind, kit.amount], [true, 'quote', null], 'its price is unknown, not zero');
  const p = G.setSystem(G.setIntent(start(), K, 'micro', 'open', TODAY), K, 'micro', 'MMV-078', '', TODAY), g = build(p);
  assert.deepEqual([p.buy['micro-device'], g.money.known], [undefined, 0], 'preferring a system buys nothing and adds no number');
});

test('every service says outright what we have and have not researched', () => {
  const g = build(start());
  assert.deepEqual(svc(g, 'skin').research, { plan: true, brands: true, system: false, prices: true, treatments: true });
  assert.deepEqual(svc(g, 'micro').research, { plan: true, brands: false, system: true, prices: true, treatments: false });
  assert.deepEqual(svc(g, 'inject').research, { plan: false, brands: false, system: false, prices: false, treatments: false });
});

test('her prices and choices survive the server; her own brand words do not leave her device', () => {
  let p = G.setIntent(start(), K, 'skin', 'open', TODAY);
  p = G.setPreferences(p, K, 'skin', { brands: ['brand:circadia'], offers: ['prod:circadia-glass'], other: 'The line Dr Okafor uses' }, TODAY);
  p = G.setPrice(p, K, 'trt:signature', { amount: 120, minutes: 60 }, TODAY);
  const kept = cleanSnapshot({ answers: { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: G.shareable(p) } }).work.guide;
  assert.deepEqual([kept.menu.skin.brands, kept.menu.skin.offers], [['brand:circadia'], ['prod:circadia-glass']]);
  assert.deepEqual(kept.prices, { 'trt:signature': { amount: 120, minutes: 60, setOn: TODAY } });
  assert.equal(JSON.stringify(kept).includes('Okafor'), false);
});

test('invalid input changes nothing, and a plan saved before this change still reads', () => {
  const p = G.setIntent(start(), K, 'skin', 'open', TODAY), same = x => assert.deepEqual(x, G.normalize(p));
  same(G.setPreferences(p, K, 'nope', { brands: ['brand:circadia'], other: 'x' }, TODAY));
  same(G.setPreferences(p, K, 'skin', { brands: ['brand:nope'], offers: ['prod:nope'] }, TODAY));
  same(G.setPrice(p, K, 'trt:nope', { amount: 10 }, TODAY));
  same(G.setPrice(p, K, 'trt:signature', { amount: -5 }, TODAY));
  same(G.setPrice(p, K, 'trt:signature', { amount: 'lots', minutes: 2 }, TODAY));
  const dirty = G.normalize({ menu: { skin: { intent: 'open', brands: ['brand:circadia', 'BAD KEY', 7], offers: ['prod:circadia-dream', {}], brandOther: '<b>x</b>' } }, prices: { 'trt:signature': { amount: 'abc' }, 'BAD': { amount: 5 }, micro: { amount: 300, minutes: 9999, setOn: 'soon' } } });
  assert.deepEqual([dirty.menu.skin.brands, dirty.menu.skin.offers], [['brand:circadia'], ['prod:circadia-dream']]);
  assert.equal(/[<>]/.test(dirty.menu.skin.brandOther), false);
  assert.deepEqual(dirty.prices, { micro: { amount: 300 } });
  const old = build({ menu: { skin: { place: 'now' } } });
  assert.deepEqual([old.vision.pricing.set, old.vision.implications.exploring], [0, []]);
});

/* ---- The library: one place, linked by id, published only when read ---- */

test('the library on disk is valid, and only published records reach the engine', () => {
  assert.deepEqual(validateLibrary(LIBRARY, CONTEXT), { valid: true, errors: [] });
  const joined = joinLibrary(LIBRARY);
  assert.deepEqual([joined.brands.length, joined.menuPrices.length, joined.consumables.length, Object.keys(joined.systemSupplies)], [6, 10, 3, ['MMV-078']]);
  assert.equal(joined.brands.some(b => /Mixi|Skinbetter/.test(b.name)), false, 'a draft brand is not shown');
  assert.equal(joined.menuPrices.some(e => e.id === 'price:castle'), false, 'a price that was not on the page is held back');
  assert.deepEqual([K.brands, K.menuPrices, K.consumables, K.systemSupplies, K.libraryId], [joined.brands, joined.menuPrices, joined.consumables, joined.systemSupplies, LIBRARY.id], 'the compiled knowledge is exactly the join');
  assert.equal(G.validateKnowledge(K).valid, true);
});

test('records are linked, not copied: one brand can serve several services, one ledger record has one product', () => {
  const lib = clone(LIBRARY);
  lib.links.push({ subject: 'brand:circadia', service: 'peels', need: 'skincare', treatments: [], relation: 'explore' });
  assert.equal(validateLibrary(lib, CONTEXT).valid, true);
  const joined = joinLibrary(lib), circadia = joined.brands.filter(b => b.id === 'brand:circadia');
  assert.deepEqual(circadia.map(b => b.service), ['skin', 'peels'], 'the same brand record, shown under both');
  assert.deepEqual(circadia[1].offers.map(o => o.name), ['Retail and Pro Treatment Sample Kit', 'Circadia Plus Business Accelerator'], 'an offer tied to facials does not follow it to peels');
  assert.equal(G.validateKnowledge(Object.assign(clone(K), joined)).valid, true);
  rejects(l => { l.products.push({ id: 'prod:skinpen-again', brand: 'brand:crown', name: 'SkinPen Precision', kind: 'device', ledger: 'MMV-026', sources: ['src:skinpen-us'], status: 'published' }); }, /ledger record MMV-026 already belongs to prod:skinpen-precision/);
  rejects(l => { l.products.find(p => p.id === 'prod:fr-training').prices = [{ kind: 'regular', amount: 800, per: 'once', basis: 'Training fee', source: 'src:fr-training' }]; }, /its price lives in the ledger record/);
  rejects(l => { l.brands[0].ledger = ['MMV-999']; }, /unknown ledger record MMV-999/);
  rejects(l => { l.links[0].treatments = ['trt:nope']; }, /is not in service skin/);
  rejects(l => { l.compat[0].uses = 'prod:skinpen-precision'; }, /consumable, accessory or kit/);
});

test('what a number is can never be blurred', () => {
  const price = (lib, patch) => { lib.products.find(p => p.id === 'prod:circadia-dream').prices = [Object.assign({ source: 'src:circadia-dream' }, patch)]; };
  rejects(l => price(l, { kind: 'wholesale', amount: 0, per: 'once', basis: 'Bundle' }), /Unknown is left out, never written as zero/);
  rejects(l => price(l, { kind: 'account', amount: 336 }), /an account price has no number/);
  rejects(l => price(l, { kind: 'quote', amount: 4000 }), /an quote price has no number/);
  rejects(l => price(l, { kind: 'retail', amount: 43 }), /a number needs the words that say what it is/);
  rejects(l => price(l, { kind: 'promo', amount: 299, per: 'once', basis: 'Sale price' }), /a promotion needs an end date or its terms/);
  rejects(l => price(l, { kind: 'financing', amount: 99, per: 'month', basis: 'Monthly payment' }), /A deposit or a monthly payment is never the price/);
  rejects(l => price(l, { kind: 'estimate', amount: 300, per: 'once', basis: 'Our guess' }), /unknown price kind/);
  // A retail price can be recorded, and is never what a professional offer shows.
  const lib = clone(LIBRARY); price(lib, { kind: 'retail', amount: 43, per: 'once', basis: 'Public retail price' });
  assert.equal(validateLibrary(lib, CONTEXT).valid, true);
  const offer = joinLibrary(lib).brands[0].offers.find(o => o.id === 'prod:circadia-dream');
  assert.deepEqual([offer.priceKind, offer.amount], ['retail', undefined], 'the kind is passed on, the retail number is not offered as her cost');
});

test('nothing is published that was not read on its own page', () => {
  rejects(l => { delete l.sources[0].readOn; }, /brand:circadia: published without a source that was read and quoted/);
  rejects(l => { l.sources[0].shows = []; }, /brand:circadia: published without a source that was read and quoted/);
  rejects(l => { l.brands.find(b => b.id === 'brand:mixi').status = 'published'; }, /brand:mixi: (a published brand says how ordering works|published without a source)/);
  rejects(l => { l.products[0].brand = 'brand:mixi'; }, /published under a brand that is not/);
  rejects(l => { delete l.menuPrices[0].readOn; }, /published without the day it was read/);
  rejects(l => { l.menuPrices[0].membership = true; }, /member or promotional price is not published/);
  rejects(l => { l.menuPrices[0].amount = 0; }, /above zero/);
  rejects(l => { l.brands[0].account = 'The best certified line for approved studios.'; }, /makes a claim we do not make/);
  rejects(l => { l.products[0].note = 'Try it — it is great.'; }, /uses an em dash/);
  rejects(l => { l.sources.push(clone(l.sources[0])); }, /duplicate id/);
});
