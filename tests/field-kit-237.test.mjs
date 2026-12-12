// Build 237 (the founder, December 12, 2026).
// 1. Today: "the engine should make recommendation aligned with my journey". Today's card follows her road's Up next
//    (the engine's own one next step, guide.homeJourney.next), so Today and My Road say one thing.
// 2. The Founder Field Kit, Linen collection (ChatGPT's PR #102, wired by Claude): one module for the app and Node,
//    every menu row the plan's own, nothing invented, nothing typed here saved to her plan, PDF and PNG made on her
//    device. Contract: docs/contracts/field-kit.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { G, K, guide, lockedMenu, clone } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
const require = createRequire(import.meta.url);
const FK = require('../public/field-kit/linen-layouts.js'), DRAW = require('../public/field-kit/linen-render.js');
const read = rel => readFileSync(new URL(rel, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const today = read('../public/companion/today.js'), screen = read('../public/companion/field-kit.js'), page = read('../public/companion.html');

test('Today follows her road: a planning candle shows its own Up next card before any launch task', () => {
  const card = today.slice(today.indexOf('function todayCard(g,t){'));
  const at = s => { const i = card.indexOf(s); assert.ok(i > 0, 'missing: ' + s); return i; };
  // her picks, then what is due today, then her road's Up next, then Ember's order
  assert.ok(at('if(t.picks.length)return pickCard(g,t);') < at('if(due)return urgentCard(g,due);'));
  assert.ok(at('if(due)return urgentCard(g,due);') < at("if(up&&up.kind==='plan'&&up.chapter)return roadCard(g,up);"));
  assert.ok(at("if(up&&up.kind==='plan'&&up.chapter)return roadCard(g,up);") < at('const list=starters(g);'));
  assert.match(today, /const up=g\.homeJourney\.next;/);
  // the card is the engine's words and the same action My Road uses for that candle
  assert.match(today, /ui\.button\(n\.cta\|\|'Open '\+n\.label,'homeChapter',n\.chapter,'primary fl-primary'\)/);
});

test('Today follows her road: the launch step My Road marks Up next leads Ember\'s order', () => {
  assert.match(today, /const n=roadStep\(g\), score=c=>c\.status==='this-week'\?0:c\.id===n\.step\?1:c\.chapter===n\.chapter\?2:3;/);
  assert.match(today, /const aside=t\.model\.aside, order=roadFirst\(g,pool\);/);
  assert.match(today, /pool=roadFirst\(g,emberOrder\(g\)\.filter\(c=>c\.kind==='task' && ready\(g,c\)\)\);/);
  // the engine still gives one next step for every stage of a plan
  const g = guide(lockedMenu()), next = g.homeJourney.next;
  assert.ok(['plan', 'launch', 'done'].includes(next.kind));
  if (next.kind === 'plan') assert.ok(next.title && next.cta && next.chapter === g.homeJourney.suggested);
  if (next.kind === 'launch') assert.ok(g.roadmap.items.some(i => i.id === next.step && i.tile === next.chapter));
});

test('Field Kit: one module, loaded by the app and by Node, with all 15 Linen resources', () => {
  assert.equal(FK.defs.length, 15);
  assert.deepEqual([...new Set(FK.defs.map(d => d.layout))].sort(), ['card', 'document', 'landscape', 'social']);
  assert.equal(require('../design/field-kit/linen-layouts.js'), FK, 'the design path is the same file, not a copy');
  for (const src of ['/field-kit/linen-layouts.js', '/field-kit/linen-render.js', '/companion/field-kit.js', '/companion/field-kit.css']) assert.ok(page.includes(src + '?v='), 'the app page loads ' + src);
  assert.ok(page.indexOf('/field-kit/linen-layouts.js') < page.indexOf('/companion/suite-binder.js'), 'before the Binder that shows it');
  for (const d of FK.defs) assert.ok(DRAW.sizes[d.layout], d.id + ' has a page size');
});

test('Field Kit: the service menu and the price list are the plan\'s own menu, never a second calculation', () => {
  const g = guide(lockedMenu()), d = FK.project(g);
  const lines = g.blueprint.sections.find(s => s.id === 'menu').lines;
  const menu = FK.build('service-menu', { ...d, practice: 'Skyn Haven' }), prices = FK.build('price-list', { ...d, practice: 'Skyn Haven' });
  assert.deepEqual(menu.rows, prices.rows, 'both read the same rows');
  assert.deepEqual(menu.rows.map(r => r.name), lines.map(l => l.label));
  assert.deepEqual(menu.rows.map(r => r.price), lines.map(l => '$' + l.amount.toLocaleString('en-US')));
  assert.ok(menu.rows.some(r => r.group === 'Enhancements'), 'an enhancement sits under the word My Menu uses');
  // a treatment with no price is left off and named, never shown at zero
  const draft = clone(g); draft.vision.offerings = [{ ...draft.vision.offerings[0], id: 'off:x', amount: null }];
  const left = FK.project(draft); assert.deepEqual(left.menu, []); assert.deepEqual(left.omittedMenuIds, ['off:x']);
});

test('Field Kit: what her plan does not hold is never invented, and blocks the file until she adds it', () => {
  const g = guide(lockedMenu()), d = FK.project(g);
  assert.equal(d.practice, g.practiceName); assert.equal(d.openingDate, g.openingDate);
  for (const key of FK.manualKeys) assert.equal(d[key], '', key + ' starts empty');
  assert.deepEqual(d.hours, []);
  const named = { ...d, practice: 'Skyn Haven' };
  assert.equal(FK.build('service-menu', d).canExport, Boolean(g.practiceName), 'no practice name, no file');
  assert.equal(FK.build('service-menu', named).canExport, true);
  assert.equal(FK.build('booking-qr', named).canExport, false);
  assert.equal(FK.build('booking-qr', { ...named, bookingUrl: 'http://studio.com/book' }).canExport, false, 'a link that is not https');
  assert.equal(FK.build('booking-qr', { ...named, bookingUrl: 'https://studio.com/book' }).canExport, true);
  assert.equal(FK.build('booking-qr', { ...named, bookingUrl: 'https://example.com/book' }).canExport, false, 'a sample link in a real document');
  assert.equal(FK.build('gift-certificate', { ...named, giftValue: '$100', giftReference: '001', giftTerms: 'Mine' }).canExport, false, 'terms wait for her review');
  assert.equal(FK.build('gift-certificate', { ...named, giftValue: '$100', giftReference: '001', giftTerms: 'Mine' }, { termsReviewed: true }).canExport, true);
  // a detail she has not typed shows in plain words, not as a field name
  assert.match(FK.build('cancellation-policy', named).body[0][1], /\[booking contact\].*\[notice period\]/);
  // her own colours first; with none, the look she chose on her road
  const look = clone(g); look.brand.palettes[1].chosen = true;
  assert.deepEqual(FK.project(look).colors, look.brand.palettes[1].colors.slice(0, 6));
  look.brand.colors = ['#562B40']; assert.deepEqual(FK.project(look).colors, ['#562B40']);
});

test('Field Kit: what she types on the screen stays on the screen', () => {
  // the one write is her practice name, through the engine's own command, and only while her plan has none
  const writes = screen.match(/ui\.host\.change\(/g) || [];
  assert.equal(writes.length, 1);
  assert.match(screen, /if\(value&&!ui\.guide\(\)\.practiceName\)ui\.host\.change\(q=>ui\.G\.setBlank\(q,ui\.K,'practice_name',value\)\|\|q,true\);/);
  assert.equal(typeof G.setBlank, 'function');
  assert.ok(!/localStorage|sessionStorage|indexedDB|host\.keep\(|fetch\(|XMLHttpRequest|sendBeacon/.test(screen + read('../public/field-kit/linen-render.js') + read('../public/field-kit/linen-layouts.js')), 'no storage and no network in the Field Kit');
  assert.match(screen, /What you type here stays on this screen\. It is not saved to your plan\./);
});

test('Field Kit: export is made on her device, at paper size, with the app\'s own QR encoder', () => {
  assert.deepEqual(DRAW.sizes.document.pt, [612, 792]); assert.deepEqual(DRAW.sizes.card.pt, [360, 504]); assert.deepEqual(DRAW.sizes.landscape.pt, [504, 360]);
  assert.equal(DRAW.sizes.social.w, 1080); assert.equal(DRAW.sizes.social.h, 1080);
  const matrix = DRAW.qr('https://studio.com/book'); assert.ok(Array.isArray(matrix) && matrix.length >= 21 && matrix.length === matrix[0].length);
  assert.equal(DRAW.qr('https://studio.com/' + 'a'.repeat(120)), null, 'a link too long for a QR code is refused, not cut');
  // a PDF with one page per canvas; the picture is placed edge to edge
  const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=';
  const canvas = { width: 2448, height: 3168, toDataURL: () => 'data:image/jpeg;base64,' + jpeg };
  const bytes = DRAW.pdf([canvas, canvas], 'document'), text = Buffer.from(bytes).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4')); assert.match(text, /\/Type \/Pages \/Kids \[3 0 R 6 0 R\] \/Count 2 /);
  assert.equal((text.match(/\/MediaBox \[0 0 612 792\]/g) || []).length, 2); assert.match(text, /\/Filter \/DCTDecode/); assert.match(text, /%%EOF\n$/);
  const start = Number(text.match(/startxref\n(\d+)\n/)[1]); assert.equal(text.slice(start, start + 4), 'xref', 'the cross reference table is where the file says');
  const first = Number(text.slice(start).split('\n')[3].slice(0, 10)); assert.equal(text.slice(first, first + 7), '1 0 obj');
  // colours: her accent only where it stays readable; else the collection's own
  assert.equal(DRAW.palette({ id: 'service-menu', colors: ['#F2C6C2'] }).accent, DRAW.theme.wine, 'a pale colour is not used for words on ivory');
  assert.equal(DRAW.palette({ id: 'service-menu', colors: ['#2F4A44'] }).accent, '#2F4A44');
  assert.equal(DRAW.palette({ id: 'books-are-open', colors: [] }).bg, DRAW.theme.deep);
});

test('Field Kit: plain words, no em dash, and ChatGPT\'s intake files are in the repo unpromoted', () => {
  for (const rel of ['../public/companion/field-kit.js', '../public/field-kit/linen-layouts.js', '../public/field-kit/linen-render.js', '../docs/contracts/field-kit.md', '../docs/coordination.md']) assert.ok(!read(rel).includes('—'), rel + ' has an em dash');
  assert.ok(!/\bmust\b|\brequired\b/i.test(screen.replace(/def\.required/g, '')), 'the screen guides, it does not order');
  for (const rel of ['../design/research/visual-supplies-library-2026-12-12.json', '../design/research/founder-field-kit-2026-12-12.json', '../design/research/product-summary-focus-intake-2026-12-12.json', '../design/research/vendor-visual-intake-2026-12-12.json'])
    assert.ok(existsSync(new URL(rel, import.meta.url)), rel);
  // nothing from the intake reached the published library or guide in this build
  const lib = JSON.parse(read('../knowledge/research/library.json')), manifest = JSON.parse(read('../release-manifest.json'));
  const b237 = manifest.builds.find(b => b.build === 237);   // its own entry: later builds may move the engine on
  assert.equal(b237.library, '2026-12-12.library.20'); assert.equal(b237.guide, '2026-12-12.guide.51'); assert.equal(b237.engine, '1.8.51');
  assert.ok(lib);
});
