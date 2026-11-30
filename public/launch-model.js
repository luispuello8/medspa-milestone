/* Medspa Milestone launch planning engine. Independent of the DOM. */
(function(root){
'use strict';
var Q=[
{id:'blocker',title:'What feels hardest right now?',hint:'We’ll start with the part you need help with most.',options:[['business','Setting up my business'],['location','Finding the right space'],['room','Knowing what to buy'],['suppliers','Finding suppliers'],['digital','Choosing the right technology'],['costs','Keeping costs under control'],['unsure','I don’t know where to start']]},
{id:'services',title:'What would you love to offer?',hint:'Choose the closest fit. You can change this later.',options:[['skin','Facials and skincare'],['inject','Injectables'],['both','Injectables and skincare'],['devices','Services involving energy-based devices'],['unsure','I’m still deciding']]},
{id:'region',title:'Where do you plan to open?',hint:'Your location helps us identify who to check with before opening.',type:'state'},
{id:'role',title:'What is your professional background?',hint:'This helps us tailor questions for your licensing authority. It does not establish permission to practice.',options:[['np','Nurse practitioner'],['rn','Registered nurse'],['md','Physician'],['pa','Physician assistant'],['esthetician','Esthetician'],['other','Other / planning with a provider'],['unsure','Not sure yet']]},
{id:'foundation',title:'Have you started setting up the business?',options:[['new','Not yet'],['started','I’ve started'],['reviewed','I’ve discussed my setup with qualified professionals']]},
{id:'location',title:'Have you found a space?',options:[['looking','I’m still looking'],['found','I have a space in mind'],['secured','I already have a space']]},
{id:'owned',title:'What do you already own?',hint:'Select anything you have. We’ll keep it off your suggested purchasing list.',type:'multi',options:[['chair','Treatment chair or bed'],['light','Task lighting'],['stool','Practitioner stool'],['trolley','Storage trolley'],['storage','Closed storage'],['linens','Linens and covers']]},
{id:'suppliers',title:'Have you found your suppliers?',options:[['new','Not yet'],['started','I’m comparing or applying'],['accounts','I have some supplier accounts']]},
{id:'digital',title:'What’s already set up online?',hint:'Choose what you have. Leave blank if you’re starting fresh.',type:'multi',options:[['domain','Domain name'],['email','Business email'],['booking','Booking or practice software'],['website','Website'],['payments','Payment processing']]},
{id:'email',title:'Which email feels most familiar?',hint:'We’ll use this to suggest a starting point for ordinary business email.',options:[['google','Gmail'],['microsoft','Outlook'],['unsure','Help me choose']],show:function(a){return !has(a,'email');}},
{id:'budget',title:'How much are you comfortable setting aside?',hint:'Your approximate total startup budget. We won’t treat it as a cost estimate.',options:[['under5','Under $5,000'],['5to15','$5,000–$15,000'],['15to40','$15,000–$40,000'],['over40','Over $40,000'],['unsure','Still working it out']]},
{id:'target',title:'When would you like to open?',hint:'A goal to work toward, not a guaranteed date. You can leave this blank.',type:'date'}
];
var STATES=['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'];
var AREAS=[['business','Business foundation','briefcase'],['location','Your space','pin'],['suppliers','Suppliers','box'],['room','Treatment room','chair'],['digital','Digital foundation','laptop'],['costs','Startup costs','wallet'],['opening','Opening day','trophy']];
var ITEMS=[['chair','Treatment chair or bed','Match the space, intended services and accessibility needs before choosing a model.'],['light','Adjustable task lighting','Compare lighting with the tasks you expect to perform.'],['stool','Practitioner stool','Consider adjustability and your working position.'],['trolley','Storage trolley','Plan storage around room dimensions and workflow.'],['storage','Closed storage','Confirm storage and segregation requirements for your services.'],['linens','Linens and covers','Confirm which materials and laundering arrangements are appropriate.']];
var LINKS={sba:'https://www.sba.gov/counseling/launch-your-business/',medical:'https://www.fsmb.org/contact-a-state-medical-board',nursing:'https://www.ncsbn.org/about/contact.page',google:'https://workspace.google.com/solutions/business-email/',microsoft:'https://www.microsoft.com/en-us/microsoft-365/business/microsoft-365-plans-and-pricing'};
function label(id,v){var q=Q.find(function(x){return x.id===id});var o=q&&q.options&&q.options.find(function(x){return x[0]===v});return o?o[1]:v||'Not decided';}
function has(a,id){return Array.isArray(a.digital)&&a.digital.indexOf(id)>=0;}
function own(a,id){return Array.isArray(a.owned)&&a.owned.indexOf(id)>=0;}
function questions(a){return Q.filter(function(q){return !q.show||q.show(a);});}
function valid(q,a){var v=a[q.id];if(q.type==='multi')return v===undefined||(Array.isArray(v)&&v.every(function(x){return q.options.some(function(o){return o[0]===x;});}));if(q.type==='date')return !v||/^\d{4}-\d{2}-\d{2}$/.test(v);if(q.type==='state')return v==='undecided'||STATES.indexOf(v)>=0;return q.options.some(function(o){return o[0]===v;});}
function ready(a){return questions(a).every(function(q){return valid(q,a);});}
function build(a){
 if(!ready(a))throw Error('Assessment incomplete');
 var region=a.region==='undecided'?'your intended state':a.region, clinical=['inject','both','devices'].indexOf(a.services)>=0, tasks=[], items=ITEMS.map(function(x){return {id:x[0],title:x[1],why:x[2],initial:own(a,x[0])?'owned':'planned'};});
 function add(id,area,title,why,how,unlock,link,linkLabel){tasks.push({id:id,area:area,title:title,why:why,how:how,unlock:unlock,link:link||'',linkLabel:linkLabel||''});}
 if(a.region==='undecided')add('region','business','Choose the state where you intend to operate','Location changes which authorities and rules apply.','Choose your intended state before making jurisdiction-dependent commitments.','A more specific set of questions to take to your authorities.');
 if(a.services==='unsure')add('services','business','Decide which services to explore','Services determine the space, credentials and equipment questions.','Write down two services you are considering and review the practical and professional requirements with qualified advisers.','A clearer scope for your launch.');
 var board=a.role==='np'||a.role==='rn'?LINKS.nursing:a.role==='md'||a.role==='pa'||clinical?LINKS.medical:LINKS.sba;
 add('scope','business','Confirm your professional and business requirements','Your '+label('role',a.role).toLowerCase()+' background and planned services need to be reviewed for '+region+'.','Ask the appropriate licensing boards and qualified legal/clinical advisers which services, ownership arrangements, oversight, licenses and permits apply. Record who confirmed what and when. Do not assume authorization from this assessment.','The questions you need resolved before committing to the practice.',board,'Find an official starting resource');
 add('entity','business',a.foundation==='reviewed'?'Record your business setup review':'Organize your business setup','Keep the business structure, registration and insurance decisions together.','Review entity, tax registration, business banking, permits and insurance with the appropriate advisers. Record any existing confirmations and outstanding questions.','A place to track the business decisions that affect opening.',LINKS.sba,'SBA business setup guide');
 var locTitle=a.location==='looking'?'Write down what your space needs':a.location==='found'?'Confirm the proposed space before signing':'Review your existing space against your services';
 var locHow=a.location==='looking'?'List intended services, room needs and a budget for rent. Ask local authorities and the property owner what to verify before choosing a space.':'Ask the property owner and appropriate local authorities to confirm permitted use, accessibility, alterations and relevant facility requirements; compare total costs in writing.';
 add('space','location',locTitle,'Space decisions affect furniture, setup costs and the work you can offer.',locHow,'A space decision you can use to plan purchases.',LINKS.sba,'Business location guidance');
 add('rent','location','Compare the full cost of your space','Rent alone may not reflect the amount you will spend.','Record rent, deposits, shared charges, utilities and proposed build-out estimates. Separate confirmed amounts from estimates.','A more useful startup cost estimate.');
 add('suppliers','suppliers',a.suppliers==='accounts'?'Review the supplier accounts you already have':a.suppliers==='started'?'Follow up on your supplier applications':'Prepare your first supplier inquiry','Knowing each supplier’s requirements helps prevent repeated applications and unsuitable orders.','Ask your selected suppliers which credentials, business information and authorization they require. Compare actual account terms and keep their contact details.','A clearer route to purchasing once the appropriate requirements are confirmed.');
 if(a.services==='skin'||a.services==='both')items.push({id:'skincare',title:'Skincare product selection',why:'Discuss appropriate products, protocols and supplier requirements with your qualified professional before ordering.',initial:'planned'});
 if(clinical)items.push({id:'clinicalreview',title:'Service-specific equipment and supplies review',why:'Identify only with an appropriately qualified professional and authorized supplier; this is not a clinical shopping recommendation.',initial:'planned',reviewOnly:true});
 add('room','room',a.location==='secured'?'Review your treatment-room purchases':'Plan the room before purchasing','You already identified '+items.filter(function(x){return x.initial==='owned';}).length+' items you own. Preserve those records and avoid unnecessary duplicates.','Review the purchasing area, mark existing or received items, confirm dimensions and requirements, then shortlist only what still fits. Hold off on clinical supplies, devices and fixed equipment until the relevant requirements are confirmed.','A purchasing plan that reflects what you have, not a generic shopping cart.');
 var existing=Q.find(function(q){return q.id==='digital';}).options.filter(function(o){return has(a,o[0]);}).map(function(o){return o[1];});
 var mail=has(a,'email')?'Keep and review your existing business email':a.email==='google'?'Evaluate Google Workspace for ordinary business email':a.email==='microsoft'?'Evaluate Microsoft 365 for ordinary business email':'Compare two business email services before subscribing';
 var mailLink=has(a,'email')?'':a.email==='google'?LINKS.google:a.email==='microsoft'?LINKS.microsoft:LINKS.google;
 var tech=[
 {id:'domain',title:has(a,'domain')?'Keep your existing domain':'Choose and register your business domain',why:has(a,'domain')?'Confirm you control renewal and recovery.':'Start with a name you control and can use consistently.',link:''},
 {id:'email',title:mail,why:has(a,'email')?'Check account ownership, recovery, multifactor authentication and whether the service meets your needs.':'Choose one service you are comfortable administering. Verify current pricing and account requirements; use only for suitable business communication.',link:mailLink},
 {id:'booking',title:has(a,'booking')?'Review your existing booking or practice system':'Compare booking and practice software',why:'Check booking, payment, forms, account ownership and applicable privacy/security requirements before selecting a system or entering any patient data.',link:''},
 {id:'website',title:has(a,'website')?'Review your existing website':'Decide whether a separate website is needed',why:'Check what your selected tools already include so you do not purchase duplicate functionality.',link:''},
 {id:'payments',title:has(a,'payments')?'Review your payment setup':'Compare payment processing options',why:'Confirm fees, settlement, refund processes and whether your selected practice software already covers your needs.',link:''}
 ];
 add('tech','digital',has(a,'email')?'Review your digital foundation':'Start with your digital foundation','Keep what works. '+(existing.length?'You already have '+existing.join(', ')+'.':'Avoid buying several overlapping subscriptions.'),'Open Digital foundation. Record the domain and tools you already control, then choose one next setup task. Keep clinical and patient systems external.','A simpler technology plan built around your actual workflow.',mailLink,'Explore the email option');
 add('costs','costs','Build a realistic startup cost record','Your budget is '+label('budget',a.budget)+'. It is not a prediction of what this practice will cost.','Record actual purchased amounts in Purchases. Add rent, deposits, insurance, professional fees, software and a reserve using your own estimates and confirmed quotes.','A way to compare what you have spent with what you still need to plan.');
 add('documents','opening','Prepare documents for professional review','Your licenses, agreements, insurance and procedures depend on your services and location.','Use Documents to track the categories you have prepared and record external review details. Ask the appropriate authorities and advisers which documents are required. Do not upload patient or clinical records here.','An organized record of questions, documents and outside reviews.');
 add('opening','opening','Review your opening-day dependencies','A completed app task does not establish legal, clinical or facility readiness.','Review outstanding approvals, supplier conditions, space, training, policies, insurance and technology with the appropriate professionals. Keep the actual opening decision outside this app.','A clearer discussion of what remains before opening.');
 var priority=a.blocker==='unsure'?'business':a.blocker;
 var first=tasks.find(function(t){return t.id==='region'||t.id==='services';})||tasks.find(function(t){return t.area===priority;})||tasks[0];
 // A shopping preference must not suggest purchasing before space/requirements review.
 if(priority==='room'&&a.location!=='secured'&&!tasks.some(function(t){return t.id==='region'||t.id==='services';}))first=tasks.find(function(t){return t.id==='space';});
 var docs=[['license','Professional credentials and scope review','Appropriate licensing authorities'],['business','Business structure, registrations and permits','Qualified legal/tax advisers and authorities'],['insurance','Business and professional insurance','Insurer or broker'],['facility','Space and facility requirements','Property owner and relevant authorities'],['procedures','Service-specific SOPs and policies','Appropriately qualified clinical/professional reviewer'],['privacy','Privacy, records and security arrangements','Qualified privacy/security and professional advisers']];
 if(clinical)docs.push(['oversight','Clinical oversight, agreements and emergency procedures, if applicable','Appropriate licensing authorities and clinical/legal advisers']);
 var result={profile:[['Services',label('services',a.services)],['Location',a.region==='undecided'?'Still deciding':a.region],['Background',label('role',a.role)],['Space',label('location',a.location)],['Budget',label('budget',a.budget)],['Opening goal',a.target||'Still deciding']],tasks:tasks,items:items,docs:docs,tech:tech,first:first.id,priority:priority,existing:existing};
 result.first=next(result,{tasks:{}}).id;return result;
}
function priorityTasks(plan,work){
 var statuses=work&&work.tasks||{},done=function(id){return !!(statuses[id]&&statuses[id].done);};
 var pending=plan.tasks.filter(function(t){return !done(t.id);});
 var required=pending.find(function(t){return t.id==='region'||t.id==='services';});
 if(required)return [required];
 var eligible=pending.filter(function(t){
  if(t.id==='opening')return pending.length===1;
  if(t.id==='room')return done('scope')&&done('space');
  if(t.id==='rent')return done('space');
  if(t.id==='documents')return done('scope');
  return true;
 });
 if(!eligible.length)return pending;
 var desired=plan.priority;
 if(desired==='room'&&!done('space'))desired='location';
 if(desired==='room'&&!done('scope')&&done('space'))desired='business';
 var today=new Date().toISOString().slice(0,10);
 function score(t){var x=statuses[t.id]||{};return (x.owner&&x.owner!=='Me'?1000:0)+(x.due&&x.due<=today?-100:0)+(t.area===desired?-35:0)+plan.tasks.indexOf(t);}
 return eligible.slice().sort(function(a,b){return score(a)-score(b);});
}
function next(plan,work){return priorityTasks(plan,work)[0]||null;}
function focusNote(a,plan,work){
 var t=next(plan,work),d=work&&work.tasks||{},done=function(id){return !!(d[id]&&d[id].done);};
 if(!t)return 'Review your outstanding external confirmations before deciding whether to open.';
 if(!done('scope'))return 'Put cosmetic branding and major purchases aside while you understand which requirements apply to your services.';
 if(!done('space'))return 'You can compare options now. Wait to commit to room furniture or build-out until the space and its requirements are clear.';
 if(!has(a,'domain')&&!done('tech'))return 'Polishing social posts can wait. Establish control of your business name, domain and communication first.';
 if(!done('suppliers'))return 'Avoid committing to large product bundles while you are confirming supplier requirements.';
 return 'Choose one useful next action. Save optional upgrades and cosmetic refinements for later.';
}
function report(a,plan){
 return [{title:'Your starting point',lines:plan.profile.map(function(p){return p[0]+': '+p[1];})},
 {title:'Start here',lines:[plan.tasks.find(function(t){return t.id===plan.first;}).title,plan.tasks.find(function(t){return t.id===plan.first;}).why,plan.tasks.find(function(t){return t.id===plan.first;}).how]},
 {title:'Your road to opening',lines:plan.tasks.map(function(t){return t.title+' — '+t.how+(t.link?' Resource: '+t.link:'');})},
 {title:'Purchasing priorities',lines:[(plan.items.filter(function(i){return i.initial==='owned';}).map(function(i){return i.title;}).join(', ')||'No existing items selected')+' — already owned. Keep these records.'].concat(plan.items.filter(function(i){return i.initial!=='owned';}).map(function(i){return i.title+': '+i.why;}))},
 {title:'Your digital foundation',lines:plan.tech.map(function(t){return t.title+': '+t.why+(t.link?' '+t.link:'');})},
 {title:'Prepare for outside review',lines:plan.docs.map(function(d){return d[1]+' — discuss with '+d[2]+'.';}).concat(['These are planning categories, not a definitive list of required documents. State- and service-specific requirements must be confirmed externally.'])},
 {title:'Keep moving forward',lines:['Set aside a short weekly planning review. Follow up on outstanding questions. Record what you purchase before ordering again. Use your interactive workspace to assign work and keep due dates in one place.','This is an educational starting plan based on your answers. It is not a clinical, legal, financial or regulatory determination. No approvals, purchases, applications or provider setup have occurred.']}];
}
root.MMModel={Q:Q,STATES:STATES,AREAS:AREAS,LINKS:LINKS,label:label,questions:questions,valid:valid,ready:ready,build:build,next:next,priorityTasks:priorityTasks,focusNote:focusNote,report:report};
})(typeof window==='object'?window:globalThis);
