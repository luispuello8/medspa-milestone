import test from 'node:test';
import assert from 'node:assert/strict';
import {backend} from './fixtures/practice-backend.mjs';
import * as f from './fixtures/connected-lib.mjs';
test('one account per email, verified once, separate plans, returning founder skips setup',async t=>{
 const {call,env,mail,save}=backend(t);
 env.PLAN_EXECUTION_GATE='off';
 async function enter(email,mode='signup'){
  assert.equal((await call('account','POST',{mode,email,challenge:'ok'})).status,202);
  const token=mail.get(email),res=await call('claim','POST',{token});
  assert.equal(res.status,200);
  assert.equal((await call('claim','POST',{token})).status,400);
  const cookie=res.headers.get('Set-Cookie').split(';')[0];
  return {cookie,...await (await call('current','GET',undefined,cookie)).json()};
 }
 const one=await enter('one@example.test'), two=await enter('two@example.test');
 assert.notEqual(one.planId,two.planId);
 assert.equal(one.snapshot.onboarding,true);
 const snapshot={answers:{...one.snapshot.answers,services:['skin'],role:'esthetician'},work:{guide:f.vision()}};
 assert.equal((await save(one,snapshot,{planId:two.planId})).status,404);
 assert.equal((await save(one,snapshot)).status,200);
 await call('logout','POST',{},one.cookie);
 assert.equal((await call('current','GET',undefined,one.cookie)).status,401);
 const back=await enter('one@example.test','signin');
 assert.equal(back.planId,one.planId);
 assert.ok(!back.snapshot.onboarding);
 assert.equal(back.snapshot.work.guide.vision.savedOn,f.D);
 assert.equal((await enter('one@example.test')).planId,one.planId);
 assert.equal((await enter('two@example.test','signin')).snapshot.onboarding,true);
});
