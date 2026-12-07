import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../server/plan-worker.mjs';
import * as f from './fixtures/connected-lib.mjs';
test('verified practice can reopen and save through the Worker; obsolete and foreign revisions cannot overwrite it',async()=>{
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');const dir=new URL('../server/migrations/',import.meta.url);
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,dir),'utf8'));
 const dbApi={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})}}}},async batch(rows){db.exec('BEGIN');try{const results=rows.map(s=>s.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};
 const origin='https://studio.test',env={DB:dbApi,PLAN_ORIGIN:origin,RESEND_API_KEY:'fixture',PLAN_FROM_EMAIL:'sample@example.test',RATE_PEPPER:'fixture',TURNSTILE_SECRET:'fixture',TURNSTILE_SITE_KEY:'fixture'};
 const snapshot={answers:f.A({team:'solo',budget:'unsure',email:'unsure'}),work:{guide:f.lockedMenu()}};
 const token='a'.repeat(64);
 db.prepare('INSERT INTO practice_plans(id,email,snapshot,verified_at,created_at,updated_at) VALUES(?,?,?,1,1,1)').run('a','owner@example.test',JSON.stringify(snapshot));
 db.prepare('INSERT INTO plan_sessions(token_hash,plan_id,expires_at) VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',Date.now()+1000000);
 const request=(method,body,url='/api/plan/current')=>worker.fetch(new Request(origin+url,{method,headers:{Origin:origin,Cookie:'__Host-mm_plan='+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)}),env,{});
 const opened=await request('GET');assert.equal(opened.status,200);const current=await opened.json();assert.equal(current.role,'owner');assert.equal(current.planId,'a');
 snapshot.work.guide=f.G.updateOpeningInventory(f.input(snapshot.work.guide),'preset:gear_bed',{whereStatus:'still_need',owned:false,variant:'hydraulic'});
 const save={snapshot,planId:'a',revision:current.revision};assert.equal((await request('PUT',{...save,planId:'other'})).status,404);
 assert.equal((await request('PUT',save)).status,200);assert.equal((await request('PUT',save)).status,409);
 const reloaded=await (await request('GET')).json();
 assert.equal(reloaded.snapshot.work.guide.ext.inventory.records['preset:gear_bed'].variant,'hydraulic');
 assert.equal(db.prepare("SELECT amount FROM ledger_items WHERE practice_id='a' AND source_entity_id='preset:gear_bed'").get().amount,749);
 assert.equal((await request('POST',{},'/api/plan/test-checkout')).status,503);
 db.exec("UPDATE practice_members SET role='advisor' WHERE practice_id='a'");
 assert.equal((await request('PUT',{...save,revision:2})).status,403);assert.equal((await request('POST',{},'/api/plan/blueprint-email')).status,403);
 db.exec("DELETE FROM practice_members WHERE practice_id='a'");assert.equal((await request('GET')).status,401);
 db.close();
});

test('her plan opens and saves when its copy into the practice tables cannot be written',async()=>{
 const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');const dir=new URL('../server/migrations/',import.meta.url);
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync(new URL(file,dir),'utf8'));
 const dbApi={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args),run:()=>({meta:db.prepare(sql).run(...args)})}}}},async batch(rows){db.exec('BEGIN');try{const results=rows.map(s=>s.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};
 const origin='https://studio.test',env={DB:dbApi,PLAN_ORIGIN:origin,RESEND_API_KEY:'fixture',PLAN_FROM_EMAIL:'sample@example.test',RATE_PEPPER:'fixture',TURNSTILE_SECRET:'fixture',TURNSTILE_SITE_KEY:'fixture'};
 const snapshot={answers:f.A({team:'solo',budget:'unsure',email:'unsure'}),work:{guide:f.lockedMenu()}},token='b'.repeat(64);
 db.prepare('INSERT INTO practice_plans(id,email,snapshot,verified_at,created_at,updated_at) VALUES(?,?,?,1,1,1)').run('a','owner@example.test',JSON.stringify(snapshot));
 db.prepare('INSERT INTO plan_sessions(token_hash,plan_id,expires_at) VALUES(?,?,?)').run(createHash('sha256').update(token).digest('hex'),'a',Date.now()+1000000);
 db.prepare("INSERT INTO plan_entitlements(plan_id,source,active_until,created_at) VALUES('a','staging-test',?,1)").run(Date.now()+1000000);
 db.exec('DROP TABLE receipts');
 const request=(method,body)=>worker.fetch(new Request(origin+'/api/plan/current',{method,headers:{Origin:origin,Cookie:'__Host-mm_plan='+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)}),Object.assign({PLAN_EXECUTION_GATE:'test'},env),{});
 const quiet=console.error;console.error=()=>{};
 try{
  const opened=await request('GET');assert.equal(opened.status,200);const current=await opened.json();
  assert.deepEqual(current.snapshot.answers,snapshot.answers);assert.equal(current.access,'paid-test');
  const saved=await request('PUT',{snapshot,planId:'a',revision:current.revision});assert.equal(saved.status,200);
  assert.equal((await saved.json()).revision,current.revision+1);
  assert.equal(db.prepare("SELECT revision FROM practice_plans WHERE id='a'").get().revision,current.revision+1);
  // The copy is behind, and says so, so a later open brings it up to date.
  assert(db.prepare("SELECT projected_revision n FROM practices WHERE id='a'").get().n<current.revision+1);
  assert.equal((await request('PUT',{snapshot,planId:'a',revision:current.revision})).status,409);
  db.exec("UPDATE practice_members SET role='advisor' WHERE practice_id='a'");
  assert.equal((await request('PUT',{snapshot,planId:'a',revision:current.revision+1})).status,403);
 }finally{console.error=quiet;db.close();}
});
