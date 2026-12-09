// The roadmap and the desk: everything she has to do, in four tiles and a recommended order, the waits she does
// not control named and never predicted, and the week on her Today screen.
// Contract: docs/contracts/connected-engine.md, sections 2, 6, 9 and 11. Parts: engine/parts/roadmap.js, desk.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, MONDAY, OPENING, clone, A, guide, begin, lockedMenu } from './fixtures/connected-lib.mjs';

const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const tile = (g, id) => g.tiles.find(t => t.id === id);
const rank = (g, id) => g.recommended.find(i => i.id === id).rank;
const dated = days => G.begin({ openingDate: G.addDays(D, days) }, D);
const LAST_WEEK = G.addDays(MONDAY, -7), NEXT_WEEK = G.addDays(MONDAY, 7);

/* ---------- the four tiles ---------- */

test('every item is in exactly one tile, and the four tiles hold her whole roadmap', () => {
  const g = guide(begin()), ids = g.roadmap.items.map(i => i.id);
  assert.deepEqual(g.tiles.map(t => t.id), ['business', 'space', 'vendors', 'digital']);
  assert.equal(new Set(ids).size, ids.length, 'an item is one record');
  const shown = g.tiles.flatMap(t => t.items);
  assert.deepEqual(shown.slice().sort(), ids.slice().sort(), 'nothing is outside the tiles, nothing is in two');
  g.roadmap.items.forEach(i => { assert.ok(tile(g, i.tile), i.id + ' has a tile'); assert.equal(i.tileLabel, tile(g, i.tile).label); });
  assert.equal(g.tiles.reduce((n, t) => n + t.total, 0), g.roadmap.counts.total, 'the tiles add up to the roadmap');
  // A group belongs to its tile, and holds only that tile's items.
  g.tiles.forEach(t => t.groups.forEach(group => group.items.forEach(id => { assert.equal(item(g, id).tile, t.id); assert.equal(item(g, id).group, group.id); })));
  assert.deepEqual(tile(g, 'space').groups.map(x => x.id), ['location', 'room']);
});

test('opening week is a time, not a fifth tile: its steps keep a tile of their own', () => {
  const g = guide(begin()), week = g.roadmap.phases.find(p => p.id === 'opening-week');
  assert.ok(week.total >= 3);
  week.items.forEach(id => { assert.equal(item(g, id).phase, 'opening-week'); assert.ok(tile(g, item(g, id).tile), id + ' still has a tile'); });
  // They come last in the order, after everything else she needs and after what can wait.
  const last = g.recommended.slice(-week.total);
  assert.ok(last.every(i => i.phase === 'opening-week'));
});

test('a tile counts what she needs: what can wait is listed and never holds the tile back', () => {
  const g = guide(begin()), digital = tile(g, 'digital');
  assert.ok(digital.optional > 0);
  assert.equal(digital.items.length, digital.total + digital.optional);
  assert.equal(digital.state, 'open'); assert.equal(digital.percent, 0);
  assert.ok(g.recommended.filter(i => !i.required).every(i => !i.suggestedDue), 'what can wait is never given a date');
});

test('a tile moves from open to started to complete, and says how much is done', () => {
  let p = begin();
  assert.equal(tile(guide(p), 'vendors').state, 'open');
  p = G.pinStep(p, K, 'step:sup-list', D);
  assert.equal(tile(guide(p), 'vendors').state, 'started', 'a step on her desk starts the tile');
  p = G.setStep(p, K, 'step:sup-list', true, D);
  const v = tile(guide(p), 'vendors');
  assert.equal(v.done, 1); assert.equal(v.percent, Math.round(100 / v.total)); assert.equal(v.state, 'started');
  assert.equal(v.items[v.items.length - 1], 'step:sup-list', 'what is done sinks to the bottom of the tile');
});

/* ---------- the recommended order ---------- */

test('the order starts with a wait she does not control, behind what has to happen before it', () => {
  const g = guide(begin()), first = g.recommended[0];
  // The very first thing is on the way to a wait, and says so.
  const target = g.recommended.find(i => i.wait && i.waitsOn.some(w => w.id === first.id));
  assert.ok(target, 'the first item is a prerequisite of a wait');
  assert.match(first.whyFirst, new RegExp(target.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(target.whyFirst, /clock is not yours/);
  assert.equal(target.wait.tag, K.connect.roadmap.copy.waitTag);
  // Every wait that has not started is ahead of everything that is not on the way to one.
  const waits = g.recommended.filter(i => i.wait && i.required && !i.phase).map(i => i.rank);
  assert.ok(Math.max(...waits.slice(0, 3)) < rank(g, 'step:web-page'));
});

test('nothing in the order comes before something it usually follows', () => {
  [begin(), G.begin({}, D), dated(30)].forEach(p => {
    const g = guide(p);
    g.recommended.forEach(i => i.waitsOn.forEach(w => { if (g.recommended.some(x => x.id === w.id)) assert.ok(rank(g, w.id) < i.rank, w.id + ' comes before ' + i.id); }));
    assert.deepEqual(g.recommended.map(i => i.rank), g.recommended.map((_, at) => at + 1));
  });
});

test('a choice comes before the work that follows from it, and the work after a wait comes after it', () => {
  const g = guide(begin());
  assert.ok(rank(g, 'dec:skincare') < rank(g, 'step:sup-apply'));
  assert.ok(rank(g, 'dec:biz-help') < rank(g, 'step:biz-register'));
  assert.ok(rank(g, 'step:biz-register') < rank(g, 'comp:pro-liability'), 'insurance is asked for once the business exists');
  assert.ok(rank(g, 'step:biz-register') < rank(g, 'step:ein'));
  assert.ok(rank(g, 'step:ein') < rank(g, 'step:bank'));
});

test('what she said holds her back comes first among the work that is not a wait', () => {
  const g = guide(begin(), { answers: A({ blocker: 'digital' }) });
  const plain = g.recommended.filter(i => i.required && !i.phase && !i.whyFirst.includes('wait you do not control') && !i.wait);
  assert.equal(plain[0].areaId && K.areas.find(a => a.id === plain[0].areaId).blocker, 'digital');
});

/* ---------- never a lock ---------- */

test('a heads up is a warning, never a lock: she can put anything on her desk', () => {
  let g = guide(begin());
  const apply = item(g, 'step:sup-apply');
  assert.deepEqual(apply.waitsOn.map(w => w.id), ['dec:skincare', 'step:sup-list']);
  assert.match(apply.headsUp, /^Usually done after "/);
  g.roadmap.items.forEach(i => { assert.equal('locked' in i, false); assert.equal('blocked' in i, false); });
  // She pins it anyway, and completes it anyway.
  let p = G.pinStep(begin(), K, 'step:sup-apply', D);
  assert.equal(item(guide(p), 'step:sup-apply').week, MONDAY);
  p = G.setStep(p, K, 'step:sup-apply', true, D);
  assert.equal(item(guide(p), 'step:sup-apply').state, 'done');
});

test('the heads up goes away once what usually comes first is done', () => {
  let p = G.choose(begin(), K, 'dec:skincare', 'circadia', D);
  p = G.setStep(p, K, 'step:sup-list', true, D);
  const apply = item(guide(p), 'step:sup-apply');
  assert.deepEqual(apply.waitsOn, []); assert.equal(apply.headsUp, '');
  assert.equal(guide(p).recommended[0].id, 'step:sup-apply', 'and it is now the first thing to start');
});

test('a quick step is a short one with nothing in its way', () => {
  const g = guide(begin());
  assert.equal(item(g, 'step:sup-list').quick, true);
  assert.equal(item(g, 'step:sup-apply').quick, false, 'it has a wait');
  assert.equal(item(g, 'step:space-tour').quick, false, 'it takes longer than ' + K.connect.roadmap.quickMinutes + ' minutes');
  assert.equal(item(g, 'dec:skincare').quick, false, 'a decision has no length');
});

/* ---------- her desk ---------- */

test('with nothing on her desk, Today suggests the first step in the order and why', () => {
  const g = guide(begin());
  assert.equal(g.desk.state, 'suggested');
  assert.equal(g.desk.suggested.id, g.recommended[0].id);
  assert.ok(g.desk.suggested.whyFirst.length > 10);
  assert.deepEqual(g.desk.steps, []);
  assert.equal(g.desk.weekOf, MONDAY); assert.equal(g.desk.weekEnd, G.addDays(MONDAY, 6));
  assert.equal(g.desk.size, K.connect.roadmap.deskSize);
});

test('pinning puts a step on a week; an item is in one week only; an empty week takes it off', () => {
  let p = G.pinStep(begin(), K, 'step:sup-list', D);
  assert.deepEqual(p.ext.roadmap.desk, { [MONDAY]: ['step:sup-list'] });
  let g = guide(p);
  assert.equal(g.desk.state, 'assigned'); assert.deepEqual(g.desk.steps.map(i => i.id), ['step:sup-list']);
  assert.notEqual(g.desk.suggested.id, 'step:sup-list', 'the suggestion moves on to the next step');
  // The same item, moved to next week: it leaves this one.
  p = G.pinStep(p, K, 'step:sup-list', NEXT_WEEK);
  assert.deepEqual(p.ext.roadmap.desk, { [NEXT_WEEK]: ['step:sup-list'] });
  g = guide(p);
  assert.deepEqual(g.desk.steps, []); assert.deepEqual(g.desk.later.map(w => [w.weekOf, w.steps.map(i => i.id)]), [[NEXT_WEEK, ['step:sup-list']]]);
  // Off her desk: it stays on her roadmap.
  p = G.pinStep(p, K, 'step:sup-list', '');
  assert.equal(p.ext, undefined, 'nothing is kept when nothing is planned');
  assert.equal(item(guide(p), 'step:sup-list').state, 'open');
  // Something that is not on her roadmap is not kept.
  assert.equal(G.pinStep(begin(), K, 'step:not-a-step', D).ext, undefined);
  assert.equal(G.pinStep(begin(), K, '__proto__', D).ext, undefined);
});

test('"Save My Week" replaces the whole week at once: a swap, an addition and a removal are one save', () => {
  let p = G.saveWeek(begin(), K, D, ['step:sup-list', 'step:biz-name', 'dec:skincare']);
  assert.deepEqual(guide(p).desk.steps.map(i => i.id), ['step:sup-list', 'step:biz-name', 'dec:skincare'], 'in her order');
  p = G.pinStep(p, K, 'step:room-measure', NEXT_WEEK);
  // One save: drop biz-name, keep sup-list, bring room-measure over from next week, first.
  p = G.saveWeek(p, K, D, ['step:room-measure', 'step:sup-list', 'step:room-measure', 'step:nope']);
  assert.deepEqual(p.ext.roadmap.desk, { [MONDAY]: ['step:room-measure', 'step:sup-list'] });
  assert.equal(item(guide(p), 'step:biz-name').week, '', 'what she took off is off, and still on her roadmap');
  assert.equal(G.saveWeek(p, K, D, []).ext, undefined, 'an empty list clears the week');
  assert.deepEqual(G.saveWeek(p, K, 'someday', ['step:biz-name']).ext, p.ext, 'a week needs a date');
});

test('a finished desk is cleared, shows what she did, and suggests the next step', () => {
  let p = G.saveWeek(begin(), K, D, ['step:sup-list']);
  p = G.setStep(p, K, 'step:sup-list', true, D);
  const g = guide(p);
  assert.equal(g.desk.state, 'cleared'); assert.equal(g.desk.doneCount, 1); assert.equal(g.desk.openCount, 0);
  assert.equal(g.desk.steps[0].done, true);
  assert.ok(g.desk.suggested && !g.desk.suggested.done);
});

test('an unfinished step from an earlier week is carried onto this week; a finished one is not', () => {
  let p = G.saveWeek(begin(), K, LAST_WEEK, ['step:sup-list', 'step:biz-name']);
  p = G.setStep(p, K, 'step:biz-name', true, LAST_WEEK);
  const g = guide(p);
  assert.deepEqual(g.desk.steps.map(i => i.id), ['step:sup-list']);
  assert.equal(g.desk.steps[0].carried, true); assert.equal(g.desk.steps[0].week, LAST_WEEK);
  assert.equal(item(g, 'step:biz-name').carried, false);
});

test('her desk survives a change of opening date, and so does every week she planned', () => {
  let p = G.saveWeek(begin(), K, D, ['step:sup-list', 'step:biz-name']);
  p = G.pinStep(p, K, 'step:room-measure', NEXT_WEEK);
  const before = clone(p.ext.roadmap);
  p = G.setBlank(p, K, 'opening_date', G.addDays(D, 200));
  assert.deepEqual(p.ext.roadmap, before);
  const g = guide(p);
  assert.deepEqual(g.desk.steps.map(i => i.id), ['step:sup-list', 'step:biz-name']);
  assert.equal(item(g, 'step:room-measure').week, NEXT_WEEK);
  // The suggestions are the engine's, so they move with her date.
  assert.notEqual(item(g, 'step:web-page').suggestedDue, item(guide(begin()), 'step:web-page').suggestedDue);
});

test('until her vision is built, Today sends her to Services first', () => {
  assert.equal(guide(begin()).desk.workspaceFirst, 'services');
});

/* ---------- her dates ---------- */

test('a date she chose is kept as she gave it, also after her opening day, and the conflict is said', () => {
  const late = G.addDays(OPENING, 10);
  let p = G.dateStep(begin(), K, 'step:web-page', late);
  let g = guide(p), page = item(g, 'step:web-page');
  assert.equal(page.due, late); assert.equal(page.afterOpening, true);
  assert.equal(p.steps['step:web-page'].due, late, 'a step keeps its date where it always has');
  assert.notEqual(page.suggestedDue, late, 'the suggestion is the engine\'s and stays separate');
  // A date for a decision or a requirement is kept by the roadmap.
  p = G.dateStep(p, K, 'dec:booking', G.addDays(D, 5));
  p = G.dateStep(p, K, 'comp:pro-liability', G.addDays(D, 9));
  assert.deepEqual(p.ext.roadmap.dates, { 'dec:booking': G.addDays(D, 5), 'comp:pro-liability': G.addDays(D, 9) });
  g = guide(p);
  assert.equal(item(g, 'dec:booking').due, G.addDays(D, 5)); assert.equal(item(g, 'dec:booking').afterOpening, false);
  // An empty date takes it away.
  p = G.dateStep(G.dateStep(G.dateStep(p, K, 'dec:booking', ''), K, 'comp:pro-liability', ''), K, 'step:web-page', '');
  assert.equal(p.ext, undefined); assert.equal(p.steps['step:web-page'], undefined);
});

test('suggested dates spread her work up to the week before she opens, and opening week sits in her last week', () => {
  const g = guide(begin()), main = g.recommended.filter(i => i.required && !i.phase), week = g.recommended.filter(i => i.phase);
  main.forEach((i, at) => { assert.ok(i.suggestedDue > D && i.suggestedDue <= G.addDays(OPENING, -7), i.id); if (at) assert.ok(main[at - 1].suggestedDue <= i.suggestedDue); });
  assert.equal(main[main.length - 1].suggestedDue, G.addDays(OPENING, -7));
  week.forEach(i => assert.ok(i.suggestedDue >= G.addDays(OPENING, -7) && i.suggestedDue < OPENING, i.id));
  g.roadmap.items.forEach(i => assert.equal(i.due, '', 'a suggestion is never written as her date'));
});

/* ---------- waits she does not control ---------- */

test('a wait is named, never predicted: no number of days comes from the engine', () => {
  const g = guide(begin());
  assert.ok(g.feasibility.waiting.length >= 6);
  g.feasibility.waiting.forEach(w => {
    assert.ok(['approval', 'shipping', 'inspection'].includes(w.kind)); assert.ok(w.party); assert.ok(w.note);
    assert.doesNotMatch(w.note, /\d/, 'the note says who to ask, never how long');
    assert.equal(w.toldDays, null); assert.equal(w.expectedBy, ''); assert.equal(w.state, 'not-started');
  });
  assert.equal(g.feasibility.earliest, ''); assert.equal(g.feasibility.gapDays, null);
  assert.deepEqual(g.feasibility.unknownWaits, g.feasibility.waiting.map(w => w.id));
  assert.equal(JSON.stringify(g.feasibility).match(/\b\d+ (business )?days\b/), null);
});

test('once she has done her part the step is "Waiting on ...", and it stays on her desk', () => {
  let p = G.pinStep(begin(), K, 'step:biz-register', D);
  p = G.startWait(p, K, 'step:biz-register', D);
  const g = guide(p), reg = item(g, 'step:biz-register');
  assert.equal(reg.state, 'waiting'); assert.equal(reg.done, false);
  assert.equal(reg.wait.state, 'waiting'); assert.equal(reg.wait.startedOn, D); assert.match(reg.wait.label, /^Waiting on /);
  assert.deepEqual(g.roadmap.waiting, ['step:biz-register']);
  assert.equal(tile(g, 'business').waiting, 1); assert.equal(tile(g, 'business').state, 'started');
  assert.equal(g.desk.state, 'assigned'); assert.equal(g.desk.steps[0].id, 'step:biz-register');
  assert.equal(g.recommended.some(i => i.id === 'step:biz-register'), false, 'it is no longer something to start');
  assert.equal(g.feasibility.notStarted, guide(begin()).feasibility.notStarted - 1);
  // Taking it back.
  p = G.startWait(p, K, 'step:biz-register', '');
  assert.equal(item(guide(p), 'step:biz-register').state, 'open');
  assert.equal(p.ext.roadmap.waits, undefined);
});

test('starting one wait does not hide what still has to happen before the next one', () => {
  // She applied to her supplier before she recorded which line she chose. Her order still waits on a delivery, and
  // choosing the line and listing her products still come before that order. Her menu names no products yet: once it
  // does, it answers both (Build 128, tests/opening-estimates.test.mjs).
  const p = G.startWait(begin(), K, 'step:sup-apply', D), g = guide(p);
  assert.equal(item(g, 'step:sup-apply').state, 'waiting');
  const chain = ['dec:skincare', 'step:sup-list', 'step:sup-terms', 'step:sup-order', 'step:sup-receive'];
  chain.forEach(id => assert.equal(item(g, id).state, 'open', id));
  const ranks = chain.map(id => rank(g, id));
  assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b), 'the line and the list stay ahead of the order they are for');
  assert.equal(ranks[4] - ranks[0], 4, 'and they stay together, right before the delivery they lead to');
  chain.slice(0, 4).forEach(id => assert.match(item(g, id).whyFirst, /Receive and check your first order/, id));
  // The step she is waiting on is still named as a heads up, and never as a lock.
  assert.match(item(g, 'step:sup-terms').headsUp, /Apply for your first supplier account/);
});

test('doing a step out of order does not push what usually comes first behind the work that follows it', () => {
  // She listed her products and applied to her supplier, and has not recorded which line she chose. The roadmap never
  // locks, so she can. The choice is still open, and it stays ahead of the terms, the order and the delivery.
  let p = G.setStep(begin(), K, 'step:sup-list', true, D);
  p = G.setStep(p, K, 'step:sup-apply', true, D);
  const g = guide(p);
  ['step:sup-list', 'step:sup-apply'].forEach(id => assert.equal(item(g, id).state, 'done', id));
  const chain = ['dec:skincare', 'step:sup-terms', 'step:sup-order', 'step:sup-receive'];
  chain.forEach(id => assert.equal(item(g, id).state, 'open', id));
  const ranks = chain.map(id => rank(g, id));
  assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b), 'the choice stays ahead of the order it is for');
  assert.equal(ranks[3] - ranks[0], 3, 'and they stay together, right before the delivery they lead to');
  assert.match(item(g, 'dec:skincare').whyFirst, /Receive and check your first order/);
  // The heads up names only what directly comes first, and the step she finished is no longer one.
  assert.equal(item(g, 'step:sup-terms').headsUp, '');
  // The same holds for work that is not a wait: a finished registration does not put the EIN ahead of the choice
  // that usually comes before both.
  const q = guide(G.setStep(begin(), K, 'step:biz-register', true, D));
  assert.equal(item(q, 'dec:biz-help').state, 'open');
  assert.ok(rank(q, 'dec:biz-help') < rank(q, 'step:ein'));
});

test('a number of days exists only when she typed what they told her', () => {
  let p = G.startWait(begin(), K, 'step:biz-register', D);
  p = G.setWaitDays(p, K, 'step:biz-register', 21);
  let g = guide(p), reg = item(g, 'step:biz-register');
  assert.equal(reg.wait.toldDays, 21); assert.equal(reg.wait.expectedBy, G.addDays(D, 21));
  assert.equal(g.feasibility.earliest, '', 'one answer is not enough to name a date: the other waits are still unknown');
  assert.ok(g.feasibility.unknownWaits.length > 0 && !g.feasibility.unknownWaits.includes('step:biz-register'));
  // Typed as text, the way a field gives it.
  assert.equal(G.setWaitDays(p, K, 'step:biz-register', '30').ext.roadmap.waits['step:biz-register'].toldDays, 30);
  // Not a number of days: taken away, never guessed.
  ['', 'soon', 0, -3, 1.5, 9999].forEach(bad => assert.equal(G.setWaitDays(p, K, 'step:biz-register', bad).ext.roadmap.waits['step:biz-register'].toldDays, undefined, String(bad)));
});

test('an earliest date is named only from her own numbers, when every open wait has one', () => {
  let p = dated(40);
  const ids = guide(p).feasibility.waiting.map(w => w.id);
  ids.forEach(id => { p = G.setWaitDays(p, K, id, 14); });
  let g = guide(p);
  assert.equal(g.feasibility.earliest, G.addDays(D, 14), 'waits run side by side: the longest decides');
  assert.equal(g.feasibility.gapDays, 0); assert.deepEqual(g.feasibility.unknownWaits, []);
  // One of them was told 60 days, which is after her date.
  p = G.setWaitDays(p, K, ids[0], 60);
  g = guide(p);
  assert.equal(g.feasibility.earliest, G.addDays(D, 60)); assert.equal(g.feasibility.gapDays, 20);
  assert.equal(g.feasibility.status, 'not-reachable'); assert.equal(g.feasibility.reason, 'told');
  assert.match(g.feasibility.message, /^From what you were told, the earliest this can be done is [A-Z][a-z]+ \d{1,2}, \d{4}\.$/);
  assert.equal(g.pace.status, 'behind', 'a date her own numbers say cannot work is behind (1.8.44)'); assert.equal(g.pace.text, 'Behind');
});

test('a delivery starts waiting the day she ordered: the purchasing ledger already knows', () => {
  let p = G.choose(begin(), K, 'dec:skincare', 'circadia', D);
  assert.equal(item(guide(p), 'step:sup-receive').wait.state, 'not-started');
  p = G.setBuy(p, K, 'skincare', { status: 'ordered' }, D);
  const g = guide(p), receive = item(g, 'step:sup-receive');
  assert.equal(receive.state, 'waiting'); assert.equal(receive.wait.startedOn, D); assert.equal(receive.wait.kind, 'shipping');
  // When it arrives the step is done by the purchase, not by a tick.
  p = G.setBuy(p, K, 'skincare', { status: 'received' }, D);
  const done = item(guide(p), 'step:sup-receive');
  assert.equal(done.state, 'done'); assert.equal(done.completionSource, 'purchase'); assert.equal(done.wait.state, 'over');
});

/* ---------- her date against the waits ---------- */

test('planning mode: no date, no countdown, no pace, no suggested dates. The order is all there', () => {
  const g = guide(G.begin({}, D));
  assert.equal(g.feasibility.mode, 'planning'); assert.equal(g.feasibility.status, ''); assert.equal(g.feasibility.daysLeft, null); assert.equal(g.feasibility.weeksLeft, null);
  assert.equal(g.feasibility.message, K.connect.roadmap.copy.planning);
  assert.equal(g.pace.status, 'none'); assert.equal(g.pace.text, '');
  assert.ok(g.recommended.length > 20); assert.ok(g.recommended.every(i => i.suggestedDue === ''));
  assert.equal(g.desk.state, 'suggested');
  assert.equal(g.calendar.events.some(e => e.kind === 'opening'), false);
});

test('her date is said honestly: reachable, tight, or not reachable, from the waits that have not started', () => {
  const limits = K.connect.roadmap.feasibility;
  const far = guide(dated(limits.tightDays + 8)), tight = guide(dated(limits.shortDays + 15)), short = guide(dated(limits.shortDays - 15)), past = guide(dated(-3));
  assert.equal(far.feasibility.status, 'reachable'); assert.equal(far.pace.status, 'on-track'); assert.equal(far.pace.text, 'On track');
  // 1.8.44: the pace weighs the work, so a tight or short date with everything still ahead of her is behind.
  assert.equal(tight.feasibility.status, 'tight'); assert.equal(tight.feasibility.reason, 'waits');
  assert.match(tight.feasibility.message, /depend on other people's timing/); assert.match(tight.feasibility.message, /outside your control/);
  assert.equal(tight.pace.status, 'behind'); assert.equal(tight.pace.action, 'Adjust my launch date');
  assert.equal(short.feasibility.status, 'not-reachable'); assert.equal(short.feasibility.reason, 'waits'); assert.equal(short.pace.status, 'behind');
  assert.equal(short.feasibility.weeksLeft, Math.ceil((limits.shortDays - 15) / 7));
  assert.equal(past.feasibility.status, 'not-reachable'); assert.equal(past.feasibility.reason, 'past'); assert.equal(past.feasibility.weeksLeft, 0);
  // Never a red word, never a promise.
  [far, tight, short, past].forEach(g => assert.doesNotMatch(g.feasibility.message + g.pace.text, /impossible|fail|guarantee|will open/i));
});

test('a tight date eases once the waits are under way', () => {
  let p = dated(K.connect.roadmap.feasibility.shortDays + 15);
  guide(p).feasibility.waiting.forEach(w => { p = G.startWait(p, K, w.id, D); });
  const g = guide(p);
  assert.equal(g.feasibility.notStarted, 0); assert.equal(g.feasibility.status, 'reachable');
  assert.equal(g.roadmap.waiting.length, g.feasibility.waiting.length);
});

test('pace weighs all the work still open against the days left, and is cautious (1.8.44, the founder, December 8)', () => {
  const cfg = K.connect.roadmap.pace;
  const three = guide(dated(3)), month = guide(dated(30)), fits = guide(dated(98)), far = guide(dated(160));
  // Three days out with everything still to do: behind, by whole weeks short, never "on track".
  assert.deepEqual([three.pace.status, three.pace.text], ['behind', 'Behind']);
  assert.ok(three.pace.weeksShort >= 6, 'weeks short: ' + three.pace.weeksShort);
  assert.equal(month.pace.status, 'behind');
  // Fourteen weeks out with nothing started fits, but is not ahead: ahead needs real room to spare.
  assert.deepEqual([fits.pace.status, fits.pace.text], ['on-track', 'On track']);
  assert.ok(fits.pace.slackDays < Math.max(cfg.aheadDays, Math.ceil(fits.pace.neededDays * cfg.aheadShare)));
  assert.deepEqual([far.pace.status, far.pace.text], ['ahead', 'Ahead']);
  // The waits nobody has given days for are cautious guesses, and say so.
  assert.equal(fits.pace.estimated, true);
  assert.equal(fits.pace.neededDays, far.pace.neededDays, 'the weight of the work does not depend on her date');
  assert.equal(fits.pace.daysLeft, 98); assert.equal(fits.pace.slackDays, 98 - fits.pace.neededDays);
  // Days she was told replace the guess.
  let p = dated(98);
  guide(p).feasibility.waiting.forEach(w => { p = G.setWaitDays(p, K, w.id, 2); });
  assert.ok(guide(p).pace.neededDays < fits.pace.neededDays);
  // Something she committed to is past: behind, with the weeks, however far her date is.
  p = G.pinStep(dated(200), K, 'step:sup-list', G.addDays(MONDAY, -14));
  let g = guide(p);
  assert.equal(g.pace.status, 'behind'); assert.equal(g.pace.weeksBehind, 2); assert.equal(g.pace.text, 'Behind');
  assert.deepEqual(g.pace.overdue, ['step:sup-list']); assert.equal(item(g, 'step:sup-list').overdue, true);
  p = G.dateStep(dated(200), K, 'step:biz-name', G.addDays(D, -9));
  assert.equal(guide(p).pace.weeksBehind, 1);
  // No date: no pace.
  assert.equal(guide(G.begin({}, D)).pace.status, 'none');
  // Never red words, never a promise.
  [three, month, fits, far].forEach(x => assert.doesNotMatch(x.pace.text, /impossible|fail|guarantee|will open/i));
});

/* ---------- what is done, and how ---------- */

test('the drawer says how each step was completed: by her, from Foundation, by a purchase, by a choice, on file', () => {
  let p = G.setStep(begin(), K, 'step:room-measure', true, G.addDays(D, -2));
  p = G.choose(p, K, 'dec:biz-help', 'cpa', G.addDays(D, -1));
  p = G.setComply(p, K, 'comp:pro-liability', 'onfile');
  const g = guide(p, { answers: A({ foundation: 'started', suppliers: 'started' }) });
  const how = id => item(g, id).completionSource;
  assert.equal(how('step:room-measure'), 'you');
  assert.equal(how('step:biz-name'), 'foundation'); assert.equal(how('step:sup-apply'), 'foundation');
  assert.equal(how('dec:biz-help'), 'choice');
  assert.equal(how('comp:pro-liability'), 'record');
  assert.ok(['step:room-measure', 'step:biz-name', 'dec:biz-help', 'comp:pro-liability'].every(id => g.completedSteps.some(i => i.id === id)));
  assert.equal(g.completedSteps[0].id, 'dec:biz-help', 'the most recent first');
  assert.equal(tile(g, 'business').credited, 1);
  assert.deepEqual(g.foundation.credited.map(c => c.id).sort(), ['step:biz-name', 'step:sup-apply']);
  assert.equal(g.recommended.some(i => i.done), false);
});

test('a requirement that is not for her is skipped: off her count, and not something to start', () => {
  const p = G.setComply(begin(), K, 'comp:business-license', 'na');
  const g = guide(p), license = item(g, 'comp:business-license');
  assert.equal(license.state, 'skipped'); assert.equal(license.done, false);
  assert.equal(tile(g, 'business').total, tile(guide(begin()), 'business').total - 1);
  assert.equal(g.recommended.some(i => i.id === 'comp:business-license'), false);
  assert.equal(g.feasibility.waiting.some(w => w.id === 'comp:business-license'), false);
});

test('each item names the expenses it pays for, by the same id Money uses', () => {
  let g = guide(begin());
  const ref = item(g, 'step:biz-register').costRefs.find(r => r.id === 'cost:business-registration');
  assert.ok(ref); assert.equal(ref.amount, null);
  const p = G.setCost(begin(), K, 'cost:business-registration', { amount: 500, kind: 'quote' });
  g = guide(p);
  const after = item(g, 'step:biz-register').costRefs.find(r => r.id === 'cost:business-registration');
  assert.equal(after.amount, 500); assert.equal(after.evidence, 'quote');
  assert.equal(g.money.expenses['cost:business-registration'].amount, 500, 'one record, read from both places');
});

/* ---------- what is saved ---------- */

test('what the roadmap saves is checked on the way in, and an item is in one week only', () => {
  const raw = clone(begin());
  raw.ext = { roadmap: {
    desk: { [MONDAY]: ['step:sup-list', 'step:sup-list', 'nonsense', 7], [NEXT_WEEK]: ['step:sup-list', 'step:biz-name'], '2026-12-02': ['step:ein'], soon: ['step:ein'] },
    waits: { 'step:biz-register': { startedOn: D, toldDays: 21, guess: 40 }, 'step:ein': { toldDays: 'a while' }, bad: { startedOn: D } },
    dates: { 'dec:booking': D, 'step:ein': D, 'comp:waste': 'tomorrow' },
    locks: { 'step:ein': true } } };
  const p = G.normalize(raw);
  assert.deepEqual(p.ext.roadmap, {
    desk: { [NEXT_WEEK]: ['step:sup-list', 'step:biz-name'] },
    waits: { 'step:biz-register': { startedOn: D, toldDays: 21 } },
    dates: { 'dec:booking': D } });
  assert.equal(G.FORMAT, 15); assert.equal(G.build({ knowledge: K, asOf: D, answers: A(), progress: p, strict: true }).format, 15);
  // Nothing here is her own words, so all of it can be backed up.
  assert.deepEqual(G.shareable(p).ext.roadmap, p.ext.roadmap);
});

test('a plan with none of this is read exactly as before, and writing nothing changes nothing', () => {
  const p = begin();
  assert.equal(p.ext, undefined);
  assert.deepEqual(G.pinStep(p, K, 'step:sup-list', ''), p);
  assert.deepEqual(G.startWait(p, K, 'nope', D), p);
  const g = guide(p);
  assert.deepEqual(g.parts.errors, []);
  assert.equal(g.roadmap.empty, false); assert.equal(g.roadmap.complete, false);
});

test('quoted lead time works backwards to an actionable prerequisite and follows a changed launch date', () => {
  const plan = G.setWaitDays(begin(), K, 'step:biz-register', 21);
  const g = guide(plan);
  assert.equal(item(g, 'step:biz-name').latestStart, G.addDays(OPENING, -21));
  const moved = G.setBlank(plan, K, 'opening_date', G.addDays(OPENING, 7));
  assert.equal(item(guide(moved), 'step:biz-name').latestStart, G.addDays(OPENING, -14));
  assert.equal(item(g, 'step:biz-name').due, '');
});
