// Node 20+: node --test tests/report-delivery.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import worker,{cleanSnapshot,createPlanReport,reportEmailPayload,mailCopy} from '../server/plan-worker.mjs';

if(!globalThis.crypto)globalThis.crypto=webcrypto;
const ORIGIN='https://medspa.example',AS_OF='2026-11-29';
const hash=value=>createHash('sha256').update(value).digest('hex');
function fixture(name='Emma'){
 return {firstName:name,answers:{blocker:'digital',stage:'planning',services:['skin','micro'],microDevice:'consider',region:'Massachusetts',role:'np',foundation:'new',location:'looking',team:'solo',owned:['chair'],suppliers:'new',digital:['booking','payments'],platform:'ar',email:'google',budget:'unsure',target:''},work:{costs:{insurance:{amount:'1200',cadence:'annual',status:'actual'},software:{amount:'150',cadence:'monthly',status:'actual'}}}};
}
function report(raw=fixture()){return createPlanReport(raw,{asOf:AS_OF,origin:ORIGIN});}
function pdfText(pdf){return [...pdf.matchAll(/\(((?:\\.|[^)\\])*)\) Tj/g)].map(m=>m[1].replace(/\\([\\()])/g,'$1')).join('\n');}
function pdfStructure(pdf){
 assert.match(pdf,/^%PDF-1\.4\n/);assert.match(pdf,/%%EOF\n$/);
 const start=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(start,start+4),'xref');
 const lines=pdf.slice(start).split('\n'),count=Number(lines[1].split(' ')[1]);
 for(let i=1;i<count;i++){const offset=Number(lines[i+2].slice(0,10));assert.ok(pdf.slice(offset).startsWith(i+' 0 obj\n'),'valid object offset '+i);}
 for(const m of pdf.matchAll(/<< \/Length (\d+)(?:[^>]|>(?!>))*>>\nstream\n/g)){
  const begin=m.index+m[0].length,end=begin+Number(m[1]);assert.match(pdf.slice(end,end+12),/^\n?endstream/,'valid stream length');
 }
 return {pages:(pdf.match(/\/Type \/Page\b/g)||[]).length,text:pdfText(pdf)};
}
test('canonical report has eight branded sections, real partial amounts and one shared priority',()=>{
 const r=report(),doc=globalThis.MMReport.sections(r.plan,{firstName:'Emma',returnUrl:ORIGIN});
 const parsed=pdfStructure(r.pdf);
 assert.equal(doc.pages.length,8);assert.equal(parsed.pages,8);
 for(const title of doc.pages.map(p=>p.title))assert.ok(parsed.text.includes(title),title);
 assert.ok(parsed.text.includes('Emma, this is your launch companion.'));
 assert.ok(parsed.text.includes('$250.00'));assert.ok(parsed.text.includes('Partial total'));
 assert.ok(parsed.text.includes('Not entered'));assert.ok(parsed.text.includes('Unknown amounts are not zero.'));
 const priority=r.plan.items.find(i=>i.key===r.plan.firstPriority.itemKey);
 assert.ok(parsed.text.includes(priority.title));
 assert.equal(r.plan.costs.recurring.monthly,250);
 assert.equal(r.plan.hash,globalThis.MMEngineAdapter.buildSnapshot(cleanSnapshot(fixture()),{asOf:AS_OF}).hash);
 assert.ok(r.pdf.includes('Canonical plan '+r.plan.hash));
 assert.equal(r.pdf,report().pdf,'identical input and date produce identical bytes');
 assert.match(r.pdf,/\/FontFile2 /,'fonts travel with the report');
});
test('meeting questions are grouped without merging their separate confirmations',()=>{
 const r=report(),doc=globalThis.MMReport.sections(r.plan),checks=doc.pages[6].blocks.filter(b=>b.type==='check');
 assert.equal(new Set(checks.map(b=>b.title)).size,checks.length);
 assert.ok(checks.some(b=>/contexts to confirm separately/.test(b.meta)));
 assert.ok(doc.pages[6].blocks.some(b=>b.text?.includes('Not yet researched')));
 assert.ok(doc.pages[6].blocks.some(b=>b.text?.includes('Missing notices are not a green light')));
 assert.ok(r.plan.dueDiligence.length>checks.length,'report presentation does not collapse engine confirmations');
});
test('PDF return address and QR contain no authentication secret',()=>{
 const token='f'.repeat(64),r=report();
 const pdf=globalThis.MMPdf.buildPlan(r.plan,{returnUrl:ORIGIN+'/assessment.html?private='+token+'#access='+token});
 assert.ok(pdf.includes(ORIGIN+'/assessment.html'));
 assert.ok(!pdf.includes(token));assert.ok(!pdf.includes('#access='));assert.ok(!pdf.includes('?private='));
 assert.equal(globalThis.MMReport.stableReturnUrl('javascript:alert(1)'),'');
 assert.equal(globalThis.MMReport.stableReturnUrl('https://user:secret@example.com/'),'');
 assert.throws(()=>createPlanReport(fixture(),{asOf:AS_OF,origin:'http://example.com'}));
 // Independent ReportLab golden matrices, byte mode, level L, mask zero.
 for(const [input,expected] of [
  ['A','f744e2b3567daf652506d25d0d154b498caf7d485612680c9a05bbac8c21205f'],
  ['https://example.com/assessment.html','e8f1b5fc5c3b96bb0ee9bad51bcf4b66a099e39e0595c73a314cb320e7d2a31c'],
  ['A'.repeat(70),'2f3e635e89189218bc793d5b6f76238c3d021eee24321c1d84ca42b6f87596d5'],
  ['A'.repeat(100),'f345432c0a568f73b721415da9a167f0357c9ef1ca926a320c1291e952ac4906']
 ])assert.equal(hash(JSON.stringify(globalThis.MMPdf.qrMatrix(input))),expected);
 assert.equal(globalThis.MMPdf.qrMatrix('A'.repeat(200)),null,'long address still has a clickable text link');
});
test('PDF escapes literals and safely continues unusually long content',()=>{
 const r=report(fixture('Emma (Founder) \\ /OpenAction'));
 assert.ok(r.pdf.includes('Emma \\(Founder\\) \\\\ /OpenAction'));
 assert.ok(!r.pdf.includes('/S /JavaScript'));
 const long=structuredClone(r.plan);long.items.find(i=>i.key===long.firstPriority.itemKey).action='A detail to keep. '.repeat(2000)+'END OF LONG ACTION';
 const pdf=globalThis.MMPdf.buildPlan(long,{returnUrl:ORIGIN}),parsed=pdfStructure(pdf);
 assert.ok(parsed.pages>8);assert.ok(parsed.text.includes('END OF LONG ACTION'));
 for(const line of [...pdf.matchAll(/1 0 0 1 ([\d.]+) ([\d.]+) Tm \(/g)]){
  assert.ok(Number(line[2])>=32&&Number(line[2])<=766,'text baseline stays within the page');
 }
 assert.ok(pdfStructure(globalThis.MMPdf.build([{title:'Existing download',lines:['A retained legacy report.']}])).text.includes('A retained legacy report.'));
});
test('Resend payload attaches server-generated report; private key appears only in email',()=>{
 const r=report(),token='b'.repeat(64),link=ORIGIN+'/assessment.html#access='+token;
 const payload=reportEmailPayload({from:'Medspa <plans@example.com>',to:'emma@example.com',link,report:r});
 assert.equal(payload.attachments.length,2);
 const guide=Buffer.from(payload.attachments[1].content,'base64').toString('ascii');
 assert.equal(payload.attachments[1].filename,'medspa-milestone-opening-guide.pdf');assert.equal(guide,r.guidePdf);assert.ok(guide.startsWith('%PDF-'));assert.ok(!guide.includes(token),'the private link never appears in the guide');
 const attached=Buffer.from(payload.attachments[0].content,'base64').toString('ascii');
 assert.equal(attached,r.pdf);assert.ok(!attached.includes(token));assert.ok(payload.text.includes(token));
 assert.ok(payload.html.includes(r.guide.next.title.replace(/'/g,'&#39;')));
 assert.ok(payload.text.includes('report is attached'));assert.equal(payload.attachments[0].filename,'medspa-milestone-launch-plan.pdf');
 const altered=structuredClone(r.plan);altered.firstPriority.why='<script>bad</script>';altered.items.find(i=>i.key===altered.firstPriority.itemKey).title='<b>unsafe</b>';
 const email=mailCopy(link,r.snapshot.answers,altered);assert.ok(!email.html.includes('<script>'));assert.ok(email.html.includes('&lt;script&gt;'));
 assert.throws(()=>mailCopy('javascript:alert(1)',{}));
});
test('cloud sanitizer retains bounded engine progress and strips arbitrary text, HTML and entitlements',()=>{
 const raw=fixture(),p=report(raw).plan,item=p.items[0],q=p.dueDiligence[0];
 raw.work.engine={v:1,migrated:true,items:{[item.key]:{state:'done',materialVersion:item.ref.materialVersion,contextKey:item.contextKey,note:'Private note'}},confirmations:{[q.key]:{outcome:'confirmed',askedWho:q.askWho[0],date:AS_OF,note:'Private contact'}},costLines:[{id:'expense:one',slot:'slot:rent',label:'Second room',amount:0,cadence:'monthly',kind:'recurring',basis:'quote',active:true,committed:false}],acknowledgements:[{itemKey:item.key,fingerprint:'a'.repeat(64)}],paid:true};
 raw.pdf='FAKE PDF';raw.html='<script>bad</script>';raw.work.paid=true;
 const clean=cleanSnapshot(raw);
 assert.equal(clean.work.engine.costLines[0].amount,0);
 assert.equal(clean.work.engine.items[item.key].note,undefined);
 assert.equal(clean.work.engine.confirmations[q.key].note,undefined);
 assert.equal(clean.pdf,undefined);assert.equal(clean.html,undefined);assert.equal(clean.work.paid,undefined);
 assert.deepEqual(clean.work.engine.acknowledgements,[{itemKey:item.key,fingerprint:'a'.repeat(64)}]);
 assert.throws(()=>cleanSnapshot({...raw,work:{engine:{...raw.work.engine,costLines:[{...raw.work.engine.costLines[0],amount:Infinity}]}}}));
 assert.throws(()=>cleanSnapshot({...raw,work:{engine:{...raw.work.engine,confirmations:{[q.key]:{outcome:'confirmed',askedWho:'Unlisted contact',date:AS_OF}}}}}));
 assert.throws(()=>cleanSnapshot({...raw,work:{engine:{...raw.work.engine,confirmations:{[q.key]:{outcome:'confirmed',askedWho:q.askWho[0],date:'2026-02-31'}}}}}));
 assert.throws(()=>cleanSnapshot({...raw,work:{engine:{...raw.work.engine,acknowledgements:['a'.repeat(64)]}}}));
});
test('the full context-scoped UI snapshot survives cloud sanitation with the same plan hash',()=>{
 const raw=fixture(),initial=report(raw).plan;
 raw.work.engine={v:1,migrated:true,items:{},confirmations:{},costLines:[{id:'expense:extra-space',instanceId:'expense:extra-space',slot:'slot:rent',label:'Second treatment room',amount:650,cadence:'monthly',kind:'recurring',basis:'quote',committed:false,active:true,selected:true,itemKey:'ms:rent'}],acknowledgements:[]};
 for(const item of initial.items)raw.work.engine.items[item.key]={state:'in_progress',materialVersion:item.ref.materialVersion,contextKey:item.contextKey};
 for(const q of initial.dueDiligence)raw.work.engine.confirmations[q.key]={outcome:'confirmed',askedWho:q.askWho[0],date:AS_OF};
 const device=initial.items.find(i=>i.key==='ms:micro-device');
 assert.ok(device);raw.work.engine.items[device.key].state='done';
 const check=globalThis.MMEngine.checkCommitment(initial,device.key,raw.work.engine);
 raw.work.engine.acknowledgements.push({itemKey:device.key,fingerprint:check.fingerprint});
 raw.work.engine=globalThis.MMEngineAdapter.safeProgress(raw.work);
 const before=globalThis.MMEngineAdapter.buildSnapshot(raw,{asOf:AS_OF}),clean=cleanSnapshot(raw),after=globalThis.MMEngineAdapter.buildSnapshot(clean,{asOf:AS_OF});
 assert.ok(Object.keys(clean.work.engine.confirmations).length>=40);
 assert.ok(JSON.stringify(clean).length<32768,'fits existing request limit');
 assert.equal(clean.work.engine.items[device.key].state,'done');
 assert.equal(after.hash,before.hash);
 assert.equal(after.costs.recurring.monthly,900);
 assert.equal(after.dueDiligence.filter(q=>q.confirmed).length,initial.dueDiligence.length);
});
test('blank not-yet confirmation fields round trip without changing the canonical plan hash',()=>{
 const key=report().plan.dueDiligence[0].key;
 for(const entry of [{outcome:'not_yet'},{outcome:'not_yet',askedWho:'',date:''}]){
  const raw=fixture();raw.work.engine={v:1,migrated:true,items:{},confirmations:{[key]:entry},costLines:[],acknowledgements:[]};
  const before=globalThis.MMEngineAdapter.buildSnapshot(raw,{asOf:AS_OF});
  const cloud=JSON.parse(JSON.stringify({...raw,work:{...raw.work,engine:globalThis.MMEngineAdapter.safeProgress(raw.work)}}));
  const clean=cleanSnapshot(cloud),after=globalThis.MMEngineAdapter.buildSnapshot(clean,{asOf:AS_OF});
  assert.deepEqual(globalThis.MMEngineAdapter.progress(clean.work).confirmations[key],{outcome:'not_yet'});
  assert.equal(after.hash,before.hash);
  assert.equal(after.dueDiligence.find(question=>question.key===key).confirmed,false);
 }
});
test('removed-service spending and accepted ongoing obligations survive the cloud boundary',()=>{
 const raw=fixture();raw.answers.services=['skin'];
 raw.work.costs['micro-device']={amount:'4800',status:'actual',cadence:'monthly',committed:false,due:''};
 raw.work.costs['micro-service']={amount:'600',status:'actual',cadence:'annual',committed:true,due:''};
 raw.work.costs['micro-packs']={amount:'100',quantity:'3',status:'actual',cadence:'monthly',committed:false,due:''};
 const before=globalThis.MMEngineAdapter.buildSnapshot(raw,{asOf:AS_OF}),clean=cleanSnapshot(raw),after=globalThis.MMEngineAdapter.buildSnapshot(clean,{asOf:AS_OF});
 assert.equal(clean.work.costs['micro-service'].committed,true);
 assert.equal(after.hash,before.hash);
 assert.equal(after.costs.opening.known,4800,'recorded device purchase remains spending');
 assert.equal(after.costs.recurring.monthly,300,'accepted $600 annual service continues at $50 monthly equivalent');
 const packs=after.costs.lines.find(line=>line.id==='legacy:micro-packs');
 assert.ok(packs);assert.equal(packs.recordedAmount,100);assert.equal(packs.included,false,'past supplies remain history without becoming a continuing obligation');
 const pdf=globalThis.MMPdf.buildPlan(after,{returnUrl:ORIGIN});
 assert.ok(pdfText(pdf).includes('$4,800.00'));assert.ok(pdfText(pdf).includes('$300.00'));
});

function database(){
 const plans=new Map(),sessions=new Map(),links=new Map(),calls=[];
 const db={plans,sessions,links,calls,prepare(sql){return {bind(...args){calls.push({sql,args});return {
  async first(){
   if(sql.includes('INSERT INTO plan_rate_limits'))return {count:1};
   if(sql.startsWith('SELECT p.id,p.snapshot,p.revision')){const s=sessions.get(args[0]);const p=s&&plans.get(s.planId);return p&&s.expiresAt>args[1]&&p.verified_at?{id:p.id,snapshot:p.snapshot,revision:p.revision}:null;}
   if(sql==='SELECT snapshot,verified_at FROM practice_plans WHERE id=?')return plans.get(args[0])||null;
   if(sql.startsWith('SELECT id FROM practice_plans WHERE email=')){const p=[...plans.values()].find(p=>p.email===args[0]&&p.verified_at);return p?{id:p.id}:null;}
   if(sql.startsWith('UPDATE practice_plans SET snapshot=')){const p=plans.get(args[2]);if(!p||p.revision!==args[3])return null;p.snapshot=args[0];p.revision++;return {revision:p.revision};}
   throw Error('Unexpected SQL first: '+sql);
  },
  async run(){
   if(sql.startsWith('INSERT INTO practice_plans')){plans.set(args[0],{id:args[0],email:args[1],snapshot:args[2],revision:1,verified_at:null});return {};}
   if(sql.startsWith('INSERT INTO plan_links')){links.set(args[0],{planId:args[1]});return {};}
   if(sql.startsWith('DELETE FROM plan_links')){links.delete(args[0]);return {};}
   if(sql.startsWith('DELETE FROM practice_plans')){if(!plans.get(args[0])?.verified_at)plans.delete(args[0]);return {};}
   throw Error('Unexpected SQL run: '+sql);
  }
 };}};}};return db;
}
function environment(DB){return {DB,PLAN_ORIGIN:ORIGIN,RESEND_API_KEY:'test-key',PLAN_FROM_EMAIL:'plans@example.com',RATE_PEPPER:'test-pepper',TURNSTILE_SECRET:'test-secret',TURNSTILE_SITE_KEY:'test-site'};}
function addSession(db,name,token,raw){db.plans.set(name,{id:name,email:name+'@example.com',snapshot:JSON.stringify(cleanSnapshot(raw)),revision:4,verified_at:1});db.sessions.set(hash(token),{planId:name,expiresAt:Date.now()+60000});}
test('authenticated report route isolates accounts, ignores requested ids and remains unavailable without configuration',async()=>{
 const db=database(),a='a'.repeat(64),b='b'.repeat(64);addSession(db,'plan-a',a,fixture('Emma'));addSession(db,'plan-b',b,fixture('PRIVATE OTHER OWNER'));
 const env=environment(db),res=await worker.fetch(new Request(ORIGIN+'/api/plan/report?planId=plan-b',{headers:{Cookie:'__Host-mm_plan='+a}}),env);
 assert.equal(res.status,200);assert.equal(res.headers.get('Content-Type'),'application/pdf');assert.equal(res.headers.get('Cache-Control'),'private, no-store');assert.equal(res.headers.get('X-Plan-Revision'),'4');
 const pdf=await res.text();assert.ok(pdfText(pdf).includes('Emma, this is your launch companion.'));assert.ok(!pdf.includes('PRIVATE OTHER OWNER'));assert.ok(!pdf.includes(a));assert.ok(!pdf.includes(b));
 assert.equal((await worker.fetch(new Request(ORIGIN+'/api/plan/report'),env)).status,401);
 assert.equal((await worker.fetch(new Request(ORIGIN+'/api/plan/report'),{})).status,503);
 db.sessions.get(hash(a)).expiresAt=0;assert.equal((await worker.fetch(new Request(ORIGIN+'/api/plan/report',{headers:{Cookie:'__Host-mm_plan='+a}}),env)).status,401);
});
test('existing origin and optimistic revision protection survive report integration',async()=>{
 const db=database(),token='a'.repeat(64);addSession(db,'plan-a',token,fixture());const env=environment(db);
 const put=(origin,revision,planId='plan-a')=>new Request(ORIGIN+'/api/plan/current',{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'__Host-mm_plan='+token},body:JSON.stringify({snapshot:fixture(),revision,planId})});
 assert.equal((await worker.fetch(put('https://attacker.example',4),env)).status,403);
 assert.equal((await worker.fetch(put(ORIGIN,3),env)).status,409);
 assert.equal((await worker.fetch(put(ORIGIN,4,'someone-else'),env)).status,409);
 assert.equal(db.plans.get('plan-a').revision,4);
});
test('requested email flow sends only a generated attachment through mocked provider and cleans up failures',async()=>{
 const prior=globalThis.fetch;const sent=[];
 try{
  globalThis.fetch=async (url,options)=>{
   if(url.includes('turnstile'))return Response.json({success:true,hostname:new URL(ORIGIN).hostname,action:'save_plan'});
   assert.equal(url,'https://api.resend.com/emails');sent.push({payload:JSON.parse(options.body),headers:options.headers});return Response.json({id:'mock-provider-id'});
  };
  const db=database(),env=environment(db),raw=fixture();raw.pdf='CLIENT PDF MUST NOT BE TRUSTED';
  const request=()=>new Request(ORIGIN+'/api/plan/request',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({email:'emma@example.com',challenge:'mock-challenge',snapshot:raw,pdf:'CLIENT PDF MUST NOT BE TRUSTED'})});
  const result=await worker.fetch(request(),env);assert.equal(result.status,202);assert.equal(sent.length,1);
  const attached=Buffer.from(sent[0].payload.attachments[0].content,'base64').toString('ascii');
  assert.equal(pdfStructure(attached).pages,8);assert.ok(!attached.includes('CLIENT PDF MUST NOT BE TRUSTED'));assert.equal(db.links.size,1);assert.equal(db.plans.size,1);assert.ok(sent[0].headers['Idempotency-Key']);
  const token=sent[0].payload.text.match(/#access=([a-f0-9]{64})/)[1];assert.ok(!attached.includes(token));
  const failed=database();globalThis.fetch=async url=>url.includes('turnstile')?Response.json({success:true,hostname:new URL(ORIGIN).hostname,action:'save_plan'}):new Response('provider unavailable',{status:503});
  assert.equal((await worker.fetch(request(),environment(failed))).status,400);assert.equal(failed.links.size,0);assert.equal(failed.plans.size,0);
  const network=database();globalThis.fetch=async url=>{if(url.includes('turnstile'))return Response.json({success:true,hostname:new URL(ORIGIN).hostname,action:'save_plan'});throw Error('mock network failure');};
  assert.equal((await worker.fetch(request(),environment(network))).status,400);assert.equal(network.links.size,0);assert.equal(network.plans.size,0);
 }finally{globalThis.fetch=prior;}
});

test('review fixes: unverified reports carry no visitor text, reopen never reveals accounts, stale confirmations do not lock plans',async()=>{
 const prior=globalThis.fetch;const sent=[];
 try{
  const turnstile=url=>url.includes('turnstile')?Response.json({success:true,hostname:new URL(ORIGIN).hostname,action:'save_plan'}):null;
  globalThis.fetch=async (url,options)=>turnstile(url)||(sent.push(JSON.parse(options.body)),Response.json({id:'mock'}));
  const db=database(),env=environment(db),raw=fixture('Mallory call 555-0100');
  const res=await worker.fetch(new Request(ORIGIN+'/api/plan/request',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({email:'x@example.com',challenge:'c',snapshot:raw})}),env);
  assert.equal(res.status,202);
  const attached=Buffer.from(sent[0].attachments[0].content,'base64').toString('ascii');
  assert.ok(!pdfText(attached).includes('Mallory'),'an unverified request must not put visitor text in the branded PDF');
  const reopen=email=>worker.fetch(new Request(ORIGIN+'/api/plan/reopen',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({email,challenge:'c'})}),env);
  addSession(db,'known','c'.repeat(64),fixture('Emma'));
  globalThis.fetch=async url=>turnstile(url)||new Response('down',{status:503});
  assert.equal((await reopen('nobody@example.com')).status,202);
  assert.equal((await reopen('known@example.com')).status,202,'a failing send for a known account must look the same as an unknown address');
  const stale=fixture('Emma');stale.work.engine={v:1,items:{},confirmations:{'q:professional-scope':{outcome:'confirmed',askedWho:'A contact removed in a later release',date:'2026-11-01'}},costLines:[],acknowledgements:[]};
  assert.throws(()=>cleanSnapshot(stale),'new input is still validated strictly');
  const report=createPlanReport(stale,{asOf:'2026-11-29',origin:ORIGIN});
  assert.equal(report.snapshot.work.engine.confirmations['q:professional-scope'].outcome,'not_yet','an unverifiable confirmation is reopened, not trusted');
 }finally{globalThis.fetch=prior;}
});
