// Build 273 (the founder, December 14, 2026: "Supplies and inventory should be all in the same space so we can have
// one box left"). Today's workspace has three cards; Inventory & Supplies is one card and one sheet with two sides.
// The lists, the ticks and the saved records are the ones of Builds 238 and 240: nothing new is saved.
// Browser run: tests/browser/one-box-273.cjs (375, 768 and 1280 wide).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const work = read('../public/companion/workspace.js'), css = read('../public/companion/workspace.css'), inventory = read('../public/companion/inventory.js');
const page = read('../public/companion.html'), tour = read('../public/companion/ember-tour.js'), binder = read('../public/companion/suite-binder.js');

test('Today: three workspace cards, and one count for Inventory and Supplies together', () => {
  const cards = [...work.matchAll(/\n      \['([a-z]+)', '([^']+)', [^\n]*'(today[A-Za-z]+)'\],?/g)].map(m => m[1] + ':' + m[3]);
  assert.deepEqual(cards, ['inventory:todayInventory', 'vendors:todaySuppliers', 'calendar:todayWeek']);
  assert.ok(work.includes("'Inventory &amp; Supplies'"), 'the card names both');
  assert.match(work, /esc\(label\.replace\('&amp;', 'and'\)/, 'a screen reader hears "Inventory and Supplies"');
  assert.match(work, /const have = s\.items\.have \+ s\.supplies\.have, total = s\.items\.total \+ s\.supplies\.total;/);
  assert.ok(!/still needed|All stocked/.test(work), 'one line, one way of counting');
  assert.ok(!/localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|host\.change|host\.keep/.test(work), 'the cards save nothing');
  assert.match(css, /\.tw-card\[data-work=inventory\]\{grid-column:1\/-1;/, 'the shared card runs the full width');
});

test('One sheet with two sides; every older way in opens it on its own side', () => {
  assert.match(inventory, /function openStock\(side\)\{/);
  assert.equal(inventory.split("ui.sheet('Inventory & Supplies'").length, 2, 'one sheet');
  assert.ok(!inventory.includes("ui.sheet('Inventory',") && !inventory.includes("ui.sheet('Supplies',"), 'the two separate sheets are gone');
  assert.match(inventory, /ui\.actions\.todayInventory=\(\)=>openStock\('inventory'\);\n  ui\.actions\.todaySupplies=\(\)=>openStock\('supplies'\);/);
  assert.match(inventory, /const SIDES=\[\['inventory','Inventory'\],\['supplies','Supplies'\]\];/);
  // Each side is drawn by the function that drew its sheet before.
  assert.match(inventory, /body\.innerHTML=suppliesContent\(s,view,open\);/);
  assert.match(inventory, /body\.innerHTML=content\(s,filter,view,'durable'\);/);
  // Each side keeps its own view, and the switch does nothing when she taps the lit side.
  assert.match(inventory, /const seen=\{inventory:\{filter:'all',view:'all',known:null\},supplies:\{view:'all',known:null\}\};/);
  assert.match(inventory, /if\(to&&to\.dataset\.oiSide!==side\)/);
  // The Binder still names both, and each link lands on its side.
  assert.ok(binder.includes("['todayInventory','','Open Inventory']") && binder.includes("['todaySupplies','','Open Supplies']"));
  const mine = inventory.slice(inventory.indexOf('/* Build 273'), inventory.indexOf('/* The three taps on a suggestion.'));
  assert.ok(mine.length > 1500 && !/host\.change|host\.keep|localStorage|setPreference|G\.[a-z]+Inventory\(/.test(mine), 'the sheet itself saves nothing');
});

test('The switch is a full tap, the page loads the new files, and the words are plain', () => {
  assert.match(css, /\.cx-sheet \.oi-sides button\{[^}]*min-height:44px/);
  assert.match(css, /\.cx-sheet \.oi-sides button\[aria-pressed=true\]\{/);
  for (const file of ['workspace.css', 'workspace.js', 'inventory.js']) assert.ok(Number(new RegExp('/companion/' + file.replace('.', '\\.') + '\\?v=(\\d+)').exec(page)[1]) >= 273, file);
  assert.ok(tour.includes('Three places you will use often: your inventory and supplies, your vendors and your calendar.'));
  assert.ok(!tour.includes('Four places you will use often'));
  for (const text of [work, css]) { assert.ok(!text.includes('\u2014'), 'no em dash'); assert.ok(!/\bmust\b|\brequired\b/i.test(text)); }
  const manifest = JSON.parse(read('../release-manifest.json'));
  assert.ok(manifest.builds[0].build >= 273);
});
