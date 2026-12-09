/* A task edits the same suite record, terms and note as the room workspace. */
(function(ui){
  'use strict';
  const {esc}=ui;
  const rent='step:space-included';
  const usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2});
  function suiteForm(g,item,r){
    const note=g.areas.flatMap(a=>a.steps).find(i=>i.id===item.id)?.note || '';
    const utility=r.questions.find(q=>q.id==='utilities');
    const choice=(key,label,on,unchecked='Not provided')=>'<label class="le-inclusion"><span>'+esc(label)+'</span><input type="checkbox" value="'+esc(key)+'"'+(on?' checked':'')+'><span class="le-check" data-off="'+esc(unchecked)+'" aria-hidden="true"></span></label>';
    const options=r.provides.map(x=>choice(x.id,x.title,x.on));
    const write=ui.host.canWrite();
    return '<form data-rent-suite="'+esc(r.id)+'"><p>'+esc(r.label)+' · Record what the landlord provides</p><fieldset'+(write?'':' disabled')+'><legend>Included with '+esc(r.label)+'</legend>'+options.slice(0,1).join('')+
      (utility?choice('utilities','Utilities',utility.choice==='included',utility.choice && utility.choice!=='included' && utility.choice!=='confirm'?'Paid separately':'To confirm'):'')+
      options.filter((_,i)=>i>0 && r.provides[i].id==='gear_warmer').join('')+
      '<details><summary>Other room items</summary>'+options.filter((_,i)=>i>0 && r.provides[i].id!=='gear_warmer').join('')+'</details></fieldset>'+
      '<label class="cx-field"><span>Notes</span><textarea name="note" rows="2" maxlength="300"'+(write?'':' readonly')+'>'+esc(note)+'</textarea></label>'+
      (write?'<button class="cx-button primary wide" type="submit">'+(item.done?'Save changes':'Save &amp; mark complete')+'</button>':'')+'</form>';
  }
  ui.rentEditor=(g,item,target)=>{
    if(item.id!==rent)return '';
    const suites=g.room.suites;
    const r=ui.G.suiteRecord(g,target||suites.find(s=>s.state==='chosen')?.id||suites[0]?.id);
    if(!r)return ui.button('Add a suite','suite','new');
    const switcher=suites.length>1?'<div data-category-filter class="le-filters" aria-label="Suites">'+suites.map(s=>'<button type="button" data-rent-target="'+esc(s.id)+'" aria-pressed="'+(s.id===r.id)+'">'+esc(s.label)+'</button>').join('')+'</div>':'';
    return switcher+suiteForm(g,item,r);
  };
  function inventory(g){return ui.G.selectInventorySummary(g)?.items||[];}
  function payoff(before,after,r,changed,utilityChanged){
    const lines=[];
    for(const key of changed){
      const gear=r.provides.find(x=>x.id===key);if(!gear)continue;
      lines.push(r.label+(gear.on?' provides ':' does not provide ')+gear.title.toLowerCase()+'.');
      const find=g=>inventory(g).find(i=>i.need===key || i.id==='preset:'+key);
      const prior=find(before),now=find(after);
      if(now?.provided?.id===r.id)lines.push('Your opening inventory now shows it in '+r.label+'.');
      if(prior && now && prior.amount!==now.amount && now.amount!=null){
        lines.push(prior.amount==null?'Money now shows '+usd(now.amount)+' for this item.':'Your opening cost for this item went from '+usd(prior.amount)+' to '+usd(now.amount)+'.');
      } else if(gear.mine)lines.push('Your existing '+gear.title.toLowerCase()+' is still recorded as yours.');
    }
    if(utilityChanged)lines.push(r.questions.find(q=>q.id==='utilities')?.answer||'Utility costs still need confirmation.');
    if(r.state!=='chosen')lines.push('These details are saved for '+r.label+'. Money follows the suite you choose.');
    if(!lines.length)lines.push('Your suite answers are recorded in your opening plan.');
    return lines;
  }
  ui.payoffCard=(lines,money=false)=>'<section class="le-payoff" role="status"><h3>'+esc(lines[0])+'</h3>'+lines.slice(1).map(x=>'<p>'+esc(x)+'</p>').join('')+(money?'<button class="cx-back" type="button" data-payoff-money>View in Money ›</button>':'')+'</section>';
  ui.saveRent=(form,id)=>{
    if(!ui.host.canWrite())return;
    const suite=form.dataset.rentSuite, before=ui.guide(), r=ui.G.suiteRecord(before,suite);
    if(!r)return;
    const inputs=[...form.querySelectorAll('[type=checkbox]')].filter(el=>el.checked!==el.defaultChecked);
    const changed=inputs.filter(el=>el.value!=='utilities');
    const utility=inputs.find(el=>el.value==='utilities');
    const provided=new Set(r.provides.filter(x=>x.on).map(x=>x.id));
    for(const el of changed){if(el.checked)provided.add(el.value);else provided.delete(el.value);}
    const note=form.elements.note,day=ui.host.today();
    const after=ui.host.change(plan=>{
      if(changed.length)plan=ui.G.saveSuiteRecord(plan,ui.K,suite,{provides:[...provided]},day);
      if(utility)plan=ui.G.answerSuiteQuestions(plan,ui.K,id,suite,{utilities:{choice:utility.checked?'included':'confirm'}},day);
      if(note.value!==note.defaultValue)plan=ui.G.noteStep(plan,ui.K,id,note.value);
      return ui.G.setStep(plan,ui.K,id,true,day);
    },true);
    if(!ui.G.milestoneItem(after,id)?.done)return;
    return payoff(before,after,ui.G.suiteRecord(after,suite),changed.map(el=>el.value),!!utility);
  };
})(window.MMConnected);
