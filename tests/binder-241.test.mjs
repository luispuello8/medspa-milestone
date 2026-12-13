// Build 241: My Suite is My Opening Binder (the founder's finalized direction of December 12, 2026: "My Suite becomes
// the home of the interactive Opening Binder. Remove the existing four-tile navigation"). The model's own rules are in
// tests/binder-235.test.mjs. These tests hold the rest: the approved chapter list, a chapter's few words (never a
// total, never a percentage, Service Safety never "ready"), the screens each chapter reuses, where its link leads,
// that nothing is saved, and the notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { G, input, guide, lockedMenu, clone } from './fixtures/connected-lib.mjs';
import B from '../public/binder.js';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const model = read('../public/binder.js'), view = read('../public/companion/suite-binder.js'), suite = read('../public/companion/my-suite.js');
const inventory = read('../public/companion/inventory.js'), detail = read('../public/companion/task-detail.js'), search = read('../public/companion/search.js');
const tour = read('../public/companion/ember-tour.js'), css = read('../public/companion/road-suite.css'), page = read('../public/companion.html');
const sync = p => G.syncOpeningInventory(input(p));
const part = (m, id) => m.parts.find(p => p.id === id);

test('the nine chapters are the approved list, each with one plain line of what it holds', () => {
  const m = B.model(guide(sync(lockedMenu())), {});
  assert.deepEqual(m.parts.map(p => p.no + '. ' + p.title), ['01. My Business', '02. My Service Menu', '03. My Financial Plan', '04. My Space', '05. Service Safety',
    '06. Licenses & Insurance', '07. Products & Suppliers', '08. Field Kit', '09. My Opening Roadmap']);
  for (const p of m.parts) { assert.ok(p.about && p.about.length <= 48, p.id + ' says what it holds in a few words'); assert.ok(!/—|\bmust\b|\brequired\b/i.test(p.about + ' ' + p.title)); }
  // "Policies" is not a chapter until reviewed policy content exists.
  assert.ok(!/polic/i.test(m.parts.map(p => p.title + ' ' + p.about).join(' ')));
});

test('a chapter speaks a count the app already shows; there is no total and no percentage', () => {
  const g = guide(sync(lockedMenu())), m = B.model(g, { inventory: G.selectInventorySummary(g), suppliers: [{ name: 'Face Reality', state: 'pending' }], safetyState: '7 checks left' });
  const lasting = G.selectInventorySummary(g).items.filter(i => i.group !== 'products');
  assert.equal(part(m, 'space').state, lasting.filter(i => !i.hasItem && !i.optional).length + ' still needed');
  assert.equal(part(m, 'roadmap').state, g.roadmap.counts.done + ' of ' + g.roadmap.counts.total + ' steps done');
  assert.equal(part(m, 'records').state, '0 of ' + g.safety.credentials.general.items.length + ' on file');
  assert.equal(part(m, 'products').state, '0 of 1 accounts open');
  assert.equal(part(m, 'safety').state, '7 checks left');
  assert.equal(part(m, 'menu').state, 'Ready ✓');
  assert.match(part(m, 'money').state, /^\d+ to add$/);
  assert.equal(part(m, 'kit').state, '', 'Field Kit has nothing to count');
  const words = JSON.stringify(m.parts.map(p => [p.state, p.about, p.open]));
  assert.ok(!/%|percent|readiness/i.test(words), 'no percentage and no readiness score');
  assert.ok(!Object.keys(m).some(k => /ready|total|score|percent/i.test(k)), 'no count across chapters');
  // Service Safety is never good news by itself, whatever her checks say.
  for (const s of ['Checks done today', '', '1 question left']) { const c = part(B.model(g, { safetyState: s }), 'safety'); assert.equal(c.ok, false); assert.notEqual(c.state, 'Ready ✓'); }
  assert.ok(!/answered\(p\)/.test(model.slice(model.indexOf('const care = part(4'), model.indexOf('const records = part(5'))), 'the safety chapter never asks to be called ready');
});

test('the roadmap chapter is the engine\'s own lines, and the Binder still changes nothing', () => {
  const p = sync(lockedMenu()), before = clone(p), g = guide(p), frozen = JSON.stringify(g);
  const m = B.model(g, { suppliers: [{ name: 'Face Reality', state: 'yes' }], safetyState: 'x' }), road = g.blueprint.sections.find(s => s.id === 'roadmap');
  assert.deepEqual(part(m, 'roadmap').lines, road.lines.map(l => ({ label: l.label, value: String(l.value) })));
  assert.deepEqual(part(m, 'roadmap').open, road.open);
  assert.deepEqual(p, before); assert.equal(JSON.stringify(g), frozen);
  // Neither file writes to her plan or keeps anything on her device.
  for (const [name, text] of [['binder.js', model], ['suite-binder.js', view], ['my-suite.js', suite]]) assert.ok(!/host\.change\(|host\.keep\(|localStorage|sessionStorage/.test(text), name + ' saves nothing');
});

test('My Suite draws the Binder and nothing else', () => {
  assert.match(suite, /ui\.page\('<h1 class="rd-sr">My Suite<\/h1><div class="su-body" data-suite-pane="binder">'\+ui\.binderContent\(g\)\+'<\/div>'\)/);
  assert.ok(!/PANES|suitePane|suiteGo|su-tile|su-ember|su-stand|inventoryContent|suppliersContent/.test(suite), 'no tiles, no Ember line, no in-page Inventory or Vendors');
  assert.ok(!/su-tile|su-ember\{|su-stand\{/.test(css), 'their styles are gone');
  // The approved header, in the founder's words.
  assert.ok(view.includes('<h2>My Opening Binder</h2>') && view.includes("'<span>'+esc(m.tagline)+'</span>") && view.includes('Everything you’ve worked toward, together in one place.'));
  assert.equal(B.model({}).tagline, 'Every decision. Every number. Every step.', 'one copy of the cover words, for the screen and the PDF');
  assert.ok(!/parts ready|of '\+m\.total/.test(view), 'the cover counts nothing');
  assert.equal((view.match(/data-cx="binderPdf"/g) || []).length, 1, 'one Export PDF');
});

test('each chapter reuses the screen that already existed', () => {
  // 05: the Safety screen, with the records her services bring. Her license and insurance are chapter 06.
  assert.match(view, /if\(p\.id==='safety'\)return \(p\.note\?'<p class="bn-about">'\+esc\(p\.note\)\+'<\/p>':''\)\+ui\.openingSafety\(g,'services'\);/);
  assert.match(inventory, /ui\.openingSafety=\(g,scope\)=>\{/);
  assert.match(inventory, /\(own&&!held\?'':'<details class="task-service" data-safety-section="records"><summary>'\+\(own\?'Service records and notes':'Practice records and notes'\)\+'<\/summary>'\+ui\.safetyOverview\(g,scope\)\+'<\/details>'\)/);
  assert.match(detail, /items=scope==='services'\?c\.services\.items:c\.services\.items\.concat\(c\.general\.items\);/);
  assert.match(inventory, /body\.innerHTML=ui\.openingSafety\(ui\.guide\(\)\);/, 'the Safety sheet still shows every record');
  // 06: a record is a row; a tap opens the sheet Safety opens for it.
  assert.match(view, /data-cx="safetyItem" data-id="'\+esc\(l\.id\)\+'"/);
  // 08: the Linen pages and the call messages.
  assert.match(view, /p\.id==='kit'&&ui\.fieldKitGallery\?ui\.fieldKitGallery\(g\):''/);
  // Where a chapter is filled in: places Today and the tabs already open.
  for (const link of ["['foundation','','Open My Profile']", "['tab','myMenu','Open My Menu']", "['tab','money','Open Money']", "['todayInventory','','Open Inventory']",
    "['todaySupplies','','Open Supplies']", "['todaySuppliers','','Open Vendors']", "['binderRoad','','Open My Road']"]) assert.ok(view.includes(link), link);
  for (const [file, action] of [[inventory, 'ui.actions.todayInventory='], [inventory, 'ui.actions.todaySupplies='], [read('../public/companion/today-drawers.js'), 'ui.actions.todaySuppliers='],
    [read('../public/companion/connected-records.js'), 'ui.actions.foundation ='], [read('../public/companion/home-stairs.js'), 'ui.openRoad =']]) assert.ok(file.includes(action), action + ' exists');
});

test('an older link is never a dead end, and what she opened is remembered by chapter', () => {
  assert.match(suite, /if\(id==='inventory'\)return ui\.actions\.todayInventory\(\);/);
  assert.match(suite, /if\(id==='suppliers'\)return ui\.actions\.todaySuppliers\(\);/);
  assert.match(suite, /const part=window\.MMBinder\.parts\.includes\(id\)\?id:'';/);
  assert.ok(B.parts.includes('safety') && B.parts.includes('records'));
  assert.match(search, /ui\.actions\.suiteOpen\(general \? 'records' : 'safety'/);
  assert.match(suite, /parts:\[\.\.\.body\.querySelectorAll\('details\.bn-part\[open\]'\)\]\.map\(el=>el\.dataset\.binderPart\)/);
  assert.match(suite, /el\.open=before\.parts\.includes\(el\.dataset\.binderPart\)/);
});

test('Ember\'s tour, the page and the notes follow', () => {
  assert.ok(tour.includes("el:()=>$('.bn-side')") && tour.includes("text:'Your Opening Binder is here. It fills in as you plan.'"));
  assert.ok(!/su-ember|su-stand/.test(tour));
  for (const f of ['/binder.js', '/companion/suite-binder.js', '/companion/my-suite.js', '/companion/inventory.js', '/companion/task-detail.js', '/companion/search.js', '/companion/ember-tour.js', '/companion/road-suite.css']) {
    const v = new RegExp(f.replace(/[./]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(v && +v[1] >= 241, f + ' is loaded fresh');
  }
  const manifest = JSON.parse(read('../release-manifest.json')), b = manifest.builds.find(x => x.build === 241);
  assert.ok(b && b.engine === '1.8.52', 'the manifest has Build 241 on the engine it shipped with (1.8.52; Build 247 moved the engine on)');
  const notes = new URL('../docs/contracts/opening-binder.md', import.meta.url);
  assert.ok(existsSync(notes));
  const text = readFileSync(notes, 'utf8');
  for (const need of ['My Business', 'My Opening Roadmap', 'public/binder.js', 'suite-binder.js', 'never called ready', 'saves nothing', 'One PDF']) assert.ok(text.includes(need), 'the notes say: ' + need);
  assert.ok(!text.includes('—'));
});
