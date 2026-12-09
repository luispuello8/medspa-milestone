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

    let paybackPace=5;
    let menuCategory='';
    root.document.addEventListener?.('click', event => {
      const choice=event.target.closest?.('[data-menu-category]');
      if (!choice) return;
      menuCategory=choice.dataset.menuCategory;
      const sheet=choice.closest('.tm-sheet');
      for (const filter of sheet.querySelectorAll('[data-menu-category]')) filter.setAttribute('aria-pressed',String(filter===choice));
      const entry=sheet.querySelector('[data-menu-add]');
      if(entry){
        entry.hidden=!!menuCategory && !choice.dataset.family;
        entry.querySelector('button').dataset.vId=choice.dataset.family || entry.dataset.menuAdd;
      }
      for (const section of sheet.querySelectorAll('[data-menu-section]')) section.hidden=!!menuCategory && section.dataset.menuSection!==menuCategory;
    });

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
      const facts=[o.minutes===0&&o.kind==='enhancement'?'During visit':o.minutes!=null?o.minutes+(o.seriesVisits?' min/visit':' min'):'',composite?count+(o.kind==='package'?' visit':' part')+(count===1?'':'s'):o.seriesVisits?c.money(o.amount)+'/visit':o.kind==='treatment'?'1 visit':''].filter(Boolean).join(' · ');
      const parts=o.includes.map(p=>p.qty+' × '+c.e(vision.offerings.find(item=>item.id===p.offering)?.label||'Missing menu item')).join(' · ');
      const upgrades=enhancementRows(o),list='<ul class="tm-card-extras">'+upgrades.map(x=>'<li>'+enhancementText(x)+'</li>').join('')+'</ul>';
      const extras=!upgrades.length||(!owner&&shared(o))?'':upgrades.length>=4?'<details class="tm-extra-list"><summary>+ '+upgrades.length+' enhancements available</summary>'+list+'</details>':list;
      // A treatment with a price but no visit time is not counted either, so it gets its own Set time (audit, Build 170).
      const task=o.missing?'Review missing items':o.amount==null?'Set price':o.kind==='treatment'&&!(o.minutes>0)?'Set time':o.status==='draft'?'Review draft':'';
      const flags=owner && task?'<button type="button" class="tm-row-task" data-v-action="'+(task==='Set price'||task==='Set time'?'menu-set-price':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="'+task+' for '+title+'">'+task+'</button>':'';
      const grip=owner?'<button type="button" class="tm-grip" data-menu-grip aria-label="Move '+title+'. Drag it, or use the up and down arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g></svg></button>':'';
      const edit=owner?'<button type="button" class="tm-edit" data-v-action="'+(o.kind==='treatment'?'menu-inline-edit':'edit-offering')+'" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+title+'">'+icon('edit')+'</button>':'';
      return '<article class="tm-entry tm-card'+(owner&&o.id===fresh?' tm-just-added':'')+'" data-menu-line="'+c.e(o.id)+'">'+thumb+'<div class="tm-card-body">'+(kind||later?'<p class="tm-card-kind">'+c.e(kind)+(later?'<span class="tm-later">For later</span>':'')+'</p>':'')+
        '<div class="tm-card-line"><h3>'+title+'</h3>'+(o.amount!=null?'<i aria-hidden="true"></i><strong>'+c.money(o.seriesAmount??o.amount)+'</strong>':'')+'</div>'+
        '<div class="tm-card-rest"><div>'+(facts?'<p class="tm-card-meta">'+facts+'</p>':'')+
        (composite?'':tags(o.uses.filter(r=>r.role!=='optional'),o.service))+
        (owner && o.uses.length?'<details class="mq-linked"><summary>Linked products &amp; devices</summary><ul>'+o.uses.map(i=>'<li>'+c.e([i.brandName,i.name||i.id].filter(Boolean).join(' · '))+(i.missing?' · Missing from Vision':'')+'</li>').join('')+'</ul></details>':'')+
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
    /* The top of her menu: her practice's name, the way it would be printed. While she is working on the menu the name
       is a field, so she can put her name on it right there; on the finished menu and the client preview it is print. */
    function plate(editable){
      const name=host.guide().practiceName||'';
      const style=host.guide().areas.flatMap(a=>a.decisions).find(d=>d.id==='dec:brand-feel')?.chosen;
      const palette=style?.palette || [];
      const tint=palette.length?' style="background:'+c.e(palette[0])+';color:'+c.e(palette[3])+'"':'';
      // Lu (December 9): her practice name comes from Candle 00 (My Foundation), answered once. On her menu it is
      // print; a tap opens that one question, and Save brings her back here.
      const ask=editable&&typeof root.MMConnected?.actions?.foundation00==='function';
      const field=ask?'<button type="button" class="tm-plate-name'+(name?'':' is-empty')+'" data-cx="foundation00" data-id="1" aria-label="'+(name?'Practice name: '+c.e(name)+'. Change it':'Add your practice name')+'">'+c.e(name||'Add your practice name')+'</button>'
        :editable?'<input class="tm-plate-name" type="text" maxlength="60" autocomplete="off" data-v-field="practice" aria-label="Your practice name" placeholder="Your practice name" value="'+c.e(name)+'">':'<p class="tm-plate-name">'+c.e(name||'My Menu')+'</p>';
      return '<header class="tm-plate"'+tint+'>'+field+
        '<p class="tm-plate-sub"><i></i><span>Treatment Menu</span><i></i></p>'+(editable?'<button class="tm-style-link" type="button" data-act="decide" data-v="dec:brand-feel">'+c.e(style?.label || 'Choose menu look')+'</button>':'')+'</header>';
    }
    const heading=title=>'<div class="tm-cat-head"><h2>'+c.e(title)+'</h2></div>';
    /* The menu as print, for the client preview: every ready service by category, then add-ons, bundles and packages. No tools on it. */
    function printed(vision){
      const listed=sorted(vision.offerings.filter(ready));
      const groups=options(vision).map(s=>[s.name,listed.filter(o=>o.service===s.id&&o.kind==='treatment')]);
      groups.push(['Add-ons',listed.filter(o=>o.kind==='enhancement')],['Bundles',listed.filter(o=>o.kind==='bundle')],['Packages',listed.filter(o=>o.kind==='package')]);
      return groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-cat">'+heading(name)+items.map(o=>card(o,vision,false)).join('')+sharedBlock(items,name)+'</section>').join('');
    }
    /* Once a treatment is priced and timed her menu counts (Build 154: nothing is locked): the payback slip sits on top. */
    function paybackFigures(){
      const preview=host.G.menuPayback(host.guide(),{perWeek:paybackPace});
      const messages={
        'visit-cost':'Add your per-visit cost in Profits to see what each visit leaves.',
        'monthly-bills':'Finish your monthly bills to estimate payback.',
        'opening-costs':'Finish your opening costs to estimate payback.',
        recovered:'Your opening costs are covered.',
        shortfall:'At this pace, visits would not cover your bills and opening costs.',
        ready:'About '+preview.visits+' visits to recover opening costs after bills.'
      };
      return (preview.contribution===null?'':'<strong>'+c.money(preview.contribution)+' <small>'+(preview.estimated?'est. ':'')+'toward bills per visit</small></strong>')+
        '<p>'+messages[preview.status]+'</p>';
    }
    function paybackSlip(){
      const paces=[3,5,8].map(pace=>'<button type="button" data-v-action="menu-pace" data-v-id="'+pace+'" aria-pressed="'+(pace===paybackPace)+'">'+pace+'/wk</button>').join('');
      return '<section class="tm-payback" aria-label="Opening cost payback estimate"><header><img src="/images/ember/default.svg" alt=""> Your opening menu is ready</header>'+
        '<div class="tm-payback-result" role="status">'+paybackFigures()+'</div>'+
        '<footer><div role="group" aria-label="Preview visits per week">'+paces+'</div><button type="button" data-cx="menuNumbers" data-id="'+paybackPace+'" aria-label="See my monthly profit">My Profits →</button></footer></section>';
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
      const services=options(vision);
      const head='<div class="tm-head"><div><h1>My Menu</h1><p>Your services, your prices, your name on top. This is what your clients will choose from.</p></div><img src="/images/ember/default.svg" alt="" width="84" height="90"></div>';
      if(!services.length)return '<div class="mmv-content tm-menu tm-studio">'+head+
        '<div class="tm-start"><h2>Your menu starts with your vision.</h2><p>Choose the services you would love to offer. They appear here, ready for a price and a time.</p><button type="button" class="tm-add-main" data-act="vision">Choose my services</button></div></div>';
      const add=(action,id,text,label)=>'<button type="button" class="tm-cat-add" data-v-action="'+action+'" data-v-id="'+e(id)+'" aria-label="'+e(label)+'"><span aria-hidden="true">+</span> '+text+'</button>';
      const section=(title,body,count)=>{
        const toggle=count>1?'<button type="button" class="tm-reorder" data-v-action="menu-reorder" aria-label="Reorder '+e(title)+'" aria-pressed="false">Reorder</button>':'';
        return '<section class="tm-cat" data-menu-section="'+e(title)+'"'+(menuCategory && menuCategory!==title?' hidden':'')+'><div class="tm-cat-head"><h2>'+e(title)+'</h2>'+toggle+'</div>'+body+'</section>';
      };
      const populated=services.filter(s=>treatments.some(o=>o.service===s.id));
      const firstFamily=populated[0] || services[0];
      const categories=[...populated.map(service=>service.name),'Add-ons',...(treatments.length?['Packages']:[])];
      if (added || !categories.includes(menuCategory)) menuCategory='';
      const filters=categories.length>1?'<div data-category-filter role="group" aria-label="Filter menu by category">'+
        ['',...categories].map(category=>'<button type="button" data-menu-category="'+e(category)+'" data-family="'+e(populated.find(s=>s.name===category)?.id || '')+'" aria-pressed="'+(menuCategory===category)+'">'+e(category || 'All')+'</button>').join('')+'</div>':'';   // at most three show; the rest open from the filter button (filter-standard.js)
      const cats=populated.map(s=>{
        const items=treatments.filter(o=>o.service===s.id);
        return section(s.name,items.map(o=>card(o,vision,true)).join(''),items.length);
      }).join('');
      const selectedFamily=populated.find(s=>s.name===menuCategory);
      const quickAdd='<div data-menu-add="'+e(firstFamily.id)+'"'+(menuCategory && !selectedFamily?' hidden':'')+'>'+
        add('menu-add-service',(selectedFamily || firstFamily).id,'Add a service','Add a service')+'</div>';
      const extras=section('Add-ons',quickAddons(vision,treatments)+addons.map(o=>card(o,vision,true)).join('')+add('menu-add-extra','','Add an add-on','Add an add-on'),addons.length);
      const savedSets=treatments.length?section('Packages',sets.map(o=>card(o,vision,true)).join('')+'<button type="button" class="tm-cat-add" data-cx="createPackage">+ Add a package</button>',sets.length):'';
      // Build 154: nothing is locked. Her menu counts once one treatment is ready, priced and timed; anything not
      // finished yet is named once, quietly, with the way to it, and stays out of her numbers until it is.
      const counts=!!vision.myMenu?.counts;
      const pending=listed.filter(o=>!ready(o)||(o.kind==='treatment'&&!(o.minutes>0&&o.amount!=null)));
      let hint='';
      if(pending.length){
        const first=pending[0], name=first.label||'This treatment', act=ready(first)&&(first.amount==null||first.kind==='treatment'&&!(first.minutes>0))?'menu-set-price':'edit-offering';
        const missing=[first.amount==null?'a price':'',!(first.minutes>0)?'a visit time':''].filter(Boolean).join(' and ');
        const text=pending.length>1?pending.map(o=>o.label||'A treatment').slice(0,-1).join(', ')+' and '+(pending[pending.length-1].label||'a treatment')+' stay out of your numbers until they are finished.'
          :!ready(first)?'Finish '+name+' so it counts in your numbers.':'Add '+missing+' to '+name+' so it counts in your numbers.';
        hint='<button type="button" class="tm-lock-hint'+(counts?' is-note':'')+'" id="tm-lock-hint" data-v-action="'+act+'" data-v-id="'+e(first.id)+'"><span>'+e(text)+'</span><b>'+(act!=='menu-set-price'?'Open':first.amount==null?'Set price':'Set time')+' ›</b></button>';
      }
      else if(!counts)hint='<p class="tm-lock-hint" id="tm-lock-hint">Save a treatment with a price and visit time to see your numbers.</p>';
      // ChatGPT's Build 154: her client menu, read-only, one tap away once her menu counts.
      const seal=counts?'<div class="tm-seal">'+host.candle(true,'is-mini')+'<strong>Candle 02 · Menu ready</strong><small>Synced to Money</small><button type="button" class="mmv-text tm-preview" data-v-action="menu-preview">Preview client menu</button></div>':'';
      return '<div class="mmv-content tm-menu tm-studio tm-bound vf-editing"><div class="vf-binding"><div class="tm-sheet">'+plate(host.canWrite())+filters+cats+quickAdd+extras+savedSets+seal+'</div></div>'+(counts?paybackSlip():'')+(hint?'<div class="mm-vision-dock vf-build-dock has-hint">'+hint+'</div>':'')+'</div>';
    }
    /* Build 166: once a treatment is on her menu, the add-on ideas wait here (not in the add sheet). One tap opens a
       few prices; one more tap adds it. "Add an add-on" below stays the way to make her own. */
    const ADDON_PRICES=[25,35,45,55];
    function quickAddons(vision,treatments){
      if(!treatments.length||!host.canWrite())return '';
      const ideas=root.MMMenuQuickAdd.quickAddons(host,vision);
      if(!ideas.length)return '';
      const e=c.e;
      return '<div class="tm-quick-addons"><p class="md-label">Optional upgrades</p><h3>Want to offer quick add&#8209;ons?</h3><p>Tap one to set a quick price.</p><ul>'+ideas.map(x=>
        '<li><button type="button" class="tm-qa-row" data-v-action="menu-quick-addon" data-v-id="'+e(x.key)+'" aria-expanded="false"><span><strong>'+e(x.name)+'</strong>'+(x.sub?'<small>'+e(x.sub)+'</small>':'')+'</span><b aria-hidden="true">+</b></button>'+
        '<div class="tm-qa-prices" role="group" aria-label="Price for '+e(x.name)+'" hidden>'+ADDON_PRICES.map(p=>'<button type="button" data-v-action="menu-quick-addon-price" data-v-id="'+e(x.key)+'" data-price="'+p+'">+$'+p+'</button>').join('')+
        '<span class="tm-qa-own"><b aria-hidden="true">+$</b><input type="number" min="1" max="10000" step="1" inputmode="numeric" placeholder="Custom" aria-label="Your price for '+e(x.name)+'"><button type="button" data-v-action="menu-quick-addon-price" data-v-id="'+e(x.key)+'">Add</button></span></div></li>').join('')+'</ul></div>';
    }
    function render(raw){
      const vision=menuVision(raw);
      const view=studio(vision);
      // Build 158: once she has a treatment the card only repeated her vision above her menu, so it goes.
      if(!vision.saved || vision.offerings.some(o=>o.kind==='treatment'))return view;
      const services=vision.services.filter(s=>s.inVision), snap=vision.reviewSnapshot;
      const qty=(n,label)=>n+' '+label+(n===1?'':'s');
      const firstTreatment=!vision.offerings.some(o=>o.kind==='treatment');
      const choices=options(vision);
      const start=firstTreatment && choices.length && host.canWrite()
        ? '<button type="button" class="cx-button primary" data-v-action="'+(choices.length===1?'menu-add-service':'menu-pick-service')+'" data-v-id="'+(choices.length===1?c.e(choices[0].id):'')+'">Price my first treatment</button>' : '';
      return '<aside class="mm-menu-receipt"><strong>Your vision is saved · '+qty(services.length,'service')+'</strong><span>'+services.map(s=>c.e(s.name)).join(' · ')+'</span><small>'+qty(snap.products,'product')+' and '+qty(snap.devices,'device')+' carried over.</small><p>'+(firstTreatment?'Give your first treatment a price and visit time. Money uses it as soon as you save it.':'Review your treatments. Money shows what each visit leaves after supplies.')+'</p>'+start+'<button class="mmv-text" type="button" data-v-action="edit-review-services">Back to Services</button></aside>'+view;
    }
    /* Build 174: one editor per treatment. The pencil, Set price, Set time, the lock hint and Money's "Set price" all open
       this sheet (menu-drawer.js); the older offering editor (facial-draft.js) stays for add-ons, packages and bundles.
       `focus` is 'missing' when she came to set the price or time: the box still empty takes the cursor. */
    function inlineEditor(vision,redraw,existing,focus=''){
      if (!existing) return;
      const service=options(vision).find(s=>s.id===existing.service);
      if(service&&host.canWrite())root.MMMenuDrawer.open(host,c,vision,service,existing,id=>{justAdded=id;redraw();settle(root.document);},focus);
      // A treatment whose service left her vision, or a read-only plan: the older sheet still opens, never a dead tap.
      else onEdit({id:existing.id,service:existing.service,kind:existing.kind,focusPrice:focus==='missing'});
    }
    function addItems(vision, service, redraw, extrasOnly=false) {
      if (!service) return;
      root.MMMenuQuickAdd.open(host,c,vision,service,id=>{
        justAdded=id;
        redraw();
        settle(root.document);
      },extrasOnly);
    }
    function editItem(id, redraw) {
      const vision=host.guide().vision, item=vision.offerings.find(o=>o.id===id);
      if (!item || !host.canWrite()) return;
      if (item.kind==='treatment') inlineEditor(vision,redraw,item);
      else if (!root.MMMenuQuickAdd.editSavedExtra(host,c,vision,item,redraw)) onEdit({id:item.id,service:item.service,kind:item.kind});
    }
    function act(cmd,raw,redraw,button){
      const vision=menuVision(raw);
      if(cmd==='menu-preview'){host.openSheet('Client menu','<div class="tm-menu tm-studio tm-client"><div class="tm-sheet">'+plate(false)+printed(vision)+'</div></div>');return true;}
      if(cmd==='menu-pace'){
        const pace=Number(button.dataset.vId);
        if(![3,5,8].includes(pace))return true;
        paybackPace=pace;
        const slip=button.closest('.tm-payback');
        slip.querySelectorAll('[data-v-action="menu-pace"]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        slip.querySelector('.tm-payback-result').innerHTML=paybackFigures();
        // Build 174: "My Profits →" opens Profits at the pace she just picked.
        slip.querySelector('[data-cx="menuNumbers"]').dataset.id=String(pace);
      }
      else if(cmd==='menu-reorder'){
        const section=button.closest('.tm-cat');
        const active=section.classList.toggle('is-reordering');
        button.setAttribute('aria-pressed',String(active));
        button.textContent=active?'Done':'Reorder';
        button.setAttribute('aria-label',(active?'Finish reordering ':'Reorder ')+section.querySelector('h2').textContent);
      }
      else if(cmd==='edit-offering' && root.MMMenuQuickAdd.editSavedExtra(host,c,vision,vision.offerings.find(o=>o.id===button.dataset.vId),redraw))return true;
      else if(cmd==='edit-offering' && vision.offerings.find(o=>o.id===button.dataset.vId)?.kind==='treatment')inlineEditor(vision,redraw,vision.offerings.find(o=>o.id===button.dataset.vId));
      else if(cmd==='menu-set-price'){
        const offering=vision.offerings.find(o=>o.id===button.dataset.vId);
        if(offering?.kind==='treatment')inlineEditor(vision,redraw,offering,'missing');
        else if(offering)onEdit({id:offering.id,service:offering.service,kind:offering.kind,focusPrice:true});
      }
      else if(cmd==='menu-add-extra')addItems(vision,options(vision)[0],redraw,true);
      else if(cmd==='menu-pick-service'){
        /* Build 105: the sheet has the family pills, so it opens straight on the first family still without a treatment. */
        const choices=options(vision).filter(s=>!vision.offerings.some(o=>o.kind==='treatment'&&o.service===s.id));
        const service=choices[0]||options(vision)[0];
        addItems(vision,service,redraw);
      }
      else if(cmd==='menu-add-service'){
        const service=vision.services.find(s=>s.id===button.dataset.vId);
        addItems(vision,service,redraw);
      }
      else if(cmd==='menu-inline-edit')inlineEditor(vision,redraw,vision.offerings.find(o=>o.id===button.dataset.vId));
      else if(cmd==='menu-quick-addon'){
        const open=button.getAttribute('aria-expanded')!=='true';
        for(const row of button.closest('ul').querySelectorAll('.tm-qa-row')){row.setAttribute('aria-expanded','false');row.querySelector('b').textContent='+';row.nextElementSibling.hidden=true;}
        button.setAttribute('aria-expanded',String(open));button.querySelector('b').textContent=open?'−':'+';button.nextElementSibling.hidden=!open;
        // The prices open fully above the tab bar (audit, Build 170): scroll-padding keeps them clear of it.
        if(open){const prices=button.nextElementSibling;prices.querySelector('button').focus({preventScroll:true});prices.scrollIntoView({block:'nearest',behavior:'instant'});}
      }
      else if(cmd==='menu-quick-addon-price'){
        const input=button.closest('.tm-qa-prices').querySelector('input'), amount=button.dataset.price?Number(button.dataset.price):Number(input.value);
        if(!button.dataset.price&&!(input.value!==''&&amount>0)){input.focus();host.toast('Enter a price for this add-on.');return true;}
        const saved=root.MMMenuQuickAdd.saveQuickAddon(host,button.dataset.vId,amount);
        if(saved.failure||!saved.ids.length){host.toast(saved.failure||'Your menu changed. Try again.');return true;}
        justAdded=saved.ids[0];redraw();settle(root.document);
      }
      else return false;
      return true;
    }
    return {render,act,settle,editItem,startFirst:(vision,familyId,redraw)=>addItems(vision,options(vision).find(s=>s.id===familyId),redraw)};
  }
  root.MMTreatmentMenu={create};
})(window);
