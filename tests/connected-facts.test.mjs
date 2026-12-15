// Build 281 (engine 1.8.58, plan format 18): saved task answers, renewals in Money, one calendar event per renewal,
// and search over her answers. Contract: docs/contracts/engine-parts.md, "Build 281".
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, lockedMenu, clone } from './fixtures/connected-lib.mjs';

const answers = A({ region: 'Rhode Island' });
const build = (p, more = {}) => G.build({ knowledge: K, asOf: D, progress: p, answers, strict: true, ...more });
const BUY = 'step:domain-buy', PICK = 'step:domain-pick', DOMAIN = 'cost:domain', INSURANCE = 'cost:insurance';
const PRO = 'comp:pro-liability', BIZ = 'comp:business-liability';
const save = (p, task, field, value, record) => G.saveTaskFact(p, K, task, field, value, D, record);
const line = (g, id) => g.money.expenses[id];
const boardLine = (g, id) => g.money.board.monthly.groups.flatMap(x => x.lines).find(l => l.id === id);
const verifiedLine = (g, id) => g.money.verified.monthly.groups.flatMap(x => x.lines).find(l => l.id === id);
const field = (g, task, id) => G.taskFacts(g, task).fields.find(f => f.id === id);
const same = (a, b) => assert.deepEqual(clone(a), clone(b));

test('a task in her plan has its fields, in order, each with a kind and one home; the first open one is next', () => {
  const g = build(lockedMenu());
  assert.deepEqual(g.parts.errors, []);
  assert.deepEqual(g.taskFacts.list, [PICK, BUY, PRO, BIZ], 'an esthetician has no malpractice record, so it has no fields');
  const v = G.taskFacts(g, BUY);
  assert.equal(v.title, 'Buy the domain');
  assert.deepEqual(v.fields.map(f => [f.id, f.kind, f.home]), [['registrar', 'pick', 'facts'], ['own-login', 'yesno', 'facts'], ['yearly-price', 'money', 'money'], ['first-payment', 'money', 'money'], ['renewal-price', 'money', 'money'], ['renews-on', 'date', 'money'], ['auto-renew', 'yesno', 'facts']]);
  assert.ok(v.fields.every(f => f.state === 'open' && f.value === null && f.text === ''));
  assert.deepEqual(v.fields.filter(f => f.next).map(f => f.id), ['registrar']);
  assert.deepEqual([v.complete, v.missing, v.answered, v.total], [false, ['own-login', 'renews-on'], 0, 7]);
  assert.equal(G.taskFacts(g, 'step:biz-name'), null, 'a task with no fields');
  assert.equal(G.taskFacts(g, 'comp:malpractice'), null, 'a task that is not in her plan');
  assert.equal(g.taskFacts.answered, 0);
});

test('each answer goes to its one home and reads back from there', () => {
  let p = lockedMenu();
  p = save(p, BUY, 'yearly-price', 24);
  p = save(p, BUY, 'first-payment', 12);
  p = save(p, BUY, 'renewal-price', 24);
  p = save(p, BUY, 'renews-on', '2027-12-14');
  const cost = p.ext.ledger.costs[DOMAIN];
  assert.deepEqual(cost, { amount: 24, kind: 'quote', on: D, payments: [{ id: BUY, amount: 12, on: D }], renewals: [{ id: BUY, amount: 24, on: '2027-12-14' }] });
  assert.equal(p.ext.facts, undefined, 'none of these is kept a second time');
  p = save(p, BUY, 'own-login', true);
  p = save(p, BUY, 'auto-renew', false);
  p = save(p, BUY, 'registrar', { option: 'other', words: 'GoDaddy' });
  p = save(p, PICK, 'address', 'glowstudiori.com');
  assert.deepEqual(p.ext.facts, { tasks: { [BUY]: { values: { 'own-login': true, 'auto-renew': false, registrar: 'other' }, words: { registrar: 'GoDaddy' } } } });
  assert.equal(p.ext.roadmap.questionAnswers[PICK + '#prompt-2'].answer, 'glowstudiori.com', 'the web address is the answer the sheet already saves');
  const g = build(p);
  assert.deepEqual(G.taskFacts(g, BUY).fields.map(f => f.text), ['GoDaddy', 'Yes', '$24', '$12', '$24', '2027-12-14', 'No']);
  assert.deepEqual([field(g, PICK, 'address').value, field(g, PICK, 'address').home], ['glowstudiori.com', 'answer']);
  assert.deepEqual([G.taskFacts(g, BUY).complete, G.taskFacts(g, PICK).complete], [true, true]);
  assert.equal(g.roadmap.items.find(i => i.id === BUY).done, false, 'complete never ticks the task: finishing is her tap');
});

test('an answer the domain sheet saved before this build is already her answer here', () => {
  const p = G.saveMilestoneAnswer(lockedMenu(), K, PICK, 'prompt-2', '', { label: 'The .com is available', state: 'answered', answer: 'oldname.com' }, D);
  assert.ok(p.v < 18, 'and it raises no format');
  assert.equal(field(build(p), PICK, 'address').value, 'oldname.com');
  const paid = G.payCost(lockedMenu(), K, DOMAIN, { id: BUY, amount: 12, on: D });
  assert.equal(field(build(paid), BUY, 'first-payment').value, 12, 'a payment the task made before is the same payment');
});

test('saving twice is one answer, one payment, one renewal; forgetting takes it away', () => {
  let p = lockedMenu();
  ['yearly-price', 'first-payment', 'renewal-price'].forEach(f => { p = save(p, BUY, f, 24); });
  p = save(p, BUY, 'renews-on', '2027-12-14'); p = save(p, BUY, 'own-login', true);
  let again = p;
  ['yearly-price', 'first-payment', 'renewal-price'].forEach(f => { again = save(again, BUY, f, 24); });
  again = save(save(again, BUY, 'renews-on', '2027-12-14'), BUY, 'own-login', true);
  same(again, p);
  const corrected = save(p, BUY, 'first-payment', 15);
  assert.deepEqual(corrected.ext.ledger.costs[DOMAIN].payments, [{ id: BUY, amount: 15, on: D }], 'a correction changes that payment');
  let gone = p;
  ['first-payment', 'renewal-price', 'renews-on', 'own-login', 'yearly-price'].forEach(f => { gone = save(gone, BUY, f, ''); });
  assert.equal(gone.ext, undefined, 'nothing is left behind');
  assert.equal(gone.v, lockedMenu().v, 'and the plan is back at its old level');
});

test('a value that does not fit, an unknown task or an unknown field changes nothing', () => {
  const p = save(lockedMenu(), BUY, 'own-login', true), before = G.normalize(p);
  [[BUY, 'renews-on', 'soon'], [BUY, 'renews-on', '2027-02-30'], [BUY, 'yearly-price', -5], [BUY, 'yearly-price', 'lots'], [BUY, 'registrar', 'godaddy'], [BUY, 'auto-renew', 'yes'],
    [BUY, 'nope', 1], ['step:nope', 'own-login', true], ['step:biz-name', 'own-login', true], [BUY, 'own-login', true, 'r1'], [PRO, 'yearly', 600]]
    .forEach(([task, f, value, record]) => same(save(p, task, f, value, record), before));
  same(G.setFact(p, K, BUY, 'yearly-price', 24), before, 'the slice never keeps an answer whose home is Money');
  same(G.setRenewal(p, K, 'cost:business-registration', { amount: 50, on: '2027-01-01' }), before, 'a cost paid once has no renewal');
  same(G.setRenewal(p, K, DOMAIN, { amount: -1 }), before);
  same(G.setRenewal(p, K, DOMAIN, { on: 'tomorrow' }), before);
});

test('the Money rule: with a renewal amount the yearly line is the renewal, and what she paid stays a receipt', () => {
  let p = save(save(lockedMenu(), BUY, 'yearly-price', 24), BUY, 'first-payment', 12);
  let g = build(p);
  // Without a renewal everything reads as it did before this build.
  assert.deepEqual([line(g, DOMAIN).amount, line(g, DOMAIN).billed, line(g, DOMAIN).renewals, line(g, DOMAIN).renewalDue], [2, 24, [], null]);
  assert.deepEqual([boardLine(g, DOMAIN).amount, verifiedLine(g, DOMAIN).billed], [1, 12], 'the old reading: the payment stands in for the yearly price');
  p = save(save(p, BUY, 'renewal-price', 24), BUY, 'renews-on', '2027-12-14');
  g = build(p);
  const l = line(g, DOMAIN);
  assert.deepEqual([l.amount, l.billed, l.per, l.evidence, l.note], [2, 24, 'year', 'quote', 'renewal-price']);
  assert.deepEqual(l.renewals, [{ id: BUY, amount: 24, on: '2027-12-14' }]);
  assert.deepEqual(l.renewalDue, { id: BUY, amount: 24, on: '2027-12-14' });
  assert.deepEqual([boardLine(g, DOMAIN).amount, boardLine(g, DOMAIN).billed], [2, 24], 'Money plans $2 a month');
  assert.deepEqual([verifiedLine(g, DOMAIN).amount, verifiedLine(g, DOMAIN).billed, verifiedLine(g, DOMAIN).evidence], [2, 24, 'quote']);
  assert.deepEqual(g.money.verified.receipts.filter(r => r.expense === DOMAIN).map(r => [r.id, r.amount]), [[BUY, 12]], 'the $12 is still a receipt');
  // The renewal price changes: the plan follows it, the receipt does not move.
  g = build(save(p, BUY, 'renewal-price', 36));
  assert.deepEqual([line(g, DOMAIN).amount, line(g, DOMAIN).billed, g.money.verified.receipts.filter(r => r.expense === DOMAIN)[0].amount], [3, 36, 12]);
  // A renewal with a date and no amount plans nothing new.
  g = build(save(save(save(lockedMenu(), BUY, 'yearly-price', 24), BUY, 'first-payment', 12), BUY, 'renews-on', '2027-12-14'));
  assert.deepEqual([line(g, DOMAIN).amount, line(g, DOMAIN).note, line(g, DOMAIN).renewals[0].amount, boardLine(g, DOMAIN).amount], [2, '', null, 1]);
});

test('a plan from before this build reads exactly as it did', () => {
  const old = G.payCost(G.setCost(lockedMenu(), K, DOMAIN, { amount: 24, kind: 'quote' }, D), K, DOMAIN, { id: 'p1', amount: 12, on: D, settles: true });
  assert.ok(old.v < 18);
  const g = build(old), l = line(g, DOMAIN);
  assert.deepEqual([l.amount, l.billed, l.evidence, l.note, l.renewals, l.renewalDue], [1, 12, 'paid', '', [], null]);
  assert.deepEqual(g.money.verified.receipts.filter(r => r.expense === DOMAIN).map(r => r.id), ['p1']);
  assert.deepEqual(g.calendar.events.filter(e => e.kind === 'renewal'), []);
  same(G.normalize(old), old);
});

test('one calendar event per renewal; a new date moves the same event', () => {
  let p = save(lockedMenu(), BUY, 'renews-on', '2027-12-14');
  const events = g => g.calendar.events.filter(e => e.kind === 'renewal');
  let e = events(build(p));
  assert.deepEqual(e.map(x => [x.uid, x.ref, x.date, x.title]), [['cost:domain.step:domain-buy-renewal@medspamilestone.com', DOMAIN, '2027-12-14', 'Domain renewal']]);
  e = events(build(save(p, BUY, 'renews-on', '2028-01-05')));
  assert.deepEqual(e.map(x => [x.uid, x.date]), [['cost:domain.step:domain-buy-renewal@medspamilestone.com', '2028-01-05']]);
  assert.match(G.calendarFile(build(p)), /SUMMARY:Domain renewal[\s\S]*TRIGGER:-P30D/, 'the file reminds her a month ahead');
  assert.deepEqual(events(build(save(p, BUY, 'renews-on', ''))), []);
  assert.deepEqual(events(build(G.skipCost(G.setRenewal(lockedMenu(), K, 'cost:internet', { on: '2027-06-01' }), K, 'cost:internet', true))), [], 'a cost she set aside keeps no renewal');
});

test('records: two quotes, one chosen, and two policies on one Insurance line', () => {
  let p = lockedMenu();
  p = G.addTaskRecord(p, K, PRO, 'a');
  same(G.addTaskRecord(p, K, PRO, 'a'), p);
  p = save(save(p, PRO, 'insurer', 'Harbor Mutual', 'a'), PRO, 'yearly', 600, 'a');
  p = save(save(save(p, PRO, 'insurer', 'Tidewater', 'b'), PRO, 'yearly', 540, 'b'), PRO, 'covers-menu', true, 'b');
  let g = build(p), v = G.taskFacts(g, PRO);
  assert.deepEqual(v.records.items.map(r => [r.id, r.chosen, r.fields.map(f => f.text)]), [['a', false, ['Harbor Mutual', '$600', '', '']], ['b', false, ['Tidewater', '$540', '', 'Yes']]]);
  assert.deepEqual([v.records.label, v.records.max, v.records.canAdd, v.records.chosen, v.records.needsChoice], ['Quote', 4, true, '', true]);
  assert.deepEqual(v.missing, ['choice', 'starts-on', 'renews-on']);
  assert.equal(line(g, INSURANCE).amount, null, 'a quote she is weighing is not in Money: unknown stays unknown');
  p = G.chooseTaskRecord(p, K, PRO, 'b', D);
  p = save(save(save(p, PRO, 'starts-on', '2027-01-10'), PRO, 'renews-on', '2028-01-10'), PRO, 'paid', 540);
  g = build(p); v = G.taskFacts(g, PRO);
  assert.deepEqual([v.records.chosen, v.complete, v.missing], ['b', true, []]);
  assert.deepEqual([line(g, INSURANCE).billed, line(g, INSURANCE).amount], [540, 45]);
  assert.deepEqual(p.comply[PRO], { status: 'todo', renews: '2028-01-10' }, 'the renewal date is the record’s own; its status is hers to set');
  assert.equal(g.roadmap.items.concat(g.roadmap.records || []).find(i => i.id === PRO).done, false);
  // The second policy shares the line and keeps its own amount.
  p = G.chooseTaskRecord(save(p, BIZ, 'yearly', 400, 'r1'), K, BIZ, 'r1', D);
  g = build(p);
  assert.deepEqual([line(g, INSURANCE).billed, line(g, INSURANCE).amount, line(g, INSURANCE).renewals.map(r => [r.id, r.amount])], [940, 78.33, [[BIZ, 400], [PRO, 540]]]);
  // Changing her mind changes that policy's amount only.
  g = build(G.chooseTaskRecord(p, K, PRO, 'a', D));
  assert.deepEqual(line(g, INSURANCE).renewals.map(r => [r.id, r.amount]), [[BIZ, 400], [PRO, 600]]);
  // On file: the record's own renewal event, and no second one from Money (the Money renewal has no date).
  g = build(G.setComply(p, K, PRO, 'onfile', '2028-01-10'));
  assert.deepEqual(g.calendar.events.filter(e => e.kind === 'renewal').map(e => e.uid), ['comp:pro-liability-renewal@medspamilestone.com']);
  // Records are capped, and removing the chosen one clears the choice.
  let full = p; ['c', 'd', 'e'].forEach(id => { full = G.addTaskRecord(full, K, PRO, id); });
  assert.deepEqual(G.taskFacts(build(full), PRO).records.items.map(r => r.id), ['a', 'b', 'c', 'd']);
  assert.equal(G.taskFacts(build(full), PRO).records.canAdd, false);
  const removed = G.removeTaskRecord(p, K, PRO, 'b');
  assert.deepEqual([G.taskFacts(build(removed), PRO).records.chosen, G.taskFacts(build(removed), PRO).records.items.map(r => r.id)], ['', ['a']]);
});

test('her own words stay on her device; ids, numbers, days and yes or no may leave', () => {
  let p = save(save(lockedMenu(), BUY, 'registrar', { option: 'other', words: 'GoDaddy' }), BUY, 'own-login', true);
  p = save(save(p, PRO, 'insurer', 'Harbor Mutual', 'a'), PRO, 'yearly', 600, 'a');
  p = save(save(p, PRO, 'policy-number', 'PL-0042'), PRO, 'starts-on', '2027-01-10');
  const shared = G.shareable(p);
  assert.deepEqual(shared.ext.facts, { tasks: { [BUY]: { values: { registrar: 'other', 'own-login': true } }, [PRO]: { values: { 'starts-on': '2027-01-10' }, records: [{ id: 'a', values: { yearly: 600 } }] } } });
  assert.ok(!/GoDaddy|Harbor|PL-0042/.test(JSON.stringify(shared)));
  const there = build(shared);
  assert.deepEqual([field(there, BUY, 'registrar').text, field(there, PRO, 'policy-number').state], ['Something else', 'open'], 'the online copy knows she named one, not which');
});

test('plan format 18 only once she saves a task answer here or a renewal; an older engine leaves such a plan alone', () => {
  const p = lockedMenu();
  assert.equal(G.FORMAT, 19);
  assert.ok(p.v < 18);
  assert.ok(save(p, BUY, 'yearly-price', 24).v < 18, 'a quote was always kept');
  assert.ok(save(p, BUY, 'first-payment', 12).v < 18, 'so was a payment');
  assert.ok(save(p, PICK, 'address', 'glow.com').v < 18, 'and a sheet answer');
  assert.equal(save(p, BUY, 'own-login', true).v, 18);
  assert.equal(save(p, BUY, 'renews-on', '2027-12-14').v, 18);
  assert.equal(G.addTaskRecord(p, K, PRO, 'a').v, 18);
  assert.equal(save(save(p, BUY, 'own-login', true), BUY, 'own-login', '').v, p.v, 'and back when she takes it away');
  assert.equal(G.newer({ ...save(p, BUY, 'own-login', true), v: G.FORMAT + 1 }), true);
  const later = { ...save(p, BUY, 'own-login', true), v: G.FORMAT + 1 };
  same(G.saveTaskFact(later, K, BUY, 'auto-renew', true, D), later);
});

test('what is saved is checked on the way in', () => {
  const p = lockedMenu();
  p.ext = { ...(p.ext || {}), facts: { tasks: {
    [BUY]: { values: { 'own-login': true, 'bad id': 1, registrar: 'other', price: Infinity, note: 'two words' }, words: { registrar: '  GoDaddy  ', 'x!': 'no' }, chosen: 'ghost' },
    'not a task': { values: { a: true } },
    [PRO]: { records: [{ id: 'a', values: { yearly: 600 } }, { id: 'a', values: { yearly: 1 } }, { id: 'B!', values: {} }, { id: 'c' }], chosen: 'a' } } } };
  const read = G.normalize(p);
  assert.deepEqual(read.ext.facts, { tasks: { [BUY]: { values: { 'own-login': true, registrar: 'other' }, words: { registrar: 'GoDaddy' } }, [PRO]: { records: [{ id: 'a', values: { yearly: 600 } }, { id: 'c' }], chosen: 'a' } } });
  const led = lockedMenu();
  led.ext = { ...(led.ext || {}), ledger: { costs: { [DOMAIN]: { renewals: [{ id: 'main', amount: 24, on: '2027-12-14' }, { id: 'main', amount: 1 }, { id: 'x', amount: -3 }, { id: 'y', on: 'soon' }, { id: 'z', on: '2028-01-01' }] } } } };
  assert.deepEqual(G.normalize(led).ext.ledger.costs[DOMAIN], { renewals: [{ id: 'main', amount: 24, on: '2027-12-14' }, { id: 'z', on: '2028-01-01' }] });
});

test('search finds what she told a task, and opens that task', () => {
  let p = save(save(lockedMenu(), BUY, 'registrar', { option: 'other', words: 'GoDaddy' }), PICK, 'address', 'glowstudiori.com');
  p = save(save(p, BUY, 'renews-on', '2027-12-14'), PRO, 'insurer', 'Harbor Mutual', 'a');
  const g = build(p), top = q => G.search(g, { query: q }).results[0];
  assert.deepEqual([top('godaddy').kind, top('godaddy').title, top('godaddy').preview, top('godaddy').action.kind, top('godaddy').action.id], ['answer', 'Where you bought it', 'GoDaddy', 'open-step', BUY]);
  assert.deepEqual([top('glowstudiori').preview, top('glowstudiori').action.id], ['glowstudiori.com', PICK]);
  assert.deepEqual([top('harbor mutual').title, top('harbor mutual').action.id], ['Insurance company', PRO]);
  assert.ok(G.search(g, { query: 'renews on' }).results.some(r => r.kind === 'answer' && r.preview === '2027-12-14'));
  assert.ok(!G.search(build(lockedMenu()), { query: 'godaddy' }).results.some(r => r.kind === 'answer'), 'nothing to find before she says it');
  assert.ok(!G.search(build(G.shareable(p)), { query: 'godaddy' }).results.some(r => r.kind === 'answer'), 'the online copy does not hold her words');
  // An answer a sheet saved for a task with no fields of its own is found too.
  const named = G.saveMilestoneAnswer(lockedMenu(), K, 'step:biz-name', 'prompt-1', '', { label: 'Your working name', state: 'answered', answer: 'Glow Studio RI' }, D);
  const hit = G.search(build(named), { query: 'glow studio' }).results.find(r => r.kind === 'answer');
  if (Object.keys((named.ext && named.ext.roadmap && named.ext.roadmap.questionAnswers) || {}).length) assert.deepEqual([hit.preview, hit.action.id], ['Glow Studio RI', 'step:biz-name']);
});

test('the guide is checked: a field needs one known kind, one valid home and no price on an option', () => {
  const bad = (change, pattern) => {
    const k = clone(K); change(k.connect.facts.tasks);
    assert.match(G.validateKnowledge(k).errors.join('\n'), pattern);
  };
  assert.deepEqual(G.validateKnowledge(K).errors, []);
  bad(t => { t[1].fields[0].kind = 'number'; }, /kind must be one of/);
  bad(t => { t[1].fields[0].options = [{ id: 'godaddy', label: 'GoDaddy', price: 12 }]; }, /carries no price/);
  bad(t => { t[1].fields[0].options = [{ id: 'godaddy', label: 'GoDaddy', link: 'https://www.godaddy.com/' }]; }, /a link needs the day it was checked/);
  bad(t => { t[1].fields[2].home = { cost: 'cost:business-registration', as: 'renewal' }; }, /a cost paid once has no renewal/);
  bad(t => { t[1].fields[2].home = { cost: 'cost:nope', as: 'quote' }; }, /a cost home names a cost/);
  bad(t => { t[1].fields[5].home = { cost: 'cost:domain', as: 'quote' }; }, /renewalOn is a date/);
  bad(t => { t[1].done = ['nope']; }, /`done` lists the fields/);
  bad(t => { t[1].done = []; }, /`done` lists the fields/);
  bad(t => { t[1].task = 'step:nope'; }, /names a task in the guide/);
  bad(t => { t[2].records.fields[1].home = { cost: 'cost:insurance', as: 'quote' }; }, /a record field is kept with its record/);
  bad(t => { t[2].records.choose.amount = 'insurer'; }, /records.choose names a cost/);
  bad(t => { t[1].fields[1].label = 'Yours — for good'; }, /no em dashes/);
  bad(t => { t[0].fields[0].home = { step: true }; }, /a step home is a yes or no/);
});

test('nothing here says must, required, approved, available or compliant', () => {
  const words = JSON.stringify(K.connect.facts);
  assert.doesNotMatch(words, /\b(must|required|approved|available|compliant|guarantee)/i);
  assert.doesNotMatch(words, /—/);
});
