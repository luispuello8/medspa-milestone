/* Presentation of a canonical engine plan. No recommendation or price rules live here. */
(function(root){
'use strict';
var VERSION='1.0';
var roles={np:'Nurse practitioner',rn:'Registered nurse',md:'Physician',pa:'Physician assistant',esthetician:'Esthetician',other:'Other background',unsure:'Background to confirm'};
var stages={exploring:'Exploring your idea',planning:'Planning your launch',preparing:'Preparing to open',operating:'Already operating'};
var statuses={in_place:'In place',ready_to_explore:'Ready to explore',confirm_before_committing:'Confirm before committing',later:'Later in your journey',not_applicable:'Not in this plan'};
var areas={business:'Practice foundations',location:'Your space',suppliers:'Supplier relationships',equipment:'Equipment and supplies',technology:'Your digital foundation',finances:'Opening and ongoing costs'};
var domains={professional_scope:'Professional scope',practice_ownership:'Practice ownership',facility:'Space and facility',device_suitability:'Device suitability',privacy:'Privacy and information handling',supplier_access:'Supplier access',business_tax_registration:'Business and tax registration',establishment_licensing:'Establishment licensing'};
function list(x){return Array.isArray(x)?x:[];}
function text(x){return typeof x==='string'?x:'';}
function label(x,fallback){return text(x)||fallback||'';}
function money(n){return Number.isFinite(n)?'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'Amount needed';}
function stableUrl(value){
 try{var u=new URL(value);if(u.protocol!=='https:'||u.username||u.password)return '';return u.origin+'/assessment.html';}catch(e){return '';}
}
function sourceUrl(value){try{var u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch(e){return '';}}
function why(item){return list(item&&item.reasons).map(function(r){return text(r.text);}).filter(Boolean).slice(0,2).join(' ');}
function status(item){return statuses[item.status]||'Ready to review';}
function more(count,noun){return count>0?{type:'note',text:count+' more '+noun+' are organized in your interactive plan.'}:null;}
function compact(blocks){return blocks.filter(Boolean);}
function itemBlock(item,body){var note=list(item.notes).find(function(n){return n.kind==='confirm_plan_tier';});return {type:'item',title:item.title,status:status(item),text:body===undefined?(item.action||item.summary||note&&note.text):body,meta:list(item.openConfirmations).length?'Keep the linked questions open until you have confirmed them.':''};}
function sourceBlocks(resources,max){
 var seen={};return list(resources).filter(function(r){var url=sourceUrl(r.url||(r.body&&r.body.url));if(!url||seen[url])return false;seen[url]=true;return true;}).slice(0,max||2).map(function(r){return {type:'link',title:r.title||r.authority||(r.body&&r.body.authority)||'Open source',url:sourceUrl(r.url||(r.body&&r.body.url)),text:r.whatToAsk||(r.body&&r.body.whatToAsk)||''};});
}
function sections(plan,options){
 options=options||{};
 if(!plan||!plan.context||!Array.isArray(plan.items)||!plan.costs||!Array.isArray(plan.coverage))throw Error('A canonical plan is required for this report.');
 var ctx=plan.context,items=plan.items.filter(function(i){return i.status!=='not_applicable';}),byKey={};
 plan.items.forEach(function(i){byKey[i.key]=i;});
 var priority=plan.firstPriority&&byKey[plan.firstPriority.itemKey],firstName=text(options.firstName).trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,60);
 var services=list(ctx.services).map(function(s){return typeof s==='string'?s:s.title||s.id;}).filter(Boolean);
 var state=ctx.state&&ctx.state!=='undecided'?ctx.state:'Location still to decide';
 var inPlace=list(plan.snapshot&&plan.snapshot.inPlace).map(function(key){return byKey[key];}).filter(Boolean);
 var milestones=items.filter(function(i){return i.kind==='milestone'||/^ms:/.test(i.ref&&i.ref.id||'');});
 var roadKeys=list(plan.snapshot&&plan.snapshot.roadmap).length?plan.snapshot.roadmap:list(plan.snapshot&&plan.snapshot.nextUp);
 var ordered=roadKeys.map(function(key){return byKey[key];}).filter(Boolean);
 milestones.forEach(function(i){if(!ordered.some(function(x){return x.key===i.key;}))ordered.push(i);});
 if(priority){ordered=ordered.filter(function(i){return i.key!==priority.key;});ordered.unshift(priority);}
 var equipment=items.filter(function(i){return i.kind==='equipment'||/^eq:/.test(i.ref&&i.ref.id||'');});
 var suppliers=items.filter(function(i){return i.kind==='supplier'||i.kind==='supplier_choice'||/^sup:/.test(i.ref&&i.ref.id||'');});
 var tech=items.filter(function(i){return i.area==='technology'&&i!==priority||i.kind==='technology'||/^tech:/.test(i.ref&&i.ref.id||'');});
 var diligence=list(plan.dueDiligence),open=diligence.filter(function(q){return !q.confirmed;}),warnings=list(plan.warnings);
 var high=warnings.filter(function(w){return w.severity==='high';});
 var costs=plan.costs,opening=costs.opening||{},recurring=costs.recurring||{},known=list(costs.lines).filter(function(c){return c.known&&c.included!==false;}),unknown=list(costs.lines).filter(function(c){return !c.known&&c.included!==false;});
 var returnUrl=stableUrl(options.returnUrl),sample=options.sample===true;
 var pages=[];
 function page(title,kicker,intro,blocks){pages.push({title:title,kicker:kicker,intro:intro,blocks:compact(blocks)});}
 page('A clear place to begin','01 / YOUR PRACTICE AT A GLANCE',firstName?firstName+', this is your launch companion.':'This is your launch companion.',[
  sample?{type:'callout',tone:'blush',title:'An example to explore',text:'This is a fictional practice plan. Your own report will reflect your answers and the progress you record.'}:null,
  {type:'callout',tone:'sage',title:label(plan.snapshot&&plan.snapshot.headline,'Your next chapter, one milestone at a time.'),text:label(plan.snapshot&&plan.snapshot.recognition,'You do not have to decide everything today. Start with one useful action, then return as your practice takes shape.')},
  {type:'facts',rows:[['Your location',state],['Your background',roles[ctx.role]||ctx.role||'To confirm'],['Your stage',stages[ctx.stage]||ctx.stage||'To confirm'],['Services you are considering',services.join(', ')||'Still to decide']]},
  {type:'item',title:'You are already bringing something to this',text:inPlace.length?inPlace.slice(0,4).map(function(i){return i.title;}).join(' / '):'Your answers are the starting point. Add what you already own, use or have arranged as you work through your plan.'},
  {type:'note',text:'In place records what you told us or completed. It does not establish suitability, professional scope or permission to open.'},
  {type:'note',text:'Prepared from your saved answers on '+plan.asOf+'. This PDF is a snapshot; your workspace continues with you.'}
 ]);
 page('Your next useful step','02 / WHERE TO START','One priority. A reason it matters. A clear first action.',[
  {type:'callout',tone:'sage',title:priority?priority.title:'Clarify your starting point',text:plan.firstPriority&&plan.firstPriority.why||'Confirm your location and intended services so your plan can become more specific.'},
  {type:'item',title:'Make this your first move',text:priority&&priority.action||'Open your plan and review the details you are still deciding.'},
  priority&&priority.doneWhen?{type:'item',title:'You will have moved forward when...',text:priority.doneWhen}:null,
  priority&&why(priority)?{type:'note',text:why(priority)}:null,
  high[0]?{type:'callout',tone:'blush',title:high[0].headline||'A point to confirm before committing',text:high[0].summary||'Review the highlighted source and confirmation question in your workspace.'}:null,
  ...sourceBlocks(high[0]&&high[0].sources,1),
  {type:'note',text:high.length>1?'Your plan contains '+high.length+' important sourced notices. Review all of them in your workspace before making the affected commitments.':'Research and comparisons can continue while you confirm requirements. Resolve the relevant questions before a costly or irreversible commitment.'},
  {type:'note',text:'Completing a task records progress. It is not legal or clinical authorization.'}
 ]);
 page('Your path, made clearer','03 / YOUR LAUNCH ROADMAP','The full plan is organized around your answers and what is already in place.',[
  ...ordered.slice(0,6).map(function(i,n){var b=itemBlock(i,i.summary||i.action);b.title=String(n+1).padStart(2,'0')+'  '+i.title;b.meta='';return b;}),
  more(ordered.length-6,'milestones'),
  !ordered.length?{type:'note',text:'Your roadmap will take shape when your location and services are confirmed in the workspace.'}:null,
  {type:'note',text:'Follow the dependencies shown in your workspace. The highlighted starting point can change as your answers, sources or progress change.'}
 ]);
 page('A room that supports your work','04 / EQUIPMENT AND SUPPLIERS','Keep what is useful. Compare deliberately. Remember the things you will keep replacing.',[
  ...equipment.filter(function(i){return i.status!=='in_place';}).slice(0,3).map(function(i){var b=itemBlock(i);b.meta='';return b;}),
  more(equipment.filter(function(i){return i.status!=='in_place';}).length-3,'equipment decisions'),
  suppliers[0]?itemBlock(suppliers[0]):{type:'item',title:'Build a supplier relationship',text:'Use your plan to compare account requirements, training, replenishment, shipping and support before committing to an opening order.'},
  more(suppliers.length-1,'supplier decisions'),
  {type:'callout',tone:'sage',title:'Ask about the whole ownership cost',text:'Where relevant, ask for compatible single-use tips or cartridges, minimum orders, servicing, warranty, training and lead times in writing. Add the actual quote to your workspace.'},
  {type:'note',text:(equipment.some(function(i){return i.status==='in_place';})?'Already in place: '+equipment.filter(function(i){return i.status==='in_place';}).map(function(i){return i.title;}).join(' / ')+'. ':'')+'Already owned removes a new purchase from the opening plan. Compatibility, intended use, maintenance and recurring supplies still need checking.'}
 ]);
 page('Let your tools work together','05 / YOUR DIGITAL FOUNDATION','Begin with the tools and capabilities you already have.',[
  ...tech.slice(0,3).map(function(i){return itemBlock(i);}),
  !tech.length?{type:'item',title:'Review your existing setup',text:'Record the platform you already use and confirm its current plan, capabilities and contract before adding another subscription.'}:null,
  more(tech.length-3,'technology decisions'),
  {type:'callout',tone:'sage',title:'A recommendation starts with fit',text:'Compare the capabilities your practice needs with what your current subscription actually includes. Record the plan tier, fees, integrations and any add-ons directly from the vendor.'},
  {type:'note',text:'A vendor feature or agreement does not establish that your entire practice setup meets its privacy or professional requirements. Confirm the actual workflow with the right adviser.'},
  ...sourceBlocks(tech.flatMap(function(i){return list(i.resources);}),2)
 ]);
 var lineBlocks=known.slice(0,6).map(function(c){
  var basis={actual:'Your recorded amount',quote:'Your quote',her_estimate:'Your estimate',official_fee:'Sourced fee',vendor_list_price:'Vendor list price'}[c.basis]||'Recorded amount';
  var value=c.kind==='recurring'&&Number.isFinite(c.monthlyEquivalent)?money(c.monthlyEquivalent)+'/mo equivalent':money(Number.isFinite(c.total)?c.total:c.amount);
  var detail=basis+(c.cadence?' / '+c.cadence.replace(/_/g,' '):'');
  if(c.kind==='recurring'&&['annual','quarterly'].includes(c.cadence)&&Number.isFinite(c.amount))detail+=' / '+money(c.amount)+' entered per '+(c.cadence==='annual'?'year':'quarter');
  return {type:'costrow',title:c.label||c.slot||'Recorded expense',value:value,text:detail};
 });
 page('Know what you know','06 / OPENING AND ONGOING COSTS','Bring your own numbers. Leave room for the quotes you are still gathering.',[
  {type:'metrics',values:[{label:'Known opening amounts',value:opening.knownCount?money(opening.known):'Not entered',note:opening.complete?'For the modeled rows':'Partial total'},{label:'Known monthly equivalent',value:recurring.knownCount?money(Number.isFinite(recurring.monthly)?recurring.monthly:recurring.known):'Not entered',note:recurring.complete?'For the modeled rows':'Partial total'}]},
  ...lineBlocks,
  more(known.length-6,'recorded cost lines'),
  {type:'callout',tone:'blush',title:unknown.length?'Your open quotes tracker':'Keep the picture current',text:unknown.length?unknown.slice(0,5).map(function(c){return c.label||c.slot;}).join(' / ')+(unknown.length>5?' / and '+(unknown.length-5)+' more unpriced items.':'.'):'Update your recorded amounts as quotes, renewals and agreements change.'},
  unknown.some(function(c){return c.coverageFor;})?{type:'note',text:'Software coverage needs review. Some saved bills may already be in your combined total or itemized tools. Those amounts remain saved and are not added again until you clarify their coverage in the workspace.'}:null,
  {type:'note',text:'Unknown amounts are not zero. Totals cover only the modeled rows, not a complete practice forecast. Monthly equivalents spread annual or quarterly bills for comparison; they are not the payment schedule.'}
 ]);
 var coverage=plan.coverage.map(function(c){var name=domains[c.domain]||areas[c.domain]||text(c.domain).replace(/_/g,' ')||'Requirements';var level=c.level==='researched'?'Researched in the listed scope':c.level==='partial'?'Partly researched':'Not yet researched';return name+': '+level;});
 var topicMap={},topics=[];
 open.forEach(function(q){var id=q.questionId||q.text;if(!topicMap[id]){topicMap[id]={...q,contexts:[],resources:[]};topics.push(topicMap[id]);}topicMap[id].contexts.push(q);topicMap[id].resources.push(...list(q.resources));});
 topics.sort(function(a,b){function attached(q){return priority&&q.contexts.some(function(c){return list(c.itemKeys).includes(priority.key);})?1:0;}return attached(b)-attached(a);});
 var meeting=topics.slice(0,3);
 page('Questions worth asking','07 / YOUR PROFESSIONAL MEETING SHEET','Take these questions into your next conversation and record what you learn.',[
  {type:'callout',tone:'blush',title:'What we have researched for '+state,text:coverage.length?coverage.join('. ')+'.':'State-specific requirements have not been researched for this plan.'},
  ...meeting.map(function(q){return {type:'check',title:q.text,text:q.why||'',meta:'Ask: '+(list(q.askWho).join(', ')||'the relevant board or qualified adviser')+(q.contexts.length>1?' / '+q.contexts.length+' contexts to confirm separately.':'')};}),
  more(topics.length-3,'open confirmation topics'),
  !open.length?{type:'note',text:'Your recorded confirmations are available in the workspace. Revisit them when your services, role, location or source guidance changes.'}:null,
  {type:'note',text:'Missing notices are not a green light. This companion helps you prepare questions; the relevant authority or qualified adviser confirms your requirements.'},
  ...sourceBlocks(meeting.flatMap(function(q){return list(q.resources);}),1)
 ]);
 page('A companion for what comes next','08 / YOUR JOURNEY CONTINUES','You do not need every answer today. You need a clear place to return.',[
  {type:'callout',tone:'sage',title:priority?'Start with: '+priority.title:'Start with your next useful step',text:priority&&priority.action||'Open your workspace and review your practice profile.'},
  {type:'item',title:'Let your plan grow with your practice',text:'Record a quote. Confirm a question. Mark a milestone. Your next action and cost picture update from the same plan used to create this report.'},
  {type:'item',title:'Use this report in real conversations',text:'Bring it to an adviser, a vendor call or a planning conversation. Keep the answers and your progress together in the workspace.'},
  returnUrl?{type:'return',title:'Return to your interactive plan',url:returnUrl,text:'Open this address, then use Open my saved plan to request a fresh private sign-in link. The address in this PDF never grants access to your account.'}:{type:'note',text:'Return to the Medspa Milestone website and choose Open my saved plan. A fresh private sign-in link is sent to your email when online access is configured.'},
  {type:'note',text:'Your PDF is a shareable snapshot of your practice details, not an account key. Share it only with people you want to see those details.'},
  {type:'closing',text:'Your dream. Your practice. One milestone at a time.'}
 ]);
 return {templateVersion:VERSION,title:firstName?firstName+'\'s launch companion':'Your launch companion',asOf:plan.asOf,planHash:plan.hash||'',sample:sample,returnUrl:returnUrl,pages:pages};
}
var api={version:VERSION,sections:sections,stableReturnUrl:stableUrl,money:money};
root.MMReport=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
