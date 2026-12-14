/* One gesture per pointer. Vertical movement belongs to the scroll container. */
(function(root){
  'use strict';
  const selector='.ml-card .ml-row,.fa-done-row,.fa-done-head,.fa-cart-lines .fa-swipe';
  let active=null,open=null,ignore=null;
  const control=row=>row.querySelector('[data-remove-row],.card-x,.fa-pick-more,.fa-dismiss');
  function close(){
    if(!open)return;
    open.classList.remove('card-sliding');
    open.style.removeProperty('--shift');
    open.querySelector('.card-reveal')?.remove();
    open=null;
  }
  function slide(row,dx){
    if(open!==row){
      close();
      const button=document.createElement('button');
      button.type='button';button.className='card-reveal';button.textContent='Remove';
      button.onclick=()=>remove(row);
      row.append(button);row.classList.add('card-sliding');open=row;
    }
    row.style.setProperty('--shift',Math.min(row.offsetWidth,Math.max(0,-dx))+'px');
  }
  function remove(row){
    const original=control(row);
    close();
    if(!original)return;
    if(original.dataset.vAction==='pick-menu'||original.dataset.vAction==='manage-device'){
      const proxy=document.createElement('button');
      proxy.type='button';proxy.hidden=true;proxy.dataset.vAction='remove-vision-pick';
      proxy.dataset.vId=original.dataset.vId;
      row.append(proxy);proxy.click();proxy.remove();
    }else original.click();
  }
  function start(ev){
    const row=ev.target.closest(selector);
    if(open!==row)close();
    if(!ev.isPrimary||ev.button!==0){cancel();return}
    if(!row||!control(row)||ev.target.closest('input,select,textarea,a,.card-reveal')||!root.MMCompanionHost?.canWrite())return;
    active={row,x:ev.clientX,y:ev.clientY,id:ev.pointerId,offset:open===row?-86:0};
  }
  function move(ev){
    if(!active||active.id!==ev.pointerId)return;
    const a=active,dx=ev.clientX-a.x,dy=ev.clientY-a.y;
    if(!a.horizontal){
      if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
      if(Math.abs(dx)<Math.abs(dy)*1.35 || (dx>0&&!a.offset)){cancel();return}
      a.horizontal=true;
      if(a.row.hasPointerCapture?.(ev.pointerId)===false && ev.isTrusted)a.row.setPointerCapture(ev.pointerId);
    }
    slide(a.row,a.offset+dx);
  }
  function end(ev){
    if(!active||ev.pointerId!==active.id)return;
    const a=active;active=null;
    if(!a.horizontal)return;
    ignore={row:a.row,until:performance.now()+420};
    const distance=a.x-ev.clientX-a.offset;
    if(distance>a.row.offsetWidth*.68)remove(a.row);
    else if(distance>=34)slide(a.row,-86);
    else close();
  }
  function cancel(){active=null;close()}
  document.addEventListener('pointerdown',start,true);
  document.addEventListener('pointermove',move,true);
  document.addEventListener('pointerup',end,true);
  document.addEventListener('pointercancel',cancel,true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});
  document.addEventListener('click',e=>{
    if(e.target.closest('.card-reveal'))return;
    if(e.detail && ignore && performance.now()<ignore.until && ignore.row.contains(e.target)){
      e.stopImmediatePropagation();e.preventDefault();ignore=null;
    }
    close();
  },true);
  // Observe the first row when its category opens, not when a folded list is drawn.
  const seen=new Set();
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting||!entry.target.isConnected)continue;
      const row=entry.target,key=row.closest('[data-ledger-group]')?.dataset.ledgerGroup||'vision';
      observer.unobserve(row);
      const host=root.MMCompanionHost;
      if(!host||seen.has(key)||host.recall('swipe:'+key)||!host.canWrite())continue;
      seen.add(key);host.keep('swipe:'+key,true);
      const tip=document.createElement('div');tip.className='card-tip';tip.textContent='← Swipe left to remove';
      row.before(tip);
      setTimeout(()=>tip.remove(),4700);
    }
  });
  function scan(node){
    if(!node.querySelectorAll)return;
    for(const row of node.querySelectorAll(selector)){
      const group=row.closest('[data-ledger-group],.fa-cart-lines');
      if(group && group.querySelector(selector)===row)observer.observe(row);
    }
  }
  new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes)scan(node);
      for(const node of record.removedNodes)node.querySelectorAll?.(selector).forEach(row=>observer.unobserve(row));
    }
    if(open&&!open.isConnected)close();
  }).observe(document.body,{childList:true,subtree:true});
  root.MMCardActions={close};
})(window);
