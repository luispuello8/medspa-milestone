/* Build 128 (engine 1.8.31): the last seams in the loop from her vision to Money.
   - An estimate for the gear on her opening list comes from the research library, read on its own page. No amount is
     written in engine code, and an item nobody has priced on a page that can be checked has none.
   - A room item is named the same on her suite record, her opening list and Money.
   - Once a treatment on her menu uses skincare products, Today stops asking which line she will start with. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, clone, guide, input, begin, vision, menu, lockedMenu } from './fixtures/connected-lib.mjs';

const sync = (p, more) => G.syncOpeningInventory(input(p, more));
const edit = (p, id, patch) => G.updateOpeningInventory(input(p), id, patch);
const lines = g => g.money.board.setup.groups.flatMap(group => group.lines);
const line = (g, id) => lines(g).find(l => l.sourceEntityId === id) || null;
const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const BED = 'preset:gear_bed', WARMER = 'preset:gear_warmer', STEAMER = 'preset:gear_steamer', TRASH = 'preset:gear_trash', SPEAKER = 'preset:gear_speaker';
const suiteA = (p = lockedMenu()) => G.recordSuiteTerms(p, K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
const record = id => K.catalog.records.find(r => r.id === id);
/* The same knowledge with the research library changed, as a later research release would change it. */
function library(change) { const k = structuredClone(K); change(k.catalog.records); return k; }

test('gear with no need of its own takes its estimate from the research library, with the page it was read on', () => {
  const g = guide(sync(suiteA()));
  for (const [id, ledger] of [[WARMER, 'MMV-105'], [STEAMER, 'MMV-106'], [TRASH, 'MMV-107']]) {
    const r = record(ledger), l = line(g, id);
    assert.ok(r.onPage, ledger + ' was read on its page');
    assert.deepEqual([l.amount, l.status], [r.upfront, 'estimate'], id + ' is an estimate inside her total');
    assert.deepEqual(l.source, { label: r.vendor + ' · ' + r.product, url: r.source, checkedOn: r.checkedOn, note: '' }, id + ' says where the amount was read and when');
  }
  assert.deepEqual([line(g, WARMER).amount, line(g, STEAMER).amount, line(g, TRASH).amount], [139, 239, 19.99]);
  // Nobody has read a speaker price on a page that can be checked: it has no estimate, and it is never zero.
  assert.deepEqual([line(g, SPEAKER).amount, line(g, SPEAKER).status, line(g, SPEAKER).source], [null, 'missing', null]);
  const summary = G.selectInventorySummary(g);
  assert.deepEqual(summary.unpriced.filter(x => x.group === 'gear'), [{ id: SPEAKER, name: 'Speaker', group: 'gear' }], 'the summary names what still has no amount');
  // Build 250: her three products are in their brands' opening orders, so what waits for a supplier price is the two orders.
  assert.deepEqual(summary.unpriced.filter(x => x.group === 'products').map(x => x.name), ['Face Reality opening order', 'Christina opening order'], 'and her two opening orders, which wait for her supplier price');
  assert.equal(summary.missing, summary.unpriced.length);
  // To open for the sample plan: the room as before, and the three estimates.
  assert.equal(g.money.board.setup.total, 1343.98);
});

test('no amount for her opening list is written in engine code: the library decides, and an old or unchecked price is no estimate', () => {
  const source = readFileSync(new URL('../engine/parts/inventory.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\b(749|899|139|239)\b/, 'the inventory part holds no price');
  const p = sync(suiteA());
  // The estimate is read each time and not kept with her plan. A later research release changes the price: Money follows it.
  assert.deepEqual([p.ext.inventory.records[WARMER].estPrice, p.ext.inventory.records[WARMER].source, p.ext.inventory.records[WARMER].sourceUrl], [null, undefined, undefined]);
  assert.equal(line(guide(p), WARMER).amount, 139);
  let k = library(rs => { rs.find(r => r.id === 'MMV-105').upfront = 149; });
  assert.equal(line(guide(p, { knowledge: k }), WARMER).amount, 149);
  // Two records of one kind: the lowest listed price is the estimate.
  k = library(rs => rs.push({ ...rs.find(r => r.id === 'MMV-105'), id: 'MMV-900', product: 'Smaller cabinet', upfront: 99, source: 'https://example.com/smaller-cabinet' }));
  assert.deepEqual([line(guide(p, { knowledge: k }), WARMER).amount, line(guide(p, { knowledge: k }), WARMER).source.label], [99, 'SkinAct · Smaller cabinet']);
  // A price that is not on its page, or was read more than `freshDays` ago, is not an estimate. Unknown is not zero.
  k = library(rs => { rs.find(r => r.id === 'MMV-105').onPage = false; });
  assert.deepEqual([line(guide(p, { knowledge: k }), WARMER).amount, line(guide(p, { knowledge: k }), WARMER).status], [null, 'missing']);
  const late = guide(p, { asOf: G.addDays(record('MMV-105').checkedOn, G.tools.freshDays + 1) });
  assert.deepEqual([line(late, WARMER).amount, line(late, WARMER).status], [null, 'missing']);
  assert.equal(line(guide(p, { asOf: G.addDays(record('MMV-105').checkedOn, G.tools.freshDays) }), WARMER).amount, 139);
  // The speaker needs no engine change: a checked record of its kind gives it an estimate.
  k = library(rs => rs.push({ ...rs.find(r => r.id === 'MMV-105'), id: 'MMV-901', category: 'Speakers', vendor: 'Example', product: 'Small speaker', upfront: 49.95, source: 'https://example.com/small-speaker' }));
  assert.deepEqual([line(guide(p, { knowledge: k }), SPEAKER).amount, line(guide(p, { knowledge: k }), SPEAKER).status], [49.95, 'estimate']);
  // What her suite provides is still nothing to buy, estimate or not (Build 126).
  let q = G.saveSuiteRecord(p, K, 's2', { name: 'Suite B', provides: ['gear_warmer'] }, D);
  q = sync(G.chooseSuite(G.recordSuiteTerms(q, K, 's2', { name: 'Suite B', rent: 1300 }, D), K, 's2', D));
  assert.deepEqual([line(guide(q), WARMER).amount, line(guide(q), WARMER).status, line(guide(q), WARMER).note], [0, 'owned', 'Provided by Suite B']);
  // Her own price replaces the estimate.
  const hers = guide(edit(p, WARMER, { confirmedPrice: 120 }));
  assert.deepEqual([line(hers, WARMER).amount, line(hers, WARMER).status], [120, 'mine']);
});

test('a bed type she picks takes the library example of that type, and says when the example comes with a stool', () => {
  const p = sync(suiteA());
  assert.deepEqual([line(guide(p), BED).amount, line(guide(p), BED).status], [479, 'estimate'], 'no type picked: the estimate her bed need carries');
  const types = G.selectInventorySummary(guide(p)).bedTypes;
  assert.deepEqual(types.map(t => [t.id, t.amount, t.source, t.note]), [
    ['hydraulic', record('MMV-028').upfront, 'SkinAct / Spa & Equipment · Versa hydraulic', 'This example is listed with a matching stool.'],
    ['mechanical', record('MMV-029').upfront, 'SkinAct / Spa & Equipment · Cosmo electric', '']], 'a screen reads each type and its amount from the engine');
  assert.ok(types.every(t => /^https:\/\//.test(t.sourceUrl) && G.isDate(t.checkedOn)));
  const hydraulic = edit(p, BED, { variant: 'hydraulic' }), h = line(guide(hydraulic), BED);
  assert.deepEqual([h.amount, h.status, h.source.label, h.source.note], [749, 'estimate', 'SkinAct / Spa & Equipment · Versa hydraulic', 'This example is listed with a matching stool.']);
  assert.equal(h.source.url, record('MMV-028').source);
  const electric = line(guide(edit(p, BED, { variant: 'mechanical' })), BED);
  assert.deepEqual([electric.amount, electric.source.label, electric.source.note], [899, 'SkinAct / Spa & Equipment · Cosmo electric', '']);
  // A plan saved by Build 126 holds the amount that was typed into the engine. It reads the library's now.
  const older = clone(hydraulic);
  Object.assign(older.ext.inventory.records[BED], { estPrice: 700, source: 'Planning estimate' });
  assert.deepEqual([line(guide(older), BED).amount, line(guide(older), BED).source.label], [749, 'SkinAct / Spa & Equipment · Versa hydraulic']);
  // With no type on the record, a leftover amount is not an estimate: her bed need's own estimate stands.
  delete older.ext.inventory.records[BED].variant;
  assert.equal(line(guide(older), BED).amount, 479);
  // The library moves: the type follows it.
  const k = library(rs => { rs.find(r => r.id === 'MMV-029').upfront = 949; });
  assert.equal(line(guide(edit(p, BED, { variant: 'mechanical' }), { knowledge: k }), BED).amount, 949);
});

test('a room item is named the same on her suite record, her opening list and Money', () => {
  for (const preset of G.openingPresets().filter(x => x.need))
    assert.equal(preset.name, K.needs.find(n => n.id === preset.need).title, preset.key + ' is named as its need is');
  assert.deepEqual(G.openingPresets().filter(x => ['trolley', 'linens'].includes(x.need)).map(x => x.name), ['Treatment trolley', 'Linens and covers']);
  const p = sync(G.saveSuiteRecord(suiteA(), K, 's2', { name: 'Suite B', provides: [] }, D)), g = guide(p);
  const onSuite = Object.fromEntries(G.suiteRecord(g, 's2').provides.map(x => [x.id, x.title]));
  // Build 153: content creation rows are never on a suite record; the room rows are.
  for (const row of G.selectInventorySummary(g).items.filter(i => i.id.startsWith('preset:') && i.group === 'gear')) {
    assert.equal(onSuite[row.need || row.id.slice(7)], row.name, row.id + ': the suite record and her list agree');
    assert.equal(line(g, row.id).label, row.name, row.id + ': Money says the same');
  }
});

test('once her menu names her skincare products, Today stops asking which line she will start with', () => {
  // No menu yet: the question is asked, first in its chapter.
  let g = guide(begin());
  assert.deepEqual([item(g, 'dec:skincare').state, item(g, 'step:sup-list').state], ['open', 'open']);
  assert.equal(g.today.queue[0].id, 'dec:skincare');
  // Products in her vision are a dream menu, not an answer.
  g = guide(vision());
  assert.deepEqual([item(g, 'dec:skincare').state, item(g, 'step:sup-list').state], ['open', 'open']);
  // A treatment on her menu uses them: her menu is the answer, sealed or not.
  for (const p of [menu(), lockedMenu()]) {
    g = guide(p);
    assert.deepEqual([item(g, 'dec:skincare').state, item(g, 'dec:skincare').completionSource, item(g, 'dec:skincare').answeredBy], ['done', 'menu', 'On your menu: Face Reality, Christina']);
    assert.deepEqual([item(g, 'step:sup-list').state, item(g, 'step:sup-list').completionSource, item(g, 'step:sup-list').answeredBy], ['done', 'menu', 'On your menu: 3 products']);
    assert.ok(!g.today.queue.some(q => ['dec:skincare', 'step:sup-list'].includes(q.id)), 'neither is asked on Today');
    // Build 132: her menu uses Face Reality, so the certification step comes first, then the supplier account.
    assert.equal(g.today.queue[0].id, 'step:fr-cert', 'the next thing in the chapter leads');
    assert.deepEqual([p.decisions['dec:skincare'], p.steps['step:sup-list']], [undefined, undefined], 'read from her menu, nothing saved');
    // The chapter's record says what answered them.
    const chapter = G.journeyChapter(g, 'vendors');
    assert.deepEqual(chapter.decisions.map(d => [d.id, d.text]), [['dec:skincare', 'On your menu: Face Reality, Christina'], ['step:sup-list', 'On your menu: 3 products']]);
    assert.deepEqual([chapter.done, chapter.total, chapter.next.id], [2, 7, 'step:fr-cert']);
    // Like a credit from her questionnaire, it counts and lights no ember: she has not worked in this chapter yet.
    assert.deepEqual([g.homeJourney.chapters.find(c => c.id === 'vendors').state, g.homeJourney.chapters.find(c => c.id === 'vendors').begun], ['unlit', false]);
  }
  // Her own answer stands above her menu's.
  g = guide(G.choose(menu(), K, 'dec:skincare', 'circadia', D));
  assert.deepEqual([item(g, 'dec:skincare').completionSource, item(g, 'dec:skincare').answeredBy], ['choice', undefined]);
  g = guide(G.setStep(menu(), K, 'step:sup-list', true, D));
  assert.deepEqual([item(g, 'step:sup-list').completionSource, g.homeJourney.chapters.find(c => c.id === 'vendors').begun], ['you', true]);
  // Her own product, with no line named: the answer counts it. Her words for it stay out of the answer.
  let own = G.setApproaches(G.setIntent(begin(), K, 'skin', 'open', D), K, 'skin', ['hands-on'], D);
  own = G.collect(own, K, 'my:', { state: 'planned', name: 'House serum', service: 'skin' }, D);
  own = G.setOffering(own, K, { name: 'House Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: ['my:1'], minutes: 60, amount: 80, status: 'ready' }, D);
  g = guide(own);
  assert.deepEqual([item(g, 'dec:skincare').completionSource, item(g, 'dec:skincare').answeredBy, item(g, 'step:sup-list').answeredBy], ['menu', 'On your menu: 1 product', 'On your menu: 1 product']);
});
