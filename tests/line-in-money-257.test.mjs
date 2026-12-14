/* Build 257 (engine 1.8.56; Lu, December 13, 2026: "if I picked a skin line it needs to be included, then we will worry
   about pricing later"). A skincare product she picked in Services makes its brand's opening order appear in Money,
   with no figure, before she has put it on her menu. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as f from './fixtures/connected-lib.mjs';

const { G, K, D, CLEANSER } = f;
const guide = p => f.guide(p), sync = p => G.syncOpeningInventory(f.input(p));
const rows = p => guide(p).money.board.setup.groups.flatMap(x => x.lines);
const orders = p => rows(p).filter(l => l.openingOrder).map(l => [l.label, l.amount, l.status]);
const open = () => G.setApproaches(G.setIntent(f.begin(), K, 'skin', 'open', D), K, 'skin', ['hands-on'], D);

test('a product she picked in Services brings its brand order into Money, with no figure', () => {
  const before = sync(open()), picked = sync(G.collect(open(), K, CLEANSER, { state: 'interested' }, D));
  assert.deepEqual(guide(before).openingOrders, []);
  const order = guide(picked).openingOrders[0];
  assert.deepEqual([guide(picked).openingOrders.length, order.label, order.inVision, order.products, order.listed, order.budget, order.quote], [1, 'Face Reality opening order', true, [], null, null, null]);
  assert.deepEqual(orders(picked), [['Face Reality opening order', null, 'missing']]);
  assert.equal(guide(picked).money.board.setup.total, guide(before).money.board.setup.total, 'her total does not move');
  assert.equal(guide(picked).money.board.setup.missing, guide(before).money.board.setup.missing + 1, 'one more amount to add');
});

test('a picked product is not in the order until she plans to use it', () => {
  const planned = sync(G.collect(open(), K, CLEANSER, { state: 'planned' }, D));
  assert.deepEqual(guide(planned).openingOrders[0].products.map(x => x.id), ['vision:' + CLEANSER]);
  const picked = sync(G.collect(open(), K, CLEANSER, { state: 'interested' }, D));
  assert.equal(G.selectInventorySummary(guide(picked)).items.some(i => i.id === 'vision:' + CLEANSER), false, 'her shelf list does not ask her to order it');
});

test('a service she is only considering brings no order', () => {
  const later = sync(G.setIntent(G.collect(open(), K, CLEANSER, { state: 'interested' }, D), K, 'skin', 'later', D));
  assert.deepEqual(guide(later).openingOrders, []);
});

test('Build 257 ships engine 1.8.56 and loads it fresh', () => {
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const b = JSON.parse(read('release-manifest.json')).builds.find(x => x.build === 257), page = read('public/companion.html');
  assert.ok(b && b.engine === '1.8.56', 'Build 257 shipped 1.8.56; later builds move the engine on');
  for (const src of ['/launch-guide.js?v=', '/launch-guide-parts.js?v=']) assert.ok(Number(page.split(src)[1].split('"')[0]) >= 257, src);
  assert.doesNotMatch(JSON.stringify(b), /—/);
});
