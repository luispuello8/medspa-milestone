import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,D,guide,vision,menu} from './fixtures/connected-lib.mjs';
test('removal survives account sync, restores amounts and never invents free supplies',()=>{
 let p=G.setSupplyCost(menu(vision()),K,'off:1',15);
 for(const [pane,id] of [['setup','need:chair'],['monthly','need:email:monthly']]){
  const start=guide(p).money.board[pane],row=start.groups.flatMap(g=>g.lines).find(r=>r.id===id);
  assert.ok(row.amount>0);
  const next=G.shareable(G.excludeRow(p,K,id));
  const board=guide(next).money.board[pane];
  assert.equal(board.total,Math.round((start.total-row.amount)*100)/100);
  assert.ok(!board.groups.some(g=>g.lines.some(r=>r.id===id)));
  assert.equal(guide(G.excludeRow(next,K,id,false)).money.board[pane].total,start.total);
 }
 const g=guide(G.excludeRow(p,K,'supply:off:1'));
 assert.ok(!g.money.board.monthly.consumables.some(r=>r.id==='off:1'));
 assert.equal(G.profits(g,{}).treatments.find(r=>r.id==='off:1').leaves,null);
});
test('removing a paid line keeps its receipt',()=>{
 const p=G.payCost(vision(),K,'cost:business-registration',{id:'reg',amount:165,on:D,settles:true});
 const g=guide(G.excludeRow(p,K,'cost:business-registration'));
 assert.ok(g.money.verified.receipts.some(r=>r.id==='reg'&&r.amount===165));
 assert.ok(!g.money.board.setup.groups.some(g=>g.lines.some(l=>l.id==='cost:business-registration')));
});
