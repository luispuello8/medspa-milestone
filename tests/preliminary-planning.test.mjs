// Candle 01, planning for what we have not researched (register E-29). Contract: docs/contracts/candle-01-preliminary-planning.md.
// The founder chose muscle stimulation and reached a dead end. These tests hold the answer: a line she can plan on,
// her own allowance kept apart from every other kind of money, a preview before she commits, and a careful hand-over
// when research arrives. Nothing here suggests a product or an amount.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { hashOf, TODAY } from './fixtures/engine-baseline-lib.mjs';
import { beforeResearch } from './fixtures/knowledge-before-research.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
/* Since library 10 every service has purchasing research. The mechanism is tested on the knowledge as it was before
   (a fixture, tests/fixtures/knowledge-before-research.mjs); the real hand-over is tested on today's knowledge, KR. */
const KR = require('../public/launch-guide-knowledge.js');
const K = beforeResearch(KR);

const A = (more = {}) => ({ blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...more });
const build = (a, p, k = K, on = TODAY) => G.build({ answers: a, progress: p, knowledge: k, asOf: on });
const begin = () => G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY);
const opened = (a, p = begin()) => { for (const s of a.services) p = G.setIntent(p, K, s, 'open', TODAY); return G.saveVision(p, K, TODAY); };
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const line = (g, id) => g.shop.planning.find(n => n.id === id);
const ids = list => list.map(x => x.id);
const MUSCLE = 'trt:muscle-stimulation', PLAN = 'plan:' + MUSCLE;
/* The six kinds, as one row. */
const six = g => [g.money.spent, g.money.quoted, g.money.planned, g.money.estimated, g.money.committed, g.money.unknown.length];
/* Her vision with muscle stimulation in it, at the intent given. */
const withMuscle = (intent, a = A(), p = opened(a)) => G.setTreatmentIntent(p, K, MUSCLE, intent, TODAY);

test('a treatment we have not researched gets a line she can plan on, and nothing is suggested', () => {
  const a = A(), before = build(a, opened(a)), g = build(a, withMuscle('open'));
  const l = line(g, PLAN);
  assert.ok(l, 'the founder\'s dead end: muscle stimulation now has a line');
  assert.deepEqual([l.plan, l.researched, l.state, l.intent, l.title, l.products, l.product, l.cost.kind, l.cost.value, l.priced, l.ownable],
    [true, false, 'open', 'open', 'Equipment and supplies for muscle stimulation', [], null, 'none', null, false, true]);
  assert.deepEqual(l.subject, { kind: 'treatment', id: MUSCLE, name: 'Muscle stimulation', service: 'body' });
  assert.match(l.why, /have not researched/);
  assert.deepEqual(ids(g.shop.needs), ids(before.shop.needs), 'no researched need is invented for it');
  assert.deepEqual([ids(g.money.unplanned), g.money.unknown.filter(u => u.plan).map(u => [u.id, u.reason]), g.money.complete], [[PLAN], [[PLAN, 'not-researched']], false]);
  assert.deepEqual(g.money.notResearched, ['Body treatments']);
  assert.equal(g.vision.services.find(s => s.id === 'body').treatments.find(t => t.id === MUSCLE).planId, PLAN, 'the screen is told where to plan it');
  // Only what our research does not cover has a planning line.
  assert.deepEqual([G.planId(K, MUSCLE), G.planId(K, 'peels'), G.planId(K, 'trt:neurotoxin'), G.planId(K, 'skin'), G.planId(K, 'trt:signature'), G.planId(K, 'trt:hydro'), G.planId(K, 'nothing')],
    [PLAN, 'plan:peels', 'plan:trt:neurotoxin', '', '', '', '']);
  // A service with no treatment ticked is planned as a whole. Ticking a treatment under it plans that treatment instead.
  let p = G.setIntent(opened(a), K, 'body', 'open', TODAY);
  assert.deepEqual(build(a, p).shop.planning.map(n => [n.id, n.title]), [['plan:body', 'Equipment and supplies for body treatments']]);
  p = G.setTreatmentIntent(p, K, MUSCLE, 'open', TODAY);
  assert.deepEqual(ids(build(a, p).shop.planning), [PLAN]);
});

test('six kinds of money stay apart: spent, quoted, listed, estimated, committed, unknown', () => {
  const a = A({ owned: ['stool', 'trolley', 'storage', 'linens'], digital: ['email', 'booking'] });
  let p = G.setCapital(withMuscle('open', a), 50000);
  p = G.setBuy(p, K, 'chair', { product: 'MMV-027', status: 'received', paid: 450 }, TODAY);                    // spent: she paid 450
  p = G.setBuy(p, K, 'skincare', { product: 'other', name: 'Her own line', quote: 500 }, TODAY);               // quoted: a supplier confirmed 500
  p = G.setBuy(p, K, 'light', { product: 'MMV-064' }, TODAY);                                                   // listed: 99 on the company's page
  p = G.setBuy(G.setTreatmentIntent(p, K, 'trt:hydro', 'open', TODAY), K, 'hydro', { product: 'MMV-014' }, TODAY); // listed 2,999 now, 23,976 committed
  const without = build(a, p);
  p = G.setBuy(p, K, PLAN, { estimate: 6000 }, TODAY);                                                          // estimated: her own 6,000
  const g = build(a, p), m = g.money;
  assert.deepEqual(m.kinds, { spent: 450, quoted: 500, listed: 3098, estimated: 6000, committed: 23976, unknown: 0 });
  assert.deepEqual([m.known, m.left, m.leftAfterEstimates], [4048, 45952, 39952], 'known is spent, quoted and listed; her allowance is taken off separately');
  assert.deepEqual([ids(m.estimates), m.complete], [[PLAN], false], 'an allowance is a plan, not a price');
  // Her allowance moved no other kind of money.
  assert.deepEqual([m.spent, m.quoted, m.planned, m.committed, m.known, m.left, m.monthlyPlan], [without.money.spent, without.money.quoted, without.money.planned, without.money.committed, without.money.known, without.money.left, without.money.monthlyPlan]);
  assert.deepEqual([without.money.estimated, without.money.leftAfterEstimates, without.money.unknown.map(u => u.id)], [0, without.money.left, [PLAN]], 'before she entered it, the line was unknown, not zero');
  // An allowance is never a quote.
  const saved = p.buy[PLAN], l = line(g, PLAN);
  assert.deepEqual(saved, { status: 'researching', estimate: 6000, estimatedOn: TODAY });
  assert.deepEqual([l.cost.kind, l.cost.value, l.cost.estimatedOn, l.buy.quote, l.buy.quotedOn, l.buy.estimate], ['estimate', 6000, TODAY, null, '', 6000]);
  // Changing it keeps the first day only when the number is the same; clearing it leaves nothing behind.
  assert.equal(G.setBuy(p, K, PLAN, { estimate: 6000 }, '2026-12-09').buy[PLAN].estimatedOn, TODAY);
  assert.equal(G.setBuy(p, K, PLAN, { estimate: 7000 }, '2026-12-09').buy[PLAN].estimatedOn, '2026-12-09');
  const cleared = G.setBuy(p, K, PLAN, { estimate: null }, TODAY);
  assert.equal(cleared.buy[PLAN], undefined);
  assert.deepEqual([line(build(a, cleared), PLAN).state, build(a, cleared).money.estimated], ['open', 0]);
});

test('her allowance stands in only while there is no price, on a planning line and on researched equipment', () => {
  const a = A({ services: ['skin', 'micro'] });
  let p = G.setTreatmentIntent(opened(a), K, MUSCLE, 'open', TODAY);
  // A planning line: allowance, then a quote, then money paid. The strongest number counts; her allowance is kept.
  p = G.setBuy(p, K, PLAN, { product: 'other', name: 'EMS Pro', estimate: 6000 }, TODAY);
  assert.deepEqual([line(build(a, p), PLAN).cost.kind, line(build(a, p), PLAN).name, build(a, p).money.estimated], ['estimate', 'EMS Pro', 6000]);
  let q = G.setBuy(p, K, PLAN, { quote: 5200, validUntil: '2026-12-20' }, TODAY);
  assert.deepEqual([line(build(a, q), PLAN).cost.kind, build(a, q).money.quoted, build(a, q).money.estimated, q.buy[PLAN].estimate, q.buy[PLAN].status], ['quote', 5200, 0, 6000, 'quoted']);
  // A quote that ran out is unknown again. Her allowance does not quietly take its place.
  const late = build(a, q, K, '2026-12-28');
  assert.deepEqual([line(late, PLAN).cost.kind, late.money.quoted, late.money.estimated, late.money.unknown.filter(u => u.id === PLAN).map(u => u.reason)], ['expired', 0, 0, ['quote-expired']]);
  q = G.setBuy(q, K, PLAN, { status: 'ordered', paid: 5100 }, TODAY);
  assert.deepEqual([line(build(a, q), PLAN).cost.kind, build(a, q).money.spent, build(a, q).money.quoted, build(a, q).money.estimated], ['paid', 5100, 0, 0]);
  // A planning line takes her own product only: a product from our catalog is not accepted on it.
  assert.equal(G.setBuy(p, K, PLAN, { product: 'MMV-027' }, TODAY).buy[PLAN].product, 'other');
  // Researched equipment whose products are sold by quote only: the microneedling device.
  p = G.setBuy(opened(a), K, 'micro-device', { product: 'MMV-026', estimate: 4000 }, TODAY);
  let g = build(a, p);
  assert.deepEqual([need(g, 'micro-device').product.price.kind, need(g, 'micro-device').cost.kind, need(g, 'micro-device').cost.value, g.money.estimated, ids(g.money.unpriced)], ['quote', 'estimate', 4000, 4000, []]);
  // Her own product, no quote yet.
  g = build(a, G.setBuy(opened(a), K, 'chair', { product: 'other', name: 'A bed from a friend', estimate: 300 }, TODAY));
  assert.deepEqual([need(g, 'chair').cost.kind, g.money.estimated], ['estimate', 300]);
  // Where a checked price exists for what she chose, that price counts and her allowance does not.
  g = build(a, G.setBuy(opened(a), K, 'chair', { product: 'MMV-027', estimate: 300 }, TODAY));
  assert.deepEqual([need(g, 'chair').cost.kind, need(g, 'chair').cost.value, g.money.estimated, g.money.planned], ['listed', 479, 0, 479]);
});

test('an allowance on something she is considering, or keeping for later, stays outside her opening budget', () => {
  const a = A({ services: ['skin', 'micro'] });
  for (const intent of ['considering', 'later']) {
    let p = G.setCapital(G.setBuy(withMuscle(intent, a), K, PLAN, { estimate: 6000 }, TODAY), 20000);
    let g = build(a, p), l = line(g, PLAN);
    assert.deepEqual([l.state, l.intent, l.cost.kind, l.outside], ['waits', intent, 'none', { kind: 'estimate', value: 6000, estimatedOn: TODAY }], intent);
    assert.deepEqual([g.money.estimated, g.money.estimatedOutside, ids(g.money.estimatesOutside), g.money.leftAfterEstimates, g.money.kinds.estimated, g.money.notResearched],
      [0, 6000, [PLAN], g.money.left, 0, []], intent + ': in no total that reads as her opening budget');
    assert.ok(!g.money.unknown.some(u => u.id === PLAN) && !g.money.unplanned.length, 'and it is not an unknown of her opening budget either');
    // The day she includes it, it moves inside. Nothing is entered twice.
    g = build(a, G.setTreatmentIntent(p, K, MUSCLE, 'open', TODAY));
    assert.deepEqual([g.money.estimated, g.money.estimatedOutside, g.money.left - g.money.leftAfterEstimates, g.money.notResearched], [6000, 0, 6000, ['Body treatments']], intent + ' then open');
  }
  // The same for researched equipment that waits: the microneedling device once microneedling moves to later.
  let p = G.setBuy(opened(a), K, 'micro-device', { product: 'MMV-026', estimate: 4000 }, TODAY);
  assert.equal(build(a, p).money.estimated, 4000);
  const g = build(a, G.setIntent(p, K, 'micro', 'later', TODAY));
  assert.deepEqual([need(g, 'micro-device').state, need(g, 'micro-device').outside.value, g.money.estimated, g.money.estimatedOutside], ['waits', 4000, 0, 4000]);
});

test('she can see what a choice would do to her money before she makes it, and nothing is saved', () => {
  const a = A({ services: ['skin', 'micro'] });
  const p = G.setCapital(withMuscle('considering', a), 20000), frozen = JSON.stringify(p), input = { answers: a, progress: p, knowledge: K, asOf: TODAY };
  // While she is only considering muscle stimulation: what if she opened with it, with 6,000 set aside?
  const v = G.previewOpening(input, MUSCLE, 6000);
  assert.equal(v.planId, PLAN);
  assert.deepEqual([v.before.estimated, v.after.estimated, v.change.estimated, v.change.left, v.change.leftAfterEstimates, v.change.spent, v.change.quoted, v.change.listed, v.change.committed],
    [0, 6000, 6000, 0, -6000, 0, 0, 0, 0]);
  assert.deepEqual([v.before.leftAfterEstimates, v.after.left, v.after.leftAfterEstimates], [v.before.left, v.before.left, v.before.left - 6000], 'left after known costs, and apart from it left after her allowances');
  assert.deepEqual([ids(v.unresolved.notResearched), v.after.complete], [['Body treatments'], false], 'what it would leave unresolved is named');
  assert.equal(JSON.stringify(p), frozen, 'her plan is untouched');
  assert.equal(line(build(a, p), PLAN).state, 'waits', 'and still says considering');
  assert.deepEqual([line(build(a, v.progress), PLAN).intent, line(build(a, v.progress), PLAN).cost.kind, build(a, v.progress).money.estimated], ['open', 'estimate', 6000], 'the plan it would become is handed back for the screen to save if she confirms');
  // With no allowance the line itself is the unknown.
  assert.deepEqual(G.previewOpening(input, MUSCLE).unresolved.unknown.map(u => [u.id, u.reason]), [[PLAN, 'not-researched']]);
  // A treatment she has not even ticked can be previewed the same way.
  const fresh = { answers: a, progress: G.setCapital(opened(a), 20000), knowledge: K, asOf: TODAY };
  assert.deepEqual([G.previewOpening(fresh, 'trt:ipl', 9000).change.estimated, G.previewOpening(fresh, 'trt:ipl', 9000).planId], [9000, 'plan:trt:ipl']);
  // A researched service has no planning line: the allowance is ignored and the research speaks.
  const micro = G.previewOpening({ answers: A(), progress: G.setCapital(opened(A()), 20000), knowledge: K, asOf: TODAY }, 'micro', 9000);
  assert.deepEqual([micro.planId, micro.change.estimated, micro.unresolved.unknown.some(u => u.id === 'micro-device'), micro.unresolved.requirements.length > 0], ['', 0, true, true]);
  // Any change can be previewed with the same calls a screen makes on save: here, a lease.
  const lease = G.preview(fresh, x => G.setBuy(G.setTreatmentIntent(x, K, 'trt:hydro', 'open', TODAY), K, 'hydro', { product: 'MMV-014' }, TODAY));
  assert.deepEqual([lease.change.listed, lease.change.committed, lease.change.monthly, lease.change.left, lease.change.estimated], [2999, 23976, 999, -2999, 0]);
});

test('her entries survive saving and reopening, and only well-formed ones are kept', () => {
  const a = A({ services: ['skin', 'micro'] });
  let p = G.setBuy(withMuscle('open', a), K, PLAN, { product: 'other', name: 'EMS Pro', quote: 5200, estimate: 6000 }, TODAY);
  p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', estimate: 4000 }, TODAY);
  const reopened = G.normalize(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(reopened, p);
  assert.deepEqual(reopened.buy[PLAN], { status: 'quoted', product: 'other', name: 'EMS Pro', quote: 5200, quotedOn: TODAY, estimate: 6000, estimatedOn: TODAY });
  assert.deepEqual(six(build(a, reopened)), six(build(a, p)));
  // The copy that may leave her browser keeps her numbers and drops her words.
  assert.deepEqual(G.shareable(p).buy[PLAN], { status: 'quoted', product: 'other', quote: 5200, quotedOn: TODAY, estimate: 6000, estimatedOn: TODAY });
  // Malformed allowances are dropped, never trusted.
  for (const bad of [-5, 'abc', 1e12, NaN, {}]) assert.equal(G.normalize({ buy: { [PLAN]: { status: 'researching', estimate: bad, estimatedOn: TODAY } } }).buy[PLAN].estimate, undefined, String(bad));
  assert.deepEqual(G.normalize({ buy: { [PLAN]: { status: 'researching', estimatedOn: TODAY } } }).buy[PLAN], { status: 'researching' }, 'a day with no amount means nothing');
  assert.equal(G.normalize({ buy: { [PLAN]: { status: 'researching', estimate: '6000' } } }).buy[PLAN].estimate, 6000);
  // A planning line exists only for a treatment or service in the knowledge that our research does not cover.
  const base = withMuscle('open', a);
  for (const id of ['plan:trt:not-a-treatment', 'plan:skin', 'plan:trt:signature', 'plan:trt:hydro', 'plan:', 'plan:chair'])
    assert.deepEqual(G.setBuy(base, K, id, { estimate: 100 }, TODAY).buy, base.buy, id + ' is refused');
  // A saved entry under an id the knowledge does not know is ignored, never counted and never shown.
  const stray = build(a, Object.assign({}, base, { buy: { 'plan:trt:not-a-treatment': { status: 'researching', estimate: 900 } } }));
  assert.deepEqual([stray.shop.planning.some(n => n.id === 'plan:trt:not-a-treatment'), stray.money.estimated, stray.money.estimatedOutside], [false, 0, 0]);
});

test('taking the treatment or the service away takes its line away and keeps what she entered', () => {
  const a = A({ services: ['skin', 'micro'] });
  let p = G.setBuy(withMuscle('open', a), K, PLAN, { product: 'other', name: 'EMS Pro', estimate: 6000 }, TODAY);
  for (const gone of [G.setTreatmentIntent(p, K, MUSCLE, 'remove', TODAY), G.setIntent(p, K, 'body', 'remove', TODAY)]) {
    const g = build(a, gone);
    assert.deepEqual([g.shop.planning.length, g.money.estimated, g.money.estimatedOutside, g.money.notResearched], [0, 0, 0, []]);
    assert.deepEqual(gone.buy[PLAN], p.buy[PLAN], 'her entry is still in her saved plan');
    const back = build(a, G.setTreatmentIntent(gone, K, MUSCLE, 'open', TODAY));
    assert.deepEqual([line(back, PLAN).cost.kind, line(back, PLAN).name, back.money.estimated], ['estimate', 'EMS Pro', 6000], 'and returns as she left it');
  }
  // An order or a payment is a commitment. It stays in her money whatever her vision says, once.
  let q = G.setBuy(p, K, PLAN, { quote: 5200, status: 'ordered' }, TODAY);
  let g = build(a, G.setIntent(q, K, 'body', 'remove', TODAY));
  assert.deepEqual([line(g, PLAN).state, line(g, PLAN).held, line(g, PLAN).cost.kind, g.money.quoted, g.money.estimated], ['waits', true, 'quote', 5200, 0], 'ordered at a quoted price: still owed');
  assert.deepEqual(g.conflicts.filter(c => c.need === PLAN).map(c => c.kind), ['service-later'], 'and she is asked to look, with nothing changed for her');
  q = G.setBuy(q, K, PLAN, { status: 'received', paid: 5100 }, TODAY);
  g = build(a, G.setIntent(q, K, 'body', 'remove', TODAY));
  assert.deepEqual([g.money.spent, g.money.history.filter(n => n.id === PLAN).length, g.shop.needs.filter(n => n.id === PLAN).length], [5100, 1, 0], 'paid: counted once, as history, and not a second time as an earlier purchase');
});

test('equipment shared by two services keeps her allowance while either service needs it', () => {
  const a = A({ services: ['skin', 'micro'] });
  let p = G.setBuy(opened(a), K, 'chair', { product: 'other', name: 'A bed from a friend', estimate: 300 }, TODAY);
  p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', estimate: 4000 }, TODAY);
  assert.equal(build(a, p).money.estimated, 4300);
  // Microneedling comes off. The bed is still needed for facials: its allowance stays. The device goes, and its allowance with it.
  const gone = G.setIntent(p, K, 'micro', 'remove', TODAY), g = build(a, gone);
  assert.deepEqual([need(g, 'chair').cost.kind, need(g, 'micro-device'), g.money.estimated, g.money.estimatedOutside, ids(g.money.estimates)], ['estimate', undefined, 300, 0, ['chair']]);
  assert.equal(gone.buy['micro-device'].estimate, 4000, 'kept for the day she adds it back');
  assert.equal(build(a, G.setIntent(gone, K, 'micro', 'open', TODAY)).money.estimated, 4300);
  // The allowance is counted once, however many services share the bed.
  assert.equal(build(a, p).money.estimates.filter(n => n.id === 'chair').length, 1);
});

test('what is unresolved stays visible, whether or not she enters an allowance', () => {
  const a = A({ services: ['skin', 'micro', 'body'] });
  const bare = withMuscle('open', a), g0 = build(a, bare), g1 = build(a, G.setBuy(bare, K, PLAN, { estimate: 6000 }, TODAY));
  assert.deepEqual(g1.money.notResearched, ['Body treatments']);
  assert.deepEqual(g1.money.notResearched, g0.money.notResearched, 'the service is still named as not researched');
  assert.deepEqual([line(g1, PLAN).researched, line(g1, PLAN).why, line(g1, PLAN).products.length], [false, line(g0, PLAN).why, 0], 'the line is still marked not researched, and still suggests nothing');
  assert.deepEqual(g1.comply.map(c => [c.id, c.status]), g0.comply.map(c => [c.id, c.status]), 'no requirement is confirmed or removed by an allowance');
  assert.deepEqual([g1.vision.implications.unresearched, g1.vision.services.find(s => s.id === 'body').confirmation], [g0.vision.implications.unresearched, 'unresearched']);
  assert.equal(g1.money.complete, false);
  // A budget that was complete stops being called complete the moment an allowance stands in for a price.
  const b = A({ owned: ['light', 'stool', 'trolley', 'storage', 'linens'], digital: ['email', 'booking'] });
  let p = G.choose(opened(b), K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(G.choose(p, K, 'dec:skincare', 'circadia', TODAY), K, 'skincare', { quote: 500 }, TODAY);
  assert.equal(build(b, p).money.complete, true);
  const own = build(b, G.setBuy(p, K, 'skincare', { product: 'other', name: 'Her own line', estimate: 400 }, TODAY));
  assert.deepEqual([need(own, 'skincare').cost.kind, own.money.complete, ids(own.money.estimates)], ['estimate', false, ['skincare']]);
});

/* Research arrives: the same knowledge, with a need for muscle stimulation added. Made here, in memory. The real
   knowledge is not touched, and nothing about this need is a claim about the treatment. */
function researched() {
  const k = JSON.parse(JSON.stringify(K));
  k.treatments.find(t => t.id === MUSCLE).need = 'ems-device';
  k.needs.push({ id: 'ems-device', group: 'devices', title: 'Muscle stimulation device', services: ['body'], tier: 'essential', cats: [], art: 'machine', why: 'Test only.' });
  return k;
}

test('when research arrives, her entry is kept and she places it herself: nothing is counted twice', () => {
  const a = A({ services: ['skin', 'body'] }), K2 = researched();
  assert.deepEqual(G.validateKnowledge(K2), { valid: true, errors: [] });
  const p = G.setBuy(withMuscle('open', a), K, PLAN, { product: 'other', name: 'EMS Pro', estimate: 6000 }, TODAY);
  assert.equal(build(a, p).money.estimated, 6000);
  // The same saved plan, read with the new research.
  let g = build(a, p, K2);
  assert.deepEqual([g.shop.planning.length, g.money.estimated, g.money.estimatedOutside], [0, 0, 0], 'her allowance is not counted beside the researched need');
  assert.deepEqual([need(g, 'ems-device').state, need(g, 'ems-device').cost.kind], ['open', 'none'], 'the researched need is there, undecided');
  assert.deepEqual(g.shop.reconcile.map(r => [r.id, r.subject.name, r.entry.name, r.entry.estimate, r.stands, r.options[0].need, r.options[0].closest, r.options[0].occupied]),
    [[PLAN, 'Muscle stimulation', 'EMS Pro', 6000, false, 'ems-device', true, false]], 'and her entry waits for her, with where it could go');
  assert.deepEqual(G.normalize(p).buy[PLAN], p.buy[PLAN], 'untouched in her saved plan');
  // She places it. It is counted once, on the researched need, exactly as she entered it.
  const moved = G.reconcile(p, K2, PLAN, { to: 'ems-device' }, TODAY);
  g = build(a, moved, K2);
  assert.deepEqual([moved.buy[PLAN], moved.buy['ems-device']], [undefined, p.buy[PLAN]]);
  assert.deepEqual([need(g, 'ems-device').cost.kind, need(g, 'ems-device').name, g.money.estimated, g.shop.reconcile.length], ['estimate', 'EMS Pro', 6000, 0]);
  // Or she sets it aside: kept in her plan, counted nowhere, and she is not asked again.
  const aside = G.reconcile(p, K2, PLAN, { aside: true }, TODAY);
  assert.deepEqual([aside.buy[PLAN].status, aside.buy[PLAN].estimate, build(a, aside, K2).shop.reconcile.length, build(a, aside, K2).money.estimated], ['dropped', 6000, 0, 0]);
  // A decision she already made on the researched need is never replaced.
  const decided = G.setBuy(p, K2, 'ems-device', { product: 'other', name: 'Another machine', quote: 7000 }, TODAY);
  assert.deepEqual([build(a, decided, K2).shop.reconcile[0].options[0].occupied, G.reconcile(decided, K2, PLAN, { to: 'ems-device' }, TODAY).buy], [true, decided.buy]);
  // Only a need that serves the same service is a place for it, and only once research has arrived.
  assert.deepEqual(G.reconcile(p, K2, PLAN, { to: 'chair' }, TODAY).buy, p.buy);
  assert.deepEqual(G.reconcile(p, K, PLAN, { to: 'ems-device' }, TODAY).buy, p.buy);
  assert.deepEqual(G.setBuy(p, K2, PLAN, { estimate: 9000 }, TODAY).buy, p.buy, 'the old planning line takes no new entries');
});

test('when research arrives, money she paid or ordered on her own line still stands, once', () => {
  const a = A({ services: ['skin', 'body'] }), K2 = researched();
  let p = G.setBuy(withMuscle('open', a), K, PLAN, { product: 'other', name: 'EMS Pro', quote: 5200, status: 'ordered' }, TODAY);
  let g = build(a, p, K2);
  assert.deepEqual([g.money.quoted, line(g, PLAN).reconcile, line(g, PLAN).held, g.shop.reconcile[0].stands, need(g, 'ems-device').state], [5200, true, true, true, 'open'], 'an order at a quoted price is still owed');
  assert.deepEqual(G.reconcile(p, K2, PLAN, { aside: true }, TODAY).buy, p.buy, 'an order cannot be set aside: it is money');
  p = G.setBuy(p, K, PLAN, { status: 'received', paid: 5100 }, TODAY);
  g = build(a, p, K2);
  assert.deepEqual([g.money.spent, g.shop.needs.filter(n => n.id === PLAN).length, g.money.history.filter(n => n.id === PLAN).length], [5100, 0, 1], 'paid: counted once');
  const moved = build(a, G.reconcile(p, K2, PLAN, { to: 'ems-device' }, TODAY), K2);
  assert.deepEqual([moved.money.spent, need(moved, 'ems-device').state, need(moved, 'ems-device').cost.kind, moved.shop.planning.length, moved.shop.reconcile.length], [5100, 'received', 'paid', 0, 0], 'placed on the researched need: still counted once');
});

test('a plan saved by engine 1.7.4 builds the same on this engine, apart from what is new', () => {
  const base = JSON.parse(readFileSync(new URL('./fixtures/engine-1.7.4-baseline.json', import.meta.url), 'utf8'));
  assert.equal(base.engine, '1.7.4');
  const historical = structuredClone(KR);
  historical.id = '2026-12-04.guide.33';
  const records = JSON.parse(readFileSync(new URL('./fixtures/guide-33-records.json', import.meta.url),'utf8'));
  for (const [list, prior] of Object.entries(records)) historical[list] = historical[list].map(row => Object.hasOwn(prior,row.id) ? prior[row.id] : row).filter(Boolean);
  // The research library moved too (Build 128): two bed records were read again, and three records are new (null).
  const catalog = JSON.parse(readFileSync(new URL('./fixtures/guide-33-catalog.json', import.meta.url),'utf8'));
  historical.catalog.records = historical.catalog.records.map(row => Object.hasOwn(catalog,row.id) ? catalog[row.id] : row).filter(Boolean);
  assert.equal(base.knowledge, historical.id);
  assert.ok(base.plans.length >= 10);
  for (const x of base.plans) {
    // Since 1.7.15 every plan carries a collection; a plan from before has an empty one, and its level does not rise.
    const read = G.normalize(x.progress);
    assert.deepEqual([read.collect, read.offerings], [{}, []], x.name + ': nothing is collected or named that she never had');
    delete read.collect; delete read.offerings;
    assert.deepEqual(read, x.progress, x.name + ': her saved plan reads back unchanged');
    // The same knowledge on both engines: the baseline was made with today's.
    const g = build(x.answers, x.progress, historical, base.asOf);
    assert.equal(hashOf(g), x.fingerprint, x.name + ': everything 1.7.4 said, this engine says');
    // What is new starts neutral: no allowance, nothing outside, nothing to place.
    assert.deepEqual([g.money.estimated, g.money.estimates, g.money.estimatedOutside, g.money.leftAfterEstimates, g.shop.reconcile, g.money.kinds.listed], [0, [], 0, g.money.left, [], g.money.planned], x.name);
    assert.ok(g.shop.planning.every(n => n.buy === null && n.cost.kind === 'none'), x.name + ': a planning line with nothing entered');
  }
});

test('a signed device lease stays in Money when its service is removed', () => {
  const a=A({services:['skin']});
  let p=G.setTreatmentIntent(opened(a),K,'trt:hydro','open',TODAY);
  p=G.setBuy(p,K,'hydro',{product:'MMV-014',status:'ordered',paid:2999},TODAY);
  p=G.setIntent(p,K,'skin','remove',TODAY);
  const m=build(a,p).money;
  assert.equal(m.actualPaid,2999);
  assert.equal(m.committed,23976);
  assert.equal(m.monthlyPlan,999);
  assert.equal(m.commitments[0].total,26975);
});

test('an order at the listed price stays out of actual cash paid', () => {
  const a=A(), p=G.setBuy(opened(a),K,'chair',{product:'MMV-027',status:'ordered'},TODAY);
  const m=build(a,p).money;
  assert.equal(m.actualPaid,0);
  assert.equal(m.ordersAtList,479);
  assert.equal(m.spent,479);
});

test('the real hand-over: a plan made before library 10 meets the research that arrived for muscle stimulation', () => {
  // Made on the knowledge as it was: muscle stimulation unresearched, her own device and her estimate on its planning line.
  const a = A({ services: ['body'] });
  let p = G.setCapital(G.saveVision(G.setTreatmentIntent(G.setIntent(G.begin({ openingDate: G.addDays(TODAY, 98) }, TODAY), K, 'body', 'open', TODAY), K, 'trt:muscle-stimulation', 'open', TODAY), K, TODAY), 20000);
  const line = build(a, p).shop.planning.find(n => n.id === 'plan:trt:muscle-stimulation');
  assert.ok(line, 'before: a planning line');
  p = G.setBuy(p, K, line.id, { product: 'other', name: 'Her chosen device', estimate: 8000 }, TODAY);
  const saved = JSON.stringify(p);
  assert.equal(build(a, p).money.estimated, 8000);
  // Opened on today's knowledge, where BTL and Cutera devices were published on December 1.
  const g = build(a, p, KR), need = g.shop.needs.find(n => n.id === 'muscle-device');
  assert.ok(need && need.products.some(x => x.id === 'MMV-087') && need.products.some(x => x.id === 'MMV-088'), 'the researched need is there, with the two devices published on December 1');
  assert.equal(g.shop.planning.length, 0, 'the planning line no longer counts on its own');
  assert.equal(g.shop.reconcile.length, 1, 'her entry waits for her to place it');
  assert.equal(g.shop.reconcile[0].id, 'plan:trt:muscle-stimulation');
  assert.ok(JSON.stringify(g.shop.reconcile[0]).includes('muscle-device'), 'and names the researched need it could move to');
  assert.equal(g.money.estimated, 0, 'her estimate is not counted beside the researched need: nothing twice');
  assert.equal(JSON.stringify(p), saved, 'nothing she entered was rewritten by opening it');
  // She places it herself.
  const placed = G.reconcile(p, KR, 'plan:trt:muscle-stimulation', { to: 'muscle-device' }, TODAY);
  const after = build(a, placed, KR), moved = after.shop.needs.find(n => n.id === 'muscle-device');
  assert.equal(after.shop.reconcile.length, 0);
  assert.deepEqual([moved.buy && moved.buy.name, moved.buy && moved.buy.estimate], ['Her chosen device', 8000], 'her device and her estimate moved with her choice');
  assert.equal(after.money.estimated, 8000, 'and are counted once, on the researched need, while the devices there are priced by quote');
});
