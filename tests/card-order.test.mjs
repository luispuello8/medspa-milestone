import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,guide,vision} from './fixtures/connected-lib.mjs';
test('orders stay separate through share and reload and do not change costs',()=>{
 const before=vision(),first=G.setCardOrder(before,K,'vision',['micro','skin','skin']);
 const p=G.setCardOrder(first,K,'rows:setup-space',['need:stool','need:chair','free text']);
 assert.deepEqual(guide(G.shareable(p)).money.cardOrders,{vision:['micro','skin'],'rows:setup-space':['need:stool','need:chair']});
 assert.equal(guide(before).money.board.setup.total,guide(p).money.board.setup.total);
});
