// Six founders, taken through the real engine from their assessment answers, then changed after the fact.
// Each test checks what she is told (her list, her money, her requirements, her journey) and that a
// change reaches every place that depends on it. Findings and what is still open: docs/engine-register.md.
// Rules for one area alone live in that area's own test file; one-change-everywhere cases in cross-module.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const TODAY = '2026-12-01';

/* Answers exactly as the eight assessment screens save them. */
const A = (more = {}) => ({ blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [], ...more });
const build = (a, p, on = TODAY) => G.build({ answers: a, progress: p, knowledge: K, asOf: on });
const begin = (days = 98) => G.begin({ openingDate: G.addDays(TODAY, days) }, TODAY);
/* She opens with every service she named, and saves her vision. */
const opened = (a, p = begin()) => { for (const s of a.services) if (K.services.some(x => x.id === s)) p = G.setIntent(p, K, s, 'open', TODAY); return G.saveVision(p, K, TODAY); };
const need = (g, id) => g.shop.needs.find(n => n.id === id);
const ids = list => list.map(x => x.id);
const comply = g => ids(g.comply).map(id => id.replace('comp:', ''));
const steps = g => g.areas.flatMap(a => a.steps);
const decision = (g, id) => g.areas.flatMap(a => a.decisions).find(d => d.id === id);
const queueOf = (g, id) => g.shop.queue.order.find(q => g.shop.queue.groups[q].some(r => r.id === id)) || '';

const FOUNDERS = {
  esthetician: A(),
  injector: A({ role: 'np', services: ['inject'] }),
  established: A({ stage: 'preparing', foundation: 'reviewed', location: 'secured', suppliers: 'accounts', digital: ['domain', 'email'] }),
  owner: A({ role: 'np', services: ['skin', 'micro'], microDevice: 'owned', owned: ['chair', 'light', 'stool', 'trolley', 'storage', 'linens'], digital: ['domain', 'email', 'booking', 'website', 'payments'], platform: 'ar' }),
  multiservice: A({ role: 'np', services: ['skin', 'micro', 'inject', 'devices', 'body'], team: 'team' }),
  reaching: A({ services: ['skin', 'micro', 'inject', 'devices'] })
};

/* ---- What must hold for every founder, whatever she chose ---- */

/* Takes her through everything the journey asks: every decision, every purchase to delivery, every step. */
function finish(a, p) {
  for (let round = 0; round < 12; round++) {
    const g = build(a, p); let moved = false;
    for (const area of g.areas) {
      for (const d of area.decisions) if (d.status === 'open') { p = G.choose(p, K, d.id, d.pickId || d.options[0].id, TODAY); moved = true; }
      for (const s of area.steps) {
        if (s.done) continue;
        const stage = s.assist && s.assist.stage;
        if (stage === 'own') p = G.setStep(G.setBuy(p, K, s.assist.need, { status: 'owned' }, TODAY), K, s.id, true, TODAY);
        else if (stage) p = G.setBuy(p, K, s.assist.need, { status: 'received', paid: 100 }, TODAY);
        else p = G.setStep(p, K, s.id, true, TODAY);
        moved = true;
      }
    }
    if (!moved) break;
  }
  return p;
}

for (const [name, a] of Object.entries(FOUNDERS)) {
  test(name + ': her list, her money and her journey agree with each other', () => {
    let p = G.setCapital(opened(a), 12000);
    for (const g of [build(a, begin()), build(a, p), build(a, finish(a, p))]) {
      const needs = ids(g.shop.needs), queued = g.shop.queue.order.flatMap(q => ids(g.shop.queue.groups[q]));
      assert.equal(new Set(needs).size, needs.length, 'nothing is on her list twice');
      assert.deepEqual(queued.slice().sort(), g.shop.needs.filter(n => n.state !== 'dropped').map(n => n.id).sort(), 'every need is in exactly one group of her list');
      assert.equal(new Set(ids(steps(g))).size, steps(g).length, 'no step appears twice');
      assert.equal(new Set(ids(g.comply)).size, g.comply.length, 'no requirement appears twice');
      // Her journey never asks her to buy something her list does not hold.
      for (const s of steps(g)) if (s.assist && s.assist.stage) assert.ok(need(g, s.assist.need), s.id + ' is a purchase step for ' + s.assist.need + ', which is on her list');
      // Money: three kinds kept apart, an unknown never counted, and the remainder is plain arithmetic.
      const m = g.money;
      assert.equal(m.known, Math.round((m.spent + m.quoted + m.planned) * 100) / 100);
      assert.equal(m.left, m.capital === null ? null : Math.round((m.capital - m.known) * 100) / 100);
      for (const n of m.unpriced) assert.equal(n.cost.value, null, n.id + ' has no number while its price is unknown');
      for (const n of g.shop.needs) if (n.cost.kind === 'unknown' || n.cost.kind === 'expired' || n.cost.kind === 'none') assert.equal(n.cost.value, null);
      if (m.complete) assert.ok(g.shop.needs.length > 0 && m.notResearched.length === 0, 'complete is only said of a researched list');
      // Dates: nothing is due after the day she opens.
      for (const s of steps(g)) assert.ok(s.due <= g.openingDate, s.id + ' is not due after opening day');
    }
  });

  test(name + ': every candle can be lit by doing what the journey asks', () => {
    const g = build(a, finish(a, opened(a)));
    assert.deepEqual(g.areas.filter(x => !x.done).map(x => x.id + ': ' + x.steps.filter(s => !s.done && !s.canWait).map(s => s.id).join(',')), []);
    assert.equal(g.next, null);
  });
}

/* ---- 1. A solo esthetician with a limited budget ---- */

test('esthetician: she is asked for what an esthetician needs, and the machines wait', () => {
  const a = FOUNDERS.esthetician, g = build(a, G.setCapital(opened(a), 4000));
  assert.deepEqual(comply(g), ['license', 'pro-liability', 'business-liability', 'business-license', 'establishment']);
  assert.deepEqual([decision(g, 'dec:biz-help').pickId, decision(g, 'dec:booking').pickId], ['cpa', 'gg']);
  assert.ok(!ids(decision(g, 'dec:booking').options).includes('ar'), 'a clinical platform is not put in front of a facials-only esthetician');
  assert.deepEqual(g.shop.needs.filter(n => n.tier === 'essential').map(n => n.id), ['chair', 'skincare']);
  // Three machines she does not need to open: on her list as "can wait", and in no total.
  for (const id of ['hydro', 'facial-eq', 'led']) { assert.equal(queueOf(g, id), 'later'); assert.ok(!ids(g.money.unchosen).includes(id) && !ids(g.money.unchecked).includes(id)); }
  assert.deepEqual([g.money.known, g.money.left, g.money.complete], [0, 4000, false]);
});

test('esthetician: choosing and changing equipment moves one amount, once', () => {
  const a = FOUNDERS.esthetician; let p = G.setCapital(opened(a), 4000);
  p = G.choose(p, K, 'dec:bed', 'manual', TODAY);
  let g = build(a, p);
  assert.deepEqual([need(g, 'chair').state, g.money.planned, g.money.left], ['researching', 479, 3521]);
  p = G.choose(p, K, 'dec:bed', 'electric', TODAY);
  g = build(a, p);
  assert.deepEqual([need(g, 'chair').product.id, g.money.planned, g.money.left], ['MMV-029', 899, 3101], 'the first bed is replaced, not added to');
  // A skincare line with account pricing has no public number: it is unknown, never zero.
  p = G.choose(p, K, 'dec:skincare', 'circadia', TODAY);
  g = build(a, p);
  assert.deepEqual([need(g, 'skincare').cost.kind, need(g, 'skincare').cost.value, g.money.planned], ['unknown', null, 899]);
  assert.ok(ids(g.money.unpriced).includes('skincare') && !g.money.complete);
  // A quote she was given is counted as a quote, and replaces nothing else.
  p = G.setBuy(p, K, 'skincare', { quote: 650 }, TODAY);
  g = build(a, p);
  assert.deepEqual([g.money.quoted, g.money.planned, g.money.known, g.money.left], [650, 899, 1549, 2451]);
});

test('esthetician: less money changes what is left and never hides what she needs', () => {
  const a = FOUNDERS.esthetician; let p = opened(a);
  p = G.choose(p, K, 'dec:bed', 'electric', TODAY);
  const rich = build(a, G.setCapital(p, 4000)), poor = build(a, G.setCapital(p, 300));
  assert.deepEqual([rich.money.left, poor.money.left], [3101, -599]);
  assert.deepEqual(ids(poor.shop.needs), ids(rich.shop.needs));
  assert.deepEqual(poor.shop.queue, rich.shop.queue, 'the engine does not reorder or remove anything because of her budget');
  assert.equal(build(a, G.setCapital(p, '')).money.left, null, 'no amount entered is not the same as zero');
});

test('esthetician: adding microneedling brings its device, supplies and paperwork; removing it takes them and keeps her answers', () => {
  const a = FOUNDERS.esthetician; let p = opened(a);
  const before = build(a, p);
  p = G.setIntent(p, K, 'micro', 'open', TODAY);
  let g = build(a, p);
  // Since library 10 (December 1, 2026) needles also bring a way to dispose of them.
  assert.deepEqual(ids(g.shop.needs).filter(id => !need(before, id)), ['micro-device', 'records', 'sharps-disposal']);
  assert.deepEqual(comply(g).filter(id => !comply(before).includes(id)), ['scope-micro', 'device-training', 'waste', 'privacy']);
  assert.ok(ids(g.vision.implications.consumables).includes('use:micro-kit'));
  assert.deepEqual(ids(steps(g)).filter(id => !ids(steps(before)).includes(id)), ['step:room-device']);
  assert.equal(need(g, 'micro-device').cost.value, null, 'a quote-only device has no number until she has a quote');
  assert.ok(ids(g.money.unchecked).includes('micro-device'));

  p = G.setMenu(p, K, 'micro', 'scope', 'unsure');
  p = G.setComply(p, K, 'comp:scope-micro', 'onfile', '', '');
  p = G.setBuy(p, K, 'micro-device', { product: 'MMV-026', quote: 4100 }, TODAY);
  assert.equal(build(a, p).money.quoted, 4100);
  p = G.setIntent(p, K, 'micro', 'remove', TODAY);
  g = build(a, p);
  assert.deepEqual([need(g, 'micro-device'), need(g, 'records'), g.money.quoted], [undefined, undefined, 0]);
  assert.deepEqual(comply(g), comply(before));
  assert.equal(need(g, 'chair').state, 'open', 'the bed stays: facials still need it');
  assert.ok(!ids(g.vision.implications.consumables).includes('use:micro-kit'));
  // Adding it back asks nothing twice.
  g = build(a, G.setIntent(p, K, 'micro', 'open', TODAY));
  assert.deepEqual([g.menu.items.find(m => m.id === 'micro').scope, need(g, 'micro-device').state, g.money.quoted, g.comply.find(c => c.id === 'comp:scope-micro').status], ['unsure', 'quoted', 4100, 'onfile']);
});

/* ---- 2. A nurse practitioner opening an injectable practice ---- */

test('injector: her requirements are a nurse practitioner\'s, and her stock is bought through accounts that show no price', () => {
  const a = FOUNDERS.injector, g = build(a, G.setCapital(opened(a), 20000));
  assert.deepEqual(comply(g), ['license', 'supervision', 'malpractice', 'business-liability', 'business-license', 'establishment', 'waste', 'privacy']);
  assert.equal(g.comply.find(c => c.id === 'comp:supervision').title, 'Collaboration or supervision rules');
  assert.deepEqual([decision(g, 'dec:biz-help').pickId, decision(g, 'dec:booking').pickId], ['attorney', 'ar']);
  // Researched on December 1, 2026: stock through a professional account, and sharps disposal.
  assert.deepEqual(g.vision.implications.unresearched, []);
  assert.deepEqual(g.shop.needs.map(n => [n.id, n.tier]), [['neurotoxin-stock', 'later'], ['filler-stock', 'later'], ['sharps-disposal', 'recommended']], 'stock waits for her to say which injectables she offers (register E-41)');
  assert.deepEqual([g.money.known, g.money.left, g.money.complete, g.money.notResearched], [0, 20000, false, []]);
  assert.equal(g.vision.implications.money.complete, false);
  // Once she names them, each brings its stock. An account price is never a number, so her budget stays open.
  const t = build(a, G.setCapital(G.setTreatmentIntent(G.setTreatmentIntent(opened(a), K, 'trt:neurotoxin', 'open', TODAY), K, 'trt:filler', 'open', TODAY), 20000));
  assert.deepEqual(t.shop.needs.filter(n => n.group === 'supplies').map(n => [n.id, n.tier, n.products.map(x => x.id + ':' + x.price.kind).join('/')]), [['neurotoxin-stock', 'essential', 'MMV-089:quote'], ['filler-stock', 'essential', ''], ['sharps-disposal', 'recommended', 'MMV-096:cash/MMV-097:cash']]);
  assert.deepEqual([t.money.known, t.money.complete, ids(t.money.unchecked)], [0, false, ['neurotoxin-stock', 'filler-stock']]);
});

test('injector: a choice she makes in her journey reaches her list and her money', () => {
  const a = FOUNDERS.injector; let p = opened(a);
  assert.equal(ids(steps(build(a, p))).some(id => /^step:(sup-terms|sup-order|sup-receive|bed-)/.test(id)), false, 'no purchase steps for skincare or a bed she has not chosen');
  p = G.choose(p, K, 'dec:bed', 'manual', TODAY);
  p = G.choose(p, K, 'dec:booking', 'ar', TODAY);
  const g = build(a, p);
  assert.deepEqual([need(g, 'chair').state, need(g, 'chair').waitsFor, need(g, 'chair').cost.value], ['researching', [], 479]);
  assert.deepEqual([need(g, 'booking').product.id, need(g, 'booking').cost.value, need(g, 'booking').cost.monthly], ['MMV-052', 399, 15]);
  assert.deepEqual([g.money.planned, g.money.monthlyPlan, g.money.complete], [878, 15, false]);
  assert.ok(ids(steps(g)).includes('step:bed-check'), 'and the steps to buy the bed are in her journey');
});

/* ---- 3. An established practitioner moving into her own practice ---- */

test('established: what she told the assessment is not asked again, and is marked as coming from her answers', () => {
  const a = FOUNDERS.established, g = build(a, opened(a));
  assert.deepEqual(g.areas.filter(x => x.done).map(x => x.id), ['business', 'space']);
  assert.deepEqual(['dec:biz-help', 'dec:space-type', 'dec:email', 'dec:skincare'].map(id => decision(g, id).status), ['settled', 'settled', 'settled', 'settled']);
  assert.ok(steps(g).filter(s => s.done).every(s => s.fromAssessment), 'nothing reads as ticked by her');
  assert.equal(need(g, 'email').state, 'owned');
  assert.ok(g.next && g.next.areaId !== 'business' && g.next.areaId !== 'space');
});

/* ---- 4. A founder who already owns equipment and software ---- */

test('owner: nothing she already has is offered to her again', () => {
  const a = FOUNDERS.owner, g = build(a, opened(a));
  const has = ['chair', 'light', 'stool', 'trolley', 'storage', 'linens', 'micro-device', 'booking', 'records', 'email'];
  assert.deepEqual(has.map(id => [need(g, id).state, queueOf(g, id)]), has.map(() => ['owned', 'alreadyHave']));
  assert.ok(has.every(id => need(g, id).fromAnswers));
  assert.deepEqual(ids(g.money.unchosen).concat(ids(g.money.unchecked)), ['skincare', 'sharps-disposal']);
  assert.deepEqual(g.vision.implications.equipment, []);
  assert.deepEqual(g.vision.implications.alreadyHave.length, has.length);
  assert.deepEqual(g.stack.map(s => s.status), ['today', 'today', 'today', 'today', 'today']);
  // Owning the device changes what she buys, not what she must have in place.
  assert.ok(comply(g).includes('device-training') && ids(g.vision.implications.consumables).includes('use:micro-kit'));
  assert.equal(ids(steps(g)).includes('step:room-device'), false, 'no step to get terms for a device she owns');
  assert.equal(decision(g, 'dec:bed'), undefined);
});

test('owner: her own later action outranks the assessment, and a different tool is not assumed to keep records', () => {
  const a = FOUNDERS.owner; let p = opened(a);
  assert.equal(need(build({ ...a, platform: 'square' }, p), 'records').state, 'open', 'Square is not recorded as keeping clinical records');
  assert.equal(need(build({ ...a, microDevice: 'consider' }, p), 'micro-device').state, 'open');
  p = G.setBuy(p, K, 'booking', { product: 'MMV-049' }, TODAY);
  const g = build(a, p);
  // GlossGenius Standard is $28 a month month to month ($24 only when billed annually); corrected December 1, 2026.
  assert.deepEqual([need(g, 'booking').state, need(g, 'booking').fromAnswers, g.money.monthlyPlan], ['researching', false, 28]);
});

test('a tool chosen for one job is not offered again for a job it already does', () => {
  const a = A({ role: 'np', services: ['skin', 'micro'] }); let p = opened(a);
  p = G.choose(p, K, 'dec:booking', 'ar', TODAY);
  let g = build(a, p);
  assert.deepEqual([need(g, 'records').state, need(g, 'records').coveredBy, queueOf(g, 'records')], ['open', 'Aesthetic Record Essentials', 'alreadyHave']);
  assert.ok(!ids(g.money.unchosen).includes('records'));
  assert.equal(g.stack.find(s => s.id === 'clinical records').status, 'covered');
  // A booking tool that keeps no clinical records leaves that job open.
  g = build(a, G.choose(p, K, 'dec:booking', 'gg', TODAY));
  assert.deepEqual([need(g, 'records').coveredBy, queueOf(g, 'records')], ['', 'buyWhenConvenient']);
  assert.ok(ids(g.money.unchosen).includes('records'));
});

/* ---- 5. A multiservice medspa with staff ---- */

test('multiservice: five services make one list, each with its purchasing research and its unknowns left unknown', () => {
  const a = FOUNDERS.multiservice; let p = opened(a);
  let g = build(a, p);
  assert.deepEqual(comply(g), ['license', 'scope-body', 'supervision', 'malpractice', 'business-liability', 'business-license', 'establishment', 'device-training', 'waste', 'privacy']);
  assert.deepEqual(g.vision.implications.unresearched, []);
  assert.deepEqual([g.money.complete, g.money.notResearched.length], [false, 0]);
  assert.equal(decision(g, 'dec:space-type').pickId, 'lease', 'a team points her to a space of her own');
  assert.equal(decision(build({ ...a, team: 'solo' }, p), 'dec:space-type').pickId, 'suite');
  // Moving services to later: each requirement stays while any service she opens with still needs it.
  p = G.setIntent(p, K, 'inject', 'later', TODAY);
  g = build(a, p);
  assert.ok(comply(g).includes('waste') && comply(g).includes('supervision'), 'microneedling still needs both');
  p = G.setIntent(p, K, 'micro', 'later', TODAY);
  g = build(a, p);
  assert.ok(!comply(g).includes('waste') && comply(g).includes('device-training') && comply(g).includes('supervision'), 'laser still needs these two');
  p = G.setIntent(p, K, 'devices', 'later', TODAY);
  g = build(a, p);
  assert.deepEqual(comply(g), ['license', 'scope-body', 'malpractice', 'business-liability', 'business-license', 'establishment', 'privacy']);
  assert.deepEqual([need(g, 'micro-device').state, need(g, 'chair').state], ['waits', 'open']);
});

/* ---- 6. A founder reaching for services that should wait ---- */

test('reaching: the engine says which services to hold, says why, and moves nothing for her', () => {
  const a = FOUNDERS.reaching; let p = begin();
  p = G.setMenu(p, K, 'inject', 'scope', 'no');
  for (const f of ['scope', 'ready']) p = G.setMenu(p, K, 'devices', f, 'yes');
  p = G.setMenu(p, K, 'devices', 'afford', 'no');
  p = G.setMenu(p, K, 'micro', 'scope', 'unsure'); p = G.setMenu(p, K, 'micro', 'ready', 'training'); p = G.setMenu(p, K, 'micro', 'afford', 'yes');
  for (const f of ['scope', 'ready', 'afford']) p = G.setMenu(p, K, 'skin', f, 'yes');
  p = opened(a, p);
  let g = build(a, p);
  const item = id => g.menu.items.find(m => m.id === id);
  assert.deepEqual(['skin', 'inject', 'devices', 'micro'].map(id => item(id).suggest), ['now', 'later', 'later', 'later']);
  assert.deepEqual([item('inject').reason, item('devices').reason, item('micro').reason], ['It is outside what your license covers today.', 'Add it once you can fund what it needs.', 'Open with it once you have checked your scope and finished your training.']);
  assert.ok(g.menu.items.every(m => m.intent === 'open'), 'she said open, so they are open until she changes them');
  assert.deepEqual([item('inject').confirmation, item('skin').confirmation], ['outside', 'reported'], 'researched now, and she said it is outside her license');
  // An esthetician reaching into clinical services is asked to confirm each one.
  assert.ok(['scope-micro', 'scope-inject', 'scope-devices'].every(id => comply(g).includes(id)));
  // She takes the suggestion. What belongs to those services leaves her plan; her answers stay.
  for (const s of ['inject', 'devices', 'micro']) p = G.setIntent(p, K, s, 'later', TODAY);
  g = build(a, p);
  assert.deepEqual(comply(g), ['license', 'pro-liability', 'business-liability', 'business-license', 'establishment']);
  assert.deepEqual([need(g, 'micro-device').state, need(g, 'micro-device').waitsFor], ['waits', ['micro']]);
  assert.deepEqual(['inject', 'devices', 'micro'].map(id => [item(id).scope, item(id).afford]), [['no', ''], ['yes', 'no'], ['unsure', 'yes']]);
});

test('a founder who is not sure of her own license is told the most to confirm, not the least', () => {
  const services = ['micro', 'inject', 'devices'];
  const sure = comply(build(A({ role: 'esthetician', services }), begin())), unsure = comply(build(A({ role: 'unsure', services }), begin())), other = comply(build(A({ role: 'other', services }), begin()));
  for (const id of ['scope-micro-license', 'scope-inject', 'scope-devices', 'pro-liability', 'supervision']) { assert.ok(unsure.includes(id), 'not sure yet: ' + id); assert.ok(other.includes(id), 'planning with a provider: ' + id); }
  // The microneedling question reaches her in words that fit someone who has not named a license (guide 17).
  assert.ok(sure.every(id => unsure.includes(id === 'scope-micro' ? 'scope-micro-license' : id)), 'nothing an esthetician is asked is missing for her');
  assert.ok(!unsure.includes('scope-micro') && !sure.includes('scope-micro-license'), 'and each sees one microneedling question, not two');
  assert.ok(!unsure.includes('malpractice'));
});

test('a number that is only part of the cost is counted, and her money is never called complete because of it', () => {
  // Everything else is hers already, so one bed and one skincare line decide whether her money is complete.
  const a = A({ owned: ['light', 'stool', 'trolley', 'storage', 'linens'], digital: ['email', 'booking'] }); let p = opened(a);
  p = G.choose(p, K, 'dec:bed', 'manual', TODAY);
  p = G.setBuy(G.choose(p, K, 'dec:skincare', 'circadia', TODAY), K, 'skincare', { quote: 500 }, TODAY);
  let g = build(a, p);
  assert.deepEqual([g.money.planned, g.money.quoted, g.money.partial, g.money.complete], [479, 500, [], true], 'a bed at its listed price and a quoted line: complete');
  // The Face Reality record is a training fee; its own page says products are extra.
  g = build(a, G.choose(p, K, 'dec:skincare', 'facereality', TODAY));
  assert.deepEqual([need(g, 'skincare').cost.value, need(g, 'skincare').cost.partial, g.money.planned, ids(g.money.partial), g.money.complete], [800, 'part', 1279, ['skincare'], false]);
  // A lease whose term the research recorded. The first payment is cash now; the 24 payments still to come
  // are reported apart from her cash, so she sees what she is signing for before she signs.
  p = G.setCapital(G.setBuy(G.setTreatmentIntent(p, K, 'trt:hydro', 'open', TODAY), K, 'hydro', { product: 'MMV-014' }, TODAY), 10000, TODAY);
  g = build(a, p);
  assert.deepEqual([need(g, 'hydro').cost.value, need(g, 'hydro').cost.monthly, need(g, 'hydro').cost.partial], [2999, 999, '']);
  assert.deepEqual(need(g, 'hydro').cost.lease, { months: 24, monthly: 999, payments: 23976, total: 26975 });
  assert.deepEqual([g.money.committed, g.money.commitments.map(c => [c.need.id, c.months, c.monthly, c.payments, c.total])], [23976, [['hydro', 24, 999, 23976, 26975]]]);
  assert.equal(g.money.left, 10000 - g.money.known, 'her cash is counted as before: the commitment is beside it, not hidden in it');
  assert.ok(g.money.subscriptions.some(s => s.need.id === 'hydro' && s.monthly === 999), 'and the payment is in her monthly bills');
  assert.deepEqual(ids(g.money.partial), []);
  // The same lease with no term on record: counted at its first payment, never called whole, and no total is invented.
  const K2 = JSON.parse(JSON.stringify(K)); delete K2.catalog.records.find(r => r.id === 'MMV-014').leaseMonths;
  const g2 = G.build({ answers: a, progress: p, knowledge: K2, asOf: TODAY }), h2 = g2.shop.needs.find(n => n.id === 'hydro');
  assert.deepEqual([h2.cost.partial, h2.cost.lease, g2.money.committed, ids(g2.money.partial), g2.money.complete], ['lease', undefined, 0, ['hydro'], false]);
  // A term that is not a whole number of months on a lease is refused when the knowledge is checked.
  const K3 = JSON.parse(JSON.stringify(K)); K3.catalog.records.find(r => r.id === 'MMV-012').leaseMonths = 24;
  assert.match(G.validateKnowledge(K3).errors.join(' '), /MMV-012: leaseMonths/);
  // The same machine at a listed cash price is whole.
  g = build(a, G.setBuy(p, K, 'hydro', { product: 'MMV-012' }, TODAY));
  assert.deepEqual([need(g, 'hydro').cost.partial, g.money.partial, g.money.complete], ['', [], true]);
});

/* ---- Changes after the assessment that reach everywhere ---- */

test('taking every service off her menu brings nothing back from the assessment', () => {
  const a = A({ role: 'np', services: ['skin', 'micro'] }); let p = opened(a);
  p = G.choose(p, K, 'dec:skincare', 'circadia', TODAY);
  p = G.setBuy(p, K, 'light', { product: 'MMV-064', status: 'ordered' }, TODAY);
  p = G.setIntent(p, K, 'micro', 'remove', TODAY);
  p = G.setIntent(p, K, 'skin', 'remove', TODAY);
  const g = build(a, p);
  assert.deepEqual([g.menu.needsServices, g.menu.cleared], [true, true]);
  assert.deepEqual(comply(g), ['license', 'malpractice', 'business-liability', 'business-license', 'establishment', 'privacy'], 'only what a nurse practitioner needs whatever she offers');
  // The one thing she ordered stands, counted, and she is asked to look at it.
  assert.deepEqual(ids(g.shop.needs), ['light']);
  assert.deepEqual([g.money.spent, g.money.planned, g.money.complete], [99, 0, false]);
  assert.match(g.conflicts[0].text, /no longer in your plan\. The order stands/);
  assert.equal(decision(g, 'dec:skincare'), undefined);
  assert.equal(ids(steps(g)).some(id => /sup-terms|room-device/.test(id)), false);
  // Her saved choices were kept, so one tap brings facials back as they were.
  const back = build(a, G.setIntent(p, K, 'skin', 'open', TODAY));
  assert.deepEqual([back.menu.cleared, need(back, 'skincare').state, need(back, 'light').state], [false, 'researching', 'ordered']);
  // A founder who never named a service is a different case: nothing was removed, nothing is assumed.
  const none = build(A({ services: ['unsure'] }), begin());
  assert.deepEqual([none.menu.needsServices, none.menu.cleared, none.shop.needs.length, none.money.complete], [true, false, 0, false]);
});

test('her opening date moves her targets and never invents time she does not have', () => {
  const a = FOUNDERS.esthetician;
  const at = days => build(a, opened(a, begin(days)));
  const near = at(20), far = at(400);
  assert.deepEqual([near.timing.status, far.timing.status], ['tight', 'ok']);
  assert.ok(near.areas.every(x => x.target <= near.openingDate) && far.areas.every(x => x.target <= far.openingDate));
  assert.ok(far.areas.find(x => x.id === 'room').target > near.areas.find(x => x.id === 'room').target);
  const undated = build(a, opened(a, G.begin({}, TODAY)));
  assert.deepEqual([undated.openingAssumed, undated.timing.status, undated.weeksToOpening], [true, 'none', null]);
});

test('her state changes where we send her, and an unlisted state gets a directory, never a guess', () => {
  const a = A({ role: 'np', services: ['skin', 'micro'] }), p = begin();
  const ma = build(a, p), tx = build({ ...a, region: 'Texas' }, p);
  assert.match(ma.board.label, /Massachusetts/);
  assert.ok(ma.official && ma.official.links.length > 0);
  assert.deepEqual([tx.official, tx.board.label], [null, 'Find your nursing board']);
  assert.deepEqual(comply(tx), comply(ma), 'what she must have in place is asked the same way in every state');
});

test('a lease is a field, never a word in its description (register E-22)', () => {
  const lease = K.catalog.records.find(r => r.id === 'MMV-014');
  assert.equal(lease.terms, 'lease');
  assert.equal(G.price(lease).kind, 'lease');
  // "Please call" or "new release" is not a lease: only the field decides.
  const cash = { ...K.catalog.records.find(r => r.id === 'MMV-012'), basis: 'Listed price; please call for a new release date' };
  assert.notEqual(G.price(cash).kind, 'lease');
  // A description that speaks of a lease without the field is refused, so a lease can never pass as a cash price.
  const K4 = JSON.parse(JSON.stringify(K)); K4.catalog.records.find(r => r.id === 'MMV-012').basis = '36-month lease';
  assert.match(G.validateKnowledge(K4).errors.join(' '), /MMV-012: its basis speaks of a lease/);
  const K5 = JSON.parse(JSON.stringify(K)); K5.catalog.records.find(r => r.id === 'MMV-012').terms = 'rent';
  assert.match(G.validateKnowledge(K5).errors.join(' '), /MMV-012: terms must be "lease"/);
  // A lease whose term was not recorded is still a lease, with nothing assumed about the months.
  const open = G.price({ ...lease, leaseMonths: undefined });
  assert.deepEqual([open.kind, open.months, open.payments], ['lease', null, null]);
});

test('which services count as medical lives with the services, not in the engine (register E-22)', () => {
  assert.deepEqual(K.services.filter(s => s.medical).map(s => s.id).sort(), ['devices', 'inject', 'micro']);
});
