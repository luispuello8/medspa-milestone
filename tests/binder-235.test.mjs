// Build 235, My Opening Binder (public/binder.js, drawn by public/companion/suite-binder.js; the founder's note and
// mock of December 12, 2026). The Binder is a read-only picture of her plan. These tests hold what keeps it honest:
// six dividers in a fixed order, every money and menu line the engine's own words, no price in the room part, a place
// she marked "at home" never counted as "in suite", only the messages her own road holds, and a PDF made by the same
// renderer as the Launch Blueprint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, input, guide, lockedMenu, menu, clone } from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import B from '../public/binder.js';

const src = readFileSync(new URL('../public/binder.js', import.meta.url), 'utf8');
const view = readFileSync(new URL('../public/companion/suite-binder.js', import.meta.url), 'utf8');
const suite = readFileSync(new URL('../public/companion/my-suite.js', import.meta.url), 'utf8');
const page = readFileSync(new URL('../public/companion.html', import.meta.url), 'utf8');
const sync = p => G.syncOpeningInventory(input(p));
const edit = (p, id, patch) => G.updateOpeningInventory(input(p), id, patch);
const pair = l => l.label + ': ' + l.value;
const section = (g, id) => g.blueprint.sections.find(s => s.id === id);
const binder = (g, suppliers = []) => B.model(g, { inventory: G.selectInventorySummary(g), suppliers });
const part = (m, id) => m.parts.find(p => p.id === id);
const BED = 'preset:gear_bed';

test('six dividers, always in the same order, each numbered', () => {
  const m = binder(guide(sync(lockedMenu())));
  assert.deepEqual(m.parts.map(p => p.no + ' ' + p.id), ['01 overview', '02 menu', '03 money', '04 room', '05 records', '06 kit']);
  assert.deepEqual(m.parts.map(p => p.title), ['Practice overview', 'Service menu', 'Financial plan', 'Room & suppliers', 'Records & safety', 'Founder field kit']);
  assert.equal(m.title, 'My Opening Binder'); assert.equal(m.total, 6);
  assert.equal(m.ready, m.parts.filter(p => p.ready).length);
  /* An empty plan still gives six dividers, none of them ready, each saying what it waits for. */
  const empty = B.model({});
  assert.equal(empty.parts.length, 6); assert.equal(empty.ready, 0);
  for (const id of ['room', 'records', 'kit']) assert.ok(part(empty, id).open.length > 0, id + ' says what is missing');
});

test('the financial plan and the menu are the engine\'s own lines, word for word', () => {
  const g = guide(sync(lockedMenu())), m = binder(g), money = part(m, 'money');
  assert.deepEqual(money.lines.concat(money.more.lines).map(pair), section(g, 'money').lines.map(l => pair({ label: l.label, value: String(l.value) })), 'every Money line, in order, nothing added');
  assert.deepEqual(money.more.lines.map(l => l.label), section(g, 'inventory').lines.map(l => l.label), 'the folded tail is the item-by-item list');
  assert.equal(money.more.label, 'Cost of each item');
  assert.deepEqual(money.open, section(g, 'money').open);
  assert.deepEqual(part(m, 'menu').lines.map(pair), section(g, 'menu').lines.map(l => pair({ label: l.label, value: String(l.value) })));
  assert.equal(m.disclaimer, g.blueprint.disclaimer); assert.equal(m.asOfLabel, g.blueprint.asOfLabel);
  /* Before her room list exists there is no tail to fold: the lines stay whole. */
  const early = guide(lockedMenu()), em = B.model(early, {});
  assert.equal(part(em, 'money').more, undefined);
  assert.deepEqual(part(em, 'money').lines.map(pair), section(early, 'money').lines.map(l => pair({ label: l.label, value: String(l.value) })));
  /* The file holds no sums of its own: it never opens the money record, only the finished blueprint. */
  assert.ok(!/\b(g|guide)\.money\b/.test(src), 'binder.js does not read guide.money');
  assert.ok(!/\.money\b|Math\.|reduce\(/.test(view), 'the screen part works nothing out');
});

test('the room part says where things are and never shows a price', () => {
  let p = sync(lockedMenu());
  p = edit(p, BED, { owned: true, whereStatus: 'at_home' });
  let g = guide(p), room = part(binder(g, [{ name: 'Face Reality', state: '' }]), 'room');
  const text = room.lines.map(pair).concat(room.open).join(' | ');
  assert.ok(!/\$|\d+\.\d\d/.test(text), 'no dollar amount in the room part: ' + text);
  assert.equal(room.lines.find(l => l.label === 'At home (1)').value, 'Treatment bed');
  assert.ok(!room.lines.some(l => /^In suite/.test(l.label)), 'at home is not counted as in suite');
  assert.match(room.open[0], /^12 things still to get for your room$/);
  /* Once it is in the room, it moves to "In suite". */
  g = guide(edit(p, BED, { owned: true, whereStatus: 'in_suite' })); room = part(binder(g), 'room');
  assert.equal(room.lines.find(l => l.label === 'In suite (1)').value, 'Treatment bed');
  assert.ok(!room.lines.some(l => /^At home/.test(l.label)));
  /* On its way counts as ordered, and the order of the groups is fixed. */
  const made = B.model({}, { inventory: { items: [{ name: 'A', status: 'still_need' }, { name: 'B', status: 'arriving_today' }, { name: 'C', status: 'ordered' }, { name: 'D', status: 'in_suite' }, { name: 'E', status: 'at_home' }, { name: 'F', status: 'still_need', optional: true }] } });
  assert.deepEqual(part(made, 'room').lines.map(pair), ['In suite (1): D', 'At home (1): E', 'Ordered (2): B, C', 'Still needed (1): A']);
  assert.equal(part(made, 'room').open[0], '1 thing still to get for your room', 'an optional item is not counted as missing');
});

test('suppliers carry her own answer, and the part is ready only when nothing is open', () => {
  const items = [{ name: 'Bed', status: 'in_suite' }];
  const words = s => part(B.model({}, { inventory: { items }, suppliers: [{ name: 'Maker', state: s }] }), 'room');
  assert.equal(words('yes').lines[1].value, 'Account open');
  assert.equal(words('pending').lines[1].value, 'Waiting to hear back');
  assert.equal(words('no').lines[1].value, 'Account not open yet');
  assert.equal(words('').lines[1].value, 'Supplier, account not answered yet');
  assert.equal(words('yes').ready, true);
  assert.equal(words('pending').ready, false); assert.deepEqual(words('pending').open, ['1 supplier account still to open']);
});

test('records show what is on file, what is not, and what she set aside', () => {
  const g = guide(sync(lockedMenu())), records = part(binder(g), 'records');
  const mine = g.safety.credentials.general.items.concat(g.safety.credentials.services.items);
  assert.deepEqual(records.lines.filter(l => typeof l.done === 'boolean').map(l => l.label), [...new Set(mine.map(r => r.title))], 'her own records, each once');
  assert.ok(records.lines.every(l => l.done !== false || l.value === 'To put on file'));
  assert.deepEqual(records.open, [mine.length + ' records to put on file']);
  /* The three states, and a renewal date in her words. */
  const safety = { credentials: { general: { items: [{ id: 'a', title: 'License', done: true, renews: '2027-06-01' }, { id: 'b', title: 'Insurance', done: false }] }, services: { items: [{ id: 'c', title: 'Sharps pickup', skipped: true }, { id: 'a', title: 'License', done: true }] } }, binder: { rules: [{}, {}], locked: false } };
  const made = part(B.model({ safety }, { date: iso => 'June 1, 2027' }), 'records');
  assert.deepEqual(made.lines.map(pair), ['License: On file · renews June 1, 2027', 'Insurance: To put on file', 'Sharps pickup: Set aside', 'Daily safety checks: 2 checks matched to your menu, in My Suite, Safety']);
  assert.deepEqual(made.lines.map(l => l.done), [true, false, false, undefined]);
  assert.deepEqual(made.open, ['1 record to put on file']);
});

test('the field kit holds only the messages her own road already wrote', () => {
  const g = guide(sync(lockedMenu())), kit = part(binder(g), 'kit');
  const steps = g.areas.flatMap(a => a.steps).filter(s => s.assist && s.assist.message);
  assert.ok(kit.scripts.length > 0);
  assert.deepEqual(kit.scripts.map(s => [s.id, s.title, s.to, s.message, s.asks]), steps.map(s => [s.id, s.title, s.assist.to, s.assist.message, s.assist.asks]));
  assert.equal(new Set(kit.scripts.map(s => s.id)).size, kit.scripts.length);
  for (const s of kit.scripts) assert.ok(!/\{[a-zA-Z]+\}/.test(s.message), 'the message is filled in: ' + s.id);
  assert.equal(B.asksLabel, 'Make sure the reply covers');
  /* No advice is written in the two files: nothing a founder could read as an order, and no em dash. */
  for (const text of [src.slice(src.indexOf('(function')), view.slice(view.indexOf('(function'))]) {
    assert.ok(!/\bmust\b|\brequired\b/i.test(text)); assert.ok(!text.includes('\u2014'));
  }
});

test('reading the Binder changes nothing in her plan', () => {
  const p = sync(lockedMenu()), before = clone(p), g = guide(p), frozen = JSON.stringify(g);
  const m = binder(g, [{ name: 'Face Reality', state: 'yes' }]); B.pdf(g, m);
  assert.deepEqual(p, before); assert.equal(JSON.stringify(g), frozen);
});

test('Export PDF is the same six dividers, drawn by the renderer the Launch Blueprint uses', () => {
  const g = guide(edit(sync(lockedMenu()), BED, { owned: true, whereStatus: 'at_home' })), m = binder(g, [{ name: 'Face Reality', state: 'pending' }]);
  const bytes = B.pdf(g, m);
  assert.equal(Buffer.from(bytes.slice(0, 5)).toString('latin1'), '%PDF-');
  const real = globalThis.MMPdf.buildGuide; let sent;
  globalThis.MMPdf.buildGuide = model => { sent = model; return real(model); };
  try { B.pdf(g, m); } finally { globalThis.MMPdf.buildGuide = real; }
  assert.equal(sent.documentLabel, 'My Opening Binder');
  assert.deepEqual(sent.pages.map(p => p.title), ['01 · Practice overview', '02 · Service menu', '03 · Financial plan', '03 · Cost of each item', '04 · Room & suppliers', '05 · Records & safety', '06 · Founder field kit']);
  const by = Object.fromEntries(sent.pages.map(p => [p.title.slice(0, 2) + (p.id.endsWith('b') ? 'b' : ''), p.blocks]));
  assert.deepEqual(by['03'].filter(b => b.type === 'box').map(b => b.label + ': ' + b.text).concat(by['03b'].map(b => b.text)), section(g, 'money').lines.map(l => l.label + ': ' + l.value));
  assert.ok(!by['04'].some(b => /\$/.test((b.label || '') + ' ' + b.text)), 'no price on the room page');
  assert.ok(by['05'].filter(b => b.type === 'check').length >= 5 && by['05'].filter(b => b.type === 'check').every(b => b.done === false), 'records print as boxes she can tick');
  assert.equal(by['06'].filter(b => b.type === 'message').length, part(m, 'kit').scripts.length);
  assert.equal(sent.pages.at(-1).blocks.at(-1).label, 'About this binder');
  assert.throws(() => { const keep = globalThis.MMPdf; globalThis.MMPdf = null; try { B.pdf(g, m); } finally { globalThis.MMPdf = keep; } }, /launch-pdf\.js/);
});

test('My Suite opens with four tiles, the Binder last, and the page loads its two files', () => {
  assert.match(suite, /\['binder','Binder'\]/);
  assert.match(suite, /ui\.binderContent\(g\)/);
  assert.ok(suite.indexOf('tiles(') > 0 && /tiles\([^;]*\)\+emberLine\(/.test(suite.replace(/\s+/g, '')), 'Where you stand comes before Ember\'s line');
  const at = name => page.indexOf(name);
  assert.ok(at('/launch-pdf.js') > 0 && at('/binder.js') > at('/launch-pdf.js'), 'binder.js loads after the renderer');
  assert.ok(at('/companion/suite-binder.js') > at('/binder.js') && at('/companion/my-suite.js') > at('/companion/suite-binder.js'), 'the Binder part loads before My Suite draws');
  assert.match(view, /window\.MMBinder\.model\(/); assert.match(view, /ui\.G\.selectInventorySummary\(/);
});
