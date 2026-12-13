/* Money: To open · Monthly · Profits (the founder's mockups, December 4). It reads the engine's `money.board` and
   `G.profits`; every figure is the engine's. Pane, open rows and the Profits sliders are presentation state.
   Build 179 (the founder, December 9: "everything should always be saving to the account"): a price or a time typed
   on Profits is saved to My Menu as she leaves the field, with Undo. There is no save card.
   Build 98 (the founder's brief, "Polish layer"): the donut's arcs glide (250 ms) and the big totals roll (220 ms)
   from what she saw last; with reduced motion both simply change. Group labels and "Needed for" are links to where
   the cost comes from, "I own this" moves a room or device purchase to Owned or provided, and Profits saves with Undo.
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
  const categoryByPane = {setup:'', monthly:''};
  // Approved illustrated Money direction, December 13. The chart still draws only canonical engine totals.
  const colors=['#9a5667','#d0a0a7','#c9a05f','#64795d','#d8b9a3','#9c7f8d','#e2cdb3'];
  const GROUP_COLOR={skincare:'#9a5667',equipment:'#d0a0a7',services:'#9a5667',business:'#c9a05f',space:'#64795d',digital:'#9c7f8d',vendors:'#d8b9a3',owned:'#b8c9b9',mine:'#b68b96',other:'#e2cdb3'};
  const GROUP_ART={skincare:'skincare',equipment:'equipment',business:'business',space:'space',digital:'digital',vendors:'vendors'};
  function chapterArt(key){
    const name=GROUP_ART[key], src=name?'/images/money/'+name+'.webp':key==='services'?'/images/candle-01/illustrations/facial.webp':key==='owned'?'/images/items/linens.webp':key==='consumables'?'/images/candle-01/illustrations/supply.webp':'';
    return src?'<span class="ml-chapter-art" aria-hidden="true"><img src="'+src+'" alt="" decoding="async" width="112" height="62"></span>':'<span class="ml-chapter-art ml-chapter-mark" aria-hidden="true">'+esc(key==='mine'?'+':'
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
    const it=l.item||{}, brandOrder=l.openingOrder || (l.sourceEntityId?.startsWith('vision:brand:') ? {name:l.label.replace(/ opening line$/i,'')} : null);
    const src=brandOrder?ILL+'kit.webp':picOf(l);
    if(!src)return '<span class="ml-thumb is-glyph'+(small?' is-small':'')+'" aria-hidden="true">'+esc(GLYPH[key]||'•')+'</span>';
    return '<span class="ml-thumb'+(small?' is-small':'')+'" aria-hidden="true"><img src="'+src+'" alt="" loading="'+(small?'eager':'lazy')+'" decoding="async">'+(!small&&(brandOrder?.name||it.maker)?'<span class="ml-mono">'+esc(initials(brandOrder?.name||it.maker))+'</span>':'')+'</span>';
  }
  // Each section's title and what it holds, by pane. The engine's own label stays the fallback.
  const TITLES={
    setup:{skincare:['Professional skincare','Opening orders, backbar & retail'],equipment:['Treatment equipment','Devices, machines & tools'],services:['For your services','Opening products & equipment'],business:['Business setup','Registration, licenses & permits'],space:['Space & Room','Furniture and room essentials'],digital:['Booking & Opening','Systems, booking & marketing'],vendors:['Vendors & Supplies','Accounts and first orders'],owned:['Owned or provided','Counted at $0'],mine:['Added by you','Costs you added'],other:['Other opening costs','']},
    monthly:{services:['For your services','Monthly costs your menu brings'],business:['Business','Insurance and fees'],space:['Space & Room','Rent and your room'],digital:['Booking & Opening','Software and subscriptions'],vendors:['Vendors & Backbar','Accounts and deliveries'],owned:['You already own',''],mine:['Added by you',''],other:['Other monthly bills','']}
  };
  const rings=new Map(), rolls=new Map(), formats=new Map();
  const still=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // perTreatment (Build 110): her own patients a week per treatment, once she moves a treatment's slider.
  const sandbox={perWeek:null,perTreatment:null,edits:{}};
  // Build 179: a treatment whose price or time she just saved keeps its editor open after the save redraws Profits.
  const keptOpen=new Set();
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
      const header=document.querySelector('.ml-ledger > header');
      const first=document.querySelector('.ml-ledger details.ml-group>summary');
      if(header&&first&&!header.parentElement.querySelector('.mm-control-hint'))window.MMEmber?.controlHint(ui.host,'money-folds','Tap a section to see its costs.',first,header);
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
  const sourceOf=key=>['business','space','digital','vendors'].includes(key)?'tile:'+key:['services','skincare','equipment'].includes(key)?'services':key==='owned'?'foundation':'';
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
    if(l.status==='owned'&&l.ownedFrom==='suite')parts.push('<button type="button" class="ml-src" data-cx="suite" data-id="'+esc(l.fromSpace)+'">'+esc(l.note)+'</button>');
    else if(l.status==='owned')parts.push(l.ownedFrom==='services'?sourceLink('services','Owned in Services'):l.ownedFrom==='you'?'Marked by you':sourceLink('foundation','From your Foundation'));
    else if(l.status==='estimate')parts.push('Auto-estimated'+(l.source&&l.source.url?' · '+ui.link(l.source.url,l.source.label || 'Source').replace('<a ','<a title="'+esc([l.source.label,l.source.checkedOn].filter(Boolean).join(' · '))+'" '):''));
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
    const it=l.item||{}, brandOrder=l.openingOrder || (l.sourceEntityId?.startsWith('vision:brand:') ? {name:l.label.replace(/ opening line$/i,'')} : null);
    const name=brandOrder?.name||(l.sourceEntityId?l.label:it.product||l.label), detail=brandOrder?'Professional opening order':it.product?[it.maker,it.kind].filter(Boolean).join(' · '):(it.kind&&it.kind!==l.label?it.kind:'');
    const linked=brandOrder && Array.isArray(brandOrder.products)?'<small class="ml-linked-products">'+esc(brandOrder.products.length+' '+(brandOrder.products.length===1?'product':'products')+' from Services')+'</small>':'';
    const chips=(it.buy==='one-time'?'<span class="ml-chip is-once">One-time purchase</span>':it.buy==='first-order'?'<span class="ml-chip is-once">First order</span>':'')+
      (it.pick?'<span class="ml-chip is-pick">Your pick</span>':'')+(it.promo!=null&&l.status==='estimate'?'<span class="ml-chip">Promo '+esc(whole(it.promo))+' listed</span>':'');
    const own=l.sourceEntityId?'':write&&l.ownable?'<button type="button" class="ml-own" data-cx="ownThis" data-id="'+esc(l.id)+'">I own this</button>':
      write&&l.ownedFrom==='you'?'<button type="button" class="ml-own ml-unown" data-cx="unownThis" data-id="'+esc(l.id)+'">Need to buy</button>':'';
    const edit=l.sourceEntityId?button(write?'Edit cost':'View cost','openingCost',l.sourceEntityId):!write||l.status==='owned'?'':canInline?'<button type="button" class="ml-edit" data-cx="editRow" data-id="'+esc(l.id)+'">'+(open?'Close':l.status==='missing'?'Add amount':'Edit')+'</button>':'<button type="button" class="ml-edit" data-cx="ledgerItem" data-id="'+esc(l.id)+'">'+(l.status==='missing'?'Add amount':'Edit')+'</button>';
    const form=canInline&&open?inlineForm(l.id,'cost',(yearly?'Yearly amount for ':monthly?'Monthly amount for ':'Amount for ')+l.label,yearly?'/yr':monthly?'/mo':'',l.status==='mine'?(yearly?l.billed:l.amount):null):'';
    const arrangement=l.id==='cost:waste'?button('View arrangement','safetyItem','comp:waste'):'';
    return '<div class="ml-row is-'+l.status+'" data-row="'+esc(l.id)+'">'+thumb(l,key)+'<span class="ml-row-text"><strong>'+esc(name)+'</strong>'+(detail?'<em>'+esc(detail)+'</em>':'')+'<small>'+sub(l,inTreatment)+'</small>'+linked+'</span><b>'+esc(figure(l,per))+'</b><span class="ml-meta">'+chips+'<span class="ml-acts">'+own+edit+arrangement+'</span></span>'+form+'</div>';
  }
  function cta(text,actions){return '<section class="ml-cta"><p>'+esc(text)+'</p><div>'+actions+'</div></section>';}
  function ledger(g){
    const shownVisit=g.money.verified.visit;menuSize=((shownVisit.draft||shownVisit).treatments||[]).length;skincare=g.money.planning?.skincare||[];
    const b=g.money.board[pane], monthly=pane==='monthly';
    const groups=b.groups.map((group,i)=>({...group,color:GROUP_COLOR[group.key]||colors[i%colors.length]}));
    const cons=monthly?g.money.board.monthly.consumables:[];
    const any=b.groups.some(x=>x.lines.some(l=>l.amount!==null&&l.status!=='owned'));
    // Lu (December 9): the amount is the point of this page, so it is large; "est." and "/mo" stay small beside it.
    const tail=(b.estimated?'est.':'')+(monthly?'/mo':'');
    const head=any?roll(pane,b.total,whole)+(tail?'<small>'+esc(tail)+'</small>':''):esc('Add your first figure');
    const lead=monthly?'Simple monthly estimates · Consumables auto-estimated per visit':'Simple opening estimates · Edit any amount anytime';
    const counts=[b.estimated?b.estimated+' estimated':'',b.mine?b.mine+' yours':'',b.missing?b.missing+' to add':''].filter(Boolean).join(' · ');
    const hero='<div class="ml-summary">'+donut(groups.map(x=>({amount:x.total,color:x.color})),pane)+'<div><span class="ml-eyebrow">'+(monthly?'Monthly bills':'To open')+'</span><h2>'+head+'</h2><p>'+esc(lead)+'</p>'+(counts?'<p class="ml-counts">'+esc(counts)+'</p>':'')+'</div></div>';
    const categories = groups.map(group => [group.key, ['skincare','equipment'].includes(group.key)?(TITLES[pane][group.key]?.[0] || group.label):group.chapter?.label || group.label]);
    if (cons.length) categories.push(['consumables', 'Consumables']);
    if (!categories.some(([key]) => key === categoryByPane[pane])) categoryByPane[pane] = '';
    const selected = categoryByPane[pane];
    /* How many rows each choice shows, for the list behind the filter button (the filter standard, Build 164). */
    const lineCount = key => key === 'consumables' ? cons.length : key ? (groups.find(group => group.key === key)?.lines.length || 0) :
      groups.reduce((n, group) => n + group.lines.length, 0) + cons.length;
    const filters = categories.length > 1 ? '<div data-category-filter role="group" aria-label="Filter costs by category">' +
      [['', 'All'], ...categories].map(([key, label]) => '<button type="button" data-cx="moneyCategory" data-id="'+esc(key)+'" data-count="'+lineCount(key)+'" aria-pressed="'+(selected === key)+'">'+esc(label)+'</button>').join('') + '</div>' : '';
    const visibleGroups = groups.filter(group => !selected || selected === group.key);
    const list=visibleGroups.map(group=>{
      const key=pane+'-'+group.key, [title,lead]=TITLES[pane][group.key]||[group.label,''], n=group.lines.length;
      const unit=group.key==='services'&&!monthly?(n===1?'purchase':'purchases'):(n===1?'item':'items');
      const sum=group.key==='owned'?'<span class="ml-g-sum">$0 needed<small>'+n+' '+unit+'</small></span>':
        (group.total!==0 || !group.missing)?'<span class="ml-g-sum">'+esc(whole(group.total)+(group.estimated?' est.':'')+(monthly?'/mo':''))+'<small>'+n+' '+unit+(group.missing?' · '+group.missing+' to add':'')+'</small></span>':
        '<span class="ml-g-sum is-add">'+(group.missing?group.missing+' to add':'Amount needed')+'<small>'+n+' '+unit+'</small></span>';
      const chap=group.chapter?'<span class="ml-chap is-'+esc(group.key)+'">M'+esc(Number(group.chapter.number))+' · '+esc(group.chapter.label)+'</span>':'';
      // One compact illustration per category; individual purchases keep their thumbnails inside.
      const body=group.parts?group.parts.map(part=>{
        const pk=key+'-'+part.key, rows=part.lines.map(id=>group.lines.find(l=>l.id===id)).filter(Boolean), m=rows.length;
        const what=part.kind==='treatment'?[rows[0]&&rows[0].item&&rows[0].item.kind,m+' '+(m===1?'purchase':'purchases')]:['Shared by your treatments',m+' '+(m===1?'purchase':'purchases')];
        return '<details class="ml-part" data-ledger-group="'+esc(pk)+'"'+(isOpen(pk,true)?' open':'')+'><summary><span class="ml-p-name"><strong>'+esc(part.label)+'</strong><small>'+esc(what.filter(Boolean).join(' · '))+'</small></span><b>'+(part.total?esc(whole(part.total)+(part.estimated?' est.':'')):'')+'</b><span class="ml-chev" aria-hidden="true"></span></summary>'+rows.map(l=>row(l,group.key,monthly,part.kind==='treatment')).join('')+'</details>';
      }).join(''):group.lines.map(l=>row(l,group.key,monthly)).join('');
      return '<details class="ml-group" data-ledger-group="'+esc(key)+'"'+(isOpen(key,false)?' open':'')+'><summary>'+chapterArt(group.key)+'<span class="ml-g-title">'+chap+'<strong>'+sourceLink(sourceOf(group.key),title)+'</strong>'+(lead?'<small>'+esc(lead)+'</small>':'')+'</span>'+sum+'<span class="ml-chev" aria-hidden="true"></span></summary><div class="ml-card">'+body+'</div></details>';
    }).join('');
    const anyOpen=visibleGroups.some(group=>isOpen(pane+'-'+group.key,false));
    const foldAll=visibleGroups.length>1?'<p class="ml-folds"><button type="button" class="ml-link" data-cx="moneyFolds" data-id="'+(anyOpen?'close':'open')+'">'+(anyOpen?'Close all':'Open all')+'</button></p>':'';
    const consumables=cons.length && (!selected || selected==='consumables')?'<details class="ml-group" data-ledger-group="monthly-consumables"'+(isOpen('monthly-consumables',false)?' open':'')+'><summary>'+chapterArt('consumables')+'<span class="ml-g-title"><span class="ml-chap is-services">M1 · Services</span><strong>Consumables per visit</strong><small>Auto-estimated from your Services picks</small></span><span class="ml-g-sum">Per visit</span><span class="ml-chev" aria-hidden="true"></span></summary><div class="ml-card">'+cons.map(c=>{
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
    return '<section>'+hero+filters+foldAll+list+consumables+budget+end+'</section>';
  }
  // Profits: prices and times save to My Menu as she leaves the field (Build 179); the sliders are for trying numbers.
  const calendar = {view:'week', month:'', workdays:[1,2,3,4,5], rates:{}, monthlyRates:{}};
  function calendarData(g) {
    if (!calendar.month) calendar.month = ui.host.today().slice(0,7);
    return ui.G.calendarProfits(g,{...sandbox,...calendar,rates:{...calendar.rates,...calendar.monthlyRates[calendar.month]}});
  }
  function monthName(year=false){
    return new Date(calendar.month+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',...(year?{year:'numeric'}:{}),timeZone:'UTC'});
  }
  function monthResult(c) {
    const title=c.profit!==null ? currency(c.profit)+(c.fixedMissing?' after known monthly costs':' estimated monthly profit') :
      c.left!==null ? currency(c.left)+' before monthly bills' : 'Add missing supply costs';
    const notes=[c.estimated?'Includes estimates':'',c.fixedMissing?c.fixedMissing+' bill amounts to add':''].filter(Boolean).join(' · ');
    return '<strong>'+esc(title)+'</strong><small>After supplies and entered bills. Before taxes and owner pay.</small>'+
      (notes?'<small>'+esc(notes)+'</small>':'');
  }
  function calendarHeader(c) {
    const tabs=['day','week','month'].map(v=>'<button type="button" data-cx="profitPeriod" data-id="'+v+'" aria-pressed="'+(v===calendar.view)+'">'+v+'</button>').join('');
    return '<div class="pf-calendar"><div class="pc-month-nav"><button data-cx="shiftMonth" data-id="-1" aria-label="Previous month">‹</button><label>'+monthName(true)+'<input type="month" aria-label="Planning month" value="'+esc(calendar.month)+'" data-plan-month></label><button data-cx="shiftMonth" data-id="1" aria-label="Next month">›</button></div><div id="pf-month-result" aria-live="polite">'+monthResult(c)+'</div><div class="pc-switch"><b>Plan visits by</b><div class="pf-period">'+tabs+'</div></div></div>';
  }
  ui.actions.shiftMonth=delta=>{
    const date=new Date(calendar.month+'-01T12:00:00Z');
    date.setUTCMonth(date.getUTCMonth()+Number(delta));
    calendar.month=date.toISOString().slice(0,7);ui.host.refresh();
  };
  const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  function workdayEditor(){
    return '<details class="pc-days"><summary>Edit working days</summary>'+weekdays.map((d,i)=>'<label><input type="checkbox" data-workday="'+i+'" '+(calendar.workdays.includes(i)?'checked':'')+'> '+d+'</label>').join('')+'</details>';
  }
  function periodTotal(c){
    return Number(c.rows.reduce((sum,r)=>sum+r[calendar.view],0).toFixed(2));
  }
  function heading(c){
    if(calendar.view==='month')return '<h2 class="pc-month-title">Your '+monthName()+' visits</h2>';
    const daily=calendar.view==='day';
    const detail=daily?new Intl.ListFormat('en-US').format(calendar.workdays.map(d=>weekdays[d]+'s')):calendar.workdays.length+' working days · '+periodTotal(c)+' visits';
    return '<div class="pc-heading"><h2>'+(daily?'A working day':'A typical week')+'</h2><i>'+esc(detail)+'</i></div>';
  }
  function recap(c){
    if(calendar.view==='month'){
      const line=(label,val)=>'<div><span>'+label+'</span><b>'+val+'</b></div>';
      return '<h2 class="pc-month-title">How your profit adds up</h2><div class="pc-table">'+line('Sales · '+c.visits+' visits',currency(c.sales))+line('Treatment supplies',c.supplies===null?'Amount needed':'−'+currency(c.supplies))+line('Monthly bills',c.fixed===null?'Amount needed':'−'+currency(c.fixed))+line(c.fixedMissing?'After known monthly costs':'Estimated monthly profit',c.profit===null?'More figures needed':currency(c.profit))+'</div>';
    }
    return '<div class="pc-tally">'+(calendar.view==='day'?'<b>'+periodTotal(c)+' visits per working day</b>':'')+'<i>'+c.workingDays+' working days in '+monthName()+' · '+c.visits+' visits</i></div>';
  }
  ui.actions.profitPeriod=v=>{
    if(['day','week','month'].includes(v)){calendar.view=v;ui.host.refresh();}
  };
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-workday]')){
      const checked=[...el.closest('details').querySelectorAll('input:checked')];
      if(!checked.length){el.checked=true;return;}
      calendar.workdays=checked.map(x=>Number(x.dataset.workday));
    }else if(el.matches('[data-plan-month]')){
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(el.value)){el.value=calendar.month;return;}
      calendar.month=el.value;
    }else return;
    ui.host.refresh();
  });
  function calendarSlider(row,write,name){
    const value=row[calendar.view], unit=calendar.view==='day'?'working day':calendar.view;
    const max=Math.max(Math.ceil(value),calendar.view==='month'?200:40);
    const step=(dir,sign)=>'<button type="button" class="pc-step" data-step="'+dir+'" aria-label="'+(dir<0?'Decrease':'Increase')+' visits for '+esc(name)+'"'+(write?'':' disabled')+'>'+sign+'</button>';
    return '<div class="pc-adjust">'+step(-1,'−')+'<input class="pf-range" type="range" min="0" max="'+max+'" step="1" value="'+Math.round(value)+'" data-pf="calendar" data-offer="'+esc(row.id)+'" aria-label="'+esc(name)+' visits per '+unit+'"'+(write?'':' disabled')+'><output>'+value+'</output>'+step(1,'+')+'</div>';

  }
  function profitsData(g){return ui.G.profits(g,{perWeek:sandbox.perWeek,perTreatment:sandbox.perTreatment,edits:sandbox.edits});}
  function leavesText(r){return r.leaves===null?'Add consumables':'Leaves '+currency(r.leaves)+'/visit'+(r.suppliesStatus==='estimate'?' est.':'');}
  function perVisit(r){return r.leaves===null?'Add supply cost':currency(r.leaves)+' per visit'+(r.suppliesStatus==='estimate'?' est.':'');}
  function equation(r){return esc(currency(r.price)+' price − '+(r.supplies===null?'unknown':currency(r.supplies))+' supplies = ')+'<b>'+esc(perVisit(r))+'</b>';}
  function profits(g){
    const pf=profitsData(g), write=ui.host.canWrite();
    if(pf.state==='none')return '<section><div class="ml-summary" id="pf-hero"><strong>My Profits</strong></div><p>Add a treatment with a price and a time in My Menu, and Profits shows how many patients cover your bills.</p>'+cta('Your menu is where prices start','<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu →</button>')+'</section>';
    // Build 174: no freezing the first default here. Until she picks a pace, Profits follows the engine's steady default.
    const projection=calendarData(g);
    const cards=pf.treatments.map((r,i)=>{
      const price=r.priceEditable?'<label>Price <span>$</span><input type="number" data-pf="amount" data-offer="'+esc(r.id)+'" min="0" max="100000" step="1" inputmode="decimal" value="'+esc(r.price)+'"'+(write?'':' disabled')+'></label>':'<span class="pf-fixed">Price '+esc(currency(r.price))+' a visit · series</span>';
      const userCost=r.suppliesStatus==='mine', supplyOpen=!userCost||editing.has('supply:'+r.id);
      const supplyForm=write&&supplyOpen?inlineForm(r.id,'supply','Supply cost per visit for '+r.name,'/visit',userCost?r.supplies:null):'';
      const edit=write&&userCost?' <button type="button" class="ml-link" data-cx="editRow" data-id="supply:'+esc(r.id)+'" aria-label="'+esc((supplyOpen?'Close':'Edit')+' supply cost for '+r.name)+'">'+(supplyOpen?'Close':'Edit')+'</button>':'';
      const supplyText=r.supplies===null?'Supply cost per visit':(userCost?'Your consumables: ':'Auto-estimated consumables: ')+currency(r.supplies)+'/visit';
      const source=r.source&&r.source.url?' · '+ui.link(r.source.url,'Source').replace('<a ','<a title="'+esc([r.source.label,r.source.checkedOn].filter(Boolean).join(' · '))+'" '):'';
      const row=projection.rows[i], service=g.vision.services.find(s=>s.id===r.serviceId);
      const offer=g.vision.offerings.find(o=>o.id===r.id);
      const art=service?.treatments.find(t=>t.id===offer?.visit)?.image||service?.image;
      const image=art?.src?.startsWith('/images/')?art.src:'/images/candle-01/illustrations/facial.webp';
      const daily=calendar.view==='day', count=row[calendar.view];
      const badge=daily?perVisit(r):count+(calendar.view==='week'?' / week':' visits');
      const adjust=calendarSlider(row,write,r.name);
      return '<article class="pc-treatment pf-card"><div class="pc-treatment-head"><img src="'+esc(image)+'" alt=""><div><strong>'+esc(r.name)+'</strong><small data-count-label="'+esc(r.id)+'">'+esc(badge)+'</small></div></div>'+
        adjust+'<p class="pc-equation" data-equation="'+esc(r.id)+'">'+equation(r)+'</p><details class="pc-edit"'+(r.supplies===null||editing.has('supply:'+r.id)||keptOpen.has(r.id)?' open':'')+'><summary>Edit price, time &amp; supplies</summary><small>'+esc(supplyText)+source+edit+'</small>'+supplyForm+'<div class="pf-controls">'+price+'<label>Time <input type="number" data-pf="minutes" data-offer="'+esc(r.id)+'" min="5" max="480" step="5" value="'+esc(r.minutes)+'"'+(write?'':' disabled')+'> min</label></div></details></article>';

    }).join('');
    // Build 156 (the founder, December 8: "nothing told me something was incomplete"): a treatment on her opening menu
    // that is not counted yet is named here, with its picture, why, and one tap to fix it in My Menu.
    const why={unpriced:'Not counted yet: add a price and visit time',draft:'Not counted yet: finish it in My Menu','missing-product':'Not counted yet: a product it uses is missing'};
    const waiting=(g.money.visit.excluded||[]).filter(x=>why[x.reason]);
    const nudge=waiting.length?'<section class="pf-waiting" aria-label="Not counted yet">'+waiting.map(x=>{
      const offer=g.vision.offerings.find(o=>o.id===x.id), service=g.vision.services.find(s=>s.id===offer?.service);
      const art=service?.treatments?.find(t=>t.id===offer?.visit)?.image||service?.image;
      const image=art?.src?.startsWith('/images/')?art.src:'/images/candle-01/illustrations/facial.webp';
      // Unpriced means a price, a visit time or both are missing: name only what is (audit, Build 170).
      const noPrice=offer?.amount==null, noTime=offer?.kind==='treatment'&&!(offer?.minutes>0), onlyTime=!noPrice&&noTime;
      const line=x.reason!=='unpriced'?why[x.reason]:'Not counted yet: add '+(onlyTime?'a visit time':noTime?'a price and visit time':'a price');
      return '<div class="pf-waiting-row"><img src="'+esc(image)+'" alt=""><span><strong>'+esc(x.name||'A treatment')+'</strong><small>'+esc(line)+'</small></span>'+
        (write?'<button type="button" class="cx-button" data-cx="fixInMenu" data-id="'+esc(x.id)+'">'+(x.reason!=='unpriced'?'Open':onlyTime?'Set time':'Set price')+'</button>':'')+'</div>';
    }).join('')+'</section>':'';
    // Her expected mix (ChatGPT's visit-mix sheet) still sets the mix Profits uses.
    const mix='<p class="ml-counts">'+(write?'<button type="button" class="ml-link" data-act="opening-visits">Set your expected visit mix</button>':'')+'</p>';
    settle();
    return '<section class="pc-plan pc-'+calendar.view+'">'+calendarHeader(projection)+'<div id="pc-heading">'+heading(projection)+'</div>'+cards+nudge+'<div id="pc-recap">'+recap(projection)+'</div>'+workdayEditor()+mix+ui.review(g.money.review,'profits',g)+(g.vision.myMenu.locked?ui.practiceLink(g):'')+ui.profitsToday(g,!pf.changes.length)+'</section>';
  }
  // Opens My Menu, then presses that treatment's own Set price (or its card) once the menu is drawn.
  ui.actions.fixInMenu=id=>ui.host.showTab('myMenu',()=>setTimeout(()=>{
    const scope=document.querySelector('.tm-menu'), sel=a=>'[data-v-action="'+a+'"][data-v-id="'+CSS.escape(id)+'"]';
    const button=scope?.querySelector(sel('menu-set-price'))||scope?.querySelector(sel('edit-offering'))||scope?.querySelector(sel('menu-inline-edit'));
    if(button){button.scrollIntoView({block:'center'});button.click();}
  },60));
  ui.profitsSynced=()=>!profitsData(ui.guide()).changes.length;
  // Live: the sandbox repaints its figures without redrawing the inputs she is using.
  function repaint(){
    const pf=profitsData(ui.guide());
    const result=document.getElementById('pf-month-result');
    if(result){
      const projection=calendarData(ui.guide());
      result.innerHTML=monthResult(projection);
      document.querySelector('#pc-heading').innerHTML=heading(projection);
      document.querySelector('#pc-recap').innerHTML=recap(projection);
      for(const row of projection.rows){
        const label=document.querySelector('[data-count-label="'+CSS.escape(row.id)+'"]');
        const r=pf.treatments.find(r=>r.id===row.id);
        if(label)label.textContent=calendar.view==='day'?perVisit(r):row[calendar.view]+(calendar.view==='week'?' / week':' visits');
        if(label){const card=label.closest('article');card.querySelector('output').textContent=row[calendar.view];card.querySelector('[data-equation]').innerHTML=equation(r);}
      }
    }
    if(!result)return;

    pf.treatments.forEach(r=>{const el=Array.from(document.querySelectorAll('[data-leaves-for]')).find(x=>x.dataset.leavesFor===r.id);if(el)el.textContent=leavesText(r);});
    const onward=document.querySelector('[data-profits-today]');if(onward)onward.hidden=!!pf.changes.length;
    settle();
  }
  document.addEventListener('input',e=>{
    const el=e.target, kind=el.dataset&&el.dataset.pf;
    if(!kind||!el.closest('.ml-money'))return;
    if(kind==='calendar'){
      const overrides=calendar.monthlyRates[calendar.month] ||= {};
      if(calendar.view!=='month')delete overrides[el.dataset.offer];
      const rates=calendar.view==='month'?overrides:calendar.rates;
      rates[el.dataset.offer]={period:calendar.view,count:Number(el.value)};

    }
    else{
      const id=el.dataset.offer, edit=sandbox.edits[id]||(sandbox.edits[id]={}), n=el.value===''?null:Number(el.value);
      if(n===null||!Number.isFinite(n))delete edit[kind];else edit[kind]=n;
    }
    repaint();
  });
  document.addEventListener('click',e=>{
    const step=e.target.closest('[data-step]');
    if(!step)return;
    const input=step.parentElement.querySelector('input');
    input.value=Number(input.value)+Number(step.dataset.step);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  /* Build 179: a price or a time is saved to My Menu as she leaves the field (or presses Enter), with Undo. The redraw
     waits a moment so the field she moved to gets her focus back, and that treatment's editor stays open. */
  function saveProfits(){
    if(!ui.host.canWrite())return;
    const pf=profitsData(ui.guide());
    if(!pf.changes.length)return;
    const summary=pf.changes.map(ch=>{
      const row=pf.treatments.find(r=>r.id===ch.id);
      return [row?row.name:'',ch.amount!=null?currency(ch.amount):'',ch.minutes!=null?ch.minutes+' min':''].filter(Boolean).join(' · ');
    }).join('. ');
    pf.changes.forEach(ch=>keptOpen.add(ch.id));
    if(!ui.undoable('Saved to My Menu: '+summary,p=>ui.G.saveProfits(p,ui.K,pf.changes,ui.host.today())))return;
    sandbox.edits={};
    setTimeout(()=>{
      const a=document.activeElement, mine=a&&a.matches&&a.matches('.ml-money [data-pf][data-offer]');
      const sel=mine?'.ml-money [data-pf="'+a.dataset.pf+'"][data-offer="'+CSS.escape(a.dataset.offer)+'"]':'';
      ui.host.refresh();
      const back=sel&&document.querySelector(sel);
      if(back)back.focus({preventScroll:true});
    },0);
  }
  document.addEventListener('change',e=>{
    const kind=e.target.dataset&&e.target.dataset.pf;
    if((kind==='amount'||kind==='minutes')&&e.target.closest('.ml-money'))saveProfits();
  });
  /* "I own this": a room or device purchase moves to Owned or provided, at $0 needed. Undo puts it back. It records the
     purchase as hers (the plan's purchase record); her Foundation answers are not rewritten. */
  ui.actions.ownThis=id=>{
    const g=ui.guide(), l=g.money.board.setup.groups.flatMap(x=>x.lines).find(x=>x.id===id);
    if(!l||!l.ownable)return;
    if(!ui.undoable(l.label+' moved to Owned or provided',p=>ui.G.setBuy(p,ui.K,l.need,{status:'owned'},ui.host.today())))return;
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
    if(/^tile:/.test(to))ui.openLaunchTile(to.slice(5),()=>{const list=document.querySelector('.mr-chapter');if(list&&ui.pulse)ui.pulse(list);});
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
  ui.actions.moneyCategory = id => { categoryByPane[pane] = id; ui.host.refresh(); };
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
  /* My Menu's "My Profits →" (Build 174): it carries the pace she picked on the payback slip (3, 5 or 8 a week). Profits
     opens on a typical week at that pace, so the visits she sees are the ones she chose; her unsaved price edits stay. */
  ui.actions.menuNumbers=id=>{
    const pace=Number(id);
    if([3,5,8].includes(pace)){
      sandbox.perWeek=pace;sandbox.perTreatment=null;calendar.rates={};calendar.monthlyRates={};calendar.view='week';
    }else calendar.view='month';
    pane='profits';ui.host.showTab('money');
  };
  /* Search (search.js): open a pane, and when a row is named, scroll to it, open its group and mark it for a moment. */
  ui.showMoneyRow=(to,id)=>{
    if(panes[to])pane=to;
    if(id && pane in categoryByPane) categoryByPane[pane]='';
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
    return '<article class="ml-money ml-ledger'+(pane==='profits'?' pc-wallet':'')+'"><header><h1>Money</h1>'+button('Receipts ('+receipts.length+') ›','receipts')+'</header><div class="ml-tabs" role="group" aria-label="Money views">'+Object.entries(panes).map(([id,name])=>'<button data-cx="moneyPane" data-id="'+id+'" aria-pressed="'+(id===pane)+'">'+name+'</button>').join('')+'</div>'+
      (pane==='profits'?profits(g):ledger(g))+'</article>';
  };
  ui.actions.receipts=()=>{
    const rows=ui.guide().money.verified.receipts;
    ui.sheet('Receipts ('+rows.length+')',rows.length?rows.map(r=>'<div class="ml-line"><strong>'+esc(r.label)+'</strong><b>'+currency(r.amount)+'</b><small>'+esc([ui.date(r.on),r.ref].filter(Boolean).join(' · ')||'Recorded payment')+'</small></div>').join(''):'<p>Your recorded payments will appear here.</p>');
  };
  ui.actions.openingCost=id=>{
    const inventory=ui.G.selectInventorySummary(ui.guide());
    const item=inventory?.items.find(i=>i.id===id);
    if(!item)return;
    const figure=item.provided?'Provided by '+item.provided.label:item.owned?'Owned · $0':item.amount===null?'Amount needed':currency(item.amount)+(item.evidence==='estimate'?' est.':'');
    const brand=id.startsWith('vision:brand:');
    const amount=brand?'<div class="ml-order-hero"><img src="/images/money/skincare.webp" alt="Illustration of professional skincare"><div><strong>Professional opening order</strong><p>'+esc(figure)+'</p><small>Use your supplier’s actual quote. Product choices are not orders.</small></div></div>':'<p>'+esc(figure)+'</p>';
    if(item.provided || item.paid || !ui.host.canWrite())return ui.sheet(item.name,amount);
    const bed=id==='preset:gear_bed', received=!!item.receivedOn || ['arriving_today','ordered'].includes(item.status);
    const names={mechanical:'Electric bed',hydraulic:'Hydraulic bed'};
    const variants=[['','Current selection']];
    if(bed)for(const type of inventory.bedTypes){
      variants.push([type.id,names[type.id]+' · '+(type.amount==null?'Amount needed':currency(type.amount)+' est.')]);
    }
    if(!received)variants.push(['owned','Already owned · $0']);
    const choice=bed?ui.chips('Treatment bed','bed',variants,item.owned?'owned':item.variant || ''):'';
    const sheet=ui.form(item.name,amount+choice+field(brand?'Supplier quote ($)':'Confirmed price','price',item.confirmedPrice??'','type="number" min="0" max="1000000" step=".01" inputmode="decimal"')+
      (bed?'<div data-bed-source></div>':item.sourceUrl?ui.link(item.sourceUrl,item.source || 'Estimate source'):''),'Save cost',f=>{
      const patch={confirmedPrice:f.get('price')===''?null:Number(f.get('price'))}, variant=f.get('bed');
      if(bed && variant && variant!==(item.owned?'owned':item.variant)){
        patch.variant=variant==='owned'?'':variant;patch.owned=variant==='owned';
        if(!received && item.owned!==patch.owned)patch.whereStatus=patch.owned?(item.status==='in_suite'?'in_suite':'at_home'):'still_need';
      }
      ui.host.editInventory(id,patch);
    });
    if(bed){
      const form=sheet.querySelector('form');
      function showSource(){
        const selected=form.elements.bed.value;
        const type=selected?inventory.bedTypes.find(v=>v.id===selected):item;
        const note=type?.note || type?.estNote;
        form.querySelector('[data-bed-source]').innerHTML=(note?'<p>'+esc(note)+'</p>':'')+
          (type?.sourceUrl?ui.link(type.sourceUrl,type.source || 'Estimate source'):'')+
          (type?.checkedOn?'<small> Checked '+esc(type.checkedOn)+'</small>':'');
      }
      form.addEventListener('change',showSource);
      showSource();
    }
    return sheet;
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
)+'</span>';
  }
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
    setup:{services:['For your services','What your menu needs before the first client'],business:['Business setup','Filings and permits'],space:['Your treatment room','Furniture and fixtures'],digital:['Booking & Opening','Your systems and marketing'],vendors:['Vendors & Backbar','Accounts and first orders'],owned:['Owned or provided','Counted at $0'],mine:['Added by you','Costs you added'],other:['Other opening costs','']},
    monthly:{services:['For your services','Monthly costs your menu brings'],business:['Business','Insurance and fees'],space:['Space & Room','Rent and your room'],digital:['Booking & Opening','Software and subscriptions'],vendors:['Vendors & Backbar','Accounts and deliveries'],owned:['You already own',''],mine:['Added by you',''],other:['Other monthly bills','']}
  };
  const rings=new Map(), rolls=new Map(), formats=new Map();
  const still=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // perTreatment (Build 110): her own patients a week per treatment, once she moves a treatment's slider.
  const sandbox={perWeek:null,perTreatment:null,edits:{}};
  // Build 179: a treatment whose price or time she just saved keeps its editor open after the save redraws Profits.
  const keptOpen=new Set();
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
      const header=document.querySelector('.ml-ledger > header');
      const first=document.querySelector('.ml-ledger details.ml-group>summary');
      if(header&&first&&!header.parentElement.querySelector('.mm-control-hint'))window.MMEmber?.controlHint(ui.host,'money-folds','Tap a section to see its costs.',first,header);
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
    if(l.status==='owned'&&l.ownedFrom==='suite')parts.push('<button type="button" class="ml-src" data-cx="suite" data-id="'+esc(l.fromSpace)+'">'+esc(l.note)+'</button>');
    else if(l.status==='owned')parts.push(l.ownedFrom==='services'?sourceLink('services','Owned in Services'):l.ownedFrom==='you'?'Marked by you':sourceLink('foundation','From your Foundation'));
    else if(l.status==='estimate')parts.push('Auto-estimated'+(l.source&&l.source.url?' · '+ui.link(l.source.url,l.source.label || 'Source').replace('<a ','<a title="'+esc([l.source.label,l.source.checkedOn].filter(Boolean).join(' · '))+'" '):''));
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
    const it=l.item||{}, name=l.sourceEntityId?l.label:it.product||l.label, detail=it.product?[it.maker,it.kind].filter(Boolean).join(' · '):(it.kind&&it.kind!==l.label?it.kind:'');
    const chips=(it.buy==='one-time'?'<span class="ml-chip is-once">One-time purchase</span>':it.buy==='first-order'?'<span class="ml-chip is-once">First order</span>':'')+
      (it.pick?'<span class="ml-chip is-pick">Your pick</span>':'')+(it.promo!=null&&l.status==='estimate'?'<span class="ml-chip">Promo '+esc(whole(it.promo))+' listed</span>':'');
    const own=l.sourceEntityId?'':write&&l.ownable?'<button type="button" class="ml-own" data-cx="ownThis" data-id="'+esc(l.id)+'">I own this</button>':
      write&&l.ownedFrom==='you'?'<button type="button" class="ml-own ml-unown" data-cx="unownThis" data-id="'+esc(l.id)+'">Need to buy</button>':'';
    const edit=l.sourceEntityId?button(write?'Edit cost':'View cost','openingCost',l.sourceEntityId):!write||l.status==='owned'?'':canInline?'<button type="button" class="ml-edit" data-cx="editRow" data-id="'+esc(l.id)+'">'+(open?'Close':l.status==='missing'?'Add amount':'Edit')+'</button>':'<button type="button" class="ml-edit" data-cx="ledgerItem" data-id="'+esc(l.id)+'">'+(l.status==='missing'?'Add amount':'Edit')+'</button>';
    const form=canInline&&open?inlineForm(l.id,'cost',(yearly?'Yearly amount for ':monthly?'Monthly amount for ':'Amount for ')+l.label,yearly?'/yr':monthly?'/mo':'',l.status==='mine'?(yearly?l.billed:l.amount):null):'';
    const arrangement=l.id==='cost:waste'?button('View arrangement','safetyItem','comp:waste'):'';
    return '<div class="ml-row is-'+l.status+'" data-row="'+esc(l.id)+'">'+thumb(l,key)+'<span class="ml-row-text"><strong>'+esc(name)+'</strong>'+(detail?'<em>'+esc(detail)+'</em>':'')+'<small>'+sub(l,inTreatment)+'</small></span><b>'+esc(figure(l,per))+'</b><span class="ml-meta">'+chips+'<span class="ml-acts">'+own+edit+arrangement+'</span></span>'+form+'</div>';
  }
  function cta(text,actions){return '<section class="ml-cta"><p>'+esc(text)+'</p><div>'+actions+'</div></section>';}
  function ledger(g){
    const shownVisit=g.money.verified.visit;menuSize=((shownVisit.draft||shownVisit).treatments||[]).length;skincare=g.money.planning?.skincare||[];
    const b=g.money.board[pane], monthly=pane==='monthly';
    const groups=b.groups.map((group,i)=>({...group,color:colors[i%colors.length]}));
    const cons=monthly?g.money.board.monthly.consumables:[];
    const any=b.groups.some(x=>x.lines.some(l=>l.amount!==null&&l.status!=='owned'));
    // Lu (December 9): the amount is the point of this page, so it is large; "est." and "/mo" stay small beside it.
    const tail=(b.estimated?'est.':'')+(monthly?'/mo':'');
    const head=any?roll(pane,b.total,whole)+(tail?'<small>'+esc(tail)+'</small>':''):esc('Add your first figure');
    const lead=monthly?'Simple monthly estimates · Consumables auto-estimated per visit':'Simple opening estimates · Edit any amount anytime';
    const counts=[b.estimated?b.estimated+' estimated':'',b.mine?b.mine+' yours':'',b.missing?b.missing+' to add':''].filter(Boolean).join(' · ');
    const hero='<div class="ml-summary">'+donut(groups.map(x=>({amount:x.total,color:x.color})),pane)+'<div><span class="ml-eyebrow">'+(monthly?'Monthly bills':'To open')+'</span><h2>'+head+'</h2><p>'+esc(lead)+'</p>'+(counts?'<p class="ml-counts">'+esc(counts)+'</p>':'')+'</div></div>';
    const categories = groups.map(group => [group.key, group.chapter?.label || group.label]);
    if (cons.length) categories.push(['consumables', 'Consumables']);
    if (!categories.some(([key]) => key === categoryByPane[pane])) categoryByPane[pane] = '';
    const selected = categoryByPane[pane];
    /* How many rows each choice shows, for the list behind the filter button (the filter standard, Build 164). */
    const lineCount = key => key === 'consumables' ? cons.length : key ? (groups.find(group => group.key === key)?.lines.length || 0) :
      groups.reduce((n, group) => n + group.lines.length, 0) + cons.length;
    const filters = categories.length > 1 ? '<div data-category-filter role="group" aria-label="Filter costs by category">' +
      [['', 'All'], ...categories].map(([key, label]) => '<button type="button" data-cx="moneyCategory" data-id="'+esc(key)+'" data-count="'+lineCount(key)+'" aria-pressed="'+(selected === key)+'">'+esc(label)+'</button>').join('') + '</div>' : '';
    const visibleGroups = groups.filter(group => !selected || selected === group.key);
    const list=visibleGroups.map(group=>{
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
    const anyOpen=visibleGroups.some(group=>isOpen(pane+'-'+group.key,false));
    const foldAll=visibleGroups.length>1?'<p class="ml-folds"><button type="button" class="ml-link" data-cx="moneyFolds" data-id="'+(anyOpen?'close':'open')+'">'+(anyOpen?'Close all':'Open all')+'</button></p>':'';
    const consumables=cons.length && (!selected || selected==='consumables')?'<details class="ml-group" data-ledger-group="monthly-consumables"'+(isOpen('monthly-consumables',false)?' open':'')+'><summary><span class="ml-g-title"><span class="ml-chap is-services">M1 · Services</span><strong>Consumables per visit</strong><small>Auto-estimated from your Services picks</small></span><span class="ml-g-sum">Per visit</span><span class="ml-chev" aria-hidden="true"></span></summary><div class="ml-card">'+cons.map(c=>{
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
    return '<section>'+hero+filters+foldAll+list+consumables+budget+end+'</section>';
  }
  // Profits: prices and times save to My Menu as she leaves the field (Build 179); the sliders are for trying numbers.
  const calendar = {view:'week', month:'', workdays:[1,2,3,4,5], rates:{}, monthlyRates:{}};
  function calendarData(g) {
    if (!calendar.month) calendar.month = ui.host.today().slice(0,7);
    return ui.G.calendarProfits(g,{...sandbox,...calendar,rates:{...calendar.rates,...calendar.monthlyRates[calendar.month]}});
  }
  function monthName(year=false){
    return new Date(calendar.month+'-01T12:00:00Z').toLocaleDateString('en-US',{month:'long',...(year?{year:'numeric'}:{}),timeZone:'UTC'});
  }
  function monthResult(c) {
    const title=c.profit!==null ? currency(c.profit)+(c.fixedMissing?' after known monthly costs':' estimated monthly profit') :
      c.left!==null ? currency(c.left)+' before monthly bills' : 'Add missing supply costs';
    const notes=[c.estimated?'Includes estimates':'',c.fixedMissing?c.fixedMissing+' bill amounts to add':''].filter(Boolean).join(' · ');
    return '<strong>'+esc(title)+'</strong><small>After supplies and entered bills. Before taxes and owner pay.</small>'+
      (notes?'<small>'+esc(notes)+'</small>':'');
  }
  function calendarHeader(c) {
    const tabs=['day','week','month'].map(v=>'<button type="button" data-cx="profitPeriod" data-id="'+v+'" aria-pressed="'+(v===calendar.view)+'">'+v+'</button>').join('');
    return '<div class="pf-calendar"><div class="pc-month-nav"><button data-cx="shiftMonth" data-id="-1" aria-label="Previous month">‹</button><label>'+monthName(true)+'<input type="month" aria-label="Planning month" value="'+esc(calendar.month)+'" data-plan-month></label><button data-cx="shiftMonth" data-id="1" aria-label="Next month">›</button></div><div id="pf-month-result" aria-live="polite">'+monthResult(c)+'</div><div class="pc-switch"><b>Plan visits by</b><div class="pf-period">'+tabs+'</div></div></div>';
  }
  ui.actions.shiftMonth=delta=>{
    const date=new Date(calendar.month+'-01T12:00:00Z');
    date.setUTCMonth(date.getUTCMonth()+Number(delta));
    calendar.month=date.toISOString().slice(0,7);ui.host.refresh();
  };
  const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  function workdayEditor(){
    return '<details class="pc-days"><summary>Edit working days</summary>'+weekdays.map((d,i)=>'<label><input type="checkbox" data-workday="'+i+'" '+(calendar.workdays.includes(i)?'checked':'')+'> '+d+'</label>').join('')+'</details>';
  }
  function periodTotal(c){
    return Number(c.rows.reduce((sum,r)=>sum+r[calendar.view],0).toFixed(2));
  }
  function heading(c){
    if(calendar.view==='month')return '<h2 class="pc-month-title">Your '+monthName()+' visits</h2>';
    const daily=calendar.view==='day';
    const detail=daily?new Intl.ListFormat('en-US').format(calendar.workdays.map(d=>weekdays[d]+'s')):calendar.workdays.length+' working days · '+periodTotal(c)+' visits';
    return '<div class="pc-heading"><h2>'+(daily?'A working day':'A typical week')+'</h2><i>'+esc(detail)+'</i></div>';
  }
  function recap(c){
    if(calendar.view==='month'){
      const line=(label,val)=>'<div><span>'+label+'</span><b>'+val+'</b></div>';
      return '<h2 class="pc-month-title">How your profit adds up</h2><div class="pc-table">'+line('Sales · '+c.visits+' visits',currency(c.sales))+line('Treatment supplies',c.supplies===null?'Amount needed':'−'+currency(c.supplies))+line('Monthly bills',c.fixed===null?'Amount needed':'−'+currency(c.fixed))+line(c.fixedMissing?'After known monthly costs':'Estimated monthly profit',c.profit===null?'More figures needed':currency(c.profit))+'</div>';
    }
    return '<div class="pc-tally">'+(calendar.view==='day'?'<b>'+periodTotal(c)+' visits per working day</b>':'')+'<i>'+c.workingDays+' working days in '+monthName()+' · '+c.visits+' visits</i></div>';
  }
  ui.actions.profitPeriod=v=>{
    if(['day','week','month'].includes(v)){calendar.view=v;ui.host.refresh();}
  };
  document.addEventListener('change',e=>{
    const el=e.target;
    if(el.matches('[data-workday]')){
      const checked=[...el.closest('details').querySelectorAll('input:checked')];
      if(!checked.length){el.checked=true;return;}
      calendar.workdays=checked.map(x=>Number(x.dataset.workday));
    }else if(el.matches('[data-plan-month]')){
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(el.value)){el.value=calendar.month;return;}
      calendar.month=el.value;
    }else return;
    ui.host.refresh();
  });
  function calendarSlider(row,write,name){
    const value=row[calendar.view], unit=calendar.view==='day'?'working day':calendar.view;
    const max=Math.max(Math.ceil(value),calendar.view==='month'?200:40);
    const step=(dir,sign)=>'<button type="button" class="pc-step" data-step="'+dir+'" aria-label="'+(dir<0?'Decrease':'Increase')+' visits for '+esc(name)+'"'+(write?'':' disabled')+'>'+sign+'</button>';
    return '<div class="pc-adjust">'+step(-1,'−')+'<input class="pf-range" type="range" min="0" max="'+max+'" step="1" value="'+Math.round(value)+'" data-pf="calendar" data-offer="'+esc(row.id)+'" aria-label="'+esc(name)+' visits per '+unit+'"'+(write?'':' disabled')+'><output>'+value+'</output>'+step(1,'+')+'</div>';

  }
  function profitsData(g){return ui.G.profits(g,{perWeek:sandbox.perWeek,perTreatment:sandbox.perTreatment,edits:sandbox.edits});}
  function leavesText(r){return r.leaves===null?'Add consumables':'Leaves '+currency(r.leaves)+'/visit'+(r.suppliesStatus==='estimate'?' est.':'');}
  function perVisit(r){return r.leaves===null?'Add supply cost':currency(r.leaves)+' per visit'+(r.suppliesStatus==='estimate'?' est.':'');}
  function equation(r){return esc(currency(r.price)+' price − '+(r.supplies===null?'unknown':currency(r.supplies))+' supplies = ')+'<b>'+esc(perVisit(r))+'</b>';}
  function profits(g){
    const pf=profitsData(g), write=ui.host.canWrite();
    if(pf.state==='none')return '<section><div class="ml-summary" id="pf-hero"><strong>My Profits</strong></div><p>Add a treatment with a price and a time in My Menu, and Profits shows how many patients cover your bills.</p>'+cta('Your menu is where prices start','<button class="cx-button primary" data-act="tab" data-v="myMenu">Open My Menu →</button>')+'</section>';
    // Build 174: no freezing the first default here. Until she picks a pace, Profits follows the engine's steady default.
    const projection=calendarData(g);
    const cards=pf.treatments.map((r,i)=>{
      const price=r.priceEditable?'<label>Price <span>$</span><input type="number" data-pf="amount" data-offer="'+esc(r.id)+'" min="0" max="100000" step="1" inputmode="decimal" value="'+esc(r.price)+'"'+(write?'':' disabled')+'></label>':'<span class="pf-fixed">Price '+esc(currency(r.price))+' a visit · series</span>';
      const userCost=r.suppliesStatus==='mine', supplyOpen=!userCost||editing.has('supply:'+r.id);
      const supplyForm=write&&supplyOpen?inlineForm(r.id,'supply','Supply cost per visit for '+r.name,'/visit',userCost?r.supplies:null):'';
      const edit=write&&userCost?' <button type="button" class="ml-link" data-cx="editRow" data-id="supply:'+esc(r.id)+'" aria-label="'+esc((supplyOpen?'Close':'Edit')+' supply cost for '+r.name)+'">'+(supplyOpen?'Close':'Edit')+'</button>':'';
      const supplyText=r.supplies===null?'Supply cost per visit':(userCost?'Your consumables: ':'Auto-estimated consumables: ')+currency(r.supplies)+'/visit';
      const source=r.source&&r.source.url?' · '+ui.link(r.source.url,'Source').replace('<a ','<a title="'+esc([r.source.label,r.source.checkedOn].filter(Boolean).join(' · '))+'" '):'';
      const row=projection.rows[i], service=g.vision.services.find(s=>s.id===r.serviceId);
      const offer=g.vision.offerings.find(o=>o.id===r.id);
      const art=service?.treatments.find(t=>t.id===offer?.visit)?.image||service?.image;
      const image=art?.src?.startsWith('/images/')?art.src:'/images/candle-01/illustrations/facial.webp';
      const daily=calendar.view==='day', count=row[calendar.view];
      const badge=daily?perVisit(r):count+(calendar.view==='week'?' / week':' visits');
      const adjust=calendarSlider(row,write,r.name);
      return '<article class="pc-treatment pf-card"><div class="pc-treatment-head"><img src="'+esc(image)+'" alt=""><div><strong>'+esc(r.name)+'</strong><small data-count-label="'+esc(r.id)+'">'+esc(badge)+'</small></div></div>'+
        adjust+'<p class="pc-equation" data-equation="'+esc(r.id)+'">'+equation(r)+'</p><details class="pc-edit"'+(r.supplies===null||editing.has('supply:'+r.id)||keptOpen.has(r.id)?' open':'')+'><summary>Edit price, time &amp; supplies</summary><small>'+esc(supplyText)+source+edit+'</small>'+supplyForm+'<div class="pf-controls">'+price+'<label>Time <input type="number" data-pf="minutes" data-offer="'+esc(r.id)+'" min="5" max="480" step="5" value="'+esc(r.minutes)+'"'+(write?'':' disabled')+'> min</label></div></details></article>';

    }).join('');
    // Build 156 (the founder, December 8: "nothing told me something was incomplete"): a treatment on her opening menu
    // that is not counted yet is named here, with its picture, why, and one tap to fix it in My Menu.
    const why={unpriced:'Not counted yet: add a price and visit time',draft:'Not counted yet: finish it in My Menu','missing-product':'Not counted yet: a product it uses is missing'};
    const waiting=(g.money.visit.excluded||[]).filter(x=>why[x.reason]);
    const nudge=waiting.length?'<section class="pf-waiting" aria-label="Not counted yet">'+waiting.map(x=>{
      const offer=g.vision.offerings.find(o=>o.id===x.id), service=g.vision.services.find(s=>s.id===offer?.service);
      const art=service?.treatments?.find(t=>t.id===offer?.visit)?.image||service?.image;
      const image=art?.src?.startsWith('/images/')?art.src:'/images/candle-01/illustrations/facial.webp';
      // Unpriced means a price, a visit time or both are missing: name only what is (audit, Build 170).
      const noPrice=offer?.amount==null, noTime=offer?.kind==='treatment'&&!(offer?.minutes>0), onlyTime=!noPrice&&noTime;
      const line=x.reason!=='unpriced'?why[x.reason]:'Not counted yet: add '+(onlyTime?'a visit time':noTime?'a price and visit time':'a price');
      return '<div class="pf-waiting-row"><img src="'+esc(image)+'" alt=""><span><strong>'+esc(x.name||'A treatment')+'</strong><small>'+esc(line)+'</small></span>'+
        (write?'<button type="button" class="cx-button" data-cx="fixInMenu" data-id="'+esc(x.id)+'">'+(x.reason!=='unpriced'?'Open':onlyTime?'Set time':'Set price')+'</button>':'')+'</div>';
    }).join('')+'</section>':'';
    // Her expected mix (ChatGPT's visit-mix sheet) still sets the mix Profits uses.
    const mix='<p class="ml-counts">'+(write?'<button type="button" class="ml-link" data-act="opening-visits">Set your expected visit mix</button>':'')+'</p>';
    settle();
    return '<section class="pc-plan pc-'+calendar.view+'">'+calendarHeader(projection)+'<div id="pc-heading">'+heading(projection)+'</div>'+cards+nudge+'<div id="pc-recap">'+recap(projection)+'</div>'+workdayEditor()+mix+ui.review(g.money.review,'profits',g)+(g.vision.myMenu.locked?ui.practiceLink(g):'')+ui.profitsToday(g,!pf.changes.length)+'</section>';
  }
  // Opens My Menu, then presses that treatment's own Set price (or its card) once the menu is drawn.
  ui.actions.fixInMenu=id=>ui.host.showTab('myMenu',()=>setTimeout(()=>{
    const scope=document.querySelector('.tm-menu'), sel=a=>'[data-v-action="'+a+'"][data-v-id="'+CSS.escape(id)+'"]';
    const button=scope?.querySelector(sel('menu-set-price'))||scope?.querySelector(sel('edit-offering'))||scope?.querySelector(sel('menu-inline-edit'));
    if(button){button.scrollIntoView({block:'center'});button.click();}
  },60));
  ui.profitsSynced=()=>!profitsData(ui.guide()).changes.length;
  // Live: the sandbox repaints its figures without redrawing the inputs she is using.
  function repaint(){
    const pf=profitsData(ui.guide());
    const result=document.getElementById('pf-month-result');
    if(result){
      const projection=calendarData(ui.guide());
      result.innerHTML=monthResult(projection);
      document.querySelector('#pc-heading').innerHTML=heading(projection);
      document.querySelector('#pc-recap').innerHTML=recap(projection);
      for(const row of projection.rows){
        const label=document.querySelector('[data-count-label="'+CSS.escape(row.id)+'"]');
        const r=pf.treatments.find(r=>r.id===row.id);
        if(label)label.textContent=calendar.view==='day'?perVisit(r):row[calendar.view]+(calendar.view==='week'?' / week':' visits');
        if(label){const card=label.closest('article');card.querySelector('output').textContent=row[calendar.view];card.querySelector('[data-equation]').innerHTML=equation(r);}
      }
    }
    if(!result)return;

    pf.treatments.forEach(r=>{const el=Array.from(document.querySelectorAll('[data-leaves-for]')).find(x=>x.dataset.leavesFor===r.id);if(el)el.textContent=leavesText(r);});
    const onward=document.querySelector('[data-profits-today]');if(onward)onward.hidden=!!pf.changes.length;
    settle();
  }
  document.addEventListener('input',e=>{
    const el=e.target, kind=el.dataset&&el.dataset.pf;
    if(!kind||!el.closest('.ml-money'))return;
    if(kind==='calendar'){
      const overrides=calendar.monthlyRates[calendar.month] ||= {};
      if(calendar.view!=='month')delete overrides[el.dataset.offer];
      const rates=calendar.view==='month'?overrides:calendar.rates;
      rates[el.dataset.offer]={period:calendar.view,count:Number(el.value)};

    }
    else{
      const id=el.dataset.offer, edit=sandbox.edits[id]||(sandbox.edits[id]={}), n=el.value===''?null:Number(el.value);
      if(n===null||!Number.isFinite(n))delete edit[kind];else edit[kind]=n;
    }
    repaint();
  });
  document.addEventListener('click',e=>{
    const step=e.target.closest('[data-step]');
    if(!step)return;
    const input=step.parentElement.querySelector('input');
    input.value=Number(input.value)+Number(step.dataset.step);
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  /* Build 179: a price or a time is saved to My Menu as she leaves the field (or presses Enter), with Undo. The redraw
     waits a moment so the field she moved to gets her focus back, and that treatment's editor stays open. */
  function saveProfits(){
    if(!ui.host.canWrite())return;
    const pf=profitsData(ui.guide());
    if(!pf.changes.length)return;
    const summary=pf.changes.map(ch=>{
      const row=pf.treatments.find(r=>r.id===ch.id);
      return [row?row.name:'',ch.amount!=null?currency(ch.amount):'',ch.minutes!=null?ch.minutes+' min':''].filter(Boolean).join(' · ');
    }).join('. ');
    pf.changes.forEach(ch=>keptOpen.add(ch.id));
    if(!ui.undoable('Saved to My Menu: '+summary,p=>ui.G.saveProfits(p,ui.K,pf.changes,ui.host.today())))return;
    sandbox.edits={};
    setTimeout(()=>{
      const a=document.activeElement, mine=a&&a.matches&&a.matches('.ml-money [data-pf][data-offer]');
      const sel=mine?'.ml-money [data-pf="'+a.dataset.pf+'"][data-offer="'+CSS.escape(a.dataset.offer)+'"]':'';
      ui.host.refresh();
      const back=sel&&document.querySelector(sel);
      if(back)back.focus({preventScroll:true});
    },0);
  }
  document.addEventListener('change',e=>{
    const kind=e.target.dataset&&e.target.dataset.pf;
    if((kind==='amount'||kind==='minutes')&&e.target.closest('.ml-money'))saveProfits();
  });
  /* "I own this": a room or device purchase moves to Owned or provided, at $0 needed. Undo puts it back. It records the
     purchase as hers (the plan's purchase record); her Foundation answers are not rewritten. */
  ui.actions.ownThis=id=>{
    const g=ui.guide(), l=g.money.board.setup.groups.flatMap(x=>x.lines).find(x=>x.id===id);
    if(!l||!l.ownable)return;
    if(!ui.undoable(l.label+' moved to Owned or provided',p=>ui.G.setBuy(p,ui.K,l.need,{status:'owned'},ui.host.today())))return;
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
    if(/^tile:/.test(to))ui.openLaunchTile(to.slice(5),()=>{const list=document.querySelector('.mr-chapter');if(list&&ui.pulse)ui.pulse(list);});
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
  ui.actions.moneyCategory = id => { categoryByPane[pane] = id; ui.host.refresh(); };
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
  /* My Menu's "My Profits →" (Build 174): it carries the pace she picked on the payback slip (3, 5 or 8 a week). Profits
     opens on a typical week at that pace, so the visits she sees are the ones she chose; her unsaved price edits stay. */
  ui.actions.menuNumbers=id=>{
    const pace=Number(id);
    if([3,5,8].includes(pace)){
      sandbox.perWeek=pace;sandbox.perTreatment=null;calendar.rates={};calendar.monthlyRates={};calendar.view='week';
    }else calendar.view='month';
    pane='profits';ui.host.showTab('money');
  };
  /* Search (search.js): open a pane, and when a row is named, scroll to it, open its group and mark it for a moment. */
  ui.showMoneyRow=(to,id)=>{
    if(panes[to])pane=to;
    if(id && pane in categoryByPane) categoryByPane[pane]='';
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
    return '<article class="ml-money ml-ledger'+(pane==='profits'?' pc-wallet':'')+'"><header><h1>Money</h1>'+button('Receipts ('+receipts.length+') ›','receipts')+'</header><div class="ml-tabs" role="group" aria-label="Money views">'+Object.entries(panes).map(([id,name])=>'<button data-cx="moneyPane" data-id="'+id+'" aria-pressed="'+(id===pane)+'">'+name+'</button>').join('')+'</div>'+
      (pane==='profits'?profits(g):ledger(g))+'</article>';
  };
  ui.actions.receipts=()=>{
    const rows=ui.guide().money.verified.receipts;
    ui.sheet('Receipts ('+rows.length+')',rows.length?rows.map(r=>'<div class="ml-line"><strong>'+esc(r.label)+'</strong><b>'+currency(r.amount)+'</b><small>'+esc([ui.date(r.on),r.ref].filter(Boolean).join(' · ')||'Recorded payment')+'</small></div>').join(''):'<p>Your recorded payments will appear here.</p>');
  };
  ui.actions.openingCost=id=>{
    const inventory=ui.G.selectInventorySummary(ui.guide());
    const item=inventory?.items.find(i=>i.id===id);
    if(!item)return;
    const figure=item.provided?'Provided by '+item.provided.label:item.owned?'Owned · $0':item.amount===null?'Amount needed':currency(item.amount)+(item.evidence==='estimate'?' est.':'');
    const amount='<p>'+esc(figure)+'</p>';
    if(item.provided || item.paid || !ui.host.canWrite())return ui.sheet(item.name,amount);
    const bed=id==='preset:gear_bed', received=!!item.receivedOn || ['arriving_today','ordered'].includes(item.status);
    const names={mechanical:'Electric bed',hydraulic:'Hydraulic bed'};
    const variants=[['','Current selection']];
    if(bed)for(const type of inventory.bedTypes){
      variants.push([type.id,names[type.id]+' · '+(type.amount==null?'Amount needed':currency(type.amount)+' est.')]);
    }
    if(!received)variants.push(['owned','Already owned · $0']);
    const choice=bed?ui.chips('Treatment bed','bed',variants,item.owned?'owned':item.variant || ''):'';
    const sheet=ui.form(item.name,amount+choice+field('Confirmed price','price',item.confirmedPrice??'','type="number" min="0" step=".01" inputmode="decimal"')+
      (bed?'<div data-bed-source></div>':item.sourceUrl?ui.link(item.sourceUrl,item.source || 'Estimate source'):''),'Save cost',f=>{
      const patch={confirmedPrice:f.get('price')===''?null:Number(f.get('price'))}, variant=f.get('bed');
      if(bed && variant && variant!==(item.owned?'owned':item.variant)){
        patch.variant=variant==='owned'?'':variant;patch.owned=variant==='owned';
        if(!received && item.owned!==patch.owned)patch.whereStatus=patch.owned?(item.status==='in_suite'?'in_suite':'at_home'):'still_need';
      }
      ui.host.editInventory(id,patch);
    });
    if(bed){
      const form=sheet.querySelector('form');
      function showSource(){
        const selected=form.elements.bed.value;
        const type=selected?inventory.bedTypes.find(v=>v.id===selected):item;
        const note=type?.note || type?.estNote;
        form.querySelector('[data-bed-source]').innerHTML=(note?'<p>'+esc(note)+'</p>':'')+
          (type?.sourceUrl?ui.link(type.sourceUrl,type.source || 'Estimate source'):'')+
          (type?.checkedOn?'<small> Checked '+esc(type.checkedOn)+'</small>':'');
      }
      form.addEventListener('change',showSource);
      showSource();
    }
    return sheet;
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
