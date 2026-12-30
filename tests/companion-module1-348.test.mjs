// Build 348 (test site only): the founder's review of Module 1 on December 29, 2026. Three fixes:
//   1. Lesson 03's strengths card is private first. A post from it is her choice, never a step she has to pass.
//   2. Lesson 04's weekly time is hers: a day, a start time and her own length (5 to 180 minutes), not a fixed 20.
//   3. The candle screen says what is saved, and counts the challenges she set aside as still open.
// Nothing new is kept in her plan: the length is a tap (a pick), the time she protects is a word that stays on
// her device. The screens themselves are walked in tests/browser/companion-module1-348.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../public/companion/program-data.js';
import { G, K, D as TODAY, begin, guide } from './fixtures/connected-lib.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const screens = read('companion/program.js'), words = read('companion/program-data.js'), look = read('companion/program.css'), shell = read('companion.html');
const cut = (from, to) => { const a = screens.indexOf(from), b = screens.indexOf(to, a + 1); assert.ok(a > 0 && b > a, from); return screens.slice(a, b); };

test('her length is a tap: 5 to 180 minutes in fives, added at the end of the pick lists', () => {
  assert.equal(DATA.LENS.length, 36);
  assert.deepEqual(DATA.LENS.slice(0, 3), ['5 min', '10 min', '15 min']); assert.equal(DATA.LENS[35], '180 min');
  DATA.LENS.forEach((x, i) => assert.equal(x, (i + 1) * 5 + ' min'));
  assert.equal(DATA.PICKS.len, DATA.LENS);
  assert.ok(DATA.LENS.length <= 64, 'a pick position fits what the plan keeps');
  assert.equal(Object.keys(DATA.PICKS).pop(), 'len', 'the new list is the last one: no older position moves');
});

test('nothing new is kept: the length is a pick, and the time she protects stays on her device', () => {
  const plan = G.setProgram(begin(), K, { startedOn: TODAY, picks: { day: 0, len: 14 }, words: { clock: '19:30', protect: 'Sunday breakfast with my kids.' } });
  const p = guide(plan).program;
  assert.equal(p.picks.len, 14); assert.equal(DATA.PICKS.len[p.picks.len], '75 min');
  assert.equal(p.words.protect, 'Sunday breakfast with my kids.');
  const online = JSON.stringify(G.shareable(plan));
  assert.match(online, /"len":14/); assert.ok(!/breakfast|19:30/.test(online), 'what she typed is not in her online copy');
});

test('Lesson 04 is one screen, and no screen tells her 20 minutes', () => {
  assert.deepEqual(DATA.FLOW.time, ['hook', 'held', 'chal']);
  assert.equal(DATA.LESSONS.time.t, 'Make time your way'); assert.equal(DATA.LESSONS.time.n, 4);
  assert.ok(!/20 minutes|my-20-minutes|PT20M/.test(screens + words));
  const held = cut('    held: function (back, same) {', '    /* Lesson 05: the question for her board. */');
  ['data-bp="t-day"', 'id="bp-clock"', 'data-bp="t-len"', 'data-bp="t-set"', 'id="bp-protect"', 'planCard()', 'heldFoot()'].forEach(x => assert.ok(held.includes(x), x));
  assert.ok(held.includes('[1, 2, 3, 4, 5, 6, 0]'), 'Monday first, Sunday last, as on the approved screen');
  assert.ok(held.includes("if (!a.len) a.len = n + ' min';"), 'the length she sees is the length that is kept, also when she never touches it');
  // The calendar file carries her length, and waits for a day.
  assert.ok(screens.includes("'DURATION:PT' + lenOf() + 'M'") && screens.includes("'SUMMARY:My business time'") && screens.includes("'my-business-time.ics'"));
  assert.ok(screens.includes("if (D.DAYS.indexOf(S().ans.day) < 0) return H().toast('Tap a day first.');"));
  // Her plan cannot be saved before she taps a day.
  assert.ok(screens.includes("btn('Save my weekly plan', 'data-bp=\"next\"', D.DAYS.indexOf(S().ans.day) < 0)"));
});

test('the clock words are right: a span, a short span, and a length in hours and minutes', () => {
  const part = cut('  function clock12(mins) {', '  function planCard() {');
  const { timeSpan, lenWords } = new Function(part + '\n  return { timeSpan: timeSpan, lenWords: lenWords };')();
  assert.equal(timeSpan('19:30', 75), '7:30 PM to 8:45 PM');
  assert.equal(timeSpan('19:30', 75, true), '7:30 to 8:45 PM');
  assert.equal(timeSpan('11:30', 60, true), '11:30 AM to 12:30 PM');
  assert.equal(timeSpan('23:30', 60), '11:30 PM to 12:30 AM');
  assert.equal(timeSpan('06:00', 15, true), '6:00 to 6:15 AM');
  assert.equal(timeSpan('', 30), '7:30 PM to 8:00 PM', 'no time yet reads as after dinner');
  assert.deepEqual([5, 20, 60, 75, 120, 180].map(lenWords), ['5 minutes', '20 minutes', '1 hour', '1 hour 15 minutes', '2 hours', '3 hours']);
});

test('a founder who set her time before this build keeps the 20 minutes she was told', () => {
  const lenOf = cut('  function lenOf() {', '  function clockOf() {');
  assert.match(lenOf, /S\(\)\.done\.indexOf\('time'\) >= 0 \? 20 : 30/);
  assert.match(lenOf, /n >= 5 && n <= 180 \? n :/);
});

test('Lesson 03 keeps her card private first: the post, and its "when to post" page, are her choice', () => {
  assert.deepEqual(DATA.FLOW.self, ['hook', 'g1', 'g2', 'g3', 'mine', 'post', 'f1', 'chal', 'when'], 'the post is still there for the founder who wants it');
  assert.ok(screens.includes("!(noPost && cur === 'self' && (name === 'post' || name === 'when'))"));
  const mine = cut('    mine: function (back) {', '    f1: function (back) {');
  assert.ok(mine.includes('<p class="bp-private">Private reflection</p>'));
  assert.ok(mine.includes("btn('Keep it in my plan', 'data-bp=\"self-keep\"') + link('Create an optional post', 'data-bp=\"self-post\"')"));
  assert.ok(!mine.includes('Make it a post'));
  assert.ok(screens.includes("'self-keep': function () { noPost = true; next(); },") && screens.includes("'self-post': function () { noPost = false; next(); },"));
  // Each lesson starts with the choice open again.
  assert.match(cut('  function lesson(id, sameLayer) {', '  function step(back) {'), /noPost = false; tCustom = false;/);
});

test('the candle screen counts a challenge set aside as open, never as done', () => {
  const row = cut('  function chalRow(m) {', '  function headline(m) {');
  assert.ok(row.includes('ids.filter(chalDone).length'), 'done means done: "later" is not counted');
  assert.ok(row.includes("m.made ? [] :"), 'a module with its own milestone screen is left as it is');
  ['Optional challenges', 'saved for later', 'still open', 'Every challenge in this module is done.'].forEach(x => assert.ok(row.includes(x), x));
  const won = cut('  function won(n, how) {', '  function modGo(n) {');
  assert.ok(won.includes("chalRow(m) + '<p class=\"bp-won-after\">"));
  assert.ok(won.includes("how === 'new' && count === 1 && !m.made ? 'Your first <em>candle is lit.</em>' : headline(m)"));
  assert.ok(won.includes(' lessons done'));
  const rows = cut('  function savedRows(m) {', '  function chalRow(m) {');
  assert.ok(rows.includes('if (m.n !== 1) return out;'), 'only Module 1 has its own rows for now');
  ['My reason', 'My next step', 'My weekly plan'].forEach(x => assert.ok(rows.includes(x), x));
});

test('the new words are plain: no long dash, and nothing she "must" do', () => {
  const said = ['Private reflection', 'Saved in your plan. You decide what to share.', 'Keep it in my plan', 'Create an optional post', 'Pick a weekly time to work on your business. You can change it anytime.',
    'Choose a day', 'Start time', 'Length in minutes', 'Custom', 'Tap a day to start.', 'Business planning', 'Time I’m protecting', 'A family time you keep. Only you see it.', 'Save my weekly plan',
    'Save and add to calendar', 'Tap a day first.', 'Optional challenges', 'Every challenge in this module is done.', 'My reason', 'My next step', 'My weekly plan'];
  said.forEach(x => { assert.ok(screens.includes(x), x); assert.ok(!/—|\bmust\b|\brequired\b/i.test(x), x); });
  ['Make time your way', 'Pick a day, a start time and how long. We’ll make the calendar event.', 'Your business time is on {day}. Get your week ready then.', 'Every {day}, at the start of my business time.']
    .forEach(x => { assert.ok(words.includes(x), x); assert.ok(!/—|\bmust\b|\brequired\b/i.test(x), x); });
});

test('the page loads this build, and the new styles are there', () => {
  const v = /program\.js\?v=(\d+)/.exec(shell)[1];
  assert.ok(+v >= 348);
  ['.bp-private', '.bp-days', '.bp-pair', '.bp-lenbox', '.bp-plan', '.bp-won-sub', '.bp-won-row', '.bp-won-chal'].forEach(x => assert.ok(look.includes(x + ' '), x));
});
