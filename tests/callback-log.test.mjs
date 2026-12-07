/* Follow-ups, replies, suite terms and the money loop (Build 116, engine 1.8.23, plan format 9).
   Contract: docs/contracts/connected-engine.md, section 14. The case that drives it: Ruby asks Suite A and Suite B
   the same rent question and expects two callbacks that never touch each other. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, menu } from './fixtures/connected-lib.mjs';

const LANDLORD = 'step:space-landlord';
const reload = p => G.normalize(clone(p));
const twoSuites = (p = menu()) => G.setSpace(G.setSpace(p, 's1', { name: 'Suite A', rent: 1450 }), 's2', { name: 'Suite B', rent: 1300 });
const cbs = p => guide(p).roadmap.callbacks.map(c => [c.key, c.date]);
const events = p => guide(p).calendar.events.filter(e => e.kind === 'callback').map(e => [e.uid, e.date]);

test('two landlords, one question: each suite keeps its own callback through reschedule, reply, calendar and reload', () => {
  let p = twoSuites();
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 2), 'Is laundry included in the rent?', 's1');
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 4), 'Is laundry included in the rent?', 's2');
  assert.deepEqual(cbs(p), [[LANDLORD + '@s1', G.addDays(D, 2)], [LANDLORD + '@s2', G.addDays(D, 4)]]);
  const item = guide(p).roadmap.items.find(i => i.id === LANDLORD);
  assert.deepEqual(item.targets.map(x => [x.id, x.label]), [['s1', 'Suite A'], ['s2', 'Suite B']]);
  assert.deepEqual(item.followUps.map(f => f.targetLabel), ['Suite A', 'Suite B']);
  assert.equal(item.followUp.key, LANDLORD + '@s1', 'the earliest is the one the row shows first');
  assert.equal(item.state, 'waiting'); assert.equal(item.wait.label, 'Waiting for 2 replies');
  // Two calendar events, one per suite, each with an id that never changes when its date moves.
  const before = events(p);
  assert.equal(before.length, 2); assert.notEqual(before[0][0], before[1][0]);
  // Rescheduling Suite A moves Suite A only, and its calendar event keeps its id.
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 6), 'Is laundry included in the rent?', 's1');
  assert.deepEqual(cbs(p), [[LANDLORD + '@s2', G.addDays(D, 4)], [LANDLORD + '@s1', G.addDays(D, 6)]]);
  assert.deepEqual(events(p).map(e => e[0]).sort(), before.map(e => e[0]).sort(), 'the same two events, moved');
  // Logging Suite B's reply closes Suite B only. The task is not completed by it.
  p = G.logCallbackReply(p, K, LANDLORD, D, 'Laundry is $3 a load, billed monthly.', 's2');
  p = G.logCallbackReply(p, K, LANDLORD, D, 'Laundry is $3 a load, billed monthly.', 's2');
  assert.deepEqual(cbs(p), [[LANDLORD + '@s1', G.addDays(D, 6)]]);
  const g = guide(p), after = g.roadmap.items.find(i => i.id === LANDLORD);
  assert.equal(after.done, false, 'a reply is not completion');
  assert.deepEqual(g.roadmap.replyLog.map(r => [r.targetLabel, r.answer]), [['Suite B', 'Laundry is $3 a load, billed monthly.']], 'a double tap is one reply');
  // Reload: the saved plan reads back the same, and is format 9.
  const back = reload(p);
  assert.equal(p.v, 9); assert.equal(back.v, 9);
  assert.deepEqual(cbs(back), cbs(p));
  assert.deepEqual(guide(back).roadmap.replyLog.map(r => r.answer), ['Laundry is $3 a load, billed monthly.']);
  // Clearing Suite A leaves nothing behind and touches nothing else.
  const cleared = G.clearCallback(back, K, LANDLORD, 's1');
  assert.deepEqual(cbs(cleared), []); assert.equal(guide(cleared).roadmap.replyLog.length, 1);
});

test('a follow-up saved before parties existed still opens, keeps its calendar event and sits beside new ones', () => {
  // The PR 76 shape: keyed by the task alone.
  const raw = clone(twoSuites());
  raw.ext = Object.assign({}, raw.ext, { roadmap: { callbacks: { [LANDLORD]: { date: G.addDays(D, 1), subject: 'Sink question' } }, replyLog: [{ id: LANDLORD, on: D, answer: 'Older reply' }] } });
  let p = G.normalize(raw);
  const item = guide(p).roadmap.items.find(i => i.id === LANDLORD);
  assert.deepEqual(item.followUps.map(f => [f.key, f.target, f.subject]), [[LANDLORD, '', 'Sink question']]);
  assert.ok(events(p).some(e => e[0] === LANDLORD + '-callback@medspamilestone.com'), 'the event id it always had');
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 3), 'Rent question', 's2');
  assert.deepEqual(cbs(p).map(c => c[0]), [LANDLORD, LANDLORD + '@s2']);
  p = G.logCallbackReply(p, K, LANDLORD, D, 'The landlord covers the sink');
  assert.deepEqual(cbs(p).map(c => c[0]), [LANDLORD + '@s2']);
});

test('what is saved is checked on the way in; a bad key, a bad target or an unknown task is dropped', () => {
  const raw = clone(twoSuites());
  raw.ext = { roadmap: { callbacks: {
    [LANDLORD + '@s1']: { date: D, subject: 'ok', extra: 1 }, [LANDLORD + '@bad target']: { date: D }, 'step:nope@s1': { date: 'soon' }, 'hello': { date: D } },
    replyLog: [{ id: LANDLORD, on: D, answer: 'ok', target: 's1', kind: 'terms', extra: 1 }, { id: LANDLORD, on: D, answer: '' }, { id: LANDLORD, on: D, answer: 'x', target: 'has space' }] } };
  const p = G.normalize(raw);
  assert.deepEqual(p.ext.roadmap, { callbacks: { [LANDLORD + '@s1']: { date: D, subject: 'ok' } }, replyLog: [{ id: LANDLORD, on: D, answer: 'ok', target: 's1', kind: 'terms' }] });
  // Writes refuse what they cannot keep.
  assert.deepEqual(G.scheduleCallback(menu(), K, 'step:not-a-step', D, 'x').ext, menu().ext);
  assert.deepEqual(G.scheduleCallback(menu(), K, 'step:biz-name', D, 'x').ext, menu().ext, 'a task nobody replies to has no follow-up');
  assert.deepEqual(G.scheduleCallback(menu(), K, LANDLORD, D, 'x', 'no spaces!').ext, menu().ext);
});

test('the four task states stay apart: this week, a follow-up, a reply and completion', () => {
  let p = twoSuites();
  const week = G.pinStep(p, K, LANDLORD, D);
  assert.equal(guide(week).roadmap.items.find(i => i.id === LANDLORD).followUps.length, 0, '+ This week sets no follow-up');
  p = G.scheduleCallback(week, K, LANDLORD, G.addDays(D, 2), 'Rent?', 's1');
  let item = guide(p).roadmap.items.find(i => i.id === LANDLORD);
  assert.equal(item.week !== '', true, 'a follow-up keeps her week'); assert.equal(item.done, false);
  p = G.logCallbackReply(p, K, LANDLORD, D, '$1,450, water included', 's1');
  item = guide(p).roadmap.items.find(i => i.id === LANDLORD);
  assert.equal(item.done, false, 'a reply keeps the task open until she ticks it'); assert.equal(item.week !== '', true);
  p = G.setStep(p, K, LANDLORD, true, D);
  item = guide(p).roadmap.items.find(i => i.id === LANDLORD);
  assert.equal(item.done, true); assert.equal(guide(p).roadmap.replyLog.length, 1, 'completing keeps what she heard');
});

test('Today brings back the exact question: overdue and due follow-ups carry the party, the task and its key', () => {
  let p = twoSuites();
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, -2), 'Can I install a sink?', 's2');
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 5), 'Rent?', 's1');
  const [first, second] = guide(p).roadmap.callbacks;
  assert.deepEqual([first.key, first.overdue, first.subject, first.targetLabel, first.id, first.tileLabel !== ''], [LANDLORD + '@s2', true, 'Can I install a sink?', 'Suite B', LANDLORD, true]);
  assert.equal(second.overdue, false);
});

test('laundry: included, a monthly fee, per load without usage, per load with usage', () => {
  const pick = patch => guide(G.setSpace(twoSuites(), 's1', Object.assign({ picked: true, termsOn: D }, patch))).money.expenses['cost:laundry'];
  const included = pick({ laundry: 'included' });
  assert.deepEqual([included.amount, included.evidence, included.note, included.fromSpace.label], [0, 'quote', 'included-in-rent', 'Suite A']);
  const monthly = pick({ laundry: 'monthly', laundryRate: 40 });
  assert.deepEqual([monthly.amount, monthly.evidence, monthly.fromSpace.termsOn], [40, 'quote', D]);
  const unknown = pick({ laundry: 'load', laundryRate: 4 });
  assert.deepEqual([unknown.amount, unknown.evidence, unknown.note, unknown.state], [null, 'needed', 'loads-needed', 'needed'], 'unknown usage is unknown, never zero');
  const known = pick({ laundry: 'load', laundryRate: 4, loadsPerMonth: 12 });
  assert.deepEqual([known.amount, known.evidence, known.note, known.fromSpace.rate, known.fromSpace.loads], [48, 'allowance', 'estimated-from-loads', 4, 12]);
  const offsite = pick({ laundry: 'offsite' });
  assert.deepEqual([offsite.amount, offsite.note], [null, 'offsite-laundry']);
  // Money's own rows say where the number came from.
  const rows = p => { const g = guide(p); return JSON.stringify(g.profits || g.money); };
  assert.match(rows(G.setSpace(twoSuites(), 's1', { picked: true, termsOn: D, laundry: 'load', laundryRate: 4, loadsPerMonth: 12 })), /Suite A: \$4 a load × 12 loads/);
});

test('a comparison suite leaves the budget alone; choosing one shows what changes first', () => {
  let p = G.setSpace(twoSuites(), 's1', { picked: true, laundry: 'included', termsOn: D });
  const budget = guide(p).money.monthly.total;
  p = G.setSpace(p, 's2', { laundry: 'load', laundryRate: 3, rent: 1250 });
  assert.equal(guide(p).money.monthly.total, budget, 'Suite B is only being compared');
  assert.equal(guide(p).money.expenses['cost:rent'].fromSpace.id, 's1');
  const preview = G.spacePickPreview({ knowledge: K, asOf: D, answers: A(), progress: p, strict: true }, 's2');
  assert.deepEqual(preview.rows.map(r => [r.id, r.before.amount, r.after.amount, r.after.note]), [['cost:rent', 1450, 1250, 'from-chosen-space'], ['cost:laundry', 0, null, 'loads-needed']]);
  assert.equal(preview.monthlyAfter, preview.monthlyBefore - 200, 'an unknown laundry bill is not counted as zero, and it is not counted');
  assert.deepEqual(guide(p).spaces.items.map(s => s.picked), [true, false], 'the preview saves nothing');
  assert.equal(G.spacePickPreview({ knowledge: K, asOf: D, answers: A(), progress: p }, 's4'), null);
});

test('her own quote or payment wins over the suite and the conflict is said, with both numbers kept', () => {
  let p = G.setSpace(twoSuites(), 's1', { picked: true, laundry: 'monthly', laundryRate: 40, termsOn: D });
  p = G.setCost(p, K, 'cost:laundry', { amount: 65, kind: 'quote' }, D);
  let line = guide(p).money.expenses['cost:laundry'];
  assert.deepEqual([line.amount, line.evidence, line.conflict.spaceAmount, line.conflict.yours, line.conflict.space.label], [65, 'quote', 40, 65, 'Suite A']);
  // Choosing Suite B: the preview names the conflict before anything changes.
  p = G.setSpace(p, 's2', { laundry: 'included' });
  const preview = G.spacePickPreview({ knowledge: K, asOf: D, answers: A(), progress: p }, 's2');
  const laundry = preview.rows.find(r => r.id === 'cost:laundry');
  assert.deepEqual([laundry.after.amount, laundry.conflict.spaceAmount, laundry.conflict.space.label], [65, 0, 'Suite B']);
  // The same amount from both is not a conflict.
  line = guide(G.setCost(G.setSpace(twoSuites(), 's1', { picked: true, laundry: 'monthly', laundryRate: 40 }), K, 'cost:laundry', { amount: 40, kind: 'quote' }, D)).money.expenses['cost:laundry'];
  assert.equal(line.conflict, undefined);
});

test('insurance, suppliers and devices: who she can ask comes from her profile and her opening menu', () => {
  const g = guide(menu());
  const pro = g.roadmap.items.find(i => i.id === 'comp:pro-liability');
  assert.ok(pro.canFollowUp && pro.targets.length >= 2);
  assert.ok(pro.targets.every(x => g.insurers.some(i => i.id === x.id)), 'only insurers for her role');
  assert.ok(pro.targets.some(x => / \(broker\)$/.test(x.label)), 'a broker is someone she can wait on too');
  let p = G.scheduleCallback(menu(), K, 'comp:pro-liability', G.addDays(D, 3), 'Quote for professional liability', pro.targets[0].id);
  p = G.scheduleCallback(p, K, 'comp:pro-liability', G.addDays(D, 4), 'Quote for professional liability', pro.targets[1].id);
  assert.equal(guide(p).roadmap.callbacks.filter(c => c.id === 'comp:pro-liability').length, 2);
  // Suppliers: the skincare brands she picked, nothing else.
  const brands = K.brands.filter(b => b.kind === 'skincare').slice(0, 2).map(b => b.id);
  const withBrands = G.setPreference(menu(), K, 'skincare', { brands: brands }, D);
  const apply = guide(withBrands).roadmap.items.find(i => i.id === 'step:sup-apply');
  assert.deepEqual(apply.targets.map(x => x.id), brands);
  assert.deepEqual(guide(menu()).roadmap.items.find(i => i.id === 'step:sup-apply').targets, [], 'no brand picked: one follow-up for the task');
  // Devices: the device-terms step only exists when her menu has the device and she does not own it (knowledge).
  const micro = guide(menu(), { answers: A({ services: ['skin', 'micro'] }) });
  const device = micro.roadmap.items.find(i => i.id === 'step:room-device');
  if (device) assert.ok(device.targets.every(x => /^need:/.test(x.id)));
  const owned = guide(menu(), { answers: A({ services: ['skin', 'micro'], microDevice: 'owned' }) });
  assert.equal(owned.roadmap.items.some(i => i.id === 'step:room-device' && !i.done && i.state !== 'skipped'), false, 'a device she owns is credited, not asked about');
});

test('My Decision Log: current terms, then what she is waiting on, then dated decisions; a correction keeps the old answer', () => {
  let p = G.setSpace(twoSuites(), 's1', { picked: true, termsOn: D });
  p = G.recordSuiteTerms(p, K, 's1', { laundry: 'monthly', laundryRate: 40 }, D, 'Saved terms for Suite A · Laundry monthly fee $40');
  p = G.recordSuiteTerms(p, K, 's1', { laundry: 'included' }, G.addDays(D, 1), 'Saved terms for Suite A · Laundry included');
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 2), 'Water for the hydro machine?', 's2');
  const g = guide(p, { asOf: G.addDays(D, 1) }), pages = G.decisionLogPages(g);
  assert.deepEqual(pages.map(x => x.title), ['Current terms', 'Still waiting to hear', 'Decisions and replies, by date', 'Task notes']);
  assert.match(pages[0].blocks[0].label, /Launch readiness/); // ChatGPT: readiness leads the log
  assert.match(pages[0].blocks[1].label, /Suite A · Chosen for opening/);
  assert.match(pages[0].blocks[1].text, /Laundry included in rent/);
  assert.match(pages[1].blocks[0].label, /Water for the hydro machine\? · Suite B/);
  const dated = pages[2].blocks.map(b => b.text);
  assert.deepEqual(dated.filter(t => /^Terms:/.test(t)), ['Terms: Saved terms for Suite A · Laundry included', 'Terms: Saved terms for Suite A · Laundry monthly fee $40'], 'newest first, and the corrected one stays');
});

test('her words stay on her device: the server copy keeps dates only', () => {
  let p = G.setSpace(twoSuites(), 's1', { picked: true, note: 'Owner is Maria, lockbox 4471' });
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 2), 'Ask Maria about parking', 's1');
  p = G.logCallbackReply(p, K, LANDLORD, D, 'Maria says two spots are ours', 's1');
  p = G.scheduleCallback(p, K, LANDLORD, G.addDays(D, 3), 'Is laundry included?', 's2');
  p = G.recordSuiteTerms(p, K, 's2', { laundry: 'load', laundryRate: 3 }, D, 'Saved terms for Suite B');
  const shared = JSON.stringify(G.shareable(p));
  for (const words of ['Suite A', 'Suite B', 'Maria', 'lockbox', 'parking', 'two spots', 'laundry included?', 'Saved terms']) assert.equal(shared.includes(words), false, words);
  // Suite A's reply closed its follow-up; Suite B's is still open, and only its date leaves.
  assert.deepEqual(G.shareable(p).ext.roadmap, { callbacks: { [LANDLORD + '@s2']: { date: G.addDays(D, 3) } } });
});

test('switching rooms archives only the former suite callback and separates deposit from overhead',()=>{
 let p=G.recordSuiteTerms(menu(),K,'s1',{name:'First suite',picked:true,rent:1200,deposit:550,laundry:'monthly',laundryRate:40},D,'First quote');
 p=G.scheduleCallback(p,K,'step:space-included',D,'Suite A plumbing');
 p=G.scheduleCallback(p,K,'step:sup-apply',D,'Wholesale account');
 p=G.recordSuiteTerms(p,K,'s2',{name:'Second suite',picked:true,rent:990,deposit:300,laundry:'included'},D,'Second quote');
 const g=guide(JSON.parse(JSON.stringify(p)));
 assert.equal(g.money.expenses['cost:location-deposit'].cadence,'once');
 assert.equal(g.money.expenses['cost:location-deposit'].amount,300);
 assert.equal(g.money.expenses['cost:rent'].amount,990);
 assert.equal(g.money.expenses['cost:laundry'].amount,0);
 assert(g.spaces.items.find(s=>s.id==='s1').passedOn);
 assert.deepEqual(g.roadmap.callbacks.map(i=>i.id),['step:sup-apply']);
});
test('a completed submission keeps a timing callback and an unanswered nudge is idempotent',()=>{
 const id='step:sup-apply', next=G.addDays(D,4);
 let p=G.scheduleCallback(menu(),K,id,D,'Check delivery','','skin');
 p=G.setStep(p,K,id,true,D);
 p=G.nudgeCallback(p,K,id,D,next);p=G.nudgeCallback(p,K,id,D,next);
 let g=guide(p);
 assert(g.roadmap.callbacks[0].done);
 assert.equal(g.roadmap.callbacks[0].attempts,1);
 assert.equal(g.calendar.events.find(e=>e.kind==='callback').date,next);
 g=guide(G.deferOpeningService(p,K,'skin',D));
 assert.equal(g.roadmap.callbacks.length,0);
 assert.match(g.roadmap.replyLog[0].answer,/Archived/); // newest first
});
test('adding a blade to an opening facial activates waste and blade checks without injection items',()=>{
 let p=G.setTreatmentIntent(menu(),K,'trt:dermaplaning','open',D);
 const g=guide(p);
 assert(g.comply.some(i=>i.id==='comp:waste'));
 assert(g.safety.services.flatMap(s=>s.items).some(i=>i.id==='safe:blade'));
 assert(!g.safety.services.flatMap(s=>s.items).some(i=>i.id==='safe:one-needle'));
 assert(!guide(G.setTreatmentIntent(p,K,'trt:dermaplaning','later',D)).comply.some(i=>i.id==='comp:waste'));
});
