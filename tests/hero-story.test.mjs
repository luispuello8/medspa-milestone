import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/hero-story.js', import.meta.url), 'utf8');

// The reported failure was a permanently blank illustration while asynchronous
// setup stalled. Exercise that lifecycle without relying on image or UI timing.
function hero({ reduced = false, observerFailure = false, missingObserver = false } = {}) {
  const classes = new Set();
  const timers = new Map();
  const frames = new Map();
  const events = {};
  let nextId = 0;
  let intersection;
  let preferenceChange;
  let replayClick;
  let decodeCalls = 0;
  let focused = false;
  let hidden = true;
  const replay = {
    attributes: {},
    get hidden() { return hidden; },
    set hidden(value) { hidden = value; if (value) focused = false; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(type, callback) { if (type === 'click') replayClick = callback; }
  };
  const photo = {
    complete: true,
    decode() { decodeCalls++; return new Promise(() => {}); }
  };
  const scene = {
    classList: {
      add(...names) { names.forEach(name => classes.add(name)); },
      remove(...names) { names.forEach(name => classes.delete(name)); }
    },
    querySelector(selector) { return selector === '.mm-story-replay' ? replay : photo; }
  };
  const preference = {
    matches: reduced,
    addEventListener(type, callback) { if (type === 'change') preferenceChange = callback; }
  };
  class Observer {
    constructor(callback) { intersection = callback; }
    observe() { if (observerFailure) throw new Error('Observer unavailable'); }
    disconnect() {}
  }
  const window = {
    matchMedia: () => preference,
    setTimeout(callback, delay) { const id = ++nextId; timers.set(id, { callback, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(callback) { const id = ++nextId; frames.set(id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    addEventListener(type, callback) { events[type] = callback; }
  };
  if (!missingObserver) window.IntersectionObserver = Observer;
  vm.runInNewContext(source, {
    window, document: { querySelector: () => scene }, IntersectionObserver: Observer
  });
  return {
    classes, timers, replay,
    get decodeCalls() { return decodeCalls; },
    get focused() { return focused; },
    enter() { intersection?.([{ isIntersecting: true }]); },
    changeMotion(matches) { preference.matches = matches; preferenceChange?.({ matches }); },
    clickReplay() { focused = true; replayClick(); },
    advanceFrame() {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach(callback => callback());
    },
    finish() { [...timers.values()].forEach(timer => timer.callback()); },
    pagehide() { events.pagehide(); }
  };
}

function assertStatic(app) {
  for (const name of ['is-loading', 'is-ready', 'is-playing']) {
    assert.equal(app.classes.has(name), false, `${name} must not hide the static scene`);
  }
}

test('hero remains visible through stalled setup, animation cancellation, and keyboard replay', () => {
  const app = hero();
  assertStatic(app); // Neither an unreturned observer nor unresolved decode may hide screens.
  assert.equal(app.decodeCalls, 0);
  assert.equal(app.timers.size, 0);
  assertStatic(hero({ observerFailure: true }));
  assertStatic(hero({ missingObserver: true }));

  app.enter();
  assert.equal(app.classes.has('is-playing'), true);
  assert.equal([...app.timers.values()][0].delay, 4900);
  app.changeMotion(true);
  assertStatic(app);
  assert.equal(app.timers.size, 0);
  app.enter(); // A late callback must not restart a cancelled sequence.
  assertStatic(app);
  app.changeMotion(false);
  assert.equal(app.replay.hidden, false);
  app.clickReplay();
  assertStatic(app); // A stalled animation frame also leaves complete screens visible.
  app.advanceFrame();
  app.advanceFrame();
  assert.equal(app.classes.has('is-playing'), true);
  assert.equal(app.focused, true);
  assert.equal(app.replay.hidden, false);
  assert.equal(app.replay.attributes['aria-disabled'], 'true');
  app.finish();
  assertStatic(app);
  assert.equal(app.focused, true);
  assert.equal(app.replay.attributes['aria-disabled'], 'false');

  const reduced = hero({ reduced: true });
  assertStatic(reduced);
  reduced.changeMotion(false);
  assert.equal(reduced.replay.hidden, false);
  assertStatic(reduced); // A preference change never automatically replays motion.
});
