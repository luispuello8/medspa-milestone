// Build 347 (test site only): the founder's approved Companion design of December 29, 2026.
// The 47 lessons are kept and sorted into 12 modules. A module has one candle. Module 2 has the first milestone
// screen, "Where could you start?". These tests hold the rules that keep it honest:
//   - every lesson is in exactly one module, by the curriculum map (page 16 of the 90-day curriculum);
//   - a candle is read from her saved work, never counted, so it cannot be lit twice;
//   - Module 2's idea is a tap and her own question is a word: nothing new is kept in her plan, her question
//     stays on her device, and her plan's own room decision is never touched.
// The screens themselves are walked in tests/browser/companion-modules-347.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../public/companion/program-data.js';
import { G, K, D as TODAY, begin, guide } from './fixtures/connected-lib.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const screens = read('companion/program.js'), look = read('companion/program.css'), shell = read('companion.html');
const MAP = { 1: [1, 2, 3, 4], 2: [5, 6, 7], 3: [8, 9, 10, 11, 14], 4: [12, 13, 15], 5: [16, 17, 18, 19, 20, 21, 22], 6: [23, 24, 25, 26],
  7: [27, 28, 29, 30], 8: [31, 32, 33, 34], 9: [35, 36], 10: [37, 38], 11: [39, 40, 41, 42, 44], 12: [43, 45, 46], 13: [47] };

test('the 47 lessons sit in 12 modules and a review, by the curriculum map', () => {
  assert.equal(DATA.MODULES.length, 13);
  DATA.MODULES.forEach((m, i) => { assert.equal(m.n, i + 1); assert.deepEqual(m.lessons, MAP[m.n], 'module ' + m.n); });
  const all = DATA.MODULES.flatMap(m => m.lessons).sort((a, b) => a - b);
  assert.deepEqual(all, Array.from({ length: 47 }, (_, i) => i + 1), 'every lesson once, none left out');
  assert.equal(DATA.TOTAL, 47);
  assert.deepEqual(DATA.MODULES.map(m => m.name), ['Discover yourself', 'Define your business', 'Build your brand', 'Establish your presence', 'Find your voice',
    'Design your services', 'Know your numbers', 'Make it official', 'Find your space', 'Build your suite', 'Get ready for clients', 'Prepare to launch', 'Your milestone']);
  // Every lesson that plays keeps its place, its number and its words.
  Object.keys(DATA.PLAY).forEach(n => assert.ok(DATA.MODULES.some(m => m.lessons.includes(+n)), 'lesson ' + n));
  assert.equal(Object.keys(DATA.LESSONS).length, 42);
});

test('Module 2 has the first milestone screen; the others light their candle from their lessons', () => {
  assert.deepEqual(DATA.MODULES.filter(m => m.made).map(m => m.n), [2]);
  assert.match(screens, /function modDone\(m\) \{ return m\.made \? msSaved\(m\) : modPlays\(m\)\.length > 0 && !modLeft\(m\)\.length; \}/);
  // A candle is read from what she saved. Nothing counts candles, so nothing can count one twice.
  assert.match(screens, /function lit\(\) \{ return D\.MODULES\.filter\(function \(m\) \{ return m\.n <= 12 && modDone\(m\); \}\); \}/);
  assert.ok(!/candles?\s*(\+\+|\+= ?1)/.test(screens));
  // The review of Days 85 to 90 has no candle, and a module with nothing to do yet is never "up next".
  assert.match(screens, /function upNext\(\) \{ return D\.MODULES\.find\(function \(m\) \{ return m\.n <= 12 && modCan\(m\) && !modDone\(m\); \}\) \|\| mod\(13\); \}/);
});

test('Module 2: three ideas, each with a question for the owner, in plain words', () => {
  const o = DATA.START.opts;
  assert.deepEqual(o.map(x => x[0]), ['Share a room', 'Rent my own room', 'I’m still deciding']);
  assert.deepEqual(o.map(x => x[1]), ['Ask about renting by the day.', 'Compare the full monthly cost.', 'Save both to compare.']);
  assert.deepEqual(o.map(x => x[2]), ['Could I rent just the days I need?', 'What would I pay each month, including fees?', 'What would each room cost for the same days?']);
  assert.equal(o[2][3], 'Shared room or private suite');
  assert.deepEqual(DATA.PICKS.start, o.map(x => x[0])); assert.deepEqual(DATA.PICKS.startd, DATA.PICKS.start);
  const words = JSON.stringify([DATA.MODULES, DATA.START]);
  assert.ok(!/—|\bmust\b|\brequired\b/i.test(words), 'no long dash, and nothing she "must" do');
});

test('her idea is a tap and her question is a word: nothing new is kept, and her question stays on her device', () => {
  const plan = G.setProgram(begin(), K, { startedOn: TODAY, picks: { start: 2 }, words: { ownerq: 'Is Saturday open, and what would it cost?' } });
  const p = guide(plan).program;
  assert.equal(p.picks.start, 2); assert.equal(p.words.ownerq, 'Is Saturday open, and what would it cost?');
  const online = JSON.stringify(G.shareable(plan));
  assert.match(online, /"start":2/); assert.ok(!/Saturday/.test(online), 'what she typed is not in her online copy');
  // Set aside, then saved: one tap replaces the other.
  assert.deepEqual(guide(G.setProgram(begin(), K, { picks: { startd: 0 } })).program.picks, { startd: 0 });
  // The screen writes her program only: it never chooses for her plan's own room decision.
  const from = screens.indexOf('  function modMile(n, same) {'), to = screens.indexOf('  function coach(k) {');
  assert.ok(from > 0 && to > from);
  assert.ok(!/G\.choose|spaceDec\(|host\.change|\.change\(/.test(screens.slice(from, to)), 'the milestone and its candle write nothing to her plan but her program');
  const taps = screens.slice(screens.indexOf("    'ms-pick':"), screens.indexOf("    coach: function"));
  assert.match(taps, /'ms-save': function \(\) \{ var s = S\(\), was = msWas; s\.ans\.start = D\.PICKS\.start\[msAt\]; delete s\.ans\.startd; keep\(\); won\(2, was \? 'edit' : 'new'\); \}/);
  assert.match(taps, /'ms-later': function \(\) \{ S\(\)\.ans\.startd = D\.PICKS\.startd\[msAt\]; keep\(\); closeTo\('path'\); \}/);
  assert.ok(!/choose\(/.test(taps));
});

test('the screens call the 47 lessons, and the 12 modules', () => {
  assert.match(screens, /<p class="bp-k">Lesson ' \+ pad\(l\.n\) \+ ' of ' \+ D\.TOTAL/);
  assert.ok(!/Module ' \+ pad\(l\.n\)/.test(screens));
  assert.match(screens, /90 days\. 12 modules\. ' \+ D\.TOTAL \+ ' small lessons\./);
  assert.match(screens, /' of 12 done<\/b>/); assert.match(screens, /See all 12 modules/); assert.match(screens, /What you’ve saved/);
  assert.match(screens, /'Module ' \+ pad\(n\) \+ ' complete'/); assert.match(screens, /Pause here · See My Path/); assert.match(screens, /Review or edit/);
  // My Path keeps what was there before: every lesson row, the check-ins, the checkpoints and her confidence.
  ['data-bp="checkin"', 'data-bp="coach"', 'My confidence', 'How your confidence grows', 'Nothing is locked.'].forEach(x => assert.ok(screens.includes(x), x));
});

test('the candle glows once, softly, and not at all for someone who asked for less motion', () => {
  assert.match(look, /\.bp-won\.is-new \.bp-won-art i \{ animation: bp-glow 2\.6s ease-out 1 both; \}/);
  assert.match(look, /@media \(prefers-reduced-motion: reduce\) \{ \.bp-won\.is-new \.bp-won-art i \{ animation: none; \} \}/);
  assert.match(screens, /'<div class="bp-won' \+ \(how === 'new' \? ' is-new' : ''\) \+ '">'/, 'only a module she just finished glows');
});

test('the page loads this build of the program', () => {
  const v = /program\.js\?v=(\d+)/.exec(shell)[1]; assert.ok(+v >= 347);
  ['program.css?v=' + v, 'program-data.js?v=' + v, 'program.js?v=' + v].forEach(x => assert.ok(shell.includes(x), x));
});

test('no screen helper is declared twice: a second one with the same name silently replaces the first', () => {
  // Build 347 nearly shipped a startAt() and a milestone() beside the ones older lessons already use.
  const seen = {}, twice = [];
  for (const m of screens.matchAll(/^  function (\w+)\(/gm)) { if (seen[m[1]]) twice.push(m[1]); seen[m[1]] = true; }
  assert.deepEqual(twice, []);
  assert.ok(seen.startAt && seen.roomIdea && seen.milestone && seen.modMile);
  // Nor does one share its name with a value the screens keep (ideaAt is lesson 14's, so Module 2 uses roomIdea).
  const kept = Object.keys(seen).filter(n => new RegExp('^  var [^\\n]*?[ ,]' + n + ' *(=|,|;)', 'm').test(screens));
  assert.deepEqual(kept, []);
});
