// Run: node --test tests/personalized-workspace.test.mjs (Node 20+).
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import worker,{cleanSnapshot,accessFor,mailCopy} from "../server/plan-worker.mjs";
import {testRecipient,selectDue,runFollowUps} from "../server/test-followups.mjs";
import {checkoutConfig,matchesOrder} from "../server/test-checkout.mjs";
import {dueFollowUps} from "../server/follow-up-policy.mjs";
const w={};
new Function("window",["launch-model.js","launch-personalization.js","launch-vendors.js"].map(p=>readFileSync(new URL("../public/"+p,import.meta.url),"utf8")).join("\n"))(w);
const M=w.MMModel,V=w.MMVendor;
const p={blocker:"room",stage:"planning",services:["skin","micro"],microDevice:"consider",region:"Rhode Island",role:"np",foundation:"new",location:"looking",team:"solo",owned:["chair"],suppliers:"new",digital:["booking","payments"],platform:"gg",email:"google",budget:"5to15",target:""};
const work={tasks:{},purchases:{},costs:{"micro-device":{amount:"3000"},"micro-packs":{amount:"120",quantity:"3"},insurance:{amount:"1200",cadence:"annual",due:"2027-01-15"}}};
test("personalization and costs",()=>{
 assert.ok(M.ready(p));assert.ok(!M.ready({...p,services:["unsure","skin"]}));
 const s=M.costSummary(M.costRows(p,M.build(p),work));
 assert.equal(s.startup.known,3000);assert.equal(s.monthly.known,460);assert.ok(s.startup.unknown>0);
 assert.equal(M.scenario(p,work,false,false).proposed.monthly.known,100);
 assert.equal(M.scenario(p,work,true,true).proposed.startup.known,0);
 assert.equal(p.services.length,2);
 assert.equal(V.relevant(p,"software")[0].id,"gg");
 assert.ok(V.relevant(p,"equipment").some(x=>x.id==="skinpen"));
});
test("structured snapshot and access",()=>{
 const clean=cleanSnapshot({answers:p,work:{...work,paid:true,vendors:{gg:{status:"quoted",note:"local"},unknown:{status:"quoted"}},tasks:{entity:{done:true,notes:"local"}}}});
 assert.equal(clean.work.vendors.gg.status,"quoted");assert.equal(clean.work.vendors.gg.note,undefined);
 assert.equal(clean.work.vendors.unknown,undefined);assert.equal(clean.work.tasks.entity.notes,undefined);
 assert.equal(clean.work.paid,undefined);
 assert.equal(accessFor("test",null,900),"free-saved");
 assert.equal(accessFor("test",{source:"staging-test",active_until:1000,revoked_at:null},900),"paid-test");
 assert.equal(accessFor("test",{source:"staging-test",active_until:1000,revoked_at:1},900),"free-saved");
});
test("sandbox checkout and consent guards",()=>{
 const cfg={PLAN_EXECUTION_GATE:"test",STRIPE_CHECKOUT_MODE:"test",STRIPE_TEST_SECRET:"sk_test_example",STRIPE_TEST_WEBHOOK_SECRET:"whsec_example",STRIPE_TEST_PRICE_ID:"price_test",STRIPE_TEST_AMOUNT_CENTS:"20000",STRIPE_TEST_ACCESS_DAYS:"365"};
 assert.ok(checkoutConfig(cfg));assert.equal(checkoutConfig({...cfg,STRIPE_TEST_SECRET:"sk_live_example"}),null);
 const order={id:"order",session_id:"cs_test_abc",plan_id:"plan",amount_cents:20000,currency:"usd",price_id:"price_test"};
 const s={livemode:false,mode:"payment",payment_status:"paid",status:"complete",id:order.session_id,client_reference_id:"plan",metadata:{mm_test_order:"order"},amount_total:20000,currency:"usd",payment_intent:"pi_test",line_items:{data:[{quantity:1,price:{id:"price_test"},amount_total:20000,currency:"usd"}]}};
 assert.ok(matchesOrder(s,order));assert.ok(!matchesOrder({...s,livemode:true},order));assert.ok(!matchesOrder({...s,payment_status:"unpaid"},order));
 const now=2000000000,c={verified:true,marketingConsent:true,consentAt:now-7*86400000,stage:"planning",sentDays:[2]};
 assert.deepEqual(dueFollowUps(c,now).map(x=>x.day),[4,7]);
 for(const v of [{paid:true},{unsubscribed:true},{marketingConsent:false},{verified:false}])assert.equal(dueFollowUps({...c,...v},now).length,0);
});

test("itemized subscriptions replace aggregate and forecast seat growth without mutating costs",()=>{
 const entry={pricing:"combined",base:"120",seatPrice:"60",seats:"2",nextSeats:"4",cadence:"annual",status:"quote",due:"2027-01-15",features:["booking","forms"]};
 const w={softwareMode:"itemized",softwareEntries:{practice:entry,booking:{...entry,pricing:"fixed",base:"30",cadence:"monthly",features:["booking"]}},costs:{software:{amount:"900"}}};
 const rows=M.costRows(p,M.build(p),w),sub=M.subscriptionRows(w);
 assert.equal(sub[0].bill,240);assert.equal(sub[0].total,20);assert.equal(sub[0].proposed,30);
 assert.ok(!rows.some(r=>r.id==="software"));
 assert.equal(M.costSummary(rows).monthly.known,50);
 assert.equal(M.costSummary(M.costRows(p,M.build(p),{...w,softwareMode:"aggregate"})).monthly.known,900);
 assert.equal(M.softwareOverlaps(w)[0].label,"Booking");
 assert.ok(!M.validSubscription({...entry,seats:"2.5"}));
 assert.equal(M.subscriptionRows({softwareEntries:{practice:{...entry,base:""}}})[0].known,false);
 const clean=cleanSnapshot({answers:p,work:w});
 assert.equal(clean.work.softwareEntries.practice.nextSeats,"4");assert.equal(clean.work.costs.software.amount,"900");
 assert.throws(()=>cleanSnapshot({answers:p,work:{...w,softwareEntries:{practice:{...entry,seats:"2.5"}}}}));
});
test("follow-up staging allowlist, consent, location and non-catchup windows",async()=>{
 const DAY=86400000,c={verified:true,marketingConsent:true,consentAt:0,stage:"planning",profile:{location:"secured"},sentDays:[]};
 const env={PLAN_FOLLOWUP_MODE:"test",DB:{},RESEND_API_KEY:"fake",PLAN_FROM_EMAIL:"test",PLAN_FOLLOWUP_ADDRESS:"address",PLAN_ORIGIN:"https://example.com",PLAN_FOLLOWUP_TEST_EMAIL:"test@example.com"};
 assert.ok(testRecipient(env,"test@example.com"));assert.ok(!testRecipient(env,"other@example.com"));assert.ok(!testRecipient({...env,PLAN_FOLLOWUP_MODE:"off"},"test@example.com"));
 assert.equal(selectDue(c,2*DAY).route,"purchases");assert.equal(selectDue(c,4*DAY).day,4);
 assert.equal(selectDue(c,3*DAY),null);
 for(const v of [{paid:true},{unsubscribed:true},{marketingConsent:false},{sentDays:[2]}])assert.equal(selectDue({...c,...v},2*DAY),null);
 assert.equal((await runFollowUps({})).reason,"disabled");
 assert.equal(typeof worker.scheduled,"function");await worker.scheduled({scheduledTime:2*DAY},{});
 const msg=mailCopy("https://example.com/#access=test",{services:["skin","micro"],stage:"planning",location:"secured"});
 assert.ok(msg.text.includes("Microneedling"));assert.ok(msg.text.includes("space"));
});
