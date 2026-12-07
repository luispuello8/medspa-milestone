/* Follow-ups, replies, suite terms and My Decision Log. One evaluated plan feeds all of them.
   A follow-up is one task and one party (Suite A, Suite B, an insurer, a supplier, a device): its key is
   "<task id>" or "<task id>@<target>" (docs/contracts/connected-engine.md, 14). Every button carries that key, so
   Suite B's buttons never touch Suite A's follow-up.
   Four separate records, never mixed: "+ This week" plans work, "Set follow-up" records an answer she is owed,
   "Log reply" keeps what the person said, and the tick completes the task (the existing rules). */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const find=id=>ui.guide().roadmap.items.find(i=>i.id===id);
  const split=arg=>{const s=String(arg||''), at=s.indexOf('@');return at<0?{id:s,target:''}:{id:s.slice(0,at),target:s.slice(at+1)};};
  const keyOf=(id,target)=>target?id+'@'+target:id;
  const followUpOf=(item,target)=>item&&item.followUps.find(f=>f.target===(target||''));
  const usd=a=>a===null||a===undefined?'':'$'+(Number.isInteger(a)?a.toLocaleString('en-US'):Number(a).toFixed(2));
  /* Choices as chips, never a native dropdown (Lu, December 2). Radio inputs, so the form reads them as one value. */
  ui.chips=(label,name,choices,value)=>'<fieldset class="fu-chips"><legend>'+esc(label)+'</legend>'+choices.map(([id,text])=>
    '<label><input type="radio" name="'+esc(name)+'" value="'+esc(id)+'"'+(id===value?' checked':'')+'><span>'+esc(text)+'</span></label>').join('')+'</fieldset>';

  /* The follow-up controls on a task: one row per party she is waiting on, then a way to add another. */
  ui.callbackControl=item=>{
    if(!item.canFollowUp || item.done || item.state==='skipped')return '';
    const rows=item.followUps.map(f=>'<div class="fu-row'+(f.overdue?' is-overdue':'')+'"><p><strong>'+esc(f.targetLabel || 'Follow-up')+'</strong> · '+(f.overdue?'Overdue since ':'Follow up ')+esc(ui.date(f.date))+
      (f.subject?'<br><small>'+esc(f.subject)+'</small>':'')+'</p><div class="fu-controls">'+button('Log reply','callbackReply',f.key)+button('Change date','callbackDate',f.key)+'</div></div>').join('');
    const waiting=new Set(item.followUps.map(f=>f.target));
    const free=item.targets.filter(x=>!waiting.has(x.id));
    const add=item.targets.length? (free.length?button(item.followUps.length?'Follow up with someone else':'Set follow-up','callbackDate',item.id+'@'):'')
      : (item.followUps.length?'':button('Set follow-up','callbackDate',item.id));
    const credited=item.credited.length?'<p class="fu-credit">Already yours: '+esc(item.credited.join(', '))+'</p>':'';
    return '<div class="fu-block">'+rows+credited+(add?'<div class="fu-controls">'+add+'</div>':'')+'</div>';
  };
  function replaceSheet(open){
    const current=Array.from(document.querySelectorAll('.c-layer.is-open')).pop();
    if(current)ui.host.closeThen(current,open);else open();
  }
  /* Set or move one follow-up. With a key it moves that one; with a task id she picks who she is waiting on. */
  ui.actions.callbackDate=arg=>{
    const {id,target}=split(arg), item=find(id);
    if(!item?.canFollowUp || !ui.host.canWrite())return;
    // "<id>@" (nothing after the @) asks for a new follow-up with a party she picks; any other key moves that one.
    const existing=/@$/.test(String(arg))?null:followUpOf(item,target);
    replaceSheet(()=>{
      const today=ui.guide().asOf, taken=new Set(item.followUps.map(f=>f.target));
      const who=existing?(existing.targetLabel?'<p class="fu-who">'+esc(existing.targetLabel)+'</p>':'')
        :item.targets.length?ui.chips('Who are you waiting on?','target',item.targets.filter(x=>!taken.has(x.id)).map(x=>[x.id,x.label]),(item.targets.find(x=>!taken.has(x.id)&&x.picked)||item.targets.find(x=>!taken.has(x.id))||{}).id||''):'';
      const sheet=ui.form('Follow up',who+ui.field('What needs an answer?','subject',existing?.subject || item.title,'type="text" required maxlength="120"')+
        '<div class="fu-controls"><button type="button" data-offset="1">Tomorrow</button><button type="button" data-offset="3">In 3 days</button><button type="button" data-offset="7">Next week</button></div>'+
        ui.field('Follow-up date','day',existing?.date || '', 'type="date" required min="'+(existing&&existing.date<today?existing.date:today)+'"'),'Save follow-up',f=>{
          const current=find(id);
          if(!current?.canFollowUp || current.done || current.state==='skipped')return;
          const to=existing?target:String(f.get('target')||'');
          if(current.targets.length && !existing && !to)return false;
          ui.host.change(p=>ui.G.scheduleCallback(p,ui.K,id,f.get('day'),f.get('subject'),to));
        });
      for(const chip of sheet.querySelectorAll('[data-offset]'))chip.onclick=()=>{sheet.querySelector('[name=day]').value=ui.G.addDays(today,Number(chip.dataset.offset))};
    });
  };
  ui.actions.callbackCopy=async arg=>{
    const {id,target}=split(arg), item=find(id), f=followUpOf(item,target);
    if(!f)return;
    const message='Hi, I’m following up about '+(f.subject || item.title)+'. Could you confirm the details in writing? Thank you.';
    try{await navigator.clipboard.writeText(message);ui.host.toast('Follow-up copied');}
    catch{ui.sheet('Copy follow-up','<textarea aria-label="Follow-up message" readonly>'+esc(message)+'</textarea>');}
  };
  /* What the person said. It closes this one follow-up and keeps her words in her log; the task stays hers to tick. */
  ui.actions.callbackReply=arg=>{
    const {id,target}=split(arg), item=find(id), f=followUpOf(item,target);
    if(!f || !ui.host.canWrite())return;
    replaceSheet(()=>{
      const sheet=ui.form('Log reply','<p class="fu-who">'+esc([f.targetLabel,f.subject || item.title].filter(Boolean).join(' · '))+'</p><label class="cx-field">What did you hear back?<textarea required maxlength="300" name="answer"></textarea></label>'+
        '<button type="button" class="wd-button" data-reschedule>Still waiting? Change date</button>','Save reply',form=>{
          const reply=String(form.get('answer')).trim();
          if(!reply)return false;
          ui.host.change(p=>ui.G.logCallbackReply(p,ui.K,id,ui.guide().asOf,reply,target));
        });
      sheet.querySelector('[data-reschedule]').onclick=()=>ui.actions.callbackDate(keyOf(id,target));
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
        '<div data-terms></div><div data-preview></div><button class="cx-button primary" name="apply" value="quote">Save terms</button> <button class="cx-button" name="apply" value="choose" data-choose>Use for opening</button></form>');
      const form=sheet.querySelector('form');
      const suite=()=>form.querySelector('[name=suite]:checked')?.value || start;
      function load(){
        const s=spaces.find(x=>x.id===suite())||{};
        form.querySelector('[data-preview]').innerHTML='';
        form.querySelector('[data-choose]').hidden=!!s.picked;
        form.querySelector('[data-terms]').innerHTML=ui.field('Suite name','name',s.name || '', 'required maxlength="60" type="text"')+
          ui.field('Quoted monthly rent','rent',s.rent ?? '')+
          ui.chips('Laundry','laundry',[['','Need to confirm'],['included','Included in rent'],['monthly','Monthly fee'],['load','Per load'],['offsite','No laundry on site']],s.laundry || '')+
          ui.field('Quoted laundry rate','rate',s.laundryRate ?? '')+ui.field('Expected loads per month','loads',s.loadsPerMonth ?? '', 'type="number" min="0" max="1000" step="1"')+
          ui.chips('Sink installation','sink',[['','Need to confirm'],['existing','Already installed'],['landlord','Landlord covers it'],['founder','I cover it']],s.sinkCost || '')+
          '<p>'+(s.picked?'This is your opening space. Its terms feed Money.':'Saving terms keeps this suite for comparison. Money changes only when you use it for opening.')+'</p>';
        function rates(){const unit=form.querySelector('[name=laundry]:checked')?.value||'';form.elements.rate.closest('label').hidden=!['load','monthly'].includes(unit);form.elements.loads.closest('label').hidden=unit!=='load';}
        for(const r of form.querySelectorAll('[name=laundry]'))r.onchange=rates;rates();
      }
      for(const r of form.querySelectorAll('[name=suite]'))r.onchange=load;load();
      const valuesOf=f=>({name:f.get('name'),rent:f.get('rent') || null,laundry:f.get('laundry')||'',laundryRate:f.get('rate') || null,
        loadsPerMonth:f.get('loads')===''||f.get('loads')===null?null:Number(f.get('loads')),sinkCost:f.get('sink')||'',termsOn:ui.guide().asOf});
      form.onsubmit=e=>{
        e.preventDefault();if(!ui.host.canWrite())return;
        const f=new FormData(form), id=suite(), on=ui.guide().asOf, values=valuesOf(f);
        const confirm=e.submitter?.value==='confirm', choose=e.submitter?.value==='choose';
        // First tap on "Use for opening": save her terms, then show what Money would change and ask once more.
        if(choose){
          ui.host.change(p=>ui.G.recordSuiteTerms(p,ui.K,id,values,on,summaryOf(values,false)),true);
          const preview=ui.host.spacePickPreview?ui.host.spacePickPreview(id):null;
          form.querySelector('[data-preview]').innerHTML=previewHtml(preview)+'<button class="cx-button primary" name="apply" value="confirm">Use '+esc(values.name||'this suite')+' for opening</button>';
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
      values.laundry==='included'?'Laundry included':values.laundry==='monthly'?'Laundry monthly fee'+(values.laundryRate?' $'+values.laundryRate:''):values.laundry==='load'?'Laundry per load'+(values.laundryRate?' $'+values.laundryRate:'')+(values.loadsPerMonth!==null?', '+values.loadsPerMonth+' loads a month':''):values.laundry==='offsite'?'No laundry on site':'',
      values.sinkCost==='existing'?'Sink already installed':values.sinkCost==='landlord'?'Landlord covers the sink':values.sinkCost==='founder'?'You cover the sink':''].filter(Boolean).join(' · ');
  }
  /* My Decision Log: on this device only. The PDF is saved to her device; nothing here is sent anywhere. */
  ui.actions.decisionLog=()=>{
    const g=ui.guide(), pages=ui.G.decisionLogPages(g);
    const sheet=ui.sheet('My Decision Log',pages.map(page=>'<section class="fu-log"><h3>'+esc(page.title)+'</h3>'+page.blocks.map(b=>'<p>'+(b.label?'<strong>'+esc(b.label)+'</strong><br>':'')+esc(b.text)+'</p>').join('')+'</section>').join('')+
      '<button class="cx-button primary" data-log-pdf>Download PDF</button>');
    sheet.querySelector('[data-log-pdf]').onclick=()=>ui.host.saveFile(window.MMPdf.buildGuide({title:'My Decision Log',documentLabel:'My Decision Log',owner:g.practiceName||'My practice',footerNote:ui.date(g.asOf),pages}),'application/pdf','my-decision-log.pdf');
  };
})(window.MMConnected);
