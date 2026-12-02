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
      const photo=tiles.length?'':group?'<span class="tm-thumb">'+c.pic(group)+'</span>':'';
      return '<article class="fa-menu-row tm-entry"><div class="tm-line">'+photo+'<h3>'+title+'</h3><strong>'+(o.amount!=null?c.money(o.amount):'')+'</strong>'+edit+'</div>'+
        (details?'<p>'+details+'</p>':'')+(owner && (o.missing||o.status==='draft'||o.amount==null)?'<small>'+[o.missing?'Review missing items':'',o.status==='draft'?'Draft':'',o.amount==null?'Price to set':''].filter(Boolean).join(' · ')+'</small>':'')+
        (tiles.length?'<ul class="tm-products">'+tiles.map(p=>'<li>'+c.pic(p)+'<span>'+c.e(p.name)+'</span></li>').join('')+'</ul>':'')+
        extras.map(r=>'<div class="tm-upgrade">'+c.pic(picks.get(r.id)||r)+'<em>Optional · '+c.e(r.upgrade?.name||r.name||'Missing item')+'</em><b>'+(r.upgrade?.amount!=null?'+'+c.money(r.upgrade.amount):owner?'Price to set':'')+'</b></div>').join('')+'</article>';
    }
    function render(vision){
      const locked=vision.myMenu?vision.myMenu.locked:vision.offerings.length>0 && host.recall('menu:completed')===completionKey(vision);
      const owner=!preview&&!locked;
      const listed=owner?vision.offerings:vision.offerings.filter(ready);
      const picks=new Map(Object.values(vision.collection.byService).flatMap(g=>g.items).map(i=>[i.id,i]));
      const groups=options(vision).map(s=>[s.name,listed.filter(o=>o.service===s.id&&o.kind==='treatment')]);
      groups.push(['Optional add-ons',listed.filter(o=>o.kind==='enhancement')],['Bundles',listed.filter(o=>o.kind==='bundle')],['Packages',listed.filter(o=>o.kind==='package')]);
      const sections=groups.filter(([,items])=>items.length).map(([name,items])=>'<section class="tm-section"><h2>'+c.e(name)+'</h2>'+items.map(o=>row(o,vision,owner,picks)).join('')+'</section>').join('');
      const toggle=vision.offerings.length && !locked?c.action(preview?'Back to editing':'Client preview','menu-preview','',{text:true}):'';
      const footer=locked?'<div class="tm-finished">'+host.candle(true)+'<strong>Menu completed</strong><button class="mmv-button" data-v-action="menu-unlock"><img src="/images/ember/celebrate.svg" alt=""> Unlock menu</button></div>':
        owner?'<footer>'+c.action('＋ Add to menu','menu-add','',{primary:!listed.length})+(vision.offerings.some(ready)?c.action('Done with menu','menu-done','',{primary:true}):'')+'</footer>':'';
      return '<div class="mmv-content tm-menu"><div class="tm-toolbar"><span>My Menu</span>'+toggle+'</div><header><h1>'+c.e(host.guide().practiceName||'My practice')+'</h1><p>Treatment Menu</p></header><img class="tm-banner" src="/images/candle-01/treatment-menu.jpg" alt="">'+sections+
        (!sections?'<p class="tm-empty">'+(owner?'Choose a service from your Vision to start your menu.':'Services marked ready appear here.')+'</p>':'')+footer+(owner?'<button type="button" class="mmv-text" data-act="vision">View my vision</button>':'')+'</div>';
    }
    function add(vision){
      const services=options(vision), e=c.e;
      const ideas=services.flatMap(s=>host.menuSuggestions(s.id)).filter(i=>!i.accepted && i.kind==='treatment' && !vision.offerings.some(o=>o.service===i.service && o.kind==='treatment'));
      const idea=ideas[0], hasParts=vision.offerings.some(o=>o.kind!=='package');
      function route(kind,glyph,title,detail){return '<button class="tm-route" data-kind="'+kind+'">'+icon(glyph)+'<span><strong>'+title+'</strong><small>'+detail+'</small></span><i aria-hidden="true">›</i></button>'}
      const sheet=host.openSheet('Add to menu','<div class="tm-add"><button class="tm-cross" data-act="close" aria-label="Close">×</button><h2>Add to menu</h2>'+
        (idea?'<article class="tm-recommended"><small>Recommended</small><span>From My Vision</span><h3>'+e(idea.name)+'</h3><p>'+e(idea.reason)+'</p><button class="mmv-primary" data-idea>Add to menu</button></article>':'')+
        (services.length>1?'<label>Service category<select data-offering-service>'+services.map(s=>'<option value="'+e(s.id)+'">'+e(s.name)+'</option>').join('')+'</select></label>':'')+
        (services.length?route('treatment','leaf','Build a service','Choose products and set your client price.'):'')+
        (hasParts?route('package','package','Create a package','Sell visits from your saved menu together.'):'')+
        (vision.myMenu && vision.offerings.some(o=>o.kind==='treatment' && (o.uses.some(r=>r.role==='optional')||vision.offerings.some(a=>a.kind==='enhancement')))?route('bundle','leaf','Create a bundle','Combine a service and upgrades in one visit.'):'')+
        (hasParts&&!vision.myMenu?route('enhancement','extra','Create an add-on','Price an optional extra.'):'')+
        '<button class="mmv-text" data-open-vision>Explore services in My Vision</button></div>');
      sheet.querySelector('[data-open-vision]').onclick=()=>host.closeThen(sheet,()=>host.showTab('services'));
      sheet.querySelector('[data-idea]')?.addEventListener('click',()=>host.closeThen(sheet,()=>onEdit({service:idea.service,kind:idea.kind,idea})));
      sheet.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{const service=sheet.querySelector('select')?.value||services[0]?.id;host.closeThen(sheet,()=>onEdit({service,kind:b.dataset.kind}));});
    }
    function act(cmd,vision,redraw){
      if(cmd==='menu-add')add(vision);
      else if(cmd==='menu-preview'){preview=!preview;redraw()}
      else if(cmd==='menu-done'&&vision.offerings.some(ready)){
        if(vision.myMenu){if(!host.canWrite()||!host.change(p=>host.G.completeMenu(p,host.knowledge,host.today())).vision.myMenu.completed)return true}
        else host.keep('menu:completed',completionKey(vision));
        preview=false;redraw();host.toast('Menu completed.');
      }
      else if(cmd==='menu-unlock'){
        if(vision.myMenu && host.canWrite())host.change(p=>host.G.unlockMenu(p,host.today()));
        host.keep('menu:completed',null);preview=false;redraw();
      }
      else return false;
      return true;
    }
    return {render,act};
  }
  root.MMTreatmentMenu={create};
})(window);

