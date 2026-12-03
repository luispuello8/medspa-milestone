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
  function options(vision){return vision.services.filter(s=>s.inVision||vision.offerings.some(o=>o.service===s.id))}
  function create(host,c,onEdit){
    let preview=false, menuWasReady=null;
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
    function card(o,vision,owner){
      const group=vision.services.find(s=>s.id===o.service);
      const composite=['bundle','package'].includes(o.kind);
      const title=c.e(o.label);
      const treatment=group?.treatments.find(t=>t.id===o.visit)||group;
      const thumb='<span class="tm-thumb'+(composite||!treatment?' tm-thumb-set':'')+'">'+(composite?icon('package'):treatment?c.pic(treatment):icon('leaf'))+'</span>';
      const count=o.includes.reduce((n,p)=>n+(p.qty||1),0);
      const same=(x,y)=>String(x||'').trim().toLowerCase()===String(y||'').trim().toLowerCase();
      const ways=(group?.approaches?.available||[]).length>1 && o.approaches.length===1?group.approaches.available.filter(w=>w.id===o.approaches[0]).map(w=>w.name):[];
      const kind=[composite?(o.kind==='package'?'Package':'Bundle'):o.kind==='enhancement'?'Add-on':o.visitName&&!same(o.visitName,o.label)?o.visitName:'',...(composite?[]:ways)].filter(Boolean).join(' · ');
      /* A service she keeps for later still shows on her menu, with its price, and says so (the founder, Build 51). */
      const later=!composite && group?.inVision && group.intent==='later';
      const facts=[o.minutes!=null?o.minutes+' min':'',composite?count+(o.kind==='package'?' visit':' part')+(count===1?'':'s'):o.kind==='treatment'?'1 visit':''].filter(Boolean).join(' · ');
      const parts=o.includes.map(p=>p.qty+' × '+c.e(vision.offerings.find(item=>item.id===p.offering)?.label||'Missing menu item')).join(' · ');
      const extras=o.uses.filter(r=>r.role==='optional').map(r=>'<li>Optional · '+c.e(r.upgrade?.name||r.name||'Missing item')+(r.upgrade?.amount!=null?' <b>+'+c.money(r.upgrade.amount)+'</b>':'')+'</li>').join('');
      const task=o.missing?'Review missing items':o.amount==null?'Set price':o.status==='draft'?'Review draft':'';
      const flags=owner && task?'<button type="button" class="tm-row-task" data-v-action="'+(task==='Set price'?'menu-set-price':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="'+task+' for '+title+'">'+task+'</button>':'';
      const grip=owner?'<button type="button" class="tm-grip" data-menu-grip aria-label="Move '+title+'. Drag it, or use the up and down arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>':'';
      const edit=owner?'<button type="button" class="tm-edit" data-v-action="edit-offering" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+title+'">'+icon('edit')+'</button>':'';
      return '<article class="tm-entry tm-card'+(owner&&o.id===fresh?' tm-just-added':'')+'" data-menu-line="'+c.e(o.id)+'">'+thumb+'<div class="tm-card-body">'+(kind||later?'<p class="tm-card-kind">'+c.e(kind)+(later?'<span class="tm-later">For later</span>':'')+'</p>':'')+
        '<div class="tm-card-line"><h3>'+title+'</h3>'+(o.amount!=null?'<i aria-hidden="true"></i><strong>'+c.money(o.amount)+'</strong>':'')+'</div>'+
        '<div class="tm-card-rest"><div>'+(facts?'<p class="tm-card-meta">'+facts+'</p>':'')+
        (composite?'':tags(o.uses.filter(r=>r.role!=='optional'),o.service))+
        (parts?'<p class="tm-card-parts">'+parts+'</p>':'')+(extras?'<ul class="tm-card-extras">'+extras+'</ul>':'')+
        (flags?'<p class="tm-card-flags">'+flags+'</p>':'')+'</div>'+(owner?'<span class="tm-card-tools">'+edit+grip+'</span>':'')+'</div></div></article>';
    }
    function suggestions(vision){
      const result=[];
      for(const service of vision.services.filter(s=>s.inVision)){
        const saved=vision.offerings.filter(o=>o.service===service.id && o.kind==='treatment');
        let visit, name, uses=[];
        if(service.id==='skin'){
          const idea=host.menuSuggestions(service.id,true).find(i=>i.id==='idea:signature-facial');
          if(!idea)continue;
          visit=service.treatments.find(t=>t.id===idea.visit);
          name=idea.name;
          uses=idea.uses;
        }else{
          if(saved.length)continue;
          visit=service.treatments.find(t=>t.selected);
          name=visit?.name || (service.id==='micro'?'Microneedling session':'');
          if(!name)continue;
        }
        if(saved.some(o=>(visit && o.visit===visit.id) || o.label.trim().toLowerCase()===name.toLowerCase()))continue;
        const subject=visit||service, price=subject.price;
        const example=price?.amount==null && price?.minutes==null
          ? subject.examples.flatMap(g=>g.items).find(x=>x.label.toLowerCase()===name.toLowerCase() && x.minutes && x.amount!=null)
          : null;
        result.push({service:service.id,category:service.name,name,visit:visit?.id||'',photo:subject,uses,
          amount:price?.amount??example?.amount??null,minutes:price?.minutes??example?.minutes??null,example});
      }
      return result;
    }
    /* A suggestion she can add as it is, change first, or leave alone. */
    function suggestion(item,vision,label){
      const picks=vision.collection.byService[item.service]?.items||[];
      const origins=item.uses.map(ref=>picks.find(p=>p.id===ref.id)).filter(Boolean);
      const key=c.e(item.service), name=c.e(item.name);
      const terms='<div class="tm-terms"><label>Price per visit<span><i>$</i><input type="number" data-term="amount" min="0" max="10000000" step=".01" placeholder="Set price" value="'+(item.amount??'')+'"></span></label>'+
        '<label>Time per visit<span><input type="number" data-term="minutes" min="5" max="600" step="1" placeholder="Set time" value="'+(item.minutes??'')+'"><i>min</i></span></label></div>';
      const source=item.example?c.source(item.example.source,'Published example · '+item.example.where):'';
      return '<article class="tm-idea"><div class="tm-idea-photo">'+c.pic(item.photo)+'</div><div class="tm-idea-copy"><small>'+c.e(label||item.category)+'</small><h3>'+name+'</h3><span class="tm-visit">1 visit</span>'+
        tags(origins,item.service)+'</div><div class="tm-idea-action">'+terms+source+'<div class="tm-idea-buttons"><button type="button" class="tm-customize" data-v-action="menu-customize" data-v-id="'+key+'" aria-label="Customize '+name+' first">Customize first</button>'+
        '<button type="button" class="tm-quick-add" data-v-action="menu-quick-add" data-v-id="'+key+'" aria-label="Add '+name+' to menu"><span aria-hidden="true">+</span> Add to menu</button></div></div></article>';
    }
    function recommended(items,vision){
      if(!items.length)return '';
      return '<section class="tm-ideas"><h2>Suggested from your vision</h2>'+items.map(item=>suggestion(item,vision)).join('')+'</section>';
    }
    function choose(button,finish){
      const vision=host.guide().vision;
      const item=suggestions(vision).find(i=>i.service===button.dataset.vId);
      if(!item || vision.myMenu?.locked || !host.canWrite())return;
      const quick=button.dataset.vAction==='menu-quick-add';
      for(const input of button.closest('.tm-idea').querySelectorAll('[data-term]')){
        input.required=quick;
        if(!input.reportValidity())return;
        item[input.dataset.term]=input.value===''?null:input.valueAsNumber;
      }
      if(!quick){finish(()=>onEdit({service:item.service,kind:'treatment',starter:item}));return;}
      const before=new Set(vision.offerings.map(o=>o.id));
      const after=host.change(p=>host.G.setOffering(p,host.knowledge,{
        service:item.service,kind:'treatment',visit:item.visit,name:item.name,uses:item.uses.map(r=>r.id),
        approaches:vision.services.find(s=>s.id===item.service)?.approaches.chosen||[],
        amount:item.amount,minutes:item.minutes,status:'ready'
      },host.today())).vision.offerings;
      if(!after.some(o=>!before.has(o.id))){host.toast('This service could not be added.');return;}
      host.toast(item.name+' added to your menu.');
      justAdded=after.find(o=>!before.has(o.id)).id;
      finish();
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
      menu.scrollIntoView({block:'start',behavior:'instant'});
      const title=menu.querySelector('.tm-plate-name');
      title.tabIndex=-1;title.focus({preventScroll:true});
      if(!host.reduceMotion)menu.classList.add('tm-reveal');
    }
    function toolbar(vision,back,finished=false){
      const toggle=!finished&&vision.offerings.some(ready)?c.action(preview?back:'Client preview','menu-preview','',{text:true}):'';
      return '<div class="tm-toolbar">'+(preview?'':'<button type="button" class="tm-back" data-act="vision"><span aria-hidden="true">‹</span> My vision</button>')+toggle+'</div>';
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
      return groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-cat">'+heading(name)+items.map(o=>card(o,vision,false)).join('')+'</section>').join('');
    }
    /* What her clients would see: the practice's name and the services that are ready. */
    function clientMenu(vision){
      return '<div class="mmv-content tm-menu tm-studio">'+toolbar(vision,'Back to my menu')+'<div class="tm-sheet is-final">'+plate(false)+
        (printed(vision)||'<p class="tm-empty">Services marked ready appear here.</p>')+'</div></div>';
    }
    /* A completed menu is a finished thing (the founder, Build 50): the print, the lit candle, and one quiet way to unlock it. */
    function finishedMenu(vision){
      const on=vision.myMenu?.completedOn, when=on&&host.fmt?host.fmt(on,'long'):'';
      return '<div class="mmv-content tm-menu tm-studio tm-done">'+toolbar(vision,'',true)+'<div class="tm-sheet is-final">'+plate(false)+printed(vision)+
        '<div class="tm-seal">'+host.candle(true,'is-mini')+'<strong>Your opening menu</strong><small>'+(when?'Completed '+c.e(when):'Completed')+'</small></div></div>'+
        '<button type="button" class="tm-finish tm-unlock" data-v-action="menu-unlock"><span class="tm-ember-lock" aria-hidden="true"><img src="/images/ember/default.svg" width="42" height="44" alt="">'+icon('lock')+'</span><span><strong>Unlock to edit</strong><small>Add, reprice or remove a service. Your menu stays saved.</small></span><i aria-hidden="true">›</i></button></div>';
    }
    /* Her working menu: the same sheet her clients would read, with her tools on it. Each category ends in a plus,
       a suggestion she can take or leave sits where it would land, packages are an optional last step, and there is one main button. */
    function studio(vision){
      const e=c.e,listed=sorted(vision.offerings),recs=suggestions(vision);
      const ids=listed.map(o=>o.id);
      const added=seen.ids?ids.find(id=>!seen.ids.includes(id))||'':'';seen.ids=ids;
      if(added){seen.fresh=added;seen.at=Date.now();if(!justAdded)justAdded=added}else if(Date.now()-seen.at>2600)seen.fresh='';
      fresh=seen.fresh;
      const of=(...kinds)=>listed.filter(o=>kinds.includes(o.kind));
      const treatments=of('treatment'),sets=of('bundle','package'),addons=of('enhancement');
      const services=options(vision),canFinish=vision.offerings.some(ready);
      const head='<div class="tm-head"><div><h1>My Menu</h1><p>Your services, your prices, your name on top. This is what your clients will choose from.</p></div><img src="/images/ember/default.svg" alt="" width="84" height="90"></div>';
      if(!services.length && !listed.length)return '<div class="mmv-content tm-menu tm-studio">'+head+
        '<div class="tm-start"><h2>Your menu starts with your vision.</h2><p>Choose the services you would love to offer. They appear here, ready for a price and a time.</p><button type="button" class="tm-add-main" data-act="vision">Choose my services</button></div></div>';
      const add=(action,id,text,label)=>'<button type="button" class="tm-cat-add" data-v-action="'+action+'" data-v-id="'+e(id)+'" aria-label="'+e(label)+'"><span aria-hidden="true">+</span> '+text+'</button>';
      const section=(title,body,count,extra='')=>{
        const toggle=count>1?'<button type="button" class="tm-reorder" data-v-action="menu-reorder" aria-label="Reorder '+e(title)+'" aria-pressed="false">Reorder</button>':'';
        return '<section class="tm-cat'+extra+'"><div class="tm-cat-head"><h2>'+e(title)+'</h2>'+toggle+'</div>'+body+'</section>';
      };
      /* An empty section appears only when she has something to build it from: a service on her menu, a suggestion,
         or equipment or products she chose for it (the founder, Build 50: no laser section without a laser machine or a service).
         It stays reachable from Add to My Menu. When nothing at all would show, every service shows, so the page is never bare. */
      const rows=services.map(s=>({s,items:treatments.filter(o=>o.service===s.id),idea:recs.find(r=>r.service===s.id)}));
      const started=rows.filter(r=>r.items.length||r.idea||((vision.collection.byService[r.s.id]||{}).items||[]).length);
      const cats=(started.length?started:rows).map(({s,items,idea})=>section(s.name,
        items.map(o=>card(o,vision,true)).join('')+
        (idea?'<div class="tm-ideas tm-suggest">'+suggestion(idea,vision,s.intent==='later'?'Suggested · For later':'Suggested for you')+'</div>':'')+
        (!items.length && !idea?'<p class="tm-cat-hint">Your first '+e(s.name.toLowerCase())+' service goes here.</p>':'')+
        add('menu-add-service',s.id,'Add a service','Add a service to '+s.name),items.length)).join('');
      const canPackage=treatments.length>0||addons.length>0;
      const packages=sets.length||canPackage?section('Packages',
        sets.map(o=>card(o,vision,true)).join('')+(!sets.length?'<p class="tm-cat-hint">Optional. A package sells several visits together at one price.</p>':'')+
        (canPackage?add('menu-add-package','','Add a package','Add a package'):''),sets.length,' tm-cat-sets'):'';
      const extras=addons.length?section('Add-ons',addons.map(o=>card(o,vision,true)).join(''),addons.length):'';
      const main='<button type="button" class="tm-add-main" data-v-action="'+(listed.length?'menu-add':'menu-create')+'" data-v-id=""><span aria-hidden="true">+</span> Add to My Menu</button>';
      const readyToFinish=canFinish && (!vision.myMenu || vision.myMenu.canComplete);
      const finish=readyToFinish?c.emberButton('Complete my menu','Save your opening menu','menu-done',menuWasReady===false):'';
      menuWasReady=readyToFinish;
      return '<div class="mmv-content tm-menu tm-studio">'+toolbar(vision,'')+'<div class="tm-sheet">'+plate(host.canWrite())+cats+packages+extras+'</div>'+main+finish+'</div>';
    }
    function render(vision){
      const locked=vision.myMenu?vision.myMenu.locked:vision.offerings.length>0 && host.recall('menu:completed')===completionKey(vision);
      if(preview && !vision.offerings.some(ready))preview=false;
      if(locked)preview=false;
      return locked?finishedMenu(vision):preview?clientMenu(vision):studio(vision);
    }
    function add(vision,redraw,customOnly=false){
      const services=options(vision), e=c.e;
      if(customOnly && services.length<2){
        if(services.length)onEdit({service:services[0].id,kind:'treatment'});
        else host.showTab('services');
        return;
      }
      const hasParts=vision.offerings.some(o=>o.kind!=='package');
      function route(kind,glyph,title,detail){return '<button class="tm-route" data-kind="'+kind+'">'+icon(glyph)+'<span><strong>'+title+'</strong><small>'+detail+'</small></span><i aria-hidden="true">›</i></button>'}
      const sheet=host.openSheet('Add to menu','<div class="tm-add"><button class="tm-cross" data-act="close" aria-label="Close">×</button><h2>Add to menu</h2>'+
        (customOnly?'':recommended(suggestions(vision),vision))+
        (services.length>1?'<p class="tm-cats-label" id="tm-cats-label">For which service?</p><div class="tm-cats" role="group" aria-labelledby="tm-cats-label">'+services.map((s,i)=>'<button type="button" data-cat="'+e(s.id)+'" aria-pressed="'+(i===0)+'">'+e(s.name)+'</button>').join('')+'</div>':'')+
        (services.length?route('treatment','leaf','Build a service','Choose products and set your client price.'):'')+
        (hasParts?route('package','package','Create a package','Sell visits from your saved menu together.'):'')+
        (vision.myMenu && vision.offerings.some(o=>o.kind==='treatment' && (o.uses.some(r=>r.role==='optional')||vision.offerings.some(a=>a.kind==='enhancement')))?route('bundle','leaf','Create a bundle','Combine a service and upgrades in one visit.'):'')+
        (hasParts&&!vision.myMenu?route('enhancement','extra','Create an add-on','Price an optional extra.'):'')+
        '<button class="mmv-text" data-open-vision>Explore services in My Vision</button></div>');
      sheet.querySelector('[data-open-vision]').onclick=()=>host.closeThen(sheet,()=>host.showTab('services'));
      sheet.querySelectorAll('.tm-idea-buttons button').forEach(button=>button.onclick=()=>choose(button,next=>host.closeThen(sheet,next||redraw)));
      const cats=Array.from(sheet.querySelectorAll('[data-cat]'));
      cats.forEach(b=>b.onclick=()=>cats.forEach(x=>x.setAttribute('aria-pressed',String(x===b))));
      sheet.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{const service=cats.find(x=>x.getAttribute('aria-pressed')==='true')?.dataset.cat||services[0]?.id;host.closeThen(sheet,()=>onEdit({service,kind:b.dataset.kind}));});
    }
    function act(cmd,vision,redraw,button){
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
      else if(cmd==='menu-add')add(vision,redraw);
      else if(cmd==='menu-create')add(vision,redraw,true);
      else if(cmd==='menu-add-service'){
        const service=vision.services.find(s=>s.id===button.dataset.vId);
        if(service && !vision.myMenu?.locked)onEdit({service:service.id,kind:'treatment'});
      }
      else if(cmd==='menu-add-package'){
        const part=vision.offerings.find(o=>o.kind!=='package');
        if(part && !vision.myMenu?.locked)onEdit({service:part.service,kind:'package'});
      }
      else if(cmd==='menu-customize'||cmd==='menu-quick-add')choose(button,next=>{if(next)next();else{redraw();settle(root.document)}});
      else if(cmd==='menu-preview'){preview=!preview;redraw();root.scrollTo?.(0,0)}
      else if(cmd==='menu-done'&&vision.offerings.some(ready)){
        if(vision.myMenu){if(!host.canWrite()||!host.change(p=>host.G.completeMenu(p,host.knowledge,host.today())).vision.myMenu.completed)return true}
        else host.keep('menu:completed',completionKey(vision));
        preview=false;redraw();showFinished();
      }
      else if(cmd==='menu-unlock'){
        if(vision.myMenu && host.canWrite())host.change(p=>host.G.unlockMenu(p,host.today()));
        host.keep('menu:completed',null);preview=false;redraw();
      }
      else return false;
      return true;
    }
    return {render,act,settle};
  }
  root.MMTreatmentMenu={create};
})(window);
