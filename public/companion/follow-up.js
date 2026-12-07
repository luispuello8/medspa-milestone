/* Task callbacks, the weekly desk and the local decision log share the same evaluated plan. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const find=id=>ui.guide().roadmap.items.find(i=>i.id===id);
  ui.callbackControl=item=>item.canFollowUp && !item.done && item.state!=='skipped'
    ? '<div class="fu-controls">'+button(item.followUp?'Follow up '+ui.date(item.followUp.date):'Set follow-up','callbackDate',item.id)+
      (item.followUp?button('Log reply','callbackReply',item.id):'')+'</div>':'';
  function replaceSheet(open){
    const current=Array.from(document.querySelectorAll('.c-layer.is-open')).pop();
    if(current)ui.host.closeThen(current,open);else open();
  }
  ui.actions.callbackDate=id=>{
    const item=find(id);
    if(!item?.canFollowUp || !ui.host.canWrite())return;
    replaceSheet(()=>{
      const today=ui.guide().asOf;
      const sheet=ui.form('Follow up',ui.field('What needs an answer?','subject',item.followUp?.subject || item.title,'type="text" required maxlength="120"')+
        '<div class="fu-controls"><button type="button" data-offset="1">Tomorrow</button><button type="button" data-offset="3">In 3 days</button></div>'+
        ui.field('Follow-up date','day',item.followUp?.date || '', 'type="date" required min="'+today+'"'),'Save follow-up',f=>{
          const current=find(id);
          if(!current?.canFollowUp || current.done || current.state==='skipped')return;
          ui.host.change(p=>ui.G.scheduleCallback(p,ui.K,id,f.get('day'),f.get('subject')));
        });
      for(const chip of sheet.querySelectorAll('[data-offset]'))chip.onclick=()=>{sheet.querySelector('[name=day]').value=ui.G.addDays(today,Number(chip.dataset.offset))};
    });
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
      const sheet=ui.form('Log reply','<p>'+esc(item.followUp.subject || item.title)+'</p><label class="cx-field">What did you hear back?<textarea required maxlength="300" name="answer"></textarea></label>'+
        '<button type="button" class="wd-button" data-reschedule>Still waiting? Change date</button>','Save reply',f=>{
          const reply=String(f.get('answer')).trim();
          if(!reply)return false;
          ui.host.change(p=>ui.G.logCallbackReply(p,ui.K,id,ui.guide().asOf,reply));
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
          ui.field('Quoted monthly rent','rent',s.rent ?? '')+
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
        const values={name:f.get('name'),rent:f.get('rent') || null,laundry:f.get('laundry'),laundryRate:f.get('rate') || null,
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
  ui.actions.decisionLog=()=>{
    const g=ui.guide(), pages=ui.G.decisionLogPages(g);
    const sheet=ui.sheet('My Decision Log',pages.map(page=>'<section class="fu-log"><h3>'+esc(page.title)+'</h3>'+page.blocks.map(b=>'<p><strong>'+esc(b.label)+'</strong><br>'+esc(b.text)+'</p>').join('')+'</section>').join('')+
      '<button class="cx-button primary" data-log-pdf>Download PDF</button>');
    sheet.querySelector('[data-log-pdf]').onclick=()=>ui.host.saveFile(window.MMPdf.buildGuide({title:'My Decision Log',documentLabel:'My Decision Log',owner:g.practiceName||'My practice',footerNote:ui.date(g.asOf),pages}),'application/pdf','my-decision-log.pdf');
  };
})(window.MMConnected);
