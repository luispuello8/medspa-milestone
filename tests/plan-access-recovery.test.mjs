import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/plan-access.js', import.meta.url), 'utf8');
const token = 'a'.repeat(64);
const status = { available: true, siteKey: 'test-site-key' };
const saved = { snapshot: { answers: { stage: 'planning' }, work: {} }, revision: 2, planId: 'plan-one', access: 'free-saved' };

function element() {
  return {
    hidden: false, disabled: false, textContent: '', open: false, handlers: {},
    addEventListener(name, callback) { this.handlers[name] = callback; },
    focus() { this.focused = true; }, scrollIntoView() {},
    classList: { toggle() {} }
  };
}
async function start({ hash = '', sample = false, responses = [], confirmations = [], localState = saved.snapshot } = {}) {
  const box = element(), main = element(), h1 = element(), nodes = new Map();
  let html = '', isSample = sample, phase = 'workspace', confirmCount = 0;
  const requests = [], restores = [], lifecycle = [];
  main.querySelector = selector => selector === 'h1' ? h1 : null;
  Object.defineProperty(box, 'innerHTML', {
    get: () => html,
    set: value => {
      html = value; nodes.clear();
      const selectors = ['[data-message]', '[data-challenge]', '[data-claim]', '[data-local]', '[data-save]', '[data-checkout]', '[data-open]', '[data-out]', '[data-follow-up]'];
      for (const selector of selectors) if (value.includes(selector.slice(1, -1))) nodes.set(selector, element());
      for (const tag of ['details', 'form']) if (value.includes('<' + tag)) nodes.set(tag, element());
      if (value.includes('name="email"')) nodes.set('input[name=email]', element());
      if (value.includes('value="request"')) nodes.set('button[value=request]', element());
    }
  });
  box.querySelector = selector => nodes.get(selector) || null;
  box.querySelectorAll = selector => selector === 'button'
    ? [...nodes].filter(([key]) => /data-(claim|local|save|checkout|open|out|follow-up)|button\[/.test(key)).map(([, value]) => value)
    : [];
  const bridge = {
    isSample: () => isSample,
    phase: () => phase,
    snapshot: () => isSample ? null : localState,
    refresh() { context.window.MMPlanAccess?.sync(); },
    openGuide() { lifecycle.push('open-guide'); },
    leaveSample() { lifecycle.push('leave-sample'); isSample = false; return true; },
    restore(snapshot, target) {
      lifecycle.push('restore');
      if (isSample) return false;
      localState = snapshot;
      restores.push({ snapshot, target }); return true;
    },
    clear() { lifecycle.push('clear'); localState = null; }
  };
  const context = vm.createContext({
    window: { MMPlanBridge: bridge },
    document: {
      getElementById: id => id === 'plan-access' ? box : id === 'app' ? main : null,
      createElement: () => element(), head: { appendChild() {} }
    },
    location: { hash, pathname: '/assessment.html', search: '', assign() {} },
    history: { replaceState() { lifecycle.push('clear-token-url'); } },
    confirm() { confirmCount++; return confirmations.length ? confirmations.shift() : true; },
    URL, JSON, Error,
    fetch: async (path, options) => {
      requests.push({ path, ...options });
      const response = responses.shift();
      if (!response) throw Error('Unexpected request: ' + path);
      if (response.throw) throw Error(response.throw);
      return { ok: response.ok !== false, json: async () => response.data };
    }
  });
  vm.runInContext(source, context);
  await new Promise(resolve => setImmediate(resolve));
  return {
    box, main, requests, restores, lifecycle, bridge,
    get confirmCount() { return confirmCount; },
    get sample() { return isSample; },
    get localState() { return localState; },
    setSample(value) { isSample = value; context.window.MMPlanAccess.sync(); },
    setPhase(value) { phase = value; context.window.MMPlanAccess.sync(); },
    get access() { return context.window.MMPlanAccess; }
  };
}

test('a consumed access link is not submitted again when loading the plan fails', async () => {
  const h = await start({ hash: '#access=' + token, responses: [
    { data: status }, { data: { targetView: 'guide' } },
    { ok: false, data: { error: 'Temporary load failure' } }, { data: saved }
  ] });
  await h.box.querySelector('[data-claim]').onclick();
  assert.equal(h.restores.length, 0);
  assert.match(h.box.querySelector('[data-message]').textContent, /link was verified/);
  assert.match(h.box.querySelector('[data-claim]').textContent, /Try opening/);
  await h.box.querySelector('[data-claim]').onclick();
  assert.equal(h.requests.filter(r => r.path.endsWith('/claim')).length, 1);
  assert.equal(h.requests.filter(r => r.path.endsWith('/current')).length, 2);
  assert.equal(h.confirmCount, 1);
  assert.equal(h.restores[0].target, 'guide');
  assert.equal(h.main.hidden, false);
});

test('an expired link can return to the preserved browser plan without another claim', async () => {
  const localState = {
    answers: { stage: 'operating' },
    work: { costs: { rent: { amount: '1300' } }, tasks: { scope: { notes: 'Local follow-up' } } }
  };
  const h = await start({ hash: '#access=' + token, localState, responses: [
    { data: status }, { ok: false, data: { error: 'This link has expired.' } },
    { ok: false, data: { error: 'Not signed in' } }
  ] });
  await h.box.querySelector('[data-claim]').onclick();
  assert.equal(h.main.hidden, true);
  assert.match(h.box.querySelector('[data-message]').textContent, /expired/);
  await h.box.querySelector('[data-local]').onclick();
  assert.equal(h.main.hidden, false);
  assert.equal(h.requests.filter(r => r.path.endsWith('/claim')).length, 1);
  assert.equal(h.restores.length, 0);
  assert.equal(h.lifecycle.includes('clear'), false);
  assert.deepEqual(h.localState, localState);
  assert.equal(h.access.canRequest(), true);
  assert.ok(h.box.querySelector('button[value=request]'));
});

test('opening a saved link leaves an example only after explicit replacement confirmation', async () => {
  const h = await start({ hash: '#access=' + token, sample: true, confirmations: [false, true], responses: [
    { data: status }, { data: { targetView: 'costs' } }, { data: saved }
  ] });
  assert.equal(h.main.hidden, false);
  await h.box.querySelector('[data-claim]').onclick();
  assert.equal(h.sample, true);
  assert.equal(h.requests.length, 1);
  await h.box.querySelector('[data-claim]').onclick();
  assert.equal(h.sample, false);
  assert.ok(h.lifecycle.indexOf('leave-sample') < h.lifecycle.indexOf('restore'));
  assert.equal(h.restores[0].target, 'costs');
});

test('sample mode hides and guards existing session operations without signing out', async () => {
  const h = await start({ sample: true, responses: [{ data: status }, { data: { ...saved, access: 'paid-test', followUp: { available: true, canSubscribe: true } } }] });
  assert.equal(h.box.hidden, true);
  for (const selector of ['[data-save]', '[data-open]', '[data-out]', '[data-follow-up]']) {
    await h.box.querySelector(selector).onclick();
  }
  assert.equal(h.requests.length, 2);
  assert.equal(h.confirmCount, 0);
  assert.deepEqual(h.lifecycle, []);
  h.setSample(false);
  assert.equal(h.box.hidden, false);
  assert.ok(h.box.querySelector('[data-out]'));
});

test('sample mode also guards test checkout', async () => {
  const h = await start({ sample: true, responses: [{ data: status }, { data: { ...saved, testCheckout: true } }] });
  await h.box.querySelector('[data-checkout]').onclick();
  assert.equal(h.requests.length, 2);
  assert.equal(h.confirmCount, 0);
});

test('optional service failure leaves the local practice plan visible', async () => {
  const h = await start({ responses: [{ throw: 'Network unavailable' }] });
  assert.equal(h.main.hidden, false);
  assert.equal(h.box.hidden, true);
  assert.equal(h.access.canRequest(), false);
});

test('email save is offered only for a personal result or workspace', async () => {
  const h = await start({ responses: [{ data: status }, { ok: false, data: { error: 'Not signed in' } }] });
  assert.equal(h.access.canRequest(), true);
  h.setPhase('assessment');
  assert.equal(h.access.canRequest(), false);
  assert.equal(h.box.querySelector('button[value=request]').hidden, true);
  h.setPhase('result');
  assert.equal(h.access.canRequest(), true);
  h.setSample(true);
  assert.equal(h.access.canRequest(), false);
  assert.equal(h.box.hidden, true);
});
