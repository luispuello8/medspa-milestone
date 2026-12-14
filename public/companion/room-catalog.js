/* The catalog reads the opening ledger. Adding stock never changes a per-visit supply figure. */
(function(ui){
  'use strict';
  const price=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
  const {esc}=ui;
  function picture(photo){
    if(Number.isInteger(photo)){
      const pos=(photo%3)*50+'% '+Math.floor(photo/3)*50+'%';
      return '<span class="room-photo room-set" style="background-position:'+pos+'" aria-hidden="true"></span>';
    }
    const folder=['bed','stool','trolley','task-light'].includes(photo)?'items':'industry/supplies';
    return '<img class="room-photo" src="/images/'+folder+'/'+esc(photo)+'.webp" alt="" decoding="async">';
  }
  ui.roomPicture=id=>{
    const row=ui.K.treatmentRoom?.find(r=>r.id===id);
    return row?picture(row.photo):'';
  };
  ui.roomLink=()=>'<button type="button" class="room-link" data-cx="roomCatalog">'+picture('trolley')+
    '<span>Browse treatment room<small>Furniture, linens, lighting &amp; supplies</small></span><b aria-hidden="true">›</b></button>';
  ui.actions.roomCatalog=()=>{
    const read=()=>ui.G.roomCatalog(ui.guide(),ui.K);
    const groups=[...new Set(read().map(r=>r.group))];
    const sheet=ui.sheet('Your treatment room',
      '<div class="room-browser"><p>Choose what you need for opening. These purchases go to <b>To open</b> and <b>Inventory</b>.</p>'+
      '<div class="room-groups" role="group" aria-label="Room categories">'+groups.map((g,i)=>'<button type="button" data-room-group="'+i+'">'+esc(g)+'</button>').join('')+'</div>'+
      '<div class="room-result" aria-live="polite"></div><div class="room-list"></div>'+
      '<p class="room-note">Example photos and planning estimates. Check your supplier’s price and what your services require.</p></div>',true);
    let group=0;
    const list=sheet.querySelector('.room-list'),status=sheet.querySelector('.room-result');
    function render(){
      const rows=read().filter(row=>row.group===groups[group]);
      for(const button of sheet.querySelectorAll('[data-room-group]'))button.setAttribute('aria-pressed',String(+button.dataset.roomGroup===group));
      list.innerHTML=rows.map(row=>{
        const added=row.added,tag=added?(row.basis==='owned'?'Included':'Added'):'Add';
        const value=row.amount==null?'Ask for price':price(row.amount)+(row.basis==='estimate'?' est.':'');
        return '<article>'+picture(row.photo)+'<div><h3>'+esc(row.name)+'</h3><small>'+esc(row.unit)+'</small><strong>'+esc(value)+'</strong></div>'+
          '<button type="button" data-room-add="'+esc(row.id)+'" aria-label="'+tag+' '+esc(row.name)+'"'+(added||!ui.host.canWrite()?' disabled':'')+'>'+(added?'✓ ':'+ ')+tag+'</button></article>';
      }).join('');
    }
    sheet.addEventListener('click',event=>{
      const tab=event.target.closest('[data-room-group]'),add=event.target.closest('[data-room-add]');
      if(tab){
        group=Number(tab.dataset.roomGroup);status.textContent='';render();return;
      }
      if(!add||add.disabled||!ui.host.canWrite())return;
      const id=add.dataset.roomAdd;
      add.disabled=true;
      ui.host.change(progress=>ui.G.addRoomItem({progress,knowledge:ui.K,answers:ui.host.answers(),asOf:ui.host.today()},id));
      const row=read().find(r=>r.id===id);
      status.textContent=row?.added?row.name+' added to your opening plan.':'Could not add this item. Try again.';
      render();ui.host.refresh();
    });
    render();
  };
})(window.MMConnected);
