// Build 235, My Opening Binder (public/binder.js, drawn by public/companion/suite-binder.js; the founder's note and
// mock of December 12, 2026). The Binder is a read-only picture of her plan. These tests hold what keeps it honest:
// chapters in a fixed order, every money and menu line the engine's own words, no price in the space chapter, a place
// she marked "at home" never counted as "in suite", only the messages her own road holds, and a PDF made by the same
// renderer as the Launch Blueprint.
// Build 241: nine chapters (the founder's finalized direction). The room part became My Space (what lasts) and
// Products & Suppliers; records became Service Safety and Licenses & Insurance. tests/binder-241.test.mjs holds the rest.
// Build 242: this PDF is the one document she exports (tests/one-pdf-242.test.mjs). It opens with a cover and a contents
// page, lists her daily checks by name, and closes with her open steps.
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

test('nine chapters, always in the same order, each numbered', () => {
  const m = binder(guide(sync(lockedMenu())));
  assert.deepEqual(m.parts.map(p => p.no + ' ' + p.id), ['01 business', '02 menu', '03 money', '04 space', '05 safety', '06 records', '07 products', '08 kit', '09 roadmap']);
  assert.deepEqual(m.parts.map(p => p.title), ['My Business', 'My Service Menu', 'My Financial Plan', 'My Space', 'Service Safety', 'Licenses & Insurance', 'Products & Suppliers', 'Field Kit', 'My Opening Roadmap']);
  assert.deepEqual(B.parts, m.parts.map(p => p.id));
  assert.equal(m.title, 'My Opening Binder');
  /* No total across chapters and no percentage: each chapter speaks its own measure. */
  assert.ok(!('ready' in m) && !('total' in m));
  /* An empty plan still gives nine chapters, none of them good news, each saying what it waits for. */
  const empty = B.model({});
  assert.equal(empty.parts.length, 9); assert.ok(empty.parts.every(p => !p.ok));
  for (const id of ['space', 'records', 'products', 'kit']) assert.ok(part(empty, id).open.length > 0, id + ' says what is missing');
});

test('the financial plan and the menu are the engine\'s own lines, word for word', () => {
  const g = guide(sync(lockedMenu())), m = binder(g), money = part(m, 'money');
  assert.deepEqual(money.lines.concat(money.more.lines).map(pair), section(g, 'money').lines.map(l => pair({ label: l.label, value: String(l.value) })), 'every Money line, in order, nothing added');
  assert.deepEqual(money.more.lines.map(l => l.label), section(g, 'inventory').lines.map(l => l.label).concat(g.openingOrders.filter(o => !o.coveredBy).map(o => o.label)), 'the folded tail is the item-by-item list, then one line per brand opening order (Build 255)');
  assert.equal(money.more.label, 'Cost of each item');
  assert.deepEqual(money.open, section(g, 'money').open);
  assert.deepEqual(part(m, 'menu').lines.map(pair), section(g, 'menu').lines.map(l => pair({ label: l.label, value: String(l.value) })));
  assert.equal(m.disclaimer, g.blueprint.disclaimer); assert.equal(m.asOfLabel, g.blueprint.asOfLabel);
  /* Before her room list exists there is no tail to fold: the lines stay whole. */
  const early = guide(lockedMenu()), em = B.model(early, {});
  assert.equal(part(em, 'money').more, undefined);
  assert.deepEqual(part(em, 'money').lines.map(pair), section(early, 'money').lines.map(l => pair({ label: l.label, value: String(l.value) })));
  /* The file holds no sums of its own. Since Build 242 it opens the money record in one place, for the names of the
     costs that still need an amount, and never for an amount. */
  const code = src.slice(src.indexOf('(function'));
  assert.equal((code.match(/\b(g|guide)\.money\b/g) || []).length, 1, 'binder.js opens guide.money once');
  assert.match(code, /const book = obj\(obj\(g\.money\)\.verified\);/);
  assert.ok(!/\.(amount|paid|remaining|unknown)\b/.test(code), 'and reads no amount from it');
  assert.ok(!/\.money\b|Math\.|reduce\(/.test(view), 'the screen part works nothing out');
});

test('My Space says where things are and never shows a price', () => {
  let p = sync(lockedMenu());
  p = edit(p, BED, { owned: true, whereStatus: 'at_home' });
  let g = guide(p), room = part(binder(g, [{ name: 'Face Reality', state: '' }]), 'space');
  const text = room.lines.map(pair).concat(room.open).join(' | ');
  assert.ok(!/\$|\d+\.\d\d/.test(text), 'no dollar amount in the room part: ' + text);
  assert.equal(room.lines.find(l => l.label === 'At home (1)').value, 'Treatment bed');
  assert.ok(!room.lines.some(l => /^In suite/.test(l.label)), 'at home is not counted as in suite');
  const lasting = G.selectInventorySummary(g).items.filter(i => i.group !== 'products');
  assert.equal(room.open[0], lasting.filter(i => i.status === 'still_need' && !i.optional).length + ' things still to get for your room');
  assert.equal(room.state, lasting.filter(i => !i.hasItem && !i.optional).length + ' still needed', 'the count Today\'s Inventory card shows');
  /* Once it is in the room, it moves to "In suite". */
  g = guide(edit(p, BED, { owned: true, whereStatus: 'in_suite' })); room = part(binder(g), 'space');
  assert.equal(room.lines.find(l => l.label === 'In suite (1)').value, 'Treatment bed');
  assert.ok(!room.lines.some(l => /^At home/.test(l.label)));
  /* On its way counts as ordered, and the order of the groups is fixed. */
  const made = B.model({}, { inventory: { items: [{ name: 'A', status: 'still_need' }, { name: 'B', status: 'arriving_today' }, { name: 'C', status: 'ordered' }, { name: 'D', status: 'in_suite', hasItem: true }, { name: 'E', status: 'at_home', hasItem: true }, { name: 'F', status: 'still_need', optional: true },
    { name: 'Serum', group: 'products', status: 'still_need' }, { name: 'Mask', group: 'products', status: 'in_suite', hasItem: true }] } });
  assert.deepEqual(part(made, 'space').lines.map(pair), ['In suite (1): D', 'At home (1): E', 'Ordered (2): B, C', 'Still needed (1): A']);
  assert.equal(part(made, 'space').open[0], '1 thing still to get for your room', 'an optional item is not counted as missing');
  assert.equal(part(made, 'space').state, '3 still needed', 'ordered is not in hand yet');
  /* A product her treatments use is never in My Space: it is in Products & Suppliers, once. */
  assert.deepEqual(part(made, 'products').lines.map(pair), ['In suite (1): Mask', 'Still needed (1): Serum']);
  assert.equal(part(made, 'products').open[0], '1 product still to get');
  const done = B.model({}, { inventory: { items: [{ name: 'D', status: 'in_suite', hasItem: true }] } });
  assert.equal(part(done, 'space').state, 'All in hand ✓'); assert.equal(part(done, 'space').ok, true);
});

test('vendors carry her own answer in the words of the Vendors sheet', () => {
  const items = [{ name: 'Mask', group: 'products', status: 'in_suite', hasItem: true }];
  const words = s => part(B.model({}, { inventory: { items }, suppliers: [{ name: 'Maker', state: s }] }), 'products');
  assert.equal(words('yes').lines[1].value, 'Account open');
  assert.equal(words('pending').lines[1].value, 'Pending');
  assert.equal(words('no').lines[1].value, 'Not open yet');
  assert.equal(words('').lines[1].value, 'Not started');
  const drawers = readFileSync(new URL('../public/companion/today-drawers.js', import.meta.url), 'utf8');
  for (const w of ['Account open', 'Pending', 'Not open yet', 'Not started']) assert.ok(drawers.includes("'" + w + "'"), 'the Vendors sheet says "' + w + '" too');
  assert.equal(words('yes').state, 'All accounts open ✓'); assert.equal(words('yes').ok, true);
  assert.equal(words('pending').state, '0 of 1 accounts open'); assert.equal(words('pending').ok, false);
  assert.deepEqual(words('pending').open, ['1 vendor account still to open']);
  /* Her everyday supplies are one line, the engine's own count (Build 240). */
  const withList = part(B.model({ supplyList: { have: 3, total: 14 } }, { inventory: { items } }), 'products');
  assert.ok(withList.lines.map(pair).includes('Everyday supplies: 3 of 14 in hand'));
});

test('records show what is on file, what is not, and what does not apply, in Safety\'s own words', () => {
  const g = guide(sync(lockedMenu())), records = part(binder(g), 'records'), care = part(binder(g), 'safety');
  const general = g.safety.credentials.general.items, mine = g.safety.credentials.services.items;
  assert.deepEqual(records.lines.map(l => l.label), [...new Set(general.map(r => r.title))], 'Licenses & Insurance: her practice records, each once');
  assert.deepEqual(records.lines.map(l => l.id), general.map(r => r.id), 'each line names its record, so a tap opens that record');
  assert.deepEqual(care.lines.filter(l => typeof l.done === 'boolean').map(l => l.label), [...new Set(mine.map(r => r.title))], 'Service Safety: the records her services bring');
  assert.ok(records.lines.every(l => l.done !== false || l.value === 'To confirm'));
  assert.deepEqual(records.open, [general.length + ' records to confirm']);
  assert.equal(records.state, '0 of ' + general.length + ' on file');
  /* The three states, and a renewal date in her words. A record is in one chapter only. */
  const safety = { banner: 'A guide, not legal advice.', credentials: { general: { items: [{ id: 'a', title: 'License', done: true, renews: '2027-06-01' }, { id: 'b', title: 'Insurance', done: false }, { id: 'd', title: 'Facility license', skipped: true }] }, services: { items: [{ id: 'c', title: 'Sharps pickup', skipped: true }, { id: 'e', title: 'Device training', done: false }] } }, binder: { rules: [{}, {}], locked: false } };
  const model = B.model({ safety }, { date: iso => 'June 1, 2027', safetyState: '2 checks left' }), made = part(model, 'records'), svc = part(model, 'safety');
  assert.deepEqual(made.lines.map(pair), ['License: On file · renews June 1, 2027', 'Insurance: To confirm', 'Facility license: Does not apply']);
  assert.deepEqual(made.lines.map(l => l.done), [true, false, false]);
  assert.deepEqual(made.open, ['1 record to confirm']); assert.equal(made.state, '1 of 2 on file'); assert.equal(made.ok, false);
  assert.deepEqual(svc.lines.map(pair), ['Sharps pickup: Does not apply', 'Device training: To confirm']);
  assert.equal(svc.checks.length, 2, 'her daily checks are listed one by one (Build 242)');
  assert.deepEqual(svc.open, ['1 service record to confirm']);
  /* Service Safety is never called ready: it says what Safety says, and carries the guide's own line. */
  assert.equal(svc.state, '2 checks left'); assert.equal(svc.ok, false); assert.equal(svc.note, 'A guide, not legal advice.');
  const settled = part(B.model({ safety: { credentials: { general: { items: [{ id: 'a', title: 'License', done: true }, { id: 'd', title: 'Facility license', skipped: true }] }, services: { items: [] } }, binder: { rules: [], locked: false } } }), 'records');
  assert.equal(settled.state, 'All on file ✓'); assert.equal(settled.ok, true);
  const view2 = readFileSync(new URL('../public/companion/task-detail.js', import.meta.url), 'utf8');
  for (const w of ['On file', 'Does not apply', 'To confirm']) assert.ok(view2.includes("'" + w + "'"), 'Safety says "' + w + '" too');
});

test('the field kit holds only the messages her own road already wrote', () => {
  const g = guide(sync(lockedMenu())), kit = part(binder(g), 'kit');
  const steps = g.areas.flatMap(a => a.steps).filter(s => s.assist && s.assist.message);
  assert.ok(kit.scripts.length > 0);
  assert.deepEqual(kit.scripts.map(s => [s.id, s.title, s.to, s.message, s.asks]), steps.map(s => [s.id, s.title, s.assist.to, s.assist.message, s.assist.asks]));
  assert.equal(new Set(kit.scripts.map(s => s.id)).size, kit.scripts.length);
  for (const s of kit.scripts) assert.ok(!/\{[a-zA-Z]+\}/.test(s.message), 'the message is filled in: ' + s.id);
  assert.equal(B.asksLabel, 'Make sure the reply covers');
  /* No advice is written in the two files: nothing a founder could read as an order, and no em dash. (The engine's
     own field `required`, read once to list her open steps, is a name in code, not a word she sees.) */
  for (const text of [src.slice(src.indexOf('(function')).replace(/\bi\.required\b/g, ''), view.slice(view.indexOf('(function'))]) {
    assert.ok(!/\bmust\b|\brequired\b/i.test(text)); assert.ok(!text.includes('\u2014'));
  }
});

test('reading the Binder changes nothing in her plan', () => {
  const p = sync(lockedMenu()), before = clone(p), g = guide(p), frozen = JSON.stringify(g);
  const m = binder(g, [{ name: 'Face Reality', state: 'yes' }]); B.pdf(g, m);
  assert.deepEqual(p, before); assert.equal(JSON.stringify(g), frozen);
});

test('Export PDF is a cover, a contents page and the same nine chapters, drawn by the app\'s own renderer', () => {
  const g = guide(edit(sync(lockedMenu()), BED, { owned: true, whereStatus: 'at_home' })), m = binder(g, [{ name: 'Face Reality', state: 'pending' }]);
  const bytes = B.pdf(g, m);
  assert.equal(Buffer.from(bytes.slice(0, 5)).toString('latin1'), '%PDF-');
  const real = globalThis.MMPdf.buildGuide; let sent;
  globalThis.MMPdf.buildGuide = model => { sent = model; return real(model); };
  try { B.pdf(g, m); } finally { globalThis.MMPdf.buildGuide = real; }
  assert.equal(sent.documentLabel, 'My Opening Binder');
  assert.deepEqual(sent.pages.map(p => p.title), ['My Opening Binder', 'Inside your binder', '01 · My Business', '02 · My Service Menu', '03 · My Financial Plan', '03 · Cost of each item', '04 · My Space', '05 · Service Safety', '06 · Licenses & Insurance', '07 · Products & Suppliers', '08 · Field Kit', '09 · My Opening Roadmap', '09 · Steps still open']);
  const key = { bnmoneymore: '03b', bnroadmapsteps: '09b' };
  const by = Object.fromEntries(sent.pages.filter(p => /^\d\d/.test(p.title)).map(p => [key[p.id] || p.title.slice(0, 2), p.blocks]));
  // Build 243: the one small line on the costs page is the note above the waiting costs; every figure line is the engine's.
  assert.deepEqual(by['03'].filter(b => b.type === 'box').map(b => b.label + ': ' + b.text).concat(by['03b'].filter(b => !b.type && !b.small).map(b => b.text)), section(g, 'money').lines.map(l => l.label + ': ' + l.value));
  assert.deepEqual(by['03b'].filter(b => !b.type && b.small).map(b => b.text), ['An estimate is a start. Add your real amount in Money when you know it.']);
  assert.ok(!by['04'].some(b => /\$/.test((b.label || '') + ' ' + b.text)), 'no price on the space page');
  assert.ok(!by['07'].some(b => /\$/.test((b.label || '') + ' ' + b.text)), 'no price on the products page');
  assert.equal(by['05'][0].text, g.safety.banner, 'the safety page opens with the guide\'s own line');
  assert.ok(by['06'].filter(b => b.type === 'check').length >= 5 && by['06'].filter(b => b.type === 'check').every(b => b.done === false), 'records print as boxes she can tick');
  assert.equal(by['08'].filter(b => b.type === 'message').length, part(m, 'kit').scripts.length);
  assert.deepEqual(by['09'].filter(b => b.type === 'box').map(b => b.label + ': ' + b.text), section(g, 'roadmap').lines.map(l => l.label + ': ' + l.value), 'the roadmap page is the engine\'s own lines');
  assert.equal(sent.pages.at(-1).blocks.at(-1).label, 'About this binder');
  assert.throws(() => { const keep = globalThis.MMPdf; globalThis.MMPdf = null; try { B.pdf(g, m); } finally { globalThis.MMPdf = keep; } }, /launch-pdf\.js/);
});

test('My Suite is the Binder, and the page loads its two files', () => {
  assert.match(suite, /ui\.binderContent\(g\)/);
  assert.ok(!/tiles\(|emberLine\(|su-tile|su-ember|Where you stand/.test(suite), 'the four tiles and Ember\'s line are gone (Build 241)');
  const at = name => page.indexOf(name);
  assert.ok(at('/launch-pdf.js') > 0 && at('/binder.js') > at('/launch-pdf.js'), 'binder.js loads after the renderer');
  assert.ok(at('/companion/suite-binder.js') > at('/binder.js') && at('/companion/my-suite.js') > at('/companion/suite-binder.js'), 'the Binder part loads before My Suite draws');
  assert.match(view, /window\.MMBinder\.model\(/); assert.match(view, /ui\.G\.selectInventorySummary\(/);
});
