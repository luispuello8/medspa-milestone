import test from 'node:test';
import assert from 'node:assert/strict';
import {G,K,D,menu,guide,lockedMenu} from './fixtures/connected-lib.mjs';

test('Today binder uses only the approved offerings and unique published rules',()=>{
  let p=G.setTreatmentIntent(menu(),K,'trt:dermaplaning','open',D);
  assert.deepEqual(guide(p).safety.binder.rules,[]);
  p=lockedMenu(p);
  const facial=guide(p).safety.binder;
  assert(!facial.locked && facial.rules.length);
  assert(!facial.rules.some(r=>r.id==='safe:blade'));
  p=G.unlockMenu(p,D);
  p=G.setOffering(p,K,{name:'Dermaplaning',service:'skin',kind:'treatment',visit:'trt:dermaplaning',status:'ready',minutes:45,amount:95},D);
  // Build 126: a sealed menu she reopened keeps its binder while she edits, read from her menu as it stands.
  const editing=guide(p).safety.binder;
  assert(!editing.locked && editing.editing && editing.rules.length>=facial.rules.length);
  const rules=guide(lockedMenu(p)).safety.binder.rules;
  assert(rules.some(r=>r.id==='safe:blade'));
  assert(!rules.some(r=>r.id==='safe:one-needle'));
  assert.equal(new Set(rules.map(r=>r.id)).size,rules.length);
});

test('receiving closes only milestones linked to this purchase and survives retry',()=>{
  let p=G.setBuy(menu(),K,'skincare',{status:'ordered'},D);
  assert(p.steps['step:sup-order'].done);
  assert(!p.steps['step:sup-receive']?.done);
  p=G.setBuy(p,K,'skincare',{status:'received'},D);
  assert(p.steps['step:sup-receive'].done);
  assert(!p.steps['step:bed-receive']?.done);
  assert.deepEqual(G.setBuy(p,K,'skincare',{status:'received'},D).steps,p.steps);
});
