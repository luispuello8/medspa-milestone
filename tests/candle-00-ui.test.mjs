// Build 175, Candle 00 on the screens that already exist: My Profile shows words for every answer (never an id), and
// the list of services follows her direction (guide.direction) with Ember's one line under a card.
// The browser walk is tests/browser/candle-00-profile.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as f from './fixtures/connected-lib.mjs';

const require = createRequire(import.meta.url);
const Logic = require('../public/companion-logic.js');
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { G, K, D } = f;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* My Profile's words, read the way the screen reads them: connected-records.js on a small stand-in for the shared UI. */
function profileWords() {
  const model = {};
  new Function('window', read('public/launch-model.js'))(Object.assign(model, {}));
  const ui = { actions: {}, esc, G, date: v => v ? 'date ' + v : '' };
  new Function('window', read('public/companion/connected-records.js'))({ MMConnected: ui, MMModel: model.MMModel });
  return ui.foundationWords;
}

test('My Profile shows words for every answer, never an id', () => {
  const words = profileWords();
  const field = (g, id) => g.foundation.fields.find(x => x.id === id);
  // Every choice of every field with a list of choices: each one reads as words.
  let p = f.vision();
  const g0 = f.guide(p);
  const idLike = /^[a-z][a-z0-9-]*$/;
  for (const fl of g0.foundation.fields.filter(x => x.edit === 'answer' && !x.multi)) {
    const options = fl.choices ? fl.choices.map(c => c[0]) : fl.id === 'region' ? ['undecided', 'Texas'] : [];
    for (const value of options) {
      const plan = G.setFoundation(p, K, fl.id, value);
      const shown = words(field(f.guide(plan), fl.id), f.guide(plan));
      assert.ok(!idLike.test(shown), fl.id + ' = ' + value + ' shows "' + shown + '"');
    }
  }
  // The bug Lu would have seen: "Where you are today: planning".
  assert.equal(words(field(g0, 'stage'), g0), 'Planning my practice');
  const g1 = f.guide(G.setFoundation(G.setFoundation(G.setFoundation(p, K, 'strategy', 'lean'), K, 'priority', 'startup'), K, 'region', 'undecided'));
  assert.equal(words(field(g1, 'strategy'), g1), 'Start lean');
  assert.equal(words(field(g1, 'priority'), g1), 'Keeping startup costs low');
  assert.equal(words(field(g1, 'region'), g1), 'Still deciding');
  // Every assessment answer the sample founder gave reads as words too.
  for (const fl of g0.foundation.fields) assert.ok(!idLike.test(words(fl, g0)), fl.id + ' shows "' + words(fl, g0) + '"');
  // The words come from the knowledge, once: the screen keeps no copy of them.
  const src = read('public/companion/connected-records.js');
  ['Start lean', 'Keeping startup costs low', 'Planning my practice'].forEach(s => assert.ok(!src.includes(s), 'no copy of "' + s + '" in the screen'));
  // No native dropdown in My Profile.
  const sheet = src.slice(src.indexOf('function choicesOf'), src.indexOf('ui.safety ='));
  assert.ok(!/select\(|<select/.test(sheet), 'My Profile has no <select>');
});

/* The Services list, rendered the way candle-01-ui.test.mjs renders it. */
const modules = ['components.js', 'vision-money.js', 'ember-guidance.js', 'candle-01-model.js', 'candle-ceremony.js', 'candle-01-views.js', 'treatment-menu.js', 'candle-01.js'].map(p => read('public/companion/' + p));
function services(plan) {
  const w = {}; for (const script of modules) new Function('window', script)(w);
  const memory = new Map(), answers = f.A();
  const host = { G, knowledge: K, logic: Logic, today: () => D, fmt: d => d, guide: () => G.build({ answers, progress: plan, knowledge: K, asOf: D }), change: fn => { plan = fn(plan); return host.guide(); }, esc, candle: () => '<svg></svg>', keep: (k, v) => v == null ? memory.delete(k) : memory.set(k, v), recall: k => memory.get(k) || '', reduceMotion: true, remember: () => {}, buzz: () => {}, toast: () => {}, after: () => {}, setSegs: () => {}, canWrite: () => true };
  const M = w.MMCandle01Model.create(host), V = w.MMCandle01Views.create(host, M);
  const html = V.render('define', M.vision(), '');
  const names = [...html.matchAll(/class="mmv-status-detail"[^>]*>\s*<span class="mmv-scene">[\s\S]*?<\/span>\s*<strong>([^<]+)<\/strong>/g)].map(m => m[1]);
  const lines = [...html.matchAll(/<p class="mmv-dir-line" data-reason="([^"]+)">[\s\S]*?<span>([\s\S]*?)<\/span><\/p>/g)].map(m => ({ reason: m[1], text: m[2].replace(/<[^>]+>/g, '') }));
  const kinds = id => M.parts(M.vision(), id).map(x => x.id);
  return { names, lines, kinds, html };
}
const KNOWLEDGE = ['Facials', 'Microneedling', 'Chemical peels', 'Injectables', 'Laser and energy treatments', 'Body treatments'];

test('with no strategy and no priority, Services does not move', () => {
  const s = services(f.vision());
  assert.deepEqual(s.names, KNOWLEDGE);
  assert.deepEqual(s.lines, [], 'nothing to say without her money or her direction');
  assert.deepEqual(s.kinds('devices'), K.treatments.filter(t => t.service === 'devices').map(t => t.id));
});

test('a lean founder sees hands-on first; an elevated founder sees machines before injectables', () => {
  const lean = services(G.setCapital(G.setFoundation(f.vision(), K, 'strategy', 'lean'), 10000));
  assert.equal(lean.names[0], 'Facials');
  assert.ok(lean.names.indexOf('Injectables') < lean.names.indexOf('Laser and energy treatments'), 'lean: injectables before machines');
  assert.deepEqual(lean.lines.map(l => l.reason), ['lean-hands-on', 'lean-device']);
  assert.match(lean.lines[0].text, /starting lean, hands-on treatments/);
  const elevated = services(G.setCapital(G.setFoundation(f.vision(), K, 'strategy', 'elevated'), 40000));
  assert.deepEqual(elevated.names, ['Facials', 'Microneedling', 'Chemical peels', 'Laser and energy treatments', 'Body treatments', 'Injectables']);
  assert.deepEqual(elevated.lines.map(l => l.reason), ['elevated-device']);
  // Each thing is said once on the list, and nothing is hidden.
  for (const s of [lean, elevated]) {
    assert.equal(new Set(s.lines.map(l => l.reason)).size, s.lines.length);
    assert.deepEqual([...s.names].sort(), [...KNOWLEDGE].sort());
  }
  // What matters most alone also steers: cheapest machines first inside a service.
  const startup = services(G.setCapital(G.setFoundation(f.vision(), K, 'priority', 'startup'), 10000));
  const order = G.build({ answers: f.A(), progress: G.setCapital(G.setFoundation(f.vision(), K, 'priority', 'startup'), 10000), knowledge: K, asOf: D }).direction.order;
  assert.deepEqual(startup.kinds('devices'), order.filter(id => K.treatments.find(t => t.id === id).service === 'devices'));
});

test('a machine past what she has left says so with the amounts, on its service', () => {
  const s = services(G.setCapital(f.vision(), 2000));
  assert.deepEqual(s.names, KNOWLEDGE, 'a fact moves nothing');
  assert.equal(s.lines.length, 1);
  assert.equal(s.lines[0].reason, 'over');
  assert.match(s.lines[0].text, /^Hydrodermabrasion · Machines for this start at \$2,950 on our list, more than the \$2,000 you have left to invest\./);
  assert.ok(!/—|\bmust\b|\brequired\b/i.test(s.lines[0].text));
});
