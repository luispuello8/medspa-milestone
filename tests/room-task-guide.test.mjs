import assert from 'node:assert/strict';
import test from 'node:test';
import {G,K,D,guide,vision} from './fixtures/connected-lib.mjs';

test('rent questions follow opening treatments and omit later picks', () => {
  let p=vision();
  for (const [visit,name] of [['signature','My signature facial'],['hydro','Hydro facial']]) {
    p=G.setOffering(p,K,{name,service:'skin',kind:'treatment',visit:'trt:'+visit,minutes:60,amount:95,status:'ready'},D);
  }
  const read=()=>G.roomTaskGuide(guide(p),'step:space-included');
  assert.deepEqual(read().picks.map(row=>row.name),['My signature facial','Hydro facial']);
  assert.equal(read().questions.filter(q=>q.includes('washer')).length,1);
  p=G.setTreatments(p,K,'skin',['trt:signature','trt:hydro'],D);
  p=G.setTreatmentIntent(p,K,'trt:hydro','later',D);
  assert.deepEqual(read().picks.map(row=>row.name),['My signature facial']);
  assert(!read().questions.some(q=>q.includes('machine')));
});
