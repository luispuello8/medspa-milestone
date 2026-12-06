/* Money: To open · Monthly · Profits (the founder's mockups, December 4). It reads the engine's `money.board` and
   `G.profits`; every figure is the engine's. Pane, open rows and the Profits sandbox are presentation state.
   Build 98 (the founder's brief, "Polish layer"): the donut's arcs glide (250 ms) and the big totals roll (220 ms)
   from what she saw last; with reduced motion both simply change. Group labels and "Needed for" are links to where
   the cost comes from, "I own this" moves a room or device purchase to You already own, and Profits saves with Undo.
   Build 103 (the founder's approved mockup): each section is a chapter (M1 Services, M5 Space & Room ...) that folds,
   with a peek of its pictures when folded; "For your services" folds per treatment and per service; rows show the
   app's own picture of the kind of item (never a maker's photo), the product, its maker, and what kind of cost it is.
   Folds are remembered on this device. Pictures, titles and chips are words and looks only: every figure is the engine's. */
(function(ui){
  'use strict';
  const {esc,button,field,select}=ui;
  const currency=n=>n==null?'':n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
  const whole=n=>n==null?'':n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
  const panes={setup:'To open',monthly:'Monthly',profits:'Profits'};
  const colors=['#541e32','#ab6579','#c39a75','#7f9483','#d8b9a3','#9c7f8d','#e2cdb3'];
  /* Folds (Build 104): what she opened or closed, by section. A section she has not touched starts folded; a part inside
     an open section starts open. Kept on this device only. */
  const FOLDS='mm-money-folds-v2';
  const folds=new Map((()=>{try{const v=JSON.parse(localStorage.getItem(FOLDS)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?Object.entries(v).filter(([k,o])=>typeof o==='boolean').slice(0,80):[]}catch{return []}})()), editing=new Set();
  const keepFolds=()=>{try{localStorage.setItem(FOLDS,JSON.stringify(Object.fromEntries(folds)))}catch{}};
  const isOpen=(key,fallback)=>folds.has(key)?folds.get(key):fallback;
  /* Our own pictures of each kind of item (AI-made type pictures, never a maker's photo), by the record's category,
     then the need, then the need's art. Business and digital costs get a quiet symbol instead. */
  const ILL='/images/candle-01/illustrations/', ITEMS='/images/items/';
  const PIC_CAT={'Hydro facial systems':ILL+'hydro.webp','Branded facial systems':ILL+'hydro.webp','LED therapy':ILL+'led.webp','Medical microneedling':ILL+'micro.webp','Facial equipment':ILL+'device.webp','Microdermabrasion systems':ILL+'device.webp'};
  const PIC_NEED={hydro:ILL+'hydro.webp',led:ILL+'led.webp','micro-device':ILL+'micro.webp',skincare:ILL+'kit.webp','peel-stock':ILL+'exfoliant.webp'};
  const PIC_ART={bed:ITEMS+'bed.webp',lamp:ITEMS+'task-light.webp',stool:ITEMS+'stool.webp',trolley:ITEMS+'trolley.webp',cabinet:ITEMS+'storage.webp',linens:ITEMS+'linens.webp',bottles:ILL+'kit.webp',pen:ILL+'micro.webp',machine:ILL+'device.webp',panel:ILL+'led.webp'};
  const GLYPH={business:'§',digital:'@',vendors:'✦',space:'⌂',services:'✿',mine:'+',owned:'✓',other:'•'};
  const picOf=l=>{const it=l.item||{};return PIC_CAT[it.category]||PIC_NEED[l.need]||PIC_ART[it.art]||'';};
  const initials=s=>String(s).split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  function thumb(l,key,small){
    const src=picOf(l), it=l.item||{};
    if(!src)return '<span class="ml-thumb is-glyph'+(small?' is-small':'')+'" aria-hidden="true">'+esc(GLYPH[key]||'•')+'</span>';
    return '<span class="ml-thumb'+(small?' is-small':'')+'" aria-hidden="true"><img src="'+src+'" alt="" loading="'+(small?'eager':'lazy')+'" decoding="async">'+(!small&&it.maker?'<span class="ml-mono">'+esc(initials(it.maker))+'</span>':'')+'</span>';
  }
  // Each section's title and what it holds, by pane. The engine's own label stays the fallback.
  const TITLES={
    setup:{services:['For your services','What your menu needs before the first client'],business:['Business setup','Filings and permits'],space:['Your treatment room','Furniture and fixtures'],digital:['Digital & POS','Your systems and marketing'],vendors:['Vendors & supplies','Accounts and first orders'],owned:['You already own','Counted at $0'],mine:['Added by you','Costs you added'],other:['Other opening costs','']},
    monthly:{services:['For your services','Monthly costs your menu brings'],business:['Business','Insurance and fees'],space:['Space & Room','Rent and your room'],digital:['Digital & POS','Software and subscriptions'],vendors:['Vendors','Accounts and deliveries'],owned:['You already own',''],mine:['Added by you',''],other:['Other monthly bills','']}
  };
  const rings=new Map(), rolls=new Map(), formats=new Map();
  const still=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const signed=n=>(n>=0?'+':'-')+whole(Math.abs(n));
  // perTreatment (Build 110): her own patients a week per treatment, once she moves a treatment's slider.
  const sandbox={perWeek:null,perTreatment:null,edits:{}};
  const MIX_COLORS=['#7b2d4b','#c0718a','#4d7358','#c49a4a','#5f6f9a','#9a6b4f'];
  let pane;
  // Her figure can be typed in the row for a kind of cost or a monthly subscription; a purchase opens its planner.
  const inlineOk=id=>/^cost:/.test(id)||/^need:.+:monthly$/.test(id);
  /* The donut: one arc per part, drawn from where each arc was last time this ring was shown, then settled. */
  function donut(parts,key){
    const sum=parts.reduce((n,p)=>n+(p.amount>0?p.amount:0),0);let at=0;
    const arcs=sum?parts.filter(p=>p.amount>0).map(p=>{const len=p.amount/sum*100,start=at;at+=len;return {len,start,color:p.color};}):[];
    const was=rings.get(key)||[];rings.set(key,arcs);
    const dash=(len,start)=>'stroke-dasharray:'+len.toFixed(3)+' '+(100-len).toFixed(3)+';stroke-dashoffset:'+(-start).toFixed(3);
    return '<svg class="ml-donut" viewBox="0 0 42 42" aria-hidden="true"><g transform="rotate(-90 21 21)"><circle class="ml-track" cx="21" cy="21" r="15.9155" pathLength="100"/>'+
      arcs.map((a,i)=>{const w=was[i]||{len:0,start:a.start};return '<circle cx="21" cy="21" r="15.9155" pathLength="100" stroke="'+a.color+'" style="'+dash(w.len,w.start)+'" data-len="'+a.len+'" data-start="'+a.start+'"/>';}).join('')+'</g></svg>';
  }
  // A total that rolls from the figure she saw last to the new one.
  function roll(key,value,format){
    const from=rolls.has(key)?rolls.get(key):value;rolls.set(key,value);formats.set(key,format);
    return '<span class="ml-roll" data-roll="'+esc(key)+'" data-from="'+from+'" data-to="'+value+'">'+esc(format(from))+'</span>';
  }
  function settle(){
    requestAnimationFrame(()=>{
      const foldButton=document.querySelector('.ml-money .ml-folds'),first=document.querySelector('.ml-money details.ml-group>summary');
      if(foldButton&&first&&!document.querySelector('.ml-money .mm-control-hint'))window.MMEmber?.controlHint(ui.host,'money-folds','Tap a section to see what is inside. Open all shows everything.',first,foldButton);
      const snap=still();
      document.querySelectorAll('.ml-money .ml-donut circle[data-len]').forEach(c=>{
        c.getBoundingClientRect();
        const len=Number(c.dataset.len),start=Number(c.dataset.start);
        c.style.strokeDasharray=len.toFixed(3)+' '+(100-len).toFixed(3);c.style.strokeDashoffset=(-start).toFixed(3);
        c.removeAttribute('data-len');
      });
      document.querySelectorAll('.ml-money [data-roll][data-from]').forEach(el=>{
        const from=Number(el.dataset.from),to=Number(el.dataset.to),format=formats.get(el.dataset.roll)||whole;
        el.removeAttribute('data-from');
        if(snap||from===to){el.textContent=format(to);return;}
        const t0=performance.now();
        const step=now=>{if(!el.isConnected)return;const k=Math.min(1,(now-t0)/220),e=1-Math.pow(1-k,3);el.textContent=format(k<1?Math.round(from+(to-from)*e):to);if(k<1)requestAnimationFrame(step);};
        requestAnimationFrame(step);
      });
    });
  }
  // Where a cost comes from: its milestone, Services, or her Foundation (what she already owns).
  const sourceOf=key=>['business','space','digital','vendors'].includes(key)?'tile:'+key:key==='services'?'services':key==='owned'?'foundation':'';
  const sourceLink=(to,text)=>to?'<button type="button" class="ml-src" data-cx="moneySource" data-id="'+esc(to)+'">'+esc(text)+'</button>':esc(text);
  function figure(l,per){
    if(l.status==='owned')return '$0 ✓';
    if(l.amount===null)return '';
    return currency(l.amount)+(per||'')+(l.status==='estimate'?' est.':'');
  }
  let menuSize=0, skincare=[];
  function sub(l,inTreatment){
    const parts=[];
    if(l.note&&l.status!=='owned'&&!(l.item&&l.item.buy))parts.push(esc(l.note));
    if(l.status==='owned')parts.push(l.ownedFrom==='services'?sourceLink('services','Owned in Services'):l.ownedFrom==='you'?'Marked by you':sourceLink('foundation','From your Foundation'));
    else if(l.status==='estimate')parts.push('Auto-estimated'+(l.source&&l.source.url?' · '+ui.link(l.source.url,'Source').replace('<a ','<a title="'+esc([l.source.label,l.source.checkedOn].filter(Boolean).join(' · '))+'" '):''));
    else if(l.status==='mine')parts.push(l.evidence==='paid'?'Paid':l.evidence==='quote'?'Your quote':'Your figure');
    else parts.push('No figure yet');
    if(!inTreatment&&l.neededFor&&l.neededFor.length&&l.neededFor.length<menuSize)parts.push(sourceLink('services','Needed for '+l.neededFor.join(', ')));
    if(l.id==='need:skincare'&&skincare.length)parts.push('In your menu: '+esc(skincare.join(', ')));
    if(l.remaining!=null)parts.push(esc(currency(l.remaining))+' remaining');
    return parts.join(' · ');
  }
  function inlineForm(id,kind,label,unit,value){
    return '<form class="ml-inline" data-id="'+esc(id)+'" data-kind="'+kind+'"><label><span aria-hidden="true">$</span><input type="number" name="value" min="0" max="'+(kind==='supply'?'100000':'1000000')+'" step=".01" inputmode="decimal" required value="'+(value==null?'':esc(value))+'" aria-label="'+esc(label)+'">'+(unit?'<span aria-hidden="true">'+unit+'</span>':'')+'</label><button>Save</button></form>';
  }
  function row(l,key,monthly,inTreatment){
    const write=ui.host.canWrite(), per=monthly?'/mo':'', yearly=l.per==='year';
    const canInline=write&&inlineOk(l.id), open=editing.has(l.id);
    const it=l.item||{}, name=it.product||l.label, detail=it.product?[it.maker,it.kind].filter(Boolean).join(' · '):(it.kind&&it.kind!==l.label?it.kind:'');
    const chips=(it.buy==='one-time'?'<span class="ml-chip is-once">One-time purchase</span>':it.buy==='first-order'?'<span class="ml-chip is-once">First order</span>':'')+
      (it.pick?'<span class="ml-chip is-pick">Your pick</span>':'')+(it.promo!=null&&l.status==='estimate'?'<span class="ml-chip">Promo '+esc(whole(it.promo))+' listed</span>':'');
    const own=write&&l.ownable?'<button type="button" class="ml-own" data-cx="ownThis" data-id="'+esc(l.id)+'">I own this</button>':
      write&&l.ownedFrom==='you'?'<button type="button" class="ml-own ml-unown" data-cx="unownThis" data-id="'+esc(l.id)+'">Need to buy</button>':'';
    const edit=!write||l.status==='owned'?'':canInline?'<button type="button" class="ml-edit" data-cx="editRow" data-id="'+esc(l.id)+'">'+(open?'Close':l.status==='missing'?'Add amount':'Edit')+'</button>':'<button type="button" class="ml-edit" data-cx="ledgerItem" data-id="'+esc(l.id)+'">'+(l.status==='missing'?'Add amount':'Edit')+'</button>';
    const form=canInline&&open?inlineForm(l.id,'cost',(yearly?'Yearly amount for ':monthly?'Monthly amount for ':'Amount for ')+l.label,yearly?'/yr':monthly?'/mo':'',l.status==='mine'?(yearly?l.billed:l.amount):null):'';
    return '<div class="ml-row is-'+l.status+'" data-row="'+esc(l.id)+'">'+thumb(l,key)+'<span class="ml-row-text"><strong>'+esc(name)+'</strong>'+(detail?'<em>'+esc(detail)+'</em>':'')+'<small>'+sub(l,inTreatment)+'</small></span><b>'+esc(figure(l,per))+'</b><span class="ml-meta">'+chips+'<span class="ml-acts">'+own+edit+'</span></span>'+form+'</div>';
  }
  function cta(text,actions){return '<section class="ml-cta"><p>'+esc(text)+'</p><div>'+actions+'</div></section>';}
  function ledger(g){
    const shownVisit=g.money.verified.visit;menuSize=((shownVisit.draft||shownVisit).treatments||[]).length;skincare=g.money.planning?.skincare||[];
    const b=g.money.board[pane], monthly=pane==='monthly';
    const groups=b.groups.map((group,i)=>({...group,color:colors[i%colors.length]}));
    const cons=monthly?g.money.board.monthly.consumables:[];
    const any=b.groups.some(x=>x.lines.some(l=>l.amount!==null&&l.status!=='owned'));
    const head=any?roll(pane,b.total,whole)+esc((b.estimated?' est.':'')+(monthly?'/mo':'')):esc('Add your first figure');
    const lead=monthly?'Simple monthly estimates · Consumables auto-estimated per visit':'Simple opening estimates · Edit any amount anytime';
    const counts=[b.estimated?b.estimated+' estimated':'',b.mine?b.mine+' yours':'',b.missing?b.missing+' to add':''].filter(Boolean).join(' · ');
    const hero='<div class="ml-summary">'+donut(groups.map(x=>({amount:x.total,color:x.color})),pane)+'<div><span class="ml-eyebrow">'+(monthly?'Monthly bills':'To open')+'</span><h2>'+head+'</h2><p>'+esc(lead)+'</p>'+(counts?'<p class="ml-counts">'+esc(counts)+'</p>':'')+'</div></div>';
    const list=groups.map(group=>{
      const key=pane+'-'+group.key, [title,lead]=TITLES[pane][group.key]||[group.label,''], n=group.lines.length;
      const unit=group.key==='services'&&!monthly?(n===1?'purchase':'purchases'):(n===1?'item':'items');
      const sum=group.key==='owned'?'<span class="ml-g-sum">$0 needed<small>'+n+' '+unit+'</small></span>':
        group.total?'<span class="ml-g-sum">'+esc(whole(group.total)+(group.estimated?' est.':'')+(monthly?'/mo':''))+'<small>'+n+' '+unit+(group.missing?' · '+group.missing+' to add':'')+'</small></span>':
        '<span class="ml-g-sum is-add">'+(group.missing?group.missing+' to add':'')+'<small>'+n+' '+unit+'</small></span>';
      const chap=group.chapter?'<span class="ml-chap is-'+esc(group.key)+'">M'+esc(Number(group.chapter.number))+' · '+esc(group.chapter.label)+'</span>':'';
      const peek='<span class="ml-peek">'+group.lines.slice(0,3).map(l=>thumb(l,group.key,true)).join('')+(n>3?'<span class="ml-thumb is-small is-more">+'+(n-3)+'</span>':'')+'</span>';
      const body=group.parts?group.parts.map(part=>{
        const pk=key+'-'+part.key, rows=part.lines.map(id=>group.lines.find(l=>l.id===id)).filter(Boolean), m=rows.length;
        const what=part.kind==='treatment'?[rows[0]&&rows[0].item&&rows[0].item.kind,m+' '+(m===1?'purchase':'purchases')]:['Shared by your treatments',m+' '+(m===1?'purchase':'purchases')];
        return '<details class="ml-part" data-ledger-group="'+esc(pk)+'"'+(isOpen(pk,true)?' open':'')+'><summary><span class="ml-p-name"><strong>'+esc(part.label)+'</strong><small>'+esc(what.filter(Boolean).join(' · '))+'</small></span><b>'+(part.total?esc(whole(part.total)+(part.estimated?' est.':'')):'')+'</b><span class="ml-chev" aria-hidden="true"></span></summary>'+rows.map(l=>row(l,group.key,monthly,part.kind==='treatment')).join('')+'</details>';
      }).join(''):group.lines.map(l=>row(l,group.key,monthly)).join('');
      return '<details class="ml-group" data-ledger-group="'+esc(key)+'"'+(isOpen(key,false)?' open':'')+'><summary><span class="ml-g-title">'+chap+'<strong>'+sourceLink(sourceOf(group.key),title)+'</strong>'+(lead?'<small>'+esc(lead)+'</small>':'')+peek+'</span>'+sum+'<span class="ml-chev" aria-hidden="true"></span></summary><div class="ml-card">'+body+'</div></details>';
    }).join('');
    const anyOpen=groups.some(group=>isOpen(pane+'-'+group.key,false));
    const foldAll=groups.length>1?'<p class="ml-folds"><button type="button" class="ml-link" data-cx="moneyFolds" data-id="'+(anyOpen?'close':'open')+'">'+(anyOpen?'Close all':'Open all')+'</button></p>':'';
    const consumables=cons.length?'<details class="ml-group" data-ledger-group="monthly-consumables"'+(isOpen('monthly-consumables',false)?' open':'')+'><summary><span class="ml-g-title"><span class="ml-chap is-services">M1 · Services</span><strong>Consumables per visit</strong><small>Auto-estimated from your Services picks</small></span><span class="ml-g-sum">Per visit</span><span class="ml-chev" aria-hidden="true"></span></summary><div class="ml-card">'+cons.map(c=>{
      const write=ui.host.canWrite(), open=editing.has('supply:'+c.id);
      const l={status:c.status,amount:c.amount,source:c.source,note:'',neededFor:[],remaining:null};
      const edit=write?'<button type="button" class="ml-edit" data-cx="editRow" data-id="supply:'+esc(c.id)+'">'+(open?'Close':c.status==='missing'?'Add amount':'Edit')+'</button>':'';
      return '<div class="ml-row is-'+c.status+'" data-row="'+esc(c.id)+'"><span class="ml-thumb" aria-hidden="true"><img src="'+ILL+'supply.webp" alt="" loading="lazy" decoding="async"></span><span class="ml-row-text"><strong>'+esc(c.name)+' consumables</strong><small>'+sub(l)+'</small></span><b>'+esc(figure(l,'/visit'))+'</b><span class="ml-meta"><span class="ml-acts">'+edit+'</span></span>'+(write&&open?inlineForm(c.id,'supply','Consumables per visit for '+c.name,'/visit',c.status==='mine'?c.amount:null):'')+'</div>';
    }).join('')+'</div></details>':'';
    const write=ui.host.canWrite(), r=g.money.review;
    // Her review lights the Money candle: offered in the bottom card whenever her numbers can be reviewed.
    const review=write&&r.canReview&&!r.current?button('Mark numbers reviewed','review',r.rev):'';
    const end=monthly
      ? cta('See how many patients cover these bills',(write?button('+ Add a bill','newLedgerCost','monthly'):'')+review+'<button class="cx-button primary" data-cx="moneyNext" data-id="profits">Open Profits →</button>')
      : cta('Add your own opening cost or continue',(write?button('+ Add a cost','newLedgerCost','setup'):'')+review+'<button class="cx-button primary" data-cx="moneyNext" data-id="monthly">Next: Monthly →</button>');
    const budget=monthly?'':'<button class="ml-secondary" data-act="plan-capital">Opening budget · '+(g.money.capital===null?'Add amount':esc(currency(g.money.capital)))+'</button>';
    settle();
    return '<section>'+hero+foldAll+list+consumables+budget+end+'</section>';
  }
  // Profits: the sandbox. Nothing is saved until "Save changes to My Menu".
  function profitsData(g){return ui.G.profits(g,{perWeek:sandbox.perWeek,perTreatment:sandbox.perTreatment,edits:sandbox.edits});}
  /* Build 110 (the founder, December 6: "mixed sliders ... for hydro facial, microneedling etc, then profits"). Each
     treatment has its own patients a week; the total slider shares a new total out by her mix. The engine counts. */
  const fill=n=>Math.round(Math.min(40,Math.max(0,n))/40*1000)/10+'%';
  const colorOf=i=>MIX_COLORS[i%MIX_COLORS.length];
  const mixNote=pf=>pf.mixed?'Your own mix of treatments. ':pf.even?(pf.treatments.length>1?'An even mix of your treatments. ':''):'Using your expected mix of visits. ';
  function monthText(r){
    if(!r.perWeek)return 'Not booked this week';
    const money=r.leavesMonth===null?whole(r.revenueMonth)+'/mo revenue est.':whole(r.leavesMonth)+'/mo after supplies est.';
    return money+' · '+r.hoursPerWeek+' hr'+(r.hoursPerWeek===1?'':'s')+'/wk';
  }
  function mixBar(pf){
    const total=pf.perWeek||0;
    const parts=pf.treatments.map((r,i)=>r.perWeek?'<i style="flex:'+r.perWeek+';background:'+colorOf(i)+'" title="'+esc(r.name+': '+r.perWeek)+'"></i>':'').join('');
    const legend=pf.treatments.map((r,i)=>'<span><i style="background:'+colorOf(i)+'"></i>'+esc(r.name)+' <b>'+esc(r.perWeek)+'</b></span>').join('');
    return '<div class="pf-mixbar" aria-hidden="true">'+(total?parts:'<i class="is-empty"></i>')+'</div><p class="pf-mixlegend">'+legend+'</p>';
  }
  function patientSlider(r,i,write){
    const id='pf-n-'+r.id.replace(/[^a-z0-9]/gi,'');
    return '<div class="pf-patients" style="--mix:'+colorOf(i)+'"><label for="'+id+'"><span><i></i>Patients / wk</span><output data-count-for="'+esc(r.id)+'">'+esc(r.perWeek)+'</output></label>'+
      '<input id="'+id+'" class="pf-range" type="range" min="0" max="40" step="1" value="'+esc(r.perWeek)+'" data-pf="count" data-offer="'+esc(r.id)+'" aria-label="'+esc(r.name+' patients per week')+'" style="--fill:'+fill(r.perWeek)+'"'+(write?'':' disabled')+'>'+
      '<small data-month-for="'+esc(r.id)+'">'+esc(monthText(r))+'</small></div>';
  }
  function profitsHero(pf){
    const part=key=>(pf.split.find(s=>s.key===key)||{}).amount||0;
    const split=[{amount:part('bills'),color:'#ab6579'},{amount:part('profit'),color:'#4d7358'}];
    let head,line='',eyebrow='Patients for profit';
    const known=pf.state==='ready'&&pf.fixedMonthly!==null;
    if(pf.state==='none')head=esc('Add treatments in My Menu');
    else if(pf.state==='incomplete'){
      const waiting=pf.treatments.filter(row=>row.weight>0&&row.supplies===null).map(row=>row.name);
      eyebrow='At '+pf.perWeek+' patient'+(pf.perWeek===1?'':'s')+' / wk';
      head=esc('Add supply costs to finish your estimate');
      line=esc(whole(pf.revenue)+'/mo estimated revenue · Supply cost needed for '+waiting.join(', '));
    }
    else if(pf.fixedMonthly===null)head=esc('Add a monthly bill to see your break-even');
    else {
      // The highlight is the profit at the weekly patients she set; it always says at how many, and est.
      eyebrow='At '+pf.perWeek+' patient'+(pf.perWeek===1?'':'s')+' / wk';
      head=roll('profit',pf.profit,signed)+'<small>/mo est. profit</small>';
      const even=pf.breakEvenPerWeek===null?'At these prices, visits do not cover your bills':'Break-even: '+pf.breakEvenPerWeek+' patient'+(pf.breakEvenPerWeek===1?'':'s')+' / wk';
      line=esc(even+' · Covers '+whole(pf.fixedMonthly)+'/mo bills'+(pf.fixedEstimated?' est.':''));
    }
    const legend=known?'<p class="ml-legend"><span><i style="background:#ab6579"></i>Fixed bills</span><span><i style="background:#4d7358"></i>Projected profit</span></p>':'';
    const more=pf.fixedMissing?pf.fixedMissing+' monthly bill'+(pf.fixedMissing===1?'':'s')+' still to add, so your break-even may rise.':'';
    return donut(split,'profits')+'<div><span class="ml-eyebrow">'+esc(eyebrow)+'</span><h2'+(known?' class="pf-figure'+(pf.profit<0?' is-loss':'')+'"':'')+'>'+head+'</h2>'+(line?'<p>'+line+'</p>':'')+legend+(more?'<p class="ml-counts">'+esc(more)+'</p>':'')+'</div>';
  }
  function leavesText(r){return r.leaves===null?'Add consumables':'Leaves '+currency(r.leaves)+'/visit'+(r.suppliesStatus==='estimate'?' est.':'');}
  function weekText(pf){return pf.hoursPerWeek!==null?'About '+pf.hoursPerWeek+' hrs/wk'+(pf.profit!==null?' · '+(pf.profit>=0?'+':'-')+whole(Math.abs(pf.profit))+'/mo est. profit':''):'';}
  function profits(g){
    const pf=profitsData(g), write=ui.host.canWrite();
    if(pf.state==='none')return '<section><div class="ml-summary" id="pf-hero">'+profitsHero(pf)+'</div><p>Add a treatment with a price and a time in My Menu, and Profits shows how many patients cover your bills.</p>'+cta('Your menu is where prices start','<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu →</button>')+'</section>';
    if(sandbox.perWeek===null)sandbox.perWeek=pf.perWeek;
    const cards=pf.treatments.map((r,i)=>{
      const price=r.priceEditable?'<label>Price <span>$</span><input type="number" data-pf="amount" data-offer="'+esc(r.id)+'" min="0" max="100000" step="1" inputmode="decimal" value="'+esc(r.price)+'"'+(write?'':' disabled')+'></label>':'<span class="pf-fixed">Price '+esc(currency(r.price))+' a visit · series</span>';
      const userCost=r.suppliesStatus==='mine', supplyOpen=!userCost||editing.has('supply:'+r.id);
      const supplyForm=write&&supplyOpen?inlineForm(r.id,'supply','Supply cost per visit for '+r.name,'/visit',userCost?r.supplies:null):'';
      const edit=write&&userCost?' <button type="button" class="ml-link" data-cx="editRow" data-id="supply:'+esc(r.id)+'" aria-label="'+esc((supplyOpen?'Close':'Edit')+' supply cost for '+r.name)+'">'+(supplyOpen?'Close':'Edit')+'</button>':'';
      const supplyText=r.supplies===null?'Supply cost per visit':(userCost?'Your consumables: ':'Auto-estimated consumables: ')+currency(r.supplies)+'/visit';
      const source=r.source&&r.source.url?' · '+ui.link(r.source.url,'Source').replace('<a ','<a title="'+esc([r.source.label,r.source.checkedOn].filter(Boolean).join(' · '))+'" '):'';
      return '<div class="pf-card"><div class="pf-top"><strong>'+esc(r.name)+'</strong><b data-leaves-for="'+esc(r.id)+'">'+esc(leavesText(r))+'</b></div><small>'+esc(supplyText)+source+edit+'</small>'+supplyForm+'<div class="pf-controls">'+price+'<label>Time <input type="number" data-pf="minutes" data-offer="'+esc(r.id)+'" min="5" max="480" step="5" inputmode="numeric" value="'+esc(r.minutes)+'"'+(write?'':' disabled')+'><span>min</span></label></div>'+patientSlider(r,i,write)+'</div>';
    }).join('');
    // Her expected mix (ChatGPT's visit-mix sheet) still sets the mix Profits uses.
    const mix='<p class="ml-counts"><span id="pf-mixnote">'+esc(mixNote(pf))+'</span>'+(write?'<button type="button" class="ml-link" data-act="opening-visits">Set your expected visit mix</button>':'')+'</p>';
    const slider='<div class="pf-week"><label for="pf-range"><strong>Weekly patients</strong><output id="pf-count">'+esc(pf.perWeek)+'</output></label><input id="pf-range" class="pf-range" type="range" min="0" max="40" step="1" value="'+esc(Math.min(40,pf.perWeek))+'" data-pf="week" style="--fill:'+fill(pf.perWeek)+'"><div id="pf-mix">'+mixBar(pf)+'</div><small id="pf-week">'+esc(weekText(pf))+'</small><small class="pf-mixhint">Move one treatment to set your own mix. This total shares a new number out by your mix.</small></div>';
    const save=write?'<section class="ml-cta"><p>Like these numbers?</p><small id="pf-note">'+esc(saveNote(pf))+'</small><div><button class="cx-button primary" data-cx="saveProfits" id="pf-save"'+(pf.changes.length?'':' disabled')+'>'+esc(saveLabel(pf))+'</button></div></section>':'';
    settle();
    return '<section><div class="ml-summary" id="pf-hero">'+profitsHero(pf)+'</div><h3 class="pf-title">Your services</h3>'+cards+mix+slider+save+ui.review(g.money.review,'profits',g)+(g.vision.myMenu.locked?ui.practiceLink(g):'')+ui.profitsToday(g,!pf.changes.length)+'</section>';
  }
  ui.profitsSynced=()=>!profitsData(ui.guide()).changes.length;
  const saveNote=pf=>pf.changes.length?'Your new prices and times stay here until you save them.':'Try a price or time here. Save it in My Menu.';
  const saveLabel=pf=>pf.changes.length?'Review changes in My Menu →':'Synced with My Menu ✓';
  // Live: the sandbox repaints its figures without redrawing the inputs she is using.
  function repaint(){
    const pf=profitsData(ui.guide()), hero=document.getElementById('pf-hero');
    if(!hero)return;
    hero.innerHTML=profitsHero(pf);
    pf.treatments.forEach(r=>{const el=Array.from(document.querySelectorAll('[data-leaves-for]')).find(x=>x.dataset.leavesFor===r.id);if(el)el.textContent=leavesText(r);});
    const week=document.getElementById('pf-week');if(week)week.textContent=weekText(pf);
    const count=document.getElementById('pf-count');if(count)count.textContent=pf.perWeek;
    const range=document.getElementById('pf-range');if(range){if(range!==document.activeElement)range.value=Math.min(40,pf.perWeek);range.style.setProperty('--fill',fill(pf.perWeek));}
    const mixEl=document.getElementById('pf-mix');if(mixEl)mixEl.innerHTML=mixBar(pf);
    const mixLine=document.getElementById('pf-mixnote');if(mixLine)mixLine.textContent=mixNote(pf);
    pf.treatments.forEach(r=>{
      const out=document.querySelector('[data-count-for="'+CSS.escape(r.id)+'"]');if(out)out.textContent=r.perWeek;
      const month=document.querySelector('[data-month-for="'+CSS.escape(r.id)+'"]');if(month)month.textContent=monthText(r);
      const input=document.querySelector('input[data-pf="count"][data-offer="'+CSS.escape(r.id)+'"]');
      if(input){if(input!==document.activeElement)input.value=r.perWeek;input.style.setProperty('--fill',fill(r.perWeek));}
    });
    const save=document.getElementById('pf-save');if(save){save.disabled=!pf.changes.length;save.textContent=saveLabel(pf);}
    const onward=document.querySelector('[data-profits-today]');if(onward)onward.hidden=!!pf.changes.length;
    const note=document.getElementById('pf-note');if(note)note.textContent=saveNote(pf);
    settle();
  }
  document.addEventListener('input',e=>{
    const el=e.target, kind=el.dataset&&el.dataset.pf;
    if(!kind||!el.closest('.ml-money'))return;
    if(kind==='week'){sandbox.perWeek=Number(el.value);sandbox.perTreatment=null;}
    else if(kind==='count'){
      const now=profitsData(ui.guide()), counts={};
      now.treatments.forEach(r=>{counts[r.id]=r.perWeek;});
      counts[el.dataset.offer]=Number(el.value);
      sandbox.perTreatment=counts;sandbox.perWeek=Object.values(counts).reduce((a,b)=>a+b,0);
    }
    else{
      const id=el.dataset.offer, edit=sandbox.edits[id]||(sandbox.edits[id]={}), n=el.value===''?null:Number(el.value);
      if(n===null||!Number.isFinite(n))delete edit[kind];else edit[kind]=n;
    }
    repaint();
  });
  ui.actions.saveProfits=()=>{
    if(!ui.host.canWrite())return;
    const pf=profitsData(ui.guide());
    if(!pf.changes.length)return;
    const before=pf.changes.map(ch=>JSON.stringify(ui.host.offeringState(ch.id)));
    const summary=pf.changes.map(ch=>{
      const row=pf.treatments.find(r=>r.id===ch.id);
      return row.name+' · '+[ch.amount!=null?currency(ch.amount):'',ch.minutes!=null?ch.minutes+' min':''].filter(Boolean).join(' · ');
    }).join('. ');
    ui.host.showTab('myMenu',()=>{
      const locked=ui.guide().vision.myMenu.locked;
      ui.host.confirmSheet({kicker:'My Menu',title:'Save changes to My Menu?',message:summary,
        acceptLabel:locked?'Update and relock menu':'Save menu changes',cancelLabel:'Back to Profits'},accepted=>{
        if(!accepted){ui.host.showTab('money');return;}
        if(!ui.host.canWrite() || ui.guide().vision.myMenu.locked!==locked ||
           pf.changes.some((ch,i)=>JSON.stringify(ui.host.offeringState(ch.id))!==before[i])){
          ui.host.toast('Your menu changed. Review these prices again in Profits.');return;
        }
        if(ui.undoable('My Menu updated with new prices & times',p=>ui.G.saveProfits(p,ui.K,pf.changes,ui.host.today()))){
          sandbox.edits={};ui.host.refresh();
        }
      });
    });
  };
  /* "I own this": a room or device purchase moves to You already own, at $0 needed. Undo puts it back. It records the
     purchase as hers (the plan's purchase record); her Foundation answers are not rewritten. */
  ui.actions.ownThis=id=>{
    const g=ui.guide(), l=g.money.board.setup.groups.flatMap(x=>x.lines).find(x=>x.id===id);
    if(!l||!l.ownable)return;
    if(!ui.undoable(l.label+' moved to You already own',p=>ui.G.setBuy(p,ui.K,l.need,{status:'owned'},ui.host.today())))return;
    folds.set('setup-owned',true);keepFolds();
    ui.host.refresh();
    const row=Array.from(document.querySelectorAll('.ml-money .ml-row')).find(r=>r.dataset.row===id);
    if(row&&ui.pulse)ui.pulse(row);
  };
  // "Need to buy": what she marked owned goes back to her list, any time after the toast (ChatGPT's review of Build 98).
  ui.actions.unownThis=id=>{
    const g=ui.guide(), l=g.money.board.setup.groups.flatMap(x=>x.lines).find(x=>x.id===id);
    if(!l||l.ownedFrom!=='you')return;
    if(!ui.undoable(l.label+' moved back to To open',p=>ui.G.unownNeed(p,ui.K,l.need,ui.host.today())))return;
    ui.host.refresh();
    const row=Array.from(document.querySelectorAll('.ml-money .ml-row')).find(r=>r.dataset.row===id);
    if(row&&ui.pulse)ui.pulse(row);
  };
  // A source label: to the milestone the cost comes from, to Services, or to her Foundation.
  ui.actions.moneySource=to=>{
    if(to==='foundation'){ui.actions.foundation();const owned=document.querySelector('.cx-foundation h3');if(owned&&ui.pulse)ui.pulse(owned);return;}
    if(to==='services'){ui.host.openServices();return;}
    if(/^tile:/.test(to))ui.openLaunchTile(to.slice(5),()=>{const list=document.querySelector('.cx-list');if(list&&ui.pulse)ui.pulse(list);});
  };
  // A link inside a group's header opens its place without folding the group.
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.ml-money summary .ml-src'))e.preventDefault();},true);
  ui.actions.editRow=id=>{if(editing.has(id))editing.delete(id);else editing.add(id);
    const at=Array.from(document.querySelectorAll('.ml-money .ml-row')).find(r=>r.dataset.row===id.replace(/^supply:/,''));
    let around=at&&at.closest('details[data-ledger-group]');while(around){folds.set(around.dataset.ledgerGroup,true);around=around.parentElement&&around.parentElement.closest('details[data-ledger-group]');}
    keepFolds();ui.host.refresh();const form=Array.from(document.querySelectorAll('.ml-inline')).find(f=>f.dataset.id===id.replace(/^supply:/,''));form?.querySelector('input')?.focus();};
  ui.actions.moneyNext=id=>ui.actions.moneyPane(id);
  // The next line without a figure: its box.
  ui.actions.nextMissing=()=>{
    document.querySelector('.ml-money .ml-row.is-missing .ml-edit')?.click();
    const input=document.querySelector('.ml-money .ml-inline input');
    if(input){input.scrollIntoView({block:'center'});input.focus();}
  };
  document.addEventListener('toggle',e=>{const key=e.target.dataset?.ledgerGroup;if(!key||!e.target.isConnected)return;folds.set(key,e.target.open);keepFolds();
    const btn=document.querySelector('.ml-money [data-cx=moneyFolds]');if(btn){const any=Array.from(document.querySelectorAll('.ml-money details.ml-group')).some(d=>d.open);btn.dataset.id=any?'close':'open';btn.textContent=any?'Close all':'Open all';}},true);
  ui.actions.moneyFolds=how=>{
    document.querySelectorAll('.ml-money details.ml-group').forEach(d=>{folds.set(d.dataset.ledgerGroup,how!=='close');});
    keepFolds();ui.host.refresh();
    document.querySelector('.ml-money [data-cx=moneyFolds]')?.focus({preventScroll:true});
  };
  ui.actions.moneyPane=id=>{if(id==='menu')id='profits';if(!panes[id])return;pane=id;ui.host.refresh();window.scrollTo(0,0);document.querySelector('.ml-tabs [aria-pressed=true]')?.focus({preventScroll:true})};
  document.addEventListener('submit', event=>{
    const form=event.target;
    if (!form.matches('.ml-money .ml-inline')) return;
    event.preventDefault();
    if (!ui.host.canWrite() || !form.reportValidity()) return;
    const id=form.dataset.id, n=Number(form.elements.value.value);
    if (form.dataset.kind==='supply') ui.host.change(p=>ui.G.setSupplyCost(p,ui.K,id,n));
    else ui.host.change(p=>ui.G.setCost(p,ui.K,id,{amount:n,kind:'quote'},ui.host.today()));
    editing.delete(id);editing.delete('supply:'+id);
    ui.host.refresh();
    if(form.dataset.kind==='supply'&&pane==='profits'){
      const treatment=profitsData(ui.guide()).treatments.find(row=>row.id===id);
      if(treatment&&treatment.suppliesStatus==='mine'){
        const unit=treatment.serviceId==='skin'?'facial':'visit';
        ui.host.toast(treatment.leaves<0?'Supplies exceed the visit price by '+currency(-treatment.leaves)+'.':'Each '+currency(treatment.price)+' '+unit+' leaves '+currency(treatment.leaves)+' toward your fixed costs.');
      }
    }
  });
  // My Menu's small money card (frozen screen): reads the same estimates.
  ui.menuBudget=g=>{
    const plan=g.money.planning;
    if(!plan) return '';
    const shown = g.money.verified.visit, first = (shown.draft || shown).treatments[0];
    if (!first) return '';
    const preview = plan.treatments[first.id];
    const result = first.leaves !== null ? currency(first.leaves)+' toward fixed costs per visit' :
      preview ? currency(preview.afterProducts)+' after estimated skincare, before other supplies' : 'Supply cost needed';
    return '<p>'+esc(first.name)+' · '+esc(currency(first.perVisit))+' per visit<br><strong>'+esc(result)+'</strong></p><div class="ml-budget-pair">'+[['setup','To open'],['monthly','Monthly']].map(([key,label])=>{
      const part=g.money.board[key];
      const known=part.groups.some(group=>group.lines.some(l=>l.amount!==null&&l.status!=='owned'));
      return '<button type="button" data-cx="menuBudgetPane" data-id="'+key+'"><small>'+label+'</small><strong>'+
        (known?whole(part.total)+(part.estimated?' est.':''):'Amount needed')+'</strong><span>'+(part.estimated?'Includes estimates':'Your figures')+
        (part.missing?' · '+part.missing+' to add':'')+' ›</span></button>';
    }).join('')+'</div>';
  };
  ui.actions.menuBudgetPane=id=>{if(id==='setup'||id==='monthly'){pane=id;ui.host.showTab('money')}};
  ui.actions.menuNumbers=()=>{pane='profits';ui.host.showTab('money')};
  /* Search (search.js): open a pane, and when a row is named, scroll to it, open its group and mark it for a moment. */
  ui.showMoneyRow=(to,id)=>{
    if(panes[to])pane=to;
    const after=()=>{
      window.scrollTo(0,0);
      if(!id)return;
      const row=Array.from(document.querySelectorAll('.ml-money .ml-row')).find(r=>r.dataset.row===id);
      if(!row)return;
      let group=row.closest('details');while(group){if(!group.open)group.open=true;group=group.parentElement&&group.parentElement.closest('details');}
      if(ui.pulse)ui.pulse(row);else row.scrollIntoView({block:'center'});
      (row.querySelector('.ml-edit')||row).focus?.({preventScroll:true});
    };
    if(document.documentElement.dataset.tab==='money'){ui.host.refresh();after();}
    else ui.host.showTab('money',after);
  };
  ui.money=g=>{
    pane ??= 'setup';
    const receipts=g.money.verified.receipts;
    return '<article class="ml-money"><header><h1>Money</h1>'+button('Receipts ('+receipts.length+') ›','receipts')+'</header><div class="ml-tabs" role="group" aria-label="Money views">'+Object.entries(panes).map(([id,name])=>'<button data-cx="moneyPane" data-id="'+id+'" aria-pressed="'+(id===pane)+'">'+name+'</button>').join('')+'</div>'+
      (pane==='profits'?profits(g):ledger(g))+'</article>';
  };
  ui.actions.receipts=()=>{
    const rows=ui.guide().money.verified.receipts;
    ui.sheet('Receipts ('+rows.length+')',rows.length?rows.map(r=>'<div class="ml-line"><strong>'+esc(r.label)+'</strong><b>'+currency(r.amount)+'</b><small>'+esc([ui.date(r.on),r.ref].filter(Boolean).join(' · ')||'Recorded payment')+'</small></div>').join(''):'<p>Your recorded payments will appear here.</p>');
  };
  ui.actions.newLedgerCost=id=>{
    const pipe=ui.guide().money[id], options=pipe.more.map(l=>[l.id,l.label]);
    const sheet=ui.form(id==='setup'?'Add an opening cost':'Add a monthly bill',select('Cost','kind',[...options,['custom','Another cost']],options[0]?.[0]||'custom')+field('Name','name','','maxlength="60"')+field('Your quote ($)','amount','','type="number" min="0" step=".01"'), 'Save cost',f=>{
      const custom=f.get('kind')==='custom';
      ui.host.change(p=>custom?ui.G.addCost(p,ui.K,{label:f.get('name').trim(),cadence:id==='setup'?'once':'monthly',ring:'other',kind:'quote',amount:f.get('amount')},ui.host.today()):ui.G.setCost(p,ui.K,f.get('kind'),{kind:'quote',amount:f.get('amount')},ui.host.today()));
    });
    const form=sheet.querySelector('form');
    function sync(){const custom=form.elements.kind.value==='custom';form.elements.name.required=custom;form.elements.name.closest('label').hidden=!custom;form.elements.amount.required=!custom;}
    form.elements.kind.onchange=sync;sync();
  };
  ui.actions.ledgerItem=id=>{
    const g=ui.guide(), line=g.money.expenses[id];
    if(!line)return;
    if(line.need&&line.cadence==='once'){if(g.shop.planning.some(n=>n.id===line.need))window.MMVisionMoney.planning(ui.host,line.need);else ui.host.openNeed(line.need);return;}
    const options=[['quote','Enter my quote'],['paid','Record a payment']];
    const receiptId='pay-'+crypto.randomUUID();
    const formSheet=ui.form(line.label,select('Update','mode',options,'quote')+field(line.per==='year'?'Annual bill amount ($)':'Amount ($)','value',line.evidence==='quote'?(line.billed??line.amount):'','type="number" min="0" max="1000000" step=".01" required'), 'Save',f=>{
      const n=f.get('value'),date=ui.host.today();
      if(f.get('mode')==='paid' && ui.guide().money.verified.receipts.filter(r=>r.expense===id).length>=12){ui.host.toast('This bill already has 12 recorded payments. Your existing receipts are saved.');return false;}
      ui.host.change(p=>f.get('mode')==='paid'?ui.G.payCost(p,ui.K,id,{id:receiptId,amount:n,on:date,settles:true}):ui.G.setCost(p,ui.K,id,{amount:n,kind:'quote'},date));
    });
    const form=formSheet.querySelector('form');form.elements.mode.onchange=()=>{form.elements.value.min=form.elements.mode.value==='paid'?'.01':'0';form.elements.value.value='';};
  };
})(window.MMConnected);
