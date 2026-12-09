/* The suite record (Build 123). One sheet for each suite she is weighing: where it is and Directions, the person
   she deals with, the tour questions with their answers, what the room comes with, its sink, what is still to
   verify, who she is waiting to hear from, and every dated answer. "Choose this suite" shows what will change in
   Money and in Inventory before anything changes.

   The engine owns every word and number here: G.suiteRecord (engine/parts/room.js) gives the record,
   G.saveSuiteRecord saves her details, G.chooseSuite makes the choice, G.spacePickPreview says what would change.
   This file only lays them out. Her address and contact are her own words and stay on this device.

   One action per row: a question opens that question, a follow-up opens Log reply. When that sheet closes, this
   one comes back, read again from her plan (ui.returnTo, connected.js). */
(function(ui){
  'use strict';
  const {esc}=ui;
  const record=id=>ui.G.suiteRecord(ui.guide(),id);
  const thumb=art=>ui.host.thumb(null,art||'room');
  const day=d=>ui.host.fmt(d,'short');
  const usd=a=>'$'+(Number.isInteger(a)?a.toLocaleString('en-US'):Number(a).toFixed(2));
  const stateOf=r=>r.state==='chosen'?'Chosen for opening':r.state==='passed'?'Passed '+day(r.passedOn):'Comparing';
  const SINK_AT=[['room','In the room'],['shared','Shared, outside the room'],['none','No sink yet'],['confirm','Need to confirm']];
  const PIN='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>';
  // Close the sheet on top, then open the next one in its place.
  function replace(next){
    const current=Array.from(document.querySelectorAll('.c-layer.is-open')).pop();
    if(current)ui.host.closeThen(current,next);else next();
  }
  /* Build 173 (the founder's go-ahead on the audit ideas): a record opened from somewhere else, an inventory item's
     "Choose your suite first", goes back there when she closes it. The way back rides on the record sheet's own
     close (_then): handing over to a question, an edit or Choose replaces it (closeThen), and the record that comes
     back after those carries it again. A tap on the tab bar forgets it. */
  let origin=null;
  ui.suiteFrom=(id,back)=>{origin={id,back};ui.actions.suite(id);};
  function homeward(sheet,id){
    if(!origin||(origin.id!==id&&origin.id!=='new'))return;
    origin.id=id;
    sheet._fromItem=true;
    sheet._then=()=>{const o=origin;origin=null;if(o)o.back();};
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest?.('.c-nav [data-v]'))return;
    origin=null;
    for(const layer of document.querySelectorAll('.c-layer'))if(layer._fromItem)layer._then=null;
  },true);
  const mineWord={owned:'You own one too',ordered:'You ordered one',received:'You received one'};

  function body(r){
    const write=ui.host.canWrite();
    const where='<section class="sr-where"><p class="sr-state is-'+r.state+'">'+esc(stateOf(r))+'</p>'+
      (r.address?'<p class="sr-address">'+esc(r.address)+'</p><a class="sr-directions" href="'+esc(r.directions)+'" target="_blank" rel="noopener noreferrer">Directions <span aria-hidden="true">↗</span></a>'
        :write?'<button type="button" class="td-link" data-sr="edit">Add the address for directions</button>':'')+
      (r.contact?'<p class="sr-contact">Your contact · <strong>'+esc(r.contact)+'</strong></p>':'')+'</section>';
    const said=q=>q.state==='answered'?q.answer:q.state==='waiting'?(q.followUp.overdue?'Overdue since ':'Follow up ')+day(q.followUp.date):q.state==='confirm'?'Need to confirm':'Not answered yet';
    const questions='<section><h3>Tour questions<small>'+r.answered+' of '+r.questions.length+' answered</small></h3><ul class="sr-list">'+r.questions.map(q=>
      '<li><button type="button" class="sr-q is-'+esc(q.state)+'" data-sr="answer" data-key="'+esc(q.key)+'"'+(write?'':' disabled')+'><span><strong>'+esc(q.subject)+'</strong><small>'+esc(said(q))+'</small></span><span aria-hidden="true">'+(q.state==='answered'?'✓':'›')+'</span></button></li>').join('')+'</ul>'+
      '<p class="sr-note">'+(r.state==='chosen'?'These answers feed Money: rent, utilities and laundry in Monthly, the deposit in To open.':'Money changes only when you choose this suite.')+'</p></section>';
    const given=r.provides.filter(x=>x.on);
    const provides='<section><h3>What comes with the room</h3>'+(given.length?'<ul class="sr-items">'+given.map(x=>'<li>'+thumb(x.art)+'<span>'+esc(x.title)+(x.mine?'<small>'+mineWord[x.mine]+'</small>':'')+'</span></li>').join('')+'</ul>'
      :'<p class="sr-none">Nothing recorded yet. Note what the room comes with when you tour it.</p>')+'</section>';
    const inPlace=r.sink.at==='room'||r.sink.at==='shared';
    const facts=[['Where',r.sink.atLabel],['Access',inPlace?r.sink.accessLabel||'Access still to confirm':''],['Install',inPlace?'':r.sink.paysLabel]].filter(x=>x[1]);
    const sink='<section><h3>Sink</h3>'+(facts.length?'<dl class="sr-facts">'+facts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'<p class="sr-none">Not recorded yet.</p>')+'</section>';
    const verify=r.verify.length?'<section class="sr-verify"><h3>Still to verify</h3><ul>'+r.verify.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></section>':'';
    const waiting=r.followUps.length?'<section><h3>Waiting to hear</h3><ul class="sr-list">'+r.followUps.map(f=>'<li class="sr-row'+(f.overdue?' is-overdue':'')+'"><span><strong>'+esc(f.subject)+'</strong><small>'+(f.overdue?'Overdue since ':'Follow up ')+esc(day(f.date))+'</small></span>'+
      (write?'<button type="button" class="cx-button primary" data-sr="reply" data-key="'+esc(f.key)+'">Log reply</button>':'')+'</li>').join('')+'</ul></section>':'';
    const entry=h=>'<li><small>'+esc(day(h.on))+(h.kind==='reply'?' · Reply':'')+'</small><p>'+esc(h.text)+'</p></li>';
    const history='<section><h3>Answers and replies, by date</h3>'+(r.history.length?'<ol class="sr-history">'+r.history.slice(0,3).map(entry).join('')+'</ol>'+
      (r.history.length>3?'<details class="sr-earlier"><summary>'+(r.history.length-3)+' earlier</summary><ol class="sr-history">'+r.history.slice(3).map(entry).join('')+'</ol></details>':'')
      :'<p class="sr-none">Each answer and reply you log appears here with its date.</p>')+'</section>';
    // Once a suite is chosen the pill at the top already says so: the footer is one quiet button and stops following her.
    const foot=write?'<footer class="sr-foot'+(r.state==='chosen'?' is-quiet':'')+'"><button type="button" class="cx-button" data-sr="edit">Edit details</button>'+
      (r.state==='chosen'?'':'<button type="button" class="cx-button primary" data-sr="choose">Choose this suite</button>')+'</footer>':'';
    return where+questions+provides+sink+verify+waiting+history+foot;
  }

  function open(id){
    const r=record(id);
    if(!r)return null;
    const sheet=ui.sheet(r.label,'<div class="sr-body" data-suite="'+esc(r.id)+'">'+body(r)+'</div>');
    homeward(sheet,r.id);
    sheet.addEventListener('click',event=>{
      const b=event.target.closest('[data-sr]');
      if(!b||sheet._leaving||!ui.host.canWrite())return;
      sheet._leaving=true;
      ui.returnTo(()=>open(id));
      // If nothing took this sheet's place, stay here.
      setTimeout(()=>{if(sheet.isConnected&&sheet.classList.contains('is-open')){sheet._leaving=false;ui.returnTo(null);}},500);
      const act=b.dataset.sr;
      if(act==='answer')return ui.actions.logAnswers(b.dataset.key);
      if(act==='reply')return ui.actions.callbackReply(b.dataset.key);
      if(act==='edit')return edit(id);
      if(act==='choose')return choose(id);
    });
    return sheet;
  }

  /* Her details for one suite, or a new suite. Costs are answered in the tour questions, never here: one home each. */
  function edit(id){
    const g=ui.guide(), existing=record(id), saved=g.spaces.items.find(s=>s.id===id)||null;
    const sid=existing?id:['s1','s2','s3','s4'].find(x=>!g.room.suites.some(s=>s.id===x));
    if(!sid||!ui.host.canWrite())return;
    const items=existing?existing.provides:g.room.items.map(x=>({id:x.id,title:x.title,art:x.art,on:false,mine:''}));
    const sink=existing?existing.sink:{at:'',access:'',pays:''};
    const pick=x=>'<label class="sr-pick"><input type="checkbox" name="provides" value="'+esc(x.id)+'"'+(x.on?' checked':'')+'>'+thumb(x.art)+'<span>'+esc(x.title)+(x.mine==='owned'?'<small>You own one</small>':'')+'</span></label>';
    replace(()=>{
      const sheet=ui.form(existing?'Edit '+existing.label:'Add a suite',
        ui.field('Suite name','name',saved?saved.name:'','type="text" required maxlength="60" autocomplete="off" placeholder="Suite B"')+
        ui.field('Address','address',existing?existing.address:'','type="text" maxlength="120" autocomplete="off" placeholder="Street and city"')+
        ui.field('Who you deal with there','contact',existing?existing.contact:'','type="text" maxlength="60" autocomplete="off" placeholder="Name"')+
        (items.length?'<fieldset class="sr-picks"><legend>What comes with the room?</legend>'+items.map(pick).join('')+'</fieldset>':'')+
        ui.chips('Where is the sink?','sinkAt',SINK_AT,sink.at)+
        '<div data-sr-access hidden>'+ui.chips('Can you use it?','sinkAccess',[['confirmed','Access confirmed'],['confirm','Need to confirm']],sink.access)+'</div>'+
        '<div data-sr-pays hidden>'+ui.chips('Who pays to install one?','sinkCost',[['landlord','Landlord pays to install'],['founder','I pay to install'],['confirm','Need to confirm']],sink.pays)+'</div>'+
        '<p class="sr-note">The address and the name stay on this device.</p>','Save details',f=>{
          const values={name:String(f.get('name')||''),address:String(f.get('address')||''),contact:String(f.get('contact')||'')};
          if(!values.name.trim())return false;
          if(items.length)values.provides=f.getAll('provides').map(String);
          const at=String(f.get('sinkAt')||'');
          if(at){
            values.sinkAt=at;
            // A sink that is there is already installed; one that is not has someone who pays for it.
            if(at==='room'||at==='shared'){values.sinkAccess=String(f.get('sinkAccess')||'confirm');values.sinkCost='existing';}
            else if(at==='none'){values.sinkAccess='';values.sinkCost=String(f.get('sinkCost')||'')||(sink.pays==='existing'?'':sink.pays);}
          }
          ui.host.change(p=>ui.G.saveSuiteRecord(p,ui.K,sid,values,ui.guide().asOf));
          ui.returnTo(()=>open(sid));
          ui.host.toast('Suite details saved');
        });
      if(!existing)homeward(sheet,'new');   // closed without saving: back to the item that asked for a suite
      sheet.querySelector('.cx-sheet').classList.add('sr-form');
      const form=sheet.querySelector('form');
      const sync=()=>{
        const at=form.querySelector('[name=sinkAt]:checked')?.value||'';
        form.querySelector('[data-sr-access]').hidden=!(at==='room'||at==='shared');
        form.querySelector('[data-sr-pays]').hidden=at!=='none';
      };
      form.addEventListener('change',sync);sync();
    });
  }

  /* What choosing this suite changes, in Money and in Inventory, before it changes. */
  function previewHtml(r,p){
    if(!p)return '';
    const say=(s,once)=>s.amount!==null?usd(s.amount)+(s.evidence==='allowance'?' est.':'')+(once?'':' a month'):s.evidence==='none'?'Not in Money yet':'Still to confirm';
    const kept=c=>(c.yourEvidence==='paid'?'Your payment stays in Money. ':c.yourEvidence==='skipped'?'You marked this not needed. That stays. ':'Your own amount ('+usd(c.yours)+') stays in Money. ');
    const line=x=>{const once=x.cadence==='once';return '<li><strong>'+esc(x.label)+'</strong><span>'+esc(say(x.before,once))+' → '+esc(say(x.after,once))+'</span>'+(x.conflict?'<small>'+esc(kept(x.conflict))+'</small>':'')+'</li>';};
    const monthly=p.rows.filter(x=>x.cadence!=='once'), once=p.rows.filter(x=>x.cadence==='once');
    const names=list=>list.map(x=>x.title).join(', ');
    const prior=ui.guide().room.suites.find(s=>s.state==='chosen'&&s.id!==r.id);
    const list=[p.list.provided.length?'<li><strong>Provided by '+esc(r.label)+'</strong><span>'+esc(names(p.list.provided))+'</span><small>These leave your To open list.</small></li>':'',
      p.list.back.length?'<li><strong>Back on your list</strong><span>'+esc(names(p.list.back))+'</span>'+(prior?'<small>'+esc(prior.label)+' provided these.</small>':'')+'</li>':'',
      p.list.kept.length?'<li><strong>Yours, unchanged</strong><span>'+esc(names(p.list.kept))+'</span></li>':''].join('');
    return '<section><h3>Money · Monthly</h3>'+(monthly.length?'<ul class="sr-changes">'+monthly.map(line).join('')+'</ul>':'<p class="sr-none">No monthly bill changes.</p>')+
      '<p class="sr-note">Monthly total: '+esc(usd(p.monthlyBefore))+' → '+esc(usd(p.monthlyAfter))+'. Anything still to confirm is not counted.</p></section>'+
      (once.length?'<section><h3>Money · To open</h3><ul class="sr-changes">'+once.map(line).join('')+'</ul></section>':'')+
      '<section><h3>Inventory · Treatment room</h3>'+(list?'<ul class="sr-changes">'+list+'</ul>':'<p class="sr-none">Nothing on your list changes.</p>')+'</section>'+
      (prior?'<p class="sr-note">'+esc(prior.label)+' will be marked Passed. Its terms and history stay in My Decision Log.</p>':'');
  }
  function choose(id){
    const r=record(id);
    if(!r||r.state==='chosen'||!ui.host.canWrite())return;
    const preview=ui.host.spacePickPreview?ui.host.spacePickPreview(id):null;
    replace(()=>{
      const sheet=ui.sheet('Choose '+r.label+'?','<div class="sr-body sr-choose" data-suite-choose="'+esc(id)+'">'+previewHtml(r,preview)+
        '<footer class="sr-foot"><button type="button" class="cx-button" data-sr-no>Not yet</button><button type="button" class="cx-button primary" data-sr-yes>Choose this suite</button></footer></div>');
      ui.returnTo(()=>open(id));
      sheet.querySelector('[data-sr-no]').onclick=()=>ui.host.closeThen(sheet,ui.host.refresh);
      sheet.querySelector('[data-sr-yes]').onclick=()=>{
        if(!ui.host.canWrite()||sheet._chosen)return;
        sheet._chosen=true;
        ui.host.change(p=>ui.G.chooseSuite(p,ui.K,id,ui.guide().asOf));
        ui.host.toast(r.label+' chosen. Money and Inventory follow it.');
        ui.host.closeThen(sheet,ui.host.refresh);
      };
    });
  }

  /* Her suites, in the Space & Room chapter of My Milestone: one row each, and a way to add one. */
  ui.suitesCard=g=>{
    const suites=g.room.suites, write=ui.host.canWrite();
    const sub=s=>[stateOf(s),s.costs[0].known?s.costs[0].text:'Rent still to confirm',s.verify.length?s.verify.length+' to verify':''].filter(Boolean).join(' · ');
    const row=s=>'<button type="button" class="tc-row sr-suite" data-cx="suite" data-id="'+esc(s.id)+'"><span class="tc-icon">'+PIN+'</span><span><strong>'+esc(s.label)+'</strong><small>'+esc(sub(s))+'</small></span><span aria-hidden="true">›</span></button>';
    return '<section class="sr-card" aria-label="Your suites"><h3 class="cx-sub">Your suites</h3>'+(suites.length?suites.map(row).join(''):'<p>Add each suite you tour. Its answers, what the room comes with and its follow-ups stay together.</p>')+
      (write&&suites.length<4?'<button type="button" class="td-link" data-cx="suite" data-id="new">+ Add a suite</button>':'')+'</section>';
  };
  /* Open a suite's record from anywhere: a row in My Milestone, the rent task, Inventory. 'new' adds one. */
  ui.actions.suite=id=>{
    if(id&&id!=='new'&&record(id))return replace(()=>open(id));
    if(ui.host.canWrite())edit('');
  };
})(window.MMConnected);
