import { handleGuides, isGuidePath } from "./guides.mjs";
import {membershipQuery,storePractice} from './practice-store.mjs';
import {preference,setPreference,unsubscribe,runFollowUps} from "./test-followups.mjs";
import {checkoutConfig,startTestCheckout,handleTestWebhook} from "./test-checkout.mjs";
import {renderPlanEmail} from "./plan-email.mjs";
import {handleBuy} from "./purchase.mjs";
import {handleMiniPlan} from "./mini-plan.mjs";
import "../public/launch-model.js";
import "../public/launch-personalization.js";
import "../public/launch-knowledge.js";
import "../public/launch-engine.js";
import "../public/launch-engine-adapter.js";
import "../public/launch-report.js";
import "../public/launch-pdf.js";
import "../public/launch-guide.js";
import "../public/launch-guide-parts.js";
import "../public/launch-guide-knowledge.js";
import "../public/launch-guide-report.js";
/* Saved-plan API. Live on staging. Production follows docs/production-accounts.md and stays
   unavailable (see ready()) until its site key and secrets are set. */
const DAY=86400000, COOKIE="__Host-mm_plan", LIMIT=32768;
const allowed={
 blocker:["business","location","room","suppliers","digital","costs","unsure"],stage:["exploring","planning","preparing","operating"],
 services:["skin","micro","inject","devices","body","unsure"],microDevice:["owned","consider","unsure"],
 role:["np","rn","md","pa","esthetician","other","unsure"],foundation:["new","started","reviewed"],location:["looking","found","secured"],team:["solo","team","shared","unsure"],
 owned:["chair","light","stool","trolley","storage","linens"],suppliers:["new","started","accounts"],digital:["domain","email","booking","website","payments"],platform:["ar","gg","square","other","unsure"],email:["google","microsoft","unsure"],budget:["under5","5to15","15to40","over40","unsure"],
 region:"Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|undecided".split("|")
};
const costIds="deposit professional rent utilities software insurance cleaning staff skin-stock micro-device micro-packs micro-service energy-device energy-supply inject-stock body-supply".split(" ");
const taskIds="region services scope entity space rent suppliers room tech costs documents opening micro-quote energy-quote inject-quote body-review staff-review".split(" ");
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x?x:"";
function amount(x,max=9999999){if(x===""||x==null)return "";if(typeof x!=="string"&&typeof x!=="number")throw Error("Invalid amount");const n=Number(x);if(!Number.isFinite(n)||n<0||n>max)throw Error("Invalid amount");return String(n);}
function engineProgress(raw,lenient=false){
 if(!isObj(raw)||raw.v!==1)throw Error("Invalid engine progress");
 const safe={v:1,migrated:raw.migrated===true,items:{},confirmations:{},costLines:[],costComparisons:{},acknowledgements:[]};
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9:._/@-]{0,199}$/.test(x)&&!["constructor","prototype","__proto__"].includes(x);
 const fingerprint=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const entries=(value,max)=>{if(value===undefined)return [];if(!isObj(value)||Object.keys(value).length>max)throw Error("Invalid progress entries");return Object.entries(value);};
 const number=(value,max)=>{const n=amount(value,max);return n===""?null:Number(n);};
 for(const [id,entry] of entries(raw.items,200)){
  if(!key(id)||!isObj(entry)||!["not_started","exploring","decided","committed","done","skipped","in_progress","todo"].includes(entry.state))throw Error("Invalid item progress");
  if(entry.materialVersion!==undefined&&(!Number.isInteger(entry.materialVersion)||entry.materialVersion<1)||entry.contextKey!==undefined&&!fingerprint(entry.contextKey))throw Error("Invalid progress context");
  safe.items[id]={state:entry.state,...(entry.materialVersion!==undefined?{materialVersion:entry.materialVersion}:{}),...(entry.contextKey?{contextKey:entry.contextKey}:{}),...(entry.needsReview===true?{needsReview:true}:{})};
 }
 const records=(globalThis.MMKnowledge.snapshot||globalThis.MMKnowledge).records;
 for(const [id,entry] of entries(raw.confirmations,200)){
  if(!key(id)||!isObj(entry)||!["confirmed","not_yet","concern_found"].includes(entry.outcome))throw Error("Invalid confirmation");
  const question=records.find(r=>r.id===id.split("@")[0]&&r.library==="questions");
  const who=typeof entry.askedWho==="string"?entry.askedWho:"";
  // Stored plans re-read after a knowledge update keep the topic open instead of failing outright.
  if(who&&!question?.body?.askWho?.includes(who)){if(!lenient)throw Error("Choose a listed confirmation contact");safe.confirmations[id]={outcome:"not_yet",askedWho:"",date:""};continue;}
  const when=date(entry.date);
  if(entry.outcome==="confirmed"&&(!who||!when))throw Error("A confirmation needs a contact and date");
  safe.confirmations[id]={outcome:entry.outcome,askedWho:who,date:when};
 }
 if(raw.costLines!==undefined&&(!Array.isArray(raw.costLines)||raw.costLines.length>120))throw Error("Invalid cost lines");
 const seen=new Set();
 for(const entry of raw.costLines||[]){
  if(!isObj(entry)||!key(entry.id)||seen.has(entry.id)||!key(entry.slot)||!["one_time","monthly","quarterly","annual","per_use"].includes(entry.cadence)||!["opening","recurring"].includes(entry.kind)||!["actual","quote","her_estimate","unknown"].includes(entry.basis))throw Error("Invalid cost line");
  seen.add(entry.id);
  const line={id:entry.id,slot:entry.slot,amount:number(entry.amount,9999999),cadence:entry.cadence,kind:entry.kind,basis:entry.basis};
  if(typeof entry.label==="string")line.label=entry.label.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,120);
  for(const field of ["itemKey","instanceId","comparisonKey"])if(entry[field]!==undefined&&entry[field]!==""){if(!key(entry[field]))throw Error("Invalid cost context");line[field]=entry[field];}
  for(const field of ["quantity","volume"])if(entry[field]!==undefined)line[field]=number(entry[field],100000);
  for(const field of ["selected","committed","active"])if(entry[field]!==undefined){if(typeof entry[field]!=="boolean")throw Error("Invalid cost status");line[field]=entry[field];}
  if(entry.softwareCoverage!==undefined){if(!["included","additional","unsure"].includes(entry.softwareCoverage))throw Error("Invalid software coverage");line.softwareCoverage=entry.softwareCoverage;}
  if(entry.softwareBasis!==undefined){if(!["aggregate","itemized"].includes(entry.softwareBasis))throw Error("Invalid software cost method");line.softwareBasis=entry.softwareBasis;}
  for(const field of ["expires","date"])if(entry[field]){if(!date(entry[field]))throw Error("Invalid cost date");line[field]=entry[field];}
  safe.costLines.push(line);
 }
 for(const [id,entry] of entries(raw.costComparisons,120)){
  if(!key(id)||!isObj(entry)||!key(entry.baseId)||typeof entry.selectedId!=="string"||entry.selectedId!==""&&!key(entry.selectedId))throw Error("Invalid cost comparison");
  const members=safe.costLines.filter(line=>line.comparisonKey===id).map(line=>line.id).concat(entry.baseId);
  if(entry.selectedId&&!members.includes(entry.selectedId))throw Error("Choose a saved quote in this comparison");
  safe.costComparisons[id]={baseId:entry.baseId,selectedId:entry.selectedId};
 }
 if(raw.acknowledgements!==undefined&&(!Array.isArray(raw.acknowledgements)||raw.acknowledgements.length>100))throw Error("Invalid acknowledgements");
 for(const entry of raw.acknowledgements||[]){if(!isObj(entry)||!key(entry.itemKey)||!fingerprint(entry.fingerprint))throw Error("Invalid acknowledgement");safe.acknowledgements.push({itemKey:entry.itemKey,fingerprint:entry.fingerprint});}
 return safe;
}
export function cleanSnapshot(raw,{lenient=false}={}){
 if(!isObj(raw)||!isObj(raw.answers))throw Error("Invalid plan");
 const a=raw.answers,o={};
 for(const [k,options] of Object.entries(allowed)){
 const multi=["services","owned","digital"].includes(k),v=a[k];
 if(multi){if(!Array.isArray(v)||v.length>options.length||v.some(x=>!options.includes(x)))throw Error("Invalid answer");o[k]=[...new Set(v)];}
 else if(v!==undefined&&v!==""){if(!options.includes(v))throw Error("Invalid answer");o[k]=v;}
 }
 for(const k of ["blocker","stage","role","foundation","location","team","suppliers","budget","region"])if(!o[k])throw Error("Incomplete profile");
 if(!o.services.length||(o.services.includes("unsure")&&o.services.length>1)||o.services.includes("micro")&&!o.microDevice||o.digital.includes("booking")&&!o.platform||!o.digital.includes("email")&&!o.email)throw Error("Incomplete profile");
 o.target=date(a.target);
 const w=isObj(raw.work)?raw.work:{},out={tasks:{},purchases:{},costs:{},vendors:{}};
 for(const k of taskIds){const x=w.tasks?.[k];if(isObj(x))out.tasks[k]={done:x.done===true,due:date(x.due),needsReview:x.needsReview===true};}
 for(const k of allowed.owned){const x=w.purchases?.[k];if(isObj(x)&&["planned","owned","ordered","received","skip"].includes(x.status))out.purchases[k]={status:x.status,cost:amount(x.cost),date:date(x.date)};}
 for(const k of costIds){const x=w.costs?.[k];if(isObj(x))out.costs[k]={amount:amount(x.amount),quantity:amount(x.quantity,100000),status:["estimate","quote","actual"].includes(x.status)?x.status:"estimate",cadence:["monthly","quarterly","annual"].includes(x.cadence)?x.cadence:"monthly",due:date(x.due),committed:x.committed===true};}
 for(const k of ["ar","gg","square","circadia","face-reality","hydrafacial","skinpen","zemits"]){const x=w.vendors?.[k];if(isObj(x)&&["research","contacted","quoted","skip"].includes(x.status))out.vendors[k]={status:x.status};}
 const softwareSlots=["practice","booking","email","website","forms","sms","crm","payments","other"],capabilities=["booking","forms","sms","crm","website","payments","charting","email"];
 out.softwareMode=w.softwareMode==="itemized"?"itemized":"aggregate";
 out.softwareEntries={};
 for(const k of softwareSlots){const e=w.softwareEntries?.[k];if(!isObj(e))continue;
  if(!["fixed","seat","combined"].includes(e.pricing)||!["monthly","quarterly","annual"].includes(e.cadence)||!["estimate","quote","actual"].includes(e.status))throw Error("Invalid software entry");
  const seatCount=x=>{const n=amount(x,1000);if(n!==""&&!Number.isInteger(Number(n)))throw Error("Invalid seat count");return n;};
  if(!Array.isArray(e.features)||e.features.length>capabilities.length||e.features.some(f=>!capabilities.includes(f)))throw Error("Invalid software capability");
  out.softwareEntries[k]={pricing:e.pricing,base:amount(e.base),seatPrice:amount(e.seatPrice),seats:seatCount(e.seats),nextSeats:seatCount(e.nextSeats),cadence:e.cadence,due:date(e.due),status:e.status,features:[...new Set(e.features)]};
 }
 const x=w.softwareComparison;if(isObj(x))out.softwareComparison={current:amount(x.current),alternative:amount(x.alternative),verified:x.verified===true};
 if(w.engine!==undefined)out.engine=engineProgress(w.engine,lenient);
 // Guide progress: choices, dates and statuses only. Her free text stays in her browser.
 if(w.guide!==undefined){if(!isObj(w.guide))throw Error("Invalid guide progress");out.guide=globalThis.MMGuide.shareable(w.guide);}
 const firstName=typeof raw.firstName==='string'?raw.firstName.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,60):'';
 return {answers:o,work:out,...(raw.accountPlan===true?{accountPlan:true}:{}),...(raw.onboarding===true?{onboarding:true}:{}),...(firstName?{firstName}:{})};
}
const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",...headers}});
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");}
const query=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
const emailOf=x=>typeof x==="string"&&x.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim())?x.trim().toLowerCase():"";
function ready(env,url){return !!(env.DB&&env.PLAN_ORIGIN===url.origin&&url.protocol==="https:"&&env.RESEND_API_KEY&&env.PLAN_FROM_EMAIL&&env.RATE_PEPPER&&env.TURNSTILE_SECRET&&env.TURNSTILE_SITE_KEY);}
async function body(req){if(!req.headers.get("content-type")?.startsWith("application/json"))throw Error("Expected JSON");const reader=req.body?.getReader();if(!reader)throw Error("Body required");let size=0,parts=[];for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMIT){await reader.cancel();throw Error("Request too large");}parts.push(value);}const buffer=new Uint8Array(size);let i=0;for(const p of parts){buffer.set(p,i);i+=p.length;}return JSON.parse(new TextDecoder().decode(buffer));}
async function rate(env,key,max){const bucket=Math.floor(Date.now()/3600000),id=await hash(env.RATE_PEPPER+"|"+key+"|"+bucket);const r=await query(env,"INSERT INTO plan_rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",id,(bucket+2)*3600000).first();return r.count<=max;}
async function challenge(req,env,token){if(typeof token!=="string"||token.length>2048||!token)return false;const params=new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:req.headers.get("CF-Connecting-IP")||""});const r=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:params});if(!r.ok)return false;const v=await r.json();return v.success===true&&v.hostname===new URL(env.PLAN_ORIGIN).hostname&&v.action==="save_plan";}
function cookie(token,maxAge){return COOKIE+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge;}
function sessionToken(req){return req.headers.get("Cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);}
function guideFromSnapshot(snapshot) {
 return globalThis.MMGuide.build({knowledge:globalThis.MMGuideKnowledge,answers:snapshot.answers,progress:snapshot.work?.guide,sim:snapshot.work?.sim,asOf:new Date().toISOString().slice(0,10)});
}
/* The snapshot is her plan; the practice tables are a copy of it. A copy that cannot be written (a snapshot the
   engine cannot read, a row a table refuses) must never keep her from opening or saving her plan. */
async function project(env,p,saved){try{await storePractice(env,p,saved,guideFromSnapshot(saved),true);}catch(e){console.error("practice-projection","read",e?.name||"Error");}}
async function saveSnapshot(env,p,next,text){
 try{return await storePractice(env,p,next,guideFromSnapshot(next));}
 catch(e){console.error("practice-projection","save",e?.name||"Error");}
 // Saved without its copy. projected_revision stays behind, so the next open brings the tables up to date.
 return !!await query(env,"UPDATE practice_plans SET snapshot=?, revision=revision+1, updated_at=? WHERE id=? AND revision=? AND EXISTS(SELECT 1 FROM practice_members m WHERE m.practice_id=practice_plans.id AND m.user_id=? AND m.role IN ('owner','collaborator')) RETURNING revision",text,Date.now(),p.id,p.revision,p.user_id).first();
}
async function session(req,env){const token=sessionToken(req);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;return query(env,membershipQuery,await hash(token),Date.now()).first();}
export function accessFor(gate,record,now=Date.now()){if(gate!=='test')return 'free-preview';return record&&record.source==='staging-test'&&record.revoked_at==null&&Number.isFinite(record.active_until)&&record.active_until>now?'paid-test':'free-saved';}
async function access(env,id){if(env.PLAN_EXECUTION_GATE!=='test')return 'free-preview';return accessFor('test',await query(env,'SELECT source,active_until,revoked_at FROM plan_entitlements WHERE plan_id=?',id).first());}
const emailLabels={skin:"Facials and skincare",micro:"Microneedling",inject:"Injectables",devices:"Laser or energy-based treatments",body:"Body treatments",unsure:"Services still being decided"};
export function mailCopy(link,profile={},canonicalPlan=null,options={}){
 const services=(Array.isArray(profile.services)?profile.services:[]).filter(x=>Object.hasOwn(emailLabels,x)).map(x=>emailLabels[x]).join(", ")||"Your selected services";
 const priority=canonicalPlan?.items.find(i=>i.key===canonicalPlan.firstPriority?.itemKey);
 const quick=canonicalPlan?(priority?.action||"Open your workspace and review your starting point."):(profile.stage==="operating"?"Review recurring bills and upcoming renewals before adding new commitments.":profile.location==="secured"?"Review the requirements of your space and record existing equipment before ordering more.":profile.blocker==="digital"?"Check the capabilities already included in your existing tools before starting another subscription.":profile.blocker==="room"?"Confirm your intended services, room requirements and written quotes before buying equipment.":"Separate opening expenses, ongoing overhead and bills whose amounts are still unknown.");
 const why=canonicalPlan?.firstPriority?.why||"";
 // When her opening guide is attached, the email and the guide name the same next step.
 if(options.next?.title)return renderPlanEmail({link,firstName:options.firstName,services,title:options.next.title,action:options.next.action||'',why:'',hasReport:!!canonicalPlan,asOf:canonicalPlan?.asOf,preview:options.preview===true,guideAttached:options.guideAttached===true});
 return renderPlanEmail({link,firstName:options.firstName,services,title:priority?.title||'One useful next step',action:quick,why,guideAttached:options.guideAttached===true,hasReport:!!canonicalPlan,asOf:canonicalPlan?.asOf,preview:options.preview===true});
}
export function createPlanReport(raw,{asOf,origin,unverified=false}={}){
 const snapshot=cleanSnapshot(raw,{lenient:true}),returnUrl=globalThis.MMReport.stableReturnUrl(origin);
 if(!returnUrl)throw Error("A stable HTTPS return address is required.");
 // Before verification, use maintained labels so IDs and comparison keys cannot
 // become printable fallbacks for visitor-supplied text. Keep grouping intact.
 if(unverified){
  delete snapshot.firstName;
  const costs=(globalThis.MMKnowledge.snapshot||globalThis.MMKnowledge).records.filter(record=>record.library==='costs');
  for(const line of snapshot.work?.engine?.costLines||[]){const category=costs.find(record=>record.body.slot===line.slot);line.label=category?.body?.label||category?.title||'Recorded business expense';}
 }
 const plan=globalThis.MMEngineAdapter.buildSnapshot(snapshot,{asOf});
 const pdf=globalThis.MMPdf.buildPlan(plan,{firstName:snapshot.firstName||"",returnUrl});
 // The opening guide is built from the same answers and saved progress. A failure here never blocks the report.
 let guide=null,guidePdf="";
 try{
  guide=globalThis.MMGuide.build({answers:snapshot.answers,progress:snapshot.work?.guide,knowledge:globalThis.MMGuideKnowledge,asOf});
  guidePdf=globalThis.MMPdf.buildGuide(globalThis.MMGuideReport.model({answers:globalThis.MMGuide.foundationAnswers(snapshot.answers,snapshot.work?.guide,globalThis.MMGuideKnowledge),guide,canonical:plan,firstName:snapshot.firstName||"",returnUrl:globalThis.MMGuideReport.returnUrl(new URL(returnUrl).hostname,false)}));
 }catch(error){console.error("Opening guide unavailable:",error?.name||"Error");guide=null;guidePdf="";}
 return {plan,pdf,snapshot,returnUrl,filename:"medspa-milestone-launch-plan.pdf",guide,guidePdf,guideFilename:"medspa-milestone-opening-guide.pdf"};
}
/* A setup request from a verified plan. Only maintained labels and her enumerated answers are printed. */
export function setupRequestPayload({from,to,replyTo,decisionId,optionId,answers={}}){
 const decision=(globalThis.MMGuideKnowledge.decisions||[]).find(d=>d.id===decisionId&&d.options.some(o=>o.weCanSetUp));
 if(!decision)throw Error("Choose a setup we offer.");
 const option=decision.options.find(o=>o.id===optionId&&o.weCanSetUp);
 const reply=emailOf(replyTo);if(!reply)throw Error("A verified email is required.");
 const roles={np:"Nurse practitioner",rn:"Registered nurse",md:"Physician",pa:"Physician assistant",esthetician:"Esthetician",other:"Other",unsure:"Not sure"};
 const services=(Array.isArray(answers.services)?answers.services:[]).filter(x=>Object.hasOwn(emailLabels,x)).map(x=>emailLabels[x]).join(", ")||"Not given";
 const state=allowed.region.includes(answers.region)&&answers.region!=="undecided"?answers.region:"Not given";
 const text="SETUP REQUEST\n\nDecision: "+decision.title+"\nLeaning toward: "+(option?option.label:"No pick yet")+"\n\nRole: "+(roles[answers.role]||"Not given")+"\nState: "+state+"\nServices: "+services+"\n\nReply to this email to reach her at "+reply+".\nSent from a verified Medspa Milestone plan.";
 return {from,to:[to],reply_to:reply,subject:"Setup request: "+decision.title,text};
}
export function reportEmailPayload({from,to,link,report}){
 if(!report?.pdf?.startsWith("%PDF-")||!report.plan)throw Error("A generated plan report is required.");
 const hasGuide=typeof report.guidePdf==="string"&&report.guidePdf.startsWith("%PDF-"),next=hasGuide?report.guide?.next:null;
 return {from,to:[to],...mailCopy(link,report.snapshot.answers,report.plan,{firstName:report.snapshot.firstName,guideAttached:hasGuide,next:next?{title:next.title,action:next.kind==="decision"?"We recommend a good choice. You decide.":next.why}:null}),attachments:[{filename:report.filename,content:btoa(report.pdf)},...(hasGuide?[{filename:report.guideFilename,content:btoa(report.guidePdf)}]:[])]};
}
async function issue(env,id,email,targetView="results"){
 const saved=await query(env,'SELECT snapshot,verified_at FROM practice_plans WHERE id=?',id).first();if(!saved)throw Error('Plan not found');
 const account=targetView==="account";
 const report=account?null:createPlanReport(JSON.parse(saved.snapshot),{asOf:new Date().toISOString().slice(0,10),origin:env.PLAN_ORIGIN,unverified:!saved.verified_at});
 const token=rand(),digest=await hash(token),link=env.PLAN_ORIGIN+(account?"/account":"/assessment.html")+"#access="+token;
 const payload=account?{from:env.PLAN_FROM_EMAIL,to:[email],subject:"Open your Medspa Milestone account",
  text:"Use this private link once within 30 minutes to open your plan.\n\n"+link+"\n\nIf you did not request this email, ignore it."}:reportEmailPayload({from:env.PLAN_FROM_EMAIL,to:email,link,report});
 await query(env,"INSERT INTO plan_links(token_hash,plan_id,expires_at,target_view) VALUES(?,?,?,?)",digest,id,Date.now()+30*60000,targetView==="guide"?"guide":"results").run();
 try{
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":digest},body:JSON.stringify(payload)});
  if(!response.ok)throw Error("Email unavailable");
 }catch(error){await query(env,"DELETE FROM plan_links WHERE token_hash=?",digest).run();throw error;}
}
/* Helpers the purchase and Mini Plan routes share with the saved-plan API (Build 197). */
const tools={json,body,rate,hash,rand,cleanSnapshot:raw=>cleanSnapshot(raw),planCookie:(token,maxAge)=>cookie(token,maxAge)};
export const PRODUCT_PATHS=["/account","/account.html","/assessment","/assessment.html","/companion","/companion.html","/try","/try.html"];
const plan={async fetch(req,env,ctx){
 const url=new URL(req.url),path=url.pathname;
 // The test home stays on the assessment. This entry exercises the real landing page on the same test origin.
 if(path==="/landing" && env.PLAN_ORIGIN==="https://test.medspamilestone.com" && req.method==="GET"){
  return env.ASSETS.fetch(new Request(new URL("/",url),{headers:req.headers}));
 }
 // The marketing site leads to the app and never serves the product itself. A link from an email keeps its #access part: browsers carry it across.
 if(env.APP_ORIGIN&&env.APP_ORIGIN!==url.origin&&req.method==="GET"&&PRODUCT_PATHS.includes(path))return new Response(null,{status:302,headers:{Location:env.APP_ORIGIN+path+url.search,"Cache-Control":"no-store"}});
 if(env.APP_HOME&&(path==="/"||path==="/index.html")&&req.method==="GET")return new Response(null,{status:302,headers:{Location:env.APP_HOME,"Cache-Control":"no-store"}});
 // The Decision Library (Build 207): server-rendered guides, the feed /start reads and the sitemap.
 if(isGuidePath(path))return handleGuides(req,env,url);
 if(path==="/api/mini-plan"||path==="/api/mini-plan/unsubscribe"){if(!ready(env,url))return json({error:"The Mini Plan is not open yet."},503);return handleMiniPlan(req,env,ctx,path,tools);}
 if(path.startsWith("/api/buy/")){if(!ready(env,url))return json({error:"Purchases are not open yet."},503);return handleBuy(req,env,ctx,path,tools);}
 if(!path.startsWith("/api/plan/")){const asset=await env.ASSETS.fetch(req);if(path==="/assessment.html"||path==="/assessment"){const headers=new Headers(asset.headers);headers.set("Referrer-Policy","no-referrer");headers.set("Cache-Control","no-store");headers.set("X-Content-Type-Options","nosniff");headers.set("X-Frame-Options","SAMEORIGIN");headers.set("Content-Security-Policy","frame-ancestors 'self'");return new Response(asset.body,{status:asset.status,headers});}return asset;}
 if(path==="/api/plan/status"&&req.method==="GET")return json({available:ready(env,url),siteKey:ready(env,url)?env.TURNSTILE_SITE_KEY:null});
 if(path==="/api/plan/unsubscribe")return unsubscribe(env,req,url);
 if(!ready(env,url))return json({error:"Saved-plan service is not configured."},503);
 if(path==="/api/plan/test-webhook"&&req.method==="POST")return handleTestWebhook(req,env);
 if(req.method!=="GET"&&req.headers.get("Origin")!==env.PLAN_ORIGIN)return json({error:"Invalid origin."},403);
 try{
 if(path==="/api/plan/report"&&req.method==="GET"){
  const p=await session(req,env);if(!p)return json({error:"Open a verified email link first."},401);
  if(!await rate(env,"report:"+p.id,20))return json({error:"Too many report downloads. Try again later."},429);
  const report=createPlanReport(JSON.parse(p.snapshot),{asOf:new Date().toISOString().slice(0,10),origin:env.PLAN_ORIGIN});
  return new Response(report.pdf,{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+report.filename+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Plan-Revision":String(p.revision)}});
 }
 if(path==="/api/plan/setup-request"&&req.method==="POST"){
  const p=await session(req,env);if(!p)return json({error:"Save your plan by email first."},401);if(p.role!=="owner")return json({error:"Practice owner access required."},403);
  const inbox=emailOf(env.SETUP_REQUEST_EMAIL);if(!inbox)return json({error:"Setup requests are not open yet."},503);
  const b=await body(req);if(typeof b.decision!=="string"||b.option!==undefined&&typeof b.option!=="string")return json({error:"Choose a setup we offer."},400);
  if(!await rate(env,"setup:"+p.id,5))return json({error:"Too many requests. We already have yours."},429);
  const owner=await query(env,"SELECT email FROM practice_plans WHERE id=?",p.id).first();
  let payload;try{payload=setupRequestPayload({from:env.PLAN_FROM_EMAIL,to:inbox,replyTo:owner?.email,decisionId:b.decision,optionId:b.option||"",answers:JSON.parse(p.snapshot).answers});}catch(error){return json({error:"Choose a setup we offer."},400);}
  const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify(payload)});
  if(!sent.ok){console.error("Setup request email failed:",sent.status);return json({error:"We could not send that just now. Please try again."},502);}
  return json({ok:true},202);
 }
 if(path==="/api/plan/follow-up"&&req.method==="POST"){const p=await session(req,env);if(!p)return json({error:"Open your verified plan first."},401);if(p.role!=="owner")return json({error:"Practice owner access required."},403);const b=await body(req);if(typeof b.enabled!=="boolean")return json({error:"Choose whether to receive optional emails."},400);return json(await setPreference(env,p.id,b.enabled));}
 if(path==="/api/plan/test-checkout"&&req.method==="POST"){const p=await session(req,env);if(!p)return json({error:"Open your verified plan first."},401);if(p.role!=="owner")return json({error:"Practice owner access required."},403);if(!checkoutConfig(env))return json({error:"Test checkout is disabled."},503);if(await access(env,p.id)!=="free-saved")return json({error:"This plan already has access."},409);return json(await startTestCheckout(env,p));}
 if(req.method==="POST"&&(path==="/api/plan/account"||path==="/api/plan/request"||path==="/api/plan/reopen")){
 const b=await body(req),email=emailOf(b.email);if(!email)return json({error:"Enter a valid email."},400);
 if(!await rate(env,"ip:"+(req.headers.get("CF-Connecting-IP")||"unknown"),10)||!await rate(env,"email:"+email,4))return json({error:"Too many attempts. Try again later."},429);
 if(!await challenge(req,env,b.challenge))return json({error:"Please complete the verification and try again."},400);
 if(path.endsWith("/account")){
  if(!["signup","signin"].includes(b.mode))return json({error:"Choose an account action."},400);
  // Never accept plan content from an unverified visitor. Repeated requests share
  // the same empty workspace. Prefer an existing verified plan over a pending one.
  const send=async()=>{
   if(b.mode==="signup"){
    const empty=cleanSnapshot({accountPlan:true,onboarding:true,answers:{blocker:"unsure",stage:"planning",role:"unsure",region:"undecided",
     services:["unsure"],foundation:"new",location:"looking",owned:[],suppliers:"new",digital:[],team:"unsure",email:"unsure",budget:"unsure"}});
    const now=Date.now();
    await query(env,`INSERT INTO practice_plans(id,email,snapshot,created_at,updated_at)
     SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM practice_plans WHERE email=? AND
     (verified_at IS NOT NULL OR json_extract(snapshot,'$.onboarding')=1))`,crypto.randomUUID(),email,JSON.stringify(empty),now,now,email).run();
   }
   const existing=await query(env,`SELECT id FROM practice_plans WHERE email=? AND
    (verified_at IS NOT NULL OR json_extract(snapshot,'$.onboarding')=1)
    ORDER BY verified_at IS NOT NULL DESC,updated_at DESC LIMIT 1`,email).first();
   if(existing)await issue(env,existing.id,email,"account");
  };
  const work=send().catch(()=>console.error("Account link delivery failed"));
  if(ctx?.waitUntil)ctx.waitUntil(work);else await work;
 }else if(path.endsWith("/request")){const snapshot=JSON.stringify(cleanSnapshot(b.snapshot)),id=crypto.randomUUID(),now=Date.now();await query(env,"INSERT INTO practice_plans(id,email,snapshot,created_at,updated_at) VALUES(?,?,?,?,?)",id,email,snapshot,now,now).run();try{await issue(env,id,email,"guide");}catch(e){await query(env,"DELETE FROM practice_plans WHERE id=? AND verified_at IS NULL",id).run();throw e;}}
 else{
  // Answer reopen requests the same way whether or not an account exists; the email is prepared in the background.
  const p=await query(env,"SELECT id FROM practice_plans WHERE email=? AND verified_at IS NOT NULL ORDER BY updated_at DESC LIMIT 1",email).first();
  if(p){const work=issue(env,p.id,email).catch(()=>{});if(ctx?.waitUntil)ctx.waitUntil(work);else await work;}
 }
 return json({message:"If the address can receive this request, check your email for a one-time link."},202);
 }
 if(path==="/api/plan/claim"&&req.method==="POST"){const b=await body(req),t=b.token;if(typeof t!=="string"||!/^[a-f0-9]{64}$/.test(t))return json({error:"Invalid or expired link."},400);const now=Date.now(),p=await query(env,"UPDATE plan_links SET used_at=? WHERE token_hash=? AND used_at IS NULL AND expires_at>? RETURNING plan_id,target_view",now,await hash(t),now).first();if(!p)return json({error:"Invalid or expired link."},400);const token=rand();await env.DB.batch([query(env,"UPDATE practice_plans SET verified_at=COALESCE(verified_at,?) WHERE id=?",now,p.plan_id),query(env,"INSERT INTO plan_sessions(token_hash,plan_id,expires_at) VALUES(?,?,?)",await hash(token),p.plan_id,now+30*DAY)]);return json({ok:true,targetView:["results","costs","digital","journey","purchases","guide"].includes(p.target_view)?p.target_view:"results"},200,{"Set-Cookie":cookie(token,30*86400)});}
 if(path==="/api/plan/current"&&(req.method==="GET"||req.method==="PUT")){const p=await session(req,env);if(!p)return json({error:"Open a verified email link first."},401);if(url.searchParams.has("planId")&&url.searchParams.get("planId")!==p.id)return json({error:"Plan not found."},404);const mode=await access(env,p.id);if(req.method==="GET"){const saved=JSON.parse(p.snapshot);const projection=await query(env,"SELECT projected_revision FROM practices WHERE id=?",p.id).first();if(projection && projection.projected_revision<p.revision)await project(env,p,saved);return json({snapshot:saved,role:p.role,planId:p.id,revision:p.revision,access:mode,testCheckout:mode==="free-saved"&&!!checkoutConfig(env),followUp:p.role==="owner"?await preference(env,p.id):{available:false,subscribed:false}});}if(p.role==="advisor")return json({error:"This workspace is read-only."},403);if(mode==="free-saved")return json({error:"Your free plan remains available. Online execution saves require an active workspace entitlement."},402);const b=await body(req);if(b.planId!==p.id)return json({error:"Plan not found."},404);const snapshot=JSON.stringify(cleanSnapshot(b.snapshot));if(!Number.isInteger(b.revision)||b.revision!==p.revision)return json({error:"A newer version exists. Reopen it before saving."},409);const next=JSON.parse(snapshot);if(!await saveSnapshot(env,p,next,snapshot))return json({error:"A newer version exists. Reopen it before saving."},409);return json({planId:p.id,revision:p.revision+1,access:mode});}
 if(path==="/api/plan/logout"&&req.method==="POST"){const t=sessionToken(req);if(t&&/^[a-f0-9]{64}$/.test(t))await query(env,"DELETE FROM plan_sessions WHERE token_hash=?",await hash(t)).run();return json({ok:true},200,{"Set-Cookie":cookie("",0)});}
 return json({error:"Not found."},404);
 }catch(e){console.error("plan-api",path,e?.name||"Error");return json({error:"The saved-plan request could not be completed. Your local plan is unchanged."},400);}
},async scheduled(event,env,ctx){await runFollowUps(env,event.scheduledTime||Date.now());}};

// Only the website itself (https://medspamilestone.com) belongs in search results. Test and the app answer with
// X-Robots-Tag: noindex so Google drops their copies; public/_headers does the same for static files.
export function keepOutOfSearch(res,env){if(env.PLAN_ORIGIN==="https://medspamilestone.com")return res;const r=new Response(res.body,res);r.headers.set("X-Robots-Tag","noindex, nofollow");return r;}
export default {async fetch(req,env,ctx){return keepOutOfSearch(await plan.fetch(req,env,ctx),env);},scheduled:(event,env,ctx)=>plan.scheduled(event,env,ctx)};
