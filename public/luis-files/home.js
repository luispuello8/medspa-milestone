(()=>{
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const callouts=all('.callout');const media=matchMedia('(prefers-reduced-motion: reduce)'),tour=$('.tour'),stage=$('.stage'),story=$('.story'), phone=$('.phone'), paper=$('.book'),sun=$('.sun'),caps=all('.captions article'),tabs=all('[data-day]'),shots=all('.glass img');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),set=(el,k,v)=>el.style.setProperty(k,v);

let hero,photo,screenH=0,bar=0,topY=0,len=0,items=[],raf=0,resize=0,manual=0,part=-1;
function measure(){
 cancelAnimationFrame(resize);resize=0;
 hero=$('.hero'); photo=hero.querySelector('.portrait img');
 bar=0;
 screenH=innerHeight-bar;
 const interactive=!media.matches&&!hero.hidden;
 len=interactive && screenH>=story.offsetHeight+2 ? Math.round(Math.min(1020,screenH*1.19)):0;
 set(tour,'--stage-h',screenH+'px');set(tour,'--track-h',len+'px');set(tour,'--bar',bar+'px');
 tour.classList.toggle('scrub',len>0);
 topY=tour.getBoundingClientRect().top+scrollY-bar;
 const targets=all('.hero > :not(.portrait),#ruby .film,#ruby .ruby-copy,.letter,.weekend-example,.future,.opening,.index,.sampleArt,.outcome,#preview-label,#question,.note,.choice,.sheet,.benefits > :not(.inclusions),.inclusions li,.sprint-card,.terms > :not(.small),.example,.answers h2,.answers details,.end h2,.end a,.gift-head,.sequence');
 items=targets.map((el,i)=>{
  el.classList.add('scene');
  const bounds=el.getBoundingClientRect(),dy=Number(el.dataset.dy||0);
  return {el,h:el.offsetHeight,y:bounds.top+scrollY-dy-(story.contains(el)?Math.max(0,Math.min(len,scrollY-topY)):0),first:hero.contains(el),pinned:story.contains(el),index:i};
 });
 paint();
}
function panel(t){
 const turn1=ease((t-.14)/.22),turn2=ease((t-.64)/.22);
 const weights=[1-turn1,turn1-turn2,turn2];
 const pick=weights.indexOf(Math.max(...weights));
 caps.forEach((el,i)=>{
  const delta=1-weights[i],dir=t>i*.5?-1:1;
  el.style.opacity=String(weights[i]);
  el.style.transform='translateY('+(dir*delta*18)+'px)';
  if(pick!==part){
   el.setAttribute('aria-hidden',String(i!==pick));
   tabs[i].setAttribute('aria-pressed',String(i===pick));
  }
  callouts[i].style.opacity=String(weights[i]);
  callouts[i].style.transform='translateY('+(dir*delta*27)+'px) rotate('+(9+3*t)+'deg) scale('+(1-delta*.08)+')';
  set(tabs[i],'--tracked',String(i===0?1:i===1?turn1:turn2));
  if(i>0)shots[i].style.clipPath='inset('+(100*(1-(i===1?turn1:turn2)))+'% 0 0)';
 });
 part=pick;
}
function paint(){
 cancelAnimationFrame(raf);raf=0;
 const y=scrollY, h=innerHeight, enabled=!media.matches&&!hero.hidden;
 const hi=hero.offsetHeight,limit=document.documentElement.scrollHeight-h;
 const progress=enabled?ease(y/(hi||1)):0;
 const t=len?clamp((y-topY)/len):manual;
 const rise=enabled?ease((y+screenH-topY)/Math.max(screenH*.78,1)):1;
 const out=enabled?ease((y-topY-len)/Math.max(screenH*.84,1)):0;
 const motion=ease(t), amount=enabled?motion:0;
 const gallery=$('.sampleArt').getBoundingClientRect(),seen=enabled?ease((h-gallery.top)/Math.max(1,Math.min(h*.51,gallery.height))):1;
 $('.binding').style.transform='translate(' +(-10*seen)+'%,-1%) rotate('+(-9*seen)+'deg)';
 $('.papers').style.transform='rotate('+(4*seen)+'deg) translateY('+((1-seen)*14)+'%)';
 const include=$('.inclusions'),br=include.getBoundingClientRect();
 const art=$('.kit-art'),artY=art.getBoundingClientRect().top;
 const shown=enabled?ease((h-artY)/(art.offsetHeight+85)):1;
 const vignette=rise*(1-out);
 const squeeze=progress*progress;
 photo.style.scale=String(1+progress*.038);

 photo.style.opacity=String(1-progress*.85);

 hero.style.clipPath=progress?'inset(0 '+(squeeze*5)+'% 0 round '+(squeeze*50)+'px)':'none';
 const focus=document.activeElement;
 items.forEach(o=>{
  let a=o.y-y,b=a+o.h,el=o.el;
  if(o.pinned){a+=clamp((y-topY)/(len||1))*len;b=a+o.h}
  const area=Math.min(screenH*.29,210);
  const enter=(!enabled||o.first)?1:ease((h-a-6)/Math.max(1,Math.min(area,h+limit-o.y-7)));
  const leave=enabled?ease((b-bar)/Math.min(145,Math.max(75,o.h*.82))):1;
  let alpha=enter*leave,dy=(1-enter)*42-(1-leave)*20,dx=0;
  if(o.first){dy+=progress*16;alpha*=1-.2*progress}
  if(el.matches('.weekend-example'))set(el,'--circle',String(enabled?ease((h-a-o.h*.57)/Math.min(195,h*.25)):1));
  if(el.matches('.choice')){set(el,'--rule',String(enter));dx=(1-enter)*24}
  if(el.matches('.inclusions li'))dx=(1-enter)*-24;
  if(el.matches('#plan,.sprint-card')){
   const cut=1-enter;
   el.style.transform='perspective(1100px) rotateX('+(cut*8)+'deg) scale('+(1-cut*.052)+')';
   el.style.clipPath=cut?'inset(0 '+cut*7+'% 0 round '+(cut*32)+'px)':'none';
  }
  if(el.matches('h2')&&enabled)el.style.clipPath='inset(-12% -4% '+((1-enter)*90-12)+'% -4%)';
  else if(el.matches('h2'))el.style.clipPath='none';
  if(el.contains(focus)){alpha=1;dy=0;dx=0}
  const key=alpha.toFixed(4)+'/'+dy.toFixed(2)+'/'+dx.toFixed(2);
  if(el.dataset.last===key)return;
  set(el,'--dy',dy.toFixed(2)+'px');set(el,'--dx',dx.toFixed(2)+'px');set(el,'--opacity',alpha.toFixed(4));
  el.dataset.last=key;el.dataset.dy=String(dy);
 });
 set(include,'--line-run',String(enabled?clamp((h-br.top-55)/br.height):1));
 art.querySelector('.kit-paper').style.transform='translate('+(-26*(1-shown))+'%,'+(65*(1-shown))+'%) rotate('+(-8+16*(1-shown))+'deg)';
 art.querySelector('img').style.transform='translate('+(32*(1-shown))+'%,'+(78*(1-shown))+'%) rotate('+(7+9*(1-shown))+'deg)';
 panel(t);
 sun.style.transform='scale('+(.58+.42*vignette)+')';
 sun.style.opacity=String(vignette);
 paper.style.transform='translate('+(32*(1-rise)-12*out)+'%,'+((1-rise)*43-out*10)+'%) rotate('+(-9*vignette-amount*3)+'deg)';
 paper.style.opacity=String(vignette);
 phone.style.transform='translate('+(19*(1-rise)-amount*6)+'%,'+(34*(1-rise)-out*16)+'%) rotate('+(14-8*rise-9*amount)+'deg) scale('+(1+.049*amount)+')';
 phone.style.opacity=String(vignette);
}
function layout(){if(!resize)resize=requestAnimationFrame(measure)}
function request(){if(!raf)raf=requestAnimationFrame(paint)}
const ro=new ResizeObserver(layout);[document.body,$('main'),story,$('#week')].forEach(el=>ro.observe(el));
addEventListener('scroll',request,{passive:true});addEventListener('resize',layout);
media.addEventListener('change',layout);
document.fonts.ready.then(layout);
document.addEventListener('toggle',layout,true);
document.addEventListener('focusin',request);document.addEventListener('focusout',request);
tabs.forEach((btn,i)=>btn.addEventListener('click',()=>{
 manual=i*.5;
 if(len)window.scrollTo({top:topY+len*manual,behavior:media.matches?'instant':'smooth'});
 else paint()
}));
all('[data-plan]').forEach(el=>el.addEventListener('click',()=>{
 if(!media.matches)$('.sheet [aria-live]').animate([{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0px)'}],{duration:520,easing:'ease-out'});
 layout()
}));
measure();
})();

(()=>{
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s)),pages=all('.papers img'),cases=all('.outcome>div'),keys=all('[data-pick]'),d=$('#reader'),pane=$('.pane'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
let current=0;
function zoom(on){pane.classList.toggle('large',on);$('.magnify').textContent=on?'Zoom out':'Zoom in';pane.scrollTo(0,0)}
function read(){
 $('.pane img').src=pages[current].src;$('.pane img').alt=pages[current].alt;
 $('.counter').textContent='Example '+(current+1)+' / 4';zoom(false);
}
function select(next,motion=true){
 const prev=current;
 current=(next+4)%4;
 pages.forEach((img,i)=>{img.getAnimations().forEach(a=>a.cancel());img.hidden=i!==current;cases[i].hidden=i!==current;keys[i].setAttribute('aria-pressed',String(i===current))});
 if(d.open)read();
 if(prev===current||reduced.matches||!motion||d.open)return;
 pages[current].animate([{transform:'rotateY(-50deg) translateX(12%)',opacity:.15},{transform:'none',opacity:1}],{duration:530,easing:'cubic-bezier(.16,.73,.22,1)'});
 cases[current].animate([{transform:'translateY(9px)',opacity:0},{transform:'none',opacity:1}],{duration:450});
}
keys.forEach((b,i)=>b.onclick=()=>select(i));
all('[data-plan]').forEach(b=>b.addEventListener('click',()=>select({
    "life": 3,
    "own": 0,
    "rent": 1,
    "post": 2,
    "cost": 0
}[b.dataset.plan],false)));
$('.paperPile').onclick=()=>{read();d.showModal()};
$('.dismiss').onclick=()=>d.close();$('.magnify').onclick=()=>zoom(!pane.classList.contains('large'));
d.onclick=e=>{if(e.target===d)d.close()};
all('[data-step]').forEach(b=>b.onclick=()=>select(current+Number(b.dataset.step)));
d.onkeydown=e=>{if(!pane.classList.contains('large')&&['ArrowRight','ArrowLeft'].includes(e.key))select(current+(e.key==='ArrowRight'?1:-1))};
for(const el of [$('.paperPile'),pane]){
 let x=0,y=0;
 el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 el.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-x;
 if((el!==pane||!el.classList.contains('large'))&&Math.abs(dx)>55&&Math.abs(e.changedTouches[0].clientY-y)<42){select(current+(dx<0?1:-1));if(e.cancelable)e.preventDefault()}},{passive:false})
}
$('#visits').oninput=e=>{$('#uses').value=e.target.value;$('#difference b').textContent='$'+e.target.value+' less'};
all('.callout img').forEach((im,i)=>im.src=all('.glass img')[i].src);
select(0);read();
})();
