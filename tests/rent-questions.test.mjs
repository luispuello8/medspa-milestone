/* Sprint 2: "Ask what the rent includes", answered one question at a time for one suite (engine 1.8.24, plan
   format 10). The acceptance case from the Sprint 2 brief: laundry included for Suite A, a Thursday follow-up about
   the sink, utilities left unanswered, a reload, then the sink reply. Suite B, the laundry answer and Money stay right. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, clone, guide, menu } from './fixtures/connected-lib.mjs';

const TASK = 'step:space-included';
const reload = p => G.normalize(clone(p));
/* Her menu with a hydro facial on it, so the sink question applies; Suite A chosen for opening, Suite B compared. */
function ruby() {
  let p = G.setOffering(menu(), K, { name: 'Hydro facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydro', minutes: 60, amount: 165, status: 'ready' }, D);
  p = G.recordSuiteTerms(p, K, 's1', { name: 'Suite A', rent: 1450, picked: true }, D, 'Chose Suite A for opening');
  return G.recordSuiteTerms(p, K, 's2', { name: 'Suite B', rent: 1300, laundry: 'load', laundryRate: 3, loadsPerMonth: 12 }, D, 'Saved terms for Suite B');
}
const thursday = () => { let d = G.addDays(D, 1); while (new Date(d + 'T12:00:00Z').getUTCDay() !== 4) d = G.addDays(d, 1); return d; };
const suite = (g, id) => g.room.tasks[TASK].suites.find(s => s.id === id);
const states = (g, id) => Object.fromEntries(suite(g, id).questions.map(q => [q.id, q.state]));

test('every suite gets the same questions, each with its own answer, status and key', () => {
  const g = guide(ruby());
  const a = suite(g, 's1');
  assert.equal(a.label, 'Suite A'); assert.equal(a.picked, true);
  assert.deepEqual(a.questions.map(q => q.id), ['rent', 'utilities', 'laundry', 'sink'], 'laundry for towels, a sink for the hydro machine');
  assert.deepEqual(a.questions.find(q => q.id === 'laundry').choices.map(c => c[1]), ['Included in rent', 'Costs extra', 'Need to confirm']);
  assert.equal(a.questions.find(q => q.id === 'sink').key, TASK + '#sink@s1');
  assert.deepEqual(states(g, 's1'), { rent: 'answered', utilities: 'open', laundry: 'open', sink: 'open' });
  // Suite B's laundry is its own answer, read from the terms it already had.
  assert.equal(suite(g, 's2').questions.find(q => q.id === 'laundry').answer, 'Costs extra · $3 a load × 12 loads a month');
});

test('the acceptance case: laundry included, a Thursday sink follow-up, utilities unanswered, reload, then the sink reply', () => {
  const thu = thursday();
  let p = ruby();
  const moneyBefore = guide(p).money.monthly.total;
  p = G.answerSuiteQuestions(p, K, TASK, 's1', { laundry: { choice: 'included' }, sink: { choice: 'confirm', followUp: thu } }, D);
  // Reload: three different states survive, and the task stays open.
  p = reload(p);
  assert.equal(p.v, 10, 'question answers and question follow-ups are plan format 10');
  let g = guide(p);
  assert.deepEqual(states(g, 's1'), { rent: 'answered', utilities: 'open', laundry: 'answered', sink: 'waiting' });
  assert.equal(suite(g, 's1').questions.find(q => q.id === 'sink').followUp.date, thu);
  const item = g.roadmap.items.find(i => i.id === TASK);
  assert.equal(item.done, false, 'answering questions never completes the task');
  assert.equal(item.state, 'waiting');
  // Today and the calendar name the sink question and Suite A.
  const row = g.roadmap.callbacks.find(c => c.key === TASK + '#sink@s1');
  assert.equal(row.subject, 'Sink installation for the hydro facial machine'); assert.equal(row.targetLabel, 'Suite A'); assert.equal(row.question, 'sink');
  const event = g.calendar.events.find(e => e.kind === 'callback' && e.key === TASK + '#sink@s1');
  assert.equal(event.date, thu); assert.equal(event.title, 'Follow up: Sink installation for the hydro facial machine · Suite A');
  // Money: laundry included for the chosen suite is $0 quoted, once; nothing else moved.
  assert.equal(g.money.expenses['cost:laundry'].amount, 0); assert.equal(g.money.expenses['cost:laundry'].fromSpace.label, 'Suite A');
  assert.equal(g.money.monthly.total, moneyBefore, 'a $0 answer leaves the monthly total as it was');
  // The sink reply on Thursday: only that question closes.
  p = G.answerSuiteQuestions(p, K, TASK, 's1', { sink: { choice: 'landlord' } }, thu);
  p = reload(p); g = guide(p);
  assert.deepEqual(states(g, 's1'), { rent: 'answered', utilities: 'open', laundry: 'answered', sink: 'answered' });
  assert.equal(suite(g, 's1').questions.find(q => q.id === 'sink').answer, 'Landlord pays to install');
  assert.equal(g.roadmap.callbacks.length, 0, 'the sink follow-up is closed');
  assert.equal(g.roadmap.items.find(i => i.id === TASK).done, false, 'still hers to tick');
  // Suite B is untouched, and Money still counts laundry once, from Suite A.
  assert.equal(suite(g, 's2').questions.find(q => q.id === 'laundry').answer, 'Costs extra · $3 a load × 12 loads a month');
  assert.deepEqual(states(g, 's2'), { rent: 'answered', utilities: 'open', laundry: 'answered', sink: 'open' });
  assert.equal(Object.values(g.money.expenses).filter(l => l.id === 'cost:laundry').length, 1);
  assert.equal(g.money.monthly.total, moneyBefore);
  // My Decision Log: each answer dated, the sink reply under its question, newest first.
  const log = g.roadmap.replyLog.filter(r => r.id === TASK && r.question).map(r => [r.on, r.question, r.answer]);
  assert.deepEqual(log, [[thu, 'sink', 'Sink: Landlord pays to install'], [D, 'laundry', 'Laundry: Included in rent']], 'one dated entry per answer');
  const pages = G.decisionLogPages(g), dated = pages.find(x => x.title === 'Decisions and replies, by date').blocks.map(b => b.label + ' | ' + b.text).join('\n');
  assert.match(dated, /Sink: Landlord pays to install/); assert.match(dated, /Laundry: Included in rent/);
});

test('costs extra reuses the laundry fields; utilities extra reaches Money only for the chosen suite', () => {
  let p = ruby();
  p = G.answerSuiteQuestions(p, K, TASK, 's2', { utilities: { choice: 'extra', rate: 90 } }, D);
  let g = guide(p);
  assert.equal(g.money.expenses['cost:utilities'], undefined, 'Suite B is only compared: Money does not change');
  p = G.answerSuiteQuestions(p, K, TASK, 's1', { utilities: { choice: 'extra', rate: 120 }, laundry: { choice: 'extra', unit: 'monthly', rate: 40 } }, D);
  g = guide(p);
  assert.equal(g.money.expenses['cost:utilities'].amount, 120); assert.equal(g.money.expenses['cost:utilities'].fromSpace.label, 'Suite A');
  assert.equal(g.money.expenses['cost:laundry'].amount, 40);
  assert.equal(suite(g, 's1').questions.find(q => q.id === 'laundry').answer, 'Costs extra · $40 a month');
  // Need to confirm leaves Money alone and keeps the question open for a follow-up.
  p = G.answerSuiteQuestions(p, K, TASK, 's1', { utilities: { choice: 'confirm' } }, D);
  g = guide(p);
  assert.equal(g.money.expenses['cost:utilities'], undefined);
  assert.equal(states(g, 's1').utilities, 'confirm');
});

test('a question follow-up sits beside the task-wide one, and passing on a suite archives its question follow-ups', () => {
  const thu = thursday();
  let p = G.scheduleCallback(ruby(), K, TASK, G.addDays(D, 2), 'Rent in writing', 's1');
  p = G.answerSuiteQuestions(p, K, TASK, 's1', { sink: { choice: 'confirm', followUp: thu } }, D);
  let g = guide(p);
  assert.deepEqual(g.roadmap.callbacks.map(c => c.key).sort(), [TASK + '#sink@s1', TASK + '@s1']);
  // The general reply closes the general one only.
  p = G.logCallbackReply(p, K, TASK, D, 'Rent confirmed by email', 's1');
  assert.deepEqual(guide(p).roadmap.callbacks.map(c => c.key), [TASK + '#sink@s1']);
  // Choosing Suite B passes on Suite A: its sink follow-up is archived with what it asked, its answers kept.
  p = G.recordSuiteTerms(p, K, 's2', { picked: true }, D, 'Chose Suite B for opening');
  g = guide(p);
  assert.deepEqual(g.roadmap.callbacks, []);
  assert.ok(g.roadmap.replyLog.some(r => r.question === 'sink' && r.target === 's1' && /Archived follow-up: Sink installation/.test(r.answer)));
  assert.equal(suite(g, 's1').passedOn, D);
});

test('what leaves her device: question follow-ups share their date and key only', () => {
  const p = G.answerSuiteQuestions(ruby(), K, TASK, 's1', { sink: { choice: 'confirm', followUp: thursday() } }, D);
  const shared = JSON.stringify(G.shareable(p));
  assert.ok(!/Sink installation|Suite A|Suite B/.test(shared), 'no subject or suite name');
});
