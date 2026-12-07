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
