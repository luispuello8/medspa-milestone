// What Today is made of besides the desk: Service Safety, the Foundation pill, the four workspace candles, the
// Launch Blueprint and her calendar.
// Contract: docs/contracts/connected-engine.md, sections 2, 4, 5, 6 and 12.
// Parts: engine/parts/safety.js, foundation.js, candles.js, blueprint.js, calendar.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, MONDAY, OPENING, clone, A, input, guide, begin, vision, menu, lockedMenu, FIVE_VISITS, finished, CLEANSER, MASK, ENZYME } from './fixtures/connected-lib.mjs';

const item = (g, id) => g.roadmap.items.find(i => i.id === id);
const candle = (g, id) => g.candles.find(c => c.id === id);
const card = (g, id) => g.safety.services.find(s => s.id === id);
// The habits on her screen, each counted once however many of her services share it.
const habitIds = g => [...new Set(g.safety.services.flatMap(s => s.habits.flatMap(h => h.items.map(i => i.id))))];
const section = (g, id) => g.blueprint.sections.find(s => s.id === id);
const line = (g, sectionId, label) => section(g, sectionId).lines.find(l => l.label === label);
const MICRO = A({ services: ['skin', 'micro'] }), NURSE = A({ role: 'rn', services: ['micro', 'inject'] });

/* ---------- Service Safety ---------- */

test('Service Safety has a card for each service she opens with, and one for what every practice needs', () => {
  const g = guide(begin(), { answers: MICRO });
  assert.deepEqual(g.safety.services.map(s => s.id), ['skin', 'micro']);
  assert.deepEqual(card(g, 'micro').checks.map(i => i.id), ['comp:scope-micro', 'comp:device-training', 'comp:waste', 'comp:privacy']);
  assert.ok(g.safety.general.items.some(i => i.id === 'comp:license'));
  assert.equal(g.safety.general.label, K.connect.safety.general);
  // Every requirement the engine applies to her is shown once: under its services, or under "every practice".
  const shown = g.safety.services.flatMap(s => s.checks.map(i => i.id)).concat(g.safety.general.items.map(i => i.id));
  assert.deepEqual(shown.slice().sort(), g.comply.map(r => r.id).sort());
  // The count is her requirements and her habits, each once.
  assert.equal(g.safety.total, g.comply.length + habitIds(g).length); assert.equal(g.safety.open, g.safety.total); assert.equal(g.safety.done, 0);
});

test('a service with nothing published still has its card, and the card never reads as "nothing needed"', () => {
  // With no research published at all, which is how every new service starts.
  const K0 = clone(K); K0.safety = [];
  const g = G.build({ ...input(begin()), knowledge: K0, answers: MICRO }), skin = card(g, 'skin');
  assert.deepEqual(skin.items, []); assert.equal(skin.note, K.connect.safety.empty); assert.match(skin.note, /state board/);
  assert.deepEqual(skin.habits, []); assert.equal(skin.habitNote, K.connect.safety.noHabits);
  assert.equal(card(g, 'micro').note, ''); assert.equal(card(g, 'micro').habitNote, K.connect.safety.noHabits, 'requirements, and no habit yet');
  assert.equal(g.safety.count, 1, 'the switch counts the services that have items');
});

test('it never says she is compliant, approved, certified or cleared', () => {
  [guide(begin(), { answers: MICRO }), guide(begin(), { answers: NURSE })].forEach(g => {
    assert.doesNotMatch(JSON.stringify(g.safety), /\bcomplian(t|ce)\b|\bapproved\b|\bcertified\b|\bcleared\b/i);
    assert.match(g.safety.banner, /state board/i);
    g.safety.services.concat([g.safety.general]).forEach(c => c.items.forEach(i => assert.ok(['todo', 'onfile', 'na'].includes(i.status), i.id)));
  });
  // A scope question is hers to confirm with her board: the app records what she found, it never decides.
  assert.equal(card(guide(begin(), { answers: MICRO }), 'micro').items.find(i => i.id === 'comp:scope-micro').confirm, true);
});

test('an item two of her services share is one record: listed under each, counted once, ticked everywhere', () => {
  let g = guide(begin(), { answers: NURSE });
  const under = id => g.safety.services.filter(s => s.items.some(i => i.id === id)).map(s => s.id);
  assert.deepEqual(under('comp:waste'), ['micro', 'inject']);
  const waste = card(g, 'micro').items.find(i => i.id === 'comp:waste');
  assert.equal(waste.shared, true); assert.deepEqual(waste.sharedWith, ['Microneedling', 'Injectables']);
  assert.equal(card(g, 'micro').items.find(i => i.id === 'comp:device-training').shared, false);
  assert.equal(g.safety.total, g.comply.length + habitIds(g).length, 'a shared item is counted once');
  assert.ok(card(g, 'micro').total + card(g, 'inject').total + g.safety.general.total > g.safety.total);
  // On file once: on file under both.
  g = guide(G.setComply(begin(), K, 'comp:waste', 'onfile'), { answers: NURSE });
  g.safety.services.forEach(s => assert.equal(s.items.find(i => i.id === 'comp:waste').done, true, s.id));
  assert.equal(g.safety.done, 1);
});

test('a readiness item that is also work is the same record on her roadmap, in its tile and on her desk', () => {
  let p = G.pinStep(begin(), K, 'comp:waste', D);
  let g = guide(p, { answers: MICRO });
  const safety = card(g, 'micro').items.find(i => i.id === 'comp:waste'), task = item(g, 'comp:waste');
  assert.equal(safety.taskId, 'comp:waste'); assert.equal(safety.tile, 'vendors'); assert.equal(task.tile, 'vendors'); assert.equal(task.kind, 'paperwork');
  assert.equal(safety.week, MONDAY); assert.deepEqual(g.desk.steps.map(i => i.id), ['comp:waste']);
  // One write completes it in all three places.
  g = guide(G.setComply(p, K, 'comp:waste', 'onfile'), { answers: MICRO });
  assert.equal(card(g, 'micro').items.find(i => i.id === 'comp:waste').done, true);
  assert.equal(item(g, 'comp:waste').state, 'done'); assert.equal(item(g, 'comp:waste').completionSource, 'record');
  assert.equal(g.desk.state, 'cleared');
});

test('moving a service to Considering takes its card and its rows away, everywhere at once', () => {
  const p = G.setIntent(begin(), K, 'micro', 'considering', D), g = guide(p, { answers: MICRO });
  assert.deepEqual(g.safety.services.map(s => s.id), ['skin']);
  assert.equal(g.safety.count, 1, 'Facials keeps its own habit');
  assert.equal(JSON.stringify(g.safety).includes('safe:new-cartridge'), false, 'and the habits microneedling brought are gone');
  assert.equal(item(g, 'comp:waste'), undefined, 'and its work leaves her roadmap');
  assert.equal(g.comply.some(r => r.id === 'comp:scope-micro'), false);
});

test('a researched readiness item is shown only with the page it was read on and the day it was checked', () => {
  const K2 = clone(K), SHARPS = 'safe:sharps-container';
  K2.safety = [
    { id: SHARPS, services: ['micro', 'inject'], title: 'A sharps container in the room', note: 'Keep it within reach of where you treat.', source: { label: 'Example state board', url: 'https://example.org/sharps', checkedOn: '2026-11-20' } },
    { id: 'safe:waste-pickup', services: ['micro'], title: 'A pickup service for sharps', note: 'The same job as your waste pickup task.', task: 'comp:waste', source: { label: 'Example state board', url: 'https://example.org/pickup', checkedOn: '2026-11-20' } },
    { id: 'safe:laser-eyewear', services: ['devices'], title: 'Protective eyewear', note: 'For you and your client.', source: { label: 'Example state board', url: 'https://example.org/eyewear', checkedOn: '2026-11-20' } }];
  assert.deepEqual(G.validateKnowledge(K2).errors, []);
  const build = p => G.build({ ...input(p), knowledge: K2, answers: MICRO });
  let g = build(begin()), sharps = card(g, 'micro').items.find(i => i.id === SHARPS);
  assert.equal(sharps.from, 'research'); assert.deepEqual(sharps.source, { label: 'Example state board', url: 'https://example.org/sharps', checkedOn: '2026-11-20' });
  assert.deepEqual(sharps.services, ['micro'], 'only the services she opens with');
  assert.equal(JSON.stringify(g.safety).includes('safe:laser-eyewear'), false, 'an item for a service she does not offer is not shown');
  // She ticks it; the tick is hers and is dated.
  let p = G.checkSafety(begin(), K2, SHARPS, true, D);
  assert.deepEqual(p.ext.safety, { checks: { [SHARPS]: D } });
  sharps = card(build(p), 'micro').items.find(i => i.id === SHARPS);
  assert.equal(sharps.done, true); assert.equal(sharps.checkedOffOn, D);
  assert.equal(G.checkSafety(p, K2, SHARPS, false, D).ext, undefined);
  // An item that is the same as a roadmap task has no tick of its own.
  assert.equal(G.checkSafety(begin(), K2, 'safe:waste-pickup', true, D).ext, undefined);
  assert.equal(card(build(G.setComply(begin(), K2, 'comp:waste', 'onfile')), 'micro').items.find(i => i.id === 'safe:waste-pickup').done, true);
  // Without a source, or with a claim, it cannot be published.
  const bad = clone(K2); delete bad.safety[0].source; bad.safety[2].title = 'Board approved eyewear';
  const errors = G.validateKnowledge(bad).errors.join(' | ');
  assert.match(errors, /safe:sharps-container: needs the page it was read on/); assert.match(errors, /safe:laser-eyewear: wording must not claim/);
});

test('Service Safety comes in two parts: habits by service in the order of a visit, and credentials listed once', () => {
  const g = guide(begin(), { answers: NURSE }), s = g.safety;
  assert.equal(s.state, 'ready'); assert.equal(s.pick, ''); assert.equal(s.role, 'Registered nurse'); assert.equal(s.kicker, K.connect.safety.kicker);
  assert.equal(s.habitsLabel, K.connect.safety.habits); assert.equal(s.credentials.label, K.connect.safety.credentials);
  // Part one: before, during, after, and every line carries the page it was read on.
  assert.deepEqual(card(g, 'micro').habits.map(h => h.id), ['before', 'during', 'after']);
  assert.deepEqual(card(g, 'micro').habits.map(h => h.label), ['Before', 'During', 'After']);
  s.services.forEach(c => c.habits.forEach(h => h.items.forEach(i => {
    assert.equal(i.from, 'research', i.id); assert.equal(i.phase, h.id, i.id); assert.match(i.source.url, /^https:/, i.id); assert.ok(i.source.checkedOn, i.id);
  })));
  assert.ok(card(g, 'inject').habits.find(h => h.id === 'during').items.some(i => i.id === 'safe:one-needle'));
  assert.equal(card(g, 'micro').habitNote, '');
  // Part two: a requirement two of her services share is one row, and a habit is not a credential.
  const ids = s.credentials.services.items.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.slice().sort(), ['comp:device-training', 'comp:privacy', 'comp:scope-inject', 'comp:supervision', 'comp:waste']);
  assert.deepEqual(s.credentials.services.items.find(i => i.id === 'comp:waste').serviceNames, ['Microneedling', 'Injectables']);
  assert.deepEqual(s.credentials.general.items.map(i => i.id), s.general.items.map(i => i.id));
  assert.equal(s.credentials.services.items.some(i => i.phase), false);
  // Every item is in exactly one part.
  assert.equal(habitIds(g).length + ids.length + s.general.items.length, s.total);
});

test('with no service chosen nothing is locked: every practice still shows, and one line points to Services', () => {
  const s = guide(begin(), { answers: A({ services: [] }) }).safety;
  assert.equal(s.state, 'none'); assert.equal(s.pick, K.connect.safety.pick); assert.doesNotMatch(s.pick, /unlock/i);
  assert.deepEqual(s.services, []); assert.deepEqual(s.credentials.services.items, []);
  assert.ok(s.general.items.length >= 4, 'what every practice needs is given either way');
});

test('a habit two of her services share is one tick, and a habit follows the service, not the license', () => {
  const g = guide(G.checkSafety(begin(), K, 'safe:sharps-in-reach', true, D), { answers: NURSE });
  ['micro', 'inject'].forEach(id => assert.equal(card(g, id).habits[0].items.find(i => i.id === 'safe:sharps-in-reach').done, true, id));
  assert.equal(g.safety.done, 1);
  const habitsOf = answers => card(guide(begin(), { answers }), 'micro').habits.flatMap(h => h.items.map(i => i.id));
  assert.deepEqual(habitsOf(A({ role: 'esthetician', services: ['micro'] })), habitsOf(A({ role: 'rn', services: ['micro'] })));
  // A license she has not named is not shown as one.
  assert.equal(guide(begin(), { answers: A({ role: 'unsure' }) }).safety.role, '');
  assert.equal(guide(begin()).safety.role, 'Licensed esthetician');
});

test('every published habit says where it was read and when, and Facials no longer reads as nothing published', () => {
  assert.ok(K.safety.length >= 10);
  K.safety.forEach(x => {
    assert.ok(['before', 'during', 'after'].includes(x.phase), x.id);
    assert.match(x.source.url, /^https:/, x.id); assert.equal(x.source.checkedOn.length, 10, x.id); assert.ok(x.source.label, x.id);
  });
  const skin = card(guide(begin()), 'skin');
  assert.equal(skin.note, ''); assert.deepEqual(skin.habits.map(h => h.id), ['before','during','after']);
  const bad = clone(K); bad.safety[0].phase = 'sometime';
  assert.match(G.validateKnowledge(bad).errors.join(' | '), /phase must be before, during or after/);
});

/* ---------- Foundation ---------- */

test('the Foundation pill counts the questions she answered; "not sure" is not an answer', () => {
  const g = guide(begin());
  // Candle 00 (Build 175) added her opening strategy and what matters most: 14 questions.
  assert.equal(g.foundation.total, 14); assert.equal(g.foundation.answered, 11); assert.equal(g.foundation.complete, false);
  assert.deepEqual(g.foundation.fields.filter(f => !f.answered).map(f => f.id), ['team', 'strategy', 'priority']);
  const unsure = guide(begin(), { answers: A({ role: 'unsure', region: 'undecided' }) });
  assert.equal(unsure.foundation.answered, 9);
  assert.equal(guide(begin(), { answers: A({ team: 'solo' }) }).foundation.complete, false, 'Candle 00 still asks two questions');
  const both = G.setFoundation(G.setFoundation(begin(), K, 'strategy', 'lean'), K, 'priority', 'startup');
  assert.equal(guide(both, { answers: A({ team: 'solo' }) }).foundation.complete, true);
});

test('two answers can also be given inside the app: her opening date and her services', () => {
  const answers = A({ services: [] });
  let g = guide(G.begin({}, D), { answers });
  assert.deepEqual(g.foundation.fields.filter(f => ['target', 'services'].includes(f.id)).map(f => f.answered), [false, false]);
  g = guide(G.setIntent(begin(), K, 'skin', 'open', D), { answers });
  assert.deepEqual(g.foundation.fields.filter(f => ['target', 'services'].includes(f.id)).map(f => f.answered), [true, true]);
});

test('Foundation says what it already did for her, and never puts a dollar value on what she owns', () => {
  const g = guide(begin(), { answers: A({ foundation: 'started', owned: ['chair'] }) });
  assert.deepEqual(g.foundation.credited.map(c => c.id), ['step:biz-name']);
  assert.equal(g.foundation.credited[0].tile, 'business'); assert.equal(g.foundation.creditedCount, 1);
  assert.deepEqual(g.foundation.owned.map(o => o.id), ['chair']); assert.equal(g.foundation.ownedCount, 1);
  assert.equal(g.foundation.ownedValue, null, 'it knows she owns a bed, not what the bed is worth');
});

/* ---------- the four workspace candles ---------- */

test('four candles, in order, unlit on a new plan', () => {
  const g = guide(begin());
  assert.deepEqual(g.candles.map(c => [c.id, c.n, c.label, c.state]), [['services', '01', 'Services', 'unlit'], ['menu', '02', 'My Menu', 'unlit'], ['money', '03', 'Money', 'unlit'], ['milestone', '04', 'My Road', 'unlit']]);
  assert.ok(g.candles.every(c => c.action === 'start'));
});

/* Her vision as in vision(), not saved yet. */
function draftVision() {
  let p = G.setApproaches(G.setIntent(begin(), K, 'skin', 'open', D), K, 'skin', ['hands-on'], D);
  [CLEANSER, MASK, ENZYME].forEach(id => { p = G.collect(p, K, id, { state: 'planned' }, D); });
  return p;
}

test('01 Services: ember while she builds her vision, lit once she saves it, and it follows her vision as it stands (Build 227)', () => {
  let p = draftVision();
  assert.deepEqual([candle(guide(p), 'services').state, candle(guide(p), 'services').action], ['ember', 'complete']);
  p = G.completeServiceVision(input(p), 'know');
  assert.deepEqual([candle(guide(p), 'services').state, candle(guide(p), 'services').note], ['lit', 'complete']);
  assert.equal(candle(guide(G.unlockServiceVision(p)), 'services').state, 'lit', 'nothing to unlock');
  assert.equal(candle(guide(G.collect(p, K, ENZYME, null, D)), 'services').state, 'lit', 'she changes her vision, each service still has a pick, and it stays lit');
  // Build 227 (the founder: "all these cards need to be attached to real outcomes"). Lit means saved AND still complete.
  let emptied = p;
  [CLEANSER, MASK, ENZYME].forEach(id => { emptied = G.collect(emptied, K, id, null, D); });
  const out = guide(emptied);
  assert.equal(out.vision.saved, true, 'her vision is still saved');
  assert.deepEqual([candle(out, 'services').state, candle(out, 'services').action], ['ember', 'complete'], 'every product removed: the candle is an ember again');
  assert.deepEqual([out.homeJourney.suggested, out.homeJourney.next.chapter, out.homeJourney.next.title], ['services', 'services', 'Finish your service vision.'], 'and Services is the one to finish, first');
  assert.equal(out.homeJourney.chapters.find(x => x.id === 'services').state, 'ember');
  assert.equal(candle(guide(G.collect(emptied, K, MASK, { state: 'planned' }, D)), 'services').state, 'lit', 'one pick again and it lights by itself: nothing to save twice');
  assert.equal(candle(guide(G.setIntent(p, K, 'micro', 'considering', D)), 'services').state, 'ember', 'a service added with nothing picked yet is not a finished vision');
  assert.equal(candle(guide(vision()), 'services').state, 'lit');
  // Services that only came from the questionnaire do not start the candle.
  assert.equal(candle(guide(begin(), { answers: MICRO }), 'services').state, 'unlit');
});

test('02 My Menu: ember with an offer still to price, lit once a treatment is priced and timed, and lit while she edits (Build 154)', () => {
  const draft = G.setOffering(vision(), K, { name: 'Classic Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [], status: 'ready' }, D);
  assert.equal(candle(guide(draft), 'menu').state, 'ember');
  const p = menu();
  assert.equal(candle(guide(p), 'menu').state, 'lit');
  assert.equal(candle(guide(lockedMenu()), 'menu').state, 'lit');
  assert.equal(candle(guide(G.unlockMenu(p)), 'menu').state, 'lit', 'nothing to unlock');
  const first = guide(p).vision.offerings.find(o => o.kind === 'treatment');
  assert.equal(candle(guide(G.setOffering(p, K, { id: first.id, amount: 95 }, D)), 'menu').state, 'lit', 'a new price keeps it lit');
});

test('03 Money: lit only by her review of her numbers as they stand, and it goes back to ember when they change', () => {
  let p = lockedMenu();
  assert.equal(candle(guide(p), 'money').state, 'unlit', 'a finished menu alone does not start Money');
  p = G.setCapital(p, 5000);
  assert.deepEqual([candle(guide(p), 'money').state, candle(guide(p), 'money').action], ['ember', 'review']);
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D);
  assert.deepEqual([candle(guide(p), 'money').state, candle(guide(p), 'money').note], ['lit', 'reviewed']);
  // Building the guide again, or on another day, does not un-light it.
  assert.equal(candle(guide(p, { asOf: G.addDays(D, 3) }), 'money').state, 'lit');
  // A number changes: she reviewed something that is no longer her plan.
  p = G.setCost(p, K, 'cost:rent', { amount: 900, kind: 'quote' });
  assert.deepEqual([candle(guide(p), 'money').state, candle(guide(p), 'money').note, candle(guide(p), 'money').action], ['ember', 'changed', 'review']);
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D);
  assert.equal(candle(guide(p), 'money').state, 'lit');
});

test('04 My Milestone: started by her own action, never by credit; lit when everything she needs is resolved', () => {
  // Credited steps do not start it.
  assert.equal(candle(guide(begin(), { answers: A({ foundation: 'started' }) }), 'milestone').state, 'unlit');
  // A step on her desk does. So does a wait, and a step she ticked.
  assert.equal(candle(guide(G.pinStep(begin(), K, 'step:sup-list', D)), 'milestone').state, 'ember');
  assert.equal(candle(guide(G.startWait(begin(), K, 'step:biz-register', D)), 'milestone').state, 'ember');
  assert.equal(candle(guide(G.setStep(begin(), K, 'step:sup-list', true, D)), 'milestone').state, 'ember');
  // Everything done.
  const g = guide(finished());
  assert.equal(g.roadmap.complete, true); assert.equal(g.roadmap.counts.open, 0);
  assert.deepEqual([candle(g, 'milestone').state, candle(g, 'milestone').note], ['lit', 'complete']);
  assert.ok(g.tiles.every(t => t.state === 'complete' && t.percent === 100));
  assert.equal(g.desk.state, 'complete'); assert.equal(g.desk.suggested, null);
  assert.equal(g.pace.status, 'ahead', 'everything done with days left is ahead (1.8.44)'); assert.equal(g.feasibility.status, 'reachable'); assert.deepEqual(g.feasibility.waiting, []);
});

test('Today is on one candle at a time: the first that is not lit, with the words for what to do there', () => {
  const W = K.connect.candleFocus;
  let g = guide(begin()), f = g.candleFocus;
  assert.deepEqual([f.lit, f.total, f.candle, f.action, f.state], [0, 4, 'services', 'start', 'unlit']);
  assert.deepEqual([f.kicker, f.title, f.cta, f.hint, f.tap], ['Candle 01 · Services', W.next.services.start.title, W.next.services.start.cta, W.hints.start, W.tap]);
  assert.deepEqual(g.candles.map(c => c.current), [true, false, false, false]);
  assert.deepEqual(g.candles.map(c => c.status), Array(4).fill(W.states.unlit));
  // A candle she has started says Continue.
  f = guide(draftVision()).candleFocus;
  assert.deepEqual([f.candle, f.action, f.hint, f.title], ['services', 'complete', W.hints.continue, W.next.services.complete.title]);
  // Services and My Menu complete: she is on Money, then on My Milestone once she has reviewed her numbers.
  let p = G.completeServiceVision(input(lockedMenu()), 'know');
  assert.deepEqual(guide(p).candles.map(c => c.state), ['lit', 'lit', 'unlit', 'unlit']);
  f = guide(p).candleFocus; assert.deepEqual([f.lit, f.candle, f.action], [2, 'money', 'start']);
  p = G.setCapital(p, 5000); assert.equal(guide(p).candleFocus.action, 'review');
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D); f = guide(p).candleFocus;
  assert.deepEqual([f.lit, f.candle, f.action, f.kicker], [3, 'milestone', 'start', 'Candle 04 · My Road']);
  assert.equal(guide(G.pinStep(p, K, 'step:sup-list', D)).candleFocus.action, 'continue');
});

test('a candle that opens again is the one she is on again, and with all four lit the card says so', () => {
  const W = K.connect.candleFocus;
  let p = G.setCapital(G.completeServiceVision(input(lockedMenu()), 'know'), 5000);
  p = G.reviewMoney(p, K, guide(p).money.review.rev, D);
  assert.equal(guide(p).candleFocus.candle, 'milestone');
  // Nothing is locked (Build 154): unlocking changes nothing, and she stays on My Milestone.
  assert.equal(guide(G.unlockMenu(p)).candleFocus.candle, 'milestone');
  // Her numbers change after her review: Money says so in its own words.
  const moved = guide(G.setCost(p, K, 'cost:rent', { amount: 900, kind: 'quote' })).candleFocus;
  assert.deepEqual([moved.candle, moved.action, moved.title, moved.hint], ['money', 'changed', W.next.money.changed.title, W.hints.continue]);
  // Everything done, and her numbers reviewed as they stand.
  let all = finished(p);
  if (!guide(all).money.review.current) all = G.reviewMoney(all, K, guide(all).money.review.rev, D);
  const g = guide(all), f = g.candleFocus;
  assert.deepEqual(g.candles.map(c => c.state), ['lit', 'lit', 'lit', 'lit']);
  assert.deepEqual([f.lit, f.candle, f.action, f.kicker, f.title, f.cta, f.hint], [4, '', '', W.done.kicker, W.done.title, W.done.cta, '']);
  assert.ok(g.candles.every(c => !c.current && c.status === W.states.lit));
  // The words are checked when the knowledge is published.
  const bad = clone(K); delete bad.connect.candleFocus.next.money.changed;
  assert.match(G.validateKnowledge(bad).errors.join(' | '), /candle money changed title/);
});

/* ---------- the Launch Blueprint ---------- */

test('the Blueprint is ready once Services, My Menu and Money each have something in them', () => {
  assert.deepEqual([guide(begin()).blueprint.ready, guide(begin()).blueprint.missing], [false, ['services', 'menu', 'money']]);
  assert.deepEqual(guide(vision()).blueprint.missing, ['menu', 'money']);
  assert.deepEqual(guide(lockedMenu()).blueprint.missing, ['money']);
  const g = guide(G.setCapital(lockedMenu(), 5000));
  assert.equal(g.blueprint.ready, true); assert.deepEqual(g.blueprint.missing, []);
  assert.deepEqual(g.blueprint.sections.map(s => s.id), ['studio', 'vision', 'menu', 'money', 'roadmap']);
  assert.equal(g.blueprint.title, 'Launch Blueprint'); assert.equal(g.blueprint.asOf, D); assert.equal(g.blueprint.asOfLabel, 'December 3, 2026');
});

test('every figure in the Blueprint is the figure Money shows: it works out nothing of its own', () => {
  let p = G.setCapital(lockedMenu(), 5000);
  p = G.setCost(p, K, 'cost:business-registration', { amount: 500, kind: 'quote' });
  p = G.setCost(p, K, 'cost:location-deposit', { amount: 1100, kind: 'quote' });
  p = G.payCost(p, K, 'cost:location-deposit', { amount: 1100, on: D });
  p = G.setCost(p, K, 'cost:rent', { amount: 900, kind: 'quote' });
  p = G.setVisitMix(p, K, FIVE_VISITS);
  const g = guide(p), m = g.money;
  assert.equal(line(g, 'money', 'Startup budget').amount, m.setup.total);
  assert.equal(line(g, 'money', 'Paid so far').amount, m.setup.paid); assert.equal(m.setup.paid, 1100);
  assert.equal(line(g, 'money', 'Still to fund').amount, m.setup.remaining);
  assert.equal(line(g, 'money', 'What you can invest').amount, 5000);
  assert.equal(line(g, 'money', 'Monthly costs').amount, m.board.monthly.total);   // Money's Monthly tab: her amounts and sourced estimates (Build 255)
  // Lines she has not priced make the total "at least", and are named or counted, never filled in.
  assert.equal(m.setup.unknown > 0, true);
  assert.match(line(g, 'money', 'Startup budget').value, /^At least \$1,600$/);
  assert.ok(section(g, 'money').open.some(o => /still need an amount|^Amount needed: /.test(o)));
  // Her menu, at her prices.
  assert.deepEqual(section(g, 'menu').lines.map(l => [l.label, l.amount]), [['Classic Facial', 80], ['Glow Series', 270], ['Enzyme Boost', 20]]);
  assert.match(line(g, 'menu', 'Glow Series').value, /3 visits/);
});

test('break-even appears only when her own numbers give one, and is named as open when they do not', () => {
  let p = G.setCapital(lockedMenu(), 5000);
  assert.equal(line(guide(p), 'money', 'Break-even'), undefined);
  assert.ok(section(guide(p), 'money').open.length > 0);
  // Her five-visit month, what a visit uses, and every monthly cost she has.
  p = G.setVisitMix(p, K, FIVE_VISITS);
  guide(p).money.visit.sharpen.filter(x => x.kind === 'supply-cost').forEach(x => { p = G.setSupplyCost(p, K, x.ref, 15); });
  guide(p).money.monthly.groups.flatMap(g => g.lines).forEach(l => { p = G.setCost(p, K, l.id, { amount: l.id === 'cost:rent' ? 1000 : 100, kind: 'quote' }); });
  const g = guide(p), mix = g.money.visit.mix;
  assert.equal(g.money.visit.fixedComplete, true); assert.ok(mix.breakEvenPerMonth > 0);
  assert.equal(line(g, 'money', 'Break-even').value, mix.breakEvenPerMonth + ' visits a month (' + mix.breakEvenPerWeek + ' a week)');
  assert.equal(line(g, 'money', 'Modeled visit').amount, mix.perVisit); assert.equal(mix.perVisit, 90);
});

test('the Blueprint says which moment it is: the same plan gives the same rev, a changed plan a new one', () => {
  const p = G.setCapital(lockedMenu(), 5000);
  assert.equal(guide(p).blueprint.rev, guide(clone(p)).blueprint.rev);
  assert.match(guide(p).blueprint.rev, /^[0-9a-f]{8}$/);
  assert.notEqual(guide(G.setCapital(p, 6000)).blueprint.rev, guide(p).blueprint.rev);
  assert.notEqual(guide(G.setStep(p, K, 'step:sup-apply', true, D)).blueprint.rev, guide(p).blueprint.rev);
});

test('the Blueprint is her plan, never a promise: no lender language, estimates stay estimates', () => {
  let p = G.setCapital(lockedMenu(), 5000);
  p = G.setCost(p, K, 'cost:business-registration', { amount: 400, kind: 'allowance' });
  const g = guide(p), text = G.blueprintText(input(p));
  assert.match(g.blueprint.disclaimer, /not been audited/); assert.match(g.blueprint.disclaimer, /not financial or legal advice/);
  assert.doesNotMatch(text, /lender|investor|guarantee|bank-ready|complian|approved|certified/i);
  assert.equal(line(g, 'money', 'Your estimates outside verified costs').amount, 400);
  assert.doesNotMatch(text, /undefined|null|NaN|\[object/);
  assert.doesNotMatch(text, /—/);
  // The text is the same model, line for line.
  ['1. ', '2. ', '3. ', '4. ', '5. '].forEach((n, at) => assert.ok(text.includes(n + g.blueprint.sections[at].title)));
  g.blueprint.sections.forEach(s => { s.lines.forEach(l => assert.ok(text.includes('   ' + l.label + ': ' + l.value))); s.open.forEach(o => assert.ok(text.includes('   Still open: ' + o))); });
  assert.equal(g.blueprint.openCount, g.blueprint.sections.reduce((n, s) => n + s.open.length, 0));
  assert.ok(text.trimEnd().endsWith(g.blueprint.disclaimer));
});

test('with no date the Blueprint says she is planning, and names no date', () => {
  const g = guide(G.begin({}, D));
  assert.equal(line(g, 'studio', 'Opening day').value, 'Planning, no date set yet');
  assert.equal(line(g, 'roadmap', 'Your date').value, K.connect.roadmap.copy.planning);
  assert.equal(line(guide(begin()), 'studio', 'Opening day').value, 'March 11, 2027');
});

test('her notes stay out of the Blueprint', () => {
  let p = G.setCapital(lockedMenu(), 5000);
  p = G.noteStep(p, K, 'step:biz-register', 'Dana at the front desk, extension 4471');
  assert.doesNotMatch(G.blueprintText(input(p)), /Dana|4471/);
  assert.doesNotMatch(JSON.stringify(guide(p).blueprint), /Dana|4471/);
});

/* ---------- her calendar ---------- */

test('her calendar holds only what she committed to and facts with a date, never a suggestion', () => {
  const g = guide(begin());
  assert.deepEqual(g.calendar.events.map(e => [e.kind, e.date, e.title]), [['opening', OPENING, 'Opening day']]);
  assert.ok(g.recommended.some(i => i.suggestedDue), 'there are suggestions, and none of them is an event');
  assert.deepEqual(guide(G.begin({}, D)).calendar.events, []);
});

test('each kind of commitment is an event: a dated step, a week on her desk, a wait she was given days for, a renewal', () => {
  let p = G.pinStep(begin(), K, 'step:sup-list', D);
  p = G.dateStep(p, K, 'step:biz-name', G.addDays(D, 4));
  p = G.startWait(p, K, 'step:biz-register', D);
  p = G.setWaitDays(p, K, 'step:biz-register', 21);
  p = G.setComply(p, K, 'comp:license', 'onfile', G.addDays(D, 300));
  const events = guide(p).calendar.events, of = kind => events.find(e => e.kind === kind);
  assert.deepEqual(events.map(e => e.kind), ['week', 'task', 'wait', 'opening', 'renewal'], 'in date order');
  assert.deepEqual([of('week').date, of('week').end, of('week').ref], [MONDAY, G.addDays(MONDAY, 6), 'step:sup-list']);
  assert.match(of('week').title, /^This week: /);
  assert.deepEqual([of('task').date, of('task').end, of('task').ref], [G.addDays(D, 4), G.addDays(D, 4), 'step:biz-name']);
  assert.deepEqual([of('wait').date, of('wait').ref, of('wait').note], [G.addDays(D, 21), 'step:biz-register', 'Waiting on your state']);
  assert.match(of('wait').title, /^Check on: /);
  assert.deepEqual([of('renewal').date, of('renewal').ref], [G.addDays(D, 300), 'comp:license']);
  // A wait with no days from her is not an event: there is no date to put it on.
  assert.equal(guide(G.startWait(begin(), K, 'step:biz-register', D)).calendar.events.some(e => e.kind === 'wait'), false);
  // Done is done: it leaves her calendar.
  assert.equal(guide(G.setStep(p, K, 'step:biz-name', true, D)).calendar.events.some(e => e.ref === 'step:biz-name'), false);
});

test('one event per task, for good: moving the date moves the same event', () => {
  const first = G.dateStep(begin(), K, 'step:biz-name', G.addDays(D, 4)), moved = G.dateStep(first, K, 'step:biz-name', G.addDays(D, 11));
  const a = guide(first).calendar.events.find(e => e.ref === 'step:biz-name'), b = guide(moved).calendar.events.find(e => e.ref === 'step:biz-name');
  assert.equal(a.uid, 'step:biz-name@medspamilestone.com'); assert.equal(b.uid, a.uid); assert.notEqual(b.date, a.date);
  // From a week on her desk to a day she chose: still the same event.
  const pinned = G.pinStep(begin(), K, 'step:biz-name', D);
  assert.equal(guide(pinned).calendar.events.find(e => e.ref === 'step:biz-name').uid, a.uid);
  assert.equal(guide(G.dateStep(pinned, K, 'step:biz-name', G.addDays(D, 2))).calendar.events.filter(e => e.ref === 'step:biz-name').length, 1);
  const uids = guide(moved).calendar.events.map(e => e.uid);
  assert.equal(new Set(uids).size, uids.length);
});

test('the calendar file is a snapshot she adds herself: valid, with what is still ahead', () => {
  let p = G.pinStep(begin(), K, 'step:sup-list', D);
  p = G.dateStep(p, K, 'step:biz-name', G.addDays(D, 4));
  p = G.dateStep(p, K, 'step:room-measure', G.addDays(D, -5));
  p = G.setComply(p, K, 'comp:license', 'onfile', G.addDays(D, 300));
  const file = G.calendarFile(input(p)), lines = file.split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCALENDAR'); assert.equal(lines[lines.length - 2], 'END:VCALENDAR'); assert.equal(lines[lines.length - 1], '');
  assert.equal(file.includes('\n') && !/[^\r]\n/.test(file), true, 'calendar files use CRLF');
  const uids = lines.filter(l => l.startsWith('UID:')).map(l => l.slice(4));
  assert.deepEqual(uids.slice().sort(), ['comp:license-renewal', 'opening', 'step:biz-name', 'step:sup-list'].map(u => u + '@medspamilestone.com').sort(), 'a date already behind her is left out; a week still running is kept');
  // The week spans Monday to Sunday.
  const at = lines.indexOf('UID:step:sup-list@medspamilestone.com');
  assert.equal(lines[at + 3], 'DTSTART;VALUE=DATE:' + MONDAY.replace(/-/g, '')); assert.equal(lines[at + 4], 'DTEND;VALUE=DATE:' + G.addDays(MONDAY, 7).replace(/-/g, ''));
  assert.ok(file.includes('TRIGGER:-P30D'), 'a renewal reminds her a month ahead');
  // A newer file wins over an older one in her calendar.
  const seq = text => Number(text.match(/SEQUENCE:(\d+)/)[1]);
  assert.ok(seq(G.calendarFile(input(p, { asOf: G.addDays(D, 1) }))) > seq(file));
  // It says what it is.
  assert.doesNotMatch(file, /google/i);
});

/* ---------- all of it together ---------- */

test('one plan, one guide: every part reads the same records, on a new plan and on a finished one', () => {
  [begin(), G.begin({}, D), vision(), lockedMenu(), finished()].forEach(p => {
    const g = guide(p);
    assert.deepEqual(g.parts.errors, []);
    assert.deepEqual(g.parts.installed, ['inventory', 'ledger', 'visit', 'roadmap', 'facts', 'profits', 'desk', 'safety', 'foundation', 'direction', 'candles', 'blueprint', 'calendar', 'search', 'room', 'today', 'brand', 'sheet', 'supplies']);
    // The desk, the tiles and the order all hold roadmap items, by id.
    const ids = new Set(g.roadmap.items.map(i => i.id));
    g.desk.steps.concat(g.recommended, g.completedSteps).forEach(i => assert.ok(ids.has(i.id)));
    g.tiles.forEach(t => t.items.forEach(id => assert.ok(ids.has(id))));
    g.calendar.events.forEach(e => { if (e.ref) assert.ok(ids.has(e.ref) || g.comply.some(r => r.id === e.ref)); });
    // The guide is plain data: it survives being sent as JSON.
    assert.deepEqual(JSON.parse(JSON.stringify(g)).tiles, g.tiles);
  });
});

/* ---------- changing a Foundation answer inside the app ---------- */

test('she changes an answer in the app: it stands over the questionnaire, which is never edited', () => {
  const answers = A(), before = JSON.stringify(answers);
  let p = G.setFoundation(begin(), K, 'region', 'Texas');
  assert.deepEqual(p.ext.foundation, { answers: { region: 'Texas' } });
  const g = guide(p, { answers }), field = g.foundation.fields.find(f => f.id === 'region');
  assert.deepEqual([field.value, field.from, field.edit, field.answered], ['Texas', 'app', 'answer', true]);
  assert.equal(g.foundation.answers.region, 'Texas');
  assert.equal(line(g, 'studio', 'State').value, 'Texas', 'and everything that reads her answers reads the new one');
  assert.equal(JSON.stringify(answers), before, 'her questionnaire answers are untouched: they are how the app knows this plan is hers');
  assert.equal(G.foundationAnswers(answers, p, K).region, 'Texas');
  assert.deepEqual(G.foundationAnswers(answers, begin(), K), answers);
  // An untouched field says where its answer came from.
  assert.deepEqual(g.foundation.fields.find(f => f.id === 'location').from, 'assessment');
  assert.deepEqual([g.foundation.fields.find(f => f.id === 'team').from, g.foundation.fields.find(f => f.id === 'team').answered], ['', false]);
  // Taking her change away brings the questionnaire answer back.
  p = G.setFoundation(p, K, 'region', '');
  assert.equal(p.ext, undefined); assert.equal(guide(p).foundation.answers.region, 'Massachusetts');
});

test('a changed answer changes what follows from it, and touches nothing she recorded', () => {
  // She said she had not started her business; she has now. And she owns her bed after all.
  let p = G.pinStep(begin(), K, 'step:sup-list', D);
  p = G.setCost(p, K, 'cost:rent', { amount: 900, kind: 'quote' }, D);
  const kept = JSON.stringify([p.ext.roadmap, p.ext.ledger, p.steps, p.buy]);
  p = G.setFoundation(p, K, 'foundation', 'started');
  p = G.setFoundation(p, K, 'owned', ['chair']);
  const g = guide(p);
  assert.equal(item(g, 'step:biz-name').completionSource, 'foundation', 'the step her new answer covers is credited');
  assert.deepEqual(g.foundation.owned.map(o => o.id), ['chair']);
  assert.deepEqual(g.foundation.fields.find(f => f.id === 'owned').value, ['chair']);
  assert.equal(JSON.stringify([p.ext.roadmap, p.ext.ledger, p.steps, p.buy]), kept);
  assert.deepEqual(g.desk.steps.map(i => i.id), ['step:sup-list']); assert.equal(g.money.expenses['cost:rent'].amount, 900);
  // "None of these" is an answer; it is not the same as taking her change away.
  p = G.setFoundation(p, K, 'owned', []);
  assert.deepEqual(p.ext.foundation.answers.owned, []);
  assert.deepEqual(guide(p, { answers: A({ owned: ['chair'] }) }).foundation.owned, []);
});

test('each field says which write changes it, and only a choice is ever kept', () => {
  const edits = Object.fromEntries(guide(begin()).foundation.fields.map(f => [f.id, f.edit]));
  assert.deepEqual([edits.role, edits.team, edits.services, edits.target, edits.region, edits.owned], ['profile', 'profile', 'services', 'date', 'answer', 'answer']);
  // Her license, her services and her date have their own homes; this write leaves them alone.
  ['role', 'team', 'services', 'target', 'nope', '__proto__'].forEach(id => assert.equal(G.setFoundation(begin(), K, id, 'rn').ext, undefined, id));
  // Not a choice: a sentence, markup, a list where one value belongs, a value where a list belongs.
  ['I am not sure, maybe Texas or somewhere warmer than here', '<b>Texas</b>', ['Texas'], 7, {}].forEach(bad => assert.equal(G.setFoundation(begin(), K, 'region', bad).ext, undefined));
  assert.equal(G.setFoundation(begin(), K, 'owned', 'chair').ext, undefined);
  // A bad value does not wipe a good one.
  const good = G.setFoundation(begin(), K, 'region', 'Texas');
  assert.deepEqual(G.setFoundation(good, K, 'region', '<b>x</b>'), good);
  // Her license set in Services shows here as changed in the app.
  const g = guide(G.setFoundation(G.setFoundation(G.setPlanningProfile(begin(), 'rn', 'solo'), K, 'strategy', 'elevated'), K, 'priority', 'tech'));
  assert.deepEqual(['role', 'team'].map(id => { const f = g.foundation.fields.find(x => x.id === id); return [f.value, f.from]; }), [['rn', 'app'], ['solo', 'app']]);
  assert.equal(g.foundation.complete, true);
  // What is saved is checked on the way in, and is part of her backup: it holds choices, never her own words.
  const raw = { ...begin(), ext: { foundation: { answers: { region: 'Texas', owned: ['chair', 'chair', 'linens'], blocker: 'a long sentence that is clearly her own words and not a choice', __proto__: 'x', digital: 'email' } } } };
  assert.deepEqual(G.normalize(raw).ext.foundation, { answers: { region: 'Texas', owned: ['chair', 'linens'], digital: 'email' } });
  assert.deepEqual(G.shareable(good).ext.foundation, good.ext.foundation);
});

test('her plan is still her plan after a Foundation change: the device and the online copy are told apart by the questionnaire', async () => {
  const C = (await import('node:module')).createRequire(import.meta.url)('../public/companion-logic.js');
  const answers = A(), p = G.setFoundation(G.setPlanningProfile(begin(), 'rn', 'solo'), K, 'region', 'Texas');
  assert.equal(C.sameFounder(answers, answers), true);
  assert.equal(guide(p, { answers }).foundation.answers.region, 'Texas');
  assert.equal(C.sameFounder(JSON.parse(JSON.stringify(answers)), answers), true, 'nothing she changed in the app altered the answers the comparison reads');
  // A plan that holds only what the new parts keep is still progress worth keeping.
  assert.equal(C.hasProgress(G.begin({}, D)), false);
  assert.equal(C.hasProgress(G.pinStep(G.begin({}, D), K, 'step:sup-list', D)), true);
  assert.equal(C.hasProgress(G.setFoundation(G.begin({}, D), K, 'region', 'Texas')), true);
});
