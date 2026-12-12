(function(ui){
  const {esc,button}=ui;
  ui.actions.taskDate=id=>{
    const item=ui.guide().roadmap.items.find(i=>i.id===id);
    if(!item)return;
    // Replace the task sheet so the refreshed calendar action reflects the new date.
    const layer=document.querySelector('.c-layer.is-open:last-child');
    const open=()=>ui.form('Task due date',ui.field(item.title,'due',item.due,'type="date"'),'Save date',f=>ui.host.change(p=>ui.G.dateStep(p,ui.K,id,f.get('due'))));
    if(layer)ui.host.closeThen(layer,open);else open();
  };
  ui.actions.taskCalendar=id=>{
    const g=ui.guide(),item=g.roadmap.items.find(i=>i.id===id),e=g.calendar.events.find(e=>e.ref===id&&['week','task'].includes(e.kind));
    if(!item||!e)return;
    const why=[item.tileLabel,item.whyFirst||item.why||e.note].filter(Boolean).join(' · ');
    const dates=e.date.replaceAll('-','')+'/'+ui.G.addDays(e.end,1).replaceAll('-','');
    const u=new URL('https://calendar.google.com/calendar/render');u.search=new URLSearchParams({action:'TEMPLATE',text:item.title,dates,details:why});
    const sheet=ui.sheet('Add to calendar','<h3>'+esc(item.title)+'</h3><p>'+esc(ui.date(e.date)+(e.end===e.date?'':' – '+ui.date(e.end)))+'</p><p>'+esc(why)+'</p><button class="cx-button" data-ics>Download calendar event</button> <a class="cx-button" target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">Google Calendar</a><p>After saving the event in your calendar, confirm it here.</p><button class="cx-button" data-confirm>Added to my calendar ✓</button>');
    sheet.querySelector('[data-ics]').onclick=()=>ui.host.saveFile(ui.G.calendarFile(g,{uid:e.uid}),'text/calendar;charset=utf-8','launch-task.ics');
    sheet.querySelector('[data-confirm]').onclick=()=>{
      const current=ui.guide().calendar.events.find(x=>x.uid===e.uid);
      if(!current||current.date!==e.date||current.end!==e.end||!ui.host.canWrite())return;
      ui.host.change(p=>ui.G.confirmCalendar(p,ui.K,id,e.date,e.end));
      ui.host.closeThen(sheet,ui.host.refresh);
    };
  };
})(window.MMConnected);
