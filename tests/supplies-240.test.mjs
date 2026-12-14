// Build 240 (December 12, 2026): Supplies is one opening checklist. All, Essentials, Treatment, Cleaning.
// The founder approved, for the test site and "for now", one small saved list for the suggested everyday supplies:
// the ones she ticked and the ones she set aside. No prices, no quantities, nothing into Money.
// Engine: the `supplies` part (engine/parts/supplies.js), engine 1.8.52, plan format 16. Contract: docs/contracts/supplies.md.
// Design and words: ChatGPT (design/supplies/, merged as intake). Browser run: the check script named in
// docs/handoff.md (34 checks at 320, 390 and 1280 wide).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { G, K, guide, lockedMenu, begin, input } from './fixtures/connected-lib.mjs';

const require = createRequire(import.meta.url);
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const COTTON = 'sup:cotton-rounds', GAUZE = 'sup:gauze', SOAP = 'sup:hand-soap';
const slice = p => (p.ext || {}).supplies;
const list = p => guide(p).supplyList;

test('the suggestions are ChatGPT\'s fourteen, with its names and pictures, and nothing about money', () => {
  const intake = JSON.parse(read('../design/research/visual-supplies-library-2026-12-12.json'));
  const theirs = intake.rows.filter(r => ['essentials', 'cleaning'].includes(r.group));
  assert.equal(theirs.length, 14);
  assert.ok(theirs.every(r => r.applicability === 'suggested_review'), 'each one is a removable suggestion in its file');
  const rows = list(begin()).rows;
  assert.deepEqual(rows.map(r => [r.id, r.name, r.group, '/images/' + r.art]), theirs.map(r => ['sup:' + r.key, r.name, r.group, r.thumbnail]));
  assert.deepEqual(rows.map(r => r.group), [...Array(8).fill('essentials'), ...Array(6).fill('cleaning')]);
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), ['art', 'group', 'have', 'id', 'name'], r.id + ' carries no price, quantity, vendor or date');
    assert.ok(existsSync(new URL('../public/images/' + r.art, import.meta.url)), r.art + ' is in the site');
    assert.equal(r.have, false);
  }
  // The three "review if relevant" rows depend on her services and her state: they are Service Safety's subject.
  const held = intake.rows.filter(r => r.applicability === 'review_if_relevant').map(r => r.name);
  assert.equal(held.length, 3);
  for (const name of held) assert.ok(!rows.some(r => r.name === name), name + ' is not suggested');
  // ChatGPT's checklist candidate names the same ids, names and pictures.
  const theirModel = require('../design/supplies/everyday-supplies.js');
  assert.deepEqual(theirModel.catalog.map(x => [x.id, x.name, x.category, x.thumbnail]), rows.map(r => [r.id, r.name, r.group, '/images/' + r.art]));
});

test('a tick and a set-aside are saved as ids only, and the plan is level 16 only while it holds one', () => {
  let p = lockedMenu();
  const before = p.v;
  assert.equal(G.FORMAT, 18);
  assert.ok(before < 16 && slice(p) === undefined, 'a plan with no ticks has no slice and keeps its level');
  assert.deepEqual([list(p).total, list(p).have, list(p).hidden, list(p).covered], [14, 0, [], []]);
  p = G.setSupplyHave(p, K, COTTON, true);
  assert.deepEqual([slice(p), p.v], [{ have: [COTTON] }, 16]);
  // A write that makes no sense changes nothing.
  const same = q => assert.deepEqual(slice(q), slice(p));
  same(G.setSupplyHave(p, K, 'sup:not-on-the-list', true));
  same(G.setSupplyHave(p, K, 'custom:1', true));
  same(G.setSupplyHave(p, K, SOAP, 'yes'));
  same(G.setSupplyHidden(p, K, SOAP, 1));
  same(G.setSupplyHidden(p, K, 'sup:not-on-the-list', true));
  // Set aside: it leaves her list and the count; its tick waits with it.
  p = G.setSupplyHave(p, K, GAUZE, true);
  p = G.setSupplyHidden(p, K, GAUZE, true);
  assert.deepEqual(slice(p), { have: [COTTON, GAUZE], hidden: [GAUZE] });
  let l = list(p);
  assert.deepEqual([l.total, l.have, l.rows.some(r => r.id === GAUZE), l.hidden.map(r => [r.id, r.have])], [13, 1, false, [[GAUZE, true]]]);
  same(G.setSupplyHave(p, K, GAUZE, false));   // a suggestion that is set aside cannot be ticked or unticked
  p = G.setSupplyHidden(p, K, GAUZE, false);
  l = list(p);
  assert.deepEqual([l.total, l.have, l.hidden, l.rows.find(r => r.id === GAUZE).have], [14, 2, [], true], 'restored with its tick');
  // The ids are kept in the list's own order, once each, whatever order she tapped in.
  p = G.setSupplyHave(p, K, 'sup:disposable-headbands', true);
  assert.deepEqual(slice(p).have, ['sup:disposable-headbands', COTTON, GAUZE]);
  // Saving and opening again keeps it.
  assert.deepEqual(G.normalize(JSON.parse(JSON.stringify(p))), p);
  // Unticking everything takes the slice away and the plan is the level it was.
  for (const id of slice(p).have) p = G.setSupplyHave(p, K, id, false);
  assert.deepEqual([slice(p), p.v], [undefined, before]);
});

test('whatever else is in the slice is dropped: no names, prices or quantities are ever kept', () => {
  const p = lockedMenu();
  const dirty = { ...p, ext: { ...p.ext, supplies: { have: [COTTON, COTTON, 'x', 5, null, GAUZE], hidden: 'no', price: 9, qty: { [COTTON]: 3 }, own: [{ id: 'sup:custom-12345678-1234-1234-1234-123456789abc', name: 'Private name' }] } } };
  assert.deepEqual(slice(G.normalize(dirty)), { have: [COTTON, GAUZE] });
  assert.equal(slice(G.normalize({ ...p, ext: { ...p.ext, supplies: { have: [], hidden: [], own: [] } } })), undefined, 'an empty slice is not kept');
  assert.deepEqual(guide(dirty).parts.errors, []);
});

test('nothing else moves: Money, her inventory records, her roadmap and her Today are the same with and without ticks', () => {
  const p = lockedMenu();
  let q = G.setSupplyHave(p, K, COTTON, true); q = G.setSupplyHave(q, K, SOAP, true); q = G.setSupplyHidden(q, K, GAUZE, true);
  const rest = g => { const c = { ...g }; delete c.supplyList; return JSON.stringify(c); };
  const a = guide(p), b = guide(q);
  assert.equal(rest(b), rest(a), 'the guide is identical apart from supplyList');
  assert.equal(JSON.stringify(b.money), JSON.stringify(a.money));
  assert.equal(JSON.stringify(G.previewInventorySummary(b, K)), JSON.stringify(G.previewInventorySummary(a, K)));
  assert.deepEqual([b.supplyList.total, b.supplyList.have], [13, 2]);
  for (const key of ['buy', 'inventory', 'collect', 'offerings', 'steps']) assert.deepEqual(q[key], p[key], key + ' in her plan is untouched');
});

test('her online copy keeps the two id lists; an engine that does not know the part leaves the plan alone', () => {
  let p = G.setSupplyHave(lockedMenu(), K, COTTON, true); p = G.setSupplyHidden(p, K, GAUZE, true);
  const out = G.shareable(p);
  assert.deepEqual(slice(out), { have: [COTTON], hidden: [GAUZE] });
  assert.equal(out.v, 16);
  assert.ok(!/cotton|gauze/i.test(JSON.stringify(slice(out)).replace(/sup:[a-z-]+/g, '')), 'fixed ids only: none of her words');
  // The safeguard an older engine relies on (tests/engine-parts.test.mjs): a slice it does not know marks the plan as
  // newer, and a newer plan is never rewritten. The same holds for a level above its own.
  const unknown = { ...p, ext: { ...p.ext, shelves: { have: [COTTON] } } };
  assert.equal(G.newer(unknown), true);
  assert.deepEqual(G.normalize(unknown), unknown);
  const above = { ...JSON.parse(JSON.stringify(p)), v: G.FORMAT + 1 };
  assert.equal(G.newer(above), true);
  assert.deepEqual(G.setSupplyHave(above, K, SOAP, true), above, 'no write touches a newer plan');
});

test('a product of her own with the same name takes the suggestion\'s place: one row, never two', () => {
  let p = G.setSupplyHave(lockedMenu(), K, COTTON, true);
  const add = (q, id, patch) => G.updateOpeningInventory(input(q), id, { whereStatus: 'at_home', owned: true, quantity: 1, ...patch });
  // A different product does not cover it, and neither does room gear with that name.
  let q = add(p, 'custom:a', { name: 'Cotton rounds, organic 500 pack', group: 'products' });
  q = add(q, 'custom:b', { name: 'Paper towels', group: 'gear' });
  assert.deepEqual([list(q).covered, list(q).total, list(q).have], [[], 14, 1]);
  // Her own "Cotton Rounds!" does, and so does another name for the same thing.
  q = add(q, 'custom:c', { name: 'Cotton Rounds!', group: 'products' });
  q = add(q, 'custom:d', { name: 'bin liners', group: 'products' });
  const l = list(q);
  assert.deepEqual(l.covered, [COTTON, 'sup:trash-bags']);
  assert.deepEqual([l.total, l.have, l.rows.some(r => r.id === COTTON), l.hidden], [12, 0, false, []]);
  assert.deepEqual(slice(q), { have: [COTTON] }, 'her tick stays in her plan and waits');
  const mine = G.selectInventorySummary(guide(q)).items.filter(i => i.id.startsWith('custom:')).map(i => i.name + '|' + i.group);
  assert.deepEqual(mine.sort(), ['Cotton Rounds!|products', 'Cotton rounds, organic 500 pack|products', 'Paper towels|gear', 'bin liners|products']);
});

test('ChatGPT\'s candidate and the engine keep the same ticks and set-asides; its list of own names is not saved', () => {
  const M = require('../design/supplies/everyday-supplies.js');
  const steps = [['have', COTTON, true], ['have', GAUZE, true], ['hide', GAUZE, true], ['have', GAUZE, false], ['hide', SOAP, true], ['have', 'sup:nope', true], ['hide', SOAP, false], ['have', COTTON, false]];
  let theirs = null, p = lockedMenu();
  for (const [op, id, value] of steps) {
    theirs = M.change(theirs, { op, id, value });
    p = op === 'have' ? G.setSupplyHave(p, K, id, value) : G.setSupplyHidden(p, K, id, value);
    const mine = slice(p) || {}, t = theirs || { have: [], hidden: [] };
    assert.deepEqual([(mine.have || []).slice().sort(), (mine.hidden || []).slice().sort()], [t.have.slice().sort(), t.hidden.slice().sort()], op + ' ' + id + ' ' + value);
  }
  // Its candidate also keeps a list of supplies she names herself (`own`). That is her own words in a new saved
  // field, which the founder has not been asked about: a supply of her own is the inventory record it already was.
  const part = G.parts().find(x => x.id === 'supplies');
  assert.deepEqual([part.needs, part.gives, part.commands, part.saves], [['inventory'], ['supplyList'], ['setSupplyHave', 'setSupplyHidden'], true]);
  assert.ok(!/\bown\s*:/.test(read('../engine/parts/supplies.js').split('(function (root, install)')[1]), 'the part keeps no list of her own names');
});

test('the screen: one checklist, four views, ChatGPT\'s words, engine writes only, the same count on Today', () => {
  const inventory = read('../public/companion/inventory.js'), suite = read('../public/companion/my-suite.js');
  const work = read('../public/companion/workspace.js'), css = read('../public/companion/workspace.css');
  const theirView = read('../design/supplies/everyday-supplies-view.js');
  assert.match(inventory, /const SUPPLY_VIEWS=\[\['all','All'\],\['essentials','Essentials'\],\['treatment','Treatment'\],\['cleaning','Cleaning'\]\];/);
  assert.ok(theirView.includes('labels={all:"All",essentials:"Essentials",treatment:"Treatment",cleaning:"Cleaning"}'));
  for (const words of ['Check what you have for opening. Set aside anything you do not need.', 'Opening checklist, not a safety approval.', 'Products you choose for your opening services appear here.',
    'Nothing on this list right now.', 'Set aside', 'Restore', 'Suggested', 'In hand', ' in hand</strong>', ': mark in hand', ': in hand, uncheck']) {
    assert.ok(inventory.includes(words), 'the sheet says: ' + words);
    assert.ok(theirView.includes(words), 'in ChatGPT\'s words: ' + words);
  }
  // Each tap is one engine write with a plain true or false; the screen saves nothing by itself.
  assert.match(inventory, /supplyWrite\(p=>ui\.G\.setSupplyHave\(p,ui\.K,id,!row\.have\)\)/);
  assert.match(inventory, /supplyWrite\(p=>ui\.G\.setSupplyHidden\(p,ui\.K,id,true\)\)/);
  assert.equal(inventory.match(/supplyWrite\(p=>ui\.G\.setSupplyHidden\(p,ui\.K,id,false\)\)/g).length, 2, 'Undo and Restore');
  assert.match(inventory, /function supplyWrite\(fn\)\{\n    if\(!ui\.host\.canWrite\(\)\)return false;\n    ui\.host\.change\(fn,true\);/);
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest/.test(inventory), 'nothing kept or sent outside her plan');
  // Treatment rows are the product records Supplies has shown since Build 238, with their own tick and Edit.
  assert.match(inventory, /treatment:products\.length\?products\.map\(supplyLine\)\.join\(''\):/);
  assert.match(inventory, /button\('Add my own supply','openingCustom'\)/, 'her own supply goes through the existing Add an item sheet');
  // One count, read by Today's card and by the sheet.
  assert.match(suite, /const supplies=\(used,g\)=>\{const list=g\.supplyList\|\|\{have:0,total:0\};return \{have:used\.filter\(i=>i\.hasItem\)\.length\+list\.have,total:used\.length\+list\.total\};\};/);
  assert.match(suite, /,supplies:supplies\(used,opened\),/);
  assert.match(inventory, /count=ui\.suiteCounts\(g\)\.supplies;/);
  assert.match(inventory, /'<div class="es-progress"><strong>'\+count\.have\+' of '\+count\.total\+' in hand<\/strong>/);
  // Build 273: Today's card counts Inventory and Supplies together, in the same words.
  assert.match(work, /const have = s\.items\.have \+ s\.supplies\.have, total = s\.items\.total \+ s\.supplies\.total;/);
  assert.match(work, /total \? \(have < total \? have \+ ' of ' \+ total \+ ' in hand' : 'All in hand ✓'\) : 'Choose your products'/);
  // Plain words, tap sizes.
  for (const text of [css, work, theirView]) assert.ok(!text.includes('—'), 'no em dash');
  const mine = inventory.slice(inventory.indexOf('/* Supplies (Build 240)'), inventory.indexOf('ui.actions.todayInventory='));
  assert.ok(mine.length > 2000 && !mine.includes('—') && !/\bmust\b|\brequired\b|\bhave to\b/i.test(mine));
  assert.match(css, /\.es-tick\{[^}]*min-height:48px/);
  assert.match(css, /\.es-more\{[^}]*min-width:44px;min-height:44px/);
});

test('Build 240: the page loads the new engine and screens, and the notes say what is saved', () => {
  const page = read('../public/companion.html');
  for (const src of ['/launch-guide.js', '/launch-guide-parts.js', '/companion/inventory.js', '/companion/my-suite.js', '/companion/workspace.js', '/companion/workspace.css']) {
    const m = new RegExp(src.replace(/[.\/]/g, '\\$&') + '\\?v=(\\d+)').exec(page);
    assert.ok(m && +m[1] >= 240, src + ' is loaded fresh');
  }
  assert.ok(read('../public/launch-guide-parts.js').includes('setSupplyHidden'), 'the compiled parts hold the supplies part');
  const b240 = JSON.parse(read('../release-manifest.json')).builds.find(b => b.build === 240);
  assert.deepEqual([b240.engine, b240.guide, b240.library], ['1.8.52', '2026-12-12.guide.51', '2026-12-12.library.20']);
  const contract = read('../docs/contracts/supplies.md');
  for (const words of ['plan.ext.supplies', '`have`', '`hidden`', 'plan format 16', 'engine 1.8.52', 'G.setSupplyHave(', 'G.setSupplyHidden(', 'for now']) assert.ok(contract.includes(words), 'the contract says: ' + words);
  assert.ok(!contract.includes('—'));
  // ChatGPT's candidate stays a design reference: the app never loads it.
  assert.ok(!page.includes('everyday-supplies'));
  assert.ok(existsSync(new URL('../design/supplies/everyday-supplies.js', import.meta.url)));
});
