import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('public/companion/candle-ceremony.js');
const css=read('public/companion/candle-ceremony.css');
const load=(w={})=>{new Function('window',source)(w);return w.MMCandleCeremony};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()};
function audioHarness(){
 const contexts=[];
 class Audio{
  constructor(){this.state='suspended';this.currentTime=10;this.destination={};this.osc=[];this.closed=0;contexts.push(this)}
  resume(){this.state='running';return Promise.resolve()}
  close(){this.state='closed';this.closed++;return Promise.resolve()}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
  createOscillator(){const o={frequency:{setValueAtTime(){}},connect(){},starts:[],stops:[],start(t){this.starts.push(t)},stop(t){this.stops.push(t)},onended:null};this.osc.push(o);return o}
 }
 return {Audio,contexts};
}
test('shared ceremony renders escaped milestone copy and actual road states',()=>{
 const C=load();
 const road={lit:2,total:4,stairs:[{name:'Vision',state:'lit'},{name:'Business',state:'lit'},{name:'Space <planning>',state:'next'},{name:'Digital',state:'locked'}]};
 const h=C.render({reduceMotion:false},{kicker:'Candle 02 complete',heading:'<A step forward>',description:'Saved & ready to review',road,actions:'<button type="button">Continue</button>'});
 assert.ok(h.includes('data-motion="full"'));assert.ok(h.includes('Skip animation'));assert.ok(h.includes('&lt;A step forward&gt;'));assert.ok(h.includes('Saved &amp; ready to review'));assert.ok(h.includes('Next: Space &lt;planning&gt;'));
 assert.ok(h.includes('2 of 4 candles lit'));assert.equal((h.match(/class="mmc-mini-candle is-lit"/g)||[]).length,2);assert.equal((h.match(/class="mmc-road-step"/g)||[]).length,4);
 assert.ok(!h.includes('data-mmc-sound'));assert.ok(!h.includes('http://')||h.includes('xmlns="http://www.w3.org/2000/svg"'));
 assert.ok(h.includes('aria-labelledby="mmc-1-heading"'));assert.ok(C.render({},{}).includes('aria-labelledby="mmc-2-heading"'));
});
test('reduced motion is immediately lit, with no skip button',()=>{
 const C=load(),h=C.render({reduceMotion:true},{heading:'Saved'});
 assert.ok(h.includes('data-motion="still"'));assert.ok(!h.includes('data-mmc-skip'));
 assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'));assert.ok(css.includes('.mmc-spark{opacity:0}'));assert.ok(css.includes('.mmc-fire,.mmc-ambient,.mmc-waxlight,.mmc-meltlight,.mmc-reflection{opacity:1}'));
 assert.ok(css.includes('@keyframes mmc-ignite'));assert.ok(css.includes('@keyframes mmc-camera-pull'));assert.ok(css.includes('mmc-reveal .9s ease-out 3.18s'));
});
test('original audio is opt-in, finite, closes and can be stopped',async()=>{
 const {Audio,contexts}=audioHarness(),states=[],C=load({AudioContext:Audio});
 const h=C.render({reduceMotion:false},{});assert.ok(h.includes('Play soft sound'));assert.ok(h.includes('aria-pressed="false"'));assert.equal(contexts.length,0);
 const cue=C.makeCue(Audio,s=>states.push(s));assert.equal(contexts.length,0);cue.play();assert.equal(contexts.length,1);await tick();assert.ok(cue.isActive());assert.equal(states.at(-1),'playing');assert.equal(contexts[0].osc.length,4);
 for(const n of contexts[0].osc){assert.equal(n.starts.length,1);assert.equal(n.stops.length,1);assert.ok(n.stops[0]-n.starts[0]<4)}
 contexts[0].osc.at(-1).onended();assert.equal(cue.isActive(),false);assert.equal(contexts[0].closed,1);assert.equal(states.at(-1),'idle');
 cue.play();await tick();cue.stop();assert.equal(contexts[1].closed,1);assert.equal(cue.isActive(),false);assert.ok(contexts[1].osc.every(o=>o.onended===null));cue.stop();assert.equal(contexts[1].closed,1);
});
test('a cancelled pending audio context never starts an oscillator',async()=>{
 let resolve,context;class Audio{constructor(){context=this;this.state='suspended';this.closed=0}resume(){return new Promise(r=>resolve=r)}close(){this.closed++;this.state='closed';return Promise.resolve()}createGain(){throw Error('Cancelled audio scheduled work')}}
 const states=[],cue=load().makeCue(Audio,s=>states.push(s));cue.play();cue.stop();resolve();await tick();assert.equal(context.closed,1);assert.equal(cue.isActive(),false);assert.equal(states.at(-1),'idle');
});
test('audio failures leave the celebration usable',async()=>{
 let closed=0;class Audio{constructor(){this.state='suspended'}resume(){return Promise.reject(Error('blocked'))}close(){closed++;return Promise.resolve()}}
 const states=[],cue=load().makeCue(Audio,s=>states.push(s));cue.play();await tick();assert.equal(cue.isActive(),false);assert.equal(closed,1);assert.equal(states.at(-1),'unavailable');
});
test('mount wires skip, sound, visibility, motion change and dismissal cleanup',async()=>{
 const {Audio,contexts}=audioHarness(),events={},docEvents={},motionEvents={};let observer,disconnects=0,focus=0;
 function node(){const events={};return {dataset:{},attrs:{},events,addEventListener:(n,f)=>events[n]=f,removeEventListener:(n)=>delete events[n],setAttribute(n,v){this.attrs[n]=v}}}
 const label={textContent:'Play soft sound'},button=node(),skip=node();button.querySelector=()=>label;
 const scene=node();scene.dataset.motion='full';scene.querySelector=s=>s==='[data-mmc-sound]'?button:s==='[data-mmc-skip]'?skip:s==='h1'?{focus:()=>focus++}:null;
 const page={isConnected:true,querySelector:()=>scene},layer={isConnected:true,parentNode:{},classList:{contains:()=>false}};
 const doc={hidden:false,addEventListener:(n,f)=>docEvents[n]=f,removeEventListener:n=>delete docEvents[n]};
 const motion={matches:false,addEventListener:(n,f)=>motionEvents[n]=f,removeEventListener:n=>delete motionEvents[n]};
 const w={AudioContext:Audio,document:doc,addEventListener:(n,f)=>events[n]=f,removeEventListener:n=>delete events[n],matchMedia:()=>motion,MutationObserver:class{constructor(fn){observer=fn}observe(){}disconnect(){disconnects++}}};
 const C=load(w),dispose=C.mount(page,layer,{reduceMotion:false});assert.equal(contexts.length,0);assert.equal(scene.dataset.motion,'full');
 button.events.click();await tick();assert.equal(button.attrs['aria-pressed'],'true');assert.equal(label.textContent,'Stop sound');
 skip.events.click();assert.equal(scene.dataset.motion,'still');assert.ok('hidden' in skip.attrs);assert.equal(focus,1);
 doc.hidden=true;docEvents.visibilitychange();assert.equal(contexts[0].closed,1);assert.equal(button.attrs['aria-pressed'],'false');
 doc.hidden=false;button.events.click();await tick();events.pagehide();assert.equal(contexts[1].closed,1);
 motionEvents.change({matches:true});assert.equal(scene.dataset.motion,'still');
 button.events.click();await tick();layer.classList.contains=x=>x==='is-closing';observer();assert.equal(contexts[2].closed,1);assert.equal(disconnects,1);
 assert.equal(button.events.click,undefined);assert.equal(skip.events.click,undefined);assert.equal(docEvents.visibilitychange,undefined);assert.equal(events.pagehide,undefined);assert.equal(motionEvents.change,undefined);dispose();assert.equal(disconnects,1);
});
test('shared module is presentation-only and loaded before the view',()=>{
 const html=read('public/companion.html');
 assert.ok(html.indexOf('/companion/candle-ceremony.js')<html.indexOf('/companion/candle-01-views.js'));
 assert.ok(html.includes('/companion/candle-ceremony.css'));
 assert.ok(!/\blocalStorage\b|\bsessionStorage\b|\bfetch\s*\(|\bhost\.change\b|\bhost\.G\b/.test(source));
});

test('Ember lands only on the newly lit candle, including an out-of-order milestone and the opening star',()=>{
 const C=load(),stairs=[{id:'menu',state:'next'},{id:'space',state:'lit'},{id:'brand',state:'lit'}];
 const road={lit:2,total:3,stairs,star:{id:'opening',state:'open'}};
 const draw=id=>C.roadArt(road,String,id);
 assert.equal((draw('space').match(/data-ember-landing/g)||[]).length,1);
 assert.match(draw('space'),/--mmc-step:1" data-ember-landing/);
 assert.doesNotMatch(draw('menu'),/data-ember-landing/);
 assert.doesNotMatch(draw('brand'),/data-summit/);
 stairs[0].state='lit';road.lit=3;road.star.state='lit';
 assert.match(draw('opening'),/--mmc-step:3" data-ember-landing data-summit/);
});
