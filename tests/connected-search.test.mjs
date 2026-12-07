// The search part (engine/parts/search.js): one box that finds every place a thing touches her plan
// (the founder, December 4, with a mockup). Contract: docs/contracts/engine-parts.md, "Search".
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, A, D, input, lockedMenu, menu, vision } from './fixtures/connected-lib.mjs';

const plan = () => lockedMenu(menu(vision(), { single: 65 }));
const guideFor = (role, services, p = plan()) => G.build(input(p, { answers: A({ role, services, region: 'Rhode Island', owned: ['chair'] }) }));
const find = (g, query) => G.search(g, { query }).results;
const esth = () => guideFor('esthetician', ['skin']);
const nurse = () => guideFor('rn', ['skin', 'inject']);

test('search: before she types there are no results, only the hints', () => {
  const r = G.search(esth(), { query: '   ' });
  assert.deepEqual(r.results, []);
  assert.deepEqual(r.hints, ['SkinPen', 'Hydro Facial', 'Suite rent', 'Medical director', 'LLC & EIN']);
  // Every chip finds something for her.
  for (const h of r.hints) assert.ok(find(esth(), h).length, h);
  assert.deepEqual(esth().search.hints, r.hints);
});

test('search: an esthetician who types a brand of injectable sees the service with why it needs oversight, and can add it', () => {
  const top = find(esth(), 'botox')[0];
  assert.equal(top.id, 'service:inject');
  assert.equal(top.badge, 'M1');
  assert.deepEqual(top.path, ['Services', 'Injectables']);
  assert.match(top.preview, /set by your state/);
  assert.equal(top.scope, K.compliance.find(c => c.id === 'comp:scope-inject').note);
  assert.deepEqual(top.quick, { kind: 'add-service', label: '+ Add service', id: 'inject', on: false });
  assert.equal(top.action.kind, 'open-service');
});

test('search: a medical director fee is found only where it applies; for an esthetician the services that bring one are found', () => {
  const n = find(nurse(), 'medical director');
  const fee = n.find(r => r.id === 'money:monthly:cost:medical-director');
  assert.ok(fee, 'the fee for a nurse who injects');
  assert.equal(fee.badge, 'M3');
  assert.deepEqual(fee.path, ['Money', 'Monthly']);
  assert.deepEqual(fee.action, { kind: 'view-cost', label: 'View cost →', id: 'cost:medical-director', tab: 'money', pane: 'monthly' });
  assert.ok(n.some(r => r.id === 'safety:comp:supervision' && r.badge === 'Safety' && r.action.kind === 'check-rules'));
  const e = find(esth(), 'medical director');
  assert.ok(!e.some(r => r.kind === 'money' || r.kind === 'safety'), 'nothing that does not apply to her');
  assert.ok(e.some(r => r.id === 'service:inject'));
  assert.ok(e.every(r => r.scope), 'each says what her license brings');
});

test('search: spaces, a missing letter and a short alias still find the thing', () => {
  const g = esth();
  assert.equal(find(g, 'skinpen')[0].id, 'service:micro');
  assert.equal(find(g, 'skin pen')[0].id, 'service:micro');
  assert.equal(find(g, 'hydrafcial')[0].id, 'treatment:trt:hydro');
  assert.equal(find(g, 'Hydro Facial')[0].id, 'treatment:trt:hydro');
  assert.ok(find(g, 'LLC').some(r => r.kind === 'step' && r.chapter === 'business' && r.badge === 'M4'));
  assert.ok(find(g, 'suite rent').some(r => r.id === 'money:monthly:cost:rent' && r.chapter === 'money'));
  assert.ok(find(g, 'suite rent').some(r => r.kind === 'step' && r.badge === 'M5'));
});

test('search: a brand the library lists for a need finds that need, and says it is one of the options', () => {
  const r = find(esth(), 'glossgenius');
  const money = r.find(x => x.id === 'money:monthly:need:booking:monthly' || x.id.startsWith('money:monthly:need:booking'));
  assert.ok(money, JSON.stringify(r.map(x => x.id)));
  assert.match(money.preview, /^Options include GlossGenius/);
  assert.ok(r.some(x => x.kind === 'step' && x.badge === 'M7'));   // Build 121: booking is chapter 07, Booking & Opening
});

test('search: a live step carries + This week, and says so once it is on her week', () => {
  let p = plan();
  const g = guideFor('esthetician', ['skin'], p);
  const step = find(g, 'register the business').find(r => r.id === 'step:step:biz-register' || /Register the business/.test(r.title));
  assert.ok(step && step.quick);
  assert.deepEqual([step.quick.kind, step.quick.label, step.quick.on], ['this-week', '+ This week', false]);
  p = G.pinStep(p, K, step.action.id, g.desk.weekOf);
  const after = find(guideFor('esthetician', ['skin'], p), 'register the business').find(r => r.id === step.id);
  assert.deepEqual([after.quick.label, after.quick.on, after.preview], ['✓ This week', true, 'On this week']);
});

test('search: her menu is found by its own name, and every result is complete and in the house style', () => {
  const g = esth();
  const label = g.vision.offerings[0].label;
  const own = find(g, label)[0];
  assert.equal(own.kind, 'menu');
  assert.equal(own.badge, 'M2');
  assert.match(own.preview, /\$65/);
  const queries = ['skin pen', 'hydro facial', 'suite rent', 'LLC', 'medical director', 'botox', 'insurance', 'pos', 'waste', 'license'];
  for (const g2 of [esth(), nurse()]) for (const q of queries) {
    const r = find(g2, q);
    assert.ok(r.length <= 6, q);
    r.forEach(x => {
      assert.ok(x.title && x.path.length === 2 && x.action && x.action.label, q + ': ' + x.id);
      assert.match(x.image, /^\/images\//, q + ': ' + x.id + ' has a picture');
      assert.ok(/^(M[1-7]|Safety)$/.test(x.badge), q + ': ' + x.id + ' badge ' + x.badge);
      const words = [x.title, x.preview, x.action.label, x.quick ? x.quick.label : ''].join(' ');
      assert.doesNotMatch(words, /—/);
      assert.doesNotMatch(words, /\b(must|required)\b/i, q + ': ' + words);
    });
  }
});

test('search: it saves nothing, and the same guide answers twice the same way', () => {
  const p = plan(), before = JSON.stringify(p);
  const g = guideFor('rn', ['skin', 'inject'], p);
  assert.deepEqual(find(g, 'rent'), find(g, 'rent'));
  assert.equal(JSON.stringify(p), before);
  // A guide built elsewhere (no part memory) still answers when given the library and her answers.
  const copy = JSON.parse(JSON.stringify(g));
  copy.areas = g.areas; copy.parts = g.parts;
  const again = G.search(copy, { query: 'rent', knowledge: K, answers: A({ role: 'rn', services: ['skin', 'inject'], region: 'Rhode Island', owned: ['chair'] }) });
  assert.deepEqual(again.results.map(r => r.id), find(g, 'rent').map(r => r.id));
  assert.equal(D, '2026-12-03');
});
