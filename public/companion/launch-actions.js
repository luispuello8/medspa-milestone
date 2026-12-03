(function(ui){
  const {esc,button}=ui;
  const saveLink='<a class="cx-button" href="/assessment?classic=1&amp;save=1">Save &amp; sync my plan</a>';
  ui.savePrompt=()=>!ui.host.isSample() && ui.host.offerCloudSave()?'<div class="th-save"><strong>Keep your plan on another device</strong><p>Send yourself a private sign-in link.</p>'+saveLink+'</div>':'';
  ui.actions.saveMenu=()=>{const prompt=ui.savePrompt();if(prompt)ui.sheet('Save my plan',prompt+button('Maybe later','closePrompt'))};
  ui.actions.closePrompt=()=>ui.host.close();
  ui.blueprintFiles=(sheet,g)=>{
    const actions=sheet.querySelector('.cx-actions');
    actions.insertAdjacentHTML('afterbegin','<button class="cx-button primary" data-pdf-file>Download PDF</button><button class="cx-button" data-email-pdf>Email PDF</button>');
    actions.insertAdjacentHTML('afterend','<p role="status" data-export-note></p>'+ui.savePrompt());
    const blob=()=>new File([window.MMBlueprintPdf.build(g,g.asOf)],'launch-blueprint.pdf',{type:'application/pdf'});
    const note=sheet.querySelector('[data-export-note]');
    sheet.querySelector('[data-pdf-file]').onclick=()=>ui.host.saveFile(blob(),'application/pdf','launch-blueprint.pdf');
    sheet.querySelector('[data-email-pdf]').onclick=async()=>{
      const file=blob();
      if(navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:'My Launch Blueprint'});}catch(e){if(e.name!=='AbortError')note.textContent='Sharing is unavailable. Download the PDF to attach it.';}return;
      }
      if(ui.host.isSample()){note.textContent='Download the sample PDF to attach it to an email.';return;}
      try{const r=await fetch('/api/plan/blueprint-email',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({rev:g.blueprint.rev})});
        const body=await r.json();note.textContent=r.ok?'Your Blueprint was sent to your verified email.':body.error||'Download the PDF to attach it to an email.';
      }catch{note.textContent='Email is unavailable. Your PDF can still be downloaded.';}
    };
  };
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
