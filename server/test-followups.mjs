/* Test-only follow-ups: one explicitly allowlisted recipient, disabled by default. */
import {dueFollowUps} from "./follow-up-policy.mjs";
const DAY=86400000,q=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("");}
const esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const views=["results","costs","digital","journey","purchases"];
export function testRecipient(env,email){return !!(env.PLAN_FOLLOWUP_MODE==="test"&&env.DB&&env.RESEND_API_KEY&&env.PLAN_FROM_EMAIL&&env.PLAN_FOLLOWUP_ADDRESS&&/^https:\/\/[^/]+$/.test(env.PLAN_ORIGIN||"")&&typeof email==="string"&&email!==""&&email.toLowerCase()===String(env.PLAN_FOLLOWUP_TEST_EMAIL||"").trim().toLowerCase());}
export function selectDue(contact,now){return dueFollowUps(contact,now).filter(x=>now<contact.consentAt+(x.day+1)*DAY)[0]||null;}
async function identity(env,id){return q(env,"SELECT id,email FROM practice_plans WHERE id=? AND verified_at IS NOT NULL",id).first();}
async function isPaid(env,email){return !!await q(env,"SELECT p.id FROM practice_plans p WHERE p.email=? AND (EXISTS(SELECT 1 FROM plan_test_orders o WHERE o.plan_id=p.id AND o.paid_at IS NOT NULL) OR EXISTS(SELECT 1 FROM plan_entitlements e WHERE e.plan_id=p.id AND e.revoked_at IS NULL AND e.active_until>?)) LIMIT 1",email,Date.now()).first();}
export async function preference(env,id){
 const p=await identity(env,id);if(!p)return {available:false,subscribed:false};
 const c=await q(env,"SELECT unsubscribed_at FROM plan_followup_consent WHERE email=?",p.email).first();
 const subscribed=!!c&&c.unsubscribed_at==null,canSubscribe=testRecipient(env,p.email)&&!await isPaid(env,p.email);
 return {available:subscribed||canSubscribe,subscribed,canSubscribe};
}
export async function setPreference(env,id,enabled){
 const p=await identity(env,id);if(!p)throw Error("Verified plan required");
 if(enabled===false){await q(env,"UPDATE plan_followup_consent SET unsubscribed_at=? WHERE email=? AND unsubscribed_at IS NULL",Date.now(),p.email).run();return preference(env,id);}
 if(enabled!==true||!testRecipient(env,p.email)||await isPaid(env,p.email))throw Error("Follow-up unavailable");
 const now=Date.now();
 await q(env,"INSERT INTO plan_followup_consent(email,plan_id,unsubscribe_token,consent_at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET plan_id=excluded.plan_id,unsubscribe_token=CASE WHEN unsubscribed_at IS NOT NULL THEN excluded.unsubscribe_token ELSE unsubscribe_token END,consent_at=CASE WHEN unsubscribed_at IS NOT NULL THEN excluded.consent_at ELSE consent_at END,unsubscribed_at=NULL",p.email,p.id,rand(),now).run();
 return preference(env,id);
}
export async function unsubscribe(env,req,url){
 const token=url.searchParams.get("token")||"";
 const headers={"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
 const page=(body,status=200)=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Email preferences · Medspa Milestone</title><body style="font:16px system-ui;max-width:500px;margin:48px auto;padding:16px;background:#faf4eb;color:#3b241b"><h1>Medspa Milestone</h1>'+body+'</body></html>',{status,headers});
 if(!env.DB||url.origin!==env.PLAN_ORIGIN||!/^[a-f0-9]{64}$/.test(token))return page("<p>This preference link is unavailable.</p>",400);
 if(req.method==="GET")return page('<p>Stop receiving optional launch follow-up emails? Your saved plan remains available.</p><form method="post" action="/api/plan/unsubscribe?token='+token+'"><button type="submit">Unsubscribe</button></form>');
 if(req.method!=="POST")return page("<p>Unsupported request.</p>",405);
 await q(env,"UPDATE plan_followup_consent SET unsubscribed_at=? WHERE unsubscribe_token=? AND unsubscribed_at IS NULL",Date.now(),token).run();
 return page("<p>Optional launch follow-up emails are turned off. Your saved plan is unchanged.</p>");
}
export async function runFollowUps(env,now=Date.now()){
 const email=String(env.PLAN_FOLLOWUP_TEST_EMAIL||"").trim().toLowerCase();if(!testRecipient(env,email))return {sent:0,reason:"disabled"};
 const c=await q(env,"SELECT c.*,p.snapshot FROM plan_followup_consent c JOIN practice_plans p ON p.id=c.plan_id WHERE c.email=? AND c.unsubscribed_at IS NULL AND p.verified_at IS NOT NULL",email).first();
 if(!c||await isPaid(env,email))return {sent:0,reason:"not-eligible"};
 const attempts=await q(env,"SELECT day FROM plan_followup_attempts WHERE email=?",email).all();
 const profile=JSON.parse(c.snapshot).answers;
 const tip=selectDue({verified:true,marketingConsent:true,paid:false,unsubscribed:false,consentAt:c.consent_at,stage:profile.stage,profile,sentDays:attempts.results.map(x=>x.day)},now);
 if(!tip)return {sent:0,reason:"not-due"};
 const claim=await q(env,"INSERT INTO plan_followup_attempts(email,day,state,attempted_at) VALUES(?,?,'claimed',?) ON CONFLICT(email,day) DO NOTHING RETURNING day",email,tip.day,now).first();
 if(!claim)return {sent:0,reason:"already-attempted"};
 const mark=(state,id=null)=>q(env,"UPDATE plan_followup_attempts SET state=?,completed_at=?,provider_id=? WHERE email=? AND day=? AND state='claimed'",state,Date.now(),id,email,tip.day).run();
 let digest="";
 try{
  const latest=await q(env,"SELECT unsubscribe_token FROM plan_followup_consent WHERE email=? AND unsubscribed_at IS NULL AND consent_at=? AND plan_id=?",email,c.consent_at,c.plan_id).first();
  if(!latest||await isPaid(env,email)){await mark("suppressed");return {sent:0,reason:"suppressed"};}
  const token=rand();digest=await hash(token);
  await q(env,"INSERT INTO plan_links(token_hash,plan_id,expires_at,target_view) VALUES(?,?,?,?)",digest,c.plan_id,now+2*DAY,views.includes(tip.route)?tip.route:"results").run();
  const link=env.PLAN_ORIGIN+"/assessment.html#access="+token,stop=env.PLAN_ORIGIN+"/api/plan/unsubscribe?token="+latest.unsubscribe_token,address=String(env.PLAN_FOLLOWUP_ADDRESS);
  const still=await q(env,"SELECT email FROM plan_followup_consent WHERE email=? AND unsubscribed_at IS NULL AND unsubscribe_token=? AND plan_id=?",email,latest.unsubscribe_token,c.plan_id).first();
  if(!still||await isPaid(env,email)){await q(env,"DELETE FROM plan_links WHERE token_hash=?",digest).run();await mark("suppressed");return {sent:0,reason:"suppressed"};}
  const text=tip.heading+"\n\n"+tip.body+"\n\nOpen your saved workspace: "+link+"\nOne-time link valid for 48 hours.\n\nUnsubscribe: "+stop+"\n"+address;
  const html='<div style="background:#faf4eb;padding:24px;color:#3b241b;font:16px Arial,sans-serif"><div style="max-width:520px;margin:auto;background:#fffdf9;padding:24px"><p style="color:#94502f;letter-spacing:2px">MEDSPA MILESTONE</p><h1 style="font:30px Georgia,serif">'+esc(tip.heading)+'</h1><p>'+esc(tip.body)+'</p><p><a style="background:#914524;color:white;padding:12px 16px;border-radius:8px;text-decoration:none" href="'+esc(link)+'">Open my practice plan</a></p><p style="font-size:12px">One-time link valid for 48 hours. <a href="'+esc(stop)+'">Unsubscribe</a><br>'+esc(address)+'</p></div></div>';
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"mm-followup-"+await hash(email+"|"+tip.day)},body:JSON.stringify({from:env.PLAN_FROM_EMAIL,to:[email],subject:"[STAGING] "+tip.subject,text,html,headers:{"List-Unsubscribe":"<"+stop+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}})});
  if(!r.ok)throw Error("Delivery failed");const result=await r.json();await mark("sent",typeof result.id==="string"?result.id:null);return {sent:1};
 }catch{await mark("uncertain");return {sent:0,reason:"requires-review"};}
}
