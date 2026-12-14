import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {G,K,D,guide,lockedMenu,input} from './fixtures/connected-lib.mjs';
import B from '../public/binder.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const part=(g,id)=>B.model(g).parts.find(p=>p.id===id);
test('an expired saved record stays recorded but requires renewal in the Binder and printed check',()=>{
  let p=G.syncOpeningInventory(input(lockedMenu()));
  const before=guide(p), records=before.safety.credentials.general.items;
  const license=records.find(r=>r.from==='requirement'&&/licen[cs]/i.test(r.title))||records.find(r=>r.from==='requirement');
  assert.ok(license);
  for(const record of records.filter(r=>r.from==='requirement'))p=G.setComply(p,K,record.id,'onfile',record.id===license.id?'2025-12-01':'2027-12-01');
  const g=guide(p), actual=g.safety.credentials.general.items.find(r=>r.id===license.id), model=part(g,'records');
  assert.equal(actual.done,true);assert.equal(actual.expired,true);
  assert.equal(model.ok,false);assert.match(model.state,/renewal/);
  const line=model.lines.find(l=>l.id===license.id);
  assert.equal(line.done,false);assert.match(line.value,/On file.*expired.*renewal needed/);
  assert.ok(model.open.some(s=>/renewal/.test(s)));
  assert.match(read('public/companion/task-detail.js'),/i\.expired\?'On file · expired · renewal needed'/);
  assert.match(read('public/companion/my-suite.js'),/records\(g\)\.every\(i=>i\.skipped\|\|\(i\.done&&!i\.expired\)\)/);
});
test('manual inventory addition remains visible under each durable filter and disappears in read-only mode',()=>{
  let write=true;
  const ui={actions:{},esc:String,button:(label,action,id)=>'<button data-cx="'+action+'" data-id="'+(id||'')+'">'+label+'</button>',host:{canWrite:()=>write}};
  new Function('window',read('public/companion/inventory.js'))({MMConnected:ui});
  const summary={groups:[{group:'gear',items:[]},{group:'content',items:[]},{group:'products',items:[]}]};
  for(const view of ['all','gear','content'])for(const filter of ['all','have','need']){
    const html=ui.inventoryContent(summary,filter,view,'durable');
    assert.equal((html.match(/data-cx="openingCustom"/g)||[]).length,1);
    assert.match(html,/Add my own item/);
  }
  write=false;
  assert.doesNotMatch(ui.inventoryContent(summary,'all','gear','durable'),/data-cx="openingCustom"/);
  assert.match(read('public/companion/inventory.js'),/if\(added&&added\.startsWith\('custom:'\)\)\{mine\.view='all';mine\.filter='all';\}/);
});
test('directed service action uses an opening family and restores the original menu button',()=>{
  const vision={saved:true,services:[{id:'micro',intent:'later',inVision:true},{id:'skin',intent:'open',inVision:true}]};
  const button={dataset:{vId:'micro'},scrollIntoView(){},click(){chosen=this.dataset.vId}};
  let chosen='',route='';
  const ui={G,K,actions:{},esc:String,button:()=>'',guide:()=>({vision}),host:{showTab:(name,then)=>{route=name;then?.();}}};
  const doc={addEventListener(){},querySelector(){return button},querySelectorAll(){return []}};
  new Function('window','document','requestAnimationFrame','localStorage','setTimeout',read('public/companion/money-ledger.js'))({MMConnected:ui,scrollTo(){}},doc,()=>{},{getItem:()=>null},fn=>fn());
  ui.actions.startService();
  assert.equal(route,'myMenu');assert.equal(chosen,'skin');assert.equal(button.dataset.vId,'micro');
});
