/* The seven-chapter reading of Today (guide.homeJourney) and her Money review while a finished menu is open, on the
   real engine. Written during Claude's review of Build 87 (engine 1.8.5); the rules the founder settled on
   December 4 are engine 1.8.6. A test that names a register number (docs/engine-register.md) is the proof of that
   entry: E-56 (Money keeps its light while her menu is open), E-57 (an ember for any scheduled week), E-58 (a first
   menu is never a review), E-59 (seven of seven and what her Blueprint still has open). Build 154 (engine 1.8.43)
   removed the lock: nothing pauses Money now, and a change to her menu asks for one review at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, MONDAY, A, clone, input, guide, begin, menu, lockedMenu, finished } from './fixtures/connected-lib.mjs';

const NEXT_WEEK = G.addDays(MONDAY, 7), LAST_WEEK = G.addDays(MONDAY, -7);
const J = (p, more) => guide(p, more).homeJourney;
const chapter = (p, id, more) => J(p, more).chapters.find(c => c.id === id);
const receipts = p => guide(p).money.verified.receipts.map(r => r.expense + '=' + r.amount);
/* The three planning chapters lit: vision saved, a menu that counts, numbers reviewed as they stand. */
function planned(p = lockedMenu()) {
  p = G.completeServiceVision(input(p), 'know'); p = G.setCapital(p, 5000);
  return G.reviewMoney(p, K, guide(p).money.review.rev, D);
}
const resolve = (p, i) => i.kind === 'step' ? G.setStep(p, K, i.id, true, D) : i.kind === 'decision' ? G.choose(p, K, i.id, K.decisions.find(d => d.id === i.id).options[0].id, D) : G.setComply(p, K, i.id, 'onfile');

test('seven chapters in order: three planning chapters, then her four launch tiles', () => {
  const j = J(begin());
  assert.deepEqual(j.chapters.map(c => c.id), ['services', 'menu', 'money', 'business', 'space', 'vendors', 'digital']);   // Build 121: 06 Vendors & Backbar, 07 Booking & Opening; the ids are the identity
  assert.deepEqual(guide(begin()).tiles.map(t => t.label), ['Business & Insurance', 'Space & Room', 'Vendors & Backbar', 'Booking & Opening']);
  assert.deepEqual(j.chapters.map(c => c.n), ['01', '02', '03', '04', '05', '06', '07']);
  assert.deepEqual(j.chapters.map(c => c.state), Array(7).fill('unlit'));
  assert.deepEqual([j.lit, j.planningComplete, j.suggested, j.review], [0, false, 'services', []]);
  // The launch chapters are her tiles, and every roadmap item belongs to one of them.
  const g = guide(begin());
  assert.deepEqual(j.chapters.slice(3).map(c => c.id), g.tiles.map(t => t.id));
  assert.equal(g.roadmap.items.filter(i => !g.tiles.some(t => t.id === i.tile)).length, 0);
  // The four workspace candles are still read by other screens, unchanged.
  assert.deepEqual(g.candles.map(c => c.id), ['services', 'menu', 'money', 'milestone']);
});

test('a queued task lights an ember and does not start the chapter; a wait or a finished step does', () => {
  const base = planned();
  assert.deepEqual([chapter(base, 'vendors').state, J(base).suggested], ['unlit', 'business']);
  const queued = G.pinStep(base, K, 'step:sup-apply', D);
  assert.deepEqual([chapter(queued, 'vendors').state, chapter(queued, 'vendors').begun], ['ember', false]);
  // Queuing alone leaves the suggested chapter where it was.
  assert.equal(J(queued).suggested, 'business');
  // A task she queued last week and did not finish is still hers.
  assert.equal(chapter(G.pinStep(base, K, 'step:sup-apply', LAST_WEEK), 'vendors').state, 'ember');
  const waiting = G.startWait(base, K, 'step:sup-apply', D);
  assert.deepEqual([chapter(waiting, 'vendors').state, chapter(waiting, 'vendors').begun], ['ember', true]);
  const done = G.setStep(base, K, 'step:sup-list', true, D);
  assert.deepEqual([chapter(done, 'vendors').state, chapter(done, 'vendors').begun], ['ember', true]);
});

test('E-57: work scheduled for any week on her calendar lights the ember; this week\'s card shows only this week', () => {
  // The founder, December 4: "the small flame should mean I have scheduled work in this chapter, for any week."
  const base = planned(), later = G.pinStep(base, K, 'step:sup-apply', NEXT_WEEK), g = guide(later);
  const vendors = g.homeJourney.chapters.find(c => c.id === 'vendors');
  assert.deepEqual([vendors.state, vendors.begun], ['ember', false]);
  // Scheduling alone leaves the recommended Start in place.
  assert.equal(g.homeJourney.suggested, J(base).suggested);
  // The task waits for its week: it is not on this week's card, and Today and My Milestone now agree.
  assert.equal(g.desk.steps.some(s => s.id === 'step:sup-apply'), false);
  assert.equal(g.tiles.find(t => t.id === 'vendors').state, 'started');
  assert.equal(g.candles[3].state, 'ember');
});

test('steps credited from Foundation do not start a chapter, and steps that can wait do not hold one back', () => {
  const answers = A({ foundation: 'existing', location: 'have', suppliers: 'have', digital: ['booking', 'pos', 'website'], owned: ['chair', 'skincare'] });
  const g = guide(begin(), { answers }), credited = g.roadmap.items.filter(i => i.done && i.completionSource === 'foundation');
  assert.ok(credited.length > 0);
  credited.forEach(i => assert.deepEqual([chapter(begin(), i.tile, { answers }).state, chapter(begin(), i.tile, { answers }).begun], ['unlit', false]));
  // Everything she needs is done; the two steps that can wait are still open.
  let p = lockedMenu();
  for (let round = 0; round < 12; round++) {
    const live = guide(p).roadmap.items.filter(i => (i.state === 'open' || i.state === 'waiting') && i.required !== false);
    if (!live.length) break;
    live.forEach(i => { p = resolve(p, i); });
    ['skincare', 'chair'].forEach(need => { p = G.setBuy(p, K, need, { status: 'received' }, D); });
  }
  assert.ok(guide(p).roadmap.items.some(i => !i.done && i.required === false));
  assert.deepEqual(J(p).chapters.slice(3).map(c => c.state), Array(4).fill('lit'));
});

test('seven of seven only when her roadmap is complete; a chapter is not lit while she waits', () => {
  const all = planned(finished(lockedMenu())), g = guide(all);
  assert.deepEqual([g.homeJourney.lit, g.homeJourney.planningComplete, g.homeJourney.suggested, g.roadmap.complete], [7, true, '', true]);
  assert.equal(g.homeJourney.readiness,100);
  // The same plan with the supplier application still out: Vendors keeps its ember.
  let p = lockedMenu();
  for (let round = 0; round < 12; round++) {
    const live = guide(p).roadmap.items.filter(i => i.state === 'open' && i.id !== 'step:sup-apply');
    if (!live.length) break;
    live.forEach(i => { p = resolve(p, i); });
    ['skincare', 'chair'].forEach(need => { p = G.setBuy(p, K, need, { status: 'received' }, D); });
  }
  p = planned(G.startWait(p, K, 'step:sup-apply', D));
  assert.deepEqual([chapter(p, 'vendors').state, chapter(p, 'vendors').begun, J(p).lit, J(p).suggested], ['ember', true, 6, 'vendors']);
});

test('E-59: seven of seven does not mean her Blueprint has nothing open; the engine says how many lines are', () => {
  const all = planned(finished(lockedMenu())), g = guide(all), b = g.blueprint;
  assert.deepEqual([g.homeJourney.lit, b.ready], [7, true]);
  // Every step is ticked and no quote was entered: the Blueprint itself lists what is still open, and Today reads the count.
  assert.ok(b.openCount > 0);
  assert.equal(b.openCount, b.sections.reduce((n, s) => n + s.open.length, 0));
  assert.ok(b.sections.find(s => s.id === 'money').open.length > 0);
  // What it holds: no line on Today may promise a section that is not here.
  assert.deepEqual(b.sections.map(s => s.id), ['studio', 'vision', 'menu', 'money', 'roadmap']);
  assert.equal(/safety/i.test(G.blueprintText(input(all))), false);
});

test('no lock (Build 154): unlocking her menu or Services changes nothing, and her quote and receipt stay', () => {
  let p = lockedMenu();
  p = G.setCost(p, K, 'cost:rent', { amount: 1200, kind: 'quote' }, D);
  p = G.payCost(p, K, 'cost:business-registration', { id: 'receipt-1', amount: 40, on: D, settles: true });
  p = planned(p);
  assert.deepEqual([J(p).review, J(p).lit, J(p).suggested], [[], 3, 'business']);
  for (const open of [G.unlockMenu(p, D), G.unlockServiceVision(p)]) {
    const g = guide(open);
    assert.deepEqual([g.homeJourney.review, g.homeJourney.lit, g.homeJourney.suggested, open.blanks.menu_reopened], [[], 3, 'business', undefined]);
    assert.deepEqual([g.money.review.current, g.money.review.paused, g.money.visit.state], [true, false, 'ready']);
    assert.deepEqual(receipts(open), ['cost:business-registration=40']);
    assert.deepEqual([g.money.expenses['cost:rent'].evidence, g.money.expenses['cost:rent'].amount], ['quote', 1200]);
  }
});

test('E-56, as changed by Build 284: a price she changes after her review is a quiet note, and Money stays lit', () => {
  const p = planned(), first = p.offerings.find(o => o.id === 'off:1');
  const edited = G.setOffering(p, K, Object.assign({}, first, { amount: 95 }), D), g = guide(edited), r = g.money.review;
  assert.deepEqual([g.candles[2].state, g.candles[2].note, r.changed, r.stale, r.paused, r.canReview, r.message], ['lit', 'updated', true, false, false, true, '']);
  assert.deepEqual([g.homeJourney.review, g.homeJourney.lit, g.homeJourney.suggested, g.homeJourney.attention], [[], 3, 'business', null]);
  // Putting the price back is no change at all.
  assert.equal(guide(G.setOffering(edited, K, Object.assign({}, first), D)).money.review.current, true);
  const again = G.reviewMoney(edited, K, r.rev, D);
  assert.deepEqual([J(again).lit, J(again).suggested], [3, 'business']);
});

test('E-56, as changed by Build 284: a supply cost, or a treatment that no longer counts, is noted too and never asked', () => {
  const p = planned();
  const supplies = guide(G.setSupplyCost(p, K, 'off:1', 18)).money.review;
  assert.deepEqual([supplies.current, supplies.changed, supplies.stale, supplies.paused], [false, true, false, false]);
  const fewer = guide(G.removeOffering(p, 'off:1', D)).money.review;
  assert.deepEqual([fewer.current, fewer.changed, fewer.stale], [false, true, false]);
  const rent = guide(G.setCost(p, K, 'cost:rent', { amount: 1300, kind: 'quote' }, D)).money.review;
  assert.deepEqual([rent.changed, rent.stale], [true, false]);
});

test('a second device reads the same chapters from the plan that is shared', () => {
  const here = G.pinStep(planned(), K, 'step:sup-apply', D), there = G.shareable(here);
  assert.deepEqual(J(there), J(here));
  assert.deepEqual(guide(there).money.review, guide(here).money.review);
});

test('an older saved plan that was unlocked, or never completed, reads like any other (Build 154)', () => {
  const older = clone(planned()); older.blanks.menu_reopened = 'yes'; delete older.vision.menuDoneOn;
  const g = guide(older);
  assert.deepEqual([g.homeJourney.review, g.homeJourney.lit, g.money.review.paused, g.money.review.current], [[], 3, false, true]);
  const never = clone(G.completeServiceVision(input(menu()), 'know')); delete never.vision.menuDoneOn;
  assert.deepEqual([J(never).review, chapter(never, 'menu').state, guide(never).money.review.paused], [[], 'lit', false]);
});

test('E-58 (Build 154): her first menu counts as soon as it is priced, and she reviews it like any numbers', () => {
  let p = G.setCapital(menu(), 5000);
  assert.deepEqual([guide(p).money.review.canReview, guide(p).money.review.paused], [true, false]);
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D);
  assert.deepEqual([J(p).review, chapter(p, 'menu').state, chapter(p, 'money').state, p.blanks.menu_reopened], [[], 'lit', 'lit', undefined]);
  assert.equal(guide(G.completeMenu(p, K, D)).money.review.current, true, 'nothing to finish: her numbers stay reviewed');
});

test('a receipt outlives the treatment that needed the purchase', () => {
  let p = G.setBuy(lockedMenu(), K, 'microderm-device', { status: 'ordered', paid: 784, ref: 'PROOF-82' }, D);
  assert.deepEqual(receipts(p), ['need:microderm-device=784']);
  let open = G.unlockMenu(p, D);
  guide(open).vision.offerings.forEach(o => { open = G.removeOffering(open, o.id, D); });
  assert.equal(guide(open).vision.offerings.length, 0);
  assert.deepEqual(receipts(open), ['need:microderm-device=784']);
  assert.equal(guide(open).money.verified.setup.paid, 784);
});

test('rescheduling a callback preserves earned readiness; pinning alone earns no points', () => {
  const base=planned(), id='step:sup-apply';
  assert.equal(J(G.pinStep(base,K,id,D)).readiness,J(base).readiness);
  const waiting=G.scheduleCallback(base,K,id,D,'Wholesale approval');
  assert.equal(guide(waiting).roadmap.items.find(i=>i.id===id).state,'waiting');
  assert.ok(J(waiting).readiness>J(base).readiness);
  assert.equal(J(G.nudgeCallback(waiting,K,id,D,NEXT_WEEK)).readiness,J(waiting).readiness);
});

test('every catalog task has specific guidance and saved supplier answers carry forward', () => {
  const p=G.noteStep(menu(),K,'step:sup-terms','Rep confirmed a $150 opening minimum.');
  const g=guide(p);
  for(const def of [...K.steps,...K.decisions,...K.compliance]){
    const entry=G.milestoneTaskGuide(g,def.id);
    assert.ok(entry?.questions.length,def.id);
    assert.ok(entry.questions.every(q=>typeof q==='string' && !q.includes('{service}')),def.id);
  }
  const next=G.milestoneTaskGuide(g,'step:sup-order');
  assert.ok(next.questions.some(q=>q.includes('Classic Facial')));
  assert.equal(next.related[0].note,'Rep confirmed a $150 opening minimum.');
  assert.deepEqual(G.milestoneTaskGuide(g,'step:ein').picks,[]);
});
