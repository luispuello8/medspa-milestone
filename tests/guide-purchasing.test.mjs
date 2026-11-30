import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const LEDGER = JSON.parse(readFileSync(new URL('../knowledge/research/vendor-ledger.json', import.meta.url), 'utf8'));
const TODAY = '2026-11-30';

const answers = () => ({ blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], microDevice: 'consider', region: 'Massachusetts', role: 'np', foundation: 'started', location: 'secured', owned: ['linens'], suppliers: 'new', digital: [] });
const fresh = () => ({ v: 1, startedOn: TODAY, openingDate: G.addDays(TODAY, 98) });
const build = (p, a) => G.build({ answers: a || answers(), progress: p, knowledge: K, asOf: TODAY });
const menu = (p, later) => { ['skin', 'micro'].forEach(s => { p = G.setMenu(p, K, s, 'place', (later || []).includes(s) ? 'later' : 'now'); }); return p; };
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const stepOf = (g, id) => g.areas.flatMap(a => a.steps).find(s => s.id === id);

test('the catalog in the guide is the checked ledger, unchanged', () => {
  assert.equal(K.catalog.records.length, LEDGER.records.length);
  LEDGER.records.forEach((r, i) => ['id', 'vendor', 'product', 'upfront', 'monthly', 'regular', 'basis', 'source'].forEach(k => assert.deepEqual(K.catalog.records[i][k], r[k] === undefined ? null : r[k], r.id + ' ' + k)));
  assert.equal(K.catalog.records.filter(r => r.photo).length, 0, 'no manufacturer photos: we use our own pictures and link to the product');
});

test('regular price is the baseline, a promotion is apart, a quote has no number', () => {
  const p = G.price(K.catalog.records.find(r => r.id === 'MMV-001'));
  assert.deepEqual([p.kind, p.upfront, p.promo], ['cash', 2950, 1999]);
  assert.equal(G.price(K.catalog.records.find(r => r.id === 'MMV-026')).kind, 'quote');
});

test('her list follows her services and what she owns', () => {
  const g = build(menu(fresh()));
  assert.equal(need(g, 'linens').state, 'owned');
  assert.equal(need(g, 'chair').state, 'open');
  assert.ok(need(g, 'chair').products.length >= 7);
  assert.ok(!g.shop.needs.some(n => n.products.some(p => p.record.category.startsWith('Laser'))));
});

test('choosing a bed puts that product in her plan at its listed price', () => {
  let p = menu(fresh());
  p = G.choose(p, K, 'dec:bed', 'electric', TODAY);
  const g = build(p), chair = need(g, 'chair');
  assert.equal(chair.state, 'researching');
  assert.equal(chair.product.id, 'MMV-029');
  assert.equal(chair.cost.kind, 'listed');
  assert.equal(g.money.planned, 899);
  assert.equal(g.money.spent, 0);
  assert.ok(stepOf(g, 'step:bed-check') && !stepOf(g, 'step:bed-check').done);
  assert.match(stepOf(g, 'step:bed-check').assist.message, /the SkinAct Cosmo electric/);
});

test('quote, order and delivery are one purchase and are never counted twice', () => {
  let p = G.choose(menu(fresh()), K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(p, K, 'chair', { quote: 612.5, eta: G.addDays(TODAY, 14) }, TODAY);
  let g = build(p);
  assert.equal(need(g, 'chair').state, 'quoted');
  assert.deepEqual([g.money.planned, g.money.quoted, g.money.spent], [0, 612.5, 0]);
  assert.ok(stepOf(g, 'step:bed-check').done, 'the quote step is done because a quote exists');
  assert.ok(!stepOf(g, 'step:bed-order').done);

  p = G.setBuy(p, K, 'chair', { status: 'ordered', paid: 598, ref: 'A-1001' }, TODAY);
  g = build(p);
  assert.deepEqual([g.money.planned, g.money.quoted, g.money.spent], [0, 0, 598]);
  assert.ok(stepOf(g, 'step:bed-order').done);
  assert.ok(!stepOf(g, 'step:bed-receive').done, 'ordered is not received');

  p = G.setBuy(p, K, 'chair', { status: 'received', receivedOn: '2099-01-01' }, TODAY);
  g = build(p);
  assert.equal(need(g, 'chair').buy.receivedOn, TODAY, 'a delivery is never dated in the future');
  assert.equal(g.money.spent, 598);
  assert.ok(stepOf(g, 'step:bed-receive').done);
});

test('a purchase step cannot be ticked done without the purchase reaching that stage', () => {
  let p = G.choose(menu(fresh()), K, 'dec:bed', 'manual', TODAY);
  p = G.setStep(p, K, 'step:bed-order', true, TODAY);
  assert.ok(!stepOf(build(p), 'step:bed-order').done);
});

test('money already spent stays spent when the plan changes', () => {
  let p = G.choose(menu(fresh()), K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(p, K, 'chair', { status: 'ordered', paid: 500 }, TODAY);
  p = G.choose(p, K, 'dec:bed', 'electric', TODAY);
  assert.equal(need(build(p), 'chair').product.id, 'MMV-027', 'a committed order is not silently replaced');
  p = G.setBuy(p, K, 'chair', { status: 'dropped' }, TODAY);
  const g = build(p);
  assert.equal(g.money.spent, 500);
  assert.equal(g.money.history.length, 1);
  assert.ok(!stepOf(g, 'step:bed-receive'), 'its remaining steps leave with it');
});

test('an unknown price is never zero and is named', () => {
  let p = menu(fresh());
  p = G.setBuy(p, K, 'micro-device', { status: 'awaiting', product: 'MMV-026' }, TODAY);
  p = G.setCapital(p, 15000);
  const g = build(p);
  assert.equal(g.money.unpriced.length, 1);
  assert.equal(g.money.known, 0);
  assert.equal(g.money.left, 15000);
  assert.equal(g.money.complete, false);
  assert.ok(g.money.unchosen.some(n => n.id === 'light'), 'a priced item she has not chosen is named, not hidden');
  assert.equal(g.money.unchecked.length, 0, 'every room item now has checked options');
});

test('moving a service to later takes its purchases out of the budget', () => {
  let p = menu(fresh());
  p = G.setBuy(p, K, 'records', { product: 'MMV-052' }, TODAY);
  assert.equal(build(p).money.planned, 399);
  p = menu(p, ['micro']);
  const g = build(p);
  assert.equal(need(g, 'records').state, 'waits');
  assert.equal(g.money.planned, 0);
  assert.equal(g.money.monthlyPlan, 0);
});

test('two tools that both take bookings are raised with the monthly at stake', () => {
  let p = menu(fresh());
  p = G.setBuy(p, K, 'booking', { product: 'MMV-042' }, TODAY);
  p = G.setBuy(p, K, 'records', { product: 'MMV-052' }, TODAY);
  const g = build(p);
  assert.equal(g.money.overlaps.length, 1);
  assert.equal(g.money.overlaps[0].keep.id, 'records');
  assert.equal(g.money.overlaps[0].monthly, 49);
  assert.equal(g.money.monthlyPlan, 64);
});

test('saying she already owns a bed keeps it off her purchases', () => {
  const p = G.choose(menu(fresh()), K, 'dec:bed', 'owned', TODAY);
  const g = build(p);
  assert.equal(need(g, 'chair').state, 'owned');
  assert.equal(g.money.planned, 0);
  assert.ok(stepOf(g, 'step:bed-own') && !stepOf(g, 'step:bed-check'));
});

test('changing a decision is kept in her history and updates the plan', () => {
  let p = G.choose(menu(fresh()), K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(p, K, 'chair', { quote: 600 }, TODAY);
  p = G.choose(p, K, 'dec:bed', 'electric', TODAY);
  const g = build(p);
  assert.equal(need(g, 'chair').product.id, 'MMV-029');
  assert.equal(need(g, 'chair').buy.quote, null, 'the old quote was for the other bed');
  assert.ok(g.log.some(e => e.kind === 'decision' && e.from === 'manual' && e.to === 'electric'));
});

test('her own words stay on her device; choices, amounts and dates may be saved online', () => {
  let p = G.choose(menu(fresh()), K, 'dec:bed', 'other', TODAY, 'Bed from a friend');
  p = G.setBuy(p, K, 'chair', { quote: 300, ref: 'private ref' }, TODAY);
  p = G.noteStep(p, K, 'step:room-measure', '10 by 12, door 32 in');
  const safe = G.shareable(p);
  assert.equal(safe.buy.chair.quote, 300);
  assert.equal(safe.buy.chair.name, undefined);
  assert.equal(safe.buy.chair.ref, undefined);
  assert.equal((safe.steps['step:room-measure'] || {}).note, undefined);
  assert.equal(G.normalize(p).steps['step:room-measure'].note, '10 by 12, door 32 in');
});

test('a candle she lit that has work on it again asks for a review', () => {
  let p = menu(fresh());
  p = G.markLit(p, K, 'room', TODAY);
  const room = build(p).areas.find(a => a.id === 'room');
  assert.equal(room.done, false);
  assert.equal(room.review, true);
});

test('every step has prepared help, and messages use her own details', () => {
  K.steps.forEach(s => assert.ok(s.assist, s.id + ' has no prepared help'));
  let p = G.choose(menu(fresh()), K, 'dec:skincare', 'circadia', TODAY);
  const s = stepOf(build(p), 'step:sup-apply');
  assert.match(s.assist.message, /nurse practitioner/);
  assert.match(s.assist.message, /Massachusetts/);
  assert.match(s.assist.message, /facials and microneedling/);
  assert.match(s.assist.message, /Circadia/);
  assert.ok(!/[{}]/.test(s.assist.message));
});

test('malformed purchases are dropped, never trusted', () => {
  const p = G.normalize({ buy: { chair: { status: 'stolen', paid: 5 }, 'bad key': { status: 'owned' }, light: { status: 'ordered', paid: -4, product: '<script>' } }, capital: 'lots' });
  assert.deepEqual(Object.keys(p.buy), ['light']);
  assert.deepEqual(p.buy.light, { status: 'ordered' });
  assert.equal(p.capital, null);
});

test('options she is comparing keep their own quotes and never touch her budget', () => {
  let p = menu(fresh());
  p = G.setCandidate(p, K, 'skincare', 'MMV-036', { quote: 640, note: 'minimum 500' });
  p = G.setCandidate(p, K, 'skincare', 'MMV-035', { quote: 410 });
  let g = build(p), skin = need(g, 'skincare');
  assert.deepEqual(skin.candidates.map(c => [c.id, c.quote]), [['MMV-036', 640], ['MMV-035', 410]]);
  assert.equal(g.money.known, 0, 'comparing is not buying');
  p = G.setCandidate(p, K, 'skincare', 'MMV-037', {});
  p = G.setCandidate(p, K, 'skincare', 'MMV-038', {});
  assert.equal(need(build(p), 'skincare').candidates.length, 3, 'three at most');
  p = G.setBuy(p, K, 'skincare', { product: 'MMV-035', quote: 410 }, TODAY);
  g = build(p);
  assert.equal(g.money.quoted, 410);
  assert.ok(!need(g, 'skincare').candidates.some(c => c.id === 'MMV-035'), 'the chosen one leaves the comparison');
  assert.equal(G.shareable(p).compare.skincare['MMV-036'].note, undefined, 'her notes stay on her device');
  p = G.setCandidate(p, K, 'skincare', 'MMV-036', null);
  assert.ok(!need(build(p), 'skincare').candidates.some(c => c.id === 'MMV-036'));
});

test('spaces she is considering are compared on her own needs, and only one is picked', () => {
  let p = fresh();
  p = G.setSpace(p, 's1', { name: 'Suite on Main', rent: 1200, has: { sink: true, door: true } });
  p = G.setSpace(p, 's2', { rent: 950, has: { sink: true, door: true, storage: true, parking: true }, use: 'yes' });
  p = G.setSpace(p, 's1', { picked: true });
  p = G.setSpace(p, 's2', { picked: true });
  const a = answers(); a.location = 'searching';
  const g = build(p, a);
  assert.equal(g.spaces.checks.length, 5);
  assert.deepEqual(g.spaces.items.map(s => [s.id, s.rent, s.met, s.picked]), [['s1', 1200, 2, false], ['s2', 950, 4, true]]);
  const safe = G.shareable(p);
  assert.equal(safe.spaces[0].name, undefined);
  assert.equal(safe.spaces[0].rent, 1200);
  assert.equal(build(G.setSpace(p, 's1', null), a).spaces.items.length, 1);
  assert.equal(G.normalize({ spaces: [{ id: 'bad', rent: 5 }, { id: 's1', rent: -2, has: { 'x y': true } }] }).spaces.length, 1);
});

test('her stack shows what each tool covers, what is doubled and what is missing', () => {
  let p = menu(fresh());
  let jobs = Object.fromEntries(build(p).stack.map(j => [j.id, j.status]));
  assert.deepEqual(jobs, { email: 'open', booking: 'open', payments: 'open', 'clinical records': 'open', 'booking page': 'open' });
  p = G.choose(p, K, 'dec:email', 'google', TODAY);
  p = G.setBuy(p, K, 'booking', { product: 'MMV-042' }, TODAY);
  p = G.setBuy(p, K, 'records', { product: 'MMV-052' }, TODAY);
  jobs = Object.fromEntries(build(p).stack.map(j => [j.id, j.status]));
  assert.deepEqual(jobs, { email: 'covered', booking: 'double', payments: 'double', 'clinical records': 'covered', 'booking page': 'covered' });
  const facialsOnly = answers(); facialsOnly.services = ['skin']; facialsOnly.digital = ['booking'];
  const g = build(G.setMenu(fresh(), K, 'skin', 'place', 'now'), facialsOnly);
  assert.ok(!g.stack.some(j => j.id === 'clinical records'), 'no clinical records job without a clinical service');
  assert.equal(g.stack.find(j => j.id === 'booking').status, 'today', 'what she already uses counts');
});

test('steps that someone else must confirm point to official sources, and plans can be compared', () => {
  const p = G.choose(menu(fresh()), K, 'dec:booking', 'square', TODAY);
  const g = build(p);
  assert.equal(stepOf(g, 'step:booking-start').assist.view, 'tiers');
  assert.ok(K.catalog.records.filter(r => r.vendor === 'Square').length >= 3, 'there are plans to compare');
  const reg = K.steps.find(s => s.id === 'step:biz-register');
  assert.equal(reg.assist.sources, true);
  assert.ok(g.official && g.official.links.length > 0, 'Massachusetts has checked official links');
  const elsewhere = answers(); elsewhere.region = 'Wyoming';
  assert.equal(build(menu(fresh()), elsewhere).official, null, 'a state we have not checked says so');
});
