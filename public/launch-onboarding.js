(function(root){
"use strict";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const starter=()=>({blocker:"unsure",stage:"planning",services:["skin"],region:"undecided",role:"unsure",foundation:"new",location:"looking",team:"solo",owned:[],suppliers:"new",digital:[],email:"unsure",budget:"unsure",target:""});
const btn=(text,action,v="",kind="primary")=>`<button type="button" class="${kind==="link"?"linkbtn":kind==="secondary"?"btn secondary":"btn"}" data-action="${esc(action)}" data-value="${esc(v)}">${esc(text)}</button>`;
const icons={business:"M4 7h16v13H4z M8 7V4h8v3 M4 12h16",location:"M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z M12 7v6m-3-3h6",room:"M4 5v14m0-8h16v8m-16-3h16",suppliers:"m3 7 9-4 9 4-9 4-9-4m0 0v10l9 4 9-4V7M12 11v10",digital:"M3 4h18v13H3z M1 21h22m-13-4v4m4-4v4",costs:"M3 5h18v15H3z M3 10h18m-6 5h3",opening:"M5 2h10l4 4v16H5z M15 2v5h4M8 11h8m-8 4h8"};
function icon(k){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]||icons.business}"/></svg>`;}
function milestones(a,p,w,M){
 const sim=JSON.parse(JSON.stringify(w)),out=[],seen=new Set();sim.tasks=sim.tasks||{};
 for(let i=0;i<p.tasks.length&&out.length<3;i++){const t=M.next(p,sim);if(!t||seen.has(t.id))break;const x=M.welcome(a,p,sim).next;if(!x)break;out.push({task:t,step:x});seen.add(t.id);sim.tasks[t.id]={...sim.tasks[t.id],done:true};}
 return out;
}
function path(ctx){
 const steps=milestones(ctx.a,ctx.p,ctx.w,ctx.M);
 return `<ol class="welcome-path" aria-label="Suggested preparation sequence">${steps.map((r,i)=>`<li class="welcome-path-step ${i===0?"is-next":""}" style="--step:${i}"><span class="path-node">${icon(r.task.area)}</span><div><small>${["Start here","Next","Then"][i]}</small><strong>${esc(r.step.title)}</strong>${i===0?`<p>${esc(r.step.action)}</p>`:""}${i===0&&ctx.guided?btn("Start this step →","guide-task",r.task.id):""}</div></li>`).join("")}</ol>`;
}
function tools(ctx){
 const {a,V,M}=ctx,items=[];
 if(a.digital.includes("email"))items.push(["@","Business email","Keep your existing service"]);
 else if(a.email==="google")items.push(["G","Google Workspace","Email option to evaluate"]);
 else if(a.email==="microsoft")items.push(["M","Microsoft 365","Email option to evaluate"]);
 else items.push(["@","Business email","Compare Google Workspace and Microsoft 365"]);
 if(a.digital.includes("booking"))items.push(["✓",M.label("platform",a.platform),"Review the existing plan"]);
 else if(V)V.relevant(a,"software").slice(0,3).forEach(v=>items.push([v.name.charAt(0),v.name,"Compare exact plan"]));
 if(!a.digital.includes("domain"))items.push(["↗","Your domain","Compare registrars and hosting needs"]);
 return `<details class="welcome-tools"><summary>Your technology starting point <span aria-hidden="true">＋</span></summary><div class="welcome-tool-grid">${items.map(x=>`<div class="welcome-tool"><span aria-hidden="true">${esc(x[0])}</span><strong>${esc(x[1])}</strong><small>${esc(x[2])}</small></div>`).join("")}</div><p class="muted">Options to evaluate, not required purchases. Confirm exact capabilities and costs first.</p></details>`;
}
function summary(ctx){
 const x=ctx.M.welcome(ctx.a,ctx.p,ctx.w),sample=ctx.sample;
 const assets=x.assets.slice(0,3).map(v=>`<span class="welcome-chip"><span aria-hidden="true">✓</span>${esc(v)}</span>`).join("");
 return `<section class="frame welcome-frame" aria-label="${sample?"Example starter plan":"Personalized assessment summary"}">
 ${sample?`<div class="welcome-kicker">${icon("business")}<span>Illustrative starter plan</span></div>`:ctx.stair}
 <p class="eyebrow">${sample?"Explore before you personalize":"Your assessment is complete"}</p>
 <h1 tabindex="-1">${sample?"See how your journey could begin.":"Your practice is taking shape."}</h1>
 <p class="welcome-lead">${sample?"Explore an example solo skincare practice. These are sample assumptions, not recommendations tailored to you.":esc(x.scopeNote)}</p>
 <div class="welcome-profile"><span class="welcome-profile-icon">${icon("business")}</span><div><strong>${esc(x.stage)}</strong><small>${esc(x.location)} · ${esc(x.services)}</small></div></div>
 ${assets?`<div class="welcome-assets"><h2>What you already have</h2><div class="welcome-chips">${assets}</div>${x.assets.length>3?`<details><summary>See the rest</summary><div class="welcome-chips">${x.assets.slice(3).map(v=>`<span class="welcome-chip">${esc(v)}</span>`).join("")}</div></details>`:""}</div>`:""}
 <div class="welcome-section"><h2>Your path forward</h2><p>${sample?"A suggested sequence you can explore.":`You want help with ${esc(x.priority)}. Here's where we'll begin.`}</p>${path(ctx)}</div>
 ${tools(ctx)}
 <p class="welcome-keep">Your room, suppliers, technology and costs are organized into one plan.</p>
 <div class="welcome-actions">${sample?btn("Explore the starter workspace →","open-guide"):ctx.email?btn("Save & open my free plan →","guide-email"):btn("Open my free plan →","open-guide")}${!sample&&ctx.email?btn("Continue without email","open-guide","","link"):""}${sample?btn("Personalize my plan","personalize","","link"):btn("Download my free plan","download","","link")}</div>
 <p class="muted">${sample?"No email needed. Personalize it when you are ready.":"Free to explore. No payment required."}</p>${!sample?btn("Review my answers","edit","","link"):""}
 </section>`;
}
function guide(ctx){
 const x=ctx.M.welcome(ctx.a,ctx.p,ctx.w);
 return `<section class="frame welcome-frame guide-frame"><div class="guide-mark"><img src="/favicon.svg" alt=""><span aria-hidden="true"></span></div><p class="eyebrow">${ctx.sample?"Example practice":"Welcome to your practice plan"}</p><h1 tabindex="-1">One step at a time.</h1><p class="welcome-lead">You don’t need to figure everything out today. Let’s start with one useful decision.</p>${ctx.notice?`<p class="muted" role="status">${esc(ctx.notice)}</p>`:""}<div class="welcome-section">${x.next?path({...ctx,guided:true}):'<p>Your preparation steps are recorded. Review outstanding outside confirmations before operating or expanding.</p>'}</div>${tools(ctx)}<div class="welcome-actions">${btn("Explore my full workspace","guide-explore","","secondary")}${ctx.sample?btn("Personalize my plan","personalize","","link"):btn("Download my free plan","download","","link")}</div><p class="muted">The rest of your plan is here whenever you need it.</p></section>`;
}
root.MMOnboarding={starter,summary,guide,milestones};
})(window);
