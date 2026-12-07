/* Task callbacks, the weekly desk and the local decision log share the same evaluated plan. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const find=id=>ui.guide().roadmap.items.find(i=>i.id===id);
  ui.callbackControl=item=>(item.followUp || (item.canFollowUp && !item.done)) && item.state!=='skipped'
    ? '<div class="fu-controls">'+button(item.followUp?'Follow up '+ui.date(item.followUp.date):'Set follow-up','callbackDate',item.id)+
      (item.followUp?button('Log reply','callbackReply',item.id):'')+'</div>':'';
  function replaceSheet(open){
    const current=Array.from(document.querySelectorAll('.c-layer.is-open')).pop();
    if(current)ui.host.closeThen(current,open);else open();
  }
  ui.actions.callbackDate=id=>{
    const item=find(id);
    if(!(item?.canFollowUp || item?.followUp) || !ui.host.canWrite())return;
    replaceSheet(()=>{
      const today=ui.guide().asOf;
      const services=ui.guide().vision.services.filter(s=>s.intent==='open').flatMap(s=>[[s.id,s.name],...s.treatments.filter(t=>t.selected && t.intent==='open').map(t=>[t.id,t.name])]);
      const sheet=ui.form('Follow up',ui.field('What needs an answer?','subject',item.followUp?.subject || item.title,'type="text" required maxlength="120"')+
        '<div class="fu-controls"><button type="button" data-offset="1">Tomorrow</button><button type="button" data-offset="3">In 3 days</button></div>'+
        (item.wait?.kind ? ui.field('Quoted lead time in calendar days (optional)','days',item.wait.toldDays || '','type="number" min="1" max="730" step="1"')+
          ui.select('Which service depends on this?','service',[['','My whole practice'],...services],item.followUp?.service || '')+
          (item.kind==='step' && !item.done?'<label class="cx-choice"><input type="checkbox" name="submitted"> I placed the order or submitted the request</label>':''):'')+
        ui.field('Follow-up date','day',item.followUp?.date || '', 'type="date" required min="'+today+'"'),'Save follow-up',f=>{
          const current=find(id);
          if(!(current?.canFollowUp || current?.followUp) || (current.done && !current.followUp) || current.state==='skipped')return;
          ui.host.change(p=>{
            let next=p;
            if(f.has('days'))next=ui.G.setWaitDays(next,ui.K,id,f.get('days'));
            if(f.has('submitted')) {
              next=ui.G.startWait(next,ui.K,id,item.wait.startedOn || today);
              if (!['step:bed-receive','step:sup-receive'].includes(id)) next=ui.G.setStep(next,ui.K,id,true,today);
            }
            return ui.G.scheduleCallback(next,ui.K,id,f.get('day'),f.get('subject'),f.get('service'));
          });
        });
      for(const chip of sheet.querySelectorAll('[data-offset]'))chip.onclick=()=>{sheet.querySelector('[name=day]').value=ui.G.addDays(today,Number(chip.dataset.offset))};
    });
  };
  ui.actions.callbackNudge=id=>{
    if(!ui.host.canWrite()) return;
    const g=ui.guide(), monday=ui.G.addDays(g.desk.weekOf,7);
    ui.host.change(p=>ui.G.nudgeCallback(p,ui.K,id,g.asOf,monday));
    ui.host.refresh();ui.host.toast('Follow-up moved to '+ui.date(monday));
  };
  ui.actions.callbackCopy=async id=>{
    const item=find(id);
    if(!item?.followUp)return;
    const message='Hi, I’m following up about '+(item.followUp.subject || item.title)+'. Could you confirm the details in writing? Thank you.';
    try{await navigator.clipboard.writeText(message);ui.host.toast('Follow-up copied');}
    catch{ui.sheet('Copy follow-up','<textarea aria-label="Follow-up message" readonly>'+esc(message)+'</textarea>');}
  };
  ui.actions.callbackReply=id=>{
    const item=find(id);
    if(!item?.followUp || !ui.host.canWrite())return;
    replaceSheet(()=>{
      const suite=item.followUp.suite && ui.guide().spaces.items.find(s=>s.id===item.followUp.suite);
      const quote=suite?'<details><summary>Update confirmed terms for '+esc(suite.name || suite.id)+'</summary>'+
        ui.field('Monthly rent ($)','rent',suite.rent ?? '')+ui.field('One-time deposit ($)','deposit',suite.deposit ?? '')+'</details>':'';
      const sheet=ui.form('Log reply','<p>'+esc(item.followUp.subject || item.title)+'</p><label class="cx-field">What did you hear back?<textarea required maxlength="300" name="answer"></textarea></label>'+quote+
        '<button type="button" class="wd-button" data-reschedule>Still waiting? Change date</button>','Save reply',f=>{
          const reply=String(f.get('answer')).trim();
          if(!reply)return false;
          const on=ui.guide().asOf;
          ui.host.change(p=>{
            if(!p.ext?.roadmap?.callbacks?.[id])return p;
            let next=p;
            if(suite){
              const rent=f.get('rent')===''?null:Number(f.get('rent'));
              const deposit=f.get('deposit')===''?null:Number(f.get('deposit'));
              if(rent!==suite.rent || deposit!==(suite.deposit ?? null))next=ui.G.recordSuiteTerms(next,ui.K,suite.id,{rent,deposit,termsOn:on},on,'Updated confirmed terms for '+(suite.name || suite.id));
            }
            next=ui.G.logCallbackReply(next,ui.K,id,on,reply);
            return id==='step:space-included'?ui.G.setStep(next,ui.K,id,true,on):next;
          });
        });
      sheet.querySelector('[data-reschedule]').onclick=()=>ui.actions.callbackDate(id);
    });
  };
  ui.actions.suiteTerms=()=>{
    const spaces=ui.guide().spaces.items;
    const free=['s1','s2','s3','s4'].find(id=>!spaces.some(s=>s.id===id));
    const choices=spaces.map(s=>[s.id,s.name || 'Space '+s.id.slice(1)]);
    if(free)choices.push([free,'New suite']);
    if(!choices.length)return;
    replaceSheet(()=>{
      const sheet=ui.sheet('Suite terms','<form>'+ui.select('Space','suite',choices,spaces.find(s=>s.picked)?.id || choices[0][0])+
        '<div data-terms></div><button class="cx-button primary" name="apply" value="quote">Save terms</button> <button class="cx-button" name="apply" value="choose">Use for opening</button></form>');
      const form=sheet.querySelector('form'), select=form.elements.suite;
      function load(){
        const s=spaces.find(s=>s.id===select.value)||{};
        form.querySelector('[data-terms]').innerHTML=ui.field('Suite name','name',s.name || '', 'required maxlength="60" type="text"')+
          ui.field('Quoted monthly rent','rent',s.rent ?? '')+ui.field('One-time security deposit','deposit',s.deposit ?? '')+
          ui.select('Laundry','laundry',[['','Need to confirm'],['included','Included in rent'],['monthly','Monthly fee'],['load','Per load'],['offsite','No on-site laundry']],s.laundry || '')+
          ui.field('Quoted laundry rate','rate',s.laundryRate ?? '')+ui.field('Expected loads per month','loads',s.loadsPerMonth ?? '', 'type="number" min="0" max="1000" step="1"')+
          ui.select('Sink installation','sink',[['','Need to confirm'],['existing','Already installed'],['landlord','Landlord covers it'],['founder','I cover it']],s.sinkCost || '')+
          '<p>'+ (s.picked?'This is your opening space. Its terms feed Money.':'Keep a quote for comparison or use this suite for your opening budget.')+'</p>';
        function rates(){const unit=form.elements.laundry.value;form.elements.rate.closest('label').hidden=!['load','monthly'].includes(unit);form.elements.loads.closest('label').hidden=unit!=='load';}
        form.elements.laundry.onchange=rates;rates();
      }
      select.onchange=load;load();
      form.onsubmit=e=>{
        e.preventDefault();if(!ui.host.canWrite())return;
        const f=new FormData(form), chosen=e.submitter?.value==='choose', on=ui.guide().asOf;
        const values={name:f.get('name'),deposit:f.get('deposit') || null,rent:f.get('rent') || null,laundry:f.get('laundry'),laundryRate:f.get('rate') || null,
          loadsPerMonth:f.get('loads')===''?null:Number(f.get('loads')),sinkCost:f.get('sink'),termsOn:on};
        if(chosen)values.picked=true;
        const suiteName=values.name || 'Suite';
        const summary=[chosen?'Selected '+suiteName+' for opening':'Saved terms for '+suiteName,
          values.rent!==null?'$'+values.rent+' per month':'',values.laundry==='included'?'Laundry included':'',
          values.sinkCost?'Sink: '+values.sinkCost:''].filter(Boolean).join(' · ');
        ui.host.change(p=>ui.G.recordSuiteTerms(p,ui.K,select.value,values,on,summary));
        ui.host.closeThen(sheet,ui.host.refresh);
      };
    });
  };
  ui.actions.createPackage=()=>{
    const v=ui.guide().vision, offers=v.offerings.filter(o=>o.kind==='treatment' && o.status==='ready');
    if(v.myMenu.locked || !offers.length)return;
    ui.form('Add a package',ui.field('Package name','name','','type="text" required maxlength="60"')+
      ui.select('Treatment','item',offers.map(o=>[o.id,o.label]),offers[0].id)+
      ui.field('Visits in package','visits',3,'type="number" required min="1" max="99" step="1"')+
      ui.field('Total package price ($)','amount','','type="number" required min="0" max="1000000" step=".01"'),
      'Save package',f=>{
        const o=ui.guide().vision.offerings.find(o=>o.id===f.get('item'));
        if(!o || ui.guide().vision.myMenu.locked)return false;
        ui.host.change(p=>ui.G.setOffering(p,ui.K,{name:f.get('name'),service:o.service,kind:'package',includes:[{offering:o.id,qty:Number(f.get('visits'))}],amount:Number(f.get('amount')),status:'ready'},ui.guide().asOf));
      });
  };
  ui.actions.shiftTargets=()=>{
    const g=ui.guide(), slip=g.feasibility.blocker?.days;
    if (!slip)return;
    const rehearsal=g.roadmap.items.find(i=>i.id==='step:open-test' && !i.calendarSynced);
    const opening=g.openingDate && ui.G.addDays(g.openingDate,slip), run=rehearsal?.due && ui.G.addDays(rehearsal.due,slip);
    ui.form('Shift target dates',(opening?'<p>Opening day · '+esc(ui.date(opening))+'</p>':'')+(run?'<p>Rehearsal target · '+esc(ui.date(run))+'</p>':'')+'<p>Your callbacks keep their dates.</p>','Use these targets',()=>ui.host.change(p=>{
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
    ui.form('Move to after opening',ui.select('Which service will wait?','service',choices,g.roadmap.callbacks.find(i=>i.id===g.feasibility.blocker?.id)?.followUp.service || choices[0][0])+'<p>Your opening date stays in place. Keep purchases and quotes for later.</p>','Move selected service',f=>ui.host.change(p=>{
      const id=f.get('service');
      return ui.G.deferOpeningService(p,ui.K,id,g.asOf);
    }));
  };
  ui.actions.decisionLog=()=>{
    const g=ui.guide(), pages=ui.G.decisionLogPages(g);
    const sheet=ui.sheet('My Decision Log',pages.map(page=>'<section class="fu-log"><h3>'+esc(page.title)+'</h3>'+page.blocks.map(b=>'<p><strong>'+esc(b.label)+'</strong><br>'+esc(b.text)+'</p>').join('')+'</section>').join('')+
      '<button class="cx-button primary" data-log-pdf>Download PDF</button>');
    sheet.querySelector('[data-log-pdf]').onclick=()=>ui.host.saveFile(window.MMPdf.buildGuide({title:'My Decision Log',documentLabel:'My Decision Log',owner:g.practiceName||'My practice',footerNote:ui.date(g.asOf),pages}),'application/pdf','my-decision-log.pdf');
  };
})(window.MMConnected);
