/* Build 126 (engine 1.8.30): one list for the room, so the loop holds from her vision to Money.
   "Light inventory to ensure they are not buying things twice ... that completes the loop from vision to menu to
   purchase to what I have to money." Each test walks one place where two lists used to disagree. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, input, lockedMenu, menu, CLEANSER } from './fixtures/connected-lib.mjs';
import { domainRows } from '../server/practice-store.mjs';

const sync = p => G.syncOpeningInventory(input(p));
const edit = (p, id, patch) => G.updateOpeningInventory(input(p), id, patch);
const lines = g => g.money.board.setup.groups.flatMap(group => group.lines);
const line = (g, id) => lines(g).find(l => l.sourceEntityId === id) || null;
const item = (g, id) => G.selectInventorySummary(g).items.find(i => i.id === id) || null;
const BED = 'preset:gear_bed', WARMER = 'preset:gear_warmer';
/* Suite A at $1,450 is the one she chose first and provides nothing. Suite B is the one she tours. */
const suiteA = (p = lockedMenu()) => G.recordSuiteTerms(p, K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
function withSuiteB(p, provides) {
  p = G.saveSuiteRecord(p, K, 's2', { name: 'Suite B', provides }, D);
  return G.recordSuiteTerms(p, K, 's2', { name: 'Suite B', rent: 1300 }, D);
}
const choose = (p, id) => sync(G.chooseSuite(p, K, id, D));

test('every room need is on her opening list, so Money keeps the lighting and storage estimates when the list is made', () => {
  const before = guide(suiteA()), after = guide(sync(suiteA()));
  const old = id => before.money.board.setup.groups.flatMap(g => g.lines).find(l => l.need === id);
  for (const [need, preset] of [['chair', BED], ['stool', 'preset:gear_chair'], ['trolley', 'preset:gear_trolley'], ['light', 'preset:gear_light'], ['storage', 'preset:gear_storage'], ['linens', 'preset:gear_linens']]) {
    const now = line(after, preset);
    assert.ok(now, need + ' has one Money line, joined to its row on her list');
    assert.equal(now.amount, old(need).amount, need + ' keeps its estimate');
    assert.equal(now.status, 'estimate');
    assert.equal(lines(after).filter(l => l.need === need).length, 1, need + ' is counted once');
  }
  assert.equal(line(after, 'preset:gear_light').amount, 99);
  assert.equal(line(after, 'preset:gear_storage').amount, 189);
  // The room's part of To open is the same before and after. Only the skincare allowance gives way to her own products.
  const room = g => lines(g).filter(l => ['chair', 'stool', 'trolley', 'light', 'storage', 'linens'].includes(l.need)).reduce((n, l) => n + l.amount, 0);
  assert.equal(room(after), room(before));
  assert.deepEqual(G.openingPresets().map(p => p.key), ['gear_bed', 'gear_chair', 'gear_trolley', 'gear_light', 'gear_storage', 'gear_warmer', 'gear_steamer', 'gear_linens', 'gear_speaker', 'gear_trash']);
});

test('an item she kept under its need before its row existed moves onto the row, once', () => {
  const state = { initialized: true, dismissed_preset_ids: [], records: { 'delivery:light': { sourceRefId: 'delivery:light', name: 'Task lighting', group: 'gear', need: 'light', owned: true, whereStatus: 'at_home', quantity: 2 } } };
  const next = G.reconcileInventory({ ...state, vision: {} });
  assert.equal(next.records['delivery:light'], undefined);
  assert.deepEqual([next.records['preset:gear_light'].owned, next.records['preset:gear_light'].whereStatus, next.records['preset:gear_light'].quantity], [true, 'at_home', 2]);
  assert.deepEqual(G.reconcileInventory({ ...next, vision: {} }), next);
});

test('a bed type she picked first is not charged once the suite she chooses provides the bed, and comes back if she switches', () => {
  let p = edit(sync(suiteA()), BED, { owned: false, variant: 'hydraulic', whereStatus: 'still_need' });
  assert.deepEqual([line(guide(p), BED).amount, line(guide(p), BED).status], [749, 'estimate']);
  const total = guide(p).money.board.setup.total;
  p = choose(withSuiteB(p, ['chair']), 's2');
  let g = guide(p);
  assert.deepEqual([line(g, BED).amount, line(g, BED).status, line(g, BED).note], [0, 'owned', 'Provided by Suite B']);
  assert.equal(g.money.board.setup.total, G.tools.cents(total - 749));
  assert.deepEqual([item(g, BED).status, item(g, BED).place, item(g, BED).amount], ['in_suite', 'In Suite B', 0], 'her list and Money say the same thing');
  assert.equal(domainRows(g).ledger_items.find(r => r.at(-1) === BED)[4], 0, 'the server row is $0 too');
  // Back to Suite A: the bed is hers to get again, at the type she had picked.
  g = guide(choose(p, 's1'));
  assert.deepEqual([line(g, BED).amount, line(g, BED).status, item(g, BED).status], [749, 'estimate', 'still_need']);
  // A bed she already paid for stands, and the plan says the suite has one too.
  let paid = edit(sync(suiteA()), BED, { whereStatus: 'ordered', confirmedPrice: 520, paid: true });
  g = guide(choose(withSuiteB(paid, ['chair']), 's2'));
  assert.equal(line(g, BED).amount, 520);
  assert.ok(g.shop.conflicts.some(c => c.kind === 'suite-provides' && c.need === 'chair'));
});

test('a suite can provide any gear on her list: the towel warmer has no need of its own and follows the suite the same way', () => {
  let p = withSuiteB(sync(suiteA()), ['chair', 'gear_warmer', 'gear_steamer', 'not-on-her-list']);
  let g = guide(p), b = G.suiteRecord(g, 's2');
  assert.deepEqual(b.provides.map(x => x.id), ['chair', 'light', 'stool', 'trolley', 'storage', 'linens', 'gear_warmer', 'gear_steamer', 'gear_speaker', 'gear_trash'], 'the suite record offers the list her opening essentials show');
  assert.deepEqual(b.provides.filter(x => x.on).map(x => x.title), ['Treatment bed', 'Towel warmer', 'Facial steamer']);
  assert.deepEqual(clone(p).spaces.find(s => s.id === 's2').provides, ['chair', 'gear_warmer', 'gear_steamer'], 'only items on her list are saved');
  assert.ok(b.history.some(h => /Provides: Treatment bed, Towel warmer, Facial steamer/.test(h.text)));
  assert.deepEqual(g.room.items.map(x => x.id), b.provides.map(x => x.id), 'a suite she has not saved yet is offered the same items');
  // Only comparing: nothing changes on her list or in Money.
  assert.equal(item(g, WARMER).status, 'still_need');
  assert.deepEqual([line(g, WARMER).amount, line(g, WARMER).status], [139, 'estimate'], 'still hers to buy, at the library estimate (Build 128)');
  // What choosing it would change says so before she chooses.
  const preview = G.spacePickPreview(input(p), 's2');
  assert.deepEqual(preview.list.provided.map(x => x.title), ['Treatment bed', 'Towel warmer', 'Facial steamer']);
  p = choose(p, 's2'); g = guide(p);
  assert.deepEqual([item(g, WARMER).status, item(g, WARMER).place, item(g, WARMER).amount], ['in_suite', 'In Suite B', 0]);
  assert.deepEqual([line(g, WARMER).amount, line(g, WARMER).status, line(g, WARMER).note], [0, 'owned', 'Provided by Suite B']);
  assert.equal(domainRows(g).inventory_items.find(r => r[0] === WARMER)[3], 'in_suite');
  assert.equal(p.ext.inventory.records[WARMER].providedBy, undefined, 'read from the suite she chose, never saved on the item');
  assert.equal(p.ext.inventory.records[WARMER].whereStatus, 'still_need');
  assert.deepEqual(G.spacePickPreview(input(p), 's1').list.back.map(x => x.title), ['Treatment bed', 'Towel warmer', 'Facial steamer']);
  // One she already has at home is hers: the suite changes nothing about it, and the record says she has one.
  let own = edit(p, 'preset:gear_steamer', { owned: true, whereStatus: 'at_home', quantity: 1 });
  g = guide(own);
  assert.deepEqual([item(g, 'preset:gear_steamer').status, item(g, 'preset:gear_steamer').place], ['at_home', 'At home']);
  assert.equal(G.suiteRecord(g, 's2').provides.find(x => x.id === 'gear_steamer').mine, 'owned');
  // Another suite: the warmer is back on her list as something to get.
  g = guide(choose(p, 's1'));
  assert.deepEqual([item(g, WARMER).status, line(g, WARMER).amount, line(g, WARMER).status], ['still_need', 139, 'estimate']);
  // An item she took off her list is not offered on a suite.
  const gone = edit(sync(suiteA()), 'preset:gear_speaker', { remove: true });
  assert.ok(!guide(gone).room.items.some(x => x.id === 'gear_speaker'));
});

test('an order for her whole skincare line covers its products: no product is counted on top of it', () => {
  const ordered = G.setBuy(suiteA(), K, 'skincare', { status: 'ordered', quote: 400 }, D);
  const before = guide(ordered), p = sync(ordered), g = guide(p);
  const skin = l => /skincare|cleanser|mask|peel/i.test(l.label);
  assert.deepEqual(lines(before).filter(skin).map(l => [l.label, l.amount]), [['Professional skincare line', 400]]);
  assert.deepEqual(lines(g).filter(skin).map(l => [l.label, l.amount]), [['Professional skincare line', 400]], 'the order is the one Money row');
  const cleanser = item(g, 'vision:' + CLEANSER);
  assert.ok(cleanser && cleanser.covered, 'the product stays on her list, covered by the order');
  assert.equal(G.selectInventorySummary(g).groups.find(x => x.group === 'products').missing, 0, 'no amount is asked for a covered product');
  // A price she gives a product herself is hers to count.
  const priced = guide(edit(p, 'vision:' + CLEANSER, { confirmedPrice: 38 }));
  assert.deepEqual(lines(priced).filter(skin).map(l => [l.label, l.amount]).sort(), [['Professional skincare line', 400], ['Ultra Gentle Gel Cleanser', 38]].sort());
  // With no line order, each product is in its own brand's opening order (Build 250): one row per brand, none per bottle.
  const plain = guide(sync(suiteA()));
  assert.equal(lines(plain).filter(l => /cleanser|mask|peel/i.test(l.label)).length, 0);
  assert.deepEqual(lines(plain).filter(l => l.openingOrder).map(l => l.label), ['Face Reality opening order', 'Christina opening order']);
  assert.ok(item(plain, 'vision:' + CLEANSER).covered, 'the cleanser is in the Face Reality order');
});

test('Service Safety follows her menu as it stands: none before a treatment is priced, kept while she edits (Build 154)', () => {
  const unpriced = ['off:1', 'off:2'].reduce((q, id) => G.setOffering(q, K, { id, amount: null }, D), menu());
  const never = guide(unpriced).safety.binder;
  assert.deepEqual([never.locked, never.editing, never.rules.length], [true, false, 0], 'before a treatment is priced the row explains itself');
  let p = menu();
  const counts = guide(p).safety.binder, first = counts.rules[0].id;
  assert.deepEqual([counts.locked, counts.editing], [false, false]);
  assert.ok(counts.rules.length > 0);
  assert.deepEqual(guide(lockedMenu()).safety.binder.rules.map(r => r.id), counts.rules.map(r => r.id), 'completeMenu changes nothing');
  p = G.checkSafety(p, K, first, true, D);
  assert.equal(guide(p).safety.binder.checked, 1);
  // She changes a price: her rules and today's check are still there.
  p = G.setOffering(p, K, { id: 'off:1', amount: 95 }, D);
  const after = guide(p).safety.binder;
  assert.deepEqual([after.locked, after.editing, after.checked], [false, false, 1]);
  assert.deepEqual(after.rules.map(r => r.id), counts.rules.map(r => r.id));
});
