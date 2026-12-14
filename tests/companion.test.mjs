import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const C = require('../public/companion-logic.js');
const TODAY = '2026-11-30';

function emma() {
  const state = C.sample(TODAY, G.addDays);
  state.answers.services = ['skin', 'micro'];
  return state;
}
function build(state) { return G.build({ answers: state.answers, progress: state.guide, knowledge: K, asOf: TODAY }); }
function placeAll(state, place) {
  build(state).menu.items.forEach(m => { state.guide = G.setMenu(state.guide, K, m.id, 'place', place[m.id] || 'now'); });
  return state;
}

test('a new preview starts with zero selected services', () => {
  const state = C.sample(TODAY, G.addDays);
  assert.deepEqual(state.answers.services, []);
  assert.equal(build(state).vision.services.filter(service => service.inVision).length, 0);
});

test('a founder who chose services starts with her menu', () => {
  const s = emma(), g = build(s);
  assert.equal(s.source, 'sample');
  assert.equal(g.next.kind, 'menu');
  assert.equal(g.weeksToOpening, 14);
  assert.ok(g.areas.find(a => a.id === 'space').done, 'her answers say she has a space');
});

test('the road is the menu plus six areas, with opening day as the star', () => {
  const g = build(emma()), r = C.road(g);
  assert.deepEqual(r.stairs.map(s => s.id), ['menu', 'business', 'space', 'digital', 'branding', 'suppliers', 'room']);
  assert.equal(r.star.id, 'opening');
  assert.equal(r.stairs[0].state, 'next');
  assert.equal(r.stairs.find(s => s.id === 'space').state, 'lit');
  assert.equal(r.stairs.find(s => s.id === 'branding').state, 'locked');
  assert.equal(r.lit, 1);
  assert.equal(C.headline(g, r), 'One candle already lit. Let’s choose your menu.');
});

test('the headline counts candles once the menu is set', () => {
  const s = placeAll(emma(), {}), g = build(s), r = C.road(g);
  assert.equal(r.stairs[0].state, 'lit');
  assert.equal(C.headline(g, r), 'Two candles lit. Five to go.');
});

test('a choice reports the steps it added, the first one, and nothing invented', () => {
  const s = placeAll(emma(), {});
  s.guide = G.setBlank(s.guide, K, 'email_today', 'gmail');
  const before = build(s);
  s.guide = G.choose(s.guide, K, 'dec:email', 'google', TODAY);
  const after = build(s), x = C.diff(before, after);
  // Build 279: the two domain steps are on her plan before this choice, so the choice adds the rest and makes those two count.
  assert.ok(x.added.length >= 2 && x.added.some(step => step.id === 'step:google-create'));
  for (const id of ['step:domain-pick', 'step:domain-buy']) {
    const find = g => g.areas.flatMap(a => a.steps).find(step => step.id === id);
    assert.equal(find(before).canWait, true); assert.equal(find(after).canWait, false);
  }
  assert.equal(x.minutes, x.added.reduce((n, step) => n + step.minutes, 0));
  assert.equal(x.first.id, x.added[0].id);
  assert.ok(x.added.every(step => !step.done));
  assert.ok(x.added.some(step => step.id === 'step:google-create'));
  assert.equal(x.removed.length, 0);
});

test('finishing the digital area reports the candle and what it unlocked', () => {
  const s = placeAll(emma(), {});
  s.guide = G.choose(s.guide, K, 'dec:email', 'google', TODAY);
  s.guide = G.choose(s.guide, K, 'dec:booking', 'ar', TODAY);
  const open = C.openSteps(build(s).areas.find(a => a.id === 'digital'));
  open.slice(0, -1).forEach(step => { s.guide = G.setStep(s.guide, K, step.id, true, TODAY); });
  const before = build(s);
  s.guide = G.setStep(s.guide, K, open[open.length - 1].id, true, TODAY);
  const x = C.diff(before, build(s));
  assert.deepEqual(x.lit.map(a => a.id), ['digital']);
  assert.deepEqual(x.unlocked.map(a => a.id), ['branding']);
  assert.ok(x.readiness.after > x.readiness.before);
});

test('moving a service to later takes its steps and paperwork off the list', () => {
  const all = placeAll(emma(), {}), some = placeAll(emma(), { micro: 'later' });
  const x = C.diff(build(all), build(some));
  assert.ok(x.removed.length + x.paperworkRemoved.length > 0);
  assert.equal(x.added.length, 0);
});

test('minutes left counts only what she needs to open', () => {
  const s = placeAll(emma(), {});
  s.guide = G.choose(s.guide, K, 'dec:email', 'google', TODAY);
  const digital = build(s).areas.find(a => a.id === 'digital');
  assert.equal(C.minutesLeft(digital), C.openSteps(digital).reduce((n, step) => n + step.minutes, 0));
  assert.ok(C.openSteps(digital).every(step => !step.canWait && !step.done));
  assert.equal(C.duration(45), '45 min');
  assert.equal(C.duration(75), '1 hr 15 min');
  assert.equal(C.duration(120), '2 hr');
});

test('break-even is arithmetic on her numbers and a blank is not a zero', () => {
  const sim = G.simulate({ rent: '900', software: '150', insurance: '130', other: '', price: '150', variable: '25' });
  assert.equal(sim.complete, false);
  assert.deepEqual(C.pace(sim.treatments), { month: 10, week: 3 });
  assert.equal(C.pace(null), null);
  const shares = C.shares(sim.inputs);
  assert.equal(shares.find(x => x.key === 'other').share, 0);
  assert.ok(Math.abs(shares.reduce((n, x) => n + x.share, 0) - 1) < 1e-9);
  assert.ok(C.shares(G.simulate({}).inputs).every(x => x.share === 0));
});

test('the practice shelf lists every choice with its state', () => {
  const s = placeAll(emma(), {});
  s.guide = G.choose(s.guide, K, 'dec:email', 'google', TODAY);
  const shelf = C.shelf(build(s));
  assert.equal(shelf.find(x => x.id === 'dec:email').state, 'chosen');
  assert.equal(shelf.find(x => x.id === 'dec:email').label, 'Google Workspace');
  assert.equal(shelf.find(x => x.id === 'dec:space-type').state, 'have');
  assert.equal(shelf.find(x => x.id === 'dec:brand-feel').state, 'later');
  assert.ok(shelf.every(x => x.options.length >= 2));
});

test('greeting and light follow the hour', () => {
  assert.equal(C.greeting(8), 'Good morning');
  assert.equal(C.greeting(14), 'Good afternoon');
  assert.equal(C.greeting(21), 'Good evening');
  assert.equal(C.greeting(2), 'Good evening');
  assert.equal(C.sky(9), 'day');
  assert.equal(C.sky(20), 'dusk');
});

test('the companion works on her real plan and changes only its own parts of it', () => {
  const js = readFileSync(new URL('../public/companion.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../public/companion.html', import.meta.url), 'utf8');
  assert.ok(/var p = readPlan\(\); if \(p\) \{ p\.work\.guide = state\.guide; p\.work\.sim = state\.sim; p\.work\.inventory = state\.inventory; p\.work\.team = state\.team; localStorage\.setItem\(PLAN_KEY/.test(js), 'reads the latest plan, changes guide, costs, inventory and team, writes it back');
  assert.equal((js.match(/setItem\(PLAN_KEY/g) || []).length, 1, 'one place writes the plan');
  assert.ok(!/p\.answers\s*=[^=]|p\.phase\s*=[^=]|removeItem\(PLAN_KEY/.test(js), 'never rewrites her answers or clears her plan');
  assert.ok(html.includes('noindex'));
  // menu.cleared is an engine field (she took every service off her menu), not a word she reads.
  assert.ok(!/\bcompliant\b|\bapproved\b|\bcertified\b|\bcleared\b/i.test(js.replace(/menu\.cleared/g, '')), 'no approval wording');
  const strings = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/\u2014/.test(strings), 'no em dashes in customer copy');
  assert.ok(!/Start the first step/.test(js), 'buttons say what she is about to do');
});

test('the road ahead is dated area milestones then opening day, never invented', () => {
  const g = build(emma()), list = C.ahead(g, 10);
  assert.ok(list.length >= 2);
  assert.equal(list[list.length - 1].kind, 'opening');
  assert.equal(list[list.length - 1].date, g.openingDate);
  const dates = list.map(x => x.date);
  assert.deepEqual(dates, [...dates].sort());
  list.filter(x => x.kind === 'area').forEach(x => {
    const a = g.areas.find(y => y.id === x.id);
    assert.equal(x.date, a.target);
    assert.ok(!a.done, 'a lit area is not ahead of her');
  });
  assert.equal(new Set(list.map(x => x.id)).size, list.length);
  assert.ok(C.ahead(g, 2).length <= 2);
});

test('the Practice shelf groups every choice by area without losing any', () => {
  const g = build(emma()), groups = C.shelfByArea(g);
  assert.equal(groups.reduce((n, x) => n + x.items.length, 0), C.shelf(g).length);
  assert.equal(new Set(groups.map(x => x.area)).size, groups.length);
  groups.forEach(x => assert.equal(x.settled, x.items.filter(s => s.state === 'chosen' || s.state === 'have').length));
});

test('the "start the example over" page clears only the example, never a real saved plan', () => {
  const page = readFileSync(new URL('../public/try.html', import.meta.url), 'utf8');
  assert.ok(page.includes("removeItem('mm-companion-sample-v2')"));
  assert.equal(page.includes('mm-launch-preview-v2'), false, 'her real plan is not named anywhere in it');
  assert.ok(page.includes("location.replace('/companion?sample=1')"));
  assert.ok(page.includes('name="robots" content="noindex"'));
});
