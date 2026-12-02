/* The owner's menu and its read-only preview share the same offering records. */
(function(root){
  'use strict';
  const paths={
    leaf:'M4 19C2 8 10 4 21 3c-1 11-6 16-14 14M3 21l12-12',
    package:'M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11M5 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z',
    edit:'m4 16 11-11 4 4L8 20l-5 1 1-5Zm9-9 4 4',
    extra:'M12 4v16M4 12h16'
  };
  function icon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true" class="tm-icon"><path d="'+paths[key]+'"/></svg>'}
  function options(vision){return vision.services.filter(s=>s.inVision||vision.offerings.some(o=>o.service===s.id))}
  function create(host,c,onEdit){
    let preview=false;
    function completionKey(vision){
      // A changed collection reference or offering reopens this device's copy for review.
      const data=JSON.stringify(vision.offerings.map(o=>[o.id,o.label,o.status,o.minutes,o.amount,o.uses,o.includes]));
      let hash=2166136261;
      for(let i=0;i<data.length;i++)hash=Math.imul(hash^data.charCodeAt(i),16777619);
      return String(hash>>>0);
    }
    function ready(o){return o.status==='ready'&&!o.missing}
    function row(o,vision,owner,picks){
      const group=vision.services.find(s=>s.id===o.service);
      const composite=['bundle','package'].includes(o.kind);
      const refs=composite?o.includes.flatMap(part=>{
        const child=vision.offerings.find(item=>item.id===part.offering);
        return (child?.uses||[]).filter(r=>r.role!=='optional'||part.with?.some(w=>w.id===r.id));
      }):o.uses.filter(r=>r.role!=='optional');
      const extras=o.uses.filter(r=>r.role==='optional');
      const tiles=[...new Set(refs.map(r=>picks.get(r.id)).filter(Boolean))];
      const title=c.e(o.label);
      const parts=o.includes.map(p=>p.qty+' × '+c.e(vision.offerings.find(item=>item.id===p.offering)?.label||'Missing menu item'));
      const details=[o.minutes!=null?o.minutes+' min':'',['treatment','bundle'].includes(o.kind)?'One visit':'',...parts].filter(Boolean).join(' · ');
      const edit=owner?'<button class="tm-edit" data-v-action="edit-offering" data-v-id="'+c.e(o.id)+'" aria-label="Edit '+title+'">'+icon('edit')+'</button>':'';
      const treatment=group?.treatments.find(t=>t.id===o.visit)||group;
      const photo=treatment?'<span class="tm-thumb">'+c.pic(treatment)+'</span>':'';
      return '<article class="fa-menu-row tm-entry" data-menu-line="'+c.e(o.id)+'"><div class="tm-line">'+photo+'<h3>'+title+'</h3><strong>'+(o.amount!=null?c.money(o.amount):'')+'</strong>'+edit+'</div>'+
        (details?'<p>'+details+'</p>':'')+(owner && (o.missing||o.status==='draft'||o.amount==null)?'<small>'+[o.missing?'Review missing items':'',o.status==='draft'?'Draft':'',o.amount==null?'Price to set':''].filter(Boolean).join(' · ')+'</small>':'')+
        (tiles.length?'<ul class="tm-products">'+tiles.map(p=>'<li>'+c.pic(p)+'<span>'+c.e(p.name)+'</span></li>').join('')+'</ul>':'')+
        extras.map(r=>'<div class="tm-upgrade">'+c.pic(picks.get(r.id)||r)+'<em>Optional · '+c.e(r.upgrade?.name||r.name||'Missing item')+'</em><b>'+(r.upgrade?.amount!=null?'+'+c.money(r.upgrade.amount):owner?'Price to set':'')+'</b></div>').join('')+'</article>';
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
          if(saved.length || service.intent==='later')continue;
          visit=service.treatments.find(t=>t.selected && t.intent!=='later');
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
    function recommended(items,vision){
      if(!items.length)return '';
      const rows=items.map(item=>{
        const picks=vision.collection.byService[item.service]?.items||[];
        const origins=item.uses.map(ref=>picks.find(p=>p.id===ref.id)).filter(Boolean);
        const products=origins.slice(0,2).map(p=>'<li>'+c.pic(p)+'<span>'+c.e(p.name)+'</span></li>').join('');
        const key=c.e(item.service), name=c.e(item.name);
        const terms='<div class="tm-terms"><label>Price per visit<span><i>$</i><input type="number" data-term="amount" min="0" max="10000000" step=".01" placeholder="Set price" value="'+(item.amount??'')+'"></span></label>'+
          '<label>Time per visit<span><input type="number" data-term="minutes" min="5" max="600" step="1" placeholder="Set time" value="'+(item.minutes??'')+'"><i>min</i></span></label></div>';
        const source=item.example?c.source(item.example.source,'Published example · '+item.example.where):'';
        return '<article class="tm-idea"><div class="tm-idea-photo">'+c.pic(item.photo)+'</div><div class="tm-idea-copy"><small>'+c.e(item.category)+'</small><h3>'+name+'</h3><span class="tm-visit">1 visit</span>'+
          (products?'<ul class="tm-idea-products">'+products+'</ul>':'')+'</div><div class="tm-idea-action">'+terms+source+'<div class="tm-idea-buttons"><button type="button" class="tm-customize" data-v-action="menu-customize" data-v-id="'+key+'" aria-label="Customize '+name+' first">Customize first</button>'+
          '<button type="button" class="tm-quick-add" data-v-action="menu-quick-add" data-v-id="'+key+'" aria-label="Add '+name+' to menu"><span aria-hidden="true">+</span> Add to menu</button></div></div></article>';
      }).join('');
      return '<section class="tm-ideas"><h2>Suggested from your vision</h2>'+rows+'</section>';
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
    /* After she adds a suggestion, show her where it went: the top of her menu, with the new line marked for a moment. */
    function settle(scope){
      if(!justAdded)return;
      const line=scope.querySelector('[data-menu-line="'+justAdded+'"]');justAdded='';
      if(!line)return;
      line.classList.add('tm-just-added');line.scrollIntoView({block:'center'});
    }
    function completed(){
      const sheet=host.openSheet('Your menu is complete','<div class="tm-complete"><img src="/images/ember/celebrate.svg" width="96" height="104" alt=""><h2>Your menu is complete</h2>'+
        '<p>Your treatments and prices are saved as your opening menu. This is what your clients will choose from.</p><p class="tm-complete-note">Want to change something later? Tap Unlock menu at the bottom of My Menu.</p>'+
        '<button type="button" class="mmv-primary" data-act="close">See my menu</button></div>');
      sheet.querySelector('[data-act=close]')?.focus({preventScroll:true});
    }
    function render(vision){
      const locked=vision.myMenu?vision.myMenu.locked:vision.offerings.length>0 && host.recall('menu:completed')===completionKey(vision);
      const owner=!preview&&!locked;
      const listed=owner?vision.offerings:vision.offerings.filter(ready);
      const picks=new Map(Object.values(vision.collection.byService).flatMap(g=>g.items).map(i=>[i.id,i]));
      const groups=options(vision).map(s=>[s.name,listed.filter(o=>o.service===s.id&&o.kind==='treatment')]);
      groups.push(['Optional add-ons',listed.filter(o=>o.kind==='enhancement')],['Bundles',listed.filter(o=>o.kind==='bundle')],['Packages',listed.filter(o=>o.kind==='package')]);
      const sections=groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-section"><h2>'+c.e(name)+'</h2>'+items.map(o=>row(o,vision,owner,picks)).join('')+'</section>').join('');
      const recs=owner?suggestions(vision):[];
      const toggle=vision.offerings.length && !locked?c.action(preview?'Back to editing':'Client preview','menu-preview','',{text:true}):'';
      const footer=locked?'<div class="tm-finished">'+host.candle(true)+'<strong>Menu completed</strong><button class="mmv-button" data-v-action="menu-unlock"><img src="/images/ember/celebrate.svg" alt=""> Unlock menu</button></div>':
        owner?(vision.offerings.some(ready)?'<p class="tm-finish-note">Happy with it? Complete your menu to save it as your opening menu.</p>':'')+
          '<footer><button type="button" class="mmv-button" data-v-action="'+(listed.length?'menu-add':'menu-create')+'" data-v-id=""'+(listed.length?' aria-label="Add more to my menu"':'')+'>'+(listed.length?'＋ Add more':'＋ Create my own service')+'</button>'+
          (vision.offerings.some(ready)?'<button type="button" class="mmv-primary tm-complete-button" data-v-action="menu-done"><img src="/images/ember/default.svg" alt="" width="26" height="28">Complete my menu</button>':'')+'</footer>':'';
      const name=host.guide().practiceName;
      return '<div class="mmv-content tm-menu"><div class="tm-toolbar">'+(name?'<span>My Menu</span>':'')+toggle+'</div><header><h1>'+c.e(name||'My Menu')+'</h1>'+(name?'<p>Treatment Menu</p>':'')+'</header><img class="tm-banner" src="/images/candle-01/treatment-menu.jpg" alt="">'+sections+recommended(recs,vision)+
        (!sections&&!recs.length?'<p class="tm-empty">'+(owner?'Choose a service in My Vision to start your menu.':'Services marked ready appear here.')+'</p>':'')+footer+(owner?'<button type="button" class="mmv-text" data-act="vision">View my vision</button>':'')+'</div>';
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
        (services.length>1?'<label>Service category<select data-offering-service>'+services.map(s=>'<option value="'+e(s.id)+'">'+e(s.name)+'</option>').join('')+'</select></label>':'')+
        (services.length?route('treatment','leaf','Build a service','Choose products and set your client price.'):'')+
        (hasParts?route('package','package','Create a package','Sell visits from your saved menu together.'):'')+
        (vision.myMenu && vision.offerings.some(o=>o.kind==='treatment' && (o.uses.some(r=>r.role==='optional')||vision.offerings.some(a=>a.kind==='enhancement')))?route('bundle','leaf','Create a bundle','Combine a service and upgrades in one visit.'):'')+
        (hasParts&&!vision.myMenu?route('enhancement','extra','Create an add-on','Price an optional extra.'):'')+
        '<button class="mmv-text" data-open-vision>Explore services in My Vision</button></div>');
      sheet.querySelector('[data-open-vision]').onclick=()=>host.closeThen(sheet,()=>host.showTab('services'));
      sheet.querySelectorAll('.tm-idea-buttons button').forEach(button=>button.onclick=()=>choose(button,next=>host.closeThen(sheet,next||redraw)));
      sheet.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{const service=sheet.querySelector('select')?.value||services[0]?.id;host.closeThen(sheet,()=>onEdit({service,kind:b.dataset.kind}));});
    }
    function act(cmd,vision,redraw,button){
      if(cmd==='menu-add')add(vision,redraw);
      else if(cmd==='menu-create')add(vision,redraw,true);
      else if(cmd==='menu-customize'||cmd==='menu-quick-add')choose(button,next=>{if(next)next();else{redraw();settle(root.document)}});
      else if(cmd==='menu-preview'){preview=!preview;redraw()}
      else if(cmd==='menu-done'&&vision.offerings.some(ready)){
        if(vision.myMenu){if(!host.canWrite()||!host.change(p=>host.G.completeMenu(p,host.knowledge,host.today())).vision.myMenu.completed)return true}
        else host.keep('menu:completed',completionKey(vision));
        preview=false;redraw();completed();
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

