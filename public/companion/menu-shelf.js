/* Optional extras for the current treatment. Keep the underlying editor open throughout. */
(function(root){
  function open(host,ui,service,excluded,treatment,onPick){
    const group=host.guide().vision.services.find(s=>s.id===service);
    if(!group)return;
    const saved=()=>host.addOnOptions({service}).filter(i=>!excluded.has(i.id));
    const catalog=()=>host.addOnOptions({service,discover:true}).filter(i=>!excluded.has(i.id));
    const sheet=host.openSheet('Choose an add-on','<div class="tm-add tm-addon"></div>',true);
    const panel=sheet.querySelector('.tm-addon'), e=ui.e;
    let options=[],selected=null,discovering=false;
    function render(){
      options=discovering?catalog():saved();
      const rows=options.map(i=>'<button type="button" class="tm-route" data-option="'+e(i.id)+'">'+ui.pic(i)+
        '<span><strong>'+e(i.name)+'</strong><small>'+e(i.brandName||'Your vision')+'</small></span>›</button>').join('');
      panel.innerHTML='<button class="tm-cross" data-act="close" aria-label="Close">×</button><h2>'+(discovering?'Choose in My Vision':'Choose an add-on')+'</h2><p>'+e(treatment||group.name)+'</p>'+
        (selected?'<form><strong>'+e(selected.name)+'</strong><label>Extra charge per visit ($)<input name="charge" type="number" min="0" max="10000000" step=".01" inputmode="decimal"></label><button class="mmv-primary">Add to '+e(treatment||'treatment')+'</button></form>':
        '<div class="tm-shelf-items">'+(rows||'<p>No available add-ons saved for '+e(group.name)+'.</p>')+'</div>'+
        (!discovering && catalog().some(i=>!options.some(o=>o.id===i.id))?'<button class="mmv-text" type="button" data-browse>Choose in My Vision</button>':'')+
        '<button class="mmv-text" type="button" data-act="close">Continue without an add-on</button>');
    }
    panel.addEventListener('click',ev=>{
      if(ev.target.closest('[data-browse]')){discovering=true;render();return}
      const row=ev.target.closest('[data-option]');
      if(!row)return;
      selected=options.find(i=>i.id===row.dataset.option);
      render();panel.querySelector('[name=charge]').focus();
    });
    panel.addEventListener('submit',ev=>{
      ev.preventDefault();
      if(!selected||!host.canWrite())return;
      const value=ev.target.elements.charge.value;
      if(discovering && !saved().some(i=>i.id===selected.id)){
        host.change(p=>selected.kind==='system'?host.G.setCandidate(p,host.knowledge,selected.need,selected.id,{},host.today()):
          host.G.collect(p,host.knowledge,selected.id,{service,state:'interested'},host.today()));
      }
      const item=saved().find(i=>i.id===selected.id);
      if(!item){host.toast('This choice is unavailable. Choose another add-on.');selected=null;render();return}
      host.closeThen(sheet,()=>onPick(item,value));
    });
    render();
  }
  root.MMMenuShelf={open};
})(window);
