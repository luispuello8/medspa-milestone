/* The approach is a browsing filter. Catalog entries and saved preferences come from MMGuide. */
(function (root) {
  'use strict';
  const paths = [
    { id: 'hands-on', label: 'Hands-on', copy: 'Professional skincare and manual techniques.', image: 'signature-facial' },
    { id: 'device-assisted', label: 'Device-assisted', copy: 'Facial technology and the supplies that go with it.', image: 'hydrodermabrasion' },
    { id: 'hybrid', label: 'Hybrid', copy: 'Explore both skincare and facial technology.', image: 'led-enhanced-facial' }
  ];
  const kindLabels = { item: 'Other', other: 'Other', enzyme: 'Enzymes', activator: 'Activators', line: 'Individual products', sample: 'Samples', kit: 'Kits', bundle: 'Bundles', cleanser: 'Cleansers', exfoliant: 'Exfoliants', mask: 'Masks', serum: 'Serums', moisturiser: 'Moisturizers', spf: 'SPF', treatment: 'Treatments' };
  const pageSize = 5;
  const isSkincareProduct = item => item.kind === 'product' && ['item','line','sample','kit','bundle'].includes(item.productKind);
  function create(host, model, components) {
    const { e, action, pic, mark, visualLabel, offerPrice, systemPrice, source } = components;
    const collectLabel = collected => collected ? '✓ Collected' : 'Add to collection';
    const collectButton = (id,collected) => action(collectLabel(collected),'facial-item',id,{pressed:collected,disabled:!host.canWrite()});
    function artKey(item) {
      if(item.kind!=='system')return ['bundle','kit','sample'].includes(item.productKind)?'kit':'skincare';
      return item.need==='hydro'?'hydro':item.need==='led'?'led':'device';
    }
    /* Her own product: the picture of its type, her price if she gave one, and a tap to change it. */
    function ownCard(item) {
      return '<article class="fd-catalog-card fd-own-card"><button type="button" class="fd-inspect" data-v-action="own-detail" data-v-id="'+e(item.id)+'" aria-label="'+e('Edit '+item.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,'skincare')+'</span><span class="fd-tile-copy"><strong>'+e(item.name)+'</strong><small>'+e(components.ownPrice(item))+'</small>'+
        '<small class="fd-art-caption">Illustration only</small></span></button><span class="fd-own-badge">Yours</span>'+
        '<div class="fd-tags">'+components.productTags(item).filter(tag=>tag!=='item').map(tag=>action(kindLabels[tag]||tag,'facial-tag',tag)).join('')+'</div></article>';
    }
    const skinBrands=vision=>(model.group(vision,model.find(vision,'skin'))?.brands||[]).map(b=>({id:b.id,name:b.name}));
    function ownDetail(item,vision) {
      return '<div class="vm-card fd-detail fd-own-detail"><header class="fd-detail-head"><div>'+pic(item,'skincare')+'<small>Illustration only</small></div><div><p class="mmv-kicker">'+e(item.brandName||'Your product')+'</p><h2>'+e(item.name)+'</h2><small>'+e(components.ownPrice(item))+'</small></div></header>'+
        components.ownProductForm({service:'skin',brands:skinBrands(vision),item,canWrite:host.canWrite()})+
        action('Remove product','own-remove',item.id,{text:true,disabled:!host.canWrite()})+'<button class="mmv-button" type="button" data-act="close">Back to products</button></div>';
    }
    function addOwn(vision,filter,open) {
      return '<details class="fd-custom-product fd-own-add"'+(open?' open':'')+'><summary>Add my own product</summary>'+
        components.ownProductForm({service:'skin',brands:skinBrands(vision),brand:filter.brand,type:filter.category,canWrite:host.canWrite()})+'</details>';
    }
    function catalogCard(item) {
      if(item.custom)return ownCard(item);
      const device=item.kind==='system',saved=device?item.shortlisted:item.collected;
      const price=device?systemPrice(item):offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per});
      const destination=device?'equipment shortlist':'collection';
      return '<article class="fd-catalog-card"><button type="button" class="fd-inspect" data-v-action="'+(device?'facial-device-detail':'offer-detail')+'" data-v-id="'+e(item.id)+'" aria-label="'+e('View notes for '+item.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,artKey(item))+'</span><span class="fd-tile-copy"><strong>'+e(item.name)+'</strong><small>'+e(price)+'</small>'+
        (item.priceStale?'<small>Price needs checking again.</small>':'')+'<small class="fd-art-caption">'+e(visualLabel(item))+'</small></span></button>'+
        '<button type="button" class="fd-plus" data-v-action="'+(device?'facial-device-add':'facial-item')+'" data-v-id="'+e(item.id)+'" data-destination="'+destination+'" data-name="'+e(item.name)+'" aria-label="'+e((saved?'Remove ':'Add ')+item.name+(saved?' from ':' to ')+destination)+'" aria-pressed="'+Boolean(saved)+'"'+(!host.canWrite()?' disabled':'')+'>'+(saved?'✓':'+')+'</button>'+(!device?'<div class="fd-tags">'+components.productTags(item).map(tag=>action(kindLabels[tag]||tag,'facial-tag',tag)).join('')+'</div>':'')+'</article>';
    }
    function deviceNotes(item){
      return '<div class="vm-card fd-detail"><header class="fd-detail-head"><div>'+pic(item,artKey(item))+'<small>'+e(visualLabel(item))+'</small></div><div><p class="mmv-kicker">'+e(item.brandName)+'</p><h2>'+e(item.name)+'</h2></div></header>'+
        '<p>'+e(systemPrice(item))+'</p><h3>Our notes</h3>'+
        (item.purpose?'<p>'+e(item.purpose)+'</p>':'')+(item.verifyFirst?'<p>'+e(item.verifyFirst)+'</p>':'')+
        (item.supplies?.length?'<p>Supporting supplies · '+e(item.supplies.join(', '))+'</p>':'')+
        components.staleNote(item.priceStale,item.checkedOn,'Price')+source(item.source,'Manufacturer details',item.checkedOn)+
        '<button class="mmv-button" type="button" data-act="close">Back to equipment</button></div>';
    }
    function heading(kicker, title, subtitle) {
      return '<header class="mmv-head"><p class="mmv-kicker">' + e(kicker) + '</p><h1>' + e(title) + '</h1>'+(subtitle?'<p>'+e(subtitle)+'</p>':'')+'</header>';
    }
    function approach() {
      const cards = paths.map(path =>
        '<button type="button" class="fd-path" data-v-action="facial-path" data-v-id="' + path.id + '">' +
        '<img alt="" src="/images/industry/treatments/' + path.image + '.webp"><span><strong>' + path.label +
        '</strong><small>' + path.copy + '</small></span><i aria-hidden="true">›</i></button>').join('');
      return '<div class="mmv-content fd-content">' + heading('Facials · Discover', 'How do you envision your facials?', 'Choose an approach to explore. You can switch at any time.') +
        '<div class="fd-paths">' + cards + '</div></div>';
    }
    function skincare(vision, filter, catalog) {
      const skin = model.find(vision, 'skin');
      const products = catalog.filter(isSkincareProduct);
      const brands = (model.group(vision, skin)?.brands || []).filter(b => products.some(item => item.brand === b.id));
      const yours = products.filter(item => item.custom);
      const brand = brands.find(b => b.id === filter.brand);
      const inBrand = brand ? products.filter(item => item.brand === brand.id) : products;
      const kinds = [...new Set(inBrand.flatMap(components.productTags))];
      if(filter.category && !kinds.includes(filter.category))kinds.push(filter.category);
      /* One row: All and three types, each its own colour; the filter button opens the rest (the founder, December 2). */
      const shortcuts = ['cleanser','enzyme','mask','serum','moisturiser'].filter(tag=>kinds.includes(tag)).slice(0,3);
      if(filter.category && !shortcuts.includes(filter.category))shortcuts.splice(Math.min(shortcuts.length,2),1,filter.category);
      const chips = ['',...shortcuts].map(tag=>action(tag?(kindLabels[tag]||tag):'All','facial-tag',tag,{pressed:tag===(filter.category||'')})).join('');
      const more = kinds.length > shortcuts.length;
      const browsing = !brand && !filter.category;
      const brandBar = browsing ? '' : '<button type="button" class="fd-brand-bar" data-v-action="brand-pick" aria-label="'+e('Brand: '+(brand?brand.name:'All brands')+'. Change')+'">'+
        (brand?components.brandMark(brand.name):'')+'<span><strong>'+e(brand?brand.name:'All brands')+'</strong><small>'+(brand?inBrand.length+(inBrand.length===1?' product':' products'):brands.length+' brands')+'</small></span><em>Change</em></button>';
      const filters = '<div class="fd-filters">' + brandBar + '<div class="fd-type-options" role="group" aria-label="Filter by product type">' + chips +
        (more ? '<button type="button" class="fd-filter-icon" data-v-action="type-pick" aria-label="More product types"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg></button>' : '') +
        '</div></div>';
      const limit = filter.batch * pageSize;
      const brandList = brands.slice(0,limit).map(b => {
        const count = products.filter(item => item.brand === b.id).length;
        return '<button type="button" class="fd-brand" data-v-action="facial-brand" data-v-id="' + e(b.id) + '">' +
          components.brandMark(b.name) + '<span class="fd-brand-name">' + mark(b) +
          '<small>' + count + (count === 1 ? ' product' : ' products') +
          '</small></span><span aria-hidden="true">›</span></button>';
      }).join('');
      const items = products.filter(item => (!brand || item.brand === brand.id) && (!filter.category || components.productTags(item).includes(filter.category)));
      const browsingBrands = !brand && !filter.category;
      const total = browsingBrands ? brands.length : items.length;
      return '<section class="fd-section" aria-label="Professional skincare">' + filters +
        (browsingBrands ? (yours.length ? '<div class="fd-yours"><h2>Your products</h2><div class="fd-items">' + yours.map(ownCard).join('') + '</div></div>' : '') +
          '<div class="fd-brands">' + brandList + '</div>' :
          '<div class="fd-items">' + (items.slice(0,limit).map(catalogCard).join('') ||
            '<p>Nothing here yet. Add your own product below.</p>') + '</div>') +
        (total > limit ? action('See more', 'facial-more') : '') + addOwn(vision, filter, false) + '</section>';
    }
    const deviceLimits=new Map();
    function moreDevices(brand){deviceLimits.set(brand,(deviceLimits.get(brand)||pageSize)+pageSize);}
    function devices(catalog) {
      const systems = catalog.filter(item => item.kind === 'system');
      const brands = [...new Set(systems.map(item => item.brandName))];
      return '<section class="fd-section" aria-label="Facial technology">' + (brands.map(brand => {
        const items=systems.filter(item=>item.brandName===brand),limit=deviceLimits.get(brand)||pageSize;
        return '<details class="fd-equipment" data-device-brand="'+e(brand)+'"><summary>' + e(brand) + '</summary><div class="fd-device-list">'+items.slice(0,limit).map(catalogCard).join('')+
          (items.length>limit?action('See more','facial-device-more',brand):'')+'</div></details>';
      }).join('') || '<p>Equipment research is pending.</p>') + '</section>';
    }
    function discovery(vision, filter) {
      const path = paths.find(p => p.id === filter.path);
      if (!path) return approach();
      const shelf=filter.shelf || (path.id==='device-assisted'?'equipment':'skincare');
      const equipment=shelf==='equipment';
      const catalog=host.discover({service:'skin',approaches:[equipment?'device-assisted':'hands-on']}).items;
      const selector='<div class="fd-shelf-switch" role="group" aria-label="Browse facial supplies">'+
        action('Skincare','facial-shelf','skincare',{pressed:!equipment})+action('Equipment','facial-shelf','equipment',{pressed:equipment})+'</div>';
      const inBrand=!equipment && !!filter.brand;
      /* The next step sits where she finishes reading (Build 44). Hybrid means skincare and a machine, so skincare leads to equipment. */
      const next=path.id==='hybrid' && !equipment
        ? '<p>A hybrid facial pairs skincare with a machine.</p>'+action('Next: choose your equipment','facial-shelf','equipment',{primary:true})
        : '<p>'+(path.id==='hybrid'?'Skincare and equipment chosen?':'Done choosing?')+' See everything together.</p><button type="button" class="mmv-primary" data-open-vision>Build My Vision</button>';
      return '<div class="mmv-content fd-content"><header class="mmv-head fd-head"><button type="button" class="fd-back" data-v-action="discover-back"><span aria-hidden="true">‹</span> '+(inBrand?'All brands':'Approach')+'</button><h1>Facials <span>· Discover</span></h1></header>'+
        selector+(equipment?devices(catalog):skincare(vision,filter,catalog))+
        '<div class="fd-next">'+next+'</div></div>';
    }
    function collectedProducts() {
      const saved=model.vision().collection.byService.skin?.items || [];
      const library=new Map(host.discover({service:'skin',approaches:['hands-on']}).items.map(item=>[item.id,item]));
      return saved.filter(item=>item.kind==='product' && (item.custom || item.unavailable || isSkincareProduct(library.get(item.id)||{})))
        .map(item=>({...library.get(item.id),...item}));
    }
    function savedSkincare({batch,category:chosen,layout},showEmpty) {
      const items=collectedProducts();
      if(!items.length && !showEmpty)return '';
      const limit=batch*pageSize;
      const counts=new Map();
      const keyOf=item=>item.category || item.productKind || 'other';
      if(!items.some(item=>keyOf(item)===chosen))chosen='';
      for(const item of items)counts.set(keyOf(item),(counts.get(keyOf(item))||0)+1);
      const filter=(label,id,count)=>action(label+' ('+count+')','collection-category',id,{pressed:id===chosen});
      const filters=counts.size>1 ? '<div class="fd-shelf-filters" role="group" aria-label="Filter saved skincare">'+filter('All','',items.length)+
        Array.from(counts,([key,count])=>filter(kindLabels[key]||key,key,count)).join('')+'</div>' : '';
      const matching=items.filter(item=>!chosen || keyOf(item)===chosen);
      const rows=matching.map((item,index)=>{
        const category=keyOf(item);
        const iconKey=({moisturiser:'mask',bundle:'kit'})[category] || category;
        const thumb=pic(item,artKey(item));
        const categoryLabel=({line:'',item:'',spf:'SPF',moisturiser:'Moisturizer'})[category] ?? category;
        const size=item.quantity && item.quantity.amount+' '+item.quantity.unit;
        const meta=[categoryLabel,size].filter(Boolean).join(' · ');
        const price=item.custom ? (item.price.kind==='own'?'<p class="fd-other-price">'+e(components.ownPrice(item))+'</p>':'') : item.price.reference && item.price.amount!=null ?
          '<div class="fd-retail"><div><small>retail price</small><b>'+e(components.money(item.price.amount))+'</b></div><p>Professional pricing with your account</p></div>' :
          '<p class="fd-other-price">'+e(offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per}))+'</p>';
        return '<details class="fd-saved-item" data-saved-id="'+e(item.id)+'"'+(index>=limit?' hidden':'')+'><summary>'+
          '<span class="fd-category-icon" data-category="'+e(iconKey)+'" aria-hidden="true">'+thumb+'</span>'+
          '<span class="fd-saved-name"><small>'+e(item.brandName||(item.custom?'Your product':''))+'</small><strong>'+e(item.name||'Unavailable product')+'</strong>'+(meta?'<span>'+e(meta)+'</span>':'')+'</span>'+
          (item.price.reference && item.price.amount!=null?'<span class="fd-summary-price"><small>Retail</small>'+e(components.money(item.price.amount))+'</span>':'')+'</summary>'+
          '<div class="fd-saved-body">'+(visualLabel(item)==='Illustration only'?'<small>Category illustration</small>':'')+(item.purpose?'<p class="fd-product-purpose'+(item.custom?' fd-own-purpose':'')+'">'+e(item.purpose.length===110 && !/[.!?]$/.test(item.purpose)?item.purpose.replace(/\s+\S*$/,'')+'…':item.purpose)+'</p>':'')+
          '<div class="fd-price-details">'+(item.unavailable?'<p>This saved product is no longer in the library.</p>':price)+
          (item.covered?'<small>'+e(item.covered==='uncosted'?'Planned · Cost still open':'Planned · Covered by your opening order')+'</small>':'')+components.staleNote(item.priceStale,item.checkedOn,'Price')+
          '<div class="fd-saved-source">'+source(item.source,'Official product page',item.checkedOn)+'</div>'+
          (item.custom?'<details class="fd-custom-product fd-own-edit"><summary>Edit details</summary>'+components.ownProductForm({service:'skin',brands:skinBrands(model.vision()),item,canWrite:host.canWrite()})+'</details>':'')+
          '<div class="fd-item-plan"><label>In my plan<select data-product-state="'+e(item.id)+'"'+(!host.canWrite()||item.unavailable?' disabled':'')+'>'+
          [['interested','Interested'],['planned','Planned'],['later','For later']].map(([id,name])=>'<option value="'+id+'"'+(item.state===id?' selected':'')+'>'+name+'</option>').join('')+
          '</select></label>'+action('Remove product','remove-collected',item.id,{text:true,disabled:!host.canWrite()})+'</div></div></div></details>';
      }).join('');
      const layouts=items.length>1?'<div class="fd-layout-options" role="group" aria-label="Collection layout">'+
        action('List','collection-layout','list',{pressed:layout==='list'})+action('Grid','collection-layout','grid',{pressed:layout==='grid'})+'</div>':'';
      return '<section class="fd-saved" aria-label="Saved skincare" data-layout="'+e(layout)+'"><header><h2>Saved skincare</h2><span>'+items.length+'</span>'+
        '<p>The products you’ve collected for your treatments.</p></header>'+
        (model.vision().saved && items.some(item=>!item.unavailable)?action('Create a facial service','draft-facial','',{primary:true,disabled:!host.canWrite()}):'')+
        (filters||layouts?'<div class="fd-shelf-tools">'+filters+layouts+'</div>':'')+
        (rows?'<div class="fd-saved-list">'+rows+'</div>':'<p>Products you collect while exploring Facials will appear here.</p>')+
        (matching.length>limit?action('See more','collection-more'):'')+
        '<details class="fd-custom-product fd-own-add"><summary>Add my own product</summary>'+components.ownProductForm({service:'skin',brands:skinBrands(model.vision()),canWrite:host.canWrite()})+'</details></section>';
    }
    /* What the pickers offer while she browses: every brand with products, and every type in the brand she is in. */
    function pickerOptions(vision, filter) {
      const products = host.discover({service:'skin',approaches:['hands-on']}).items.filter(isSkincareProduct);
      const brands = (model.group(vision, model.find(vision,'skin'))?.brands || []).filter(b => products.some(item => item.brand === b.id));
      const inBrand = filter.brand ? products.filter(item => item.brand === filter.brand) : products;
      const count = n => n + (n === 1 ? ' product' : ' products');
      const kinds = [...new Set(inBrand.flatMap(components.productTags))].filter(k => k !== 'item');
      return {
        brands: [{id:'',label:'All brands',detail:brands.length+' brands'}, ...brands.map(b => ({id:b.id,label:b.name,detail:count(products.filter(item => item.brand === b.id).length),mark:components.brandMark(b.name)}))],
        types: [{id:'',label:'All types',detail:count(inBrand.length)}, ...kinds.map(k => ({id:k,label:kindLabels[k]||k,detail:count(inBrand.filter(item => components.productTags(item).includes(k)).length),tone:k}))]
      };
    }
    return { approach, discovery, savedSkincare, collectedProducts, pageSize, collectButton, collectLabel, deviceNotes, moreDevices, ownDetail, pickerOptions };
  }
  root.MMFacialDiscovery = { create };
})(window);
