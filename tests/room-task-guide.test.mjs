import assert from 'node:assert/strict';
import test from 'node:test';
import {G,K,D,A,guide,vision} from './fixtures/connected-lib.mjs';

// The room part (engine/parts/room.js, E-80). The founder, December 6: "A founder should answer a question once."
const LAUNDRY = 'Can I use the washer and dryer for client towels? Is laundry included, billed per load, or billed monthly?';
const HYDRO = /hydro facial machine/;
const opening = (visits) => {
  let p = vision();
  for (const [visit, name] of visits) p = G.setOffering(p, K, {name, service:'skin', kind:'treatment', visit:'trt:'+visit, minutes:60, amount:95, status:'ready'}, D);
  return G.setTreatments(p, K, 'skin', visits.map(([v]) => 'trt:' + v), D);
};
const task = (p, id = 'step:space-included') => G.roomTaskGuide(guide(p), id);

test('rent questions follow opening treatments and omit later picks', () => {
  let p=vision();
  for (const [visit,name] of [['signature','My signature facial'],['hydro','Hydro facial']]) {
    p=G.setOffering(p,K,{name,service:'skin',kind:'treatment',visit:'trt:'+visit,minutes:60,amount:95,status:'ready'},D);
  }
  const read=()=>G.roomTaskGuide(guide(p),'step:space-included');
  assert.deepEqual(read().picks.map(row=>row.name),['My signature facial','Hydro facial']);
  assert.equal(read().questions.filter(q=>q.includes('washer')).length,1);
  p=G.setTreatments(p,K,'skin',['trt:signature','trt:hydro'],D);
  p=G.setTreatmentIntent(p,K,'trt:hydro','later',D);
  assert.deepEqual(read().picks.map(row=>row.name),['My signature facial']);
  assert(!read().questions.some(q=>q.includes('machine')));
});

test('laundry acceptance: Signature asks laundry once, Hydro adds sink and water, For later or Considering takes it away and keeps her answer', () => {
  const sig = task(opening([['signature', 'Signature facial']]));
  assert.ok(sig.questions.includes(LAUNDRY), 'the exact laundry question');
  assert.ok(!sig.questions.some(q => HYDRO.test(q)), 'no hydro question without a hydro facial');

  let both = opening([['signature', 'Signature facial'], ['hydro', 'Hydro facial']]);
  const t = task(both);
  assert.equal(t.questions.filter(q => q === LAUNDRY).length, 1, 'two facials, one laundry question');
  assert.ok(t.questions.includes('For my hydro facial machine, is there a sink I can use, and is water included?'));

  both = G.noteStep(both, K, 'step:space-included', 'Suite A: washer and dryer included in rent');
  for (const parked of ['later', 'considering']) {
    const p = G.setTreatmentIntent(both, K, 'trt:hydro', parked, D);
    const after = task(p);
    assert.ok(!after.questions.some(q => HYDRO.test(q)), parked + ': the hydro question disappears');
    assert.deepEqual(after.picks.map(x => x.name), ['Signature facial']);
    assert.equal(after.note, 'Suite A: washer and dryer included in rent', parked + ': her saved landlord answer survives');
  }
});

test('the six Space & Room tasks each have a sheet, and any other step has none', () => {
  const g = guide(opening([['signature', 'Signature facial']]));
  for (const id of ['step:space-needs', 'step:space-tour', 'step:space-included', 'step:space-landlord', 'step:space-zoning', 'step:space-review']) {
    const sheet = G.roomTaskGuide(g, id);
    assert.ok(sheet && sheet.heading && sheet.questions.length, id);
    assert.equal(sheet.next, sheet.questions[0], id + ': next is the first question');
  }
  assert.equal(G.roomTaskGuide(g, 'step:biz-register'), null);
  assert.equal(G.roomTaskGuide(g, 'dec:space-type'), null, 'the space decision keeps its own chooser');
});

test('a topic is asked once: the rent answer changes the landlord follow-up and the lease review, and is carried into both', () => {
  let p = opening([['signature', 'Signature facial'], ['hydro', 'Hydro facial']]);
  const before = task(p, 'step:space-landlord');
  assert.ok(before.questions.includes('What the rent includes'));
  assert.deepEqual(before.related, []);
  p = G.noteStep(p, K, 'step:space-included', 'Laundry included. Water included.');
  const landlord = task(p, 'step:space-landlord'), review = task(p, 'step:space-review');
  assert.ok(!landlord.questions.includes('What the rent includes'), 'not asked twice');
  assert.ok(landlord.questions.includes('Which parts of the rent quote still need written confirmation?'));
  assert.ok(review.questions.includes('Does the lease say whether laundry is included in the rent or billed separately?'));
  assert.ok(review.questions.includes('Does the lease cover water for your hydro facial machine?'));
  for (const sheet of [landlord, review]) assert.deepEqual(sheet.related.map(r => r.note), ['Laundry included. Water included.']);
  // Completing the rent task without a note settles the topic the same way.
  let done = G.setStep(opening([['signature', 'Signature facial']]), K, 'step:space-included', true, D);
  assert.ok(!task(done, 'step:space-landlord').questions.includes('What the rent includes'));
});

test('Money settles laundry only with her answer, never with an estimate or a plan of her own', () => {
  const p = opening([['signature', 'Signature facial']]);
  assert.ok(task(G.setCost(p, K, 'cost:laundry', { amount: 40, kind: 'allowance' }, D)).questions.includes(LAUNDRY), 'her own allowance is a plan, not the landlord\'s answer');
  assert.ok(!task(G.setCost(p, K, 'cost:laundry', { amount: 40, kind: 'quote' }, D)).questions.includes(LAUNDRY), 'a quote answers it');
  assert.ok(!task(G.skipCost(p, K, 'cost:laundry', true)).questions.includes(LAUNDRY), 'not for her answers it');
  // Nothing here writes Money: the guide is the same before and after reading the sheet.
  assert.equal(guide(p).money.expenses['cost:laundry'], undefined);
});

test('her suites: the tour lists what each one still needs, and a picked suite with a sink is asked only about water', () => {
  let p = opening([['signature', 'Signature facial'], ['hydro', 'Hydro facial']]);
  p = G.setSpace(p, 's1', { name: 'Suite A', rent: 900, has: { sink: true, door: true, storage: true, parking: true, laundry: true }, picked: true });
  p = G.setSpace(p, 's2', { name: 'Suite B', has: { door: true } });
  const tour = task(p, 'step:space-tour').questions;
  assert.ok(!tour.some(q => q.startsWith('Suite A:')), 'Suite A meets every check and has its rent');
  assert.ok(tour.some(q => q.startsWith('Suite B:') && /a sink/.test(q) && /monthly total/.test(q)), 'Suite B still needs a sink and its monthly total');
  assert.ok(task(p).questions.includes('For my hydro facial machine, is water included in the rent?'));
  assert.ok(!task(p, 'step:space-needs').questions.some(q => /sink/i.test(q)), 'her picked suite has a sink, so the room list does not ask again');
  assert.ok(!task(p, 'step:space-landlord').questions.some(q => /add a sink/.test(q)));
});

test('a service without linens asks no laundry question', () => {
  let p = G.setIntent(G.begin({}, D), K, 'inject', 'open', D);
  p = G.saveVision(p, K, D, 'know');
  const g = guide(p, { answers: A({ services: ['inject'] }) });
  assert.deepEqual(g.vision.services.filter(s => s.intent === 'open').map(s => s.id), ['inject']);
  const sheet = G.roomTaskGuide(g, 'step:space-included');
  assert.ok(sheet && !sheet.questions.includes(LAUNDRY));
  assert.ok(!G.roomTaskGuide(g, 'step:space-needs').questions.some(q => /laundry/i.test(q)));
});
