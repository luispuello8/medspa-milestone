/* Task sheets are views of the current roadmap, answers, safety records and Money ledger. */
(function(ui){
  'use strict';
  const {esc,button}=ui;
  const tags=names=>names.map(name=>'<span class="task-tag">'+esc(name)+'</span>').join('');
  const block=(title,body)=>body?'<section class="task-section"><h3>'+esc(title)+'</h3>'+body+'</section>':'';
  function fact(label,value){
    return '<div class="task-fact"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>';
  }
  function figure(line){
    if(line.state==='skipped')return 'Does not apply';
    if(line.amount==null)return 'Amount needed';
    const value=line.amount.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
    return value+(line.cadence==='monthly'?' / month':'')+(line.evidence==='estimate'?' est.':'');
  }
  ui.taskMoney=(item)=>block('Money',(item.costRefs||[]).map(line=>
    '<button type="button" class="task-linked" data-cx="taskExpense" data-id="'+esc(item.id+'|'+line.id)+'"><span><small>'+esc(line.cadence==='monthly'?'Monthly':'To open')+'</small><strong>'+esc(line.label)+'</strong><small>View in Money ›</small></span><b>'+esc(figure(line))+'</b></button>'
  ).join(''));
  ui.actions.taskExpense=key=>{
    const [taskId,expenseId]=key.split('|');
    const getLine=()=>ui.G.milestoneItem(ui.guide(),taskId)?.costRefs.find(l=>l.id===expenseId);
    if(!getLine())return;
    const sheet=ui.sheet('Money','<div class="task-record" data-task-expense></div>');
    sheet._render=()=>{
      const line=getLine(), region=sheet.querySelector('[data-task-expense]');
      if(!line){region.textContent='This expense is no longer on this task.';return;}
      const entry=ui.guide().money.expenses[expenseId];
      region.innerHTML=tags([line.cadence==='monthly'?'Monthly':'To open'])+
        '<h3>'+esc(line.label)+'</h3>'+fact('In your opening plan',figure(line))+
        (entry?.evidence==='paid'?'<p>Payment recorded in Money.</p>':'')+
        (ui.host.canWrite() && line.state!=='skipped' && line.evidence!=='paid'
          ?button(entry?'Edit cost':'Add amount','taskExpenseEdit',key,'primary'):'');
    };
    sheet._render();
  };
  ui.actions.taskExpenseEdit=key=>{
    const [taskId,id]=key.split('|'),g=ui.guide();
    const line=ui.G.milestoneItem(g,taskId)?.costRefs.find(l=>l.id===id);
    if(!line || !ui.host.canWrite())return;
    if(g.money.expenses[id])return ui.actions.ledgerItem(id);
    if(!g.money[line.cadence==='monthly'?'monthly':'setup'].more.some(l=>l.id===id))return;
    ui.form(line.label,ui.field(line.cadence==='monthly'?'Monthly quote ($)':'One-time quote ($)','amount','','type="number" min="0" max="1000000" step=".01" required'),'Save quote',f=>{
      if(ui.guide().money.expenses[id]){ui.host.toast('This cost changed. Reopen it to see the saved amount.');return false;}
      ui.host.change(p=>ui.G.setCost(p,ui.K,id,{kind:'quote',amount:Number(f.get('amount'))},ui.host.today()));
    });
  };
  function taskBody(g,item,target){
    const id=item.id, safe=g.safety.credentials.services.items.find(i=>i.id===id);
    const record=g.comply.find(r=>r.id===id);
    const guide=ui.G.milestoneTaskGuide(g,id),known=ui.G.taskConfirmation(g,id);
    const step=g.areas.find(a=>a.id===item.areaId)?.steps.find(s=>s.id===id);
    const source=item.answeredBy || (item.completionSource==='foundation'?'From My Profile':'');
    const saved=[source?fact('Already answered',source):'',record?.savedNote?fact('Your record',record.savedNote):'',
      step?.note?fact('Your note',step.note):'',...(known?.answers||[]).map(v=>fact('From your plan',v))];
    if(record && record.status!=='todo')saved.push(fact('Record status',record.status==='onfile'?'On file':'Does not apply'));
    if(record?.renews)saved.push(fact('Renewal or reorder date',ui.date(record.renews)));
    const decision=g.areas.flatMap(a=>a.decisions||[]).find(d=>d.id===id);
    const choice=decision?.options.find(o=>o.id===decision.chosen?.option);
    if(choice)saved.push(fact('Your choice',choice.label || choice.title || choice.name));
    const party=item.targets.find(t=>t.id===target)?.label;
    const questions=ui.G.hasMilestoneQuestions(id)?ui.answerList(g,id,target):'';
    const others=(guide?.related||[]).filter(r=>!item.costRefs.some(cost=>cost.label===r.label)).map(r=>fact(r.label,r.note)).join('');
    const action=record?'Edit record':item.kind==='decision'?(item.done?'Review decision':'Make this decision'):item.done?'Review task':'Work on this task';
    // The sheet reads in one order (Claude, Build 137): its title, one quiet line of where and what kind, what to do,
    // why, her saved details under small labels, then one filled button.
    const why=item.whyFirst||item.why||'';
    const meta=[item.tileLabel,...(safe?.serviceNames||[]),party,item.kind==='decision'?'A decision to make':item.kind==='paperwork'?'A record to keep':'',item.minutes?'About '+item.minutes+' min':''].filter(Boolean);
    if(id==='step:space-included')return ui.rentEditor(g,item,target)+'<details class="task-section"><summary>Suite terms and task options</summary>'+ui.taskMoney(item)+button('Review suite terms','logAnswers',id+'@'+(target||g.room.suites.find(s=>s.state==='chosen')?.id||''))+'<button class="cx-button" data-task-options>Task options</button></details>';
    return '<p class="task-meta">'+meta.map(esc).join(' · ')+'</p>'+
      (item.how?'<p class="task-intro">'+esc(item.how)+'</p>':'')+
      (!item.done && item.state!=='skipped' && why && why!==item.how?'<p class="task-why"><b>'+(item.whyFirst && item.whyFirst!==item.why?'Why now':'Why it matters')+'</b> '+esc(why)+'</p>':'')+
      block('From your plan',saved.join('')+others)+
      (questions?block('Your questions',questions):'')+
      ui.taskMoney(item)+
      (item.followUps||[]).map(f=>fact('Follow up '+ui.date(f.date),f.targetLabel || f.subject || item.title)).join('')+
      (record?.link?ui.link(record.link,record.linkLabel):'')+
      '<div class="task-actions"><button type="button" class="cx-button primary wide" data-task-work>'+esc(action)+'</button>'+
      '<button type="button" class="cx-button" data-task-options>Task options</button></div>';
  }
  ui.taskDetail=(id,target='')=>{
    if(ui.supportsTaskSheet(ui.guide().sheet?.tasks[id]))return ui.openTaskSheet(id,target);
    const item=ui.G.milestoneItem(ui.guide(),id);
    if(!item)return;
    const sheet=ui.sheet(id==='comp:waste'?'Sharps pickup':item.title,'<div class="task-record" data-task-record></div>');
    const body=sheet.querySelector('[data-task-record]');
    let party=target, payoff='';
    sheet._render=()=>{
      party=body.querySelector('[data-mq-task]')?.dataset.mqTarget ?? party;
      const g=ui.guide(),fresh=ui.G.milestoneItem(g,id);
      if(!fresh){body.textContent='This task is no longer on your opening plan.';return;}
      body.innerHTML=taskBody(g,fresh,party);
      if(payoff){const anchor=body.querySelector('[data-rent-suite] fieldset');if(anchor)anchor.insertAdjacentHTML('afterend',payoff);else body.insertAdjacentHTML('afterbegin',payoff);}
    };
    sheet._render();
    sheet.addEventListener('submit',e=>{
      if(!e.target.matches('[data-rent-suite]'))return;
      e.preventDefault();
      const lines=ui.saveRent(e.target,id);
      if(lines){payoff=ui.payoffCard(lines,true);sheet._render();ui.host.refresh();body.querySelector('.le-payoff')?.scrollIntoView({block:'nearest'});}
    });
    sheet.addEventListener('milestone-answer-saved',()=>{
      const count=ui.G.milestoneAnswers(ui.guide(),id,party)?.questions.filter(q=>q.active && q.state==='answered').length;
      if(count===undefined)return;
      payoff=ui.payoffCard(['Answer saved to your opening plan.',count+' '+(count===1?'question answered':'questions answered')+' for this task.']);
      sheet._render();
    });
    sheet.addEventListener('click',e=>{
      const target=e.target.closest('[data-rent-target]');
      if(target){party=target.dataset.rentTarget;payoff='';body.innerHTML=taskBody(ui.guide(),ui.G.milestoneItem(ui.guide(),id),party);return;}
      if(e.target.closest('[data-payoff-money]'))return ui.host.closeThen(sheet,()=>ui.host.showTab('money',()=>ui.actions.moneyPane('setup')));

      if(e.target.closest('[data-task-options]'))return window.MMWeekDesk.detail(ui.host,id,true,party);
      if(!e.target.closest('[data-task-work]'))return;
      if(ui.G.roomTaskGuide(ui.guide(),id))return window.MMWeekDesk.roomWork(ui.host,id,party);
      const previous=ui.G.milestoneItem(ui.guide(),id);
      ui.returnTo(()=>{
        const updated=ui.G.milestoneItem(ui.guide(),id);
        if(!updated || previous.done===updated.done)return;
        const next=ui.taskDetail(id,party);
        const left=ui.guide().roadmap.counts.open;
        next?.querySelector('[data-task-record]')?.insertAdjacentHTML('afterbegin',ui.payoffCard([updated.title+' is complete.',left+' '+(left===1?'step':'steps')+' left in your opening plan.']));
      });
      if(item.kind==='paperwork')return ui.editSafetyRecord(id);
      if(ui.G.milestoneItem(ui.guide(),id)?.done)return window.MMWeekDesk.detail(ui.host,id,true,party);
      ui.host.openWeekItem(id);
    });
    return sheet;
  };
  // scope 'services' (Build 241, the Binder's Service Safety chapter): only the records her services bring.
  ui.safetyOverview=(g,scope)=>{
    const c=g.safety.credentials, items=scope==='services'?c.services.items:c.services.items.concat(c.general.items);
    function row(i){
      const answers=ui.G.hasMilestoneQuestions(i.id)?ui.G.milestoneAnswers(g,i.id)?.questions:[];
      const next=answers?.find(q=>q.active && q.state==='open');
      const provider=i.id==='comp:waste' && answers?.find(q=>q.id==='prompt-1' && q.state==='answered');
      const status=i.skipped?'Does not apply':i.expired?'On file · expired · renewal needed':i.done?'On file':provider?'Pickup provider: '+provider.answer:(next?.text || 'To confirm');
      return '<button type="button" class="ss-row" data-cx="safetyItem" data-id="'+esc(i.id)+'"><span><strong>'+esc(i.title)+'</strong><small>'+esc(status)+'</small></span><span class="oi-edit">View</span></button>';
    }
    const groups=new Map();
    for(const i of items){
      const label=i.serviceNames?.join(' · ') || 'Your practice';
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push(i);
    }
    const unresolved=[...groups].map(([label,items])=>{
      const rows=items.filter(i=>(!i.done||i.expired)&&!i.skipped);
      if(!rows.length)return '';
      return '<section class="ss-group"><h3>'+esc(label)+'</h3>'+rows.slice(0,3).map(row).join('')+(rows.length>3?'<details class="ss-more"><summary>See '+(rows.length-3)+' more</summary>'+rows.slice(3).map(row).join('')+'</details>':'')+'</section>';
    }).join('');
    const allRecords=[...groups].map(([label,rows])=>'<details class="task-service"><summary>'+esc(label)+'</summary>'+rows.map(row).join('')+'</details>').join('');
    const notes=[];
    for(const i of items){
      const record=g.comply.find(r=>r.id===i.id);
      if(record?.savedNote)notes.push(fact(i.title,record.savedNote));
    }
    for(const [key,q] of Object.entries(g.roadmap.questionAnswers||{})){
      if(q.answer && items.some(i=>key.startsWith(i.id+'#')))notes.push(fact(q.label || 'Saved answer',q.answer));
    }
    /* Short names so the three views fit on one row at phone width (the filter standard, Build 164). */
    const views=[['attention','To check',unresolved || '<p>No open items in your current list.</p>'],['records','All',allRecords ||'<p>Your practice records will appear here.</p>'],['notes','My notes',notes.join('') || '<p>Your saved safety notes and answers will appear here.</p>']];
    return '<section class="task-record task-safety"><p class="oi-lead">What to confirm before your first client.</p>'+
      '<div data-category-filter class="oi-filters" role="group" aria-label="Safety views">'+views.map(([key,label])=>'<button type="button" data-ss-view="'+key+'" aria-pressed="'+(key==='attention')+'">'+label+'</button>').join('')+'</div>'+
      views.map(([key,label,body])=>'<section aria-label="'+({attention:'Needs attention',records:'All records'}[key]||label)+'" data-ss-panel="'+key+'"'+(key==='attention'?'':' hidden')+'>'+body+'</section>').join('')+'</section>';
  };
  document.addEventListener('click',event=>{
    const tab=event.target.closest('[data-ss-view]');
    if(!tab)return;
    const region=tab.closest('.task-safety');
    for(const b of region.querySelectorAll('[data-ss-view]'))b.setAttribute('aria-pressed',String(b===tab));
    for(const panel of region.querySelectorAll('[data-ss-panel]'))panel.hidden=panel.dataset.ssPanel!==tab.dataset.ssView;
  });
})(window.MMConnected);
