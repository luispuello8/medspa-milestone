import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const window = {};
new Function('window', ['launch-model.js', 'launch-personalization.js']
  .map(name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8'))
  .join('\n'))(window);
const M = window.MMModel;

const profile = overrides => ({
  blocker: 'room', stage: 'planning', services: ['skin', 'micro'],
  microDevice: 'consider', region: 'Rhode Island', role: 'np',
  foundation: 'new', location: 'looking', team: 'solo', owned: ['chair', 'light'],
  suppliers: 'new', digital: ['booking', 'email'], platform: 'ar', email: 'google',
  budget: '5to15', target: '', ...overrides
});
const record = (overrides = {}) => ({status: 'discussed', date: '2026-11-28', note: 'Questions discussed; keep the written record outside this app.', ...overrides});
const copy = value => JSON.parse(JSON.stringify(value));

test('a changed practice preserves earlier preparation and asks for review instead of resetting it', () => {
  const before = profile(), after = profile({region: 'Massachusetts'});
  const existing = record();
  const work = {tasks: {}, docs: {license: copy(existing), insurance: copy(existing), facility: copy(existing)}};
  M.reconcile(before, after, work);
  for (const entry of Object.values(work.docs)) {
    assert.equal(entry.status, 'discussed');
    assert.equal(entry.date, existing.date);
    assert.equal(entry.note, existing.note);
    assert.equal(entry.needsReview, true);
    assert.deepEqual(M.documentReviewReasons(entry), ['Your intended state changed.']);
    assert.equal(entry.reviewContext.region, 'Massachusetts');
  }
  assert.deepEqual(work.tasks, {}, 'a preparation flag cannot complete or approve any launch task');
});

test('only related categories with recorded work need review after changing technology', () => {
  const before = profile(), after = profile({platform: 'square'});
  const work = {tasks: {}, docs: {
    privacy: record({status: 'prepared'}), license: record(), insurance: record(),
    facility: {status: 'not-started', date: '', note: ''}
  }};
  M.reconcile(before, after, work);
  assert.equal(work.docs.privacy.needsReview, true);
  assert.deepEqual(M.documentReviewReasons(work.docs.privacy), ['Your practice software changed.']);
  assert.equal(work.docs.license.needsReview, undefined);
  assert.equal(work.docs.insurance.needsReview, undefined);
  M.reconcile(after, {...after, location: 'secured'}, work);
  assert.equal(work.docs.facility.needsReview, undefined, 'untouched categories do not acquire review warnings');
  assert.equal(Object.hasOwn(work.docs, 'business'), false, 'changing answers does not create preparation records');
});

test('budget, priority, timing and answer ordering leave document preparation alone', () => {
  const before = profile(), after = profile({
    budget: '15to40', blocker: 'digital', stage: 'preparing', target: '2027-03-01',
    services: ['micro', 'skin'], owned: ['light', 'chair'], digital: ['email', 'booking']
  });
  const work = {tasks: {}, docs: {privacy: record(), license: record(), business: record(), insurance: record(), facility: record(), procedures: record(), oversight: record()}};
  const previous = copy(work.docs);
  M.reconcile(before, after, work);
  assert.deepEqual(work.docs, previous);
});

test('returning to previous answers and ordinary saves retain review until an explicit acknowledgement', () => {
  const before = profile(), changed = profile({region: 'Massachusetts'});
  const work = {tasks: {}, docs: {license: record(), insurance: record()}};
  M.reconcile(before, changed, work);
  M.reconcile(changed, before, work);
  let entry = copy(work.docs.license); // Same storage serialization as a browser reload.
  assert.equal(entry.needsReview, true);
  assert.deepEqual(entry.reviewChanges, ['region']);
  assert.equal(entry.reviewContext.region, before.region);
  entry = M.saveDocumentRecord('license', entry, {status: 'prepared', date: '2026-11-29', note: 'New meeting arranged.'}, before);
  assert.equal(entry.status, 'prepared');
  assert.equal(entry.needsReview, true, 'editing a status is not acknowledgement that its changed context was reviewed');
  entry = M.saveDocumentRecord('license', entry, {status: 'discussed', date: '2026-11-29', note: 'Current situation reviewed.'}, before, true);
  assert.equal(entry.needsReview, false);
  assert.deepEqual(entry.reviewChanges, []);
  assert.equal(entry.reviewContext, undefined);
  assert.equal(entry.reviewedContext.region, before.region);
  assert.deepEqual(entry.reviewedContext.services, ['micro', 'skin']);
  assert.equal(work.docs.insurance.needsReview, true, 'reviewing one category does not clear another category');
  assert.deepEqual(work.tasks, {});
});

test('temporarily removing a clinical service retains its previous preparation record and pending review', () => {
  const before = profile(), changed = profile({services: ['skin']});
  const work = {tasks: {}, docs: {oversight: record(), privacy: {status: 'not-started', date: '', note: 'Ask about record access.'}}};
  M.reconcile(before, changed, work);
  assert.equal(work.docs.oversight.status, 'discussed');
  assert.equal(work.docs.oversight.needsReview, true);
  const restored = copy(work);
  M.reconcile(changed, before, restored);
  assert.equal(restored.docs.oversight.status, 'discussed');
  assert.equal(restored.docs.oversight.needsReview, true);
  assert.deepEqual(M.documentReviewReasons(restored.docs.oversight), ['Your planned services changed.']);
  M.reconcile(before, {...before, platform: 'square'}, restored);
  assert.equal(restored.docs.privacy.needsReview, true, 'an actual note counts as recorded work even if the status is not started');
});
