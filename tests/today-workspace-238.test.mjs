// Build 238 (the finalized MVP direction of December 12, 2026, approved by the founder).
// Today: four workspace cards (Inventory, Supplies, Vendors, My Calendar) in place of the week strip and the My Suite
// card. Inventory is what lasts; Supplies is the products her treatments use: one set of records, shown in one place
// or the other, never copied, nothing new saved. Vendors has a picture of its kind and one status. Browser run:
// the check script named in docs/handoff.md (21 checks at 320, 390 and 1280 wide).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { G, K, guide, lockedMenu } from './fixtures/connected-lib.mjs';
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const today = read('../public/companion/today.js'), work = read('../public/companion/workspace.js'), css = read('../public/companion/workspace.css');
const inventory = read('../public/companion/inventory.js'), drawers = read('../public/companion/today-drawers.js'), suite = read('../public/companion/my-suite.js');
const page = read('../public/companion.html'), tour = read('../public/companion/ember-tour.js');

test('Today: the workspace takes the place of the week strip and the My Suite card', () => {
  assert.match(today, /todayCard\(g,t\)\)\+\(ui\.todayWorkspace\?ui\.todayWorkspace\(g\):''\)\)\+installTip\(g\)/);
  assert.ok(!/weekRow\(|suiteCard\(|th-calendar|tc-suite/.test(today), 'the strip and the card are gone from Today');
  assert.match(today, /ui\.sheet\(week\?'My Calendar':longDay\(view\.date\)/, 'the week sheet is My Calendar');
  assert.match(today, /const short=d=>ui\.host\.fmt\(d,'short'\);/, 'the week sheet still has its date words');
  const order = [...work.matchAll(/\['(inventory|supplies|vendors|calendar)', '([^']+)', [^\n]*'(today[A-Za-z]+)'\]/g)].map(m => m[1] + ':' + m[2] + ':' + m[3]);
  // Build 273 (the founder, December 14): Inventory and Supplies share one card and one sheet.
  assert.deepEqual(order, ['inventory:Inventory &amp; Supplies:todayInventory', 'vendors:Vendors:todaySuppliers', 'calendar:My Calendar:todayWeek']);
  for (const action of ['todayInventory', 'todaySupplies']) assert.ok(inventory.includes('ui.actions.' + action + '='), action);
  assert.ok(drawers.includes('ui.actions.todaySuppliers=') && today.includes('ui.actions.todayWeek='));
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|host\.change|editInventory|host\.keep/.test(work), 'the workspace cards save nothing');
  assert.match(css, /\.tw-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/, 'two columns');
  assert.ok(!/repeat\(4/.test(css), 'two by two at every width');
});

test('Inventory and Supplies are one set of records, split by the engine\'s own group', () => {
  const g = guide(lockedMenu()), s = G.previewInventorySummary(g, K);
  const ids = s.items.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length, 'no record twice');
  const supplies = s.items.filter(i => i.group === 'products'), lasting = s.items.filter(i => i.group !== 'products');
  assert.ok(supplies.length >= 1 && lasting.length >= 1);
  assert.ok(supplies.every(i => !i.id.startsWith('preset:gear_')), 'no room essential is a supply');
  assert.ok(lasting.every(i => ['gear', 'content'].includes(i.group)), 'what lasts is gear or content creation');
  assert.equal(supplies.length + lasting.length, s.items.length, 'every record is in exactly one of the two');
  // the screens use that one split, and every Inventory list is scoped to what lasts
  assert.match(inventory, /if\(scope\)s=\{\.\.\.s,groups:s\.groups\.filter\(group=>\(group\.group==='products'\)===supplies\)\};/);
  assert.match(inventory, /s=summary\(\);[^]*?body\.innerHTML=content\(s,filter,view,'durable'\);/);
  // Build 241: My Suite is the Binder; Inventory is Today's sheet only, so the tab draws no second list.
  assert.ok(!suite.includes('ui.inventoryContent('), 'My Suite no longer draws an Inventory part');
  // Since Build 240 the Supplies sheet draws its own checklist; its Treatment rows are still the products group.
  assert.match(inventory, /body\.innerHTML=suppliesContent\(s,view,open\);/);
  assert.match(inventory, /const products=s\.groups\.find\(group=>group\.group==='products'\)\?\.items\|\|\[\], count=ui\.suiteCounts\(g\)\.supplies;/);
  assert.match(suite, /const lasting=stock\.filter\(i=>i\.group!=='products'\), used=stock\.filter\(i=>i\.group==='products'&&!i\.optional\);/);
});

test('Supplies: a tick is the Edit sheet\'s "I own this", and never undoes a purchase', () => {
  assert.match(inventory, /const plainSupply=i=>!i\.provided && !i\.receivedOn && !i\.paid && !\['ordered','arriving_today'\]\.includes\(i\.status\);/);
  assert.match(inventory, /if\(!plainSupply\(item\)\)return openItem\(id\);/, 'an ordered, paid, received or suite-provided product opens Edit instead');
  assert.match(inventory, /edit\(id,on\?\{whereStatus:'at_home',owned:item\.confirmedPrice==null\}:\{whereStatus:'still_need',owned:false\}\);/);
  // the same rule the Edit sheet saves with
  assert.match(inventory, /patch\.owned=have && !incoming && !item\.receivedOn && !item\.paid && item\.confirmedPrice==null;/);
  assert.match(inventory, /if\(!item \|\| item\.group!=='products'\)return;/, 'only a supply can be ticked here');
  assert.ok(!/plan\.ext\.supplies|ext\.supplies/.test(inventory + work), 'a screen never touches a saved list itself (the everyday ticks of Build 240 go through the engine)');
});

test('My Vendors: a picture of the vendor\'s kind from the library, and one status', () => {
  const lib = JSON.parse(read('../knowledge/research/library.json')), intake = JSON.parse(read('../design/research/vendor-visual-intake-2026-12-12.json'));
  const same = { skincare: 'skincare', equipment: 'device', supplies: 'supplies' };
  assert.equal(intake.records.length, 34);
  for (const r of intake.records) {
    const brand = lib.brands.find(b => b.id === r.brandId);
    assert.ok(brand, r.brandId + ' is in the library');
    assert.equal(brand.kind, same[r.category], r.brandId + ': ChatGPT\'s category matches the library\'s own kind');
  }
  for (const kind of new Set(lib.brands.map(b => b.kind))) assert.ok(drawers.includes(kind + ':['), 'a picture for every brand kind: ' + kind);
  for (const pic of ['vendor-skincare', 'vendor-equipment', 'vendor-supplies']) { assert.ok(existsSync(new URL('../public/images/items/' + pic + '.svg', import.meta.url))); assert.ok(drawers.includes("'" + pic + "'")); }
  assert.match(drawers, /ui\.vendorStatus=\(state,ordered,back\)=>ordered\?'Ordered':state==='yes'\?'Account open':state==='pending'\?'Pending'/);
  assert.match(drawers, /state==='no'\?'Not open yet':'Not started';/);
  assert.ok(!drawers.includes('su-check'), 'the second status line is gone');
  assert.match(drawers, /drawer\('My Vendors',ui\.suppliersContent\)/);
  // Build 241: the Vendors part left My Suite; an older link to it opens this sheet.
  assert.match(suite, /if\(id==='suppliers'\)return ui\.actions\.todaySuppliers\(\);/);
  assert.ok(drawers.includes("ui.G.setSupplierAccount(p,ui.K,target,next,ui.host.today(),name)"), 'the account answer is saved the same way as before');
});

test('The page loads the workspace, Ember\'s tour points at it, and the words are plain', () => {
  assert.ok(page.includes('/companion/workspace.js?v=') && page.includes('/companion/workspace.css?v='));
  assert.ok(page.indexOf('/companion/my-suite.js') < page.indexOf('/companion/workspace.js'));
  assert.match(tour, /\{id:'d2', act:'road', at:'today', read:true, el:\(\)=>\$\('\.tw-work'\),/);
  assert.ok(!tour.includes(".th-calendar"));
  for (const text of [work, css]) { assert.ok(!text.includes('\u2014'), 'no em dash'); assert.ok(!/\bmust\b|\brequired\b/i.test(text)); }
  const manifest = JSON.parse(read('../release-manifest.json'));
  assert.ok(manifest.builds[0].build >= 238);
});
