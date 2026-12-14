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
  function sorted(rows,ids,key=r=>r.id){
    if(!ids?.length)return rows;
    const rank=new Map(ids.map((v,i)=>[v,i]));
    return [...rows].sort((a,b)=>(rank.get(key(a))??Infinity)-(rank.get(key(b))??Infinity));
  }
  function listFor(row){
    const world=row.closest('[data-world]'),group=row.closest('[data-ledger-group]');
    let source,peers,key,id;
    if(row.matches('.fa-done-head,.fa-service-pick')){
      source=world;peers='[data-world]';key='vision';id=e=>e.dataset.world;
    }else if(row.matches('.ml-row')){
      source=row;peers='.ml-row';key='rows:'+group.dataset.ledgerGroup;id=e=>e.dataset.row;
    }else if(row.matches('summary')){
      source=group;const part=group.classList.contains('ml-part');
      peers=part?'.ml-part':'.ml-group:not(.ml-variable-group)';
      key=part?'rows:'+group.parentElement.closest('[data-ledger-group]').dataset.ledgerGroup:'groups:'+group.dataset.ledgerGroup.split('-')[0];
      id=e=>e.dataset.ledgerGroup.slice((part?key.slice(5):key.slice(7)).length+1);
    }else if(world){
      source=row;peers='li';key='picks:'+world.dataset.world;
      id=e=>e.dataset.doneId||e.dataset.pickId||control(e)?.dataset.vId?.replace('|',':');
    }
    if(!source)return;
    const items=[...source.parentElement.children].filter(e=>e.matches(peers));
    if(!items.includes(source)||!items.every(id)||(!world&&items.length<2))return;
    return {key,id,source,items};
  }
  function lift(a){
    if(a!==active||a.horizontal||!a.row.isConnected)return;
    const list=listFor(a.row);
    if(!list||list.items.length<2&&list.key!=='vision')return;
    close();
    const ghost=document.createElement('div');
    ghost.className='drag-ghost';ghost.setAttribute('aria-hidden','true');
    ghost.textContent=a.row.querySelector('.ml-g-title strong,strong')?.textContent||'Move item';
    document.body.append(ghost);
    const dock=document.createElement('div');
    if(list.key==='vision'){
      dock.className='drag-targets';
      dock.innerHTML='<span data-drop="open">Opening with</span><span data-drop="considering">Considering</span>';
      document.body.append(dock);
    }
    const drag=a.drag={...list,ghost,dock,x:a.x,y:a.y};
    list.source.classList.add('drag-origin');
    root.MMCompanionHost.buzz?.(8);
    const frame=()=>{
      if(!drag.source.isConnected){cancel();return}
      const {x,y}=drag;
      ghost.style.transform='translate3d('+Math.max(8,Math.min(innerWidth-ghost.offsetWidth-8,x-80))+'px,'+(y<98?y+70:y-56)+'px,0)';
      const under=document.elementFromPoint(x,y),drop=under?.closest('[data-drop],.mm-snapshot [data-intent]');
      const hit=drag.items.find(item=>item.contains(under));
      const target=list.key==='vision'&&drop?drop:hit;
      const after=hit && y>hit.getBoundingClientRect().top+hit.offsetHeight/2;
      if(target!==drag.target || after!==drag.after){
        drag.target?.classList.remove('drag-before','drag-after','drag-over');
        drag.target=target;drag.after=after;
        if(target && target!==drag.source)target.classList.add(target===drop?'drag-over':after?'drag-after':'drag-before');
      }
      if(!drop && (y<80||y>innerHeight-90)){
        const area=drag.source.closest('.c-flow-body,.c-layer-body');
        const scroller=area&&area.scrollHeight>area.clientHeight?area:document.scrollingElement;
        scroller.scrollTop+=y<80?-9:9;
      }
      drag.frame=requestAnimationFrame(frame);
    };
    frame();
  }
  function finish(a,commit){
    clearTimeout(a.timer);
    const d=a.drag;
    if(!d)return;
    cancelAnimationFrame(d.frame);
    d.ghost.remove();d.dock.remove();d.source.classList.remove('drag-origin');
    d.target?.classList.remove('drag-before','drag-after','drag-over');
    if(!commit||!d.target||d.source===d.target)return;
    const host=root.MMCompanionHost, G=host.G, K=host.knowledge, current=d.id(d.source);
    if(!host.canWrite())return;
    const order=d.items.filter(item=>item!==d.source).map(d.id);
    const index=d.items.includes(d.target)?order.indexOf(d.id(d.target))+(d.after?1:0):order.length;
    order.splice(index,0,current);
    const mode=d.key==='vision'&&(d.target.dataset.drop||d.target.dataset.intent||d.target.dataset.timing);
    const treatments=mode?host.guide().vision.services.find(s=>s.id===current)?.treatments.filter(t=>t.selected):[];
    host.change(p=>{
      let next=G.setCardOrder(p,K,d.key,order);
      if(mode && mode!==d.source.dataset.timing){
        next=G.setIntent(next,K,current,mode,host.today());
        for(const t of treatments||[])next=G.setTreatmentIntent(next,K,t.id,mode,host.today());
      }
      return next;
    });
    host.refresh();
  }
  // A held touch takes over scrolling only after lift. Before lift Safari can pan normally.
  document.addEventListener('touchmove',ev=>{
    if(!active?.drag)return;
    if(ev.touches.length!==1)return cancel();
    if(ev.cancelable)ev.preventDefault();
    active.drag.x=ev.touches[0].clientX;active.drag.y=ev.touches[0].clientY;
  },{passive:false,capture:true});
  document.addEventListener('contextmenu',ev=>{if(active?.drag)ev.preventDefault()});
  root.addEventListener('blur',cancel);
  function start(ev){
    const row=ev.target.closest(selector+',.ml-group:not(.ml-variable-group)>summary,.ml-part>summary');
    if(open!==row)close();
    if(!ev.isPrimary||ev.button!==0){cancel();return}
    if(!row||(!control(row)&&!row.matches('summary'))||ev.target.closest('input,select,textarea,a,.card-reveal')||!root.MMCompanionHost?.canWrite())return;
    active={row,x:ev.clientX,y:ev.clientY,id:ev.pointerId,offset:open===row?-86:0};
    const a=active;a.timer=setTimeout(()=>lift(a),390);
  }
  function move(ev){
    if(!active||active.id!==ev.pointerId)return;
    const a=active,dx=ev.clientX-a.x,dy=ev.clientY-a.y;
    if(a.drag){a.drag.x=ev.clientX;a.drag.y=ev.clientY;return}
    if(!a.horizontal){
      if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
      clearTimeout(a.timer);
      if(!control(a.row)||Math.abs(dx)<Math.abs(dy)*1.35 || (dx>0&&!a.offset)){cancel();return}
      a.horizontal=true;
      if(a.row.hasPointerCapture?.(ev.pointerId)===false && ev.isTrusted)a.row.setPointerCapture(ev.pointerId);
    }
    slide(a.row,a.offset+dx);
  }
  function end(ev){
    if(!active||ev.pointerId!==active.id)return;
    const a=active;active=null;
    finish(a,true);
    if(a.drag){ignore={row:a.row,until:performance.now()+450};ev.preventDefault();return}
    if(!a.horizontal)return;
    ignore={row:a.row,until:performance.now()+420};
    const distance=a.x-ev.clientX-a.offset;
    if(distance>a.row.offsetWidth*.68)remove(a.row);
    else if(distance>=34)slide(a.row,-86);
    else close();
  }
  function cancel(){if(active)finish(active,false);active=null;close()}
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
      const tip=document.createElement('div');tip.className='card-tip';tip.textContent='Swipe left to remove · Hold to move';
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
  root.MMCardActions={close,sorted};
})(window);
