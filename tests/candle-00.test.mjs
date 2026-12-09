// Candle 00, My Foundation (Build 175, founder decision December 9, 2026): two new Foundation answers (her opening
// strategy and what matters most) and the direction part, which turns them into an order for her treatments and one
// reason for Ember. Contract: docs/contracts/candle-00.md. Parts: engine/parts/foundation.js, direction.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, guide, begin } from './fixtures/connected-lib.mjs';

const plan = (capital, strategy, priority) => {
  let p = begin();
  if (capital !== undefined) p = G.setCapital(p, capital);
  if (strategy) p = G.setFoundation(p, K, 'strategy', strategy);
  if (priority) p = G.setFoundation(p, K, 'priority', priority);
  return p;
};
const dir = p => guide(p).direction;
const row = (d, id) => d.treatments.find(x => x.id === id);
const firstDevice = d => d.treatments.findIndex(x => x.kind === 'device');
const lastHandsOn = d => d.treatments.map(x => x.kind).lastIndexOf('hands-on');

test('the two answers are saved as choice ids with her other Foundation answers, and nothing else is accepted', () => {
  const p = plan(10000, 'lean', 'startup');
  assert.deepEqual(p.ext.foundation.answers, { strategy: 'lean', priority: 'startup' });
  assert.equal(p.version, begin().version, 'the plan format does not change');
  assert.deepEqual(G.setFoundation(begin(), K, 'strategy', 'yolo'), begin(), 'a value outside the list changes nothing');
  assert.deepEqual(G.setFoundation(begin(), K, 'priority', 'Keep it cheap please'), begin(), 'her own words are never saved here');
  const back = G.setFoundation(p, K, 'strategy', '');
  assert.deepEqual(back.ext.foundation.answers, { priority: 'startup' }, 'an empty value takes the answer away');
});

test('My Profile lists both answers with their words from the knowledge, and Help me decide is not counted as answered', () => {
  const g = guide(plan(10000, 'elevated', 'undecided'));
  const s = g.foundation.fields.find(f => f.id === 'strategy'), pr = g.foundation.fields.find(f => f.id === 'priority');
  assert.equal(s.label, 'How you want to start');
  assert.deepEqual(s.choices[2], ['elevated', 'Build elevated']);
  assert.equal(s.value, 'elevated'); assert.equal(s.answered, true); assert.equal(s.from, 'app');
  assert.equal(pr.value, 'undecided'); assert.equal(pr.answered, false, '"Help me decide" is not knowledge');
  assert.equal(g.foundation.total, 14);
  const fresh = guide(begin()).foundation.fields.find(f => f.id === 'strategy');
  assert.equal(fresh.answered, false); assert.equal(fresh.value, ''); assert.equal(fresh.from, '');
});

test('without a strategy or a priority the order is the knowledge’s own and nothing is said about her strategy', () => {
  const d = dir(begin());
  assert.deepEqual(d.order, K.treatments.map(t => t.id));
  assert.equal(d.strategy, ''); assert.equal(d.capital, null);
  assert.ok(d.treatments.every(x => x.reason === ''), 'no capital, no strategy: nothing to say');
  assert.match(d.lead.text, /keep every option open/);
  assert.match(d.lead.text, /whenever you’re ready/);
});

test('starting lean with $10,000: hands-on treatments first, machines after, cheapest first when startup cost matters most', () => {
  const d = dir(plan(10000, 'lean', 'startup'));
  assert.ok(lastHandsOn(d) < firstDevice(d), 'every hands-on treatment comes before any machine');
  const devices = d.treatments.filter(x => x.kind === 'device' && x.from !== null);
  assert.deepEqual(devices.map(x => x.from), devices.map(x => x.from).slice().sort((a, b) => a - b));
  assert.equal(d.treatments.length, K.treatments.length, 'nothing is hidden');
  assert.equal(d.treatments[0].reason, 'lean-hands-on'); assert.equal(d.treatments[0].say, true);
  assert.equal(d.treatments.filter(x => x.say && x.reason === 'lean-hands-on').length, 1, 'Ember says each thing once');
  const stock = d.treatments.filter(x => x.kind === 'stock');
  assert.ok(stock.length > 0 && stock.every(x => x.reason === '' && x.text === ''), 'injectables stock is not called a larger opening investment');
  assert.match(d.lead.text, /\$10,000 you can put into opening/);
});

test('building elevated with $40,000: machines first, and a machine that fits says so in her strategy’s words', () => {
  const d = dir(plan(40000, 'elevated', 'tech'));
  assert.equal(d.treatments[0].kind, 'device');
  assert.ok(d.treatments.findIndex(x => x.kind === 'hands-on') > firstDevice(d));
  const hydro = row(d, 'trt:hydro');
  assert.equal(hydro.fit, 'fits'); assert.equal(hydro.reason, 'elevated-device');
  assert.equal(typeof hydro.from, 'number');
});

test('a machine that costs more than she has left is moved after what fits, with the amounts filled in, never hidden', () => {
  const d = dir(plan(2000, 'lean', 'startup')), hydro = row(d, 'trt:hydro');
  assert.equal(hydro.fit, 'stretches');
  assert.equal(hydro.over, hydro.from - 2000);
  assert.equal(hydro.reason, 'over');
  assert.equal(hydro.text, `Machines for this start at $${hydro.from.toLocaleString('en-US')} on our list, more than the $2,000 you have left to invest. Keep it in your vision, compare, or add it later.`);
  assert.equal(d.order[d.order.length - 1], 'trt:hydro', 'what goes past comes last among the machines');
  // The same fact is said with no strategy at all: it is about her money, not her direction.
  assert.equal(row(dir(plan(2000)), 'trt:hydro').reason, 'over');
});

test('changing her budget re-reads everything and changes nothing she recorded', () => {
  let p = plan(25000, 'strategic', 'balanced');
  p = G.setTreatmentIntent(p, K, 'trt:signature', 'open', D);
  const before = JSON.stringify(p);
  assert.equal(row(dir(p), 'trt:hydro').fit, 'fits');
  const lower = G.setCapital(p, 1500);
  assert.equal(row(dir(lower), 'trt:hydro').fit, 'stretches');
  const strip = x => { const n = JSON.parse(JSON.stringify(G.normalize(x))); assert.ok('capital' in n); delete n.capital; return n; };
  assert.deepEqual(strip(lower), strip(p), 'only the number she changed is different');
  guide(p); assert.equal(JSON.stringify(p), before, 'building the guide writes nothing');
});

test('a machine she already chose is in her plan: no word about its price', () => {
  let p = plan(2000, 'lean');
  const need = guide(p).shop.needs.find(n => n.id === 'hydro');
  p = G.setBuy(p, K, 'hydro', { product: need.products[0].id }, D);
  const hydro = row(dir(p), 'trt:hydro');
  assert.equal(hydro.fit, 'in-plan'); assert.equal(hydro.reason, '');
});

test('the knowledge check refuses pushy words, em dashes and unknown fills in Ember’s lines', () => {
  const bad = JSON.parse(JSON.stringify(K));
  bad.connect.direction.lines['lean-device'] = 'You must wait {soon} — really.';
  const check = G.validateKnowledge(bad);
  const errs = (check.errors || check).join(' | ');
  assert.match(errs, /must or required/); assert.match(errs, /em dashes/); assert.match(errs, /unknown fill \{soon\}/);
  assert.deepEqual(G.validateKnowledge(K).errors || [], []);
});
