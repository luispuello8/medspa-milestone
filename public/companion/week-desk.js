/* Today and My Milestone read the same roadmap assignments. The engine owns weeks, order and dates. */
(function (root) {
  'use strict';
  const open = item => item.state === 'open' || item.state === 'waiting';
  function control(host, label, action, id, primary) {
    return '<button type="button" class="wd-button'+(primary?' wd-primary':'')+'" data-act="'+action+'" data-v="'+host.esc(id || '')+'">'+host.esc(label)+'</button>';
  }
  function status(host, item) {
    if (item.state === 'skipped') return 'Does not apply';
    if (item.completionSource === 'foundation') return 'Credited from Foundation';
    if (item.done) return 'Completed';
    if (item.state === 'waiting' && item.wait) return item.wait.label;
    if (item.carried) return 'Carried over from '+host.fmt(item.week,'short');
    return item.tileLabel;
  }
  function row(host, item) {
    return '<button type="button" class="wd-row" data-act="week-item" data-v="'+host.esc(item.id)+'"><span><strong>'+host.esc(item.title)+'</strong><small>'+host.esc(status(host,item))+'</small></span><span aria-hidden="true">›</span></button>';
  }
  function card(host,g) {
    const desk=g.desk, suggested=desk.suggested;
    let content=desk.steps.map(item=>row(host,item)).join('');
    if (desk.state==='cleared') content+='<p>You finished this week’s steps.</p>';
    if (suggested && (desk.state==='suggested' || desk.state==='cleared')) {
      content+='<div class="wd-recommend"><small>Recommended next</small><h3>'+host.esc(suggested.title)+'</h3><p>'+host.esc(suggested.whyFirst || suggested.why)+'</p>'+control(host,'Add to this week','week-pin',suggested.id,true)+'</div>';
    } else if (!content) content+='<p>'+(desk.state==='complete'?'Your roadmap steps are complete.':'Your weekly steps appear as you build your opening plan.')+'</p>';
    return '<section class="wd-card" aria-label="My week"><header><small>My launch plan</small><h2>This week</h2><span>'+host.esc(host.fmt(desk.weekOf,'short')+' – '+host.fmt(desk.weekEnd,'short'))+'</span></header><div class="wd-body">'+content+'<div class="wd-links">'+control(host,'Plan my week','week-plan')+control(host,'Calendar dates','week-calendar')+'</div></div></section>';
  }
  function plan(host) {
    const g=host.guide(), desk=g.desk;
    const sections=desk.later.map(w=>'<h3>Week of '+host.esc(host.fmt(w.weekOf,'short'))+'</h3>'+w.steps.map(item=>row(host,item)).join('')).join('');
    const options=g.recommended.filter(item=>!item.week);
    const choices=options.map(item=>row(host,item));
    const body='<h2>Plan my week</h2><h3>This week</h3>'+(desk.steps.map(item=>row(host,item)).join('') || '<p>No steps assigned yet.</p>')+sections+
      '<h3>Recommended order</h3>'+ (choices.slice(0,3).join('') || '<p>No more steps to assign.</p>')+
      (choices.length>3?'<details><summary>See more steps</summary>'+choices.slice(3).join('')+'</details>':'');
    host.openSheet('Plan my week','<div class="wd-sheet">'+body+control(host,'Close','close')+'</div>',true);
  }
  function roomDetail(host, g, item, guide) {
    const esc=host.esc, write=host.canWrite(), pinned=item.week===g.desk.weekOf;
    const chips=guide.picks.slice(0,2).map(p=>'<span class="rg-chip">'+(p.image?.src?.startsWith('/images/')?'<img alt="" src="'+esc(p.image.src)+'">':'')+esc(p.name)+'</span>').join('');
    const links=Object.values(g.money.expenses).filter(l=>l.tasks?.includes(item.id) || (item.id==='step:space-included' && l.id==='cost:laundry'));
    // What she heard back on this task, newest first, with who said it. A correction is a newer entry; both stay.
    const replies=g.roadmap.replyLog.filter(r=>r.id===item.id).map(r=>({label:(r.kind==='terms'?'Terms':'Reply')+(r.targetLabel?' · '+r.targetLabel:'')+' · '+r.on,note:r.answer}));
    const saved=guide.related.concat(replies);
    const related=saved.map(r=>'<p><strong>'+esc(r.label)+'</strong><br>'+esc(r.note)+'</p>').join('');
    const live=open(item), canAct=write && live;
    const sheet=host.openSheet(item.title,'<section class="wd-sheet rg-sheet"><header><small>'+esc(item.tileLabel)+'</small><button type="button" data-act="close" aria-label="Close">×</button></header><h2>'+esc(item.title)+'</h2>'+
      (chips?'<p>For your opening menu</p>'+(window.MMConnected.lockedContext(g) || '<div class="rg-chips">'+chips+'</div>'):'')+
      (related?'<details><summary>Already recorded · '+esc(saved[0].note.length>70?saved[0].note.slice(0,67)+'…':saved[0].note)+'</summary>'+related+'</details>':'')+
      '<h3>'+esc(guide.heading)+'</h3>'+window.MMConnected.questionList(guide.questions,3)+
      '<label>'+esc(guide.noteLabel)+'<textarea maxlength="300" rows="2" '+(write?'':'readonly')+' placeholder="Add a note…">'+esc(guide.note)+'</textarea></label>'+
      '<div class="rg-follow">'+(item.id==='step:space-included' && write?'<button type="button" class="wd-button" data-cx="suiteTerms">Record suite terms</button>':'')+
      window.MMConnected.callbackControl(item)+'</div>'+
      '<details><summary>Costs and task options</summary>'+links.map(l=>'<button class="wd-button" data-cx="ledgerItem" data-id="'+esc(l.id)+'">'+esc(l.label)+'</button>').join('')+
      (canAct?'<button class="wd-button" data-cx="taskDate" data-id="'+esc(item.id)+'">Set a due date</button>':'')+
      '<button class="wd-button" data-room-more>Open task details</button></details>'+
      '<footer>'+(canAct?'<button data-room-week aria-pressed="'+pinned+'">'+(pinned?'On this week':'+ This week')+'</button><button class="wd-primary" data-room-done>Mark complete</button>':'<span>'+esc(status(host,item))+'</span>')+'</footer></section>',true);
    const note=sheet.querySelector('textarea');
    note.addEventListener('input',()=>{if(host.canWrite())host.change(p=>host.G.noteStep(p,host.knowledge,item.id,note.value),true)});
    sheet.querySelector('[data-room-more]').onclick=()=>host.closeThen(sheet,()=>detail(host,item.id,true));
    const week=sheet.querySelector('[data-room-week]');
    if(week)week.onclick=()=>{
      if(!host.canWrite())return;
      const current=host.guide(), fresh=current.roadmap.items.find(i=>i.id===item.id);
      if(!fresh || !open(fresh))return;
      const add=fresh.week!==current.desk.weekOf;
      host.change(p=>host.G.pinStep(p,host.knowledge,item.id,add?current.desk.weekOf:''));
      week.textContent=add?'On this week':'+ This week';
      week.setAttribute('aria-pressed',String(add));
      host.refresh();host.toast(add?'Added to This week on Today':'Removed from this week');
    };
    const done=sheet.querySelector('[data-room-done]');
    if(done){
      const validate=()=>{done.disabled=!note.value.trim()};
      validate();note.addEventListener('input',validate);
    }
    if(done)done.onclick=()=>{
      if(!host.canWrite())return;
      done.disabled=true;
      host.change(p=>host.G.setStep(p,host.knowledge,item.id,true,host.today()));
      host.closeThen(sheet,host.refresh);
    };
  }
  function detail(host,id,full=false) {
    const g=host.guide(),item=g.roadmap.items.find(x=>x.id===id);
    if (!item) return;
    if (!full && item.kind==='decision') return host.openWeekItem(id);
    if (!full && item.kind==='paperwork') return window.MMConnected.actions.safetyItem(id);
    const guide=!full && host.G.roomTaskGuide(g,id);
    if (guide) return roomDetail(host,g,item,guide);
    const step=g.areas.find(a=>a.id===item.areaId)?.steps.find(s=>s.id===id);
    if(!full && step && open(item) && !item.done)return host.openWeekItem(id);
    const next=host.G.addDays(g.desk.weekOf,7), initialWeek=item.week;
    const schedule=open(item)?'<div class="wd-links">'+(item.week===g.desk.weekOf?'':'<button type="button" class="wd-button" data-when="this">This week</button>')+(item.week===next?'':'<button type="button" class="wd-button" data-when="next">Next week</button>')+(item.week?'<button type="button" class="wd-button" data-when="remove">Remove from week</button>':'')+'</div>':'';
    const sheet=host.openSheet(item.title,'<div class="wd-sheet"><small>'+host.esc(item.tileLabel)+'</small><h2>'+host.esc(item.title)+'</h2><p>'+host.esc(item.how || item.why)+'</p>'+window.MMConnected.taskQuestions(g,id)+(step?.note?'<p><strong>Your answer</strong><br>'+host.esc(step.note)+'</p>':'')+
      (item.state==='waiting'?'<p>'+host.esc(status(host,item))+'</p>':'')+(item.week?'<p>Assigned to the week of '+host.esc(host.fmt(item.week,'long'))+'.</p>':'')+
      (g.calendar.events.some(e=>e.ref===id&&['task','week'].includes(e.kind))?'<button class="wd-button" data-cx="taskCalendar" data-id="'+host.esc(id)+'">'+(item.calendarSynced?'Calendar · Synced':'Add to calendar')+'</button>':'')+
      Object.values(g.money.expenses).filter(l=>l.tasks?.includes(id)).map(l=>'<button class="wd-button" data-cx="ledgerItem" data-id="'+host.esc(l.id)+'">View cost · '+host.esc(l.label)+'</button>').join('')+
      (open(item)?'<button class="wd-button" data-cx="taskDate" data-id="'+host.esc(id)+'">'+(item.due?'Change due date':'Set a due date')+'</button>':'')+
      window.MMConnected.callbackControl(item)+schedule+(open(item)?'<button class="wd-button wd-primary" type="button" data-open-item>'+({decision:'Open this decision',paperwork:'Open this requirement'}[item.kind]||'Open this step')+'</button>':'<p>'+host.esc(status(host,item))+'</p>')+control(host,'Close','close')+'</div>',true);
    sheet.addEventListener('click',e=>{
      if(e.target.closest('[data-open-item]')) {
        host.closeThen(sheet,()=>host.openWeekItem(id)); return;
      }
      const btn=e.target.closest('[data-when]'); if(!btn || !host.canWrite())return;
      const now=host.guide(), fresh=now.roadmap.items.find(x=>x.id===id);
      if(!fresh || !open(fresh) || fresh.week!==initialWeek){host.toast('Your plan changed. Reopen this step.');return}
      const week=btn.dataset.when==='this'?now.desk.weekOf:btn.dataset.when==='next'?host.G.addDays(now.desk.weekOf,7):'';
      host.change(p=>host.G.pinStep(p,host.knowledge,id,week));
      host.closeThen(sheet,host.refresh);
    });
  }
  function pin(host,id) {
    if(!host.canWrite())return;
    const g=host.guide(),item=g.roadmap.items.find(x=>x.id===id);
    if(item && open(item) && !item.week) host.change(p=>host.G.pinStep(p,host.knowledge,id,g.desk.weekOf));
    host.refresh();
  }
  function calendar(host) {
    const g=host.guide(),events=g.calendar.events.filter(evt=>evt.end>=g.asOf);
    const lines=events.map(evt=>'<li>'+(evt.kind==='callback'?window.MMConnected.button(evt.title,'callbackReply',evt.key||evt.ref):'<strong>'+host.esc(evt.title)+'</strong>')+'<span>'+host.esc(host.fmt(evt.date,'short')+(evt.end!==evt.date?' – '+host.fmt(evt.end,'short'):''))+'</span></li>').join('');
    const sheet=host.openSheet('Calendar dates','<div class="wd-sheet"><h2>Calendar dates</h2><p>'+(events.length?'Your upcoming dates and assigned weeks.':'Add a step to your week or set an opening date to include it here.')+'</p>'+(events.length?'<ul class="wd-dates">'+lines+'</ul><button type="button" class="wd-button wd-primary" data-week-file>Download calendar file</button><p>Open the file in your calendar. Download it again when your dates change.</p>':'')+control(host,'Close','close')+'</div>',true);
    const download=sheet.querySelector('[data-week-file]');if(download)download.onclick=()=>host.downloadWeekCalendar();
  }
  root.MMWeekDesk={card,plan,detail,pin,calendar};
})(window);
