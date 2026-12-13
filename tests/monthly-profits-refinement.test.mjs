import test from 'node:test';
import assert from 'node:assert/strict';
import { G } from './fixtures/connected-lib.mjs';
const fixture=(o={})=>({areas:[],parts:{},money:{board:{monthly:{total:o.fixed??1200,missing:o.fixedMissing??0,estimated:0,groups:[{lines:[{amount:o.fixed??1200,status:'mine'}]}]},setup:{total:o.opening??1537,missing:o.openingMissing??0,estimated:0,groups:[{lines:[{amount:o.opening??1537,status:'mine'}]}]}},verified:{visit:{state:'ready',treatments:[{id:'off:1',name:'Facial',serviceId:'skin',visits:1,perVisit:125,minutes:60,supplies:o.missingSupply?null:18}]}},sourced:{perVisit:{}}}});
const project=(o={},count=40)=>G.calendarProfits(fixture(o),{month:'2027-01',workdays:[1,2,3,4,5],rates:{'off:1':{period:'month',count}}});
test('calendar projection uses the same visits for profit, break-even and recovery',()=>{
 const p=project();assert.equal(p.sales,5000);assert.equal(p.supplies,720);assert.equal(p.fixed,1200);assert.equal(p.profit,3080);assert.equal(p.breakEvenVisits,12);assert.equal(p.paybackMonths,.5);assert.equal(p.paybackStatus,'ready');
 assert.equal(project({},20).profit,940);assert.equal(project({},20).paybackMonths,1.64);
});
test('unknown expenses block recovery',()=>{
 assert.equal(project({fixedMissing:1}).paybackStatus,'monthly-bills');assert.equal(project({fixedMissing:1}).paybackMonths,null);assert.equal(project({openingMissing:2}).paybackStatus,'opening-costs');
 assert.equal(project({missingSupply:true}).profit,null);assert.equal(project({missingSupply:true}).breakEvenVisits,null);assert.equal(project({missingSupply:true}).paybackStatus,'visit-cost');
});
test('zero and loss scenarios stay honest',()=>{
 assert.equal(project({},0).profit,-1200);assert.equal(project({},0).paybackMonths,null);assert.equal(project({},0).paybackStatus,'shortfall');assert.equal(project({fixed:0}).breakEvenVisits,0);assert.equal(project({opening:0}).paybackStatus,'no-investment');
});
