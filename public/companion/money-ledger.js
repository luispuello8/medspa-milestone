/* Money reads the engine's evidence-only ledger. Pane and expanded categories are presentation state. */
(function(ui){
  'use strict';
  const {esc,button,field,select}=ui;
  const currency=n=>n==null?'':n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
  const panes={setup:'To open',monthly:'Monthly',menu:'My Menu'};
  const colors=['#541e32','#ab6579','#c39a75','#e2cdb3'];
  const expanded=new Set();
  let pane;
  function label(l){
    if(l.evidence==='listed')return 'Estimate · '+l.source+' · Checked '+ui.date(l.checkedOn);
    return {paid:'Paid ✓ · Receipt',quote:l.note==='ordered-at-listed-price'?'Order at listed price':'Your quote',owned:'Owned · No cost needed',needed:'Missing quote · + Add',skipped:'Does not apply'}[l.evidence];
  }
  function lineRow(l, example, selections, compare){
    const row='<span><strong>'+esc(l.label)+'</strong><small>'+esc(example ? 'Planning estimate · '+example.label : label(l))+'</small></span><b>'+esc(currency(example?.amount ?? l.amount))+'</b>';
    const source=example ? '<small>'+esc(example.note||'')+'</small><span class="ml-source">'+(example.sourceUrl?ui.link(example.sourceUrl,'View comparison')+' · ':'')+esc(example.checkedOn||'')+'</span>' : l.evidence==='listed'?' <span class="ml-source">'+ui.link(l.sourceUrl,'View source')+'</span>':'';
    const comparison=compare ? '<small class="ml-compare">For comparison: '+esc(compare.label)+' · '+esc(currency(compare.amount))+(l.cadence==='monthly'?' a month':'')+'</small><small>'+esc(compare.note||'')+'</small><span class="ml-source">'+(compare.sourceUrl?ui.link(compare.sourceUrl,'View comparison')+' · ':'')+esc(compare.checkedOn||'')+'</span>' : '';
    return '<div class="ml-line">'+(l.evidence==='owned'?'<div class="ml-line-body">'+row+'</div>':'<button class="ml-line-body" data-cx="ledgerItem" data-id="'+esc(l.id)+'">'+row+'</button>')+source+comparison+(selections?.length?'<small>In your menu: '+esc(selections.join(', '))+'</small>':'')+
      (l.partialPayment?'<small>Part payment · '+(l.remaining===null?'Final quote needed':esc(currency(l.remaining))+' remaining on the quoted bill')+'</small>':'')+'</div>';
  }
  function ledger(g){
    const pipe=g.money.verified[pane], plan=g.money.planning?.[pane];
    const groups=pipe.groups.map((group,i)=>({...group, ...(plan?.groups[i]||{})})).filter(group=>group.lines.length);
    const total=plan?.total ?? pipe.total, missing=plan?.missing ?? pipe.unknown;
    let end=0;
    const stops=groups.flatMap((group,i)=>{
      if(!group.total||!total)return [];
      const start=end;end+=group.total/total*100;
      return [colors[i%colors.length]+' '+start+'% '+end+'%'];
    });
    const known=plan?.estimated || groups.some(g=>g.lines.some(l=>l.amount!==null));
    return '<section><div class="ml-summary"><div class="ml-ring" aria-hidden="true" style="--segments:'+(stops.length?'conic-gradient('+stops.join(',')+')':'#e4dace')+'"></div><div><span class="ml-eyebrow">'+(pane==='setup'?'Opening costs':'Monthly overhead')+'</span><h2>'+(known?currency(total):'Amount needed')+'</h2><p>'+(plan?.estimated?'Planning estimate · ':'')+missing+' missing figure'+(missing===1?'':'s')+'</p></div></div>'+
      groups.map((group,i)=>{
        const key=pane+'-'+(group.ring||group.from),priced=group.estimated || group.lines.some(l=>l.amount!==null);
        return '<details data-ledger-group="'+esc(key)+'"'+(expanded.has(key)?' open':'')+'><summary><i style="background:'+colors[i%colors.length]+'"></i><strong>'+esc(group.label)+'</strong><b>'+esc(priced?(group.estimated?'Est. ':'')+currency(group.total):group.unknown?'Amount needed':'')+'</b></summary>'+group.lines.map(l=>lineRow(l,plan?.lines[l.id],l.id==='need:skincare'?g.money.planning?.skincare:null,plan?.comparisons?.[l.id])).join('')+'</details>';
      }).join('')+'</section>';
  }
  document.addEventListener('toggle',e=>{const key=e.target.dataset?.ledgerGroup;if(!key||!e.target.isConnected)return;if(e.target.open)expanded.add(key);else expanded.delete(key)},true);
  ui.actions.moneyPane=id=>{if(!panes[id])return;pane=id;ui.host.refresh();document.querySelector('.ml-tabs [aria-pressed=true]')?.focus({preventScroll:true})};
  document.addEventListener('submit', event=>{
    const form=event.target;
    if (!form.matches('.om-supply')) return;
    event.preventDefault();
    if (!ui.host.canWrite() || !form.reportValidity()) return;
    const visit=ui.guide().money.verified.visit;
    const id=form.dataset.offer;
    const item=visit.treatments?.find(row=>row.id===id);
    if (visit.state==='ready' && item && item.supplies==null) {
      ui.host.saveOpeningVisitEntries([{id:item.id,cost:form.elements.supply.value}],ui.host.openingVisitEntries().period);
    }
    ui.host.refresh();
    const result=Array.from(document.querySelectorAll('[data-result-for]')).find(el=>el.dataset.resultFor===id);
    (result || document.querySelector('#om-heading'))?.focus();
  });
  ui.menuBudget=g=>{
    const plan=g.money.planning;
    if(!plan) return '';
    const first = g.money.verified.visit.treatments[0];
    const preview = plan.treatments[first.id];
    const result = first.leaves !== null ? currency(first.leaves)+' toward fixed costs per visit' :
      preview ? currency(preview.afterProducts)+' after estimated skincare, before other supplies' : 'Supply cost needed';
    return '<p>'+esc(first.name)+' · '+esc(currency(first.perVisit))+' per visit<br><strong>'+esc(result)+'</strong></p><div class="ml-budget-pair">'+[['setup','To open'],['monthly','Monthly']].map(([key,label])=>{
      const part=plan[key];
      const known=part.estimated || g.money.verified[key].groups.some(group=>group.lines.some(l=>l.amount!==null));
      return '<button type="button" data-cx="menuBudgetPane" data-id="'+key+'"><small>'+label+'</small><strong>'+
        (known?currency(part.total):'Amount needed')+'</strong><span>'+(part.estimated?'Planning estimate':'Recorded costs')+
        (part.missing?' · '+part.missing+' unpriced':'')+' ›</span></button>';
    }).join('')+'</div>';
  };
  ui.actions.menuBudgetPane=id=>{if(id==='setup'||id==='monthly'){pane=id;ui.host.showTab('money')}};
  ui.actions.menuNumbers=()=>{pane='menu';ui.host.showTab('money')};
  ui.money=g=>{
    pane ??= g.vision.myMenu.locked ? 'menu' : 'setup';
    const receipts=g.money.verified.receipts;
    return '<article class="ml-money"><header><h1>Money</h1>'+button('Receipts ('+receipts.length+') ›','receipts')+'</header><div class="ml-tabs" role="group" aria-label="Money views">'+Object.entries(panes).map(([id,name])=>'<button data-cx="moneyPane" data-id="'+id+'" aria-pressed="'+(id===pane)+'">'+name+'</button>').join('')+'</div>'+
      (pane==='menu'?window.MMOpeningMoney.render(g.money.verified.visit,esc,currency,g.vision.saved,ui.host.canWrite(),g.vision.myMenu.locked?ui.practiceLink(g):'',g.money.planning?.treatments):ledger(g))+
      (pane==='setup'?'<button class="ml-secondary" data-act="plan-capital">Opening budget · '+(g.money.capital===null?'Add amount':esc(currency(g.money.capital)))+'</button><button class="ml-secondary" data-act="tab" data-v="build">Opening purchases ›</button>':'')+
      (pane!=='menu'?button(pane==='setup'?'Add an opening cost':'Add a monthly bill','newLedgerCost',pane):'')+ui.review(g.money.review)+'</article>';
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
