/* The same question opens from a task, a Today card or a calendar follow-up. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  const states = {open:'Not answered yet', answered:'Answered', confirm:'Need to confirm'};
  function questionTitle(id,q){
    if(id==='comp:waste' && q.id==='prompt-1')return 'Who handles sharps pickup or mail-back?';
    if(id==='comp:waste' && q.id==='prompt-2')return 'What is your pickup schedule or mail-back arrangement?';
    return q.text;
  }
  function status(q) {
    return q.followUp ? (q.followUp.overdue ? 'Overdue since ' : 'Follow up ') + ui.host.fmt(q.followUp.date,'short') : states[q.state];
  }
  function list(g,id,target) {
    const model = ui.G.milestoneAnswers(g,id,target);
    if (!model) return '';
    const choice = model.targets.length ? '<div class="task-parties" role="group" aria-label="Answers for">'+
      [{id:'',label:'General'},...model.targets].map(t=>'<button type="button" data-mq-party="'+esc(t.id)+'" aria-pressed="'+(t.id===target)+'">'+esc(t.label)+'</button>').join('')+'</div>' : '';
    function row(q) {
      const next = q.active && q.key===model.questions.find(row=>row.active && row.state==='open')?.key;
      const body = (next?'<small class="task-next">Next question</small>':'')+'<strong>'+esc(questionTitle(id,q))+'</strong><small class="mq-'+esc(q.state)+'">'+esc(status(q))+'</small>'+
        (q.answer?'<span>'+esc(q.answer)+'</span>':'');
      return ui.host.canWrite() ? '<button type="button" class="mq-row" data-cx="milestoneAnswer" data-id="'+esc(q.key)+'">'+body+'</button>' : '<div class="mq-row">'+body+'</div>';
    }
    const active = model.questions.filter(q=>q.active), past = model.questions.filter(q=>!q.active);
    const body=choice+
      active.slice(0,2).map(row).join('')+(active.length>2?'<details><summary>More questions ('+(active.length-2)+')</summary>'+active.slice(2).map(row).join('')+'</details>':'')+
      (past.length?'<details><summary>Earlier questions ('+past.length+')</summary>'+past.map(row).join('')+'</details>':'')+
      (!active.length&&!past.length?'<p>No open questions for this task.</p>':'');
    const compact=matchMedia('(max-width:759px) and (max-height:720px)').matches;
    const content=compact ? '<details class="mq-disclosure"><summary>Review questions ('+model.questions.length+')</summary>'+body+'</details>' : body;
    return '<div class="mq-list" data-mq-task="'+esc(id)+'" data-mq-target="'+esc(target)+'">'+content+'</div>';
  }
  ui.answerList = (g,id,target='') => list(g,id,target);
  document.addEventListener('click',e=>{
    const picker=e.target.closest('[data-mq-party]');
    if (!picker) return;
    const region=picker.closest('[data-mq-task]');
    const container=region.parentElement;
    region.outerHTML=list(ui.guide(),region.dataset.mqTask,picker.dataset.mqParty);
    const details=container.querySelector('.mq-disclosure');if(details)details.open=true;
    container.querySelector('[data-mq-party][aria-pressed=true]')?.focus({preventScroll:true});
  });
  function refreshLists(id, key) {
    const g=ui.guide();
    for (const region of document.querySelectorAll('[data-mq-task]')) {
      if (region.dataset.mqTask!==id) continue;
      const container=region.parentElement, target=region.dataset.mqTarget;
      const opened=[...region.querySelectorAll('details')].map(d=>d.open);
      region.outerHTML=list(g,id,target);
      const current=container.querySelector('[data-mq-task]');
      current.querySelectorAll('details').forEach((d,i)=>{d.open=!!opened[i];});
      current.dispatchEvent(new CustomEvent('milestone-answer-saved',{bubbles:true}));
      const trigger=[...current.querySelectorAll('button')].find(b=>b.dataset.id===key);
      if(trigger && trigger.offsetParent)trigger.focus({preventScroll:true});
    }
  }
  ui.actions.milestoneAnswer = key => openQuestion(key,false);
  ui.openMilestoneReply = key => openQuestion(key,true);
  function openQuestion(key,reply) {
    if (!ui.host.canWrite()) return;
    const [head,target='']=key.split('@'), [id,question]=head.split('#');
    const g=ui.guide(), model=ui.G.milestoneAnswers(g,id,target);
    const q=model?.questions.find(q=>q.key===key);
    if (!q) return;
    const item=ui.G.milestoneItem(g,id);
    const party=model.targets.find(t=>t.id===target)?.label || '';
    const date=q.followUp?.date || '', pending=!reply && (q.state==='waiting' || q.state==='confirm');
    const title=questionTitle(id,q);
    const sheet=ui.sheet(reply?'Log reply':title,'<p class="mq-context">'+esc([item.title,party].filter(Boolean).join(' · '))+'</p><form class="mq-form">'+(reply?'<h3>'+esc(title)+'</h3>':'')+
      ui.chips('What have you found out?','state',[['confirm','I need to ask'],['answered','I have an answer']],pending || (!reply && q.state==='open')?'confirm':'answered')+
      '<label class="cx-field"><span data-mq-answer-label>Your answer</span><textarea name="answer" rows="3" maxlength="300">'+esc(q.answer)+'</textarea></label>'+
      '<div data-mq-schedule>'+ui.field('Follow-up date (optional)','date',date,'type="date" min="'+(date && date<g.asOf?date:g.asOf)+'"')+
      '<div class="fu-controls"><button type="button" data-mq-days="1">Tomorrow</button><button type="button" data-mq-days="7">Next week</button></div></div>'+
      '<footer class="rq-save"><button class="cx-button primary wide" type="submit">'+(reply?'Save reply':'Save answer')+'</button></footer></form>');
    const form=sheet.querySelector('form'), answer=form.elements.answer, day=form.elements.date;
    function sync() {
      const waiting=form.elements.state.value==='confirm';
      form.querySelector('[data-mq-schedule]').hidden=!waiting;
      form.querySelector('[data-mq-answer-label]').textContent=waiting?'What you know so far (optional)':'Your answer';
      answer.required=!waiting;
      const submit=form.querySelector('[type=submit]');
      const label=waiting?'Save follow-up':reply?'Save reply':'Save answer';
      if(submit.textContent!==label)submit.textContent=label;
      answer.setCustomValidity('');
      day.disabled=!waiting;
    }
    form.onchange=sync;
    answer.oninput=()=>answer.setCustomValidity('');
    form.onclick=e=>{
      const b=e.target.closest('[data-mq-days]');
      if (b) day.value=ui.G.addDays(g.asOf,Number(b.dataset.mqDays));
    };
    sync();
    form.onsubmit=e=>{
      e.preventDefault();
      if (sheet._closeRequested || !ui.host.canWrite()) return;
      if (answer.required && !ui.G.tools.words(answer.value,300)) {
        answer.setCustomValidity('Enter the answer you received.'); answer.reportValidity(); return;
      }
      const values={label:q.text, party, state:form.elements.state.value, answer:answer.value.trim(), date:day.disabled?'':day.value};
      ui.host.change(p=>ui.G.saveMilestoneAnswer(p,ui.K,id,question,target,values,ui.host.today()));
      const saved=ui.G.milestoneAnswers(ui.guide(),id,target)?.questions.find(row=>row.key===key);
      if (!saved || saved.answer!==ui.G.tools.words(values.answer,300) || saved.state!==(values.date?'waiting':values.state) || (values.date && saved.followUp?.date!==values.date)) {
        ui.host.toast('Could not save this answer. Check the fields and try again.'); return;
      }
      sheet._closeRequested=true;
      ui.host.closeThen(sheet,()=>{ui.host.refresh();refreshLists(id,key);ui.host.toast('Answer saved');});
    };
  }
})(window.MMConnected);
