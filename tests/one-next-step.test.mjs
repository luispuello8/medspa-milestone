/* One next step for every screen (engine 1.8.33, Build 135). The founder, December 7: the main page is her guide, and
   every screen has to say one thing. guide.homeJourney.next is what comes next; each chapter that is not lit carries
   the same as `now`; G.journeyChapter gives a launch chapter's steps in the four groups a screen shows one at a
   time; guide.today.rows says when Today's three rows have nothing of hers to say. Nothing here is saved. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, input, guide, begin, vision, lockedMenu, finished } from './fixtures/connected-lib.mjs';

const next = (p, more) => guide(p, more).homeJourney.next;
/* The three planning chapters lit: vision saved, a menu that counts, numbers reviewed as they stand. */
function planned(p = lockedMenu()) {
  p = G.completeServiceVision(input(p), 'know'); p = G.setCapital(p, 5000);
  return G.reviewMoney(p, K, guide(p).money.review.rev, D);
}
const WORDS = K.connect.candleFocus;

test('day one: the next step is Services, in the candle card\'s own words', () => {
  const n = next(begin());
  assert.deepEqual([n.chapter, n.n, n.label, n.kind, n.state, n.step], ['services', '01', 'Services', 'plan', 'unlit', '']);
  assert.equal(n.kicker, 'Candle 01 · Services');
  assert.deepEqual([n.title, n.text, n.cta], [WORDS.next.services.start.title, WORDS.next.services.start.text, WORDS.next.services.start.cta]);
});

test('a vision she started asks her to finish it; a saved vision moves the next step to My Menu, then Money', () => {
  let started = G.setApproaches(G.setIntent(begin(), K, 'skin', 'open', D), K, 'skin', ['hands-on'], D);
  assert.deepEqual([next(started).chapter, next(started).title], ['services', WORDS.next.services.complete.title]);
  const done = vision();
  assert.deepEqual([next(done).chapter, next(done).kind, next(done).cta], ['menu', 'plan', WORDS.next.menu.start.cta]);
  const priced = lockedMenu();
  assert.deepEqual([next(priced).chapter, next(priced).kind], ['money', 'plan']);
  assert.equal(next(priced).kicker, 'Candle 03 · Money');
});

test('with planning lit, the next step is a real launch step she can open now', () => {
  const g = guide(planned()), n = g.homeJourney.next;
  assert.deepEqual([n.chapter, n.kind, n.n], ['business', 'launch', '04']);
  const step = g.roadmap.items.find(i => i.id === n.step);
  assert.ok(step, 'the step is on her roadmap');
  assert.deepEqual([step.tile, step.state, (step.waitsOn || []).length], ['business', 'open', 0]);
  assert.deepEqual([n.title, n.cta], [step.title, 'Open this step']);
  assert.equal(n.text, step.whyFirst || step.why || '');
});

test('every chapter that is not lit says what to do in it now; a lit chapter says nothing', () => {
  const g = guide(planned()), chapters = g.homeJourney.chapters;
  chapters.filter(c => c.state === 'lit').forEach(c => assert.equal(c.now, null, c.id));
  chapters.filter(c => c.state !== 'lit').forEach(c => {
    assert.ok(c.now && c.now.title && c.now.cta, c.id + ' has a next step');
    assert.equal(g.roadmap.items.find(i => i.id === c.now.step).tile, c.id);
  });
  // The Journey's own chapter reading carries the same step, so a tapped candle and Today agree.
  const at = g.homeJourney.next;
  assert.deepEqual(G.journeyChapter(g, at.chapter).now, { title: at.title, text: at.text, cta: at.cta, step: at.step });
});

test('a ready step comes before one she is waiting on, and before one that needs an earlier step', () => {
  let p = planned();
  const g0 = guide(p), vendors = () => guide(p).homeJourney.chapters.find(c => c.id === 'vendors');
  const first = g0.roadmap.items.find(i => i.id === vendors().now.step);
  assert.deepEqual([first.state, (first.waitsOn || []).length], ['open', 0]);
  // Every step in a chapter is in exactly one group, and a later step names the step it waits for.
  for (const id of ['business', 'space', 'vendors', 'digital']) {
    const c = G.journeyChapter(g0, id), all = [].concat(c.steps.ready, c.steps.waiting, c.steps.later, c.steps.done);
    const mine = g0.roadmap.items.filter(i => i.tile === id);
    assert.deepEqual(all.map(s => s.id).sort(), mine.map(i => i.id).sort(), id);
    c.steps.later.forEach(s => assert.ok(mine.concat(g0.roadmap.items).some(i => i.title === s.after), id + ': "' + s.title + '" names what it waits for'));
    c.steps.ready.forEach(s => assert.equal(s.after, ''));
  }
});

test('finishing a step moves the chapter\'s next step on, and never names a finished step', () => {
  let p = planned();
  const before = guide(p).homeJourney.next;
  const item = guide(p).roadmap.items.find(i => i.id === before.step);
  p = item.kind === 'decision' ? G.choose(p, K, item.id, K.decisions.find(d => d.id === item.id).options[0].id, D) : G.setStep(p, K, item.id, true, D);
  const after = guide(p).homeJourney.next;
  assert.equal(after.chapter, 'business');
  assert.notEqual(after.step, before.step);
  assert.ok(G.journeyChapter(guide(p), 'business').steps.done.some(s => s.id === before.step));
});

test('all seven lit: the next step is her Blueprint', () => {
  const g = guide(planned(finished(lockedMenu())));
  assert.equal(g.homeJourney.lit, 7);
  assert.ok(g.homeJourney.chapters.every(c => c.now === null));
  assert.deepEqual([g.homeJourney.next.kind, g.homeJourney.next.chapter, g.homeJourney.next.cta], ['done', '', 'Preview my Blueprint']);
});

test('the all-lit words and the step button come from the guide and follow the copy rules', () => {
  const j = WORDS.journey, said = [j.stepCta, j.done.kicker, j.done.title, j.done.text, j.done.cta, K.connect.today.rowsNote];
  said.forEach(s => { assert.ok(s && s.length, 'present'); assert.ok(!/—|\bmust\b|\brequired\b|compliant|certified|approved/i.test(s), s); });
  assert.equal(j.done.kicker, 'All seven candles are lit');
});

test('Today\'s three rows stay quiet until one of them has something of hers to say', () => {
  const rows = (p, more) => guide(p, more).today.rows;
  assert.deepEqual(rows(begin()), { quiet: true, note: K.connect.today.rowsNote });
  assert.equal(rows(vision()).quiet, true);                                  // a vision alone: nothing ordered, owned or priced
  assert.deepEqual(rows(begin(), { answers: A({ owned: ['linens'] }) }), { quiet: false, note: '' });   // she owns something for the room
  assert.deepEqual(rows(lockedMenu()), { quiet: false, note: '' });          // a menu that counts opens Service Safety
  const ordered = G.setBuy(vision(), K, 'skincare', { status: 'ordered', product: 'MMV-036', orderedOn: D, eta: G.addDays(D, 3) }, D);
  assert.equal(rows(ordered).quiet, false);                                  // an order on its way
  // The Service Safety row's line fits a phone while no treatment is priced yet.
  assert.equal(guide(vision()).today.shortcuts.safety.text, 'Opens once a treatment is priced');
});

test('nothing new is saved: the plan format and her saved plan are as they were', () => {
  assert.equal(G.FORMAT, 15);
  const p = planned(), before = JSON.stringify(p);
  guide(p); G.journeyChapter(guide(p), 'space');
  assert.equal(JSON.stringify(p), before);
});
