/* One sheet per task (engine 1.8.37, Build 144). The founder approved the picture on December 7
   (docs/mockups/task-sheets/index.html): every task opens as one sheet, with one focus, one action and one next step.
   The sheet part gives a screen what that sheet shows, and one write, G.sheetSave, made only of writes the engine
   already had. These tests walk the eight Ask and wait tasks the way she would tap them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, begin, vision, CLEANSER, MASK } from './fixtures/connected-lib.mjs';

const WAIT = ['step:biz-register', 'step:space-included', 'step:space-landlord', 'step:space-zoning', 'step:space-review', 'step:sup-apply', 'step:sup-terms', 'step:open-test'];
const OWN = ['step:space-needs', 'step:space-tour', 'step:room-own', 'step:room-order', 'step:sup-list', 'step:sup-receive'];

/* The sample founder of the mockup: two facials on a finished menu (one with a hydro facial machine, which raises
   the sink question), two suites she is comparing, and an accountant chosen as her adviser. */
function sample() {
  let p = vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, { name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, uses: [CLEANSER, MASK], minutes: 60, amount, status: 'ready' }, D);
  p = G.setSpace(p, 's1', { name: 'Suite A', rent: 1450 });
  p = G.setSpace(p, 's2', { name: 'Suite B', rent: 1300 });
  p = G.completeMenu(p, K, D);
  return G.choose(p, K, 'dec:biz-help', 'cpa', D);
}
const everything = g => g.roadmap.items.concat(g.roadmap.records);
const item = (g, id) => everything(g).find(i => i.id === id);
const sheet = (g, id) => g.sheet.tasks[id];
const view = (g, id, at) => { const s = sheet(g, id); return s.views[at === undefined ? s.target : at]; };
const field = (v, id) => v.done.fields.find(f => f.id === id);
/* One tap: save it, and read the plan again the way the screen does. */
const tap = (p, id, change, more) => G.sheetSave(p, K, guide(p, more), id, change, D);

test('every task has a sheet, of one of five kinds', () => {
  const g = guide(sample()), all = everything(g);
  assert.deepEqual(g.parts.errors, []);
  assert.deepEqual(g.sheet.kinds.map(k => [k.id, k.label]), [['wait', 'Ask and wait'], ['choose', 'Choose'], ['confirm', 'Do and confirm'], ['own', 'Have or need'], ['file', 'Keep on file']]);
  assert.deepEqual(Object.keys(g.sheet.tasks).sort(), all.map(i => i.id).sort());
  assert.equal(g.sheet.kinds.reduce((n, k) => n + k.count, 0), all.length, 'each task is in exactly one kind');
  assert.deepEqual(g.sheet.kinds[0].tasks.slice().sort(), WAIT.slice().sort());
  assert.deepEqual(g.sheet.kinds[3].tasks.slice().sort(), OWN.slice().sort());
  for (const i of all) {
    const s = sheet(g, i.id);
    assert.equal(s.kind, i.kind === 'decision' ? 'choose' : i.kind === 'paperwork' ? 'file' : WAIT.includes(i.id) ? 'wait' : OWN.includes(i.id) ? 'own' : 'confirm', i.id);
    assert.equal(s.title, i.title);
    assert.equal(s.state, i.state);
    assert.equal(s.full, true, i.id + ': every task carries its own content (engine 1.8.40)');
    assert.doesNotMatch(JSON.stringify(s), /—/, i.id);
  }
});

test('a plan that has only just begun builds its sheets too', () => {
  const g = guide(begin());
  assert.deepEqual(g.parts.errors, []);
  const s = sheet(g, 'step:sup-apply');
  assert.equal(s.plan.who, null, 'no supplier is named until her menu has one');
  assert.equal(view(g, 'step:sup-apply').waiting.title, 'Supplier account');
  assert.equal(sheet(g, 'step:biz-register').plan.who, null, 'and no adviser until she chose one');
  const rent = sheet(g, 'step:space-included');
  assert.deepEqual(rent.suites, []);
  assert.equal(rent.target, '');
  assert.deepEqual(view(g, 'step:space-included').done.fields, [], 'with no space yet there is nothing to answer for');
});

test('the facts every sheet shares come from her plan', () => {
  const g = guide(sample()), s = sheet(g, 'step:sup-apply');
  assert.deepEqual(s.chapter, { id: 'vendors', number: '06', label: 'Vendors', title: 'Vendors & Backbar' });
  assert.equal(s.meta, 'About 30 min');
  assert.equal(s.ember, item(g, 'step:sup-apply').whyFirst, 'while its wait has not started, the line is why to start it first');
  assert.deepEqual(s.before.map(b => [b.id, b.done]), [['dec:skincare', true], ['step:sup-list', true], ['step:fr-cert', false]]);
  assert.deepEqual(s.money.map(m => [m.id, m.amount, m.to]), [['need:skincare', null, 'Goes to Money › To open as Professional skincare line.']]);
  assert.equal(sheet(g, 'step:space-included').money.find(m => m.id === 'cost:rent').to, 'Goes to Money › Monthly as Rent or space payment.');
  assert.equal(sheet(g, 'comp:pro-liability').meta, 'A record to keep');
  assert.equal(sheet(g, 'step:biz-register').link.href, item(g, 'step:biz-register').link);
  assert.equal(sheet(g, 'step:sup-apply').link, null);
});

test('"X is open now" follows the real order of steps, before and after she finishes', () => {
  let p = sample();
  const before = sheet(guide(p), 'step:sup-apply');
  assert.deepEqual(before.opens, [{ id: 'step:sup-terms', title: 'Ask about the first order and returns' }]);
  assert.equal(before.said.done, 'Step complete. Ask about the first order and returns is open now.');
  assert.equal(before.said.next, 'Next in Vendors & Backbar: Ask about the first order and returns.');
  assert.deepEqual(item(guide(p), 'step:sup-terms').waitsOn.map(w => w.id), ['step:sup-apply']);
  p = tap(p, 'step:sup-apply', { stand: 'done' });
  const g = guide(p);
  assert.deepEqual(item(g, 'step:sup-terms').waitsOn, [], 'the step it named really is free to start');
  assert.equal(view(g, 'step:sup-apply').said.done, before.said.done, 'and the sentence is the one that was promised');
  // The lease review waits on three tasks: finishing one of them does not open it.
  assert.deepEqual(sheet(g, 'step:space-landlord').opens, []);
  assert.equal(sheet(g, 'step:space-landlord').said.next, 'Space & Room moves forward one step.');
});

test('the supplier account: her supplier comes from My Menu, and waiting is not done', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:sup-apply'), v = view(g, 'step:sup-apply');
  // Build 154: her saved vision counts too, so the Christina peel she planned names a second supplier.
  assert.deepEqual(s.plan.who, { name: 'Face Reality', tag: 'Signature facial', from: 'My Menu', more: ['Christina'] });
  assert.equal(s.plan.eyebrow, 'Your first supplier');
  assert.equal(s.plan.text, 'Have your license and business details ready.');
  assert.deepEqual(s.plan.chips, s.before);
  assert.deepEqual(s.stand, [{ id: 'none', label: 'Not started' }, { id: 'wait', label: 'Applied · Waiting' }, { id: 'done', label: 'Approved' }]);
  assert.equal(v.stand, 'none');
  assert.deepEqual(v.check.options, [{ id: 'soon', label: 'In 3 days', date: G.addDays(D, 3) }, { id: 'week', label: 'Next week', date: G.addDays(D, 7) }, { id: 'pick', label: 'Pick date', date: '' }]);
  assert.equal(v.waiting.fields[0].label, 'Note what the rep asked for');
  assert.equal(v.waiting.fields[0].small, 'Your words stay on your device.');

  // She applied. The task leaves Today and shows under Waiting. The step does not count yet.
  p = tap(p, 'step:sup-apply', { stand: 'wait' }); g = guide(p); v = view(g, 'step:sup-apply');
  assert.equal(item(g, 'step:sup-apply').state, 'waiting');
  assert.equal(item(g, 'step:sup-apply').done, false);
  assert.equal(v.stand, 'wait');
  assert.equal(v.said.wait, 'Pick a date to check back.');
  assert.ok(g.roadmap.waiting.includes('step:sup-apply'));
  assert.ok(!JSON.stringify(G.todayCards(g)).includes('"step:sup-apply"'), 'Today moves on to her next step');
  assert.equal(sheet(g, 'step:sup-apply').startedOn, D);

  // She picks next week, then writes what the rep asked for.
  p = tap(p, 'step:sup-apply', { stand: 'wait', date: G.addDays(D, 7) });
  p = tap(p, 'step:sup-apply', { fields: { asked: 'A copy of my license, by email' } }); g = guide(p); v = view(g, 'step:sup-apply');
  assert.equal(v.check.date, G.addDays(D, 7));
  assert.equal(v.check.choice, 'week');
  assert.equal(v.said.wait, 'Saved under Waiting on My Road. Check back December 10.');
  assert.deepEqual(v.after, { label: 'Waiting', title: 'Face Reality supplier account', line: 'Check back December 10', moved: 'Today moves on to your next step. The milestone counts this step when the account is approved.' });
  assert.equal(v.waiting.fields[0].value, 'A copy of my license, by email');
  const second = G.milestoneAnswers(g, 'step:sup-apply').questions[1];
  assert.equal(second.answer, 'A copy of my license, by email', 'her note is the answer to the question the task already kept');
  assert.equal(sheet(g, 'step:sup-apply').startedOn, D, 'the day she applied does not move');
  const event = g.calendar.events.find(e => e.ref === 'step:sup-apply' && e.kind === 'callback');
  assert.equal(event.date, G.addDays(D, 7));
  assert.equal(event.title, 'Follow up: Face Reality supplier account');

  // Another day moves the same follow-up. Approved completes the step and closes it.
  p = tap(p, 'step:sup-apply', { stand: 'wait', date: G.addDays(D, 12) }); g = guide(p);
  assert.equal(item(g, 'step:sup-apply').followUps.length, 1);
  assert.equal(view(g, 'step:sup-apply').check.choice, 'pick');
  p = tap(p, 'step:sup-apply', { stand: 'done' }); g = guide(p); v = view(g, 'step:sup-apply');
  assert.equal(item(g, 'step:sup-apply').done, true);
  assert.deepEqual([v.stand, v.complete, v.canUndo], ['done', true, true]);
  assert.deepEqual(item(g, 'step:sup-apply').followUps, []);
  assert.deepEqual(v.after, { label: 'Done', title: 'Apply for your first supplier account', line: 'Approved', moved: 'Next in Vendors & Backbar: Ask about the first order and returns.' });
  assert.equal(v.waiting.fields[0].value, 'A copy of my license, by email', 'what she was told stays');

  // Undo takes her back to the start.
  p = tap(p, 'step:sup-apply', { stand: 'none' }); g = guide(p);
  assert.equal(item(g, 'step:sup-apply').state, 'open');
  assert.equal(view(g, 'step:sup-apply').stand, 'none');
  assert.equal(sheet(g, 'step:sup-apply').startedOn, '');
  assert.deepEqual(g.parts.errors, []);
});

test('a step her questionnaire completed has no tick of hers to take back', () => {
  const more = { answers: A({ suppliers: 'started' }) }, p = sample(), g = guide(p, more), v = view(g, 'step:sup-apply');
  assert.equal(item(g, 'step:sup-apply').completionSource, 'foundation');
  assert.deepEqual([v.stand, v.complete, v.ticked, v.canUndo], ['done', true, false, false]);
  const q = tap(p, 'step:sup-apply', { stand: 'none' }, more);
  assert.equal(item(guide(q, more), 'step:sup-apply').done, true, 'Undo leaves it as it is');
});

test('registering the business: the adviser she chose, and what she paid goes to Money once', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:biz-register');
  assert.deepEqual(s.plan.who, { name: 'An accountant', tag: 'From your choice of adviser', from: '', more: [] });
  assert.equal(s.plan.link.label, item(g, 'step:biz-register').linkLabel);
  assert.equal(s.plan.link.href, item(g, 'step:biz-register').link);
  p = tap(p, 'step:biz-register', { stand: 'wait', date: G.addDays(D, 7), fields: { asked: 'LLC, filed online' } }); g = guide(p);
  assert.equal(view(g, 'step:biz-register').after.moved, 'Today moves on to your next step. The milestone counts this step when the state has registered it.');
  p = tap(p, 'step:biz-register', { stand: 'done', fields: { paid: 500 } });
  p = tap(p, 'step:biz-register', { fields: { paid: '520' } }); g = guide(p);
  const paid = field(view(g, 'step:biz-register'), 'paid');
  assert.equal(paid.value, 520, 'a corrected amount replaces the first one');
  assert.equal(paid.to, 'Goes to Money › To open as Business registration and initial filings.');
  assert.deepEqual(sheet(g, 'step:biz-register').money.map(m => [m.amount, m.state]), [[520, 'paid']]);
  const opened = sheet(g, 'step:biz-register').opens.map(o => o.id);
  assert.ok(opened.includes('step:ein') && opened.includes('comp:pro-liability'));
  assert.deepEqual(item(g, 'step:ein').waitsOn, []);
});

test('a task asked per suite keeps each suite\'s answers apart', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:space-zoning');
  assert.deepEqual(s.suites, [{ id: 's1', label: 'Suite A', picked: false, line: 'Rent in your plan: $1,450 a month.' }, { id: 's2', label: 'Suite B', picked: false, line: 'Rent in your plan: $1,300 a month.' }]);
  assert.equal(s.target, 's1');
  assert.equal(s.plan.text, 'Ask the landlord and your city about zoning and any inspection.');
  assert.deepEqual(field(view(g, 'step:space-zoning'), 'landlord').options.map(o => o.label), ['Confirmed', 'Not yet']);

  p = tap(p, 'step:space-zoning', { target: 's1', stand: 'wait', date: G.addDays(D, 3), fields: { asked: 'City clerk, by email' } }); g = guide(p);
  assert.deepEqual([view(g, 'step:space-zoning', 's1').stand, view(g, 'step:space-zoning', 's2').stand], ['wait', 'none']);
  assert.equal(view(g, 'step:space-zoning', 's2').waiting.fields[0].value, '', 'her note about Suite A is not shown under Suite B');
  assert.equal(item(g, 'step:space-zoning').followUps[0].target, 's1');

  p = tap(p, 'step:space-zoning', { target: 's1', stand: 'done', fields: { landlord: 'yes', city: 'no', permit: 'none', who: 'City clerk, by email' } }); g = guide(p);
  const a = view(g, 'step:space-zoning', 's1'), b = view(g, 'step:space-zoning', 's2');
  assert.deepEqual(a.done.fields.map(f => f.value), ['yes', 'no', 'none', 'City clerk, by email']);
  assert.deepEqual(b.done.fields.map(f => f.value), ['', '', '', '']);
  assert.equal(a.said.done, 'Saved for Suite A on December 3.');
  assert.deepEqual(G.milestoneAnswers(g, 'step:space-zoning', 's1').questions.slice(0, 3).map(q => [q.id, q.state, q.answer]),
    [['ask-1', 'answered', 'Confirmed'], ['ask-2', 'confirm', 'Not yet'], ['ask-3', 'answered', 'None needed']], 'each pill is the answer to a question the task already kept');
  assert.deepEqual(item(g, 'step:space-zoning').followUps, []);
  assert.equal(item(g, 'step:space-review').waitsOn.some(w => w.id === 'step:space-zoning'), false);

  // The suite she chose is the one a sheet opens on.
  assert.equal(sheet(guide(G.chooseSuite(p, K, 's2', D)), 'step:space-zoning').target, 's2');
});

test('what the rent includes: the suite\'s own questions, answered into the suite\'s own record', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:space-included'), v = view(g, 'step:space-included');
  assert.equal(s.plan.listLabel, 'Ask the landlord');
  assert.equal(s.plan.list.length, 3);
  assert.deepEqual(v.waiting.fields, [], 'this task keeps no note of its own');
  assert.deepEqual(v.done.fields.map(f => [f.id, f.type, f.label]), [['utilities', 'pills', 'Utilities'], ['laundry', 'pills', 'Laundry'], ['sink', 'pills', 'Sink'], ['deposit', 'amount', 'Add the deposit']]);
  assert.deepEqual(field(v, 'sink').options.map(o => o.label), ['Already installed', 'Landlord pays to install', 'I pay to install']);
  assert.deepEqual(field(v, 'utilities').options.map(o => o.id), ['included', 'extra'], '"Need to confirm" is what waiting means, so it is not a pill');

  p = tap(p, 'step:space-included', { target: 's1', stand: 'wait', date: G.addDays(D, 3) }); g = guide(p);
  assert.equal(item(g, 'step:space-included').state, 'waiting');
  assert.deepEqual([view(g, 'step:space-included', 's1').stand, view(g, 'step:space-included', 's2').stand], ['wait', 'none']);
  p = tap(p, 'step:space-included', { target: 's1', stand: 'done' }); g = guide(p);
  assert.equal(view(g, 'step:space-included', 's1').said.done, 'Tap what the landlord said for Suite A.');
  p = tap(p, 'step:space-included', { target: 's1', fields: { utilities: 'extra', laundry: 'included', sink: 'landlord', deposit: 1450 } }); g = guide(p);
  const a = view(g, 'step:space-included', 's1');
  assert.deepEqual(a.done.fields.map(f => f.value), ['extra', 'included', 'landlord', 1450]);
  assert.equal(a.said.done, 'Saved for Suite A. Anything that costs extra waits in Money › Monthly for its amount.');
  const suite = g.room.suites.find(x => x.id === 's1');
  assert.equal(suite.costs.find(c => c.id === 'utilities').known, false, 'costs extra, with no amount invented');
  assert.equal(suite.costs.find(c => c.id === 'deposit').text, '$1,450');
  assert.equal(suite.costs.find(c => c.id === 'rent').text, '$1,450 a month', 'the rent she gave is untouched');
  assert.equal(suite.sink.pays, 'landlord');
  assert.deepEqual(view(g, 'step:space-included', 's2').done.fields.map(f => f.value), ['', '', '', null]);

  // Without a machine that needs a sink, the sink is not asked.
  let q = vision();
  q = G.setOffering(q, K, { name: 'Signature facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', uses: [CLEANSER], minutes: 60, amount: 95, status: 'ready' }, D);
  q = G.completeMenu(G.setSpace(q, 's1', { name: 'Suite A', rent: 1450 }), K, D);
  assert.deepEqual(view(guide(q), 'step:space-included').done.fields.map(f => f.id), ['utilities', 'laundry', 'deposit']);
});

test('the landlord and the lease review: the list to bring, a note, and the review cost', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:space-landlord');
  assert.equal(s.plan.listLabel, 'Bring to the conversation');
  assert.ok(s.plan.list.includes('Can I add a sink for my hydro facial machine?'));
  assert.deepEqual(s.plan.link, { label: 'Copy the questions', href: '', copy: s.plan.list.join('\n') });
  p = tap(p, 'step:space-landlord', { target: 's2', stand: 'done', fields: { answer: 'Facials are fine, no plumbing changes' } }); g = guide(p);
  assert.equal(field(view(g, 'step:space-landlord', 's2'), 'answer').value, 'Facials are fine, no plumbing changes');
  assert.equal(field(view(g, 'step:space-landlord', 's1'), 'answer').value, '');
  assert.equal(view(g, 'step:space-landlord', 's2').said.done, 'Saved for Suite B.');
  assert.match(g.roadmap.replyLog.find(r => r.id === 'step:space-landlord').answer, /^The landlord's answer Facials are fine/);

  p = tap(p, 'step:space-included', { target: 's1', stand: 'done' });
  p = tap(p, 'step:space-zoning', { target: 's1', stand: 'done' });
  assert.equal(sheet(guide(p), 'step:space-zoning').said.done, 'Step complete. Have the lease reviewed before you sign is open now.');
  p = tap(p, 'step:space-review', { target: 's1', stand: 'wait', date: G.addDays(D, 7), fields: { asked: 'Attorney Reyes' } });
  p = tap(p, 'step:space-review', { target: 's1', stand: 'done', fields: { cost: 300, change: 'Ask for a 12-month term' } }); g = guide(p);
  const v = view(g, 'step:space-review', 's1');
  assert.equal(sheet(g, 'step:space-review').plan.listLabel, 'Bring to your lease review');
  assert.deepEqual([field(v, 'cost').value, field(v, 'change').value, v.waiting.fields[0].value], [300, 'Ask for a 12-month term', 'Attorney Reyes']);
  assert.equal(field(v, 'cost').to, 'Goes to Money › To open as Professional advice and setup support.');
  assert.equal(v.said.done, 'Saved for Suite A. Establishment or facility license is open now.');
  assert.deepEqual(item(g, 'comp:establishment').waitsOn, []);
});

test('the first order: the step completes when the order total is in, never by a tap alone', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:sup-terms');
  assert.equal(s.plan.who.name, 'Face Reality');
  assert.equal(s.plan.link.label, 'Copy the message');
  assert.match(s.plan.link.copy, /^Hello, before I place my first order/);
  assert.equal(field(view(g, 'step:sup-terms'), 'total').closed, false, 'the amount that completes the step is shown open');
  p = tap(p, 'step:sup-terms', { stand: 'wait', date: G.addDays(D, 3), fields: { asked: 'Rep Dana, by email' } });
  assert.equal(view(guide(p), 'step:sup-terms').waiting.title, 'First order terms from Face Reality');

  p = tap(p, 'step:sup-terms', { stand: 'done' }); g = guide(p);
  let v = view(g, 'step:sup-terms');
  assert.equal(item(g, 'step:sup-terms').done, false, 'the purchase rule holds');
  assert.deepEqual([v.stand, v.complete, v.ticked, v.canUndo], ['done', false, true, true]);
  assert.equal(v.said.done, 'Add the opening order total to complete this step.');
  assert.equal(v.after, null);
  assert.deepEqual(item(g, 'step:sup-terms').followUps, [], 'she is no longer waiting for the answer');

  p = tap(p, 'step:sup-terms', { fields: { minimum: 'has', returns: 'yes', total: '420', shipping: 'Free shipping over $250' } }); g = guide(p); v = view(g, 'step:sup-terms');
  assert.equal(item(g, 'step:sup-terms').done, true);
  assert.deepEqual([v.stand, v.complete, v.canUndo], ['done', true, false]);
  assert.deepEqual(v.done.fields.map(f => f.value), ['has', 'yes', 420, 'Free shipping over $250']);
  assert.equal(v.said.done, 'Step complete. Place a small first order is open now.');
  // Build 255: the supplier's total is her brand order's quote, so Money shows one line for it and none for her whole skincare.
  assert.deepEqual([item(g, 'step:sup-terms').completionSource, g.openingOrders.find(o => o.name === 'Face Reality').quote, g.money.expenses['need:skincare'] && g.money.expenses['need:skincare'].amount], ['inventory', 420, undefined]);
  assert.deepEqual(g.money.board.setup.groups.flatMap(x => x.lines).filter(l => l.openingOrder || /skincare/i.test(l.label)).map(l => [l.label, l.amount]).slice(0, 1), [['Face Reality opening order', 420]]);
  assert.deepEqual(G.milestoneAnswers(g, 'step:sup-terms').questions.slice(0, 2).map(q => [q.id, q.answer]), [['prompt-1', 'Has one'], ['prompt-2', 'Accepted, in writing']], 'the two questions the task kept are answered by her taps');

  // She takes the tap back without touching the total: the step stays complete, as the purchase says.
  const back = tap(p, 'step:sup-terms', { stand: 'none' });
  assert.equal(item(guide(back), 'step:sup-terms').done, true);
});

test('the test appointment: the day goes on her calendar, and the visit time is one tap', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:open-test');
  assert.deepEqual([s.plan.tagsLabel, s.plan.tags], ['With a service from your menu', ['Signature facial']]);
  assert.deepEqual([s.plan.listLabel, s.plan.list], ['The whole visit', ['Booking', 'Arrival', 'Treatment room', 'Payment']]);
  assert.deepEqual(s.stand.map(x => x.label), ['Not planned', 'Friend invited', 'Done']);
  assert.equal(view(g, 'step:open-test').check.eyebrow, 'When is it?');
  p = tap(p, 'step:open-test', { stand: 'wait', date: G.addDays(D, 9), fields: { asked: 'Maya' } }); g = guide(p);
  const v = view(g, 'step:open-test');
  assert.equal(v.said.wait, 'On your calendar for December 12. Today shows it that day.');
  assert.equal(v.after.line, 'Test appointment December 12');
  assert.ok(g.calendar.events.some(e => e.ref === 'step:open-test' && e.date === G.addDays(D, 9)));
  assert.equal(G.milestoneAnswers(g, 'step:open-test').questions[0].answer, 'Maya');
  p = tap(p, 'step:open-test', { stand: 'done', fields: { time: '75', fix: 'The card reader was slow' } }); g = guide(p);
  assert.deepEqual(view(g, 'step:open-test').done.fields.map(f => f.value), ['75', 'The card reader was slow']);
  assert.equal(G.milestoneAnswers(g, 'step:open-test').questions[1].answer, 'About 75 min');
  assert.equal(view(g, 'step:open-test').said.done, 'Step complete. Pick a quiet first day is open now.');
});

test('a note she erases is gone, and her log never says the same line twice', () => {
  let p = sample();
  p = tap(p, 'step:sup-apply', { stand: 'wait', date: G.addDays(D, 7) });
  p = tap(p, 'step:sup-apply', { fields: { asked: 'A copy of my license' } });
  p = tap(p, 'step:sup-apply', { fields: { asked: 'A copy of my license, by email' } });
  assert.equal(guide(p).roadmap.replyLog.filter(r => r.id === 'step:sup-apply').length, 1, 'a note changing while she waits is not something she heard back');
  p = tap(p, 'step:sup-apply', { fields: { asked: '' } });
  let g = guide(p);
  assert.equal(view(g, 'step:sup-apply').waiting.fields[0].value, '');
  assert.equal(view(g, 'step:sup-apply').check.date, G.addDays(D, 7), 'the day she checks back stays');

  p = tap(p, 'step:open-test', { stand: 'done', fields: { fix: 'The card reader was slow' } });
  p = tap(p, 'step:open-test', { fields: { fix: '' } }); g = guide(p);
  assert.equal(field(view(g, 'step:open-test'), 'fix').value, '');
  assert.equal(Object.keys(g.roadmap.questionAnswers).some(key => key.startsWith('step:open-test#fix')), false);
  assert.equal(tap(p, 'step:open-test', { fields: { fix: '' } }).ext.roadmap.replyLog.length, p.ext.roadmap.replyLog.length, 'an empty note that was never written saves nothing');
});

test('G.clearMilestoneAnswer takes one answer and its follow-up away, and nothing else', () => {
  let p = sample();
  p = G.saveMilestoneAnswer(p, K, 'step:space-zoning', 'ask-1', 's1', { label: 'The landlord, in writing', state: 'confirm', date: G.addDays(D, 3) }, D);
  p = G.saveMilestoneAnswer(p, K, 'step:space-zoning', 'ask-1', 's2', { label: 'The landlord, in writing', answer: 'Confirmed', state: 'answered' }, D);
  const q = G.clearMilestoneAnswer(p, K, 'step:space-zoning', 'ask-1', 's1');
  assert.deepEqual(Object.keys(q.ext.roadmap.questionAnswers), ['step:space-zoning#ask-1@s2']);
  assert.equal(q.ext.roadmap.callbacks, undefined);
  assert.deepEqual(q.ext.roadmap.replyLog, p.ext.roadmap.replyLog, 'her log is history');
  for (const bad of [['step:nope', 'ask-1', 's1'], ['step:space-zoning', 'ASK 1', 's1'], ['step:space-zoning', 'ask-9', 's1'], ['dec:biz-help', 'ask-1', '']])
    assert.deepEqual(G.clearMilestoneAnswer(p, K, ...bad).ext.roadmap, p.ext.roadmap, JSON.stringify(bad));
  const none = G.clearMilestoneAnswer(G.clearMilestoneAnswer(q, K, 'step:space-zoning', 'ask-1', 's2'), K, 'step:space-zoning', 'ask-1', 's2');
  assert.equal((none.ext.roadmap || {}).questionAnswers, undefined);
});

test('the part saves nothing of its own, and a change that makes no sense changes nothing', () => {
  const part = G.parts().find(x => x.id === 'sheet');
  assert.deepEqual([part.saves, part.commands, part.functions, part.gives], [false, [], ['sheetSave'], ['sheet']]);
  assert.equal(G.FORMAT, 19, 'no new plan format from this part (19 is the amount over budget at her Money review, Build 286)');
  let p = sample();
  const g = guide(p), same = q => assert.deepEqual(q, G.normalize(p));
  same(G.sheetSave(p, K, g, 'step:nope', { stand: 'done' }, D));
  same(G.sheetSave(p, K, g, 'step:bank', { stand: 'done' }, D));                 // not an Ask and wait task: its own round
  same(G.sheetSave(p, K, g, 'step:sup-apply', { stand: 'done' }, 'today'));
  same(G.sheetSave(p, K, g, 'step:sup-apply', { stand: 'sideways' }, D));
  same(G.sheetSave(p, K, g, 'step:sup-apply', null, D));
  same(G.sheetSave(p, K, null, 'step:sup-apply', { stand: 'done' }, D));
  same(G.sheetSave(p, K, g, 'step:space-zoning', { target: 's9', stand: 'done' }, D));
  same(G.sheetSave(p, K, g, 'step:space-zoning', { target: 's1', fields: { landlord: 'maybe', nope: 'x' } }, D));
  same(G.sheetSave(p, K, g, 'step:space-zoning', { target: 's1', stand: 'wait', date: 'soon' }, D));   // no day, so nothing to keep yet
  same(G.sheetSave(p, K, g, 'step:sup-terms', { fields: { total: 'a lot' } }, D));
  same(G.sheetSave(p, K, g, 'step:space-included', { target: 's1', fields: { sink: 'confirm', deposit: -5 } }, D));

  // After every tap of a full walk, her plan holds only slices that existed before this part.
  for (const id of WAIT) {
    const at = sheet(guide(p), id).target;
    p = tap(p, id, { target: at, stand: 'wait', date: G.addDays(D, 3), fields: { asked: 'Her own words' } });
    p = tap(p, id, { target: at, stand: 'done' });
  }
  assert.equal(p.ext.sheet, undefined);
  assert.deepEqual(Object.keys(p.ext).filter(key => key !== 'ledger' && key !== 'roadmap'), []);
  assert.deepEqual(guide(p).parts.errors, []);
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Her own words/, 'her notes stay on her device');
  assert.deepEqual(guide(JSON.parse(JSON.stringify(p))).sheet, guide(p).sheet, 'and everything survives a reload');
});

test('the knowledge is checked: kinds, words and where each field is kept', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const broken = (change, pattern) => { const k = clone(K); change(k.connect.sheet, k); assert.match(G.validateKnowledge(k).errors.join(' | '), pattern); };
  broken(s => { s.kinds.reverse(); }, /kinds must be wait, choose, confirm, own, file/);
  broken(s => { s.kinds[0].tasks.push('step:nope'); }, /step:nope in kind wait is not a step/);
  broken(s => { s.kinds[3].tasks.push('step:sup-apply'); }, /step:sup-apply is in two kinds/);
  broken(s => { s.kinds[1].tasks = ['dec:logo']; }, /kind choose takes no list of tasks/);
  broken(s => { s.kinds[0].tasks.push('step:bank'); }, /step:bank is Ask and wait and has no words/);
  broken(s => { s.check.soonDays = 9; }, /soonDays below weekDays/);
  broken(s => { delete s.copy.doneOpens; }, /sheet copy doneOpens/);
  broken(s => { s.wait['step:sup-apply'].stand.pop(); }, /stand needs three labels/);
  broken(s => { s.wait['step:sup-apply'].plan.who = 'someone'; }, /who is "supplier" or a decision/);
  broken(s => { delete s.wait['step:sup-apply'].waiting.titlePlain; }, /waiting titlePlain/);
  broken(s => { s.wait['step:space-included'].waiting.note = { label: 'Note who you asked' }; }, /keeps no answers, so it has no waiting note/);
  broken(s => { s.wait['step:space-zoning'].done.fields[0].options = [['yes', 'Confirmed']]; }, /pills need two choices or more/);
  broken(s => { s.wait['step:space-zoning'].done.fields[1].id = 'landlord'; }, /needs an id of its own/);
  broken(s => { s.wait['step:space-review'].done.fields[0].cost = 'rent'; }, /names the Money line it goes to/);
  broken(s => { delete s.wait['step:sup-terms'].done.needs; }, /a purchase step needs done.needs and the amount that completes it/);
  broken(s => { s.wait['step:open-test'].waiting.said = 'This step is required — do it.'; }, /no em dashes/);
  broken(s => { s.copy.done = 'You must finish this.'; }, /no "must" or "required"/);
});
