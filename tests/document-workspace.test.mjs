import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const KEY='mm-launch-preview-v2';
const html=readFileSync(new URL('../public/assessment.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script src="\/([^?]+)\?/g)].map(match=>match[1]).filter(name=>name!=='plan-access.js');
const source=scripts.map(name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')).join('\n');

// Real app events, actual assessment scripts and local persistence. The browser
// pass covers layout and native disclosure/input behavior separately.
function app(initial){
 const storage=initial instanceof Map?initial:new Map([[KEY,JSON.stringify(initial)]]),handlers={},classes=new Set();
 const root={innerHTML:'',classList:{toggle(name,on){on?classes.add(name):classes.delete(name);}},
  addEventListener(name,handler){handlers[name]=handler;},querySelector(){return {focus(){}};},querySelectorAll(){return [];}};
 const document={getElementById:()=>root,body:{dataset:{}},documentElement:{classList:{contains:()=>false}}};
 class FormData{constructor(form){this.values=form.values;}get(key){return this.values[key]??null;}getAll(key){const value=this.values[key];return value==null?[]:Array.isArray(value)?value:[value];}}
 const context=vm.createContext({document,FormData,setTimeout,clearTimeout,console,
  matchMedia:()=>({matches:true}),scrollTo(){},confirm:()=>true,MMPlanAccess:{sync(){},canRequest:()=>false},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)}});
 context.window=context;
 vm.runInContext(source,context);
 return {storage,window:context,state:()=>JSON.parse(storage.get(KEY)),
  click(action,value=''){handlers.click({target:{closest:()=>({dataset:{action,value}})}});},
  change(name,value){handlers.change({target:{name,value,closest:()=>null}});},
  submit(id,values){const form={dataset:{form:'doc',id},values,reportValidity:()=>true,closest(){return this;}};handlers.submit({target:form,preventDefault(){}});}
 };
}

test('document preparation survives real answer edits, ordinary saves and reload; explicit review clears its flag',()=>{
 const a=app({v:1,assessmentVersion:2,phase:'result',step:7,
  answers:{blocker:'digital',stage:'planning',region:'Rhode Island',role:'np',services:['skin'],foundation:'started',location:'found',owned:['chair'],suppliers:'new',digital:['booking'],platform:'ar'},
  work:{tasks:{},vendors:{},costs:{},purchases:{},digital:{},docs:{},routines:{},team:[],custom:[],inbox:[],calendar:[],seq:0}});
 a.click('guide-explore');a.click('nav','documents');
 const original={status:'discussed',date:'2026-11-28',note:'Keep the written review in my secure records.'};
 a.submit('license',original);
 assert.deepEqual(a.state().work.docs.license,original);
 assert.equal(a.window.MMPlanBridge.snapshot().work.docs,undefined,'document notes and preparation statuses remain local-only');

 a.click('edit');a.click('continue');a.click('continue');
 assert.equal(a.state().step,2);
 a.change('region','Massachusetts');
 for(let i=2;i<8;i++)a.click('continue');
 assert.equal(a.state().phase,'result');
 assert.equal(a.state().answers.region,'Massachusetts');
 const flagged=a.state().work.docs.license;
 assert.equal(flagged.status,original.status);assert.equal(flagged.date,original.date);assert.equal(flagged.note,original.note);
 assert.equal(flagged.needsReview,true);assert.deepEqual(flagged.reviewChanges,['region']);

 a.click('guide-explore');a.click('nav','documents');
 const updated={status:'prepared',date:'2026-11-29',note:'Current-state questions are ready for the next conversation.'};
 a.submit('license',updated);
 assert.equal(a.state().work.docs.license.needsReview,true,'ordinary save does not acknowledge the changed situation');
 const reloaded=app(a.storage);
 assert.equal(reloaded.state().work.docs.license.status,updated.status);
 assert.equal(reloaded.state().work.docs.license.date,updated.date);
 assert.equal(reloaded.state().work.docs.license.note,updated.note);
 assert.equal(reloaded.state().work.docs.license.needsReview,true);
 assert.deepEqual(reloaded.state().work.docs.license.reviewChanges,['region']);

 reloaded.click('nav','documents');
 reloaded.submit('license',{...updated,status:'discussed',reviewed:'yes'});
 const reviewed=app(reloaded.storage).state().work.docs.license;
 assert.equal(reviewed.status,'discussed');assert.equal(reviewed.date,updated.date);assert.equal(reviewed.note,updated.note);
 assert.equal(reviewed.needsReview,false);assert.deepEqual(reviewed.reviewChanges,[]);
 assert.equal(reviewed.reviewedContext.region,'Massachusetts');
 assert.equal(reviewed.reviewContext,undefined);
 assert.ok(!reloaded.state().work.tasks.documents?.done,'a preparation acknowledgement does not authorize opening or complete the Documents milestone');
});
