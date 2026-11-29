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
  links.forEach(link=>link.setAttribute('href',active?'/assessment?priority='+encodeURIComponent(active):'/assessment'));
  snapshot(active);
 }
 buttons.forEach(button=>button.addEventListener('click',()=>{const p=button.dataset.priority;if(Object.prototype.hasOwnProperty.call(mappings,p))select(p);}));
 snapshot('');
})();
