import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';
import { fixtures } from '../scripts/build-candle-01-fixtures.mjs';
import { beforeResearch } from './fixtures/knowledge-before-research.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const C = require('../public/companion-logic.js');
const TODAY = '2026-12-01';
const answers = (services = ['skin', 'micro'], more = {}) => ({ blocker: 'digital', stage: 'planning', services, region: 'Massachusetts', role: 'np', foundation: 'started', location: 'searching', owned: [], suppliers: 'new', digital: [], ...more });
const start = () => G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY);
const build = (p, a, k) => G.build({ answers: a || answers(), progress: p, knowledge: k || K, asOf: TODAY });
/* The knowledge as it was before every service had purchasing research (library 9), for the tests of what happens to one that has none. */
const KU = beforeResearch(K);
const svc = (g, id) => g.vision.services.find(s => s.id === id);
const need = (g, id) => g.shop.needs.find(n => n.id === id);

test('what she intends is kept apart from what is confirmed', () => {
  let p = G.setIntent(start(), K, 'micro', 'open', TODAY);
  let s = svc(build(p), 'micro');
  assert.deepEqual([s.intent, s.confirmation], ['open', 'needed'], 'in her opening vision while requirements are still open');
  p = G.setMenu(p, K, 'micro', 'scope', 'no');
  s = svc(build(p), 'micro');
  assert.deepEqual([s.intent, s.confirmation], ['open', 'outside'], 'an open question never erases what she intends');
  p = G.setMenu(p, K, 'micro', 'scope', 'yes');
  assert.equal(svc(build(p), 'micro').confirmation, 'reported', 'her own report, not a determination by us');
});

test('the three checks are optional: she can save a vision without answering any', () => {
  let p = G.setIntent(start(), K, 'skin', 'open', TODAY);
  assert.equal(build(p).vision.saved, false);
  p = G.saveVision(p, K, TODAY, 'know');
  const g = build(p);
  assert.deepEqual([g.vision.saved, g.vision.savedOn, g.vision.path, g.menu.done], [true, TODAY, 'know', true]);
  assert.equal(C.road(g).stairs[0].state, 'lit', 'saving the vision lights the first candle');
  assert.notEqual(g.next.kind, 'menu', 'the road moves on');
  assert.ok(g.vision.implications.requirementsToConfirm > 0, 'lighting the candle does not clear her requirements');
});

test('considering and later stay off her opening list and budget', () => {
  let p = G.setIntent(start(), K, 'skin', 'open', TODAY);
  p = G.setIntent(p, K, 'micro', 'considering', TODAY);
  let g = build(p);
  assert.equal(need(g, 'micro-device').state, 'waits');
  assert.ok(g.vision.implications.waiting.includes('Microneedling device'));
  assert.ok(!g.vision.implications.equipment.includes('Microneedling device'));
  assert.deepEqual(g.vision.implications.considering, ['Microneedling']);
  p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026' }, TODAY);
  assert.equal(build(p).money.unpriced.length, 0, 'a service she is only considering adds nothing to her budget');
  p = G.setIntent(p, K, 'micro', 'open', TODAY);
  g = build(p);
  assert.equal(need(g, 'micro-device').state, 'researching');
  assert.equal(g.money.unpriced.length, 1, 'opening with it brings its unknown cost back, as unknown');
});

test('shared equipment is listed once however many services use it', () => {
  const g = build(G.setIntent(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'micro', 'open', TODAY));
  assert.equal(g.shop.needs.filter(n => n.id === 'chair').length, 1);
  assert.equal(g.vision.implications.equipment.filter(t => t === 'Treatment bed').length, 1);
});

test('she can add a service the assessment did not have, and drop one it did, without rewriting her answers', () => {
  const a = answers(['skin']), before = JSON.stringify(a);
  let p = G.setIntent(start(), K, 'micro', 'open', TODAY);
  let g = build(p, a);
  assert.deepEqual(g.menu.items.map(m => m.id), ['skin', 'micro']);
  assert.deepEqual([svc(g, 'micro').fromAssessment, svc(g, 'skin').fromAssessment], [false, true]);
  p = G.setIntent(p, K, 'skin', 'remove', TODAY);
  g = build(p, a);
  assert.deepEqual(g.menu.items.map(m => m.id), ['micro']);
  assert.equal(svc(g, 'skin').inVision, false);
  assert.equal(JSON.stringify(a), before, 'her assessment answers are untouched');
  p = G.setIntent(p, K, 'skin', 'later', TODAY);
  assert.equal(svc(build(p, a), 'skin').intent, 'later', 'she can bring it back');
  assert.ok(build(p, a).log.some(e => e.kind === 'menu' && e.id === 'skin' && e.from === 'remove' && e.to === 'later'), 'changes are kept as history');
});

test('a service we have not researched is saved in her vision and produces nothing invented', () => {
  let p = G.setIntent(start(), KU, 'skin', 'open', TODAY);
  const plain = build(p, answers(['skin']), KU);
  p = G.setIntent(p, KU, 'inject', 'open', TODAY);
  p = G.setIntent(p, KU, 'peels', 'considering', TODAY);
  const g = build(p, answers(['skin']), KU);
  assert.deepEqual(g.vision.implications.unresearched, ['Chemical peels', 'Injectables']);
  assert.deepEqual([svc(g, 'inject').confirmation, svc(g, 'inject').researched], ['unresearched', false]);
  assert.deepEqual(g.shop.needs.map(n => n.id), plain.shop.needs.map(n => n.id), 'no equipment appears for it');
  // Her money is the same in every amount. The one difference: it can no longer be called complete, and it says why.
  // Since 1.7.5 it also names the service as an unknown line she can plan on. That line carries no amount.
  // Since 1.8.0 the two money pipes name it too, as one line that needs an amount. They are compared on their own below.
  const amounts = m => ({ ...m, complete: null, notResearched: null, unplanned: null, unknown: null, kinds: { ...m.kinds, unknown: null }, verified: null, setup: null, monthly: null, expenses: null, visit: null, board: null, sourced: null, review: null });
  assert.deepEqual(amounts(g.money), amounts(plain.money), 'no cost appears for it');
  const pipe = s => [s.total, s.known, s.allowances, s.paid, s.remaining];
  assert.deepEqual(pipe(g.money.setup), pipe(plain.money.setup), 'and none in her startup budget');
  // Injectables bring one more KIND of monthly cost she may add (waste pickup). It is offered, with no amount, and is in no total.
  assert.deepEqual([g.money.monthly.total, g.money.monthly.unknown], [plain.money.monthly.total, plain.money.monthly.unknown], 'and none in her monthly costs');
  assert.deepEqual(g.money.monthly.more.filter(m => !plain.money.monthly.more.some(x => x.id === m.id)).map(m => m.id), ['cost:waste', 'cost:medical-director']);
  assert.deepEqual([g.money.setup.unknown - plain.money.setup.unknown, g.money.expenses['need:plan:inject'].amount, g.money.expenses['need:plan:inject'].evidence], [1, null, 'needed'], 'one more line that needs an amount, with no amount');
  assert.deepEqual(g.shop.planning.map(n => [n.id, n.state, n.cost.kind, n.products.length, n.researched]), [['plan:peels', 'waits', 'none', 0, false], ['plan:inject', 'open', 'none', 0, false]], 'a planning line for each, with no product and no amount');
  assert.deepEqual([g.money.unplanned.map(n => n.id), g.money.kinds.unknown - plain.money.kinds.unknown], [['plan:inject'], 1], 'the one she opens with is counted as unknown, the one she is considering is not in her opening budget');
  assert.deepEqual([plain.money.notResearched, g.money.notResearched, g.money.complete], [[], ['Injectables'], false]);
  assert.equal(g.areas.reduce((n, a) => n + a.steps.length, 0), plain.areas.reduce((n, a) => n + a.steps.length, 0), 'no steps appear for it');
});

test('a treatment that needs a machine brings that machine forward only when she opens with it', () => {
  let p = G.setIntent(start(), K, 'skin', 'open', TODAY);
  assert.equal(need(build(p), 'hydro').tier, 'later');
  p = G.setTreatments(p, K, 'skin', ['trt:signature', 'trt:hydro', 'trt:not-real'], TODAY);
  let g = build(p);
  assert.deepEqual(svc(g, 'skin').treatments.filter(t => t.selected).map(t => t.id), ['trt:signature', 'trt:hydro']);
  assert.deepEqual([need(g, 'hydro').tier, need(g, 'hydro').promoted], ['essential', true]);
  assert.deepEqual(g.vision.implications.broughtForward, ['Hydro facial system']);
  assert.equal(g.money.planned, 0, 'it is on her list to choose, with no price assumed');
  g = build(G.setIntent(p, K, 'skin', 'considering', TODAY));
  assert.equal(need(g, 'hydro').promoted, false, 'not while she is only considering the service');
  assert.equal(need(build(G.setTreatments(p, K, 'skin', ['trt:signature'], TODAY)), 'hydro').tier, 'later');
  assert.equal(svc(build(p), 'skin').treatments.find(t => t.id === 'trt:dermaplaning').bringsNeed, '', 'we claim nothing for a treatment we have not researched');
});

test('a preferred system is a preference, never a purchase; one she owns is recognised', () => {
  let p = G.setIntent(start(), K, 'micro', 'open', TODAY);
  const options = svc(build(p), 'micro').system.options;
  assert.deepEqual(options.map(o => o.id), ['MMV-026', 'MMV-078', 'MMV-079', 'MMV-080', 'MMV-081']);
  assert.equal(options[0].price.kind, 'quote', 'SkinPen is priced by quote, and we say so');
  p = G.setSystem(p, K, 'micro', 'MMV-026', '', TODAY);
  let g = build(p);
  assert.equal(svc(g, 'micro').system.value, 'MMV-026');
  assert.equal(need(g, 'micro-device').state, 'open', 'no purchase was made for her');
  assert.equal(g.money.unpriced.length, 0);
  p = G.setSystem(p, K, 'micro', 'own', 'My Rejuvapen', TODAY);
  g = build(p);
  assert.equal(need(g, 'micro-device').state, 'owned');
  assert.ok(g.vision.implications.alreadyHave.includes('Microneedling device'));
  assert.deepEqual([p.prefer['micro-device'].other, G.shareable(p).prefer['micro-device'].other], ['My Rejuvapen', undefined], 'her own words stay on her device');
  p = G.setSystem(p, K, 'micro', 'later', '', TODAY);
  assert.equal(need(build(p), 'micro-device').state, 'open', 'changing her mind undoes the ownership she recorded here');
  assert.deepEqual(G.setSystem(p, K, 'micro', 'MMV-027', '', TODAY), G.normalize(p), 'a bed is not a microneedling system');
  assert.deepEqual(G.setSystem(p, K, 'skin', 'own', '', TODAY), G.normalize(p), 'facials have no single system to prefer');
});

test('an inspiration kit is an editable preset that never removes what she has', () => {
  let p = G.setIntent(start(), K, 'micro', 'open', TODAY);
  p = G.applyKit(p, K, 'kit:essential', TODAY);
  let g = build(p, answers(['micro']));
  assert.deepEqual([svc(g, 'skin').intent, svc(g, 'micro').intent], ['open', 'open']);
  assert.deepEqual(svc(g, 'skin').treatments.filter(t => t.selected).map(t => [t.id, t.intent]), [['trt:signature', 'open'], ['trt:hydrating', 'open'], ['trt:acne', 'considering']], 'the one to explore is ticked as considering');
  assert.equal(g.vision.kits.find(k => k.id === 'kit:essential').applied, true);
  p = G.setIntent(p, K, 'skin', 'later', TODAY);
  g = build(p, answers(['micro']));
  assert.deepEqual(svc(g, 'skin').treatments.filter(t => t.selected).map(t => t.intent), ['later', 'later', 'considering'], 'the facials that follow the kit move with the category');
  assert.equal(svc(g, 'skin').intent, 'considering', 'and facials stand with the one she is still considering');
  p = G.setTreatmentIntent(p, K, 'trt:acne', 'later', TODAY);
  assert.equal(svc(build(p, answers(['micro'])), 'skin').intent, 'later', 'everything a kit sets can be changed');
  g = build(G.applyKit(start(), K, 'kit:medical', TODAY), answers([]));
  assert.deepEqual(g.vision.kits.find(k => k.id === 'kit:medical').unresearched, [], 'since library 10 every service in a kit has purchasing research');
  assert.deepEqual(svc(g, 'inject').treatments.map(t => [t.name, t.intent]), [['Neurotoxin services', 'considering'], ['Dermal filler services', 'considering']]);
  assert.deepEqual(g.vision.implications.equipment, [], 'a kit of services she is considering buys nothing');
  assert.equal(g.vision.kits.length, 4);
  const bad = JSON.parse(JSON.stringify(K)); bad.kits[0].blurb = 'You are eligible to offer these.';
  assert.ok(G.validateKnowledge(bad).errors.some(e => /eligibility/.test(e)), 'a kit can never read as an eligibility statement');
});

test('revising a saved vision keeps the candle lit, the first date, and the money already spent', () => {
  const earlier = G.addDays(TODAY, -10);
  let p = G.setIntent(G.setIntent(G.begin({}, earlier), K, 'skin', 'open', earlier), K, 'micro', 'open', earlier);
  p = G.saveVision(p, K, earlier, 'know');
  p = G.setBuy(p, K, 'micro-device', { status: 'ordered', product: 'MMV-026', paid: 3200 }, earlier);
  p = G.setIntent(p, K, 'micro', 'later', TODAY);
  let g = build(p);
  assert.deepEqual([g.vision.savedOn, g.vision.revisedOn, g.menu.done], [earlier, TODAY, true]);
  assert.equal(g.money.spent, 3200);
  p = G.setIntent(p, K, 'micro', 'remove', TODAY);
  g = build(p);
  assert.equal(svc(g, 'micro').inVision, false);
  assert.equal(g.money.spent, 3200, 'removing a service never erases what she paid');
  assert.equal(g.money.history.length, 1);
});

test('plans saved before Candle 01 changed still read correctly', () => {
  let p = G.setMenu(G.setMenu(start(), K, 'skin', 'place', 'now'), K, 'micro', 'place', 'later');
  const g = build(p);
  assert.deepEqual([svc(g, 'skin').intent, svc(g, 'micro').intent, g.menu.done, g.vision.saved], ['open', 'later', true, false]);
  const untouched = build(start());
  assert.deepEqual([svc(untouched, 'skin').intent, svc(untouched, 'skin').chosen, untouched.menu.done], ['open', false, false], 'an assessment selection is a default until she touches it');
});

test('invalid input changes nothing', () => {
  const p = G.setIntent(start(), K, 'skin', 'open', TODAY), same = JSON.stringify(G.normalize(p));
  [G.setIntent(p, K, 'surgery', 'open', TODAY), G.setIntent(p, K, 'skin', 'definitely', TODAY), G.setTreatments(p, K, 'surgery', ['trt:hydro'], TODAY), G.applyKit(p, K, 'kit:none', TODAY), G.saveVision(p, K, 'tomorrow')].forEach(out => assert.equal(JSON.stringify(out), same));
  assert.deepEqual(G.normalize({ menu: { skin: { intent: 'maybe', treatments: ['<b>', 'trt:hydro', 'trt:hydro'], system: 'DROP TABLE', systemName: 'x' } }, vision: { savedOn: 'soon', kit: 'Bad Kit', path: 'sideways' } }).menu, { skin: { treatments: ['trt:hydro'] } });
  assert.deepEqual(G.normalize({ vision: { savedOn: 'soon', kit: 'Bad Kit', path: 'sideways' } }).vision, {});
});

test('her vision survives the server, without her own words', () => {
  let p = G.setIntent(G.setIntent(start(), K, 'skin', 'open', TODAY), K, 'micro', 'considering', TODAY);
  p = G.setTreatments(p, K, 'skin', ['trt:signature'], TODAY);
  p = G.setSystem(p, K, 'micro', 'other', 'A pen my trainer Priya recommended', TODAY);
  p = G.saveVision(G.applyKit(p, K, 'kit:advanced', TODAY), K, TODAY, 'discover');
  const kept = cleanSnapshot({ answers: { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: G.shareable(p) } }).work.guide;
  assert.deepEqual([kept.menu.skin.intent, kept.menu.micro.intent, kept.prefer], ['open', 'considering', {}], 'her own words were the whole preference, so none of it travels');
  assert.deepEqual([kept.menu.skin.treatments, kept.menu.skin.tIntent], [['trt:signature', 'trt:hydrating', 'trt:hydro'], { 'trt:hydro': 'considering' }]);
  assert.deepEqual(kept.vision, { savedOn: TODAY, kit: 'kit:advanced', path: 'discover' });
  assert.equal(JSON.stringify(kept).includes('Priya'), false);
});

test('the fixtures in the contract are exactly what the engine produces today', () => {
  const onDisk = JSON.parse(readFileSync(new URL('../docs/contracts/fixtures/candle-01.json', import.meta.url), 'utf8'));
  assert.deepEqual(onDisk, JSON.parse(JSON.stringify(fixtures())), 'run: node scripts/build-candle-01-fixtures.mjs');
  assert.deepEqual(onDisk.fixtures.map(f => f.id), ['knows', 'undecided', 'from-assessment', 'unresearched', 'revising', 'personalised']);
  assert.deepEqual([onDisk.fixtures[5].expect.pricing.set, onDisk.fixtures[5].expect.pricing.of, onDisk.fixtures[5].expect.implications.exploring], [1, 1, ['Circadia', 'Face Reality', 'A line from my training school', 'SkinPen Precision Elite']]);
  const by = id => onDisk.fixtures.find(f => f.id === id).expect;
  assert.deepEqual([by('undecided').canSave, by('undecided').inVision.length], [false, 0]);
  assert.deepEqual([by('from-assessment').saved, by('from-assessment').inVision[0].chosen, by('from-assessment').implications.alreadyHave], [false, false, ['Treatment bed']]);
  assert.deepEqual(by('unresearched').implications.unresearched, [], 'since library 10 both have purchasing research; the fixture keeps its id');
  assert.deepEqual([by('revising').implications.broughtForward, by('revising').implications.money.counted], [['Hydro facial system'], 3200]);
});
