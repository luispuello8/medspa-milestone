/* Build 250 (engine 1.8.54, plan format 17): one opening order per skincare brand.

   The founder, December 13, 2026 (test site only): "One opening-order record per skincare brand. Keep the founder's
   estimated budget, supplier quote and actual payments separate. Count the applicable opening expense only once.
   Automatically connect products selected in Services to their respective brand. Allow founders to manually add a
   skincare line directly from Money. Allow individual purchases and starter bundles without double-counting products
   covered by an opening order. Preserve quotes, payments and existing purchasing commitments when the founder changes
   her vision. Unknown prices must remain unresolved rather than defaulting to zero. Budgeting for products must not
   automatically mark them as received or owned."

   Each test below is one of those sentences. The sample plan opens a signature facial with two Face Reality products
   and one Christina peel (tests/fixtures/connected-lib.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, clone, guide, input, lockedMenu, CLEANSER, MASK, ENZYME } from './fixtures/connected-lib.mjs';

const FR = 'vision:brand:brand:face-reality', CHRISTINA = 'vision:brand:brand:christina', SKIN_SCRIPT = 'vision:brand:brand:skin-script';
const sync = (p, more) => G.syncOpeningInventory(input(p, more));
const edit = (p, id, patch, more) => G.updateOpeningInventory(input(p, more), id, patch);
const pay = (p, id, amount, key = 'p1') => G.payCost(p, K, 'inv:' + id, { id: key, amount, on: D });
const rows = g => g.money.board.setup.groups.flatMap(x => x.lines.map(l => ({ ...l, group: x.key })));
const row = (g, id) => rows(g).find(l => l.sourceEntityId === id) || null;
const order = (g, id) => g.openingOrders.find(o => o.id === id) || null;
const total = g => g.money.board.setup.total;
const item = (g, id) => G.selectInventorySummary(g).items.find(i => i.id === id) || null;
const orderItem = (g, id) => G.selectInventorySummary(g).orders.find(i => i.id === id) || null;
const start = () => sync(lockedMenu());

test('every skincare brand of her opening vision has one opening order, and the products she picked join it', () => {
  const g = guide(start());
  assert.deepEqual(g.openingOrders.map(o => [o.id, o.label, o.inVision, o.manual]), [
    [FR, 'Face Reality opening order', true, false],
    [CHRISTINA, 'Christina opening order', true, false]]);
  assert.deepEqual(order(g, FR).products.map(p => p.id), ['vision:' + CLEANSER, 'vision:' + MASK], 'her Face Reality picks are in the Face Reality order');
  assert.deepEqual(order(g, CHRISTINA).products.map(p => p.id), ['vision:' + ENZYME]);
  // One Money row per order, under Professional skincare; no row per bottle.
  const skin = g.money.board.setup.groups.find(x => x.key === 'skincare');
  assert.deepEqual([skin.label, skin.chapter.number, skin.lines.map(l => l.label)], ['Professional skincare', '01', ['Face Reality opening order', 'Christina opening order']]);
  assert.ok(!rows(g).some(l => /cleanser|mask|peel/i.test(l.label)), 'a product in an order has no row of its own');
  assert.deepEqual([item(g, 'vision:' + CLEANSER).covered, item(g, 'vision:' + CLEANSER).orderPlaced], [true, false], 'counted in its order, which is not placed yet');
  // The library's prices for these products are retail prices, for reference only: they are never the order's figure.
  assert.deepEqual([row(g, FR).status, row(g, FR).amount, order(g, FR).listed], ['missing', null, null]);
});

test('the acceptance case: a budget, a line she adds herself and a quote, each counted once; a payment never makes the order smaller', () => {
  let p = start();
  const base = total(guide(p));
  p = edit(p, FR, { budget: 800 });
  let g = guide(p);
  assert.equal(total(g), base + 800, 'her $800 Face Reality budget is in To open');
  assert.deepEqual([row(g, FR).status, row(g, FR).amount, row(g, FR).openingOrder.budget], ['mine', 800, 800]);
  p = edit(p, SKIN_SCRIPT, { manual: true, budget: 400 });
  g = guide(p);
  assert.equal(total(g), base + 1200, 'a Skin Script line she added in Money, with a $400 budget');
  assert.deepEqual([order(g, SKIN_SCRIPT).label, order(g, SKIN_SCRIPT).manual, order(g, SKIN_SCRIPT).inVision, row(g, SKIN_SCRIPT).group], ['Skin Script opening order', true, false, 'skincare']);
  p = edit(p, FR, { confirmedPrice: 950 });
  g = guide(p);
  assert.equal(total(g), base + 1350, "the supplier's $950 quote takes the place of her $800 budget: +$150, never both");
  assert.deepEqual([order(g, FR).budget, order(g, FR).quote, row(g, FR).evidence], [800, 950, 'quote'], 'her budget and the quote are kept apart');
  p = pay(p, FR, 300, 'deposit');
  g = guide(p);
  assert.equal(total(g), base + 1350, 'a $300 deposit changes nothing in the total');
  assert.deepEqual([row(g, FR).amount, row(g, FR).openingOrder.paid, row(g, FR).openingOrder.remaining], [950, 300, 650]);
  assert.deepEqual(p.ext.ledger.costs['inv:' + FR], { payments: [{ id: 'deposit', amount: 300, on: D }] }, 'the payment is kept by the ledger, apart from the budget and the quote');
  assert.equal(p.ext.inventory.records[FR].budget, 800);
  assert.equal(p.ext.inventory.records[FR].confirmedPrice, 950);
  assert.ok(g.money.verified.receipts.some(r => r.expense === 'inv:' + FR && r.amount === 300), 'the deposit is a receipt');
  // Paid in full: the receipts are the order.
  g = guide(G.payCost(p, K, 'inv:' + FR, { id: 'deposit', amount: 950, on: D, settles: true }));
  assert.deepEqual([row(g, FR).amount, row(g, FR).evidence, total(g)], [950, 'paid', base + 1350]);
});

test('a product bought apart from its order keeps its own row, one she owns costs nothing, and neither is counted in the order', () => {
  let p = edit(start(), FR, { budget: 800 });
  const base = total(guide(p));
  p = edit(p, 'vision:' + CLEANSER, { confirmedPrice: 38 });
  let g = guide(p);
  assert.deepEqual([row(g, 'vision:' + CLEANSER).amount, row(g, 'vision:' + CLEANSER).status], [38, 'mine'], 'bought on its own: its own row');
  assert.equal(total(g), base + 38);
  assert.deepEqual(order(g, FR).products.map(x => [x.id, x.separate]), [['vision:' + CLEANSER, true], ['vision:' + MASK, false]]);
  p = edit(p, 'vision:' + MASK, { owned: true, whereStatus: 'at_home' });
  g = guide(p);
  assert.deepEqual([row(g, 'vision:' + MASK).status, row(g, 'vision:' + MASK).amount], ['owned', 0]);
  assert.equal(total(g), base + 38, 'the order keeps her budget; what she owns adds nothing');
  // A starter bundle she picks joins its brand's order, and bought apart it is counted once, on its own row.
  const bundle = K.brands.find(b => b.id === 'brand:circadia').offers.find(o => o.kind === 'bundle');
  let q = G.setPreference(start(), K, 'skincare', { brands: ['brand:circadia'] }, D);
  q = sync(G.collect(q, K, bundle.id, { state: 'planned' }, D));
  g = guide(q);
  assert.ok(order(g, 'vision:brand:brand:circadia').products.some(x => x.id === 'vision:' + bundle.id), 'the bundle is in the Circadia order');
  assert.equal(row(g, 'vision:' + bundle.id), null);
  q = edit(q, 'vision:' + bundle.id, { confirmedPrice: 210 });
  g = guide(q);
  assert.deepEqual([row(g, 'vision:' + bundle.id).amount, row(g, 'vision:brand:brand:circadia').amount], [210, null], 'the bundle on its row; the order still needs her figure');
});

test('a change in her vision keeps a quote, a payment and an order she added; a budget alone waits for its brand to come back', () => {
  let p = edit(start(), FR, { budget: 800 });
  p = edit(p, CHRISTINA, { confirmedPrice: 500 });
  p = edit(p, SKIN_SCRIPT, { manual: true });
  p = pay(p, 'vision:brand:brand:circadia', 100);   // no such order: nothing is paid
  assert.equal(p.ext.ledger, undefined, 'a payment toward an order she does not have is not kept');
  for (const id of [CLEANSER, MASK, ENZYME]) p = G.collect(p, K, id, null, D);
  p = sync(p);
  let g = guide(p);
  assert.deepEqual(g.openingOrders.map(o => [o.id, o.inVision]), [[CHRISTINA, false], [SKIN_SCRIPT, false]], "Christina's quote and the line she added stay");
  assert.equal(row(g, CHRISTINA).amount, 500);
  assert.equal(order(g, FR), null, 'a budget alone does not keep a brand she took out');
  assert.equal(p.ext.inventory.records[FR].budget, 800, 'but her budget is kept');
  p = sync(G.collect(p, K, CLEANSER, { state: 'planned' }, D));
  g = guide(p);
  assert.deepEqual([order(g, FR).budget, row(g, FR).amount], [800, 800], 'picked again, the brand brings its budget back');
  // A payment keeps an order too.
  let q = pay(start(), FR, 120);
  q = sync(G.collect(G.collect(q, K, CLEANSER, null, D), K, MASK, null, D));
  g = guide(q);
  assert.deepEqual([order(g, FR).inVision, row(g, FR).openingOrder.paid], [false, 120]);
});

test('unknown is never zero: an order is priced from the listed prices only when every product in it has one that can be checked', () => {
  // Our library reads retail prices for these products. In a copy where two are professional prices read on the page,
  // the Face Reality order is their sum, with its source and the day it was read.
  const KP = clone(K), fr = KP.brands.find(b => b.id === 'brand:face-reality');
  for (const o of fr.offers.filter(o => o.id === CLEANSER || o.id === MASK)) o.priceKind = 'account';
  const more = { knowledge: KP };
  let g = guide(sync(lockedMenu(), more), more);
  assert.deepEqual(order(g, FR).products.map(x => x.estPrice), [33, 42]);
  assert.deepEqual([order(g, FR).listed.amount, row(g, FR).status, row(g, FR).amount], [75, 'estimate', 75]);
  assert.ok(row(g, FR).source.url.startsWith('https://facerealityskincare.com/products/') && row(g, FR).source.checkedOn === '2026-12-01', 'an estimate says where its prices were read, and when');
  // Her budget wins over the listed prices.
  g = guide(edit(sync(lockedMenu(), more), FR, { budget: 500 }, more), more);
  assert.deepEqual([row(g, FR).status, row(g, FR).amount], ['mine', 500]);
  // One product without a checkable price leaves the order unknown, whatever the others cost.
  g = guide(start());
  assert.deepEqual([order(g, CHRISTINA).listed, row(g, CHRISTINA).amount, row(g, CHRISTINA).status], [null, null, 'missing']);
  assert.ok(g.money.board.setup.groups.find(x => x.key === 'skincare').missing >= 1, 'Money counts it as missing');
});

test('a budget is never a purchase: nothing is ordered, received or owned, and Place your first order stays open', () => {
  const p = edit(start(), FR, { budget: 800 }), g = guide(p), rec = p.ext.inventory.records[FR];
  assert.deepEqual([rec.whereStatus, rec.owned, rec.receivedOn, rec.confirmedPrice, rec.paid], ['still_need', false, undefined, null, undefined]);
  assert.deepEqual([orderItem(g, FR).status, item(g, 'vision:' + CLEANSER).status, item(g, 'vision:' + CLEANSER).owned], ['still_need', 'still_need', false]);
  assert.notEqual(g.roadmap.items.find(i => i.id === 'step:sup-order').state, 'done');
  assert.equal(row(g, FR).status, 'mine', 'her budget is her figure, not a receipt');
  assert.equal(g.money.verified.receipts.filter(r => r.expense === 'inv:' + FR).length, 0);
});

test('she can add a skincare line in Money: one of our skincare brands, or one she names; anything else changes nothing', () => {
  let p = edit(start(), 'vision:brand:brand:image', { manual: true });
  let g = guide(p);
  assert.deepEqual([order(g, 'vision:brand:brand:image').label, row(g, 'vision:brand:brand:image').status], ['IMAGE Skincare opening order', 'missing']);
  p = edit(p, 'custom:line-my-own-line', { manual: true, name: 'My Own Line', budget: 150 });
  g = guide(p);
  assert.deepEqual([order(g, 'custom:line-my-own-line').label, row(g, 'custom:line-my-own-line').amount], ['My Own Line opening order', 150]);
  const same = q => assert.deepEqual(q.ext.inventory.records, p.ext.inventory.records);
  same(edit(p, 'vision:brand:brand:zemits', { manual: true }));            // a device brand
  same(edit(p, 'vision:brand:brand:not-ours', { manual: true }));          // not in our library
  same(edit(p, 'custom:line-abc', { manual: true, name: 'Something else' })); // the words do not match the id
  same(edit(p, 'vision:brand:brand:dermalogica-skincare', { budget: 90 })); // not added, so no budget
  // An order she added leaves the way it came, unless she paid toward it.
  const removed = edit(p, 'custom:line-my-own-line', { remove: true });
  assert.equal(order(guide(removed), 'custom:line-my-own-line'), null);
  assert.equal(removed.ext.inventory.records['custom:line-my-own-line'], undefined);
  const paid = pay(p, 'custom:line-my-own-line', 50);
  assert.ok(order(guide(edit(paid, 'custom:line-my-own-line', { remove: true })), 'custom:line-my-own-line'), 'money spent stays spent');
});

test('the ledger keeps only payments for an order line: her budget and the quote live on the order', () => {
  const p = edit(start(), FR, { budget: 800 });
  for (const q of [G.setCost(p, K, 'inv:' + FR, { amount: 5, kind: 'quote' }, D), G.skipCost(p, K, 'inv:' + FR, true), G.startCost(p, K, 'inv:' + FR, D)])
    assert.equal(q.ext.ledger, undefined, 'nothing written');
  const raw = clone(pay(p, FR, 40));
  raw.ext.ledger.costs['inv:' + FR] = { amount: 5, kind: 'quote', na: true, payments: [{ id: 'a', amount: 40 }] };
  raw.ext.ledger.costs['inv:vision:brand:brand:BAD'] = { payments: [{ id: 'b', amount: 1 }] };
  const kept = G.normalize(raw).ext.ledger.costs;
  assert.deepEqual([kept['inv:' + FR], kept['inv:vision:brand:brand:BAD']], [{ payments: [{ id: 'a', amount: 40 }] }, undefined]);
  // Unpaying takes the payment back, and the order is her budget again.
  const g = guide(G.unpayCost(pay(p, FR, 40), K, 'inv:' + FR, 'p1'));
  assert.deepEqual([row(g, FR).amount, row(g, FR).openingOrder.paid], [800, 0]);
});

test('plan format 17 only once she gives a budget, adds an order or pays toward one', () => {
  const p = start();
  assert.ok(p.v < 17, 'opening orders alone save nothing new');
  assert.equal(edit(p, FR, { budget: 800 }).v, 17);
  assert.equal(edit(edit(p, FR, { budget: 800 }), FR, { budget: null }).v, p.v, 'and back when she clears it');
  assert.equal(edit(p, SKIN_SCRIPT, { manual: true }).v, 17);
  assert.equal(pay(p, FR, 10).v, 17);
  assert.equal(edit(p, FR, { confirmedPrice: 950 }).v, p.v, "the supplier's quote was already kept before Build 250");
  assert.equal(G.newer({ ...pay(p, FR, 10), v: G.FORMAT + 1 }), true, 'a plan from a later format is newer (format 18 came with Build 281)');
});

test('an order placed for her whole skincare line before Build 250 still counts her products once', () => {
  const ordered = G.setBuy(G.recordSuiteTerms(lockedMenu(), K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A'), K, 'skincare', { status: 'ordered', quote: 400 }, D);
  const g = guide(sync(ordered));
  assert.ok(g.openingOrders.length && g.openingOrders.every(o => o.coveredBy === 'line'), 'each brand order is inside the order for her whole line');
  assert.deepEqual(rows(g).filter(l => l.openingOrder || /skincare|cleanser|mask|peel/i.test(l.label)).map(l => [l.label, l.amount]), [['Professional skincare line', 400]]);
  assert.equal(item(g, 'vision:' + CLEANSER).orderPlaced, true, 'that order is placed, so her list locks the product');
  // A budget of her own on a brand is hers to count.
  const budgeted = guide(edit(sync(ordered), FR, { budget: 300 }));
  assert.deepEqual(rows(budgeted).filter(l => l.openingOrder).map(l => [l.label, l.amount]), [['Face Reality opening order', 300]]);
});

test('the shelf sheet lists bottles, not orders, and an order with nothing left to buy does not hold the first order open', () => {
  let p = start(), g = guide(p);
  // Her list (what she has and where: Opening inventory, My Suite, the binder) is bottles and gear, never an order.
  const s = G.selectInventorySummary(g);
  assert.deepEqual(s.groups.find(x => x.group === 'products').items.map(i => i.id), ['vision:' + CLEANSER, 'vision:' + MASK, 'vision:' + ENZYME]);
  assert.ok(!s.items.some(i => i.order || /^vision:brand:|^custom:line-/.test(i.id)), 'no order on her list');
  assert.deepEqual(s.orders.map(i => [i.id, i.order.label]), [[FR, 'Face Reality opening order'], [CHRISTINA, 'Christina opening order']], 'Money finds her orders here');
  assert.deepEqual(s.unpriced.filter(i => /opening order/.test(i.name)).map(i => i.id), [FR, CHRISTINA], 'an order with no figure still says so');
  const budgeted = G.selectInventorySummary(guide(edit(p, FR, { budget: 800 })));
  assert.equal(budgeted.total - s.total, 800, 'her budget counts in the estimate once');
  const shelf = q => { const s = guide(q).sheet.tasks['step:sup-list']; return s.views[s.target].rows; };
  assert.deepEqual(shelf(p).map(r => r.id), ['vision:' + CLEANSER, 'vision:' + MASK, 'vision:' + ENZYME]);
  assert.ok(shelf(p).every(r => r.tap), 'an order not placed yet locks nothing on her shelf');
  for (const id of [CLEANSER, MASK, ENZYME]) p = edit(p, 'vision:' + id, { owned: true, whereStatus: 'at_home' });
  g = guide(p);
  assert.equal(g.roadmap.items.find(i => i.id === 'step:sup-order').state, 'done', 'every bottle is on her shelf: no first order is left to place');
  assert.notEqual(guide(edit(p, FR, { budget: 200 })).roadmap.items.find(i => i.id === 'step:sup-order').state, 'done', 'a budget says she still means to order');
});

test('To open: Services brings Professional skincare and Treatment equipment, each chapter 01', () => {
  const g = guide(edit(start(), FR, { budget: 800 }));
  const keys = g.money.board.setup.groups.map(x => x.key);
  assert.equal(keys[0], 'skincare');
  for (const x of g.money.board.setup.groups.filter(x => ['skincare', 'equipment', 'services'].includes(x.key))) assert.equal(x.chapter.number, '01');
  assert.equal(g.money.board.setup.total, g.money.board.setup.groups.reduce((n, x) => n + x.total, 0));
  assert.deepEqual(g.parts.errors, []);
});

test('Money shows each order as one card row with its own sheet, a payment sheet and Add a skincare line; Build 250 ships engine 1.8.54', () => {
  const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const screen = read('../public/companion/money-ledger.js');
  for (const piece of ['function orderSheet', 'function payOrder', 'ui.actions.addSkincareLine', 'data-order-pay', 'data-order-remove', 'ml-add-line',
    "'Budget '", "'Your budget'", "'Supplier quote'", 'A budget is a plan, not an order.', 'No budget or quote yet', 'inventory?.orders?.find('])
    assert.ok(screen.includes(piece), 'the Money screen has ' + piece);
  assert.ok(!screen.includes('\u2014'), 'no em dash on the Money screen');
  const page = read('../public/companion.html');
  for (const f of ['money-ledger.css', 'money-ledger.js', 'launch-guide.js', 'launch-guide-parts.js'])
    assert.ok(Number((page.match(new RegExp('/' + f.replace(/[.]/g, '[.]') + '[?]v=(\\d+)')) || [])[1]) >= 250, 'the page loads ' + f + ' fresh');
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 250);
  assert.ok(b && b.engine === '1.8.54', 'Build 250 shipped engine 1.8.54');
  const ref = read('../docs/contracts/engine-parts.md');
  for (const f of ['openingOrders', 'coveredBy', 'orderPlaced']) assert.ok(ref.includes('`' + f + '`'), 'the reference names ' + f);
});
