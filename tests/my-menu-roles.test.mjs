// Engine 1.7.22, plan format 5 (founder, December 2, 2026): My Vision to My Menu for Ruby, end to end.
// Ruby saves a cleanser, a mask and an enzyme product in Vision, completes Vision, and builds her menu: the same product is
// included in one facial and an optional paid upgrade in another; bundles and packages keep her prices; Done with menu
// locks her offers until Unlock menu. Money never moves: reusing a product is not a purchase, an upgrade is not revenue.
// Every product here is a verified catalog item with a published price (library 13 and later).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const G = require('../public/launch-guide.js');
const K = require('../public/launch-guide-knowledge.js');
const D = '2026-12-02', LATER = G.addDays(D, 2);
const A = { blocker: 'unsure', stage: 'planning', role: 'esthetician', region: 'Massachusetts', services: ['skin', 'micro'], foundation: 'new', location: 'looking', owned: [], suppliers: 'new', digital: [] };
const input = (p, asOf = D) => ({ knowledge: K, asOf, progress: p, answers: A });
const CLEANSER = 'prod:face-reality-ultra-gentle-cleanser', MASK = 'prod:face-reality-hydracalm-mask', ENZYME = 'prod:christina-line-repair-glow-oxygen-peel';
const CLAY = 'prod:face-reality-soothing-clay-mask', LED = 'MMV-020';
const g = (p, asOf) => G.build(input(p, asOf));
const one = (p, id) => g(p).vision.offerings.find(o => o.id === id);
const reopen = p => G.normalize(JSON.parse(JSON.stringify(p)));

// Ruby's Vision: hands-on facials, a cleanser, a mask and an enzyme product; microneedling is on her list but its device is not chosen.
function rubysVision() {
  let p = G.begin({ openingDate: G.addDays(D, 120) }, D);
  p = G.setIntent(p, K, 'skin', 'open', D);
  p = G.setIntent(p, K, 'micro', 'open', D);
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  p = G.collect(p, K, CLEANSER, { state: 'planned' }, D);
  p = G.collect(p, K, MASK, { state: 'planned' }, D);
  p = G.collect(p, K, ENZYME, { state: 'interested' }, D);
  return p;
}
// She completes Vision, takes the Signature Facial suggestion and makes it hers.
function haven() {
  let p = G.saveVision(rubysVision(), K, D, 'know');
  p = G.acceptSuggestion(p, K, 'idea:signature-facial', { name: 'Haven Hydration Facial', uses: [ENZYME], upgrades: [{ use: ENZYME, amount: 20, name: 'enzyme upgrade' }], minutes: 60, amount: 95 }, D);
  return p;
}

test('completing Vision lights Candle 01 with facials alone, while the microneedling device and requirements are still open', () => {
  const before = rubysVision(), p = G.saveVision(before, K, D, 'know'), built = g(p);
  assert.equal(built.vision.saved, true, 'Candle 01: her vision is saved');
  assert.ok(built.shop.needs.some(n => n.id === 'micro-device' && n.state !== 'owned'), 'her microneedling device still needs research, and that does not hold Vision back');
  assert.deepEqual(built.vision.myMenu, { completed: false, completedOn: '', canComplete: false, locked: false }, 'My Menu is open and not done; nothing to complete before a facial exists');
  assert.equal(p.v, 3, 'nothing of format 5 yet');
});

test('Ruby: Signature Facial is suggested from her picks, and once she saves it as Haven Hydration Facial the suggestion retires', () => {
  const vis = G.saveVision(rubysVision(), K, D, 'know');
  const sig = G.suggestions(input(vis), { service: 'skin' }).find(s => s.id === 'idea:signature-facial');
  assert.deepEqual([sig.accepted, sig.uses.map(u => u.id)], [null, [CLEANSER, MASK]], 'suggested because she saved a cleanser and a mask');
  const p = haven();
  assert.deepEqual(p.offerings, [{ id: 'off:1', service: 'skin', kind: 'treatment', on: D, name: 'Haven Hydration Facial', approaches: ['hands-on'], visit: 'trt:signature',
    uses: [CLEANSER, MASK, ENZYME], upgrades: [{ use: ENZYME, amount: 20, name: 'enzyme upgrade' }], minutes: 60, amount: 95, status: 'draft' }], 'exactly what is saved');
  assert.equal(p.v, 5, 'an optional upgrade is format 5');
  assert.equal(G.suggestions(input(p), { service: 'skin' }).find(s => s.id === 'idea:signature-facial').accepted, 'off:1', 'retired although she renamed it');
  assert.equal(JSON.stringify(G.acceptSuggestion(p, K, 'idea:signature-facial', null, D)), JSON.stringify(G.normalize(p)), 'taking it again creates nothing');
});

test('her products come back in her order, included apart from optional, and the same after she reopens the plan', () => {
  const p = haven(), o = one(reopen(p), 'off:1');
  assert.deepEqual(o.uses.map(u => [u.id, u.role, u.upgrade]), [[CLEANSER, 'included', null], [MASK, 'included', null], [ENZYME, 'optional', { amount: 20, name: 'enzyme upgrade' }]]);
  assert.deepEqual(o.uses.map(u => [u.name, u.brand, u.category]), [['Ultra Gentle Gel Cleanser', 'brand:face-reality', 'cleanser'], ['HydraCalm Mask', 'brand:face-reality', 'mask'], ['Line Repair Glow Oxygen Peel', 'brand:christina', 'exfoliant']]);
  assert.equal(o.amount, 95, 'the base price is hers and the upgrade does not change it');
  assert.deepEqual(reopen(p), G.normalize(p), 'saving and reopening is the same plan');
  // She reorders: the enzyme first. The order holds, and its upgrade price stays with it.
  const q = G.setOffering(p, K, { id: 'off:1', uses: [ENZYME, CLEANSER, MASK] }, D);
  assert.deepEqual(one(reopen(q), 'off:1').uses.map(u => [u.id, u.role]), [[ENZYME, 'optional'], [CLEANSER, 'included'], [MASK, 'included']]);
  assert.deepEqual(q.offerings[0].upgrades, [{ use: ENZYME, amount: 20, name: 'enzyme upgrade' }]);
});

test('her client preview: the facial line, the optional upgrade under it, the base price unchanged', () => {
  const pv = G.menuPreview(input(haven()), { service: 'skin' });
  assert.deepEqual(pv.groups.map(x => x.title), ['Core services']);
  const item = pv.groups[0].items[0];
  assert.equal(item.text, 'Haven Hydration Facial · 60 min · $95');
  assert.deepEqual(item.upgrades.map(u => u.text), ['Optional enzyme upgrade +$20']);
  assert.equal(item.amount, 95);
});

test('the same enzyme is included in her second facial: role and upgrade price belong to each service, and both use the one product she saved', () => {
  let p = haven();
  p = G.setOffering(p, K, { name: 'Bright Reset Facial', service: 'skin', kind: 'treatment', visit: 'trt:signature', uses: [ENZYME, CLEANSER], minutes: 75, amount: 120 }, D);
  assert.deepEqual([one(p, 'off:1').uses.find(u => u.id === ENZYME).role, one(p, 'off:2').uses.find(u => u.id === ENZYME).role], ['optional', 'included']);
  assert.deepEqual(G.dependents(input(p), ENZYME).map(d => d.id), ['off:1', 'off:2']);
  assert.deepEqual(g(p).vision.collection.byService.skin.items.find(i => i.id === ENZYME).usedBy, ['off:1', 'off:2']);
  assert.deepEqual(Object.keys(p.collect).filter(id => id === ENZYME), [ENZYME], 'one product in her Vision, not a copy per facial');
  const pv = G.menuPreview(input(p)).groups[0].items;
  assert.deepEqual(pv.map(i => [i.text, i.upgrades.map(u => u.text)]), [['Haven Hydration Facial · 60 min · $95', ['Optional enzyme upgrade +$20']], ['Bright Reset Facial · 75 min · $120', []]]);
});

test('an upgrade price she has not set stays unset', () => {
  let p = haven();
  p = G.setOffering(p, K, { name: 'Bright Reset Facial', service: 'skin', kind: 'treatment', uses: [CLEANSER], amount: 120 }, D);
  p = G.useInOffering(p, K, 'off:2', MASK, { optional: true }, D);
  assert.deepEqual(p.offerings[1].upgrades, [{ use: MASK }], 'no amount saved');
  const u = one(p, 'off:2').uses.find(x => x.id === MASK);
  assert.deepEqual([u.role, u.upgrade], ['optional', { amount: null, name: '' }]);
  assert.equal(G.menuPreview(input(p)).groups[0].items[1].upgrades[0].text, 'Optional HydraCalm Mask', 'no price is shown, and none is made up');
});

test('removing a product from one facial leaves it in Vision and in her other facial, and she can add it back', () => {
  let p = haven();
  p = G.setOffering(p, K, { name: 'Bright Reset Facial', service: 'skin', kind: 'treatment', uses: [ENZYME, MASK], amount: 120 }, D);
  p = G.setOffering(p, K, { id: 'off:1', uses: [CLEANSER, ENZYME] }, LATER);
  assert.deepEqual(p.offerings[0].uses, [CLEANSER, ENZYME]);
  assert.deepEqual(p.offerings[0].upgrades, [{ use: ENZYME, amount: 20, name: 'enzyme upgrade' }], 'the enzyme keeps its upgrade price');
  assert.equal(G.collectState(p, MASK).state, 'planned', 'the mask is still in her Vision');
  assert.deepEqual(p.offerings[1].uses, [ENZYME, MASK], 'her other facial still uses it');
  assert.equal(one(p, 'off:1').missing, false, 'taking it out is not a missing reference');
  p = G.useInOffering(p, K, 'off:1', MASK, {}, LATER);
  assert.deepEqual(one(p, 'off:1').uses.map(u => [u.id, u.role]), [[CLEANSER, 'included'], [ENZYME, 'optional'], [MASK, 'included']], 'added back, included, at the end of her order');
});

test('quick add from the menu editor: the same catalog item as the Vision browser, saved to Vision, used in the facial; a machine is weighed, never bought', () => {
  let p = haven();
  const before = g(p).money;
  const shelf = G.discover(input(p), { service: 'skin', approaches: ['hands-on'], category: 'mask' }).items.find(i => i.id === CLAY);
  assert.ok(shelf && shelf.collected === false && shelf.usedBy.length === 0, 'the editor browses the same shelf');
  p = G.useInOffering(p, K, 'off:1', CLAY, {}, D);
  assert.equal(G.collectState(p, CLAY).state, 'interested', 'saved to her Vision first');
  const used = one(p, 'off:1').uses.find(u => u.id === CLAY), again = G.discover(input(p), { service: 'skin', category: 'mask' }).items.find(i => i.id === CLAY);
  assert.deepEqual([used.id, used.name, used.brand, used.brandName, used.image], [again.id, again.name, again.brand, again.brandName, again.image], 'the same identity everywhere');
  assert.deepEqual(again.usedBy, ['off:1']);
  p = G.useInOffering(p, K, 'off:1', LED, { optional: true, amount: 25, name: 'LED add-on' }, D);
  assert.ok(p.compare.led && p.compare.led[LED], 'the LED device is on her comparison, not chosen or bought');
  const led = one(p, 'off:1').uses.find(u => u.id === LED), browse = G.discover(input(p), { service: 'skin', approaches: ['device-assisted'] }).items.find(i => i.id === LED);
  assert.deepEqual([led.kind, led.role, led.upgrade.amount, led.brand], ['system', 'optional', 25, browse.brand]);
  assert.deepEqual(g(p).money, before, 'her opening budget has not moved');
});

test('bundles and packages keep her prices; removing what they reference keeps the reference and flags it', () => {
  let p = haven();
  assert.equal(JSON.stringify(G.setOffering(p, K, { name: 'Just the facial', service: 'skin', kind: 'bundle', includes: [{ offering: 'off:1' }] }, D)), JSON.stringify(G.normalize(p)), 'a bundle needs something beside the treatment');
  p = G.setOffering(p, K, { name: 'Haven + Enzyme', service: 'skin', kind: 'bundle', includes: [{ offering: 'off:1', with: [ENZYME] }], amount: 110 }, D);
  p = G.setOffering(p, K, { name: 'Haven Series', service: 'skin', kind: 'package', includes: [{ offering: 'off:1', qty: 3 }], amount: 255 }, D);
  assert.deepEqual(p.offerings.slice(1).map(o => [o.id, o.kind, o.includes, o.amount]), [['off:2', 'bundle', [{ offering: 'off:1', qty: 1, with: [ENZYME] }], 110], ['off:3', 'package', [{ offering: 'off:1', qty: 3 }], 255]]);
  const pv = G.menuPreview(input(p));
  assert.deepEqual(pv.groups.map(x => [x.title, x.items.map(i => i.text)]), [['Core services', ['Haven Hydration Facial · 60 min · $95']], ['Bundles', ['Haven + Enzyme · $110']], ['Packages', ['Haven Series · $255']]]);
  assert.deepEqual(pv.groups[1].items[0].parts.map(x => x.text), ['Haven Hydration Facial with Line Repair Glow Oxygen Peel']);
  assert.deepEqual(pv.groups[2].items[0].parts.map(x => x.text), ['Haven Hydration Facial × 3']);
  // She stops offering the enzyme as an upgrade on the facial: the bundle keeps it and says so.
  p = G.setOffering(p, K, { id: 'off:1', upgrades: [] }, LATER);
  const b = one(p, 'off:2');
  assert.deepEqual([b.amount, b.missing, b.includes[0].with], [110, true, [{ id: ENZYME, name: 'Line Repair Glow Oxygen Peel', missing: true }]]);
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'bundle-unresolved:off:2'));
  // She removes the facial: both keep the reference and are flagged; her prices stand.
  p = G.removeOffering(p, 'off:1', LATER);
  assert.deepEqual([one(p, 'off:2').missing, one(p, 'off:3').missing, one(p, 'off:2').amount, one(p, 'off:3').amount], [true, true, 110, 255]);
  assert.deepEqual(g(p, LATER).vision.menuCounts.bundlesUnresolved, 1);
  assert.ok(G.attention(input(p, LATER)).some(x => x.id === 'package-unresolved:off:3'));
});

test('money: reusing a product adds no opening purchase, and an optional upgrade adds no revenue', () => {
  const vis = G.saveVision(rubysVision(), K, D, 'know'), p = haven();
  // Her budget: everything in Money except what her menu is for (what a visit earns, and her review of those numbers).
  const budget = m => ({ ...m, verified:{...m.verified,visit:null}, visit: null, review: null });
  assert.deepEqual(budget(g(p).money), budget(g(vis).money), 'building her menu leaves her budget where Vision left it');
  assert.deepEqual(G.scenario(input(p), { visits: { 'off:1': 10 } }), { monthly: 950, lines: [{ offering: 'off:1', label: 'Haven Hydration Facial', amount: 95, visits: 10, revenue: 950 }], unpriced: [] }, 'ten facials at $95; the $20 upgrade is not assumed');
});

test('Done with menu is a later, explicit step: it locks her offers until Unlock menu', () => {
  assert.equal(JSON.stringify(G.completeMenu(rubysVision(), K, D)), JSON.stringify(G.normalize(rubysVision())), 'not before her vision is saved and a facial exists');
  let p = G.completeMenu(haven(), K, LATER);
  assert.deepEqual(g(p).vision.myMenu, { completed: true, completedOn: LATER, canComplete: false, locked: true });
  assert.equal(p.v, 5);
  assert.equal(JSON.stringify(G.setOffering(p, K, { id: 'off:1', amount: 99 }, LATER)), JSON.stringify(G.normalize(p)), 'locked: no edit');
  assert.equal(JSON.stringify(G.removeOffering(p, 'off:1', LATER)), JSON.stringify(G.normalize(p)));
  assert.equal(JSON.stringify(G.useInOffering(p, K, 'off:1', CLAY, {}, LATER)), JSON.stringify(G.normalize(p)));
  assert.equal(G.collect(p, K, CLAY, { state: 'interested' }, LATER).collect[CLAY].state, 'interested', 'her Vision stays open');
  assert.equal(G.menuPreview(input(p)).completed, true);
  p = G.unlockMenu(p, LATER);
  assert.equal(g(p).vision.myMenu.completed, false);
  assert.equal(G.setOffering(p, K, { id: 'off:1', amount: 99 }, LATER).offerings[0].amount, 99, 'unlocked: she can edit again');
});

test('format 5 is protected and private: an older plan reads as before, a newer one is untouched, her names stay out of the shared copy', () => {
  const p = haven();
  const future = Object.assign(JSON.parse(JSON.stringify(p)), { v: G.FORMAT + 1, memberships: [] });
  assert.equal(JSON.stringify(G.setOffering(future, K, { id: 'off:1', amount: 1 }, D)), JSON.stringify(future));
  assert.equal(JSON.stringify(G.completeMenu(future, K, D)), JSON.stringify(future));
  const shared = G.shareable(p);
  assert.deepEqual([shared.offerings[0].name, shared.offerings[0].upgrades], [undefined, [{ use: ENZYME, amount: 20 }]], 'her facial and upgrade names are private; the price is not a name');
  const v4 = G.setOffering(G.saveVision(rubysVision(), K, D), K, { name: 'Plain', service: 'skin', kind: 'treatment', uses: [CLEANSER] }, D);
  assert.equal(v4.v, 4, 'an offering without upgrades is still format 4: an engine of format 4 reads it whole');
});

test('Vision progress counts one real choice per service, including For later', () => {
  let p = G.setIntent(null, K, 'inject', 'later', D);
  const result = () => g(p).vision.buildProgress;
  assert.deepEqual(result(), {total:3, complete:0, next:'skin', ready:false, facial:null});
  for (const id of [CLEANSER, MASK]) p = G.collect(p, K, id, {service:'skin',state:'interested'}, D);
  assert.deepEqual(result(), {total:3, complete:1, next:'micro', ready:false, facial:null});
  assert.equal(g(p).vision.services.find(s => s.id === 'skin').personalized, true);
  assert.equal(g(p).vision.services.find(s => s.id === 'inject').personalized, false);
  p = G.collect(p, K, 'my:', {service:'micro',name:'My device',state:'planned'}, D);
  p = G.collect(p, K, 'my:', {service:'inject',name:'My selected product',state:'later'}, D);
  assert.deepEqual(result(), {total:3, complete:3, next:'', ready:true, facial:null});
  assert.equal(g(p).vision.services.find(s => s.id === 'inject').personalized, true);
  assert.equal(g(p).vision.services.find(s=>s.id==='inject').intent,'later');
  p = G.collect(p,K,'my:1',null,D);
  assert.deepEqual(result(), {total:3, complete:2, next:'micro', ready:false, facial:null});
});

test('Vision progress counts a chosen maker, and a kind she kept where there is nothing to choose', () => {
  const progress = p => g(p).vision.buildProgress, makerOf = (p, key) => g(p).vision.preferences.find(x => x.key === key).brands[0].id;
  let p = G.setIntent(G.setIntent(G.setIntent(null, K, 'skin', 'remove', D), K, 'micro', 'remove', D), K, 'peels', 'open', D);
  assert.deepEqual(progress(p), {total:1, complete:0, next:'peels', ready:false, facial:null}, 'a service with nothing chosen is still pending');
  p = G.setPreference(p, K, 'peels', {brands:[makerOf(p, 'peel-stock')]}, D);
  assert.deepEqual(progress(p), {total:1, complete:1, next:'', ready:true, facial:null}, 'peels are chosen by maker; that is her choice');
  p = G.setTreatmentIntent(p, K, 'trt:neurotoxin', 'later', D);
  assert.equal(progress(p).next, 'inject', 'a kind that has makers to choose from still waits for one');
  p = G.setPreference(p, K, 'trt:neurotoxin', {brands:[makerOf(p, 'neurotoxin-stock')]}, D);
  assert.equal(progress(p).ready, true, 'a maker chosen for a kind of treatment counts, For later included');
  p = G.setTreatmentIntent(G.setTreatmentIntent(p, K, 'trt:neurotoxin', 'remove', D), K, 'trt:filler', 'open', D);
  assert.equal(progress(p).ready, true, 'dermal filler has nothing verified to choose, so keeping it is the choice');
  p = G.setTreatmentIntent(G.setTreatmentIntent(p, K, 'trt:filler', 'remove', D), K, 'trt:ipl', 'open', D);
  assert.equal(progress(p).next, 'devices', 'a kind with machines to choose from still waits for one');
});

test('Facials are complete when her way of working is covered: skincare, a machine, or one of each', () => {
  const need = p => [g(p).vision.buildProgress.next, g(p).vision.buildNeed];
  const machine = g(null).vision.preferences.find(x => x.key === 'hydro'), HYDRO = machine.brands[0].systems[0].id;
  let p = G.setIntent(G.setApproaches(null, K, 'skin', ['hands-on', 'device-assisted'], D), K, 'micro', 'remove', D);
  assert.deepEqual(need(p), ['skin', 'skincare'], 'hybrid starts with skincare');
  const steps = q => { const b = g(q).vision.buildProgress; return [b.complete, b.total, b.facial]; };
  const others = steps(p)[1] - 2;
  assert.deepEqual(steps(p), [0, others + 2, {skincare:false, equipment:false}], 'a hybrid facial counts as two steps');
  p = G.collect(p, K, CLEANSER, {service:'skin',state:'interested'}, D);
  assert.deepEqual(need(p), ['skin', 'equipment'], 'hybrid with skincare still needs a machine');
  assert.deepEqual(steps(p), [1, others + 2, {skincare:true, equipment:false}], 'her skincare moves the count');
  p = G.setCandidate(p, K, machine.need, HYDRO, {}, D);
  assert.deepEqual(need(p), ['', ''], 'hybrid with one of each is complete');
  assert.deepEqual(steps(p).slice(0, 1), [2], 'both halves are counted');
  assert.equal(g(G.setApproaches(p, K, 'skin', ['hands-on'], D)).vision.buildProgress.facial, null, 'one way of working is one step');
  p = G.setApproaches(G.collect(p, K, CLEANSER, null, D), K, 'skin', ['device-assisted'], D);
  assert.deepEqual(need(p), ['', ''], 'device-assisted needs only the machine');
  p = G.setApproaches(p, K, 'skin', ['hands-on'], D);
  assert.deepEqual(need(p), ['skin', 'skincare'], 'hands-on needs skincare; a machine alone does not cover it');
});

test('planning profile survives a shareable round trip and preserves original answers and picks', () => {
  let p=G.collect(null,K,MASK,{service:'skin',state:'interested'},D);
  p=G.setPlanningProfile(p,'np','solo');
  assert.equal(A.role,'esthetician');
  assert.deepEqual(g(G.shareable(p)).profile,{role:'np',team:'solo'});
  assert.equal(g(p).roleWord,'nurse practitioner');
  assert.deepEqual(G.setPlanningProfile(p,'bad','solo'),p);
  assert.equal(g(p).vision.collection.byService.skin.items[0].id,MASK);
});

test('optional add-ons default to compatible saved items and keep other services separate', () => {
  let p = G.collect(null,K,CLEANSER,{service:'skin',state:'interested'},D);
  p = G.collect(p,K,MASK,{service:'skin',state:'interested'},D);
  assert.deepEqual(G.addOnOptions(input(p),{service:'skin'}).map(i=>i.id),[MASK]);
  assert.deepEqual(G.addOnOptions(input(p),{service:'micro'}),[]);
  assert.ok(G.addOnOptions(input(p),{service:'skin',discover:true}).some(i=>i.id===MASK));
});

test('an owned or deferred microneedling pen resolves the device question without placing an order', () => {
  const start = G.setIntent(G.setIntent(null,K,'skin','remove',D),K,'micro','open',D);
  const skipped = G.setPreference(start,K,'micro',{later:true},D);
  assert.equal(g(skipped).vision.deferredPen,true);
  assert.equal(g(skipped).vision.buildProgress.ready,true);
  assert.deepEqual(g(skipped).money,g(start).money);
  const reopened = G.setPreference(skipped,K,'micro',{later:false},D);
  assert.equal(g(reopened).vision.buildProgress.ready,false);
  const owned = G.setPreference(reopened,K,'micro',{owned:true,other:'My current pen'},D);
  assert.equal(g(owned).vision.buildProgress.ready,true);
  assert.equal(g(owned).vision.deferredPen,false);
  assert.equal(g(owned).shop.needs.find(row=>row.id==='micro-device').state,'owned');
});

test('saved vision uses the active license and exact picks, including considering', () => {
  let p=G.setIntent(rubysVision(),K,'micro','considering',D);
  p=G.setCandidate(p,K,'micro-device','MMV-026',{},D);
  const snapshot=g(p).vision.reviewSnapshot;
  assert.deepEqual(snapshot.flags.map(f=>f.id),['micro']);
  assert.deepEqual(snapshot.flags[0].devices.map(d=>d.id),['MMV-026']);
  assert.equal(snapshot.products,3);
  assert.equal(snapshot.devices,1);
  assert.equal(g(G.setPlanningProfile(p,'np','solo')).vision.reviewSnapshot.flags.length,0);
});

test('locked treatment rates use visit minutes and exclude later services from opening rates', () => {
  let p=G.setOffering(haven(),K,{id:'off:1',minutes:45,amount:65,status:'ready'},D);
  assert.deepEqual(g(p).vision.lockedRates,[]);
  const locked=G.completeMenu(p,K,D);
  assert.deepEqual(g(locked).vision.lockedRates.map(r=>[r.amount,r.minutes,r.hourly]),[[65,45,86.67]]);
  p=G.setIntent(locked,K,'skin','later',D);
  assert.deepEqual(g(p).vision.lockedRates,[]);
});

test('vision completion is explicit, durable and independent of the menu lock', () => {
  assert.equal(g(G.completeServiceVision(input(null),'know')).vision.completionMode,'draft');
  let p=G.setPreference(rubysVision(),K,'micro',{later:true},D);
  p=G.saveVision(p,K,D,'know');
  assert.equal(g(p).vision.completionMode,'draft');
  const locked=G.completeServiceVision(input(p),'know');
  assert.equal(g(G.shareable(locked)).vision.completionMode,'locked');
  assert.equal(g(locked).vision.myMenu.locked,false);
  assert.deepEqual(G.completeServiceVision(input(locked),'know'),locked);
  const opened=G.unlockServiceVision(locked);
  assert.equal(g(opened).vision.completionMode,'editing');
  assert.equal(g(opened).vision.saved,true);
  assert.deepEqual(g(opened).vision.collection,g(locked).vision.collection);
  assert.equal(g(G.completeServiceVision(input(opened),'know')).vision.completionMode,'locked');
});

test('a series keeps its inputs, enhancement settings and individual refill estimates after reopening', () => {
  let p=G.setOffering(haven(),K,{id:'off:1',seriesVisits:3,amount:80,status:'ready',sharedExtras:false,customExtras:[{name:'Private label',amount:35,minutes:15}],upgrades:[{use:ENZYME,minutes:10,amount:15}]},D);
  assert.equal(p.v,7);
  assert.deepEqual(reopen(p),p);
  assert.equal(one(p,'off:1').seriesAmount,240);
  assert.equal(one(p,'off:1').uses.find(u=>u.id===ENZYME).upgrade.minutes,10);
  assert.equal(one(p,'off:1').sharedExtras,false);
  assert.equal(JSON.stringify(G.shareable(p)).includes('Private label'),false);
  assert.equal(G.shareable(p).offerings[0].customExtras[0].amount,35);
  p=G.completeMenu(p,K,D);
  assert.equal(G.scenario(input(p),{visits:{'off:1':2}}).monthly,480);
  const rows=G.refillForecast(g(p).vision,{'off:1':2},{[CLEANSER]:4},{[ENZYME]:3});
  assert.deepEqual(rows.map(r=>[r.id,r.uses,r.units]),[[CLEANSER,6,2],[MASK,6,null],[ENZYME,3,null]]);
  assert.deepEqual(G.setOffering(p,K,{id:'off:1',seriesVisits:2},D),p);
  assert.equal(G.refillForecast(g(G.setIntent(p,K,'skin','later',D)).vision,{'off:1':3},{},{}).length,0);
  assert.equal(G.scenario(input(G.setIntent(p,K,'skin','later',D)),{visits:{'off:1':3}}).monthly,0);
});
