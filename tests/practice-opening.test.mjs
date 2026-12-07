/* Her actual opening day (engine 1.8.34, plan format 14, Build 136). The Finish Line (ChatGPT, Build 134) offers
   "Mark my practice open" once every step is resolved. The engine keeps the day she says she opened, apart from the
   date she planned for, which it never changes. The founder approved the saved field for the test site on December 7. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, begin, lockedMenu, finished } from './fixtures/connected-lib.mjs';

const done = () => finished(lockedMenu());
const DAY = '2027-03-15';

test('before she marks it: no opening day, the planned date, and ready only when every step is resolved', () => {
  const fresh = guide(begin()).practiceOpening;
  assert.deepEqual([fresh.openedOn, fresh.ready], ['', false]);
  const g = guide(done());
  assert.equal(g.roadmap.complete, true);
  assert.deepEqual(g.practiceOpening, { openedOn: '', target: g.openingDate, ready: true });
});

test('marking the practice open saves the day and leaves the planned date and everything else as it was', () => {
  const p = done(), q = G.markPracticeOpen(p, K, DAY);
  assert.deepEqual(guide(q).practiceOpening, { openedOn: DAY, target: p.openingDate, ready: true });
  assert.equal(q.openingDate, p.openingDate);
  assert.notEqual(q.openingDate, DAY);
  const rest = x => { const c = clone(x); delete c.ext; delete c.v; delete c.format; return c; };
  assert.deepEqual(rest(q), rest(p));
  assert.deepEqual(q.ext.candles, { openedOn: DAY });
  assert.deepEqual(guide(q).parts.errors, []);
});

test('the day survives a reload, can be changed, and can be taken back', () => {
  const q = G.markPracticeOpen(done(), K, DAY);
  assert.equal(guide(JSON.parse(JSON.stringify(q))).practiceOpening.openedOn, DAY);
  const later = G.markPracticeOpen(q, K, '2027-03-18');
  assert.equal(guide(later).practiceOpening.openedOn, '2027-03-18');
  const back = G.markPracticeOpen(later, K, '');
  assert.equal(guide(back).practiceOpening.openedOn, '');
  assert.ok(!(back.ext && back.ext.candles), 'nothing is kept once she takes it back');
});

test('a day that is not a date changes nothing', () => {
  const p = done();
  for (const bad of ['soon', '2027-13-40', 20270315, null, undefined, '03/15/2027']) {
    assert.equal(guide(G.markPracticeOpen(p, K, bad)).practiceOpening.openedOn, '', String(bad));
  }
  const q = G.markPracticeOpen(p, K, DAY);
  assert.equal(guide(G.markPracticeOpen(q, K, 'soon')).practiceOpening.openedOn, DAY, 'a bad value never wipes a saved day');
});

test('plan format 14: a plan reaches it only once she has marked her practice open, and goes back when she takes it back', () => {
  assert.equal(G.FORMAT, 14);
  const p = done(), level = x => G.shareable(x).format ?? G.shareable(x).v;
  const before = level(p), q = G.markPracticeOpen(p, K, DAY);
  assert.notEqual(before, 14);
  assert.equal(level(q), 14);
  assert.equal(level(G.markPracticeOpen(q, K, '')), before);
});

test('what leaves her device is the date alone', () => {
  const shared = G.shareable(G.markPracticeOpen(done(), K, DAY));
  assert.deepEqual(shared.ext.candles, { openedOn: DAY });
});

test('junk saved in the slice is dropped on the way in', () => {
  const p = G.markPracticeOpen(done(), K, DAY), raw = clone(p);
  raw.ext.candles = { openedOn: DAY, note: 'hello', openedBy: 'me' };
  const g = guide(raw);
  assert.equal(g.practiceOpening.openedOn, DAY);
  raw.ext.candles = { openedOn: 'someday' };
  assert.equal(guide(raw).practiceOpening.openedOn, '');
});

test('her opening day does not relight or unlight anything: the journey reads as before', () => {
  const p = done(), q = G.markPracticeOpen(p, K, DAY);
  assert.deepEqual(guide(q).homeJourney.chapters.map(c => c.state), guide(p).homeJourney.chapters.map(c => c.state));
  assert.equal(guide(q).money.monthly.total, guide(p).money.monthly.total);
  assert.equal(D < DAY, true);
});
