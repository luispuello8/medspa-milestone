/* The Do and confirm and Keep on file sheets (engine 1.8.39). Rounds 3 and 4 of the one-sheet task design the founder
   approved on December 7 (docs/mockups/task-sheets/index.html).
   Do and confirm: one question, Not yet or Yes. Yes is the save, and what the sheet asks after that is hers to add.
   Keep on file: where a record stands (to confirm, asked and waiting, on file), who she is asking, the day to check
   back, the renewal date, and "Not part of my setup".
   Nothing new is saved: a tick, the practice name, a step's note, a task's answers, a record's status and a number in
   Money are all things her plan already kept. These tests tap each sheet the way she would. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, begin, vision, CLEANSER, MASK } from './fixtures/connected-lib.mjs';

// Build 279: the two domain steps are on every plan now, before the email choice (engine 1.8.57).
const CONFIRM = ['step:adviser-call', 'step:biz-name', 'step:ein', 'step:bank', 'step:domain-pick', 'step:domain-buy', 'step:web-page', 'step:brand-apply', 'step:brand-signature', 'step:fr-cert', 'step:sup-order', 'step:room-measure', 'step:open-comply', 'step:open-soft', 'step:open-announce'];
const RECORDS = ['comp:license', 'comp:pro-liability', 'comp:business-liability', 'comp:business-license', 'comp:establishment'];
const INSURERS = ['ins:cmf', 'ins:ascp', 'ins:next', 'ins:ppib'];
const PRO = 'comp:pro-liability', LICENSE = 'comp:license';

/* The sample founder of the mockup: two facials on a finished menu, two suites she is comparing, and an accountant
   chosen as her adviser. */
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
const field = (s, id) => s.fields.find(f => f.id === id);
const view = (g, id, at) => { const s = sheet(g, id); return s.views[at === undefined ? s.target : at]; };
const kept = (v, id) => v.done.fields.find(f => f.id === id);
const answers = g => g.roadmap.questionAnswers || {};
const line = (g, id) => g.money.expenses[id];
/* One tap: save it, and read the plan again the way the screen does. */
const tap = (p, id, change, more) => G.sheetSave(p, K, guide(p, more), id, change, D);

test('every step outside the other kinds is a full Do and confirm sheet, and every record a full Keep on file sheet', () => {
  const g = guide(sample());
  assert.deepEqual(g.parts.errors, []);
  assert.deepEqual(g.sheet.kinds[2].tasks.slice().sort(), CONFIRM.slice().sort());
  assert.deepEqual(g.sheet.kinds[4].tasks.slice().sort(), RECORDS.slice().sort());
  for (const id of CONFIRM) {
    const s = sheet(g, id);
    assert.deepEqual([s.kind, s.kindLabel, s.full], ['confirm', 'Do and confirm', true], id);
    assert.deepEqual([s.answer, s.complete, s.ticked, s.canUndo, s.after], ['', false, false, false, null], id + ': nothing is answered for her');
    if (s.auto) continue;
    assert.match(s.ask, /\?$/, id + ': one question');
    assert.deepEqual(s.answers, [{ id: 'no', label: 'Not yet' }, { id: 'yes', label: 'Yes' }], id);
    for (const f of s.fields) {
      assert.ok(['pills', 'note', 'amount', 'text', 'day', 'small'].includes(f.type), id + ' ' + f.id);
      if (f.type !== 'small') assert.ok(f.keep && f.keep.with, id + ' ' + f.id + ': every answer says where it is kept');
      if (f.type === 'note' || f.type === 'text') assert.equal(f.small, 'Your words stay on your device.');
    }
    assert.doesNotMatch(JSON.stringify(s), /—/, id);
    assert.doesNotMatch(JSON.stringify(s), /\b(must|required|compliant|approved|certified by)\b/i, id);
  }
  for (const id of RECORDS) {
    const s = sheet(g, id);
    assert.deepEqual([s.kind, s.kindLabel, s.full, s.meta], ['file', 'Keep on file', true, 'A record to keep'], id);
    assert.equal(s.standEyebrow, 'Where does this stand?');
    assert.deepEqual(s.stand.map(x => x.id), ['none', 'wait', 'done']);
    assert.equal(s.stand[2].label, 'On file');
    assert.deepEqual(s.record, { status: 'todo', renews: '', note: '', expired: false, dueSoon: false }, id);
    assert.deepEqual([s.skipped, s.canSkip, s.skipLabel], [false, true, 'Not part of my setup'], id);
    assert.ok(Object.keys(s.views).length >= 1 && s.views[s.target], id + ': one view for each person she can ask');
    for (const v of Object.values(s.views)) assert.deepEqual([v.stand, v.complete, v.canUndo, v.asking, v.after], ['none', false, false, false, null], id);
    assert.doesNotMatch(JSON.stringify(s), /—/, id);
    assert.doesNotMatch(JSON.stringify(s), /\b(must|required|compliant)\b/i, id);
  }
  // Have or need came last (engine 1.8.40): every task is a full sheet now.
  for (const i of everything(g)) assert.equal(sheet(g, i.id).full, true, i.id);
  const fresh = guide(begin());
  assert.equal(sheet(fresh, 'step:biz-name').full, true, 'a plan that has only just begun has them too');
  assert.equal(sheet(fresh, LICENSE).full, true);
});

test('Yes is the save, Not yet takes her own tick back, and what she added stays', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:adviser-call');
  assert.equal(s.ask, 'Have you booked the call?');
  assert.deepEqual(s.plan.who, { name: 'An accountant', tag: 'From your choice of adviser', from: '', more: [] }, 'the adviser she chose, from her plan');
  assert.deepEqual(s.fields.map(f => [f.id, f.type, f.closed]), [['booked', 'text', false], ['fee', 'amount', true]]);
  assert.deepEqual(field(s, 'booked').keep, { with: 'step' });
  assert.deepEqual(field(s, 'fee').keep, { with: 'money', cost: 'cost:professional-advice', action: 'quote' });

  p = tap(p, 'step:adviser-call', { answer: 'yes' }); g = guide(p); s = sheet(g, 'step:adviser-call');
  assert.deepEqual([item(g, 'step:adviser-call').done, item(g, 'step:adviser-call').completionSource], [true, 'you']);
  assert.deepEqual([s.answer, s.complete, s.ticked, s.canUndo], ['yes', true, true, true]);
  assert.deepEqual(s.after, { label: 'Done', title: 'Book a first call', line: '', moved: s.said.next });
  assert.equal(s.said.done, 'Step complete.');
  assert.deepEqual(tap(p, 'step:adviser-call', { answer: 'yes' }), G.normalize(p), 'Yes twice is still one tick');

  p = tap(p, 'step:adviser-call', { fields: { booked: 'Dana Ruiz CPA, Dec 9 at 2', fee: 250 } }); g = guide(p); s = sheet(g, 'step:adviser-call');
  assert.equal(p.steps['step:adviser-call'].note, 'Dana Ruiz CPA, Dec 9 at 2', 'the open line is the step\'s own note');
  assert.equal(field(s, 'booked').value, 'Dana Ruiz CPA, Dec 9 at 2');
  assert.deepEqual([field(s, 'fee').value, line(g, 'cost:professional-advice').amount, line(g, 'cost:professional-advice').evidence], [250, 250, 'quote']);
  assert.equal(s.after.line, 'Dana Ruiz CPA, Dec 9 at 2', 'Today shows the first thing she answered');

  p = tap(p, 'step:adviser-call', { answer: 'no' }); g = guide(p); s = sheet(g, 'step:adviser-call');
  assert.deepEqual([item(g, 'step:adviser-call').state, s.answer, s.complete, s.canUndo, s.after], ['open', '', false, false, null]);
  assert.deepEqual([field(s, 'booked').value, field(s, 'fee').value], ['Dana Ruiz CPA, Dec 9 at 2', 250], 'her words and her number are still hers');
  assert.deepEqual(tap(p, 'step:adviser-call', { answer: 'no' }), G.normalize(p), 'Not yet on an open step changes nothing');
  assert.deepEqual(g.parts.errors, []);
});

test('a step her questionnaire completed has no tick of hers to take back', () => {
  const more = { answers: A({ digital: ['website'] }) }, p = sample(), g = guide(p, more), s = sheet(g, 'step:web-page');
  assert.equal(item(g, 'step:web-page').completionSource, 'foundation');
  assert.deepEqual([s.answer, s.complete, s.ticked, s.canUndo], ['yes', true, false, false]);
  assert.equal(item(guide(tap(p, 'step:web-page', { answer: 'no' }, more), more), 'step:web-page').done, true, 'Not yet leaves it as it is');
  const q = tap(p, 'step:web-page', { answer: 'yes', fields: { phone: 'yes' } }, more);
  assert.equal((q.steps || {})['step:web-page'], undefined, 'and Yes adds no tick to a step that is already complete');
  assert.equal(field(sheet(guide(q, more), 'step:web-page'), 'phone').value, 'yes', 'what she answers is still kept');
});

test('the practice name goes to the one place her plan keeps it', () => {
  let p = sample(), s = sheet(guide(p), 'step:biz-name');
  assert.equal(s.ask, 'Have you chosen the name?');
  assert.deepEqual(field(s, 'name').keep, { with: 'blank', blank: 'practice_name' });
  assert.deepEqual([field(s, 'name').max, field(s, 'name').closed, field(s, 'name').value], [60, false, '']);
  assert.equal(s.plan.link.href, 'https://lookup.icann.org/en');

  const only = tap(p, 'step:biz-name', { fields: { name: 'Willow' } });
  assert.equal(item(guide(only), 'step:biz-name').done, false, 'a name alone does not answer the question for her');
  p = tap(p, 'step:biz-name', { answer: 'yes', fields: { name: '  Willow   Aesthetics ' } });
  const g = guide(p); s = sheet(g, 'step:biz-name');
  assert.equal(p.blanks.practice_name, 'Willow Aesthetics');
  assert.equal(g.practiceName, 'Willow Aesthetics', 'every screen that greets her practice reads the same name');
  assert.equal(field(s, 'name').value, 'Willow Aesthetics');
  assert.equal(s.said.done, 'Step complete. This is the name in your plan.');
  assert.equal(s.after.line, 'Willow Aesthetics');
  assert.equal(tap(p, 'step:biz-name', { fields: { name: 'x'.repeat(90) } }).blanks.practice_name.length, 60);
  assert.equal((tap(p, 'step:biz-name', { fields: { name: '' } }).blanks || {}).practice_name, undefined, 'erased is gone');
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Willow Aesthetics/, 'her practice name stays on her device');
});

test('an open line of a step is its own note, and a note is one of the task\'s answers', () => {
  let p = sample(), s = sheet(guide(p), 'step:room-measure');
  assert.deepEqual(s.fields.map(f => [f.id, f.type, f.closed, f.max]), [['size', 'text', false, 300], ['layout', 'note', true, 300]]);
  p = tap(p, 'step:room-measure', { answer: 'yes', fields: { size: '10 ft by 12 ft', layout: 'Door on the short wall' } });
  let g = guide(p); s = sheet(g, 'step:room-measure');
  assert.equal(p.steps['step:room-measure'].note, '10 ft by 12 ft');
  assert.deepEqual(answers(g)['step:room-measure#layout'], { label: 'Where the door and sink are', state: 'answered', on: D, answer: 'Door on the short wall' }, 'her log names the note by its subject, not by the label that invited it');
  assert.equal(s.said.done, 'Step complete. Your room size is with this step in My Decision Log.');
  assert.match(JSON.stringify(G.decisionLogPages(g)), /10 ft by 12 ft/);
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /10 ft by 12 ft|Door on the short wall/, 'her words stay on her device');
  p = tap(p, 'step:room-measure', { fields: { size: '', layout: '' } }); g = guide(p); s = sheet(g, 'step:room-measure');
  assert.deepEqual([field(s, 'size').value, field(s, 'layout').value, answers(g)['step:room-measure#layout']], ['', '', undefined], 'what she erased is gone');
  assert.equal(item(g, 'step:room-measure').done, true, 'and the step stays done');
  assert.equal(s.said.done, 'Step complete.');

  // The EIN: a line of plain text, and a note kept under the question the task already had.
  s = sheet(guide(p), 'step:ein');
  assert.deepEqual(s.fields.map(f => [f.id, f.type]), [['never', 'small'], ['where', 'note']]);
  assert.equal(field(s, 'never').text, 'We never ask for the number itself.');
  assert.deepEqual(s.before.map(b => [b.id, b.short]), [['step:biz-register', 'Registration']]);
  assert.deepEqual([s.plan.chipsLabel, s.plan.chips.map(c => c.short)], ['From earlier steps', ['Registration']]);
  assert.deepEqual(tap(p, 'step:ein', { fields: { never: '12-3456789' } }), G.normalize(p), 'plain text takes no answer');
  const e = tap(p, 'step:ein', { fields: { where: 'Filing folder, top drawer' } });
  assert.equal(answers(guide(e))[field(s, 'where').keep.question ? 'step:ein#' + field(s, 'where').keep.question : ''].answer, 'Filing folder, top drawer');
  assert.equal(item(guide(e), 'step:ein').done, false, 'a note does not complete a step');
});

test('pills are kept as the words she tapped, and "not yet" answers stay open', () => {
  let p = sample(), s = sheet(guide(p), 'step:bank');
  assert.deepEqual(field(s, 'fee').options, [{ id: 'none', label: 'No fee', state: 'answered' }, { id: 'has', label: 'Has a fee', state: 'answered' }]);
  p = tap(p, 'step:bank', { answer: 'yes', fields: { fee: 'has', terms: '$15 a month, waived over $500' } });
  let g = guide(p); s = sheet(g, 'step:bank');
  assert.deepEqual([field(s, 'fee').value, field(s, 'terms').value, s.after.line], ['has', '$15 a month, waived over $500', 'Has a fee']);
  assert.equal(answers(g)['step:bank#' + field(s, 'fee').keep.question].answer, 'Has a fee');
  assert.equal(line(g, 'cost:insurance').amount, null, 'a bank fee is her note, never a number in Money');
  assert.deepEqual(tap(p, 'step:bank', { fields: { fee: 'free-forever' } }), G.normalize(p), 'a choice the sheet did not offer changes nothing');
  p = tap(p, 'step:bank', { fields: { fee: 'none' } });
  assert.equal(field(sheet(guide(p), 'step:bank'), 'fee').value, 'none', 'she changed her answer');

  // "Not tried yet" is an answer she still has to come back to.
  p = tap(p, 'step:web-page', { fields: { phone: 'no' } }); g = guide(p); s = sheet(g, 'step:web-page');
  assert.equal(field(s, 'phone').value, 'no');
  assert.equal(answers(g)['step:web-page#' + field(s, 'phone').keep.question].state, 'confirm');
  assert.equal(s.fields.some(f => f.type === 'amount'), false, 'the booking page asks for no amount');
  assert.deepEqual(g.parts.errors, []);
});

test('the day she opens: her target first, another day, or none', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:open-soft');
  assert.equal(s.plan.text, 'Your opening target is March 11, 2027.');
  assert.deepEqual(field(s, 'day').options, [{ id: 'target', label: 'March 11, as planned', date: '2027-03-11' }, { id: 'pick', label: 'Another day', date: '' }]);
  p = tap(p, 'step:open-soft', { answer: 'yes', fields: { day: '2027-03-11' } }); s = sheet(guide(p), 'step:open-soft');
  assert.deepEqual([field(s, 'day').value, field(s, 'day').choice, s.after.line], ['2027-03-11', 'target', 'March 11, 2027']);
  p = tap(p, 'step:open-soft', { fields: { day: '2027-03-09' } }); s = sheet(guide(p), 'step:open-soft');
  assert.deepEqual([field(s, 'day').value, field(s, 'day').choice, s.after.line], ['2027-03-09', 'pick', 'March 9, 2027']);
  assert.equal(p.openingDate, '2027-03-11', 'her quiet first day never moves her opening target');
  assert.deepEqual(tap(p, 'step:open-soft', { fields: { day: 'soon' } }), G.normalize(p), 'a day that is not a day changes nothing');
  p = tap(p, 'step:open-soft', { fields: { day: '' } }); s = sheet(guide(p), 'step:open-soft');
  assert.deepEqual([field(s, 'day').value, field(s, 'day').choice, s.after.line], ['', '', '']);
  // With no opening target in her plan, the sheet offers only a day of her own.
  const open = guide(G.setBlank(sample(), K, 'opening_date', ''));
  if (!open.openingDate) assert.deepEqual(field(sheet(open, 'step:open-soft'), 'day').options.map(o => o.id), ['pick']);
});

test('a purchase step is complete when the amount is in, and says so until then', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:sup-order');
  assert.equal(s.ask, 'Have you placed the order?');
  assert.deepEqual([s.plan.who.name, s.plan.who.from, s.plan.chipsLabel, s.plan.chips.map(c => c.short)], ['Face Reality', 'My Menu', 'Before you order', ['Order terms']]);
  // Build 255: her menu uses two brands, so there is one total box per brand order. Each box belongs to its order for good.
  assert.deepEqual(s.fields.map(f => [f.id, f.type, f.closed]), [['total', 'amount', false], ['total-2', 'amount', false], ['arrive', 'pills', undefined], ['number', 'note', true]]);
  assert.deepEqual(s.fields.slice(0, 2).map(f => [f.label, f.order.name, f.to]), [['Face Reality · Order total', 'Face Reality', 'Goes to Money › To open as Face Reality opening order.'], ['Christina · Order total', 'Christina', 'Goes to Money › To open as Christina opening order.']]);
  // Build 255 (audit E-82): the total belongs to her brand's opening order, never to a second line for her whole skincare.
  assert.deepEqual([field(s, 'total').keep, field(s, 'total').to], [{ with: 'order', order: 'vision:brand:brand:face-reality', settled: false }, 'Goes to Money › To open as Face Reality opening order.']);
  assert.deepEqual([s.needs, s.said.done], ['Add the order total to complete this step.', 'Add the order total to complete this step.']);

  p = tap(p, 'step:sup-order', { answer: 'yes' }); g = guide(p); s = sheet(g, 'step:sup-order');
  assert.equal(item(g, 'step:sup-order').done, false, 'her Yes is kept as her tick: the order is what completes it');
  assert.deepEqual([s.answer, s.complete, s.ticked, s.canUndo, s.needs], ['yes', false, true, true, 'Add the order total to complete this step.']);
  const back = tap(p, 'step:sup-order', { answer: 'no' });
  assert.deepEqual([sheet(guide(back), 'step:sup-order').answer, sheet(guide(back), 'step:sup-order').ticked], ['', false], 'Not yet takes the tick back');

  p = tap(p, 'step:sup-order', { fields: { total: 240, arrive: 'next', number: 'Order 48213' } }); g = guide(p); s = sheet(g, 'step:sup-order');
  const placed = g.openingOrders.find(o => o.id === 'vision:brand:brand:face-reality');
  assert.deepEqual([p.buy.skincare, placed.quote, placed.placed, g.money.expenses['need:skincare'] && g.money.expenses['need:skincare'].amount], [undefined, 240, true, undefined], 'one order, on the brand, and no line for her whole skincare');
  const orderRows = x => x.money.board.setup.groups.flatMap(y => y.lines).filter(l => l.openingOrder || /skincare/i.test(l.label)).map(l => [l.label, l.amount]);
  assert.deepEqual(orderRows(g), [['Face Reality opening order', 240], ['Christina opening order', null]], 'Money counts it once');
  // The second brand's order is still to place, so the step stays open. A corrected total lands on the order its box names.
  assert.deepEqual([item(g, 'step:sup-order').done, s.needs, field(s, 'total').value, field(s, 'total').order.placed, field(s, 'total-2').value], [false, 'Add the order total to complete this step.', 240, true, null]);
  assert.deepEqual(orderRows(guide(tap(p, 'step:sup-order', { fields: { total: 245 } }))), [['Face Reality opening order', 245], ['Christina opening order', null]]);
  p = tap(p, 'step:sup-order', { fields: { 'total-2': 310 } }); g = guide(p); s = sheet(g, 'step:sup-order');
  assert.deepEqual(orderRows(g), [['Face Reality opening order', 240], ['Christina opening order', 310]]);
  assert.deepEqual([item(g, 'step:sup-order').done, item(g, 'step:sup-order').completionSource], [true, 'inventory']);
  assert.deepEqual([s.complete, s.canUndo, s.needs, s.after.line], [true, false, '', '$240']);
  assert.equal(s.said.done, 'Step complete. Receive and check your first order is open now.');
  assert.deepEqual([field(s, 'total').value, field(s, 'total-2').value, field(s, 'arrive').value, field(s, 'number').value], [240, 310, 'next', 'Order 48213'], 'both totals stay in view');
  assert.equal(item(guide(tap(p, 'step:sup-order', { answer: 'no' })), 'step:sup-order').done, true, 'an order that is placed is not undone by a tap');
  assert.deepEqual(tap(p, 'step:sup-order', { fields: { total: 'a lot' } }), G.normalize(p), 'an amount that is not a number changes nothing');
});

test('a step with no words of its own still gets a whole sheet from what her plan knows', () => {
  let p = G.choose(G.choose(sample(), K, 'dec:booking', 'gg', D), K, 'dec:bed', 'manual', D), g = guide(p);
  for (const id of ['step:booking-start', 'step:booking-services', 'step:booking-test', 'step:bed-check', 'step:bed-order']) {
    assert.equal(K.connect.sheet.confirm[id], undefined, id + ' has no entry in the knowledge');
    const s = sheet(g, id);
    assert.deepEqual([s.kind, s.full, s.ask, s.plan.eyebrow], ['confirm', true, 'Is this done?', 'What to do'], id);
    assert.equal(s.plan.text, item(g, id).how, id + ': how to do it, in the step\'s own words');
    assert.deepEqual(field(s, 'note'), { id: 'note', type: 'note', label: 'Add a note', subject: 'Your note', placeholder: '', small: 'Your words stay on your device.', closed: true, max: 300, value: '', keep: { with: 'answer', question: 'note' } }, id);
  }
  assert.deepEqual(sheet(g, 'step:booking-start').fields.map(f => f.id), ['note']);
  assert.deepEqual(sheet(g, 'step:booking-test').plan.chips.map(c => c.short), ['Services and prices', 'Payments'], 'short names on the chips');
  p = tap(p, 'step:booking-start', { answer: 'yes', fields: { note: 'Chose the Gold plan' } }); g = guide(p);
  assert.equal(item(g, 'step:booking-start').done, true);
  assert.deepEqual(answers(g)['step:booking-start#note'], { label: 'Your note', state: 'answered', on: D, answer: 'Chose the Gold plan' });

  // The two purchase steps of the bed: a quote completes the first, a payment the second.
  let s = sheet(g, 'step:bed-check');
  assert.deepEqual(s.fields.map(f => [f.id, f.type, f.closed]), [['amount', 'amount', false], ['note', 'note', true]]);
  assert.deepEqual([field(s, 'amount').label, field(s, 'amount').keep.action, s.needs], ['Add the price you were quoted', 'quote', 'Add the quoted price to complete this step.']);
  assert.deepEqual([field(s, 'amount').value, field(s, 'amount').est, field(s, 'amount').hint], [null, 479, '$479 est. in your plan'], 'an estimate is never shown as something she typed');
  p = tap(p, 'step:bed-check', { answer: 'yes', fields: { amount: 520 } }); g = guide(p);
  assert.deepEqual([item(g, 'step:bed-check').done, item(g, 'step:bed-check').completionSource, field(sheet(g, 'step:bed-check'), 'amount').value], [true, 'purchase', 520]);
  s = sheet(g, 'step:bed-order');
  assert.deepEqual([field(s, 'amount').label, field(s, 'amount').value, field(s, 'amount').est, field(s, 'amount').hint, s.needs], ['Add what you paid', null, 520, '$520 quoted', 'Add what you paid to complete this step.']);
  assert.equal(s.plan.chips[0].done, true, 'the chip knows the step before it is done');
  p = tap(p, 'step:bed-order', { fields: { amount: 520 } }); g = guide(p);
  assert.deepEqual([item(g, 'step:bed-order').done, p.buy.chair.status, p.buy.chair.paid], [true, 'ordered', 520]);
  assert.deepEqual(g.parts.errors, []);
});

test('Connect payments is asked and waited for, like the other eight', () => {
  let p = G.choose(sample(), K, 'dec:booking', 'gg', D), g = guide(p), s = sheet(g, 'step:booking-pay');
  assert.equal(g.sheet.kinds[0].count, 9);
  assert.deepEqual([s.kind, s.full, s.waits], ['wait', true, true]);
  assert.deepEqual(s.stand.map(x => x.label), ['Not started', 'Applied · Waiting', 'Connected']);
  assert.deepEqual([s.plan.eyebrow, s.plan.chips.map(c => c.short), s.plan.text], ['Before you connect', ['Bank account', 'Trial or demo'], 'Link your business bank account.']);
  assert.equal(view(g, 'step:booking-pay').waiting.counts, 'The milestone counts this step when payments are connected.');
  p = tap(p, 'step:booking-pay', { stand: 'wait', date: '2026-12-10' }); g = guide(p);
  assert.deepEqual([item(g, 'step:booking-pay').state, view(g, 'step:booking-pay').stand, view(g, 'step:booking-pay').check.choice], ['waiting', 'wait', 'week']);
  p = tap(p, 'step:booking-pay', { stand: 'done' }); g = guide(p);
  assert.deepEqual([item(g, 'step:booking-pay').done, view(g, 'step:booking-pay').stand, item(g, 'step:booking-pay').followUps.length], [true, 'done', 0]);
});

test('the step that checks her records completes itself, and only her records complete it', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'step:open-comply');
  assert.deepEqual([s.auto, s.ask, s.answers, s.fields, s.canUndo], [true, '', [], [], false]);
  assert.deepEqual([s.plan.eyebrow, s.plan.text], ['Your records', 'Tap a record to open it. This step completes itself when each one is on file or set aside.']);
  assert.deepEqual(s.plan.rows.map(r => [r.id, r.state, r.label]), g.comply.map(r => [r.id, 'todo', 'To confirm']));
  assert.deepEqual(s.plan.rows.map(r => r.id).sort(), RECORDS.slice().sort());
  assert.deepEqual(tap(p, 'step:open-comply', { answer: 'yes' }), G.normalize(p), 'a tap does not complete it');

  p = tap(p, LICENSE, { stand: 'done' });
  p = tap(p, PRO, { target: 'ins:ascp', stand: 'wait' });
  p = tap(p, 'comp:business-liability', { stand: 'done', renew: '2027-12-03' });
  p = tap(p, 'comp:business-license', { stand: 'wait', date: '2026-12-10' });
  p = tap(p, 'comp:establishment', { skip: true });
  g = guide(p); s = sheet(g, 'step:open-comply');
  const states = rows => Object.fromEntries(rows.map(r => [r.id, r.state + ' / ' + r.label]));
  assert.deepEqual(states(s.plan.rows), { 'comp:license': 'onfile / On file', 'comp:pro-liability': 'waiting / Waiting', 'comp:business-liability': 'onfile / On file', 'comp:business-license': 'waiting / Waiting', 'comp:establishment': 'skipped / Set aside' });
  assert.equal(item(g, 'step:open-comply').done, false, 'two records are still open');

  p = tap(p, PRO, { target: 'ins:ascp', stand: 'done' });
  p = tap(p, 'comp:business-license', { stand: 'done' });
  g = guide(p); s = sheet(g, 'step:open-comply');
  assert.deepEqual([item(g, 'step:open-comply').done, item(g, 'step:open-comply').completionSource], [true, 'records']);
  assert.equal((p.steps || {})['step:open-comply'], undefined, 'read from her records each time, never saved as a tick');
  assert.deepEqual([s.complete, s.answer, s.ticked, s.canUndo, s.said.done], [true, 'yes', false, false, 'Every record is on file or set aside.']);
  assert.deepEqual(s.after, { label: 'Done', title: 'Check your Stay compliant list', line: 'Every record is on file or set aside.', moved: s.said.next });

  // A renewal that has passed opens it again, and so does a record that is no longer on file.
  const later = { asOf: '2027-12-20' }, old = guide(p, later);
  assert.equal(sheet(old, 'step:open-comply').plan.rows.find(r => r.id === 'comp:business-liability').state, 'expired');
  assert.equal(sheet(old, 'step:open-comply').plan.rows.find(r => r.id === 'comp:business-liability').label, 'Renewal passed');
  assert.equal(item(old, 'step:open-comply').done, false);
  g = guide(tap(p, LICENSE, { stand: 'none' }));
  assert.deepEqual([item(g, 'step:open-comply').done, item(g, 'step:open-comply').completionSource], [false, '']);
  assert.equal(item(guide(begin()), 'step:open-comply').done, false, 'a plan with nothing on file is not complete');
  assert.deepEqual(g.parts.errors, []);
});

test('a record: who she is asking, and "Asked · Waiting" with or without a day', () => {
  let p = sample(), g = guide(p), s = sheet(g, PRO);
  assert.deepEqual(s.stand.map(x => x.label), ['To confirm', 'Asked · Waiting', 'On file']);
  assert.deepEqual([s.plan.eyebrow, s.plan.tagsLabel, s.plan.tags], ['Who are you asking?', 'Ask about what is on your menu', ['Signature facial', 'Hydro facial']]);
  assert.deepEqual(s.plan.askers.map(a => [a.id, a.picked]), INSURERS.map(id => [id, false]));
  assert.deepEqual(Object.keys(s.views), INSURERS);
  assert.equal(s.target, 'ins:cmf', 'the first one, until she asks someone');
  assert.deepEqual(INSURERS.map(id => s.views[id].link.label), ['Open CM&F Group\'s site', 'Open ASCP\'s site', 'Open ERGO NEXT Insurance\'s site', 'Open PPIB\'s site']);
  for (const id of INSURERS) assert.match(s.views[id].link.href, /^https:\/\//);
  assert.deepEqual([s.waits, s.startedOn, s.said.counts], [true, '', 'The milestone counts this record when it is on file.']);

  // She asked ASCP and has not picked a day yet: the tap is kept.
  p = tap(p, PRO, { target: 'ins:ascp', stand: 'wait' }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual(INSURERS.map(id => s.views[id].stand), ['none', 'wait', 'none', 'none']);
  assert.deepEqual([s.target, s.startedOn, item(g, PRO).state], ['ins:ascp', D, 'waiting']);
  assert.deepEqual(s.plan.askers.filter(a => a.picked).map(a => a.id), ['ins:ascp']);
  let v = view(g, PRO);
  assert.deepEqual([v.asking, v.canUndo, v.check.date, v.said.wait], [true, true, '', 'Pick a date to check back.']);
  assert.equal(v.after.label, 'Waiting');
  assert.equal((p.comply || {})[PRO], undefined, 'asking is not a status: the record is still to confirm');

  // A day to check back, then her note. The day stays when she types.
  p = tap(p, PRO, { target: 'ins:ascp', stand: 'wait', date: '2026-12-10' }); g = guide(p); v = view(g, PRO);
  assert.deepEqual([v.stand, v.check.date, v.check.choice], ['wait', '2026-12-10', 'week']);
  assert.match(v.said.wait, /December 10/, 'the line names the day she picked');
  assert.deepEqual(item(g, PRO).followUps.map(f => [f.target, f.date]), [['ins:ascp', '2026-12-10']]);
  p = tap(p, PRO, { target: 'ins:ascp', fields: { asked: 'Proof of training for hydro facials' } }); g = guide(p); v = view(g, PRO);
  assert.deepEqual([v.waiting.fields[0].value, v.check.date, v.stand], ['Proof of training for hydro facials', '2026-12-10', 'wait']);

  // A second insurer. Each has its own day; Undo for one leaves the other.
  p = tap(p, PRO, { target: 'ins:cmf', stand: 'wait', date: '2026-12-06' }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual(INSURERS.map(id => s.views[id].stand + ' ' + s.views[id].check.choice), ['wait soon', 'wait week', 'none ', 'none ']);
  assert.equal(item(g, PRO).followUps.length, 2);
  p = tap(p, PRO, { target: 'ins:ascp', stand: 'none' }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual(INSURERS.map(id => s.views[id].stand), ['wait', 'none', 'none', 'none']);
  assert.deepEqual([s.target, s.startedOn, item(g, PRO).followUps.length], ['ins:cmf', D, 1]);
  assert.equal(s.views['ins:ascp'].waiting.fields[0].value, 'Proof of training for hydro facials', 'her note is kept as what she was told');
  assert.equal(answers(g)[PRO + '#asked@ins:ascp'].state, 'answered');
  p = tap(p, PRO, { target: 'ins:cmf', stand: 'none' }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual([item(g, PRO).state, s.startedOn, item(g, PRO).followUps.length], ['open', '', 0], 'nobody is left to wait for, so the wait is taken back');
  assert.deepEqual(tap(p, PRO, { target: 'ins:nobody', stand: 'wait' }), G.normalize(p), 'someone the sheet does not list changes nothing');
  assert.deepEqual(g.parts.errors, []);
});

test('on file: the status her records show, a renewal date, her note, and what it costs a year', () => {
  let p = tap(sample(), PRO, { target: 'ins:ascp', stand: 'wait', date: '2026-12-10', fields: { asked: 'Proof of training' } });
  p = tap(p, PRO, { target: 'ins:cmf', stand: 'wait', date: '2026-12-06' });
  p = tap(p, PRO, { target: 'ins:ascp', stand: 'done' });
  let g = guide(p), s = sheet(g, PRO), v = view(g, PRO);
  assert.deepEqual(p.comply[PRO], { status: 'onfile' });
  assert.deepEqual([item(g, PRO).done, g.comply.find(r => r.id === PRO).status], [true, 'onfile'], 'the same record Service Safety shows');
  // Engine 1.8.40: on file, she is no longer asking anyone. The sheet does not come back with an insurer lit.
  assert.deepEqual([s.plan.askers, s.target, Object.keys(s.views), s.views[''].stand, v.link], [[], '', [''], 'done', null], 'on file is true whoever she asked');
  assert.deepEqual(s.plan.tags, ['Signature facial', 'Hydro facial'], 'the rest of the card stays');
  assert.equal(item(g, PRO).followUps.length, 0, 'nothing is left to chase with anyone');
  assert.deepEqual([answers(g)[PRO + '#asked@ins:ascp'].state, answers(g)[PRO + '#asked@ins:ascp'].answer, answers(g)[PRO + '#asked@ins:cmf']], ['answered', 'Proof of training', undefined]);
  assert.deepEqual([v.complete, v.canUndo, v.said.done, s.said.done], [true, true, 'On file in your practice records.', 'On file in your practice records.']);
  assert.deepEqual(v.after, { label: 'Done', title: 'Professional liability insurance', line: 'On file', moved: s.said.next });
  assert.deepEqual(v.renew.options, [{ id: 'year', label: 'In 1 year', date: '2027-12-03' }, { id: 'pick', label: 'Pick date', date: '' }]);

  p = tap(p, PRO, { renew: '2027-12-03', fields: { note: 'Policy 00-1234, agent Dana' } }); g = guide(p); s = sheet(g, PRO); v = view(g, PRO);
  assert.deepEqual(p.comply[PRO], { status: 'onfile', renews: '2027-12-03', note: 'Policy 00-1234, agent Dana' });
  assert.deepEqual([v.renew.date, v.renew.choice, s.said.done], ['2027-12-03', 'year', 'On file in your practice records, renewal Dec 2027.']);
  assert.deepEqual([kept(v, 'note').value, kept(v, 'note').max, kept(v, 'note').keep], ['Policy 00-1234, agent Dana', 120, { with: 'record' }]);
  p = tap(p, PRO, { renew: '2028-01-15' }); v = view(guide(p), PRO);
  assert.deepEqual([v.renew.date, v.renew.choice, kept(v, 'note').value], ['2028-01-15', 'pick', 'Policy 00-1234, agent Dana'], 'her note stays when the date changes');
  assert.equal(tap(p, PRO, { fields: { note: 'n'.repeat(200) } }).comply[PRO].note.length, 120);
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Policy 00-1234|Proof of training/, 'her words stay on her device');

  // Insurance is billed by the year. The box asks for the year, and Money shows it per month.
  const box = kept(v, 'amount');
  assert.deepEqual([box.label, box.per, box.value, box.shared, box.small, box.keep], ['Add what it costs a year', 'year', null, true, 'Money keeps one total for this line. Enter the total.', { with: 'money', cost: 'cost:insurance', action: 'quote' }]);
  p = tap(p, PRO, { fields: { amount: 744 } }); g = guide(p);
  assert.deepEqual([line(g, 'cost:insurance').amount, line(g, 'cost:insurance').billed, line(g, 'cost:insurance').per, line(g, 'cost:insurance').evidence], [62, 744, 'year', 'quote']);
  assert.equal(kept(view(g, PRO), 'amount').value, 744, 'the box shows the number she typed, not the monthly figure');
  assert.equal(kept(view(g, 'comp:business-liability'), 'amount').value, 744, 'the other policy feeds the same line, so it shows the same total');

  // Undo: back to "to confirm". The renewal date goes with the status; her note is still hers.
  p = tap(p, PRO, { stand: 'none' }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual(p.comply[PRO], { status: 'todo', note: 'Policy 00-1234, agent Dana' });
  assert.deepEqual([item(g, PRO).done, view(g, PRO).stand, view(g, PRO).renew.date, s.record.note], [false, 'none', '', 'Policy 00-1234, agent Dana']);
  assert.deepEqual(tap(p, PRO, { renew: '2027-12-03' }), G.normalize(p), 'a renewal date belongs to a record that is on file');
  assert.deepEqual(g.parts.errors, []);
});

test('a fee is kept as what this record paid, so two records that share a Money line each show their own', () => {
  let p = sample(), g = guide(p), v = view(g, 'comp:business-license');
  assert.deepEqual(sheet(g, 'comp:business-license').stand.map(x => x.label), ['To confirm', 'Applied · Waiting', 'On file']);
  assert.deepEqual([kept(v, 'amount').label, kept(v, 'amount').per, kept(v, 'amount').shared, kept(v, 'amount').keep.action], ['Add the fee', 'once', false, 'paid']);
  p = tap(p, 'comp:business-license', { stand: 'done', fields: { amount: 75 } }); g = guide(p);
  assert.deepEqual(line(g, 'cost:licenses-permits').payments.map(x => [x.id, x.amount]), [['comp:business-license', 75]]);
  assert.equal(kept(view(g, 'comp:business-license'), 'amount').value, 75);
  let other = kept(view(g, 'comp:establishment'), 'amount');
  assert.deepEqual([other.value, other.est, other.hint], [null, 75, '$75 paid so far'], 'the other record did not pay this');
  p = tap(p, 'comp:establishment', { stand: 'done', fields: { amount: 120 } }); g = guide(p);
  assert.deepEqual([kept(view(g, 'comp:business-license'), 'amount').value, kept(view(g, 'comp:establishment'), 'amount').value, line(g, 'cost:licenses-permits').amount], [75, 120, 195]);
});

test('"Not part of my setup" sets a record aside, and brings it back', () => {
  let p = tap(sample(), PRO, { target: 'ins:ascp', stand: 'wait', date: '2026-12-10' });
  p = tap(p, PRO, { skip: true });
  let g = guide(p), s = sheet(g, PRO), v = view(g, PRO);
  assert.deepEqual(p.comply[PRO], { status: 'na' });
  assert.deepEqual([item(g, PRO).state, s.skipped, s.startedOn, item(g, PRO).followUps.length], ['skipped', true, '', 0]);
  assert.deepEqual([s.plan.askers, s.target, Object.keys(s.views), s.views[''].stand], [[], '', [''], 'none'], 'set aside: nobody to ask');
  assert.equal(s.said.aside, 'Marked as not part of your setup.');
  assert.deepEqual(v.after, { label: 'Set aside', title: 'Professional liability insurance', line: 'Not part of your setup', moved: 'It no longer counts toward Business & Insurance.' });
  assert.equal(answers(g)[PRO + '#asked@ins:ascp'], undefined, '"asked" with no note is not kept');
  p = tap(p, PRO, { skip: false }); g = guide(p); s = sheet(g, PRO);
  assert.deepEqual([p.comply[PRO].status, item(g, PRO).state, s.skipped], ['todo', 'open', false]);
  assert.deepEqual(tap(p, PRO, { skip: false }), G.normalize(p), 'bringing back a record that was never set aside changes nothing');
  // On file, then set aside: the renewal date goes, her note stays.
  p = tap(p, PRO, { stand: 'done', renew: '2027-12-03', fields: { note: 'Policy 00-1234' } });
  p = tap(p, PRO, { skip: true });
  assert.deepEqual(p.comply[PRO], { status: 'na', note: 'Policy 00-1234' });
});

test('the establishment record asks who covers the room, on its card', () => {
  let p = sample(), g = guide(p), s = sheet(g, 'comp:establishment');
  assert.deepEqual([s.plan.eyebrow, s.plan.askers, s.plan.link.href], ['Ask your board', [], g.board.url]);
  assert.deepEqual(s.plan.fields.map(f => [f.id, f.type, f.label, f.options.map(o => o.label)]), [['cover', 'pills', 'Who covers the room?', ['My own license', 'The building\'s', 'Not sure yet']]]);
  assert.notEqual(s.plan.eyebrow, s.plan.fields[0].label, 'the card never says the same words twice');
  p = tap(p, 'comp:establishment', { fields: { cover: 'building' } }); g = guide(p); s = sheet(g, 'comp:establishment');
  assert.equal(s.plan.fields[0].value, 'building');
  assert.equal(answers(g)['comp:establishment#' + s.plan.fields[0].keep.question].answer, 'The building\'s');
  assert.equal(s.record.status, 'todo', 'an answer on the card is not a status');
  p = tap(p, 'comp:establishment', { fields: { cover: 'unsure' } }); g = guide(p);
  assert.equal(answers(g)['comp:establishment#' + s.plan.fields[0].keep.question].state, 'confirm');
});

test('a record with no words of its own uses the default sheet', () => {
  let p = sample(), g = guide(p), s = sheet(g, LICENSE);
  assert.equal(K.connect.sheet.file[LICENSE], undefined);
  assert.deepEqual([s.plan.eyebrow, s.plan.askers, s.plan.fields, s.target, Object.keys(s.views)], ['What to confirm', [], [], '', ['']]);
  assert.equal(s.plan.link.href, s.link.href, 'the record\'s own link');
  assert.deepEqual([s.waits, s.said.counts, view(g, LICENSE).waiting.counts], [false, '', ''], 'a record outside the milestones makes no promise about one');
  assert.deepEqual(view(g, LICENSE).done.fields.map(f => [f.id, f.label]), [['note', 'Add a note for your records']]);
  assert.equal(view(g, LICENSE).link, null);
  // "Asked · Waiting" is kept with no day, and with one.
  p = tap(p, LICENSE, { stand: 'wait' }); g = guide(p);
  assert.deepEqual([view(g, LICENSE).stand, view(g, LICENSE).asking, view(g, LICENSE).check.date], ['wait', true, '']);
  assert.equal(sheet(g, 'step:open-comply').plan.rows.find(r => r.id === LICENSE).state, 'waiting');
  p = tap(p, LICENSE, { stand: 'wait', date: '2026-12-10', fields: { asked: 'Board office, by phone' } }); g = guide(p);
  assert.deepEqual([item(g, LICENSE).state, view(g, LICENSE).check.date, view(g, LICENSE).waiting.fields[0].value], ['waiting', '2026-12-10', 'Board office, by phone']);
  p = tap(p, LICENSE, { stand: 'done', renew: '2027-12-03' }); g = guide(p); s = sheet(g, LICENSE);
  assert.deepEqual([p.comply[LICENSE].status, p.comply[LICENSE].renews, item(g, LICENSE).followUps.length, view(g, LICENSE).after.moved], ['onfile', '2027-12-03', 0, '']);
  assert.equal(answers(g)[LICENSE + '#asked'].state, 'answered', 'who she asked stays as her note');
});

test('nothing new is saved: every tap is a write the engine already had', () => {
  const part = G.parts().find(x => x.id === 'sheet');
  assert.deepEqual([part.saves, part.commands, part.functions, part.gives], [false, [], ['sheetSave'], ['sheet']]);
  assert.equal(G.FORMAT, 19, 'no new plan format from this part (19 is the amount over budget at her Money review, Build 286)');
  let p = sample();
  p = tap(p, 'step:biz-name', { answer: 'yes', fields: { name: 'Willow Aesthetics' } });
  p = tap(p, 'step:room-measure', { answer: 'yes', fields: { size: '10 ft by 12 ft' } });
  p = tap(p, 'step:bank', { fields: { fee: 'none' } });
  p = tap(p, 'step:open-announce', { answer: 'yes', fields: { spent: 40 } });
  p = tap(p, LICENSE, { stand: 'done', renew: '2027-12-03', fields: { note: 'Top drawer' } });
  p = tap(p, 'comp:establishment', { skip: true });
  assert.equal((p.ext || {}).sheet, undefined, 'no slice of its own in her plan');
  // The same plan from the engine's own writes, called one by one.
  let q = sample();
  q = G.setStep(q, K, 'step:biz-name', true, D);
  q = G.setBlank(q, K, 'practice_name', 'Willow Aesthetics');
  q = G.setStep(q, K, 'step:room-measure', true, D);
  q = G.noteStep(q, K, 'step:room-measure', '10 ft by 12 ft');
  q = G.saveMilestoneAnswer(q, K, 'step:bank', field(sheet(guide(q), 'step:bank'), 'fee').keep.question, '', { label: 'Monthly fee the bank confirmed', answer: 'No fee', state: 'answered' }, D);
  q = G.setStep(q, K, 'step:open-announce', true, D);
  q = G.confirmStepCost(q, K, 'cost:opening-marketing', { stepId: 'step:open-announce', action: 'paid', amount: 40, asOf: D });
  q = G.setComply(q, K, LICENSE, 'onfile', '2027-12-03', 'Top drawer');
  q = G.setComply(q, K, 'comp:establishment', 'na', '', '');
  assert.deepEqual(p, q);
  assert.ok(p.v <= G.FORMAT);
  const same = change => assert.deepEqual(tap(p, 'step:bank', change), G.normalize(p), JSON.stringify(change));
  [{}, null, { answer: 'maybe' }, { fields: 'no' }, { fields: { nothing: 'x' } }, { stand: 'done' }].forEach(same);
  assert.deepEqual(tap(p, LICENSE, { stand: 'sideways' }), G.normalize(p));
  assert.deepEqual(G.sheetSave(p, K, guide(p), 'step:bank', { answer: 'yes' }, 'today'), G.normalize(p), 'a day that is not a day changes nothing');
  assert.deepEqual(guide(p).parts.errors, []);
});

test('the knowledge is checked: what a Do and confirm or Keep on file entry may say', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const broken = change => { const k = clone(K); change(k.connect.sheet, k); return G.validateKnowledge(k).errors.join(' | '); };
  // Do and confirm
  assert.match(broken(s => { s.confirm['step:nothing'] = { ask: 'Done?' }; }), /is not a Do and confirm step/);
  assert.match(broken(s => { s.confirm['step:biz-register'] = { ask: 'Done?' }; }), /is not a Do and confirm step/, 'a step of another kind');
  assert.match(broken(s => { s.confirm['step:bank'].pills = []; }), /confirm takes ask, plan, fields, said, needs and auto/);
  assert.match(broken(s => { s.confirm['step:bank'].ask = ''; }), /sheet step:bank ask/);
  assert.match(broken(s => { s.confirm['step:bank'].auto = true; }), /only the step that checks her records completes itself/);
  assert.match(broken(s => { s.confirm['step:bank'].plan.rows = 'records'; }), /only the step that checks her records lists them/);
  assert.match(broken(s => { delete s.confirm['step:sup-order'].needs; }), /a purchase step needs `needs`/);
  assert.match(broken(s => { s.confirm['step:sup-order'].fields[0].action = 'quote'; }), /a purchase step needs `needs`/, 'an order is completed by what she paid');
  assert.match(broken(s => { s.confirm['step:bank'].needs = 'Add it.'; }), /only a purchase step has `needs`/);
  assert.match(broken(s => { s.confirm['step:bank'].fields[0].type = 'slider'; }), /is not something this sheet can ask/);
  assert.match(broken(s => { s.confirm['step:bank'].fields[1].id = 'fee'; }), /needs an id of its own/);
  assert.match(broken(s => { s.confirm['step:bank'].fields[0].options = [['none', 'No fee']]; }), /pills need two choices or more/);
  assert.match(broken(s => { s.confirm['step:biz-name'].fields[0].blank = 'email_today'; }), /blank names a line of text her plan keeps/);
  assert.match(broken(s => { s.confirm['step:room-measure'].fields[1].step = true; }), /step is true, on one open line of a step/);
  assert.match(broken(s => { s.confirm['step:open-announce'].fields[0].cost = 'marketing'; }), /an amount names the Money line it goes to/);
  assert.match(broken(s => { s.confirm['step:open-announce'].fields[0].action = 'owed'; }), /an amount is paid or a quote/);
  assert.match(broken(s => { s.confirm['step:bank'].plan.text = 'anything'; }), /text is "how" or "opening"/);
  assert.match(broken(s => { s.confirm['step:bank'].plan.askers = true; }), /askers is true, on an insurance record/);
  assert.match(broken(s => { const own = s.kinds.find(x => x.id === 'own'); own.tasks = own.tasks.filter(id => id !== 'step:bed-receive'); }), /step:bed-receive receives or checks a purchase and belongs in Have or need/);
  assert.match(broken((s, k) => { k.connect.roadmap.recordsStep = 'step:nothing'; }), /recordsStep is not a step/);
  // Keep on file
  assert.match(broken(s => { s.file['comp:nothing'] = {}; }), /is not a record/);
  assert.match(broken(s => { s.file[PRO].pills = []; }), /file takes stand, plan, waiting, done and skip/);
  assert.match(broken(s => { s.file[PRO].stand = ['To confirm', 'On file']; }), /stand needs three labels/);
  assert.match(broken(s => { s.file['comp:business-license'].plan = { askers: true }; }), /askers is true, on an insurance record/);
  assert.match(broken(s => { s.file[PRO].plan.rows = 'records'; }), /rows is "records", on a step/);
  assert.match(broken(s => { s.file['comp:establishment'].plan.fields[0].type = 'note'; }), /is not something this sheet can ask/, 'a record\'s card asks with pills only');
  assert.match(broken(s => { s.file[PRO].done.amount.cost = 'need:skincare'; }), /the amount names a cost line, paid or a quote/);
  assert.match(broken(s => { s.file[PRO].done.amount.label = 'Add what it costs a month'; }), /this bill comes once a year, so the label asks for the amount a year/);
  assert.match(broken(s => { s.file['comp:business-license'].done.amount.label = 'Add the fee for the year'; }), /the label says "year" and this is not a yearly bill/);
  assert.match(broken(s => { s.file[PRO].skip = 'no'; }), /skip is true or false/);
  assert.match(broken(s => { delete s.fileDefault.done.note; }), /fileDefault needs stand, a waiting note and a done note/);
  assert.match(broken(s => { s.fileDefault.done.amount = { label: 'Add the fee', cost: 'cost:licenses-permits', action: 'paid' }; }), /the default sheet has no amount/);
  // Shared
  assert.match(broken(s => { s.short['step:nothing'] = 'Nothing'; }), /short names step:nothing, which is not a task/);
  assert.match(broken(s => { s.short['step:ein'] = 'A name far too long for a chip'; }), /sheet short step:ein/);
  assert.match(broken(s => { delete s.copy.recordsText; }), /sheet copy recordsText/);
  assert.match(broken(s => { s.confirm['step:bank'].ask = 'Is the required account open?'; }), /no "must" or "required"/);
});

/* Every kind of founder the scenario tests know. Each one's roadmap has other steps and other records (an injector
   has malpractice cover and a supervising physician to keep on file), and every one of them opens as a sheet. */
const FOUNDERS = {
  esthetician: A(),
  injector: A({ role: 'np', services: ['inject'] }),
  established: A({ stage: 'preparing', foundation: 'reviewed', location: 'secured', suppliers: 'accounts', digital: ['domain', 'email'] }),
  owner: A({ role: 'np', services: ['skin', 'micro'], microDevice: 'owned', owned: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'], digital: ['domain', 'email', 'booking', 'website', 'payments'], platform: 'ar' }),
  multiservice: A({ role: 'np', services: ['skin', 'micro', 'inject', 'devices', 'body'], team: 'team' }),
  reaching: A({ services: ['skin', 'micro', 'inject', 'devices'] })
};
for (const [name, a] of Object.entries(FOUNDERS)) {
  test(name + ': every Do and confirm and Keep on file sheet takes every tap and keeps what it is given', () => {
    const more = { answers: a };
    let p = begin();
    for (const s of a.services) if (K.services.some(x => x.id === s)) p = G.setIntent(p, K, s, 'open', D);
    p = G.saveVision(p, K, D);
    for (let round = 0; round < 4; round++) for (const area of guide(p, more).areas) for (const d of area.decisions) if (d.status === 'open') p = G.choose(p, K, d.id, d.pickId || d.options[0].id, D);
    let g = guide(p, more);
    const press = (id, change) => {
      p = G.sheetSave(p, K, g, id, change, D); g = guide(p, more);
      const s = sheet(g, id), at = name + ' ' + id + ' ' + JSON.stringify(change);
      assert.deepEqual(g.parts.errors, [], at);
      assert.equal(s.full, true, at);
      assert.doesNotMatch(JSON.stringify(s), /—/, at);
      return s;
    };
    const value = f => (f.type === 'pills' ? f.options[0].id : f.type === 'amount' ? 123 : f.type === 'day' ? '2027-03-01' : 'Her words');
    assert.ok(g.sheet.kinds[2].count >= 13 && g.sheet.kinds[4].count >= 5, name + ' has steps and records of her own');
    for (const k of g.sheet.kinds) if (k.id !== 'own') for (const id of k.tasks) assert.equal(sheet(g, id).full, true, name + ' ' + id);

    for (const id of g.sheet.kinds[2].tasks.slice()) {
      let s = sheet(g, id);
      if (s.auto) { assert.deepEqual(G.sheetSave(p, K, g, id, { answer: 'yes' }, D), G.normalize(p), name + ': her records complete this one'); continue; }
      const was = s.complete;
      s = press(id, { answer: 'yes' });
      assert.ok(s.complete || s.needs, name + ' ' + id + ': Yes completes it, or the sheet says what does');
      const fields = {};
      s.fields.forEach(f => { if (f.type !== 'small') fields[f.id] = value(f); });
      s = press(id, { fields });
      for (const f of s.fields) if (f.type !== 'small') assert.ok(f.value !== '' && f.value !== null, name + ' ' + id + ' ' + f.id + ': kept');
      assert.ok(s.complete, name + ' ' + id + ': complete once everything it asks is in');
      s = press(id, { answer: 'no' });
      if (!was) assert.equal(s.complete && s.canUndo, false, name + ' ' + id + ': Not yet took her own tick back');
    }
    for (const id of g.sheet.kinds[4].tasks.slice()) {
      let s = sheet(g, id);
      for (const at of Object.keys(s.views)) {
        assert.equal(press(id, { target: at, stand: 'wait' }).views[at].stand, 'wait', name + ' ' + id + ' ' + at + ': kept with no day');
        assert.equal(press(id, { target: at, stand: 'wait', date: '2026-12-10', fields: { asked: 'What they asked' } }).views[at].check.date, '2026-12-10');
        assert.equal(press(id, { target: at, stand: 'none' }).views[at].stand, 'none', name + ' ' + id + ' ' + at + ': Undo');
      }
      s = sheet(g, id);
      const first = s.target, renews = !!s.views[first].renew, fields = { note: 'Her record note' };
      s.views[first].done.fields.forEach(f => { if (f.type === 'amount') fields[f.id] = 123; });
      (s.plan ? s.plan.fields : []).forEach(f => { fields[f.id] = f.options[0].id; });
      s = press(id, Object.assign({ stand: 'done', fields }, renews ? { renew: '2027-12-03' } : {}));
      assert.deepEqual([s.record.status, s.record.renews, s.record.note], ['onfile', renews ? '2027-12-03' : '', 'Her record note'], name + ' ' + id);
      for (const f of s.views[s.target].done.fields) assert.ok(f.value !== '' && f.value !== null, name + ' ' + id + ' ' + f.id + ': kept');
      assert.equal(press(id, { skip: true }).skipped, true, name + ' ' + id);
      s = press(id, { skip: false });
      assert.deepEqual([s.skipped, s.record.status], [false, 'todo'], name + ' ' + id);
    }
    assert.ok(p.v <= G.FORMAT);
  });
}
