// The ledger part (engine/parts/ledger.js): her money in two pipes, Day-1 startup setup and monthly overhead.
// Contract: docs/contracts/connected-engine.md sections 2, 6 and 13; the Day-1 funding fixture is
// docs/connected-launch-execution.md section 4. The dollar amounts are test data, never defaults on a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, input, guide, begin, clone } from './fixtures/connected-lib.mjs';

/* Skin and microneedling, and she already owns her room: what is left to price is what her services bring. */
const OWNS = ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'];
const answers = A({ services: ['skin', 'micro'], owned: OWNS });
const build = (p, more = {}) => G.build(input(p, { answers, ...more }));
const setup = (p, more) => build(p, more).money.setup;
const monthly = (p, more) => build(p, more).money.monthly;
const line = (p, id, more) => build(p, more).money.expenses[id];
const sums = s => [s.total, s.paid, s.remaining];

/* The Day-1 funding fixture: $125 filing paid, a $1,200 deposit planned, a $695 device quoted, a $450 opening order quoted. */
function dayOne() {
  let p = G.setBuy(begin(), K, 'micro-device', { product: 'other', name: 'Her pen', quote: 695 }, D);
  p = G.setBuy(p, K, 'skincare', { product: 'other', name: 'Her line', quote: 450 }, D);
  p = G.payCost(p, K, 'cost:business-registration', { id: 'filing', amount: 125, on: D, settles: true });
  return G.setCost(p, K, 'cost:location-deposit', { amount: 1200 }, D);
}
const depositPaid = p => G.confirmStepCost(p, K, 'cost:location-deposit', { stepId: 'step:space-included', action: 'paid', amount: 1100, asOf: D });

test('Day-1 funding: $2,470 planned, $125 paid, $2,345 still to fund', () => {
  const s = setup(dayOne());
  assert.deepEqual(sums(s), [2470, 125, 2345]);
  assert.deepEqual([s.known, s.allowances], [1270, 1200], 'her own estimate of the deposit is kept apart from prices she was given');
  assert.equal(s.unknown, 1, 'sharps disposal has no number yet, so the total is "at least"');
  assert.deepEqual(s.groups.map(g => [g.from, g.label, g.total, g.lines.map(l => l.id)]), [
    ['milestone', 'From My Milestone', 1325, ['cost:business-registration', 'cost:location-deposit']],
    ['services', 'From Services', 1145, ['need:skincare', 'need:micro-device', 'need:sharps-disposal']],
    ['foundation', 'Credited from Foundation', 0, OWNS.map(id => 'need:' + id)]]);
  assert.equal(s.credited, 6, 'what she owns is credited, at no dollar value: the app does not know what a bed is worth');
  assert.ok(s.groups[2].lines.every(l => l.evidence === 'owned' && l.amount === 0 && l.state === 'credited'));
  assert.deepEqual(s.groups[0].lines.map(l => [l.evidence, l.state, l.amount, l.paid, l.remaining]), [['paid', 'paid', 125, 125, 0], ['allowance', 'planned', 1200, 0, 1200]]);
  assert.equal(line(dayOne(), 'need:sharps-disposal').note, 'not-chosen');
});

test('the deposit receipt for $1,100 replaces the $1,200 estimate: $2,370, $1,225 paid, $1,145 to fund, counted once', () => {
  const p = depositPaid(dayOne());
  assert.deepEqual(sums(setup(p)), [2370, 1225, 1145]);
  assert.deepEqual(setup(p).allowances, 0, 'the estimate and the receipt are one expense, not two');
  const l = line(p, 'cost:location-deposit');
  assert.deepEqual([l.evidence, l.state, l.amount, l.paid, l.remaining], ['paid', 'paid', 1100, 1100, 0]);
  // A second tap, a retry, and un-ticking the step and ticking it again are all the same payment.
  const again = depositPaid(depositPaid(p));
  assert.deepEqual(again, p);
  assert.equal(again.ext.ledger.costs['cost:location-deposit'].payments.length, 1);
  // Sending it again with another amount corrects it.
  const fixed = G.confirmStepCost(p, K, 'cost:location-deposit', { stepId: 'step:space-included', action: 'paid', amount: 1150, asOf: D });
  assert.deepEqual(sums(setup(fixed)), [2420, 1275, 1145]);
  // Taking the payment back brings her estimate back as it was.
  const undone = G.unpayCost(p, K, 'cost:location-deposit', 'step:space-included');
  assert.deepEqual(sums(setup(undone)), [2470, 125, 2345]);
});

test('"Keep estimate" writes nothing, and no confirmation ever marks an estimate as paid', () => {
  const p = dayOne(), text = JSON.stringify(p);
  for (const patch of [{ action: 'keep', amount: 1100, asOf: D }, { action: 'paid', amount: 1100 }, { action: 'paid', amount: '', asOf: D }, { action: 'paid', amount: -5, asOf: D }, { action: 'nonsense', amount: 5, asOf: D }, undefined])
    assert.equal(JSON.stringify(G.confirmStepCost(p, K, 'cost:location-deposit', patch)), text);
  assert.equal(JSON.stringify(G.confirmStepCost(p, K, 'cost:not-a-cost', { action: 'paid', amount: 10, asOf: D })), text, 'an expense that does not exist is not created');
  // A quote is a number she was given: it replaces her estimate and is still not paid.
  const quoted = G.confirmStepCost(p, K, 'cost:location-deposit', { action: 'quote', amount: 1000, asOf: D }), l = line(quoted, 'cost:location-deposit');
  assert.deepEqual([l.evidence, l.state, l.amount, l.paid], ['quote', 'planned', 1000, 0]);
});

test('a part payment keeps what is outstanding, and a second payment adds to it', () => {
  let p = G.confirmStepCost(dayOne(), K, 'cost:location-deposit', { stepId: 'step:space-included', action: 'part', amount: 500, asOf: D });
  let l = line(p, 'cost:location-deposit');
  assert.deepEqual([l.state, l.amount, l.paid, l.remaining, l.evidence], ['part-paid', 1200, 500, 700, 'allowance']);
  assert.deepEqual(sums(setup(p)), [2470, 625, 1845]);
  p = G.payCost(p, K, 'cost:location-deposit', { id: 'balance', amount: 700, on: G.addDays(D, 9) });
  l = line(p, 'cost:location-deposit');
  assert.deepEqual([l.state, l.paid, l.remaining, l.evidence, l.payments.length], ['paid', 1200, 0, 'paid', 2]);
  // Paid toward something with no amount yet: the payment counts, and the whole amount is still asked for.
  const q = G.payCost(begin(), K, 'cost:location-deposit', { id: 'holding', amount: 300, on: D });
  l = line(q, 'cost:location-deposit');
  assert.deepEqual([l.state, l.amount, l.paid, l.remaining, l.note], ['part-paid', null, 300, null, 'whole-amount-needed']);
  assert.equal(setup(q).paid, 300);
});

test('an expense on her opening list is written through the purchasing ledger, which stays the only record', () => {
  const p = dayOne();
  assert.equal(build(p).money.actualPaid, 0);
  const paid = G.confirmStepCost(p, K, 'need:skincare', { stepId: 'step:sup-order', action: 'paid', amount: 430, asOf: D });
  assert.equal(paid.ext.ledger.costs['need:skincare'], undefined, 'nothing about a purchase is copied into the part');
  assert.deepEqual([paid.buy.skincare.paid, paid.buy.skincare.status, paid.buy.skincare.orderedOn], [430, 'ordered', D], 'paying for it is also placing the order');
  const g = build(paid), l = g.money.expenses['need:skincare'];
  assert.equal(g.money.actualPaid, 430);
  assert.deepEqual([l.evidence, l.state, l.amount, l.paid, l.remaining], ['paid', 'paid', 430, 430, 0]);
  assert.deepEqual(sums(g.money.setup), [2450, 555, 1895]);
  assert.deepEqual(G.confirmStepCost(paid, K, 'need:skincare', { stepId: 'step:sup-order', action: 'paid', amount: 430, asOf: G.addDays(D, 2) }).buy.skincare.orderedOn, D, 'a retry keeps the day it was ordered');
  // A quote for a purchase is the purchase's own quote.
  const quoted = G.confirmStepCost(p, K, 'need:micro-device', { action: 'quote', amount: 650, asOf: D });
  assert.equal(quoted.buy['micro-device'].quote, 650);
  assert.equal(line(quoted, 'need:micro-device').amount, 650);
});

test('what she paid stays paid when her plan changes: a service moved to later keeps its receipt', () => {
  let p = G.confirmStepCost(dayOne(), K, 'need:micro-device', { action: 'paid', amount: 695, asOf: D });
  const before = build(p).money;
  p = G.setIntent(p, K, 'micro', 'later', D);
  const after = build(p).money, l = after.expenses['need:micro-device'];
  assert.equal(after.actualPaid, before.actualPaid);
  assert.deepEqual([l.evidence, l.state, l.amount, l.paid], ['paid', 'paid', 695, 695]);
  assert.equal(after.setup.paid, before.setup.paid);
  assert.equal(after.expenses['need:sharps-disposal'], undefined, 'what only that service needed, and she never bought, leaves her budget');
});

test('a cost only she can know reads "needed" until she has a number; the rest are offered, never assumed', () => {
  const s = setup(begin()), m = monthly(begin());
  const needed = s.groups.flatMap(g => g.lines).concat(m.groups.flatMap(g => g.lines)).filter(l => l.cost).map(l => [l.id, l.amount, l.evidence]);
  assert.deepEqual(needed, [['cost:business-registration', null, 'needed'], ['cost:location-deposit', null, 'needed'], ['cost:rent', null, 'needed'], ['cost:insurance', null, 'needed']]);
  assert.deepEqual(s.more.map(x => x.id), ['cost:professional-advice', 'cost:licenses-permits', 'cost:buildout', 'cost:opening-marketing']);
  assert.ok(m.more.some(x => x.id === 'cost:waste'), 'waste pickup is offered because she opens with microneedling');
  assert.ok(!monthly(begin(), { answers: A() }).more.some(x => x.id === 'cost:waste'), 'and not for facials alone');
  assert.equal(K.costs.filter(c => c.estimate).length, 0, 'no cost has a default amount until research publishes one with its source');
  assert.equal(s.total, 0); assert.equal(m.fixed, 0);
  assert.ok(s.unknown > 0 && m.unknown > 0, 'unknown is counted, and never read as zero');
});

test('a sourced estimate pre-fills a cost with its source and date, and her own number takes its place', () => {
  const k = clone(K);
  k.costs.find(c => c.id === 'cost:business-registration').estimate = { amount: 500, source: 'Massachusetts Secretary of the Commonwealth', url: 'https://www.sec.state.ma.us/divisions/corporations/filing-by-subject/llc/llc.htm', checkedOn: D };
  assert.equal(G.validateKnowledge(k).valid, true);
  const at = (p, asOf = D) => G.build(input(p, { answers, knowledge: k, asOf })).money.expenses['cost:business-registration'];
  let l = at(begin());
  assert.deepEqual([l.amount, l.evidence, l.state, l.source, l.checkedOn, l.stale], [500, 'listed', 'planned', 'Massachusetts Secretary of the Commonwealth', D, false]);
  assert.equal(at(begin(), G.addDays(D, 60)).stale, true, 'an estimate read too long ago says so');
  l = at(G.setCost(begin(), k, 'cost:business-registration', { amount: 520, kind: 'quote' }, D));
  assert.deepEqual([l.amount, l.evidence, l.source], [520, 'quote', '']);
  l = at(G.setCost(G.setCost(begin(), k, 'cost:business-registration', { amount: 520 }, D), k, 'cost:business-registration', { amount: '' }, D));
  assert.deepEqual([l.amount, l.evidence], [500, 'listed'], 'taking her number away brings the estimate back');
});

test('monthly overhead: three rings, an annual bill shown per month, and what she typed before is not asked twice', () => {
  let p = G.setCost(begin(), K, 'cost:rent', { amount: 1300, kind: 'quote' }, D);
  p = G.setCost(p, K, 'cost:insurance', { amount: 600, kind: 'quote' }, D);
  let m = monthly(p);
  assert.deepEqual(m.groups.map(g => [g.ring, g.label, g.total]), [['space', 'Space & Insurance', 1350], ['software', 'Software & POS', 0], ['supplies', 'Skincare & Waste', 0]]);
  const insurance = m.groups[0].lines[1];
  assert.deepEqual([insurance.id, insurance.amount, insurance.billed, insurance.per], ['cost:insurance', 50, 600, 'year']);
  assert.deepEqual([m.total, m.fixed, m.known], [1350, 1350, 1350]);
  assert.deepEqual(m.groups[1].lines.map(l => [l.id, l.amount, l.note]), [['need:booking:monthly', null, 'not-chosen'], ['need:records:monthly', null, 'not-chosen'], ['need:email:monthly', null, 'not-chosen']], 'software she has not picked is a monthly cost that needs an amount');
  // A bill that has started.
  assert.equal(line(G.startCost(p, K, 'cost:rent', D), 'cost:rent').state, 'active');
  assert.equal(line(G.confirmStepCost(p, K, 'cost:rent', { action: 'active', asOf: D }), 'cost:rent').activeOn, D);
  // What she typed into the earlier simulator, per month, stands until she writes a number here.
  m = monthly(begin(), { sim: { rent: 900, insurance: 80, other: 40 } });
  assert.deepEqual(m.groups.flatMap(g => g.lines).filter(l => l.note === 'from-earlier-entry').map(l => [l.id, l.amount, l.billed, l.evidence]), [['cost:rent', 900, 900, 'allowance'], ['cost:insurance', 80, 960, 'allowance'], ['cost:other-monthly', 40, 40, 'allowance']]);
  assert.equal(m.groups[m.groups.length - 1].ring, 'other', 'the Other ring is drawn only when something is in it');
  assert.equal(line(p, 'cost:rent', { sim: { rent: 900 } }).amount, 1300, 'her number here wins');
  // The rent of the space she chose is a number she was given.
  const picked = G.setSpace(begin(), 's1', { rent: 1450, picked: true });
  assert.deepEqual([line(picked, 'cost:rent').amount, line(picked, 'cost:rent').evidence, line(picked, 'cost:rent').note], [1450, 'quote', 'from-chosen-space']);
});

test('software she picked: a subscription is a monthly line with its source, and has no one-time line', () => {
  const g0 = build(begin()), booking = g0.shop.needs.find(n => n.id === 'booking');
  const sub = booking.products.find(x => x.price.kind !== 'quote' && x.price.monthly > 0 && !(x.price.upfront > 0));
  assert.ok(sub, 'the catalog has a booking tool with a monthly price');
  const p = G.setBuy(begin(), K, 'booking', { product: sub.id }, D), g = build(p), l = g.money.expenses['need:booking:monthly'];
  assert.deepEqual([l.amount, l.evidence, l.ring, l.cadence, l.source], [sub.price.monthly, 'listed', 'software', 'monthly', sub.record.vendor]);
  assert.match(l.sourceUrl, /^https:\/\//);
  assert.equal(g.money.expenses['need:booking'], undefined);
  assert.equal(g.money.monthly.fixed, g.money.monthlyPlan, 'the same number the engine already counted');
});

test('a cost of her own: its label stays on her device, it can be removed until it has been paid toward', () => {
  let p = G.addCost(begin(), K, { label: 'Neon sign', cadence: 'once', amount: 250 }, D);
  p = G.addCost(p, K, { label: 'Fresh flowers', cadence: 'monthly', ring: 'space', amount: 60 }, D);
  p = G.addCost(p, K, { label: 'Software she forgot', cadence: 'annual', ring: 'not-a-ring', amount: 120, kind: 'quote' }, D);
  const g = build(p);
  assert.deepEqual(g.money.setup.groups.find(x => x.from === 'you').lines.map(l => [l.id, l.label, l.amount, l.evidence]), [['mine:1', 'Neon sign', 250, 'allowance']]);
  assert.deepEqual([g.money.expenses['mine:2'].ring, g.money.expenses['mine:3'].ring, g.money.expenses['mine:3'].amount, g.money.expenses['mine:3'].billed], ['space', 'other', 10, 120]);
  assert.equal(G.removeCost(p, K, 'mine:1').ext.ledger.costs['mine:1'], undefined);
  const paid = G.payCost(p, K, 'mine:1', { id: 'card', amount: 250, on: D, settles: true });
  assert.deepEqual(G.removeCost(paid, K, 'mine:1'), paid, 'money spent stays spent');
  assert.equal(G.addCost(paid, K, { label: 'Another' }, D).ext.ledger.costs['mine:4'].cadence, 'once', 'a new cost takes the next free number');
  assert.ok(!JSON.stringify(G.shareable(p)).includes('Neon'));
});

test('a cost that does not apply to her leaves her totals and says so; one she paid toward cannot be skipped', () => {
  const p = G.skipCost(dayOne(), K, 'cost:location-deposit', true), l = line(p, 'cost:location-deposit');
  assert.deepEqual([l.evidence, l.state, l.amount, l.note], ['skipped', 'credited', 0, 'not-for-her']);
  assert.deepEqual(sums(setup(p)), [1270, 125, 1145]);
  assert.deepEqual(sums(setup(G.skipCost(p, K, 'cost:location-deposit', false))), [1270, 125, 1145], 'un-skipping it asks for the amount again');
  assert.equal(line(G.skipCost(p, K, 'cost:location-deposit', false), 'cost:location-deposit').evidence, 'needed');
  const paid = depositPaid(dayOne());
  assert.deepEqual(G.skipCost(paid, K, 'cost:location-deposit', true), paid);
});

test('one expense, one id: the steps that pay for it point at it, and several steps can share one bill', () => {
  const g = build(dayOne()), refs = id => g.roadmap.items.find(i => i.id === id).costRefs.map(r => r.id);
  assert.deepEqual(refs('step:biz-register'), ['cost:business-registration']);
  assert.deepEqual(refs('step:space-included'), ['cost:location-deposit', 'cost:rent', 'cost:utilities'], 'one step can carry several costs');
  for (const id of ['dec:skincare', 'step:sup-apply', 'step:sup-terms', 'step:sup-order', 'step:sup-receive']) assert.deepEqual(refs(id), ['need:skincare'], id);
  assert.deepEqual(g.money.expenses['need:skincare'].services, ['skin'], 'and it says which of her services it is for');
  const offered = g.roadmap.items.find(i => i.id === 'step:space-included').costRefs.find(r => r.id === 'cost:utilities');
  assert.deepEqual([offered.state, offered.amount], ['not-added', null], 'a cost she has not added yet can still be confirmed from its step');
  const ids = Object.keys(g.money.expenses);
  assert.equal(new Set(ids).size, ids.length);
});

test('the existing money reads are untouched by the ledger part', () => {
  const p = depositPaid(dayOne()), g = build(p), bare = build(Object.assign(clone(p), { ext: undefined }));
  for (const f of ['spent', 'quoted', 'planned', 'estimated', 'known', 'left', 'actualPaid', 'monthlyPlan', 'committed']) assert.equal(g.money[f], bare.money[f], f);
  assert.equal(g.money.known, 1145, 'the purchasing ledger still totals only purchases');
});

test('software on her list at a price the library does not have: her own monthly number, on the same line', () => {
  const BOOKING = 'need:booking:monthly';
  let g = guide(begin()), line = g.money.expenses[BOOKING];
  assert.equal(line.amount, null); assert.equal(line.evidence, 'needed'); assert.equal(line.cadence, 'monthly');
  const unknown = g.money.monthly.unknown;
  // Her number.
  let p = G.setCost(begin(), K, BOOKING, { amount: 29, kind: 'quote' }, D);
  assert.deepEqual(p.ext.ledger.costs[BOOKING], { amount: 29, kind: 'quote', on: D });
  g = guide(p); line = g.money.expenses[BOOKING];
  assert.deepEqual([line.amount, line.billed, line.evidence, line.state, line.note], [29, 29, 'quote', 'planned', 'your-number']);
  assert.equal(g.money.monthly.unknown, unknown - 1); assert.equal(g.money.monthly.total, 29);
  assert.equal(Object.keys(g.money.expenses).filter(id => id.startsWith('need:booking')).length, 1, 'one line, not two');
  // The bill has started.
  p = G.startCost(p, K, BOOKING, D);
  assert.deepEqual([guide(p).money.expenses[BOOKING].state, guide(p).money.expenses[BOOKING].activeOn], ['active', D]);
  // It is a bill, not a purchase: it is never skipped or paid off here, and it never reaches the one-time pipe.
  assert.deepEqual(G.skipCost(p, K, BOOKING, true), p); assert.deepEqual(G.payCost(p, K, BOOKING, { amount: 29, on: D }), p);
  assert.equal(guide(p).money.setup.total, guide(begin()).money.setup.total);
  // Taking her number away puts the line back to "needed".
  const back = G.startCost(G.setCost(p, K, BOOKING, { amount: '' }), K, BOOKING, '');
  assert.equal(back.ext, undefined); assert.equal(guide(back).money.expenses[BOOKING].evidence, 'needed');
  // Only something on a list we know: an id that is not a need is not kept.
  assert.equal(G.setCost(begin(), K, 'need:not-a-need:monthly', { amount: 5 }, D).ext, undefined);
  assert.equal(G.normalize({ ...begin(), ext: { ledger: { costs: { [BOOKING]: { amount: 29, kind: 'quote', na: true, payments: [{ id: 'a', amount: 9 }], label: 'mine' } } } } }).ext.ledger.costs[BOOKING].payments, undefined);
});

test('confirming a step for a monthly bill: the first payment gives her monthly number and starts the bill', () => {
  const BOOKING = 'need:booking:monthly';
  let p = G.confirmStepCost(begin(), K, BOOKING, { stepId: 'step:booking-start', action: 'paid', amount: 35, asOf: D });
  let line = guide(p).money.expenses[BOOKING];
  assert.deepEqual([line.amount, line.evidence, line.state, line.activeOn], [35, 'quote', 'active', D]);
  assert.equal(p.buy.booking, undefined, 'no purchase is invented for a subscription');
  p = G.confirmStepCost(begin(), K, BOOKING, { action: 'quote', amount: 35, asOf: D });
  assert.equal(guide(p).money.expenses[BOOKING].state, 'planned');
  assert.deepEqual(G.confirmStepCost(begin(), K, BOOKING, { action: 'part', amount: 10, asOf: D }), begin());
});

test('a deposit is cash she needs on day one, and it is not an expense: it is in her total and named apart', () => {
  let p = G.setCost(begin(), K, 'cost:location-deposit', { amount: 1200 }, D);
  p = G.setCost(p, K, 'cost:business-registration', { amount: 125, kind: 'quote' }, D);
  let g = guide(p);
  assert.equal(g.money.expenses['cost:location-deposit'].refundable, true);
  assert.equal(g.money.expenses['cost:business-registration'].refundable, false);
  assert.deepEqual([g.money.setup.total, g.money.setup.refundable], [1325, 1200], 'the deposit is in the total, and the total says how much of it may come back');
  // Paying it does not make it an expense; a deposit that does not apply to her is not counted.
  assert.equal(guide(G.payCost(p, K, 'cost:location-deposit', { amount: 1200, on: D, settles: true })).money.setup.refundable, 1200);
  assert.equal(guide(G.skipCost(p, K, 'cost:location-deposit', true)).money.setup.refundable, 0);
  assert.equal(guide(begin()).money.setup.refundable, 0, 'with no amount there is nothing to name');
  assert.equal('refundable' in guide(p).money.monthly, false, 'a monthly bill is never a deposit');
});

test('two things that do the same job are named for her to decide, and nothing is removed for her', () => {
  assert.deepEqual(guide(begin()).money.monthly.overlaps, []);
  const HAS_SITE = A({ digital: ['website'] });
  // She already has a website, and the booking software she chose gives her a booking page.
  let p = G.choose(begin(), K, 'dec:booking', 'gg', D);
  let g = guide(p, { answers: HAS_SITE });
  assert.deepEqual(g.money.monthly.overlaps.map(o => [o.kind, o.job, o.by, o.line]), [['already-have', 'booking page', ['GlossGenius Standard'], '']]);
  assert.equal(g.money.monthly.overlaps[0].message, K.connect.ledger.overlap.alreadyHave);
  assert.deepEqual(guide(p).money.monthly.overlaps, [], 'without a website of her own there is nothing to connect');
  // A website bill is still offered, and says her booking software already covers it.
  assert.deepEqual(g.money.monthly.more.find(m => m.id === 'cost:website').coveredBy, ['GlossGenius Standard']);
  assert.deepEqual(guide(begin()).money.monthly.more.find(m => m.id === 'cost:website').coveredBy, []);
  // She pays for a website anyway: the bill stays in her total, and the overlap is named on that line.
  p = G.setCost(p, K, 'cost:website', { amount: 17, kind: 'quote' }, D);
  g = guide(p);
  assert.deepEqual(g.money.monthly.overlaps.map(o => [o.kind, o.line, o.by]), [['covered-cost', 'cost:website', ['GlossGenius Standard']]]);
  assert.equal(g.money.expenses['cost:website'].amount, 17);
  assert.equal(g.money.monthly.total, g.money.expenses['cost:website'].amount + g.money.expenses['need:booking:monthly'].amount);
  // Two tools she chose that both take bookings.
  const answers = A({ role: 'rn', services: ['skin', 'micro'] });
  p = G.setBuy(G.choose(begin(), K, 'dec:booking', 'gg', D), K, 'records', { product: 'MMV-052' }, D);
  const two = guide(p, { answers }).money.monthly.overlaps.filter(o => o.kind === 'two-tools');
  assert.deepEqual(two.map(o => o.job), ['booking', 'payments']);
  assert.equal(two[0].by.length, 2); assert.equal(two[0].message, K.connect.ledger.overlap.twoTools);
});
