/* The approach is a browsing filter. Catalog entries and saved preferences come from MMGuide. */
(function (root) {
  'use strict';
  const paths = [
    { id: 'hands-on', label: 'Hands-on', copy: 'Professional skincare and manual techniques.', image: 'signature-facial' },
    { id: 'device-assisted', label: 'Device-assisted', copy: 'Facial technology and the supplies that go with it.', image: 'hydrodermabrasion' },
    { id: 'hybrid', label: 'Hybrid', copy: 'Explore both skincare and facial technology.', image: 'led-enhanced-facial' }
  ];
  const kindLabels = { line: 'Individual products', sample: 'Samples', kit: 'Kits', bundle: 'Bundles', cleanser: 'Cleansers', exfoliant: 'Exfoliants', mask: 'Masks', serum: 'Serums', moisturiser: 'Moisturizers', spf: 'SPF', treatment: 'Treatments' };
  const pageSize = 5;
  const isSkincareProduct = item => item.kind === 'product' && ['item','line','sample','kit','bundle'].includes(item.productKind);
  const categoryIcons = {
    cleanser:'M13 10V6h9l3 2M12 10h6v4h-6z M11 14h8a2 2 0 0 1 2 2v10H9V16a2 2 0 0 1 2-2z M12 20h6',
    mask:'M6 13h20v4H6z M8 17v6a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6 M13 21h6',
    serum:'M18 7l3-3a2 2 0 0 1 3 3l-3 3 M15 8l7 7 M16 10L6 20l-1 5 5-1 10-10 M10 19l3 3',
    exfoliant:'M9 7h14l-2 16H11z M11 23h10v3H11z M13 12h.1m4 2h.1m2-3h.1m-5 6h.1',
    spf:'M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M16 5v3m0 16v3M5 16h3m16 0h3M8 8l2 2m12 12 2 2m0-16-2 2M10 22l-2 2',
    kit:'M5 13l11-6 11 6-11 6z M5 13v10l11 6 11-6V13 M16 19v10 M11 10l11 6',
    skincare:'M16 5c-3 5-9 10-9 15a9 9 0 0 0 18 0c0-5-6-10-9-15z M12 21a4 4 0 0 0 4 4'
  };

  function create(host, model, components) {
    const { e, action, pic, mark, visualLabel, offerPrice, systemPrice, source } = components;
    const collectLabel = collected => collected ? '✓ Collected' : 'Add to collection';
    const collectButton = (id,collected) => action(collectLabel(collected),'facial-item',id,{pressed:collected,disabled:!host.canWrite()});
    function artKey(item) {
      if(item.kind!=='system')return ['bundle','kit','sample'].includes(item.productKind)?'kit':'skincare';
      return item.need==='hydro'?'hydro':item.need==='led'?'led':'device';
    }
    function catalogCard(item) {
      const device=item.kind==='system',saved=device?item.shortlisted:item.collected;
      const price=device?systemPrice(item):offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per});
      const destination=device?'equipment shortlist':'collection';
      return '<article class="fd-catalog-card"><button type="button" class="fd-inspect" data-v-action="'+(device?'facial-device-detail':'offer-detail')+'" data-v-id="'+e(item.id)+'" aria-label="'+e('View notes for '+item.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,artKey(item))+'</span><span class="fd-tile-copy"><strong>'+e(item.name)+'</strong><small>'+e(price)+'</small>'+
        (item.priceStale?'<small>Price needs checking again.</small>':'')+'<small class="fd-art-caption">'+e(visualLabel(item))+'</small></span></button>'+
        '<button type="button" class="fd-plus" data-v-action="'+(device?'facial-device-add':'facial-item')+'" data-v-id="'+e(item.id)+'" data-destination="'+destination+'" data-name="'+e(item.name)+'" aria-label="'+e((saved?'Remove ':'Add ')+item.name+(saved?' from ':' to ')+destination)+'" aria-pressed="'+Boolean(saved)+'"'+(!host.canWrite()?' disabled':'')+'>'+(saved?'✓':'+')+'</button></article>';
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
      const categoryOf = item => item.category || item.productKind;
      const brand = brands.find(b => b.id === filter.brand);
      const kinds = [...new Set(products.map(categoryOf))];
      const filters = '<div class="fd-filters"><label>Brand<select aria-label="Brand" data-facial-filter="brand"><option value="">All brands</option>' +
        brands.map(b => '<option value="' + e(b.id) + '"' + (brand === b ? ' selected' : '') + '>' + e(b.name) + '</option>').join('') +
        '</select></label><label>Category<select aria-label="Category" data-facial-filter="category"><option value="">All categories</option>' +
        kinds.map(k => '<option value="' + e(k) + '"' + (k === filter.category ? ' selected' : '') + '>' + e(kindLabels[k] || k) + '</option>').join('') +
        '</select></label></div>';
      const limit = filter.batch * pageSize;
      const brandList = brands.slice(0,limit).map(b => {
        const count = products.filter(item => item.brand === b.id).length;
        const initials = b.name.split(/\s+/).map(word => word[0]).slice(0,2).join('');
        return '<button type="button" class="fd-brand" data-v-action="facial-brand" data-v-id="' + e(b.id) + '">' +
          '<span class="fd-initials" aria-hidden="true">' + e(initials) + '</span><span class="fd-brand-name">' + mark(b) +
          '<small>' + count + (count === 1 ? ' product' : ' products') +
          '</small></span><span aria-hidden="true">›</span></button>';
      }).join('');
      const items = products.filter(item => (!brand || item.brand === brand.id) && (!filter.category || categoryOf(item) === filter.category));
      const browsingBrands = !brand && !filter.category;
      const total = browsingBrands ? brands.length : items.length;
      return '<section class="fd-section" aria-label="Professional skincare">' + (filter.path === 'hybrid' ? '<h2>Professional skincare</h2>' : '') + filters +
        (browsingBrands ? '<div class="fd-brands">' + brandList + '</div>' :
          '<div class="fd-items">' + (items.slice(0,limit).map(catalogCard).join('') ||
            '<p>No published items match these filters.</p>') + '</div>') +
        (total > limit ? action('See more', 'facial-more') : '') + '</section>';
    }
    const deviceLimits=new Map();
    function moreDevices(brand){deviceLimits.set(brand,(deviceLimits.get(brand)||pageSize)+pageSize);}
    function devices(catalog) {
      const systems = catalog.filter(item => item.kind === 'system');
      const brands = [...new Set(systems.map(item => item.brandName))];
      return '<section class="fd-section"><h2>Facial technology</h2>' + (brands.map(brand => {
        const items=systems.filter(item=>item.brandName===brand),limit=deviceLimits.get(brand)||pageSize;
        return '<details class="fd-equipment" data-device-brand="'+e(brand)+'"><summary>' + e(brand) + '</summary><div class="fd-device-list">'+items.slice(0,limit).map(catalogCard).join('')+
          (items.length>limit?action('See more','facial-device-more',brand):'')+'</div></details>';
      }).join('') || '<p>Equipment research is pending.</p>') + '</section>';
    }
    function discovery(vision, filter) {
      const path = paths.find(p => p.id === filter.path);
      if (!path) return approach();
      const catalog = host.discover({service:'skin', approaches:path.id === 'hybrid' ? ['hands-on','device-assisted'] : [path.id]}).items;
      const title = path.id === 'hands-on' ? 'Discover your skincare' : path.id === 'hybrid' ? 'Build your facial collection' : 'Explore facial technology';
      const subtitle = path.id === 'hands-on' ? 'Choose a brand to explore its products.' : path.id === 'hybrid' ? 'Explore skincare and equipment for your facials.' : 'Explore devices and their supporting supplies.';
      return '<div class="mmv-content fd-content">' + heading('Facials · ' + path.label, title, filter.brand || filter.category?'':subtitle) +
        (path.id === 'device-assisted' ? '' : skincare(vision, filter, catalog)) +
        (path.id === 'hands-on' ? '' : devices(catalog)) +
        action('Build my service menu','offerings','',{primary:true})+action('Continue planning my services', 'facial-continue', '', { text: true }) + '</div>';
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
        const thumb=item.image && item.image.kind!=='brand_mark' && ['own','reviewed'].includes(item.image.rights) ? pic(item) :
          '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(categoryIcons[iconKey]||categoryIcons.skincare)+'"/></svg>';
        const categoryLabel=({line:'',item:'',spf:'SPF',moisturiser:'Moisturizer'})[category] ?? category;
        const size=item.quantity && item.quantity.amount+' '+item.quantity.unit;
        const meta=[categoryLabel,size].filter(Boolean).join(' · ');
        const price=item.price.reference && item.price.amount!=null ?
          '<div class="fd-retail"><div><small>retail price</small><b>'+e(components.money(item.price.amount))+'</b></div><p>Professional pricing with your account</p></div>' :
          '<p class="fd-other-price">'+e(offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per}))+'</p>';
        return '<details class="fd-saved-item" data-saved-id="'+e(item.id)+'"'+(index>=limit?' hidden':'')+'><summary>'+
          '<span class="fd-category-icon" data-category="'+e(iconKey)+'" aria-hidden="true">'+thumb+'</span>'+
          '<span class="fd-saved-name"><small>'+e(item.brandName)+'</small><strong>'+e(item.name||'Unavailable product')+'</strong>'+(meta?'<span>'+e(meta)+'</span>':'')+'</span>'+
          (item.price.reference && item.price.amount!=null?'<span class="fd-summary-price"><small>Retail</small>'+e(components.money(item.price.amount))+'</span>':'')+'</summary>'+
          '<div class="fd-saved-body">'+(item.purpose?'<p class="fd-product-purpose">'+e(item.purpose.length===110 && !/[.!?]$/.test(item.purpose)?item.purpose.replace(/\s+\S*$/,'')+'…':item.purpose)+'</p>':'')+
          '<div class="fd-price-details">'+(item.unavailable?'<p>This saved product is no longer in the library.</p>':price)+
          (item.covered?'<small>'+e(item.covered==='uncosted'?'Planned · Cost still open':'Planned · Covered by your opening order')+'</small>':'')+components.staleNote(item.priceStale,item.checkedOn,'Price')+
          '<div class="fd-saved-source">'+source(item.source,'Official product page',item.checkedOn)+'</div>'+
          '<div class="fd-item-plan"><label>In my plan<select data-product-state="'+e(item.id)+'"'+(!host.canWrite()||item.unavailable?' disabled':'')+'>'+
          [['interested','Interested'],['planned','Planned'],['later','For later']].map(([id,name])=>'<option value="'+id+'"'+(item.state===id?' selected':'')+'>'+name+'</option>').join('')+
          '</select></label>'+action('Remove product','remove-collected',item.id,{text:true,disabled:!host.canWrite()})+'</div></div></div></details>';
      }).join('');
      const layouts=items.length>1?'<div class="fd-layout-options" role="group" aria-label="Collection layout">'+
        action('List','collection-layout','list',{pressed:layout==='list'})+action('Grid','collection-layout','grid',{pressed:layout==='grid'})+'</div>':'';
      return '<section class="fd-saved" aria-label="Saved skincare" data-layout="'+e(layout)+'"><header><h2>Saved skincare</h2><span>'+items.length+'</span>'+
        '<p>The products you’ve collected for your treatments.</p></header>'+
        (items.some(item=>!item.unavailable)?action('Create a facial service','draft-facial','',{primary:true,disabled:!host.canWrite()}):'')+
        (filters||layouts?'<div class="fd-shelf-tools">'+filters+layouts+'</div>':'')+
        (rows?'<div class="fd-saved-list">'+rows+'</div>':'<p>Products you collect while exploring Facials will appear here.</p>')+
        (matching.length>limit?action('See more','collection-more'):'')+
        '<details class="fd-custom-product"><summary>Add my own product</summary><form><label class="fa-field">Private product name<input name="productName" maxlength="60" required placeholder="e.g. My enzyme exfoliant"></label>'+
        '<button class="mmv-button" type="submit"'+(!host.canWrite()?' disabled':'')+'>Add to collection</button></form></details></section>';
    }
    return { approach, discovery, savedSkincare, collectedProducts, pageSize, collectButton, collectLabel, deviceNotes, moreDevices };
  }
  root.MMFacialDiscovery = { create };
})(window);
