import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/companion/opening-money.js';

const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const currency = value => '$' + value;
const ready = {
  state: 'ready', fixedMonthly: 1380, mix: null,
  range: {low: {treatmentId: 'device', visitsPerWeek: 8}, high: {treatmentId: 'facial', visitsPerWeek: 4}},
  treatments: [
    {id: 'device', name: 'Device visit', amount: 130, visits: 1, perVisit: 130, supplies: 90, leaves: 40},
    {id: 'facial', name: 'Three facial visits', amount: 270, visits: 3, perVisit: 90, supplies: 10, leaves: 80},
    {id: 'partial', name: 'Custom <facial>', amount: 75, visits: 1, perVisit: 75, supplies: null, leaves: null}
  ],
  excluded: [{id: 'excluded', name: 'Peel', reason: 'considering'}],
  sharpen: [{kind:'supply-cost',ref:'mask',label:'Cost of the mask per visit'}]
};
const show = (overrides = {}) => globalThis.MMOpeningMoney.render({...ready, ...overrides}, esc, currency, true);

test('displays contribution bounds in visits, prices per delivered visit, and named unknowns', () => {
  const output = show();
  for (const value of ['4–8', '$40', '$80', 'series of 3', 'Cost of the mask per visit', 'Custom &lt;facial&gt;', 'Add a supply cost to see what each visit leaves.']) assert.ok(output.includes(value), value);
  assert.match(output, /<details[^>]*>[\s\S]*Peel[\s\S]*Considering/);
  assert.doesNotMatch(output, /\$null|\$undefined/);
});

test('only a supplied mix displays a single personalized result', () => {
  const output = show({mix: {visits:5, perVisit:90, leaves:70, breakEvenPerWeek:5}});
  assert.match(output, /5<\/strong> visits per week/);
  assert.match(output, /\$90 in revenue per visit/);
  assert.doesNotMatch(output, /4–8/);
});

test('the range explains why the lower-priced facial can require fewer visits', () => {
  const view = show();
  assert.match(view, /Three facial visits<\/strong><span>4 visits a week/);
  assert.match(view, /Device visit<\/strong><span>8 visits a week/);
  const single = show({range:{high:ready.range.high,low:ready.range.high}});
  assert.equal(single.match(/Three facial visits<\/strong><span>4 visits a week/g).length,1);
});

test('no contribution or missing fixed bills never display a fictitious break-even', () => {
  assert.doesNotMatch(show({range:null, fixedMonthly:null}), /\d+<\/strong> visits per week/);
  const result = show({treatments: [{...ready.treatments[0], leaves:0}],range:{low:{visitsPerWeek:null},high:{visitsPerWeek:null}}});
  assert.match(result, /do not cover your fixed costs/);
  assert.doesNotMatch(result, /Infinity|NaN/);
});

test('editing, empty, and incomplete reads suppress stale financial output', () => {
  for (const [state, message] of [['editing','Finish editing My Menu to update your numbers.'], ['none','Finish a menu to get started.'], ['incomplete','No eligible treatment has a price.']]) {
    const output = show({state, message});
    assert.ok(output.includes(state==='editing'?'Menu unlocked. Lock your opening menu to refresh projections.':message));
    assert.doesNotMatch(output,/4–8|\$90|Three facial visits/);
  }
});

test('known zero bills, missing costs and an unprofitable mix give different next steps', () => {
  assert.match(show({range:null, fixedMonthly:0}), /entered \$0 in fixed monthly costs/);
  assert.match(show({range:null, treatments:[{...ready.treatments[0], leaves:-2}]}), /none of your opening treatments leaves money/);
  assert.match(show({range:null, treatments:[{...ready.treatments[0], leaves:null}]}), /enough cost details/);
  assert.match(show({mix:{perVisit:90, leaves:-2, breakEvenPerWeek:null}}), /your expected visits leave nothing/);
});
