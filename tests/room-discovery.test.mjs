import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,input,vision,begin} from './fixtures/connected-lib.mjs';
const plan=p=>input(p,{asOf:'2026-12-13'}),read=p=>G.build(plan(p)),list=p=>G.roomCatalog(read(p),K);
test('21 room choices have dated sources, do not duplicate existing lines and survive online saves',()=>{
 let p=G.syncOpeningInventory(plan(vision()));
 const first=read(p).money.board,items=list(p);
 assert.equal(items.length,21);
 assert.equal(new Set(items.map(r=>r.group)).size,4);
 assert.equal(new Set(items.map(r=>r.id)).size,21);
 let expected=first.setup.total;
 for(const row of items){
  assert.ok(row.amount>0 && row.sourceUrl.startsWith('https://'),row.name);
  if(!row.added)expected+=row.amount;
  p=G.addRoomItem(plan(p),row.id);
  assert.deepEqual(G.addRoomItem(plan(p),row.id),p);
 }
 const after=read(G.shareable(G.syncOpeningInventory(plan(p))));
 assert.equal(after.money.board.setup.total,Math.round(expected*100)/100);
 assert.equal(after.money.board.monthly.total,first.monthly.total);
 assert.ok(G.roomCatalog(after,K).every(r=>r.added));
 for(const row of items)assert.equal(G.selectInventorySummary(after).items.filter(i=>i.id===row.id).length,1);
});
test('one tap restores an excluded preset and an uninitialized plan can add a single optional row',()=>{
 let p=G.syncOpeningInventory(plan(vision()));
 const before=read(p).money.board.setup.total;
 p=G.excludeRow(p,K,'need:chair');
 assert.equal(list(p)[0].added,false);
 assert.equal(read(G.addRoomItem(plan(p),list(p)[0].id)).money.board.setup.total,before);
 const first=begin(),added=G.addRoomItem(plan(first),'preset:gear_gloves');
 assert.ok(list(added).find(x=>x.id==='preset:gear_gloves').added);
 assert.equal(read(added).money.board.setup.total,Math.round((read(first).money.board.setup.total+12.99)*100)/100);
});
