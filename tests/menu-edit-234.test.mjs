// Build 234, the slim Edit service sheet (public/companion/menu-drawer.js; the founder's note of December 12, 2026).
// The sheet lost its two supply boxes, its brand pills and its long product list. These tests hold what had to stay
// connected: the one margin line is the engine's own figure, the add-on pills are the engine's own list, what the
// sheet saves reads back whole, and a device she ticks under "What you use" is still the one Money counts in To open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, K, D, input, guide, menu, SINGLE } from './fixtures/connected-lib.mjs';

const MASK = 'prod:circadia-cocoa-enzyme-mask', CLEANSER = 'prod:circadia-lipid-replacing-cleansing-gel', LED = 'MMV-020';
const sheet = readFileSync(new URL('../public/companion/menu-drawer.js', import.meta.url), 'utf8');
/* Her finished vision with a cleanser, a mask and an LED machine saved for facials. */
function stocked() {
  let p = G.setApproaches(menu(), K, 'skin', ['hands-on', 'device-assisted'], D);
  for (const id of [CLEANSER, MASK]) p = G.collect(p, K, id, { service: 'skin', state: 'interested' }, D);
  return G.setCandidate(p, K, 'led', LED, {}, D);
}
const offering = p => guide(p).vision.offerings.find(o => o.id === SINGLE);

test('the sheet words the engine\'s answers and holds no money sums or supply boxes of its own', () => {
  assert.match(sheet, /host\.G\.visitPreview\(/);
  assert.match(sheet, /host\.G\.setOffering\(/);
  assert.match(sheet, /host\.addOnOptions\(/);
  for (const gone of ['Per-visit supplies', 'One-time setup', 'data-shelf', 'data-filter', 'data-expand-items', 'md-cards'])
    assert.ok(!sheet.includes(gone), gone + ' is gone from the sheet');
  /* The one line names both numbers and keeps "est." beside an estimate; the source sits one tap under it. */
  assert.match(sheet, /After supplies <i aria-hidden="true">→<\/i>/);
  assert.match(sheet, /' \/ hr'\+est\(s\)\+' \('\+c\.money\(p\.leaves\)\+' \/ visit\)'/);
  assert.match(sheet, /s\.sourceUrl/);
});

test('the margin line is one engine figure, and what a treatment uses never moves it', () => {
  const p = stocked(), now = offering(p);
  const before = G.visitPreview(input(p), { service: 'skin', amount: 140, minutes: 75, offering: SINGLE });
  assert.deepEqual([before.state, before.supplies.from, before.supplies.amount, before.leaves, before.perHour], ['ready', 'estimate', 10, 130, 104]);
  const more = G.setOffering(p, K, { id: SINGLE, uses: [...now.uses.map(u => u.id), CLEANSER, MASK, LED] }, D);
  assert.deepEqual(G.visitPreview(input(more), { service: 'skin', amount: 140, minutes: 75, offering: SINGLE }), before, 'the picker never fed this number');
  /* Her own supply figure, once in Money, is the one the line uses. */
  const own = G.visitPreview(input(G.setSupplyCost(more, K, SINGLE, 18)), { service: 'skin', amount: 140, minutes: 75, offering: SINGLE });
  assert.deepEqual([own.supplies.from, own.supplies.amount, own.leaves], ['yours', 18, 122]);
});

test('the add-on pills are her Services picks that can be an extra: the mask and the LED, never the cleanser', () => {
  const ids = G.addOnOptions(input(stocked()), { service: 'skin' }).map(i => i.id);
  assert.ok(ids.includes(MASK) && ids.includes(LED), ids.join(', '));
  assert.ok(!ids.includes(CLEANSER));
});

test('what the sheet saves reads back whole: an add-on from Services, one of her own, and what the treatment uses', () => {
  const p = stocked(), was = offering(p).uses.map(u => u.id);
  const saved = G.setOffering(p, K, { id: SINGLE, name: 'Signature facial', service: 'skin', kind: 'treatment', amount: 140, minutes: 75, seriesVisits: 1,
    uses: [...was, CLEANSER, LED, MASK], upgrades: [{ use: MASK, name: 'Cocoa Enzyme Mask', amount: 20, minutes: 10 }],
    customExtras: [{ name: 'Dermaplaning', amount: 25, minutes: null }], sharedExtras: null, status: 'ready' }, D);
  const o = offering(saved);
  assert.deepEqual([o.label, o.amount, o.minutes], ['Signature facial', 140, 75]);
  const mask = o.uses.find(u => u.id === MASK);
  assert.equal(mask.role, 'optional');
  assert.deepEqual([mask.upgrade.amount, mask.upgrade.minutes], [20, 10]);
  assert.ok(o.uses.some(u => u.id === CLEANSER && u.role !== 'optional') && o.uses.some(u => u.id === LED && u.role !== 'optional'));
  assert.deepEqual(o.customExtras.map(x => [x.name, x.amount]), [['Dermaplaning', 25]]);
});

test('a device ticked under "What you use" is counted once in To open, and unticking it takes it out again', () => {
  const p = stocked(), was = offering(p).uses.map(u => u.id), open = q => guide(q).money.setup.total;
  const without = open(p);
  const used = G.setOffering(p, K, { id: SINGLE, uses: [...was, LED] }, D), withDevice = open(used);
  assert.ok(withDevice > without, 'the machine joins To open once a treatment uses it: ' + without + ' -> ' + withDevice);
  assert.equal(open(G.setOffering(used, K, { id: SINGLE, uses: was }, D)), without);
});
