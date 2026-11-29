/* Stripe sandbox integration. Deliberately rejects live keys, live events and live sessions.
 * Requires explicitly configured test price, duration, origin and webhook signing secret.
 * No public purchase terms, live billing, renewal, or refund automation is enabled.
 */
const DAY=86400000;
const query=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
const validId=(s,prefix)=>typeof s==="string"&&s.startsWith(prefix)&&/^[A-Za-z0-9_]+$/.test(s);
export function checkoutConfig(env){
 const amount=Number(env.STRIPE_TEST_AMOUNT_CENTS),days=Number(env.STRIPE_TEST_ACCESS_DAYS);
 if(env.PLAN_EXECUTION_GATE!=="test"||env.STRIPE_CHECKOUT_MODE!=="test"||
 !/^sk_test_[A-Za-z0-9_]+$/.test(env.STRIPE_TEST_SECRET||"")||
 !/^whsec_[A-Za-z0-9]+$/.test(env.STRIPE_TEST_WEBHOOK_SECRET||"")||
 !validId(env.STRIPE_TEST_PRICE_ID,"price_")||
 !Number.isSafeInteger(amount)||amount<50||amount>1000000||
 !Number.isSafeInteger(days)||days<1||days>3650)return null;
 return {price:env.STRIPE_TEST_PRICE_ID,amount,days,currency:"usd"};
}
async function stripe(env,path,body,key){
 const headers={Authorization:"Bearer "+env.STRIPE_TEST_SECRET};
 if(body){headers["Content-Type"]="application/x-www-form-urlencoded";headers["Idempotency-Key"]=key;}
 const r=await fetch("https://api.stripe.com/v1/"+path,{method:body?"POST":"GET",headers,body:body?new URLSearchParams(body):undefined});
 if(!r.ok)throw Error("Stripe test request failed");
 return r.json();
}
export function matchesOrder(session,order){
 const items=session?.line_items?.data;
 return !!(session&&order&&session.livemode===false&&session.mode==="payment"&&session.payment_status==="paid"&&session.status==="complete"&&
 session.id===order.session_id&&session.client_reference_id===order.plan_id&&session.metadata?.mm_test_order===order.id&&
 session.amount_total===order.amount_cents&&session.currency===order.currency&&
 Array.isArray(items)&&items.length===1&&items[0].quantity===1&&items[0].price?.id===order.price_id&&
 items[0].amount_total===order.amount_cents&&items[0].currency===order.currency&&validId(session.payment_intent,"pi_"));
}
export async function verifySignature(raw,header,secret,now=Date.now()){
 if(typeof header!=="string"||header.length>4096||!secret)return false;
 const parts=header.split(",").map(x=>x.trim().split("="));
 const ts=parts.find(x=>x[0]==="t")?.[1];
 if(!ts||!/^\d{10,12}$/.test(ts)||Math.abs(Math.floor(now/1000)-Number(ts))>300)return false;
 const enc=new TextEncoder(),key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
 for(const p of parts){if(p[0]!=="v1"||!/^([a-f0-9]{64})$/i.test(p[1]||""))continue;const sig=Uint8Array.from(p[1].match(/../g),b=>parseInt(b,16));if(await crypto.subtle.verify("HMAC",key,sig,enc.encode(ts+"."+raw)))return true;}
 return false;
}
export async function startTestCheckout(env,plan){
 const config=checkoutConfig(env);
 if(!config||!plan?.id)throw Error("Test checkout unavailable");
 const now=Date.now(),id=crypto.randomUUID();
 await query(env,"INSERT INTO plan_test_orders(id,plan_id,price_id,amount_cents,currency,access_days,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(plan_id) DO NOTHING",id,plan.id,config.price,config.amount,config.currency,config.days,now).run();
 const order=await query(env,"SELECT * FROM plan_test_orders WHERE plan_id=?",plan.id).first();
 if(!order||order.state!=="pending"||order.price_id!==config.price||order.amount_cents!==config.amount||order.access_days!==config.days)throw Error("Existing test order requires review");
 let session;
 if(order.session_id)session=await stripe(env,"checkout/sessions/"+encodeURIComponent(order.session_id));
 else {
  session=await stripe(env,"checkout/sessions",{
   mode:"payment","payment_method_types[0]":"card","line_items[0][price]":order.price_id,"line_items[0][quantity]":"1",
   client_reference_id:plan.id,"metadata[mm_test_order]":order.id,"payment_intent_data[metadata][mm_test_order]":order.id,
   success_url:env.PLAN_ORIGIN+"/assessment.html?test_checkout=returned",cancel_url:env.PLAN_ORIGIN+"/assessment.html?test_checkout=cancelled"
  },"mm-test-"+order.id);
  if(session.livemode!==false||!validId(session.id,"cs_test_")||session.client_reference_id!==plan.id)throw Error("Not a test checkout");
  await query(env,"UPDATE plan_test_orders SET session_id=? WHERE id=? AND session_id IS NULL",session.id,order.id).run();
 }
 if(session.livemode!==false||session.status!=="open"||session.id!==order.session_id&&order.session_id!=null||typeof session.url!=="string"||new URL(session.url).origin!=="https://checkout.stripe.com")throw Error("Test checkout not open");
 return {url:session.url,amount:order.amount_cents,accessDays:order.access_days,testOnly:true};
}
async function readBounded(req){
 const reader=req.body?.getReader();if(!reader)throw Error("Missing event");
 const decoder=new TextDecoder(),chunks=[];let total=0;
 for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>262144){await reader.cancel();throw Error("Event too large");}chunks.push(decoder.decode(value,{stream:true}));}
 chunks.push(decoder.decode());return chunks.join("");
}
export async function handleTestWebhook(req,env){
 if(!checkoutConfig(env))return new Response("Test checkout disabled",{status:503});
 let raw;try{raw=await readBounded(req);}catch{return new Response("Invalid event",{status:400});}
 if(!await verifySignature(raw,req.headers.get("Stripe-Signature"),env.STRIPE_TEST_WEBHOOK_SECRET))return new Response("Invalid signature",{status:400});
 let event;try{event=JSON.parse(raw);}catch{return new Response("Invalid event",{status:400});}
 if(event.livemode!==false)return new Response("Live events not accepted",{status:400});
 try{
  if(event.type==="checkout.session.completed"){
   const id=event.data?.object?.id;if(!validId(id,"cs_test_"))return new Response("Ignored");
   const order=await query(env,"SELECT * FROM plan_test_orders WHERE session_id=?",id).first();
   if(!order)return new Response("Unknown test order",{status:409});
   if(order.state==="revoked"||order.state==="paid")return new Response("Already handled");
   const session=await stripe(env,"checkout/sessions/"+encodeURIComponent(id)+"?expand%5B%5D=line_items");
   if(!matchesOrder(session,order))return new Response("Order not paid or mismatched",{status:409});
   const intent=await stripe(env,"payment_intents/"+encodeURIComponent(session.payment_intent)+"?expand%5B%5D=latest_charge");
   const charge=intent.latest_charge;
   if(intent.livemode!==false||intent.status!=="succeeded"||intent.amount_received!==order.amount_cents||intent.currency!==order.currency||!charge||charge.amount_refunded>0||charge.disputed===true){
    await query(env,"UPDATE plan_test_orders SET state='revoked',payment_intent=? WHERE id=? AND state='pending'",session.payment_intent,order.id).run();return new Response("Payment not eligible");
   }
   const now=Date.now();
   await env.DB.batch([
    query(env,"UPDATE plan_test_orders SET state='paid',payment_intent=?,paid_at=? WHERE id=? AND state='pending'",session.payment_intent,now,order.id),
    query(env,"INSERT INTO plan_entitlements(plan_id,source,active_until,created_at) SELECT plan_id,'staging-test',paid_at+access_days*?,paid_at FROM plan_test_orders WHERE id=? AND state='paid' ON CONFLICT(plan_id) DO UPDATE SET active_until=excluded.active_until,revoked_at=NULL WHERE plan_entitlements.created_at<=excluded.created_at",DAY,order.id)
   ]);
  }else if(event.type==="charge.refunded"||event.type==="charge.dispute.created"){
   const obj=event.data?.object,pi=obj?.payment_intent;
   if(validId(pi,"pi_")){
    const intent=await stripe(env,"payment_intents/"+encodeURIComponent(pi));
    const id=intent.metadata?.mm_test_order;
    if(typeof id==="string"&&id.length<=64)await env.DB.batch([
     query(env,"UPDATE plan_test_orders SET state='revoked',payment_intent=COALESCE(payment_intent,?) WHERE id=? AND (payment_intent IS NULL OR payment_intent=?)",pi,id,pi),
     query(env,"UPDATE plan_entitlements SET revoked_at=? WHERE plan_id IN (SELECT plan_id FROM plan_test_orders WHERE id=? AND state='revoked' AND payment_intent=?)",Date.now(),id,pi)
    ]);
   }
  }
  return new Response("OK");
 }catch{return new Response("Test webhook processing failed",{status:500});}
}
