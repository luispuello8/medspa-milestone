/* Build 132 (engine 1.8.32): the two things her Inventory could not save, and the certification step.
   1. "Suite provides", said on her opening list, is written to the record of the suite she chose: her list, the
      suite record and Money read one list. Anything she paid for stays hers.
   2. Where she keeps an item, in her own words. It is on her device after a reload and never in the copy that
      leaves it. Plan format 13.
   3. A treatment she opens with that uses a Face Reality product brings one certification step. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, input, begin, vision, menu, lockedMenu, CLEANSER, MASK } from './fixtures/connected-lib.mjs';
import { domainRows } from '../server/practice-store.mjs';

const sync = (p, more) => G.syncOpeningInventory(input(p, more));
const edit = (p, id, patch, more) => G.updateOpeningInventory(input(p, more), id, patch);
const lines = g => g.money.board.setup.groups.flatMap(group => group.lines);
const line = (g, id) => lines(g).find(l => l.sourceEntityId === id) || null;
const summary = g => G.selectInventorySummary(g);
const item = (g, id) => summary(g).items.find(i => i.id === id) || null;
const roadItem = (g, id) => g.roadmap.items.find(i => i.id === id) || null;
const BED = 'preset:gear_bed', WARMER = 'preset:gear_warmer', LINENS = 'preset:gear_linens', SPEAKER = 'preset:gear_speaker';
const PRODUCT = 'vision:' + CLEANSER;
/* Suite A is the one she chose first. Suite B is the one she chooses for opening; it provides nothing yet. */
const suiteA = (p = lockedMenu()) => G.recordSuiteTerms(p, K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
function inSuiteB(p = suiteA()) {
  p = G.saveSuiteRecord(p, K, 's2', { name: 'Suite B' }, D);
  p = G.recordSuiteTerms(p, K, 's2', { name: 'Suite B', rent: 1300 }, D);
  return sync(G.chooseSuite(p, K, 's2', D));
}
const record = (g, key) => G.suiteRecord(g, 's2').provides.find(x => x.id === key);

test('Suite provides, said on her list: the suite record, her list and Money agree, and the bed is $0', () => {
  const p = inSuiteB();
  let g = guide(p);
  assert.deepEqual(summary(g).suite, { id: 's2', label: 'Suite B' });
  assert.deepEqual([item(g, BED).status, item(g, BED).suiteOption, record(g, 'chair').on], ['still_need', { state: 'off' }, false]);
  assert.equal(line(g, BED).amount, 479);

  const q = edit(p, BED, { suiteProvides: true });
  g = guide(q);
  assert.deepEqual([item(g, BED).status, item(g, BED).place, item(g, BED).provided, item(g, BED).suiteOption], ['in_suite', 'In Suite B', { id: 's2', label: 'Suite B' }, { state: 'on' }]);
  assert.deepEqual(record(g, 'chair'), { id: 'chair', title: 'Treatment bed', art: 'bed', on: true, mine: '' }, 'the suite record shows the bed ticked');
  assert.deepEqual([line(g, BED).amount, line(g, BED).status, line(g, BED).note], [0, 'owned', 'Provided by Suite B']);
  assert.deepEqual(q.spaces.find(s => s.id === 's2').provides, ['chair'], 'written once, on the suite she chose');
  assert.equal(q.spaces.find(s => s.id === 's1').provides, undefined, 'the suite she passed on is not touched');
  assert.equal(G.suiteRecord(g, 's2').history[0].text, 'Provides: Treatment bed', 'dated in her log with the suite\'s terms');
  assert.equal(g.room.equipment.provided.some(x => x.id === 'chair'), true, 'the treatment room list says so too');
  assert.equal(q.v, 12, 'the suite\'s list is the field Build 123 already saves: no new format');

  // Said twice: nothing more is written.
  assert.deepEqual(edit(q, BED, { suiteProvides: true }), q);
  // Taken back: the bed is on her list again, with its estimate.
  const back = edit(q, BED, { suiteProvides: false });
  g = guide(back);
  assert.deepEqual([item(g, BED).status, item(g, BED).suiteOption, record(g, 'chair').on, line(g, BED).amount], ['still_need', { state: 'off' }, false, 479]);
  assert.equal(G.suiteRecord(g, 's2').history[0].text, 'Provides nothing on your list');
});

test('a bed type she picked steps aside while the suite provides the bed and returns when she takes it back', () => {
  let p = edit(inSuiteB(), BED, { variant: 'hydraulic' });
  assert.equal(line(guide(p), BED).amount, 749);
  p = edit(p, BED, { suiteProvides: true });
  assert.deepEqual([line(guide(p), BED).amount, line(guide(p), BED).note], [0, 'Provided by Suite B']);
  p = edit(p, BED, { suiteProvides: false });
  assert.deepEqual([line(guide(p), BED).amount, item(guide(p), BED).variant], [749, 'hydraulic']);
});

test('anything she paid for, ordered or received stays hers: Suite provides is not offered and nothing is written', () => {
  const start = inSuiteB();
  const paid = edit(start, BED, { whereStatus: 'ordered', confirmedPrice: 520, paid: true });
  let g = guide(paid);
  assert.deepEqual(item(g, BED).suiteOption, { state: 'yours', why: 'paid' });
  assert.deepEqual(edit(paid, BED, { suiteProvides: true }), paid, 'her plan is returned as it was');
  assert.deepEqual([line(g, BED).amount, record(g, 'chair').on], [520, false]);
  // The rest of the same save still goes through.
  const more = edit(paid, BED, { suiteProvides: true, eta: G.addDays(D, 5) });
  assert.deepEqual([item(guide(more), BED).eta, line(guide(more), BED).amount, record(guide(more), 'chair').on], [G.addDays(D, 5), 520, false]);

  const ordered = edit(start, WARMER, { whereStatus: 'ordered', eta: G.addDays(D, 3) });
  assert.deepEqual(item(guide(ordered), WARMER).suiteOption, { state: 'yours', why: 'ordered' });
  assert.deepEqual(edit(ordered, WARMER, { suiteProvides: true }), ordered);
  const received = edit(ordered, WARMER, { whereStatus: 'at_home', quantity: 1 });
  assert.deepEqual(item(guide(received), WARMER).suiteOption, { state: 'yours', why: 'received' });
  assert.deepEqual(edit(received, WARMER, { suiteProvides: true }), received);

  // What her Foundation answers say she has is hers too.
  const own = { answers: A({ owned: ['linens'] }) };
  const answered = sync(start, own);
  assert.deepEqual(item(G.build(input(answered, own)), LINENS).suiteOption, { state: 'yours', why: 'answers' });
  assert.deepEqual(edit(answered, LINENS, { suiteProvides: true }, own), answered);
});

test('an item she had only marked as hers can become the suite\'s, and can come back to her in one save', () => {
  let p = edit(inSuiteB(), BED, { owned: true, whereStatus: 'at_home', quantity: 1, spot: 'Garage' });
  let g = guide(p);
  assert.deepEqual([item(g, BED).status, item(g, BED).suiteOption, item(g, BED).spot], ['at_home', { state: 'off' }, 'Garage']);
  // The Edit sheet sends everything it holds. What she said about having it herself is set aside.
  p = edit(p, BED, { suiteProvides: true, owned: true, whereStatus: 'at_home', spot: 'By the window' });
  g = guide(p);
  assert.deepEqual([item(g, BED).status, item(g, BED).provided.label, item(g, BED).owned, item(g, BED).spot], ['in_suite', 'Suite B', false, 'By the window']);
  assert.equal(p.buy.chair?.status === 'owned', false, 'her own mark is replaced');
  assert.deepEqual([line(g, BED).amount, line(g, BED).note], [0, 'Provided by Suite B']);
  // Back to hers, in one save.
  p = edit(p, BED, { suiteProvides: false, owned: true, whereStatus: 'at_home' });
  g = guide(p);
  assert.deepEqual([item(g, BED).status, item(g, BED).provided, record(g, 'chair').on, item(g, BED).spot], ['at_home', null, false, '']);
  assert.deepEqual([line(g, BED).amount, line(g, BED).note], [0, 'You already own']);

  // "I own this" on an item the suite provides, without taking the suite's back: hers stands, the suite's record is kept.
  p = edit(edit(inSuiteB(), BED, { suiteProvides: true }), BED, { owned: true, whereStatus: 'at_home' });
  g = guide(p);
  assert.deepEqual([item(g, BED).status, item(g, BED).provided, record(g, 'chair').on, record(g, 'chair').mine], ['at_home', null, true, 'owned']);
});

test('gear with no need of its own follows the same rule, and nothing but room gear is offered', () => {
  const start = inSuiteB();
  const p = edit(start, WARMER, { suiteProvides: true });
  const g = guide(p);
  assert.deepEqual([item(g, WARMER).status, item(g, WARMER).suiteOption, line(g, WARMER).amount, line(g, WARMER).note], ['in_suite', { state: 'on' }, 0, 'Provided by Suite B']);
  assert.deepEqual(p.spaces.find(s => s.id === 's2').provides, ['gear_warmer']);
  assert.equal(G.suiteRecord(g, 's2').provides.find(x => x.id === 'gear_warmer').on, true);
  // Every room row can be the suite's. A product and an item she added herself cannot.
  const all = summary(guide(start)).items;
  assert.deepEqual(all.filter(i => i.suiteOption).map(i => i.id).sort(), G.openingPresets().map(x => x.id).sort());
  assert.equal(item(guide(start), PRODUCT).suiteOption, null);
  assert.deepEqual(edit(start, PRODUCT, { suiteProvides: true }), start);
  const custom = edit(start, 'custom:towels', { name: 'Extra towels', group: 'gear', owned: true, whereStatus: 'at_home', quantity: 4 });
  assert.equal(item(guide(custom), 'custom:towels').suiteOption, null);
});

test('before she has chosen a suite, the row says so and nothing is written', () => {
  const p = sync(lockedMenu());
  const g = guide(p);
  assert.equal(summary(g).suite, null);
  assert.deepEqual(item(g, BED).suiteOption, { state: 'no-suite' });
  assert.deepEqual(edit(p, BED, { suiteProvides: true }), p);
  // A suite she is only comparing is not the one that provides it.
  const comparing = sync(G.saveSuiteRecord(lockedMenu(), K, 's1', { name: 'Suite A' }, D));
  assert.deepEqual([summary(guide(comparing)).suite, item(guide(comparing), BED).suiteOption], [null, { state: 'no-suite' }]);
  assert.deepEqual(edit(comparing, BED, { suiteProvides: true }), comparing);
});

test('where is it: her own words stay with the item on her device and come back after a reload', () => {
  let p = edit(inSuiteB(), PRODUCT, { owned: true, whereStatus: 'in_suite', suiteId: 's2', quantity: 2, spot: '  Backbar   cabinet ' });
  let g = guide(p);
  assert.deepEqual([item(g, PRODUCT).quantity, item(g, PRODUCT).place, item(g, PRODUCT).spot], [2, 'In Suite B', 'Backbar cabinet']);
  // A reload reads the saved plan again.
  const reloaded = G.normalize(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(reloaded, p);
  assert.deepEqual([item(guide(reloaded), PRODUCT).quantity, item(guide(reloaded), PRODUCT).spot], [2, 'Backbar cabinet']);
  // Opening the list again keeps it.
  assert.equal(item(guide(sync(reloaded)), PRODUCT).spot, 'Backbar cabinet');
  // She can keep At home or In my suite and change only the words, or clear them.
  p = edit(p, PRODUCT, { spot: 'Top shelf' });
  assert.deepEqual([item(guide(p), PRODUCT).place, item(guide(p), PRODUCT).spot], ['In Suite B', 'Top shelf']);
  p = edit(p, PRODUCT, { whereStatus: 'at_home', suiteId: '', spot: 'Hall closet' });
  assert.deepEqual([item(guide(p), PRODUCT).place, item(guide(p), PRODUCT).spot], ['At home', 'Hall closet']);
  assert.equal(item(guide(edit(p, PRODUCT, { spot: '' })), PRODUCT).spot, '');
  // Kept short and plain.
  const long = edit(p, PRODUCT, { spot: 'x'.repeat(200) + '<b>' });
  assert.equal(item(guide(long), PRODUCT).spot.length, 60);
  assert.equal(item(guide(edit(p, PRODUCT, { spot: 'Drawer <2>' })), PRODUCT).spot, 'Drawer 2');
  // Saying she no longer has it lets the words go.
  const gone = edit(p, PRODUCT, { owned: false, whereStatus: 'still_need' });
  assert.deepEqual([item(guide(gone), PRODUCT).spot, gone.ext.inventory.records[PRODUCT].spot], ['', undefined]);
  // An item she added herself, and one her suite provides, can carry them too.
  const mine = edit(inSuiteB(), 'custom:serum', { name: 'House serum', group: 'products', owned: true, whereStatus: 'at_home', quantity: 3, spot: 'Bathroom shelf' });
  assert.equal(item(guide(mine), 'custom:serum').spot, 'Bathroom shelf');
  const given = edit(inSuiteB(), BED, { suiteProvides: true, spot: 'By the window' });
  assert.equal(item(guide(given), BED).spot, 'By the window');
  assert.equal(item(guide(edit(given, BED, { suiteProvides: false })), BED).spot, '', 'taken back: the words go with it');
});

test('her words never leave her device: not in the copy for the server, not in the database rows', () => {
  let p = edit(inSuiteB(), PRODUCT, { owned: true, whereStatus: 'in_suite', suiteId: 's2', quantity: 2, spot: 'Backbar cabinet' });
  p = edit(p, 'custom:serum', { name: 'House serum', group: 'products', owned: true, whereStatus: 'at_home', quantity: 3, spot: 'Bathroom shelf' });
  const shared = G.shareable(p);
  assert.equal(JSON.stringify(shared).includes('Backbar'), false);
  assert.equal(JSON.stringify(shared).includes('Bathroom'), false);
  assert.deepEqual([shared.ext.inventory.records[PRODUCT].quantity, shared.ext.inventory.records[PRODUCT].whereStatus], [2, 'in_suite'], 'how many and where, as choices, still go');
  assert.equal(JSON.stringify(domainRows(guide(p))).includes('Backbar'), false, 'no database row holds them');
});

test('plan format 13: a plan is level 13 only once she has typed where something is, and an older engine leaves it alone', () => {
  assert.equal(G.FORMAT, 15);
  const before = inSuiteB();
  assert.equal(before.v, 12, 'her list alone stays level 12');
  const typed = edit(before, PRODUCT, { owned: true, whereStatus: 'at_home', quantity: 2, spot: 'Backbar cabinet' });
  assert.equal(typed.v, 13);
  assert.equal(G.shareable(typed).v, 12, 'the copy that leaves her device holds no words, so it is level 12');
  assert.equal(edit(typed, PRODUCT, { spot: '' }).v, 12, 'cleared: back to 12');
  assert.equal(G.newer(typed), false);
  // What an engine at format 12 would see: a plan above its level, which it does not change.
  assert.equal(typed.v > 12, true);
  const future = Object.assign(clone(typed), { v: G.FORMAT + 1 });
  assert.equal(G.newer(future), true);
  assert.deepEqual(G.updateOpeningInventory(input(future), PRODUCT, { spot: 'Elsewhere' }), future);
});

test('a treatment she opens with uses Face Reality: one certification step, ahead of her supplier account', () => {
  // No menu, or products only in her vision: no step.
  for (const p of [begin(), vision()]) assert.equal(roadItem(guide(p), 'step:fr-cert'), null);
  for (const p of [menu(), lockedMenu()]) {
    const g = guide(p), cert = g.roadmap.items.filter(i => i.id === 'step:fr-cert');
    assert.equal(cert.length, 1, 'one step');
    assert.deepEqual([cert[0].title, cert[0].state, cert[0].tile], ['Confirm your Face Reality certification', 'open', 'vendors']);
    assert.equal(g.today.queue[0].id, 'step:fr-cert', 'it leads Today');
    assert.deepEqual(roadItem(g, 'step:sup-apply').waitsOn.map(w => w.id), ['step:fr-cert']);
    assert.equal(p.steps['step:fr-cert'], undefined, 'read from her menu, nothing saved');
  }
  // Her answer, once given, is the answer: Today moves on.
  const done = G.setStep(menu(), K, 'step:fr-cert', true, D);
  let g = guide(done);
  assert.deepEqual([roadItem(g, 'step:fr-cert').state, roadItem(g, 'step:fr-cert').completionSource, g.today.queue[0].id], ['done', 'you', 'step:sup-apply']);
  // She recorded the line herself as well: still one step, and the answer she gave is reused.
  g = guide(G.choose(done, K, 'dec:skincare', 'facereality', D));
  assert.deepEqual(g.roadmap.items.filter(i => i.id === 'step:fr-cert').map(i => i.state), ['done']);
  g = guide(G.choose(menu(), K, 'dec:skincare', 'facereality', D));
  assert.equal(g.roadmap.items.filter(i => i.id === 'step:fr-cert').length, 1);
  // She recorded another line: her menu still uses Face Reality, so the step stays.
  g = guide(G.choose(menu(), K, 'dec:skincare', 'circadia', D));
  assert.equal(roadItem(g, 'step:fr-cert').state, 'open');
  // The line recorded with no menu: the step comes as it always did.
  g = guide(G.choose(begin(), K, 'dec:skincare', 'facereality', D));
  assert.equal(roadItem(g, 'step:fr-cert').title, 'Confirm your Face Reality certification');
});

test('Considering and For later stay out of Today: only a treatment she opens with brings the step or answers the question', () => {
  const offerings = p => guide(p).vision.offerings.map(o => [o.name, o.opening]);
  assert.deepEqual(offerings(menu()), [['Classic Facial', true], ['Glow Series', true], ['Enzyme Boost', true]]);
  // Both Face Reality treatments set aside: only the Christina enhancement opens.
  for (const intent of ['later', 'considering']) {
    let p = G.setTreatments(menu(), K, 'skin', ['trt:hydrating', 'trt:signature', 'trt:acne'], D);
    p = G.setTreatmentIntent(p, K, 'trt:acne', 'open', D);
    p = G.setTreatmentIntent(p, K, 'trt:hydrating', intent, D);
    p = G.setTreatmentIntent(p, K, 'trt:signature', intent, D);
    const g = guide(p);
    assert.deepEqual(offerings(p), [['Classic Facial', false], ['Glow Series', false], ['Enzyme Boost', true]], intent);
    assert.equal(roadItem(g, 'step:fr-cert'), null, 'no certification step for a line she is not opening with');
    assert.deepEqual([roadItem(g, 'dec:skincare').answeredBy, roadItem(g, 'step:sup-list').answeredBy], ['On your menu: Christina', 'On your menu: 1 product']);
    assert.equal(g.today.queue.some(q => q.id === 'step:fr-cert'), false);
  }
  // The whole service set to later: her menu answers nothing and brings no step.
  const later = G.setIntent(menu(), K, 'skin', 'later', D), g = guide(later);
  assert.deepEqual(offerings(later).map(x => x[1]), [false, false, false]);
  assert.equal(roadItem(g, 'step:fr-cert'), null);
  // A Face Reality product she took out of her collection no longer counts; her own product names no line.
  const p = G.collect(G.collect(menu(), K, CLEANSER, null, D), K, MASK, null, D), gone = guide(p);
  assert.deepEqual(gone.vision.offerings[0].uses.map(u => [u.brand, u.missing]), [['brand:face-reality', true], ['brand:face-reality', true]]);
  assert.equal(roadItem(gone, 'step:fr-cert'), null);
  assert.equal(roadItem(gone, 'dec:skincare').answeredBy, 'On your menu: Christina');
  let own = G.setApproaches(G.setIntent(begin(), K, 'skin', 'open', D), K, 'skin', ['hands-on'], D);
  own = G.collect(own, K, 'my:', { state: 'planned', name: 'Face Reality dupe', service: 'skin' }, D);
  own = G.setOffering(own, K, { name: 'House Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: ['my:1'], minutes: 60, amount: 80, status: 'ready' }, D);
  assert.equal(roadItem(guide(own), 'step:fr-cert'), null);
});
