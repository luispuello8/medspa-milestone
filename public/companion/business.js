/* My Workspace. Only drafts live outside the existing guide. Each submitted value has one owner. */
(function(ui){
  'use strict';
  const nameId='step:biz-name', filingId='step:biz-register', cost='cost:business-registration';
  const {esc}=ui;
  const key=id=>id===nameId?'nameDraft':'filingDraft';
  const money=n=>n==null?'Unknown':n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  const view=s=>s.views?.[''];
  const office=g=>ui.G.milestoneAnswers(g,filingId)?.questions.find(q=>q.id==='prompt-1');
  ui.businessAvailable=(id,g)=>{
    const s=g.sheet?.tasks[id];
    return !!s?.full && s.state!=='skipped' &&
      ((id===nameId && !s.auto && s.kind==='confirm') ||
       (id===filingId && s.kind==='wait' && !!view(s) && !!g.money.expenses[cost]));
  };
  ui.businessResume=g=>[nameId,filingId].map(id=>{
    if(!ui.businessAvailable(id,g) || !ui.host.workspaceDraft(key(id)) || !ui.host.canWrite())return '';
    return '<button type="button" class="dw-resume" data-cx="businessContinue" data-id="'+id+'"><span>My Workspace<strong>Resume '+(id===nameId?'business name':'registration')+'</strong></span>→</button>';
  }).join('');
  ui.actions.businessContinue=id=>ui.openTaskSheet(id);
  ui.openBusiness=id=>{
    const h=ui.host, initial=ui.guide(), naming=id===nameId, existing=initial.sheet.tasks[id];
    const draft=h.workspaceDraft(key(id));
    const clean=()=>h.workspaceDraft(key(id),null);
    const original=initial.practiceName||'';
    const screens=naming?['name','confirm']:['prepare','wait','outcome','office','fee','paid'];
    const saved=draft?.base===original && draft.state===existing.state && screens.includes(draft.stage) ? draft : null;
    let base=original, recordState=existing.state;
    const layer=ui.sheet('My Workspace','<form class="dw bw" autocomplete="off"></form>');
    const form=layer.querySelector('.bw');
    let stage=saved?.stage || (naming?(existing.complete?'summary':'name'):'status');
    const values={name:original,office:office(initial)?.answer||'',note:view(existing)?.waiting.fields[0]?.value||'',
      day:view(existing)?.check.date||'',amount:'',paidOn:h.today(),...saved?.values};
    const button=(go,label,primary=false)=>'<button type="'+(primary?'submit':'button')+'" class="'+(primary?'cx-button primary wide':'dw-link')+'" data-bw="'+go+'">'+esc(label)+'</button>';
    const tip=text=>'<aside><img alt="" src="/images/ember/default.svg"><span>'+esc(text)+'</span></aside>';
    const box=(label,value)=>'<div class="dw-box">'+esc(label)+'<strong>'+esc(value)+'</strong></div>';
    const field=(label,k,attrs)=>'<label>'+esc(label)+'<input name="'+k+'" value="'+esc(values[k])+'" '+attrs+'></label>';
    const say=text=>{form.querySelector('[role=status]').textContent=text;};
    const fail=()=>say('Could not save. Check your entry and try again.');
    function store(){
      const ok=h.workspaceDraft(key(id),{stage,base,state:recordState,values});
      say(ok?'Draft saved on this device':'Draft not saved. Try again before leaving.');
      return ok;
    }
    function commit(write,verify){
      if(!h.canWrite())return false;
      h.change(write,true);
      if(!h.workspacePersisted() || !verify(ui.guide())){fail();return false;}
      const latest=ui.guide();
      base=latest.practiceName||'';
      recordState=latest.sheet.tasks[id].state;
      if(!clean()){fail();return false;}
      return true;
    }
    function saveSheet(change,verify){
      const g=ui.guide();
      return commit(p=>ui.G.sheetSave(p,ui.K,g,id,change,h.today()),verify);
    }
    function show(next,remember=false){
      stage=next;
      const g=ui.guide(),s=g.sheet.tasks[id],v=view(s),line=g.money.expenses[cost];
      let title='',body='',actions='';
      if(next==='name'){
        title='What will you call your practice?';
        body='<p>Try a working name on your menu. You can change it before you decide.</p>'+
          field('Practice name','name','maxlength="60" required placeholder="Your practice name"')+
          '<div class="bw-menu"><small>MY MENU</small><strong data-preview></strong><span>Treatment menu</span></div>';
        actions=button('preview','Review this name →',true);
      }else if(next==='confirm'){
        title='Ready to use this name?';
        body=box('Your menu will show',values.name)+tip('Check the name with your filing office. Ask about trade names and possible conflicts. A web address is a separate check.')+
          '<p>Choosing a name here only updates your plan.</p>';
        actions=button('choose','I’ve checked and chosen it',true)+
          (!s.complete?button('working','Use as a working name only'):'')+button('name','Try another name');
      }else if(next==='summary'){
        title='Your business name';
        body=box(s.complete?'Chosen name':'Working name',g.practiceName||'No name yet')+
          tip(s.complete?'My Menu uses this name. Registration has its own status.':'This appears on My Menu. The name task stays open until you confirm your choice.');
        actions=s.complete && g.sheet.tasks[filingId]?button('registration','Review registration →',true):button('name','Continue name checks',true);
        if(s.complete)actions+=button('name','Edit name');
      }else if(next==='status'){
        title='Where are you with registration?';
        body=box(g.sheet.tasks[nameId]?.complete?'Practice name':'Working name',g.practiceName||'Name undecided')+
          tip('Use the status from your filing office. Ember records your progress here. You handle the filing outside the app.');
        if(v.stand==='done'){
          body+=box('Your update','Registered');
          actions=button('details','Review filing details →',true);
        }else if(v.stand==='wait'){
          body+=box('Filed · Waiting',v.check.date?'Check back '+h.fmt(v.check.date,'short'):'No check-in scheduled');
          actions=button('outcome','I received confirmation',true)+button('wait','Edit follow-up')+button('details','Review filing details');
        }else{
          actions=button('prepare','I haven’t filed yet',true)+button('wait','I filed and I’m waiting')+button('outcome','I’m already registered');
        }
      }else if(next==='prepare'){
        title='Before you file';
        body='<p>Confirm the business structure and ownership arrangements with a qualified adviser or the relevant office. The right questions depend on your role and location.</p>'+
          s.before.map(row=>'<button type="button" class="bw-row" data-bw="'+esc(row.id)+'">'+esc(row.title)+'<small>'+ (row.done?'Review':'Open')+' ›</small></button>').join('')+
          tip('Check whether using a different public name needs a separate step. Keep all documents with you.');
        actions=button('details','Record filing details →',true)+button('status','Change status');
      }else if(next==='wait'){
        title='When should we check back?';
        body=field('Follow-up date','day','type="date" required min="'+h.today()+'"')+
          '<div class="bw-dates">'+v.check.options.filter(o=>o.date).map(o=>button('date-'+o.id,o.label)).join('')+'</div>'+
          field('What did you file? (optional)','note','maxlength="300" placeholder="A short note, no ID numbers"')+
          tip('This creates a follow-up. Registration stays pending until you confirm the outcome.');
        actions=button('waiting','Save follow-up →',true)+button('status','Back');
      }else if(next==='outcome'){
        title='Has registration been confirmed?';
        body=box('Your practice',g.practiceName||'Name undecided')+
          tip('Use this only after the filing office has confirmed registration. A submission receipt alone means you are still waiting.');
        actions=button('registered','Yes, record registration',true)+button('status','Go back');
      }else if(next==='details'){
        title='Your filing details';
        body=box('Registration',s.stand.find(o=>o.id===v.stand).label)+
          (v.check.date?box('Follow up',h.fmt(v.check.date,'short')):'')+
          (v.waiting.fields[0]?.value?box('Filing note',v.waiting.fields[0].value):'')+
          box('Filing office',office(g)?.answer||'Not recorded')+
          box(line.payments.length?'Payments in Money':'Planned cost in Money',money(line.payments.length?line.paid:line.amount));
        actions=button('done','Done',true)+button('office','Edit filing office')+(!line.payments.length?button('fee','Record a filing cost'):button('money','View payments in Money'))+button('status','Review status');
      }else if(next==='office'){
        title='Which office handles your filing?';
        body=field('Filing office','office','maxlength="300" required')+tip('Save the office name here so you can find it again. Leave out private numbers and documents.');
        actions=button('officeSave','Save filing office →',true)+button('details','Back');
      }else if(next==='fee' || next==='paid'){
        const paid=next==='paid';
        title=paid?'Record your payment':'What is the filing cost?';
        body=field(paid?'Full payment in USD':'Quoted fee in USD','amount','type="number" required min="0.01" step="0.01" inputmode="decimal"')+
          (paid?field('Payment date','paidOn','type="date" required max="'+h.today()+'"'):'')+
          tip(paid?'This adds a receipt to Money. For a deposit or partial payment, open Money instead.':'A quote updates your opening costs. It does not record a payment.');
        actions=button(paid?'pay':'quote',paid?'Record full payment':'Save quote',true)+(paid?button('money','Open Money'):button('paid','I already paid'))+button('details','Back');
      }
      form.innerHTML='<div class="dw-top">04 · BUSINESS <span role="status"></span></div><h3 tabindex="-1">'+esc(title)+'</h3>'+body+
        '<footer>'+actions+(stage==='details'?'':button(['summary','status'].includes(stage)?'done':'later',['summary','status'].includes(stage)?'Close':'Finish later'))+button('options','Task options')+'</footer>';
      preview();
      if(remember)store();
      form.querySelector('h3').focus({preventScroll:true});
      layer.querySelector('.c-sheet-body')?.scrollTo(0,0);
    }
    function preview(){
      const el=form.querySelector('[data-preview]');
      if(el)el.textContent=values.name.trim()||'Your practice';
    }
    function run(action){
      if(layer._closeRequested || !h.canWrite())return;
      const g=ui.guide(), s=g.sheet.tasks[id], line=g.money.expenses[cost];
      const leave=fn=>h.closeThen(layer,fn||h.refresh);
      if(action==='later'){if(store())leave();return;}
      if(action==='done'){if(clean())leave();else fail();return;}
      if(action==='options')return leave(()=>ui.openTaskSheet(id,'',true));
      if(action==='money')return leave(()=>ui.showMoneyRow('setup',cost));
      if(action==='registration')return leave(()=>ui.openTaskSheet(filingId));
      if(s.before.some(r=>r.id===action))return leave(()=>ui.openTaskSheet(action));
      if(action==='preview'){
        values.name=ui.G.tools.words(values.name,60);
        if(!values.name)return say('Enter a practice name.');
        return show('confirm',true);
      }
      if(action==='choose'||action==='working'){
        const confirmed=action==='choose';
        if(saveSheet({fields:{name:values.name},...(confirmed?{answer:'yes'}:{})},x=>x.practiceName===values.name && x.sheet.tasks[id].complete===confirmed))show('summary');
        return;
      }
      if(action.startsWith('date-')){
        values.day=view(s).check.options.find(o=>o.id===action.slice(5)).date;
        form.elements.day.value=values.day;store();return;
      }
      if(action==='waiting'){
        if(saveSheet({stand:'wait',date:values.day,fields:{asked:values.note}},x=>view(x.sheet.tasks[id]).check.date===values.day && x.sheet.tasks[id].state==='waiting'))show('details');
        return;
      }
      if(action==='registered'){
        if(saveSheet({stand:'done'},x=>x.sheet.tasks[id].state==='done'))show('details');
        return;
      }
      if(action==='officeSave'){
        const q=office(g), answer=ui.G.tools.words(values.office,300);
        if(!answer)return say('Enter an office name.');
        if(commit(p=>ui.G.saveMilestoneAnswer(p,ui.K,id,q.id,'',{label:q.text,state:'answered',answer},h.today()),x=>office(x)?.answer===answer))show('details');
        return;
      }
      if(action==='quote'||action==='pay'){
        const n=Number(values.amount),pay=action==='pay';
        if(!Number.isFinite(n)||n<=0||line.payments.length)return say('Review this expense in Money.');
        const receipt='pay-'+crypto.randomUUID();
        if(commit(p=>pay?ui.G.payCost(p,ui.K,cost,{id:receipt,amount:n,on:values.paidOn,settles:true}):ui.G.setCost(p,ui.K,cost,{kind:'quote',amount:n},h.today()),
          x=>pay?x.money.expenses[cost].payments.some(r=>r.id===receipt):x.money.expenses[cost].amount===n))show('details');
        return;
      }
      if(action==='fee')values.amount=line.evidence==='quote'?String(line.amount):'';
      if(action==='details'||action==='status'){
        if(!clean())return fail();
        values.office=office(g)?.answer||'';
        values.note=view(s)?.waiting.fields[0]?.value||'';
        values.day=view(s)?.check.date||'';
      }
      show(action,screens.includes(action));
    }
    form.oninput=e=>{values[e.target.name]=e.target.value;preview();store();};
    form.onclick=e=>{const b=e.target.closest('button[type=button]');if(b)run(b.dataset.bw);};
    form.onsubmit=e=>{e.preventDefault();run(form.querySelector('[type=submit]').dataset.bw);};
    show(stage);
    if(draft&&!saved)say('Your plan changed. Review the latest details.');
    return layer;
  };
})(window.MMConnected);
