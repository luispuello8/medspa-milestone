// Cohesion candidate after Build 253. Uses the real engine and the screen's public action/renderer with a DOM stub.
// Real browser alignment and click-through remain a separate release gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G,K,D,begin,vision,lockedMenu,guide,input,CLEANSER,MASK,SINGLE } from './fixtures/connected-lib.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('public/companion/money-ledger.js');
const documentStub={addEventListener(){},querySelector(){return null},querySelectorAll(){return []}};
function screen(g,code=source){
  let card;
  const ui={G,K,actions:{},esc:String,button:()=>'',host:{canWrite:()=>true,refresh(){},startCard:o=>(card=o,''),startButton:(name,attrs)=>name+' '+attrs},guide:()=>g};
  new Function('window','document','requestAnimationFrame','localStorage',code)({MMConnected:ui,scrollTo(){}},documentStub,()=>{},{getItem:()=>null});
  return {ui,card:()=>card};
}
function show(p){const g=guide(p),s=screen(g);s.ui.serviceStartCard(g,{});return s.card();}
const treatment=(p,patch={})=>G.setOffering(p,K,{name:'Audit facial',service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:hydrating',uses:[CLEANSER],status:'ready',...patch},D);
test('the shared Profits/Binder card distinguishes empty, unpriced, draft and deferred states',()=>{
  const fresh=begin(),selected=vision(fresh),unpriced=treatment(selected);
  for(const p of [fresh,selected])assert.match(show(p).button,/Start a service/);
  assert.match(show(unpriced).button,/Set price and time/);
  const priceOnly=G.setOffering(unpriced,K,{id:SINGLE,amount:125},D);
  assert.match(show(priceOnly).button,/Set visit time/);
  const draft=G.setOffering(unpriced,K,{id:SINGLE,status:'draft',amount:90,minutes:60},D);
  assert.match(show(draft).button,/Finish service/);
  const later=G.setIntent(lockedMenu(),K,'skin','later',D);
  assert.equal(show(later).title,'Choose an opening service');
  assert.match(show(later).button,/data-v="services"/);
});
test('the warning list uses the same verified draft exclusions as the profit calculator',()=>{
  let p=treatment(vision(begin()),{amount:125,minutes:60});
  p=G.setOffering(p,K,{name:'Unpriced facial',service:'skin',kind:'treatment',approaches:['hands-on'],visit:'trt:hydrating',uses:[MASK],status:'ready'},D);
  const g=guide(p),code=source.replace("  function forecastLine(label,value,kind=''){","  ui.auditWaiting=waitingOffers;\n  function forecastLine(label,value,kind=''){");
  assert.equal(G.profits(g,{}).state,'ready');
  assert.ok(screen(g,code).ui.auditWaiting(g).some(o=>o.reason==='unpriced'));
});
test('manual Money vendors use the existing vendor account record',()=>{
  let p=G.syncOpeningInventory(input(lockedMenu()));
  p=G.updateOpeningInventory(input(p),'vision:brand:brand:skin-script',{manual:true,budget:400});
  p=G.updateOpeningInventory(input(p),'custom:line-audit-line',{manual:true,name:'Audit Line',budget:150});
  const ui={G,K,actions:{},esc:String,button:()=>''};
  new Function('window',read('public/companion/today-drawers.js'))({MMConnected:ui});
  assert.ok(ui.supplierNames(guide(p)).includes('Skin Script'));
  assert.ok(ui.supplierNames(guide(p)).includes('Audit Line'));
  p=G.setSupplierAccount(p,K,'brand:skin-script','pending',D,'Skin Script');
  assert.equal(ui.supplierAccount(guide(p),'brand:skin-script'),'pending');
});
test('all Services cards use the same wrapper and separate track for Ember advice',()=>{
  assert.match(read('public/companion/candle-01-views.js'),/return '<div class="mmv-dir">'\+card\+\(lines.has\(s.id\)\?dirLine\(lines.get\(s.id\)\):''\)/);
  assert.match(read('public/companion/candle-01.css'),/grid-template-rows:subgrid/);
});
