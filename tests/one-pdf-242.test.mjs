// Build 242: one Opening Binder, one PDF (the founder's finalized direction of December 12, 2026, section 9: "Retire
// the separate My Opening Plan PDF as a standalone customer-facing document. Consolidate the existing Opening Plan and
// Opening Binder exports into one professional Opening Binder", and "Keep the private Decision Log and its export
// separate"). These tests hold: nothing the Opening Plan PDF said is lost, no amount is worked out for the PDF, the
// private Decision Log stays out, and the app offers one export.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { G, input, guide, lockedMenu, clone } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import B from '../public/binder.js';
import Old from '../public/blueprint-pdf.js';

const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8');
const sync = p => G.syncOpeningInventory(input(p));
const part = (m, id) => m.parts.find(p => p.id === id);
const model = g => B.model(g, { inventory: G.selectInventorySummary(g), suppliers: [{ name: 'Face Reality', state: 'pending' }], safetyState: '7 checks left' });
// What a builder hands the renderer, without drawing it.
function pagesOf(make) {
  const real = globalThis.MMPdf.buildGuide; let sent;
  globalThis.MMPdf.buildGuide = doc => { sent = doc; return ''; };
  try { make(); } finally { globalThis.MMPdf.buildGuide = real; }
  return sent;
}
const words = doc => doc.pages.flatMap(p => [p.title, p.subtitle, p.intro, p.prepared].concat((p.blocks || []).flatMap(b => [b.label, b.title, b.text]))).filter(Boolean).join('\n');

test('the Binder PDF opens with a cover and a contents page that finds each chapter', () => {
  const g = guide(sync(lockedMenu())), m = model(g), doc = pagesOf(() => B.pdf(g, m)), cover = doc.pages[0], inside = doc.pages[1];
  assert.equal(cover.type, 'cover'); assert.equal(cover.title, 'My Opening Binder'); assert.equal(cover.kicker, 'Every decision. Every number. Every step.');
  assert.deepEqual(cover.facts, [{ label: 'Opening day', value: 'March 11, 2027' }, { label: 'State', value: 'Massachusetts' }], 'two facts she gave, in the engine\'s words');
  assert.deepEqual(cover.candles, [], 'no progress picture on the cover');
  assert.equal(cover.prepared, 'Your plan as of ' + g.blueprint.asOfLabel + '.');
  assert.equal(inside.title, 'Inside your binder');
  assert.deepEqual(inside.blocks[0].rows, m.parts.map(p => [p.no, p.title + ', page {{bn' + p.id + '}}']));
  // Every chapter has a page with that id, in letters only: the renderer fills {{id}} with the page number.
  for (const p of m.parts) { assert.ok(doc.pages.some(x => x.id === 'bn' + p.id)); assert.match('bn' + p.id, /^[a-z]+$/); }
  // Drawn for real, the contents page carries real page numbers, in order.
  const bytes = B.pdf(g, m), nums = [...bytes.matchAll(/, page (\d+)\)/g)].map(x => +x[1]);
  assert.equal(nums.length, 9); assert.ok(nums[0] === 3 && nums.every((n, at) => !at || n > nums[at - 1]), 'nine page numbers, rising from page 3: ' + nums.join(','));
  // A plan with nothing in it still makes a binder: a cover with no facts, and nine chapters.
  const empty = pagesOf(() => B.pdf({}, B.model({})));
  assert.deepEqual(empty.pages[0].facts, []); assert.equal(empty.pages.filter(p => /^\d\d · /.test(p.title)).length, 9);
});

test('nothing the Opening Plan PDF said is lost', () => {
  const g = guide(sync(lockedMenu())), old = pagesOf(() => Old.build(g, g.asOf)), now = pagesOf(() => B.pdf(g, model(g))), text = words(now);
  // Every figure line of the old document is in the Binder, word for word.
  for (const s of g.blueprint.sections.filter(s => s.id !== 'inventory' && s.id !== 'vision')) for (const l of s.lines) assert.ok(text.includes(String(l.value)), s.id + ': ' + l.label);
  for (const s of g.blueprint.sections) for (const o of s.open) assert.ok(text.includes(o), 'still open: ' + o);
  // The costs it marked "Pending quote" are named in the Binder, and counted as the engine counts them.
  const pending = old.pages.flatMap(p => p.blocks).map(b => String(b.text)).filter(t => / · Pending quote$/.test(t)).map(t => t.replace(/ · Pending quote$/, ''));
  const waiting = part(model(g), 'money').waiting;
  assert.equal(waiting.label, 'Costs that still need an amount');
  assert.deepEqual(waiting.lines.flatMap(l => l.value.split(', ')), pending);
  const said = n => +(g.blueprint.sections.find(s => s.id === 'money').open.find(o => o.includes(n)) || '').match(/^(\d+)/)[1];
  assert.deepEqual(waiting.lines.map(l => l.label), ['To open (' + said('startup costs') + ')', 'Monthly (' + said('monthly costs') + ')'], 'the same counts as the engine\'s own lines');
  // Each thing she still needs, and each safety record and check the old document listed, by name.
  for (const b of old.pages.find(p => p.title === 'Opening essentials').blocks) assert.ok(text.includes(b.label), 'item: ' + b.label);
  for (const b of old.pages.find(p => p.title === 'Service Safety').blocks.filter(b => b.label !== 'About these figures')) assert.ok(text.includes(b.label), 'safety: ' + b.label);
  assert.ok(text.includes(g.blueprint.disclaimer));
});

test('the names of waiting costs are read, never an amount', () => {
  const p = sync(lockedMenu()), g = guide(p), before = JSON.stringify(part(model(g), 'money').waiting);
  // Change every amount in the money record: the list of names does not move.
  const other = clone(g);
  for (const pipe of ['setup', 'monthly']) for (const grp of other.money.verified[pipe].groups) for (const l of grp.lines) { l.amount = 999999; l.paid = 5; l.remaining = 1; }
  assert.equal(JSON.stringify(part(model(other), 'money').waiting), before);
  // A cost with a confirmed amount leaves the list.
  const first = other.money.verified.setup.groups[0].lines[0]; first.evidence = 'quote';
  assert.ok(!JSON.stringify(part(model(other), 'money').waiting).includes(first.label));
  // Nothing waiting, nothing shown.
  assert.equal(part(B.model({ money: { verified: { setup: { groups: [{ lines: [{ label: 'Rent', evidence: 'receipt' }] }] }, monthly: { groups: [] } } } }), 'money').waiting, undefined);
});

test('her daily checks print by name with the guide\'s own note and source, as boxes to tick', () => {
  const g = guide(sync(lockedMenu())), m = model(g), care = part(m, 'safety'), rules = g.safety.binder.rules;
  assert.deepEqual(care.checks, rules.map(r => ({ title: r.title, note: r.note, source: r.source.label })));
  const page = pagesOf(() => B.pdf(g, m)).pages.find(p => p.id === 'bnsafety'), boxes = page.blocks.filter(b => b.type === 'check');
  assert.equal(page.blocks[0].text, g.safety.banner, 'the page still opens with the guide\'s own line');
  assert.equal(page.blocks[1].text, 'Daily safety checks, matched to your menu');
  assert.deepEqual(boxes.map(b => b.title), rules.map(r => r.title));
  assert.ok(boxes.every(b => b.done === false), 'empty boxes: a tick on paper is hers to make');
  assert.ok(boxes.every((b, at) => b.text === rules[at].note + ' Source: ' + rules[at].source.label + '.'), 'reviewed words only');
  // Service Safety is still never good news by itself, and nothing on the page says ready, approved or compliant.
  assert.equal(care.ok, false);
  assert.ok(!/\b(ready|approved|compliant|certified)\b/i.test(page.title + ' ' + page.blocks.filter(b => b.type !== 'check').map(b => b.text).join(' ')));
  // Before her first priced treatment there are no checks to list.
  assert.equal(part(B.model({ safety: { binder: { locked: true, rules: [] } } }), 'safety').checks, undefined);
});

test('her open steps close the roadmap, in the engine\'s order and by its own count', () => {
  const g = guide(sync(lockedMenu())), m = model(g), road = part(m, 'roadmap');
  assert.deepEqual(road.steps.map(s => [s.label, s.items.length]), g.tiles.filter(t => t.open > 0).map(t => [t.label, t.open]), 'each part of her road, with the engine\'s own open count');
  assert.equal(road.steps.reduce((n, s) => n + s.items.length, 0), g.roadmap.counts.open);
  const byId = Object.fromEntries(g.roadmap.items.map(i => [i.id, i]));
  for (const [at, tile] of g.tiles.filter(t => t.open > 0).entries()) {
    const titles = tile.items.map(id => byId[id]).filter(i => i.required && !i.done && i.state !== 'skipped').map(i => i.title);
    assert.deepEqual(road.steps[at].items.map(i => i.title), titles, tile.label + ' in the engine\'s order');
  }
  const page = pagesOf(() => B.pdf(g, m)).pages.find(p => p.id === 'bnroadmapsteps');
  assert.equal(page.title, '09 · Steps still open');
  assert.equal(page.blocks.filter(b => b.type === 'check').length, g.roadmap.counts.open);
  assert.equal(page.blocks.filter(b => b.type === 'sub')[0].text, g.tiles[0].label + ' · ' + g.tiles[0].open + ' open');
  assert.equal(page.blocks.at(-1).label, 'About this binder', 'the closing note is on the last page');
  // A step that is done leaves the list; a plan with no road has no such page.
  const done = clone(g); done.roadmap.items.find(i => i.required && !i.done).done = true;
  assert.equal(part(model(done), 'roadmap').steps.reduce((n, s) => n + s.items.length, 0), g.roadmap.counts.open - 1);
  assert.ok(!pagesOf(() => B.pdf({}, B.model({}))).pages.some(p => p.id === 'bnroadmapsteps'));
  // The screen does not repeat the list: chapter 09 links to My Road, where the steps live.
  assert.ok(!/\.steps\b/.test(read('../public/companion/suite-binder.js')));
});

test('the private Decision Log stays out of the Binder', () => {
  const src = read('../public/binder.js'), code = src.slice(src.indexOf('(function'));
  assert.ok(!/decisionLog|replyLog|questionAnswers|callbacks|followUps|receipts/i.test(code), 'binder.js reads no replies, follow-ups, receipts or log pages');
  // A note and a reply she recorded are in her Decision Log and nowhere in the Binder.
  const g = guide(sync(lockedMenu())), secret = 'ZZ-private-note-4471';
  const marked = clone(g);
  marked.roadmap.replyLog = [{ text: secret }]; marked.roadmap.questionAnswers = { q: secret }; marked.roadmap.callbacks = [{ note: secret }];
  for (const i of marked.roadmap.items) { i.note = secret; i.followUps = [{ note: secret }]; }
  for (const grp of marked.money.verified.setup.groups) for (const l of grp.lines) { l.note = secret; l.source = secret; }
  const m = B.model(marked, { inventory: G.selectInventorySummary(g), suppliers: [] });
  assert.ok(!JSON.stringify(m).includes(secret));
  assert.ok(!words(pagesOf(() => B.pdf(marked, m))).includes(secret));
  // The Decision Log keeps its own entry and its own file.
  assert.match(read('../public/companion/follow-up.js'), /ui\.actions\.decisionLog=\(\)=>\{/);
  assert.match(read('../public/companion/follow-up.js'), /'my-decision-log\.pdf'/);
  assert.ok(read('../public/companion/today.js').includes('<button data-cx="decisionLog">My Decision Log <small>PDF</small></button>'));
});

test('the app offers one export: the Opening Plan entry, its sheet and its buttons are gone', () => {
  const today = read('../public/companion/today.js'), view = read('../public/companion/suite-binder.js'), page = read('../public/companion.html');
  assert.ok(today.includes('<button data-cx="binderPdf">My Opening Binder <small>PDF</small></button>'), 'the profile menu exports the Binder');
  assert.ok(!/data-cx="blueprint"|My Opening Plan/.test(today));
  for (const f of ['connected-records.js', 'launch-actions.js', 'connected-milestone.js', 'today.js', 'ember-tour.js', 'demo-mode.js', 'launch-guideposts.js', 'suite-binder.js', 'my-suite.js'])
    assert.ok(!/actions\.blueprint\b|blueprintFiles|blueprintCard|MMBlueprintPdf|data-cx=.?blueprint|Launch Blueprint|Opening Plan PDF|Your Blueprint/.test(read('../public/companion/' + f).replace(/the Opening Plan PDF is retired[^\n]*/gi, '')), f + ' no longer offers the Opening Plan');
  assert.ok(!/downloadBlueprint/.test(read('../public/companion.js')));
  assert.ok(!page.includes('/blueprint-pdf.js'), 'the page no longer loads the Opening Plan\'s PDF builder');
  // One download and one share, both the same file made by the same model as the screen.
  assert.match(view, /const NAME='my-opening-binder\.pdf', pdfNow=\(\)=>\{const g=ui\.guide\(\);return window\.MMBinder\.pdf\(g,ui\.binder\(g\)\);\};/);
  assert.match(view, /ui\.host\.saveFile\(pdfNow\(\),'application\/pdf',NAME\);/);
  assert.match(view, /new File\(\[pdfNow\(\)\],NAME,\{type:'application\/pdf'\}\)/);
  assert.match(view, /\(shareable\(\)\?'<button type="button" class="bn-share" data-cx="binderShare">Share PDF<\/button>':''\)/, 'Share shows only where the browser can share a file');
  assert.match(view, /if\(!e\|\|e\.name!=='AbortError'\)/, 'closing the share sheet is not an error');
  // Ember, the demo and the road's last line name the one document.
  assert.ok(read('../public/companion/ember-tour.js').includes("text:'Decision Log: your choices.\\nOpening Binder: your whole plan.\\nThey grow as you go.'"));
  assert.ok(read('../public/companion/ember-tour.js').includes('.th-profile[open] [data-cx=binderPdf]'));
  assert.ok(read('../public/companion/demo-mode.js').includes(`el.closest('[data-cx="binderPdf"],[data-cx="binderShare"]')`));
  assert.ok(read('../public/companion/demo-mode.css').includes('.is-demo [data-cx="binderPdf"]'));
  assert.ok(read('../public/companion/launch-guideposts.js').includes("note = 'Your Opening Binder in My Suite holds your whole plan.';"));
  // The engine is not touched by this build: the plain-text plan still exists. The old email route went in Build 245.
  assert.equal(typeof G.blueprintText, 'function');
  assert.ok(!read('../server/plan-worker.mjs').includes('/api/plan/blueprint-email'));
});

test('the page loads the changed files fresh, and the notes say what was retired', () => {
  const page = read('../public/companion.html');
  for (const f of ['/binder.js', '/companion.js', '/companion/suite-binder.js', '/companion/today.js', '/companion/connected-records.js', '/companion/connected-milestone.js', '/companion/launch-actions.js', '/companion/launch-guideposts.js', '/companion/demo-mode.js', '/companion/ember-tour.js', '/companion/road-suite.css', '/companion/demo-mode.css']) {
    const v = new RegExp(f.replace(/[./]/g, '\\$&') + '\\?v=(\\d+)').exec(page); assert.ok(v && +v[1] >= 242, f + ' is loaded fresh');
  }
  const b = JSON.parse(read('../release-manifest.json')).builds.find(x => x.build === 242);
  assert.ok(b && b.engine === '1.8.52', 'the manifest has Build 242 on the engine it shipped with (1.8.52; Build 247 moved the engine on)');
  const notes = new URL('../docs/contracts/opening-binder.md', import.meta.url); assert.ok(existsSync(notes));
  const text = readFileSync(notes, 'utf8');
  for (const need of ['One PDF', 'Decision Log', 'blueprint-email', 'Share PDF', 'Costs that still need an amount', 'Steps still open']) assert.ok(text.includes(need), 'the notes say: ' + need);
  assert.ok(!text.includes('—'));
});
