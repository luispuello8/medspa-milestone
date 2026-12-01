// The safeguards first written as MMDecision (chatgpt/engine-v2-decision-intelligence), held here
// by the one engine. Each test names the MMDecision case it carries over, where there is one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cleanSnapshot } from '../server/plan-worker.mjs';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const R = require('../public/launch-guide-report.js');
const P = require('../public/launch-pdf.js');
const pdfText = pdf => [...pdf.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\([\\()])/g, '$1')).join('\n');
const TODAY = '2026-12-01';
const answers = (more = {}) => ({ blocker: 'digital', stage: 'planning', services: ['skin', 'micro'], region: 'Massachusetts', role: 'np', foundation: 'started', location: 'searching', owned: [], suppliers: 'new', digital: [], ...more });
const start = (on = TODAY) => { let p = G.begin({ openingDate: G.addDays(TODAY, 98) }, on); for (const s of ['skin', 'micro']) p = G.setMenu(p, K, s, 'place', 'now'); return p; };
const build = (p, asOf = TODAY, a) => G.build({ answers: a || answers(), progress: p, knowledge: K, asOf });
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const where = (g, id) => g.shop.queue.order.find(group => g.shop.queue.groups[group].some(r => r.id === id));
const bed = (p, patch, on = TODAY) => G.setBuy(p, K, 'chair', patch, on);

test('MMDecision "expired quotes remain unknown": a quote past its last day is not counted, and no listed price takes its place', () => {
  let p = bed(start(), { product: 'MMV-027', quote: 650, validUntil: '2026-12-15' });
  let g = build(p, '2026-12-15');
  assert.deepEqual([need(g, 'chair').cost.kind, g.money.quoted, need(g, 'chair').quoteExpired], ['quote', 650, false], 'it stands through its last day');
  g = build(p, '2026-12-16');
  assert.deepEqual([need(g, 'chair').cost.kind, need(g, 'chair').cost.value, need(g, 'chair').cost.was], ['expired', null, 650]);
  assert.deepEqual([g.money.quoted, g.money.planned, g.money.known], [0, 0, 0], 'the bed has a listed price of $479, and it is not used in place of the quote');
  assert.deepEqual([g.money.expired.map(n => n.id), g.money.unpriced.map(n => n.id), g.money.complete, g.money.toCheck], [['chair'], ['chair'], false, 1]);
  assert.equal(where(g, 'chair'), 'review');
  assert.match(g.shop.queue.groups.review[0].why, /quote has run out/);
  // A quote with no last day never runs out by itself.
  assert.equal(build(bed(start(), { product: 'MMV-027', quote: 650 }), '2027-06-01').money.quoted, 650);
});

test('an order she placed stands, whatever happened to the quote behind it', () => {
  let p = bed(start(), { product: 'MMV-027', quote: 650, validUntil: '2026-12-05' });
  p = bed(p, { status: 'ordered', paid: 650 }, '2026-12-04');
  const g = build(p, '2027-01-20');
  assert.deepEqual([need(g, 'chair').quoteExpired, need(g, 'chair').cost.kind, g.money.spent, g.money.expired.length], [false, 'paid', 650, 0]);
});

test('a new amount is a new quote, and a different product starts clean', () => {
  let p = bed(start(), { product: 'MMV-027', quote: 650, validUntil: '2026-12-15' });
  assert.equal(bed(p, { quote: 650 }).buy.chair.validUntil, '2026-12-15', 'the same amount keeps its last day');
  assert.equal(bed(p, { quote: 610 }).buy.chair.validUntil, undefined, 'a new amount does not inherit it');
  assert.equal(bed(p, { quote: 610, validUntil: '2027-01-10' }).buy.chair.validUntil, '2027-01-10');
  assert.deepEqual([bed(p, { product: 'MMV-029' }).buy.chair.quote, bed(p, { product: 'MMV-029' }).buy.chair.validUntil], [undefined, undefined]);
  assert.equal(bed(p, { validUntil: 'soon' }).buy.chair.validUntil, undefined, 'a last day that is not a date is dropped');
  assert.equal(G.normalize({ buy: { chair: { status: 'researching', validUntil: '2026-12-15' } } }).buy.chair.validUntil, undefined, 'a last day with no quote means nothing');
});

test('MMDecision "stale vendor evidence": a listed price read long ago is marked to check again, and still shown', () => {
  const p = bed(start(), { product: 'MMV-027' });
  const fresh = build(p, G.addDays('2026-11-30', G.FRESH_DAYS)), old = build(p, G.addDays('2026-11-30', G.FRESH_DAYS + 1));
  assert.deepEqual([need(fresh, 'chair').cost.stale, fresh.money.stale.length, where(fresh, 'chair')], [false, 0, 'planned']);
  assert.deepEqual([need(old, 'chair').cost.kind, need(old, 'chair').cost.stale, need(old, 'chair').cost.checkedOn], ['listed', true, '2026-11-30']);
  assert.deepEqual([old.money.planned, old.money.stale.map(n => n.id), old.money.toCheck, where(old, 'chair')], [fresh.money.planned, ['chair'], 1, 'review'], 'her plan does not jump: the number stays, with a flag');
  assert.match(old.shop.queue.groups.review[0].why, /last checked on 2026-11-30/);
  // Each option ages from the day its own page was read: two beds were read again on December 1, 2026.
  const oldOn = G.addDays('2026-11-30', G.FRESH_DAYS + 1);
  assert.equal(need(old, 'chair').products.every(x => x.price.stale === G.daysBetween(x.price.checkedOn, oldOn) > G.FRESH_DAYS), true, 'every option says whether its own price is old');
  assert.ok(need(old, 'chair').products.filter(x => x.price.checkedOn === '2026-11-30').every(x => x.price.stale));
  // What she has paid is a fact, not evidence that ages.
  const paid = build(bed(p, { status: 'ordered', paid: 598 }), '2027-06-01');
  assert.deepEqual([need(paid, 'chair').cost.kind, paid.money.stale.length, paid.money.spent], ['paid', 0, 598]);
  // A choice in a decision says when its price is old. The pick itself is not removed here: see the contract.
  const email = old.areas.flatMap(a => a.decisions).find(d => d.id === 'dec:email');
  assert.equal(email.options.some(o => o.priceCheckedOn && o.priceStale), true);
  assert.equal(build(start()).areas.flatMap(a => a.decisions).find(d => d.id === 'dec:email').options.some(o => o.priceStale), false);
});

test('MMDecision "private quotes give comparable costs": the lowest quote is named only from two quotes that stand, one strictly below', () => {
  let p = bed(start(), { product: 'MMV-027', quote: 650 });
  let c = need(build(p), 'chair').comparison;
  assert.deepEqual([c.options.length, c.lowest, c.reason], [1, '', 'one-option']);
  p = G.setCandidate(p, K, 'chair', 'MMV-029', {}, TODAY);
  c = need(build(p), 'chair').comparison;
  assert.deepEqual([c.quotes, c.lowest, c.reason, c.waitingOn, c.complete], [1, '', 'needs-two-quotes', ['SkinAct Cosmo electric'], false], 'a listed price is never set against a quote');
  p = G.setCandidate(p, K, 'chair', 'MMV-029', { quote: 1600, validUntil: '2026-12-20' }, TODAY);
  c = need(build(p), 'chair').comparison;
  assert.deepEqual([c.quotes, c.lowest, c.reason, c.complete], [2, 'MMV-027', '', true]);
  assert.deepEqual(c.options.map(o => [o.name, o.quote, o.quotedOn, o.chosen]), [['SkinAct Elegance manual', 650, TODAY, true], ['SkinAct Cosmo electric', 1600, TODAY, false]]);
  // A tie names no winner.
  c = need(build(G.setCandidate(p, K, 'chair', 'MMV-029', { quote: 650 }, TODAY)), 'chair').comparison;
  assert.deepEqual([c.lowest, c.reason], ['', 'tie']);
  // A quote that has run out is not compared.
  c = need(build(p, '2026-12-21'), 'chair').comparison;
  assert.deepEqual([c.quotes, c.lowest, c.reason, c.options[1].expired], [1, '', 'quote-expired', true]);
  // The day a quote was given stays with it. A new amount starts a new quote.
  const again = G.setCandidate(p, K, 'chair', 'MMV-029', { note: 'Rep said free delivery' }, '2026-12-09').compare.chair['MMV-029'];
  assert.deepEqual([again.quotedOn, again.validUntil], [TODAY, '2026-12-20']);
  const changed = G.setCandidate(p, K, 'chair', 'MMV-029', { quote: 1500 }, '2026-12-09').compare.chair['MMV-029'];
  assert.deepEqual([changed.quotedOn, changed.validUntil], ['2026-12-09', undefined]);
});

test('MMDecision "room queue respects ownership": every need sits in exactly one group', () => {
  let p = start();
  p = G.setBuy(p, K, 'stool', { status: 'owned' }, TODAY);
  p = bed(p, { product: 'MMV-027', status: 'ordered', paid: 598 });
  p = G.setBuy(p, K, 'light', { product: G.build({ answers: answers(), progress: p, knowledge: K, asOf: TODAY }).shop.needs.find(n => n.id === 'light').products[0].id }, TODAY);
  p = G.setCandidate(p, K, 'trolley', 'MMV-070', {}, TODAY);
  const g = build(p, TODAY, answers({ owned: ['storage'] })), q = g.shop.queue;
  assert.deepEqual(q.order, ['review', 'compare', 'planned', 'buyWhenConvenient', 'alreadyHave', 'later']);
  assert.deepEqual(['stool', 'storage', 'chair', 'light', 'linens', 'skincare', 'micro-device', 'hydro'].map(id => [id, where(g, id)]),
    [['stool', 'alreadyHave'], ['storage', 'alreadyHave'], ['chair', 'review'], ['light', 'planned'], ['linens', 'buyWhenConvenient'], ['skincare', 'compare'], ['micro-device', 'compare'], ['hydro', 'later']]);
  const seen = q.order.flatMap(group => q.groups[group].map(r => r.id));
  assert.deepEqual([seen.length, new Set(seen).size, q.count], [g.shop.needs.length, g.shop.needs.length, g.shop.needs.length], 'none missing, none twice');
  assert.match(q.groups.review.find(r => r.id === 'chair').why, /Check it when it arrives/);
  // The queue arranges her list. It changes nothing in it.
  assert.deepEqual(g.shop.needs.map(n => [n.id, n.state]), build(p, TODAY, answers({ owned: ['storage'] })).shop.needs.map(n => [n.id, n.state]));
  assert.equal(/\b(ready|readiness|compliant|approved)\b/i.test(JSON.stringify(q)), false, 'and it never speaks of readiness');
});

test('MMDecision "dreamers defer purchasing": someone still exploring is told nothing needs buying yet', () => {
  const p = bed(start(), { product: 'MMV-027', status: 'ordered', paid: 598 });
  const g = build(p, TODAY, answers({ stage: 'exploring', owned: ['stool'] })), q = g.shop.queue;
  assert.deepEqual([where(g, 'linens'), where(g, 'skincare'), where(g, 'chair'), where(g, 'stool')], ['later', 'later', 'review', 'alreadyHave'], 'what she already ordered or owns is still hers');
  assert.match(q.groups.later.find(r => r.id === 'linens').why, /still exploring/);
  assert.deepEqual([q.groups.compare.length, q.groups.buyWhenConvenient.length], [0, 0]);
});

test('one cost path: the opening guide lists the purchases the app counts, and never both sources at once', () => {
  const canonical = { costs: { lines: [{ included: true, kind: 'opening', label: 'Room deposit', total: 500 }, { included: true, kind: 'monthly', label: 'Insurance', total: 90 }] } };
  const money = (p, c) => R.model({ answers: answers(), guide: build(p), canonical: c, firstName: 'Emma', returnUrl: 'https://medspamilestone.com/assessment' }).pages.find(x => x.id === 'money').blocks.find(b => b.type === 'table').rows;
  // No purchases recorded: her first plan's lines, as before.
  assert.deepEqual(money(start(), canonical), [['Room deposit', '$500', ''], ['Insurance', '', '$90']]);
  assert.equal(money(start(), null).length, 6, 'and with nothing at all, the blank lines to fill by hand');
  // Purchases recorded: those, and only those.
  let p = bed(start(), { product: 'MMV-027', status: 'ordered', paid: 598 });
  p = G.setBuy(p, K, 'stool', { product: 'MMV-066', quote: 120 }, TODAY);
  p = G.setBuy(p, K, 'light', { product: 'MMV-064' }, TODAY);
  const g = build(p), rows = money(p, canonical);
  assert.deepEqual(rows.map(r => r[1]), ['$598', '', '$120'], 'paid and quoted are in writing. A listed price she has not confirmed stays blank');
  assert.equal(rows.some(r => /Room deposit|Insurance/.test(r[0])), false, 'the two sources are never mixed');
  assert.equal(rows.length, g.money.lines.length, 'the same lines the app counts');
  assert.match(rows[0][0], /^Treatment bed: SkinAct Elegance/);
  // And the printed page carries them.
  const printed = pdfText(P.buildGuide(R.model({ answers: answers(), guide: g, canonical, firstName: 'Emma', returnUrl: 'https://medspamilestone.com/assessment' })));
  assert.ok(printed.includes('Treatment bed: SkinAct Elegance manual') && printed.includes('$598') && printed.includes('$120'), 'her purchases are on the page');
  assert.equal(printed.includes('Room deposit'), false);
  // A quote that ran out is blank again, like any price she does not have in writing.
  const later = R.model({ answers: answers(), guide: build(G.setBuy(p, K, 'stool', { validUntil: '2026-12-02' }, TODAY), '2026-12-10'), canonical, firstName: 'Emma', returnUrl: 'https://medspamilestone.com/assessment' }).pages.find(x => x.id === 'money').blocks.find(b => b.type === 'table').rows;
  assert.equal(later.find(r => /stool/i.test(r[0]))[1], '');
});

test('quote dates survive the server, and plans saved before this change read the same', () => {
  let p = bed(start(), { product: 'MMV-027', quote: 650, validUntil: '2026-12-15' });
  p = G.setCandidate(p, K, 'chair', 'MMV-029', { quote: 1600, validUntil: '2026-12-20', note: 'Rep is Dana' }, TODAY);
  const kept = cleanSnapshot({ answers: { blocker: 'digital', stage: 'planning', services: ['skin'], region: 'Massachusetts', role: 'np', foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], team: 'unsure', budget: 'unsure', email: 'unsure' }, work: { guide: G.shareable(p) } }).work.guide;
  assert.deepEqual([kept.buy.chair.validUntil, kept.compare.chair['MMV-029']], ['2026-12-15', { quote: 1600, quotedOn: TODAY, validUntil: '2026-12-20' }]);
  assert.equal(JSON.stringify(kept).includes('Dana'), false);
  const old = { buy: { chair: { status: 'quoted', product: 'MMV-027', quote: 650, quotedOn: '2026-11-20' } }, compare: { chair: { 'MMV-029': { quote: 1600 } } } };
  const g = build(Object.assign(start(), old), '2027-03-01');
  assert.deepEqual([need(g, 'chair').cost.kind, g.money.quoted, need(g, 'chair').comparison.lowest], ['quote', 650, 'MMV-027'], 'a quote saved without a last day is taken as she left it');
});
