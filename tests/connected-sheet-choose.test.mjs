/* The Choose sheets (engine 1.8.38, Build 145). Round 2 of the one-sheet task design the founder approved on
   December 7 (docs/mockups/task-sheets/index.html). A decision opens as one sheet: its options, the one the guide
   suggests, and after a tap what her choice put on her plan. Tapping an option is the save.
   Nothing new is saved: a choice, her name for a choice of her own and her note are what a decision already kept
   (G.choose), and an amount goes to Money through G.confirmStepCost. These tests tap each decision the way she would. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, clone, guide, begin, vision, CLEANSER, MASK } from './fixtures/connected-lib.mjs';

/* The sample founder of the mockup: two facials on a finished menu and two suites she is comparing. */
function sample() {
  let p = vision();
  for (const [name, visit, amount] of [['Signature facial', 'signature', 95], ['Hydro facial', 'hydro', 165]])
    p = G.setOffering(p, K, { name, service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:' + visit, uses: [CLEANSER, MASK], minutes: 60, amount, status: 'ready' }, D);
  p = G.setSpace(p, 's1', { name: 'Suite A', rent: 1450 });
  p = G.setSpace(p, 's2', { name: 'Suite B', rent: 1300 });
  return G.completeMenu(p, K, D);
}
const everything = g => g.roadmap.items.concat(g.roadmap.records);
const item = (g, id) => everything(g).find(i => i.id === id);
const sheet = (g, id) => g.sheet.tasks[id];
const field = (s, id) => s.fields.find(f => f.id === id);
const option = (s, id) => s.options.find(o => o.id === id);
const line = (g, id) => g.money.expenses[id];
const core = (g, id) => g.areas.flatMap(a => a.decisions).find(d => d.id === id);
/* One tap: save it, and read the plan again the way the screen does. */
const tap = (p, id, change, on) => G.sheetSave(p, K, guide(p), id, change, on || D);

test('every decision on her roadmap is a full Choose sheet, made from the decision itself', () => {
  const g = guide(sample()), decisions = g.roadmap.items.filter(i => i.kind === 'decision');
  assert.deepEqual(g.parts.errors, []);
  assert.equal(decisions.length, 9);
  assert.deepEqual(g.sheet.kinds[1].tasks.slice().sort(), decisions.map(i => i.id).sort());
  for (const i of decisions) {
    const s = sheet(g, i.id), d = core(g, i.id);
    assert.equal(s.kind, 'choose');
    assert.equal(s.full, true, i.id);
    assert.equal(s.meta, 'A decision');
    assert.equal(s.pickEyebrow, 'Pick one');
    assert.equal(s.suggestedLabel, 'Suggested for you');
    // The options are the ones the core shows her, in its order, then her own choice in the decision's own words.
    assert.deepEqual(s.options.map(o => o.id), d.options.map(o => o.id).concat('other'), i.id);
    assert.equal(option(s, 'other').label, d.otherLabel);
    assert.equal(option(s, 'other').other, true);
    for (const o of s.options) {
      if (!o.other) assert.ok(o.line.length > 10 && /[.!?]$/.test(o.line), i.id + ' ' + o.id + ': one line that reads as a sentence');
      assert.equal(o.chosen, false);
    }
    assert.equal(s.options.filter(o => o.suggested).length, d.pickId ? 1 : 0, i.id + ': at most one suggestion, and only when the guide has one');
    if (d.pickId) assert.equal(option(s, d.pickId).why, d.pickWhy);
    assert.deepEqual(s.fields, [], i.id + ': nothing to fill in before she chooses');
    assert.equal(s.choice, null);
    assert.equal(s.canUndo, false);
    assert.equal(s.said.done, 'Saved in your plan and in My Decision Log.');
    assert.doesNotMatch(JSON.stringify(s), /—/, i.id);
  }
  assert.equal(sheet(guide(begin()), 'dec:booking').full, true, 'a plan that has only just begun has them too');
});

test('an option says who it suits, and a published price is shown in full with the day it was read', () => {
  const g = guide(sample());
  const help = sheet(g, 'dec:biz-help');
  assert.equal(option(help, 'cpa').line, 'Best for a facial and skincare studio. Sets up taxes and bookkeeping.');
  assert.equal(option(help, 'cpa').suggested, true);
  assert.equal(option(help, 'cpa').why, 'For a skincare studio, an accountant usually covers it.');
  assert.equal(option(help, 'attorney').why, '', 'only the suggested option carries the reason');
  assert.equal(help.foot, '', 'no prices, so no line about prices');

  const booking = sheet(g, 'dec:booking');
  assert.equal(option(booking, 'gg').price, 'Beauty plans from $24 a month, medspa plans from $148, billed yearly.');
  assert.equal(option(booking, 'gg').line, 'Branded booking with plans that offer digital forms.', 'the price has its own line, so the first line stays short');
  assert.equal(option(booking, 'square').price, 'A free plan, or Plus at $49 a month per location.');
  assert.equal(booking.foot, 'Prices as each company publishes them, checked November 29, 2026.');

  const bed = sheet(g, 'dec:bed');
  assert.equal(option(bed, 'manual').line, 'The lowest cost to start. Example: SkinAct Elegance, advertised at $479.');
  assert.equal(option(bed, 'owned').line, 'Keep what already works. It stays off your purchases and your budget.');
  assert.equal(bed.foot, 'Example prices checked November 29, 2026.');
  assert.equal(sheet(g, 'dec:skincare').foot, 'What each company says, checked November 29, 2026.');

  // The booking tools a medical menu is shown are the core's own filter, not a second list here.
  assert.ok(!option(booking, 'ar'), 'Aesthetic Record is offered when her role or menu calls for it');
});

test('tapping an option is the save: the choice, My Decision Log, and what it put on her plan', () => {
  const p0 = sample(), g0 = guide(p0);
  const p = tap(p0, 'dec:booking', { pick: 'gg' }), g = guide(p), s = sheet(g, 'dec:booking');
  assert.deepEqual(p.decisions['dec:booking'], { option: 'gg', date: D });
  assert.equal(item(g, 'dec:booking').done, true);
  assert.equal(s.state, 'done');
  assert.equal(s.source, 'choice');
  assert.equal(option(s, 'gg').chosen, true);
  assert.deepEqual(s.choice, { option: 'gg', label: 'GlossGenius', date: D, other: '', note: '', link: { href: 'https://glossgenius.com/', label: 'See GlossGenius' } });
  assert.equal(s.canUndo, true);

  // What the choice put on her plan, in the plan's own order, and the one next step in one sentence.
  const before = new Set(everything(g0).map(i => i.id));
  const added = everything(g).filter(i => !before.has(i.id)).map(i => i.id);
  assert.deepEqual(s.adds.map(a => a.id).sort(), added.slice().sort());
  // The step she can start now comes first. Connecting payments waits for her bank account, so it is not named as next.
  assert.deepEqual(s.adds.map(a => [a.id, a.free]), [['step:booking-start', true], ['step:booking-pay', false], ['step:booking-services', false], ['step:booking-test', false]]);
  assert.equal(s.said.next, 'Next in Booking & Opening: Start a trial or book a demo.');
  assert.deepEqual(s.after, { label: 'Done', title: 'Which booking tool will you use?', line: 'GlossGenius', moved: s.said.next });

  // Her choice is in My Decision Log, the way every choice already was.
  const log = JSON.stringify(G.decisionLogPages(g));
  assert.match(log, /Which booking tool will you use\?/);
  assert.match(log, /GlossGenius/);

  // After a choice the tray has what is left to add, folded until she wants it.
  assert.deepEqual(s.fields.map(f => [f.id, f.type, f.closed]), [['amount', 'amount', true], ['note', 'note', true]]);
  assert.equal(field(s, 'amount').label, 'Add what the plan costs a month');
  assert.equal(field(s, 'amount').to, 'Goes to Money › Monthly as Booking and payments.');
  assert.equal(field(s, 'note').label, 'Add why you chose it');
  assert.equal(field(s, 'note').max, 120);
  assert.equal(field(s, 'note').small, 'Your words stay on your device.');
});

test('her note rides on the choice: saved, changed and erased without moving the day she chose', () => {
  let p = tap(sample(), 'dec:booking', { pick: 'gg' });
  const later = G.addDays(D, 4);
  p = tap(p, 'dec:booking', { fields: { note: 'My friend uses it and likes the reminders' } }, later);
  assert.deepEqual(p.decisions['dec:booking'], { option: 'gg', date: D, detail: 'My friend uses it and likes the reminders' });
  let s = sheet(guide(p), 'dec:booking');
  assert.equal(field(s, 'note').value, 'My friend uses it and likes the reminders');
  assert.equal(s.choice.note, 'My friend uses it and likes the reminders');
  assert.match(JSON.stringify(G.decisionLogPages(guide(p))), /My friend uses it/);
  assert.equal(guide(p).log.filter(e => e.kind === 'decision' && e.id === 'dec:booking').length, 0, 'a note is not a change of mind');

  p = tap(p, 'dec:booking', { fields: { note: '   ' } }, later);
  assert.deepEqual(p.decisions['dec:booking'], { option: 'gg', date: D }, 'an erased note is gone');

  // Her words never leave her device.
  p = tap(p, 'dec:booking', { fields: { note: 'Private reason' } });
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Private reason/);
  assert.equal(G.shareable(p).decisions['dec:booking'].option, 'gg', 'the choice itself is a choice, not her words');
});

test('changing her mind is one tap: the log says so, her note stays, and the steps follow the new choice', () => {
  let p = tap(sample(), 'dec:logo', { pick: 'simple' });
  assert.deepEqual(sheet(guide(p), 'dec:logo').adds.map(a => a.id), ['step:logo-download']);
  p = tap(p, 'dec:logo', { pick: 'designer' }, G.addDays(D, 2));
  const g = guide(p), s = sheet(g, 'dec:logo');
  assert.equal(p.decisions['dec:logo'].option, 'designer');
  assert.equal(p.decisions['dec:logo'].date, G.addDays(D, 2), 'a new choice carries its own day');
  assert.deepEqual(s.adds.map(a => a.id), ['step:logo-brief']);
  assert.ok(!item(g, 'step:logo-download'), 'the other option\'s step left her plan');
  assert.match(JSON.stringify(G.decisionLogPages(g)), /Changed from Make a simple one to Hire a designer/);

  let q = tap(sample(), 'dec:space-type', { pick: 'suite' });
  q = tap(q, 'dec:space-type', { fields: { note: 'Front desk holds the keys' } });
  q = tap(q, 'dec:space-type', { pick: 'sublease' });
  assert.equal(q.decisions['dec:space-type'].detail, 'Front desk holds the keys', 'her note is hers: it stays until she erases it');
});

test('Undo opens the decision again, and nothing else of hers is touched', () => {
  const p0 = sample();
  let p = tap(p0, 'dec:room-buy', { pick: 'essentials' });
  assert.equal(sheet(guide(p), 'dec:room-buy').canUndo, true);
  p = tap(p, 'dec:room-buy', { pick: '' });
  assert.equal(p.decisions['dec:room-buy'], undefined);
  const s = sheet(guide(p), 'dec:room-buy');
  assert.equal(s.state, 'open');
  assert.equal(s.choice, null);
  assert.deepEqual(s.fields, []);
  assert.deepEqual(tap(p, 'dec:room-buy', { pick: '' }), G.normalize(p), 'Undo with nothing chosen changes nothing');
});

test('a choice of her own: the decision\'s own words, one short line to name it, and her steps', () => {
  let p = tap(sample(), 'dec:booking', { pick: 'other' });
  assert.deepEqual(p.decisions['dec:booking'], { option: 'other', date: D });
  let g = guide(p), s = sheet(g, 'dec:booking');
  assert.equal(s.choice.label, 'I use something else', 'until she names it, the decision\'s own words stand');
  assert.deepEqual(s.fields.map(f => [f.id, f.closed]), [['other', false], ['amount', true], ['note', true]], 'the one line that names it is open, the rest folded');
  assert.equal(field(s, 'other').label, 'Which one?');
  assert.equal(field(s, 'other').max, 80);
  assert.deepEqual(s.adds.map(a => a.id), ['step:booking-services', 'step:booking-pay', 'step:booking-test'], 'her own tool needs no trial to start');

  p = tap(p, 'dec:booking', { fields: { other: 'Vagaro' } });
  g = guide(p); s = sheet(g, 'dec:booking');
  assert.equal(p.decisions['dec:booking'].other, 'Vagaro');
  assert.equal(s.choice.label, 'Vagaro');
  assert.equal(field(s, 'other').value, 'Vagaro');
  assert.equal(p.buy.booking.name, 'Vagaro', 'and her purchase carries the same name');
  assert.doesNotMatch(JSON.stringify(G.shareable(p)), /Vagaro/);

  // A decision whose own choice needs no name asks for none.
  const logo = sheet(guide(tap(sample(), 'dec:logo', { pick: 'other' })), 'dec:logo');
  assert.equal(logo.choice.label, 'I already have one');
  assert.deepEqual(logo.fields, []);
  const help = sheet(guide(tap(sample(), 'dec:biz-help', { pick: 'other' })), 'dec:biz-help');
  assert.deepEqual(help.fields.map(f => f.id), ['note']);
});

test('the amount is the number she was quoted, and it goes to the Money line of what the decision buys', () => {
  let p = tap(sample(), 'dec:email', { pick: 'google' });
  let g = guide(p), s = sheet(g, 'dec:email');
  assert.equal(field(s, 'amount').to, 'Goes to Money › Monthly as Business email.');
  assert.deepEqual(field(s, 'amount').keep, { with: 'money', cost: 'need:email:monthly', action: 'quote' });
  p = tap(p, 'dec:email', { fields: { amount: 8.4 } });
  g = guide(p); s = sheet(g, 'dec:email');
  assert.equal(line(g, 'need:email:monthly').amount, 8.4);
  assert.equal(line(g, 'need:email:monthly').evidence, 'quote');
  assert.equal(field(s, 'amount').value, 8.4);
  assert.equal(field(s, 'amount').hint, '');
  p = tap(p, 'dec:email', { fields: { amount: 7 } });
  assert.equal(line(guide(p), 'need:email:monthly').amount, 7, 'a corrected number replaces the first');
  assert.deepEqual(tap(p, 'dec:email', { fields: { amount: 'seven' } }), G.normalize(p), 'something that is not a number saves nothing');

  // Before she chooses there is no tray, so an amount has nothing to belong to.
  const fresh = sample();
  assert.deepEqual(tap(fresh, 'dec:email', { fields: { amount: 7, note: 'x' } }), G.normalize(fresh));
});

test('an amount box shows her own number only: a listed price is a hint beside it, never her answer', () => {
  let p = tap(sample(), 'dec:bed', { pick: 'manual' });
  let g = guide(p), s = sheet(g, 'dec:bed');
  assert.equal(line(g, 'need:chair').evidence, 'listed', 'the example bed brings its advertised price to Money');
  assert.equal(line(g, 'need:chair').amount, 479);
  const box = field(s, 'amount');
  assert.equal(box.label, 'Add the delivered price');
  assert.equal(box.to, 'Goes to Money › To open as Treatment bed.');
  assert.equal(box.value, null, 'she has typed nothing');
  assert.equal(box.est, 479);
  assert.equal(box.hint, '$479 est. in your plan');
  assert.deepEqual(s.adds.map(a => a.id), ['step:bed-check', 'step:bed-order', 'step:bed-receive']);

  p = tap(p, 'dec:bed', { fields: { amount: 545 } });
  g = guide(p); s = sheet(g, 'dec:bed');
  assert.equal(p.buy.chair.quote, 545);
  assert.equal(line(g, 'need:chair').amount, 545);
  assert.equal(field(s, 'amount').value, 545);
  assert.equal(field(s, 'amount').est, null);

  // A bed she already owns is off her purchases: no price to add, and the step that checks it is on her plan.
  p = tap(p, 'dec:bed', { pick: 'owned' });
  g = guide(p); s = sheet(g, 'dec:bed');
  assert.equal(field(s, 'amount'), undefined);
  assert.deepEqual(s.adds.map(a => a.id), ['step:bed-own']);
  assert.equal(line(g, 'need:chair').evidence, 'owned');
});

test('naming her own bed after a quote keeps the quote: only her words changed', () => {
  let p = tap(sample(), 'dec:bed', { pick: 'other' });
  p = tap(p, 'dec:bed', { fields: { amount: 620 } });
  assert.equal(p.buy.chair.quote, 620);
  p = tap(p, 'dec:bed', { fields: { other: 'Earthlite Ellora' } });
  assert.equal(p.decisions['dec:bed'].other, 'Earthlite Ellora');
  assert.equal(p.buy.chair.name, 'Earthlite Ellora');
  assert.equal(p.buy.chair.quote, 620, 'the number she was quoted is still hers');
  assert.equal(field(sheet(guide(p), 'dec:bed'), 'amount').value, 620);
  // Both in one tap land together.
  p = tap(p, 'dec:bed', { fields: { other: 'Earthlite Ellora Vista', amount: 640 } });
  assert.equal(p.buy.chair.name, 'Earthlite Ellora Vista');
  assert.equal(p.buy.chair.quote, 640);
  // A different choice is a different purchase: its price starts again, as the core has always done.
  p = tap(p, 'dec:bed', { pick: 'electric' });
  assert.equal(p.buy.chair.quote, undefined);
  assert.equal(field(sheet(guide(p), 'dec:bed'), 'amount').est, 899);
});

test('a decision her menu already answers says so, and she can still record a choice of her own', () => {
  const p0 = sample(), g0 = guide(p0), s0 = sheet(g0, 'dec:skincare');
  assert.equal(s0.state, 'done');
  assert.equal(s0.source, 'menu');
  assert.equal(s0.settled, item(g0, 'dec:skincare').answeredBy);
  assert.match(s0.settled, /^On your menu: /);
  assert.equal(s0.choice, null);
  assert.equal(s0.canUndo, false, 'there is no tap of hers to take back');
  assert.deepEqual(s0.after, { label: 'Done', title: 'Which skincare line will you start with?', line: s0.settled, moved: '' });
  assert.ok(s0.options.length >= 2, 'the options are still there');

  const p = tap(p0, 'dec:skincare', { pick: 'circadia' }), s = sheet(guide(p), 'dec:skincare');
  assert.equal(s.source, 'choice');
  assert.equal(s.settled, '');
  assert.equal(s.choice.label, 'Circadia');
  assert.equal(field(s, 'amount'), undefined, 'the opening order total is asked once, on the first order step');
  assert.equal(sheet(guide(tap(p, 'dec:skincare', { pick: 'other' })), 'dec:skincare').fields[0].label, 'Which line?');
});

test('a medical menu is shown its own booking tools, and a tool she already uses says it is in place', () => {
  const medical = guide(begin(), { answers: A({ role: 'np', services: ['inject'] }) }), s = sheet(medical, 'dec:booking');
  assert.deepEqual(medical.parts.errors, []);
  assert.deepEqual(s.options.map(o => o.id), ['ar', 'gg', 'other'], 'the core decides which options she sees');
  assert.equal(option(s, 'ar').suggested, true);
  assert.equal(option(s, 'ar').price, 'Essentials: $15 per user a month, plus a $399 setup fee.', 'the published price in full, setup fee included');

  const using = guide(begin(), { answers: A({ digital: ['booking'] }) }), in_place = sheet(using, 'dec:booking');
  assert.equal(in_place.state, 'done');
  assert.equal(in_place.source, 'foundation');
  assert.equal(in_place.settled, 'Your answers say this is already in place. Keep what works.');
  assert.equal(in_place.choice, null);
  assert.equal(in_place.canUndo, false);
  // She can still record which tool it is: her own answer stands from then on.
  const p = G.sheetSave(begin(), K, using, 'dec:booking', { pick: 'other', fields: { other: 'Vagaro' } }, D);
  assert.deepEqual(p.decisions['dec:booking'], { option: 'other', date: D, other: 'Vagaro' });
  const named = sheet(guide(p, { answers: A({ digital: ['booking'] }) }), 'dec:booking');
  assert.equal(named.source, 'choice');
  assert.equal(named.settled, '');
  assert.equal(named.choice.label, 'Vagaro');
});

test('the part still saves nothing of its own, and a change that makes no sense changes nothing', () => {
  let p = sample();
  const plain = G.normalize(p);
  for (const change of [null, {}, { pick: 'no-such-option' }, { pick: 7 }, { fields: 'x' }, { pick: 'ar' }, { stand: 'done' }])
    assert.deepEqual(tap(p, 'dec:booking', change), plain, JSON.stringify(change));
  assert.deepEqual(G.sheetSave(p, K, guide(p), 'dec:booking', { pick: 'gg' }, 'not a date'), plain);
  assert.deepEqual(G.sheetSave(p, K, guide(p), 'dec:no-such', { pick: 'gg' }, D), plain);

  p = tap(p, 'dec:booking', { pick: 'gg' });
  p = tap(p, 'dec:booking', { fields: { note: 'Why', amount: 24 } });
  p = tap(p, 'dec:cancellation', { pick: 'day' });
  assert.equal((p.ext || {}).sheet, undefined, 'no slice of its own in her plan');
  assert.equal(G.parts().find(x => x.id === 'sheet').saves, false);
  // The same plan as the engine's own writes, called one by one: the sheet adds nothing of its own to them.
  let q = G.choose(sample(), K, 'dec:booking', 'gg', D);
  q = G.choose(q, K, 'dec:booking', 'gg', D, '', 'Why');
  q = G.confirmStepCost(q, K, 'need:booking:monthly', { stepId: 'dec:booking', action: 'quote', amount: 24, asOf: D });
  q = G.choose(q, K, 'dec:cancellation', 'day', D);
  assert.deepEqual(p, q);
  assert.ok(p.v <= G.FORMAT, 'and no new plan format');
  assert.deepEqual(tap(p, 'dec:booking', { pick: 'gg' }), G.normalize(p), 'tapping the choice she already made changes nothing');
  assert.deepEqual(guide(p).parts.errors, []);
});

test('the Ask and wait amounts follow the same rule: what she paid is hers, a quote is a hint', () => {
  let p = G.choose(sample(), K, 'dec:biz-help', 'cpa', D);
  p = G.sheetSave(p, K, guide(p), 'step:biz-register', { stand: 'done' }, D);
  const paid = g => g.sheet.tasks['step:biz-register'].views[''].done.fields.find(f => f.id === 'paid');
  assert.equal(paid(guide(p)).value, null);
  // A number she was quoted, entered in Money, is not what she paid.
  const quoted = G.confirmStepCost(p, K, 'cost:business-registration', { stepId: 'step:biz-register', action: 'quote', amount: 500, asOf: D });
  assert.equal(paid(guide(quoted)).value, null);
  assert.equal(paid(guide(quoted)).est, 500);
  assert.equal(paid(guide(quoted)).hint, '$500 quoted');
  const done = G.sheetSave(quoted, K, guide(quoted), 'step:biz-register', { fields: { paid: 520 } }, D);
  assert.equal(paid(guide(done)).value, 520);
  assert.equal(paid(guide(done)).hint, '');
});

test('the knowledge is checked: what a Choose entry may say and where its amount goes', () => {
  assert.deepEqual(G.validateKnowledge(K), { valid: true, errors: [] });
  const broken = change => { const k = clone(K); change(k.connect.sheet); return G.validateKnowledge(k).errors.join(' | '); };
  assert.match(broken(s => { s.choose['dec:nothing'] = {}; }), /is not a decision/);
  assert.match(broken(s => { s.choose['dec:booking'].pills = []; }), /choose takes foot, other, note and amount/);
  assert.match(broken(s => { s.choose['dec:biz-help'].foot = 'Checked {date}.'; }), /no option has one/);
  assert.match(broken(s => { s.choose['dec:booking'].amount.cost = 'need:email:monthly'; }), /the Money line of what this decision buys/);
  assert.match(broken(s => { s.choose['dec:biz-help'].amount = { label: 'Add the fee', cost: 'cost:professional-advice' }; }), /the Money line of what this decision buys/);
  assert.match(broken(s => { s.choose['dec:booking'].note.label = ''; }), /note label/);
  assert.match(broken(s => { s.choose['dec:booking'].other.ask = ''; }), /other ask/);
  assert.match(broken(s => { delete s.copy.chosen; }), /sheet copy chosen/);
  assert.match(broken(s => { s.choose['dec:booking'].note.label = 'A required note'; }), /no "must" or "required"/);
});
