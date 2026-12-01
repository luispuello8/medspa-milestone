// Vision guidance, engine side (founder, December 1, 2026; register E-34, E-35, E-37). Contract: docs/contracts/guidance.md.
// Ruby pictures a practice with a signature facial and laser hair removal on a $20,000 budget. These tests hold what the
// engine owes her before she saves: her machines judged against her budget, her own estimate kept as hers, Reveal that
// includes her laser, and, once the candle lights, one step drawn from what she actually chose. Nothing here suggests a
// product, and nothing turns a preference into a purchase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-01';
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, a = A) => ({ knowledge: K, asOf: D, progress: p, answers: a });
const need = (g, id) => g.shop.needs.find(n => n.id === id);

/* Ruby before her first save: the facial and the laser she pictures, a budget, nothing bought. */
function ruby(capital = 20000) {
  let p = G.begin({ openingDate: G.addDays(D, 98) }, D);
  if (capital !== null) p = G.setCapital(p, capital);
  p = G.setTreatmentIntent(G.setIntent(p, K, 'skin', 'open', D), K, 'trt:signature', 'open', D);
  p = G.setTreatmentIntent(G.setIntent(p, K, 'devices', 'open', D), K, 'trt:laser-hair-removal', 'open', D);
  return G.setPreference(p, K, 'trt:signature', { brands: ['brand:circadia'] }, D);
}

test('first pass: before she saves, the laser she pictures is on her list, judged against her budget, and in Reveal', () => {
  const p = ruby(), g = G.build(input(p));
  assert.equal(g.vision.saved, false);
  const laser = need(g, 'laser-hair');
  assert.ok(laser, 'the laser need follows her unsaved vision (E-37)');
  assert.equal(laser.tier, 'essential', 'she is opening with it');
  assert.ok(g.vision.implications.equipment.includes(laser.title), 'Reveal lists it on the first pass');
  const duo = G.fit(input(p), 'laser-hair', 'MMV-024');
  assert.deepEqual([duo.state, duo.reason, duo.amount, duo.left, duo.over], ['stretches', 'over', 29900, 20000, 9900]);
  assert.equal(G.fit(input(p), 'laser-hair', 'MMV-086').reason, 'quote', 'the Candela is by quote');
  // Exploring a model is a preference: nothing reaches her money.
  const liked = G.build(input(G.setPreference(p, K, 'trt:laser-hair-removal', { systems: ['MMV-024'] }, D)));
  assert.deepEqual([liked.money.known, liked.money.committed, liked.money.estimated, liked.money.kinds.spent], [0, 0, 0, 0]);
});

test('first pass: her own estimate for the Candela stays hers, and the supplier price stays unknown', () => {
  let p = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  const look = G.preview(input(p), q => G.setBuy(q, K, 'laser-hair', { estimate: 18000 }, D));
  assert.equal(look.after.leftAfterEstimates, 2000, 'the preview: $2,000 left after her estimates');
  p = G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D);
  const g = G.build(input(p)), laser = need(g, 'laser-hair');
  assert.deepEqual([laser.cost.kind, laser.cost.value], ['estimate', 18000]);
  assert.equal(laser.product, null, 'no supplier price, no product bought');
  assert.deepEqual([g.money.estimated, g.money.known, g.money.quoted, g.money.left, g.money.leftAfterEstimates], [18000, 0, 0, 20000, 2000]);
  assert.deepEqual(p.prefer['laser-hair'].systems, ['MMV-086'], 'her preference (kept on the need her treatment shares) is a separate fact from her estimate');
});

test('first pass: previewing laser hair removal for later shows what changes and saves nothing; doing it keeps her preference and estimate', () => {
  let p = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  p = G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D);
  const before = JSON.stringify(p);
  const later = q => G.setTreatmentIntent(q, K, 'trt:laser-hair-removal', 'later', D);
  const look = G.preview(input(p), later);
  assert.equal(look.before.leftAfterEstimates, 2000);
  assert.equal(look.after.leftAfterEstimates, 20000, 'her estimate no longer counts against opening');
  assert.equal(JSON.stringify(p), before, 'a preview, then Cancel, leaves her plan as it was');
  const moved = later(p), g = G.build(input(moved));
  assert.notEqual(need(g, 'laser-hair').tier === 'essential' && need(g, 'laser-hair').state === 'open', true, 'the laser waits');
  assert.deepEqual(moved.prefer['laser-hair'].systems, ['MMV-086']);
  assert.equal(moved.buy['laser-hair'].estimate, 18000, 'her estimate is kept for later');
});

test('a service she sets to later before her first save waits at once (E-37)', () => {
  // In Imagine she sets the treatment itself to later; a treatment she set keeps its own intent over the category's.
  const p = G.setTreatmentIntent(ruby(), K, 'trt:laser-hair-removal', 'later', D), g = G.build(input(p));
  assert.equal(g.vision.saved, false);
  assert.ok(!g.menu.now.some(s => s.id === 'devices'));
  assert.ok(!g.vision.implications.equipment.includes('Hair removal laser'), 'not in her opening equipment');
  const taken = G.build(input(G.setIntent(ruby(), K, 'devices', 'remove', D)));
  assert.equal(need(taken, 'laser-hair'), undefined, 'taken off her menu, gone from her list');
});

test('what she already has stands whatever her unsaved menu says: an order, a payment and a quote', () => {
  let p = G.setBuy(ruby(), K, 'laser-hair', { status: 'ordered', product: 'MMV-084', paid: 5000 }, D);
  p = G.setBuy(p, K, 'hydro', { quote: 4200 }, D);
  const before = JSON.stringify(p.buy);
  const aside = G.setIntent(G.setIntent(p, K, 'devices', 'remove', D), K, 'skin', 'later', D), g = G.build(input(aside));
  assert.ok(need(g, 'laser-hair'), 'an order keeps its need on her list');
  assert.equal(g.money.kinds.spent, 5000, 'her payment still counts');
  assert.equal(JSON.stringify(aside.buy), before, 'orders, payments and quotes are untouched');
  // The same plan saved, then revised before saving again: still standing.
  const saved = G.setIntent(G.saveVision(p, K, D), K, 'devices', 'remove', G.addDays(D, 1));
  assert.equal(G.build(input(saved)).money.kinds.spent, 5000);
});

test('attention: licensing first and never optional, then her quote; facts only, with stable ids', () => {
  let p = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  p = G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D);
  const list = G.attention(input(p));
  assert.deepEqual(list.map(x => x.id), ['scope-unconfirmed:skin', 'scope-unconfirmed:devices', 'quote-needed:laser-hair:MMV-086', 'unpriced']);
  const [scope, , quote] = list;
  assert.deepEqual([scope.kind, scope.severity, scope.mustShow, scope.area], ['warning', 'critical', true, 'vision']);
  assert.deepEqual([quote.kind, quote.severity, quote.mustShow], ['nudge', 'informational', false]);
  assert.deepEqual(quote.facts, { need: 'laser-hair', title: 'Hair removal laser', product: 'MMV-086', vendor: 'Candela', name: 'GentleMax Pro Plus', estimate: 18000 });
  assert.deepEqual(quote.resolve, { action: 'quote', need: 'laser-hair', product: 'MMV-086' });
  for (const x of list) for (const f of ['id', 'kind', 'severity', 'mustShow', 'area', 'reason', 'subject', 'context', 'resolve', 'facts', 'since']) assert.ok(f in x, x.id + ' has ' + f);
  assert.ok(list.every(x => typeof x.facts === 'object' && !Object.values(x.facts).some(v => typeof v === 'string' && v.split(' ').length > 6)), 'no sentences: the words are ChatGPT\'s');
  assert.deepEqual(G.attention(input(p)).map(x => x.id), list.map(x => x.id), 'the same situation, the same ids');
});

test('attention: a model past her budget, a shortfall, no budget and an expired quote are different reasons', () => {
  const duo = G.attention(input(G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-024'] }, D))).find(x => x.reason === 'model-stretches');
  assert.deepEqual([duo.facts.amount, duo.facts.left, duo.facts.over, duo.severity, duo.mustShow], [29900, 20000, 9900, 'caution', false]);
  const short = G.attention(input(G.setBuy(ruby(), K, 'laser-hair', { estimate: 25000 }, D))).find(x => x.reason === 'budget-shortfall');
  assert.deepEqual([short.mustShow, short.facts.overWithEstimates, short.area], [true, 5000, '']);
  const none = G.attention(input(ruby(null)));
  assert.ok(none.some(x => x.id === 'no-budget'), 'with no budget, an invitation to set one');
  assert.ok(!none.some(x => x.reason === 'model-stretches' || x.reason === 'budget-shortfall'), 'no gap is claimed without a budget');
  let q = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  q = G.setBuy(q, K, 'laser-hair', { product: 'MMV-086', quote: 21000, validUntil: '2026-11-20' }, D);
  const expired = G.attention(input(q)).find(x => x.reason === 'quote-expired');
  assert.deepEqual([expired.id, expired.since, expired.severity], ['quote-expired:laser-hair:2026-11-20', '2026-11-21', 'caution'], 'a new expiry is a new occurrence');
});

test('the candle lights: what she chose, what is still open, and one step drawn from her own choices', () => {
  let p = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  p = G.saveVision(G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D), K, D);
  const t = G.transition(input(p), 'vision');
  assert.deepEqual(t.accomplished.opening, ['Facials', 'Laser and energy treatments']);
  assert.deepEqual(t.accomplished.treatments.map(x => x.name), ['Signature facial', 'Laser hair removal']);
  assert.deepEqual(t.accomplished.preferences.map(x => x.chosen[0]), ['Circadia', 'Candela GentleMax Pro Plus']);
  assert.deepEqual([t.step.reason, t.step.facts.vendor, t.step.facts.estimate], ['quote-needed', 'Candela', 18000], 'request Candela\'s quote');
  assert.deepEqual(t.mustShow, ['scope-unconfirmed:skin', 'scope-unconfirmed:devices'], 'the licensing questions stay visible beside the celebration');
  assert.equal(t.next.id, G.build(input(p)).next.id, 'the next milestone follows her actual journey');
  assert.equal(t.advice, null, 'no advice until reviewed advice is in the knowledge');
  assert.ok(!JSON.stringify(t).match(/urgent|week|lead time|days to/i), 'no urgency or lead time: none is on record');
  // Nothing she can act on: no step is invented.
  const plain = G.transition(input(G.saveVision(G.setIntent(G.begin({ openingDate: G.addDays(D, 98) }, D), K, 'skin', 'open', D), K, D)), 'vision');
  assert.ok(plain.step === null || plain.step.reason === 'no-budget');
  assert.equal(G.transition(input(p), 'no-such-candle'), null);
});

test('attention and the transition only read: her plan is the same afterwards', () => {
  let p = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-024'] }, D);
  p = G.saveVision(G.setBuy(p, K, 'laser-hair', { estimate: 18000 }, D), K, D);
  const before = JSON.stringify(p);
  G.attention(input(p)); G.transition(input(p), 'vision'); G.transition(input(p), 'business');
  assert.equal(JSON.stringify(p), before);
});

test('the step changes with her choices, and recording the quote closes it', () => {
  const saved = p => G.transition(input(G.saveVision(p, K, D)), 'vision');
  const candela = G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-086'] }, D);
  assert.equal(saved(candela).step.id, 'quote-needed:laser-hair:MMV-086');
  // She loves the DuoCratus instead: the step is its $9,900 gap, not a quote.
  const duo = saved(G.setPreference(ruby(), K, 'trt:laser-hair-removal', { systems: ['MMV-024'] }, D)).step;
  assert.deepEqual([duo.reason, duo.facts.name, duo.facts.over], ['model-stretches', 'DuoCratus Pro diode laser + IPL', 9900]);
  // A larger budget and the Quidion Lite Pro: it fits, so nothing about the laser is asked of her.
  const fits = saved(G.setPreference(G.setCapital(ruby(), 30000), K, 'trt:laser-hair-removal', { systems: ['MMV-084'] }, D));
  assert.ok(!fits.unresolved.some(x => x.subject === 'MMV-084'));
  assert.equal(fits.step, null, 'no step is invented');
  // She records Candela's quote: the open item is gone, which is how a later to-do will know it is done.
  const quoted = G.setBuy(candela, K, 'laser-hair', { product: 'MMV-086', quote: 21000, validUntil: G.addDays(D, 30) }, D);
  assert.ok(!G.attention(input(quoted)).some(x => x.id === 'quote-needed:laser-hair:MMV-086'));
  assert.notEqual(saved(quoted).step && saved(quoted).step.id, 'quote-needed:laser-hair:MMV-086');
});
