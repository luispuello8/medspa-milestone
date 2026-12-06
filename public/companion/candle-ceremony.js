/* Shared, presentation-only milestone ceremony. No plan writes, storage or remote assets.
   Original vector artwork and optional synthesized sound. Only the calling flow completes a milestone. */
(function(root){
'use strict';
let serial=0;
const escFallback=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function candleArt(id){
 const ref=s=>'url(#'+id+'-'+s+')';
 return '<svg class="mmc-art" viewBox="0 0 440 338" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+
 '<defs>'+
 '<radialGradient id="'+id+'-room" cx=".5" cy=".34" r=".72"><stop stop-color="#392c22"/><stop offset=".56" stop-color="#1b1613"/><stop offset="1" stop-color="#0d0b0a"/></radialGradient>'+
 '<radialGradient id="'+id+'-warm" cx=".5" cy=".35" r=".66"><stop stop-color="#d99a43" stop-opacity=".44"/><stop offset=".3" stop-color="#b5722c" stop-opacity=".20"/><stop offset="1" stop-color="#b5722c" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="'+id+'-halo"><stop stop-color="#fff0ae" stop-opacity=".68"/><stop offset=".19" stop-color="#ffc166" stop-opacity=".27"/><stop offset=".55" stop-color="#e4a04c" stop-opacity=".08"/><stop offset="1" stop-color="#e4a04c" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="'+id+'-wax"><stop stop-color="#776655"/><stop offset=".14" stop-color="#b8a58d"/><stop offset=".36" stop-color="#ece0c7"/><stop offset=".57" stop-color="#ded0b5"/><stop offset=".85" stop-color="#a18d74"/><stop offset="1" stop-color="#66513e"/></linearGradient>'+
 '<linearGradient id="'+id+'-warmwax" x1=".14" y1="0" x2=".68" y2="1"><stop stop-color="#fff1c7" stop-opacity=".9"/><stop offset=".42" stop-color="#ffda9c" stop-opacity=".24"/><stop offset="1" stop-color="#c2915a" stop-opacity="0"/></linearGradient>'+
 '<radialGradient id="'+id+'-melt" cx=".5" cy=".38" r=".64"><stop stop-color="#7e6347"/><stop offset=".32" stop-color="#baa280"/><stop offset=".72" stop-color="#ecddbf"/><stop offset="1" stop-color="#b19a7a"/></radialGradient>'+
 '<radialGradient id="'+id+'-liquid"><stop stop-color="#fff4ca"/><stop offset=".3" stop-color="#ffcc81"/><stop offset=".74" stop-color="#dfb276" stop-opacity=".46"/><stop offset="1" stop-color="#dfb276" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="'+id+'-fire" x1="0" y1="1" x2=".34" y2="0"><stop stop-color="#6d89b5" stop-opacity=".75"/><stop offset=".12" stop-color="#ffb25a"/><stop offset=".48" stop-color="#fff3ca"/><stop offset=".82" stop-color="#f5c26b"/><stop offset="1" stop-color="#dd8731" stop-opacity=".8"/></linearGradient>'+
 '<linearGradient id="'+id+'-core" x1=".4" y1="1" x2=".6" y2="0"><stop stop-color="#7188af" stop-opacity=".9"/><stop offset=".18" stop-color="#fff9e5"/><stop offset=".7" stop-color="#fff1c1"/><stop offset="1" stop-color="#ffdd9d" stop-opacity=".5"/></linearGradient>'+
 '<linearGradient id="'+id+'-stone" x1="0" y1="0" x2=".1" y2="1"><stop stop-color="#69503b"/><stop offset=".2" stop-color="#4c392c"/><stop offset=".82" stop-color="#231b16"/><stop offset="1" stop-color="#110e0d"/></linearGradient>'+
 '<linearGradient id="'+id+'-rim"><stop stop-color="#38281e"/><stop offset=".45" stop-color="#a27a50"/><stop offset=".58" stop-color="#c59a66"/><stop offset="1" stop-color="#35261d"/></linearGradient>'+
 '<filter id="'+id+'-blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>'+
 '<filter id="'+id+'-soft" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.5"/></filter>'+
 '</defs>'+
 '<rect width="440" height="338" fill="'+ref('room')+'"/>'+
 '<g opacity=".17" fill="none" stroke="#967b62" stroke-width=".7"><path d="M-40 274 124 99Q220-24 316 99L480 274"/><path d="M-20 300 128 118Q220 7 312 118L460 300"/></g>'+
 '<g class="mmc-ambient"><rect width="440" height="338" fill="'+ref('warm')+'"/><ellipse cx="220" cy="131" rx="174" ry="139" fill="'+ref('halo')+'"/></g>'+
 '<g class="mmc-camera">'+
 '<ellipse cx="220" cy="307" rx="131" ry="12" fill="#060504" opacity=".68" filter="'+ref('blur')+'"/>'+
 '<path d="M87 279Q220 259 353 279V302Q220 322 87 302Z" fill="'+ref('stone')+'"/>'+
 '<ellipse cx="220" cy="279" rx="133" ry="18" fill="#554334"/><ellipse cx="220" cy="278" rx="131" ry="16.5" fill="#6b5139"/>'+
 '<path d="M87 281Q220 310 353 281" fill="none" stroke="'+ref('rim')+'" stroke-width="1.7" opacity=".85"/>'+
 '<g class="mmc-reflection"><ellipse cx="220" cy="279" rx="60" ry="9" fill="#f5bf72" opacity=".24" filter="'+ref('soft')+'"/></g>'+
 '<ellipse cx="220" cy="274" rx="52" ry="8" fill="#100b08" opacity=".72"/>'+
 '<path d="M179 148Q179 142 185 140Q220 133 255 140Q261 141 261 148L261 266Q260 277 220 278Q180 277 179 266Z" fill="'+ref('wax')+'"/>'+
 '<path d="M182 153Q185 158 186 267M253 155L252 266" fill="none" stroke="#fff4d8" stroke-width=".7" opacity=".27"/>'+
 '<path d="M179 148Q192 157 220 157Q248 157 261 148L261 266Q260 277 220 278Q180 277 179 266Z" class="mmc-waxlight" fill="'+ref('warmwax')+'"/>'+
 '<ellipse cx="220" cy="147" rx="41" ry="11" fill="#b7a180"/><ellipse cx="220" cy="146" rx="37" ry="8.8" fill="'+ref('melt')+'"/>'+
 '<path d="M186 145Q194 138 208 141M236 140Q253 141 255 146" stroke="#fff0cd" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".54"/>'+
 '<g class="mmc-meltlight"><ellipse cx="220" cy="146" rx="31" ry="7" fill="'+ref('liquid')+'"/></g>'+
 '<path d="M219 147Q222 139 220 133Q220 129 223 127" fill="none" stroke="#271a12" stroke-width="2.6" stroke-linecap="round"/>'+
 '<path d="M221 133 223 128" fill="none" stroke="#68513b" stroke-width=".9" stroke-linecap="round"/>'+
 '<g class="mmc-spark"><circle cx="223" cy="129" r="5" fill="#ffd595" filter="'+ref('soft')+'"/><circle cx="223" cy="128" r="1.7" fill="#fff5d8"/></g>'+
 '<g class="mmc-fire"><g class="mmc-flame">'+
 '<ellipse cx="222" cy="111" rx="22" ry="38" fill="#fbbd69" opacity=".35" filter="'+ref('blur')+'"/>'+
 '<path d="M223 129C207 128 201 114 207 99C213 85 224 78 225 62C234 80 244 99 239 114C235 125 230 129 223 129Z" fill="'+ref('fire')+'" filter="'+ref('soft')+'" opacity=".96"/>'+
 '<path d="M222 128C213 126 211 117 215 108C219 101 225 94 226 86C233 103 234 118 229 124Q226 128 222 128Z" fill="'+ref('core')+'"/>'+
 '<path d="M217 127Q223 118 230 127" stroke="#9eb3e4" stroke-width="1" fill="none" opacity=".6"/>'+
 '</g></g></g></svg>';
}
function roadArt(road,e,litId,showNext=true){
 const stairs=Array.isArray(road?.stairs)?road.stairs:[];
 if(!stairs.length)return '';
 // Opening day is a separate star on the road. Include it when that milestone lights.
 const steps=road.star && litId===road.star.id ? [...stairs,road.star] : stairs;
 const summit=road.lit===road.total && (!road.star || road.star.state==='lit');
 function step(s,i){
  const landing=!!litId && s.id===litId && s.state==='lit';
  const ember=landing?'<img class="mmc-hopping-ember" src="/images/ember/celebration.svg" alt="">':'';
  return '<span class="mmc-road-step" style="--mmc-step:'+i+'"'+(landing?' data-ember-landing'+(summit?' data-summit':''):'')+'><i class="mmc-mini-candle'+(s.state==='lit'?' is-lit':'')+'">'+ember+'</i><b></b></span>';
 }
 // Only represent actual engine-derived states. No completion logic in the renderer.
 return '<div class="mmc-road"><div class="mmc-road-steps" aria-hidden="true">'+steps.map(step).join('')+
 '</div><p class="mmc-road-count">'+e(road.lit)+' of '+e(road.total)+' candles lit</p>'+
 (showNext && stairs.find(s=>s.state==='next')?'<p class="mmc-road-next">Next: '+e(stairs.find(s=>s.state==='next').name)+'</p>':'')+'</div>';
}
function render(host,o={}){
 const e=host.esc||escFallback, id='mmc-'+(++serial), reduced=!!host.reduceMotion;
 const soundAvailable=typeof (root.AudioContext||root.webkitAudioContext)==='function';
 return '<section class="mmc-ceremony" data-mmc-ceremony data-motion="'+(reduced?'still':'full')+'" aria-labelledby="'+id+'-heading">'+
 (o.brand?'<p class="mmc-brand"><img src="'+e(o.brand)+'" alt="Medspa Milestone" width="313" height="186"></p>':'')+
 '<div class="mmc-scene">'+candleArt(id)+'<div class="mmc-scene-tools">'+
 (!reduced?'<button type="button" class="mmc-tool" data-mmc-skip>Skip animation</button>':'')+
 (soundAvailable?'<button type="button" class="mmc-tool" data-mmc-sound aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg><span data-mmc-sound-label>Play soft sound</span></button>':'')+
 '</div></div><div class="mmc-story">'+
 '<p class="mmc-kicker">'+e(o.kicker||'Milestone complete')+'</p>'+
 '<h1 id="'+id+'-heading" tabindex="-1">'+e(o.heading||'One step closer.')+'</h1>'+
 '<p class="mmc-lead">'+e(o.description||'Your progress is saved.')+'</p>'+
 roadArt(o.journey?{stairs:o.journey.chapters,lit:o.journey.lit,total:o.journey.chapters.length}:o.road,e,o.litId,!o.guided)+(o.guidance||'')+(o.note?'<p class="mmc-note">'+e(o.note)+'</p>':'')+
 '</div><div class="mmc-actions">'+(o.actions||'')+'</div></section>';
}
function vision(host,picks,actions){
 const e=host.esc||escFallback,id='mmc-vision-'+(++serial),shown=picks.slice(0,3);
 const thumbs=shown.map(p=>'<i aria-hidden="true" title="'+e(p.detail)+'">'+p.picture+'</i>').join('');
 const label=shown.map(p=>e(p.name)).join(' · ');
 const pill='<span class="vc-thumbs">'+thumbs+'</span><span>'+label+'</span>';
 const choices=picks.length>shown.length?'<details class="vc-picks"><summary>'+pill+'<b>+'+(picks.length-shown.length)+'</b></summary><ul>'+picks.map(p=>'<li><i aria-hidden="true">'+p.picture+'</i><span>'+e(p.name)+'</span></li>').join('')+'</ul></details>':picks.length?'<div class="vc-picks">'+pill+'</div>':'';
 const lock='<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M6 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="8" width="14" height="10" rx="2" fill="currentColor"/></svg>';
 return '<section class="mmc-ceremony vc-bridge" data-mmc-ceremony data-motion="'+(host.reduceMotion?'still':'full')+'" aria-labelledby="'+id+'-heading">'+
  '<div class="vc-hero"><p class="vc-kicker">Candle 01 lit · Vision saved</p><div class="vc-wick">'+candleArt(id)+'<img class="vc-ember" src="/images/ember/celebration.svg" alt=""></div>'+choices+'</div>'+
  '<h1 id="'+id+'-heading" tabindex="-1"><span>Your vision is lit.</span> Now, what are you charging?</h1>'+
  '<ol class="vc-chain" aria-label="From vision to profits"><li><i aria-hidden="true">✓</i><strong>01 Vision</strong><small>Saved ✓</small></li><li aria-current="step"><i></i><strong>02 My Menu</strong><small>Set 1 price</small></li><li><i>'+lock+'</i><strong>03 Profits</strong><small>Unlocks next</small></li></ol>'+
  '<aside class="vc-coach"><img src="/images/ember/default.svg" alt="Ember"><p>Services stay a dream until they have a price. Put just one treatment on your menu and I will turn your picks into real opening costs and show how many clients a week cover your bills.</p></aside>'+
  '<div class="vc-actions">'+actions+'</div></section>';
}
/* A short original cue. No audio file, network or autoplay. Audio is started solely by a sound-button
   gesture, never on completion. Stop/close on navigation, layer dismissal, or visibility change. */
function makeCue(Audio,onState){
 let active=null;
 function state(s){onState(s)}
 function release(c){try{Promise.resolve(c.close()).catch(()=>{})}catch{}}
 function stop(){
  const a=active;active=null;
  if(a){for(const o of a.nodes){o.onended=null;try{o.stop()}catch{}}release(a.context)}
  state('idle');
 }
 function play(){
  stop();let context;
  try{context=new Audio()}catch{state('unavailable');return}
  const a={context,nodes:[]};active=a;state('loading');
  let resumed;try{resumed=context.resume()}catch{if(active===a){stop();state('unavailable')}return}
  Promise.resolve(resumed).then(()=>{
   if(active!==a)return;
   if(context.state!=='running')throw Error('Audio not available');
   const start=context.currentTime+.035;
   const master=context.createGain();master.gain.setValueAtTime(.055,start);master.connect(context.destination);
   const tones=[[261.626,0,2.6,.47],[392,.18,2.3,.35],[523.251,.57,2.0,.25],[329.628,.95,2.2,.28]];
   for(const [hz,offset,length,vol] of tones){
    const t=start+offset, osc=context.createOscillator(), amp=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(hz,t);
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(vol,t+.24);amp.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(amp);amp.connect(master);a.nodes.push(osc);osc.start(t);osc.stop(t+length+.03);
   }
   const last=a.nodes[a.nodes.length-1];last.onended=()=>{if(active===a){active=null;release(context);state('idle')}};
   state('playing');
  }).catch(()=>{if(active===a){stop();state('unavailable')}});
 }
 return {play,stop,isActive:()=>!!active};
}
function mount(page,layer,host){
 const scene=page.querySelector('[data-mmc-ceremony]');if(!scene)return ()=>{};
 let disposed=false;
 const button=scene.querySelector('[data-mmc-sound]'),label=button?.querySelector('[data-mmc-sound-label]'),skip=scene.querySelector('[data-mmc-skip]');
 const Audio=root.AudioContext||root.webkitAudioContext;
 const cue=button&&typeof Audio==='function'?makeCue(Audio,s=>{
  if(disposed)return;
  button.setAttribute('aria-pressed',String(s==='playing'||s==='loading'));
  if(label)label.textContent=s==='playing'||s==='loading'?'Stop sound':s==='unavailable'?'Sound unavailable':'Play soft sound';
 }):null;
 const sound=()=>{if(cue?.isActive())cue.stop();else cue?.play()};
 const settleMotion=()=>{scene.dataset.motion='still';skip?.setAttribute('hidden','')};
 const skipMotion=()=>{settleMotion();scene.querySelector('h1')?.focus({preventScroll:true})};
 const visibility=()=>{if(root.document?.hidden)cue?.stop()};
 const pagehide=()=>cue?.stop();
 const motion=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 const onMotion=e=>{if(e.matches){if(root.document?.activeElement===skip)skipMotion();else settleMotion()}};
 button?.addEventListener('click',sound);skip?.addEventListener('click',skipMotion);
 root.document?.addEventListener('visibilitychange',visibility);root.addEventListener?.('pagehide',pagehide);
 motion?.addEventListener?.('change',onMotion);
 if(host.reduceMotion||motion?.matches)settleMotion();
 let observer;
 const dispose=()=>{
  if(disposed)return;disposed=true;cue?.stop();observer?.disconnect();
  button?.removeEventListener('click',sound);skip?.removeEventListener('click',skipMotion);
  root.document?.removeEventListener('visibilitychange',visibility);root.removeEventListener?.('pagehide',pagehide);
  motion?.removeEventListener?.('change',onMotion);
 };
 if(typeof root.MutationObserver==='function'){
  observer=new root.MutationObserver(()=>{if(!page.isConnected||!layer.isConnected||layer.classList.contains('is-closing'))dispose()});
  observer.observe(layer,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
  if(layer.parentNode)observer.observe(layer.parentNode,{childList:true});
 }
 return dispose;
}
root.MMCandleCeremony={render,vision,mount,makeCue,roadArt};
})(typeof window!=='undefined'?window:globalThis);
