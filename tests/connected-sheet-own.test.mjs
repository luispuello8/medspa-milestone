/* The Have or need sheets (engine 1.8.40). The last round of the one-sheet task design the founder approved on
   December 7 (docs/mockups/task-sheets/index.html): a list going down, one tap per row.
     checks   List what the room must have: the room checks that fit her menu. Nothing to tap
     tour     Visit two spaces: the same checks for each space, To check or Has it
     have     Mark what you already own, List the products you will use first, Check the bed you already own
     order    Order what is missing
     receive  Receive and check your first order, Receive and check your bed
   The rows of the last three are her opening list, the one her inventory and Money read, written through the write
   her inventory screen uses. Nothing new is saved. These tests tap each sheet the way she would. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, input, begin, vision, CLEANSER, MASK } from './fixtures/connected-lib.mjs';

const OWN = ['step:space-needs', 'step:space-tour', 'step:room-own', 'step:room-order', 'step:sup-list', 'step:sup-receive'];
const STOOL = 'preset:gear_chair', TROLLEY = 'preset:gear_trolley', WARMER = 'preset:gear_warmer', STEAMER = 'preset:gear_steamer', LINENS = 'preset:gear_linens', BED = 'preset:gear_bed', ORDER = 'delivery:skincare';
const FRIDAY = '2026-12-04', NEXT_FRIDAY = '2026-12-11';   // D is a Thursday

/* The sample founder of the mockup: two facials on a finished menu and two suites she is comparing. `started` is the
   same plan once her opening list exists, which the app sees to as soon as her services are saved. */
function sample() {
  let p = vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, { name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, uses: [CLEANSER, MASK], minutes: 60, amount, status: 'ready' }, D);
  p = G.setSpace(p, 's1', { name: 'Suite A', rent: 1450 });
  p = G.setSpace(p, 's2', { name: 'Suite B', rent: 1300 });
  return G.completeMenu(p, K, D);
}
const started = (p = sample(), more) => G.syncOpeningInventory(input(p, more));
const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const sheet = (g, id) => g.sheet.tasks[id];
const view = (g, id, at) => { const s = sheet(g, id); return s.views[at === undefined ? s.target : at]; };
const row = (g, id, rid, at) => view(g, id, at).rows.find(r => r.id === rid);
const field = (r, id) => r.tray.fields.find(f => f.id === id);
const line = (g, id) => g.money.expenses[id];
const shown = (g, id) => g.money.board.setup.groups.flatMap(x => x.lines).find(l => l.id === id);   // what Money › To open shows
const list = p => p.ext.inventory.records;
/* One tap: save it, and read the plan again the way the screen does. */
const tap = (p, id, change, more) => G.sheetSave(p, K, guide(p, more), id, change, D);

test('every Have or need task is a full sheet: a count, its rows, one pill and one filled button', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const g = guide(started());
  assert.deepEqual(g.sheet.kinds.find(k => k.id === 'own').tasks.slice().sort(), OWN.slice().sort());
  for (const id of OWN) {
    const s = sheet(g, id);
    assert.deepEqual([s.kind, s.kindLabel, s.full], ['own', 'Have or need', true], id);
    assert.ok(['checks', 'tour', 'have', 'order', 'receive'].includes(s.list), id);
    assert.equal(s.pill === null, s.list === 'checks', id + ': a list of checks has nothing to tap');
    if (s.pill) assert.ok(s.pill.off && s.pill.on && s.pill.off !== s.pill.on, id);
    assert.ok(s.views[s.target], id + ': the view to show first');
    for (const v of Object.values(s.views)) {
      assert.ok(v.count, id + ': the line over the list');
      assert.deepEqual([v.of, v.on], [v.rows.length, v.rows.filter(r => r.on).length], id);
      assert.equal(!!v.empty, !v.rows.length, id + ': words for an empty list, and only then');
      for (const r of v.rows) {
        assert.ok(r.id && r.name && typeof r.on === 'boolean' && typeof r.tap === 'boolean' && typeof r.sub === 'string', id + ' ' + r.id);
        assert.equal(!!r.locked, !r.tap && s.list !== 'checks', id + ' ' + r.id + ': a row that cannot change says why');
        if (r.tray) assert.ok(Array.isArray(r.tray.fields) && r.tray.said, id + ' ' + r.id);
      }
    }
    assert.ok(s.primary.label && ['done', 'close'].includes(s.primary.does), id);
    assert.equal(s.primary.does === 'done', !s.complete && s.list !== 'receive', id + ': her tap completes it, unless it completes itself');
    assert.equal(!!s.needs, s.list === 'receive' && !s.complete, id);
    assert.equal(s.after === null, !s.complete, id);
    assert.doesNotMatch(JSON.stringify(s), /—/, id);
    // The step's own title says "must have" (the room's must-haves, as the approved picture has it). What is checked here is what this sheet adds.
    assert.doesNotMatch(JSON.stringify([s.views, s.pill, s.primary, s.needs, s.eyebrow, s.suites]), /\b(must|required|compliant)\b/i, id);
  }
  for (const i of g.roadmap.items.concat(g.roadmap.records)) assert.equal(sheet(g, i.id).full, true, i.id + ': every task is a full sheet now');
  assert.deepEqual(g.parts.errors, []);
});

test('List what the room must have: the checks that fit her menu, and the filled button', () => {
  let p = started(), g = guide(p), s = sheet(g, 'step:space-needs'), v = view(g, 'step:space-needs');
  assert.deepEqual(v.rows.map(r => r.id), ['sink', 'door', 'storage', 'parking', 'laundry']);
  assert.deepEqual(v.rows.map(r => r.id), g.room.checks.map(c => c.id), 'the room part says which checks fit her menu');
  assert.equal(v.rows[0].sub, 'For your hydro facial machine');
  assert.equal(v.rows[4].sub, 'For client towels and linens');
  assert.equal(v.rows[1].sub, '');
  assert.ok(v.rows.every(r => r.on && !r.tap && r.tray === null), 'the list is what she takes on her tour: nothing to tap');
  assert.equal(v.count, 'On your room tour · 5 to look for');
  assert.deepEqual(s.primary, { label: 'That is my list', does: 'done' });
  assert.deepEqual(tap(p, 'step:space-needs', { row: 'sink', on: false }), G.normalize(p), 'a check cannot be taken off: that would be something new to save');
  p = tap(p, 'step:space-needs', { done: true });
  g = guide(p); s = sheet(g, 'step:space-needs');
  assert.deepEqual([item(g, 'step:space-needs').state, s.complete, s.ticked, s.canUndo, s.source], ['done', true, true, true, 'you']);
  assert.deepEqual(s.primary, { label: 'Done', does: 'close' });
  assert.deepEqual(s.after, { label: 'Done', title: 'List what the room must have', line: '5 things to look for at each space', moved: 'Your list goes with you on your visits.' });
  p = tap(p, 'step:space-needs', { done: false });
  assert.equal(sheet(guide(p), 'step:space-needs').complete, false, 'Undo takes her tick back');
  // A menu with no hydro facial: the sink is still a check, with nothing to add about a machine.
  let q = vision();
  q = G.setOffering(q, K, { name: 'Signature facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', uses: [CLEANSER], minutes: 60, amount: 95, status: 'ready' }, D);
  q = G.completeMenu(q, K, D);
  assert.equal(view(guide(q), 'step:space-needs').rows.find(r => r.id === 'sink').sub, '');
});

test('Visit two spaces: the checks for each space, kept on the space itself', () => {
  let p = started(), g = guide(p), s = sheet(g, 'step:space-tour');
  assert.equal(s.eyebrow, 'Which space are you in?');
  assert.deepEqual(s.suites, [{ id: 's1', label: 'Suite A', picked: false, line: 'Rent in your plan: $1,450 a month.', blank: false }, { id: 's2', label: 'Suite B', picked: false, line: 'Rent in your plan: $1,300 a month.', blank: false }]);
  assert.deepEqual([s.target, s.pill.off, s.pill.on], ['s1', 'To check', 'Has it ✓']);
  assert.equal(view(g, 'step:space-tour', 's2').count, 'Suite B · 0 of 5');
  p = tap(p, 'step:space-tour', { target: 's2', row: 'sink', on: true });
  p = tap(p, 'step:space-tour', { target: 's2', row: 'door', on: true });
  p = tap(p, 'step:space-tour', { target: 's2', fields: { share: '  A lash artist,   Tuesdays and Thursdays ' } });
  g = guide(p);
  assert.deepEqual(G.normalize(p).spaces[1].has, { sink: true, door: true }, 'the same checks her spaces screen ticks');
  assert.deepEqual([view(g, 'step:space-tour', 's2').count, view(g, 'step:space-tour', 's2').line, view(g, 'step:space-tour', 's1').count], ['Suite B · 2 of 5', 'Suite B has 2 of 5', 'Suite A · 0 of 5']);
  const share = view(g, 'step:space-tour', 's2').fields[0];
  assert.deepEqual([share.id, share.type, share.value, share.max, share.closed], ['share', 'note', 'A lash artist, Tuesdays and Thursdays', 200, true]);
  assert.equal(G.shareable(p).spaces[1].note, undefined, 'who shares the space is her own words: they stay on her device');
  p = tap(p, 'step:space-tour', { target: 's2', row: 'sink', on: false });
  assert.deepEqual(G.normalize(p).spaces[1].has, { door: true });
  assert.deepEqual(tap(p, 'step:space-tour', { target: 's9', row: 'sink', on: true }), G.normalize(p), 'a space that is not on the sheet');
  assert.deepEqual(tap(p, 'step:space-tour', { target: 's2', row: 'pool', on: true }), G.normalize(p), 'a check that is not on the sheet');
  // The suite she chose for opening is the one shown first.
  assert.equal(sheet(guide(G.chooseSuite(p, K, 's2', D)), 'step:space-tour').target, 's2');
  p = tap(p, 'step:space-tour', { done: true });
  assert.deepEqual([sheet(guide(p), 'step:space-tour').complete, sheet(guide(p), 'step:space-tour').after.line], [true, 'Suite A has 0 of 5']);

  // A founder with no space yet: room for one, then one more, each kept the moment she ticks a check in it.
  let q = G.completeMenu(vision(), K, D);
  assert.deepEqual(sheet(guide(q), 'step:space-tour').suites, [{ id: 's1', label: 'Space 1', picked: false, line: '', blank: true }]);
  assert.deepEqual(G.normalize(tap(q, 'step:space-tour', { row: 'door', on: false })).spaces, [], 'saying "to check" in a space she has not recorded keeps nothing');
  assert.deepEqual(G.normalize(tap(q, 'step:space-tour', { fields: { share: '   ' } })).spaces, []);
  q = tap(q, 'step:space-tour', { row: 'door', on: true });
  assert.deepEqual(G.normalize(q).spaces, [{ id: 's1', has: { door: true } }]);
  assert.deepEqual(sheet(guide(q), 'step:space-tour').suites.map(x => [x.id, x.label, x.blank]), [['s1', 'Space 1', false], ['s2', 'Space 2', true]]);
  q = tap(q, 'step:space-tour', { target: 's2', fields: { share: 'Shared with a lash artist' } });
  assert.deepEqual(sheet(guide(q), 'step:space-tour').suites.map(x => [x.id, x.label, x.blank]), [['s1', 'Space 1', false], ['s2', 'Space 2', false]], 'two spaces, and no third is offered here');
});

test('Mark what you already own: one tap takes it off her list and out of Money', () => {
  let p = started(), g = guide(p), s = sheet(g, 'step:room-own'), v = view(g, 'step:room-own');
  assert.deepEqual(v.rows.map(r => r.name), ['Practitioner stool', 'Treatment trolley', 'Task lighting', 'Closed storage', 'Towel warmer', 'Facial steamer', 'Linens and covers', 'Speaker', 'Covered trash can'], 'the room list, without the bed: the bed has steps of its own');
  assert.deepEqual([v.count, s.pill.off, s.pill.on], ['Room essentials · 0 of 9 yours', 'Still need', 'Have it ✓']);
  assert.deepEqual([row(g, 'step:room-own', TROLLEY).sub, row(g, 'step:room-own', WARMER).sub, row(g, 'step:room-own', 'preset:gear_speaker').sub], ['$79 est.', '$139 est.', ''], 'an estimate says est.; no estimate says nothing');
  assert.ok(v.rows.every(r => !r.on && r.tap && r.tray === null));
  assert.deepEqual([shown(g, 'need:trolley').amount, shown(g, 'need:trolley').status], [79, 'estimate']);

  p = tap(p, 'step:room-own', { row: TROLLEY, on: true });
  g = guide(p);
  let r = row(g, 'step:room-own', TROLLEY);
  assert.deepEqual([r.on, r.sub, view(g, 'step:room-own').count], [true, 'At home', 'Room essentials · 1 of 9 yours']);
  assert.deepEqual([shown(g, 'need:trolley').amount, shown(g, 'need:trolley').status, line(g, 'need:trolley').evidence], [0, 'owned', 'owned'], 'Money no longer asks for it');
  assert.deepEqual(field(r, 'place').options.map(o => o.label), ['At home', 'In suite'], 'no suite is chosen, so none can provide it');
  assert.deepEqual([field(r, 'place').value, field(r, 'spot').value, field(r, 'spot').max, r.tray.said], ['home', '', 60, 'Off your list to buy.']);
  p = tap(p, 'step:room-own', { row: TROLLEY, fields: { place: 'suite' } });
  p = tap(p, 'step:room-own', { row: TROLLEY, fields: { spot: '  Hall   closet, top shelf ' } });
  r = row(guide(p), 'step:room-own', TROLLEY);
  assert.deepEqual([field(r, 'place').value, field(r, 'spot').value, list(p)[TROLLEY].whereStatus], ['suite', 'Hall closet, top shelf', 'in_suite']);
  assert.equal(G.shareable(p).ext.inventory.records[TROLLEY].spot, undefined, 'where she keeps it stays on her device');
  assert.deepEqual(tap(p, 'step:room-own', { row: TROLLEY, fields: { place: 'provided' } }), G.normalize(p), 'a place the row does not offer');
  assert.deepEqual(tap(p, 'step:room-own', { row: TROLLEY, fields: { place: 'suite' } }), G.normalize(p), 'the place it already has');
  // A thing with a checked estimate of its own says what came off Money.
  p = tap(p, 'step:room-own', { row: WARMER, on: true });
  assert.equal(row(guide(p), 'step:room-own', WARMER).tray.said, '$139 est. came off Money › To open.');
  // Only the pill flips have and need.
  p = tap(p, 'step:room-own', { row: TROLLEY, on: false });
  g = guide(p);
  assert.deepEqual([row(g, 'step:room-own', TROLLEY).on, row(g, 'step:room-own', TROLLEY).sub, shown(g, 'need:trolley').amount, list(p)[TROLLEY].spot], [false, '$79 est.', 79, undefined]);
  assert.deepEqual(tap(p, 'step:room-own', { row: TROLLEY, fields: { spot: 'Garage' } }), G.normalize(p), 'a row she does not have keeps no place');

  p = tap(p, 'step:room-own', { done: true });
  g = guide(p); s = sheet(g, 'step:room-own');
  assert.deepEqual([s.complete, s.canUndo, s.primary.does, s.after.line, s.after.moved], [true, true, 'close', '1 yours, 8 still to buy', 'What you still need is your list to order.']);
  assert.deepEqual(view(g, 'step:room-order').rows.map(x => x.id).includes(WARMER), false, 'what she owns is not on the list to order');
  assert.equal(view(g, 'step:room-order').rows.length, 8);
});

test('a row she cannot flip says why: on order, arrived, or already hers by her first answers', () => {
  let p = started();
  p = tap(p, 'step:room-order', { row: TROLLEY, on: true });
  let r = row(guide(p), 'step:room-own', TROLLEY);
  assert.deepEqual([r.on, r.tap, r.locked, r.sub, r.tray], [false, false, 'On order', 'On order', null]);
  assert.deepEqual(tap(p, 'step:room-own', { row: TROLLEY, on: true }), G.normalize(p));
  p = G.updateOpeningInventory(input(p), TROLLEY, { whereStatus: 'at_home' });   // it arrived (Today's delivery card)
  r = row(guide(p), 'step:room-own', TROLLEY);
  assert.deepEqual([r.on, r.tap, r.locked, r.sub], [true, false, 'Arrived December 3', 'At home']);
  assert.ok(r.tray, 'she can still say where it is');
  // Her questionnaire said she owns a stool.
  const more = { answers: A({ owned: ['stool'] }) };
  const q = started(sample(), more), g = guide(q, more);
  r = row(g, 'step:room-own', STOOL);
  assert.deepEqual([r.on, r.tap, r.locked, r.sub], [true, false, 'From your answers', 'At home']);
  assert.deepEqual(G.sheetSave(q, K, g, 'step:room-own', { row: STOOL, on: false }, D), G.normalize(q));
  const moved = G.sheetSave(q, K, g, 'step:room-own', { row: STOOL, fields: { place: 'suite' } }, D);
  assert.equal(list(moved)[STOOL].whereStatus, 'in_suite', 'where it is can still change');
});

test('Suite provides: offered only when the suite she chose can provide it, and written to the suite itself', () => {
  let p = G.chooseSuite(sample(), K, 's2', D);
  p = started(p);
  p = tap(p, 'step:room-own', { row: TROLLEY, on: true });
  let r = row(guide(p), 'step:room-own', TROLLEY);
  assert.deepEqual(field(r, 'place').options.map(o => o.id), ['home', 'suite', 'provided']);
  p = tap(p, 'step:room-own', { row: TROLLEY, fields: { place: 'provided' } });
  let g = guide(p);
  r = row(g, 'step:room-own', TROLLEY);
  assert.deepEqual([r.on, r.sub, field(r, 'place').value, r.tray.said], [true, 'Suite B provides it', 'provided', 'Suite B provides it. Nothing to buy.']);
  assert.deepEqual(G.normalize(p).spaces[1].provides, ['trolley'], 'the suite record holds it, so her list, the suite and Money agree');
  assert.equal(shown(g, 'need:trolley').amount, 0);
  assert.equal(view(g, 'step:room-order').rows.some(x => x.id === TROLLEY), false, 'nothing to order');
  // Another place makes it hers again; Still need takes it off the suite.
  const home = tap(p, 'step:room-own', { row: TROLLEY, fields: { place: 'home' } });
  assert.deepEqual([G.normalize(home).spaces[1].provides, list(home)[TROLLEY].whereStatus, list(home)[TROLLEY].owned], [undefined, 'at_home', true]);
  const need = tap(p, 'step:room-own', { row: TROLLEY, on: false });
  assert.deepEqual([G.normalize(need).spaces[1].provides, list(need)[TROLLEY].whereStatus, shown(guide(need), 'need:trolley').amount], [undefined, 'still_need', 79]);
  // Something a suite does not provide never offers it.
  p = tap(p, 'step:sup-list', { row: 'vision:' + CLEANSER, on: true });
  assert.equal(row(guide(p), 'step:sup-list', 'vision:' + CLEANSER).tray, null);
});

test('Order what is missing: ordered in one tap, when it arrives in one more, and what she paid if she adds it', () => {
  let p = started(), g = guide(p), s = sheet(g, 'step:room-order');
  assert.deepEqual([view(g, 'step:room-order').count, s.pill.off, s.pill.on, s.primary.does], ['Still to buy · 0 of 9 ordered', 'To order', 'Ordered ✓', 'done']);
  const before = clone(p);
  p = tap(p, 'step:room-order', { row: TROLLEY, on: true });
  g = guide(p);
  let r = row(g, 'step:room-order', TROLLEY);
  assert.deepEqual([r.on, r.tap, r.sub, r.tray.said], [true, true, 'Tap to say when it arrives', 'Ordered. Pick when it arrives and Today shows it that day.']);
  assert.deepEqual(p.buy.trolley, { status: 'ordered', orderedOn: D });
  assert.deepEqual(field(r, 'arrive').options, [{ id: 'week', label: 'This week', date: FRIDAY }, { id: 'next', label: 'Next week', date: NEXT_FRIDAY }, { id: 'unsure', label: 'Not sure yet', date: '' }, { id: 'pick', label: 'Pick date', date: '' }]);
  assert.deepEqual([field(r, 'arrive').value, field(r, 'paid').value, field(r, 'paid').est, field(r, 'paid').hint, field(r, 'paid').to, field(r, 'paid').closed], ['unsure', null, 79, '$79 est. in your plan', 'Replaces the estimate in Money › To open.', true]);

  // A tap taken back leaves her plan as it was. Only her change log is longer: it says what happened, as a log does.
  const undone = tap(p, 'step:room-order', { row: TROLLEY, on: false });
  assert.deepEqual({ ...undone, log: [] }, { ...before, log: [] });
  assert.deepEqual(undone.log.slice(before.log.length).map(e => [e.id, e.from, e.to]), [['trolley', 'open', 'ordered'], ['trolley', 'ordered', 'researching'], ['trolley', 'researching', 'open']]);

  p = tap(p, 'step:room-order', { row: TROLLEY, fields: { arrive: 'next' } });
  g = guide(p); r = row(g, 'step:room-order', TROLLEY);
  assert.deepEqual([p.buy.trolley.eta, r.sub, field(r, 'arrive').value, r.tray.said], [NEXT_FRIDAY, 'Arriving next week', 'next', 'Ordered. Today shows it the day it arrives.']);
  assert.equal(guide(p, { asOf: NEXT_FRIDAY }).today.queue[0].ref, 'delivery:trolley', 'Today shows it the day it arrives');
  // The lit pill is true on any day: by the next Monday, "next week" has become "this week".
  r = row(guide(p, { asOf: '2026-12-07' }), 'step:room-order', TROLLEY);
  assert.deepEqual([field(r, 'arrive').value, r.sub], ['week', 'Arriving this week']);
  assert.equal(row(guide(p, { asOf: '2026-12-14' }), 'step:room-order', TROLLEY).sub, 'Was due December 11');
  p = tap(p, 'step:room-order', { row: TROLLEY, fields: { arrive: 'unsure' } });
  assert.deepEqual([p.buy.trolley.eta, list(p)[TROLLEY].eta, row(guide(p), 'step:room-order', TROLLEY).sub], [undefined, undefined, 'Tap to say when it arrives']);
  p = tap(p, 'step:room-order', { row: TROLLEY, fields: { arrive: '2026-12-17' } });
  r = row(guide(p), 'step:room-order', TROLLEY);
  assert.deepEqual([p.buy.trolley.eta, r.sub, field(r, 'arrive').value, field(r, 'arrive').date], ['2026-12-17', 'Arriving December 17', 'pick', '2026-12-17'], 'a day of her own is kept as that day, with Pick date lit');
  assert.deepEqual(tap(p, 'step:room-order', { row: TROLLEY, fields: { arrive: 'pick' } }), G.normalize(p), 'Pick date saves nothing: the screen opens a date box');
  assert.deepEqual(tap(p, 'step:room-order', { row: TROLLEY, fields: { arrive: 'soon' } }), G.normalize(p));

  // What she paid goes to Money, and a paid order is not taken back with a tap.
  p = tap(p, 'step:room-order', { row: TROLLEY, fields: { paid: 210 } });
  g = guide(p); r = row(g, 'step:room-order', TROLLEY);
  assert.deepEqual([line(g, 'need:trolley').amount, line(g, 'need:trolley').evidence, p.buy.trolley.paid], [210, 'paid', 210]);
  assert.deepEqual([r.tap, r.locked, field(r, 'paid').value, field(r, 'paid').est, field(r, 'paid').hint], [false, '$210 paid', 210, null, '']);
  assert.deepEqual(tap(p, 'step:room-order', { row: TROLLEY, on: false }), G.normalize(p));
  assert.deepEqual(tap(p, 'step:room-order', { row: TROLLEY, fields: { paid: 'a lot' } }), G.normalize(p), 'not a number');
  p = tap(p, 'step:room-order', { row: TROLLEY, fields: { paid: 199.5 } });
  assert.equal(line(guide(p), 'need:trolley').amount, 199.5, 'a corrected number replaces the first');

  // A thing with no room need of its own keeps its own order, day and price on her list.
  p = tap(p, 'step:room-order', { row: STEAMER, on: true });
  p = tap(p, 'step:room-order', { row: STEAMER, fields: { arrive: 'week', paid: 199 } });
  g = guide(p); r = row(g, 'step:room-order', STEAMER);
  assert.deepEqual([list(p)[STEAMER].whereStatus, list(p)[STEAMER].eta, list(p)[STEAMER].confirmedPrice, list(p)[STEAMER].paid], ['ordered', FRIDAY, 199, true]);
  assert.deepEqual([r.sub, r.locked, line(g, 'inv:' + STEAMER).amount], ['Arriving this week', '$199 paid', 199]);
  p = tap(p, 'step:room-order', { row: WARMER, on: true });
  p = tap(p, 'step:room-order', { row: WARMER, fields: { arrive: 'week' } });
  const back = tap(p, 'step:room-order', { row: WARMER, on: false });
  assert.deepEqual([list(back)[WARMER].whereStatus, list(back)[WARMER].eta, row(guide(back), 'step:room-order', WARMER).sub], ['still_need', undefined, '$139 est.']);

  // Once it arrives it stays on the list, as arrived.
  p = G.updateOpeningInventory(input(p), STEAMER, { whereStatus: 'at_home' });
  g = guide(p); r = row(g, 'step:room-order', STEAMER);
  assert.deepEqual([r.on, r.tap, r.locked, r.sub, r.tray], [true, false, 'Arrived December 3', 'Arrived December 3', null]);
  assert.equal(view(g, 'step:room-order').count, 'Still to buy · 3 of 9 ordered');
  p = tap(p, 'step:room-order', { done: true });
  assert.deepEqual([sheet(guide(p), 'step:room-order').complete, sheet(guide(p), 'step:room-order').after.line], [true, '3 ordered, 6 still to order']);
});

test('an order taken back goes to where it stood: a quote stays a quote', () => {
  let p = started();
  p = G.confirmStepCost(p, K, 'need:trolley', { stepId: 'step:room-order', action: 'quote', amount: 95, asOf: D });
  const quoted = clone(p);
  assert.equal(p.buy.trolley.status, 'quoted');
  p = tap(p, 'step:room-order', { row: TROLLEY, on: true });
  assert.equal(p.buy.trolley.status, 'ordered');
  p = tap(p, 'step:room-order', { row: TROLLEY, on: false });
  assert.deepEqual([p.buy.trolley.status, p.buy.trolley.quote, p.buy.trolley.orderedOn, p.buy.trolley.eta], ['quoted', 95, undefined, undefined]);
  assert.deepEqual(list(p)[TROLLEY], list(G.syncOpeningInventory(input(quoted)))[TROLLEY], 'her list reads as it did with the quote');
  assert.deepEqual([shown(guide(p), 'need:trolley').amount, line(guide(p), 'need:trolley').evidence], [95, 'quote'], 'her quote is still in Money');
  // Everything she owns: nothing to order.
  let q = started();
  for (const r of view(guide(q), 'step:room-own').rows) q = tap(q, 'step:room-own', { row: r.id, on: true });
  const v = view(guide(q), 'step:room-order');
  assert.deepEqual([v.rows.length, v.empty, v.count], [0, 'You own everything on the list. Nothing to order.', 'Still to buy · 0 of 0 ordered']);
});

test('List the products you will use first: her menu fills the list, and a tap says what is on her shelf', () => {
  let p = started(), g = guide(p), s = sheet(g, 'step:sup-list'), v = view(g, 'step:sup-list');
  assert.deepEqual([s.complete, s.source, s.primary.does, s.canUndo], [true, 'menu', 'close', false], 'her menu already made the list');
  assert.deepEqual([s.pill.off, s.pill.on, v.count], ['To order', 'On my shelf ✓', 'For your opening services · 0 of 3 on your shelf']);
  assert.ok(v.rows.every(r => r.id.startsWith('vision:') && r.tap && !r.on));
  p = tap(p, 'step:sup-list', { row: 'vision:' + CLEANSER, on: true });
  g = guide(p);
  assert.deepEqual([row(g, 'step:sup-list', 'vision:' + CLEANSER).on, row(g, 'step:sup-list', 'vision:' + CLEANSER).tray, view(g, 'step:sup-list').line], [true, null, '1 on your shelf, 2 to order']);
  assert.equal(line(g, 'inv:vision:' + CLEANSER).amount, 0, 'nothing to buy for it');
  // Everything on her shelf: there is no first order left to place.
  for (const r of view(g, 'step:sup-list').rows) p = tap(p, 'step:sup-list', { row: r.id, on: true });
  g = guide(p);
  assert.deepEqual([item(g, 'step:sup-order').state, item(g, 'step:sup-order').completionSource], ['done', 'inventory']);
  p = tap(p, 'step:sup-list', { row: 'vision:' + MASK, on: false });
  assert.equal(item(guide(p), 'step:sup-order').state, 'open');
  // A menu with no products yet.
  const bare = G.completeMenu(vision(), K, D), e = view(guide(bare), 'step:sup-list');
  if (!e.rows.length) assert.equal(e.empty, 'Your products come from the services on My Menu.');
});

test('placing her first order keeps its Order total box once her opening list is started', () => {
  // Build 255 (audit E-82): the total belongs to her brand's opening order, the one line Money shows for it. It never
  // becomes a second line for her whole skincare. One box per brand order, each bound to its order.
  const FR = 'vision:brand:brand:face-reality', CR = 'vision:brand:brand:christina';
  let p = started(), g = guide(p);
  assert.equal(item(g, 'step:sup-order').costRefs.some(r => r.id === 'need:skincare'), false, 'the step no longer lists the one line');
  const total = sheet(g, 'step:sup-order').fields.find(f => f.id === 'total');
  assert.deepEqual([total.type, total.closed, total.value, total.to, total.keep], ['amount', false, null, 'Goes to Money › To open as Face Reality opening order.', { with: 'order', order: FR, settled: false }]);
  assert.equal(sheet(g, 'step:sup-order').needs, 'Add the order total to complete this step.');
  const before = g.money.board.setup.total;
  p = tap(p, 'step:sup-order', { answer: 'yes', fields: { total: 240 } });
  g = guide(p);
  assert.deepEqual([shown(g, 'inv:' + FR).amount, line(g, 'need:skincare'), p.buy.skincare, G.tools.cents(g.money.board.setup.total - before)], [240, undefined, undefined, 240], 'counted once, on the brand order');
  assert.deepEqual(g.openingOrders.map(o => [o.name, o.quote, o.placed]), [['Face Reality', 240, true], ['Christina', null, false]]);
  // Her menu uses a second brand: its own box is still empty, and the first box stays on Face Reality.
  const boxes = x => sheet(x, 'step:sup-order').fields.filter(f => f.keep.with === 'order').map(f => [f.id, f.keep.order, f.value]);
  assert.deepEqual([item(g, 'step:sup-order').state, boxes(g), sheet(g, 'step:sup-order').needs], ['open', [['total', FR, 240], ['total-2', CR, null]], 'Add the order total to complete this step.']);
  p = tap(p, 'step:sup-order', { fields: { 'total-2': 310 } });
  g = guide(p);
  assert.deepEqual([item(g, 'step:sup-order').state, item(g, 'step:sup-order').completionSource, boxes(g), G.tools.cents(g.money.board.setup.total - before)], ['done', 'inventory', [['total', FR, 240], ['total-2', CR, 310]], 550]);
  // An order that arrived is not put back on order by another Yes.
  const got = G.updateOpeningInventory(input(p), FR, { whereStatus: 'at_home' });
  assert.equal(guide(tap(got, 'step:sup-order', { answer: 'yes', fields: { total: 240 } })).openingOrders[0].status, guide(got).openingOrders[0].status);
  // A quote she already gave in Money is in the box: her Yes alone places that order, and the total does not move.
  let q = G.updateOpeningInventory(input(started()), FR, { budget: 800, confirmedPrice: 920 }), at = guide(q).money.board.setup.total;
  assert.equal(sheet(guide(q), 'step:sup-order').fields.find(f => f.id === 'total').value, 920);
  q = tap(q, 'step:sup-order', { answer: 'yes' });
  assert.deepEqual([guide(q).money.board.setup.total, guide(q).openingOrders[0].placed, line(guide(q), 'need:skincare')], [at, true, undefined]);
});

test('Receive and check your first order: empty until she orders, and an arrival completes the step', () => {
  // Build 255 (audit E-86): what arrives is the products of an order she placed, checked in one at a time.
  const C = 'vision:' + CLEANSER, M = 'vision:' + MASK;
  let p = started(), g = guide(p), s = sheet(g, 'step:sup-receive');
  assert.deepEqual([view(g, 'step:sup-receive').rows.length, view(g, 'step:sup-receive').empty, s.primary.does, s.needs, s.said.done], [0, 'Nothing is on order yet.', 'close', 'This step is complete when your order has arrived.', 'This step is complete when your order has arrived.']);
  assert.deepEqual(tap(p, 'step:sup-receive', { done: true }), G.normalize(p), 'a tick does not receive an order');
  p = tap(p, 'step:sup-order', { answer: 'yes', fields: { total: 240 } });
  g = guide(p);
  let r = row(g, 'step:sup-receive', C);
  assert.deepEqual([view(g, 'step:sup-receive').count, view(g, 'step:sup-receive').rows.map(x => x.id), r.name, r.on, r.tap, r.sub, r.tray], ['Your first order · 0 of 2 arrived', [C, M], 'Ultra Gentle Gel Cleanser', false, true, 'On order', null]);
  assert.ok(view(g, 'step:sup-list').rows.filter(x => x.id === C || x.id === M).every(x => x.sub === 'In your order' && x.locked === 'In your order' && x.tap === false && x.on === false), 'her products are in the order: locked, not offered as To order (1.8.41)');

  p = tap(p, 'step:sup-receive', { row: C, on: true });
  g = guide(p); s = sheet(g, 'step:sup-receive'); r = row(g, 'step:sup-receive', C);
  assert.deepEqual([list(p)[C].whereStatus, list(p)[C].receivedOn, list(p)[M].whereStatus, list(p)[M].receivedOn], ['at_home', D, 'still_need', undefined], 'this product arrived, with its day; the other is still on its way');
  assert.deepEqual([item(g, 'step:sup-receive').state, s.complete, s.needs, s.after.line], ['done', true, '', '1 of 2 arrived']);
  assert.deepEqual([r.on, r.sub, field(r, 'how').value, field(r, 'note').when, r.tray.said], [true, 'As ordered', 'ok', { field: 'how', is: 'problem' }, 'Checked in. It is in your practice now.']);
  assert.deepEqual([row(g, 'step:sup-receive', M).on, row(g, 'step:sup-receive', M).sub], [false, 'On order']);
  assert.match(JSON.stringify(g.roadmap.log || g.roadmap.replyLog || g.roadmap), /Received Ultra Gentle Gel Cleanser/, 'her log has the receipt');
  assert.equal(shown(g, 'inv:vision:brand:brand:face-reality').amount, 240, 'Money still shows the order once');

  // Damaged or short, with what was wrong in her own words.
  p = tap(p, 'step:sup-receive', { row: C, fields: { how: 'problem' } });
  p = tap(p, 'step:sup-receive', { row: C, fields: { note: 'Cap cracked, one bottle short' } });
  g = guide(p); r = row(g, 'step:sup-receive', C);
  assert.deepEqual([r.sub, field(r, 'how').value, field(r, 'note').value], ['Damaged or short', 'problem', 'Cap cracked, one bottle short']);
  assert.match(r.tray.said, /^Noted\. Tell .+ while there is still time to put it right\.$/);
  const key = 'step:sup-receive#' + field(r, 'how').keep.question;
  assert.deepEqual([g.roadmap.questionAnswers[key].answer, g.roadmap.questionAnswers[key].label], ['Damaged or short: Cap cracked, one bottle short', 'How Ultra Gentle Gel Cleanser arrived']);
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Cap cracked/, 'what was wrong is her words: on her device only');
  assert.equal(sheet(g, 'step:sup-receive').complete, true, 'it arrived all the same');
  const fine = tap(p, 'step:sup-receive', { row: C, fields: { how: 'ok' } });
  assert.deepEqual([row(guide(fine), 'step:sup-receive', C).sub, guide(fine).roadmap.questionAnswers[key]], ['As ordered', undefined]);

  // "Arrived" taken back: on order again, and nothing is left of how it arrived. The order itself stays placed.
  p = tap(p, 'step:sup-receive', { row: C, on: false });
  g = guide(p); r = row(g, 'step:sup-receive', C);
  assert.deepEqual([list(p)[C].whereStatus, list(p)[C].receivedOn, r.on, r.tray, g.roadmap.questionAnswers[key]], ['ordered', undefined, false, null, undefined]);
  assert.deepEqual([sheet(g, 'step:sup-receive').complete, g.openingOrders[0].placed, g.openingOrders[0].quote], [false, true, 240]);
});

test('an order for her whole skincare line placed before brand orders is still received as one delivery', () => {
  // The older shape (before Build 250) keeps working: one line in Money, one row to check in.
  let p = started(G.setBuy(sample(), K, 'skincare', { status: 'ordered', paid: 240 }, D)), g = guide(p);
  assert.ok(g.openingOrders.every(o => o.coveredBy === 'line'));
  let r = row(g, 'step:sup-receive', ORDER);
  assert.deepEqual([view(g, 'step:sup-receive').count, r.name, r.on, r.sub], ['Your first order · 0 of 1 arrived', 'Professional skincare line', false, 'On order']);
  p = tap(p, 'step:sup-receive', { row: ORDER, on: true });
  g = guide(p);
  assert.deepEqual([p.buy.skincare.status, p.buy.skincare.receivedOn, item(g, 'step:sup-receive').state, row(g, 'step:sup-receive', ORDER).sub], ['received', D, 'done', 'As ordered']);
  p = tap(p, 'step:sup-receive', { row: ORDER, on: false });
  assert.deepEqual([p.buy.skincare.status, p.buy.skincare.paid, sheet(guide(p), 'step:sup-receive').complete], ['ordered', 240, false]);
});

test('the bed has steps of its own: one for a bed she has, one for a bed on order', () => {
  // "I already have one"
  let p = G.choose(started(), K, 'dec:bed', 'owned', D), g = guide(p), s = sheet(g, 'step:bed-own');
  assert.deepEqual([s.full, s.list, view(g, 'step:bed-own').rows.map(r => r.id), s.primary], [true, 'have', [BED], { label: 'My bed is ready', does: 'done' }]);
  assert.deepEqual([row(g, 'step:bed-own', BED).on, row(g, 'step:bed-own', BED).sub, view(g, 'step:bed-own').count], [true, 'At home', 'Your treatment bed']);
  p = tap(p, 'step:bed-own', { row: BED, fields: { place: 'suite', spot: 'Back room' } });
  p = tap(p, 'step:bed-own', { done: true });
  g = guide(p); s = sheet(g, 'step:bed-own');
  assert.deepEqual([s.complete, s.canUndo, s.after.line, list(p)[BED].whereStatus, list(p)[BED].spot], [true, true, 'Your bed is ready', 'in_suite', 'Back room']);
  assert.equal(sheet(guide(tap(p, 'step:bed-own', { done: false })), 'step:bed-own').complete, false);

  // A bed she buys: nothing to receive until it is on order.
  let q = G.choose(started(), K, 'dec:bed', 'manual', D);
  g = guide(q); s = sheet(g, 'step:bed-receive');
  assert.deepEqual([s.list, view(g, 'step:bed-receive').rows.length, view(g, 'step:bed-receive').empty, s.needs], ['receive', 0, 'Your bed is not on order yet.', 'This step is complete when your bed has arrived.']);
  q = tap(q, 'step:bed-check', { answer: 'yes', fields: { amount: 520 } });
  q = tap(q, 'step:bed-order', { answer: 'yes', fields: { amount: 520 } });
  g = guide(q);
  assert.deepEqual([row(g, 'step:bed-receive', BED).on, row(g, 'step:bed-receive', BED).sub], [false, 'On order']);
  q = tap(q, 'step:bed-receive', { row: BED, on: true });
  g = guide(q); s = sheet(g, 'step:bed-receive');
  assert.deepEqual([q.buy.chair.status, s.complete, s.after.line, row(g, 'step:bed-receive', BED).tray.said], ['received', true, 'Your bed has arrived', 'Checked in. It is in your practice now.']);
  q = tap(q, 'step:bed-receive', { row: BED, fields: { how: 'problem', note: 'Scuffed base' } });
  assert.match(row(guide(q), 'step:bed-receive', BED).tray.said, /Tell the seller/);
  // The bed is never on the room list: it has these steps.
  assert.equal(view(g, 'step:room-own').rows.some(r => r.id === BED), false);
  assert.equal(view(g, 'step:room-order').rows.some(r => r.id === BED), false);
});

test('before her list is started the sheet shows it as it will be, and her first tap starts it', () => {
  const p = sample();
  assert.equal(guide(p).openingInventory, null, 'nothing is kept yet');
  const g = guide(p), v = view(g, 'step:room-own');
  assert.equal(v.rows.length, 9);
  assert.deepEqual(v.rows.map(r => r.id), G.previewInventorySummary(g, K).items.filter(i => i.group === 'gear' && i.need !== 'chair').map(i => i.id));
  assert.equal(G.selectInventorySummary(g), null, 'the list itself is untouched by a look');
  const q = tap(p, 'step:room-own', { row: TROLLEY, on: true });
  assert.equal(q.ext.inventory.initialized, true);
  assert.deepEqual(q, G.updateOpeningInventory(input(p), TROLLEY, { owned: true, whereStatus: 'at_home' }), 'exactly what her inventory screen would have written');
  assert.deepEqual(G.previewInventorySummary(guide(q), K), G.selectInventorySummary(guide(q)), 'once started, the preview is the list');
});

test('nothing new is saved: every tap is a write the engine already had', () => {
  const part = G.parts().find(x => x.id === 'sheet');
  assert.deepEqual([part.saves, part.commands, part.functions, part.gives], [false, [], ['sheetSave'], ['sheet']]);
  assert.equal(G.FORMAT, 19, 'no new plan format from this part (19 is the amount over budget at her Money review, Build 286)');
  let p = started();
  p = tap(p, 'step:room-own', { row: WARMER, on: true });
  p = tap(p, 'step:room-own', { row: WARMER, fields: { spot: 'Hall closet' } });
  p = tap(p, 'step:room-order', { row: LINENS, on: true });
  p = tap(p, 'step:room-order', { row: LINENS, fields: { arrive: 'week' } });
  p = tap(p, 'step:room-order', { row: LINENS, fields: { paid: 42 } });
  p = tap(p, 'step:space-tour', { target: 's1', row: 'door', on: true });
  p = tap(p, 'step:room-own', { done: true });
  assert.equal((p.ext || {}).sheet, undefined, 'no slice of its own in her plan');
  // The same plan from the engine's own writes, called one by one.
  let q = started();
  q = G.updateOpeningInventory(input(q), WARMER, { owned: true, whereStatus: 'at_home' });
  q = G.updateOpeningInventory(input(q), WARMER, { spot: 'Hall closet' });
  q = G.updateOpeningInventory(input(q), LINENS, { whereStatus: 'ordered' });
  q = G.updateOpeningInventory(input(q), LINENS, { whereStatus: 'ordered', eta: FRIDAY });
  q = G.confirmStepCost(q, K, 'need:linens', { stepId: 'step:room-order', action: 'paid', amount: 42, asOf: D });
  q = G.setSpace(q, 's1', { has: { door: true } });
  q = G.setStep(q, K, 'step:room-own', true, D);
  assert.deepEqual(p, q);
  assert.ok(p.v <= G.FORMAT);
  const same = (id, change) => assert.deepEqual(tap(p, id, change), G.normalize(p), id + ' ' + JSON.stringify(change));
  [{}, null, { row: 'preset:gear_nothing', on: true }, { row: WARMER }, { row: WARMER, on: 'yes' }, { row: WARMER, on: true }, { fields: { spot: 'x' } }, { row: WARMER, fields: 'no' }, { target: 's1', row: WARMER, on: false }].forEach(change => same('step:room-own', change));
  same('step:room-order', { row: WARMER, on: true });           // not on the list to order: she has it
  same('step:sup-receive', { row: LINENS, on: true });          // another list
  assert.deepEqual(G.sheetSave(p, K, guide(p), 'step:room-own', { row: TROLLEY, on: true }, 'today'), G.normalize(p), 'a day that is not a day changes nothing');
  // The guide has to be the one G.build returned: a copy has lost what it was built from.
  assert.deepEqual(G.sheetSave(p, K, clone(guide(p)), 'step:room-own', { row: TROLLEY, on: true }, D), G.normalize(p));
  assert.notDeepEqual(G.sheetSave(p, K, guide(p), 'step:room-own', { row: TROLLEY, on: true }, D), G.normalize(p));
  assert.deepEqual(guide(p).parts.errors, []);
});

test('the knowledge is checked: what a Have or need entry may say', () => {
  const broken = change => { const k = clone(K); change(k.connect.sheet, k); return G.validateKnowledge(k).errors.join(' | '); };
  assert.match(broken(s => { s.own['step:bank'] = clone(s.own['step:room-own']); }), /is not listed under that kind/);
  assert.match(broken(s => { delete s.own['step:room-own']; }), /a Have or need task needs its words/);
  assert.match(broken(s => { s.own['step:room-own'].list = 'grid'; }), /list must be one of checks, tour, have, order, receive/);
  assert.match(broken(s => { s.own['step:room-own'].count = ''; }), /sheet step:room-own count/);
  assert.match(broken(s => { s.own['step:room-own'].pill = ['Have it']; }), /pill takes two short labels/);
  assert.match(broken(s => { s.own['step:space-needs'].pill = ['Not for me', 'Need it']; }), /a list of checks has nothing to tap/);
  assert.match(broken(s => { s.own['step:room-own'].group = 'furniture'; }), /group must be gear or products/);
  assert.match(broken(s => { s.own['step:room-own'].except = ['sofa']; }), /sofa is not a need/);
  assert.match(broken(s => { delete s.own['step:room-order'].empty; }), /sheet step:room-order empty/);
  assert.match(broken(s => { s.own['step:space-tour'].group = 'gear'; }), /only a list from her opening list takes group/);
  assert.match(broken(s => { s.own['step:room-order'].list = 'receive'; }), /a receive list is for a step whose purchase stage is receive/);
  assert.match(broken(s => { s.own['step:sup-receive'].list = 'have'; }), /a receive list is for a step whose purchase stage is receive/);
  assert.match(broken(s => { delete s.own['step:sup-receive'].needs; }), /sheet step:sup-receive needs/);
  assert.match(broken(s => { s.own['step:sup-receive'].primary = 'Everything is checked'; }), /completes itself, so it takes no primary/);
  assert.match(broken(s => { s.own['step:room-own'].note = { label: 'Note' }; }), /only the tour takes a note/);
  assert.match(broken(s => { delete s.copy.arrivingAsk; }), /sheet copy arrivingAsk/);
  assert.match(broken(s => { s.own['step:room-own'].primary = 'Everything required is mine'; }), /no "must" or "required"/);
});

/* Every kind of founder the scenario tests know: each one's opening list is her own (an injector has no backbar, an
   owner already has most of the room), and every row of every sheet takes every tap. */
const FOUNDERS = {
  esthetician: A(),
  injector: A({ role: 'np', services: ['inject'] }),
  established: A({ stage: 'preparing', foundation: 'reviewed', location: 'secured', suppliers: 'accounts', digital: ['domain', 'email'] }),
  owner: A({ role: 'np', services: ['skin', 'micro'], microDevice: 'owned', owned: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'], digital: ['domain', 'email', 'booking', 'website', 'payments'], platform: 'ar' }),
  multiservice: A({ role: 'np', services: ['skin', 'micro', 'inject', 'devices', 'body'], team: 'team' }),
  reaching: A({ services: ['skin', 'micro', 'inject', 'devices'] })
};
for (const [name, a] of Object.entries(FOUNDERS)) {
  test(name + ': every Have or need sheet takes every tap and stays true', () => {
    const more = { answers: a };
    let p = begin();
    for (const s of a.services) if (K.services.some(x => x.id === s)) p = G.setIntent(p, K, s, 'open', D);
    p = G.saveVision(p, K, D);
    for (let round = 0; round < 4; round++) for (const area of guide(p, more).areas) for (const d of area.decisions) if (d.status === 'open') p = G.choose(p, K, d.id, d.pickId || d.options[0].id, D);
    p = G.setSpace(p, 's1', { name: 'Suite A', rent: 1200 });
    p = G.chooseSuite(p, K, 's1', D);
    p = G.syncOpeningInventory(input(p, more));
    let g = guide(p, more), taps = 0;
    const press = (id, change) => {
      p = G.sheetSave(p, K, g, id, change, D); g = guide(p, more); taps++;
      const s = sheet(g, id), at = name + ' ' + id + ' ' + JSON.stringify(change);
      assert.deepEqual(g.parts.errors, [], at);
      assert.equal(s.full, true, at);
      assert.doesNotMatch(JSON.stringify(s), /—/, at);
      for (const v of Object.values(s.views)) assert.deepEqual([v.of, v.on], [v.rows.length, v.rows.filter(r => r.on).length], at);
      return s;
    };
    const own = g.sheet.kinds.find(k => k.id === 'own').tasks.slice();
    assert.ok(own.length >= 4, name + ' has lists of her own');
    for (const id of own) assert.equal(sheet(g, id).full, true, name + ' ' + id);
    const value = f => (f.type === 'pills' ? f.options[f.options.length - 1].id : f.type === 'amount' ? 123 : 'Her words');
    // Twice round: the second time over what the first left behind (orders placed, things arrived).
    for (let round = 0; round < 2; round++) for (const id of own) {
      for (const at of Object.keys(sheet(g, id).views)) {
        for (const rid of sheet(g, id).views[at].rows.map(r => r.id)) {
          let s = sheet(g, id), r = s.views[at].rows.find(x => x.id === rid);
          if (!r) continue;                                   // another row's tap took it off this list
          const was = r.on;
          s = press(id, { target: at, row: rid, on: !was });
          r = s.views[at].rows.find(x => x.id === rid);
          if (r && r.tray) for (const f of r.tray.fields) {
            s = press(id, { target: at, row: rid, fields: { [f.id]: value(f) } });
            r = s.views[at].rows.find(x => x.id === rid);
            if (!r || !r.tray) break;
          }
          if (round === 1 && r && r.tap) press(id, { target: at, row: rid, on: was });
        }
        for (const f of sheet(g, id).views[at].fields) press(id, { target: at, fields: { [f.id]: value(f) } });
      }
      const s = sheet(g, id);
      if (s.primary.does === 'done') assert.equal(press(id, { done: true }).complete, true, name + ' ' + id + ': the filled button completes it');
      if (sheet(g, id).canUndo && round === 0) assert.equal(press(id, { done: false }).complete, false, name + ' ' + id + ': Undo');
    }
    assert.ok(taps > 30, name + ': ' + taps + ' taps');
    // Money never holds an estimate for a thing she has, and never a negative or a made-up number.
    for (const l of Object.values(g.money.expenses)) assert.ok(l.amount === null || (typeof l.amount === 'number' && l.amount >= 0), name + ' ' + l.id);
  });
}
