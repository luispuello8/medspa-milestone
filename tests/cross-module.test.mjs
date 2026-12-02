// One business, read from one saved plan. Each test here changes one thing and checks every place
// that depends on it: her journey, My Vision, her purchasing list, her money and the opening guide.
// The ten cases are the ones named in "Modular Architecture and Dynamic Business State"
// (docs/contracts/architecture.md). Rules for one area alone live in that area's own test file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';
import { beforeResearch } from './fixtures/knowledge-before-research.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js'), KR = K;
const R = require('../public/launch-guide-report.js');
const OLD = JSON.parse(readFileSync(new URL('./fixtures/saved-plan-published-app-2026-11-30.json', import.meta.url), 'utf8'));
const TODAY = '2026-12-01';
const clone = v => JSON.parse(JSON.stringify(v));
const answers = (services = ['skin', 'micro'], more = {}) => ({ blocker: 'digital', stage: 'planning', services, region: 'Massachusetts', role: 'np', foundation: 'started', location: 'searching', owned: [], suppliers: 'new', digital: [], ...more });
const build = (p, { a, k, on } = {}) => G.build({ answers: a || answers(), progress: p, knowledge: k || K, asOf: on || TODAY });
const start = () => { let p = G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY); for (const s of ['skin', 'micro']) p = G.setIntent(p, K, s, 'open', TODAY); return p; };
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const where = (g, id) => g.shop.queue.order.find(q => g.shop.queue.groups[q].some(r => r.id === id)) || '';
const group = (g, key) => g.vision.preferences.find(x => x.key === key);
const svc = (g, id) => g.vision.services.find(s => s.id === id);
const steps = g => g.areas.flatMap(a => a.steps);
const buy = (p, id, patch, on = TODAY) => G.setBuy(p, K, id, patch, on);
const moneyRows = g => R.model({ answers: answers(), guide: g, canonical: null, firstName: 'Emma', returnUrl: 'https://medspamilestone.com/assessment' }).pages.find(x => x.id === 'money').blocks.find(b => b.type === 'table').rows;
const unique = list => new Set(list).size === list.length;

/* ---- 1. Opening a service and subsequently moving it to later ---- */

test('moving a service to later defers what was not committed, everywhere at once', () => {
  let p = buy(start(), 'micro-device', { product: 'MMV-026', quote: 4100 });
  p = buy(p, 'records', { product: 'MMV-052' });
  const before = build(p);
  assert.deepEqual([need(before, 'micro-device').state, before.money.quoted, before.money.planned, before.money.monthlyPlan], ['quoted', 4100, 399, 15]);
  assert.ok(steps(before).some(s => s.assist && s.assist.need === 'micro-device'), 'her journey has steps for the device');
  assert.ok(before.comply.some(c => c.id === 'comp:device-training'));

  const savedPurchases = clone(p.buy);
  p = G.setIntent(p, K, 'micro', 'later', TODAY);
  const g = build(p);
  // Purchasing
  assert.deepEqual(['micro-device', 'records'].map(id => [need(g, id).state, where(g, id)]), [['waits', 'later'], ['waits', 'later']]);
  assert.deepEqual(need(g, 'micro-device').waitsFor, ['micro']);
  assert.equal(need(g, 'chair').state, 'open', 'the bed stays: facials still need it');
  // Money
  assert.deepEqual([g.money.quoted, g.money.planned, g.money.monthlyPlan, g.money.known], [0, 0, 0, 0]);
  // Journey
  assert.equal(steps(g).some(s => s.assist && s.assist.need === 'micro-device'), false, 'its steps leave her journey');
  assert.equal(g.comply.some(c => c.id === 'comp:device-training'), false, 'and so does its paperwork');
  // My Vision
  assert.deepEqual([g.vision.implications.opening, g.vision.implications.later], [['Facials'], ['Microneedling']]);
  assert.ok(g.vision.implications.waiting.includes('Microneedling device') && !g.vision.implications.equipment.includes('Microneedling device'));
  assert.equal(g.vision.implications.consumables.some(c => c.id === 'use:micro-kit'), false);
  // The opening guide
  assert.equal(moneyRows(g).some(r => /Microneedling|Aesthetic Record/.test(r[0])), false);
  // Nothing was thrown away: bringing it back restores the same purchase and the same quote.
  assert.deepEqual(p.buy, savedPurchases);
  const again = build(G.setIntent(p, K, 'micro', 'open', TODAY));
  assert.deepEqual([need(again, 'micro-device').state, again.money.quoted, again.money.planned], ['quoted', 4100, 399]);
  assert.deepEqual(again.conflicts, []);
});

test('an order she placed for that service stands, keeps counting, and asks for a look', () => {
  let p = buy(start(), 'micro-device', { product: 'MMV-026', quote: 4100 });
  p = buy(p, 'micro-device', { status: 'ordered', paid: 4100 });
  p = buy(buy(p, 'records', { product: 'MMV-052' }), 'records', { status: 'ordered' });      // at its listed price, nothing written down
  p = buy(buy(p, 'chair', { product: 'MMV-027', quote: 650 }), 'chair', { status: 'ordered' });   // on a quote, not yet paid
  const before = build(p);
  assert.deepEqual([before.money.spent, before.money.quoted, before.conflicts.length], [4499, 650, 0]);

  p = G.setIntent(p, K, 'micro', 'later', TODAY);
  let g = build(p);
  assert.deepEqual([g.money.spent, g.money.quoted, g.money.spentAtList], [4499, 650, 1], 'what she committed is still counted, to the dollar');
  assert.deepEqual(g.money.history.map(n => n.id).sort(), ['micro-device', 'records']);
  assert.deepEqual(g.conflicts.map(c => [c.kind, c.need, c.status]), [['service-later', 'micro-device', 'ordered'], ['service-later', 'records', 'ordered']]);
  assert.match(g.conflicts[0].text, /^You ordered the Crown Aesthetics SkinPen Precision for Microneedling, which you moved to later\. The order stands\./);
  assert.deepEqual(['micro-device', 'records'].map(id => where(g, id)), ['review', 'review'], 'it is asked about, not filed under later');
  assert.deepEqual([need(g, 'micro-device').held, need(g, 'micro-device').buy.status, need(g, 'micro-device').buy.paid], [true, 'ordered', 4100]);
  assert.equal(moneyRows(g).find(r => /^Microneedling device/.test(r[0]))[1], '$4,100', 'and it is still on the money page of her guide');

  // The same when the service is taken off her menu altogether, and when both services go.
  g = build(G.setIntent(p, K, 'micro', 'remove', TODAY));
  assert.deepEqual([g.money.spent, g.conflicts.map(c => c.need)], [4499, ['micro-device', 'records']]);
  assert.match(g.conflicts[0].text, /for a service that is no longer in your plan/);
  g = build(G.setIntent(G.setIntent(p, K, 'micro', 'remove', TODAY), K, 'skin', 'later', TODAY));
  assert.deepEqual([g.money.spent, g.money.quoted, need(g, 'chair').held], [4499, 650, true], 'the bed she ordered on a quote is still owed');
  assert.ok(g.conflicts.some(c => c.need === 'chair' && c.kind === 'service-later'));
});

test('taking a service off her menu keeps what she confirmed about it', () => {
  let p = start();
  for (const f of ['scope', 'ready', 'afford']) p = G.setMenu(p, K, 'micro', f, 'yes');
  p = G.setComply(p, K, 'comp:device-training', 'onfile', '2027-06-30');
  assert.equal(svc(build(p), 'micro').confirmation, 'reported');
  p = G.setIntent(p, K, 'micro', 'remove', TODAY);
  assert.equal(svc(build(p), 'micro').inVision, false);
  assert.equal(build(p).comply.some(c => c.id === 'comp:device-training'), false);
  p = G.setIntent(p, K, 'micro', 'considering', TODAY);
  const g = build(G.setIntent(p, K, 'micro', 'open', TODAY));
  assert.deepEqual([svc(g, 'micro').scope, svc(g, 'micro').ready, svc(g, 'micro').afford, svc(g, 'micro').confirmation], ['yes', 'yes', 'yes', 'reported'], 'she is not asked again');
  assert.equal(g.comply.find(c => c.id === 'comp:device-training').status, 'onfile', 'and what she put on file is still on file');
  assert.deepEqual(cleanSnapshot({ answers: { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: G.setIntent(p, K, 'micro', 'remove', TODAY) } }).work.guide.menu.micro, { removed: true, scope: 'yes', ready: 'yes', afford: 'yes' }, 'the saved copy keeps them too');
});

/* ---- 2. Selecting equipment and then recording that it is already owned ---- */

test('equipment she chose and then says she owns is never bought twice, and nothing she was told is lost', () => {
  let p = G.setPreference(start(), K, 'micro-device', { systems: ['MMV-026'] }, TODAY);
  p = buy(p, 'micro-device', { product: 'MMV-026', quote: 4000, validUntil: '2027-01-15' });
  assert.deepEqual([build(p).money.quoted, where(build(p), 'micro-device')], [4000, 'planned']);

  const owned = G.setPreference(p, K, 'micro-device', { owned: true }, TODAY);
  let g = build(owned);
  assert.deepEqual([need(g, 'micro-device').state, where(g, 'micro-device'), g.money.quoted, g.money.known], ['owned', 'alreadyHave', 0, 0]);
  assert.deepEqual([group(g, 'micro-device').owned, svc(g, 'micro').system.owned], [true, true]);
  assert.ok(g.vision.implications.alreadyHave.includes('Microneedling device') && !g.vision.implications.equipment.includes('Microneedling device'));
  assert.equal(steps(g).some(s => s.assist && s.assist.need === 'micro-device' && s.assist.stage === 'quote' && !s.done), false, 'no step asks her to get a quote for it');
  assert.equal(moneyRows(g).some(r => /SkinPen/.test(r[0])), false);
  assert.deepEqual(need(g, 'micro-device').candidates.map(c => [c.id, c.quote, c.validUntil]), [['MMV-026', 4000, '2027-01-15']], 'the quote she was given is kept as an option she weighed');
  assert.deepEqual(g.conflicts, []);
  // Saying it twice changes nothing.
  assert.deepEqual(G.setPreference(owned, K, 'micro-device', { owned: true }, TODAY), owned);
  // Taking it back returns the need to her list with that quote still beside it.
  g = build(G.setPreference(owned, K, 'micro-device', { owned: false }, TODAY));
  assert.deepEqual([need(g, 'micro-device').state, need(g, 'micro-device').candidates.map(c => c.quote)], ['open', [4000]]);
  // The same holds when she says so in her journey instead.
  let q = buy(start(), 'chair', { product: 'MMV-027', quote: 650 });
  q = G.choose(q, K, 'dec:bed', 'owned', TODAY);
  g = build(q);
  assert.deepEqual([need(g, 'chair').state, g.money.quoted, need(g, 'chair').candidates.map(c => [c.id, c.quote])], ['owned', 0, [['MMV-027', 650]]]);
  // A quote on a product in her own words has nowhere else to go, so it stays with the record.
  let o = buy(start(), 'micro-device', { product: 'other', name: 'Refurbished pen', quote: 900 });
  o = G.setPreference(o, K, 'micro-device', { other: 'Refurbished pen', owned: true }, TODAY);
  assert.deepEqual([o.buy['micro-device'].status, o.buy['micro-device'].quote, build(o).money.quoted], ['owned', 900, 0]);
  assert.deepEqual(G.setPreference(o, K, 'micro-device', { owned: false }, TODAY).buy['micro-device'].status, 'quoted');
});

test('equipment she paid for and then marks as owned keeps what she paid', () => {
  let p = buy(buy(start(), 'chair', { product: 'MMV-027' }), 'chair', { status: 'received', paid: 598 });
  assert.equal(build(p).money.spent, 598);
  const g = build(buy(p, 'chair', { status: 'owned' }));
  assert.deepEqual([need(g, 'chair').state, g.money.spent, g.money.history.map(n => n.id)], ['owned', 598, ['chair']]);
});

/* ---- 3. Changing equipment models and updating model-specific supplies ---- */

test('what goes with a model follows the model, wherever that model appears', () => {
  const selected = g => group(g, 'micro-device').brands.flatMap(b => b.systems).filter(s => s.selected);
  let p = G.setPreference(start(), K, 'micro-device', { systems: ['MMV-026'] }, TODAY);
  let g = build(p);
  assert.deepEqual(selected(g).map(s => [s.id, s.supplies.map(x => x.id)]), [['MMV-026', ['prod:skinpen-precision-kit']]]);
  assert.deepEqual(svc(g, 'micro').picks.systems.map(s => s.name), ['SkinPen Precision']);
  p = G.setPreference(p, K, 'micro-device', { systems: ['MMV-079'] }, TODAY);
  g = build(p);
  assert.deepEqual(selected(g).map(s => [s.id, s.supplies.map(x => x.id)]), [['MMV-079', ['prod:candela-exceed-cartridge']]], 'nothing of the SkinPen is left behind');
  assert.deepEqual(g.vision.implications.exploring, ['Candela Exceed']);
  assert.deepEqual(svc(g, 'micro').picks.systems.map(s => s.id), ['MMV-079']);
  // Purchasing reads the same list from the same place.
  p = buy(p, 'micro-device', { product: 'MMV-079' });
  assert.deepEqual(need(build(p), 'micro-device').product.supplies, selected(build(p))[0].supplies);
  p = buy(p, 'micro-device', { product: 'MMV-026' });
  assert.deepEqual(need(build(p), 'micro-device').product.supplies.map(x => x.id), ['prod:skinpen-precision-kit']);
  // A part is told apart from something used up at each visit, and a model with nothing recorded says so with an empty list.
  const celluma = group(build(G.setTreatmentIntent(start(), K, 'trt:led', 'open', TODAY)), 'led').brands.flatMap(b => b.systems).find(s => s.id === 'MMV-020');
  assert.deepEqual(celluma.supplies.map(x => [x.id, x.perVisit]), [['prod:celluma-power-series-2', false], ['prod:celluma-flex-goggles', false]]);
  assert.deepEqual(need(build(buy(start(), 'chair', { product: 'MMV-027' })), 'chair').product.supplies, []);
  // No supply has a cost per treatment worked out for it.
  assert.equal(/perTreatment|costPerVisit/.test(JSON.stringify(build(p).vision)), false);
});

/* ---- 4. Switching skincare brands and removing unrelated package preferences ---- */

test('a package goes when its brand goes, and every place that showed it follows', () => {
  const offersOf = brand => K.brands.find(b => b.id === brand && b.key === 'skincare').offers.map(o => o.id);
  const script = offersOf('brand:skin-script'), face = offersOf('brand:face-reality');
  let p = G.setTreatmentIntent(start(), K, 'trt:signature', 'open', TODAY);
  p = G.setPreference(p, K, 'skin', { brands: ['brand:skin-script'], offers: [script[0], face[0]] }, TODAY);
  assert.deepEqual(p.prefer.skincare, { brands: ['brand:skin-script'], offers: [script[0]] }, 'a package of a brand she did not choose is not accepted');
  let g = build(p);
  assert.deepEqual(g.vision.pricing.items[0].picks.offers.map(o => o.id), [script[0]]);
  p = G.setPreference(p, K, 'skin', { brands: ['brand:face-reality'] }, TODAY);
  assert.deepEqual(p.prefer.skincare, { brands: ['brand:face-reality'] });
  g = build(p);
  assert.deepEqual([group(g, 'skincare').chosen, g.vision.implications.exploring], [['Face Reality'], ['Face Reality']]);
  assert.deepEqual(g.vision.pricing.items[0].picks.offers, []);
  assert.equal(group(g, 'skincare').brands.some(b => b.offers.some(o => o.selected)), false);
  // Keeping both brands keeps the package. Choosing a brand never becomes a purchase.
  p = G.setPreference(p, K, 'skin', { brands: ['brand:face-reality', 'brand:skin-script'], offers: [script[0], face[0]] }, TODAY);
  assert.deepEqual(p.prefer.skincare.offers, [script[0], face[0]]);
  assert.deepEqual([build(p).money.known, need(build(p), 'skincare').state, Object.keys(p.buy)], [0, 'open', []]);
  // A package she already ordered is a purchase, and a change of taste does not touch it.
  let q = buy(buy(p, 'skincare', { product: 'MMV-035' }), 'skincare', { status: 'ordered', paid: 250 });
  q = G.setPreference(q, K, 'skin', { brands: ['brand:face-reality'] }, TODAY);
  assert.deepEqual([q.buy.skincare.product, q.buy.skincare.paid, build(q).money.spent], ['MMV-035', 250, 250]);
});

/* ---- 5. Shared equipment used by multiple services without duplicate counting ---- */

test('equipment two services share is one need, one purchase and one amount', () => {
  let p = buy(start(), 'chair', { product: 'MMV-027' });
  let g = build(p);
  assert.ok(unique(g.shop.needs.map(n => n.id)));
  assert.deepEqual([g.shop.needs.filter(n => n.id === 'chair').length, g.money.planned, g.vision.implications.equipment.filter(t => t === 'Treatment bed').length], [1, 479, 1]);
  assert.equal(g.shop.queue.count, g.shop.needs.length, 'and every need is in the queue exactly once');
  assert.equal(moneyRows(g).filter(r => /^Treatment bed/.test(r[0])).length, 1);
  // One of the two services moves to later: still needed, still counted once.
  g = build(G.setIntent(p, K, 'micro', 'later', TODAY));
  assert.deepEqual([need(g, 'chair').state, g.money.planned, need(g, 'chair').waitsFor], ['researching', 479, []]);
  // Both move: it waits, for both, and is counted nowhere.
  g = build(G.setIntent(G.setIntent(p, K, 'micro', 'later', TODAY), K, 'skin', 'later', TODAY));
  assert.deepEqual([need(g, 'chair').state, g.money.planned, need(g, 'chair').waitsFor], ['waits', 0, ['skin', 'micro']]);
  // A facial that uses a machine and a second facial that uses the same one bring it forward once.
  let h = G.setTreatmentIntent(G.setTreatmentIntent(start(), K, 'trt:hydro', 'open', TODAY), K, 'trt:signature', 'open', TODAY);
  g = build(h);
  assert.deepEqual([g.shop.needs.filter(n => n.id === 'hydro').length, g.vision.implications.broughtForward], [1, ['Hydro facial system']]);
});

/* ---- 6. Changing preferences after an order has been placed ---- */

test('a change of mind after an order leaves the order alone and says so', () => {
  let p = G.setPreference(start(), K, 'micro-device', { systems: ['MMV-026'] }, TODAY);
  p = buy(buy(p, 'micro-device', { product: 'MMV-026' }), 'micro-device', { status: 'ordered', paid: 4200, ref: 'PO-7' });
  const order = clone(p.buy['micro-device']);
  assert.deepEqual([build(p).conflicts, group(build(p), 'micro-device').committed], [[], { status: 'ordered', name: 'Crown Aesthetics SkinPen Precision', product: 'MMV-026' }]);

  // She now prefers another model.
  p = G.setPreference(p, K, 'micro-device', { systems: ['MMV-079'] }, TODAY);
  let g = build(p);
  assert.deepEqual(p.buy['micro-device'], order, 'the order is untouched');
  assert.deepEqual([g.money.spent, need(g, 'micro-device').state], [4200, 'ordered']);
  assert.deepEqual(g.conflicts.map(c => [c.kind, c.need]), [['prefers-another', 'micro-device']]);
  assert.equal(g.conflicts[0].text, 'You ordered the Crown Aesthetics SkinPen Precision. Your vision now names the Candela Exceed. The order stands until you change it.');
  assert.deepEqual(group(g, 'micro-device').conflicts, g.conflicts, 'My Vision shows the same thing beside that choice');
  assert.deepEqual([where(g, 'micro-device'), g.shop.queue.groups.review[0].why], ['review', g.conflicts[0].text]);
  assert.deepEqual(svc(g, 'micro').picks.systems.map(s => s.id), ['MMV-079'], 'her vision still shows what she is drawn to');
  // She says she already owns one.
  p = G.setPreference(p, K, 'micro-device', { owned: true }, TODAY);
  g = build(p);
  assert.deepEqual([p.buy['micro-device'], g.money.spent], [order, 4200]);
  assert.deepEqual(g.conflicts.map(c => c.kind), ['prefers-another', 'said-owned']);
  // Going back to the model she ordered clears it.
  p = G.setPreference(p, K, 'micro-device', { systems: ['MMV-026'], owned: false }, TODAY);
  assert.deepEqual(build(p).conflicts, []);

  // The same in her journey: a different choice after an order does not rewrite the order.
  let q = buy(buy(start(), 'chair', { product: 'MMV-027' }), 'chair', { status: 'ordered', paid: 598 });
  const other = K.decisions.find(d => d.id === 'dec:bed').options.find(o => o.product && o.product !== 'MMV-027');
  q = G.choose(q, K, 'dec:bed', other.id, TODAY);
  g = build(q);
  assert.deepEqual([q.buy.chair.product, g.money.spent, g.conflicts.map(c => c.kind)], ['MMV-027', 598, ['decision-differs']]);
  q = G.choose(q, K, 'dec:bed', 'owned', TODAY);
  assert.deepEqual([q.buy.chair.status, build(q).conflicts.map(c => c.kind)], ['ordered', ['decision-differs']]);
  // No conflict uses a word we never say, and none uses a long dash.
  assert.equal(/complian|approved|certified|cleared|—/i.test(JSON.stringify([g.conflicts, build(p).conflicts])), false);
});

test('a price she plans to charge follows her through every change, and is never written for her', () => {
  let p = G.setTreatmentIntent(start(), K, 'trt:signature', 'open', TODAY);
  assert.deepEqual([build(p).vision.pricing.set, build(p).vision.pricing.items.find(x => x.key === 'trt:signature').amount], [0, null]);
  p = G.setPrice(p, K, 'trt:signature', { amount: 125, minutes: 60 }, TODAY);
  let g = build(p);
  assert.deepEqual(g.vision.pricing.items.find(x => x.key === 'trt:signature').amount, 125);
  p = G.setPrice(p, K, 'trt:signature', { amount: 140 }, TODAY);
  assert.deepEqual([build(p).vision.pricing.items.find(x => x.key === 'trt:signature').amount, build(p).vision.pricing.items.find(x => x.key === 'trt:signature').minutes], [140, 60]);
  // Moving the treatment to later takes it off what she opens with. Her number waits with it.
  g = build(G.setTreatmentIntent(p, K, 'trt:signature', 'later', TODAY));
  assert.equal(g.vision.pricing.items.some(x => x.key === 'trt:signature'), false);
  assert.equal(svc(g, 'skin').treatments.find(t => t.id === 'trt:signature').price.amount, 140);
  // Her price is her own number: it adds nothing to what she owes or has spent.
  assert.deepEqual(build(p).money, build(G.setPrice(p, K, 'trt:signature', null, TODAY)).money);
});

/* ---- 7. Updating research without rewriting historical purchases ---- */

test('new research changes what is still open and never what she already did', () => {
  let p = start();
  p = buy(p, 'light', { product: 'MMV-064' });                                                   // planned at the listed price
  p = buy(buy(p, 'chair', { product: 'MMV-027' }), 'chair', { status: 'ordered' });                // ordered at the listed price, no amount written
  p = buy(buy(p, 'stool', { product: 'MMV-066' }), 'stool', { status: 'received', paid: 110 });    // paid
  p = buy(p, 'trolley', { product: 'MMV-070', quote: 95 });                                        // quoted
  p = G.setPrice(G.setTreatmentIntent(p, K, 'trt:signature', 'open', TODAY), K, 'trt:signature', { amount: 125 }, TODAY);
  const before = build(p), listed = id => K.catalog.records.find(r => r.id === id).upfront;
  assert.deepEqual([p.buy.chair.listed, need(before, 'chair').cost], [listed('MMV-027'), { kind: 'listed-paid', value: listed('MMV-027'), monthly: 0, promo: null, stale: false, checkedOn: TODAY }]);
  assert.equal(p.buy.light.listed, undefined, 'a price is only written down when she orders');

  // A later library: every price doubled, one menu price gone, one product renamed.
  const K2 = clone(K);
  K2.catalog.records.forEach(r => { ['upfront', 'regular', 'monthly'].forEach(f => { if (typeof r[f] === 'number') r[f] *= 2; }); r.checkedOn = '2027-01-15'; });
  K2.catalog.records.find(r => r.id === 'MMV-066').product = 'Renamed stool';
  K2.menuPrices = K2.menuPrices.filter(e => e.treatment !== 'trt:signature');
  const saved = JSON.stringify(p), after = build(p, { k: K2, on: '2027-01-16' });
  assert.equal(JSON.stringify(p), saved, 'building never writes to her plan');
  assert.deepEqual([need(after, 'chair').cost.value, need(after, 'stool').cost.value, need(after, 'trolley').cost.value], [listed('MMV-027'), 110, 95], 'her order, her payment and her quote are what they were');
  assert.deepEqual([after.money.spent, after.money.quoted], [before.money.spent, before.money.quoted]);
  assert.equal(need(after, 'light').cost.value, listed('MMV-064') * 2, 'what she has not bought yet follows the new price');
  assert.equal(after.money.planned, before.money.planned * 2);
  assert.equal(need(after, 'stool').name.endsWith('Renamed stool'), true, 'a corrected name shows, and the amount beside it is still hers');
  assert.equal(svc(after, 'skin').treatments.find(t => t.id === 'trt:signature').price.amount, 125, 'her own price does not move with other practices\' menus');
  assert.deepEqual(svc(after, 'skin').treatments.find(t => t.id === 'trt:signature').examples, []);
  assert.deepEqual(after.log, before.log, 'and her history is the same history');
});

test('money spent on something our research no longer lists is still her money', () => {
  let p = buy(buy(start(), 'chair', { product: 'MMV-027' }), 'chair', { status: 'received', paid: 598, ref: 'A-1' });
  p = buy(p, 'light', { product: 'MMV-064' });
  const K2 = clone(K); K2.needs = K2.needs.filter(n => n.id !== 'chair' && n.id !== 'light');
  const g = build(p, { k: K2 }), kept = need(g, 'chair');
  assert.deepEqual([g.money.spent, g.money.history.map(n => n.id), kept.retired, kept.state, kept.buy.paid, kept.name], [598, ['chair'], true, 'dropped', 598, 'SkinAct Elegance manual']);
  assert.equal(need(g, 'light'), undefined, 'something she only planned leaves with the research, since nothing was spent');
  assert.equal(where(g, 'chair'), '', 'it is history, not something to do');
  assert.equal(g.shop.groups.some(x => x.needs.some(n => n.id === 'chair')), false);
  // A product record that is gone leaves the amount and loses only the name.
  const K3 = clone(K); K3.catalog.records = K3.catalog.records.filter(r => r.id !== 'MMV-027');
  const h = build(p, { k: K3 });
  assert.deepEqual([h.money.spent, need(h, 'chair').state, need(h, 'chair').name, need(h, 'chair').product], [598, 'received', '', null]);
});

test('a price read more than a month ago is still shown, with its date, and marked to check again', () => {
  let p = G.setTreatmentIntent(start(), K, 'trt:signature', 'open', TODAY);
  p = G.setPreference(p, K, 'trt:signature', { brands: ['brand:skin-script'], offers: [K.brands.find(b => b.id === 'brand:skin-script').offers[0].id] }, TODAY);
  p = G.setPreference(p, K, 'micro-device', { systems: ['MMV-026'] }, TODAY);
  const flags = g => { const sk = group(g, 'skincare').brands.find(b => b.id === 'brand:skin-script'), sys = group(g, 'micro-device').brands.flatMap(b => b.systems).find(s => s.id === 'MMV-026'); return [sk.stale, sk.offers[0].stale, sys.price.stale, sys.supplies[0].stale]; };
  assert.deepEqual(flags(build(p)), [false, false, false, false]);
  const later = build(p, { on: '2027-02-01' });
  assert.deepEqual(flags(later), [true, true, true, true]);
  // What she chose is kept, and still named, with the day it was read.
  assert.deepEqual([svc(later, 'micro').picks.systems.map(s => s.id), svc(later, 'skin').treatments.find(t => t.id === 'trt:signature').picks.offers.length === 1, group(later, 'skincare').brands.find(b => b.id === 'brand:skin-script').offers[0].checkedOn], [['MMV-026'], true, '2026-11-30']);
  assert.deepEqual(later.conflicts, []);
});

const EXPLORE = ['trt:microdermabrasion', 'trt:ipl', 'trt:laser-hair-removal', 'trt:laser-resurfacing', 'trt:muscle-stimulation'];

test('a treatment we list only to explore asks her to buy nothing and suggests no price (the knowledge before library 10)', () => {
  const K = beforeResearch(KR);
  const start = () => { let p = G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY); for (const s of ['skin', 'micro']) p = G.setIntent(p, K, s, 'open', TODAY); return p; };
  const build = (p, o = {}) => G.build({ answers: o.a || answers(), progress: p, knowledge: K, asOf: o.on || TODAY });
  EXPLORE.forEach(id => { const t = K.treatments.find(x => x.id === id); assert.ok(t, id); assert.equal(t.need, undefined, id + ' brings no purchase'); assert.match(t.note, /Confirm license scope/); });
  const shape = g => [g.shop.needs.map(n => [n.id, n.state, n.tier, n.promoted].join(':')), g.money.planned, g.money.quoted, g.money.spent, g.money.monthlyPlan, g.money.unchosen.map(n => n.id), g.money.unpriced.map(n => n.id), g.comply.map(c => c.id)];
  const before = build(start());
  let p = start(); EXPLORE.forEach(id => { p = G.setTreatmentIntent(p, K, id, 'open', TODAY); });
  const after = build(p);
  assert.deepEqual(shape(after), shape(before), 'opening with all five adds nothing to her list, her money or her checks');
  assert.deepEqual(['devices', 'body'].map(id => [svc(after, id).intent, svc(after, id).confirmation, svc(after, id).treatments.filter(t => t.intent === 'open').map(t => t.id)]),
    [['open', 'unresearched', ['trt:ipl', 'trt:laser-hair-removal', 'trt:laser-resurfacing']], ['open', 'unresearched', ['trt:muscle-stimulation']]], 'they are in her vision, and still marked as not researched');
  const cards = after.vision.services.flatMap(s => s.treatments).filter(t => EXPLORE.includes(t.id));
  assert.deepEqual(cards.map(t => [t.bringsNeed, t.examples.some(e => e.suggested !== null || e.low !== null), t.price]), EXPLORE.map(() => ['', false, null]), 'no machine, no range, no price written for her');
  assert.ok(cards.every(t => t.examples.length > 0 && t.examples.every(e => e.items.every(i => /^https:\/\//.test(i.source) && i.checkedOn === '2026-11-30'))), 'each shows what practices publish, with its page and the day it was read');
});

test('since library 10 each of those treatments brings its own researched purchase, and nothing is counted until she chooses', () => {
  const NEEDS = { 'trt:microdermabrasion': 'microderm-device', 'trt:ipl': 'ipl-device', 'trt:laser-hair-removal': 'laser-hair', 'trt:laser-resurfacing': 'resurfacing-laser', 'trt:muscle-stimulation': 'muscle-device' };
  assert.deepEqual(EXPLORE.map(id => K.treatments.find(t => t.id === id).need), EXPLORE.map(id => NEEDS[id]));
  const before = build(start());
  let p = start(); EXPLORE.forEach(id => { p = G.setTreatmentIntent(p, K, id, 'open', TODAY); });
  const after = build(p);
  assert.deepEqual(Object.values(NEEDS).map(id => { const n = after.shop.needs.find(x => x.id === id); return [id, n.tier, n.promoted, n.state]; }), Object.values(NEEDS).map(id => [id, 'essential', true, 'open']), 'each machine comes forward, to be chosen');
  assert.deepEqual([after.money.planned, after.money.quoted, after.money.spent], [before.money.planned, before.money.quoted, before.money.spent], 'and costs nothing until she chooses one');
  // No machine is offered for a treatment it does not do.
  const offered = id => after.shop.needs.find(x => x.id === id).products.map(x => x.id);
  assert.ok(!offered('ipl-device').some(id => ['MMV-084', 'MMV-085', 'MMV-086'].includes(id)), 'a hair removal laser is not offered as an IPL');
  assert.ok(!offered('laser-hair').includes('MMV-023'), 'an IPL is not offered as a hair removal laser');
  assert.deepEqual(offered('resurfacing-laser'), ['MMV-025']);
  // One platform that does two: choosing it for one covers the other, by name, for her to confirm.
  const duo = build(G.setBuy(p, K, 'laser-hair', { product: 'MMV-024' }, TODAY)), ipl = duo.shop.needs.find(x => x.id === 'ipl-device');
  assert.equal(ipl.coveredBy, 'Zemits DuoCratus Pro diode laser + IPL');
  assert.ok(!duo.money.unchosen.some(n => n.id === 'ipl-device') && !duo.money.unchecked.some(n => n.id === 'ipl-device'), 'and it is not asked for again in her money');
  assert.equal(duo.money.planned - after.money.planned, 29900, 'the platform is counted once');
});

test('a price she set for a whole service stands when we later list treatments under it', () => {
  const earlier = clone(K); earlier.treatments = earlier.treatments.filter(t => !EXPLORE.includes(t.id)); earlier.menuPrices = earlier.menuPrices.filter(e => !EXPLORE.includes(e.treatment));
  let p = G.setIntent(start(), earlier, 'devices', 'open', TODAY); p = G.setPrice(p, earlier, 'devices', { amount: 400, minutes: 45 }, TODAY); p = G.saveVision(p, earlier, TODAY);
  const was = build(p, { k: earlier }), now = build(p), saved = clone(p);
  const read = g => [svc(g, 'devices').intent, svc(g, 'devices').price, g.vision.pricing.items.filter(x => x.service === 'devices').map(x => [x.key, x.amount, x.minutes]), g.vision.pricing.set, g.vision.saved, g.shop.needs.map(n => n.id + ':' + n.state), g.money.planned];
  assert.deepEqual(read(now), read(was));
  assert.deepEqual(read(now).slice(1, 3), [{ amount: 400, minutes: 45, setOn: TODAY }, [['devices', 400, 45]]]);
  assert.deepEqual(p, saved, 'reading it changes nothing');
  assert.deepEqual([svc(was, 'devices').treatments.length, svc(now, 'devices').treatments.map(t => t.selected)], [0, [false, false, false]], 'the new choices are offered, none is ticked for her');
});

/* ---- 8. Reopening any milestone and receiving the current business state ---- */

test('every part of the app reads the same plan, in whatever order she worked', () => {
  // The same choices made in two different orders, one of them starting at the far end of the journey.
  const acts = [
    p => G.setTreatmentIntent(p, K, 'trt:signature', 'open', TODAY), p => G.setPreference(p, K, 'skin', { brands: ['brand:skin-script'] }, TODAY),
    p => buy(p, 'chair', { product: 'MMV-027', quote: 650 }), p => G.choose(p, K, 'dec:email', 'google', TODAY), p => G.setComply(p, K, 'comp:license', 'onfile', '2027-06-30'),
    p => G.setPrice(p, K, 'trt:signature', { amount: 125 }, TODAY), p => G.setPreference(p, K, 'micro-device', { systems: ['MMV-079'] }, TODAY), p => G.setCapital(p, 15000),
    p => G.setSpace(p, 's1', { rent: '1200', use: 'yes' }), p => G.setIntent(p, K, 'micro', 'considering', TODAY)];
  const run = order => order.reduce((p, i) => acts[i](p), start());
  const a = run([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), b = run([9, 8, 7, 6, 5, 4, 3, 2, 1, 0]), c = run([4, 2, 8, 0, 6, 9, 3, 1, 7, 5]);
  const view = p => { const g = build(p); delete g.log; return g; };
  assert.deepEqual(view(b), view(a));
  assert.deepEqual(view(c), view(a));
  // A milestone that is locked on the road still accepts what she records in it, and shows it.
  const g0 = build(start()), locked = g0.areas.find(x => x.locked);
  assert.ok(locked, 'there is a locked milestone to try');
  let p = buy(start(), 'skincare', { product: 'MMV-035', quote: 650 });
  assert.equal(need(build(p), 'skincare').cost.value, 650);
  p = G.openArea(p, K, locked.id, TODAY);
  assert.equal(build(p).areas.find(x => x.id === locked.id).locked, false, 'she can enter it directly');
  // Reading twice gives the same thing, and reading never changes what is saved.
  const saved = JSON.stringify(p);
  assert.deepEqual(build(p), build(p));
  assert.equal(JSON.stringify(p), saved);
  // What one screen wrote, every other reads: the purchase is in the journey step, the queue, the money and the guide.
  const g = build(p), quoteStep = steps(g).find(s => s.assist && s.assist.need === 'skincare' && s.assist.stage === 'quote');
  assert.deepEqual([quoteStep ? quoteStep.done : null, where(g, 'skincare'), g.money.quoted, moneyRows(g).find(r => r[0].startsWith(need(g, 'skincare').title))[1]], [true, 'planned', 650, '$650']);
});

test('a candle she lit stays lit on the record, and says when it needs another look', () => {
  // Her vision: saved once, revised later, never unsaved.
  let p = G.saveVision(G.setTreatmentIntent(start(), K, 'trt:signature', 'open', TODAY), K, TODAY, 'know');
  assert.deepEqual([build(p).vision.saved, build(p).vision.savedOn, build(p).vision.revisedOn], [true, TODAY, '']);
  p = G.setTreatmentIntent(p, K, 'trt:hydro', 'open', '2026-12-09');
  let g = build(p, { on: '2026-12-09' });
  assert.deepEqual([g.vision.saved, g.vision.savedOn, g.vision.revisedOn, g.menu.done], [true, TODAY, '2026-12-09', true]);
  p = G.setIntent(p, K, 'skin', 'remove', '2026-12-10');
  assert.equal(build(p, { on: '2026-12-10' }).vision.savedOn, TODAY, 'even taking a service away does not unsave it');
  // A milestone: finished, lit, then given new work by a change elsewhere.
  let q = G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY);
  q = G.setIntent(q, K, 'skin', 'open', TODAY);
  const skinOnly = answers(['skin']);
  let room = build(q, { a: skinOnly }).areas.find(x => x.id === 'room');
  room.decisions.forEach(d => { q = G.choose(q, K, d.id, 'owned' === d.options[0].id ? 'owned' : d.options.find(o => o.owns) ? d.options.find(o => o.owns).id : d.options[0].id, TODAY); });
  for (let i = 0; i < 6; i++) build(q, { a: skinOnly }).areas.find(x => x.id === 'room').steps.filter(s => !s.done && !s.canWait).forEach(s => {
    if (s.assist && s.assist.stage) q = G.setBuy(q, K, s.assist.need, { status: 'owned' }, TODAY);
    q = G.setStep(q, K, s.id, true, TODAY);
  });
  room = build(q, { a: skinOnly }).areas.find(x => x.id === 'room');
  assert.equal(room.done, true, 'the room milestone can be finished');
  q = G.markLit(q, K, 'room', TODAY);
  assert.deepEqual([build(q, { a: skinOnly }).areas.find(x => x.id === 'room').litOn, build(q, { a: skinOnly }).areas.find(x => x.id === 'room').review], [TODAY, false]);
  // She adds microneedling in her vision: the room has new work.
  q = G.setIntent(q, K, 'micro', 'open', '2026-12-12');
  room = build(q, { a: skinOnly, on: '2026-12-12' }).areas.find(x => x.id === 'room');
  assert.deepEqual([room.done, room.litOn, room.review], [false, TODAY, true], 'completed on that day, and asking for another look now');
  assert.deepEqual(room.steps.filter(s => !s.done).map(s => s.id), ['step:room-device'], 'for exactly the work her change added');
  assert.equal(q.lit.room, TODAY, 'the day she lit it is never erased');
});

/* ---- 9. Repeated actions without duplicate purchases or requirements ---- */

test('doing the same thing twice is the same as doing it once', () => {
  const acts = {
    'set a service': p => G.setIntent(p, K, 'micro', 'later', TODAY),
    'tick a treatment': p => G.setTreatmentIntent(p, K, 'trt:hydro', 'open', TODAY),
    'choose a brand': p => G.setPreference(p, K, 'skin', { brands: ['brand:skin-script'] }, TODAY),
    'name a model she owns': p => G.setPreference(p, K, 'micro-device', { systems: ['MMV-026'], owned: true }, TODAY),
    'set a price': p => G.setPrice(p, K, 'trt:hydro', { amount: 150, minutes: 60 }, TODAY),
    'record a quote': p => buy(p, 'chair', { product: 'MMV-027', quote: 500 }),
    'place an order': p => buy(buy(p, 'chair', { product: 'MMV-027' }), 'chair', { status: 'ordered', paid: 500 }),
    'order at the listed price': p => buy(buy(p, 'light', { product: 'MMV-064' }), 'light', { status: 'ordered' }),
    'receive it': p => buy(buy(p, 'stool', { product: 'MMV-066' }), 'stool', { status: 'received', paid: 110 }),
    'apply a kit': p => G.applyKit(p, K, K.kits[0].id, TODAY),
    'save her vision': p => G.saveVision(p, K, TODAY, 'know'),
    'decide in her journey': p => G.choose(p, K, 'dec:bed', 'owned', TODAY),
    'weigh an option': p => G.setCandidate(p, K, 'chair', 'MMV-028', { quote: 600 }, TODAY),
    'put something on file': p => G.setComply(p, K, 'comp:license', 'onfile', '2027-06-30'),
    'tick a step': p => G.setStep(p, K, K.steps[0].id, true, TODAY),
    'light a candle': p => G.markLit(p, K, 'digital', TODAY),
    'remove a service': p => G.setIntent(p, K, 'micro', 'remove', TODAY)
  };
  for (const [name, act] of Object.entries(acts)) {
    const once = act(start()), twice = act(once);
    assert.deepEqual(twice, once, name + ': her saved plan is the same, history included');
    assert.deepEqual(build(twice), build(once), name);
  }
  // After everything, three times over, nothing is listed twice anywhere.
  let p = start();
  for (let round = 0; round < 3; round++) for (const act of Object.values(acts)) p = act(p);
  const g = build(p), all = steps(g).map(s => s.id);
  assert.ok(unique(g.shop.needs.map(n => n.id)) && unique(all) && unique(g.comply.map(c => c.id)) && unique(g.areas.flatMap(a => a.decisions).map(d => d.id)));
  assert.ok(unique(g.money.lines.concat(g.money.history).map(n => n.id)), 'no purchase is counted twice');
  assert.deepEqual([g.money.spent, Object.keys(p.buy).sort()], [500 + K.catalog.records.find(r => r.id === 'MMV-064').upfront + 110, ['chair', 'light', 'micro-device', 'stool']]);
  assert.ok(unique(g.vision.services.flatMap(s => s.treatments.filter(t => t.selected).map(t => t.id))));
  assert.equal(g.shop.queue.count, g.shop.needs.filter(n => n.state !== 'dropped').length);
});

/* ---- 10. Older saved plans continuing to work after knowledge and schema changes ---- */

test('a plan saved by the published app reads the same in today\'s engine', () => {
  assert.deepEqual([OLD.madeWith.engine, OLD.madeWith.tag], ['1.2.0', 'published-app-2026-11-30']);
  assert.notEqual(OLD.madeWith.knowledge, K.id, 'the knowledge has moved on since');
  const g = G.build({ answers: OLD.answers, progress: OLD.progress, knowledge: K, asOf: OLD.asOf }), said = OLD.said;
  const read = G.normalize(OLD.progress);
  for (const key of Object.keys(OLD.progress)) assert.deepEqual(read[key], OLD.progress[key], key + ': nothing she saved is dropped or reshaped on reading');
  assert.deepEqual([read.prefer, read.prices, read.vision], [{}, {}, {}], 'and what did not exist then starts empty');
  // Every purchase is in the state it was in, counting what it counted.
  for (const [id, was] of Object.entries(said.needs)) assert.deepEqual([id, need(g, id).state, need(g, id).cost.kind, need(g, id).cost.value], [id, was.state, was.cost, was.value]);
  assert.deepEqual({ spent: g.money.spent, quoted: g.money.quoted, planned: g.money.planned, known: g.money.known, left: g.money.left, monthlyPlan: g.money.monthlyPlan, spentAtList: g.money.spentAtList }, said.money);
  // Her journey, her paperwork and her menu are where she left them.
  assert.deepEqual(Object.fromEntries(g.areas.flatMap(a => a.decisions).map(d => [d.id, d.status + (d.chosen ? ':' + d.chosen.option : '')])), said.decisions);
  assert.deepEqual(steps(g).filter(s => s.done).map(s => s.id).sort(), said.doneSteps);
  assert.deepEqual(Object.fromEntries(g.comply.map(c => [c.id, c.status])), said.comply);
  assert.deepEqual([g.menu.now.map(m => m.id), g.menu.later.map(m => m.id), g.practiceName, g.openingDate], [said.opening, said.later, said.practiceName, said.openingDate]);
  assert.deepEqual(Object.fromEntries(g.areas.filter(a => a.litOn).map(a => [a.id, a.litOn])), said.litOn);
  // What is new reads as not yet answered, never as an answer.
  assert.deepEqual([g.vision.saved, g.vision.pricing.set, g.conflicts, g.vision.preferences.every(x => !x.chosen.length)], [false, 0, [], true]);
  assert.deepEqual(g.vision.services.filter(s => s.inVision).map(s => [s.id, s.intent, s.confirmation]), [['skin', 'open', 'reported'], ['micro', 'open', 'reported']]);
  // And she can carry on from there with today's actions.
  let p = G.setTreatmentIntent(OLD.progress, K, 'trt:signature', 'open', TODAY);
  p = G.saveVision(G.setPreference(p, K, 'micro-device', { systems: ['MMV-026'] }, TODAY), K, TODAY, 'know');
  const next = build(p, { a: OLD.answers });
  assert.deepEqual([next.vision.saved, next.money.spent, next.conflicts], [true, said.money.spent, []]);
});

test('a saved plan that names things today\'s knowledge does not have is read without loss or invention', () => {
  let p = buy(buy(start(), 'chair', { product: 'MMV-027' }), 'chair', { status: 'received', paid: 598 });
  const odd = clone(p);
  odd.menu.skin.treatments = ['trt:retired', 'trt:signature']; odd.menu.skin.tIntent = { 'trt:retired': 'open' };
  odd.menu.retired = { intent: 'open', added: true, place: 'now' };
  odd.prefer = { skincare: { brands: ['brand:retired', 'brand:skin-script'], offers: ['prod:retired'] }, 'trt:retired': { brands: ['brand:skin-script'], own: true }, 'micro-device': { systems: ['MMV-999'], owned: true } };
  odd.prices = { 'trt:retired': { amount: 90 }, 'trt:signature': { amount: 125 } };
  odd.decisions = { 'dec:retired': { option: 'x', date: TODAY }, 'dec:bed': { option: 'retired-option', date: TODAY } };
  odd.buy.light = { status: 'researching', product: 'MMV-999' };
  odd.compare = { chair: { 'MMV-999': { quote: 10 } } };
  odd.somethingNewer = { kept: 'for an engine that knows it' };
  const g = build(odd);
  assert.deepEqual(svc(g, 'skin').treatments.filter(t => t.selected).map(t => t.id), ['trt:signature']);
  assert.deepEqual([group(g, 'skincare').chosen, g.vision.pricing.items.map(x => [x.key, x.amount])], [['Skin Script'], [['trt:signature', 125], ['micro', null]]]);
  assert.deepEqual([g.money.spent, need(g, 'chair').state, need(g, 'chair').candidates], [598, 'received', []]);
  assert.deepEqual([need(g, 'light').state, need(g, 'light').cost.kind, need(g, 'light').name], ['researching', 'unknown', ''], 'a product we no longer list is unknown, never zero and never guessed');
  assert.equal(g.areas.flatMap(a => a.decisions).find(d => d.id === 'dec:bed').status, 'open', 'a choice that no longer exists is asked again, not assumed');
  assert.equal(g.menu.items.some(m => m.id === 'retired'), false);
  // The words she saved for things we no longer list are still in her saved plan, for the day they return.
  const kept = G.normalize(odd);
  assert.deepEqual([kept.menu.skin.treatments, kept.prices['trt:retired'], kept.decisions['dec:retired'].option], [['trt:retired', 'trt:signature'], { amount: 90 }, 'x']);
  // Garbage in a saved plan never throws and never becomes a number.
  for (const junk of [null, 'x', 42, [], { buy: 'no', menu: [1], prefer: { a: 1 }, prices: { 'trt:signature': { amount: 'free' } }, compare: 7, log: [{}], spaces: 'none', vision: [] }]) {
    const j = build(junk);
    assert.deepEqual([j.money.known, j.conflicts, j.vision.pricing.set], [0, [], 0]);
  }
});

/* ---- All derived outputs agree ---- */

test('the journey, My Vision, purchasing, money and the guide never disagree about the same plan', () => {
  const plans = {
    'just started': start(),
    'mid way': (() => { let p = buy(start(), 'chair', { product: 'MMV-027', quote: 650 }); p = buy(p, 'light', { product: 'MMV-064' }); p = buy(buy(p, 'stool', { product: 'MMV-066' }), 'stool', { status: 'received', paid: 110 }); return G.setPreference(p, K, 'micro-device', { systems: ['MMV-026'], owned: true }, TODAY); })(),
    'changed her mind': (() => { let p = buy(buy(start(), 'micro-device', { product: 'MMV-026' }), 'micro-device', { status: 'ordered', paid: 4200 }); p = buy(p, 'records', { product: 'MMV-052' }); return G.setIntent(p, K, 'micro', 'later', TODAY); })(),
    'from the published app': OLD.progress
  };
  for (const [name, p] of Object.entries(plans)) {
    const g = build(p), m = g.money, by = id => need(g, id);
    // Money is the sum of the needs, each counted once, in the bucket its own cost names.
    const sum = (list, kinds) => Math.round(list.filter(n => kinds.includes(n.cost.kind)).reduce((t, n) => t + n.cost.value, 0) * 100) / 100;
    assert.equal(m.spent, sum(m.lines.concat(m.history), ['paid', 'listed-paid']), name + ': spent');
    assert.equal(m.quoted, sum(m.lines, ['quote']), name + ': quoted');
    assert.equal(m.planned, sum(m.lines, ['listed']), name + ': planned');
    assert.equal(m.known, Math.round((m.spent + m.quoted + m.planned) * 100) / 100, name + ': known');
    // The queue holds every need once. What My Vision says she already has is what purchasing says is owned.
    assert.equal(g.shop.queue.count, g.shop.needs.filter(n => n.state !== 'dropped').length, name + ': queue');
    assert.deepEqual(g.vision.implications.alreadyHave, g.shop.needs.filter(n => n.state === 'owned').map(n => n.title), name + ': already have');
    // My Vision's money line is the money page's number.
    assert.deepEqual([g.vision.implications.money.counted, g.vision.implications.money.monthly], [m.known, m.monthlyPlan], name + ': vision money');
    // Every conflict names a need that exists and that purchasing files under review.
    g.conflicts.forEach(c => assert.deepEqual([!!by(c.need), where(g, c.need)], [true, 'review'], name + ': conflict'));
    // The guide's money page lists exactly the purchases the app counts.
    if (m.lines.length + m.history.length) assert.equal(moneyRows(g).length, m.lines.length + m.history.length, name + ': guide rows');
    // What may leave her device builds the same business, less her own words.
    const online = build(G.shareable(p));
    assert.deepEqual([online.money.known, online.shop.needs.map(n => [n.id, n.state]), online.conflicts.length], [m.known, g.shop.needs.map(n => [n.id, n.state]), g.conflicts.length], name + ': the saved copy');
  }
});

test('the day a candle was first lit never moves, however often it is lit again', () => {
  const area = K.areas[0].id;
  let p = G.markLit(start(), K, area, '2026-10-01');
  const once = clone(p);
  p = G.markLit(p, K, area, TODAY); p = G.markLit(p, K, area, '2027-03-01');
  assert.equal(p.lit[area], '2026-10-01');
  assert.deepEqual(p, once, 'lighting it again changes nothing at all');
  assert.equal(G.markLit(start(), K, 'not-an-area', TODAY).lit['not-an-area'], undefined);
});
