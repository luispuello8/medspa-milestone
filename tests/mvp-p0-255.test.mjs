/* Build 255 (engine 1.8.55): the engine fixes ChatGPT's MVP audit asked for (PR #120, docs/audits/mvp-cohesion-253.md).
   The audit's own trace runs here, so it can never quietly fail again, and each fix has a check of its own beside it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import * as f from './fixtures/connected-lib.mjs';

const { G, K, D } = f;
const FR = 'vision:brand:brand:face-reality', CR = 'vision:brand:brand:christina', OWN = 'custom:line-audit-private-name';
const guide = p => f.guide(p), sync = p => G.syncOpeningInventory(f.input(p)), edit = (p, id, patch) => G.updateOpeningInventory(f.input(p), id, patch);
const tap = (p, id, change) => G.sheetSave(p, K, guide(p), id, change, D);
const board = p => guide(p).money.board.setup, rows = p => board(p).groups.flatMap(x => x.lines), row = (p, id) => rows(p).find(l => l.sourceEntityId === id);
const orderRows = p => rows(p).filter(l => l.openingOrder || /skincare/i.test(l.label)).map(l => [l.label, l.amount]);
const pay = (p, id, amount, settles = false) => G.payCost(p, K, 'inv:' + id, { id: 'pay-' + amount, amount, on: D, settles });
const start = () => sync(f.lockedMenu());

test('the audit trace passes, every check', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/audit-founder-cohesion.mjs', import.meta.url))], { encoding: 'utf8' });
  const report = JSON.parse(out);
  assert.deepEqual(report.results.filter(r => !r.pass).map(r => r.id), []);
  assert.ok(report.passed >= 27);
});

test('E-82: an order total from My Road is the brand order, counted once', () => {
  let p = edit(start(), FR, { budget: 800, confirmedPrice: 920 });
  const before = board(p).total;
  p = tap(p, 'step:sup-order', { answer: 'yes', fields: { total: 920 } });
  assert.equal(board(p).total, before, 'the same total changes nothing');
  assert.deepEqual(orderRows(p), [['Face Reality opening order', 920], ['Christina opening order', null]]);
  assert.equal(guide(p).money.expenses['need:skincare'], undefined, 'no second line for her whole skincare');
  assert.equal(guide(p).openingOrders.find(o => o.id === FR).placed, true);
  // A Yes with no figure anywhere ticks the step and places nothing: unknown stays unknown.
  let q = tap(start(), 'step:sup-order', { answer: 'yes' });
  assert.deepEqual([guide(q).openingOrders.some(o => o.placed), guide(q).sheet.tasks['step:sup-order'].needs], [false, 'Add the order total to complete this step.']);
});

test('the total a supplier quotes on First order terms is the brand order too', () => {
  let p = edit(start(), FR, { budget: 800 });
  const before = board(p).total;
  p = tap(p, 'step:sup-terms', { stand: 'done', fields: { total: 420 } });
  assert.deepEqual(orderRows(p), [['Face Reality opening order', 420], ['Christina opening order', null]], 'the quote replaces her budget on the one line');
  assert.equal(G.tools.cents(board(p).total - before), -380);
  assert.equal(guide(p).roadmap.items.find(i => i.id === 'step:sup-terms').done, true);
});

test('E-83: a deposit does not settle what is still unknown', () => {
  const a = start(), q = pay(a, FR, 300);
  assert.equal(board(q).missing, board(a).missing, 'a deposit on an order with no total leaves it missing');
  assert.deepEqual([row(q, FR).amount, row(q, FR).openingOrder.paid, row(q, FR).openingOrder.remaining], [null, 300, null]);
  const b = pay(edit(a, FR, { budget: 800 }), FR, 800), line = guide(b).money.expenses['inv:' + FR];
  assert.deepEqual([line.state, line.note], ['part-paid', 'whole-amount-needed'], 'payments that reach a budget are not an invoice paid');
  const c = pay(edit(a, FR, { budget: 800, confirmedPrice: 800 }), FR, 800);
  assert.equal(guide(c).money.expenses['inv:' + FR].state, 'paid', 'with her quote, the same payment settles it');
});

test('E-84: the Binder page says what Money says', () => {
  let p = edit(start(), FR, { budget: 800, confirmedPrice: 920 });
  p = G.setCost(p, K, 'cost:rent', { amount: 950, kind: 'quote' }, D);
  const g = guide(p), money = g.blueprint.sections.find(s => s.id === 'money'), monthly = money.lines.find(l => l.label === 'Monthly costs');
  assert.equal(monthly.amount, g.money.board.monthly.total);
  assert.equal(/ est\. a month$/.test(monthly.value), g.money.board.monthly.estimated > 0);
  const detail = money.lines.filter(l => l.detail);
  assert.deepEqual(detail.filter(l => /opening order$/.test(l.label)).map(l => [l.label, l.value]), [['Face Reality opening order', '$920'], ['Christina opening order', 'Amount needed']]);
  assert.equal(detail.find(l => l.label === 'Ultra Gentle Gel Cleanser').value, 'In the Face Reality opening order');
  assert.ok(money.lines.findIndex(l => l.detail) > 0 && money.lines.slice(money.lines.findIndex(l => l.detail)).every(l => l.detail), 'the item lines are last, together');
  assert.doesNotMatch(JSON.stringify(money), /—/);
});

test('E-88: her own words cannot be read back from an id in the online copy', () => {
  const p = edit(start(), OWN, { manual: true, name: 'Audit Private Name', budget: 150 });
  const shared = G.shareable(p), text = JSON.stringify(shared);
  assert.doesNotMatch(text, /Audit Private Name|audit-private-name/);
  assert.match(text, /custom:line-n--1/);
  assert.deepEqual(G.shareable(shared), shared, 'sharing twice changes nothing');
  assert.match(JSON.stringify(p), /custom:line-audit-private-name/, 'her own device keeps her plan as she wrote it');
  const there = guide(shared).openingOrders.find(o => o.id === 'custom:line-n--1');
  assert.deepEqual([there.name, there.budget], ['Your brand', 150], 'a new device still has the order and its budget');
});

test('Build 255 ships engine 1.8.55 and loads it fresh', () => {
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const manifest = JSON.parse(read('release-manifest.json')), b = manifest.builds.find(x => x.build === 255);
  assert.ok(b && b.engine === '1.8.55');
  const page = read('public/companion.html');
  for (const src of ['/launch-guide.js?v=', '/launch-guide-parts.js?v=', '/binder.js?v=']) assert.ok(Number(page.split(src)[1].split('"')[0]) >= 255, src);
  assert.doesNotMatch(JSON.stringify(b), /—/);
});
