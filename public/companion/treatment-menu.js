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
      /* The brands that go into it, rolled up into one tag (the founder's menu mockup, Build 66): "Circadia & Face Reality".
         Each product is still kept on the line itself, so Money sees every one. */
      const makers=composite?[]:[...new Set(o.uses.filter(r=>r.role!=='optional' && !r.missing && r.brandName).map(r=>r.brandName))];
      const rollup=makers.length>3?makers.slice(0,2).join(', ')+' & '+(makers.length-2)+' more':makers.length>1?makers.slice(0,-1).join(', ')+' & '+makers.at(-1):makers[0]||'';
      const kind=[composite?(o.kind==='package'?'Package':'Bundle'):o.kind==='enhancement'?'Add-on':o.visitName&&!same(o.visitName,o.label)?o.visitName:'',...(composite?[]:ways),rollup].filter(Boolean).join(' · ');
      /* A service she keeps for later still shows on her menu, with its price, and says so (the founder, Build 51). */
      const later=!composite && group?.inVision && group.intent==='later';
      const facts=[o.minutes!=null?o.minutes+' min':'',composite?count+(o.kind==='package'?' visit':' part')+(count===1?'':'s'):o.kind==='treatment'?'1 visit':''].filter(Boolean).join(' · ');
      const parts=o.includes.map(p=>p.qty+' × '+c.e(vision.offerings.find(item=>item.id===p.offering)?.label||'Missing menu item')).join(' · ');
      const extras=o.uses.filter(r=>r.role==='optional').map(r=>'<li>Optional · '+c.e(r.upgrade?.name||r.name||'Missing item')+(r.upgrade?.amount!=null?' <b>+'+c.money(r.upgrade.amount)+'</b>':'')+'</li>').join('');
      const task=o.missing?'Review missing items':o.amount==null?'Set price':o.status==='draft'?'Review draft':'';
      const flags=owner && task?'<button type="button" class="tm-row-task" data-v-action="'+(task==='Set price'?'menu-set-price':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="'+task+' for '+title+'">'+task+'</button>':'';
      const grip=owner?'<button type="button" class="tm-grip" data-menu-grip aria-label="Move '+title+'. Drag it, or use the up and down arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>':'';
      const edit=owner?'<button type="button" class="tm-edit" data-v-action="'+(o.kind==='treatment'?'menu-inline-edit':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+title+'">'+icon('edit')+'</button>':'';
      return '<article class="tm-entry tm-card'+(owner&&o.id===fresh?' tm-just-added':'')+'" data-menu-line="'+c.e(o.id)+'">'+thumb+'<div class="tm-card-body">'+(kind||later?'<p class="tm-card-kind">'+c.e(kind)+(later?'<span class="tm-later">For later</span>':'')+'</p>':'')+
        '<div class="tm-card-line"><h3>'+title+'</h3>'+(o.amount!=null?'<i aria-hidden="true"></i><strong>'+c.money(o.amount)+'</strong>':'')+'</div>'+
        '<div class="tm-card-rest"><div>'+(facts?'<p class="tm-card-meta">'+facts+'</p>':'')+
        (composite?'':tags(o.uses.filter(r=>r.role!=='optional'),o.service))+
        (parts?'<p class="tm-card-parts">'+parts+'</p>':'')+(extras?'<ul class="tm-card-extras">'+extras+'</ul>':'')+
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
      menu.scrollIntoView({block:'start',behavior:'instant'});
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
      return groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-cat">'+heading(name)+items.map(o=>card(o,vision,false)).join('')+'</section>').join('');
    }
    /* A completed menu is a finished thing (the founder, Build 50): the print, the lit candle, and one quiet way to unlock it. */
    function modeSwitch(locked,canLock) {
      return '<div class="tm-mode"><div role="group" aria-label="Menu editing mode"><button type="button" data-v-action="menu-done" aria-pressed="'+locked+'" '+(locked||!canLock?'disabled':'')+'>'+icon('lock')+(locked?'Locked':'Lock menu')+'</button><button type="button" data-v-action="menu-unlock" aria-pressed="'+!locked+'" '+(locked?'':'disabled')+'>'+icon('edit')+(locked?'Unlock to edit':'Editing')+'</button></div><small>'+(locked||canLock?'Locked prices &amp; visit times flow directly into your Money tab.':'Save a treatment with a price and visit time to lock your menu.')+'</small></div>';
    }
    function finishedMenu(vision){
      const on=vision.myMenu?.completedOn, when=on&&host.fmt?host.fmt(on,'long'):'';
      return '<div class="mmv-content tm-menu tm-studio tm-done"><div class="tm-sheet is-final">'+plate(false)+printed(vision)+
        '<div class="tm-seal">'+host.candle(true,'is-mini')+'<strong>Your opening menu</strong><small>'+(when?'Completed '+c.e(when):'Completed')+'</small></div></div>'+
        modeSwitch(true,false)+'</div>';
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
      if(!services.length && !listed.length)return '<div class="mmv-content tm-menu tm-studio">'+head+
        '<div class="tm-start"><h2>Your menu starts with your vision.</h2><p>Choose the services you would love to offer. They appear here, ready for a price and a time.</p><button type="button" class="tm-add-main" data-act="vision">Choose my services</button></div></div>';
      const add=(action,id,text,label)=>'<button type="button" class="tm-cat-add" data-v-action="'+action+'" data-v-id="'+e(id)+'" aria-label="'+e(label)+'"><span aria-hidden="true">+</span> '+text+'</button>';
      const section=(title,body,count,extra='')=>{
        const toggle=count>1?'<button type="button" class="tm-reorder" data-v-action="menu-reorder" aria-label="Reorder '+e(title)+'" aria-pressed="false">Reorder</button>':'';
        return '<section class="tm-cat'+extra+'"><div class="tm-cat-head"><h2>'+e(title)+'</h2>'+toggle+'</div>'+body+'</section>';
      };
      const cats=services.map(s=>{
        const items=treatments.filter(o=>o.service===s.id);
        return section(s.name,items.map(o=>card(o,vision,true)).join('')+add('menu-add-service',s.id,'Add a treatment','Add a treatment to '+s.name),items.length);
      }).join('');
      const canPackage=treatments.length>0||addons.length>0;
      const packages=sets.length||canPackage?section('Packages',
        sets.map(o=>card(o,vision,true)).join('')+(!sets.length?'<p class="tm-cat-hint">Optional. A package sells several visits together at one price.</p>':'')+
        (canPackage?add('menu-add-package','','Add a package','Add a package'):''),sets.length,' tm-cat-sets'):'';
      const extras=addons.length?section('Add-ons',addons.map(o=>card(o,vision,true)).join(''),addons.length):'';
      const advanced=canPackage?'<details class="tm-more"><summary>Packages &amp; add-ons</summary>'+packages+extras+add('menu-add','','More menu options','More menu options')+'</details>':'';
      const canLock=canFinish && vision.myMenu.canComplete && treatments.some(o=>ready(o) && o.minutes>0 && o.amount!=null) && listed.every(o=>ready(o) && (o.kind!=='treatment'||(o.minutes>0 && o.amount!=null)));
      return '<div class="mmv-content tm-menu tm-studio"><div class="tm-sheet">'+plate(host.canWrite())+cats+advanced+'</div>'+modeSwitch(false,canLock)+'</div>';
    }
    function render(vision){
      const locked=vision.myMenu?.locked;
      if(locked)return finishedMenu(vision);
      const view=studio(vision);
      if(!host.recall('menu:from-vision'))return view;
      const services=vision.services.filter(s=>s.inVision), snap=vision.reviewSnapshot;
      const qty=(n,label)=>n+' '+label+(n===1?'':'s');
      return '<aside class="mm-menu-receipt"><strong>Ready to build · '+qty(services.length,'service')+'</strong><span>'+services.map(s=>c.e(s.name)).join(' · ')+'</span><small>'+qty(snap.products,'product')+' and '+qty(snap.devices,'device')+' carried over.</small><button class="mmv-text" type="button" data-v-action="edit-review-services">← Back to Services</button></aside>'+view;
    }
    function inlineEditor(button,vision,redraw,existing){
      if(vision.myMenu.locked || !host.canWrite())return;
      const previous=root.document.querySelector('.tm-inline-form');
      if(previous){previous.elements.name.focus();return;}
      const service=vision.services.find(s=>s.id===(existing?.service||button.dataset.vId));
      if(!service)return;
      const line=existing?button.closest('[data-menu-line]'):button;
      const form=root.document.createElement('form');form.className='tm-inline-form';
      const names=service.id==='skin'?['Signature Facial','Custom Glow Facial','Acne Reset']:[...new Set([...service.treatments.filter(t=>t.selected).map(t=>t.name),...service.treatments.map(t=>t.name),service.name])].slice(0,3);
      form.innerHTML='<label>Treatment name<input name="name" type="text" maxlength="60" required autocomplete="off" value="'+c.e(existing?.label||'')+'"></label><div class="tm-name-chips">'+names.map(name=>'<button type="button" data-name="'+c.e(name)+'">'+c.e(name)+'</button>').join('')+'</div>'+
        '<div class="tm-terms"><label>Price per visit<span><i>$</i><input name="amount" required type="number" inputmode="decimal" min="0" max="10000000" step=".01" value="'+(existing?.amount??'')+'"></span></label><label>Time per visit<span><input name="minutes" required type="number" inputmode="numeric" min="5" max="600" step="1" value="'+(existing?.minutes??'')+'"><i>min</i></span></label></div>'+
        '<div class="tm-form-foot"><button type="button" class="mmv-text" data-cancel>Cancel</button><button type="submit" class="tm-quick-add">Save to menu</button></div>'+
        (existing?'<button type="button" class="mmv-text" data-details>Treatment details &amp; add-ons</button>':'');
      line.hidden=true;line.after(form);form.elements.name.focus();
      const lock=root.document.querySelector('.tm-mode [data-v-action="menu-done"]'),lockWasDisabled=lock?.disabled;
      if(lock)lock.disabled=true;
      form.querySelector('[data-cancel]').onclick=()=>{form.remove();if(lock)lock.disabled=lockWasDisabled;line.hidden=false;button.focus();};
      form.querySelectorAll('[data-name]').forEach(chip=>chip.onclick=()=>{form.elements.name.value=chip.dataset.name;form.elements.amount.focus();});
      if(existing)form.querySelector('[data-details]').onclick=()=>onEdit({service:service.id,kind:'treatment',id:existing.id});
      form.onsubmit=event=>{
        event.preventDefault();
        const name=form.elements.name.value.trim();
        if(!name){form.elements.name.focus();return;}
        const patch={name,amount:form.elements.amount.valueAsNumber,minutes:form.elements.minutes.valueAsNumber,status:'ready'};
        if(existing)patch.id=existing.id;
        else Object.assign(patch,{service:service.id,kind:'treatment',approaches:service.approaches.chosen,uses:(vision.collection.byService[service.id]?.items||[]).filter(i=>!i.unavailable).map(i=>i.id)});
        const result=host.change(p=>host.G.setOffering(p,host.knowledge,patch,host.today()),true).vision;
        const saved=result.offerings.find(o=>(existing?o.id===existing.id:!vision.offerings.some(old=>old.id===o.id)) && o.label===name && o.amount===patch.amount && o.minutes===patch.minutes);
        if(!saved){host.toast('This treatment could not be saved. Check the fields and menu limit.');return;}
        justAdded=saved.id;redraw();settle(root.document);
      };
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
        (services.length>1?'<p class="tm-cats-label" id="tm-cats-label">For which service?</p><div class="tm-cats" role="group" aria-labelledby="tm-cats-label">'+services.map((s,i)=>'<button type="button" data-cat="'+e(s.id)+'" aria-pressed="'+(i===0)+'">'+e(s.name)+'</button>').join('')+'</div>':'')+
        (services.length?route('treatment','leaf','Build a service','Choose products and set your client price.'):'')+
        (hasParts?route('package','package','Create a package','Sell visits from your saved menu together.'):'')+
        (vision.myMenu && vision.offerings.some(o=>o.kind==='treatment' && (o.uses.some(r=>r.role==='optional')||vision.offerings.some(a=>a.kind==='enhancement')))?route('bundle','leaf','Create a bundle','Combine a service and upgrades in one visit.'):'')+
        (hasParts&&!vision.myMenu?route('enhancement','extra','Create an add-on','Price an optional extra.'):'')+
        '<button class="mmv-text" data-open-vision>Explore services in My Vision</button></div>');
      sheet.querySelector('[data-open-vision]').onclick=()=>host.closeThen(sheet,()=>host.showTab('services'));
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
        if(service)inlineEditor(button,vision,redraw);
      }
      else if(cmd==='menu-inline-edit')inlineEditor(button,vision,redraw,vision.offerings.find(o=>o.id===button.dataset.vId));
      else if(cmd==='menu-add-package'){
        const part=vision.offerings.find(o=>o.kind!=='package');
        if(part && !vision.myMenu?.locked)onEdit({service:part.service,kind:'package'});
      }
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
