/* Shared personalized assessment and business cost model. */
(function(root){
"use strict";
const B=root.MMModel;
const services=[["skin","Facials and skincare"],["micro","Microneedling"],["inject","Injectables"],["devices","Laser or energy-based treatments"],["body","Body treatments"],["unsure","Still deciding"]];
const has=(a,id)=>Array.isArray(a.services)&&a.services.includes(id);
const own=(a,id)=>Array.isArray(a.digital)&&a.digital.includes(id);
const Q=B.Q.flatMap(q=>q.id==="blocker"?[{...q,title:"What’s your biggest challenge right now?",hint:"Choose one. We’ll prioritize it in your personalized plan."}]:q.id==="services"?[
{id:"stage",title:"Where are you in your journey?",options:[["exploring","Exploring the idea"],["planning","Planning my practice"],["preparing","Preparing to open"],["operating","Already operating"]]},
{id:"services",title:"What services are you planning to offer?",hint:"Select all that apply. Your choices shape your equipment, supplies and cost plan.",type:"multi",required:true,exclusive:"unsure",options:services},
{id:"microDevice",title:"Where are you with microneedling equipment?",hint:"We will separate the equipment purchase from recurring supplies.",show:a=>has(a,"micro"),options:[["owned","I already own a device"],["consider","I am considering a device"],["unsure","Still deciding"]]}
]:q.id==="owned"?[{id:"team",title:"Who will work in your practice?",options:[["solo","Just me"],["team","Me and other staff"],["shared","Shared practice"],["unsure","Still deciding"]]},q]:q.id==="email"?[{id:"platform",title:"Which practice software do you already use?",hint:"Keep your existing tools and identify what needs verification.",show:a=>own(a,"booking"),options:[["ar","Aesthetic Record"],["gg","GlossGenius"],["square","Square"],["other","Another system"],["unsure","Not sure which plan"]]},q]:[q]);
function questions(a){return Q.filter(q=>q.id!=="budget"&&(!q.show||q.show(a))).map(q=>{
 if(q.id==="blocker")return {...q,options:q.options.filter(([id])=>id!=="costs"||a.blocker==="costs")};
 if(q.id==="target")return a.stage==="operating"?{...q,title:"When would you like to reach your next milestone?",hint:"An optional goal for your next change or improvement. You can leave this blank.",inputLabel:"Next milestone date (optional)"}:{...q,inputLabel:"Opening goal (optional)"};
 return q;
});}
function label(id,v){if(Array.isArray(v))return v.map(x=>label(id,x)).join(", ")||"Not decided";const q=Q.find(q=>q.id===id);return q?.options?.find(o=>o[0]===v)?.[1]||v||"Not decided";}
function valid(q,a){const v=a[q.id];if(q.type==="multi")return (!q.required&&v===undefined)||(Array.isArray(v)&&(!q.required||v.length>0)&&(!q.exclusive||!v.includes(q.exclusive)||v.length===1)&&v.every(x=>q.options.some(o=>o[0]===x)));return B.valid(q,a);}
/* Eight screens share the original answer keys. Conditional fields never add a screen. */
const screenDefinitions=[
 ["blocker","What’s your biggest challenge?",["blocker"]],
 ["stage","Where are you in your journey?",["stage"]],
 ["background","Tell us about your background",["role","region"]],
 ["services","What services would you love to offer?",["services","microDevice"]],
 ["setup","How far along is your setup?",["foundation","location"]],
 ["owned","What do you already own?",["owned"]],
 ["suppliers","Where are you with suppliers?",["suppliers"]],
 ["digital","What technology do you have?",["digital","platform"]]
];
function screens(a){
 const available=questions(a);
 return screenDefinitions.map(([id,title,keys])=>({id,title,fields:keys.map(k=>available.find(q=>q.id===k)).filter(Boolean)}));
}
function screenValid(screen,a){return screen.fields.every(q=>valid(q,a));}
function ready(a){return screens(a).every(screen=>screenValid(screen,a));}
/* Explicit unknown sentinels only in compatibility payloads; never assume a team or provider. */
function compatibleAnswers(a){return {...a,team:a.team||"unsure",email:a.email||"unsure",budget:a.budget||"unsure",target:a.target||""};}
/* The base model requires a budget choice. An unasked budget stays unknown in
   this compatibility payload; no range or answer is written to the profile. */
function legacy(a){return {...compatibleAnswers(a),services:has(a,"unsure")?"unsure":has(a,"inject")?(has(a,"skin")?"both":"inject"):has(a,"micro")||has(a,"devices")?"devices":"skin"};}
function build(a){
 if(!ready(a))throw Error("Assessment incomplete");
 const p=B.build(legacy(a));
 p.profile=[["Stage",label("stage",a.stage)],["Services",label("services",a.services)],["Team",label("team",a.team)],...p.profile.filter(x=>x[0]!=="Services"&&(x[0]!=="Budget"||a.budget)).map(([key,value])=>[a.stage==="operating"?({Budget:"Improvement budget","Opening goal":"Next milestone"}[key]||key):key,value])];
 p.items=p.items.filter(i=>i.id!=="skincare"&&i.id!=="clinicalreview");
 function add(id,title,why,how){p.tasks.push({id,area:"suppliers",title,why,how,unlock:"A more accurate purchasing and operating plan.",link:"",linkLabel:""});}
 function review(id,title,why){p.items.push({id,title,why,initial:"planned",reviewOnly:true});}
 if(has(a,"skin"))review("skin-review","Skincare products and suppliers","Compare professional account requirements, opening order and replenishment terms with the appropriate supplier and professional.");
 if(has(a,"micro")){review("micro-review",a.microDevice==="owned"?"Review your existing microneedling device":"Compare microneedling device options","Confirm exact model, intended use, qualifications, appropriate sourcing, compatible consumables and maintenance before committing.");add("micro-quote","Confirm microneedling equipment and supply quotes","Recurring supplies affect operating costs, even when you already own the device.","Ask the manufacturer or authorized supplier and qualified professional for model-specific requirements. Record your own pack price and monthly purchasing assumption in Costs.");}
 if(has(a,"devices")){review("energy-review","Energy-based equipment review","Confirm the model, intended use, premises, qualifications, training and compatible supplies.");add("energy-quote","Confirm device ownership costs","Equipment can introduce recurring consumable and maintenance costs.","Obtain written quotes and confirm the applicable professional and premises requirements.");}
 if(has(a,"inject"))add("inject-quote","Confirm authorized supplier and stock arrangements","Injectable services introduce supplier, storage and expiry questions.","Discuss the applicable arrangements with qualified professionals and authorized suppliers; record business-level quotes only.");
 if(has(a,"body"))add("body-review","Define your body-treatment setup","Requirements depend on the exact modality.","Identify intended service and equipment with a qualified professional before comparing quotes.");
 if(a.team==="team"||a.team==="shared")p.tasks.push({id:"staff-review",area:"business",title:"Organize roles and access",why:"Your practice includes other people.",how:"Confirm responsibilities, employment arrangements, training and account permissions.",unlock:"A clearer division of work."});
 if(own(a,"booking")){const t=p.tech.find(x=>x.id==="booking");t.title="Review "+label("platform",a.platform);t.why="Keep your existing platform while verifying the exact plan, booking, payment, forms, clinical workflow where applicable, permissions and privacy requirements. Avoid duplicate subscriptions.";}
 if(!a.budget)p.tasks.find(x=>x.id==="costs").why="You can add your budget when you are ready. Your cost record will use the amounts and quotes you choose to enter.";
 if(a.stage==="exploring"){
   const t=p.tasks.find(x=>x.id==="costs");t.title="Build a preliminary budget before committing";t.why="You are still exploring. Use ranges and quotes rather than treating the plan as a purchasing commitment.";
 }else if(a.stage==="operating"){
   const t=p.tasks.find(x=>x.id==="costs");t.title="Record your current operating commitments";t.why="Your practice is already operating. Start with actual recurring amounts, and keep proposed expansion costs separate.";
   const r=p.tasks.find(x=>x.id==="opening");r.title="Review remaining business and expansion questions";
 }
 p.first=B.next(p,{tasks:{}}).id;
 return p;
}

/* Itemized software replaces, rather than supplements, the aggregate line. */
const softwareSlots=[["practice","Practice software"],["booking","Scheduling"],["email","Business email"],["website","Website"],["forms","Forms"],["sms","Reminders and messaging"],["crm","CRM and marketing"],["payments","Payment tools"],["other","Other software"]];
const capabilities=[["booking","Booking"],["forms","Forms"],["sms","Reminders"],["crm","CRM"],["website","Website"],["payments","Payments"],["charting","Clinical records"],["email","Email"]];
function nonnegative(v,max=9999999){return v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;}
function seats(v){return nonnegative(v,1000)&&Number.isInteger(Number(v));}
function subscriptionRows(w={}){
 const entries=w.softwareEntries||{},out=[];
 for(const [id,title] of softwareSlots){
 const e=entries[id];if(!e)continue;
 const pricing=["fixed","seat","combined"].includes(e.pricing)?e.pricing:"fixed";
 const cadence=["monthly","quarterly","annual"].includes(e.cadence)?e.cadence:"monthly";
 const divisor=cadence==="annual"?12:cadence==="quarterly"?3:1;
 const fixed=pricing==="seat"?0:nonnegative(e.base)?Number(e.base):null;
 const per=pricing==="fixed"?0:nonnegative(e.seatPrice)?Number(e.seatPrice):null;
 const n=pricing==="fixed"?0:seats(e.seats)?Number(e.seats):null;
 const known=fixed!==null&&per!==null&&n!==null;
 const bill=known?Math.round((fixed+per*n)*100)/100:null;
 const next=pricing!=="fixed"&&fixed!==null&&per!==null&&seats(e.nextSeats)?Math.round((fixed+per*Number(e.nextSeats))/divisor*100)/100:null;
 out.push({id:"subscription-"+id,slot:id,title,group:"monthly",unit:"subscription",known,bill,total:known?Math.round(bill/divisor*100)/100:null,proposed:next,cadence,due:e.due||"",status:e.status||"estimate",features:capabilities.filter(([k])=>Array.isArray(e.features)&&e.features.includes(k)).map(([k])=>k)});
 }
 return out;
}
function softwareOverlaps(w){
 const rows=subscriptionRows(w);
 return capabilities.flatMap(([id,label])=>{const matches=rows.filter(r=>r.features.includes(id));return matches.length>1?[{label,tools:matches.map(r=>r.title)}]:[]});
}
function validSubscription(e){
 if(!e||!["fixed","seat","combined"].includes(e.pricing)||!["monthly","quarterly","annual"].includes(e.cadence)||!["estimate","quote","actual"].includes(e.status))return false;
 if(e.due&&!/^\d{4}-\d{2}-\d{2}$/.test(e.due))return false;
 if(![e.base,e.seatPrice].every(v=>v===""||nonnegative(v)))return false;
 if(![e.seats,e.nextSeats].every(v=>v===""||seats(v)))return false;
 return Array.isArray(e.features)&&e.features.every(v=>capabilities.some(([id])=>id===v));
}

function rows(a,p,w={}){
 const out=[],saved=w.costs||{},purchases=w.purchases||{};
 function add(id,title,group,unit="amount"){
 const x=saved[id]||{},amount=x.amount,qty=unit==="pack"?x.quantity:1;
 const cadence=group==="monthly"&&unit!=="pack"&&["monthly","quarterly","annual"].includes(x.cadence)?x.cadence:"monthly";
 const factor=group==="monthly"?(cadence==="annual"?1/12:cadence==="quarterly"?1/3:1):1;
 const known=amount!=null&&amount!==""&&Number.isFinite(Number(amount))&&Number(amount)>=0&&qty!=null&&qty!==""&&Number.isFinite(Number(qty))&&Number(qty)>=0;
 const bill=known?Math.round(Number(amount)*Number(qty)*100)/100:null;
 out.push({id,title,group,unit,amount:amount??"",quantity:qty??"",status:x.status||"estimate",cadence,due:typeof x.due==="string"?x.due:"",known,bill,total:known?Math.round(bill*factor*100)/100:null});
 }
 add("deposit","Deposit and initial space costs","startup");add("professional","Business and professional setup fees","startup");
 add("rent","Rent and shared charges","monthly");add("utilities","Electricity and utilities not included in rent","monthly");if(w.softwareMode==="itemized"){const sr=subscriptionRows(w);out.push(...(sr.length?sr:[{id:"subscription-needed",title:"Software details needed",group:"monthly",unit:"subscription",known:false,total:null,bill:null,status:"estimate",due:""}]));}else add("software","Software and communication subscriptions","monthly");add("insurance","Insurance","monthly");add("cleaning","Cleaning, laundry and waste","monthly");
 if(a.team==="team"||a.team==="shared")add("staff","Staff or shared operating commitments","monthly");
 if(has(a,"skin"))add("skin-stock","Skincare replenishment estimate","monthly");
 if(has(a,"micro")){if(a.microDevice!=="owned")add("micro-device","Microneedling device — upfront quote","startup");add("micro-packs","Compatible supply packs — monthly purchase estimate","monthly","pack");add("micro-service","Device maintenance","monthly");}
 if(has(a,"devices")){add("energy-device","Energy device upfront cost","startup");add("energy-supply","Energy device consumables and maintenance","monthly");}
 if(has(a,"inject"))add("inject-stock","Authorized supplier replenishment budget","monthly");
 if(has(a,"body"))add("body-supply","Body-treatment operating costs","monthly");
 p.items.filter(i=>!i.reviewOnly).forEach(i=>{const x=purchases[i.id]||{status:i.initial,cost:""};if(x.status==="owned"||x.status==="skip")return;const known=x.cost!==""&&x.cost!=null&&Number.isFinite(Number(x.cost))&&Number(x.cost)>=0&&["ordered","received"].includes(x.status);out.push({id:"purchase-"+i.id,title:i.title,group:"startup",unit:"purchase",known,total:known?Number(x.cost):null,status:"recorded"});});
 return out;
}
function commitments(r){return r.filter(x=>x.due&&x.unit!=="purchase").sort((a,b)=>a.due.localeCompare(b.due));}
function summary(r){return Object.fromEntries(["startup","monthly"].map(g=>{const xs=r.filter(x=>x.group===g);return [g,{known:Math.round(xs.reduce((n,x)=>n+(x.known?x.total:0),0)*100)/100,unknown:xs.filter(x=>!x.known).length,knownCount:xs.filter(x=>x.known).length}];}));}
/* Preparation records remain the owner's history. Profile edits request review
   for related categories; they never replace that history or confer approval. */
const documentContextFields={
 license:["region","role","services"],
 business:["region","role","services","foundation","location","team"],
 insurance:["region","role","services","microDevice","location","team","owned"],
 facility:["region","services","microDevice","location"],
 procedures:["region","role","services","microDevice","team"],
 privacy:["region","digital","platform","email","team"],
 oversight:["region","role","services","microDevice","team","foundation"]
};
const documentChangeLabels={
 region:"Your intended state changed.",role:"Your professional background changed.",
 services:"Your planned services changed.",microDevice:"Your microneedling equipment plans changed.",
 foundation:"Your business setup changed.",location:"Your space plans changed.",team:"Your team plans changed.",
 owned:"Your recorded equipment changed.",digital:"Your technology setup changed.",
 platform:"Your practice software changed.",email:"Your business email plans changed."
};
const documentStatuses=["not-started","gathering","prepared","discussed"];
function documentAnswer(value){return Array.isArray(value)?[...new Set(value)].sort():value??null;}
function documentContext(id,answers={}){
 return Object.fromEntries((documentContextFields[id]||[]).map(key=>[key,documentAnswer(answers[key])]));
}
function documentReviewReasons(entry={}){
 return [...new Set(Array.isArray(entry.reviewChanges)?entry.reviewChanges:[])].filter(key=>Object.hasOwn(documentChangeLabels,key)).map(key=>documentChangeLabels[key]);
}
function reconcileDocuments(before,after,w){
 for(const [id,fields] of Object.entries(documentContextFields)){
  const entry=w.docs?.[id];
  if(!entry||typeof entry!=="object"||Array.isArray(entry))continue;
  const recorded=(documentStatuses.includes(entry.status)&&entry.status!=="not-started")||!!entry.date||!!entry.note;
  if(!recorded)continue;
  const changed=fields.filter(key=>JSON.stringify(documentAnswer(before[key]))!==JSON.stringify(documentAnswer(after[key])));
  if(!changed.length)continue;
  entry.needsReview=true;
  entry.reviewChanges=[...new Set([...(Array.isArray(entry.reviewChanges)?entry.reviewChanges:[]),...changed])].filter(key=>fields.includes(key));
  entry.reviewContext=documentContext(id,after);
 }
}
function saveDocumentRecord(id,prior={},values={},answers={},reviewed=false){
 if(!Object.hasOwn(documentContextFields,id))throw Error("Unknown preparation category");
 const status=documentStatuses.includes(values.status)?values.status:documentStatuses.includes(prior.status)?prior.status:"not-started";
 const date=typeof values.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(values.date)&&!Number.isNaN(Date.parse(values.date))&&new Date(values.date).toISOString().slice(0,10)===values.date?values.date:"";
 const entry={...prior,status,date,note:typeof values.note==="string"?values.note.slice(0,160):""};
 if(reviewed===true){
  entry.needsReview=false;
  entry.reviewChanges=[];
  entry.reviewedContext=documentContext(id,answers);
  delete entry.reviewContext;
 }
 return entry;
}
function reconcile(before,after,w){const changed=k=>JSON.stringify(before[k])!==JSON.stringify(after[k]);let ids=[];if(["services","microDevice","region","role"].some(changed))ids.push("scope","room","suppliers","micro-quote","energy-quote","inject-quote","body-review","documents","opening","costs","space","tech");if(changed("location"))ids.push("space","rent","room","opening","costs");if(changed("owned"))ids.push("room","costs");if(["digital","platform","email"].some(changed))ids.push("tech","opening","costs");if(["team","foundation"].some(changed))ids.push("entity","staff-review","scope","opening","costs");if(changed("budget")||changed("stage"))ids.push("costs","opening");if(changed("suppliers"))ids.push("suppliers","micro-quote","energy-quote","inject-quote","opening");ids.forEach(id=>{if(w.tasks[id]?.done){w.tasks[id].done=false;w.tasks[id].needsReview=true;}});reconcileDocuments(before,after,w);}
function report(a,p,w){const r=rows(a,p,w),s=summary(r);return B.report(legacy(a),p).concat([{title:"Opening and operating cost snapshot",lines:["Known opening amounts: "+(s.startup.knownCount?"$"+s.startup.known.toFixed(2):"Not yet estimated")+"; "+s.startup.unknown+" missing amounts.","Known monthly equivalents: "+(s.monthly.knownCount?"$"+s.monthly.known.toFixed(2):"Not yet estimated")+"; "+s.monthly.unknown+" missing amounts.","Partial planning amounts; not a cash forecast. Avoid counting the same expense twice.",...r.map(x=>x.title+": "+(x.known?"$"+x.total.toFixed(2)+" ("+x.status+")":"Quote needed")+" — "+x.group+(x.group==="monthly"&&x.unit!=="pack"&&x.known&&x.bill!=null?" | bill $"+x.bill.toFixed(2)+" "+x.cadence:"")+(x.due?" | next due "+x.due:""))]}]);}

function scenario(a,work,enabled,owned){
 const next={...a,services:a.services.filter(x=>x!=="micro"&&x!=="unsure")};
 if(enabled){next.services.push("micro");next.microDevice=owned?"owned":"consider";}
 if(!next.services.length)next.services=["unsure"];
 const current=summary(rows(a,build(a),work)),proposed=summary(rows(next,build(next),work));
 return {answers:next,current,proposed};
}
function insights(a,p,w){
 const s=summary(rows(a,p,w)),out=[];
 const ceilings={under5:5000,"5to15":15000,"15to40":40000};
 if(ceilings[a.budget]&&s.startup.known>ceilings[a.budget])out.push({title:"Your recorded opening amounts exceed your budget range.",detail:"Review the known amounts before committing. Unquoted costs may add to the total.",target:"costs"});
 if(s.startup.unknown||s.monthly.unknown)out.push({title:"Your budget still has "+(s.startup.unknown+s.monthly.unknown)+" unpriced items.",detail:"Complete the missing quotes before relying on the total.",target:"costs"});
 if(w.softwareMode==="itemized"&&softwareOverlaps(w).length)out.push({title:"Review "+softwareOverlaps(w).length+" potentially overlapping software capabilities.",detail:"Based on the features you marked. Confirm actual workflows and contract obligations before cancelling anything.",target:"digital"});
 if(own(a,"booking")&&(own(a,"payments")||own(a,"website")))out.push({title:"Check for overlapping technology before subscribing again.",detail:"Your existing "+label("platform",a.platform)+" may include some of these capabilities. Verify your exact plan, workflow and contracts before replacing anything.",target:"digital"});
 if(a.location==="found")out.push({title:"Compare the full cost before signing.",detail:"Confirm permitted use, utilities, alterations and who pays for them.",target:"journey"});
 if(has(a,"micro"))out.push({title:"The device price is only part of the cost.",detail:"Confirm compatible supplies and maintenance for the exact model.",target:"costs"});
 return out;
}
function compareSoftware(amountA,amountB,verified){
 function validMoney(v){return v!==""&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0;}
 if(!validMoney(amountA)||!validMoney(amountB))return {known:false,verified:false};
 return {known:true,verified:verified===true,current:Number(amountA),alternative:Number(amountB),difference:Math.round((Number(amountA)-Number(amountB))*100)/100};
}
function segment(a){return {stage:a.stage,blocker:a.blocker,services:[...a.services],budget:a.budget};}


/* First-use guidance: choices record the owner's situation, not professional clearance. */
const stageNames={
 exploring:"Exploring your options",
 planning:"Planning your practice",
 preparing:"Preparing to open",
 operating:"Building on your existing practice"
};
const priorityNames={
 business:"business setup", location:"finding the right space", room:"knowing what to buy",
 suppliers:"finding suppliers", digital:"choosing the right technology",
 costs:"keeping costs under control", unsure:"finding a clear starting point"
};
/* Keep these tasks in the full plan. First-use guidance starts with orientation
   and organization; deferring an amount or quote never completes its task. */
const deferredGuidanceTasks=new Set(["costs","rent","micro-quote","energy-quote"]);

/* An unresolved answer cannot become known by checking off its task. */
function guidanceWork(p,w={}){
 const tasks={...w.tasks};
 for(const t of p.tasks){
  const entry=tasks[t.id];
  if(t.id==="region"||t.id==="services"||entry?.needsReview){
   tasks[t.id]={...entry,done:false};
  }
 }
 return {...w,tasks};
}

function readiness(p,w={},id){
 const t=p.tasks.find(x=>x.id===id);
 if(!t)return {available:false,eligible:false,done:false,blockedIds:[]};
 const current=guidanceWork(p,w);
 const done=key=>current.tasks[key]?.done===true;
 const unresolved=p.tasks.filter(x=>x.id==="region"||x.id==="services").map(x=>x.id);
 const gateIndex=unresolved.indexOf(id);
 const blocked=gateIndex>=0?unresolved.slice(0,gateIndex):unresolved.slice();
 const require=key=>{if(!done(key)&&!blocked.includes(key))blocked.push(key);};
 if(id==="room"){require("scope");require("space");}
 if(id==="rent")require("space");
 if(id==="documents")require("scope");
 if(id==="opening")p.tasks.filter(x=>x.id!==id).forEach(x=>require(x.id));
 const available=!done(id)&&blocked.length===0;
 return {available,eligible:available,done:done(id),blockedIds:blocked};
}

function priorityTasks(p,w={}){
 return B.priorityTasks(p,guidanceWork(p,w)).filter(t=>readiness(p,w,t.id).available);
}

function next(p,w={}){
 return priorityTasks(p,w)[0]||null;
}

function guidedNext(p,w={}){
 return priorityTasks(p,w).find(t=>!deferredGuidanceTasks.has(t.id))||null;
}

function taskGuidance(a={},p,w={},t){
 if(!t)return null;
 const operating=a.stage==="operating";
 const hasBooking=own(a,"booking");
 const namedPlatform=hasBooking&&["ar","gg","square"].includes(a.platform)?label("platform",a.platform):"your booking system";
 const hasRoomItems=p.items.some(item=>{
  if(item.reviewOnly)return false;
  const saved=w.purchases?.[item.id];
  return saved?["owned","received"].includes(saved.status):(a.owned||[]).includes(item.id);
 });
 const costTitle=operating?"Organize your current monthly costs":"Start your monthly cost plan";
 const copy={
  region:{
   title:"Choose your intended state", primaryLabel:"Choose my state",
   action:"Choose the state where you intend to operate. Your plan can then keep the relevant location questions together.",
   why:"Your intended state is still undecided. Choosing it gives the remaining questions a clearer starting point."
  },
  services:{
   title:"Choose the services to explore", primaryLabel:"Choose my services",
   action:"Select the services you are considering. You can choose more than one and update them later.",
   why:"Your service choices shape the questions about space, suppliers, equipment and recurring costs."
  },
  scope:{
   title:operating?"Review your service requirements":"Clarify the requirements for your services",
   primaryLabel:"Prepare my review question",
   action:operating?"Gather the confirmations you already have and record one requirement that needs a follow-up.":"Record one question about your services to take to the appropriate licensing authority or qualified adviser.",
   why:a.role==="unsure"?"Your professional role is still undecided. Clarifying that role and the requirements for your services helps you judge later decisions.":"Your role, services and intended state shape the requirements that need outside confirmation."
  },
  entity:{
   title:a.foundation==="reviewed"?"Keep your business decisions together":"Organize your business decisions",
   primaryLabel:"Organize my decisions",
   action:a.foundation==="reviewed"?"Record the setup decisions you have discussed and one question that still needs an answer.":"Gather one business setup or insurance decision you have made, or one question for your adviser.",
   why:a.foundation==="reviewed"?"You have already discussed your setup with qualified professionals. Keeping those decisions together helps you build on that work.":"A clear record helps you keep business setup decisions and outstanding questions in one place."
  },
  space:{
   title:a.location==="looking"?"Know what your space needs":a.location==="found"?"Review the space you have in mind":"Review the space you already have",
   primaryLabel:a.location==="looking"?"Outline my space needs":"Review my space",
   action:a.location==="looking"?"Write down one space requirement for your selected services before comparing locations.":"Record one question about intended use, layout or necessary changes to confirm with the property owner and relevant authorities.",
   why:a.blocker==="room"?"Your purchasing plan depends on the space and its requirements. This review comes before committing to room items.":a.location==="secured"?"You already have a space. Checking it against your services helps you plan the remaining setup.":"Your service plans and space requirements belong together before you commit to a location."
  },
  rent:{
   title:"Understand your space costs", primaryLabel:"Review my space costs",
   action:"Gather one known rent, utility or shared-charge amount and record any unanswered cost question.",
   why:"Your space costs may include more than rent. Keeping the known amounts together makes the remaining questions easier to see."
  },
  room:{
   title:hasRoomItems?"Build on your room setup":"Plan your treatment-room setup", primaryLabel:"Organize my room setup",
   action:"Review the items you already own and identify one remaining setup need.",
   why:hasRoomItems?"Your recorded items stay in the plan, so you can focus on what is still needed and avoid duplicate purchases.":"A focused setup list keeps your existing items and remaining needs together, based on your space and services."
  },
  suppliers:{
   title:a.suppliers==="accounts"?"Build on your supplier accounts":a.suppliers==="started"?"Follow up with a supplier":"Find your supplier starting point",
   primaryLabel:"Review supplier options",
   action:a.suppliers==="accounts"?"Choose an existing supplier account and note one account or replenishment question to confirm.":"Choose one relevant supplier and prepare a question about account requirements.",
   why:a.suppliers==="accounts"?"You already have supplier accounts. Keeping their requirements and open questions together helps you build on that work.":"Confirming account requirements helps you organize the right contacts before placing an order."
  },
  tech:{
   title:hasBooking||a.digital?.length?"Build on the tools you already use":"Choose your technology starting point",
   primaryLabel:hasBooking||a.digital?.length?"Review my existing tools":"Explore my technology needs",
   action:hasBooking?"Review "+namedPlatform+" and record which needs it already covers before comparing another subscription.":"Choose one business technology need to review. Keep any existing tools in your plan.",
   why:hasBooking?"You already use "+namedPlatform+". Checking your exact plan helps you identify gaps and possible overlap.":"Starting with one need keeps technology decisions manageable while you check what is already covered."
  },
  costs:{
   title:costTitle, primaryLabel:"Add a monthly cost",
   action:"Add one known recurring bill or estimate. Leave amounts you do not know blank.",
   why:operating?"Your practice is already operating. Start with an existing commitment to make the current costs easier to review.":a.blocker==="costs"?"Cost control is your priority. One known expense is a useful starting point for your monthly plan.":"Recording one known expense helps you see what is established and what still needs a quote."
  },
  documents:{
   title:"Organize your outside reviews", primaryLabel:"Record a review question",
   action:"Choose one document or confirmation to follow up on with the appropriate professional.",
   why:"Your plan can keep review questions and follow-up dates together without treating a completed task as professional approval."
  },
  opening:{
   title:operating?"Review remaining practice questions":"Review the remaining opening questions",
   primaryLabel:"Review remaining questions",
   action:"Bring outstanding confirmations and questions to the appropriate advisers before an opening or expansion decision.",
   why:"Your recorded progress helps organize the conversation. The actual professional and operating decisions remain outside this app."
  },
  "micro-quote":{
   title:"Check your microneedling supply costs", primaryLabel:"Prepare my supplier question",
   action:"Ask the appropriate supplier about compatible supplies and maintenance for the exact device model you use or are considering.",
   why:a.microDevice==="owned"?"You already own a device. Its model-specific supplies and maintenance still need to be included in your operating plan.":"The device quote and its recurring supplies belong in the same business cost comparison."
  },
  "energy-quote":{
   title:"Understand your device ownership costs", primaryLabel:"Prepare my quote questions",
   action:"Request written equipment, compatible consumable and maintenance quotes for the model you are considering.",
   why:"The equipment purchase is one part of the cost. Written model-specific quotes make the ongoing commitments clearer."
  },
  "inject-quote":{
   title:"Prepare your supplier questions", primaryLabel:"Prepare my supplier question",
   action:"Record one question about account terms, sourcing or stock arrangements for an authorized supplier and qualified professional.",
   why:"Your selected injectable services add supplier and stock questions that need appropriate external confirmation."
  },
  "body-review":{
   title:"Clarify your body-treatment setup", primaryLabel:"Record my setup question",
   action:"Identify the exact service or equipment you want to discuss with a qualified professional before comparing quotes.",
   why:"Body treatments can involve different setups. A clearer description helps you ask the relevant purchasing questions."
  },
  "staff-review":{
   title:"Organize your team's responsibilities", primaryLabel:"Record a team question",
   action:"Choose one responsibility or access question to confirm with the people involved in your practice.",
   why:"You indicated that other people will work in the practice. Clear responsibilities help you organize the setup."
  }
 };
 const details=copy[t.id]||{title:t.title,action:t.how,why:t.why,primaryLabel:"Start this step"};
 return {id:t.id,...details};
}

function taskReadiness(a,p,w={},id){
 const result=readiness(p,w,id);
 return {
  available:result.available,eligible:result.eligible,done:result.done,
  blockedBy:result.blockedIds.map(key=>{
   const t=p.tasks.find(x=>x.id===key);
   return {id:key,title:t?taskGuidance(a,p,w,t).title:key};
  })
 };
}

function roadmap(a,p,w={},limit=3){
 const count=Number.isFinite(Number(limit))?Math.max(0,Math.min(p.tasks.length,Math.floor(Number(limit)))):3;
 const simulated=guidanceWork(p,w),result=[],seen=new Set();
 /* Simulated completion only orders possible future steps. Each displayed status
    is calculated against actual work; nothing is saved or approved by this preview. */
 while(result.length<count){
  const t=B.priorityTasks(p,simulated).find(x=>!deferredGuidanceTasks.has(x.id));
  if(!t||seen.has(t.id))break;
  const status=taskReadiness(a,p,w,t.id);
  result.push({task:t,step:taskGuidance(a,p,w,t),...status,status:result.length===0?"current":"upcoming"});
  seen.add(t.id);
  simulated.tasks[t.id]={...simulated.tasks[t.id],done:true,needsReview:false};
 }
 return result;
}

function welcome(a,p,w={}){
 const t=guidedNext(p,w);
 const actual=guidanceWork(p,w);
 const pending=p.tasks.filter(x=>!actual.tasks[x.id]?.done);
 const deferredRemaining=pending.filter(x=>deferredGuidanceTasks.has(x.id)).length;
 const assets=[];
 if(a.location==="secured")assets.push("Space secured");
 else if(a.location==="found")assets.push("Space in mind");
 const platformName=own(a,"booking")&&["ar","gg","square"].includes(a.platform)?label("platform",a.platform):"";
 if(own(a,"booking"))assets.push(platformName?platformName+" in use":"Booking system in place");
 const ownedOptions=Q.find(q=>q.id==="owned").options;
 for(const [id,name] of ownedOptions){
  const saved=w.purchases?.[id];
  const recorded=saved?["owned","received"].includes(saved.status):(a.owned||[]).includes(id);
  if(recorded)assets.push(name);
 }
 const digitalAssets={domain:"Domain registered",email:"Business email set up",website:"Website in place",payments:"Payment setup identified"};
 for(const [id,name] of Object.entries(digitalAssets))if(own(a,id))assets.push(name);
 if(a.suppliers==="accounts")assets.push("Supplier accounts identified");
 if(a.foundation==="reviewed")assets.push("Business setup discussed with advisers");
 if(a.microDevice==="owned"&&has(a,"micro"))assets.push("Microneedling device already owned");
 const serviceNames=Array.isArray(a.services)?label("services",a.services):"Services still to explore";
 let title="Your practice is taking shape.";
 let recognition="We'll organize your choices into a clear starting point, one decision at a time.";
 if(a.stage==="operating"){
  title="Build on the practice you have.";
  recognition="Your existing practice is the starting point. We'll help you organize current commitments and the questions you want to work through next.";
 }else if(a.stage==="exploring"){
  title="Let's make your idea clearer.";
  recognition=has(a,"unsure")?"You can begin while you are still deciding. We'll start with the questions that help shape your idea.":"You've identified services to explore. We'll keep your choices together while you work through the next decisions.";
 }else if(a.location==="secured"&&platformName){
  recognition="Your space and "+platformName+" are already in place. We'll build your plan around what you have.";
 }else if(a.location==="secured"){
  recognition="You already have a space. We'll keep that progress in view as you organize the remaining setup.";
 }else if(assets.length){
  recognition="You've already put some pieces in place. We'll keep them in your plan and help you focus on the next decision.";
 }else if(has(a,"unsure")){
  title="A clear place to begin.";
  recognition="You can begin while you are still deciding. We'll help you turn the open questions into manageable next steps.";
 }
 const step=taskGuidance(a,p,w,t);
 return {
  title,recognition,scopeNote:recognition,
  stage:stageNames[a.stage]||"Your practice",
  priority:priorityNames[a.blocker]||priorityNames.unsure,
  assets,next:step,primaryLabel:step?.primaryLabel||(pending.length?"Open my full plan":"Review my plan"),
  hasDeferredWork:deferredRemaining>0,deferredRemaining,
  guideExhausted:!t&&pending.length>0,complete:pending.length===0,
  location:B.STATES.includes(a.region)?a.region:"State still to choose",
  services:serviceNames,budget:label("budget",a.budget)
 };
}

root.MMModel={...B,screens,screenValid,compatibleAnswers,welcome,roadmap,taskReadiness,next,priorityTasks,softwareSlots,capabilities,subscriptionRows,softwareOverlaps,validSubscription,scenario,insights,compareSoftware,segment,Q,questions,label,valid,ready,build,costRows:rows,costSummary:summary,commitments:commitments,reconcile,documentReviewReasons,saveDocumentRecord,report,focusNote:(a,p,w)=>B.focusNote(legacy(a),p,w)};
})(typeof window==="object"?window:globalThis);
