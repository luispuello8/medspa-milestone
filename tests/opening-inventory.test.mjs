import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,D,input,guide,lockedMenu,CLEANSER,MASK} from './fixtures/connected-lib.mjs';
import '../public/launch-pdf.js';
import pdf from '../public/blueprint-pdf.js';
import {domainRows} from '../server/practice-store.mjs';

const sync=p=>G.syncOpeningInventory(input(p));
const edit=(p,id,patch)=>G.updateOpeningInventory(input(p),id,patch);
const summary=g=>G.selectInventorySummary(g);
const moneyLines=g=>g.money.board.setup.groups.flatMap(group=>group.lines);
const bed='preset:gear_bed';

test('opening sync is idempotent across two services, a dismissed preset and deferred purchases',()=>{
  const device={sourceRefId:'vision:device_glownar',name:'Glownar Hydro Machine',group:'gear'};
  const vision={openingProducts:[],openingDevices:[device,device]};
  const first=G.reconcileInventory({vision,dismissed_preset_ids:['preset:gear_steamer']});
  assert.equal(Object.keys(first.records).length,10);   // Build 126: ten gear rows (lighting and storage joined), less the dismissed steamer, plus the device
  assert.deepEqual(G.reconcileInventory({...first,vision}),first);
  assert.equal(G.reconcileInventory({...first,vision:{}}).records[device.sourceRefId],undefined);
  first.records[device.sourceRefId].whereStatus='ordered';
  assert.equal(G.reconcileInventory({...first,vision:{}}).records[device.sourceRefId].whereStatus,'ordered');
  let p=edit(sync(lockedMenu()),'preset:gear_steamer',{remove:true});
  p=sync(JSON.parse(JSON.stringify(p)));
  assert.ok(!p.ext.inventory.records['preset:gear_steamer']);
  assert.ok(p.ext.inventory.records['vision:'+MASK]);
  p=sync(G.collect(p,K,MASK,{state:'later'},D));
  assert.ok(!p.ext.inventory.records['vision:'+MASK]);
});

test('bed variant and a custom purchase raise the same Money ledger by exactly $964',()=>{
  let p=edit(sync(lockedMenu()),bed,{owned:true,whereStatus:'at_home'});
  const base=guide(p).money.board.setup.total;
  p=edit(p,bed,{owned:false,variant:'hydraulic',whereStatus:'still_need'});
  assert.equal(guide(p).money.board.setup.total-base,749);
  p=edit(p,bed,{owned:false,variant:'mechanical',whereStatus:'still_need'});
  p=edit(p,'custom:lamp',{name:'Reading light',group:'gear',confirmedPrice:65,whereStatus:'still_need'});
  const g=guide(p),lines=moneyLines(g).filter(l=>l.sourceKind==='inventory_item');
  assert.equal(g.money.board.setup.total-base,964);
  // Every row on her list has one Money line, except a product inside its brand's opening order (Build 250), which the order
  // counts. The orders are not on her list; the summary gives them in `orders`, one Money line each.
  assert.equal(new Set(lines.map(l=>l.sourceEntityId)).size,summary(g).items.concat(summary(g).orders).filter(i=>!i.covered).length);
  assert.equal(lines.find(l=>l.sourceEntityId===bed).status,'estimate');
  assert.equal(lines.find(l=>l.sourceEntityId==='custom:lamp').status,'mine');
  assert.equal(domainRows(g).ledger_items.filter(row=>row.at(-1)===bed).length,1);
});

test('ordering opening backbar and receiving the first delivery complete the linked tasks once',()=>{
  let p=sync(lockedMenu());
  for(const item of summary(guide(p)).groups[1].items)p=edit(p,item.id,{whereStatus:'ordered',eta:D});
  const id='custom:circadia';
  p=edit(p,id,{name:'Circadia cleanser',group:'products',whereStatus:'arriving_today'});
  const receive='step:sup-receive', task=(g,id)=>g.roadmap.items.find(x=>x.id===id);
  p=G.scheduleCallback(p,K,receive,D,'Track the delivery');
  assert.ok(guide(p).roadmap.callbacks.some(c=>c.id===receive));
  assert.ok(task(guide(p),'step:sup-order').done);
  p=edit(p,id,{whereStatus:'in_suite',expiryYm:'2028-08'});
  assert.equal(p.ext.inventory.records[id].expiryYm,'2028-08');
  assert.ok(task(guide(p),receive).done);
  assert.ok(!guide(p).roadmap.callbacks.some(c=>c.id===receive));
  p=edit(p,id,{whereStatus:'in_suite'});
  assert.equal(p.ext.roadmap.replyLog.filter(e=>e.answer.includes('Circadia cleanser')).length,1);
});

test('hard reload keeps suite counts, Money, Safety and the rendered Opening Plan PDF in agreement',()=>{
  let p=sync(lockedMenu());
  const id='vision:'+CLEANSER;
  p=edit(p,id,{whereStatus:'ordered',eta:D,confirmedPrice:42});
  assert.ok(guide(p).today.queue.some(c=>c.kind==='openingInventory' && c.id===id));
  p=edit(p,id,{whereStatus:'in_suite',quantity:3,expiryYm:'2027-01'});
  const before=guide(p), after=guide(JSON.parse(JSON.stringify(p))), s=summary(after);
  assert.deepEqual(summary(before),s);
  assert.match(after.today.shortcuts.inventory.text,new RegExp(s.inSuite+'/'+s.items.length));
  assert.equal(s.total,moneyLines(after).filter(l=>l.sourceEntityId).reduce((n,l)=>Math.round((n+(l.amount??0))*100)/100,0));
  assert.equal(after.safety.expiringProducts.find(i=>i.id===id).expiryYm,'2027-01');
  const block=after.blueprint.sections.find(x=>x.id==='inventory');
  assert.equal(block.lines.length,s.items.length);
  const costs=after.blueprint.sections.find(x=>x.id==='money').lines;
  for(const item of s.items){
    const row=block.lines.find(l=>l.label===item.name);
    assert.ok(row.value.includes(item.place));
    assert.doesNotMatch(row.value,/\$|amount|price|estimate/i);
    assert.equal(row.amount,undefined);
    assert.equal(costs.find(l=>l.label===item.name).amount??null,item.amount);
  }
  const received=s.items.find(i=>i.id===id);
  assert.equal(received.onHand,3);
  assert.match(block.lines.find(l=>l.label===received.name).value,/Qty 3/);
  const bytes=pdf.build(after,D);
  assert.ok(bytes.startsWith('%PDF'));
  for(const value of ['Opening essentials','2027-01','Treatment bed'])assert.ok(bytes.includes(value),value);
});

test('an older shelf is imported once and a rehearsal timing warning follows the dated item',()=>{
  const legacyShelf=[{id:'legacy-mask',kind:'product',name:'Personal mask',qty:3,expiry:'2027-01-15',where:'At home'}];
  let p=G.syncOpeningInventory({...input(lockedMenu()),legacyShelf});
  const id='custom:legacy-legacy-mask';
  assert.equal(p.ext.inventory.records[id].quantity,3);
  p=edit(p,id,{whereStatus:'in_suite'});
  p=G.syncOpeningInventory({...input(p),legacyShelf});
  assert.equal(p.ext.inventory.records[id].whereStatus,'in_suite');
  assert.ok(!JSON.stringify(G.shareable(p)).includes('Personal mask'));
  p=edit(p,bed,{requiredForRehearsal:true,leadDays:12,rehearsalDate:G.addDays(D,3)});
  assert.ok(guide(p).today.queue.some(c=>c.id===bed && c.status==='timing'));
});

test('the selected Glownar machine keeps its single Money line when the founder defers a purchase',()=>{
  let p=G.setApproaches(lockedMenu(),K,'skin',['hands-on','device-assisted'],D);
  p=G.setTreatmentIntent(p,K,'trt:hydro','open',D);
  p=G.setBuy(p,K,'hydro',{product:'MMV-001',status:'researching'},D);
  p=sync(p);
  const id='vision:MMV-001';
  assert.equal(summary(guide(p)).items.filter(i=>i.id===id).length,1);
  assert.equal(moneyLines(guide(p)).filter(l=>l.sourceEntityId===id).length,1);
  p=edit(p,id,{whereStatus:'ordered',eta:G.addDays(D,7)});
  assert.equal(p.buy.hydro.status,'ordered');
  p=sync(G.setIntent(p,K,'skin','later',D));
  const g=guide(p);
  assert.equal(summary(g).items.filter(i=>i.need==='hydro').length,1);
  assert.equal(summary(g).items.find(i=>i.need==='hydro').id,id);
  assert.equal(moneyLines(g).filter(l=>l.sourceEntityId===id).length,1);
});
