/* Today presents the current guide. The engine owns all four candle states, dates and recommended order. */
(function (ui) {
  'use strict';
  const {esc} = ui;
  function statusStrip(g, greeting) {
    const f = g.foundation;
    const target = g.openingDate ? 'Target: ' + ui.host.fmt(g.openingDate,'short') + ' · ' + g.weeksToOpening + (g.weeksToOpening === 1 ? ' wk' : ' wks') : 'Set opening date';
    const profile = '<button class="th-name" data-act="planning-profile" title="Edit your planning profile">'+esc(greeting)+'&nbsp;<span aria-hidden="true">›</span></button>';
    return '<header class="th-strip"><div><a class="th-brand" href="/" aria-label="Medspa Milestone home"><img src="/images/medspa-milestone-header.png" alt="Medspa Milestone"></a><h1>'+profile+'</h1>'+
      (ui.host.isSample()?'<button class="th-sample" data-act="about">Sample plan</button>':'')+'</div><div class="th-pills"><button data-cx="foundation">Foundation '+f.answered+'/'+f.total+' ✓</button><button data-cx="date">'+esc(target)+'</button></div></header>';
  }
  function candles(g) {
    const labels = {unlit:'Unlit',ember:'Started',lit:'Lit ✓'};
    const pace = g.pace.text || (g.openingDate ? 'Review date' : 'Planning');
    return '<section class="cx-workspaces th-hero"><header><h2>Your four candles</h2><button class="th-pace" data-tone="'+esc(g.pace.status)+'" data-cx="date">'+esc(pace)+'</button></header><div class="th-candles">'+g.candles.map(c=>
      '<button class="cx-candle '+esc(c.state)+'" data-cx="candle" data-id="'+esc(c.id)+'" aria-label="'+esc(c.label+', '+(c.state==='lit'?'complete':labels[c.state]))+'">'+ui.host.candle(c.state!=='unlit','')+'<small>'+esc(c.n)+'</small><strong>'+esc(c.label)+'</strong><span>'+labels[c.state]+'</span></button>').join('')+'</div></section>';
  }
  /* Block two as the staircase (the founder, December 3: keep the staircase, its look and its movement, and put
     the four candles on it). The engine says which candle she is on and gives every word (guide.candleFocus); the
     scene is road-scene.js with four tiers. candles() above is the plain row this replaced; it is kept so the
     founder can choose between them. */
  function staircase(g) {
    const f = g.candleFocus, icon = {services:'menu',menu:'mymenu',money:'money',milestone:'milestone'};
    const date = g.openingDate ? 'Target: ' + ui.host.fmt(g.openingDate,'long') : 'Set your opening date';
    const road = {lit:f.lit, total:f.total, star:{id:'opening', state:f.candle?'':'lit', note:date},
      stairs:g.candles.map(c=>({id:c.id, name:c.label, n:c.n, icon:icon[c.id], status:c.status, state:c.state==='lit'?'lit':c.current?'next':'open', started:c.state==='ember', hint:c.current?f.hint:''}))};
    const card = {kicker:f.kicker, title:f.title, text:f.text, meta:f.cta, v:f.candle};
    if (!f.candle) card.cx = 'blueprint'; else if (f.candle === 'services') { card.act = 'menu'; card.v = ''; } else card.cx = 'candle';
    return window.MMCompanionRoad.render(road, card, {page:'today', four:true, hint:f.tap, dateLabel:date, pace:{text:g.pace.text||(g.openingDate?'Review date':'Planning'), tone:g.pace.status}});
  }
  function scheduledRow(item, events) {
    const event = events.find(e=>e.ref===item.id && (e.kind==='week'||e.kind==='task'));
    const when = event ? (event.kind==='task'?'Due '+ui.host.fmt(event.date):'Week of '+ui.host.fmt(event.date,'short')) : '';
    const detail = [item.tileLabel, item.state==='waiting'?item.wait.label:'', when,item.calendarSynced?'Synced':''].filter(Boolean).join(' · ');
    return '<div class="th-row"><button class="th-check" data-cx="finishToday" data-id="'+esc(item.id)+'" aria-label="Complete '+esc(item.title)+'"><span aria-hidden="true"></span></button><button class="th-item" data-act="week-item" data-v="'+esc(item.id)+'"><strong>'+esc(item.title)+'</strong><small>'+esc(detail)+'</small></button></div>';
  }
  function schedule(g) {
    const d = g.desk, next = d.suggested;
    const links = '<footer><button data-act="week-plan">Plan my week</button><span aria-hidden="true">·</span><button data-act="week-calendar">Calendar dates</button></footer>';
    const open = d.steps.filter(i=>i.state==='open'||i.state==='waiting');
    let body;
    if (open.length) {
      body = '<header><div><small>My launch plan</small><h2>This week</h2></div><span>'+esc(ui.host.fmt(d.weekOf,'short')+' – '+ui.host.fmt(d.weekEnd,'short'))+'</span></header><div class="th-rows">'+open.slice(0,3).map(i=>scheduledRow(i,g.calendar.events)).join('')+'</div>';
    } else if (next) {
      body = '<div class="th-next"><small>'+(d.state==='cleared'?'Week complete · Recommended next':'My launch plan · Recommended next')+'</small><h2>'+esc(next.title)+'</h2><p>'+esc(next.whyFirst||next.why)+'</p><button class="th-pin" data-act="week-pin" data-v="'+esc(next.id)+'">+ Add to this week</button></div>';
    } else {
      body = '<div class="th-next"><small>My launch plan</small><h2>'+(g.roadmap.complete?'Your launch steps are complete':d.later.length?'Your next steps are scheduled':'Your week is clear')+'</h2></div>';
    }
    return '<section class="wd-card th-plan" aria-label="My launch plan">'+body+links+'</section>';
  }
  ui.actions.finishToday = id => {
    const g=ui.guide(), item=g.desk.steps.find(i=>i.id===id && (i.state==='open'||i.state==='waiting'));
    if(!item || !ui.host.canWrite())return;
    // Decisions, evidence and assisted steps complete in their original editors.
    const step=g.areas.find(a=>a.id===item.areaId)?.steps.find(s=>s.id===id);
    if (item.kind!=='step'||!step||step.assist?.stage||step.assist?.view||step.assist?.records?.length||item.state==='waiting'||Object.values(g.money.expenses).some(l=>l.tasks?.includes(id))) return ui.host.openWeekItem(id);
    ui.host.change(p=>ui.G.setStep(p,ui.K,id,true,ui.host.today()));
    ui.host.refresh();
    document.querySelector('.th-plan button')?.focus({preventScroll:true});
  };
  function installTip(g){
    if(!g.candles.slice(0,2).some(c=>c.state==='lit')||ui.host.recall('install:dismissed')||ui.host.isSample()||navigator.standalone||matchMedia('(display-mode: standalone)').matches || !(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return '';
    return '<p class="th-tip">Tap Share → Add to Home Screen. <button data-cx="dismissInstall" aria-label="Dismiss home screen tip">Dismiss</button></p>';
  }
  ui.actions.dismissInstall=()=>{ui.host.keep('install:dismissed',true);ui.host.refresh()};
  ui.today = (g,greeting) => '<div class="th-home">'+statusStrip(g,greeting)+staircase(g)+schedule(g)+
    '<section class="th-blueprint '+(g.blueprint.ready?'ready':'')+'"><div><h2>Your Launch Blueprint (PDF)</h2><p>'+(g.blueprint.ready?'Ready to print or save':'Auto-builds as your candles light')+'</p>'+installTip(g)+'</div><button data-cx="blueprint" aria-label="Preview your Launch Blueprint">Preview →</button></section></div>';
})(window.MMConnected);
