/* Build 153 (engine 1.8.42): a Content creation group on her opening list, from ChatGPT's research of 2026-12-08
   (design/research/opening-content-creation-2026-12-08.json). Lu asked for it as one of the first groups.
   - Each row is optional. Browsing the group adds nothing to her plan and nothing to Money.
   - One tap puts a row on her list: "I own this" is $0 in Money, "I'll get it" is a purchase with no amount until a
     price read on a page that can be checked, or her own. Taken off again, the row is optional again.
   - Nothing new is saved: a row she keeps is a record like the room's, saved under the group 'gear'.
   - A suite never provides these, and the room's Have or need sheets never list them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, guide, input, lockedMenu } from './fixtures/connected-lib.mjs';

const sync = (p, more) => G.syncOpeningInventory(input(p, more));
const edit = (p, id, patch) => G.updateOpeningInventory(input(p), id, patch);
const summary = g => G.selectInventorySummary(g);
const content = g => summary(g).groups.find(x => x.group === 'content');
const boardLine = (g, id) => g.money.board.setup.groups.flatMap(x => x.lines.map(l => ({ ...l, group: x.key || x.id }))).find(l => l.sourceEntityId === id) || null;
const suiteA = (p = lockedMenu()) => G.recordSuiteTerms(p, K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
const CAMERA = 'preset:gear_camera', TRIPOD = 'preset:gear_tripod', LIGHT = 'preset:gear_video_light', MIC = 'preset:gear_phone_mic', OVERHEAD = 'preset:gear_overhead';
const ALL = [CAMERA, TRIPOD, LIGHT, MIC, OVERHEAD];
const getIt = { whereStatus: 'still_need' }, ownIt = { whereStatus: 'at_home', owned: true, quantity: 1 };
function library(change) { const k = structuredClone(K); change(k.catalog.records); return k; }

test('the group shows five optional rows, and browsing it adds nothing to her list or to Money', () => {
  const g = guide(sync(suiteA())), s = summary(g);
  assert.deepEqual(content(g).items.map(i => [i.id, i.name, i.status, i.place]), [
    [CAMERA, 'Filming phone or camera', 'optional', 'Optional'], [TRIPOD, 'Phone tripod', 'optional', 'Optional'],
    [LIGHT, 'Video light', 'optional', 'Optional'], [MIC, 'Phone microphone', 'optional', 'Optional'], [OVERHEAD, 'Overhead phone stand', 'optional', 'Optional']]);
  assert.ok(content(g).items.every(i => i.optional && i.amount === null && !i.hasItem && i.use), 'each says what it is for');
  assert.match(content(g).items[0].use, /phone you have counts/);
  assert.deepEqual(s.optional.map(i => i.id), ALL);
  // Her list, what is missing and Money are exactly what they were before the group existed.
  assert.ok(!s.items.some(i => ALL.includes(i.id)), 'items is her list');
  assert.deepEqual([content(g).missing, content(g).total], [0, 0]);
  assert.ok(!s.unpriced.some(i => ALL.includes(i.id)));
  assert.ok(ALL.every(id => !boardLine(g, id)), 'no line in Money');
  assert.equal(g.money.board.setup.total, 1343.98, 'To open for the sample plan, as in Build 128');
  // A screen reading the groups by place still finds the room first and her products second.
  assert.deepEqual(s.groups.map(x => x.group), ['gear', 'products', 'content']);
});

test('"I\'ll get it" puts a row on her list as a purchase; unknown is not zero', () => {
  const before = guide(sync(suiteA()));
  const p = edit(sync(suiteA()), TRIPOD, getIt), g = guide(p);
  const row = content(g).items.find(i => i.id === TRIPOD);
  assert.deepEqual([row.status, row.place, !!row.optional, row.group], ['still_need', 'Still need', false, 'content']);
  assert.deepEqual(content(g).items.map(i => i.id), [TRIPOD, CAMERA, LIGHT, MIC, OVERHEAD], 'her rows first, then the optional ones');
  const l = boardLine(g, TRIPOD);
  assert.deepEqual([l.label, l.amount, l.status, l.group], ['Phone tripod', null, 'missing', 'digital'], 'Booking & Opening, with an amount to add');
  assert.equal(g.money.board.setup.total, before.money.board.setup.total, 'no amount is made up');
  assert.equal(summary(g).missing, summary(before).missing + 1);
  assert.deepEqual(summary(g).unpriced.filter(i => i.group === 'content'), [{ id: TRIPOD, name: 'Phone tripod', group: 'content' }]);
});

test('"I own this" is $0 in Money, and taking a row off makes it optional again', () => {
  let p = edit(edit(sync(suiteA()), CAMERA, ownIt), TRIPOD, getIt);
  let g = guide(p);
  assert.deepEqual([boardLine(g, CAMERA).amount, boardLine(g, CAMERA).status, boardLine(g, CAMERA).group], [0, 'owned', 'owned']);
  assert.ok(summary(g).items.find(i => i.id === CAMERA).hasItem);
  const dismissed = p.ext.inventory.dismissed_preset_ids.slice();
  p = edit(p, TRIPOD, { remove: true });
  g = guide(p);
  assert.equal(p.ext.inventory.records[TRIPOD], undefined, 'no record is left');
  assert.deepEqual(p.ext.inventory.dismissed_preset_ids, dismissed, 'it is not hidden for good');
  assert.equal(content(g).items.find(i => i.id === TRIPOD).status, 'optional');
  assert.equal(boardLine(g, TRIPOD), null);
  // And it can be put back.
  p = edit(p, TRIPOD, getIt);
  assert.equal(content(guide(p)).items.find(i => i.id === TRIPOD).status, 'still_need');
});

test('nothing new is saved: a row she keeps is a record like the room\'s', () => {
  const p = edit(edit(sync(suiteA()), CAMERA, ownIt), TRIPOD, getIt), records = p.ext.inventory.records;
  assert.deepEqual(records[TRIPOD], { id: TRIPOD, sourceRefId: TRIPOD, name: 'Phone tripod', group: 'gear', whereStatus: 'still_need', owned: false, confirmedPrice: null, estPrice: null });
  assert.deepEqual(records[CAMERA], { id: CAMERA, sourceRefId: CAMERA, name: 'Filming phone or camera', group: 'gear', whereStatus: 'at_home', owned: true, confirmedPrice: null, estPrice: null, quantity: 1 });
  const room = Object.keys(records['preset:gear_speaker']).sort();
  assert.ok(Object.keys(records[TRIPOD]).every(k => room.includes(k)), 'the same fields as a room row');
  // Reading and saving again changes nothing.
  assert.deepEqual(sync(p).ext.inventory, p.ext.inventory);
  // The copy that leaves her device carries the record as it is.
  assert.deepEqual(G.shareable(p).ext.inventory.records[TRIPOD], records[TRIPOD]);
});

test('a suite never provides content creation gear, and the room\'s sheets never list it', () => {
  assert.ok(!G.openingPresets().some(x => ALL.includes(x.id)), 'not on the suite record\'s list');
  const p = edit(edit(sync(suiteA()), CAMERA, ownIt), TRIPOD, getIt), g = guide(p);
  for (const id of [CAMERA, TRIPOD]) assert.equal(summary(g).items.find(i => i.id === id).suiteOption, null, id + ': no "Suite provides"');
  const asked = edit(p, TRIPOD, { suiteProvides: true });
  assert.deepEqual([asked.ext.inventory, asked.spaces], [p.ext.inventory, p.spaces], 'asking the suite to provide it changes nothing');
  for (const [id, s] of Object.entries(g.sheet.tasks)) {
    if (s.kind !== 'own') continue;
    for (const v of Object.values(s.views || {})) assert.ok(!(v.rows || []).some(r => ALL.includes(r.id)), id + ' lists room or product rows only');
  }
});

test('the video light takes the checked Ulanzi price once she plans it; the other four have none yet', () => {
  const r = K.catalog.records.find(x => x.id === 'MMV-108');
  assert.deepEqual([r.category, r.upfront, r.onPage, r.checkedOn], ['Video lights', 22.95, true, '2026-12-08']);
  let p = sync(suiteA());
  assert.equal(guide(p).money.board.setup.total, 1343.98, 'browsing adds nothing');
  p = edit(edit(p, LIGHT, getIt), MIC, getIt);
  const g = guide(p, { asOf: '2026-12-08' });
  assert.deepEqual([boardLine(g, LIGHT).amount, boardLine(g, LIGHT).status, boardLine(g, LIGHT).source.url], [22.95, 'estimate', r.source]);
  assert.deepEqual([boardLine(g, MIC).amount, boardLine(g, MIC).status], [null, 'missing']);
});

test('an estimate comes only from a checked library record, and only for a row on her list', () => {
  const source = readFileSync(new URL('../engine/parts/inventory.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\b(373|35\.99|15\.95|79|44\.99)\b/, 'no price is written in the inventory part');
  const tripod = { id: 'MMV-950', category: 'Phone tripods', vendor: 'Example', product: 'Phone tripod', upfront: 35.99, onPage: true, source: 'https://example.com/tripod', checkedOn: D };
  const k = library(rs => rs.push(tripod));
  let p = sync(suiteA(), { knowledge: k });
  let g = guide(p, { knowledge: k });
  assert.equal(content(g).items.find(i => i.id === TRIPOD).amount, null, 'browsing never prices a row into her plan');
  assert.equal(g.money.board.setup.total, 1343.98);
  p = edit(p, TRIPOD, getIt);
  g = guide(p, { knowledge: k });
  assert.deepEqual([boardLine(g, TRIPOD).amount, boardLine(g, TRIPOD).status], [35.99, 'estimate']);
  assert.equal(boardLine(g, TRIPOD).source.url, 'https://example.com/tripod');
  // A price not read on its page is no estimate.
  const unread = library(rs => rs.push({ ...tripod, onPage: false }));
  assert.deepEqual([boardLine(guide(p, { knowledge: unread }), TRIPOD).amount, boardLine(guide(p, { knowledge: unread }), TRIPOD).status], [null, 'missing']);
  // Today: an order she is waiting on belongs to Booking & Opening.
  p = edit(p, TRIPOD, { whereStatus: 'arriving_today' });
  const card = guide(p, { knowledge: k }).today.queue.find(c => c.id === TRIPOD);
  assert.deepEqual([card.kind, card.chapter, card.chapterLabel], ['openingInventory', 'digital', 'Booking & Opening']);
});
