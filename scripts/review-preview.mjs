/* Local development review only. Not served by the production Worker.
   Uses the actual assessment assets in a width-controlled full-page frame,
   with fictional data and a separate browser-storage namespace. */
import {readFile} from 'node:fs/promises';

const projectRoot = new URL('../', import.meta.url);
const cleanJSON = value => JSON.stringify(value).replace(/</g, '\\u003c');
const cases = new Set(['assessment','starting','established','unsure']);

function stateFor(kind, reference) {
  const answers = {...reference.answers};
  const work = {tasks:{},vendors:{},costs:{},purchases:{},digital:{},docs:{},routines:{},team:[],custom:[],inbox:[],calendar:[],seq:0};
  if (kind === 'assessment') return {v:1,assessmentVersion:2,phase:'assessment',step:0,answers:{owned:[],digital:[]},work};
  Object.assign(work, reference.work);
  if (kind === 'established') Object.assign(answers, {stage:'preparing',foundation:'reviewed',location:'secured',suppliers:'accounts',owned:['chair','light','stool'],digital:['domain','email','booking','payments'],platform:'ar'});
  if (kind === 'unsure') Object.assign(answers, {region:'undecided',role:'unsure',services:['unsure'],foundation:'new',location:'looking',digital:[],owned:[]});
  return {v:1,assessmentVersion:2,phase:'result',step:7,answers,work};
}

export async function reviewResponse(pathname, search) {
  if (pathname === '/__review' || pathname === '/__review/') {
    return {type:'text/html; charset=utf-8',body:await readFile(new URL('review-preview.html',import.meta.url),'utf8')};
  }
  if (pathname === '/__review/assessment') {
    const params = new URLSearchParams(search), kind=cases.has(params.get('case'))?params.get('case'):'starting';
    const fixture=JSON.parse(await readFile(new URL('docs/examples/emma-profile.json',projectRoot),'utf8'));
    if(fixture.fictional!==true||!fixture.snapshot?.answers)throw Error('Review requires a fictional practice fixture.');
    const reference=fixture.snapshot;
    let html=await readFile(new URL('public/assessment.html',projectRoot),'utf8');
    // The frame represents the standalone page, not the landing-page modal.
    // Keep all production CSS and external scripts; omit only modal detection.
    const modalScript=/<script>\(function\(\)\{var e=window\.self[\s\S]*?<\/script>/;
    if(!modalScript.test(html))throw Error('Assessment frame bootstrap changed; review adapter needs updating.');
    html=html.replace(modalScript,'');
    const seed=stateFor(kind,reference), prefix='mm-visual-review-v2:'+kind+':';
    const bootstrap=`<script>(function(){
      var original=window.localStorage,prefix=${cleanJSON(prefix)},key='mm-launch-preview-v2';
      var storage={getItem:function(k){return original.getItem(prefix+k)},setItem:function(k,v){original.setItem(prefix+k,String(v))},removeItem:function(k){original.removeItem(prefix+k)}};
      if(new URLSearchParams(location.search).has('reset')){storage.setItem(key,JSON.stringify(${cleanJSON(seed)}));storage.removeItem('mm-launch-mode-v1');storage.removeItem('mm-launch-sample-v1')}
      if(!storage.getItem(key))storage.setItem(key,JSON.stringify(${cleanJSON(seed)}));
      Object.defineProperty(window,'localStorage',{value:storage});
      document.addEventListener('click',function(e){var link=e.target.closest&&e.target.closest('a[href="/"]');if(link){e.preventDefault();window.parent.postMessage({review:'home'},location.origin)}});
    })();</script>`;
    return {type:'text/html; charset=utf-8',body:html.replace('</head>',bootstrap+'</head>')};
  }
  if(pathname === '/__review/email')return {type:'text/html; charset=utf-8',body:await readFile(new URL('docs/examples/emma-report-email.html',projectRoot),'utf8')};
  if(pathname === '/__review/report')return {type:'application/pdf',body:await readFile(new URL('docs/examples/emma-launch-plan.pdf',projectRoot))};
  return null;
}
