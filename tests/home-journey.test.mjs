/* The seven-chapter reading of Today (guide.homeJourney, engine 1.8.5, Build 87), on the real engine.
   Written during Claude's review of Build 87. Four tests carry a register number (E-56 to E-59, in
   docs/engine-register.md): they record what the engine does today in a case that is still open, so that changing
   it is a decision and not an accident. When one of those is decided, its test changes with it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, MONDAY, A, clone, input, guide, begin, menu, lockedMenu, finished } from './fixtures/connected-lib.mjs';

const NEXT_WEEK = G.addDays(MONDAY, 7), LAST_WEEK = G.addDays(MONDAY, -7);
const J = (p, more) => guide(p, more).homeJourney;
const chapter = (p, id, more) => J(p, more).chapters.find(c => c.id === id);
const receipts = p => guide(p).money.verified.receipts.map(r => r.expense + '=' + r.amount);
/* The three planning chapters lit: services complete, menu locked, numbers reviewed as they stand. */
function planned(p = lockedMenu()) {
  p = G.completeServiceVision(input(p), 'know'); p = G.setCapital(p, 5000);
  return G.reviewMoney(p, K, guide(p).money.review.rev, D);
}
const resolve = (p, i) => i.kind === 'step' ? G.setStep(p, K, i.id, true, D) : i.kind === 'decision' ? G.choose(p, K, i.id, K.decisions.find(d => d.id === i.id).options[0].id, D) : G.setComply(p, K, i.id, 'onfile');

test('seven chapters in order: three planning chapters, then her four launch tiles', () => {
  const j = J(begin());
  assert.deepEqual(j.chapters.map(c => c.id), ['services', 'menu', 'money', 'business', 'space', 'digital', 'vendors']);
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

test('E-57 (open): a task queued for a later week does not show on its candle, while its tile says started', () => {
  const later = G.pinStep(planned(), K, 'step:sup-apply', NEXT_WEEK), g = guide(later);
  assert.equal(g.homeJourney.chapters.find(c => c.id === 'vendors').state, 'unlit');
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

test('E-59 (open): seven of seven does not mean her Blueprint has nothing open, and it has no Service Safety section', () => {
  const all = planned(finished(lockedMenu())), g = guide(all), b = g.blueprint;
  assert.deepEqual([g.homeJourney.lit, b.ready], [7, true]);
  // Every step is ticked and no quote was entered: the Blueprint itself lists what is still open.
  assert.ok(b.openCount > 0);
  assert.ok(b.sections.find(s => s.id === 'money').open.length > 0);
  assert.deepEqual(b.sections.map(s => s.id), ['studio', 'vision', 'menu', 'money', 'roadmap']);
  assert.equal(/safety/i.test(G.blueprintText(input(all))), false);
});

test('reopening her menu asks for one review and keeps her quote and her receipt', () => {
  let p = lockedMenu();
  p = G.setCost(p, K, 'cost:rent', { amount: 1200, kind: 'quote' }, D);
  p = G.payCost(p, K, 'cost:business-registration', { id: 'receipt-1', amount: 40, on: D, settles: true });
  p = planned(p);
  assert.deepEqual([J(p).review, J(p).lit, J(p).suggested], [[], 3, 'business']);
  const open = G.unlockMenu(p, D), g = guide(open);
  assert.deepEqual([g.homeJourney.review, g.homeJourney.suggested, open.blanks.menu_reopened], [['menu'], 'menu', 'yes']);
  assert.deepEqual(receipts(open), ['cost:business-registration=40']);
  assert.deepEqual([g.money.expenses['cost:rent'].evidence, g.money.expenses['cost:rent'].amount], ['quote', 1200]);
  // Locked again with nothing changed: no review left, her numbers are the ones she reviewed.
  const closed = G.completeMenu(open, K, D);
  assert.deepEqual([J(closed).review, J(closed).lit, guide(closed).money.review.current], [[], 3, true]);
  assert.deepEqual(receipts(closed), ['cost:business-registration=40']);
});

test('E-56 (open): unlocking her menu alone also takes Money out, so two candles go dark for one review', () => {
  const p = planned(), open = G.unlockMenu(p, D), g = guide(open);
  assert.deepEqual([J(p).lit, g.homeJourney.lit, g.homeJourney.review.length], [3, 1, 1]);
  assert.deepEqual([g.candles[2].state, g.candles[2].note, g.money.review.stale, g.money.visit.state], ['ember', 'changed', true, 'editing']);
});

test('a price changed while her menu was open keeps Money asking until she reviews her numbers again', () => {
  const open = G.unlockMenu(planned(), D), first = open.offerings.find(o => o.id === 'off:1');
  const closed = G.completeMenu(G.setOffering(open, K, Object.assign({}, first, { amount: 95 }), D), K, D), g = guide(closed);
  assert.deepEqual([g.homeJourney.review, g.homeJourney.lit, g.homeJourney.suggested, g.candles[2].note], [[], 2, 'money', 'changed']);
  const again = G.reviewMoney(closed, K, g.money.review.rev, D);
  assert.deepEqual([J(again).lit, J(again).suggested], [3, 'business']);
});

test('reopening Services is its own review, and both can be open at once', () => {
  const services = G.unlockServiceVision(planned());
  assert.deepEqual([J(services).review, J(services).suggested, chapter(services, 'menu').state], [['services'], 'services', 'lit']);
  assert.deepEqual(J(G.unlockMenu(services, D)).review, ['services', 'menu']);
});

test('a second device reads the same chapters from the plan that is shared', () => {
  const here = G.unlockMenu(G.pinStep(planned(), K, 'step:sup-apply', D), D), there = G.shareable(here);
  assert.equal(there.blanks.menu_reopened, 'yes');
  assert.deepEqual(J(there), J(here));
});

test('an older saved plan whose menu was unlocked before the flag existed', () => {
  // She had reviewed her numbers: the review on record stands in for the flag.
  const reviewed = clone(planned()); delete reviewed.vision.menuDoneOn;
  assert.deepEqual([J(reviewed).review, J(reviewed).suggested, reviewed.blanks.menu_reopened], [['menu'], 'menu', undefined]);
  // She had not: nothing says it was ever complete. Her menu is simply the chapter she is on.
  const never = clone(G.completeServiceVision(input(lockedMenu()), 'know')); delete never.vision.menuDoneOn;
  assert.deepEqual([J(never).review, J(never).suggested, chapter(never, 'menu').state], [[], 'menu', 'ember']);
});

test('E-58 (open): a menu she never completed reads as a review once her numbers have been reviewed', () => {
  let p = G.setCapital(menu(), 5000);
  assert.equal(guide(p).money.review.canReview, true);
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D);
  assert.deepEqual([J(p).review, chapter(p, 'menu').state, p.blanks.menu_reopened], [['menu'], 'ember', undefined]);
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
