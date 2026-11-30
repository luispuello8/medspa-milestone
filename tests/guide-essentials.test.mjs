import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const INV = require('../public/launch-inventory.js');
const TODAY = '2026-11-30';
const plain = value => JSON.parse(JSON.stringify(value));

function answers(overrides = {}) {
  return { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...overrides };
}
function start(a, mutate) {
  let p = G.begin({}, TODAY);
  for (const s of a.services) p = G.setMenu(p, K, s, 'place', 'now');
  return mutate ? mutate(p) : p;
}
const build = (a, p, asOf = TODAY) => G.build({ answers: a, progress: p, knowledge: K, asOf });
const area = (g, id) => g.areas.find(x => x.id === id);

test('steps that can wait never hold an area back, and each area names what can wait', () => {
  const a = answers();
  let p = start(a, q => G.choose(G.choose(q, K, 'dec:brand-feel', 'luxe', TODAY), K, 'dec:logo', 'other', TODAY));
  p = G.openArea(p, K, 'branding', TODAY);
  const g = build(a, p), branding = area(g, 'branding');
  assert.deepEqual(branding.steps.filter(s => s.canWait).map(s => s.id).sort(), ['step:brand-apply', 'step:brand-signature']);
  assert.equal(branding.done, true, 'both decisions made and only can-wait steps remain');
  assert.equal(branding.total, 2);
  assert.ok(!g.events.some(e => e.ref === 'step:brand-signature'), 'can-wait steps stay off her calendar');
  assert.ok(area(g, 'digital').later.includes('A full website'));
  for (const x of K.areas.filter(x => x.id !== 'opening')) assert.ok(x.later.length >= 2, x.id + ' says what can wait');
});

test('her space steps ask what the rent includes and whether the address allows her services', () => {
  const ids = area(build(answers(), start(answers())), 'space').steps.map(s => s.id);
  assert.ok(ids.includes('step:space-included') && ids.includes('step:space-zoning'));
  const included = K.steps.find(s => s.id === 'step:space-included');
  assert.match(included.how, /laundry/i);
  assert.match(K.steps.find(s => s.id === 'step:space-needs').how, /sink/i);
});

test('she can set her own date on a step, and it sticks', () => {
  const a = answers();
  let p = start(a, q => G.choose(q, K, 'dec:email', 'google', TODAY));
  p = G.moveStep(p, K, 'step:domain-buy', '2026-12-20');
  const s = area(build(a, p), 'digital').steps.find(x => x.id === 'step:domain-buy');
  assert.equal(s.due, '2026-12-20');
  assert.equal(s.moved, true);
  assert.equal(G.moveStep(p, K, 'step:domain-buy', 'next friday').steps['step:domain-buy'].due, '2026-12-20', 'a bad date is ignored');
});

test('links come from her own state where checked, and from a national directory otherwise', () => {
  const p = start(answers());
  const ma = build(answers(), p);
  assert.equal(ma.board.label, 'Massachusetts Board of Registration in Nursing');
  assert.match(ma.board.url, /^https:\/\/www\.mass\.gov\//);
  assert.equal(ma.official.state, 'Massachusetts');
  const labels = ma.official.links.map(l => l.label);
  assert.ok(labels.includes('Start an LLC in Massachusetts') && labels.includes('Massachusetts medical spa advisory'));
  assert.ok(!labels.includes('Massachusetts Board of Registration in Medicine'), 'another profession\'s board is not shown');
  assert.equal(area(ma, 'business').steps.find(s => s.id === 'step:biz-register').linkLabel, 'Start an LLC in Massachusetts');
  const esth = build(answers({ role: 'esthetician' }), p);
  assert.equal(esth.board.label, 'Massachusetts Board of Cosmetology and Barbering');
  assert.ok(!esth.official.links.some(l => /medical spa/i.test(l.label)), 'a facial-only esthetician is not sent to the medical spa advisory');
  const ri = build(answers({ region: 'Rhode Island' }), p);
  assert.equal(ri.board.label, 'Rhode Island Department of Health licensing');
  const other = build(answers({ region: 'Ohio' }), p);
  assert.equal(other.official, null);
  assert.equal(other.board.label, 'Find your nursing board');
  assert.equal(area(other, 'business').steps.find(s => s.id === 'step:biz-register').linkLabel, 'Find your state\'s site');
  for (const [name, st] of Object.entries(K.states)) for (const l of st.links) assert.match(l.url, /^https:\/\//, name);
  const bad = plain(K); bad.states.Massachusetts.links[0].url = 'http://example.com';
  assert.match(G.validateKnowledge(bad).errors.join(' '), /unsafe URL/);
});

test('inventory keeps a simple, safe count', () => {
  let list = INV.add([], { name: '  Hydro <b>machine</b> ', kind: 'machine', qty: '1', where: 'Back room, top shelf' }, 'inv1', TODAY);
  list = INV.add(list, { name: 'Cleanser', kind: 'product', qty: '6', low: '2' }, 'inv2', TODAY);
  assert.deepEqual(list.map(i => [i.name, i.kind, i.qty, i.where]), [['Hydro bmachine/b', 'machine', 1, 'Back room, top shelf'], ['Cleanser', 'product', 6, '']]);
  assert.equal(INV.add(list, { name: '' }, 'inv3', TODAY).length, 2, 'a nameless item is not added');
  assert.equal(INV.add(list, { name: 'Again' }, 'inv1', TODAY).length, 2, 'ids are never reused');
  list = INV.adjust(list, 'inv2', -4);
  assert.equal(list[1].qty, 2);
  assert.equal(INV.summary(list).low.length, 1, 'running low at or below her own number');
  list = INV.adjust(list, 'inv2', -50);
  assert.equal(list[1].qty, 0, 'never below zero');
  list = INV.update(list, 'inv2', { name: 'Gentle cleanser', where: 'Cabinet', low: '', photo: true });
  assert.deepEqual([list[1].name, list[1].where, list[1].low, list[1].photo], ['Gentle cleanser', 'Cabinet', undefined, true]);
  const s = INV.summary(list);
  assert.deepEqual(s.groups.map(g => [g.label, g.items.length]), [['Machine', 1], ['Skincare product', 1]]);
  assert.equal(INV.remove(list, 'inv1').length, 1);
  // Saved data is never trusted as-is.
  const dirty = INV.normalize([{ id: 'ok', name: 'Bed', kind: 'spaceship', qty: -5 }, { id: '<x>', name: 'Bad id' }, { id: 'ok', name: 'Duplicate' }, null, { id: 'n', name: '' }]);
  assert.deepEqual(dirty, [{ id: 'ok', name: 'Bed', kind: 'supply', qty: 0, where: '', photo: false }]);
  assert.equal(INV.normalize(Array.from({ length: 400 }, (_, i) => ({ id: 'i' + i, name: 'Item' }))).length, 300);
});
