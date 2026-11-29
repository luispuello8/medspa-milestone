import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { cleanSnapshot } from '../server/plan-worker.mjs';

const PERSONAL = 'mm-launch-preview-v2';
const SAMPLE = 'mm-launch-sample-v1';
const MODE = 'mm-launch-mode-v1';
const source = ['launch-model.js', 'launch-personalization.js', 'launch-vendors.js', 'launch-onboarding.js', 'launch-app.js']
  .map(name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8')).join('\n');
const plain = value => JSON.parse(JSON.stringify(value));

function profile(overrides = {}) {
  return {
    blocker: 'costs', stage: 'preparing', services: ['skin'], region: 'Rhode Island',
    role: 'np', foundation: 'started', location: 'secured', team: 'solo', owned: ['chair'],
    suppliers: 'accounts', digital: ['booking', 'payments'], platform: 'square',
    email: 'google', budget: '5to15', target: '', ...overrides
  };
}

function saved(overrides = {}) {
  return {
    v: 1, assessmentVersion: 2, phase: 'result', step: 0, answers: profile(),
    work: {
      tasks: {}, vendors: {}, costs: {}, purchases: {}, digital: {}, docs: {}, routines: {},
      team: [], custom: [], inbox: [], calendar: [], seq: 0
    }, ...overrides
  };
}

// Exercise the app's actual delegated events and persistence with the smallest
// DOM adapter necessary. Rendering/layout and native validation are browser QA.
function app(initial, options = {}) {
  const storage = initial instanceof Map ? initial : new Map(initial ? [[PERSONAL, JSON.stringify(initial)]] : []);
  const listeners = {};
  const focused = [];
  const scrolls = [];
  const classes = new Set();
  const continueButton = { disabled: true, focus() { focused.push('[data-action="continue"]'); } };
  let markup = '';
  let renders = 0;
  const root = {
    classList: {
      toggle(name, force) { if (force) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    get innerHTML() { return markup; },
    set innerHTML(value) {
      markup = value;
      renders++;
      const button = value.match(/<button\b[^>]*data-action="continue"[^>]*>/)?.[0];
      continueButton.disabled = !button || /\sdisabled(?:\s|=|>)/.test(button);
    },
    addEventListener(type, callback) { listeners[type] = callback; },
    querySelector(selector) {
      if (selector === '[data-action="continue"]') return continueButton;
      return { focus() { focused.push(selector); } };
    }
  };
  class FormDataAdapter {
    constructor(form) { this.values = form.values; }
    get(name) {
      const value = this.values[name];
      return Array.isArray(value) ? value[0] : value ?? null;
    }
    getAll(name) {
      const value = this.values[name];
      return value == null ? [] : Array.isArray(value) ? value : [value];
    }
  }
  const document = { getElementById: () => root, body: { dataset: {} } };
  const window = {
    document, matchMedia: () => ({matches: true}), scrollTo(...args) { scrolls.push(plain(args)); }, confirm: () => true,
    MMPlanAccess: { sync() {}, canRequest: () => false }
  };
  const context = vm.createContext({
    window, document, FormData: FormDataAdapter, setTimeout, clearTimeout,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) {
        if (options.failWrites) throw new Error('Storage unavailable');
        storage.set(key, value);
      },
      removeItem(key) {
        if (options.failWrites) throw new Error('Storage unavailable');
        storage.delete(key);
      }
    }
  });
  vm.runInContext(source, context);

  function form(type, id, values) {
    const micro = { hidden: true };
    return {
      dataset: { form: type, id }, values, reportValidity: () => true,
      closest() { return this; },
      querySelector(selector) { return selector === '[data-guide-micro]' ? micro : null; }
    };
  }

  return {
    storage, root, window, focused, scrolls, M: window.MMModel,
    get renders() { return renders; },
    state(key = PERSONAL) { return storage.has(key) ? JSON.parse(storage.get(key)) : null; },
    click(action, value = '', field = '') {
      listeners.click({ target: { closest: () => ({ dataset: { action, value, field }, disabled: false }) } });
    },
    submit(type, id, values) {
      listeners.submit({ target: form(type, id, values), preventDefault() {} });
    },
    input(type, id, values, name) {
      const f = form(type, id, values);
      listeners.input({ target: { name, value: values[name], closest: () => f } });
    },
    change(type, id, values, name) {
      const f = form(type, id, values);
      listeners.change({ target: { name, value: values[name], closest: () => f } });
      return f;
    },
    changeControl(name, value) {
      listeners.change({ target: { name, value, closest: () => null } });
    }
  };
}

function enterCost(a, id, values = {}) {
  a.click('guide-task', 'costs');
  const entry = { costId: id, amount: '', cadence: 'monthly', status: 'estimate', due: '', ...values };
  a.submit('guided-cost', id, entry);
}

function reachQuestion(a, id) {
  const index = a.M.screens(a.state().answers).findIndex(screen => screen.fields.some(question => question.id === id));
  assert.ok(index >= 0, 'requested question exists');
  for (let step = a.state().step; step < index; step++) a.click('continue');
  assert.equal(a.state().step, index);
  return index;
}

test('screen-entry motion follows navigation but does not replay on workspace refreshes or saves', () => {
  const a = app(saved());
  const entering = () => a.root.classList.contains('is-screen-change');
  assert.equal(entering(), true);
  a.window.MMPlanBridge.refresh();
  assert.equal(entering(), false);
  a.click('guide-explore');
  assert.equal(entering(), true);
  a.click('nav', 'costs');
  assert.equal(entering(), true);
  a.submit('cost', 'utilities', { amount: '90', quantity: '', status: 'estimate', cadence: 'monthly', due: '' });
  assert.equal(a.state().work.costs.utilities.amount, '90');
  assert.equal(entering(), false);
  a.click('nav', 'costs');
  assert.equal(entering(), false, 'selecting the current page is not another screen');
  a.click('guide-task', 'scope');
  assert.equal(entering(), true);
  a.window.MMPlanBridge.refresh();
  assert.equal(entering(), false);
  a.click('guide-task', 'entity');
  assert.equal(entering(), true, 'a different task is a different screen');
});

test('assessment entry motion advances with the question instead of replaying on an answer choice', () => {
  const a = app(saved({ phase: 'assessment', step: 0 }));
  assert.equal(a.root.classList.contains('is-screen-change'), true);
  a.click('answer', 'room');
  assert.equal(a.root.classList.contains('is-screen-change'), false);
  a.click('continue');
  assert.equal(a.root.classList.contains('is-screen-change'), true);
  a.click('answer', 'planning');
  assert.equal(a.root.classList.contains('is-screen-change'), false);
});

test('choosing a state preserves the native control and focus, saves the choice, and enables Continue', () => {
  const a = app(saved({ phase: 'assessment', step: 0, answers: profile({ region: '' }) }));
  const step = reachQuestion(a, 'region');
  const renders = a.renders;
  const focused = a.focused.length;
  const scrolls = a.scrolls.length;
  assert.equal(a.root.querySelector('[data-action="continue"]').disabled, true);

  a.changeControl('region', 'California');
  assert.equal(a.state().answers.region, 'California');
  assert.equal(a.root.querySelector('[data-action="continue"]').disabled, false);
  assert.equal(a.renders, renders, 'changing a native select must not replace it');
  assert.equal(a.focused.length, focused, 'allow the native picker to close without refocusing it');
  assert.equal(a.scrolls.length, scrolls);

  const reloaded = app(a.storage);
  assert.match(reloaded.root.innerHTML, /<option value="California" selected>/);
  a.click('continue');
  assert.equal(a.state().step, step + 1);
  assert.equal(a.state().answers.region, 'California');
});

test('clearing the state disables Continue while an explicit undecided choice still advances', () => {
  const a = app(saved({ phase: 'assessment', step: 0 }));
  const step = reachQuestion(a, 'region');
  const renders = a.renders;
  assert.equal(a.root.querySelector('[data-action="continue"]').disabled, false);

  a.changeControl('region', '');
  assert.equal(a.root.querySelector('[data-action="continue"]').disabled, true);
  a.click('continue');
  assert.equal(a.state().step, step);
  a.changeControl('region', 'undecided');
  assert.equal(a.root.querySelector('[data-action="continue"]').disabled, false);
  assert.equal(a.renders, renders);
  a.click('continue');
  assert.equal(a.state().step, step + 1);
  assert.equal(a.state().answers.region, 'undecided');
});

test('guided state selection retains its native control and applies the draft only on explicit submission', () => {
  const a = app(saved({ answers: profile({ region: 'undecided' }) }));
  a.click('guide-task', 'region');
  const renders = a.renders;
  const focused = a.focused.length;
  a.change('guided-answer', 'region', { region: 'Texas' }, 'region');
  assert.equal(a.state().guidedAnswerDrafts.region.region, 'Texas');
  assert.equal(a.state().answers.region, 'undecided');
  assert.equal(a.renders, renders);
  assert.equal(a.focused.length, focused);

  const reloaded = app(a.storage);
  assert.match(reloaded.root.innerHTML, /<option value="Texas" selected>/);
  reloaded.submit('guided-answer', 'region', { region: 'Texas' });
  assert.equal(reloaded.state().answers.region, 'Texas');
  assert.equal(reloaded.M.build(reloaded.state().answers).tasks.some(task => task.id === 'region'), false);
  assert.doesNotMatch(reloaded.root.innerHTML, /data-form="guided-answer"/);
});

test('the final assessment answer opens the result at the top with an action before the recap', () => {
  const a = app(saved({ phase: 'assessment', step: 100 }));
  assert.match(a.root.innerHTML, /Build my plan/);
  const original = plain(a.window.MMPlanBridge.snapshot());
  const answers = profile();
  a.click('continue');

  assert.equal(a.window.MMPlanBridge.phase(), 'result');
  assert.deepEqual(a.state().answers, answers);
  assert.match(a.root.innerHTML, /Your starting plan is ready/);
  assert.match(a.root.innerHTML, /Open my action plan/);
  assert.doesNotMatch(a.root.innerHTML, /assessment-frame|data-form="guided-answer"|data-action="answer"/);
  assert.ok(a.root.innerHTML.indexOf('Open my action plan') < a.root.innerHTML.indexOf('What your plan is based on'));
  assert.ok(a.root.innerHTML.indexOf('Open my action plan') < a.root.innerHTML.indexOf('Already in place'));
  assert.match(a.root.innerHTML, /<details class="welcome-review">/);
  assert.deepEqual(a.scrolls.at(-1), [{ top: 0, left: 0, behavior: 'instant' }]);
  assert.equal(a.focused.at(-1), 'h1');

  a.click('guide-explore');
  assert.equal(a.window.MMPlanBridge.phase(), 'workspace');
  assert.equal(a.state().view, 'results');
  assert.equal(a.state().guided, false);
  assert.match(a.root.innerHTML, /Your practice plan/);
  assert.doesNotMatch(a.root.innerHTML, /assessment-frame|data-form="guided-answer"/);
  assert.deepEqual(a.state().answers, answers);
  assert.equal(original, null, 'unfinished assessments do not expose a saved-plan snapshot');
});

test('undecided answers remain open while the owner sees and explores the completed plan', () => {
  const answers = profile({
    stage: 'exploring', services: ['unsure'], region: 'undecided', role: 'unsure',
    location: 'looking', owned: [], digital: [], foundation: 'new', suppliers: 'new'
  });
  const a = app(saved({ phase: 'assessment', step: 100, answers }));
  assert.equal(a.M.ready(answers), true);
  a.click('continue');
  assert.equal(a.window.MMPlanBridge.phase(), 'result');
  assert.match(a.root.innerHTML, /Your state is still open/);
  assert.match(a.root.innerHTML, /Your plan keeps those decisions open/);
  assert.doesNotMatch(a.root.innerHTML, /data-form="guided-answer"/);
  assert.deepEqual(a.state().answers, answers);
  assert.deepEqual(a.state().work.tasks, {});

  a.click('guide-explore');
  assert.equal(a.state().view, 'results');
  assert.doesNotMatch(a.root.innerHTML, /data-form="guided-answer"|assessment-frame/);
  assert.deepEqual(a.state().answers, answers);
  assert.deepEqual(a.state().work.tasks, {});

  // A later, deliberate task choice can still clarify the saved unknown.
  a.click('guide-task', 'region');
  assert.match(a.root.innerHTML, /data-form="guided-answer"/);
  assert.deepEqual(a.state().answers, answers);
  assert.deepEqual(a.state().work.tasks, {});
});

test('partial assessment survives sample entry, reload and return at the same question', () => {
  const partial = saved({
    phase: 'assessment', step: 3,
    answers: { blocker: 'costs', stage: 'planning', services: ['skin'], owned: [], digital: [] }
  });
  const first = app(partial);
  first.click('starter');
  assert.equal(first.window.MMPlanBridge.isSample(), true);
  assert.equal(first.window.MMPlanBridge.snapshot(), null);
  assert.deepEqual(first.state().answers, partial.answers);
  assert.equal(first.state().step, 3);
  assert.match(first.root.innerHTML, /Return to my answers or plan/);

  const reloaded = app(first.storage);
  assert.equal(reloaded.window.MMPlanBridge.isSample(), true);
  reloaded.click('return-personal');
  assert.equal(reloaded.window.MMPlanBridge.phase(), 'assessment');
  assert.deepEqual(reloaded.state().answers, partial.answers);
  assert.equal(reloaded.state().step, 3);
  assert.equal(reloaded.storage.get(MODE), 'personal');
  assert.match(reloaded.root.innerHTML, /assessment-frame/);
});

test('sample edits cannot replace full personal work, including local-only notes', () => {
  const initial = saved({ phase: 'workspace', guided: true, view: 'guide' });
  initial.work.tasks.entity = { notes: 'Ask my adviser about business setup.', due: '2027-01-20' };
  initial.work.costs.rent = { amount: '1800', cadence: 'monthly', status: 'actual', due: '2027-01-01' };
  initial.work.inbox.push({ id: 'local-1', title: 'Call supplier', body: 'Ask about terms', archived: false });
  initial.work.seq = 1;
  const first = app(initial);
  first.click('starter');
  first.click('guide-task', 'region');
  first.submit('guided-answer', 'region', { region: 'California' });
  enterCost(first, 'utilities', { amount: '125' });
  assert.equal(first.state(SAMPLE).work.costs.utilities.amount, '125');
  assert.deepEqual(first.state().work, initial.work);

  const reloaded = app(first.storage);
  assert.equal(reloaded.window.MMPlanBridge.snapshot(), null);
  assert.match(reloaded.root.innerHTML, /Your first cost is in place/);
  reloaded.click('personalize');
  assert.deepEqual(reloaded.state().work, initial.work);
  assert.deepEqual(reloaded.state().answers, initial.answers);
  assert.equal(reloaded.state(SAMPLE).work.costs.utilities.amount, '125');
});

test('existing personal key is retained and an identifiable legacy sample is migrated', () => {
  const personal = saved({ phase: 'workspace' });
  const existing = app(personal);
  assert.equal(existing.window.MMPlanBridge.isSample(), false);
  assert.deepEqual(existing.state().answers, personal.answers);

  const oldSample = saved({ sample: true, phase: 'workspace', guided: true });
  const migrated = app(oldSample);
  assert.equal(migrated.state(), null);
  assert.equal(migrated.state(SAMPLE).sample, true);
  assert.equal(migrated.storage.get(MODE), 'sample');
  assert.equal(migrated.window.MMPlanBridge.snapshot(), null);
  migrated.click('personalize');
  assert.equal(migrated.window.MMPlanBridge.phase(), 'assessment');
  assert.deepEqual(migrated.state().answers, { owned: [], digital: [] });
});

test('sample restore and clear cannot overwrite personal data, while explicit exit enables restore', () => {
  const initial = saved();
  initial.work.costs.insurance = { amount: '1200', cadence: 'annual' };
  const a = app(initial);
  a.click('starter');
  const cloud = { answers: profile({ region: 'California' }), work: { costs: { rent: { amount: '2000' } } } };
  assert.equal(a.window.MMPlanBridge.restore(cloud, 'guide'), false);
  assert.deepEqual(a.state().work, initial.work);
  a.window.MMPlanBridge.clear();
  assert.equal(a.window.MMPlanBridge.isSample(), true);
  assert.deepEqual(a.state().answers, initial.answers);
  assert.deepEqual(a.state().work, initial.work);
  assert.equal(a.window.MMPlanBridge.leaveSample(), true);
  assert.equal(a.window.MMPlanBridge.isSample(), false);
  assert.deepEqual(a.state().work, initial.work);
  assert.equal(a.window.MMPlanBridge.restore(cloud, 'guide'), true);
  assert.equal(a.state().answers.region, 'California');
  assert.equal(a.state().work.costs.rent.amount, '2000');
});

test('summary actions enter focused work or the requested full workspace directly', () => {
  const a = app(saved());
  a.click('guide-task', 'costs');
  assert.equal(a.state().phase, 'workspace');
  assert.equal(a.state().guided, true);
  assert.equal(a.state().view, 'task');
  assert.match(a.root.innerHTML, /guided-cost-form/);
  assert.equal(a.focused.at(-1), 'h1');

  const b = app(saved());
  b.click('nav', 'digital');
  assert.equal(b.state().phase, 'workspace');
  assert.equal(b.state().guided, false);
  assert.equal(b.state().view, 'digital');
  assert.match(b.root.innerHTML, /Your digital foundation/);

  const c = app(saved());
  c.click('guide-explore');
  assert.equal(c.state().phase, 'workspace');
  assert.equal(c.state().view, 'results');
});

test('an assessment without a budget answer reaches its plan and produces an API-compatible unknown', () => {
  const answers = profile({ stage: 'operating' });
  delete answers.budget;
  const a = app(saved({ phase: 'assessment', answers }));
  const questions = a.M.screens(answers);
  assert.equal(questions.length, 8);
  assert.equal(questions.some(screen => screen.fields.some(question => question.id === 'budget')), false);
  for (let index = 0; index < questions.length; index++) a.click('continue');
  assert.equal(a.state().phase, 'result');
  assert.equal(a.state().answers.budget, undefined);
  assert.deepEqual(a.state().work.costs, {});
  const snapshot = plain(a.window.MMPlanBridge.snapshot());
  assert.equal(snapshot.answers.budget, 'unsure');
  assert.equal(cleanSnapshot(snapshot).answers.budget, 'unsure');
  assert.equal(a.state().answers.budget, undefined, 'snapshot normalization must not write an unasked answer');

  const existing = app(saved({ answers: profile({ budget: '5to15' }) }));
  assert.equal(existing.window.MMPlanBridge.snapshot().answers.budget, '5to15');
});

test('a guided annual bill updates monthly costs and confirmation without completing all costs', () => {
  const a = app(saved());
  enterCost(a, 'insurance', { amount: '1200', cadence: 'annual', status: 'quote', due: '2027-01-15' });
  const current = a.state();
  assert.deepEqual(current.work.costs.insurance, {
    amount: '1200', quantity: '', cadence: 'annual', status: 'quote', due: '2027-01-15'
  });
  assert.equal(current.work.tasks.costs?.done, undefined);
  assert.equal(current.view, 'guide-complete');
  assert.equal(a.M.costSummary(a.M.costRows(current.answers, a.M.build(current.answers), current.work)).monthly.known, 100);
  assert.match(a.root.innerHTML, /\$1,200\.00/);
  assert.match(a.root.innerHTML, /\$100\.00 per month/);
  assert.match(a.root.innerHTML, /Other costs still need amounts/);
  assert.equal(a.focused.at(-1), 'h1');
  const reloaded = app(a.storage);
  assert.match(reloaded.root.innerHTML, /Your first cost is in place/);
  assert.equal(reloaded.state().view, 'guide-complete');
  reloaded.click('guide-back');
  assert.equal(reloaded.M.next(reloaded.M.build(current.answers), reloaded.state().work).id, 'costs');
  reloaded.click('nav', 'costs');
  assert.match(reloaded.root.innerHTML, /Known monthly equivalents/);
  assert.match(reloaded.root.innerHTML, /data-action="guide-task" data-value="costs">Add a cost with guidance/);
  reloaded.click('guide-task', 'costs');
  assert.equal(reloaded.state().guided, true);
  assert.match(reloaded.root.innerHTML, /guided-cost-form/);
});

test('guided amount validation preserves unknown amounts and accepts an intentional zero', () => {
  const a = app(saved());
  enterCost(a, 'utilities');
  assert.equal(a.state().work.costs.utilities, undefined);
  assert.match(a.root.innerHTML, /Enter the amount you know/);
  enterCost(a, 'utilities', { amount: '-1' });
  assert.equal(a.state().work.costs.utilities, undefined);
  enterCost(a, 'utilities', { amount: '0', status: 'actual' });
  const current = a.state();
  const rows = a.M.costRows(current.answers, a.M.build(current.answers), current.work);
  assert.equal(rows.find(row => row.id === 'utilities').known, true);
  assert.equal(rows.find(row => row.id === 'utilities').total, 0);
  assert.equal(rows.find(row => row.id === 'insurance').known, false);
  assert.equal(rows.find(row => row.id === 'insurance').total, null);
  assert.equal(current.work.tasks.costs?.done, undefined);
});

test('unsaved guided cost drafts persist across reload and changing the selected cost', () => {
  const a = app(saved());
  a.click('guide-task', 'costs');
  const utilities = { costId: 'utilities', amount: '275', cadence: 'quarterly', status: 'quote', due: '' };
  a.input('guided-cost', 'utilities', utilities, 'amount');
  assert.equal(a.state().work.costs.utilities, undefined);
  const reloaded = app(a.storage);
  assert.match(reloaded.root.innerHTML, /value="275"/);
  assert.match(reloaded.root.innerHTML, /value="quarterly" selected/);
  reloaded.change('guided-cost', 'utilities', { ...utilities, costId: 'insurance' }, 'costId');
  assert.equal(reloaded.state().guidedCostDraft.id, 'insurance');
  reloaded.change('guided-cost', 'insurance', { costId: 'utilities', amount: '', cadence: 'monthly', status: 'estimate', due: '' }, 'costId');
  assert.equal(reloaded.state().guidedCostDraft.id, 'utilities');
  assert.equal(reloaded.state().guidedCostDraft.amount, '275');
  assert.match(reloaded.root.innerHTML, /value="275"/);
  reloaded.submit('guided-cost', 'utilities', utilities);
  const current = reloaded.state();
  assert.equal(reloaded.M.costSummary(reloaded.M.costRows(current.answers, reloaded.M.build(current.answers), current.work)).monthly.known, 91.67);
});

test('unknown state and services require actual answers, even when old completion flags exist', () => {
  const initial = saved({ answers: profile({ region: 'undecided', services: ['unsure'] }) });
  initial.work.tasks = { region: { done: true }, services: { done: true } };
  const a = app(initial);
  a.click('guide-task', 'costs');
  assert.match(a.root.innerHTML, /guide-prerequisites/);
  a.click('complete', 'costs');
  assert.equal(a.state().work.tasks.costs, undefined);
  a.click('complete', 'region');
  assert.match(a.root.innerHTML, /guided-answer-form/);
  assert.equal(a.state().answers.region, 'undecided');
  a.submit('guided-answer', 'region', { region: '' });
  assert.equal(a.state().answers.region, 'undecided');
  a.submit('guided-answer', 'region', { region: 'California' });
  assert.equal(a.state().answers.region, 'California');
  assert.equal(a.state().work.tasks.region, undefined);
  assert.equal(a.M.build(a.state().answers).tasks.some(task => task.id === 'region'), false);
  a.click('guide-task', 'services');
  a.submit('guided-answer', 'services', { services: [] });
  assert.deepEqual(a.state().answers.services, ['unsure']);
  a.submit('guided-answer', 'services', { services: ['skin', 'micro'], microDevice: 'unsure' });
  assert.deepEqual(a.state().answers.services, ['skin', 'micro']);
  assert.equal(a.state().answers.microDevice, 'unsure');
  assert.equal(a.state().work.tasks.services, undefined);
  assert.equal(a.M.build(a.state().answers).tasks.some(task => task.id === 'services'), false);
  assert.equal(a.M.next(a.M.build(a.state().answers), a.state().work).id, 'costs');
});

test('blocked roadmap actions preview prerequisites; meaningful follow-ups remain unfinished', () => {
  const a = app(saved({ answers: profile({ blocker: 'room' }) }));
  a.click('guide-task', 'room');
  assert.match(a.root.innerHTML, /guide-prerequisites/);
  assert.doesNotMatch(a.root.innerHTML, /data-form="task"/);
  a.click('complete', 'room');
  assert.equal(a.state().work.tasks.room, undefined);
  a.click('guide-task', 'scope');
  a.submit('task', 'scope', { owner: 'Me', due: '', notes: '' });
  assert.equal(a.state().work.tasks.scope, undefined);
  a.submit('task', 'scope', { owner: 'Me', due: '2027-01-20', notes: 'Ask the licensing authority about my service plan.' });
  assert.equal(a.state().work.tasks.scope.notes, 'Ask the licensing authority about my service plan.');
  assert.equal(a.state().work.tasks.scope.done, undefined);
  assert.match(a.root.innerHTML, /Your next action is in place/);
  a.click('guide-task', 'scope');
  a.click('complete', 'scope');
  a.click('guide-task', 'space');
  a.click('complete', 'space');
  a.click('guide-task', 'room');
  assert.doesNotMatch(a.root.innerHTML, /guide-prerequisites/);
  assert.match(a.root.innerHTML, /data-form="task"/);
});

test('full workspace can save notes for a future step without bypassing completion dependencies', () => {
  const a = app(saved({ phase: 'workspace', view: 'results' }));
  a.click('task', 'room');
  a.submit('task', 'room', { owner: 'Me', notes: 'Keep the existing chair.', due: '' });
  assert.equal(a.state().work.tasks.room.notes, 'Keep the existing chair.');
  a.click('complete', 'room');
  assert.equal(a.state().work.tasks.room.done, undefined);
  assert.match(a.root.innerHTML, /guide-prerequisites/);
});

test('sample round trip retains in-memory real work when storage becomes unavailable', () => {
  const initial = saved({ phase: 'workspace', guided: true, view: 'guide' });
  initial.work.costs.insurance = { amount: '1200', cadence: 'annual' };
  const a = app(initial, { failWrites: true });
  a.click('starter');
  assert.equal(a.window.MMPlanBridge.isSample(), true);
  assert.match(a.root.innerHTML, /Browser storage is unavailable/);
  a.click('return-personal');
  assert.equal(a.window.MMPlanBridge.isSample(), false);
  const snapshot = plain(a.window.MMPlanBridge.snapshot());
  assert.equal(snapshot.work.costs.insurance.amount, '1200');
  assert.deepEqual(snapshot.answers, initial.answers);
  assert.match(a.root.innerHTML, /cannot keep your progress/);
});


test('lean consultation groups conditional choices without adding screens', () => {
 const a=app(saved({phase:'assessment',step:0,answers:{owned:[],digital:[]}}));
 assert.match(a.root.innerHTML,/Your journey/);assert.doesNotMatch(a.root.innerHTML,/% complete/);
 a.click('answer','digital','blocker');a.click('continue');a.click('answer','planning','stage');a.click('continue');
 a.click('answer','np','role');a.changeControl('region','Massachusetts');a.click('continue');
 a.click('answer','skin','services');a.click('answer','micro','services');
 assert.equal(a.root.querySelector('[data-action="continue"]').disabled,true);
 a.click('answer','owned','microDevice');a.click('continue');
 a.click('answer','started','foundation');a.click('answer','found','location');a.click('continue');
 a.click('answer','chair','owned');a.click('continue');a.click('answer','accounts','suppliers');a.click('continue');
 a.click('answer','booking','digital');assert.equal(a.root.querySelector('[data-action="continue"]').disabled,true);
 a.click('answer','square','platform');a.click('continue');
 assert.equal(a.state().phase,'result');assert.match(a.root.innerHTML,/Your practice snapshot/);assert.match(a.root.innerHTML,/Massachusetts/);
 assert.equal(a.state().answers.team,undefined);assert.equal(a.window.MMPlanBridge.snapshot().answers.team,'unsure');
 a.click('guide-explore');assert.equal(a.state().phase,'workspace');
});
