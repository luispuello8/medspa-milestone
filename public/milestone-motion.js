/* Progressive enhancement: visible by default, no scroll hijacking. */
(function(){
  'use strict';
  if(!('IntersectionObserver' in window)||!window.matchMedia||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const selectors=['#how .emotion-copy','#how .emotion-questions p','#demo .section-intro','#details .eyebrow','#details h2','#details .journey-overview','#details .milestone-path li','#technology .clarity-intro','#technology .clarity-visual','#start .closing-copy','#start .closing-art'];
  const targets=Array.from(document.querySelectorAll(selectors.join(',')));
  const observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){if(entry.isIntersecting)reveal(entry.target);});
  },{threshold:0.08,rootMargin:'0px 0px 25px 0px'});
  function reveal(el){el.classList.remove('mm-reveal-pending');el.classList.add('mm-reveal-visible');observer.unobserve(el);}
  targets.forEach(function(el){
    const rect=el.getBoundingClientRect();
    if(rect.top<window.innerHeight+20)return;
    const siblings=el.parentElement?Array.from(el.parentElement.children).filter(function(x){return targets.includes(x);}):[];
    el.style.setProperty('--mm-delay',Math.min(Math.max(siblings.indexOf(el),0),3)*110+'ms');
    el.classList.add('mm-reveal-pending');
    observer.observe(el);
    el.addEventListener('focusin',function(){reveal(el);},{once:true});
  });
  function showAll(){targets.forEach(function(el){if(el.classList.contains('mm-reveal-pending'))reveal(el);});}
  window.addEventListener('beforeprint',showAll);
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.addEventListener)preference.addEventListener('change',function(e){if(e.matches)showAll();});
})();