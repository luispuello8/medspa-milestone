/* Interactive problem-to-solution bridge. The roadmap is complete without JavaScript. */
(function(){
 'use strict';
 const mappings={
  location:{steps:['business','location','costs'],message:'Understand space requirements, compare costs and identify what needs confirmation before signing a lease.'},
  suppliers:{steps:['business','suppliers','room'],message:'Identify appropriate suppliers, account requirements and what belongs on your purchasing list.'},
  room:{steps:['suppliers','room','costs'],message:'Separate opening essentials from purchases that can wait. Build around what you already own.'},
  business:{steps:['business','digital','costs'],message:'Organize business requirements, technology decisions and expenses into manageable steps.'}
 };
 const buttons=Array.from(document.querySelectorAll('.bridge-prompt[data-priority]'));
 const cards=Array.from(document.querySelectorAll('#bridge-roadmap [data-milestone]'));
 const links=Array.from(document.querySelectorAll('a[data-bridge-cta]'));
 const response=document.getElementById('bridge-response');
 if(!buttons.length||!cards.length||!response)return;
 let active='';
 const initialText=response.textContent;
 const sample={blocker:'business',stage:'planning',role:'np',region:'Massachusetts',services:['inject','skin'],foundation:'started',location:'found',owned:['chair','light','stool','storage'],suppliers:'started',digital:['domain','email']};
 function snapshot(priority){
  const M=window.MMModel;
  if(!M)return;
  const a={...sample,blocker:priority||sample.blocker};
  try{
   const plan=M.build(a),welcome=M.welcome(a,plan,{});
   const target=document.getElementById('snapshot-priority');
   if(target&&welcome.next)target.textContent=welcome.next.title;
  }catch(err){/* Static illustrative fallback remains visible. */}
 }
 function select(priority){
  active=active===priority?'':priority;
  const entry=mappings[active];
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.priority===active)));
  cards.forEach(card=>card.classList.toggle('is-relevant',!!entry&&entry.steps.includes(card.dataset.milestone)));
  response.textContent=entry?entry.message:initialText;
  const product=(window.MMAppOrigin||'')+'/assessment';
  links.forEach(link=>link.setAttribute('href',active?product+'?priority='+encodeURIComponent(active):product));
  snapshot(active);
 }
 buttons.forEach(button=>button.addEventListener('click',()=>{const p=button.dataset.priority;if(Object.prototype.hasOwnProperty.call(mappings,p))select(p);}));
 snapshot('');

 // Gentle guidance: after 3 seconds in view with no interaction, a golden hand demonstrates a tap once.
 // Purely visual (nothing is selected), skipped for reduced motion and once the visitor has engaged.
 const wrap=document.querySelector('#how .emotion-questions');
 const hint=document.querySelector('#how .bridge-question-hint');
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let engaged=false,shown=false,timer=null;
 buttons.forEach(b=>['pointerenter','focus','click'].forEach(t=>b.addEventListener(t,()=>{engaged=true;clearTimeout(timer);})));
 function demo(){
  if(engaged||shown||!wrap||!hint||!buttons[0]||!wrap.animate)return;
  shown=true;
  const target=buttons[0],icon=hint.querySelector('svg');
  hint.classList.add('is-hinting');
  const box=wrap.getBoundingClientRect(),from=(icon||hint).getBoundingClientRect(),to=target.getBoundingClientRect();
  const hand=document.createElement('div');hand.className='bridge-ghost-hand';hand.setAttribute('aria-hidden','true');
  hand.innerHTML=icon?icon.outerHTML:'';wrap.appendChild(hand);
  const x0=from.left-box.left,y0=from.top-box.top,x1=to.left-box.left+to.width*.72,y1=to.top-box.top+to.height*.42;
  const move=hand.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(.9)',opacity:0},{transform:'translate('+x0+'px,'+y0+'px) scale(1)',opacity:1,offset:.18},{transform:'translate('+x1+'px,'+y1+'px) scale(1)',opacity:1}],{duration:1400,delay:500,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'});
  move.onfinish=()=>{
   const press=hand.animate([{transform:'translate('+x1+'px,'+y1+'px) scale(1)'},{transform:'translate('+x1+'px,'+y1+'px) scale(.82)'},{transform:'translate('+x1+'px,'+y1+'px) scale(1)'}],{duration:420,easing:'ease-in-out',fill:'forwards'});
   target.classList.add('is-demo-press');
   press.onfinish=()=>{
    setTimeout(()=>target.classList.remove('is-demo-press'),650);
    hand.animate([{opacity:1},{opacity:0}],{duration:450,delay:350,fill:'forwards'}).onfinish=()=>{hand.remove();hint.classList.remove('is-hinting');};
   };
  };
 }
 if(!reduce&&wrap&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{
   const visible=entries.some(e=>e.isIntersecting);
   clearTimeout(timer);
   if(visible&&!engaged&&!shown)timer=setTimeout(()=>{io.disconnect();demo();},3000);
  },{threshold:.6});
  io.observe(document.querySelector('#how .bridge-prompts')||wrap);
 }
})();
