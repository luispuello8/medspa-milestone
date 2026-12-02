/* Browse the same engine discovery feed used by Vision, inside the open service editor. */
(function(root){
  function open(host,ui,service,onPick){
    const e=ui.e, group=host.guide().vision.services.find(s=>s.id===service);
    const catalog=host.discover({service,approaches:[]}).items;
    const sheet=host.openSheet('Quick add from Vision','<div class="tm-add"><button class="tm-cross" data-act="close" aria-label="Close">×</button><h2>Quick add from Vision</h2><p>'+e(group.name)+'</p><div class="tm-shelf-tabs"></div><label>Brand<select name="brand"></select></label><label>Category<select name="category"></select></label><label>Find an item<input type="search" name="search"></label><div class="tm-shelf-items"></div></div>',true);
    let kind=catalog.some(i=>i.kind==='product')?'product':'system';
    const select=name=>sheet.querySelector('[name="'+name+'"]'),brand=select('brand'),category=select('category'),search=select('search');
    function choices(field,all,pairs){
      const value=field.value;
      field.innerHTML='<option value="">'+all+'</option>'+[...new Map(pairs)].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>'<option value="'+e(k)+'">'+e(v)+'</option>').join('');
      field.value=[...field.options].some(o=>o.value===value)?value:'';
    }
    function render(){
      const items=catalog.filter(i=>i.kind===kind);
      choices(brand,'All brands',items.filter(i=>i.brand).map(i=>[i.brand,i.brandName||i.brand]));
      const matching=items.filter(i=>!brand.value||i.brand===brand.value);
      choices(category,'All categories',matching.flatMap(ui.productTags).map(k=>[k,k==='led'?'LED':k[0].toUpperCase()+k.slice(1)]));
      const found=matching.filter(i=>(!category.value||ui.productTags(i).includes(category.value))&&[i.name,i.brandName,...ui.productTags(i)].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
      sheet.querySelector('.tm-shelf-tabs').innerHTML=[['product','Skincare'],['system','Equipment']].filter(([k])=>catalog.some(i=>i.kind===k)).map(([k,title])=>'<button type="button" data-shelf="'+k+'" aria-pressed="'+(k===kind)+'">'+title+'</button>').join('');
      sheet.querySelector('.tm-shelf-items').innerHTML=found.map(i=>{
        const price=i.kind==='system'?ui.systemPrice(i):ui.offerPrice({amount:i.price.amount,priceKind:i.price.kind,per:i.price.per});
        return '<button class="tm-route" data-pick="'+e(i.id)+'">'+ui.pic(i)+'<span><small>'+e(i.brandName)+'</small><strong>'+e(i.name)+'</strong><small>'+e(price)+'</small><small>'+e(ui.visualLabel(i))+'</small></span><i aria-hidden="true">＋</i></button>';
      }).join('')||'<p>No matching items.</p>';
    }
    sheet.addEventListener('click',ev=>{
      const tab=ev.target.closest('[data-shelf]');
      if(tab){kind=tab.dataset.shelf;brand.value='';category.value='';render();return}
      const button=ev.target.closest('[data-pick]');
      if(!button||!host.canWrite())return;
      const item=catalog.find(i=>i.id===button.dataset.pick);
      const saved=()=>host.guide().vision.collection.byService[service]?.items.find(i=>i.id===item.id);
      if(!saved()){
        host.change(p=>item.kind==='system'?host.G.setCandidate(p,host.knowledge,item.need,item.id,{},host.today()):host.G.collect(p,host.knowledge,item.id,{service,state:'interested'},host.today()));
      }
      const pick=saved();
      if(!pick){host.toast('This item could not be added. Review it in My Vision.');return}
      host.closeThen(sheet,()=>onPick(pick));
    });
    brand.onchange=()=>{category.value='';render()};category.onchange=render;search.oninput=render;render();
  }
  root.MMMenuShelf={open};
})(window);

