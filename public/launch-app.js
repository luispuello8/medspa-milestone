/* Local launch workspace. Optional authenticated saving and report delivery use the plan-access bridge. */
(function(){
'use strict';
var M=window.MMModel,P=window.MMPdf,V=window.MMVendor,A=window.MMEngineAdapter,EV=window.MMEngineView,root=document.getElementById('app'),KEY='mm-launch-preview-v2',SAMPLE_KEY='mm-launch-sample-v1',MODE_KEY='mm-launch-mode-v1',volatile=false,notice='',view='today',tab='tasks',selected='',filter='',plan=null,G=window.MMGuide,GV=window.MMGuideView,GK=window.MMGuideKnowledge,guideOn=!!(G&&GV&&GK),gMonth='',gMoment='',setupNote='';
var GUIDE_VIEWS=['today','myplan','stack','gmenu','garea','gdecide','gmoment','plan','comply','practice','inventory'],GUIDE_REACH=['results','journey','work','purchases','digital','inventory','plan','comply','documents'],INV=window.MMInventory;
function empty(){return {v:1,assessmentVersion:2,phase:'assessment',step:0,answers:{owned:[],digital:[]},work:{tasks:{},vendors:{},costs:{},purchases:{},digital:{},docs:{},routines:{},team:[],custom:[],inbox:[],calendar:[],seq:0}};}
var personalState=null,sampleState=null;
function copy(value){return JSON.parse(JSON.stringify(value));}
function readState(key){
 try {
  var saved=JSON.parse(localStorage.getItem(key));
  if(saved&&saved.v===1&&saved.answers&&saved.work){
   saved.work=Object.assign(empty().work,saved.work);
   if(saved.assessmentVersion!==2){if(saved.phase==='assessment'){var ix=M.screens(saved.answers).findIndex(function(x){return !M.screenValid(x,saved.answers);});saved.step=ix<0?0:ix;}saved.assessmentVersion=2;}
   return saved;
  }
 } catch(err){volatile=true;}
 return null;
}
function load(){
 var saved=readState(KEY),mode='personal';
 sampleState=readState(SAMPLE_KEY);
 try{mode=localStorage.getItem(MODE_KEY)||'personal';}catch(err){volatile=true;}
 // Older versions stored the example in the personal slot. Move only that
 // identifiable example; never replace a real assessment while migrating.
 if(saved&&saved.sample){
  sampleState=sampleState||saved;
  mode='sample';
  try{
   localStorage.setItem(SAMPLE_KEY,JSON.stringify(sampleState));
   localStorage.removeItem(KEY);
   localStorage.setItem(MODE_KEY,'sample');
  }catch(err){volatile=true;}
  saved=null;
 }
 personalState=saved||empty();
 if(mode==='sample'&&sampleState&&!/[?&]from=milestone(?:&|$)/.test(window.location?.search||''))return copy(sampleState);
 return copy(personalState);
}
var state=load();
/* A returning visitor who opens the website popup chooses: continue where they left off, or start over.
   Decided before any landing-page priority is prefilled, so a first visit is never mistaken for a return. */
var askReturn=!!document.documentElement?.classList?.contains('embedded')&&!state.sample&&hasPersonalProgress(),confirmRestart=false;
function landingPriority(){var m=(window.location?.search||'').match(/(?:[?&])priority=(location|suppliers|room|business)(?:&|$)/);return m?m[1]:'';}
/* Landing guideposts may preselect only the first unanswered priority of a fresh plan. */
if(!state.sample&&!state.editing&&state.phase==='assessment'&&state.step===0&&!hasPersonalProgress()){
 var incomingPriority=(window.location?.search||'').match(/(?:[?&])priority=(location|suppliers|room|business)(?:&|$)/);
 if(incomingPriority)state.answers.blocker=incomingPriority[1];
}
if(state.phase==='workspace'){
 view=['results','today','journey','work','purchases','digital','costs','documents','guide','task','guide-complete'].concat(guideOn?['plan','comply','practice','garea','gdecide','gmenu','inventory','myplan','stack']:[]).includes(state.view)?state.view:state.guided?'guide':guideOn?'today':'results';
 selected=typeof state.selected==='string'?state.selected:'';
 // A plan saved before the guide existed opens on the new home once.
 if(guideOn&&!state.guided&&!(state.work.guide&&state.work.guide.startedOn))view='today';
}
/* Returning visitors keep their saved workspace and resume it on the full page. */
var handedOff=false,revealActive=false,revealTimer=null;
function handOffCompletedPlan(){
 if(revealActive||handedOff||state.phase==='assessment'||!document.documentElement?.classList?.contains('embedded')||!window.parent||window.parent===window)return;
 // Never reload a plan whose latest answers could not be persisted.
 var persisted=save();
 handedOff=true;
 try{window.parent.postMessage({mm:'open-completed-plan',persisted:persisted,openingGuide:freshAssessment&&!state.sample&&guideOn},location.origin);}catch(err){handedOff=false;}
}
function save(){
 state.view=view;
 state.selected=selected;
 if(state.sample)sampleState=copy(state);else personalState=copy(state);
 try{
  localStorage.setItem(state.sample?SAMPLE_KEY:KEY,JSON.stringify(state));
  localStorage.setItem(MODE_KEY,state.sample?'sample':'personal');
  return true;
 }catch(err){volatile=true;return false;}
}
function buildCurrentPlan(){
 var changed=A&&A.prepareWork(state.answers,state.work);
 var current=M.build(state.answers,state.work);
 if(current.canonical){
  current.tasks.forEach(function(t){var entry=state.work.tasks[t.id];if(entry&&entry.done&&t.canonical&&t.canonical.attention.reviewNeeded){entry.done=false;entry.needsReview=true;changed=true;}});
 }
 if(changed)save();
 return current;
}
function engineTask(t){return EV&&plan.canonical?EV.task(plan.canonical,t.engineKey):'';}
function engineCoverage(compact){return EV&&plan.canonical?EV.coverage(plan.canonical,{compact:!!compact}):'';}
function confirmCommitment(itemKey){
 if(!A||!plan.canonical||!itemKey)return true;
 var check=window.MMEngine.checkCommitment(plan.canonical,itemKey,A.progress(state.work));
 if(!check.requiresPrompt)return true;
 var count=check.openConfirmations.length;
 var message='Before you record this commitment: '+(count?count+' confirmation '+(count===1?'question is':'questions are')+' still open. ':'')+(check.coverage.length?'Relevant state requirements have not been fully researched. ':'')+'You can keep researching in your plan. Record this commitment with those questions still open?';
 if(!window.confirm(message))return false;
 state.work.engine.acknowledgements.push({itemKey:itemKey,fingerprint:check.fingerprint});
 return true;
}
function hasPersonalProgress(){
 var saved=state.sample?personalState:state;
 return !!saved&&(saved.phase!=='assessment'||saved.step>0||Object.keys(saved.answers).some(function(key){var v=saved.answers[key];return Array.isArray(v)?v.length>0:v!==undefined&&v!=='';}));
}
function resetMotion(){lastAssessmentProgress=null;lastAssessmentDone=null;lastQuestionId=null;}
function enterSample(){
 if(!state.sample)save();
 state=sampleState?copy(sampleState):empty();
 if(!state.sample){state.answers=window.MMOnboarding.starter();state.sample=true;state.phase='result';}
 plan=null;scenarioChoice=null;selected=state.selected||'';
 view=state.phase==='workspace'?(state.view||(state.guided?'guide':'results')):'guide';
 resetMotion();save();render(true);
}
function returnPersonal(){
 if(!state.sample)return true;
 save();state=copy(personalState||empty());delete state.sample;
 plan=null;scenarioChoice=null;selected=state.selected||'';
 view=state.phase==='workspace'?(state.view|| (state.guided?'guide':'results')):'today';
 resetMotion();save();render(true);return true;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function week(){var d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function date(v){return v?new Date(v+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'No date';}
function cash(n){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(n)||0);}
function id(){return 'local-'+(++state.work.seq);}
function value(form,k){return String(new FormData(form).get(k)||'').trim();}
function btn(text,action,v,kind,disabled){return '<button type="button" class="'+(kind==='link'?'linkbtn':kind==='secondary'?'btn secondary':'btn')+'" data-action="'+esc(action)+'" data-value="'+esc(v||'')+'"'+(disabled?' disabled':'')+'>'+esc(text)+'</button>';}
function icon(n){var paths={home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',briefcase:'M3 7h18v14H3z M8 7V3h8v4M3 13h18',pin:'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',box:'m3 7 9-4 9 4-9 4-9-4m0 0v10l9 4 9-4V7M12 11v10',chair:'M4 5v14m0-8h16v8m-16-3h16M7 8h4v3m3 0V7h6v4',laptop:'M3 4h18v13H3z M1 21h22m-13-4v4m4-4v4',wallet:'M3 5h18v15H3z m0-10h18m-6 5h3',trophy:'M6 3h12v5a6 6 0 0 1-12 0V3M6 5H3v3a4 4 0 0 0 4 4m11-7h3v3a4 4 0 0 1-4 4M12 14v5M8 21h8M9 19h6',task:'M5 3h14v18H5z M8 8h8m-8 4h8m-8 4h5',docs:'M5 2h10l4 4v16H5z M15 2v5h4M8 11h8m-8 4h8',cal:'M4 5h16v15H4z M4 10h16M9 3v4m6-4v4',shield:'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4',chat:'M5 5h14v10h-8l-6 4z',bag:'M4 7h16l1 14H3z M8 7V5a4 4 0 0 1 8 0v2'};return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[n]||paths.task)+'"/></svg>';}
function field(n,l,t,v,extra){return '<label class="field">'+esc(l)+'<input name="'+esc(n)+'" type="'+esc(t||'text')+'" value="'+esc(v==null?'':v)+'" '+(extra||'')+'></label>';}
function select(n,l,opts,v){return '<label class="field">'+esc(l)+'<select name="'+esc(n)+'">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select></label>';}
function submit(text){return '<button class="btn secondary" type="submit">'+esc(text)+'</button>';}
function form(type,key,body,cls){return '<form class="'+(cls||'panel form-stack')+'" data-form="'+esc(type)+'" data-id="'+esc(key||'')+'">'+body+'</form>';}
function heading(t,s){return '<div class="workspace-heading"><div><h1>'+esc(t)+'</h1>'+(s?'<p>'+esc(s)+'</p>':'')+'</div></div>';}
function panel(body,cls){return '<div class="panel '+(cls||'')+'">'+body+'</div>';}
function track(n,total,label){return '<div class="track" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+n+'"><span style="width:'+(total?Math.min(100,n/total*100):0)+'%"></span></div>';}
function taskState(t){var saved=state.work.tasks[t.id]||{},item=t.canonical;return item?Object.assign({},saved,{done:item.progress==='done'&&!item.attention.reviewNeeded,needsReview:!!item.attention.reviewNeeded}):saved;}
function tasks(){return plan.tasks.concat(state.work.custom);}
function task(k){return tasks().find(function(t){return t.id===k;});}
function owners(){return [['Me','Me']].concat(state.work.team.map(function(n){return [n,n];}));}
function status(t){var x=taskState(t);if(t.canonical&&t.canonical.attention.reviewNeeded)return 'Review for your updated situation';if(t.canonical&&!x.done)return t.canonical.status==='confirm_before_committing'?'Explore now · confirm before committing':t.canonical.status==='later'?'Coming up · you can explore now':'Ready to explore';return x.done?'Marked done':x.needsReview?'Review updated plan':x.owner&&x.owner!=='Me'?'Assigned to '+x.owner:x.due?'Due '+date(x.due):'Ready to work on';}
function taskRow(t){return '<div class="task-row"><div><strong>'+esc(t.title)+'</strong><p>'+esc(status(t))+'</p></div>'+btn(taskState(t).done?'Review':'Open','task',t.id,'secondary')+'</div>';}
function purchase(i){return state.work.purchases[i.id]||{status:i.initial,cost:'',vendor:'',date:''};}
function habits(){return [{id:'weekly',title:'Plan your week',desc:'10 minutes: review your next step and upcoming dates.'},{id:'follow',title:'Follow up on outstanding questions',desc:'Review supplier, landlord and adviser replies.'},{id:'money',title:'Review your purchases',desc:'Record receipts and avoid ordering the same item twice.'}].filter(function(r){return r.id!=='follow'||plan.tasks.some(function(t){return ['business','location','suppliers'].indexOf(t.area)>=0&&!taskState(t).done;});});}
function progress(){var areas=M.AREAS.map(function(a){var ts=plan.tasks.filter(function(t){return t.area===a[0];}),n=ts.filter(function(t){return taskState(t).done;}).length;return {id:a[0],name:a[1],icon:a[2],count:n,total:ts.length,done:ts.length>0&&n===ts.length};});return {areas:areas,count:areas.filter(function(a){return a.done;}).length,total:areas.length};}
/* Same rising staircase as the brand mark; the gold line advances after Continue. */
var lastAssessmentProgress=null,lastAssessmentDone=null,lastQuestionId=null;
function stairProgress(done,total,phase){
 var pct=total?Math.max(0,Math.min(100,done/total*100)):0,visual=15+(.85*pct);
 var prev=lastAssessmentProgress===null?pct:lastAssessmentProgress,advance=lastAssessmentDone!==null&&done>lastAssessmentDone;lastAssessmentProgress=pct;lastAssessmentDone=done;
 var d='M5 39 H20 V30 H35 V21 H50 V12 H65';
 var progressStyle='--from:'+(100-(15+.85*prev))+';--to:'+(100-visual)+';--lit-opacity:1';
 return '<div class="assessment-progress'+(advance?' is-advancing':'')+(pct===100?' is-complete':'')+'" role="progressbar" aria-label="Assessment progress" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'" aria-valuetext="'+done+' of '+total+' steps completed">'+
  '<svg class="assessment-stairs" viewBox="0 0 78 46" aria-hidden="true"><defs><linearGradient id="assessment-gold" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#b88132"/><stop offset="1" stop-color="#f2ce83"/></linearGradient></defs>'+
  '<path d="'+d+'" class="stairs-base"/>'+
  '<path d="'+d+'" pathLength="100" class="stairs-halo" style="'+progressStyle+'"/>'+
  '<path d="'+d+'" pathLength="100" class="stairs-lit" style="'+progressStyle+'"/>'+
  (advance?'<path d="'+d+'" pathLength="100" class="stairs-spark" style="--spark-from:'+(-prev)+';--spark-to:'+(-pct)+'"/>':'')+
  '<path d="M65 0 Q66 5 71 6 Q66 7 65 12 Q64 7 59 6 Q64 5 65 0Z" class="stairs-star '+(pct===100?'is-complete':'')+'"/></svg>'+
  '<span><strong>'+esc(phase||'Your plan is ready')+'</strong><small>'+esc(done===total?'Your starting plan is ready':done===0?'Your journey begins here':'One step closer')+'</small></span></div>';
}

function assessment(){
 var qs=M.screens(state.answers);state.step=Math.max(0,Math.min(state.step,qs.length-1));var screen=qs[state.step],changed=lastQuestionId!==screen.id;lastQuestionId=screen.id;
 var phase=['Your journey','Your journey','Your practice','Your practice','Your foundation','Your foundation','Your essentials','Your essentials'][state.step];
 var symbols={business:'briefcase',location:'pin',room:'bag',suppliers:'box',digital:'laptop',unsure:'map',chair:'chair',light:'task',stool:'chair',trolley:'box',storage:'box',linens:'box',domain:'laptop',email:'docs',booking:'task',website:'laptop',payments:'wallet'};
 function group(q){
  var v=state.answers[q.id],ans='';
  if(q.type==='state')ans=select(q.id,'State',[['','Choose your state'],['undecided','I am still deciding']].concat(M.STATES.map(function(x){return [x,x];})),v||'');
  else ans='<div class="choices '+(q.type==='multi'?'multi':q.options.length>4?'dense':'')+'" role="group" aria-label="'+esc(q.title)+'">'+q.options.map(function(o){var on=q.type==='multi'?(v||[]).indexOf(o[0])>=0:v===o[0];return '<button type="button" class="choice" data-action="answer" data-field="'+esc(q.id)+'" data-value="'+esc(o[0])+'" aria-pressed="'+on+'">'+(symbols[o[0]]&&['blocker','owned','digital'].includes(q.id)?icon(symbols[o[0]]):'')+'<span class="choice-label">'+esc(o[1])+'</span><span class="radio" aria-hidden="true"></span></button>';}).join('')+'</div>';
  return '<section class="assessment-group">'+(screen.fields.length>1?'<h2>'+esc(q.id==='region'?'Where do you plan to operate?':q.title)+'</h2>':'')+(q.hint&&q.type!=='state'?'<p class="hint">'+esc(q.hint)+'</p>':'')+ans+'</section>';
 }
 return '<div class="frame assessment-frame lean-assessment'+(changed?' is-step-change':'')+'">'+stairProgress(state.step,qs.length,phase)+'<div class="question-head"><h1 tabindex="-1">'+esc(screen.title)+'</h1></div>'+screen.fields.map(group).join('')+'<div class="actions">'+(state.step?btn('Back','back','','link'):state.editing?btn('Cancel changes','cancel-edit','','link'):'<a class="home-link" href="/">Back to website</a>')+btn(state.step===qs.length-1?'Build my plan':'Continue','continue','','',!M.screenValid(screen,state.answers))+'</div><p class="muted assessment-privacy">No account needed. Answers stay in this browser.</p>'+(!state.editing?'<div class="assessment-skip">'+btn('Explore an example instead','starter','','link')+'</div>':'')+'</div>';
}
function insightCard(){
 var items=M.insights(state.answers,plan,state.work);
 if(!items.length)return '';
 var x=items[0];
 return panel('<p class="eyebrow">Worth checking now</p><h3>'+esc(x.title)+'</h3><p>'+esc(x.detail)+'</p>'+btn('Review →','nav',x.target,'link')+(items.length>1?'<details><summary>Other things to check ('+(items.length-1)+')</summary>'+items.slice(1).map(function(i){return '<div class="task-row"><div><strong>'+esc(i.title)+'</strong><p>'+esc(i.detail)+'</p></div>'+btn('Review','nav',i.target,'link')+'</div>';}).join('')+'</details>':''),'warm');
}
var scenarioChoice=null;
function scenarioView(){
 var active=state.answers.services.includes('micro'),owned=state.answers.microDevice==='owned';
 if(!scenarioChoice)scenarioChoice={enabled:!active,owned:owned};
 var x=M.scenario(state.answers,state.work,scenarioChoice.enabled,scenarioChoice.owned);
 function metric(title,g){var a=x.current[g],b=x.proposed[g];return '<div><small>'+esc(title)+'</small><strong>'+esc(a.knownCount?cash(a.known):'Not estimated')+' → '+esc(b.knownCount?cash(b.known):'Not estimated')+'</strong><small>'+a.unknown+' → '+b.unknown+' amounts needed</small></div>';}
 return heading('Explore a what-if.','Compare without changing your saved plan.')+panel('<p class="eyebrow">Microneedling example</p><h2>What if you '+(active?'changed your microneedling setup?':'added microneedling?')+'</h2><div class="inline-nav">'+btn(scenarioChoice.enabled?'✓ Include service':'Include service','scenario-toggle','on','secondary')+btn(!scenarioChoice.enabled?'✓ Leave out for now':'Leave out for now','scenario-toggle','off','secondary')+'</div>'+(scenarioChoice.enabled?'<div class="inline-nav">'+btn(scenarioChoice.owned?'✓ Already own device':'Already own device','scenario-owner','owned','secondary')+btn(!scenarioChoice.owned?'✓ Need to compare devices':'Need to compare devices','scenario-owner','consider','secondary')+'</div>':'')+'<div class="amounts">'+metric('Known opening costs','startup')+metric('Known monthly equivalents','monthly')+'</div><p class="muted">Partial scenario, based on your recorded amounts. Removing a service does not cancel purchases, leases or contracts. Unknown quotes remain unknown.</p>'+btn('Apply to my plan','scenario-apply','','secondary')+btn('Back to my plan','nav','results','link'));
}
function subscriptionsPanel(){
 var w=state.work,itemized=w.softwareMode==='itemized',entries=w.softwareEntries||{},rows=M.subscriptionRows(w),overlaps=M.softwareOverlaps(w),tot=M.costSummary(rows).monthly;
 var available=M.softwareSlots.filter(function(x){return !entries[x[0]];});
 function inputRow(r){
  var e=entries[r.slot],features=e.features||[];
  return '<details class="cost-disclosure"><summary><span>'+esc(r.title)+'</span><small>'+esc(r.known?cash(r.total)+' / month':'Quote needed')+'</small></summary>'+
   form('subscription',r.slot,select('pricing','Billing model',[['fixed','Fixed fee'],['seat','Per user / seat'],['combined','Base fee + per seat']],e.pricing)+field('base','Fixed amount per bill ($; leave blank if unknown)','number',e.base,'min="0" max="9999999" step="0.01"')+field('seatPrice','Price per seat per bill ($)','number',e.seatPrice,'min="0" max="9999999" step="0.01"')+field('seats','Current billable seats','number',e.seats,'min="0" max="1000" step="1"')+field('nextSeats','What-if billable seats (optional)','number',e.nextSeats,'min="0" max="1000" step="1"')+select('cadence','Billing frequency',[['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annually']],e.cadence)+field('due','Next payment date (optional)','date',e.due)+select('status','Amount source',[['estimate','My estimate'],['quote','Written quote'],['actual','Actual bill']],e.status)+'<fieldset class="feature-checks"><legend>Capabilities you have confirmed on this plan</legend>'+M.capabilities.map(function(x){return '<label><input type="checkbox" class="inline-check" name="feature-'+esc(x[0])+'" value="yes" '+(features.includes(x[0])?'checked':'')+'> '+esc(x[1])+'</label>';}).join('')+'</fieldset><p class="muted">For a fixed plan, only the fixed amount is counted. For per-seat, only seat price × seats is counted. Combined uses both. Use amounts from the same billing interval; include add-ons and fees once.</p>'+(r.proposed===null||r.proposed===undefined?'':'<p><strong>What-if:</strong> '+esc(cash(r.proposed))+' / month at proposed seats'+(r.known?' ('+esc(cash(Math.abs(r.proposed-r.total)))+(r.proposed>=r.total?' more':' less')+')':'')+'. Not applied to your actual overhead.</p>')+submit('Save subscription'),'cost-entry form-stack')+btn('Remove subscription','remove-subscription',r.slot,'link')+'</details>';
 }
 return panel('<h2>Software &amp; subscriptions</h2><p>Choose a single total or itemize your actual tools. Only the selected method contributes to Costs.</p><div class="inline-nav">'+btn(itemized?'Use single total':'✓ Use single total','software-mode','aggregate','secondary')+btn(itemized?'✓ Itemize tools':'Itemize tools','software-mode','itemized','secondary')+'</div>'+
 (itemized?'<p><strong>'+esc(tot.knownCount?cash(tot.known)+' / month':'No amounts entered')+'</strong> · '+tot.unknown+' unpriced tools</p>'+rows.map(inputRow).join('')+(available.length?form('subscription-add','',select('slot','Add a tool category',available,available[0][0])+submit('Add tool'),'form-stack'):'')+(overlaps.length?'<div class="warm"><h3>Potential overlap</h3>'+overlaps.map(function(x){return '<p><strong>'+esc(x.label)+':</strong> '+esc(x.tools.join(' and '))+'</p>';}).join('')+'<p class="muted">Based only on the capabilities you marked. Confirm exact plans, responsibilities and exit costs before cancelling.</p></div>':'')+'<p class="muted">One entry per category in this preview. Include remaining tool expenses in a suitable entry. No fees or savings are assumed.</p>':'<p class="muted">Your combined software line in Costs is used. Itemized entries, if any, are retained but excluded.</p>'+btn('Edit total in Costs','nav','costs','link')));
}

function softwareCheck(){
 var x=state.work.softwareComparison||{},r=M.compareSoftware(x.current,x.alternative,x.verified);
 var note=!r.known?'Enter both monthly totals to compare.':r.difference>0?cash(r.difference)+' / month lower in the proposed stack.':r.difference<0?cash(-r.difference)+' / month higher in the proposed stack.':'Same recorded monthly cost.';
 return panel('<h2>Compare your software costs</h2><p>Use your own full-stack quotes, including add-ons and required capabilities.</p>'+form('software-compare','',field('current','Current monthly equivalent ($)','number',x.current,'min="0" max="9999999" step="0.01"')+field('alternative','Proposed monthly equivalent ($)','number',x.alternative,'min="0" max="9999999" step="0.01"')+'<label class="field"><span><input class="inline-check" type="checkbox" name="verified" value="yes" '+(x.verified?'checked':'')+'> I checked the exact features, contracts and switching costs.</span></label>'+submit('Compare amounts'))+'<p><strong>'+esc(note)+'</strong></p><p class="muted">'+(r.verified?'Based on your recorded comparison and confirmation; not independently verified.':'Potential difference only. Verify suitability and exit obligations before changing systems.')+' This comparison does not change your actual overhead.</p>');
}

function introContext(){return {a:state.answers,p:plan,w:state.work,M:M,V:V,sample:!!state.sample,hasPersonalProgress:hasPersonalProgress(),storageAvailable:!volatile,email:!!window.MMPlanAccess?.canRequest?.(),notice:notice,firstName:state.firstName||''};}
function onboardingSummary(){var c=introContext(),n=M.screens(state.answers).length;c.stair=state.sample?'':stairProgress(n,n);return window.MMOnboarding.summary(c);}
function guideView(){return window.MMOnboarding.guide(introContext());}
function openGuide(fromEmail){if(!['result','workspace'].includes(state.phase))return false;if(state.phase==='result'){state.phase='workspace';state.guided=false;view=guideOn?'today':'results';}save();notice=fromEmail?'Your private return link has been requested. Check your inbox.':'';render(true);return true;}
function readiness(t){
 if(state.work.custom.some(function(x){return x.id===t.id;}))return {available:!taskState(t).done,done:!!taskState(t).done,blockedBy:[]};
 if(M.taskReadiness)return M.taskReadiness(state.answers,plan,state.work,t.id);
 return {available:!!taskState(t).done||M.priorityTasks(plan,state.work).some(function(x){return x.id===t.id;}),done:!!taskState(t).done,blockedBy:[]};
}
function guideFrame(title,body,kicker){
 return '<section class="frame welcome-frame guide-frame"><p class="eyebrow">'+esc(state.sample?'Example practice':kicker||'Your next useful step')+'</p><h1 tabindex="-1">'+esc(title)+'</h1>'+(notice?'<p class="notice" role="status">'+esc(notice)+'</p>':'')+body+'</section>';
}
function guidedCosts(){return M.costRows(state.answers,plan,state.work).filter(function(r){return r.group==='monthly'&&r.unit==='amount';});}
function guidedCostView(){
 var rows=guidedCosts(),draft=state.guidedCostDraft||{};
 var row=rows.find(function(r){return r.id===draft.id;})||rows.find(function(r){return r.id==='utilities'&&!r.known;})||rows.find(function(r){return !r.known;})||rows[0];
 if(!row)return guideFrame('Your costs are ready to review.','<p>Open your cost plan to review the amounts you have recorded.</p>'+btn('Review my costs','nav','costs'));
 var entry=draft.id===row.id?draft:row;
 var fields=select('costId','Which cost would you like to record?',rows.map(function(r){return [r.id,r.title];}),row.id)+
  field('amount','Amount on each bill ($)','number',entry.amount,'required min="0" max="9999999" step="0.01" inputmode="decimal" placeholder="Enter an amount"')+
  select('cadence','How often is it billed?',[['monthly','Every month'],['quarterly','Every three months'],['annual','Once a year']],entry.cadence||'monthly')+
  select('status','Where does this amount come from?',[['estimate','My estimate'],['quote','A written quote'],['actual','An actual bill']],entry.status||'estimate')+
  '<details class="guide-optional"><summary>Add a payment date</summary>'+field('due','Next payment date (optional)','date',entry.due)+'</details>'+
  '<p class="muted">Use zero only when you know there is no separate charge. Other amounts stay unknown until you add them.</p>'+
  '<button class="btn" type="submit">Add to my cost plan</button>';
 return guideFrame('One cost. A clearer picture.','<p class="welcome-lead">Start with a bill or subscription you know. We will place it in your monthly plan.</p>'+form('guided-cost',row.id,fields,'form-stack guided-cost-form')+'<div class="welcome-actions">'+btn('Back to my path','guide-back','','link')+'</div>');
}
function guidedAnswerView(t){
 var fields,draft=(state.guidedAnswerDrafts||{})[t.id]||state.answers;
 if(t.id==='region'){
  fields=select('region','Where will your practice operate?',[['','Choose your state']].concat(M.STATES.map(function(s){return [s,s];})),draft.region==='undecided'?'':draft.region)+
   '<p class="muted">This helps organize the questions for your location. Choosing a state is not professional approval.</p>';
 }else{
  fields='<fieldset class="guided-service-options"><legend>Which services are you planning?</legend>'+M.Q.find(function(q){return q.id==='services';}).options.filter(function(o){return o[0]!=='unsure';}).map(function(o){return '<label><input type="checkbox" name="services" value="'+esc(o[0])+'"'+((draft.services||[]).includes(o[0])?' checked':'')+'> <span>'+esc(o[1])+'</span></label>';}).join('')+'</fieldset>'+
   '<div data-guide-micro'+((draft.services||[]).includes('micro')?'':' hidden')+'>'+select('microDevice','Where are you with microneedling equipment?',[['unsure','Still deciding'],['owned','I already own a device'],['consider','I am considering a device']],draft.microDevice||'unsure')+'</div>'+
   '<p class="muted">Choose at least one to shape your plan. You can change these choices later.</p>';
 }
 return guideFrame(t.id==='region'?'Start with your location.':'Bring your services into focus.',form('guided-answer',t.id,fields+'<button type="submit" class="btn">Update my plan</button>','form-stack guided-answer-form')+'<div class="welcome-actions">'+btn('I am still deciding','guide-back','','link')+'</div>');
}
function guidedCompletionView(){
 var done=state.guideCompletion;if(!done)return guideView();
 var mark='<div class="guide-mark completion-mark"><img src="/favicon.svg" alt=""><span aria-hidden="true"></span></div>';
 var storage=volatile?'This change is available for this session. Browser storage is unavailable.':'Saved in this browser. You can return to it here.';
 if(done.kind==='cost'){
  var row=M.costRows(state.answers,plan,state.work).find(function(r){return r.id===done.id;});
  if(!row)return guideView();
  var totals=M.costSummary(M.costRows(state.answers,plan,state.work)).monthly;
  var period=row.cadence==='annual'?'year':row.cadence==='quarterly'?'three months':'month';
  var amount='<div class="completion-amount"><span>'+esc(row.title)+'</span><strong>'+cash(row.bill)+' <small>/ '+period+'</small></strong>'+(row.cadence!=='monthly'?'<p>'+cash(row.total)+' per month when spread across the year.</p>':'')+'</div>';
  return guideFrame(totals.knownCount===1?'Your first cost is in place.':'Your cost plan is taking shape.',mark+'<div class="guided-completion">'+amount+'<p>Recorded monthly total: <strong>'+cash(totals.known)+'</strong>.</p><p class="muted">Partial planning total. '+(totals.unknown?'Other costs still need amounts.':'Review for any costs you have not included.')+'</p><p class="guide-storage" role="status">'+esc(storage)+'</p><div class="welcome-actions">'+btn('Add another cost','guide-add-cost')+btn('Review my cost plan','nav','costs','secondary')+btn('Back to my path','guide-back','','link')+'</div></div>','A step forward');
 }
 var titles={region:'Your location is in place.',services:'Your services are in place.',task:'A step forward.',followup:'Your next action is in place.'};
 var detail=done.kind==='region'?'Your plan now uses '+state.answers.region+' as your intended location.':done.kind==='services'?'Your plan now reflects '+M.label('services',state.answers.services)+'.':done.kind==='task'?'You marked this preparation step done. Your path now shows what comes next.':'Your follow-up is recorded with this step. Return when you are ready to continue.';
 return guideFrame(titles[done.kind]||'A step forward.',mark+'<div class="guided-completion"><p class="welcome-lead">'+esc(detail)+'</p>'+(done.title?'<div class="completion-amount"><span>'+esc(done.title)+'</span></div>':'')+'<p class="guide-storage" role="status">'+esc(storage)+'</p><div class="welcome-actions">'+btn('See my next step','guide-back')+btn('Explore my full workspace','guide-explore','','link')+'</div></div>','A step forward');
}
function guidedTaskView(){
 var t=task(selected),x=M.welcome(state.answers,plan,state.work).next;
 if(!t)return guideView();
 var current=taskState(t),ready=readiness(t);
 if(!ready.available&&!ready.done){
  return guideFrame(t.title,'<div class="guide-task guide-prerequisites"><h2>A little earlier in your path</h2><p>'+esc(t.why)+'</p><p>Complete the following preparation before starting this step.</p>'+ready.blockedBy.map(function(r){return '<div class="task-row"><strong>'+esc(r.title)+'</strong>'+btn('Open this step','guide-task',r.id,'secondary')+'</div>';}).join('')+'</div><div class="welcome-actions">'+btn('Back to my path','guide-back','','link')+'</div>','Coming up');
 }
 if(t.id==='costs')return guidedCostView();
 if(t.id==='region'||t.id==='services')return guidedAnswerView(t);
 return guideFrame(x&&x.id===t.id?x.title:t.title,'<div class="guide-task"><h2>What to do now</h2><p>'+esc(x&&x.id===t.id?x.action:t.how)+'</p>'+(t.link?'<p><a href="'+esc(t.link)+'" target="_blank" rel="noopener noreferrer">'+esc(t.linkLabel||'Open resource')+'</a></p>':'')+'<details><summary>Why it matters and what to review</summary><p>'+esc(t.why)+'</p><p>'+esc(t.how)+'</p></details></div>'+engineTask(t)+form('task',t.id,'<label class="field">My question or next action<textarea name="notes" maxlength="800" placeholder="Record one useful follow-up">'+esc(current.notes||'')+'</textarea></label>'+field('due','My follow-up date (optional)','date',current.due)+'<input type="hidden" name="owner" value="'+esc(current.owner||'Me')+'">'+submit('Save my next action'),'form-stack')+'<p class="muted">Mark preparation done only when you have done the work. This does not verify professional approval.</p><div class="welcome-actions">'+btn(current.done?'Reopen this step':'Mark preparation done','complete',t.id)+btn('Back to my path','guide-back','','link')+'</div>');
}

function finishGuided(completion){
 state.guideCompletion=completion;
 state.phase='workspace';state.guided=true;view='guide-complete';notice='';
 save();render(true);
}
function focusControl(selector){
 var element=root.querySelector(selector);
 if(element)element.focus({preventScroll:true});
}
function guideError(message,selector){
 notice=message;render(false);
 if(selector)focusControl(selector);
}
function rememberGuidedCost(f){
 var draft={id:f.dataset.id,amount:value(f,'amount'),cadence:value(f,'cadence'),status:value(f,'status'),due:value(f,'due')};
 state.guidedCostDrafts=state.guidedCostDrafts||{};
 state.guidedCostDrafts[draft.id]=draft;
 state.guidedCostDraft=copy(draft);save();
}
function rememberGuidedAnswer(f){
 var draft=f.dataset.id==='region'?{region:value(f,'region')}:{services:new FormData(f).getAll('services').map(String),microDevice:value(f,'microDevice')||'unsure'};
 state.guidedAnswerDrafts=state.guidedAnswerDrafts||{};
 state.guidedAnswerDrafts[f.dataset.id]=draft;save();return draft;
}

function result(){
 var t=M.next(plan,state.work),s=M.costSummary(M.costRows(state.answers,plan,state.work));
 var owned=plan.items.filter(function(i){return !i.reviewOnly&&['owned','received'].includes(purchase(i).status);}).length;
 var remaining=plan.items.filter(function(i){return !i.reviewOnly&&!['owned','received','skip'].includes(purchase(i).status);}).length;
 var existing=plan.tech.find(function(t){return t.id==='booking';});
 var open=plan.tasks.filter(function(t){return !taskState(t).done;}).length;
 function tile(title,desc,action,v,ico){return '<button class="result-tile" type="button" data-action="'+action+'" data-value="'+v+'"><span class="result-tile-icon">'+icon(ico)+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span><span aria-hidden="true">→</span></button>';}
 return '<section class="result-welcome"><div><p class="eyebrow">Your personalized starting plan</p><h1>'+esc(state.firstName&&!state.sample?'Welcome, '+state.firstName+'.':'Your practice plan.')+'</h1><p>'+esc(M.label('services',state.answers.services))+' · '+esc(M.label('stage',state.answers.stage))+'</p></div>'+btn('Edit answers','edit','','link')+'</section>'+
 (t?panel('<p class="eyebrow">Your next step</p><h2>'+esc(t.title)+'</h2><p>'+esc(t.why)+'</p>'+btn('Let’s get started →','task',t.id),'hero-next'):'')+
 engineCoverage(true)+'<div class="result-tiles">'+tile('Room & purchases',owned+' owned or received · '+remaining+' to plan','nav','purchases','bag')+tile('Digital foundation',existing?existing.title:'Review your tools','nav','digital','laptop')+tile('Your opening journey',open+' open preparation steps','nav','journey','map')+tile('Questions to confirm',(plan.canonical?new Set(plan.canonical.dueDiligence.map(function(q){return q.questionId;})).size+' topics to review':plan.docs.length+' review categories'),'nav','documents','docs')+'</div>'+
 insightCard()+panel('<div class="section-bar"><h2>Your costs</h2>'+btn('Explore costs →','nav','costs','link')+'</div>'+costTotals(s)+btn('Try a what-if →','nav','scenario','secondary'))+
 '<details class="panel result-disclosure"><summary>Read your full recommendations</summary><div>'+plan.profile.map(function(x){return '<div class="task-row"><div><strong>'+esc(x[0])+'</strong><p>'+esc(x[1])+'</p></div></div>';}).join('')+plan.items.map(function(i){return '<div class="task-row"><div><strong>'+esc(i.title)+'</strong><p>'+esc(i.reviewOnly?'Review before purchase: '+i.why:purchase(i).status==='owned'?'Already owned':i.why)+'</p></div></div>';}).join('')+plan.tech.map(function(t){return '<div class="task-row"><div><strong>'+esc(t.title)+'</strong><p>'+esc(t.why)+'</p></div></div>';}).join('')+plan.tasks.map(function(t){return '<div class="task-row"><div><strong>'+esc(t.title)+'</strong><p>'+esc(t.how)+'</p></div>'+btn('Open','task',t.id,'secondary')+'</div>';}).join('')+plan.docs.map(function(d){return '<div class="task-row"><div><strong>'+esc(d[1])+'</strong><p>Discuss with: '+esc(d[2])+'</p></div></div>';}).join('')+'</div></details>'+
 '<div class="result-keep"><div><strong>Your free plan is yours to keep.</strong><p>Download your plan or keep working here.</p></div>'+btn('Download PDF','download','','secondary')+'</div><p class="muted">Your plan is saved in this browser. No account needed.</p>';
}
var NAV=guideOn?[['today','Today','home'],['myplan','My plan','map'],['stack','My stack','box'],['costs','Costs','wallet'],['practice','Practice','briefcase']]:[['results','My plan','map'],['today','Today','home'],['journey','My roadmap','map'],['work','My work','task'],['purchases','Purchases','bag'],['digital','Digital foundation','laptop'],['costs','Costs','wallet'],['documents','Documents','docs']];
function todayView(){var t=M.next(plan,state.work),pr=progress(),r=habits().find(function(x){return state.work.routines[x.id]!==week();}),due=tasks().filter(function(t){return taskState(t).due&&!taskState(t).done;}).sort(function(a,b){return taskState(a).due.localeCompare(taskState(b).due);}).slice(0,2);
 return heading('One step closer.','Focus on what matters today.')+panel('<div class="section-bar"><strong>Your road to opening</strong><small>'+pr.count+' of '+pr.total+' planning milestones</small></div>'+track(pr.count,pr.total,'Roadmap progress')+btn('See my roadmap →','nav','journey','link'))+panel('<p class="eyebrow">What matters next</p>'+(t?'<h2>'+esc(t.title)+'</h2><p>'+esc(t.why)+'</p>'+(taskState(t).owner&&taskState(t).owner!=='Me'?'<p>Assigned to '+esc(taskState(t).owner)+'</p>':'')+btn('Let’s do this →','task',t.id):'<h2>Your planning steps are marked complete.</h2><p>Review remaining outside confirmations before deciding whether to open.</p>'+btn('Review documents','nav','documents')),'hero-next')+'<div class="two">'+panel('<p class="eyebrow">What can wait</p><h3>Protect your focus.</h3><p>'+esc(M.focusNote(state.answers,plan,state.work))+'</p>','warm')+panel('<p class="eyebrow">A small habit</p>'+(r?'<h3>'+esc(r.title)+'</h3><p>'+esc(r.desc)+'</p>'+btn('Done for this week','routine',r.id,'secondary'):'<h3>Weekly habits complete</h3><p>Enjoy the progress you have made.</p>'))+'</div>'+panel('<div class="section-bar"><h2>Coming up</h2>'+btn('My calendar','worktab','calendar','link')+'</div>'+(due.length?due.map(taskRow).join(''):'<p class="muted">No task deadlines yet. Add dates as you learn what needs to happen.</p>'))+panel('<div class="section-bar"><h2>Upcoming payments</h2>'+btn('My costs','nav','costs','link')+'</div>'+upcomingCommitments())+panel('<div class="section-bar"><h2>Your plan is yours to keep.</h2>'+btn('Download PDF','download','','secondary')+'</div><p>Keep the report, then work through your plan here.</p>');}
function journey(){var pr=progress(),t=M.next(plan,state.work);return heading('Your road to opening.','See how every small step moves you forward.')+panel('<div class="section-bar"><strong>'+pr.count+' of '+pr.total+' planning milestones</strong></div>'+track(pr.count,pr.total,'Roadmap progress')+'<div class="roadmap">'+pr.areas.map(function(a,i){var now=t&&t.area===a.id;return '<button type="button" class="milestone '+(a.done?'done':now?'active':'')+'" data-action="area" data-value="'+a.id+'"><span class="node">'+icon(a.icon)+'</span><span><small>Milestone '+(i+1)+(now?' · Focus now':'')+'</small><strong>'+esc(a.name)+'</strong><small>'+a.count+' of '+a.total+' steps marked done</small></span></button>';}).join('')+'</div><div class="roadmap-end"><img src="/favicon.svg" alt="">Your own practice</div><p class="muted">Planning progress is self-reported, not verified readiness to open.</p>');}
function taskDetail(){var t=task(selected);if(!t)return work();var x=taskState(t);return heading('One decision at a time.')+panel('<div class="task-top"><span class="eyebrow">Your preparation</span><span class="status">'+esc(status(t))+'</span></div><h2>'+esc(t.title)+'</h2><div class="detail-block"><h3>Why it matters</h3><p>'+esc(t.why||'Keep this responsibility visible so it does not get lost.')+'</p></div><div class="detail-block"><h3>What to do</h3><p>'+esc(t.how||'Work through this responsibility and record the outcome.')+'</p>'+(t.link?'<p><a href="'+esc(t.link)+'" target="_blank" rel="noopener noreferrer">'+esc(t.linkLabel||'Open resource')+' ↗</a></p>':'')+(t.id==='room'?btn('Open purchasing','nav','purchases','secondary'):t.id==='tech'?btn('Open digital foundation','nav','digital','secondary'):t.id==='documents'?btn('Open documents','nav','documents','secondary'):'')+'</div><div class="detail-block warm" style="padding:13px;border-radius:9px"><h3>What this helps unlock</h3><p>'+esc(t.unlock||'A more organized launch.')+'</p></div>'+engineTask(t)+form('task',t.id,'<div class="form-row">'+select('owner','Who will work on this?',owners(),x.owner||'Me')+field('due','Due date','date',x.due)+'</div><label class="field">Non-sensitive business notes<textarea name="notes" maxlength="800">'+esc(x.notes||'')+'</textarea></label>'+submit('Save responsibility and date'),'form-stack')+'<p class="muted">Local assignments only; no invitations or notifications are sent.</p><div class="actions">'+btn('Back to my work','worktab','tasks','link')+btn(x.done?'Reopen step':'Mark preparation done →','complete',t.id)+'</div>','task-detail');}
function work(){var tabs=[['tasks','To-do'],['routines','Routines'],['inbox','Inbox'],['calendar','Calendar'],['team','Team']],h=heading('My work','Keep the work that moves your launch forward in one place.')+'<div class="inline-nav">'+tabs.map(function(x){return '<button type="button" data-action="worktab" data-value="'+x[0]+'" aria-pressed="'+(tab===x[0])+'">'+x[1]+'</button>';}).join('')+'</div>';
 if(tab==='tasks'){var list=tasks().filter(function(t){return !filter||t.area===filter;});return h+panel('<div class="section-bar"><h2>My responsibilities</h2>'+(filter?btn('Show all','area','all','link'):'')+'</div>'+(list.filter(function(t){return !taskState(t).done;}).map(taskRow).join('')||'<p>No open tasks here.</p>')+(list.some(function(t){return taskState(t).done;})?'<details><summary>Completed preparation</summary><div>'+list.filter(function(t){return taskState(t).done;}).map(taskRow).join('')+'</div></details>':''))+form('custom','','<h2>Add something to do</h2>'+field('title','Task','text','','required maxlength="100"')+'<div class="form-row">'+select('owner','Assign to',owners(),'Me')+field('due','Due date','date','')+'</div>'+submit('Add task'));}
 if(tab==='routines')return h+panel('<h2>Small habits that keep you ahead</h2><p>Routines reset each week.</p>'+habits().map(function(r){var d=state.work.routines[r.id]===week();return '<div class="routine-row"><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.desc)+'</small></div>'+btn(d?'Done':'Mark done','routine',r.id,'secondary',d)+'</div>';}).join(''));
 if(tab==='inbox')return h+form('inbox','','<h2>Capture it. Get it out of your head.</h2><p>Record a business follow-up, then make it a task or calendar date. No patient information.</p>'+field('title','What came in?','text','','required maxlength="120"')+'<label class="field">Business note<textarea name="body" maxlength="500"></textarea></label>'+submit('Add to inbox'))+panel('<h2>Waiting for your attention</h2>'+(state.work.inbox.filter(function(x){return !x.archived;}).map(function(x){return '<div class="inbox-item"><h3>'+esc(x.title)+'</h3><p>'+esc(x.body)+'</p><div class="actions">'+btn('Make a task','inbox-task',x.id,'secondary')+btn('Add a date','inbox-date',x.id,'secondary')+btn('Dismiss','archive',x.id,'link')+'</div></div>';}).join('')||'<p>Nothing waiting right now.</p>'));
 if(tab==='calendar'){var items=state.work.calendar.map(function(c){return {id:c.id,title:c.title,due:c.due,calendar:true};}).concat(tasks().filter(function(t){return taskState(t).due&&!taskState(t).done;}).map(function(t){return {id:t.id,title:t.title,due:taskState(t).due};}));if(state.answers.target)items.push({title:'Your opening goal',due:state.answers.target});items.sort(function(a,b){return a.due.localeCompare(b.due);});return h+panel('<h2>Upcoming dates</h2>'+(items.map(function(x){return '<div class="task-row"><div><strong>'+esc(x.title)+'</strong><p>'+esc(date(x.due))+'</p></div>'+(x.calendar?btn('Remove','remove-date',x.id,'link'):x.id?btn('Open','task',x.id,'secondary'):'')+'</div>';}).join('')||'<p>No dates yet.</p>'))+form('calendar','','<h2>Add a date</h2>'+field('title','Event or deadline','text',state.work.calendarDraft||'','required maxlength="120"')+field('due','Date','date','','required')+submit('Add to calendar')+'<p class="muted">Local calendar only, not synced externally.</p>');}
 return h+form('team','','<h2>Share the responsibility</h2><p>Local assignee labels. Shared accounts and invitations are not connected.</p>'+field('name','Team member or role','text','','required maxlength="50"')+submit('Add assignee'))+panel('<h2>Who is doing what?</h2>'+owners().map(function(o){var list=tasks().filter(function(t){return (taskState(t).owner||'Me')===o[0]&&!taskState(t).done;});return '<details><summary>'+esc(o[1])+' · '+list.length+' open tasks</summary><div>'+(list.map(taskRow).join('')||'<p>No open tasks.</p>')+'</div></details>';}).join(''));
}
function purchases(){var items=plan.items.filter(function(i){return !i.reviewOnly;}),owned=items.filter(function(i){return ['owned','received'].indexOf(purchase(i).status)>=0;}).length,spent=items.reduce(function(sum,i){var x=purchase(i);return sum+(['ordered','received','owned'].indexOf(x.status)>=0?Number(x.cost)||0:0);},0);return heading('Prepare your space.','Know what you have before buying more.')+panel('<strong>'+owned+' of '+items.length+' planning items owned or received</strong>'+track(owned,items.length,'Purchasing preparation')+'<div class="amounts"><div><small>Recorded purchases</small><strong>'+cash(spent)+'</strong></div><div><small>Your budget</small><strong style="font-size:18px">'+esc(M.label('budget',state.answers.budget))+'</strong></div></div><p class="muted">Actual recorded amounts only. This is not a complete startup estimate.</p>')+'<div class="purchase-grid">'+plan.items.map(function(i){var x=purchase(i);if(i.reviewOnly)return panel('<h3>'+esc(i.title)+'</h3><p>'+esc(i.why)+'</p>'+btn('Review requirements','task','scope','secondary'));return form('purchase',i.id,'<span class="item-icon">'+icon(i.id==='chair'?'chair':'bag')+'</span><h3>'+esc(i.title)+'</h3><p>'+esc(i.why)+'</p>'+select('status','Status',[['planned','Considering'],['owned','Already own'],['ordered','Ordered'],['received','Received'],['skip','Not needed']],x.status)+field('vendor','Seller or source','text',x.vendor,'maxlength="120"')+field('cost','Actual total cost ($)','number',x.cost,'min="0" max="9999999" step="0.01"')+field('date','Purchase date','date',x.date)+submit('Save purchase record'),'purchase-card');}).join('')+'</div>'+vendorSection('supplier','Skincare supplier research')+vendorSection('equipment','Equipment research')+panel('<h3>Protect your budget.</h3><p>Confirm service, location and professional requirements before buying. This is a pre-launch purchase record, not clinical inventory or an ordering service.</p>');}
function vendorSection(kind,title){
 if(!V)return '';
 var rows=V.relevant(state.answers,kind);
 if(!rows.length)return '';
 return panel('<div class="section-bar"><h2>'+esc(title)+'</h2></div><p class="muted">Research options, not a shopping cart. Verify the exact plan, eligibility and current quotes. No affiliate ranking.</p>'+rows.map(function(x){
 var saved=(state.work.vendors||{})[x.id]||{},status=saved.status||'research';
 return '<details class="vendor-row"><summary><span><strong>'+esc(x.name)+'</strong><small>'+esc(x.id===state.answers.platform?'Existing platform · review first':x.reason)+'</small></span><small>'+esc(status==='contacted'?'Contacted':status==='quoted'?'Quote received':status==='skip'?'Not relevant':'To research')+'</small></summary><div><p>'+esc(x.summary)+'</p><p><strong>'+esc(x.price)+'</strong></p><p class="muted">Vendor source reviewed '+esc(x.checked)+'. Confirm terms and all additional costs.</p><ul>'+x.check.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+'</ul><p><a href="'+esc(x.source)+'" target="_blank" rel="noopener noreferrer">Review official source ↗</a>'+(x.evidence?' · <a href="'+esc(x.evidence)+'" target="_blank" rel="noopener noreferrer">Additional source ↗</a>':'')+'</p>'+form('vendor',x.id,select('status','Research status',[['research','To research'],['contacted','Contacted vendor'],['quoted','Quote received'],['skip','Not relevant']],status)+submit('Save status'),'form-stack')+'</div></details>';
 }).join('')+'<p class="muted">Enter chosen equipment or software amounts once in Costs. Comparing alternatives does not automatically add both to your budget.</p>'+btn('Open costs','nav','costs','link'));
}
function digital(){var next=plan.tech.find(function(t){return !state.work.digital[t.id]||!state.work.digital[t.id].done;});return heading('Your digital foundation.','Keep what works. Add only what helps.')+panel('<p class="eyebrow">Where to begin</p><h2>'+esc(next?next.title:'Review your existing setup')+'</h2><p>Compare capabilities before subscribing. Keep patient records in appropriate external systems.</p>','hero-next')+plan.tech.map(function(t,i){var x=state.work.digital[t.id]||{};return form('digital',t.id,'<p class="eyebrow">Step '+(i+1)+(x.done?' · Recorded':'')+'</p><h2>'+esc(t.title)+'</h2><p>'+esc(t.why)+'</p>'+(t.link?'<p><a href="'+esc(t.link)+'" target="_blank" rel="noopener noreferrer">Review provider offering ↗</a></p>':'')+field('provider','Provider or tool selected','text',x.provider,'maxlength="100"')+select('status','My progress',[['review','Still reviewing'],['done','Decision recorded']],x.done?'done':'review')+submit('Save decision'));}).join('')+subscriptionsPanel()+vendorSection('software','Compare practice systems')+softwareCheck()+panel('<h3>Protect your focus.</h3><p>Polishing social posts can wait while you establish the tools your business needs.</p>','warm');}
function docs(){
 var statuses={'not-started':'Not started',gathering:'Gathering information',prepared:'Prepared for review',discussed:'Discussed with outside reviewer'};
 var reviewCount=plan.docs.filter(function(d){return state.work.docs[d[0]]?.needsReview;}).length;
 var categories=plan.docs.map(function(d){
  var x=state.work.docs[d[0]]||{},status=statuses[x.status]||statuses['not-started'],reasons=M.documentReviewReasons(x);
  var review=x.needsReview?'<div class="engine-review-note"><strong>Check this again for your current plan.</strong><p>'+esc(reasons.join(' ')||'Your practice details changed after this work was recorded.')+'</p><p>Your earlier status, date and note are kept below.</p></div>':'';
  var acknowledge=x.needsReview?'<label class="engine-check"><input type="checkbox" name="reviewed" value="yes"> I reviewed this category for my current plan.</label>':'';
  return '<details class="document-category" data-disclosure="document:'+esc(d[0])+'"><summary><span><strong>'+esc(d[1])+'</strong><small>'+esc(status)+(x.needsReview?' · Needs another look':'')+'</small></span></summary><div class="engine-disclosure-body">'+review+'<p>Discuss with: '+esc(d[2])+'</p>'+form('doc',d[0],'<div class="form-row">'+select('status','Preparation status',[['not-started','Not started'],['gathering','Gathering information'],['prepared','Prepared for review'],['discussed','Discussed with outside reviewer']],x.status||'not-started')+field('date','Review date','date',x.date)+'</div>'+field('note','Reviewer / non-sensitive note','text',x.note,'maxlength="160"')+acknowledge+submit('Save status'),'form-stack')+'</div></details>';
 }).join('');
 return heading('Your meeting companion.','Prepare for one conversation at a time.')+(EV&&plan.canonical?EV.warnings(plan.canonical)+EV.questions(plan.canonical,{progressive:true}):'')+engineCoverage(true)+'<details class="panel document-library" data-disclosure="document-library"><summary>'+icon('docs')+'<span><strong>Your document preparation</strong><small>'+plan.docs.length+' categories'+(reviewCount?' · '+reviewCount+' need another look':'')+'</small></span></summary><div class="engine-disclosure-body"><p>Open a category when you need it. Your preparation statuses and notes stay in this browser; they are not included in online saving.</p><p class="muted">Planning categories only, not a state-specific legal checklist. Keep patient details, license numbers and professional records outside this app. A recorded status is not approval.</p>'+categories+'</div></details>';
}
function costTotals(s){return '<div class="amounts"><div><small>Known opening amounts</small><strong>'+esc(s.startup.knownCount?cash(s.startup.known):'Not estimated')+'</strong><small>'+s.startup.unknown+' amounts needed</small></div><div><small>Known monthly equivalents</small><strong>'+esc(s.monthly.knownCount?cash(s.monthly.known):'Not estimated')+'</strong><small>'+s.monthly.unknown+' amounts needed</small></div></div><p class="muted">Partial business planning amounts, not a complete budget or cash forecast. Unknown amounts are not zero.</p>';}
function upcomingCommitments(){var list=M.commitments(M.costRows(state.answers,plan,state.work));return list.length?list.slice(0,3).map(function(r){return '<div class="task-row"><div><strong>'+esc(r.title)+'</strong><p>'+esc(date(r.due))+' · '+esc(r.known?cash(r.bill)+(r.unit==='pack'?' estimated':''):'Amount needed')+'</p></div></div>';}).join(''):'<p class="muted">Add a due date to a cost to see it here.</p>';}
function costFormError(form,message){var error=typeof form.querySelector==='function'&&form.querySelector('[data-cost-error]');if(error){error.hidden=false;error.textContent=message;}else{notice=message;render(false);}}
function costsView(){
 var rows=M.costRows(state.answers,plan,state.work),s=M.costSummary(rows);
 return heading('Understand your costs.','Your services and existing equipment determine which costs appear.')+
 panel(costTotals(s)+btn('Add a cost with guidance','guide-task','costs','secondary')+btn('Change my practice answers','edit','','link'))+panel('<h2>Upcoming payments</h2>'+upcomingCommitments())+
 ['startup','monthly'].map(function(group){return panel('<h2>'+(group==='startup'?'Opening costs':'Monthly operating costs')+'</h2>'+rows.filter(function(r){return r.group===group;}).map(function(r){
 if(r.canonical&&r.canonical.coverageFor){var source=plan.canonical.costs.lines.find(function(line){return line.id===r.canonical.coverageFor;});return '<details class="cost-disclosure"><summary><span>'+esc(r.title)+'</span><small>Review needed</small></summary><div class="engine-disclosure-body"><p>'+esc(r.canonical.reviewReason)+'</p>'+EV.costForm(source,{plan:plan.canonical,work:state.work})+'</div></details>';}
 if(r.id.indexOf('unselected:')===0)return '<div class="task-row"><div><strong>'+esc(r.title)+'</strong><p>Choose which quote to use. No amount from these alternatives is counted yet.</p><a href="#cost-comparisons">Review saved quotes</a></div></div>';
 if(r.unit==='engine')return '<details class="cost-disclosure"><summary><span>'+esc(r.title)+'</span><small>'+esc(r.known?cash(r.total)+(group==='monthly'?' / month':''):'Quote needed')+'</small></summary>'+EV.costForm(r.canonical,{id:r.engineId,slot:r.engineSlot,plan:plan.canonical,work:state.work})+'</details>';
 if(r.unit==='subscription')return '<div class="task-row"><div><strong>'+esc(r.title)+'</strong><p>'+esc(r.known?cash(r.total)+' / month':'Quote needed')+'</p></div>'+btn('Manage','nav','digital','secondary')+'</div>';
 if(r.unit==='purchase')return '<div class="task-row"><div><strong>'+esc(r.title)+'</strong><p>'+esc(r.known?cash(r.total)+' recorded':'Quote needed')+'</p></div>'+btn('Purchases','nav','purchases','secondary')+'</div>';
 return '<details class="cost-disclosure"><summary><span>'+esc(r.title)+'</span><small>'+esc(r.known?cash(r.total)+(group==='monthly'?' / month':''):'Quote needed')+'</small></summary>'+form('cost',r.id,field('amount',r.unit==='pack'?'Quoted price per pack ($)':group==='monthly'?'Amount per bill ($)':'Amount ($)','number',r.amount,'min="0" max="9999999" step="0.01"')+(r.unit==='pack'?field('quantity','Estimated packs purchased per month','number',r.quantity,'min="0" max="100000" step="0.01"')+'<p class="muted">Use your own verified business purchasing assumptions, not treatment quantities.</p>':'')+(group==='monthly'&&r.unit!=='pack'?select('cadence','Billing frequency',[['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annually']],r.cadence):'')+field('due','Next payment date (optional)','date',r.due)+select('status','Source of amount',[['estimate','My estimate'],['quote','Written quote'],['actual','Actual amount']],r.status)+submit('Save amount'),'cost-entry form-stack')+'</details>';
 }).join(''));}).join('')+(EV&&plan.canonical?EV.extraCosts(plan.canonical,state.work):'')+panel('<h3>Keep commitments clear.</h3><p>Use zero only when you have confirmed no separate expense applies. Enter shared costs once. Monthly equivalents are separate from the actual amount due. Record your next bill date manually; automatic reminders and payment tracking are not connected. Confirm model-specific requirements with appropriate professionals and suppliers before spending.</p>');
}
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
/* The guide starts counting from her first visit and adopts the opening goal from her assessment. */
function guide(){
 var p=state.work.guide;
 if(!p||!p.startedOn){p=G.begin(p,today());if(!p.openingDate&&G.isDate(state.answers.target)&&state.answers.target>=today())p.openingDate=state.answers.target;state.work.guide=p;save();}
 return G.build({answers:state.answers,progress:p,knowledge:GK,asOf:today()});
}
function guideBody(){
 if(GUIDE_VIEWS.indexOf(view)<0)return '';
 var g=guide();
 if(view==='myplan')return GV.myPlan(g);
 if(view==='stack'){var have=(state.answers.digital||[]).map(function(x){return x==='booking'&&state.answers.platform&&['other','unsure'].indexOf(state.answers.platform)<0?M.label('platform',state.answers.platform):M.label('digital',x);}).concat((state.answers.owned||[]).map(function(x){return M.label('owned',x);}));return GV.stack(g,{owned:have,hasBooking:(state.answers.digital||[]).indexOf('booking')>=0,inventoryCount:INV?INV.summary(state.work.inventory).count:0});}
 if(view==='gmenu')return GV.menu(g);
 if(view==='garea')return GV.area(g,selected,{team:state.work.team});
 if(view==='gdecide')return GV.decide(g,selected,{setupNote:setupNote});
 if(view==='gmoment')return GV.moment(g,gMoment||selected);
 if(view==='plan')return GV.plan(g,{team:state.work.team,month:gMonth,routineDone:state.work.routines.weekly===week(),extra:state.work.calendar.map(function(c){return {date:c.due,title:c.title};}).concat(tasks().filter(function(t){return taskState(t).due&&!taskState(t).done;}).map(function(t){return {date:taskState(t).due,title:t.title};}))});
 if(view==='comply')return GV.comply(g,{who:M.label('role',state.answers.role)+' · '+M.label('services',state.answers.services)});
 if(view==='inventory'&&INV)return GV.inventory(INV.summary(state.work.inventory),INV.KINDS);
 if(view==='practice'){var stock=INV?INV.summary(state.work.inventory):{count:0,low:[]};return GV.practice(g,{inventoryCount:stock.count,inventoryLow:stock.low.length});}
 var costs=plan&&plan.canonical&&plan.canonical.costs?plan.canonical.costs:null;
 return GV.home(g,{firstName:state.sample?'':state.firstName||'',money:costs?{toOpen:costs.opening.known,toOpenUnknown:costs.opening.unknown,monthly:costs.recurring.monthly,monthlyUnknown:costs.recurring.unknown}:null});
}
function saveFile(data,type,name){var url=URL.createObjectURL(new Blob([data],{type:type})),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
/* Inventory photos stay on this device, in the browser's own database, shrunk before saving. */
var photoDb=null;
function photoStore(){return new Promise(function(resolve,reject){if(photoDb)return resolve(photoDb);if(!window.indexedDB)return reject(Error('Photo storage is unavailable'));var open=window.indexedDB.open('mm-inventory',1);open.onupgradeneeded=function(){open.result.createObjectStore('photos');};open.onsuccess=function(){photoDb=open.result;resolve(photoDb);};open.onerror=function(){reject(open.error);};});}
function photoRun(mode,work){return photoStore().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('photos',mode),request=work(tx.objectStore('photos'));tx.oncomplete=function(){resolve(request&&request.result);};tx.onerror=function(){reject(tx.error);};});});}
function photoShrink(file){return new Promise(function(resolve,reject){if(!file||!file.size||!/^image\//.test(file.type||''))return reject(Error('Not an image'));var url=URL.createObjectURL(file),img=new Image();img.onload=function(){var scale=Math.min(1,900/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);resolve(canvas.toDataURL('image/jpeg',0.72));};img.onerror=function(){URL.revokeObjectURL(url);reject(Error('Unreadable image'));};img.src=url;});}
function photoSave(itemId,file){return photoShrink(file).then(function(data){return photoRun('readwrite',function(store){return store.put(data,itemId);});}).then(function(){state.work.inventory=INV.update(state.work.inventory,itemId,{photo:true});save();if(view==='inventory')render(false);}).catch(function(){notice='That photo could not be saved. The item is still on your list.';if(view==='inventory')render(false);});}
function photoShowAll(){if(!root.querySelectorAll)return;Array.from(root.querySelectorAll('img[data-photo]')).forEach(function(img){photoRun('readonly',function(store){return store.get(img.dataset.photo);}).then(function(data){if(typeof data==='string'&&data.indexOf('data:image/')===0){img.src=data;img.hidden=false;}}).catch(function(){});});}
function refocus(a,v){var list=root.querySelectorAll?Array.from(root.querySelectorAll('[data-action]')):[];var el=list.find(function(x){return x.dataset.action===a&&x.dataset.value===v;});if(el&&el.focus)el.focus({preventScroll:true});}
function downloadLogo(g){
 var palette=[];g.areas.forEach(function(x){x.decisions.forEach(function(d){if(d.chosen&&d.chosen.palette.length)palette=d.chosen.palette;});});
 var url=URL.createObjectURL(new Blob([G.logoSvg(g.practiceName,palette)],{type:'image/svg+xml'})),link=document.createElement('a');
 link.href=url;link.download='practice-logo.svg';document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
}
function guideAction(a,v){
 var w=state.work,t=today(),before=guide();
 function find(kind,key){var hit=null;before.areas.some(function(x){hit=x[kind].find(function(i){return i.id===key;});return !!hit;});return hit;}
 // A change that lights an area gets its moment; anything else refreshes in place.
 function settle(areaId){
  var after=guide(),was=before.areas.find(function(x){return x.id===areaId;}),now=after.areas.find(function(x){return x.id===areaId;});
  if(was&&now&&!was.done&&now.done){gMoment=areaId;selected=areaId;view='gmoment';notice='';save();render(true);return true;}
  return false;
 }
 if(a==='g-inv-adjust'&&INV){var adj=v.split('|');w.inventory=INV.adjust(w.inventory,adj[0],Number(adj[1]));save();render(false);refocus(a,v);return;}
 if(a==='g-inv-remove'&&INV){if(!window.confirm('Remove this from your inventory?'))return;w.inventory=INV.remove(w.inventory,v);photoRun('readwrite',function(store){return store.delete(v);}).catch(function(){});save();render(false);return;}
 if(a==='g-step-who'){var whoParts=v.split('|'),person=whoParts.slice(1).join('|');if(!find('steps',whoParts[0])||person&&w.team.indexOf(person)<0)return;w.guide=G.assignStep(w.guide,GK,whoParts[0],person);save();render(false);refocus(a,v);return;}
 if(a==='g-team-remove'){if(w.team.indexOf(v)<0||!window.confirm('Remove '+v+'? Their steps come back to you.'))return;before.areas.forEach(function(x){x.steps.forEach(function(s){if(s.who===v)w.guide=G.assignStep(w.guide,GK,s.id,'');});});w.team=w.team.filter(function(n){return n!==v;});save();render(false);return;}
 if(a==='g-team-share'){
  // No accounts yet, so her helper gets a plain list she can send by message.
  var lines=[];before.areas.forEach(function(x){x.steps.forEach(function(s){if(!s.done&&s.who===v)lines.push('- '+s.title+' (by '+GV.fmt(s.due)+')');});});
  if(!lines.length)return;
  var message='Hi '+v+', could you help me with these for my opening?\n'+lines.join('\n');
  var copied=function(){notice='Copied. Paste it into a message to '+v+'.';render(false);};
  if(navigator.share)navigator.share({text:message}).catch(function(){});
  else if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(message).then(copied).catch(function(){notice=message;render(false);});
  else{notice=message;render(false);}
  return;
 }
 if(a==='g-menu'){go('gmenu');return;}
 if(a==='g-menu-set'){var ms=v.split('|');w.guide=G.setMenu(w.guide,GK,ms[0],ms[1],ms[2]);save();render(false);refocus(a,v);return;}
 if(a==='g-area'){if(!before.areas.some(function(x){return x.id===v;}))return;selected=v;go('garea');return;}
 if(a==='g-decide'){if(!find('decisions',v))return;selected=v;go('gdecide');return;}
 if(a==='g-month'){gMonth=/^\d{4}-\d{2}$/.test(v)?v:'';render(false);refocus(a,v);return;}
 if(a==='g-open-area'){w.guide=G.openArea(w.guide,GK,v,t);save();render(false);return;}
 if(a==='g-blank'){var b=v.split('|');w.guide=G.setBlank(w.guide,GK,b[0],b[1]||'');save();render(false);return;}
 if(a==='g-choose'){var c=v.split('|'),d=find('decisions',c[0]);if(!d)return;w.guide=G.choose(w.guide,GK,c[0],c[1],t);save();selected=d.areaId;if(!settle(d.areaId))go('garea');return;}
 if(a==='g-ics'){saveFile(G.ics(before),'text/calendar','medspa-milestone-dates.ics');return;}
 if(a==='g-setup'){
  var asked=find('decisions',v);if(!asked)return;
  // Record her interest locally first. If she has saved her plan online, also send the request.
  w.guide=G.requestSetup(w.guide,GK,v);save();setupNote='';render(false);
  if(typeof fetch!=='function'||state.sample)return;
  fetch('/api/plan/setup-request',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({decision:v,option:asked.pickId||''})}).then(function(r){
   if(r.status===202)setupNote='Sent. We will reply to the email on your plan.';
   else if(r.status===401)setupNote='Save your plan by email, then tap this again and we will get your request.';
   else return;
   if(view==='gdecide'&&selected===v)render(false);
  }).catch(function(){});
  return;
 }
 if(a==='g-step'){var s=find('steps',v);if(!s)return;w.guide=G.setStep(w.guide,GK,v,!s.done,t);save();if(!settle(s.areaId)){render(false);refocus(a,v);}return;}
 if(a==='g-move'){if(!find('steps',v))return;w.guide=G.moveStep(w.guide,GK,v,G.addDays(t,7));save();render(false);return;}
 if(a==='g-move-late'){before.events.filter(function(e){return e.kind==='step'&&!e.decision&&e.date<t;}).forEach(function(e){w.guide=G.moveStep(w.guide,GK,e.ref,G.addDays(t,7));});save();notice='Moved to this week.';render(false);return;}
 if(a==='g-logo'){downloadLogo(before);return;}
}
function guideSubmit(a,k,v,form){
 var w=state.work,t=today();
 if((a==='g-inv-add'||a==='g-inv-edit')&&INV){
  var picked=form&&form.querySelector?form.querySelector('input[type=file]'):null,file=picked&&picked.files&&picked.files[0]?picked.files[0]:null,itemId=k;
  if(a==='g-inv-add'){itemId='inv'+Date.now().toString(36)+(++w.seq);w.inventory=INV.add(w.inventory,{name:v('name'),kind:v('kind'),qty:v('qty'),where:v('where'),low:v('low')},itemId,t);}
  else w.inventory=INV.update(w.inventory,k,{name:v('name'),where:v('where'),low:v('low')});
  save();notice=a==='g-inv-add'?'Added to your inventory.':'Saved.';render(false);
  if(file)photoSave(itemId,file);
  return true;
 }
 if(a==='g-blank'){w.guide=G.setBlank(w.guide,GK,k,v('value'));save();render(false);return true;}
 if(a==='g-other'){var before=guide(),d=null;before.areas.some(function(x){d=x.decisions.find(function(i){return i.id===k;});return !!d;});if(!d)return true;w.guide=G.choose(w.guide,GK,k,'other',t,v('other'));save();selected=d.areaId;var now=guide().areas.find(function(x){return x.id===d.areaId;}),was=before.areas.find(function(x){return x.id===d.areaId;});if(now.done&&!was.done){gMoment=d.areaId;view='gmoment';save();render(true);}else go('garea');return true;}
 if(a==='g-step-date'){w.guide=G.moveStep(w.guide,GK,k,v('due'));save();notice='Date saved.';render(false);return true;}
 if(a==='g-sim'){w.sim=G.simulate({rent:v('rent'),software:v('software'),insurance:v('insurance'),other:v('other'),price:v('price'),variable:v('variable')}).inputs;save();render(false);return true;}
 if(a==='g-comply'){w.guide=G.setComply(w.guide,GK,k,v('status'),v('renews'),v('note'));save();notice='Saved.';render(false);return true;}
 return false;
}
function workspace(){
 if(view==='guide')return guideView();
 if(view==='guide-complete'&&state.guided)return guidedCompletionView();
 if(view==='task'&&state.guided)return guidedTaskView();
 var gBody=guideOn?guideBody():'',navCurrent=guideOn?({inventory:'practice',documents:'practice',plan:'myplan',comply:'myplan',gmenu:'myplan',garea:'myplan',gdecide:'myplan',gmoment:'myplan',purchases:'practice',digital:'practice',work:'practice',task:'practice',results:'practice',journey:'practice',scenario:'costs'}[view]||view):view,gBack=guideOn&&!gBody&&GUIDE_REACH.concat(['task']).indexOf(view)>=0?'<p>'+btn('← My practice','nav','practice','link')+'</p>':'';
 var body=gBody?gBody:gBack+(guideOn&&view==='costs'?GV.simulator(G.simulate(state.work.sim)):'')+(view==='scenario'?scenarioView():view==='results'?result():view==='costs'?costsView():view==='journey'?journey():view==='work'?work():view==='purchases'?purchases():view==='digital'?digital():view==='documents'?docs():view==='task'?taskDetail():todayView());
 return '<div class="workspace"><nav class="rail" aria-label="Launch workspace"><p class="eyebrow">Your practice</p>'+NAV.map(function(n){return '<button type="button" data-action="nav" data-value="'+n[0]+'"'+(navCurrent===n[0]||!guideOn&&view==='task'&&n[0]==='work'?' aria-current="page"':'')+'>'+icon(n[2])+n[1]+'</button>';}).join('')+'<div class="rail-foot">'+btn('Download PDF','download','','link')+btn('Start over','reset','','link')+'</div></nav><div class="workspace-main">'+(guideOn&&!state.sample?'<a class="notice" href="/companion" style="display:block;text-decoration:none"><strong>Back to your companion.</strong> This is the earlier workspace, kept for saved-plan options and editing your answers.</a>':'')+(state.sample?'<div class="notice" role="status">Illustrative starter practice. '+btn(hasPersonalProgress()?'Return to my answers':'Personalize my plan','return-personal','','link')+'</div>':'')+(notice?'<div class="notice" role="status">'+esc(notice)+'</div>':'')+body+'<div class="workspace-footer">'+(window.MMPlanAccess?.canRequest?.()?btn('Send to my email','guide-email','','link')+' · ':'')+(guideOn&&!state.sample?btn('Edit my answers','edit','','link')+' · ':'')+btn('Download report','download','','link')+' · '+btn('Start over','reset','','link')+'</div></div></div>';
}
var lastRenderedScreen=null;
function screenKey(){
 var detail=state.phase==='assessment'?M.screens(state.answers)[state.step].id:
  state.phase==='workspace'?[view,state.guided?'guided':'full',['task','garea','gdecide','gmoment'].indexOf(view)>=0?selected:view==='work'?tab:''].join(':'):'';
 return [state.sample?'sample':'personal',state.phase,detail].join(':');
}
function beginReveal(){
 // The plan has actually been built before presenting its preparation summary.
 // A motion preference, refresh, or skip never delays access to the plan.
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return false;
 try{plan=buildCurrentPlan();}catch(err){return false;}
 revealActive=true;
 window.MMPlanAccess?.beforeRender?.();
 var accessBox=document.getElementById('plan-access');if(accessBox)accessBox.hidden=true;
 var w=M.welcome(state.answers,plan,state.work),services=M.label('services',state.answers.services),tools=(state.answers.digital||[]).map(function(k){return M.label('digital',k);}).join(', ');
 root.innerHTML='<section class="frame welcome-frame synthesis-frame"><div class="synthesis-mark" aria-hidden="true"><img class="synthesis-emblem" src="/favicon.svg" alt=""><svg viewBox="0 0 78 46"><path class="synthesis-base" d="M5 39 H20 V30 H35 V21 H50 V12 H65"/><path pathLength="100" class="synthesis-step" style="--i:0" d="M5 39 H20 V30"/><path pathLength="100" class="synthesis-step" style="--i:1" d="M20 30 H35 V21"/><path pathLength="100" class="synthesis-step" style="--i:2" d="M35 21 H50 V12"/><path pathLength="100" class="synthesis-step" style="--i:3" d="M50 12 H65"/><path class="synthesis-star" d="M65 0 Q66 5 71 6 Q66 7 65 12 Q64 7 59 6 Q64 5 65 0Z"/></svg></div><p class="eyebrow">Medspa Milestone</p><h1 tabindex="-1">Your plan is coming together.</h1><div class="synthesis-lines" aria-label="Your plan summary"><p>'+esc('Services: '+services)+'</p><p>'+esc(tools?'Existing tools: '+tools:'Your digital starting point is identified.')+'</p><p>'+esc(w.next?'Your next priority: '+w.next.title:'Your preparation record is ready.')+'</p></div>'+btn('View my plan now','skip-reveal','','link')+'</section>';
 var h=root.querySelector('h1');if(h)h.focus({preventScroll:true});
 revealTimer=setTimeout(finishReveal,4000);return true;
}
function finishReveal(){if(!revealActive)return;clearTimeout(revealTimer);revealActive=false;render(true);}
function returnView(){
 var done=state.phase!=='assessment',total=M.screens(state.answers).length;
 var where=done?'Your personalized plan is saved in this browser.':'You stopped at step '+(Math.min(state.step,total-1)+1)+' of '+total+'. Your answers are saved in this browser.';
 return '<section class="frame welcome-frame return-frame"><div class="return-mark" aria-hidden="true"><img src="/favicon.svg" alt=""></div><p class="eyebrow">Welcome back</p><h1 tabindex="-1">'+(done?'Your plan is waiting for you.':'Pick up where you left off?')+'</h1><p class="return-where">'+esc(where)+'</p>'+
  (confirmRestart?'<div class="return-confirm" role="group" aria-labelledby="return-confirm-text"><p id="return-confirm-text">Starting over clears your saved answers'+(done?' and plan':'')+' in this browser.</p><div class="return-actions">'+btn('Yes, start over','return-restart-confirm')+btn('Keep my progress','return-restart-cancel','','secondary')+'</div></div>'
  :'<div class="return-actions">'+btn(done?'Open my plan':'Continue where I left off','return-continue')+btn('Start over','return-restart','','secondary')+'</div>')+'</section>';
}
function startOver(){
 clearTimeout(revealTimer);revealActive=false;
 freshAssessment=false;state=empty();var p=landingPriority();if(p)state.answers.blocker=p;
 plan=null;scenarioChoice=null;selected='';view='today';notice='';askReturn=false;confirmRestart=false;
 resetMotion();save();render(true);
}
var cameByLink=/^#access=/.test((window.location&&window.location.hash)||'');
var freshAssessment=state.phase==='result' && state.view==='openingGuide' && !state.work.guide?.startedOn;
function goCompanion(){try{var L=window.location;if(!guideOn||cameByLink||state.sample||state.phase==='assessment'||state.editing||!L||typeof L.replace!=='function'||document.documentElement.classList.contains('embedded')||/[?&]classic=1(?:&|$)/.test(L.search||'')||!M.ready(state.answers))return false;if(!save())return false;L.replace('/companion');return true;}catch(err){return false;}}
function render(focus){
 if(revealActive)return;
 if(freshAssessment && state.phase==='result' && M.ready(state.answers) && !cameByLink && !state.sample && guideOn && !document.documentElement?.classList?.contains('embedded') && !/[?&]classic=1(?:&|$)/.test(window.location?.search||'') && window.location?.replace && save()){
  window.location.replace(/[?&]from=milestone(?:&|$)/.test(window.location.search) ? '/companion?from=foundation' : '/companion?from=assessment');return;
 }
 if(goCompanion())return;
 if(askReturn){root.innerHTML=returnView();if(document.body)document.body.dataset.mmPhase='return';if(focus){var rh=root.querySelector(confirmRestart?'.return-confirm .btn':'h1');if(rh)rh.focus({preventScroll:true});}return;}
 window.MMPlanAccess?.beforeRender?.();
 // The guided app replaces the old welcome and first-step screens. Wherever a finished
 // assessment or an older saved plan would have shown them, she lands on Today instead.
 if(guideOn&&state.phase!=='assessment'){
  if(state.phase==='result')state.phase='workspace';
  state.guided=false;
  if(view==='guide'||view==='guide-complete'||view==='openingGuide')view='today';
 }
 if(state.phase!=='assessment'){try{plan=buildCurrentPlan();}catch(err){
  if(M.ready(state.answers)){root.innerHTML='<section class="frame welcome-frame"><p class="eyebrow">Your launch companion</p><h1 tabindex="-1">Your answers are safe.</h1><p>Your updated plan could not load just now. Your saved answers and progress are still here.</p>'+btn('Try my plan again','retry-plan')+'</section>';return;}
  state.phase='assessment';state.step=0;save();
 }}
 var content=(volatile?'<p class="notice error" role="status">Browser storage is unavailable. Keep your PDF before closing this tab.</p>':'')+
  (state.phase==='assessment'?assessment():state.phase==='result'?onboardingSummary():workspace());
 var currentScreen=screenKey();
 var openDisclosures=currentScreen===lastRenderedScreen&&root.querySelectorAll?Array.from(root.querySelectorAll('details[data-disclosure]')).filter(function(d){return d.open;}).map(function(d){return d.dataset.disclosure;}):[];
 // Entry motion belongs to navigation. Saving or editing the same screen must
 // not replay it when its content is refreshed.
 root.classList.toggle('is-screen-change',currentScreen!==lastRenderedScreen);
 lastRenderedScreen=currentScreen;
 root.innerHTML=content;
 if(openDisclosures.length&&root.querySelectorAll)Array.from(root.querySelectorAll('details[data-disclosure]')).forEach(function(d){if(openDisclosures.includes(d.dataset.disclosure))d.open=true;});
 if(document.body)document.body.dataset.mmPhase=state.phase==='workspace'&&state.guided?'guided':state.phase;
 if(window.MMPlanAccess?.sync)window.MMPlanAccess.sync();
 if(guideOn&&INV&&view==='inventory'&&state.phase==='workspace')photoShowAll();
 if(focus){var h=root.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true});}window.scrollTo({top:0,left:0,behavior:'instant'});}
 handOffCompletedPlan();
}
function go(v){view=v;notice='';save();render(true);}
function worktab(v){view='work';tab=v;filter='';notice='';save();render(true);}
function clearActiveState(){
 clearTimeout(revealTimer);revealActive=false;
 var wasSample=!!state.sample;
 state=empty();
 if(wasSample){state.sample=true;state.answers=window.MMOnboarding.starter();state.phase='result';}
 plan=null;scenarioChoice=null;selected='';view=wasSample?'guide':'today';notice='';
 resetMotion();save();render(true);
}
function download(detail){if(!plan)return;var data;
 if(!detail&&guideOn&&P.buildGuide&&window.MMGuideReport){
  data=P.buildGuide(window.MMGuideReport.model({answers:state.answers,guide:guide(),canonical:plan.canonical,firstName:state.sample?'':state.firstName||'',sample:!!state.sample,returnUrl: window.MMGuideReport.returnUrl(window.location.hostname, state.sample)}));
  saveFile(data,'application/pdf',state.sample?'medspa-milestone-example-guide.pdf':'medspa-milestone-opening-guide.pdf');return;
 }
 if(plan.canonical&&P.buildPlan){data=P.buildPlan(plan.canonical,{firstName:state.sample?'':state.firstName||'',sample:!!state.sample,returnUrl:'https://medspamilestone.com/assessment.html'});}else{var sections=M.report(state.answers,plan,state.work);if(state.sample)sections.unshift({title:'Illustrative starter practice',lines:['This report uses example assumptions, not your assessment answers. Personalize the plan before relying on recommendations or making commitments.']});if(V)sections.push(V.report(state.answers));data=P.build(sections);}var url=URL.createObjectURL(new Blob([data],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=state.sample?'medspa-milestone-example-plan.pdf':'medspa-milestone-launch-plan.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
root.addEventListener('click',function(ev){var b=ev.target.closest('[data-action]');if(!b||b.disabled)return;var a=b.dataset.action,v=b.dataset.value,w=state.work;
 if(a==='retry-plan'){render(true);return;}
 if(a==='skip-reveal'){finishReveal();return;}
 if(guideOn&&a.indexOf('g-')===0){if(state.phase==='workspace')guideAction(a,v);return;}
 if(a==='return-continue'){askReturn=false;confirmRestart=false;render(true);return;}
 if(a==='return-restart'){confirmRestart=true;render(true);return;}
 if(a==='return-restart-cancel'){confirmRestart=false;render(true);return;}
 if(a==='return-restart-confirm'){startOver();return;}
 if(a==='answer'&&state.phase==='assessment'){var screen=M.screens(state.answers)[state.step],q=screen.fields.find(function(x){return x.id===b.dataset.field;})||(screen.fields.length===1?screen.fields[0]:null);if(!q||!q.options||!q.options.some(function(o){return o[0]===v;}))return;if(q.type==='multi'){var list=state.answers[q.id]||[],i=list.indexOf(v);if(i<0){if(q.exclusive===v)list=[v];else{list=list.filter(function(x){return x!==q.exclusive;});list.push(v);}}else list.splice(i,1);state.answers[q.id]=list;}else state.answers[q.id]=v;save();render(false);var el=root.querySelector('[data-action="answer"][data-field="'+q.id+'"][data-value="'+v+'"]');if(el)el.focus();return;}
 if(a==='back'){state.step=Math.max(0,state.step-1);save();render(true);return;}
 if(a==='continue'){var qs=M.screens(state.answers);if(!M.screenValid(qs[state.step],state.answers))return;if(state.step<qs.length-1)state.step++;else if(M.ready(state.answers)){freshAssessment=guideOn&&!state.sample&&!state.editing;if(state.editing){M.reconcile(state.editing,state.answers,state.work);delete state.editing;delete state.editPhase;}state.phase='result';state.guided=false;view=freshAssessment?'openingGuide':'guide';notice='';save();if(beginReveal())return;}save();render(true);return;}
 if(a==='download'){download();return;}
 if(a==='download-detail'){download(true);return;}
 if(a==='starter'){enterSample();return;}
 if((a==='personalize'||a==='return-personal')&&state.sample){returnPersonal();return;}
 if(a==='guide-email'){window.MMPlanAccess?.openRequest?.();return;}
 if(a==='open-guide'){openGuide(false);return;}
 if(a==='guide-explore'&&['result','workspace'].includes(state.phase)){state.guided=false;state.phase='workspace';go(guideOn?'today':'results');return;}
 if(a==='guide-back'&&['result','workspace'].includes(state.phase)){state.phase='workspace';state.guided=true;go('guide');return;}
 if(a==='guide-task'&&['result','workspace'].includes(state.phase)&&task(v)){
  state.phase='workspace';state.guided=true;selected=v;go('task');return;
 }
 if(a==='guide-add-cost'&&state.phase==='workspace'&&task('costs')){
  delete state.guidedCostDraft;state.guided=true;selected='costs';go('task');return;
 }
 if(a==='edit'){
  if(state.sample){returnPersonal();return;}
  resetMotion();state.editPhase=state.phase;state.editing=copy(state.answers);
  state.phase='assessment';state.step=0;save();render(true);return;
 }
 if(a==='cancel-edit'&&state.editing){state.answers=state.editing;delete state.editing;state.phase=state.editPhase||'workspace';delete state.editPhase;save();go(state.guided?'guide':'results');return;}
 if(a==='workspace'){state.phase='workspace';save();go('today');return;}
 if(a==='nav'&&['result','workspace'].includes(state.phase)&&(v==='scenario'||NAV.some(function(n){return n[0]===v;})||guideOn&&GUIDE_REACH.indexOf(v)>=0)){state.phase='workspace';state.guided=false;if(v==='scenario')scenarioChoice=null;go(v);return;}
 if(a==='software-mode'&&['aggregate','itemized'].includes(v)){w.softwareMode=v;save();notice='Your cost method has been updated.';render(false);return;}
 if(a==='remove-subscription'&&w.softwareEntries&&w.softwareEntries[v]&&window.confirm('Remove this subscription from your itemized plan?')){delete w.softwareEntries[v];save();render(false);return;}
 if(a==='scenario-toggle'&&scenarioChoice){scenarioChoice.enabled=v==='on';render(false);return;}
 if(a==='scenario-owner'&&scenarioChoice){scenarioChoice.owned=v==='owned';render(false);return;}
 if(a==='scenario-apply'&&scenarioChoice){var proposed=M.scenario(state.answers,w,scenarioChoice.enabled,scenarioChoice.owned).answers;M.reconcile(state.answers,proposed,w);state.answers=proposed;scenarioChoice=null;save();view='results';notice='Your practice plan has been updated.';render(true);return;}
 if(a==='worktab'){worktab(v);return;}
 if(a==='area'){view='work';tab='tasks';filter=v==='all'?'':v;notice='';render(true);return;}
 if(a==='task'&&task(v)){selected=v;go('task');return;}
 if(a==='complete'&&plan&&task(v)){
  var t=task(v),ready=readiness(t),x=taskState(t);
  if(v==='region'||v==='services'||(!ready.available&&!ready.done)){
   state.guided=true;state.phase='workspace';selected=v;go('task');return;
  }
  x.done=!ready.done;if(x.done)delete x.needsReview;w.tasks[v]=x;if(A)A.setTaskState(plan,w,v,x.done);
  if(state.guided&&x.done){finishGuided({kind:'task',id:v,title:t.title});return;}
  view=state.guided?'guide':'today';save();
  notice=x.done?'You moved your plan forward.':'Step reopened.';render(true);return;
 }
 if(a==='engine-remove-cost'&&A){var line=(w.engine.costLines||[]).find(function(x){return x.id===v;});if(!line)return;if(window.confirm('Remove this expense from your plan? This does not cancel an order, contract or payment.')){w.engine.costLines=w.engine.costLines.filter(function(x){return x.id!==v;});Object.values(w.engine.costComparisons||{}).forEach(function(choice){if(choice.selectedId===v)choice.selectedId='';});save();render(false);}return;}
 if(a==='routine'){w.routines[v]=week();save();notice='A small step that keeps you ahead.';render(false);return;}
 if(['archive','inbox-task','inbox-date'].indexOf(a)>=0){var x=w.inbox.find(function(x){return x.id===v&&!x.archived;});if(!x)return;if(a==='inbox-task'){w.custom.push({id:id(),area:'custom',title:x.title,how:x.body});x.archived=true;save();worktab('tasks');return;}if(a==='inbox-date'){w.calendarDraft=x.title;w.calendarSource=x.id;save();worktab('calendar');return;}x.archived=true;save();render(false);return;}
 if(a==='remove-date'){w.calendar=w.calendar.filter(function(x){return x.id!==v;});save();render(false);return;}
 if(a==='reset'&&window.confirm(state.sample?'Reset the example’s changes? Your own answers and progress will be kept.':'Start a new assessment? This clears your current answers and launch progress in this browser. Download your report first if you want to keep it. Any previously saved online plan is not deleted.'))clearActiveState();
});
root.addEventListener('input',function(ev){
 var f=ev.target.closest('form[data-form="guided-cost"]');
 if(f&&ev.target.name!=='costId')rememberGuidedCost(f);
});
root.addEventListener('change',function(ev){
 var f=ev.target.closest('form[data-form]');
 if(f&&f.dataset.form==='engine-cost'){
  var data=new FormData(f),software=f.querySelector('[data-software-coverage]'),quote=f.querySelector('[data-quote-choice]');
  if(software)software.hidden=!(data.get('slot')==='slot:software'&&data.get('cadence')!=='one_time'&&!f.dataset.id.startsWith('legacy:'));
  if(quote)quote.hidden=data.get('relation')==='separate';
  return;
 }
 if(f&&f.dataset.form==='guided-cost'){
  rememberGuidedCost(f);
  if(ev.target.name==='costId'){
   var row=guidedCosts().find(function(r){return r.id===ev.target.value;});
   if(!row)return;
   state.guidedCostDraft=copy(state.guidedCostDrafts[row.id]||row);
   save();render(false);focusControl('[name="amount"]');
  }
  return;
 }
 if(f&&f.dataset.form==='guided-answer'){
  var draft=rememberGuidedAnswer(f),micro=f.querySelector('[data-guide-micro]');
  if(micro)micro.hidden=!(draft.services||[]).includes('micro');
  return;
 }
 if(state.phase!=='assessment')return;
 var screen=M.screens(state.answers)[state.step],q=screen.fields.find(function(x){return x.id===ev.target.name;});
 if(q){
  state.answers[q.id]=ev.target.value;save();
  // Leave native selects and date pickers mounted so their selection can close
  // naturally. Replacing and refocusing the control can retrigger its picker.
  var nextButton=root.querySelector('[data-action="continue"]');
  if(nextButton)nextButton.disabled=!M.screenValid(screen,state.answers);
 }
});
root.addEventListener('submit',function(ev){
 var f=ev.target.closest('form[data-form]');
 if(!f)return;
 ev.preventDefault();
 if(!f.reportValidity())return;
 var a=f.dataset.form,k=f.dataset.id,w=state.work,v=function(n){return value(f,n);};
 if(guideOn&&a.indexOf('g-')===0){if(state.phase==='workspace')guideSubmit(a,k,v,f);return;}
 if(a==='engine-confirmation'&&A&&plan.canonical){
  var question=plan.canonical.dueDiligence.find(function(x){return x.key===k;});if(!question)return;
  var outcome=v('outcome'),askedWho=v('askedWho'),when=v('date');
  if(!['not_yet','confirmed','concern_found'].includes(outcome))return;
  if(askedWho&&!question.askWho.includes(askedWho))return;
  if(outcome==='confirmed'&&(!askedWho||!when)){notice='Add who answered and when, so this review has a useful record.';render(false);return;}
  if(when&&(!/^\d{4}-\d{2}-\d{2}$/.test(when)||!Number.isFinite(Date.parse(when))))return;
  w.engine.confirmations[k]={outcome:outcome};if(askedWho)w.engine.confirmations[k].askedWho=askedWho;if(when)w.engine.confirmations[k].date=when;
  save();notice='Your review is saved for this situation.';render(false);return;
 }
 if(a==='engine-comparison'&&A&&plan.canonical){
  var choice=w.engine.costComparisons&&w.engine.costComparisons[k],chosen=v('selectedId');
  if(!choice)return;
  var members=plan.canonical.costs.lines.filter(function(line){return line.id===choice.baseId||line.comparisonKey===k;});
  if(chosen&&!members.some(function(line){return line.id===chosen;}))return;
  if(members.some(function(line){return line.id!==chosen&&(line.committed||line.basis==='actual');})){costFormError(f,'A recorded purchase or accepted obligation is still in this comparison. Review that record before choosing a different quote.');return;}
  choice.selectedId=chosen;
  save();notice=chosen?'Your chosen quote is the only option included in the budget.':'Your quotes are saved. The budget keeps this decision open.';render(false);return;
 }
 if(a==='engine-cost'&&A&&plan.canonical){
  var slot=v('slot'),amount=v('amount'),cadence=v('cadence'),basis=v('basis'),volume=v('volume'),when=v('date'),label=v('label').slice(0,100);
  var definition=window.MMKnowledge.records.find(function(x){return x.library==='costs'&&x.body.slot===slot;});
  if(!definition||!label||!['one_time','monthly','quarterly','annual','per_use'].includes(cadence)||!['unknown','her_estimate','quote','actual'].includes(basis))return;
  if(amount!==''&&(!Number.isFinite(Number(amount))||Number(amount)<0||Number(amount)>9999999)||volume!==''&&(!Number.isFinite(Number(volume))||Number(volume)<0||Number(volume)>100000))return;
  if(when&&(!/^\d{4}-\d{2}-\d{2}$/.test(when)||!Number.isFinite(Date.parse(when))))return;
  var old=plan.canonical.costs.lines.find(function(x){return x.id===k;}),related=plan.canonical.costs.lines.find(function(x){return x.slot===slot&&x.itemKey;}),itemKey=old&&old.itemKey||related&&related.itemKey||plan.canonical.items.find(function(x){return x.costSlots.includes(slot);})?.key;
  var legacyKey=k.indexOf('legacy:')===0?k.slice(7):'',legacy=legacyKey&&A.slots[legacyKey]&&old;
  if(legacy&&(slot!==old.slot||(cadence==='one_time')!==(old.kind==='opening'))){costFormError(f,'Keep the original cost category and opening or ongoing basis for this saved amount.');return;}
  var actualId=legacy?k:(w.engine.costLines||[]).some(function(x){return x.id===k;})?k:'expense:'+id();
  var committed=v('committed')==='yes',entry={id:actualId,instanceId:actualId,slot:slot,label:label,amount:amount===''?null:Number(amount),cadence:cadence,kind:cadence==='one_time'?'opening':'recurring',basis:amount===''?'unknown':basis==='unknown'?'her_estimate':basis,committed:committed,active:true,selected:true};
  if(when)entry.date=when;if(itemKey)entry.itemKey=itemKey;if(cadence==='per_use')entry.volume=volume===''?null:Number(volume);
  var comparisons=copy(w.engine.costComparisons||{}),relation=v('relation')||(old&&old.comparisonKey&&comparisons[old.comparisonKey]?'group:'+old.comparisonKey:'separate'),use=v('useQuote')||'keep';
  if(!['keep','this','none'].includes(use))return;
  if(relation!=='separate'){
   var groupKey=relation.indexOf('group:')===0?relation.slice(6):'',targetId=relation.indexOf('compare:')===0?relation.slice(8):'';
   var target=targetId?plan.canonical.costs.lines.find(function(line){return line.id===targetId;}):null;
   if(target){groupKey=target.comparisonKey&&comparisons[target.comparisonKey]?target.comparisonKey:'comparison:'+target.id;}
   var group=groupKey&&comparisons[groupKey];
   if(!group&&target)group={baseId:target.id,selectedId:target.included===false?'':target.id};
   if(!group){costFormError(f,'Choose a saved expense to compare this quote with.');return;}
   var members=plan.canonical.costs.lines.filter(function(line){return line.id===group.baseId||line.comparisonKey===groupKey;}),base=members.find(function(line){return line.id===group.baseId;})||members[0];
   if(!base||base.slot!==slot||base.kind!==entry.kind){costFormError(f,'Alternatives must cover the same cost category and both be opening costs or ongoing bills. Use a separate expense for a different item.');return;}
   var selectedId=use==='this'?actualId:use==='none'?'':group.selectedId;
   if(members.some(function(line){return line.id!==actualId&&line.id!==selectedId&&(line.committed||line.basis==='actual');})||((committed||basis==='actual')&&selectedId!==actualId)){costFormError(f,'An actual purchase or accepted obligation must remain the chosen amount. Record a separate expense if both obligations apply.');return;}
   if(old&&old.comparisonKey&&old.comparisonKey!==groupKey&&comparisons[old.comparisonKey]?.selectedId===actualId)comparisons[old.comparisonKey].selectedId='';
   entry.comparisonKey=groupKey;entry.selected=selectedId===actualId;
   comparisons[groupKey]={baseId:group.baseId,selectedId:selectedId};
  }else if(old&&old.comparisonKey&&comparisons[old.comparisonKey]){
   var prior=comparisons[old.comparisonKey];if(prior.selectedId===actualId)prior.selectedId='';
   if(prior.baseId===actualId){var remaining=(w.engine.costLines||[]).find(function(line){return line.id!==actualId&&line.comparisonKey===old.comparisonKey;});if(remaining)prior.baseId=remaining.id;else delete comparisons[old.comparisonKey];}
  }
  if(!legacy&&slot==='slot:software'&&entry.kind==='recurring'){
   var coverage=v('softwareCoverage')||'unsure';if(!['included','additional','unsure'].includes(coverage))return;
   entry.softwareCoverage=coverage;entry.softwareBasis=w.softwareMode==='itemized'?'itemized':'aggregate';
  }
  if(committed&&!(old&&old.committed)&&itemKey&&!confirmCommitment(itemKey))return;
  if(legacy){w.costs[legacyKey]={amount:amount,quantity:volume,status:entry.basis==='actual'?'actual':entry.basis==='quote'?'quote':'estimate',cadence:cadence,due:when,committed:committed};}
  else w.engine.costLines=(w.engine.costLines||[]).filter(function(x){return x.id!==actualId;}).concat([entry]);
  w.engine.costComparisons=comparisons;
  save();notice='Your amount is saved. Only chosen quotes and costs confirmed as additional enter the total.';render(false);return;
 }
 if(a==='guided-cost'){
  var costTask=task('costs');
  if(!state.guided||!costTask)return;
  var ready=readiness(costTask);
  if(!ready.available&&!ready.done)return;
  rememberGuidedCost(f);
  var row=guidedCosts().find(function(r){return r.id===v('costId')&&r.id===k;});
  if(!row)return;
  var amount=v('amount'),cadence=v('cadence'),source=v('status'),due=v('due');
  if(amount===''||!Number.isFinite(Number(amount))||Number(amount)<0||Number(amount)>9999999){
   guideError('Enter the amount you know, or return to your path and add it later.','[name="amount"]');return;
  }
  if(!['monthly','quarterly','annual'].includes(cadence)||!['estimate','quote','actual'].includes(source)||due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)){
   guideError('Check the billing frequency, amount source and optional payment date.');return;
  }
  var previous=w.costs[row.id]||{};
  w.costs[row.id]=Object.assign({},previous,{amount:amount,quantity:previous.quantity??'',cadence:cadence,status:source,due:due});
  delete state.guidedCostDraft;
  if(state.guidedCostDrafts)delete state.guidedCostDrafts[row.id];
  // Recording one amount advances the cost plan; it does not complete all costs.
  finishGuided({kind:'cost',id:row.id});return;
 }
 if(a==='guided-answer'&&(k==='region'||k==='services')){
  var answerTask=task(k);
  if(!state.guided||!answerTask||!readiness(answerTask).available)return;
  var draft=rememberGuidedAnswer(f),next=copy(state.answers);
  if(k==='region'){
   if(!M.STATES.includes(draft.region)){guideError('Choose your intended state, or return to your path while you decide.','[name="region"]');return;}
   next.region=draft.region;
  }else{
   var allowed=M.Q.find(function(q){return q.id==='services';}).options.map(function(o){return o[0];}).filter(function(id){return id!=='unsure';});
   next.services=Array.from(new Set(draft.services));
   if(!next.services.length||next.services.some(function(id){return !allowed.includes(id);})){guideError('Choose at least one service you are considering.','[name="services"]');return;}
   if(next.services.includes('micro'))next.microDevice=draft.microDevice;
  }
  if(!M.ready(next)){guideError('Review these choices before updating your plan.');return;}
  M.reconcile(state.answers,next,w);state.answers=next;
  delete w.tasks[k];delete state.guidedAnswerDrafts[k];
  finishGuided({kind:k});return;
 }
 if(a==='task'&&task(k)){
  var t=task(k),ready=readiness(t);
  if(state.guided&&!ready.available&&!ready.done)return;
  if(state.guided&&!v('notes')&&!v('due')){guideError('Add one question, next action or follow-up date to keep with this step.','[name="notes"]');return;}
  var x=taskState(t);
  x.owner=owners().some(function(o){return o[0]===v('owner');})?v('owner'):'Me';x.due=v('due');x.notes=v('notes').slice(0,800);w.tasks[k]=x;
  if(state.guided){finishGuided({kind:'followup',id:k,title:t.title});return;}
 }
 else if(a==='custom'&&v('title')){var key=id();w.custom.push({id:key,area:'custom',title:v('title').slice(0,100)});w.tasks[key]={owner:v('owner')||'Me',due:v('due')};}
 else if(a==='team'&&v('name')){var n=v('name').slice(0,50);if(n!=='Me'&&w.team.indexOf(n)<0)w.team.push(n);else{notice='That assignee already exists.';render(false);return;}}
 else if(a==='inbox'&&v('title'))w.inbox.push({id:id(),title:v('title').slice(0,120),body:v('body').slice(0,500),archived:false});
 else if(a==='calendar'&&v('title')&&v('due')){w.calendar.push({id:id(),title:v('title').slice(0,120),due:v('due')});if(w.calendarSource){var x=w.inbox.find(function(x){return x.id===w.calendarSource;});if(x)x.archived=true;}delete w.calendarDraft;delete w.calendarSource;}
 else if(a==='vendor'){if(!V||!V.list.some(function(x){return x.id===k&&V.relevant(state.answers,x.kind).some(function(y){return y.id===k;});}))return;var status=v('status');if(!['research','contacted','quoted','skip'].includes(status))return;w.vendors=w.vendors||{};w.vendors[k]={status:status};}
 else if(a==='subscription-add'){var slot=v('slot');if(!M.softwareSlots.some(function(x){return x[0]===slot;}))return;w.softwareEntries=w.softwareEntries||{};if(w.softwareEntries[slot])return;w.softwareEntries[slot]={pricing:'fixed',base:'',seatPrice:'',seats:'',nextSeats:'',cadence:'monthly',due:'',status:'estimate',features:[]};w.softwareMode='itemized';}
 else if(a==='subscription'){if(!w.softwareEntries||!w.softwareEntries[k]||!M.softwareSlots.some(function(x){return x[0]===k;}))return;var entry={pricing:v('pricing'),base:v('base'),seatPrice:v('seatPrice'),seats:v('seats'),nextSeats:v('nextSeats'),cadence:v('cadence'),due:v('due'),status:v('status'),features:M.capabilities.filter(function(x){return v('feature-'+x[0])==='yes';}).map(function(x){return x[0];})};if(!M.validSubscription(entry))return;w.softwareEntries[k]=entry;}
 else if(a==='software-compare'){var current=v('current'),alternative=v('alternative'),verified=v('verified')==='yes';if((current!==''&&(!Number.isFinite(Number(current))||Number(current)<0))||(alternative!==''&&(!Number.isFinite(Number(alternative))||Number(alternative)<0)))return;w.softwareComparison={current:current,alternative:alternative,verified:verified};}
 else if(a==='cost'){var row=M.costRows(state.answers,plan,w).find(function(r){return r.id===k&&r.unit!=='purchase'&&r.unit!=='subscription';});if(!row)return;var amount=v('amount'),quantity=v('quantity'),status=v('status'),cadence=v('cadence')||'monthly',due=v('due');if(!['monthly','quarterly','annual'].includes(cadence)||due&&!/^\d{4}-\d{2}-\d{2}$/.test(due))return;if((amount!==''&&(!Number.isFinite(Number(amount))||Number(amount)<0))||(quantity!==''&&(!Number.isFinite(Number(quantity))||Number(quantity)<0))||!['estimate','quote','actual'].includes(status))return;w.costs[k]={amount:amount,quantity:quantity,status:status,cadence:cadence,due:due};}
 else if(a==='purchase'&&plan.items.some(function(i){return i.id===k&&!i.reviewOnly;})){var s=v('status'),cost=v('cost');if(['planned','owned','ordered','received','skip'].indexOf(s)<0||cost&&(!Number.isFinite(Number(cost))||Number(cost)<0))return;var ci=plan.canonical&&plan.canonical.items.find(function(x){return x.ref.id==='eq:'+k;});if(['ordered','received'].includes(s)&&!['ordered','received'].includes((w.purchases[k]||{}).status)&&ci&&!confirmCommitment(ci.key))return;w.purchases[k]={status:s,cost:cost,vendor:v('vendor').slice(0,120),date:v('date')};}
 else if(a==='digital'&&plan.tech.some(function(t){return t.id===k;}))w.digital[k]={provider:v('provider').slice(0,100),done:v('status')==='done'};
 else if(a==='doc'&&plan.docs.some(function(d){return d[0]===k;}))w.docs[k]=M.saveDocumentRecord(k,w.docs[k],{status:v('status'),date:v('date'),note:v('note').slice(0,160)},state.answers,v('reviewed')==='yes');
 else return;
 save();notice=a==='doc'?(w.docs[k].needsReview?'Saved. Your earlier work is kept, with a review still to do.':'Document preparation saved in this browser.'):'Saved in your launch workspace.';render(false);
});
/* Explicit cloud-save bridge. Never send notes, vendor names, inbox or clinical information. */
window.MMPlanBridge={
 phase:function(){return revealActive?'reveal':state.phase;},
 firstName:function(){return state.sample?'':state.firstName||'';},
 setFirstName:function(name){if(state.sample)return;state.firstName=String(name||'').trim().slice(0,60);save();},
 isSample:function(){return !!state.sample;},
 refresh:function(){render(false);},
 openGuide:openGuide,
 leaveSample:returnPersonal,
 snapshot:function(){
  if(state.sample||!['workspace','result'].includes(state.phase)||!M.ready(state.answers))return null;
  var safe={tasks:{},purchases:{},costs:{},vendors:{},softwareMode:state.work.softwareMode==='itemized'?'itemized':'aggregate',softwareEntries:{}};M.softwareSlots.forEach(function(x){var e=(state.work.softwareEntries||{})[x[0]];if(M.validSubscription(e))safe.softwareEntries[x[0]]={pricing:e.pricing,base:e.base,seatPrice:e.seatPrice,seats:e.seats,nextSeats:e.nextSeats,cadence:e.cadence,due:e.due,status:e.status,features:e.features};});if(V)V.list.forEach(function(x){var v=state.work.vendors&&state.work.vendors[x.id];if(v)safe.vendors[x.id]={status:v.status};});
  Object.keys(state.work.tasks||{}).filter(function(k){return plan.tasks.some(function(t){return t.id===k;});}).forEach(function(k){var x=state.work.tasks[k];safe.tasks[k]={done:!!x.done,due:x.due||'',needsReview:!!x.needsReview};});
  Object.keys(state.work.purchases||{}).filter(function(k){return M.Q.find(function(q){return q.id==='owned';}).options.some(function(o){return o[0]===k;});}).forEach(function(k){var x=state.work.purchases[k];safe.purchases[k]={status:x.status,cost:x.cost,date:x.date};});
  (A?Object.keys(state.work.costs).filter(function(key){return Object.prototype.hasOwnProperty.call(A.slots,key);}).map(function(key){return {id:key};}):M.costRows(state.answers,plan,{...state.work,softwareMode:'aggregate'}).filter(function(r){return r.unit!=='purchase'&&state.work.costs[r.id];})).forEach(function(r){var x=state.work.costs[r.id];safe.costs[r.id]={amount:x.amount,quantity:x.quantity,status:x.status,cadence:x.cadence,due:x.due,...(typeof x.committed==='boolean'?{committed:x.committed}:{})};});
  var x=state.work.softwareComparison;if(x)safe.softwareComparison={current:x.current,alternative:x.alternative,verified:x.verified===true};
  if(A)safe.engine=A.safeProgress(state.work);
  if(guideOn&&state.work.guide)safe.guide=G.shareable(state.work.guide);
  var answers=M.compatibleAnswers(copy(state.answers));
  // The first-use assessment defers money questions. Keep the existing saved-plan
  // schema compatible with an explicit unknown, without inventing a budget answer.
  if(answers.budget==null||answers.budget==='')answers.budget='unsure';
  return {answers:answers,work:safe,...(state.firstName?{firstName:state.firstName}:{})};
 },
 restore:function(snapshot,targetView){
  if(state.sample||!snapshot||!M.ready(snapshot.answers)||!snapshot.work)return false;
  cameByLink=false;var next=empty();next.answers=JSON.parse(JSON.stringify(snapshot.answers));next.work=Object.assign(next.work,JSON.parse(JSON.stringify(snapshot.work)));next.phase='workspace';next.firstName=typeof snapshot.firstName==='string'?snapshot.firstName.slice(0,60):'';next.guided=targetView==='guide';state=next;scenarioChoice=null;save();go(['results','costs','digital','journey','purchases','guide'].includes(targetView)?targetView:guideOn?'today':'results');return true;
 },
 clear:clearActiveState
};
if(/^app\./.test((window.location&&window.location.hostname)||'')&&document.querySelectorAll)document.querySelectorAll('a[href="/"]').forEach(function(a){a.setAttribute('href','https://medspamilestone.com/');});
render(false);
})();
