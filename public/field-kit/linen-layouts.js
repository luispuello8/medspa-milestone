/* The Founder Field Kit, Linen collection: what each resource says, read from her plan.
   Written by ChatGPT (PR #102, design/field-kit/linen-layouts.js). Build 237 (Claude) moved it here so the app and Node
   load the same file: window.MMFieldKit in a page, module.exports under Node. Nothing here writes to her plan.
   Build 239 (Claude): the lines under the titles, the small lines above and the closings of ChatGPT's eight reference
   designs (design/field-kit/samples/reference-layouts.json).
   Contract: docs/contracts/field-kit.md. Who edits what: docs/coordination.md.

     project(guide, manual, options) -> data   her practice name, colours, opening date and priced menu, plus the
                                               temporary inputs the screen passes in (never saved by this file)
     build(id, data, options)        -> spec   one resource: { id, layout, title, practice, colors, body, rows, qrUrl,
                                               subtitle, eyebrow, closing, missing[], canExport, formats[], demo }
     message(id, practice)           -> a copyable message
     preview(spec)                   -> a small HTML preview (the design gallery); the app draws with linen-render.js */
(function(root,factory){var api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.MMFieldKit=api;})(typeof globalThis==="object"?globalThis:this,function factory(){
"use strict";
const defs=[
["service-menu","Service menu","document",["practice","menu"]],
["cancellation-policy","Cancellation policy","document",["practice","notice","bookingContact","latePolicy","exceptionPolicy"]],
["client-welcome","Client welcome","card",["practice"]],
["business-contact","Business contact","landscape",["practice","contact"]],
["booking-qr","Booking QR","card",["practice","bookingUrl"]],
["books-are-open","Books are open","social",["practice","bookingUrl"]],
["coming-soon","Coming soon","social",["practice"]],
["business-hours","Business hours","document",["practice","hours"]],
["price-list","Price list","document",["practice","menu"]],
["gift-certificate","Gift certificate","landscape",["practice","giftValue","giftReference","giftTerms"]],
["thank-you","Thank-you card","landscape",["practice"]],
["review-request","Review request","card",["practice","reviewUrl"]],
["instagram-card","Follow us on Instagram","card",["practice","instagramHandle","instagramUrl"]],
["soft-opening","Soft opening invitation","social",["practice","eventDate","eventTime","eventLocation","rsvp"]],
["meet-provider","Meet your provider","social",["practice","providerName","providerIntro"]]
].map(([id,title,layout,required])=>({id,title,layout,required}));
const list=v=>Array.isArray(v)?v:[],str=v=>typeof v==="string"?v.trim():"",obj=v=>v&&typeof v==="object"?v:{};
const manualKeys=[...new Set(defs.flatMap(d=>d.required))].filter(k=>!["practice","menu","hours"].includes(k));
const usd=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:Number.isInteger(n)?0:2,minimumFractionDigits:Number.isInteger(n)?0:2}).format(n);
const validColor=v=>/^#[0-9a-f]{6}$/i.test(v);
const blank=v=>!v||/\[[^\]]+\]/.test(String(v));
function safeUrl(v,demo=false){try{let u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname&&(demo||!(/(^|\.)example\.(com|org|net)$|\.example$|^localhost$|\.test$/i.test(u.hostname)));}catch{return false;}}
function project(guide,manual={},options={}){
const g=obj(guide), v=obj(g.vision), m=obj(manual), f=obj(g.feasibility), b=obj(g.brand), offers=list(v.offerings);
const prices=[],seen=new Set(), omissions=[];
for(const o of offers){
 if(!o||!str(o.id)||seen.has(o.id))continue;
 seen.add(o.id);
 const amount=o.seriesAmount??o.amount;
 if(o.status!=="ready"||o.missing||!str(o.label)||typeof amount!=="number"||!Number.isFinite(amount)||amount<0){omissions.push(o.id);continue;}
 const name=str(o.label);
 const service=list(v.services).find(s=>s.id===o.service);
 const group=o.kind==="treatment"?(str(service?.name)||"Treatments"):({enhancement:"Enhancements",bundle:"Bundles",package:"Packages"}[o.kind]||"Other services");
 const duration=[o.seriesVisits?o.seriesVisits+" visits":"",o.minutes?o.minutes+" min"+(o.seriesVisits?" a visit":""):""].filter(Boolean).join(" · ");
 prices.push({id:o.id,name,group,price:usd(amount),duration});
}
const own=list(b.colors).filter(validColor), look=list(obj(list(b.palettes).find(p=>p&&p.chosen)).colors).filter(validColor);
const data={practice:str(g.practiceName),colors:(own.length?own:look).slice(0,6),openingDate:f.mode==="dated"?str(f.openingDate):"",menu:prices,omittedMenuIds:omissions};
for(const key of manualKeys)data[key]=str(m[key]);
data.hours=list(m.hours).filter(x=>x&&str(x.day)&&str(x.hours)).map(x=>({day:str(x.day),hours:str(x.hours)}));
data.logoLocalOnly=options.hasLocalLogo===true;
return data;
}
const qrKeys={"booking-qr":"bookingUrl","review-request":"reviewUrl","instagram-card":"instagramUrl"};
function build(id,data,options={}){
 const d=defs.find(x=>x.id===id);if(!d)throw Error("Unknown Field Kit resource");
 const p=obj(data),demo=options.demo===true;
 const missing=d.required.filter(k=>k==="menu"||k==="hours"?!list(p[k]).length:blank(p[k]));
 const key=qrKeys[id]||(id==="books-are-open"?"bookingUrl":"");if(key&&!safeUrl(p[key],demo)&&!missing.includes(key))missing.push(key);
 if((id==="service-menu"||id==="price-list")&&list(p.omittedMenuIds).length&&options.confirmPricedRowsOnly!==true)missing.push("confirmPricedRowsOnly");
 if(id==="gift-certificate"&&options.termsReviewed!==true)missing.push("termsReviewed");
 if(id==="cancellation-policy"&&options.termsReviewed!==true)missing.push("termsReviewed");
 if((id==="books-are-open"||id==="soft-opening")&&options.readyToAnnounce!==true)missing.push("readyToAnnounce");
 // A detail she has not typed yet shows in plain words (the approved samples: "[booking contact]", "[notice period]").
 const hint={practice:"your business name",bookingContact:"booking contact",notice:"notice period",latePolicy:"your confirmed fee, deposit and exception terms",exceptionPolicy:"your words for unexpected changes",contact:"email or phone",bookingUrl:"booking link",giftValue:"gift amount",giftReference:"certificate number",giftTerms:"your reviewed terms",reviewUrl:"review link",instagramHandle:"@yourhandle",instagramUrl:"Instagram link",eventDate:"day",eventTime:"time",eventLocation:"where",rsvp:"RSVP contact",providerName:"your name",providerIntro:"a line about you"};
 const v=k=>str(p[k])||"["+(hint[k]||k)+"]";
 const optionalLink=k=>safeUrl(p[k],demo)?p[k]:"";
 const title={
 "service-menu":"The treatment menu","price-list":"Your price list","cancellation-policy":"Appointment policy","client-welcome":"Welcome.","business-contact":"Let's connect.","booking-qr":"Make time for you.","books-are-open":"Books are open.","coming-soon":"Coming soon.","business-hours":"Hours of care","gift-certificate":"A little something for you.","thank-you":"Thank you.","review-request":"Your thoughts matter.","instagram-card":"Let's stay connected.","soft-opening":"A first look.","meet-provider":v("providerName")
 }[id];
 const body={
 "cancellation-policy":[["Rescheduling & cancellation","Please contact us at "+v("bookingContact")+" at least "+v("notice")+" before your visit to cancel or reschedule."],["Late cancellations & missed visits",v("latePolicy")],["Unexpected changes",v("exceptionPolicy")]],
 "client-welcome":[["","We are so glad you are here. Take a moment to settle in, ask questions and make yourself comfortable."]],
 "business-contact":[["",v("contact")],["",optionalLink("bookingUrl")]],
 "books-are-open":[["","Reserve your visit."],["",v("bookingUrl")]],
 "coming-soon":[["","A new space for you."]],
 "gift-certificate":[["Gift certificate",v("giftValue")],["Reference",v("giftReference")],["Terms",v("giftTerms")]],
 "thank-you":[["","It was a pleasure welcoming you. We hope to see you again soon."]],
 "booking-qr":[["","Scan to explore appointments."]],
 "soft-opening":[["",v("eventDate")+" · "+v("eventTime")],["",v("eventLocation")],["RSVP",v("rsvp")]],
 "meet-provider":[["",v("providerIntro")]]
 }[id]||[];
 const accent=obj({
 "service-menu":{subtitle:"A little time, just for you.",closing:"Reserve your moment."},
 "price-list":{subtitle:"A little time, just for you.",closing:"Reserve your moment."},
 "cancellation-policy":{subtitle:"Thoughtful care begins with mutual respect.",closing:"Thank you for respecting our time and yours."},
 "client-welcome":{subtitle:"Your moment starts here.",closing:"We look forward to caring for you."},
 "business-hours":{subtitle:"We look forward to welcoming you."},
 "thank-you":{subtitle:"For making time for yourself."},
 "review-request":{subtitle:"Share your honest experience.",closing:"Thank you for being here."},
 "instagram-card":{subtitle:v("instagramHandle")},
 "books-are-open":{eyebrow:"A new chapter"},
 "coming-soon":{eyebrow:"Something beautiful"},
 "soft-opening":{eyebrow:"You are invited"},
 "meet-provider":{eyebrow:"A personal welcome"}
 }[id]);
 return {id,layout:d.layout,title,subtitle:accent.subtitle||"",eyebrow:accent.eyebrow||"",closing:accent.closing||"",closingLink:(id==="service-menu"||id==="price-list"||id==="business-hours")?optionalLink("bookingUrl"):"",practice:v("practice"),colors:list(p.colors).filter(validColor),logoLocalOnly:p.logoLocalOnly===true,body,rows:id==="service-menu"||id==="price-list"?list(p.menu):id==="business-hours"?list(p.hours):[],qrUrl:qrKeys[id]&&safeUrl(p[qrKeys[id]],demo)?p[qrKeys[id]]:"",missing,canExport:!missing.length,formats:d.layout==="social"?["PNG"]:["PDF","PNG"],demo};
}
const communications={
 "appointment-reminder":"Hi! This is a friendly reminder of your appointment at {practice} on [date and time]. Please review the visit details and any instructions we sent you. If you need to reschedule, contact us at [booking contact]. We look forward to seeing you!",
 "client-follow-up":"Thank you for visiting {practice}. We hope you felt welcome and cared for. If you have questions about your visit, please contact us through the contact method in your visit instructions. We would love to hear your feedback when you have a moment."
};
function message(id,practice){return (communications[id]||"").replace("{practice}",()=>str(practice)||"[practice name]");}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function preview(spec){
 const s=spec, dark=["business-contact","books-are-open","thank-you","soft-opening"].includes(s.id), rose=["coming-soon","meet-provider","gift-certificate"].includes(s.id);
 const initials=str(s.practice).split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase();
 const groups=new Map();for(const row of s.rows){const key=row.group||"";if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
 const content=[...groups].map(([group,rows])=>(group?"<h3>"+esc(group)+"</h3>":"")+rows.map(row=>"<div class='ln-row'><span>"+esc(row.name||row.day)+"</span><small>"+esc(row.duration||"")+"</small><strong>"+esc(row.price||row.hours)+"</strong></div>").join("")).join("");
 return "<article class='ln-sheet ln-"+esc(s.layout)+(dark?" ln-dark":rose?" ln-rose":"")+"' aria-label='"+esc(s.title)+"'><header><span class='ln-monogram'>"+esc(initials)+"</span><b>"+esc(s.practice)+"</b></header><h2>"+esc(s.title)+"</h2><div class='ln-body'>"+content+s.body.map(([h,b])=>"<section>"+(h?"<h3>"+esc(h)+"</h3>":"")+"<p>"+esc(b)+"</p></section>").join("")+(s.qrUrl?"<div class='ln-qr-placeholder'>QR preview needs the local encoder<br><small>"+esc(s.qrUrl)+"</small></div>":"")+"</div>"+(s.demo?"<footer>DESIGN SAMPLE / FICTIONAL BUSINESS</footer>":"")+"</article>";
}
return {defs,project,build,message,preview,safeUrl,manualKeys,communications};
});
