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
function questions(a){return Q.filter(q=>!q.show||q.show(a));}
function label(id,v){if(Array.isArray(v))return v.map(x=>label(id,x)).join(", ")||"Not decided";const q=Q.find(q=>q.id===id);return q?.options?.find(o=>o[0]===v)?.[1]||v||"Not decided";}
function valid(q,a){const v=a[q.id];if(q.type==="multi")return (!q.required&&v===undefined)||(Array.isArray(v)&&(!q.required||v.length>0)&&(!q.exclusive||!v.includes(q.exclusive)||v.length===1)&&v.every(x=>q.options.some(o=>o[0]===x)));return B.valid(q,a);}
function ready(a){return questions(a).every(q=>valid(q,a));}
function legacy(a){return {...a,services:has(a,"unsure")?"unsure":has(a,"inject")?(has(a,"skin")?"both":"inject"):has(a,"micro")||has(a,"devices")?"devices":"skin"};}
function build(a){
 if(!ready(a))throw Error("Assessment incomplete");
 const p=B.build(legacy(a));
 p.profile=[["Stage",label("stage",a.stage)],["Services",label("services",a.services)],["Team",label("team",a.team)],...p.profile.filter(x=>x[0]!=="Services")];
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
function reconcile(before,after,w){const changed=k=>JSON.stringify(before[k])!==JSON.stringify(after[k]);let ids=[];if(["services","microDevice","region","role"].some(changed))ids.push("scope","room","suppliers","micro-quote","energy-quote","inject-quote","body-review","documents","opening","costs","space","tech");if(changed("location"))ids.push("space","rent","room","opening","costs");if(changed("owned"))ids.push("room","costs");if(["digital","platform","email"].some(changed))ids.push("tech","opening","costs");if(["team","foundation"].some(changed))ids.push("entity","staff-review","scope","opening","costs");if(changed("budget")||changed("stage"))ids.push("costs","opening");if(changed("suppliers"))ids.push("suppliers","micro-quote","energy-quote","inject-quote","opening");ids.forEach(id=>{if(w.tasks[id]?.done){w.tasks[id].done=false;w.tasks[id].needsReview=true;}});if(ids.includes("documents"))Object.values(w.docs||{}).forEach(d=>d.status="gathering");}
function report(a,p,w){const r=rows(a,p,w),s=summary(r);return B.report(legacy(a),p).concat([{title:"Opening and operating cost snapshot",lines:["Known opening amounts: $"+s.startup.known.toFixed(2)+"; "+s.startup.unknown+" missing amounts.","Known monthly equivalents: $"+s.monthly.known.toFixed(2)+"; "+s.monthly.unknown+" missing amounts.","Partial planning amounts; not a cash forecast. Avoid counting the same expense twice.",...r.map(x=>x.title+": "+(x.known?"$"+x.total.toFixed(2)+" ("+x.status+")":"Quote needed")+" — "+x.group+(x.group==="monthly"&&x.unit!=="pack"&&x.known&&x.bill!=null?" | bill $"+x.bill.toFixed(2)+" "+x.cadence:"")+(x.due?" | next due "+x.due:""))]}]);}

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


/* First-use guidance: assessment choices are preferences/evidence, not readiness scores. */
function welcome(a,p,w={}){
 const t=B.next(p,w),done=w.tasks||{};
 const stages={exploring:"Exploring your options",planning:"Planning your practice",preparing:"Preparing to open",operating:"Building on your existing practice"};
 const priority={business:"business setup",location:"finding the right space",room:"knowing what to buy",suppliers:"finding suppliers",digital:"choosing the right technology",costs:"keeping costs under control",unsure:"finding a clear starting point"};
 const actions={
  region:"Choose the state you intend to operate in, even if you haven't chosen a space yet.",
  services:"Write down the services you want to explore first. You can change them as you learn.",
  scope:"Write down your intended services and ask the appropriate licensing authorities or qualified advisers what you and your practice need to have in place.",
  entity:"Gather the business setup and insurance decisions you've already made. Identify one unanswered question to take to your advisers.",
  space:a.location==="looking"?"List the space requirements for your selected services before touring locations.": "Check your intended use, layout and who is responsible for any necessary changes with the property owner and appropriate authorities.",
  rent:"Gather the rent, deposit, utilities and shared charges for your space.",
  room:"Review the items you already own, then identify the next item that genuinely needs a quote.",
  suppliers:"Choose one relevant supplier and ask for their account requirements and opening-order terms.",
  tech:"Start by listing the tools you already use. Compare one practice platform against the capabilities you still need.",
  costs:"Enter one known bill or written quote. Leave unpriced items blank.",
  documents:"Identify one document or outside confirmation you still need to obtain.",
  opening:"Review remaining outside confirmations with your qualified advisers."
 };
 const names={scope:"Clarify which requirements apply to your services",space:a.location==="looking"?"Know what your space needs":"Check the space you have",room:"Build your purchasing list",tech:"Review your existing tools first",costs:"Start with one real expense",suppliers:"Find the right supplier starting point",entity:"Organize your business decisions",region:"Choose your intended state",services:"Narrow your service menu"};
 const assets=[];
 if(a.location==="secured")assets.push("Space secured");else if(a.location==="found")assets.push("Space in mind");
 if(a.owned&&a.owned.length)assets.push(a.owned.length+" room item"+(a.owned.length===1?"":"s")+" already owned");
 if(a.digital&&a.digital.length)assets.push(a.digital.length+" digital tool"+(a.digital.length===1?"":"s")+" already identified");
 if(a.suppliers==="accounts")assets.push("Supplier accounts identified");
 if(a.foundation==="reviewed")assets.push("Business setup discussed with advisers");
 if(a.microDevice==="owned"&&has(a,"micro"))assets.push("Microneedling device already owned");
 const reasons={scope:"Your role, intended services and location affect which requirements need outside confirmation. This is not a determination of authorization.",space:"Knowing your room and its requirements helps you avoid purchases that do not fit.",tech:"Start with what you have so you do not pay twice for capabilities.",costs:"A real quote or bill is more useful than a made-up startup total."};
 const next=t?{id:t.id,title:names[t.id]||t.title,action:actions[t.id]||t.how,why:reasons[t.id]||t.why}:null;
 return {stage:stages[a.stage]||"Your practice",priority:priority[a.blocker]||priority.unsure,assets,next,location:a.region==="undecided"?"Location not decided":a.region,services:label("services",a.services),budget:label("budget",a.budget),scopeNote:a.stage==="operating"?"We'll help you organize what you already have and review any gaps, not treat you as if you're starting from zero.":"We'll keep the things you've already decided and guide you through what remains."};
}

root.MMModel={...B,welcome,softwareSlots,capabilities,subscriptionRows,softwareOverlaps,validSubscription,scenario,insights,compareSoftware,segment,Q,questions,label,valid,ready,build,costRows:rows,costSummary:summary,commitments:commitments,reconcile,report,focusNote:(a,p,w)=>B.focusNote(legacy(a),p,w)};
})(typeof window==="object"?window:this);
