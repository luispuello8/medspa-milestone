// One workspace across the two existing domain tasks. Only unfinished form values live in a draft.
(function(ui){
  'use strict';
  const pick='step:domain-pick', buy='step:domain-buy', cost='cost:domain';
  const {esc}=ui;
  const valid=s=>typeof s==='string' && s.length<=253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(s);
  // Build 279 (Claude, engine 1.8.57): before she confirms a domain, Money has no line for it. The kind of cost in
  // Money's own list says it is yearly, so the sheet opens with the price unknown and Money stays untouched.
  const quote=g=>g.money.board.monthly.groups.flatMap(group=>group.lines).find(line=>line.id===cost) ||
    (g.money.monthly?.more?.some(kind=>kind.id===cost && kind.cadence==='annual') ? {id:cost,per:'year',billed:null,amount:null} : undefined);
  const address=g=>ui.G.milestoneAnswers(g,pick)?.questions.find(q=>q.id==='prompt-2');
  const currency=n=>n==null?'Unknown':n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  ui.domainAvailable=(id,g)=>[pick,buy].includes(id) && !!g.sheet?.tasks[pick] && !!g.sheet.tasks[buy] &&
    ![pick,buy].some(key=>['skipped','waiting'].includes(g.sheet.tasks[key].state)) && quote(g)?.per==='year';
  ui.domainResume=g=>{
    if(!ui.domainAvailable(buy,g) || !ui.host.domainDraft() || !ui.host.canWrite())return '';
    return '<button class="dw-resume" data-cx="domainContinue"><span>My Workspace<strong>Resume domain setup</strong></span>→</button>';
  };
  ui.actions.domainContinue=()=>ui.openTaskSheet(buy);
  ui.openDomain=id=>{
    const h=ui.host, g=ui.guide(), q=address(g);
    // Keep historical answers (including free text and pending follow-ups) accessible as entered.
    if(!q || (q.answer && !valid(q.answer)) || ['waiting','confirm'].includes(q.state))
      return ui.openTaskSheet(id,'',true);
    const draft=h.domainDraft();
    const prior=quote(g).billed;
    const priceChanged=draft?.stage==='price' && draft.prior!==prior;
    let stage=draft?.stage || (g.sheet.tasks[buy].state==='done'?'review':g.sheet.tasks[pick].state==='done'?'control':'name');
    let name=draft?.name ?? q.answer ?? '', price=(!priceChanged && draft?.stage==='price' ? draft.price : null) ?? String(prior??'');
    const layer=ui.sheet('My Workspace','<form class="dw" autocomplete="off"></form>');
    const form=layer.querySelector('.dw');
    const button=(action,label,primary=false)=>'<button type="'+(primary?'submit':'button')+'" class="'+(primary?'cx-button primary wide':'dw-link')+'" data-domain="'+action+'">'+label+'</button>';
    const tip=text=>'<aside><img alt="" src="/images/ember/default.svg"><span>'+esc(text)+'</span></aside>';
    const status=text=>{form.querySelector('[role=status]').textContent=text;};
    const fail=()=>status('Could not save. Keep this window open and try again.');
    function store(){
      const ok=h.domainDraft({stage,name,...(stage==='price'?{price,prior}: {})});
      status(ok?'Draft saved on this device':'Draft not saved. Try again before leaving.');
      return ok;
    }
    function show(next,remember=true){
      stage=next;
      const current=ui.guide(), line=quote(current);
      let body='', action='';
      if(stage==='name'){
        body='<h3>Choose your web address</h3><p>A domain is the address people type to find your business online.</p>'+
          (current.practiceName?'<div class="dw-box">From My Menu<strong>'+esc(current.practiceName)+'</strong></div>':'')+
          '<label>Domain name<input name="address" type="text" inputmode="url" autocapitalize="none" spellcheck="false" maxlength="253" required placeholder="yourstudio.com" value="'+esc(name)+'"></label>'+
          tip('Keep it easy to spell. Check the address with a domain provider before choosing it.');
        action=button('check','Continue →',true);
      }else if(stage==='check'){
        body='<h3>Check this address</h3><div class="dw-box"><strong>'+esc(name)+'</strong><a href="https://lookup.icann.org/en" target="_blank" rel="noopener noreferrer">Look up registration ↗</a></div>'+
          tip('A lookup alone cannot guarantee availability. Confirm with the provider or use an address you already own.')+button('name','Try another address');
        action=button('choose','Use this address →',true);
      }else if(stage==='control'){
        body='<h3>Do you control this domain?</h3><div class="dw-box"><strong>'+esc(name||'Your existing domain')+'</strong></div>'+
          tip('Check that you can sign in to the account and manage this address. Keep passwords with your provider.')+
          (current.sheet.tasks[buy].state!=='done'?button('name','Change the address'):'');
        action=button('own','Yes, I control it →',true)+button('later','I still need to check');
      }else if(stage==='price'){
        body='<h3>What will it cost to renew?</h3><p>Look for the yearly renewal price. Your first payment may be different.</p>'+
          '<label>Yearly renewal in USD<input type="number" name="price" inputmode="decimal" required min="0" step="0.01" placeholder="Enter amount" value="'+esc(price)+'"></label>'+
          tip('This updates your planned cost in Money. It won’t create a payment or receipt.');
        action=button('quote','Save renewal price →',true)+button('unknown','Keep the current amount');
        if(line.billed==null)action=button('quote','Save renewal price →',true)+button('unknown','I don’t know yet');
      }else{
        stage='review';
        body='<h3>Your domain</h3><div class="dw-box"><strong>'+esc(address(current)?.answer||'Existing domain')+'</strong>'+
          (current.sheet.tasks[buy].state==='done'?'Control confirmed':'Control to confirm')+'</div>'+
          '<div class="dw-box">Annual renewal<strong>'+currency(line.billed)+'</strong>Monthly equivalent in Money<strong>'+currency(line.amount)+'</strong>'+button('price','Edit renewal price')+'</div>'+
          tip(line.billed==null?'You can add a price later from this task.':'Money uses the yearly price for planning. Your past payments stay unchanged.');
        action=button('finish','Done',true);
      }
      form.innerHTML='<div class="dw-top">DIGITAL SETUP <span role="status"></span></div>'+body+'<footer>'+action+
        (stage!=='review'&&stage!=='control'?button('later','Finish later'):'')+button('options','Task options')+'</footer>';
      if(remember && stage!=='review')store();
      form.querySelector('h3').tabIndex=-1;
      form.querySelector('h3').focus({preventScroll:true});
      layer.querySelector('.c-sheet-body')?.scrollTo(0,0);
    }
    function commit(write,verify){
      if(!h.canWrite())return false;
      h.change(write,true);
      if(!h.workspacePersisted() || !verify(ui.guide())){fail();return false;}
      return true;
    }
    function run(action){
      if(layer._closeRequested || !h.canWrite())return;
      if(action==='later'){if(store())h.closeThen(layer,h.refresh);return;}
      if(action==='options')return h.closeThen(layer,()=>ui.openTaskSheet(id,'',true));
      if(action==='check'){
        name=name.trim().toLowerCase();
        if(!valid(name)){status('Enter an address like yourstudio.com without https:// or a path.');return;}
        return show('check');
      }
      if(action==='choose'){
        const day=h.today();
        if(commit(p=>ui.G.setStep(ui.G.saveMilestoneAnswer(p,ui.K,pick,q.id,'',{label:q.text,state:'answered',answer:name},day),ui.K,pick,true,day),
          x=>address(x)?.answer===name && x.sheet.tasks[pick].state==='done'))show('control');
        return;
      }
      if(action==='own'){
        if(commit(p=>ui.G.setStep(p,ui.K,buy,true,h.today()),x=>x.sheet.tasks[buy].state==='done'))show('price');
        return;
      }
      if(action==='quote'){
        const amount=Number(price);
        if(!price || !Number.isFinite(amount) || amount<0)return;
        if(!commit(p=>ui.G.setCost(p,ui.K,cost,{kind:'quote',amount},h.today()),x=>quote(x)?.billed===amount))return;
      }
      if(['finish','quote','unknown'].includes(action)){
        if(!h.domainDraft(null)){fail();return;}
        if(action==='finish')return h.closeThen(layer,h.refresh);
        price=String(quote(ui.guide()).billed??'');
        show('review',false);return;
      }
      show(action);
    }
    form.oninput=e=>{
      if(e.target.name==='address')name=e.target.value;
      if(e.target.name==='price')price=e.target.value;
      store();
    };
    form.onclick=e=>{const b=e.target.closest('button[type=button]');if(b)run(b.dataset.domain);};
    form.onsubmit=e=>{e.preventDefault();run(form.querySelector('[type=submit]').dataset.domain);};
    show(stage,!!draft);
    if(priceChanged)status('Money changed. Review the current price before saving.');
    return layer;
  };
})(window.MMConnected);
