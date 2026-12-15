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

test('while nothing on her menu counts yet there are no numbers, and what she paid and planned stays in view', () => {
  const base = G.setVisitMix(costed(), K, FIVE_VISITS);
  const p = [SINGLE, SERIES].reduce((q, id) => G.setOffering(q, K, { id, amount: null }, D), base), g = guide(p), v = g.money.visit;
  assert.deepEqual([v.state, v.message], ['editing', 'Give a treatment a price and visit time to see your numbers.']);
  assert.deepEqual([v.treatments, v.range, v.mix], [[], null, null]);
  assert.equal(v.fixedMonthly, 1300, 'her monthly costs stay visible');
  assert.equal(g.money.actualPaid, 430);
  assert.equal(g.money.setup.paid, 430);
  assert.equal(G.visitProjection(input(p), { perWeek: 5 }).basis, 'none');
  // Nothing is locked (Build 154): a menu that counts is never paused by an unlock.
  assert.equal(guide(G.unlockMenu(base, D)).money.visit.state, 'ready');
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

test('her review of her numbers: it names the numbers she saw, and a later change is a note, never a new task (Build 284)', () => {
  const p = G.setVisitMix(costed(), K, FIVE_VISITS), r = guide(p).money.review;
  assert.deepEqual([r.current, r.stale, r.reviewedOn, r.canReview], [false, false, '', true]);
  assert.match(r.rev, /^[a-f0-9]{8}$/);
  assert.equal(guide(p).money.review.rev, r.rev, 'looking again does not change it, and looking never reviews');
  const reviewed = G.reviewMoney(p, K, r.rev, D);
  assert.deepEqual(guide(reviewed).money.review, { rev: r.rev, reviewedOn: D, current: true, reviewed: true, changed: false, over: 0, acknowledged: null, stale: false, settled: false, canReview: true, paused: false, message: '' });
  // A rent change is a material change.
  const changed = G.setCost(reviewed, K, 'cost:rent', { amount: 1400, kind: 'quote' }, D), after = guide(changed).money.review;
  assert.deepEqual([after.current, after.reviewed, after.changed, after.stale, after.reviewedOn], [false, true, true, false, D]);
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

test('a known contribution qualifies for review with no rent or opening budget, and nothing pauses it (Build 154)', () => {
  const base=menu();
  assert.equal(guide(base).money.review.canReview,false);
  for(const supplies of [0,18,80,95]) {
    const priced=G.setSupplyCost(base,K,SINGLE,supplies);
    const before=guide(priced).money.review;
    assert.equal(before.canReview,true);
    assert.equal(before.current,false);
    const reviewed=G.reviewMoney(priced,K,before.rev,D);
    assert.equal(guide(reviewed).candles[2].state,'lit');
    const same=guide(G.unlockMenu(reviewed,D)).money.review;
    assert.deepEqual([same.current,same.paused],[true,false]);
    assert.equal(guide(G.completeMenu(reviewed,K,D)).money.review.current,true);
  }
  assert.equal(guide(vision()).money.review.canReview,false);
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
    const keys=b[pane].groups.map(x=>x.key), order=['skincare','equipment','services','business','space','vendors','digital','owned','mine','other'];
    assert.deepEqual(keys, order.filter(k=>keys.includes(k)), pane+': milestone order');
    assert.ok(b[pane].groups.every(x=>x.label!=='From My Milestone'), pane+': never a generic milestone');
    const shown=b[pane].groups.flatMap(x=>x.lines.map(l=>l.id));
    const ledger=g.money.verified[pane].groups.flatMap(x=>x.lines).filter(l=>l.evidence!=='skipped').map(l=>l.id);
    assert.ok(ledger.every(id=>shown.includes(id)), pane+': every ledger line is on the board');
    assert.equal(b[pane].total, b[pane].groups.reduce((n,x)=>n+x.total,0));
  }
  const line=(pane,id)=>b[pane].groups.flatMap(x=>x.lines.map(l=>({...l,group:x.key}))).find(l=>l.id===id);
  // Build 98: what she owns is its own group at $0 needed; a room purchase she has not paid for can be marked owned.
  assert.deepEqual([line('setup','need:chair').status, line('setup','need:chair').amount, line('setup','need:chair').note, line('setup','need:chair').group], ['owned', 0, 'You already own', 'owned']);
  assert.deepEqual([b.setup.groups.find(x=>x.key==='owned').label, b.setup.groups.find(x=>x.key==='owned').total], ['You already own', 0]);
  assert.deepEqual([line('setup','need:light').ownable, line('setup','need:light').need, line('setup','need:chair').ownable, line('setup','need:skincare').ownable], [true, 'light', false, false]);
  const owned=guide(G.setBuy(base,K,'light',{status:'owned'},D),{answers:A({owned:['chair'],region:'Rhode Island'})}).money.board;
  assert.ok(owned.setup.groups.find(x=>x.key==='owned').lines.some(l=>l.id==='need:light' && l.amount===0));
  assert.deepEqual([line('setup','need:skincare').group, line('setup','need:skincare').note, line('setup','need:skincare').status], ['skincare', 'First time purchase', 'estimate'], 'Build 250: her skincare line is in Professional skincare');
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

test('Money: what she marked owned can go back on her list, as it was; what her answers say is changed in Foundation', () => {
  const base=lockedMenu(menu(vision(),{single:65})), opts={answers:A({role:'rn',services:['skin','inject'],region:'Rhode Island',owned:['chair']})};
  const line=(p,id)=>guide(p,opts).money.board.setup.groups.flatMap(x=>x.lines.map(l=>Object.assign({group:x.key},l))).find(l=>l.id===id);
  assert.equal(line(base,'need:chair').ownedFrom, 'answers');
  assert.equal(line(base,'need:light').ownedFrom, '');
  // Her own allowance for the light, then I own this, then Need to buy: the allowance is back.
  const mine=G.setBuy(base,K,'light',{estimate:120},D), owned=G.setBuy(mine,K,'light',{status:'owned'},D);
  assert.deepEqual([line(owned,'need:light').group, line(owned,'need:light').ownedFrom], ['owned','you']);
  const back=G.unownNeed(owned,K,'light',D), l=line(back,'need:light');
  assert.deepEqual([l.group, l.ownable, l.amount, back.buy.light.estimate], ['space', true, 120, 120]);
  // Nothing of hers kept: it is simply open again, exactly as before.
  const plain=G.unownNeed(G.setBuy(base,K,'light',{status:'owned'},D),K,'light',D);
  assert.deepEqual(line(plain,'need:light'), line(base,'need:light'));
  // It never touches what it did not mark.
  assert.equal(G.unownNeed(base,K,'chair',D), base);
});

test('Profits: the founder\'s check (Build 98): $1,200 bills, a $65 facial with $18 consumables', () => {
  const base=G.setSupplyCost(lockedMenu(menu(vision(),{single:65})),K,SINGLE,18), g=guide(base,{answers:A({region:'Rhode Island'})});
  // Her bills set to $1,200 and the facial alone, so the numbers are hers and nothing else's.
  const only=JSON.parse(JSON.stringify(g)), v=only.money.verified.visit.draft||only.money.verified.visit;
  v.treatments=v.treatments.filter(r=>r.id===SINGLE); delete v.mix;
  Object.assign(only.money.board.monthly,{total:1200,estimated:0});
  const at65=G.profits(only,{});
  assert.deepEqual([at65.treatments[0].leaves, at65.breakEvenPerWeek], [47, 6]);
  assert.ok(at65.defaultPerWeek<=40, 'the default fits the 0 to 40 slider');
  const at95=G.profits(only,{edits:{[SINGLE]:{amount:95}}});
  assert.deepEqual([at95.treatments[0].leaves, at95.breakEvenPerWeek, at95.changes], [77, 4, [{id:SINGLE,amount:95}]]);
  // The donut's two parts: fixed bills and projected profit, at 8 a week (the pace this check was written at; Build 174
  // starts on 5, where $1,200 of bills is more than the month brings in and the donut draws only what it covers).
  const at8=G.profits(only,{perWeek:8}), split=Object.fromEntries(at8.split.map(s=>[s.key,s.amount]));
  assert.equal(split.bills, 1200);
  assert.equal(split.profit, at8.profit);
  const at5=Object.fromEntries(at65.split.map(s=>[s.key,s.amount]));
  assert.deepEqual([at65.perWeek, at5.bills < 1200, at5.profit, at65.profit < 0], [5, true, 0, true], 'bills beyond the revenue are not drawn');
});

test('Profits default (Build 174): 5 visits a week, the pace My Menu starts on, whatever her bills or a missing supply cost', () => {
  const base=G.setSupplyCost(lockedMenu(menu(vision(),{single:65})),K,SINGLE,18), g=guide(base,{answers:A({region:'Rhode Island'})});
  const only=JSON.parse(JSON.stringify(g)), v=only.money.verified.visit.draft||only.money.verified.visit;
  v.treatments=v.treatments.filter(r=>r.id===SINGLE); delete v.mix;
  const at=(total,supplies=18)=>{
    const c=JSON.parse(JSON.stringify(only)), row=(c.money.verified.visit.draft||c.money.verified.visit).treatments[0];
    Object.assign(c.money.board.monthly,{total,estimated:0}); row.supplies=supplies; delete (c.money.sourced?.perVisit||{})[SINGLE];
    return G.profits(c,{});
  };
  // Build 171 started on break-even + 2: 8 with $1,200 of bills, 17 with $3,000, and 10 once a supply cost was missing.
  assert.deepEqual([at(1200),at(3000),at(0),at(1200,null)].map(p=>[p.breakEvenPerWeek,p.defaultPerWeek,p.perWeek]),
    [[6,5,5],[15,5,5],[0,5,5],[null,5,5]]);
  assert.equal(G.menuPayback(g,{}).perWeek, G.profits(g,{}).defaultPerWeek, 'Profits and the payback line start on the same pace');
  // Her own expected mix still sets the pace: five visits a month is about one a week.
  const mixed=guide(G.setVisitMix(lockedMenu(menu(vision(),{single:65})),K,FIVE_VISITS),{answers:A({region:'Rhode Island'})});
  assert.deepEqual([G.profits(mixed,{}).even, G.profits(mixed,{}).defaultPerWeek], [false, 1]);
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

test('no lock (Build 154): Money follows her menu as she edits, and a changed price is noted (Build 284)', () => {
  const p=G.setSupplyCost(menu(vision(),{single:65}),K,SINGLE,18);
  const reviewed=G.reviewMoney(p,K,guide(p).money.review.rev,D), before=guide(reviewed).money;
  const open=G.unlockMenu(reviewed,D), g=guide(open).money;
  assert.deepEqual([g.visit.state, g.review.current, g.review.paused], ['ready', true, false], 'unlocking changes nothing');
  assert.deepEqual(g.visit.treatments, before.visit.treatments);
  const first=open.offerings.find(o=>o.id===SINGLE), edited=G.setOffering(open,K,Object.assign({},first,{amount:95}),D), e=guide(edited).money;
  assert.equal(e.visit.treatments.find(r=>r.id===SINGLE).leaves, 77);
  assert.deepEqual([e.review.current, e.review.changed, e.review.stale, e.review.canReview], [false, true, false, true], 'her one review stands; the change is a note');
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

/* Build 103, the device rule (the founder, December 4): a machine she picked in Services is a wish until a treatment on
   her menu uses it; then it is in To open at its listed price, an estimate with its source, under that treatment. */
const HYDRO = 'MMV-001';
const withHydro = (offering) => {
  let p = G.setPreference(vision(), K, 'hydro', { systems: [HYDRO] }, D);
  p = G.unlockMenu(lockedMenu(menu(p, { single: 65 })), D);
  if (offering) p = G.setOffering(p, K, offering, D);
  return G.completeMenu(p, K, D);
};
// Build 250: what Services brings is in Professional skincare, Treatment equipment and For your services.
const servicesGroup = g => ({ lines: g.money.board.setup.groups.filter(x => ['skincare', 'equipment', 'services'].includes(x.key)).flatMap(x => x.lines) });

test('the device rule: picked in Services only, the machine is a wish and To open does not count it', () => {
  const g = guide(withHydro(null)), n = g.shop.needs.find(x => x.id === 'hydro');
  assert.deepEqual([n.state, n.cost.kind, !!n.viaMenu], ['open', 'none', false]);
  assert.ok(!servicesGroup(g).lines.some(l => l.need === 'hydro'));
});

test('the device rule: a treatment of that kind on her menu counts the machine she picked, at its listed price, with its source', () => {
  const g = guide(withHydro({ name: 'Glownar', service: 'skin', kind: 'treatment', approaches: ['device-assisted'], visit: 'trt:hydro', uses: [], minutes: 60, amount: 150, status: 'ready' }));
  const n = g.shop.needs.find(x => x.id === 'hydro'), group = servicesGroup(g), line = group.lines.find(l => l.need === 'hydro');
  const rec = K.catalog.records.find(r => r.id === HYDRO);
  assert.deepEqual([n.state, n.viaMenu, n.cost.kind, n.tier], ['open', true, 'listed', 'essential']);
  assert.equal(line.status, 'estimate');
  assert.equal(line.amount, n.cost.value);
  assert.ok(line.amount > 0 && line.source.url && line.source.checkedOn, 'an estimate always has its source and its day');
  assert.deepEqual([line.item.product, line.item.maker, line.item.pick, line.item.buy], [rec.product, rec.vendor.split(' / ')[0], 'menu', 'one-time']);
  assert.deepEqual(line.neededFor, ['Glownar'], 'needed for the treatment that uses it, not every facial');
  // Treatment equipment (Build 250; it was Services) splits per treatment, then what the service's treatments share; the engine adds each part up.
  const equip = g.money.board.setup.groups.find(x => x.key === 'equipment');
  assert.equal(equip.label, 'Treatment equipment');
  assert.equal(equip.parts[0].label, 'Glownar');
  assert.deepEqual(equip.parts[0].lines, [line.id]);
  assert.equal(equip.parts.reduce((s, p) => s + p.total, 0).toFixed(2), equip.total.toFixed(2));
  assert.equal(equip.chapter.number, '01');
  // It is counted in her opening money like any listed price.
  assert.ok(g.money.lines.some(x => x.id === 'hydro'));
});

test('the device rule: a treatment that names the machine counts it; a quote, an order or "I own this" takes over', () => {
  const named = withHydro({ name: 'Glow Hydro', service: 'skin', kind: 'treatment', approaches: ['device-assisted'], visit: 'trt:hydrating', uses: [HYDRO], minutes: 60, amount: 150, status: 'ready' });
  assert.equal(guide(named).shop.needs.find(x => x.id === 'hydro').viaMenu, true);
  const quoted = G.setBuy(named, K, 'hydro', { product: HYDRO, status: 'quoted', quote: 2100 }, D), q = guide(quoted).shop.needs.find(x => x.id === 'hydro');
  assert.deepEqual([q.viaMenu, q.cost.kind, q.cost.value], [undefined, 'quote', 2100]);
  const owned = guide(G.setBuy(named, K, 'hydro', { status: 'owned' }, D)).money.board.setup;
  assert.ok(owned.groups.find(x => x.key === 'owned').lines.some(l => l.need === 'hydro'));
  // A draft treatment is not on her menu yet.
  const draft = withHydro({ name: 'Glow Hydro', service: 'skin', kind: 'treatment', approaches: ['device-assisted'], visit: 'trt:hydro', uses: [], status: 'draft' });
  assert.notEqual(guide(draft).shop.needs.find(x => x.id === 'hydro').viaMenu, true);
});

test('the device rule: two machines picked and none named is still a choice to make, so nothing is counted', () => {
  let p = G.setPreference(vision(), K, 'hydro', { systems: [HYDRO, 'MMV-002'] }, D);
  p = G.unlockMenu(lockedMenu(menu(p, { single: 65 })), D);
  p = G.completeMenu(G.setOffering(p, K, { name: 'Glownar', service: 'skin', kind: 'treatment', approaches: ['device-assisted'], visit: 'trt:hydro', uses: [], minutes: 60, amount: 150, status: 'ready' }, D), K, D);
  const n = guide(p).shop.needs.find(x => x.id === 'hydro');
  assert.deepEqual([n.viaMenu, n.cost.kind], [undefined, 'none']);
});

test('G.visitPreview (1.8.16, Build 105): one visit she is still pricing, after supplies, from her own figure first', () => {
  const p = menu();
  // No price typed: nothing is suggested.
  assert.deepEqual(G.visitPreview(input(p), { service: 'skin', amount: null, minutes: 60 }), { state: 'no-price', perVisit: null, supplies: null, leaves: null, perHour: null });
  // A facial with no figure of hers: the researched example, labelled as an estimate with its source.
  const est = G.visitPreview(input(p), { service: 'skin', amount: 95, minutes: 60 });
  assert.deepEqual([est.state, est.perVisit, est.supplies.amount, est.supplies.from, est.leaves, est.perHour], ['ready', 95, 10, 'estimate', 85, 85]);
  assert.ok(est.supplies.sourceUrl && est.supplies.checkedOn && est.supplies.label);
  // A family nobody has researched: no number is made up.
  assert.deepEqual(G.visitPreview(input(p), { service: 'micro', amount: 250, minutes: 75 }), { state: 'no-supplies', perVisit: 250, supplies: null, leaves: null, perHour: null });
  // Her own figure for a saved treatment wins, and the hour follows her minutes.
  const own = G.visitPreview(input(G.setSupplyCost(p, K, SINGLE, 14)), { service: 'skin', amount: 80, minutes: 45, offering: SINGLE });
  assert.deepEqual([own.supplies, own.leaves, own.perHour], [{ amount: 14, from: 'yours' }, 66, 88]);
  // Without minutes there is no hourly figure, and a loss is shown as a loss.
  const loss = G.visitPreview(input(p), { service: 'skin', amount: 6 });
  assert.deepEqual([loss.leaves, loss.perHour], [-4, null]);
  // Reading it changes nothing.
  assert.deepEqual(guide(p).money.supplyBasis.byService.skin.amount, 10);
});

test('Profits by treatment: whole patients a week for each treatment add up to the month (1.8.19)', () => {
  let plan = G.setIntent(vision(), K, 'micro', 'open', D);
  plan = G.setOffering(plan, K, { name:'Facial', service:'skin', kind:'treatment', visit:'trt:hydrating', uses:[], minutes:60, amount:95, status:'ready' }, D);
  plan = G.setOffering(plan, K, { name:'Needling', service:'micro', kind:'treatment', uses:[], minutes:30, amount:200, status:'ready' }, D);
  plan = G.setSupplyCost(G.setSupplyCost(lockedMenu(plan), K, SINGLE, 18), K, SERIES, 20);
  const g = guide(plan, {answers:A({role:'np', services:['skin','micro']})}), W = 52 / 12;
  // Shared out by the even mix: 7 a week is 4 and 3 (the largest remainder goes first), and the parts add up.
  const shared = G.profits(g, { perWeek: 7 });
  assert.equal(shared.mixed, false);
  assert.deepEqual(shared.treatments.map(r => r.perWeek), [4, 3]);
  assert.equal(shared.perWeek, 7);
  // Her own split: 2 facials and 5 needling.
  const mine = G.profits(g, { perWeek: 7, perTreatment: { [SINGLE]: 2, [SERIES]: 5 } });
  assert.equal(mine.mixed, true);
  assert.equal(mine.perWeek, 7);
  const [facial, needling] = mine.treatments;
  assert.deepEqual([facial.perWeek, needling.perWeek], [2, 5]);
  assert.equal(facial.revenueMonth, Math.round(2 * W * 95 * 100) / 100);
  assert.equal(needling.leavesMonth, Math.round(5 * W * 180 * 100) / 100);
  assert.equal(needling.hoursPerWeek, 2.5);
  assert.equal(mine.hoursPerWeek, 4.5);
  assert.equal(mine.revenue, Math.round(W * (2 * 95 + 5 * 200) * 100) / 100);
  assert.equal(mine.profit, Math.round((W * (2 * 77 + 5 * 180) - mine.fixedMonthly) * 100) / 100);
  // Break-even follows her split: more needling, fewer patients needed.
  assert.ok(mine.breakEvenPerWeek <= shared.breakEvenPerWeek);
  // A treatment at zero, or a count out of range, brings nothing.
  const one = G.profits(g, { perTreatment: { [SINGLE]: 0, [SERIES]: 99 } });
  assert.deepEqual([one.perWeek, one.revenue, one.profit], [0, 0, -one.fixedMonthly]);
  // Nothing is saved.
  assert.deepEqual(mine.changes, []);
});

test('calendar profits uses actual working dates and keeps partial cost figures explicit', () => {
  const g = guide(costed());
  const options = {month:'2027-03', workdays:[2,4], rates:{
    [SINGLE]:{period:'day',count:2}, [SERIES]:{period:'week',count:2}
  }};
  const result = G.calendarProfits(g,options);
  assert.equal(result.workingDays,9);
  assert.equal(result.visits,27);
  assert.equal(result.sales,18*80+9*90);
  assert.equal(result.supplies,27*15);
  assert.equal(result.profit,result.sales-result.supplies-result.fixed);
  const incomplete = clone(guide(finished()));
  incomplete.money.sourced.perVisit = {};
  const missing = G.calendarProfits(incomplete,options);
  assert.equal(missing.profit,null);
  assert.equal(G.calendarProfits(g,{...options, month:'2028-02',workdays:[2]}).workingDays,5);
});
