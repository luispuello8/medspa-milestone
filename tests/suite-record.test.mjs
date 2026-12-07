/* Build 123: the suite record (engine 1.8.27, plan format 11). The founder's MVP gate: "Ruby can tour a suite,
   record what it provides, choose it, see her bills and inventory update, and later retrieve the landlord's exact
   answer." Suite A is the one she chose first; Suite B is the one she tours here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, input, menu } from './fixtures/connected-lib.mjs';

const TASK = 'step:space-included';
const reload = p => G.normalize(clone(p));
const ids = list => list.map(x => x.id);
/* Suite A at $1,450, chosen for opening, providing nothing. Suite B toured: where it is, who she deals with, what
   it provides, its sink, and three of the landlord's answers. Utilities cost extra and the amount is not known yet. */
function toured() {
  let p = G.recordSuiteTerms(menu(), K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
  p = G.saveSuiteRecord(p, K, 's2', { name: 'Suite B', address: '12 Harbor Street, Salem, MA', contact: 'Maria', provides: ['chair', 'stool'], sinkAt: 'shared', sinkAccess: 'confirm' }, D);
  return G.answerSuiteQuestions(p, K, TASK, 's2', { rent: { rent: 1300, deposit: 500 }, utilities: { choice: 'extra' }, laundry: { choice: 'included' } }, D);
}

test('touring a suite: its record holds where it is, what it provides, its sink and what is still to verify', () => {
  const p = reload(toured()), g = guide(p), b = G.suiteRecord(g, 's2');
  assert.equal(p.v, 11, 'an address, a contact, provided items and sink details are plan format 11');
  assert.equal(G.FORMAT, 13);
  assert.equal(b.label, 'Suite B'); assert.equal(b.state, 'comparing');
  assert.equal(b.address, '12 Harbor Street, Salem, MA'); assert.equal(b.contact, 'Maria');
  assert.equal(b.directions, 'https://www.google.com/maps/dir/?api=1&destination=12%20Harbor%20Street%2C%20Salem%2C%20MA');
  assert.deepEqual(b.provides.filter(x => x.on).map(x => x.title), ['Treatment bed', 'Practitioner stool']);
  assert.deepEqual(ids(b.provides), ['chair', 'light', 'stool', 'trolley', 'storage', 'linens', 'gear_warmer', 'gear_steamer', 'gear_speaker', 'gear_trash'], 'every room item on her list can be marked (Build 126: the gear with no need of its own too)');
  assert.equal(b.sink.atLabel, 'Shared, outside the room'); assert.equal(b.sink.accessLabel, 'Access still to confirm');
  assert.deepEqual(b.costs.map(c => [c.id, c.text, c.known]), [['rent', '$1,300 a month', true], ['deposit', '$500', true], ['utilities', 'Costs extra · amount still to confirm', false], ['laundry', 'Included in rent', true]]);
  assert.deepEqual(b.verify, ['Utilities', 'Sink access, in writing']);
  // The landlord's exact answers, dated, newest first.
  assert.ok(b.history.some(h => h.on === D && /Provides: Treatment bed, Practitioner stool/.test(h.text) && /Sink: Shared, outside the room/.test(h.text)));
  assert.ok(b.history.some(h => /Rent and deposit: \$1,300 a month · \$500 deposit/.test(h.text)));
  assert.equal(G.suiteRecord(g, 's9'), null);
  // A suite she is only comparing changes nothing in Money or on her list.
  assert.equal(g.money.expenses['cost:rent'].amount, 1450);
  assert.deepEqual(ids(g.room.equipment.provided), []);
  assert.ok(ids(g.room.equipment.need).includes('chair'));
  // Saving the same details again changes nothing and logs nothing.
  const again = G.saveSuiteRecord(p, K, 's2', { name: 'Suite B', address: '12 Harbor Street, Salem, MA', contact: 'Maria', provides: ['stool', 'chair'], sinkAt: 'shared', sinkAccess: 'confirm' }, G.addDays(D, 1));
  assert.deepEqual(again, p);
});

test('her address and the person she deals with never leave her device; what the suite provides may', () => {
  const shared = G.shareable(toured()).spaces.find(s => s.id === 's2');
  assert.equal(shared.address, undefined); assert.equal(shared.contact, undefined); assert.equal(shared.name, undefined);
  assert.deepEqual(shared.provides, ['chair', 'stool']); assert.equal(shared.sinkAt, 'shared');
  // Only room items from her own list can be marked, and anything else is dropped.
  const odd = G.saveSuiteRecord(toured(), K, 's2', { provides: ['chair', 'email', 'not-a-need', 'chair'] }, D);
  assert.deepEqual(odd.spaces.find(s => s.id === 's2').provides, ['chair']);
});

test('before she chooses: the preview says what changes in Money and on her list, and saves nothing', () => {
  const p = toured(), before = clone(p), preview = G.spacePickPreview(input(p), 's2');
  assert.deepEqual(p, before);
  const row = id => preview.rows.find(r => r.id === id);
  assert.equal(row('cost:rent').before.amount, 1450); assert.equal(row('cost:rent').after.amount, 1300); assert.equal(row('cost:rent').cadence, 'monthly');
  assert.equal(row('cost:location-deposit').after.amount, 500); assert.equal(row('cost:location-deposit').cadence, 'once');
  assert.equal(row('cost:utilities').after.amount, null, 'a cost with no amount yet stays unknown, never zero');
  assert.deepEqual(ids(preview.list.provided), ['chair', 'stool']);
  assert.deepEqual(preview.list.back, []);
  assert.equal(preview.changes, true);
});

test('Choose this suite: confirmed bills reach Money, provided items leave what she buys, an unknown amount stays pending', () => {
  const p = reload(G.chooseSuite(toured(), K, 's2', D)), g = guide(p);
  assert.equal(G.suiteRecord(g, 's2').state, 'chosen'); assert.equal(G.suiteRecord(g, 's1').state, 'passed');
  // Money, Monthly: rent and laundry from Suite B; utilities pending.
  assert.equal(g.money.expenses['cost:rent'].amount, 1300); assert.equal(g.money.expenses['cost:rent'].fromSpace.label, 'Suite B');
  assert.equal(g.money.expenses['cost:laundry'].amount, 0);
  assert.equal(g.money.expenses['cost:utilities'].amount, null); assert.equal(g.money.expenses['cost:utilities'].evidence, 'needed');
  // Money, To open: the deposit, once.
  assert.equal(g.money.expenses['cost:location-deposit'].amount, 500); assert.equal(g.money.expenses['cost:location-deposit'].cadence, 'once');
  // Her list: the bed and the stool are provided; the rest is still hers to get.
  assert.deepEqual(ids(g.room.equipment.provided), ['chair', 'stool']);
  assert.equal(g.room.equipment.suite.label, 'Suite B');
  assert.deepEqual(ids(g.room.equipment.need), ['light', 'trolley', 'storage', 'linens']);
  const bed = g.shop.needs.find(n => n.id === 'chair');
  assert.equal(bed.state, 'owned'); assert.deepEqual(bed.providedBy, { id: 's2', label: 'Suite B' });
  // The To open board says so on the bed's own line, at $0, and counts it once.
  const lines = g.money.board.setup.groups.flatMap(gr => gr.lines).filter(l => l.need === 'chair');
  assert.equal(lines.length, 1); assert.equal(lines[0].status, 'owned'); assert.equal(lines[0].note, 'Provided by Suite B'); assert.equal(lines[0].ownedFrom, 'suite');
  // Her purchase steps for the bed are reached, as they are for something she owns.
  const bedSteps = g.areas.flatMap(a => a.steps).filter(s => s.assist && s.assist.need === 'chair' && s.assist.stage && s.assist.stage !== 'own');
  assert.ok(bedSteps.every(s => s.done), 'no step asks her to buy what the suite provides');
  // The choice is dated in her log with the terms she chose it for.
  assert.ok(G.suiteRecord(g, 's2').history.some(h => /^Chose Suite B for opening · \$1,300 a month · \$500 deposit · Utilities extra · Laundry included · Provides: Treatment bed, Practitioner stool$/.test(h.text)));
  // Choosing it again changes nothing.
  assert.deepEqual(G.chooseSuite(p, K, 's2', G.addDays(D, 1)), p);
});

test('correcting a bill updates the same Money line, and both answers stay in her log with their dates', () => {
  const later = G.addDays(D, 2);
  let p = G.chooseSuite(toured(), K, 's2', D);
  p = reload(G.answerSuiteQuestions(p, K, TASK, 's2', { rent: { rent: 1350 }, utilities: { choice: 'extra', rate: 85 } }, later));
  const g = guide(p), monthly = g.money.board.monthly.groups.flatMap(gr => gr.lines);
  assert.equal(g.money.expenses['cost:rent'].amount, 1350);
  assert.equal(monthly.filter(l => l.id === 'cost:rent').length, 1, 'one rent line, corrected in place');
  assert.equal(g.money.expenses['cost:utilities'].amount, 85, 'the pending amount fills in when she has it');
  const history = G.suiteRecord(g, 's2').history;
  assert.ok(history.some(h => h.on === D && /\$1,300 a month/.test(h.text)), 'the first answer stays');
  assert.ok(history.some(h => h.on === later && /\$1,350 a month/.test(h.text)), 'beside the correction');
  assert.equal(history[0].on, later, 'newest first');
});

test('switching suites keeps what she owns and the earlier suite’s dated history', () => {
  const later = G.addDays(D, 3);
  // She owns a trolley (which Suite B also provides) and has a follow-up open with Suite B.
  let p = G.setBuy(toured(), K, 'trolley', { status: 'owned' }, D);
  p = G.saveSuiteRecord(p, K, 's2', { provides: ['chair', 'stool', 'trolley'] }, D);
  p = G.chooseSuite(p, K, 's2', D);
  p = G.scheduleCallback(p, K, TASK, later, 'Which utilities are included in rent', 's2');
  let g = guide(p);
  assert.deepEqual(ids(g.room.equipment.own), ['trolley'], 'what she owns reads as hers, whatever the suite provides');
  assert.equal(g.room.equipment.own[0].status, 'marked');
  assert.deepEqual(ids(g.room.equipment.provided), ['chair', 'stool']);
  // Today and the calendar name the person she deals with there.
  assert.equal(g.today.dated.find(x => x.kind === 'callback' && x.target === 's2').who, 'Maria');
  const historyBefore = G.suiteRecord(g, 's2').history.length;
  // Back to Suite A.
  const preview = G.spacePickPreview(input(p), 's1');
  assert.deepEqual(ids(preview.list.back), ['chair', 'stool'], 'the preview says what returns to her list');
  assert.deepEqual(ids(preview.list.kept), ['trolley']);
  p = reload(G.chooseSuite(p, K, 's1', later)); g = guide(p);
  assert.deepEqual(ids(g.room.equipment.own), ['trolley']);
  assert.deepEqual(ids(g.room.equipment.provided), []);
  assert.ok(ids(g.room.equipment.need).includes('chair') && ids(g.room.equipment.need).includes('stool'), 'what Suite B provided is back on her list');
  assert.equal(g.money.expenses['cost:rent'].amount, 1450); assert.equal(g.money.expenses['cost:rent'].fromSpace.label, 'Suite A');
  const b = G.suiteRecord(g, 's2');
  assert.equal(b.state, 'passed'); assert.equal(b.passedOn, later);
  assert.equal(b.address, '12 Harbor Street, Salem, MA'); assert.deepEqual(b.provides.filter(x => x.on).map(x => x.id), ['chair', 'stool', 'trolley']);
  assert.ok(b.history.length > historyBefore, 'its history is kept and says she passed on it');
  assert.ok(b.history.some(h => /Chose Suite B for opening/.test(h.text)));
  assert.deepEqual(b.followUps, [], 'its open follow-up is archived, not left on Today');
});

test('an order she placed stands when the suite also provides the item, and the list asks her to look', () => {
  let p = G.setBuy(toured(), K, 'stool', { status: 'ordered' }, D);
  p = G.chooseSuite(p, K, 's2', D);
  const g = guide(p), stool = g.shop.needs.find(n => n.id === 'stool');
  assert.equal(stool.state, 'ordered'); assert.equal(stool.providedBy, null);
  assert.ok(stool.conflicts.some(c => c.kind === 'suite-provides' && /Suite B also provides one\. The order stands\./.test(c.text)));
  assert.deepEqual(ids(g.room.equipment.provided), ['chair']);
  assert.equal(g.room.equipment.need.find(x => x.id === 'stool').status, 'ordered');
});

test('a sink she pays to install is a one-time cost with no number until she has a quote', () => {
  let p = G.saveSuiteRecord(toured(), K, 's2', { sinkAt: 'none', sinkCost: 'founder' }, D);
  assert.equal(guide(p).money.expenses['cost:buildout'], undefined, 'nothing in Money while she is only comparing');
  p = G.chooseSuite(p, K, 's2', D);
  const g = guide(p), line = g.money.expenses['cost:buildout'];
  assert.equal(line.amount, null); assert.equal(line.evidence, 'needed'); assert.equal(line.cadence, 'once'); assert.equal(line.fromSpace.label, 'Suite B');
  const row = g.money.board.setup.groups.flatMap(gr => gr.lines).find(l => l.id === 'cost:buildout');
  assert.equal(row.status, 'missing'); assert.match(row.note, /You pay to install the sink at Suite B/);
  assert.deepEqual(G.suiteRecord(g, 's2').verify, ['Utilities', 'A quote to install the sink']);
  // Her own quote takes its place on the same line.
  const quoted = guide(G.setCost(p, K, 'cost:buildout', { amount: 900, kind: 'quote' }, D));
  assert.equal(quoted.money.expenses['cost:buildout'].amount, 900);
});

test('My Decision Log shows the suite as it stands: where it is, its sink and what it provides', () => {
  const g = guide(G.chooseSuite(toured(), K, 's2', D)), pages = G.decisionLogPages(g);
  const block = pages[0].blocks.find(b => /^Suite B · Chosen for opening/.test(b.label));
  assert.match(block.text, /\$500 one-time deposit · \$1,300 per month/);
  assert.match(block.text, /Sink: shared, outside the room/); assert.match(block.text, /Provides treatment bed, practitioner stool/);
  assert.match(block.text, /12 Harbor Street, Salem, MA · Contact: Maria/);
});
