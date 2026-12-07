import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,D,guide,menu} from './fixtures/connected-lib.mjs';
test('a callback keeps a task due date, resolves once and keeps reply text on the device',()=>{
 const id='step:space-included';
 let p=G.dateStep(menu(),K,id,D);
 p=G.scheduleCallback(p,K,id,G.addDays(D,1),'Sink question');
 p=G.scheduleCallback(p,K,id,G.addDays(D,2),'Sink question');
 const g=guide(p);
 assert.equal(g.roadmap.callbacks.length,1);
 assert.equal(g.calendar.events.filter(e=>e.kind==='callback').length,1);
 assert.equal(g.roadmap.callbacks[0].due,D);
 assert(!JSON.stringify(G.shareable(p)).includes('Sink question'));
 p=G.logCallbackReply(p,K,id,D,'The landlord covers it');
 p=G.logCallbackReply(p,K,id,D,'The landlord covers it');
 assert.equal(guide(p).roadmap.replyLog.length,1);
 assert.equal(guide(p).roadmap.callbacks.length,0);
 assert(!JSON.stringify(G.shareable(p)).includes('The landlord covers it'));
});
test('a comparison suite does not change Money; a selected per-load estimate needs both inputs',()=>{
 let p=G.setSpace(menu(),'s1',{name:'Suite A',rent:1450,laundry:'included',picked:true});
 p=G.setSpace(p,'s2',{name:'Suite B',rent:1300,laundry:'load',laundryRate:4});
 assert.equal(guide(p).money.expenses['cost:rent'].amount,1450);
 assert.equal(guide(p).money.expenses['cost:laundry'].amount,0);
 p=G.setSpace(p,'s2',{picked:true});assert.equal(guide(p).money.expenses['cost:laundry']?.amount ?? null,null);
 p=G.setSpace(p,'s2',{loadsPerMonth:12});
 assert.equal(guide(p).money.expenses['cost:laundry'].amount,48);
 assert.equal(guide(p).money.expenses['cost:laundry'].evidence,'allowance');
});

test('switching rooms archives only the former suite callback and separates deposit from overhead',()=>{
 let p=G.recordSuiteTerms(menu(),K,'s1',{name:'First suite',picked:true,rent:1200,deposit:550,laundry:'monthly',laundryRate:40},D,'First quote');
 p=G.scheduleCallback(p,K,'step:space-included',D,'Suite A plumbing');
 p=G.scheduleCallback(p,K,'step:sup-apply',D,'Wholesale account');
 p=G.recordSuiteTerms(p,K,'s2',{name:'Second suite',picked:true,rent:990,deposit:300,laundry:'included'},D,'Second quote');
 const g=guide(JSON.parse(JSON.stringify(p)));
 assert.equal(g.money.expenses['cost:location-deposit'].cadence,'once');
 assert.equal(g.money.expenses['cost:location-deposit'].amount,300);
 assert.equal(g.money.expenses['cost:rent'].amount,990);
 assert.equal(g.money.expenses['cost:laundry'].amount,0);
 assert(g.spaces.items.find(s=>s.id==='s1').passedOn);
 assert.deepEqual(g.roadmap.callbacks.map(i=>i.id),['step:sup-apply']);
});
test('a completed submission keeps a timing callback and an unanswered nudge is idempotent',()=>{
 const id='step:sup-apply', next=G.addDays(D,4);
 let p=G.scheduleCallback(menu(),K,id,D,'Check delivery','skin');
 p=G.setStep(p,K,id,true,D);
 p=G.nudgeCallback(p,K,id,D,next);p=G.nudgeCallback(p,K,id,D,next);
 let g=guide(p);
 assert(g.roadmap.callbacks[0].done);
 assert.equal(g.roadmap.callbacks[0].followUp.attempts,1);
 assert.equal(g.calendar.events.find(e=>e.kind==='callback').date,next);
 g=guide(G.deferOpeningService(p,K,'skin',D));
 assert.equal(g.roadmap.callbacks.length,0);
 assert.match(g.roadmap.replyLog.at(-1).answer,/Archived/);
});
test('adding a blade to an opening facial activates waste and blade checks without injection items',()=>{
 let p=G.setTreatmentIntent(menu(),K,'trt:dermaplaning','open',D);
 const g=guide(p);
 assert(g.comply.some(i=>i.id==='comp:waste'));
 assert(g.safety.services.flatMap(s=>s.items).some(i=>i.id==='safe:blade'));
 assert(!g.safety.services.flatMap(s=>s.items).some(i=>i.id==='safe:one-needle'));
 assert(!guide(G.setTreatmentIntent(p,K,'trt:dermaplaning','later',D)).comply.some(i=>i.id==='comp:waste'));
});
