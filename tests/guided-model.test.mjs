import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const window = {};
new Function('window', ['launch-model.js', 'launch-personalization.js']
  .map(name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8'))
  .join('\n'))(window);
const M = window.MMModel;

function profile(overrides = {}) {
  return {
    blocker: 'room', stage: 'planning', services: ['skin', 'micro'],
    microDevice: 'consider', region: 'Rhode Island', role: 'np',
    foundation: 'new', location: 'looking', team: 'solo', owned: ['chair'],
    suppliers: 'new', digital: ['booking', 'payments'], platform: 'gg',
    email: 'google', budget: '5to15', target: '', ...overrides
  };
}

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

test('operating assessment keeps an optional milestone while pre-opening date questions stay unchanged', () => {
  const a = profile({ stage: 'operating' });
  const baselineTarget = M.Q.find(q => q.id === 'target');
  const operating = M.questions(a);
  const target = operating.find(q => q.id === 'target');
  assert.ok(!operating.some(q => q.id === 'budget'));
  assert.match(target.title, /next milestone/);
  assert.equal(target.inputLabel, 'Next milestone date (optional)');
  assert.equal(target.type, 'date');
  assert.equal(M.valid(target, a), true, 'the milestone date remains optional');
  assert.equal(M.ready(a), true);
  const savedProfile = M.build(a).profile;
  assert.ok(savedProfile.some(([key]) => key === 'Improvement budget'));
  assert.ok(savedProfile.some(([key]) => key === 'Next milestone'));
  assert.ok(!savedProfile.some(([key]) => key === 'Opening goal'));
  for (const stage of ['exploring', 'planning', 'preparing']) {
    const questions = M.questions(profile({ stage }));
    assert.ok(!questions.some(q => q.id === 'budget'));
    const opening = questions.find(q => q.id === 'target');
    assert.equal(opening.title, 'When would you like to open?');
    assert.equal(opening.title, baselineTarget.title);
    assert.equal(opening.hint, baselineTarget.hint);
    assert.equal(opening.inputLabel, 'Opening goal (optional)');
    assert.ok(M.build(profile({ stage })).profile.some(([key]) => key === 'Opening goal'));
  }
  assert.equal(baselineTarget.inputLabel, undefined, 'stage-specific copy must not mutate shared questions');
});

test('new assessments defer budget and cost priority while preserving existing financial answers', () => {
  const fresh = profile();
  delete fresh.budget;
  freeze(fresh);
  const before = JSON.stringify(fresh);
  const choices = M.questions(fresh);
  assert.ok(!choices.some(q => q.id === 'budget'));
  assert.ok(!choices.find(q => q.id === 'blocker').options.some(([id]) => id === 'costs'));
  assert.equal(M.ready(fresh), true);
  const freshPlan = M.build(fresh);
  assert.ok(!freshPlan.profile.some(([key]) => key === 'Budget'));
  assert.ok(freshPlan.tasks.some(t => t.id === 'costs'), 'the full cost workspace remains part of the plan');
  assert.equal(JSON.stringify(fresh), before);
  assert.equal(Object.hasOwn(fresh, 'budget'), false);

  const saved = freeze(profile({ blocker: 'costs', budget: '15to40' }));
  const stored = JSON.stringify(saved);
  const question = M.questions(saved).find(q => q.id === 'blocker');
  assert.ok(question.options.some(([id]) => id === 'costs'));
  assert.equal(M.valid(question, saved), true);
  assert.equal(M.ready(saved), true);
  assert.equal(M.build(saved).profile.find(([key]) => key === 'Budget')[1], '$15,000–$40,000');
  assert.equal(M.label('blocker', saved.blocker), 'Keeping costs under control');
  assert.equal(JSON.stringify(saved), stored);
  assert.ok(M.Q.find(q => q.id === 'blocker').options.some(([id]) => id === 'costs'), 'canonical saved-answer labels remain intact');
});

test('different stages and priorities produce relevant starting points and recognition', () => {
  const planning = profile();
  const operating = profile({
    stage: 'operating', blocker: 'costs', location: 'secured', platform: 'square',
    foundation: 'reviewed', services: ['skin'], digital: ['booking', 'email']
  });
  const first = M.welcome(planning, M.build(planning));
  const current = M.welcome(operating, M.build(operating));
  assert.equal(first.next.id, 'space');
  assert.match(first.next.why, /purchasing plan depends on the space/i);
  assert.equal(current.next.id, 'scope');
  assert.equal(current.primaryLabel, 'Prepare my review question');
  assert.match(current.title, /practice you have/i);
  assert.match(current.recognition, /existing practice/i);
  assert.match(current.next.action, /confirmations you already have/i);
  assert.equal(M.next(M.build(operating)).id, 'costs', 'full-workspace priority remains available later');
  assert.ok(current.assets.includes('Square in use'));
  assert.ok(current.assets.includes('Space secured'));
  assert.ok(current.assets.includes('Treatment chair or bed'));
});

test('guided steps defer monetary work without completing it or unlocking final review', () => {
  const a = freeze(profile({ blocker: 'costs', services: ['skin', 'micro', 'devices', 'inject'] }));
  const p = freeze(M.build(a));
  const w = freeze({ tasks: {}, costs: { rent: { amount: '975', cadence: 'monthly', status: 'actual' } } });
  const before = JSON.stringify({ a, p, w });
  const deferred = ['costs', 'rent', 'micro-quote', 'energy-quote'];
  const path = M.roadmap(a, p, w, p.tasks.length);
  assert.equal(M.welcome(a, p, w).next.id, path[0].task.id);
  assert.equal(path[0].task.id, 'scope');
  assert.equal(M.next(p, w).id, 'costs');
  for (const id of deferred) {
    assert.ok(p.tasks.some(t => t.id === id));
    assert.ok(!path.some(row => row.task.id === id));
  }
  assert.ok(path.some(row => row.task.id === 'inject-quote'), 'sourcing and stock questions do not require a price');
  assert.ok(!path.some(row => row.task.id === 'opening'), 'a preview must not treat deferred work as finished');
  assert.equal(JSON.stringify({ a, p, w }), before);
  assert.equal(M.costRows(a, p, w).find(row => row.id === 'rent').total, 975);

  const tasks = Object.fromEntries(p.tasks.filter(t => !deferred.includes(t.id) && t.id !== 'opening').map(t => [t.id, { done: true }]));
  const later = { ...w, tasks };
  const welcome = M.welcome(a, p, later);
  assert.equal(welcome.next, null);
  assert.equal(welcome.guideExhausted, true);
  assert.equal(welcome.complete, false);
  assert.equal(welcome.hasDeferredWork, true);
  assert.equal(welcome.deferredRemaining, 4);
  assert.equal(welcome.primaryLabel, 'Open my full plan');
  assert.deepEqual(M.roadmap(a, p, later), []);
  assert.equal(M.taskReadiness(a, p, later, 'opening').available, false);
  assert.deepEqual(new Set(M.taskReadiness(a, p, later, 'opening').blockedBy.map(t => t.id)), new Set(deferred));
  assert.equal(tasks.costs, undefined);
  for (const id of deferred) tasks[id] = { done: true };
  assert.equal(M.welcome(a, p, later).next.id, 'opening');
  tasks.opening = { done: true };
  const complete = M.welcome(a, p, later);
  assert.equal(complete.complete, true);
  assert.equal(complete.guideExhausted, false);
  assert.equal(complete.hasDeferredWork, false);
  assert.equal(complete.next, null);
});

test('recognition follows confirmed answers and recorded possessions without inventing assets', () => {
  const a = profile({
    stage: 'exploring', services: ['unsure'], region: 'undecided',
    location: 'looking', owned: [], digital: [], suppliers: 'new'
  });
  const result = M.welcome(a, M.build(a));
  assert.equal(result.assets.length, 0);
  assert.equal(result.location, 'State still to choose');
  assert.match(result.recognition, /still deciding/);
  assert.doesNotMatch(result.recognition, /already have a space|Square|device/i);
  const received = M.welcome(a, M.build(a), {
    purchases: { chair: { status: 'received' }, light: { status: 'ordered' } }
  });
  assert.ok(received.assets.includes('Treatment chair or bed'));
  assert.ok(!received.assets.includes('Task lighting'));
  const staleDevice = profile({ services: ['skin'], microDevice: 'owned' });
  assert.ok(!M.welcome(staleDevice, M.build(staleDevice)).assets.some(x => /microneedling device/i.test(x)));
});

test('one priority preserves all selected services and their cost questions', () => {
  const a = profile({ blocker: 'digital', services: ['skin', 'micro', 'inject'] });
  const p = M.build(a);
  const welcome = M.welcome(a, p);
  assert.equal(welcome.next.id, 'tech');
  assert.match(welcome.services, /Facials and skincare/);
  assert.match(welcome.services, /Microneedling/);
  assert.match(welcome.services, /Injectables/);
  assert.ok(p.tasks.some(x => x.id === 'micro-quote'));
  assert.ok(p.tasks.some(x => x.id === 'inject-quote'));
  const rows = M.costRows(a, p);
  assert.ok(rows.some(x => x.id === 'skin-stock'));
  assert.ok(rows.some(x => x.id === 'micro-packs'));
  assert.ok(rows.some(x => x.id === 'inject-stock'));
});

test('the preview separates future ordering from current prerequisites without changing work', () => {
  const a = freeze(profile());
  const p = freeze(M.build(a));
  const w = freeze({ tasks: {}, costs: { rent: { amount: '800', cadence: 'monthly' } } });
  const before = JSON.stringify({ a, p, w });
  const path = M.roadmap(a, p, w, 6);
  assert.equal(path[0].task.id, M.next(p, w).id);
  assert.equal(path[0].status, 'current');
  assert.equal(path[0].available, true);
  const room = path.find(x => x.task.id === 'room');
  assert.ok(room);
  assert.equal(room.available, false);
  assert.deepEqual(room.blockedBy.map(x => x.id), ['scope', 'space']);
  assert.equal(room.done, false);
  assert.equal(JSON.stringify({ a, p, w }), before);
  assert.equal(new Set(path.map(x => x.task.id)).size, path.length);
});

test('actual completion changes the next step, while unresolved scope still blocks room setup', () => {
  const a = profile();
  const p = M.build(a);
  const w = { tasks: { space: { done: true } } };
  assert.equal(M.next(p, w).id, 'scope');
  const blocked = M.taskReadiness(a, p, w, 'room');
  assert.equal(blocked.available, false);
  assert.deepEqual(blocked.blockedBy.map(x => x.id), ['scope']);
  w.tasks.scope = { done: true };
  assert.equal(M.next(p, w).id, 'room');
  assert.equal(M.taskReadiness(a, p, w, 'room').available, true);
  w.tasks.scope.needsReview = true;
  assert.equal(M.taskReadiness(a, p, w, 'room').available, false);
  assert.equal(M.next(p, w).id, 'scope');
});

test('stale task checkboxes cannot resolve unknown state or services', () => {
  const a = profile({ blocker: 'costs', region: 'undecided', services: ['unsure'] });
  const p = M.build(a);
  const w = { tasks: { region: { done: true }, services: { done: true } } };
  assert.equal(M.next(p, w).id, 'region');
  const cost = M.taskReadiness(a, p, w, 'costs');
  assert.equal(cost.available, false);
  assert.deepEqual(cost.blockedBy.map(x => x.id), ['region', 'services']);
  const path = M.roadmap(a, p, w);
  assert.equal(path[0].task.id, 'region');
  assert.equal(path[0].done, false);
  assert.equal(path[1].task.id, 'services');
  assert.equal(path[1].available, false);
  assert.deepEqual(path[1].blockedBy.map(x => x.id), ['region']);
  const answered = { ...a, region: 'Rhode Island', services: ['skin'] };
  assert.equal(M.next(M.build(answered), w).id, 'costs');
  assert.equal(w.tasks.region.done, true, 'readiness must not rewrite saved work');
});

test('finished work is omitted and opening review waits for all other tasks', () => {
  const a = profile({ blocker: 'costs', services: ['skin'] });
  const p = M.build(a);
  const tasks = Object.fromEntries(p.tasks.map(t => [t.id, { done: true }]));
  assert.equal(M.welcome(a, p, { tasks }).next, null);
  assert.deepEqual(M.roadmap(a, p, { tasks }), []);
  tasks.opening.done = false;
  assert.equal(M.taskReadiness(a, p, { tasks }, 'opening').available, true);
  tasks.costs.done = false;
  assert.equal(M.taskReadiness(a, p, { tasks }, 'opening').available, false);
  assert.deepEqual(M.taskReadiness(a, p, { tasks }, 'opening').blockedBy.map(x => x.id), ['costs']);
  assert.equal(M.taskReadiness(a, p, { tasks }, 'missing-task').available, false);
});

test('guidance preserves unknown amounts, entered zero and periodic bill normalization', () => {
  const a = profile({ blocker: 'costs' });
  const p = M.build(a);
  const w = { costs: { rent: { amount: '0', cadence: 'monthly' }, insurance: { amount: '1200', cadence: 'annual' } } };
  M.welcome(a, p, w);
  M.roadmap(a, p, w);
  const rows = M.costRows(a, p, w);
  assert.equal(rows.find(x => x.id === 'utilities').known, false);
  assert.equal(rows.find(x => x.id === 'utilities').total, null);
  assert.equal(rows.find(x => x.id === 'rent').known, true);
  assert.equal(rows.find(x => x.id === 'rent').total, 0);
  assert.equal(rows.find(x => x.id === 'insurance').bill, 1200);
  assert.equal(rows.find(x => x.id === 'insurance').total, 100);
  const totals = M.costSummary(rows);
  assert.equal(totals.monthly.known, 100);
  assert.equal(totals.monthly.knownCount, 2);
  assert.ok(totals.monthly.unknown > 0);
});
