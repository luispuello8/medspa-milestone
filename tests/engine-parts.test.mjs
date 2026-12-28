// Engine 1.8.0, plan format 8 (the founder, December 3, 2026): the engine's parts.
// One engine, built from parts that plug in (engine/parts/, docs/contracts/engine-parts.md). These tests are about
// the plug itself: what installing a part does, what a part may keep in her plan, how a plan from a newer engine is
// protected, and that the file a page loads is the same code these tests run.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { G, K, D, A, input, guide, begin, clone, lockedMenu, FIVE_VISITS, freshEngine } from './fixtures/connected-lib.mjs';
import { plans, TODAY } from './fixtures/engine-baseline-lib.mjs';
import { compileParts, renderPartsBundle } from '../scripts/compile-parts.mjs';

const require = createRequire(import.meta.url);
const { PARTS } = require('../engine/parts/index.js');
const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the engine has its parts, in the order of the list, and no two give the same field', () => {
  assert.deepEqual(G.parts().map(p => p.id), PARTS);
  assert.deepEqual(PARTS, ['inventory', 'ledger', 'visit', 'roadmap', 'facts', 'profits', 'desk', 'safety', 'foundation', 'direction', 'candles', 'blueprint', 'calendar', 'search', 'room', 'today', 'brand', 'sheet', 'supplies', 'program']);
  const gives = G.parts().flatMap(p => p.gives);
  assert.equal(new Set(gives).size, gives.length);
  // A part reads only what parts before it gave.
  G.parts().forEach((p, at) => p.needs.forEach(n => assert.ok(PARTS.indexOf(n) < at, p.id + ' needs ' + n + ' before it')));
  assert.equal(G.VERSION, '1.8.63');
  assert.equal(G.FORMAT, 20);
});

test('every part reads every kind of plan without failing: old plans, empty plans, and a finished menu', () => {
  for (const plan of plans(G, K)) {
    const g = G.build({ knowledge: K, asOf: TODAY, answers: plan.answers, progress: plan.progress, strict: true });
    assert.deepEqual(g.parts.errors, [], plan.name);
    assert.deepEqual(g.parts.installed, PARTS);
    for (const field of ['roadmap', 'tiles', 'recommended', 'completedSteps', 'feasibility', 'desk', 'pace', 'safety', 'foundation', 'direction', 'candles', 'blueprint', 'calendar', 'search', 'room']) assert.ok(g[field] !== undefined, plan.name + ': ' + field);
    for (const field of ['setup', 'monthly', 'expenses', 'visit', 'review']) assert.ok(g.money[field] !== undefined, plan.name + ': money.' + field);
  }
  assert.deepEqual(G.build({ knowledge: K, asOf: D, answers: {}, progress: {}, strict: true }).parts.errors, [], 'no answers and no plan at all');
  assert.deepEqual(guide(lockedMenu()).parts.errors, []);
});

test('building a guide changes neither her plan nor what was passed in', () => {
  const p = G.setVisitMix(lockedMenu(), K, FIVE_VISITS), before = JSON.stringify(p), i = input(p, { sim: { rent: 900 } }), frozen = JSON.stringify(i.sim);
  G.build(i); G.build(i);
  assert.equal(JSON.stringify(p), before);
  assert.equal(JSON.stringify(i.sim), frozen);
  assert.equal(JSON.stringify(G.build(i)), JSON.stringify(G.build(i)), 'the same input gives the same guide');
});

test('format 8: a plan keeps its level until a part keeps something, and goes back when it no longer does', () => {
  const p = begin();
  assert.equal(p.ext, undefined, 'no part keeps anything yet, so the key does not exist');
  const level = p.v;
  assert.ok(level < 8);
  const pinned = G.pinStep(p, K, 'step:biz-name', D);
  assert.equal(pinned.v, 8);
  assert.deepEqual(pinned.ext, { roadmap: { desk: { '2026-11-30': ['step:biz-name'] } } });
  const back = G.pinStep(pinned, K, 'step:biz-name', '');
  assert.equal(back.ext, undefined, 'an empty slice leaves the plan');
  assert.equal(back.v, level);
  assert.deepEqual(G.normalize(clone(pinned)), pinned, 'saving and reopening is the same plan');
});

test('a plan from a newer engine, or holding what an unknown part kept, is never rewritten', () => {
  const p = G.pinStep(begin(), K, 'step:biz-name', D);
  const newer = Object.assign(clone(p), { v: G.FORMAT + 1, somethingNew: [1] });
  const foreign = Object.assign(clone(p), { ext: Object.assign({}, p.ext, { 'loyalty-club': { points: 40 } }) });
  for (const raw of [newer, foreign]) {
    assert.equal(G.newer(raw), true);
    const text = JSON.stringify(raw);
    for (const write of [r => G.pinStep(r, K, 'step:ein', D), r => G.setCost(r, K, 'cost:rent', { amount: 900 }, D), r => G.setVisitMix(r, K, { 'off:1': 2 }), r => G.setStep(r, K, 'step:ein', true, D), r => G.confirmStepCost(r, K, 'cost:rent', { action: 'quote', amount: 5, asOf: D })])
      assert.equal(JSON.stringify(write(raw)), text);
    assert.equal(G.build(input(raw)).newerPlan, true);
  }
  assert.equal(G.newer(p), false);
});

test('a part keeps only what it validates: anything else in its slice is dropped on the way in', () => {
  const raw = { v: 8, startedOn: D, ext: {
    ledger: { costs: { 'cost:rent': { amount: 900, kind: 'quote', on: D, junk: '<script>' }, 'cost:Bad Id': { amount: 1 }, 'mine:1': { label: '  My sign <b>  ', cadence: 'weekly', amount: '250' } }, extra: true },
    roadmap: { desk: { '2026-11-30': ['step:ein', 'step:ein', 'not an id'], '2026-12-02': ['step:bank'] }, waits: { 'step:biz-register': { startedOn: 'yesterday', toldDays: 21.5 } } },
    visit: { mix: { 'off:1': -3, 'off:2': 2 }, supplies: { 'off:1': 0 }, review: { on: D, rev: 'zzz' } },
    safety: { checks: { 'safe:x-item': 'soon' } },
    desk: { anything: 1 } } };
  assert.deepEqual(G.normalize(raw).ext, {
    ledger: { costs: { 'cost:rent': { amount: 900, kind: 'quote', on: D }, 'mine:1': { amount: 250, kind: 'allowance', label: 'My sign b', cadence: 'once' } } },
    roadmap: { desk: { '2026-11-30': ['step:ein'] } },
    visit: { mix: { 'off:2': 2 }, supplies: { 'off:1': 0 } } });
});

test('what may leave her device: amounts, dates and ids, never her own words', () => {
  let p = G.addCost(begin(), K, { label: 'Neon sign for the window', cadence: 'once', amount: 250 }, D);
  p = G.pinStep(p, K, 'step:biz-name', D);
  const out = G.shareable(p);
  assert.deepEqual(out.ext.ledger, { costs: { 'mine:1': { amount: 250, kind: 'allowance', on: D, cadence: 'once' } } });
  assert.deepEqual(out.ext.roadmap, p.ext.roadmap);
  assert.ok(!JSON.stringify(out).includes('Neon'));
  assert.equal(out.v, 8);
});

test('installing a part: its id, what it needs and what it gives are checked, and its writes follow the rules of every write', () => {
  const E = freshEngine();
  assert.notEqual(E, G);
  assert.deepEqual(E.parts().map(p => p.id), PARTS, 'a fresh engine has the same parts');
  assert.throws(() => E.extend({ id: 'Bad Id' }), /id/);
  assert.throws(() => E.extend({ id: 'tips', needs: ['nothing-like-this'] }), /needs part/);
  assert.throws(() => E.extend({ id: 'tips', gives: ['desk'] }), /already gives/);
  assert.throws(() => E.extend({ id: 'tips', commands: { setStep() {} } }), /already has/);
  assert.throws(() => E.extend({ id: 'tips', commands: { tip() {} }, questions: { tip() {} } }), /twice/);
  assert.equal(E.parts().some(p => p.id === 'tips'), false, 'a part that was refused is not half installed');

  E.extend({
    id: 'tips', needs: ['desk'], gives: ['tip'],
    clean: (raw, t) => (t.isDate(t.obj(raw).seenOn) ? { seenOn: raw.seenOn } : null),
    read(c, guide) { guide.tip = { seenOn: c.ext.tips ? c.ext.tips.seenOn : '', first: guide.desk.suggested ? guide.desk.suggested.id : '' }; },
    commands: { seeTip(ctx, on) { ctx.slice.seenOn = on; ctx.slice.note = 'not kept'; } },
    questions: { tipFor(guide, options) { return (options.loud ? 'NOW: ' : '') + guide.tip.first; } },
    functions: { seeTipToday(raw, knowledge) { return E.seeTip(raw, knowledge, D); } }
  });
  assert.equal(E.extend({ id: 'tips' }), E, 'installing it again is installing it once');
  assert.equal(E.parts().filter(p => p.id === 'tips').length, 1);
  const p = E.seeTipToday(begin(), K);
  assert.deepEqual(p.ext, { tips: { seenOn: D } }, 'its slice was validated by its own clean');
  assert.equal(E.seeTip(p, K, 'not a date').ext, undefined);
  const g = E.build(input(p));
  assert.deepEqual(g.tip, { seenOn: D, first: g.recommended[0].id });
  assert.equal(E.tipFor(input(p), { loud: true }), 'NOW: ' + g.recommended[0].id);
  assert.equal(E.tipFor(g), g.recommended[0].id, 'a question also takes a guide that is already built');
  // The engine every other test uses does not know this part, so it leaves a plan holding its slice alone.
  assert.equal(G.newer(p), true);
});

test('a part that fails is left out and named; the rest of the guide is still there', () => {
  const E = freshEngine();
  E.extend({ id: 'broken', gives: ['broken'], read() { throw new Error('this part has a bug'); } });
  const g = E.build(input(begin(), { strict: false }));
  assert.deepEqual(g.parts.errors, [{ part: 'broken', message: 'this part has a bug' }]);
  assert.equal(g.broken, undefined);
  assert.ok(g.tiles.length === 4 && g.areas.length === 7);
  assert.throws(() => E.build(input(begin())), /this part has a bug/, 'with strict, as every test runs, it fails loudly');
});

test('the file a page loads is the parts as they are, and gives the same guide as these tests', () => {
  assert.doesNotThrow(() => compileParts({ check: true }), 'run: npm run parts:compile');
  assert.equal(read('public/launch-guide-parts.js').replace(/\r\n/g, '\n'), renderPartsBundle());
  // A page: no `module`, no `require`. The engine loads bare, then the parts install themselves.
  const page = vm.createContext({ console });
  for (const file of ['public/launch-guide-knowledge.js', 'public/launch-guide.js']) vm.runInContext(read(file), page, { filename: file });
  assert.deepEqual(vm.runInContext('MMGuide.parts().length', page), 0, 'bare until the parts load');
  vm.runInContext(read('public/launch-guide-parts.js'), page, { filename: 'public/launch-guide-parts.js' });
  assert.deepEqual(clone(vm.runInContext('MMGuide.parts()', page)), G.parts());
  page.input = clone({ answers: A(), progress: G.setVisitMix(lockedMenu(), K, FIVE_VISITS), asOf: D });
  const there = vm.runInContext('JSON.stringify(MMGuide.build({ answers: input.answers, progress: input.progress, asOf: input.asOf, knowledge: MMGuideKnowledge, strict: true }))', page);
  assert.equal(there, JSON.stringify(G.build({ answers: A(), progress: page.input.progress, asOf: D, knowledge: K, strict: true })));
  // Loading the parts without the engine says what is wrong.
  assert.throws(() => vm.runInContext(read('public/launch-guide-parts.js'), vm.createContext({})), /must load after launch-guide\.js/);
});

test('every page that loads the engine loads its parts right after it, and so does the server', () => {
  const pages = fs.readdirSync(new URL('../public/', import.meta.url)).filter(f => f.endsWith('.html')).filter(f => /src="\/launch-guide\.js/.test(read('public/' + f)));
  assert.deepEqual(pages.sort(), ['assessment.html', 'build.html', 'companion.html', 'engine-preview.html']);
  for (const f of pages) assert.match(read('public/' + f), /<script src="\/launch-guide\.js[^"]*"><\/script>\s*<script src="\/launch-guide-parts\.js[^"]*"><\/script>/, f);
  assert.match(read('server/plan-worker.mjs'), /import "\.\.\/public\/launch-guide\.js";\r?\nimport "\.\.\/public\/launch-guide-parts\.js";/);
  assert.match(read('scripts/release.mjs'), /parts:check/, 'a deploy checks that the compiled parts are current');
});

test('each part checks the knowledge it reads', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const broken = (change, pattern) => { const k = clone(K); change(k); assert.match(G.validateKnowledge(k).errors.join(' | '), pattern); };
  broken(k => { delete k.costs; }, /needs a `costs` list/);
  broken(k => { k.costs.find(c => c.id === 'cost:rent').ring = 'nowhere'; }, /cost:rent: a recurring cost needs a ring/);
  broken(k => { k.costs[0].estimate = { amount: 125 }; }, /estimate needs the page it was read from/);
  broken(k => { k.costs[0].tasks = ['step:not-a-step']; }, /unknown task/);
  broken(k => { delete k.steps[0].why; }, /a step needs a `why`/);
  broken(k => { k.steps.find(s => s.id === 'step:biz-register').wait.note = 'Allow 10 business days.'; }, /never gives a number of days/);
  broken(k => { k.steps.find(s => s.id === 'step:biz-name').after = ['step:biz-register']; }, /round in a circle/);
  broken(k => { delete k.steps.find(s => s.id === 'step:open-announce').tile; }, /step:open-announce: has no tile/);
  broken(k => { k.connect.roadmap.feasibility.shortDays = 200; }, /shortDays below tightDays/);
  broken(k => { k.connect.roadmap.copy.reachable = 'On track — keep going'; }, /no em dashes/);
  broken(k => { k.safety = [{ id: 'safe:autoclave', services: ['micro'], title: 'Sterilize handpieces', note: 'Between clients.' }]; }, /needs the page it was read on/);
  broken(k => { k.safety = [{ id: 'safe:autoclave', services: ['micro'], title: 'Be fully compliant', note: 'Between clients.', source: { label: 'State board', url: 'https://example.gov/rules', checkedOn: D } }]; }, /must not claim compliance/);
  broken(k => { k.connect.candles.pop(); }, /candles/);
  broken(k => { k.connect.blueprint.disclaimer = 'A lender-ready plan.'; }, /never a promise to a lender/);
  broken(k => { k.connect.foundation.fields = []; }, /foundation/);
});

test('the reference page names every part, every field a part gives, every write and every tool', () => {
  // docs/contracts/engine-parts.md is what a screen is built from. A part, a field or a write that is not on it does not exist for its reader.
  const page = fs.readFileSync(new URL('../docs/contracts/engine-parts.md', import.meta.url), 'utf8');
  G.parts().forEach(part => {
    assert.ok(page.includes('`' + part.id + '`'), 'part ' + part.id);
    assert.ok(page.includes('engine/parts/' + part.id + '.js'), 'the file of ' + part.id);
    part.gives.forEach(field => assert.ok(page.includes('`' + field + '`'), part.id + ' gives ' + field));
    part.commands.concat(part.questions, part.functions).forEach(name => assert.ok(page.includes('G.' + name + '('), 'G.' + name));
    if (part.saves) assert.ok(page.includes('`plan.ext.' + part.id + '`'), 'what ' + part.id + ' saves');
  });
  Object.keys(G.tools).forEach(tool => assert.ok(page.includes('`' + tool + '`'), 'tool ' + tool));
  assert.ok(page.includes('engine ' + G.VERSION) && page.includes('plan format ' + G.FORMAT), 'the page says which engine it describes');
  assert.doesNotMatch(page, /—/);
});

test('a part may say what her answers are now, before anything reads them', () => {
  const F = freshEngine();
  F.extend({ id: 'nurse', gives: ['nurse'], clean: raw => (raw && raw.on === true ? { on: true } : null),
    answers: (answers, slice) => (slice && slice.on ? { ...answers, role: 'rn' } : answers),
    read(c, g) { g.nurse = c.answers.role; }, commands: { setNurse(ctx, on) { ctx.slice.on = on; } } });
  const base = { knowledge: K, asOf: D, answers: A(), strict: true };
  const before = F.build({ ...base, progress: begin() }), after = F.build({ ...base, progress: F.setNurse(begin(), K, true) });
  assert.deepEqual([before.nurse, after.nurse], ['esthetician', 'rn']);
  assert.notEqual(after.roleWord, before.roleWord);
  assert.deepEqual([before.comply.some(r => r.id === 'comp:malpractice'), after.comply.some(r => r.id === 'comp:malpractice')], [false, true], 'what follows from her answers follows from the new ones');
  assert.equal(base.answers.role, 'esthetician', 'the answers handed in are never changed');
  // A part whose answers fail is passed over; with `strict` (every test) it throws.
  const B = freshEngine();
  B.extend({ id: 'broken', gives: ['broken'], answers() { throw new Error('no'); }, read(c, g) { g.broken = true; } });
  assert.equal(B.build({ knowledge: K, asOf: D, answers: A(), progress: begin() }).roleWord, before.roleWord);
  assert.throws(() => B.build({ ...base, progress: begin() }), /no/);
});
