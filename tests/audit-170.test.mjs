// Build 170 (the founder's audit, December 9): two engine readings that disagreed with the screens beside them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, vision, guide } from './fixtures/connected-lib.mjs';

// One treatment, $110, one product with a sourced supply estimate (or none).
const plan = () => G.setOffering(vision(), K, { name: 'Signature facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:signature', minutes: 60, amount: 110, status: 'ready' }, D);

test('My Menu\'s amount toward bills per visit is what Profits says one visit leaves, and says when it is an estimate', () => {
  const g = guide(plan());
  for (const perWeek of [3, 5, 8]) {
    const pay = G.menuPayback(g, { perWeek }), pf = G.profits(g, { perWeek });
    if (pay.contribution === null) continue;
    const leaves = pf.treatments.find(r => r.perWeek > 0)?.leaves;
    // perMonth is rounded to cents, so dividing by it read $99.98 beside Profits' $100.
    assert.equal(pay.contribution, leaves, perWeek + ' a week: ' + pay.contribution + ' beside ' + leaves);
    assert.equal(pay.estimated, !!pf.suppliesEstimated, 'est. when a supply cost in it is an estimate');
  }
});

test('My Decision Log: a question she marked Need to confirm is asked, not a reply, and its dates read as words', () => {
  assert.equal(G.logText({ answer: 'Face Reality supplier account Need to confirm' }), 'Asked, waiting to hear back: Face Reality supplier account');
  assert.equal(G.logText({ answer: 'Laundry: Included in rent' }), 'Reply: Laundry: Included in rent');
  assert.equal(G.logText({ kind: 'terms', answer: 'Saved terms for Suite A' }), 'Terms: Saved terms for Suite A');
  const raw = plan();
  raw.ext = Object.assign({}, raw.ext, { roadmap: Object.assign({}, raw.ext && raw.ext.roadmap, { replyLog: [{ id: 'step:sup-apply', on: D, answer: 'Face Reality supplier account Need to confirm' }] }) });
  const pages = G.decisionLogPages(guide(raw)), dated = pages.find(x => x.title === 'Decisions and replies, by date').blocks;
  const line = dated.find(b => /Face Reality supplier account/.test(b.text));
  assert.ok(line, 'the entry is in her log');
  assert.equal(line.text, 'Asked, waiting to hear back: Face Reality supplier account');
  assert.match(line.label, /^December 3, 2026 · /, 'the date reads the way the rest of the app writes it');
  assert.doesNotMatch(dated.map(b => b.label).join('\n'), /\d{4}-\d{2}-\d{2}/);
});
