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
  const shelfPageSize = 8;
  const typeOrder = ['cleanser','exfoliant','enzyme','mask','serum','moisturiser','spf','treatment','activator','line','other','kit','bundle','sample'];
  const typeRank = key => typeOrder.includes(key) ? typeOrder.indexOf(key) : typeOrder.indexOf('other');
  const isSkincareProduct = item => item.kind === 'product' && ['item','line','sample','kit','bundle'].includes(item.productKind);
  function create(host, model, components) {
    const { e, action, pic, mark, visualLabel, offerPrice, systemPrice, source } = components;
    const collectLabel = collected => collected ? '✓ Collected' : 'Add to collection';
    const collectButton = (id,collected) => action(collectLabel(collected),'facial-item',id,{pressed:collected,disabled:!host.canWrite()});
    /* Build 159: set while she replaces a pick from her vision (filter.replacing). */
    let replacing = null;
    function artKey(item) {
      if(item.kind!=='system')return ['bundle','kit','sample'].includes(item.productKind)?'kit':'skincare';
      return item.need==='hydro'?'hydro':item.need==='led'?'led':item.need==='micro-device'?'micro':'device';
    }
    const ownArt = item => ['tool','consumable'].includes(item.category) ? 'supply' : 'skincare';
    /* Her own product: the picture of its type, her price if she gave one, and a tap to change it. */
    function ownCard(item) {
      return '<article class="fd-catalog-card fd-own-card"><button type="button" class="fd-inspect" data-v-action="own-detail" data-v-id="'+e(item.id)+'" aria-label="'+e('Edit '+item.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,ownArt(item))+'</span><span class="fd-tile-copy"><strong>'+e(item.name)+'</strong><small>'+e(components.ownPrice(item))+'</small>'+
        '<small class="fd-art-caption">Illustration only</small></span></button><span class="fd-own-badge">Yours</span>'+
        '<div class="fd-tags">'+components.productTags(item).filter(tag=>tag!=='item').map(tag=>action(kindLabels[tag]||tag,'facial-tag',tag)).join('')+'</div></article>';
    }
    const skinBrands=vision=>(model.group(vision,model.parts(vision,'skin')[0])?.brands||[]).map(b=>({id:b.id,name:b.name}));
    function ownDetail(item,vision,service='skin') {
      return '<div class="vm-card fd-detail fd-own-detail"><header class="fd-detail-head"><div>'+pic(item,ownArt(item))+'<small>Illustration only</small></div><div><p class="mmv-kicker">'+e(item.brandName||'Your product')+'</p><h2>'+e(item.name)+'</h2><small>'+e(components.ownPrice(item))+'</small></div></header>'+
        components.ownProductForm({service,brands:service==='skin'?skinBrands(vision):[],item,canWrite:host.canWrite()})+
        action('Remove product','own-remove',item.id,{text:true,disabled:!host.canWrite()})+'<button class="mmv-button" type="button" data-act="close">Back to products</button></div>';
    }
    function addOwn(vision,filter,open,service='skin') {
      return '<details class="fd-custom-product fd-own-add"'+(open?' open':'')+'><summary>Add my own product</summary>'+
        components.ownProductForm({service,brands:service==='skin'?skinBrands(vision):[],brand:filter.brand,type:filter.category,canWrite:host.canWrite()})+'</details>';
    }
    function catalogCard(item) {
      if(item.custom)return ownCard(item);
      const device=item.kind==='system',saved=device?item.shortlisted:item.collected,swap=!!replacing && !device;
      const price=device?systemPrice(item):offerPrice({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per});
      const destination=device?'equipment shortlist':'collection';
      /* In a service with several kinds of treatment, each card says which kind it is for (Build 51). */
      const modes=item.medicalPen?'<span class="fd-pen-mode">Medical microneedling</span>'+(item.nanoSource?'<span class="fd-pen-mode">Nanoinfusion option</span>':''):'';
      const supplies=item.medicalPen && saved?'<div class="fd-pen-supplies"><strong>Supplies for this pen</strong><p>'+e(item.supplies.join(', ')||'Confirm the cartridge for this model.')+'</p>'+item.supplyDetails.filter(s=>s.package).map(s=>'<p>'+e(s.package)+'</p>').join('')+'<p>Check the maker’s instructions for glide and aftercare before choosing a product.</p>'+source(item.nanoSource||item.source,'Device reference')+'<button type="button" class="mmv-text" data-vision-preview>View my skincare shelf</button></div>':'';
      const kind=item.partName?action(item.partName,'service-kind',item.part):'';
      /* Build 233 (the founder's Option B, the corner price tag): a product's price is a tag beside the plus, the line under its
         name says what it is for (our plain line when the library has one, else the maker's first sentence), and its type pill
         names its leading skin focus first ("Barrier Restore · Cleansers", Build 236). Machines and Replace keep the card they had. */
      if(!device && !swap){
        const tag=components.priceTag({amount:item.price.amount,priceKind:item.price.kind,per:item.price.per});
        const line=item.summary||firstSentence(item.purpose), focus=components.focusLabel((item.focus||[])[0]);
        const tags=components.productTags(item).map((t,i)=>action((i===0&&focus?focus+' · ':'')+(kindLabels[t]||t),'facial-tag',t)).join('');
        /* Build 236 (the founder, on a card that read as cluttered: "the title needs to stretch across the top", "illustration
           only needs to be removed", no link on the card; then "the plus symbol in the middle with the money on the bottom"):
           the picture, name and one line; her niche pill; the price alone at the foot; the plus half way down the right edge.
           The words about the picture and the maker's own page are one tap away, in the product's notes. */
        return '<article class="fd-catalog-card fd-card-b"><button type="button" class="fd-inspect" data-v-action="offer-detail" data-v-id="'+e(item.id)+'" aria-label="'+e('View notes for '+item.name)+'">'+
          '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,artKey(item))+'</span><span class="fd-tile-copy">'+(item.kicker?'<small class="fd-tile-maker">'+e(item.kicker)+'</small>':'')+'<strong>'+e(item.name)+'</strong>'+
          (line?'<small class="fd-tile-line">'+e(line)+'</small>':'')+(item.priceStale?'<small>Price needs checking again.</small>':'')+'</span></button>'+
          (kind||tags?'<div class="fd-tags">'+kind+tags+'</div>':'')+
          '<span class="fd-price-tag'+(tag.ask?' is-ask':'')+'" title="'+e(price)+'"><b>'+e(tag.big)+'</b> <small class="fd-price-note">'+e(tag.small)+'</small></span>'+
          '<button type="button" class="fd-plus" data-v-action="facial-item" data-v-id="'+e(item.id)+'" data-destination="'+destination+'" data-name="'+e(item.name)+'" aria-label="'+e((saved?'Remove ':'Add ')+item.name+(saved?' from ':' to ')+destination)+'" aria-pressed="'+Boolean(saved)+'"'+(!host.canWrite()?' disabled':'')+'>'+(saved?'✓':'+')+'</button></article>';
      }
      return '<article class="fd-catalog-card'+(swap?' is-replace':'')+'"><button type="button" class="fd-inspect" data-v-action="'+(device?'facial-device-detail':'offer-detail')+'" data-v-id="'+e(item.id)+'" aria-label="'+e('View notes for '+item.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(item,artKey(item))+'</span><span class="fd-tile-copy">'+(item.kicker?'<small class="fd-tile-maker">'+e(item.kicker)+'</small>':'')+'<strong>'+e(item.name)+'</strong><small>'+e(price)+'</small>'+
        (item.priceStale?'<small>Price needs checking again.</small>':'')+'<small class="fd-art-caption">'+e(visualLabel(item))+'</small></span></button>'+
        (swap?swapControl(item,saved):'<button type="button" class="fd-plus" data-v-action="'+(device?'facial-device-add':'facial-item')+'" data-v-id="'+e(item.id)+'" data-destination="'+destination+'" data-name="'+e(item.name)+'" aria-label="'+e((saved?'Remove ':'Add ')+item.name+(saved?' from ':' to ')+destination)+'" aria-pressed="'+Boolean(saved)+'"'+(!host.canWrite()?' disabled':'')+'>'+(saved?'✓':'+')+'</button>')+(!device||kind||modes?'<div class="fd-tags">'+modes+kind+(device?'':components.productTags(item).map(tag=>action(kindLabels[tag]||tag,'facial-tag',tag)).join(''))+'</div>':'')+supplies+'</article>';
    }
    /* Replace on the shelf: her current pick, what is already in her vision, or Replace (an outline, not a filled button). */
    function swapControl(item, saved) {
      if (item.id === replacing.id) return '<span class="fd-swap-state">Current pick</span>';
      if (saved) return '<span class="fd-swap-state is-in">In your vision</span>';
      return '<button type="button" class="fd-swap" data-v-action="replace-with" data-v-id="' + e(item.id) + '" aria-label="' + e('Replace ' + replacing.name + ' with ' + item.name) + '"' + (!host.canWrite() ? ' disabled' : '') + '>Replace</button>';
    }
    function deviceNotes(item){
      return '<div class="vm-card fd-detail"><header class="fd-detail-head"><div>'+pic(item,artKey(item))+'<small>'+e(visualLabel(item))+'</small></div><div><p class="mmv-kicker">'+e(item.brandName)+'</p><h2>'+e(item.name)+'</h2></div></header>'+
        '<p>'+e(systemPrice(item))+'</p><h3>Our notes</h3>'+
        (item.purpose?'<p>'+e(item.purpose)+'</p>':'')+(item.verifyFirst?'<p>'+e(item.verifyFirst)+'</p>':'')+
        (item.supplies?.length?'<p>Supporting supplies · '+e(item.supplies.join(', '))+'</p>':'')+
        components.staleNote(item.priceStale,item.checkedOn,'Price')+source(item.source,'Manufacturer details',item.checkedOn)+
        action(collectLabel(item.shortlisted),'collect-equipment',item.id,{primary:true,disabled:item.shortlisted||!item.need||!host.canWrite()})+
        '<button class="mmv-text" type="button" data-act="close">Back to equipment</button></div>';
    }
    function heading(kicker, title, subtitle) {
      return '<header class="mmv-head"><p class="mmv-kicker">' + e(kicker) + '</p><h1>' + e(title) + '</h1>'+(subtitle?'<p>'+e(subtitle)+'</p>':'')+'</header>';
    }
    function approach() {
      const cards = paths.map(path =>
        '<button type="button" class="fd-path" data-v-action="facial-path" data-v-id="' + path.id + '">' +
        '<img alt="" src="/images/industry/treatments/' + path.image + '.webp"><span><strong>' + path.label +
        '</strong><small>' + path.copy + '</small></span><i aria-hidden="true">›</i></button>').join('');
      return '<div class="mmv-content fd-content"><button type="button" class="fd-back fd-back-top" data-v-action="discover-back"><span aria-hidden="true">‹</span> Services</button>' + heading('Facials · Discover', 'How do you envision your facials?', 'Choose an approach to explore. You can switch at any time.') +
        '<div class="fd-paths">' + cards + '</div></div>';
    }
    function shelfCards(items, limit, render) {
      return items.map((item,i)=>(i===limit?'<template class="fd-page-end"></template>':'')+render(item)).join('');
    }
    function shelfMore(total, shown, noun, command, id='') {
      if(total<=shown)return '';
      const next=Math.min(shelfPageSize,total-shown);
      return '<button type="button" class="fd-show-more" data-v-action="'+command+'" data-v-id="'+e(id)+'" data-shown="'+shown+'"><strong>Show '+next+' more '+noun+(next===1?'':'s')+'</strong><small>'+shown+' of '+total+' shown</small></button>';
    }
    function skincare(vision, filter, catalog) {
      const skin = model.parts(vision, 'skin')[0];
      const products = catalog.filter(isSkincareProduct);
      const brands = (model.group(vision, skin)?.brands || []).filter(b => products.some(item => item.brand === b.id));
      const yours = products.filter(item => item.custom);
      const brand = brands.find(b => b.id === filter.brand);
      const inBrand = brand ? products.filter(item => item.brand === brand.id) : products;
      /* Build 233 (the founder: "a provider works in these focuses, acne, hydration, brightening, not by cleansers"): a skin
         focus narrows the shelf, inside a brand or across every brand. One this brand does not carry is left aside until she is
         back on a shelf that has it. */
      const focuses = components.focusOrder.filter(f => inBrand.some(item => (item.focus||[]).includes(f)));
      const focus = focuses.includes(filter.focus) ? filter.focus : '';
      const inFocus = focus ? inBrand.filter(item => (item.focus||[]).includes(focus)) : inBrand;
      const kinds = [...new Set(inFocus.flatMap(components.productTags))];
      if(filter.category && !kinds.includes(filter.category))kinds.push(filter.category);
      /* Build 236 (the founder: "niche should be leading, not cleanser, enzymes, mask", and "on the phone you can do 4 like
         anti aging then filter"): the row is her skin focus. All, then Acne, Hydration and Wrinkles on a phone (four pills and
         the filter button), one more on a wider screen. The one she is on always shows. The filter button opens every focus
         and every product type, and a type she picked stays in sight as a pill that one tap clears. A shelf with no focus
         recorded yet keeps the row of types it had (the founder, December 2). */
      const byFocus = focuses.length > 0;
      /* Whole names only, and nothing slides under the filter button. A narrow phone (under 375) has room for one pill fewer. */
      const wide = !(typeof matchMedia==='function' && matchMedia('(max-width:479px)').matches), narrow = !wide && matchMedia('(max-width:374px)').matches;
      const room = byFocus ? (wide ? 4 : narrow ? 2 : 3) : (wide ? 3 : 2);
      const label = id => byFocus ? components.focusLabel(id) : (kindLabels[id]||id);
      const shortcuts = (byFocus ? ['acne','hydration','aging','brightening','barrier'].filter(f=>focuses.includes(f))
        : ['cleanser','enzyme','mask','serum','moisturiser'].filter(tag=>kinds.includes(tag))).slice(0,room);
      const on = byFocus ? focus : filter.category;
      if(on && !shortcuts.includes(on))shortcuts.splice(Math.min(shortcuts.length,room-1),1,on);
      /* A long name she picked behind the filter button (Brightening, Barrier Restore) takes the room of two on a phone. */
      if(byFocus && !wide)while(shortcuts.length>1 && shortcuts.reduce((n,id)=>n+label(id).length,0)>(narrow?13:21))shortcuts.splice(shortcuts.length-2,1);
      const chips = ['',...shortcuts].map(id=>byFocus ? action(id?components.focusLabel(id):'All','facial-focus',id,{pressed:id===focus})
        : action(id?(kindLabels[id]||id):'All','facial-tag',id,{pressed:id===(filter.category||'')})).join('');
      const more = byFocus || kinds.length > shortcuts.length;
      const browsing = !brand && !filter.category && !focus;
      const brandBar = browsing || brand ? '' : '<button type="button" class="fd-brand-bar" data-v-action="brand-pick" aria-label="'+e('Brand: '+(brand?brand.name:'All brands')+'. Change')+'">'+
        (brand?components.brandMark(brand.name):'')+'<span><strong>'+e(brand?brand.name:'All brands')+'</strong><small>'+(brand?inBrand.length+(inBrand.length===1?' product':' products'):brands.length+' brands')+'</small></span><em>Change</em></button>';
      const typeName = filter.category ? kindLabels[filter.category]||filter.category : '';
      const typeOn = byFocus && typeName ? '<button type="button" class="fd-focus-on" data-v-action="facial-tag" data-v-id="" aria-label="'+e('Product type: '+typeName+'. Clear')+'"><span>Type</span><strong>'+e(typeName)+'</strong><i aria-hidden="true">×</i></button>' : '';
      const filters = '<div class="fd-filters">' + brandBar + '<div data-category-filter class="fd-type-options'+(byFocus?' fd-by-focus':'')+'" role="group" aria-label="'+(byFocus?'Filter by skin focus':'Filter by product type')+'">' + chips +
        (more ? '<button type="button" class="fd-filter-icon'+(typeOn?' has-type':'')+'" data-v-action="type-pick" aria-label="'+(byFocus?'Every skin focus and product type':'More product types')+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg></button>' : '') +
        '</div>' + typeOn + '</div>';
      const limit = filter.batch * shelfPageSize;
      const brandList = shelfCards(brands,limit,b => {
        const count = products.filter(item => item.brand === b.id).length;
        return '<button type="button" class="fd-brand" data-v-action="facial-brand" data-v-id="' + e(b.id) + '">' +
          components.brandMark(b.name) + '<span class="fd-brand-name">' + mark(b) +
          '<small>' + count + (count === 1 ? ' product' : ' products') + ' · ' + e(b.stale || !b.orderingHint ? 'Confirm ordering terms' : b.orderingHint) +
          '</small></span><span aria-hidden="true">›</span></button>';
      });
      const items = inFocus.filter(item => !filter.category || components.productTags(item).includes(filter.category));
      const browsingBrands = browsing;
      const total = browsingBrands ? brands.length : items.length;
      return '<section class="fd-section" aria-label="Professional skincare">' + filters +
        (brand ? '<div class="fd-brand-crumb"><button type="button" data-v-action="discover-back"><span aria-hidden="true">←</span> All brands</button><span aria-hidden="true">·</span><strong>'+e(brand.name)+'</strong></div>' : '') +
        (browsingBrands ? (yours.length && !replacing ? '<div class="fd-yours"><h2>Your products</h2><div class="fd-items">' + yours.map(ownCard).join('') + '</div></div>' : '') +
          '<div class="fd-brands">' + brandList + '</div>' :
          '<div class="fd-items">' + (shelfCards(items,limit,catalogCard) ||
            '<p>Nothing here yet. Add your own product below.</p>') + '</div>') +
        shelfMore(total,limit,browsingBrands?'brand':'product','facial-more') + (replacing ? '' : addOwn(vision, filter, false)) + '</section>';
    }
    const deviceLimits=new Map();
    function moreDevices(brand){deviceLimits.set(brand,(deviceLimits.get(brand)||shelfPageSize)+shelfPageSize);}
    function devices(catalog) {
      const systems = catalog.filter(item => item.kind === 'system');
      const brands = [...new Set(systems.map(item => item.brandName))];
      return '<section class="fd-section" aria-label="Facial technology">' + (brands.map(brand => {
        const items=systems.filter(item=>item.brandName===brand),limit=deviceLimits.get(brand)||shelfPageSize;
        return '<details class="fd-equipment" data-device-brand="'+e(brand)+'"><summary>' + e(brand) + '</summary><div class="fd-device-list">'+shelfCards(items,limit,catalogCard)+
          shelfMore(items.length,limit,'device','facial-device-more',brand)+'</div></details>';
      }).join('') || '<p>Equipment research is pending.</p>') + '</section>';
    }
    function discovery(vision, filter) {
      replacing = filter.replacing || null;
      const path = paths.find(p => p.id === filter.path);
      if (!path) return approach();
      /* The way she works decides the shelf she starts on (the founder, Build 54): hands-on is skincare, device-assisted is
         equipment, hybrid is both. The other shelf is one tap away on every approach, so nothing she picked is out of reach
         (the founder, Build 105: no one gets lost when they come back to edit or add). */
      const hybrid=path.id==='hybrid';
      const shelf=replacing?'skincare':filter.shelf||(path.id==='device-assisted'?'equipment':'skincare');
      const equipment=shelf==='equipment';
      /* A hybrid facial is two steps: each half shows its number until she has chosen for it, then a check (Build 64). */
      const halves=vision.buildProgress?.facial||{};
      const half=(key,n)=>halves[key]?'✓':n;
      const catalog=host.discover({service:'skin',approaches:[equipment?'device-assisted':'hands-on']}).items;
      const selector='<div class="fd-shelf-switch" role="group" aria-label="Browse facial supplies">'+
        action((hybrid?half('skincare','1')+' ':'')+'Backbar','facial-shelf','skincare',{pressed:!equipment})+action((hybrid?half('equipment','2')+' ':'')+'Equipment','facial-shelf','equipment',{pressed:equipment})+'</div>'+
        (hybrid?'<p class="fd-hybrid-note">Hybrid facial: choose one of each.</p>':'');
      const inBrand=!equipment && !!filter.brand;
      /* Hybrid means skincare and a machine, so skincare leads to equipment (Build 44). Build My Vision is the one button that stays in view on every Services screen (Build 46). */
      const next=!replacing && path.id==='hybrid' && !equipment
        ? '<p>A hybrid facial pairs skincare with a machine.</p>'+action('Next: choose your equipment','facial-shelf','equipment',{primary:true})
        : '';
      return '<div class="mmv-content fd-content"><header class="mmv-head fd-head"><button type="button" class="fd-back" data-v-action="'+(replacing?'replace-cancel':'discover-back')+'"><span aria-hidden="true">‹</span> '+(replacing?'My vision':inBrand?'All brands':'Approach')+'</button><h1>Facials <span>· Discover</span></h1></header>'+
        (replacing?'<div class="fd-replacing" role="status"><span><small>Replacing</small><strong>'+e(replacing.name)+'</strong></span><button type="button" data-v-action="replace-cancel">Cancel</button></div>':selector)+(equipment?devices(catalog):skincare(vision,filter,catalog))+
        (next?'<div class="fd-next">'+next+'</div>':'')+'</div>';
    }
    /* ---- Every other service in the Facials look (the founder, Build 48) ----
       The engine's discovery covers facials only, so these cards are read from the service's own research group: its devices,
       its products, or the makers who supply it. Nothing new is stored. A device's plus is the shortlist, a product's plus is
       her collection and a maker's plus is her brand preference, exactly as the older screens wrote them. */
    function serviceCatalog(vision, x) {
      const g = model.group(vision, x), brands = g?.brands || [];
      const need = g?.need ? host.guide().shop.needs.find(n => n.id === g.need) : null;
      const records = host.knowledge?.catalog?.records || [];
      const saved = vision.collection.byService[x.service]?.items || [];
      const devices = brands.flatMap(b => (b.systems || []).map(o => ({
        id:o.id, kind:'system', kicker:b.name, name:o.name, brand:b.id, brandName:b.name, need:g.need || '', art:o.art, image:o.image, price:o.price, priceSeen:o.priceSeen,
        priceStale:!!o.price?.stale, source:o.source, checkedOn:o.checkedOn, verifyFirst:o.verifyFirst || '', purpose:records.find(r => r.id === o.id)?.capability || '',
        medicalPen:g.need === 'micro-device' && records.some(r => r.id === o.id && r.category === 'Medical microneedling'),
        nanoSource:host.knowledge?.nanoSources?.[o.id] || '',
        supplyDetails:o.supplies || [], supplies:(o.supplies || []).map(s => s.name),
        shortlisted:!!need?.candidates.some(c => c.id === o.id) || saved.some(i => i.id === o.id && ['shortlisted','preferred'].includes(i.state))
      })));
      const stocked = new Set(brands.filter(b => (b.offers || []).length).map(b => b.id));
      const library = stocked.size ? host.discover({service:x.service,approaches:[]}).items.filter(i => i.kind === 'product' && !i.custom && stocked.has(i.brand)) : [];
      const products = (library.length ? library : brands.flatMap(b => (b.offers || []).map(o => ({
        id:o.id, kind:'product', name:o.name, brand:b.id, brandName:b.name, productKind:o.kind, category:o.category || '', tags:o.tags || [], purpose:o.purpose || '',
        price:{amount:o.amount, kind:o.priceKind, per:o.per}, priceStale:!!o.stale, source:o.source, checkedOn:o.checkedOn, image:o.image, art:o.art,
        collected:saved.some(i => i.id === o.id)
      })))).map(i => ({...i, kicker:i.brandName}));
      const makers = brands.filter(b => !(b.systems || []).length && !(b.offers || []).length);
      return { g, devices, products, makers, chosen:new Set(model.preference(vision, x).brands), mine:saved.filter(i => i.custom),
        brands:brands.filter(b => devices.some(i => i.brand === b.id) || products.some(i => i.brand === b.id)) };
    }
    const firstSentence = text => { const s = String(text || '').trim(), end = s.indexOf('. '); return end > 0 ? s.slice(0, end + 1) : s; };
    function makerCard(b) {
      const on = !!b.on;
      return '<article class="fd-catalog-card"><button type="button" class="fd-inspect" data-v-action="brand-detail" data-v-id="'+e(b.id)+'" aria-label="'+e('View notes for '+b.name)+'">'+
        '<span class="fd-tile-photo" aria-hidden="true">'+pic(b,b.art||'supply',b.name)+'</span><span class="fd-tile-copy"><strong>'+e(b.name)+'</strong><small>'+e(firstSentence(b.account)||'Professional supplier')+'</small>'+
        '<small class="fd-art-caption">'+e(visualLabel(b))+'</small></span></button>'+
        '<button type="button" class="fd-plus" data-v-action="brand-add" data-v-id="'+e(b.id)+'" data-destination="vision" data-name="'+e(b.name)+'" aria-label="'+e((on?'Remove ':'Add ')+b.name+(on?' from ':' to ')+'my vision')+'" aria-pressed="'+on+'"'+(!host.canWrite()?' disabled':'')+'>'+(on?'✓':'+')+'</button>'+(b.partName?'<div class="fd-tags">'+action(b.partName,'service-kind',b.part)+'</div>':'')+'</article>';
    }
    /* A kind of treatment we hold nothing verified for: she can still keep it in her vision, from the same screen. */
    function kindCard(x) {
      const on = !!x.selected, name = shortKind(x.name);
      return '<article class="fd-catalog-card fd-kind-card"><span class="fd-inspect"><span class="fd-tile-photo" aria-hidden="true">'+pic(x,x.art||'supply')+'</span><span class="fd-tile-copy"><strong>'+e(name)+'</strong><small>We have no verified products for this yet. Tap + to keep it in your vision.</small></span></span>'+
        '<button type="button" class="fd-plus" data-v-action="kind-add" data-v-id="'+e(x.id)+'" data-destination="my vision" data-name="'+e(name)+'" aria-label="'+e((on?'Remove ':'Add ')+name+(on?' from ':' to ')+'my vision')+'" aria-pressed="'+on+'"'+(!host.canWrite()?' disabled':'')+'>'+(on?'✓':'+')+'</button></article>';
    }
    const shortKind = name => { const short = String(name || '').replace(/ services$/i, '').replace(/^Laser (?=\S)/, ''); return short.charAt(0).toUpperCase() + short.slice(1); };
    /* Everything one service can show, on one screen (the founder, Build 51: no page in between). Each card carries the
       kind of treatment it belongs to, so a plus knows what to put in her vision. */
    function serviceItems(vision, sid) {
      const parts = model.parts(vision, sid), many = parts.length > 1, seen = new Set();
      const out = { parts, many, devices:[], products:[], makers:[], brands:[], mine:[], bare:[] };
      const fresh = i => !seen.has(i.id) && !!seen.add(i.id);
      for (const x of parts) {
        const c = serviceCatalog(vision, x), tag = many ? {part:x.id, partName:shortKind(x.name)} : {part:x.id};
        out.devices.push(...c.devices.filter(fresh).map(i => ({...i, ...tag})));
        out.products.push(...c.products.filter(fresh).map(i => ({...i, ...tag})));
        out.makers.push(...c.makers.filter(fresh).map(b => ({...b, ...tag, on:c.chosen.has(b.id)})));
        for (const b of c.brands) if (!out.brands.some(o => o.id === b.id)) out.brands.push(b);
        if (many && !c.devices.length && !c.products.length && !c.makers.length) out.bare.push(x);
        out.mine = c.mine;
      }
      return out;
    }
    const filterIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg>';
    function kindChips(c, state) {
      return '<div class="fd-filters"><div class="fd-brand-row"><div data-category-filter class="fd-type-options fd-kind-chips" role="group" aria-label="Filter by treatment">' +
        [{id:'',name:'All'},...c.parts].map(x => action(shortKind(x.name),'service-kind',x.id,{pressed:x.id === (state.kind || '')})).join('') + '</div>' +
        (c.brands.length > 1 ? '<button type="button" class="fd-filter-icon'+(state.brand?' is-on':'')+'" data-v-action="service-brand-pick" aria-label="'+e(state.brand?'Brand: '+(c.brands.find(b => b.id === state.brand)?.name||'')+'. Change':'Filter by brand')+'">'+filterIcon+'</button>' : '') + '</div></div>';
    }
    function makerNotes(b) {
      return '<div class="vm-card fd-detail"><header class="fd-detail-head"><div>'+pic(b,b.art||'supply',b.name)+'<small>'+e(visualLabel(b))+'</small></div><div><p class="mmv-kicker">Supplier</p><h2>'+e(b.name)+'</h2></div></header>'+
        '<h3>Our notes</h3>'+(b.account?'<p>'+e(b.account)+'</p>':'<p>Ask this supplier how to open a professional account.</p>')+
        components.staleNote(b.stale,b.checkedOn,'Supplier details')+source(b.source,'Visit their site',b.checkedOn)+
        '<p class="fd-own-note">Medspa Milestone is independent. We do not resell these brands or have an affiliation with them.</p>'+
        '<button class="mmv-button" type="button" data-act="close">Back to suppliers</button></div>';
    }
    function brandChips(brands, state) {
      if (brands.length < 2) return '';
      const shown = brands.slice(0,3), current = brands.find(b => b.id === state.brand);
      if (current && !shown.includes(current)) shown.splice(2,1,current);
      return '<div class="fd-filters"><div class="fd-brand-row"><div data-category-filter class="fd-type-options fd-brand-chips" role="group" aria-label="Filter by brand">' +
        [{id:'',name:'All'},...shown].map(b => action(b.name,'service-brand',b.id,{pressed:b.id === (state.brand || '')})).join('') + '</div>' +
        (brands.length > shown.length ? '<button type="button" class="fd-filter-icon" data-v-action="service-brand-pick" aria-label="More brands"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg></button>' : '') + '</div></div>';
    }
    function servicePicker(vision, id) {
      const c = serviceItems(vision, id);
      const count = b => { const n = c.devices.filter(i => i.brand === b.id).length + c.products.filter(i => i.brand === b.id).length; return n + (n === 1 ? ' option' : ' options'); };
      return [{id:'',label:'All brands',detail:c.brands.length+' brands'}, ...c.brands.map(b => ({id:b.id,label:b.name,detail:count(b),mark:components.brandMark(b.name)}))];
    }
    function serviceDiscovery(vision, id, state) {
      const x = vision.services.find(s => s.id === id);
      if (!x) return '';
      const c = serviceItems(vision, id);
      if (state.kind && !c.parts.some(p => p.id === state.kind)) state.kind = '';
      if (state.brand && !c.brands.some(b => b.id === state.brand)) state.brand = '';
      const shown = i => (!state.kind || i.part === state.kind) && (!state.brand || i.brand === state.brand);
      const cards = [...c.devices, ...c.products].filter(shown).map(catalogCard).join('');
      const makers = state.brand ? '' : c.makers.filter(b => !state.kind || b.part === state.kind).map(makerCard).join('');
      const bare = state.brand ? '' : c.bare.filter(p => !state.kind || p.id === state.kind).map(kindCard).join('');
      const empty = !c.devices.length && !c.products.length && !c.makers.length && !c.bare.length;
      const photo = components.pictureSource(x, x.art || 'facial');
      return '<div class="mmv-content fd-content fd-service"><header class="mmv-head fd-head">'+(photo?'<img class="fd-hero-photo" src="'+e(photo.src)+'" alt="" loading="lazy" decoding="async">':'')+
        '<button type="button" class="fd-back" data-v-action="discover-back"><span aria-hidden="true">‹</span> Services</button><h1>'+e(x.name)+' <span>· Discover</span></h1></header>'+
        '<section class="fd-section" aria-label="'+e(x.name)+' options">'+
        (empty ? '<p class="fd-service-note"><img src="/images/ember/default.svg" alt="" width="34" height="37"><span>We have not gathered verified products for '+e(x.name.toLowerCase())+' yet. It stays in your vision. If you have something in mind, add it below.</span></p>' : '') +
        (id==='micro'?'<p class="fd-scope-note">Check your scope of practice and supplier account requirements for the service you plan to offer.</p>':'')+
        (c.many ? kindChips(c, state) : brandChips(c.brands, state)) +
        (c.mine.length ? '<div class="fd-yours"><h2>Your products</h2><div class="fd-items">' + c.mine.map(ownCard).join('') + '</div></div>' : '') +
        (cards ? '<div class="fd-items">' + cards + '</div>' : '') +
        (makers ? '<p class="fd-service-lead">Makers who supply '+e(x.name.toLowerCase())+'. Tap + on the ones you would like to work with.</p>' : '') +
        (makers || bare ? '<div class="fd-items'+(makers?'':' fd-kind-items')+'">' + makers + bare + '</div>' : '') +
        (id==='micro'?penChoices(vision,x):'')+
        addOwn(vision, {brand:'',category:''}, false, x.id) + '</section></div>';
    }
    function penChoices(vision,service) {
      const group=model.group(vision,service);
      if(!group)return '';
      const owned=group.owned;
      const deferred=vision.deferredPen;
      return '<div class="fd-pen-choices">'+
        (owned?'<span>Using a pen you already own</span>':action('I already own a pen','pen-own',service.id,{text:true}))+
        (owned?'':deferred?action('Revisit my device choice','pen-resume',service.id,{text:true}):service.personalized?'':action('Skip device for now','pen-skip',service.id,{text:true}))+'</div>';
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
      const filters=counts.size>1 ? '<div data-category-filter class="fd-shelf-filters" role="group" aria-label="Filter saved skincare">'+filter('All','',items.length)+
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
      const brands = (model.group(vision, model.parts(vision,'skin')[0])?.brands || []).filter(b => products.some(item => item.brand === b.id));
      const inBrand = filter.brand ? products.filter(item => item.brand === filter.brand) : products;
      const count = n => n + (n === 1 ? ' product' : ' products');
      /* Build 233: the sheet leads with her skin focus, and the types under it are counted inside that focus. */
      const focuses = components.focusOrder.filter(f => inBrand.some(item => (item.focus||[]).includes(f)));
      const focus = focuses.includes(filter.focus) ? filter.focus : '';
      const pool = focus ? inBrand.filter(item => (item.focus||[]).includes(focus)) : inBrand;
      const kinds = [...new Set(pool.flatMap(components.productTags))].filter(k => k !== 'item').sort((a,b) => typeRank(a)-typeRank(b));
      return {
        focus, focuses: focuses.length ? [{id:'',label:'All niches'}, ...focuses.map(f => ({id:f,label:components.focusLabel(f)}))] : [],
        brands: [{id:'',label:'All brands',detail:brands.length+' brands'}, ...brands.map(b => ({id:b.id,label:b.name,detail:count(products.filter(item => item.brand === b.id).length),mark:components.brandMark(b.name)}))],
        types: [{id:'',label:'All types',detail:count(pool.length)}, ...kinds.map(k => ({id:k,label:kindLabels[k]||k,detail:count(pool.filter(item => components.productTags(item).includes(k)).length),tone:k}))]
      };
    }
    return { approach, discovery, savedSkincare, collectedProducts, pageSize, collectButton, collectLabel, deviceNotes, moreDevices, ownDetail, pickerOptions, serviceDiscovery, serviceCatalog, serviceItems, servicePicker, makerNotes };
  }
  root.MMFacialDiscovery = { create };
})(window);
