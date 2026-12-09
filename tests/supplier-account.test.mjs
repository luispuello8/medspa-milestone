/* Build 178, engine 1.8.49: her account with each supplier, from My Suite › Suppliers ("we need to have an option
   yes no pending", the founder, December 9). Contract: docs/contracts/engine-parts.md, "Build 178". */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, menu } from './fixtures/connected-lib.mjs';

const STEP = 'step:sup-apply';
const key = target => STEP + '#account@' + target;
const reload = p => G.normalize(clone(p));
const start = () => G.setPreference(menu(), K, 'skincare', { brands: ['brand:circadia', 'brand:face-reality'] }, D);
const item = p => guide(p).roadmap.items.find(i => i.id === STEP);
const answers = p => guide(p).roadmap.questionAnswers;
const WEEK = K.connect.sheet.check.weekDays;

test('Yes, Pending and No are answers to the first supplier account step, one per supplier; nothing new is saved', () => {
  const before = start();
  assert.equal(item(before).done, false);
  assert.equal(answers(before)[key('brand:circadia')], undefined, 'not knowing is not No: nothing until she says');

  let p = G.setSupplierAccount(before, K, 'brand:circadia', 'yes', D, 'Circadia');
  assert.deepEqual(answers(p)[key('brand:circadia')], { label: 'Account open?', state: 'answered', on: D, answer: 'Yes', party: 'Circadia' });
  let i = item(p);
  assert.deepEqual([i.done, i.state, i.completionSource, i.answeredBy], [true, 'done', 'suppliers', 'Account open: Circadia']);

  p = G.setSupplierAccount(p, K, 'brand:face-reality', 'pending', D, 'Face Reality');
  assert.equal(answers(p)[key('brand:face-reality')].state, 'confirm');
  const cb = guide(p).roadmap.callbacks.find(c => c.key === key('brand:face-reality'));
  assert.equal(cb.date, G.addDays(D, WEEK), 'Pending checks back on the day the sheet calls "In a week"');

  // A supplier that is not in the brand list is named by a vendor id.
  p = G.setSupplierAccount(p, K, 'vendor:skinact', 'no', D, 'SkinAct');
  assert.equal(answers(p)[key('vendor:skinact')].answer, 'No');

  // It all survives a reload, and the plan format does not move.
  const back = reload(p);
  assert.deepEqual(answers(back), answers(p));
  assert.equal(G.FORMAT, 15);
  // Like every task answer, it stays on her device: the shareable plan has only the follow-up's date.
  const shared = G.shareable(p).ext.roadmap;
  assert.equal(shared.questionAnswers, undefined);
  assert.deepEqual(shared.callbacks, { [key('brand:face-reality')]: { date: G.addDays(D, WEEK) } });
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /SkinAct|Account open/);
});

test('Pending makes the step wait; Undo on the only Yes opens it again; her own tick still stands', () => {
  let p = G.setSupplierAccount(start(), K, 'brand:face-reality', 'pending', D, 'Face Reality');
  let i = item(p);
  assert.deepEqual([i.done, i.state], [false, 'waiting']);
  assert.equal(i.followUps[0].key, key('brand:face-reality'));
  // The step's own sheet is not asked per suite, so it reads Applied · Waiting with her check-back day.
  const view = guide(p).sheet.tasks[STEP].views[''];
  assert.deepEqual([view.stand, view.check.date], ['wait', G.addDays(D, WEEK)]);

  p = G.setSupplierAccount(p, K, 'brand:circadia', 'yes', D, 'Circadia');
  assert.equal(item(p).done, true);
  assert.equal(guide(p).sheet.tasks[STEP].views[''].stand, 'done');

  // Undo on the Yes: no answer for Circadia, and the step is waiting on Face Reality again.
  p = G.setSupplierAccount(p, K, 'brand:circadia', '', D);
  assert.equal(answers(p)[key('brand:circadia')], undefined);
  i = item(p);
  assert.deepEqual([i.done, i.state, i.completionSource], [false, 'waiting', '']);

  // Yes then No: the follow-up goes, the step opens.
  p = G.setSupplierAccount(p, K, 'brand:face-reality', 'yes', D, 'Face Reality');
  assert.equal(guide(p).roadmap.callbacks.some(c => c.key === key('brand:face-reality')), false, 'a Yes closes the check-back');
  p = G.setSupplierAccount(p, K, 'brand:face-reality', 'no', D, 'Face Reality');
  assert.deepEqual([item(p).done, item(p).state], [false, 'open']);

  // Her own tick on the step is hers: a No on every supplier never takes it off.
  p = G.setStep(p, K, STEP, true, D);
  assert.deepEqual([item(p).done, item(p).completionSource], [true, 'you']);
});

test('a bad supplier, state or day changes nothing', () => {
  const p = start(), same = JSON.stringify(p);
  for (const args of [['', 'yes', D], ['brand circadia', 'yes', D], ['brand:circadia', 'maybe', D], ['brand:circadia', 'yes', 'today'], [42, 'yes', D]])
    assert.equal(JSON.stringify(G.setSupplierAccount(p, K, ...args)), same, JSON.stringify(args));
});
