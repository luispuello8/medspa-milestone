/* Her 90-day program in her plan (engine 1.8.63, plan format 20, Build 304). "Before you're ready" used to keep her
   place in a note beside her plan, on one phone. The `program` part keeps it in her plan (`plan.ext.program`), so it
   follows her. The founder approved this for the test site on December 28, 2026.
   What is checked here: only what fits is kept, what she typed never leaves her device, the day is counted from the
   day she began, and nothing about her money, her road or her menu moves. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, begin, lockedMenu } from './fixtures/connected-lib.mjs';

const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser';
const HERS = () => ({
  startedOn: '2026-11-30',
  picks: { pull: 3, who: 1, 'q.cam': 1, 'q.time': 0 },
  done: ['intro', 'why'],
  chal: { intro: { state: 'done', mode: 'voice', on: '2026-11-30' }, why: { state: 'later' } },
  use: { cleanser: { mode: 'one', ml: 5 }, exfoliant: { mode: 'both' } },
  checkins: [{ day: 30, on: '2026-12-01', picks: { pro: 2, cam: 1 } }],
  posts: { why: { tone: 1, aud: 0, lines: ['I am a nurse.', 'I want my own room.', ''], cap: 'My why.\n\nMore soon.' } },
  words: { det: 'My aunt had a salon.', mail: 'Hello,\nI have a question.' },
  vals: { [CLEANSER]: { p: 33 }, 'my:1': { z: 200, u: 'ml' } }
});
const rest = x => { const c = clone(x); if (c.ext) { delete c.ext.program; if (!Object.keys(c.ext).length) delete c.ext; } delete c.v; delete c.format; return c; };

test('before she begins: an empty program, day 0, and nothing in her plan', () => {
  const p = begin(), g = guide(p);
  assert.deepEqual(g.program, { started: false, startedOn: '', day: 0, picks: {}, done: [], chal: {}, use: {}, checkins: [], posts: {}, words: {}, vals: {} });
  assert.ok(!(p.ext && p.ext.program));
  assert.deepEqual(g.parts.errors, []);
});

test('her program is kept as she gave it, survives a reload, and nothing else in her plan changes', () => {
  const p = lockedMenu(), q = G.setProgram(p, K, HERS());
  assert.deepEqual(q.ext.program, HERS());
  assert.deepEqual(rest(q), rest(p), 'her menu, her money and her road are as they were');
  const g = guide(q), back = guide(JSON.parse(JSON.stringify(q)));
  assert.deepEqual(g.program, { started: true, day: 4, ...HERS() });
  assert.deepEqual(back.program, g.program);
  assert.deepEqual(g.parts.errors, []);
  // The rest of the guide reads the same with and without it.
  const without = guide(p), drop = x => { const c = clone(x); delete c.program; delete c.format; delete c.newerPlan; return c; };
  assert.deepEqual(drop(g), drop(without), 'no number, task or date moves');
});

test('the day is counted from the day she began, never below 1, and keeps going past 90', () => {
  const on = day => guide(G.setProgram(begin(), K, { startedOn: day })).program.day;
  assert.equal(on(D), 1, 'the day she begins is day 1');
  assert.equal(on(G.addDays(D, -1)), 2);
  assert.equal(on(G.addDays(D, -89)), 90);
  assert.equal(on(G.addDays(D, -120)), 121, 'the program never ends her');
  assert.equal(on(G.addDays(D, 3)), 1, 'a clock that ran ahead does not give day 0 or less');
  assert.equal(guide(G.setProgram(begin(), K, { picks: { pull: 1 } })).program.day, 0, 'answers before she begins: no day yet');
});

test('only what fits is kept: keys, positions, known words and real dates', () => {
  const q = G.setProgram(begin(), K, {
    startedOn: 'last week',
    picks: { pull: 3, 'Bad Key': 1, who: '1', far: 64, neg: -1, half: 1.5, 'q.cam': 0, '<b>': 2 },
    done: ['intro', 'intro', 'WHY', 7, 'a-very-long-module-name-here', 'why'],
    chal: { intro: { state: 'done', mode: 'film', on: '2026-12-01' }, why: { state: 'done', mode: 'video', on: 'soon' }, time: { state: 'done', mode: 'photo', on: '2026-12-02', note: 'mine' }, lic: { state: 'maybe' }, ein: { state: 'later', on: '2026-12-02' } },
    use: { cleanser: { mode: 'either', ml: 5 }, toner: { mode: 'both', ml: 0 }, mask: { mode: 'one', ml: 61 }, serum: { ml: 2.26 }, 'Bad': { mode: 'one' } },
    checkins: [{ day: 30, on: '2026-12-01', picks: { pro: 1 } }, { day: 45, on: '2026-12-02', picks: {} }, { day: 30, on: '2026-12-03', picks: { pro: 2, x: 'y' } }, { day: 60, on: 'no', picks: {} }, 'x'],
    posts: { why: { tone: 9, aud: 1, lines: ['<script>one</script>', 2, '  two  '], cap: 7 }, 'Bad Id': { tone: 0 }, ein: {} },
    words: { det: '  a\u0000b <i>c</i>\r\n\r\n\r\n\r\nd  ', 'Bad Key': 'x', none: '   ', num: 4 },
    vals: { [CLEANSER]: { p: 33.129, z: -1 }, 'my:1': { z: 6.789 }, 'my:0': { p: 5 }, 'javascript:x': { p: 1 }, 'my:2': { p: 'ten' }, 'my:3': { p: 0, z: 0, u: 'gal' } },
    secret: 'not a field'
  });
  assert.deepEqual(q.ext.program, {
    picks: { pull: 3, 'q.cam': 0 },
    done: ['intro', 'why'],
    chal: { time: { state: 'done', mode: 'photo', on: '2026-12-02' }, ein: { state: 'later' } },
    use: { cleanser: { ml: 5 }, toner: { mode: 'both' }, mask: { mode: 'one' }, serum: { ml: 2.3 } },
    checkins: [{ day: 30, on: '2026-12-03', picks: { pro: 2 } }],
    posts: { why: { aud: 1, lines: ['script one /script', '', 'two'] }, ein: {} },
    words: { det: 'a b i c /i\n\nd' },
    vals: { [CLEANSER]: { p: 33.13 }, 'my:1': { z: 6.79, u: 'oz' }, 'my:3': { p: 0, z: 0, u: 'oz' } }
  });
  assert.doesNotMatch(JSON.stringify(q.ext.program), /[<>]|secret|javascript/);
});

test('one check-in for each of the three days, in order, and the last one she gave wins', () => {
  const q = G.setProgram(begin(), K, { checkins: [{ day: 90, on: '2027-03-01', picks: { pro: 3 } }, { day: 30, on: '2026-12-30', picks: { pro: 1 } }, { day: 30, on: '2026-12-31', picks: { pro: 2 } }] });
  assert.deepEqual(q.ext.program.checkins, [{ day: 30, on: '2026-12-31', picks: { pro: 2 } }, { day: 90, on: '2027-03-01', picks: { pro: 3 } }]);
});

test('there are limits: a long list or a long text is cut, never refused', () => {
  const many = {}; for (let i = 0; i < 200; i++) many['k' + i] = 1;
  const q = G.setProgram(begin(), K, { picks: many, done: Array.from({ length: 100 }, (_, i) => 'm' + i), words: { det: 'x'.repeat(5000) },
    posts: { why: { lines: Array.from({ length: 30 }, () => 'y'.repeat(900)) } } });
  const s = q.ext.program;
  assert.deepEqual([Object.keys(s.picks).length, s.done.length, s.words.det.length, s.posts.why.lines.length, s.posts.why.lines[0].length], [96, 64, 2400, 10, 400]);
});

test('a write that makes no sense changes nothing, and an empty one takes her program away', () => {
  const q = G.setProgram(lockedMenu(), K, HERS());
  for (const bad of [null, undefined, 7, 'x', [], [HERS()], true]) assert.deepEqual(G.setProgram(q, K, bad), q, JSON.stringify(bad));
  const none = G.setProgram(q, K, {});
  assert.ok(!(none.ext && none.ext.program), 'nothing is kept once it is empty');
  assert.deepEqual(rest(none), rest(q));
  // A write replaces: what she took back is gone, it is not merged with what was there.
  assert.deepEqual(G.setProgram(q, K, { startedOn: '2026-11-30', done: ['intro'] }).ext.program, { startedOn: '2026-11-30', done: ['intro'] });
});

test('a damaged slice keeps only what fits, and the guide still builds', () => {
  const p = lockedMenu();
  p.ext = Object.assign({}, p.ext, { program: { startedOn: '2026-12-01', picks: 'all', done: { a: 1 }, chal: ['x'], posts: 'none', words: ['a'], vals: 4, note: '<img src=x onerror=1>' } });
  assert.deepEqual(G.normalize(p).ext.program, { startedOn: '2026-12-01' });
  const g = guide(p);
  assert.deepEqual([g.parts.errors, g.program.day, g.program.done], [[], 3, []]);
  p.ext.program = 'gone';
  assert.ok(!(G.normalize(p).ext || {}).program);
  assert.deepEqual(guide(p).parts.errors, []);
});

test('what she typed stays on her device: the copy that leaves holds taps, days and marks only', () => {
  const q = G.setProgram(lockedMenu(), K, HERS()), out = G.shareable(q);
  assert.deepEqual(out.ext.program, {
    startedOn: '2026-11-30',
    picks: { pull: 3, who: 1, 'q.cam': 1, 'q.time': 0 },
    done: ['intro', 'why'],
    chal: { intro: { state: 'done', mode: 'voice', on: '2026-11-30' }, why: { state: 'later' } },
    use: { cleanser: { mode: 'one', ml: 5 }, exfoliant: { mode: 'both' } },
    checkins: [{ day: 30, on: '2026-12-01', picks: { pro: 2, cam: 1 } }],
    posts: { why: { tone: 1, aud: 0 } }
  });
  assert.doesNotMatch(JSON.stringify(out.ext.program), /nurse|aunt|question|My why|words|vals|lines|cap/);
  assert.deepEqual(q.ext.program, HERS(), 'making the copy does not change her plan');
  // Every value that leaves is a key, a whole number, a date or one of a few known words.
  const leaves = [];
  (function walk(v) { if (v && typeof v === 'object') Object.values(v).forEach(walk); else leaves.push(v); })(out.ext.program);
  leaves.forEach(v => assert.ok(typeof v === 'number' || /^\d{4}-\d\d-\d\d$/.test(v) || /^[a-z]{3,6}$/.test(v), String(v)));
});

test('plan format 20: a plan is level 20 only while it holds her program, and every other plan keeps its level', () => {
  assert.equal(G.FORMAT, 20);
  assert.equal(G.VERSION, '1.8.63');
  const p = lockedMenu();
  assert.ok(p.v < 20, 'a plan without a program keeps its level');
  const q = G.setProgram(p, K, { startedOn: D });
  assert.equal(q.v, 20);
  assert.equal(G.setProgram(q, K, {}).v, p.v, 'and goes back when it is empty');
  assert.deepEqual(G.normalize(clone(q)), q, 'saving and reopening is the same plan');
  assert.equal(guide(q).newerPlan, false);
});
