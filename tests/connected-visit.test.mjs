// The visit part (engine/parts/visit.js): what her finished menu means for her money.
// Contract: docs/contracts/connected-engine.md section 13 (the first proof), and the income fixture in
// docs/connected-launch-execution.md section 4. The dollar amounts are test data, never defaults on a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, K, D, A, input, guide, clone, vision, menu, lockedMenu, FIVE_VISITS, SINGLE, SERIES, EXTRA, begin } from './fixtures/connected-lib.mjs';

const visit = (p, more) => guide(p, more).money.visit;
const paid = p => guide(p).money.actualPaid;
/* Her finished menu, with one real receipt in her plan, so every test can check that money already spent never moves. */
const withReceipt = p => G.setBuy(p, K, 'skincare', { product: 'other', name: 'Her line', paid: 430, status: 'ordered' }, D);
const finished = () => withReceipt(lockedMenu());
/* $15 of supplies a visit and $1,300 of rent: the income fixture. */
function costed(p = finished()) {
  p = G.setSupplyCost(p, K, SINGLE, 15); p = G.setSupplyCost(p, K, SERIES, 15); p = G.setSupplyCost(p, K, EXTRA, 0);
  return G.setCost(p, K, 'cost:rent', { amount: 1300, kind: 'quote' }, D);
}

test('a finished menu: her eligible treatments, what each visit brings in, and what is still needed for an answer', () => {
  const v = visit(finished());
  assert.equal(v.state, 'ready'); assert.equal(v.message, '');
  assert.deepEqual(v.treatments.map(t => [t.id, t.name, t.serviceId, t.amount, t.visits, t.perVisit, t.supplies, t.leaves, t.missing]), [
    [SINGLE, 'Classic Facial', 'skin', 80, 1, 80, null, null, ['supply-cost']],
    [SERIES, 'Glow Series', 'skin', 270, 3, 90, null, null, ['supply-cost']]], 'a series is one sale and three visits; an enhancement is never a visit');
  assert.deepEqual(v.excluded, []);
  assert.equal(v.fixedMonthly, null, 'no monthly cost is known yet: null, never zero');
  assert.equal(v.range, null); assert.equal(v.mix, null);
  assert.deepEqual(v.sharpen.map(s => s.kind).filter((k, at, all) => all.indexOf(k) === at), ['fixed-cost', 'supply-cost', 'mix'], 'what would sharpen the answer, most useful first');
  assert.deepEqual(v.sharpen.filter(s => s.kind === 'supply-cost').map(s => s.ref), [SINGLE, SERIES]);
});

test('the five-visit month: two singles, one series and one enhancement are $450 over five visits, $90 a visit', () => {
  const p = G.setVisitMix(finished(), K, FIVE_VISITS), m = visit(p).mix;
  assert.deepEqual([m.revenue, m.visits, m.perVisit, m.from], [450, 5, 90, 'yours']);
  assert.deepEqual(m.sales.map(s => [s.id, s.kind, s.sales, s.visits, s.revenue]), [[SINGLE, 'treatment', 2, 2, 160], [SERIES, 'treatment', 1, 3, 270], [EXTRA, 'enhancement', 1, 0, 20]]);
  assert.equal(m.leaves, null, 'without supply costs there is revenue per visit and no break-even yet');
  assert.equal(m.breakEvenPerMonth, null);
  assert.deepEqual(m.missing, [SINGLE, SERIES, EXTRA]);
  assert.equal(G.scenario(input(p), { visits: FIVE_VISITS }).monthly, 450, 'the same total the existing sales helper gives');
});

test('the income fixture: $15 a visit and $1,300 fixed leave $75 a visit; break-even is 18 visits a month, 4 a week', () => {
  const p = G.setVisitMix(costed(), K, FIVE_VISITS), v = visit(p), m = v.mix;
  assert.equal(v.fixedMonthly, 1300);
  assert.deepEqual([m.perVisit, m.supplies, m.leaves, m.breakEvenPerMonth, m.breakEvenPerWeek], [90, 75, 75, 18, 4]);
  assert.deepEqual(v.treatments.map(t => [t.id, t.supplies, t.suppliesFrom, t.leaves]), [[SINGLE, 15, 'yours', 65], [SERIES, 15, 'yours', 75]]);
  // At five visits a week: $325 of estimated operating profit, worked out before rounding.
  const at5 = G.visitProjection(input(p), { perWeek: 5 });
  assert.deepEqual([at5.basis, at5.perMonth, at5.estimate.toward, at5.estimate.fixed, at5.estimate.profit, at5.estimate.covers], ['mix', 21.67, 1625, 1300, 325, true]);
  assert.deepEqual([at5.estimate.revenue, at5.estimate.supplies], [1950, 325], 'supplies are taken off each visit and are in no other total: nothing is counted twice');
  const at4 = G.visitProjection(input(p), { perWeek: 4 }), at3 = G.visitProjection(input(p), { perWeek: 3 });
  assert.deepEqual([at4.estimate.profit, at4.estimate.covers, at3.estimate.profit, at3.estimate.covers], [0, true, -325, false], 'four a week is exactly break-even');
  assert.equal(at5.partial, true, 'other monthly costs are still unknown, and the projection says so');
  assert.equal(G.visitProjection(input(p), { perWeek: 'lots' }).basis, 'none');
});

test('until she gives a mix: a range over what each treatment leaves, never over its price', () => {
  const v = visit(costed());
  assert.equal(v.mix, null);
  assert.deepEqual(v.range.low, { treatmentId: SINGLE, name: 'Classic Facial', leaves: 65, visitsPerMonth: 20, visitsPerWeek: 5 });
  assert.deepEqual(v.range.high, { treatmentId: SERIES, name: 'Glow Series', leaves: 75, visitsPerMonth: 18, visitsPerWeek: 4 });
  assert.deepEqual(v.sharpen.map(s => s.kind).filter(k => k !== 'fixed-cost'), ['mix']);
  const at5 = G.visitProjection(input(costed()), { perWeek: 5 });
  assert.deepEqual([at5.basis, at5.estimate, at5.low.profit, at5.high.profit], ['range', null, 108.33, 325]);
  // A higher price can leave less. The series costs more per visit and uses far more product.
  const dear = G.setSupplyCost(costed(), K, SERIES, 40), r = visit(dear).range;
  assert.deepEqual([r.low.treatmentId, r.low.leaves, r.high.treatmentId, r.high.leaves], [SERIES, 50, SINGLE, 65]);
});

test('a treatment that leaves nothing has no break-even, and zero is an answer while unknown is not', () => {
  let p = G.setSupplyCost(costed(), K, SINGLE, 80);
  let v = visit(p);
  assert.equal(v.treatments[0].leaves, 0);
  assert.deepEqual(v.sharpen.filter(s => s.kind === 'no-margin').map(s => s.ref), [SINGLE]);
  assert.equal(v.range.low.treatmentId, SERIES, 'the range runs over treatments that leave something');
  p = G.setSupplyCost(G.setSupplyCost(p, K, SINGLE, 95), K, SERIES, 120);
  v = visit(p);
  assert.equal(v.range, null); assert.deepEqual(v.treatments.map(t => t.leaves), [-15, -30]);
  assert.equal(G.visitProjection(input(G.setVisitMix(p, K, FIVE_VISITS)), { perWeek: 5 }).estimate.covers, false);
  // Zero supplies is a real answer; an empty value takes the answer away.
  assert.equal(visit(G.setSupplyCost(costed(), K, SINGLE, 0)).treatments[0].leaves, 80);
  assert.equal(visit(G.setSupplyCost(costed(), K, SINGLE, '')).treatments[0].leaves, null);
});

test('a service moved to Considering or For later leaves the opening numbers, and the screen is told why', () => {
  for (const [intent, reason] of [['considering', 'considering'], ['later', 'later']]) {
    const p = G.setIntent(costed(), K, 'skin', intent, D), v = visit(p);
    assert.equal(v.state, 'incomplete', intent);
    assert.deepEqual(v.treatments, []);
    assert.deepEqual(v.excluded.map(x => [x.id, x.reason]), [[SINGLE, reason], [SERIES, reason], [EXTRA, reason]]);
    assert.equal(v.range, null); assert.equal(v.mix, null);
    assert.equal(paid(p), 430);
  }
  const g = guide(G.setIntent(costed(), K, 'skin', 'considering', D));
  assert.equal(g.vision.lockedRates.length, 2, 'the existing field still lists them, as before: the new read is the one that excludes them');
  assert.equal(G.visitProjection(input(G.setIntent(costed(), K, 'skin', 'considering', D)), { perWeek: 5 }).basis, 'none');
  // Back to Opening: the numbers return.
  assert.equal(visit(G.setIntent(G.setIntent(costed(), K, 'skin', 'later', D), K, 'skin', 'open', D)).range.high.visitsPerMonth, 18);
});

test('while she edits her menu there are no numbers, and what she paid and planned stays in view', () => {
  const p = G.unlockMenu(G.setVisitMix(costed(), K, FIVE_VISITS), D), g = guide(p), v = g.money.visit;
  assert.deepEqual([v.state, v.message], ['editing', 'Finish editing My Menu to update your numbers.']);
  assert.deepEqual([v.treatments, v.range, v.mix], [[], null, null]);
  assert.equal(v.fixedMonthly, 1300, 'her monthly costs stay visible');
  assert.equal(g.money.actualPaid, 430);
  assert.equal(g.money.setup.paid, 430);
  assert.equal(G.visitProjection(input(p), { perWeek: 5 }).basis, 'none');
  assert.equal(G.scenario(input(p), { visits: FIVE_VISITS }).monthly, 450, 'the older helper still totals drafts: Money reads the new field instead');
  // No menu at all yet.
  assert.deepEqual([visit(vision()).state, visit(vision()).message], ['none', 'Finish your menu to see what it takes to cover your costs.']);
});

test('she changes a price and finishes again: the revised result, once, and every paid expense unchanged', () => {
  const first = G.setVisitMix(costed(), K, FIVE_VISITS);
  let p = G.unlockMenu(first, D);
  p = G.setOffering(p, K, { id: SINGLE, amount: 100 }, D);
  p = G.completeMenu(p, K, D);
  const v = visit(p), m = v.mix;
  assert.equal(v.state, 'ready');
  assert.deepEqual(v.treatments.map(t => [t.id, t.amount, t.leaves]), [[SINGLE, 100, 85], [SERIES, 270, 75]]);
  assert.deepEqual([m.revenue, m.visits, m.perVisit, m.leaves, m.breakEvenPerMonth], [490, 5, 98, 83, 16], 'her mix and her supply costs were kept through the edit');
  assert.deepEqual([paid(first), paid(G.unlockMenu(first, D)), paid(p)], [430, 430, 430]);
  assert.deepEqual(guide(p).money.setup.paid, guide(first).money.setup.paid);
});

test('an offer that is not ready, has no price, or lost a product is excluded with its reason', () => {
  let p = menu();
  p = G.setOffering(p, K, { id: SERIES, status: 'draft' }, D);
  p = G.setOffering(p, K, { name: 'Unpriced Facial', service: 'skin', kind: 'treatment', approaches: ['hands-on'], visit: 'trt:hydrating', uses: [], minutes: 45, status: 'ready' }, D);
  const v = visit(G.completeMenu(p, K, D));
  assert.deepEqual(v.treatments.map(t => t.id), [SINGLE]);
  assert.deepEqual(v.excluded.map(x => [x.id, x.kind, x.reason]), [[SERIES, 'treatment', 'draft'], ['off:4', 'treatment', guide(G.completeMenu(p, K, D)).vision.offerings[3].status === 'ready' ? 'unpriced' : 'draft']]);
});

test('her supply cost: her own number for a treatment, else the one figure she gave the earlier simulator', () => {
  const sim = { variable: 12, rent: 1300, menuSales: { [SINGLE]: 4, [SERIES]: 2 } };
  let v = visit(finished(), { sim });
  assert.deepEqual(v.treatments.map(t => [t.supplies, t.suppliesFrom, t.leaves]), [[12, 'earlier-entry', 68], [12, 'earlier-entry', 78]]);
  assert.deepEqual([v.fixedMonthly, v.mix.from, v.mix.visits, v.mix.revenue], [1300, 'earlier-entry', 10, 860], 'the sales she typed before are her mix until she saves one here');
  v = visit(G.setVisitMix(G.setSupplyCost(finished(), K, SINGLE, 20), K, { [SINGLE]: 1 }), { sim });
  assert.deepEqual(v.treatments.map(t => [t.supplies, t.suppliesFrom]), [[20, 'yours'], [12, 'earlier-entry']]);
  assert.deepEqual([v.mix.from, v.mix.visits], ['yours', 1]);
  assert.equal(visit(G.setVisitMix(G.setVisitMix(finished(), K, FIVE_VISITS), K, {})).mix, null, 'an empty mix takes it away, and Money goes back to the range');
});

test('her review of her numbers: it names the numbers she saw, and a later change makes it stale', () => {
  const p = G.setVisitMix(costed(), K, FIVE_VISITS), r = guide(p).money.review;
  assert.deepEqual([r.current, r.stale, r.reviewedOn, r.canReview], [false, false, '', true]);
  assert.match(r.rev, /^[a-f0-9]{8}$/);
  assert.equal(guide(p).money.review.rev, r.rev, 'looking again does not change it, and looking never reviews');
  const reviewed = G.reviewMoney(p, K, r.rev, D);
  assert.deepEqual(guide(reviewed).money.review, { rev: r.rev, reviewedOn: D, current: true, stale: false, canReview: true, paused: false, message: '' });
  // A rent change is a material change.
  const changed = G.setCost(reviewed, K, 'cost:rent', { amount: 1400, kind: 'quote' }, D), after = guide(changed).money.review;
  assert.deepEqual([after.current, after.stale, after.reviewedOn], [false, true, D]);
  assert.notEqual(after.rev, r.rev);
  assert.equal(guide(G.reviewMoney(changed, K, after.rev, G.addDays(D, 1))).money.review.current, true);
  // Reviewing numbers she did not see is not a review of today's numbers.
  assert.equal(guide(G.reviewMoney(p, K, 'deadbeef', D)).money.review.current, false);
  assert.deepEqual(G.reviewMoney(p, K, 'not-a-rev', D), p);
  assert.equal(guide(G.begin({}, D), { answers: {} }).money.review.canReview, false, 'with nothing in Money there is nothing to review');
});

test('none of it reaches Services or My Menu: the vision and its offerings read exactly as before', () => {
  const p = G.setVisitMix(costed(), K, FIVE_VISITS), bare = Object.assign(clone(p), { ext: undefined });
  assert.equal(JSON.stringify(guide(p).vision), JSON.stringify(guide(bare).vision));
  assert.deepEqual(p.offerings, bare.offerings);
});

test('how long her opening costs take to come back: only from her own numbers, and never a promise', () => {
  // $1,300 of monthly costs, $15 a visit, her five-visit month: $325 of estimated operating profit at five visits a week.
  let p = G.setVisitMix(costed(), K, FIVE_VISITS);
  [SINGLE, SERIES, EXTRA].forEach(id => { p = G.setSupplyCost(p, K, id, id === EXTRA ? 0 : 15); });
  guide(p).money.monthly.groups.flatMap(g => g.lines).filter(l => l.amount === null).forEach(l => { p = G.skipCost(p, K, l.id, true); });
  const NEEDED = guide(p).money.monthly.groups.flatMap(g => g.lines).filter(l => l.amount === null).map(l => l.id);
  NEEDED.forEach(id => { p = G.setCost(p, K, id, { amount: 0, kind: 'quote' }, D); });
  assert.equal(guide(p).money.visit.fixedComplete, true); assert.equal(guide(p).money.visit.fixedMonthly, 1300);
  p = G.setCost(p, K, 'cost:location-deposit', { amount: 1200 }, D);
  const setup = guide(p).money.setup, at5 = G.visitProjection(input(p), { perWeek: 5 });
  assert.equal(at5.estimate.profit, 325);
  assert.deepEqual(at5.recovery, { state: 'ready', basis: setup.total, atLeast: setup.unknown > 0, refundable: 1200, months: Math.ceil(setup.total / 325), excludes: ['owner-pay', 'taxes', 'loan-payments'] });
  assert.ok(setup.total >= 1630, 'the basis is her whole Day-1 budget: what she paid for her opening order and her deposit');
  // Exactly break-even, or below it: there is nothing to recover with, and no number is shown.
  assert.deepEqual([G.visitProjection(input(p), { perWeek: 4 }).recovery.state, G.visitProjection(input(p), { perWeek: 4 }).recovery.months], ['no-surplus', null]);
  assert.equal(G.visitProjection(input(p), { perWeek: 3 }).recovery.state, 'no-surplus');
  // Without her mix it is a range, and a payback time from a range would be a guess.
  const ranged = G.visitProjection(input(G.setVisitMix(p, K, {})), { perWeek: 5 });
  assert.deepEqual([ranged.basis, ranged.recovery.state, ranged.recovery.months], ['range', 'incomplete', null]);
  // With a monthly cost still unknown the profit is partial, so there is no payback time either.
  const partial = G.visitProjection(input(G.setCost(p, K, NEEDED[0] || 'cost:insurance', { amount: '' })), { perWeek: 5 });
  assert.deepEqual([partial.partial, partial.recovery.state, partial.recovery.months], [true, 'incomplete', null]);
  assert.equal(G.visitProjection(input(begin()), { perWeek: 5 }).recovery.state, 'incomplete');
});

test('a known locked contribution qualifies for review with no rent or opening budget, and survives an unchanged relock', () => {
  const base=lockedMenu();
  assert.equal(guide(base).money.review.canReview,false);
  for(const supplies of [0,18,80,95]) {
    const priced=G.setSupplyCost(base,K,SINGLE,supplies);
    const before=guide(priced).money.review;
    assert.equal(before.canReview,true);
    assert.equal(before.current,false);
    const reviewed=G.reviewMoney(priced,K,before.rev,D);
    assert.equal(guide(reviewed).candles[2].state,'lit');
    const editing=G.unlockMenu(reviewed,D);
    assert.equal(guide(editing).money.review.canReview,false);
    assert.equal(guide(editing).money.review.current,true);
    assert.equal(guide(G.completeMenu(editing,K,D)).money.review.current,true);
  }
  assert.equal(guide(G.setSupplyCost(menu(),K,SINGLE,18)).money.review.canReview,false);
});

test('a locked facial gets provisional figures without recording a quote, a review, or a duplicate skincare kit', () => {
  const base=lockedMenu(menu(vision(),{single:65}));
  const first=guide(base).money;
  assert.equal(first.planning.treatments[SINGLE].afterProducts,55);
  // "Sourced, then shown": the researched kit is inside her total; the Rhode Island rent is not hers (she is in Massachusetts).
  assert.equal(first.planning.setup.lines['need:skincare'].amount,449.95);
  assert.equal(first.planning.monthly.lines['cost:rent'],undefined);
  assert.equal(new Set(first.planning.skincare).size,first.planning.skincare.length);
  assert(first.planning.setup.missing>0 && first.planning.monthly.missing>0);
  assert.equal(first.planning.setup.lines['cost:location-deposit'],undefined);
  assert.equal(first.review.canReview,false);
  assert.equal(first.verified.setup.total,0);
  const quoted=G.setCost(base,K,'cost:rent',{amount:1200,kind:'quote'},D);
  const updated=guide(G.setSupplyCost(quoted,K,SINGLE,0)).money;
  assert.equal(updated.planning.treatments[SINGLE],undefined);
  assert.equal(updated.verified.visit.treatments.find(t=>t.id===SINGLE).leaves,65);
  assert.equal(updated.planning.monthly.total,first.planning.monthly.total+1200);
  assert.equal(updated.planning.monthly.missing,first.planning.monthly.missing-1);
  // 1.8.11: an open menu reads its draft, so the planning figures do not jump when she unlocks.
  assert.deepEqual(guide(G.unlockMenu(base,D)).money.planning,first.planning);
});

test('sourced, then shown: a researched estimate is inside her total, a local one only in its own state, and hers replaces it', () => {
  // The founder, December 4: estimates go inside the totals, every one labelled "est.", rent and insurance by her state.
  const base=lockedMenu(menu(vision(),{single:65}));
  const ri=guide(base,{answers:A({region:'Rhode Island'})}).money, ma=guide(base).money;
  for (const [pane, id] of [['setup','need:skincare'],['monthly','cost:rent']]) {
    const part=ri.planning[pane], e=part.lines[id];
    assert.ok(e && e.sourceUrl && e.checkedOn && e.label && e.amount>0, pane+': the estimate names its source and date');
    assert.equal(part.total, part.groups.reduce((n, g) => n + g.total, 0));
    assert.equal(part.total, Object.values(part.lines).reduce((n, l) => n + l.amount, 0) + ri.verified[pane].total);
  }
  assert.equal(ri.sourced.lines['cost:rent'].region, undefined, 'the region is a rule, not something to show');
  assert.equal(ma.sourced.lines['cost:rent'], undefined, 'Rhode Island rent is not her estimate in Massachusetts');
  assert.equal(ma.board.monthly.groups.find(g=>g.key==='space').lines.find(l=>l.id==='cost:rent').status, 'missing');
  // Her quote replaces the estimate, in the same row.
  const quoted=guide(G.setCost(base,K,'cost:rent',{amount:1200,kind:'quote'},D),{answers:A({region:'Rhode Island'})}).money;
  const rent=quoted.board.monthly.groups.find(g=>g.key==='space').lines.find(l=>l.id==='cost:rent');
  assert.deepEqual([rent.amount, rent.status, rent.source], [1200, 'mine', null]);
  assert.equal(ri.planning.treatments[SINGLE].afterProducts, 55);
});

test('Money by milestone: every line sits under the milestone it comes from, owned things cost $0, and nothing is lost', () => {
  const base=lockedMenu(menu(vision(),{single:65}));
  const g=guide(base,{answers:A({owned:['chair'],region:'Rhode Island'})}), b=g.money.board;
  for (const pane of ['setup','monthly']) {
    const keys=b[pane].groups.map(x=>x.key), order=['business','space','digital','vendors','services','mine','other'];
    assert.deepEqual(keys, order.filter(k=>keys.includes(k)), pane+': milestone order');
    assert.ok(b[pane].groups.every(x=>x.label!=='From My Milestone'), pane+': never a generic milestone');
    const shown=b[pane].groups.flatMap(x=>x.lines.map(l=>l.id));
    const ledger=g.money.verified[pane].groups.flatMap(x=>x.lines).filter(l=>l.evidence!=='skipped').map(l=>l.id);
    assert.ok(ledger.every(id=>shown.includes(id)), pane+': every ledger line is on the board');
    assert.equal(b[pane].total, b[pane].groups.reduce((n,x)=>n+x.total,0));
  }
  const line=(pane,id)=>b[pane].groups.flatMap(x=>x.lines.map(l=>({...l,group:x.key}))).find(l=>l.id===id);
  assert.deepEqual([line('setup','need:chair').status, line('setup','need:chair').amount, line('setup','need:chair').note], ['owned', 0, 'You already own']);
  assert.deepEqual([line('setup','need:skincare').group, line('setup','need:skincare').note, line('setup','need:skincare').status], ['services', 'First time purchase', 'estimate']);
  assert.equal(line('setup','cost:business-registration').group, 'business');
  assert.equal(line('setup','cost:location-deposit').group, 'space');
  assert.equal(line('monthly','cost:insurance').group, 'business');
  assert.equal(line('monthly','need:booking:monthly').group, 'digital');
  assert.equal(b.setup.groups.find(x=>x.key==='business').label, 'From Business milestone');
  // A kind of cost a milestone brings is listed before she adds it, and a figure for it is the same line.
  const utilities=line('monthly','cost:utilities');
  assert.deepEqual([utilities.addable, utilities.status, utilities.group], [true, 'missing', 'space']);
  const added=guide(G.setCost(base,K,'cost:utilities',{amount:90,kind:'quote'},D),{answers:A({owned:['chair'],region:'Rhode Island'})}).money.board;
  const u=added.monthly.groups.find(x=>x.key==='space').lines.find(l=>l.id==='cost:utilities');
  assert.deepEqual([u.amount, u.status, u.addable], [90, 'mine', false]);
  // Consumables per visit: the sourced facial estimate until she gives her own.
  assert.deepEqual(b.monthly.consumables.find(r=>r.id===SINGLE).status, 'estimate');
  assert.equal(guide(G.setSupplyCost(base,K,SINGLE,14)).money.board.monthly.consumables.find(r=>r.id===SINGLE).amount, 14);
});

test('a medical director fee is listed only for a license and services that bring supervision', () => {
  const base=lockedMenu(menu(vision(),{single:65}));
  const ids=answers=>guide(base,{answers}).money.board.monthly.groups.flatMap(x=>x.lines.map(l=>l.id));
  assert.ok(!ids(A({role:'esthetician',services:['skin']})).includes('cost:medical-director'), 'an esthetician with facials: none');
  assert.ok(!ids(A({role:'rn',services:['skin']})).includes('cost:medical-director'), 'a nurse with facials only: none');
  const injector=guide(base,{answers:A({role:'rn',services:['skin','inject']})}).money.board.monthly.groups.find(x=>x.key==='business');
  assert.ok(injector.lines.some(l=>l.id==='cost:medical-director'), 'a nurse who injects: under Business');
});

test('Profits: a sandbox that saves nothing until she saves it to My Menu', () => {
  const base=lockedMenu(menu(vision(),{single:65})), opts={answers:A({region:'Rhode Island'})}, g=guide(base,opts);
  const p=G.profits(g,{perWeek:8});
  assert.equal(p.state,'ready');
  assert.equal(p.fixedMonthly, g.money.board.monthly.total);
  assert.ok(p.fixedEstimated && p.suppliesEstimated);
  const row=p.treatments.find(r=>r.id===SINGLE);
  assert.deepEqual([row.price, row.supplies, row.leaves, row.suppliesStatus], [65, 10, 55, 'estimate']);
  // Break-even: whole patients a week that cover the month's bills, at an even mix.
  const avg=p.treatments.reduce((n,r)=>n+r.leaves,0)/p.treatments.length;
  assert.equal(p.breakEvenPerWeek, Math.ceil(p.fixedMonthly/(avg*52/12)));
  assert.equal(p.profit, Math.round((8*52/12*avg-p.fixedMonthly)*100)/100);
  assert.equal(p.hoursPerWeek, 8);
  assert.deepEqual(p.changes, []);
  assert.equal(G.profits(g,{perWeek:null}).perWeek, p.defaultPerWeek, 'no choice yet is the default, not zero');
  assert.equal(G.profits(g,{perWeek:0}).perWeek, 0);
  // Playing changes nothing saved.
  const played=G.profits(g,{perWeek:8,edits:{[SINGLE]:{amount:85,minutes:50}}});
  assert.deepEqual(played.changes, [{id:SINGLE,amount:85,minutes:50}]);
  assert.equal(played.treatments.find(r=>r.id===SINGLE).leaves, 75);
  assert.ok(played.profit>p.profit);
  assert.deepEqual(guide(base,opts).money.board, g.money.board);
  // A series keeps its price here.
  const series=p.treatments.find(r=>r.visits>1);
  if (series) assert.equal(G.profits(g,{edits:{[series.id]:{amount:1}}}).treatments.find(r=>r.id===series.id).price, series.price);
  // Saved: My Menu has the new price and time, and stays finished.
  const saved=G.saveProfits(base,K,played.changes,D), after=guide(saved,opts);
  const offer=saved.offerings.find(o=>o.id===SINGLE);
  assert.deepEqual([offer.amount, offer.minutes, after.vision.myMenu.locked], [85, 50, true]);
  assert.deepEqual(G.profits(after,{perWeek:8}).changes, []);
  assert.equal(G.saveProfits(base,K,[],D), base, 'nothing to save, nothing written');
});

test('Profits keeps the full mix for revenue and hours while one supply cost is missing', () => {
  let plan = G.setIntent(vision(), K, 'micro', 'open', D);
  plan = G.setOffering(plan, K, { name:'Facial', service:'skin', kind:'treatment', visit:'trt:hydrating', uses:[], minutes:60, amount:95, status:'ready' }, D);
  plan = G.setOffering(plan, K, { name:'Needling', service:'micro', kind:'treatment', uses:[], minutes:30, amount:200, status:'ready' }, D);
  plan = G.setSupplyCost(lockedMenu(plan), K, SINGLE, 18);
  const read = (p, perWeek = 6) => G.profits(guide(p, {answers:A({role:'np', services:['skin','micro']})}), {perWeek});

  const partial = read(plan);
  assert.deepEqual([partial.revenue, partial.hoursPerWeek, partial.perMonth], [3835, 4.5, 26]);
  assert.deepEqual([partial.state, partial.supplies, partial.profit, partial.breakEvenPerWeek], ['incomplete', null, null, null]);
  assert.deepEqual(partial.treatments.map(r => r.leaves), [77, null]);
  assert.deepEqual(partial.split, []);

  const complete = read(G.setSupplyCost(plan, K, SERIES, 20));
  assert.deepEqual([complete.revenue, complete.hoursPerWeek, complete.supplies, complete.leavesPerVisit], [3835, 4.5, 494, 128.5]);
  assert.equal(complete.profit, 3341 - complete.fixedMonthly);
  const zeroCost = read(G.setSupplyCost(plan, K, SERIES, 0));
  assert.equal(zeroCost.supplies, 234);
  assert.equal(zeroCost.state, 'ready');

  const allFacials = read(G.setVisitMix(plan, K, { [SINGLE]:6 }));
  assert.deepEqual([allFacials.state, allFacials.revenue, allFacials.hoursPerWeek], ['ready', 2470, 6]);
  const onlyNeedling = read(G.setVisitMix(plan, K, { [SERIES]:6 }));
  assert.deepEqual([onlyNeedling.state, onlyNeedling.revenue, onlyNeedling.hoursPerWeek], ['incomplete', 5200, 3]);
  const emptyWeek = read(plan, 0);
  assert.deepEqual([emptyWeek.revenue, emptyWeek.hoursPerWeek, emptyWeek.supplies, emptyWeek.profit], [0, 0, 0, -emptyWeek.fixedMonthly]);
});

test('the Money board preserves the original annual quote for inline editing', () => {
  for (const amount of [119, 0]) {
    const plan = G.setCost(lockedMenu(), K, 'cost:insurance', {amount, kind:'quote'}, D);
    const row = guide(plan).money.board.monthly.groups.flatMap(g => g.lines).find(l => l.id === 'cost:insurance');
    assert.deepEqual([row.per, row.billed, row.amount, row.status], ['year', amount, Math.round(amount / 12 * 100) / 100, 'mine']);
  }
});

test('published cost defaults respect eligibility, billing units, founder overrides and the review gate', () => {
  const library = clone(K), plan = lockedMenu();
  const examples = {'cost:utilities':24, 'cost:medical-director':799, 'cost:insurance':96};
  for (const cost of library.costs) if (Object.hasOwn(examples, cost.id)) {
    cost.estimate = {amount:examples[cost.id], source:'Test price', url:'https://example.org/price', checkedOn:D};
  }
  const read = (p, answers = A()) => guide(p, {knowledge:library, answers}).money;
  const row = (money, id) => money.board.monthly.groups.flatMap(g => g.lines).find(l => l.id === id);
  const first = read(plan);
  assert.deepEqual([row(first,'cost:insurance').amount, row(first,'cost:insurance').billed], [8, 96]);
  assert.equal(row(first,'cost:utilities').amount, 24);
  assert.equal(row(first,'cost:medical-director'), undefined);
  assert.equal(row(read(plan, A({role:'rn', services:['inject']})),'cost:medical-director').amount, 799);
  assert.equal(first.review.canReview, false);
  for (const kind of ['allowance', 'quote']) for (const annual of [0, 119]) {
    const mine = read(G.setCost(plan, library, 'cost:insurance', {amount:annual, kind}, D));
    const monthly = Math.round(annual * 100 / 12) / 100;
    const line = row(mine, 'cost:insurance');
    assert.deepEqual([line.status, line.amount, line.billed], ['mine', monthly, annual]);
    assert.equal(mine.board.monthly.total, Math.round((first.board.monthly.total - 8 + monthly) * 100) / 100);
    assert.equal(mine.planning.monthly.total, mine.board.monthly.total);
    assert.equal(mine.planning.monthly.missing, first.planning.monthly.missing);
    assert.equal(mine.review.canReview, true);
  }
  const allowed = G.setCost(plan, library, 'cost:insurance', {amount:119, kind:'allowance'}, D);
  const paid = read(G.payCost(allowed, library, 'cost:insurance', {id:'p1', amount:120, settles:true, on:D}));
  const receipt = row(paid, 'cost:insurance');
  assert.deepEqual([receipt.evidence, receipt.amount, receipt.billed], ['paid', 10, 120]);
});

test('live draft: while her finished menu is open, Money shows her numbers as she edits, and the review waits for the lock', () => {
  // The founder, December 4: "show live draft numbers in Money, My Menu while the menu is unlocked, and keep the
  // Money review waiting until she locks. Preserve E-56."
  const locked=G.setSupplyCost(lockedMenu(menu(vision(),{single:65})),K,SINGLE,18);
  const reviewed=G.reviewMoney(locked,K,guide(locked).money.review.rev,D), before=guide(reviewed).money;
  const open=G.unlockMenu(reviewed,D), g=guide(open).money;
  assert.deepEqual([g.visit.state, g.visit.draft.state, g.verified.visit.draft.state], ['editing','ready','ready']);
  assert.deepEqual(g.visit.draft.treatments, before.visit.treatments, 'unlocking alone: the draft is the menu she had');
  assert.deepEqual([g.review.current, g.review.paused, g.review.canReview], [true, true, false]);
  // She changes the price while the menu is open: the draft follows at once, and the review waits.
  const first=open.offerings.find(o=>o.id===SINGLE), edited=G.setOffering(open,K,Object.assign({},first,{amount:95}),D), e=guide(edited).money;
  assert.equal(e.verified.visit.draft.treatments.find(r=>r.id===SINGLE).leaves, 77);
  assert.deepEqual([e.review.current, e.review.stale, e.review.canReview], [false, true, false]);
  // Locked again: the numbers she watched are the numbers she reviews, once.
  const relocked=guide(G.completeMenu(edited,K,D)).money;
  assert.equal(relocked.visit.treatments.find(r=>r.id===SINGLE).leaves, 77);
  assert.deepEqual([relocked.review.canReview, relocked.review.rev], [true, e.review.rev]);
});

test('money.neededFor names the treatments in her menu that a service-driven purchase is for', () => {
  const p=guide(lockedMenu(menu(vision(),{single:65}))).money;
  const name=p.visit.treatments.find(r=>r.id===SINGLE).name;
  const lines=Object.keys(p.neededFor);
  assert.ok(lines.length>0);
  lines.forEach(id=>{ assert.ok(p.expenses[id]); assert.ok(p.neededFor[id].includes(name)); });
  // A cost every practice meets (rent) is not for a treatment.
  assert.equal(p.neededFor['cost:rent'], undefined);
  // The same names while she edits the menu.
  assert.deepEqual(guide(G.unlockMenu(lockedMenu(menu(vision(),{single:65})),D)).money.neededFor, p.neededFor);
});
