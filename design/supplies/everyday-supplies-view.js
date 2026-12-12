/* Supplies view candidate; no storage or writes. Existing rows use their existing actions. */
(function(root){const api=(function viewFactory(){
  "use strict";
  const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
  const labels={all:"All",essentials:"Essentials",treatment:"Treatment",cleaning:"Cleaning"};
  function render(model,category="all",options={}){
    const write=options.canWrite===true, visible=model.categories.includes(category)?category:"all";
    const disabled=write?"":" disabled";
    const tick=row=>'<button type="button" class="es-tick" data-cx="'+esc(row.action)+'" data-id="'+esc(row.id)+'" aria-pressed="'+row.have+'" aria-label="'+esc(row.name+(row.protected?": review item":row.have?": in hand, uncheck":": mark in hand"))+'"'+disabled+'></button>';
    const thumb=row=>row.thumbnail?'<img class="es-thumb" src="'+esc(row.thumbnail)+'" alt="" width="44" height="44">':typeof options.existingThumb==="function"&&row.origin==="existing"?options.existingThumb(row.record):'<span class="es-thumb es-placeholder" aria-hidden="true">◇</span>';
    const item=row=>'<div class="es-row" data-supply-id="'+esc(row.id)+'">'+tick(row)+thumb(row)+'<span class="es-text"><strong>'+esc(row.name)+'</strong><small>'+esc(row.protected?row.status:row.have?"In hand":row.origin==="suggested"?"Suggested":row.status)+'</small></span>'+
      (row.origin==="existing"?'<button type="button" class="es-more" data-cx="openingItem" data-id="'+esc(row.id)+'">Edit</button>':write?'<button type="button" class="es-more" data-cx="'+(row.origin==="custom"?"suppliesRemove":"suppliesHide")+'" data-id="'+esc(row.id)+'" aria-label="'+esc((row.origin==="custom"?"Remove ":"Set aside ")+row.name)+'">'+(row.origin==="custom"?"Remove":"Set aside")+'</button>':'')+'</div>';
    const tabs='<div class="es-filters" role="group" aria-label="Supplies categories">'+model.categories.map(c=>'<button type="button" data-sup-category="'+c+'" aria-pressed="'+(c===visible)+'">'+labels[c]+'</button>').join("")+'</div>';
    const blocks=(visible==="all"?["essentials","treatment","cleaning"]:[visible]).map(c=>{
      const list=model.rows.filter(x=>x.category===c);
      if(!list.length)return c==="treatment"?'<section><h3>Treatment</h3><p class="es-empty">Products you choose for your opening services appear here.</p>'+(write?'<button class="es-link" type="button" data-cx="openingServices">Choose products</button>':'')+'</section>':visible==="all"?"":'<p class="es-empty">Nothing on this list right now.</p>';
      return '<section><h3>'+labels[c]+'</h3>'+list.map(item).join("")+'</section>';
    }).join("");
    const aside=model.hidden.length?'<details class="es-aside"><summary>Set aside ('+model.hidden.length+')</summary>'+model.hidden.map(row=>'<div class="es-restore"><span>'+esc(row.name)+'</span>'+(write?'<button type="button" class="es-link" data-cx="suppliesRestore" data-id="'+esc(row.id)+'">Restore</button>':'')+'</div>').join("")+'</details>':'';
    return '<div class="es"><p class="es-intro">Check what you have for opening. Set aside anything you do not need.</p><div class="es-progress"><strong>'+model.counts.have+' of '+model.counts.total+' in hand</strong><small>Opening checklist, not a safety approval.</small></div>'+tabs+blocks+(write?'<button type="button" class="es-add" data-cx="suppliesAdd">+ Add my own supply</button>':'')+aside+'</div>';
  }
  return {render};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.MMEverydaySuppliesView=api;})(typeof globalThis==='object'?globalThis:this);
