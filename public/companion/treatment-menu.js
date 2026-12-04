/* The owner's menu and its read-only preview share the same offering records. */
(function(root){
  'use strict';
  const paths={
    leaf:'M4 19C2 8 10 4 21 3c-1 11-6 16-14 14M3 21l12-12',
    package:'M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11M5 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
    edit:'m4 16 11-11 4 4L8 20l-5 1 1-5Zm9-9 4 4',
    extra:'M12 4v16M4 12h16',
    lock:'M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11Z'
  };
  /* What a client would recognise in a treatment. Supplies, kits and training stay off her menu. */
  const menuTypes=new Set(['cleanser','exfoliant','enzyme','mask','serum','moisturiser','spf','device']);
  function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true" class="tm-icon"><path d="'+paths[key]+'"/></svg>'}
  function options(vision){return vision.services.filter(s=>s.inVision)}
  function menuVision(vision){
    const selected=new Set(options(vision).map(service=>service.id));
    const singles=vision.offerings.filter(o=>['treatment','enhancement'].includes(o.kind) && selected.has(o.service));
    const ids=new Set(singles.map(o=>o.id));
    const offerings=vision.offerings.filter(o=>ids.has(o.id) || (['package','bundle'].includes(o.kind) && selected.has(o.service) && o.includes.length && o.includes.every(part=>ids.has(part.offering))));
    return {...vision,offerings};
  }
  function create(host,c,onEdit){

    function completionKey(vision){
      // A changed collection reference or offering reopens this device's copy for review.
      const data=JSON.stringify(vision.offerings.map(o=>[o.id,o.label,o.status,o.minutes,o.amount,o.uses,o.includes]));
      let hash=2166136261;
      for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619);
      return String(hash>>>0);
    }
    function ready(o){return o.status==='ready'&&!o.missing}
    /* What goes into a service, named by what it is (cleanser, enzyme mask, LED device), never by product name:
       her menu describes a treatment, it does not list a shelf (the founder, Build 50). */
    const catalogKinds=new Map();
    function kindOf(service,id){
      // The catalog knows what kind of product each item is; looked up once per service.
      if(!catalogKinds.has(service))catalogKinds.set(service,new Map((host.discover?.({service})?.items||[]).map(i=>[i.id,i.productKind||''])));
      return catalogKinds.get(service).get(id)||'';
    }
    function tags(refs,service){
      const typeOf=root.MMFacialDraft?.typeOf,seen=new Set(),all=[];
      for(const r of refs){
        if(!typeOf||!r||r.missing)continue;
        const t=typeOf(r.category||r.kind==='system'?r:{...r,productKind:kindOf(service,r.id)});
        if(!menuTypes.has(t.key)||seen.has(t.label))continue;
        seen.add(t.label);all.push(t);
      }
      if(!all.length)return '';
      return '<ul class="tm-tags" aria-label="What goes into it">'+all.slice(0,6).map(t=>'<li data-type="'+c.e(t.key)+'">'+c.e(t.label)+'</li>').join('')+(all.length>6?'<li>+'+(all.length-6)+' more</li>':'')+'</ul>';
    }
    /* One line of her menu, written the way a medspa prints it: what kind of treatment it is, its name and price,
       how long it takes, and what goes into it. The owner also gets a pencil and anything still to settle. */
    function enhancementRows(o){
      return [...o.uses.filter(r=>r.role==='optional').map(r=>({key:r.id,name:r.upgrade?.name||r.name,amount:r.upgrade?.amount,minutes:r.upgrade?.minutes})),...(o.customExtras||[]).map(x=>({...x,key:'custom:'+x.name.toLowerCase()}))];
    }
    const enhancementText=x=>c.e(x.name)+[x.amount!=null?'+'+c.money(x.amount):'',x.minutes!=null?x.minutes+' min':''].filter(Boolean).map(t=>' · '+c.e(t)).join('');
    function shared(o){return o.sharedExtras===true && enhancementRows(o).length>=4;}
    function sharedBlock(items,category){
      const rows=new Map();
      for(const o of items.filter(shared))for(const x of enhancementRows(o)){
        const key=JSON.stringify([x.key,x.name,x.amount??null,x.minutes??null]);
        if(!rows.has(key))rows.set(key,{x,offers:new Set()});
        rows.get(key).offers.add(o);
      }
      if(!rows.size)return '';
      return '<aside class="tm-shared"><h3>'+c.e(category==='Facials'?'Facial':category)+' enhancements ('+rows.size+')</h3><ul>'+[...rows.values()].map(({x,offers})=>'<li>'+enhancementText(x)+(offers.size<items.length?'<small>'+[...offers].map(o=>c.e(o.label)).join(' · ')+'</small>':'')+'</li>').join('')+'</ul></aside>';
    }
    function card(o,vision,owner){
      const group=vision.services.find(s=>s.id===o.service);
      const composite=['bundle','package'].includes(o.kind);
      const title=c.e(o.label);
      const treatment=group?.treatments.find(t=>t.id===o.visit)||group;
      const artwork=o.kind==='enhancement'?o.uses.find(r=>!r.missing):null;
      const thumb='<span class="tm-thumb'+(composite||!treatment?' tm-thumb-set':'')+'">'+(artwork?c.pic(artwork):composite?icon('package'):treatment?c.pic(treatment):icon('leaf'))+'</span>';
      const count=o.includes.reduce((n,p)=>n+(p.qty||1),0);
      const same=(x,y)=>String(x||'').trim().toLowerCase()===String(y||'').trim().toLowerCase();
      const ways=(group?.approaches?.available||[]).length>1 && o.approaches.length===1?group.approaches.available.filter(w=>w.id===o.approaches[0]).map(w=>w.name):[];
      /* The brands that go into it, rolled up into one tag (the founder's menu mockup, Build 66): "Circadia & Face Reality".
         Each product is still kept on the line itself, so Money sees every one. */
      const makers=composite?[]:[...new Set(o.uses.filter(r=>r.role!=='optional' && !r.missing && r.brandName).map(r=>r.brandName))];
      const rollup=makers.length>3?makers.slice(0,2).join(', ')+' & '+(makers.length-2)+' more':makers.length>1?makers.slice(0,-1).join(', ')+' & '+makers.at(-1):makers[0]||'';
      const kind=[o.seriesVisits?'Series · '+o.seriesVisits+' visits':composite?(o.kind==='package'?'Package':'Bundle'):o.kind==='enhancement'?'Add-on':o.visitName&&!same(o.visitName,o.label)?o.visitName:'',...(composite||o.seriesVisits?[]:ways),rollup].filter(Boolean).join(' · ');
      /* A service she keeps for later still shows on her menu, with its price, and says so (the founder, Build 51). */
      const later=!composite && group?.inVision && group.intent==='later';
      const facts=[o.minutes!=null?o.minutes+(o.seriesVisits?' min/visit':' min'):'',composite?count+(o.kind==='package'?' visit':' part')+(count===1?'':'s'):o.seriesVisits?c.money(o.amount)+'/visit':o.kind==='treatment'?'1 visit':''].filter(Boolean).join(' · ');
      const parts=o.includes.map(p=>p.qty+' × '+c.e(vision.offerings.find(item=>item.id===p.offering)?.label||'Missing menu item')).join(' · ');
      const upgrades=enhancementRows(o),list='<ul class="tm-card-extras">'+upgrades.map(x=>'<li>'+enhancementText(x)+'</li>').join('')+'</ul>';
      const extras=!upgrades.length||(!owner&&shared(o))?'':upgrades.length>=4?'<details class="tm-extra-list"><summary>+ '+upgrades.length+' enhancements available</summary>'+list+'</details>':list;
      const task=o.missing?'Review missing items':o.amount==null?'Set price':o.status==='draft'?'Review draft':'';
      const flags=owner && task?'<button type="button" class="tm-row-task" data-v-action="'+(task==='Set price'?'menu-set-price':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="'+task+' for '+title+'">'+task+'</button>':'';
      const grip=owner?'<button type="button" class="tm-grip" data-menu-grip aria-label="Move '+title+'. Drag it, or use the up and down arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>':'';
      const edit=owner?'<button type="button" class="tm-edit" data-v-action="'+(o.kind==='treatment'?'menu-inline-edit':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+title+'">'+icon('edit')+'</button>':'';
      return '<article class="tm-entry tm-card'+(owner&&o.id===fresh?' tm-just-added':'')+'" data-menu-line="'+c.e(o.id)+'">'+thumb+'<div class="tm-card-body">'+(kind||later?'<p class="tm-card-kind">'+c.e(kind)+(later?'<span class="tm-later">For later</span>':'')+'</p>':'')+
        '<div class="tm-card-line"><h3>'+title+'</h3>'+(o.amount!=null?'<i aria-hidden="true"></i><strong>'+c.money(o.seriesAmount??o.amount)+'</strong>':'')+'</div>'+
        '<div class="tm-card-rest"><div>'+(facts?'<p class="tm-card-meta">'+facts+'</p>':'')+
        (composite?'':tags(o.uses.filter(r=>r.role!=='optional'),o.service))+
        (parts?'<p class="tm-card-parts">'+parts+'</p>':'')+extras+
        (flags?'<p class="tm-card-flags">'+flags+'</p>':'')+'</div>'+(owner?'<span class="tm-card-tools">'+edit+grip+'</span>':'')+'</div></div></article>';
    }
    let justAdded='';
    /* Her own order (the founder, Build 56): a line she adds goes to the top of its section and is marked for a moment, and she
       can drag a line, or move it with the arrow keys, to where she wants it. The order is kept on this device (menu:order);
       the saved plan has no place for it yet. A line the order does not know is new, so it comes first, newest on top. */
    /* The page is drawn anew when she comes back from the editor, so what was there before is remembered outside this drawing.
       Her order is kept by the host as one line of text: the ids, in order, with commas between. */
    const seen=root.__mmMenuSeen||(root.__mmMenuSeen={ids:null,fresh:'',at:0});
    let fresh='';
    const readOrder=()=>String(host.recall('menu:order')||'').split(',').filter(Boolean);
    function sorted(list){
      const order=readOrder(),at=new Map(order.map((id,i)=>[id,i]));
      return list.map((o,i)=>({o,i})).sort((a,b)=>{
        const x=at.has(a.o.id)?at.get(a.o.id):-1,y=at.has(b.o.id)?at.get(b.o.id):-1;
        return x!==y?x-y:x===-1?b.i-a.i:a.i-b.i;
      }).map(r=>r.o);
    }
    function keepOrder(){
      const ids=Array.from(root.document.querySelectorAll('.tm-sheet [data-menu-line]'),el=>el.dataset.menuLine);
      host.keep('menu:order',ids.join(','));
    }
    const lines=card=>Array.from(card.parentElement.children).filter(el=>el.matches('.tm-card'));
    let drag=null;
    root.document.addEventListener?.('pointerdown',ev=>{
      const grip=ev.target.closest?.('[data-menu-grip]'),card=grip?.closest('.tm-card');
      if(!card || (ev.button!=null && ev.button>0))return;
      ev.preventDefault();drag={card,id:ev.pointerId,moved:false};card.classList.add('is-dragging');
      try{grip.setPointerCapture(ev.pointerId)}catch(x){}
    });
    root.document.addEventListener?.('pointermove',ev=>{
      if(!drag || ev.pointerId!==drag.id)return;
      for(const other of lines(drag.card)){
        if(other===drag.card)continue;
        const r=other.getBoundingClientRect(),mid=r.top+r.height/2,after=!!(drag.card.compareDocumentPosition(other)&4);
        if(after && ev.clientY>mid){other.after(drag.card);drag.moved=true}
        else if(!after && ev.clientY<mid){other.before(drag.card);drag.moved=true}
      }
    });
    const drop=ev=>{
      if(!drag || ev.pointerId!==drag.id)return;
      drag.card.classList.remove('is-dragging');if(drag.moved)keepOrder();drag=null;
    };
    root.document.addEventListener?.('pointerup',drop);root.document.addEventListener?.('pointercancel',drop);
    root.document.addEventListener?.('keydown',ev=>{
      const grip=ev.target.closest?.('[data-menu-grip]'),card=grip?.closest('.tm-card');
      if(!card || !['ArrowUp','ArrowDown'].includes(ev.key))return;
      ev.preventDefault();
      const all=lines(card),i=all.indexOf(card),to=all[i+(ev.key==='ArrowUp'?-1:1)];
      if(!to)return;
      if(ev.key==='ArrowUp')to.before(card);else to.after(card);
      keepOrder();grip.focus();
    });
    /* After she adds a suggestion, show her where it went: its place in her menu, with the new card marked for a moment. */
    function settle(scope){
      if(!justAdded)return;
      const line=scope.querySelector('[data-menu-line="'+justAdded+'"]');justAdded='';
      if(!line)return;
      line.classList.add('tm-just-added');line.scrollIntoView({block:'center'});
    }
    function showFinished() {
      const menu=root.document.querySelector('.tm-done .tm-sheet');
      if(!menu)return;
      const view=menu.closest('.mmv-page');
      if(view)view.scrollTop=0;
      menu.closest('.tm-menu').scrollIntoView({block:'start',behavior:'instant'});
      const title=menu.querySelector('.tm-plate-name');
      title.tabIndex=-1;title.focus({preventScroll:true});
      if(!host.reduceMotion)menu.classList.add('tm-reveal');
    }
    /* The top of her menu: her practice's name, the way it would be printed. While she is working on the menu the name
       is a field, so she can put her name on it right there; on the finished menu and the client preview it is print. */
    function plate(editable){
      const name=host.guide().practiceName||'';
      return '<header class="tm-plate">'+(editable?'<input class="tm-plate-name" type="text" maxlength="60" autocomplete="off" data-v-field="practice" aria-label="Your practice name" placeholder="Your practice name" value="'+c.e(name)+'">':'<p class="tm-plate-name">'+c.e(name||'My Menu')+'</p>')+
        '<p class="tm-plate-sub"><i></i><span>Treatment Menu</span><i></i></p></header>';
    }
    const heading=title=>'<div class="tm-cat-head"><h2>'+c.e(title)+'</h2></div>';
    /* The menu as print: every ready service by category, then add-ons, bundles and packages. No tools on it. */
    function printed(vision){
      const listed=sorted(vision.offerings.filter(ready));
      const groups=options(vision).map(s=>[s.name,listed.filter(o=>o.service===s.id&&o.kind==='treatment')]);
      groups.push(['Add-ons',listed.filter(o=>o.kind==='enhancement')],['Bundles',listed.filter(o=>o.kind==='bundle')],['Packages',listed.filter(o=>o.kind==='package')]);
      return groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-cat">'+heading(name)+items.map(o=>card(o,vision,false)).join('')+sharedBlock(items,name)+'</section>').join('');
    }
    /* A completed menu is a finished thing (the founder, Build 50): the print, the lit candle, and one quiet way to unlock it. */
    function finishedMenu(vision){
      const on=vision.myMenu?.completedOn, when=on&&host.fmt?host.fmt(on,'long'):'';
      return '<div class="mmv-content tm-menu tm-studio tm-done tm-bound"><section class="lp-bridge"><p class="c-eyebrow">Your opening menu is ready</p><h2>What does each visit leave?</h2>'+window.MMConnected.menuBudget(host.guide())+'<button type="button" class="cx-button primary" data-cx="menuNumbers">View my numbers in Money</button></section><div class="vf-binding"><div class="tm-sheet is-final">'+plate(false)+'<div class="vf-unlock-row">'+c.emberSeal(true,'menu-unlock','Unlock menu to edit')+'</div>'+printed(vision)+
        '<div class="tm-seal">'+host.candle(true,'is-mini')+'<strong>Candle 02 · Menu complete</strong><small>'+(when?c.e(when)+' · ':'')+'Synced to Money'+'</small></div></div>'+
        '</div></div>';
    }
    /* Her working menu: the same sheet her clients would read, with her tools on it. Each category ends in a plus,
       a suggestion she can take or leave sits where it would land, packages are an optional last step, and there is one main button. */
    function studio(vision){
      const e=c.e,listed=sorted(vision.offerings);
      const ids=listed.map(o=>o.id);
      const added=seen.ids?ids.find(id=>!seen.ids.includes(id))||'':'';seen.ids=ids;
      if(added){seen.fresh=added;seen.at=Date.now();if(!justAdded)justAdded=added}else if(Date.now()-seen.at>2600)seen.fresh='';
      fresh=seen.fresh;
      const of=(...kinds)=>listed.filter(o=>kinds.includes(o.kind));
      const treatments=of('treatment'),sets=of('bundle','package'),addons=of('enhancement');
      const services=options(vision),canFinish=vision.offerings.some(ready);
      const head='<div class="tm-head"><div><h1>My Menu</h1><p>Your services, your prices, your name on top. This is what your clients will choose from.</p></div><img src="/images/ember/default.svg" alt="" width="84" height="90"></div>';
      if(!services.length)return '<div class="mmv-content tm-menu tm-studio">'+head+
        '<div class="tm-start"><h2>Your menu starts with your vision.</h2><p>Choose the services you would love to offer. They appear here, ready for a price and a time.</p><button type="button" class="tm-add-main" data-act="vision">Choose my services</button></div></div>';
      const add=(action,id,text,label)=>'<button type="button" class="tm-cat-add" data-v-action="'+action+'" data-v-id="'+e(id)+'" aria-label="'+e(label)+'"><span aria-hidden="true">+</span> '+text+'</button>';
      const section=(title,body,count,extra='')=>{
        const toggle=count>1?'<button type="button" class="tm-reorder" data-v-action="menu-reorder" aria-label="Reorder '+e(title)+'" aria-pressed="false">Reorder</button>':'';
        return '<section class="tm-cat'+extra+'"><div class="tm-cat-head"><h2>'+e(title)+'</h2>'+toggle+'</div>'+body+'</section>';
      };
      const populated=services.filter(s=>treatments.some(o=>o.service===s.id));
      const unused=services.filter(s=>!populated.includes(s));
      const cats=populated.map(s=>{
        const items=treatments.filter(o=>o.service===s.id);
        return section(s.name,items.map(o=>card(o,vision,true)).join('')+add('menu-add-service',s.id,'Add a service','Add a service to '+s.name),items.length);
      }).join('');
      const quickAdd=unused.length===1?add('menu-add-service',unused[0].id,'Add a service','Add a service from '+unused[0].name):
        unused.length?add('menu-pick-service','','Add a service','Add a service from your vision'):'';
      const extras=section('Add-ons',addons.map(o=>card(o,vision,true)).join('')+add('menu-add-extra','','Add an add-on','Add an add-on'),addons.length);
      const savedSets=sets.length?section('Saved packages and bundles',sets.map(o=>card(o,vision,true)).join(''),sets.length):'';
      // One priced and timed treatment is enough to build; drafts still need finishing (the founder, December 4).
      const canLock=canFinish && vision.myMenu.canComplete && treatments.some(o=>ready(o) && o.minutes>0 && o.amount!=null) && listed.every(ready);
      const unpriced=treatments.filter(o=>ready(o) && !(o.minutes>0 && o.amount!=null));
      // What still stands between her and a finished menu, named, with the way to it (the founder, December 4).
      const blocker=canLock?null:listed.find(o=>!ready(o))||listed.find(o=>o.kind==='treatment'&&!(o.minutes>0&&o.amount!=null));
      let hint='';
      if(!canLock&&blocker){
        const name=blocker.label||'this treatment', missing=[blocker.amount==null?'a price':'',!(blocker.minutes>0)?'a visit time':''].filter(Boolean).join(' and ');
        const draft=!ready(blocker), act=!draft&&blocker.amount==null?'menu-set-price':'edit-offering';
        const text=draft?'Finish '+name+' to build your menu.':'Add '+missing+' to '+name+' to build your menu.';
        hint='<button type="button" class="tm-lock-hint" id="tm-lock-hint" data-v-action="'+act+'" data-v-id="'+e(blocker.id)+'"><span>'+e(text)+'</span><b>'+(act==='menu-set-price'?'Set price':'Open')+' ›</b></button>';
      }
      else if(!canLock)hint='<p class="tm-lock-hint" id="tm-lock-hint">Save a treatment with a price and visit time to complete your menu.</p>';
      // Ready to build, with something still unpriced: said once, quietly, and it opens that treatment.
      else if(unpriced.length){
        const first=unpriced[0], names=unpriced.map(o=>o.label||'A treatment'), list=names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0];
        hint='<button type="button" class="tm-lock-hint is-note" data-v-action="'+(first.amount==null?'menu-set-price':'edit-offering')+'" data-v-id="'+e(first.id)+'"><span>'+e(list+(names.length>1?' have':' has')+' no price yet, so '+(names.length>1?'they stay':'it stays')+' out of your numbers.')+'</span><b>'+(first.amount==null?'Set price':'Open')+' ›</b></button>';
      }
      return '<div class="mmv-content tm-menu tm-studio tm-bound vf-editing"><div class="vf-binding">'+c.emberSeal(false,'menu-done','Complete and lock my menu',!canLock,canLock?'':'tm-lock-hint')+'<div class="tm-sheet">'+plate(host.canWrite())+cats+quickAdd+extras+savedSets+'</div></div>'+'<div class="mm-vision-dock vf-build-dock'+(hint?' has-hint':'')+'">'+hint+c.buildButton('Build my menu','menu-done',!canLock,canLock?'':'tm-lock-hint')+'</div>'+'</div>';
    }
    function render(raw){
      const vision=menuVision(raw);
      const locked=vision.myMenu?.locked;
      if(locked)return finishedMenu(vision);
      const view=studio(vision);
      if(!host.recall('menu:from-vision') && (!vision.saved || vision.offerings.some(o=>o.kind==='treatment')))return view;
      const services=vision.services.filter(s=>s.inVision), snap=vision.reviewSnapshot;
      const qty=(n,label)=>n+' '+label+(n===1?'':'s');
      const firstTreatment=!vision.offerings.some(o=>o.kind==='treatment');
      const choices=options(vision);
      const start=firstTreatment && choices.length && host.canWrite()
        ? '<button type="button" class="cx-button primary" data-v-action="'+(choices.length===1?'menu-add-service':'menu-pick-service')+'" data-v-id="'+(choices.length===1?c.e(choices[0].id):'')+'">Price my first treatment</button>' : '';
      return '<aside class="mm-menu-receipt"><strong>Your vision is saved · '+qty(services.length,'service')+'</strong><span>'+services.map(s=>c.e(s.name)).join(' · ')+'</span><small>'+qty(snap.products,'product')+' and '+qty(snap.devices,'device')+' carried over.</small><p>'+(firstTreatment?'Give your first treatment a price and visit time. Money will use that price when you lock your menu.':'Review your treatments, then lock your menu to see what each visit leaves after supplies.')+'</p>'+start+'<button class="mmv-text" type="button" data-v-action="edit-review-services">Back to Services</button></aside>'+view;
    }
    function inlineEditor(button,vision,redraw,existing){
      const service=options(vision).find(s=>s.id===(existing?.service||button.dataset.vId));
      if(service)root.MMMenuDrawer.open(host,c,vision,service,existing,id=>{justAdded=id;redraw();settle(root.document);},()=>onEdit({service:service.id,kind:"treatment",id:existing.id}));
    }
    function addOnChoices(vision){
      return options(vision).flatMap(service=>{
        const used=new Set(vision.offerings.filter(o=>o.kind==='enhancement'&&o.service===service.id).flatMap(o=>o.uses.map(ref=>ref.id)));
        return host.addOnOptions({service:service.id}).filter(item=>!used.has(item.id)).map(item=>({service,item}));
      });
    }
    function addExtra(vision,redraw){
      if(vision.myMenu.locked || !host.canWrite())return;
      const e=c.e,choices=addOnChoices(vision);
      const sheet=host.openSheet('Add an add-on','<div class="tm-add">'+c.menuClose()+'<h2>Add an add-on</h2><div data-extra-body></div></div>',true);
      const body=sheet.querySelector('[data-extra-body]');
      function showChoices(){
        body.innerHTML=choices.length?choices.map(({service,item},i)=>'<button type="button" class="tm-route" data-extra-index="'+i+'">'+c.pic(item)+'<span><strong>'+e(item.name)+'</strong><small>'+e([service.name,item.brandName].filter(Boolean).join(' · '))+'</small></span></button>').join(''):
          '<p>No more add-ons from your vision.</p><button type="button" class="mmv-text" data-to-vision>Open my vision</button>';
      }
      showChoices();
      body.addEventListener('click',ev=>{
        if(ev.target.closest('[data-to-vision]')){host.closeThen(sheet,()=>host.showTab('services'));return}
        if(ev.target.closest('[data-back]')){showChoices();body.querySelector('button')?.focus();return}
        const button=ev.target.closest('[data-extra-index]');if(!button)return;
        const {service,item}=choices[Number(button.dataset.extraIndex)];
        body.innerHTML='<form class="md-form"><button type="button" class="mmv-text" data-back>Back to add-ons</button><label>Menu name<input name="name" required maxlength="60" value="'+e(item.name)+'"></label><div class="tm-terms"><label>Add-on price ($)<input name="amount" type="number" min="0" max="10000000" step=".01" required></label><label>Extra minutes (optional)<input name="minutes" type="number" min="5" max="600" step="1"></label></div><button class="tm-quick-add" type="submit">Add to menu</button></form>';
        const form=body.querySelector('form');form.elements.amount.focus();
        form.onsubmit=event=>{
          event.preventDefault();const fresh=host.guide().vision,name=form.elements.name.value.trim();
          if(!name){form.elements.name.focus();return}
          if(!host.canWrite()||fresh.myMenu.locked||!addOnChoices(fresh).some(choice=>choice.service.id===service.id&&choice.item.id===item.id)){
            host.toast('Your add-on choices changed. Reopen Add-ons.');return;
          }
          const previous=new Set(fresh.offerings.map(o=>o.id));
          const patch={service:service.id,kind:'enhancement',name,status:'ready',uses:[item.id],amount:form.elements.amount.valueAsNumber,minutes:form.elements.minutes.value||null};
          const after=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today()),true).vision;
          const saved=after.offerings.find(o=>!previous.has(o.id)&&o.kind==='enhancement'&&o.uses.some(r=>r.id===item.id));
          if(!saved){host.toast('Could not save this add-on. Check your menu.');return}
          form.querySelector('[type=submit]').disabled=true;
          host.closeThen(sheet,()=>{justAdded=saved.id;redraw();settle(root.document)});
        };
      });
    }
    function act(cmd,raw,redraw,button){
      const vision=menuVision(raw);
      if(cmd==='menu-reorder'){
        const section=button.closest('.tm-cat');
        const active=section.classList.toggle('is-reordering');
        button.setAttribute('aria-pressed',String(active));
        button.textContent=active?'Done':'Reorder';
        button.setAttribute('aria-label',(active?'Finish reordering ':'Reorder ')+section.querySelector('h2').textContent);
      }
      else if(cmd==='menu-set-price'){
        const offering=vision.offerings.find(o=>o.id===button.dataset.vId);
        if(offering && !vision.myMenu?.locked)onEdit({id:offering.id,service:offering.service,kind:offering.kind,focusPrice:true});
      }
      else if(cmd==='menu-add-extra')addExtra(vision,redraw);
      else if(cmd==='menu-pick-service'){
        const choices=options(vision).filter(s=>!vision.offerings.some(o=>o.kind==='treatment'&&o.service===s.id));
        const sheet=host.openSheet('Add a service','<div class="tm-add">'+c.menuClose()+'<h2>Add a service</h2>'+choices.map(s=>'<button type="button" class="tm-route" data-service="'+c.e(s.id)+'">'+c.pic(s)+'<strong>'+c.e(s.name)+'</strong></button>').join('')+'</div>');
        sheet.querySelectorAll('[data-service]').forEach(b=>b.onclick=()=>host.closeThen(sheet,()=>{
          const fresh=menuVision(host.guide().vision),service=options(fresh).find(s=>s.id===b.dataset.service);
          if(service)root.MMMenuDrawer.open(host,c,fresh,service,null,id=>{justAdded=id;redraw();settle(root.document)});
        }));
      }
      else if(cmd==='menu-add-service'){
        const service=vision.services.find(s=>s.id===button.dataset.vId);
        if(service)inlineEditor(button,vision,redraw);
      }
      else if(cmd==='menu-inline-edit')inlineEditor(button,vision,redraw,vision.offerings.find(o=>o.id===button.dataset.vId));
      else if(cmd==='menu-done'&&vision.offerings.some(ready)){
        if(vision.myMenu){if(!host.canWrite()||!host.change(p=>host.G.completeMenu(p,host.knowledge,host.today())).vision.myMenu.completed)return true}
        else host.keep('menu:completed',completionKey(vision));
        host.keep('menu:from-vision',null);redraw();showFinished();
      }
      else if(cmd==='menu-unlock'){
        if(vision.myMenu && host.canWrite())host.change(p=>host.G.unlockMenu(p,host.today()));
        host.keep('menu:completed',null);redraw();
      }
      else return false;
      return true;
    }
    return {render,act,settle};
  }
  root.MMTreatmentMenu={create};
})(window);
