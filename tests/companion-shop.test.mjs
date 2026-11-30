import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const S = require('../public/companion-shop.js');
const CAT = require('../public/companion-catalog.js');
const LEDGER = JSON.parse(readFileSync(new URL('../knowledge/research/vendor-ledger.json', import.meta.url), 'utf8'));

const emma = { services: ['skin', 'micro'], owned: ['linens'] };
const menuBoth = { done: true, now: [{ id: 'skin' }, { id: 'micro' }], later: [] };
const menuFacials = { done: true, now: [{ id: 'skin' }], later: [{ id: 'micro' }] };
const need = (list, id) => list.needs.find(n => n.id === id);

test('the browser catalog is the checked ledger, unchanged', () => {
  assert.equal(CAT.records.length, LEDGER.records.length);
  LEDGER.records.forEach((r, i) => {
    const c = CAT.records[i];
    ['id', 'vendor', 'product', 'upfront', 'monthly', 'regular', 'basis', 'source'].forEach(k => assert.deepEqual(c[k], r[k] === undefined ? null : r[k], r.id + ' ' + k));
  });
});

test('regular price is the baseline and a promotion is kept apart', () => {
  const p = S.price(CAT.records.find(r => r.id === 'MMV-001'));
  assert.equal(p.kind, 'cash'); assert.equal(p.upfront, 2950); assert.equal(p.promo, 1999);
  assert.equal(S.price(CAT.records.find(r => r.id === 'MMV-026')).kind, 'quote');
  const lease = S.price(CAT.records.find(r => r.id === 'MMV-014'));
  assert.equal(lease.kind, 'lease'); assert.equal(lease.monthly, 999);
});

test('her list follows her services and keeps what she owns off it', () => {
  const list = S.openingList(emma, menuBoth, {}, CAT);
  assert.equal(need(list, 'linens').state, 'owned');
  assert.equal(need(list, 'chair').state, 'open');
  assert.ok(need(list, 'chair').products.length >= 7);
  assert.equal(need(list, 'micro-device').tier, 'essential');
  assert.ok(!list.needs.some(n => n.products.some(p => p.record.category.startsWith('Laser'))), 'no laser: not a supported service');
});

test('moving a service to later moves its needs out of the budget', () => {
  const plan = { items: { 'MMV-052': { status: 'planned' }, 'MMV-029': { status: 'planned' } } };
  const both = S.budget(S.openingList(emma, menuBoth, plan, CAT), plan);
  const facials = S.budget(S.openingList(emma, menuFacials, plan, CAT), plan);
  assert.equal(need(S.openingList(emma, menuFacials, plan, CAT), 'micro-device').state, 'waits');
  assert.equal(both.planned, 899 + 399);
  assert.equal(facials.planned, 899, 'the records platform waits with microneedling');
  assert.equal(facials.waiting.length, 1);
});

test('an unknown price is never counted as zero, and the budget says it is incomplete', () => {
  const plan = { capital: 15000, items: { 'MMV-026': { status: 'planned' }, 'MMV-001': { status: 'planned' } }, bills: { rent: 1200, insurance: 90, other: 150 } };
  const b = S.budget(S.openingList(emma, menuBoth, plan, CAT), plan);
  assert.equal(b.unpriced.length, 1);
  assert.equal(b.planned, 2950);
  assert.equal(b.promo, 951);
  assert.equal(b.left, 15000 - 2950);
  assert.equal(b.complete, false);
  assert.ok(b.unchecked.some(n => n.id === 'light'), 'unpriced room items are named, not hidden');
});

test('buying records what she paid, or the listed price flagged as such', () => {
  const plan = { items: { 'MMV-029': { status: 'bought', paid: 820 }, 'MMV-016': { status: 'bought' } } };
  const b = S.budget(S.openingList(emma, menuBoth, plan, CAT), plan);
  assert.equal(b.spent, 820 + 899);
  assert.equal(b.spentAtList, 1);
  assert.equal(need(S.openingList(emma, menuBoth, plan, CAT), 'chair').state, 'bought');
});

test('two tools that both take bookings are raised as a question with the monthly at stake', () => {
  const plan = { items: { 'MMV-042': { status: 'planned' }, 'MMV-052': { status: 'planned' } } };
  const b = S.budget(S.openingList(emma, menuBoth, plan, CAT), plan);
  assert.equal(b.overlaps.length, 1);
  assert.equal(b.overlaps[0].keep.id, 'MMV-052');
  assert.equal(b.overlaps[0].monthly, 49);
  assert.equal(b.monthlyPlan, 49 + 15);
  const one = { items: { 'MMV-042': { status: 'planned' } } };
  assert.equal(S.budget(S.openingList(emma, menuBoth, one, CAT), one).overlaps.length, 0);
});

test('a decision she made in the guide puts the matching options first', () => {
  const list = S.openingList(emma, menuBoth, {}, CAT, { 'dec:bed': 'An electric bed' });
  const chair = need(list, 'chair');
  assert.ok(chair.products[0].match);
  assert.match(chair.products[0].record.product.toLowerCase(), /electric/);
});
