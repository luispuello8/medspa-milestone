/* Follow-ups, replies, suite terms and My Decision Log. One evaluated plan feeds all of them.
   A follow-up is one task and one party (Suite A, Suite B, an insurer, a supplier, a device): its key is
   "<task id>" or "<task id>@<target>" (docs/contracts/connected-engine.md, 14). Every button carries that key, so
   Suite B's buttons never touch Suite A's follow-up.
   Four separate records, never mixed: "+ This week" plans work, "Set follow-up" records an answer she is owed,
   "Log reply" keeps what the person said, and the tick completes the task (the existing rules). */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const find=id=>ui.G.milestoneItem(ui.guide(),id);
  // A key may also name one question of the task (Sprint 2): "<task id>#<question>@<target>".
  const split=arg=>{const s=String(arg||''), at=s.indexOf('@'), head=at<0?s:s.slice(0,at), hash=head.indexOf('#');
    return {id:hash<0?head:head.slice(0,hash),question:hash<0?'':head.slice(hash+1),target:at<0?'':s.slice(at+1)};};
  const keyOf=(id,target,question)=>id+(question?'#'+question:'')+(target?'@'+target:'');
  const followUpOf=(item,target,question)=>item&&item.followUps.find(f=>f.key===keyOf(item.id,target,question));
  const usd=a=>a===null||a===undefined?'':'$'+(Number.isInteger(a)?a.toLocaleString('en-US'):Number(a).toFixed(2));
  /* Choices as chips, never a native dropdown (Lu, December 2). Radio inputs, so the form reads them as one value. */
  ui.chips=(label,name,choices,value)=>'<fieldset class="fu-chips"><legend>'+esc(label)+'</legend>'+choices.map(([id,text])=>
    '<label><input type="radio" name="'+esc(name)+'" value="'+esc(id)+'"'+(id===value?' checked':'')+'><span>'+esc(text)+'</span></label>').join('')+'</fieldset>';

  /* The follow-up controls on a task: one row per party she is waiting on, then a way to add another. */
  // A follow-up stays on a task she ticked (ChatGPT, Build 116): its rows show; a new one is only for an open task.
  ui.callbackControl=item=>{
    if(item.state==='skipped' || (!item.followUps.length && (!item.canFollowUp || item.done)))return '';
    const rows=item.followUps.map(f=>'<div class="fu-row'+(f.overdue?' is-overdue':'')+'"><p><strong>'+esc(f.targetLabel || 'Follow-up')+'</strong> · '+(f.overdue?'Overdue since ':'Follow up ')+esc(ui.date(f.date))+
      (f.subject?'<br><small>'+esc(f.subject)+'</small>':'')+'</p><div class="fu-controls">'+button('Log reply','callbackReply',f.key)+button('Change date','callbackDate',f.key)+'</div></div>').join('');
    const waiting=new Set(item.followUps.filter(f=>!f.question).map(f=>f.target));
    const free=item.targets.filter(x=>!waiting.has(x.id));
    const add=item.done?'':item.targets.length? (free.length?button(item.followUps.length?'Follow up with someone else':'Set follow-up','callbackDate',item.id+'@'):'')
      : (item.followUps.length?'':button('Set follow-up','callbackDate',item.id));
    const credited=item.credited.length?'<p class="fu-credit">Already yours: '+esc(item.credited.join(', '))+'</p>':'';
    return '<div class="fu-block">'+rows+credited+(add?'<div class="fu-controls">'+add+'</div>':'')+'</div>';
  };
  function replaceSheet(open){
    const current=Array.from(document.querySelectorAll('.c-layer.is-open')).pop();
    if(current && !current.hasAttribute('data-home-list'))ui.host.closeThen(current,open);else open();
  }
  /* Set or move one follow-up. With a key it moves that one; with a task id she picks who she is waiting on. */
  ui.actions.callbackDate=arg=>{
    const {id,target,question}=split(arg), item=find(id);
    if(!(item?.canFollowUp || item?.followUps.length) || !ui.host.canWrite())return;
    // "<id>@" (nothing after the @) asks for a new follow-up with a party she picks; any other key moves that one.
    const existing=/@$/.test(String(arg))?null:followUpOf(item,target,question);
    replaceSheet(()=>{
      const today=ui.guide().asOf, taken=new Set(item.followUps.filter(f=>!f.question).map(f=>f.target));
      const who=existing?(existing.targetLabel?'<p class="fu-who">'+esc(existing.targetLabel)+'</p>':'')
        :item.targets.length?ui.chips('Who are you waiting on?','target',item.targets.filter(x=>!taken.has(x.id)).map(x=>[x.id,x.label]),(item.targets.find(x=>!taken.has(x.id)&&x.picked)||item.targets.find(x=>!taken.has(x.id))||{}).id||''):'';
      // ChatGPT, Build 116: a quoted lead time, the service that waits on it, and "I placed the order" (a wait, not done).
      const services=ui.guide().vision.services.filter(s=>s.intent==='open').flatMap(s=>[[s.id,s.name],...s.treatments.filter(t=>t.selected && t.intent==='open').map(t=>[t.id,t.name])]);
      const waits=item.wait?.kind ? ui.field('Quoted lead time in calendar days (optional)','days',item.wait.toldDays || '','type="number" min="1" max="730" step="1"')+
        (services.length?ui.chips('Which service depends on this?','service',[['','My whole practice'],...services],existing?.service || ''):'')+
        (item.kind==='step' && !item.done && !item.wait.startedOn?'<label class="cx-choice"><input type="checkbox" name="submitted"> I placed the order or sent the request</label>':''):'';
      const sheet=ui.form('Follow up',who+ui.field('What needs an answer?','subject',existing?.subject || item.title,'type="text" required maxlength="120"')+
        '<div class="fu-controls"><button type="button" data-offset="1">Tomorrow</button><button type="button" data-offset="3">In 3 days</button><button type="button" data-offset="7">Next week</button></div>'+
        waits+ui.field('Follow-up date','day',existing?.date || '', 'type="date" required min="'+(existing&&existing.date<today?existing.date:today)+'"'),'Save follow-up',f=>{
          const current=find(id);
          if(!(current?.canFollowUp || current?.followUps.length) || (current.done && !existing) || current.state==='skipped')return;
          const to=existing?target:String(f.get('target')||'');
          if(current.targets.length && !existing && !to)return false;
          ui.host.change(p=>{
            let next=p;
            if(f.has('days') && f.get('days')!=='')next=ui.G.setWaitDays(next,ui.K,id,f.get('days'));
            // Placing the order starts the wait. It never ticks the task: receiving it does.
            if(f.has('submitted'))next=ui.G.startWait(next,ui.K,id,today);
            return ui.G.scheduleCallback(next,ui.K,id,f.get('day'),f.get('subject'),to,existing?undefined:f.get('service')||'',existing?question:'');
          });
        });
      for(const chip of sheet.querySelectorAll('[data-offset]'))chip.onclick=()=>{sheet.querySelector('[name=day]').value=ui.G.addDays(today,Number(chip.dataset.offset))};
    });
  };
  /* She tried and heard nothing: count the try once and move this one follow-up to next Monday. */
  ui.actions.callbackNudge=arg=>{
    if(!ui.host.canWrite()) return;
    const g=ui.guide(), monday=ui.G.addDays(g.desk.weekOf,7);
    ui.host.change(p=>ui.G.nudgeCallback(p,ui.K,String(arg),g.asOf,monday));
    ui.host.refresh();ui.host.toast('Follow-up moved to '+ui.date(monday));
  };
  ui.actions.callbackCopy=async arg=>{
    const {id,target,question}=split(arg), item=find(id), f=followUpOf(item,target,question);
    if(!f)return;
    const message='Hi, I’m following up about '+(f.subject || item.title)+'. Could you confirm the details in writing? Thank you.';
    try{await navigator.clipboard.writeText(message);ui.host.toast('Follow-up copied');}
    catch{ui.sheet('Copy follow-up','<textarea aria-label="Follow-up message" readonly>'+esc(message)+'</textarea>');}
  };
  /* What the person said. It closes this one follow-up and keeps her words in her log; the task stays hers to tick. */
  ui.actions.callbackReply=arg=>{
    const {id,target,question}=split(arg), item=find(id), f=followUpOf(item,target,question);
    if(!f || !ui.host.canWrite())return;
    // A follow-up about one question of a task with questions: the reply is that question's answer.
    if(question && ui.G.roomTaskGuide(ui.guide(),id)?.suites)return ui.actions.logAnswers(arg);
    if(question && ui.G.hasMilestoneQuestions(id)){
      const daySheet=document.querySelector('.c-layer.is-open [data-day-sheet]')?.closest('.c-layer');
      if(daySheet)return ui.host.closeThen(daySheet,()=>ui.openMilestoneReply(arg));
      return ui.openMilestoneReply(arg);
    }
    replaceSheet(()=>{
      // ChatGPT, Build 116: a landlord's reply can carry confirmed rent and deposit for that suite.
      const suite=ui.guide().spaces.items.find(s=>s.id===(f.suite || f.target));
      const quote=suite?'<details><summary>Update confirmed terms for '+esc(suite.name || f.targetLabel || 'this suite')+'</summary>'+
        ui.field('Monthly rent ($)','rent',suite.rent ?? '')+ui.field('One-time deposit ($)','deposit',suite.deposit ?? '')+'</details>':'';
      const sheet=ui.form('Log reply','<p class="fu-who">'+esc([f.targetLabel,f.subject || item.title].filter(Boolean).join(' · '))+'</p><label class="cx-field">What did you hear back?<textarea required maxlength="300" name="answer"></textarea></label>'+quote+
        '<button type="button" class="wd-button" data-reschedule>Still waiting? Change date</button>','Save reply',form=>{
          const reply=String(form.get('answer')).trim();
          if(!reply)return false;
          const on=ui.guide().asOf;
          ui.host.change(p=>{
            let next=p;
            if(suite){
              const num=v=>v===null||v===''?null:Number(v);
              const rent=num(form.get('rent')), deposit=num(form.get('deposit'));
              if(rent!==(suite.rent ?? null) || deposit!==(suite.deposit ?? null))next=ui.G.recordSuiteTerms(next,ui.K,suite.id,{rent,deposit,termsOn:on},on,'Confirmed terms for '+(suite.name || 'this suite'));
            }
            return ui.G.logCallbackReply(next,ui.K,id,on,reply,target,question);
          });
        });
      sheet.querySelector('[data-reschedule]').onclick=()=>ui.actions.callbackDate(keyOf(id,target,question));
    });
  };
  /* Sprint 2: "Log answers". The questions of a task for one suite, each with choices that fit it. A question she
     leaves alone keeps what it had. "Need to confirm" can set a follow-up for that question only. With a question
     in the key (from Today or Calendar), only that question is shown: its answer is the reply. */
  ui.actions.logAnswers=arg=>{
    const {id,target,question}=split(arg);
    if(!ui.host.canWrite())return;
    const g=ui.guide(), task=ui.G.roomTaskGuide(g,id);
    if(!task || !task.suites)return;
    const suite=task.suites.find(s=>s.id===target)||null;
    const sid=suite?suite.id:['s1','s2','s3','s4'].find(x=>!task.suites.some(s=>s.id===x));
    if(!sid)return;
    const all=suite?suite.questions:task.newSuite, shown=question?all.filter(q=>q.id===question):all;
    if(!shown.length)return;
    const today=g.asOf, day=n=>ui.G.addDays(today,n);
    const thursday=(()=>{let d=day(1);while(new Date(d+'T12:00:00Z').getUTCDay()!==4)d=ui.G.addDays(d,1);return d;})();
    const when=q=>'<div class="rq-when" data-when="'+esc(q.id)+'" hidden>'+ui.field('Follow up on','date-'+q.id,q.followUp?.date||'','type="date" min="'+today+'"')+
      '<div class="fu-controls"><button type="button" data-day="'+day(1)+'">Tomorrow</button><button type="button" data-day="'+thursday+'">Thursday</button>'+(thursday===day(7)?'':'<button type="button" data-day="'+day(7)+'">Next week</button>')+'</div></div>';
    const now=q=>q.state==='answered'?'<small class="rq-now">Saved: '+esc(q.answer)+'</small>':q.state==='waiting'?'<small class="rq-now">Follow-up set for '+esc(ui.date(q.followUp.date))+'</small>':'';
    const block=q=>{
      if(q.id==='rent')return '<fieldset class="rq-q"><legend>'+esc(q.text)+'</legend>'+now(q)+'<div class="rq-pair">'+ui.field('Monthly rent ($)','rent',q.rent??'')+ui.field('One-time deposit ($)','deposit',q.deposit??'')+'</div>'+
        ui.chips('','rent-choice',[['confirm','Need to confirm']],q.state==='confirm'||q.state==='waiting'?'confirm':'')+when(q)+'</fieldset>';
      const extra=q.id==='utilities'?'<div class="rq-extra" data-extra="utilities" hidden>'+ui.field('Monthly amount ($)','utilities-rate',q.rate??'')+'</div>':
        q.id==='laundry'?'<div class="rq-extra" data-extra="laundry" hidden>'+ui.chips('How is it billed?','laundry-unit',[['monthly','Monthly fee'],['load','Per load']],q.unit||'monthly')+
          ui.field('Quoted rate ($)','laundry-rate',q.rate??'')+'<div data-loads>'+ui.field('Expected loads a month','laundry-loads',q.loads??'','type="number" min="0" max="1000" step="1"')+'</div></div>':'';
      return '<fieldset class="rq-q"><legend>'+esc(q.text)+'</legend>'+now(q)+ui.chips('',q.id,q.choices,q.state==='waiting'?'confirm':q.choice)+extra+when(q)+'</fieldset>';
    };
    const name=suite?'':ui.field('Which suite are you asking about?','name','','type="text" required maxlength="60" placeholder="Suite A"');
    replaceSheet(()=>{
      const sheet=ui.sheet(question?(suite?suite.label+' · ':'')+shown[0].label:'Log answers'+(suite?' · '+suite.label:''),
        '<form class="rq-form">'+name+shown.map(block).join('')+'<footer class="rq-save"><button class="cx-button primary wide" type="submit">'+(question?'Save answer':'Save answers')+'</button></footer></form>');
      const form=sheet.querySelector('form');
      const sync=()=>{
        shown.forEach(q=>{
          const pickd=form.querySelector('[name="'+(q.id==='rent'?'rent-choice':q.id)+'"]:checked')?.value||'';
          const w=form.querySelector('[data-when="'+q.id+'"]');if(w)w.hidden=pickd!=='confirm';
          const x=form.querySelector('[data-extra="'+q.id+'"]');if(x)x.hidden=pickd!=='extra';
        });
        const loads=form.querySelector('[data-loads]');if(loads)loads.hidden=(form.querySelector('[name=laundry-unit]:checked')?.value||'')!=='load';
      };
      form.addEventListener('change',sync);sync();
      form.addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;const input=b.closest('.rq-when').querySelector('input[type=date]');input.value=b.dataset.day;});
      form.onsubmit=e=>{
        e.preventDefault();if(!ui.host.canWrite())return;
        const f=new FormData(form), answers={};
        if(!suite)answers.name=String(f.get('name')||'').trim();
        shown.forEach(q=>{
          const choice=String(f.get(q.id==='rent'?'rent-choice':q.id)||''), date=String(f.get('date-'+q.id)||'');
          const a=q.id==='rent'?{choice,rent:f.get('rent'),deposit:f.get('deposit')}:{choice};
          if(!choice && q.id!=='rent')return;
          if(q.id==='rent' && !choice && f.get('rent')==='' && f.get('deposit')==='')return;
          if(q.id==='utilities')a.rate=f.get('utilities-rate');
          if(q.id==='laundry'){a.unit=f.get('laundry-unit');a.rate=f.get('laundry-rate');a.loads=f.get('laundry-loads');}
          if(choice==='confirm' && date)a.followUp=date;
          answers[q.id]=a;
        });
        const on=ui.guide().asOf;
        ui.host.change(p=>ui.G.answerSuiteQuestions(p,ui.K,id,sid,answers,on));
        ui.host.toast(question?'Answer saved':'Answers saved');
        // Back to the same task, on the same suite, unless a sheet is waiting to come back (decided now, when she saves).
        const back=!!(ui.returning&&ui.returning());
        ui.host.closeThen(sheet,()=>{ui.host.refresh();if(!back&&!document.querySelector('[data-home-list].is-open'))window.MMWeekDesk.detail(ui.host,id);});
      };
    });
  };
  /* What choosing a suite would change in Money, in her words, before it changes. */
  function previewHtml(preview){
    if(!preview)return '';
    const say=s=>s.amount!==null?usd(s.amount)+(s.evidence==='allowance'?' est.':'')+' a month':s.evidence==='none'?'Not in Money yet':
      s.note==='loads-needed'?'Per load, loads a month still to estimate':s.note==='laundry-rate-needed'?'Rate still to confirm':s.note==='offsite-laundry'?'No laundry on site, add your linen cost':'Still to confirm';
    const rows=preview.rows.map(r=>'<li><strong>'+esc(r.label)+'</strong><br>'+esc(say(r.before))+' → '+esc(say(r.after))+
      (r.conflict?'<br><small>'+esc(r.conflict.yourEvidence==='paid'?'Your payment stays in Money. ':r.conflict.yourEvidence==='skipped'?'You marked this not needed. That stays. ':'Your own amount ('+usd(r.conflict.yours)+') stays in Money. ')+esc(preview.space.label)+' says '+esc(say({amount:r.conflict.spaceAmount,evidence:'quote',note:r.conflict.spaceNote}))+'.</small>':'')+'</li>').join('');
    return '<section class="fu-preview"><h3>What changes in Money</h3>'+(rows?'<ul>'+rows+'</ul>':'<p>Nothing in Money changes.</p>')+
      '<p>Monthly total: '+esc(usd(preview.monthlyBefore))+' → '+esc(usd(preview.monthlyAfter))+'. Anything still to confirm is not counted.</p></section>';
  }
  ui.actions.suiteTerms=arg=>{
    const spaces=ui.guide().spaces.items;
    const free=['s1','s2','s3','s4'].find(id=>!spaces.some(s=>s.id===id));
    const choices=spaces.map((s,i)=>[s.id,s.name || 'Space '+(i+1)]);
    if(free && choices.length<4)choices.push([free,'New suite']);
    if(!choices.length)return;
    const start=choices.some(c=>c[0]===arg)?arg:spaces.find(s=>s.picked)?.id || choices[0][0];
    replaceSheet(()=>{
      const sheet=ui.sheet('Suite terms','<form>'+ui.chips('Space','suite',choices,start)+
        '<div data-terms></div><div data-preview></div><button class="cx-button primary" name="apply" value="quote">Save terms</button> <button class="cx-button" name="apply" value="choose" data-choose>Choose this suite</button></form>');
      const form=sheet.querySelector('form');
      const suite=()=>form.querySelector('[name=suite]:checked')?.value || start;
      function load(){
        const s=spaces.find(x=>x.id===suite())||{};
        form.querySelector('[data-preview]').innerHTML='';
        form.querySelector('[data-choose]').hidden=!!s.picked;
        form.querySelector('[data-terms]').innerHTML=ui.field('Suite name','name',s.name || '', 'required maxlength="60" type="text"')+
          ui.field('Quoted monthly rent','rent',s.rent ?? '')+ui.field('One-time security deposit','deposit',s.deposit ?? '')+
          ui.chips('Laundry','laundry',[['','Need to confirm'],['included','Included in rent'],['monthly','Monthly fee'],['load','Per load'],['offsite','No laundry on site']],s.laundry || '')+
          ui.field('Quoted laundry rate','rate',s.laundryRate ?? '')+ui.field('Expected loads per month','loads',s.loadsPerMonth ?? '', 'type="number" min="0" max="1000" step="1"')+
          ui.chips('Sink installation','sink',[['','Need to confirm'],['existing','Already installed'],['landlord','Landlord covers it'],['founder','I cover it']],s.sinkCost || '')+
          '<p>'+(s.picked?'This is your opening space. Its terms feed Money.':'Saving terms keeps this suite for comparison. Money changes only when you use it for opening.')+'</p>';
        function rates(){const unit=form.querySelector('[name=laundry]:checked')?.value||'';form.elements.rate.closest('label').hidden=!['load','monthly'].includes(unit);form.elements.loads.closest('label').hidden=unit!=='load';}
        for(const r of form.querySelectorAll('[name=laundry]'))r.onchange=rates;rates();
      }
      for(const r of form.querySelectorAll('[name=suite]'))r.onchange=load;load();
      const valuesOf=f=>({name:f.get('name'),rent:f.get('rent') || null,deposit:f.get('deposit') || null,laundry:f.get('laundry')||'',laundryRate:f.get('rate') || null,
        loadsPerMonth:f.get('loads')===''||f.get('loads')===null?null:Number(f.get('loads')),sinkCost:f.get('sink')||'',termsOn:ui.guide().asOf});
      form.onsubmit=e=>{
        e.preventDefault();if(!ui.host.canWrite())return;
        const f=new FormData(form), id=suite(), on=ui.guide().asOf, values=valuesOf(f);
        const confirm=e.submitter?.value==='confirm', choose=e.submitter?.value==='choose';
        // First tap on "Choose this suite": save her terms, then show what Money would change and ask once more.
        if(choose){
          ui.host.change(p=>ui.G.recordSuiteTerms(p,ui.K,id,values,on,summaryOf(values,false)),true);
          const preview=ui.host.spacePickPreview?ui.host.spacePickPreview(id):null;
          form.querySelector('[data-preview]').innerHTML=previewHtml(preview)+'<button class="cx-button primary" name="apply" value="confirm">Choose '+esc(values.name||'this suite')+'</button>';
          form.querySelector('[data-choose]').hidden=true;
          form.querySelector('.fu-preview')?.scrollIntoView({block:'nearest'});
          return;
        }
        if(confirm)values.picked=true;
        ui.host.change(p=>ui.G.recordSuiteTerms(p,ui.K,id,values,on,summaryOf(values,confirm)));
        ui.host.closeThen(sheet,ui.host.refresh);
      };
    });
  };
  function summaryOf(values,chosen){
    const name=values.name || 'Suite';
    return [chosen?'Chose '+name+' for opening':'Saved terms for '+name,
      values.rent!==null&&values.rent!==''?'$'+values.rent+' per month':'',
      values.deposit!==null&&values.deposit!==''?'$'+values.deposit+' deposit':'',
      values.laundry==='included'?'Laundry included':values.laundry==='monthly'?'Laundry monthly fee'+(values.laundryRate?' $'+values.laundryRate:''):values.laundry==='load'?'Laundry per load'+(values.laundryRate?' $'+values.laundryRate:'')+(values.loadsPerMonth!==null?', '+values.loadsPerMonth+' loads a month':''):values.laundry==='offsite'?'No laundry on site':'',
      values.sinkCost==='existing'?'Sink already installed':values.sinkCost==='landlord'?'Landlord covers the sink':values.sinkCost==='founder'?'You cover the sink':''].filter(Boolean).join(' · ');
  }
  /* ChatGPT, Build 116: packages, shifting target dates, and moving one service to after opening. */
  ui.actions.createPackage=()=>{
    const v=ui.guide().vision, offers=v.offerings.filter(o=>o.kind==='treatment' && o.status==='ready');
    if(!offers.length)return;
    ui.form('Add a package',ui.field('Package name','name','','type="text" required maxlength="60"')+
      ui.chips('Treatment','item',offers.map(o=>[o.id,o.label]),offers[0].id)+
      ui.field('Visits in package','visits',3,'type="number" required min="1" max="99" step="1"')+
      ui.field('Total package price ($)','amount','','type="number" required min="0" max="1000000" step=".01"'),
      'Save package',f=>{
        const o=ui.guide().vision.offerings.find(o=>o.id===f.get('item'));
        if(!o)return false;
        ui.host.change(p=>ui.G.setOffering(p,ui.K,{name:f.get('name'),service:o.service,kind:'package',includes:[{offering:o.id,qty:Number(f.get('visits'))}],amount:Number(f.get('amount')),status:'ready'},ui.guide().asOf));
      });
  };
  ui.actions.shiftTargets=()=>{
    const g=ui.guide(), slip=g.feasibility.blocker?.days;
    if (!slip)return;
    const rehearsal=g.roadmap.items.find(i=>i.id==='step:open-test' && !i.calendarSynced);
    const opening=g.openingDate && ui.G.addDays(g.openingDate,slip), run=rehearsal?.due && ui.G.addDays(rehearsal.due,slip);
    ui.form('Shift target dates',(opening?'<p>Opening day · '+esc(ui.date(opening))+'</p>':'')+(run?'<p>Rehearsal target · '+esc(ui.date(run))+'</p>':'')+'<p>Your follow-ups keep their dates.</p>','Use these targets',()=>ui.host.change(p=>{
      const moved=opening?ui.G.setBlank(p,ui.K,'opening_date',opening):p;
      return run?ui.G.dateStep(moved,ui.K,rehearsal.id,run):moved;
    }));
  };
  ui.actions.leanLaunch=()=>{
    const g=ui.guide(), choices=g.vision.services.filter(s=>s.intent==='open').flatMap(s=>{
      const visits=s.treatments.filter(t=>(t.selected && t.intent==='open') || (t.intent!=='later' && t.intent!=='considering' && g.vision.offerings.some(o=>o.visit===t.id && o.service===s.id)));
      return visits.length?visits.map(t=>[t.id,t.name]):[[s.id,s.name]];
    });
    if(!choices.length)return ui.host.showTab('services');
    const blocked=g.roadmap.callbacks.find(r=>r.id===g.feasibility.blocker?.id && r.service);
    ui.form('Move to after opening',ui.chips('Which service will wait?','service',choices,blocked?.service || choices[0][0])+'<p>Your opening date stays in place. Keep purchases and quotes for later.</p>','Move selected service',f=>ui.host.change(p=>{
      const id=f.get('service');
      return id?ui.G.deferOpeningService(p,ui.K,id,g.asOf):p;
    }));
  };
  /* My Decision Log: on this device only. The PDF is saved to her device; nothing here is sent anywhere. */
  ui.actions.decisionLog=()=>{
    const g=ui.guide(), pages=ui.G.decisionLogPages(g);
    const sheet=ui.sheet('My Decision Log',pages.map(page=>'<section class="fu-log"><h3>'+esc(page.title)+'</h3>'+page.blocks.map(b=>'<p>'+(b.label?'<strong>'+esc(b.label)+'</strong><br>':'')+esc(b.text)+'</p>').join('')+'</section>').join('')+
      '<button class="cx-button primary" data-log-pdf>Download PDF</button>');
    sheet.querySelector('[data-log-pdf]').onclick=()=>ui.host.saveFile(window.MMPdf.buildGuide({title:'My Decision Log',documentLabel:'My Decision Log',owner:g.practiceName||'My practice',footerNote:ui.date(g.asOf),pages}),'application/pdf','my-decision-log.pdf');
  };
})(window.MMConnected);
